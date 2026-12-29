import {
  ComputeBudgetProgram, PublicKey, SystemProgram, Transaction, type Connection,
} from '@solana/web3.js';
import { TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID } from '@solana/spl-token';

/**
 * Fee Payer mode ("we pay the network fee").
 *
 * Een wallet zonder SOL kan geen transactie betalen, ook al zit er rent in zijn lege
 * accounts. In deze modus is een sponsor-wallet van SolanaSweeper de fee payer, en
 * betaalt dezelfde transactie dat netwerkfee terug uit de vrijgekomen rent (een gewone
 * System-transfer owner → sponsor, ná de closes). Lukt de transactie, dan staat de
 * sponsor op nul; geen opslag, geen marge.
 *
 * Dit bestand wordt door client én server gebruikt: de client bouwt zo, de server
 * (app/api/sponsor) tekent alleen wat validateSponsoredTx goedkeurt én wat in een
 * simulatie de sponsor niet armer maakt.
 */

export const BASE_FEE_PER_SIGNATURE = 5_000;
/** Bovengrens voor de priority fee in een gesponsorde tx (die schiet de sponsor voor). */
export const SPONSOR_MAX_CU_PRICE = 200_000; // microLamports per CU
export const SPONSOR_MAX_CU_LIMIT = 400_000;
/** Kleine buffer bovenop het exacte netwerkfee, voor afronding. Gaat naar de sponsor. */
export const SPONSOR_REIMBURSE_BUFFER = 0;

/** Netwerkfee van een tx zoals het netwerk rekent: 5000/handtekening + priority fee. */
export function networkFeeLamports(numSignatures: number, cuLimit: number, cuPrice: number): number {
  return BASE_FEE_PER_SIGNATURE * numSignatures + Math.ceil((cuLimit * cuPrice) / 1_000_000);
}

function readComputeBudget(tx: Transaction): { limit: number; price: number } {
  let limit = 200_000; // runtime-default als er geen SetComputeUnitLimit is (ruim genomen)
  let price = 0;
  for (const ix of tx.instructions) {
    if (!ix.programId.equals(ComputeBudgetProgram.programId)) continue;
    const d = ix.data;
    const view = new DataView(d.buffer, d.byteOffset, d.byteLength);
    if (d[0] === 2 && d.length >= 5) limit = view.getUint32(1, true);
    else if (d[0] === 3 && d.length >= 9) price = Number(view.getBigUint64(1, true));
  }
  return { limit, price };
}

/** Wat de owner de sponsor moet terugbetalen voor deze tx (2 handtekeningen). */
export function reimbursementFor(tx: Transaction): number {
  const { limit, price } = readComputeBudget(tx);
  return networkFeeLamports(2, limit, price) + SPONSOR_REIMBURSE_BUFFER;
}

/**
 * Maakt van een sweep-tx een gesponsorde tx: sponsor als fee payer en een terugbetaling
 * owner → sponsor als laatste instructie (na de closes, dus de owner heeft dan de rent).
 * Roep dit aan op de tx zoals buildSweepTransaction 'm bouwde, vóór het tekenen.
 */
export function sponsorTransaction(tx: Transaction, owner: PublicKey, sponsor: PublicKey): Transaction {
  // Priority fee aftoppen: die schiet de sponsor voor.
  for (const ix of tx.instructions) {
    if (!ix.programId.equals(ComputeBudgetProgram.programId) || ix.data[0] !== 3) continue;
    const view = new DataView(ix.data.buffer, ix.data.byteOffset, ix.data.byteLength);
    if (Number(view.getBigUint64(1, true)) > SPONSOR_MAX_CU_PRICE) {
      view.setBigUint64(1, BigInt(SPONSOR_MAX_CU_PRICE), true);
    }
  }
  tx.add(SystemProgram.transfer({ fromPubkey: owner, toPubkey: sponsor, lamports: reimbursementFor(tx) }));
  tx.feePayer = sponsor;
  return tx;
}

const TOKEN_PROGRAMS = [TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID];
const IX_CLOSE_ACCOUNT = 9;
const IX_WITHDRAW_EXCESS = 38;
/** Token-2022 TransferFeeExtension (26) → HarvestWithheldTokensToMint (4). Permissionless. */
const IX_TRANSFER_FEE_EXT = 26;
const IX_HARVEST_TO_MINT = 4;
const SYSTEM_IX_TRANSFER = 2;

/**
 * Controleert of een tx veilig te sponsoren is. Geeft null of een korte reden.
 * Regels:
 *  - fee payer = sponsor, precies 2 handtekeningen (sponsor + owner);
 *  - alleen ComputeBudget (limiet/prijs binnen grenzen), Token/Token-2022 (close,
 *    withdraw-excess naar de owner, harvest) en System-transfers vanaf de owner;
 *  - minstens één close of withdraw-excess: we sponsoren alleen het terughalen van rent;
 *  - de sponsor komt in geen enkele instructie voor, behalve als ontvanger van een transfer;
 *  - de transfers naar de sponsor dekken het netwerkfee van deze tx.
 */
export function validateSponsoredTx(tx: Transaction, sponsor: PublicKey): string | null {
  if (!tx.feePayer || !tx.feePayer.equals(sponsor)) return 'fee payer is not the sponsor';
  let message;
  try { message = tx.compileMessage(); } catch { return 'cannot compile message'; }
  if (message.header.numRequiredSignatures !== 2) return 'expected exactly two signers';
  const owner = message.accountKeys[1];
  if (!owner || owner.equals(sponsor)) return 'owner missing';

  let reclaims = 0;
  let toSponsor = 0;
  for (const ix of tx.instructions) {
    const pid = ix.programId;
    const keys = ix.keys.map((k) => k.pubkey);
    const d = ix.data;

    if (pid.equals(ComputeBudgetProgram.programId)) {
      const view = new DataView(d.buffer, d.byteOffset, d.byteLength);
      if (d[0] === 2 && d.length === 5) {
        if (view.getUint32(1, true) > SPONSOR_MAX_CU_LIMIT) return 'compute limit too high';
      } else if (d[0] === 3 && d.length === 9) {
        if (Number(view.getBigUint64(1, true)) > SPONSOR_MAX_CU_PRICE) return 'priority fee too high';
      } else return 'compute budget instruction not allowed';
      continue;
    }

    if (TOKEN_PROGRAMS.some((p) => pid.equals(p))) {
      if (keys.some((k) => k.equals(sponsor))) return 'sponsor used in token instruction';
      if ((d[0] === IX_CLOSE_ACCOUNT || d[0] === IX_WITHDRAW_EXCESS) && d.length === 1) {
        // [account, destination, authority]: rent gaat naar de owner, de owner tekent.
        if (keys.length !== 3 || !keys[1].equals(owner) || !keys[2].equals(owner)) {
          return 'close must pay the owner';
        }
        reclaims++;
        continue;
      }
      if (pid.equals(TOKEN_2022_PROGRAM_ID) && d[0] === IX_TRANSFER_FEE_EXT && d[1] === IX_HARVEST_TO_MINT) {
        continue; // harvest: verplaatst alleen tokens naar de mint, raakt geen SOL
      }
      return 'token instruction not allowed';
    }

    if (pid.equals(SystemProgram.programId)) {
      if (d.length !== 12 || new DataView(d.buffer, d.byteOffset, d.byteLength).getUint32(0, true) !== SYSTEM_IX_TRANSFER) {
        return 'system instruction not allowed';
      }
      if (keys.length !== 2 || !keys[0].equals(owner)) return 'transfer must come from the owner';
      const lamports = Number(new DataView(d.buffer, d.byteOffset, d.byteLength).getBigUint64(4, true));
      if (keys[1].equals(sponsor)) toSponsor += lamports;
      continue;
    }

    return `program not allowed: ${pid.toBase58()}`;
  }

  if (reclaims === 0) return 'nothing to reclaim';
  const { limit, price } = readComputeBudget(tx);
  if (toSponsor < networkFeeLamports(2, limit, price)) return 'reimbursement too low';
  return null;
}

/**
 * Laatste vangnet op de server: simuleer en eis dat de tx slaagt en dat de sponsor er
 * na afloop minstens evenveel lamports heeft als ervoor. Dat geldt los van hoe de
 * instructies eruitzien, dus ook als validateSponsoredTx iets over het hoofd ziet.
 */
export async function simulateSponsorSafe(
  connection: Connection, tx: Transaction, sponsor: PublicKey,
): Promise<string | null> {
  const before = await connection.getBalance(sponsor, 'processed');
  const sim = await connection.simulateTransaction(tx.compileMessage(), undefined, [sponsor]);
  if (sim.value.err) {
    const logs = (sim.value.logs ?? []).filter((l) => /error|failed|insufficient/i.test(l)).slice(-2).join(' / ');
    return `simulation failed: ${JSON.stringify(sim.value.err)} ${logs}`.trim();
  }
  const after = sim.value.accounts?.[0]?.lamports;
  if (after == null) return 'simulation returned no sponsor balance';
  // Gemeten op mainnet: de balans na simulatie is al ná aftrek van het netwerkfee
  // (transfer 10.000 terug bij 10.000 fee → verschil 0). Dus strikt: na ≥ voor.
  if (after < before) return `sponsor would lose ${before - after} lamports`;
  return null;
}

/* ── Client ── */

/** Staat Fee Payer mode aan (SPONSOR_SECRET_KEY gezet)? Geeft de sponsor-key of null. */
export async function fetchSponsor(): Promise<PublicKey | null> {
  try {
    const res = await fetch('/api/sponsor', { cache: 'no-store' });
    if (!res.ok) return null;
    const body = (await res.json()) as { enabled?: boolean; sponsor?: string | null };
    return body.enabled && body.sponsor ? new PublicKey(body.sponsor) : null;
  } catch {
    return null;
  }
}

export class SponsorError extends Error {
  constructor(public code: string) {
    super('We could not cover the network fee right now. Add about 0.0005 SOL to your wallet and try again.');
    this.name = 'SponsorError';
  }
}

/** Laat de server als fee payer meetekenen. De tx moet zijn definitieve blockhash al hebben. */
export async function cosignWithSponsor(tx: Transaction): Promise<Transaction> {
  const res = await fetch('/api/sponsor', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ tx: tx.serialize({ requireAllSignatures: false, verifySignatures: false }).toString('base64') }),
  });
  const body = (await res.json().catch(() => ({}))) as { tx?: string; error?: string };
  if (!res.ok || !body.tx) throw new SponsorError(body.error ?? `http_${res.status}`);
  return Transaction.from(Buffer.from(body.tx, 'base64'));
}
