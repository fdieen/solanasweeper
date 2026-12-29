import { NextRequest } from 'next/server';
import { Connection, Keypair, PublicKey, Transaction } from '@solana/web3.js';
import { validateSponsoredTx, simulateSponsorSafe } from '@/lib/sponsor';
import { MIN_SOL_FOR_CLOSE } from '@/lib/funMode';

export const runtime = 'nodejs';

/**
 * Fee Payer mode: tekent als fee payer voor wallets zonder SOL, zodat ze toch hun rent
 * kunnen terughalen. De tx betaalt het netwerkfee in dezelfde transactie terug.
 *
 * Staat uit tot SPONSOR_SECRET_KEY gezet is: de inhoud van een keypair-bestand van
 * `solana-keygen new` (JSON-array van 64 getallen).
 * Houd op die wallet een klein saldo (bv. 0,02 SOL): dat is het maximale risico.
 *
 * Een tx wordt alleen getekend als:
 *  1. validateSponsoredTx hem goedkeurt (alleen closes naar de owner, terugbetaling dekt het fee),
 *  2. de owner te weinig SOL heeft om zelf te betalen (we sponsoren alleen wie het nodig heeft),
 *  3. een simulatie slaagt en de sponsor er niet op achteruitgaat.
 * De server verstuurt niets: de client laat de owner tekenen en verstuurt zelf.
 */

function loadSponsor(): Keypair | null {
  const raw = process.env.SPONSOR_SECRET_KEY?.trim();
  if (!raw) return null;
  try {
    return Keypair.fromSecretKey(Uint8Array.from(JSON.parse(raw) as number[]));
  } catch {
    console.error('[sponsor] SPONSOR_SECRET_KEY is not a valid secret key');
    return null;
  }
}

function allowedOrigins(): string[] {
  return [
    process.env.NEXT_PUBLIC_SITE_URL,
    'https://solanasweeper.com',
    'https://www.solanasweeper.com',
    'http://localhost:3000',
    process.env.VERCEL_URL && `https://${process.env.VERCEL_URL}`,
    process.env.VERCEL_BRANCH_URL && `https://${process.env.VERCEL_BRANCH_URL}`,
  ].filter(Boolean) as string[];
}

/* Rate-limit per IP en per wallet (in-memory, best effort per instance). */
const hits = new Map<string, number[]>();
function limited(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  hits.set(key, recent);
  return recent.length > max;
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

function log(outcome: string, owner: string, detail = '') {
  // Alleen publieke adressen en een korte reden; nooit de key of de volledige tx.
  console.log(`[sponsor] ${new Date().toISOString()} ${outcome} owner=${owner} ${detail}`.trim());
}

export async function GET() {
  const kp = loadSponsor();
  return json({ enabled: !!kp, sponsor: kp ? kp.publicKey.toBase58() : null });
}

export async function POST(req: NextRequest) {
  const kp = loadSponsor();
  if (!kp) return json({ error: 'sponsor_disabled' }, 503);

  const origin = req.headers.get('origin');
  if (origin && !allowedOrigins().includes(origin)) return json({ error: 'origin_not_allowed' }, 403);

  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unknown';
  if (limited(`ip:${ip}`, 20, 60_000)) return json({ error: 'rate_limited' }, 429);

  let tx: Transaction;
  try {
    const body = (await req.json()) as { tx?: unknown };
    if (typeof body.tx !== 'string' || body.tx.length > 2_000) return json({ error: 'bad_request' }, 400);
    tx = Transaction.from(Buffer.from(body.tx, 'base64'));
  } catch {
    return json({ error: 'bad_request' }, 400);
  }

  const reason = validateSponsoredTx(tx, kp.publicKey);
  const owner = tx.compileMessage().accountKeys[1]?.toBase58() ?? 'unknown';
  if (reason) { log('reject', owner, reason); return json({ error: 'not_sponsorable', reason }, 400); }
  if (limited(`owner:${owner}`, 10, 10 * 60_000)) return json({ error: 'rate_limited' }, 429);

  const connection = new Connection(process.env.HELIUS_RPC_URL || 'https://api.mainnet-beta.solana.com', 'processed');
  try {
    const balance = await connection.getBalance(new PublicKey(owner), 'processed');
    if (balance >= MIN_SOL_FOR_CLOSE) {
      log('reject', owner, 'owner can pay');
      return json({ error: 'not_needed' }, 400);
    }
    const simReason = await simulateSponsorSafe(connection, tx, kp.publicKey);
    if (simReason) { log('reject', owner, simReason.slice(0, 200)); return json({ error: 'simulation_failed' }, 400); }
  } catch (e) {
    log('rpc_error', owner, e instanceof Error ? e.message.slice(0, 120) : '');
    return json({ error: 'rpc_unavailable' }, 503);
  }

  tx.partialSign(kp);
  log('signed', owner);
  return json({ tx: tx.serialize({ requireAllSignatures: false, verifySignatures: false }).toString('base64') });
}
