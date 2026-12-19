import { NextRequest } from 'next/server';
import { Connection, Keypair, PublicKey, Transaction } from '@solana/web3.js';
import { MAX_SPONSORED_TX_PER_REQUEST, validateSponsoredTransaction } from '@/lib/sponsor';

export const runtime = 'nodejs';

/**
 * Tekent als feePayer mee voor Fun Mode-sweeps van wallets zonder SOL (zie lib/sponsor.ts).
 *
 * Vereist op de server:
 *  - SPONSOR_SECRET_KEY: geheime sleutel van de SPONSOR-wallet (niet de fee-wallet). Twee vormen werken: de
 *    base58-tekst die Phantom bij "Export private key" toont, of een JSON-array van 64 bytes
 *    (een solana-keygen-bestand). SERVER-ONLY, nooit NEXT_PUBLIC_, nooit committen.
 *  - HELIUS_RPC_URL: zelfde RPC als /api/rpc.
 * De publieke sleutel moet gelijk zijn aan NEXT_PUBLIC_SPONSOR_WALLET en mag NIET de
 * fee-wallet zijn; anders staat de route uit.
 *
 * Volgorde per transactie: decoderen → valideren → simuleren → meetekenen → versturen.
 * Alles wat niet door validateSponsoredTransaction komt, wordt niet getekend.
 */

let cachedSponsor: Keypair | null | undefined;

const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

/** Kleine base58-decoder, zodat de route niet leunt op een transitieve dependency. */
function decodeBase58(text: string): Uint8Array {
  let n = BigInt(0);
  for (const ch of text) {
    const v = B58.indexOf(ch);
    if (v < 0) throw new Error('invalid base58');
    n = n * BigInt(58) + BigInt(v);
  }
  const bytes: number[] = [];
  while (n > BigInt(0)) {
    bytes.unshift(Number(n % BigInt(256)));
    n /= BigInt(256);
  }
  for (const ch of text) {
    if (ch !== '1') break;
    bytes.unshift(0);
  }
  return Uint8Array.from(bytes);
}

function parseSecretKey(raw: string): Uint8Array {
  const trimmed = raw.trim();
  return trimmed.startsWith('[')
    ? Uint8Array.from(JSON.parse(trimmed) as number[])
    : decodeBase58(trimmed);
}

function loadSponsor(): Keypair | null {
  if (cachedSponsor !== undefined) return cachedSponsor;
  cachedSponsor = null;
  try {
    const raw = process.env.SPONSOR_SECRET_KEY;
    const sponsorWallet = process.env.NEXT_PUBLIC_SPONSOR_WALLET;
    const feeWallet = process.env.NEXT_PUBLIC_FEE_WALLET;
    if (!raw || !sponsorWallet) return null;
    const kp = Keypair.fromSecretKey(parseSecretKey(raw));
    if (!kp.publicKey.equals(new PublicKey(sponsorWallet))) {
      console.error('[sponsor] SPONSOR_SECRET_KEY does not match NEXT_PUBLIC_SPONSOR_WALLET; sponsoring disabled');
      return null;
    }
    if (feeWallet && kp.publicKey.equals(new PublicKey(feeWallet))) {
      console.error('[sponsor] the sponsor must not be the fee wallet; sponsoring disabled');
      return null;
    }
    cachedSponsor = kp;
  } catch {
    console.error('[sponsor] SPONSOR_SECRET_KEY is not a valid key; sponsoring disabled');
  }
  return cachedSponsor;
}

/* Rate-limit per eigenaar en per IP (in-memory, per serverless instance). Ruim genoeg voor
 * een echte sweep in batches, krap genoeg dat herhaald falen de sponsor weinig kost. */
const WINDOW_MS = 10 * 60_000;
const MAX_TX_PER_OWNER = 24;
const MAX_TX_PER_IP = 48;
const hits = new Map<string, number[]>();

function allow(key: string, max: number, n: number): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length + n > max) {
    hits.set(key, recent);
    return false;
  }
  for (let i = 0; i < n; i++) recent.push(now);
  hits.set(key, recent);
  return true;
}

type Result = { signature: string } | { error: string };

export async function POST(req: NextRequest) {
  const sponsor = loadSponsor();
  const rpcUrl = process.env.HELIUS_RPC_URL;
  if (!sponsor || !rpcUrl) return Response.json({ error: 'sponsoring_unavailable' }, { status: 503 });

  let body: { transactions?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'bad_request' }, { status: 400 });
  }
  const encoded = body.transactions;
  if (
    !Array.isArray(encoded) ||
    encoded.length === 0 ||
    encoded.length > MAX_SPONSORED_TX_PER_REQUEST ||
    !encoded.every((t) => typeof t === 'string' && t.length < 4_000)
  ) {
    return Response.json({ error: 'bad_request' }, { status: 400 });
  }

  // Eerst alles decoderen en valideren; één afwijkende transactie = hele verzoek weigeren.
  const txs: Transaction[] = [];
  let owner: PublicKey | null = null;
  for (const b64 of encoded as string[]) {
    let tx: Transaction;
    try {
      tx = Transaction.from(Buffer.from(b64, 'base64'));
    } catch {
      return Response.json({ error: 'undecodable' }, { status: 400 });
    }
    const v = validateSponsoredTransaction(tx, sponsor.publicKey);
    if (!v.ok) return Response.json({ error: v.reason }, { status: 400 });
    if (owner && !owner.equals(v.owner)) return Response.json({ error: 'mixed_owners' }, { status: 400 });
    owner = v.owner;
    txs.push(tx);
  }

  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  if (!allow(`ip:${ip}`, MAX_TX_PER_IP, txs.length) || !allow(`owner:${owner!.toBase58()}`, MAX_TX_PER_OWNER, txs.length)) {
    return Response.json({ error: 'rate_limited' }, { status: 429 });
  }

  const connection = new Connection(rpcUrl, 'confirmed');
  const results: Result[] = [];
  for (const tx of txs) {
    try {
      // Simuleren vóór het tekenen: een transactie die faalt, kost de sponsor geld.
      const sim = await connection.simulateTransaction(tx);
      if (sim.value.err) {
        results.push({ error: 'simulation_failed' });
        continue;
      }
      tx.partialSign(sponsor);
      const signature = await connection.sendRawTransaction(tx.serialize(), {
        skipPreflight: true, // net gesimuleerd
        maxRetries: 3,
      });
      results.push({ signature });
    } catch (e) {
      console.error('[sponsor] send failed', e);
      results.push({ error: 'send_failed' });
    }
  }

  return Response.json({ results });
}
