import { NextRequest } from 'next/server';
import { Connection, Keypair, PublicKey, Transaction } from '@solana/web3.js';
import {
  validateSponsoredTx, simulateSponsorSafe, sponsorRefundLamports, closedAccountsOf,
  SPONSOR_MIN_RENT_MARGIN,
} from '@/lib/sponsor';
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
 *  1. validateSponsoredTx hem goedkeurt — een allowlist per instructie, met de
 *     terugbetaling op precies het bedrag dat bij déze tx hoort;
 *  2. de owner te weinig SOL heeft om zelf te betalen (we sponsoren alleen wie het nodig heeft);
 *  3. de rent die deze tx vrijmaakt minstens de terugbetaling + SPONSOR_MIN_RENT_MARGIN is
 *     (anders houdt de gebruiker er netto niets aan over);
 *  4. een simulatie slaagt en de sponsor er niet op achteruitgaat.
 * De server verstuurt niets: de client laat de owner tekenen en verstuurt zelf.
 *
 * Wat hier NOOIT in de logs komt: de sleutel en de transactie zelf. Een afwijzing logt
 * alleen het publieke owner-adres en een korte reden uit validateSponsoredTx.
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

/** De publieke fee-wallet; de allowlist laat alleen hiernaartoe een fee-transfer toe. */
function feeWallet(): PublicKey | null {
  const raw = process.env.NEXT_PUBLIC_FEE_WALLET?.trim();
  if (!raw) return null;
  try {
    return new PublicKey(raw);
  } catch {
    console.error('[sponsor] NEXT_PUBLIC_FEE_WALLET is not a valid address');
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

/* Rate-limit per IP en per wallet (in-memory, best effort per instance).
 * Per IP: een burst van batches uit één sweep moet erdoor kunnen, een scraper niet.
 * Per wallet: een wallet heeft aan een paar sweeps per kwartier ruim genoeg; dit houdt
 * iemand die steeds nieuwe varianten probeert uit de simulatie (die kost een RPC-ronde). */
const IP_MAX = 20;
const IP_WINDOW_MS = 60_000;
const WALLET_MAX = 10;
const WALLET_WINDOW_MS = 10 * 60_000;

const hits = new Map<string, number[]>();
function limited(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  hits.set(key, recent);
  // Oude sleutels opruimen, anders groeit de map op een lang levende instance door.
  if (hits.size > 5_000) {
    for (const [k, v] of hits) if (v.every((t) => now - t >= windowMs)) hits.delete(k);
  }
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

  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim()
    || req.headers.get('x-real-ip')
    || 'unknown';
  if (limited(`ip:${ip}`, IP_MAX, IP_WINDOW_MS)) return json({ error: 'rate_limited' }, 429);

  let tx: Transaction;
  try {
    const body = (await req.json()) as { tx?: unknown };
    if (typeof body.tx !== 'string' || body.tx.length > 2_000) return json({ error: 'bad_request' }, 400);
    tx = Transaction.from(Buffer.from(body.tx, 'base64'));
  } catch {
    return json({ error: 'bad_request' }, 400);
  }

  // Het owner-adres komt uit het gecompileerde bericht, dus we hebben het ook als de
  // allowlist de tx afwijst — handig om te zien wélke wallet tegen een regel aanloopt.
  let owner = 'unknown';
  try { owner = tx.compileMessage().accountKeys[1]?.toBase58() ?? 'unknown'; } catch { /* ongeldig */ }

  // Rate-limit per wallet vóór de allowlist: ook afgewezen pogingen moeten tellen,
  // anders is de teller te omzeilen door steeds iets ongeldigs te sturen.
  if (owner !== 'unknown' && limited(`owner:${owner}`, WALLET_MAX, WALLET_WINDOW_MS)) {
    return json({ error: 'rate_limited' }, 429);
  }

  const reason = validateSponsoredTx(tx, { sponsor: kp.publicKey, feeWallet: feeWallet() });
  if (reason) { log('reject', owner, reason); return json({ error: 'not_sponsorable', reason }, 400); }

  const refund = sponsorRefundLamports(tx);
  const connection = new Connection(process.env.HELIUS_RPC_URL || 'https://api.mainnet-beta.solana.com', 'processed');
  try {
    const balance = await connection.getBalance(new PublicKey(owner), 'processed');
    if (balance >= MIN_SOL_FOR_CLOSE) {
      log('reject', owner, 'owner can pay');
      return json({ error: 'not_needed' }, 400);
    }

    // De rent die deze tx vrijmaakt, uit de accounts die hij sluit. Moet de terugbetaling
    // dekken plus een marge, anders sponsoren we een sweep die de gebruiker niets oplevert.
    const closing = closedAccountsOf(tx);
    const infos = await connection.getMultipleAccountsInfo(closing, 'processed');
    const rent = infos.reduce((s, a) => s + (a?.lamports ?? 0), 0);
    if (rent < refund + SPONSOR_MIN_RENT_MARGIN) {
      log('reject', owner, `rent ${rent} below refund ${refund} + margin`);
      return json({ error: 'not_worth_sponsoring' }, 400);
    }

    const simReason = await simulateSponsorSafe(connection, tx, kp.publicKey);
    if (simReason) { log('reject', owner, simReason.slice(0, 200)); return json({ error: 'simulation_failed' }, 400); }
  } catch (e) {
    log('rpc_error', owner, e instanceof Error ? e.message.slice(0, 120) : '');
    return json({ error: 'rpc_unavailable' }, 503);
  }

  tx.partialSign(kp);
  log('signed', owner, `refund=${refund}`);
  return json({
    tx: tx.serialize({ requireAllSignatures: false, verifySignatures: false }).toString('base64'),
    refundLamports: refund,
  });
}
