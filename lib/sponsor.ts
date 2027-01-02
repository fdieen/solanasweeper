import {
  ComputeBudgetProgram, PublicKey, SystemProgram, Transaction, type Connection,
} from '@solana/web3.js';
import { TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID } from '@solana/spl-token';
import { REFERRER_BPS, MIN_REFERRER_LAMPORTS } from './fees.ts';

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
/**
 * Wat de owner minstens overhoudt bovenop de terugbetaling. Zonder deze marge zouden we
 * een transactie sponsoren waar de gebruiker netto niets aan overhoudt: de rent gaat er
 * dan in zijn geheel weer uit als netwerkfee.
 */
export const SPONSOR_MIN_RENT_MARGIN = 5_000;

/** Netwerkfee van een tx zoals het netwerk rekent: 5000/handtekening + priority fee. */
export function networkFeeLamports(numSignatures: number, cuLimit: number, cuPrice: number): number {
  return BASE_FEE_PER_SIGNATURE * numSignatures + Math.ceil((cuLimit * cuPrice) / 1_000_000);
}

const TOKEN_PROGRAMS = [TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID];
const IX_CLOSE_ACCOUNT = 9;
const IX_WITHDRAW_EXCESS = 38;
/** Token-2022 TransferFeeExtension (26) → HarvestWithheldTokensToMint (4). Permissionless. */
const IX_TRANSFER_FEE_EXT = 26;
const IX_HARVEST_TO_MINT = 4;
const SYSTEM_IX_TRANSFER = 2;

/**
 * De compute-budget-waarden zoals ze in DEZE tx staan. Staat er geen SetComputeUnitLimit,
 * dan rekent het netwerk met zijn eigen default; staat er geen SetComputeUnitPrice, dan is
 * de priority fee nul. Exact dezelfde waarden gaan in networkFeeLamports, zodat de
 * terugbetaling hoort bij de instructies die ook echt verstuurd worden.
 * Data-layout: [2, u32 units] = SetComputeUnitLimit, [3, u64 microLamports] = SetComputeUnitPrice.
 */
export function readComputeBudget(tx: Transaction): { limit: number; price: number } {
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

/**
 * Wat de owner de sponsor terugbetaalt voor DEZE tx: het werkelijke aantal handtekeningen
 * van het gecompileerde bericht maal 5000, plus de priority fee uit de ComputeBudget-
 * instructies. Geen vast bedrag: een batch met een hoge priority fee kost de sponsor meer
 * dan een rustige batch, en dat hoort dezelfde transactie terug te betalen.
 *
 * Let op de volgorde bij het bouwen: het aantal handtekeningen hangt af van de fee payer,
 * dus zet tx.feePayer op de sponsor vóórdat je dit aanroept (zie sponsorTransaction).
 */
export function sponsorRefundLamports(tx: Transaction): number {
  const { limit, price } = readComputeBudget(tx);
  let numSignatures = 2; // sponsor + owner, het enige geldige geval in deze modus
  try {
    numSignatures = tx.compileMessage().header.numRequiredSignatures;
  } catch {
    /* compileMessage kan alleen falen zonder blockhash; dan geldt de 2 hierboven */
  }
  return networkFeeLamports(numSignatures, limit, price);
}

/** Bedrag van een System-transfer ([u32 ix, u64 lamports]). */
function transferLamports(data: Uint8Array): number {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  return Number(view.getBigUint64(4, true));
}

function setTransferLamports(data: Uint8Array, lamports: number): void {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  view.setBigUint64(4, BigInt(lamports), true);
}

/** De terugbetalings-instructie (System-transfer owner → sponsor) in deze tx, of -1. */
function refundIxIndex(tx: Transaction, sponsor: PublicKey): number {
  return tx.instructions.findIndex((ix) => ix.programId.equals(SystemProgram.programId)
    && ix.data.length === 12
    && ix.keys.length === 2
    && ix.keys[1].pubkey.equals(sponsor));
}

/** Priority fee aftoppen: die schiet de sponsor voor. */
function capPriorityFee(tx: Transaction): void {
  for (const ix of tx.instructions) {
    if (!ix.programId.equals(ComputeBudgetProgram.programId) || ix.data[0] !== 3) continue;
    const view = new DataView(ix.data.buffer, ix.data.byteOffset, ix.data.byteLength);
    if (Number(view.getBigUint64(1, true)) > SPONSOR_MAX_CU_PRICE) {
      view.setBigUint64(1, BigInt(SPONSOR_MAX_CU_PRICE), true);
    }
  }
}

/**
 * Maakt van een sweep-tx een gesponsorde tx: sponsor als fee payer en een terugbetaling
 * owner → sponsor als laatste instructie (na de closes, dus de owner heeft dan de rent).
 * Roep dit aan op de tx zoals buildSweepTransaction 'm bouwde, vóór het tekenen.
 */
export function sponsorTransaction(tx: Transaction, owner: PublicKey, sponsor: PublicKey): Transaction {
  capPriorityFee(tx);
  // Eerst de fee payer, dan pas rekenen: de fee payer bepaalt het aantal handtekeningen.
  tx.feePayer = sponsor;
  const refund = sponsorRefundLamports(tx);
  tx.add(SystemProgram.transfer({ fromPubkey: owner, toPubkey: sponsor, lamports: refund }));
  // De transfer hoort geen ondertekenaar toe te voegen (de owner tekent al voor de closes),
  // maar borg dat: komt er toch een handtekening bij, dan klopt het bedrag niet meer.
  resyncSponsorRefund(tx, sponsor);
  return tx;
}

/**
 * Herberekent de terugbetaling op een al gebouwde gesponsorde tx en zet het nieuwe bedrag
 * erin. Nodig zodra de tx na het bouwen nog verandert — bij een retry krijgt hij een verse
 * blockhash en kan de priority fee opnieuw bepaald zijn. Het bedrag moet horen bij de tx
 * die daadwerkelijk verstuurd wordt, niet bij de versie waarmee we begonnen.
 * Geeft het (eventueel bijgewerkte) bedrag terug; -1 als er geen terugbetaling in staat.
 */
export function resyncSponsorRefund(tx: Transaction, sponsor: PublicKey): number {
  const i = refundIxIndex(tx, sponsor);
  if (i < 0) return -1;
  const expected = sponsorRefundLamports(tx);
  if (transferLamports(tx.instructions[i].data) !== expected) {
    setTransferLamports(tx.instructions[i].data, expected);
  }
  return expected;
}

/** De token-accounts die deze tx sluit of leeghaalt; de server toetst daar de rent op. */
export function closedAccountsOf(tx: Transaction): PublicKey[] {
  const out: PublicKey[] = [];
  for (const ix of tx.instructions) {
    if (!TOKEN_PROGRAMS.some((p) => ix.programId.equals(p))) continue;
    if (ix.data.length !== 1) continue;
    if (ix.data[0] !== IX_CLOSE_ACCOUNT && ix.data[0] !== IX_WITHDRAW_EXCESS) continue;
    if (ix.keys[0]) out.push(ix.keys[0].pubkey);
  }
  return out;
}

/** Wat de server nodig heeft om een gesponsorde tx te kunnen beoordelen. */
export type SponsorAllowlist = {
  sponsor: PublicKey;
  /** NEXT_PUBLIC_FEE_WALLET. Zonder dit adres is geen enkele fee-transfer toegestaan. */
  feeWallet: PublicKey | null;
};

/**
 * Controleert of een tx veilig te sponsoren is. Geeft null of een korte reden.
 *
 * Dit is een allowlist, geen blocklist: élke instructie moet expliciet langs een van de
 * takken hieronder komen, en alles wat daar niet in past wordt geweigerd. De reden die
 * teruggegeven wordt bevat alleen publieke adressen en een korte omschrijving — nooit de
 * transactie zelf en nooit iets uit de sleutel.
 *
 * Regels:
 *  - fee payer = sponsor, precies 2 handtekeningen (sponsor + owner);
 *  - ComputeBudget: alleen SetComputeUnitLimit/Price, elk hooguit één keer, binnen grenzen;
 *  - Token/Token-2022: CloseAccount en WithdrawExcessLamports met de wallet van de
 *    gebruiker als destination én owner, plus de permissionless harvest-instructie die
 *    nodig is om een Token-2022-account met withheld fees überhaupt te kunnen sluiten;
 *  - System: alleen Transfer vanaf de owner, en alleen naar de fee-wallet, de referrer
 *    of de sponsor; de terugbetaling aan de sponsor moet precies het verwachte bedrag zijn;
 *  - de sponsor komt nergens anders voor dan als fee payer en als ontvanger van die
 *    terugbetaling;
 *  - minstens één close of withdraw-excess: we sponsoren alleen het terughalen van rent.
 */
export function validateSponsoredTx(tx: Transaction, allow: SponsorAllowlist): string | null {
  const { sponsor, feeWallet } = allow;
  if (!tx.feePayer || !tx.feePayer.equals(sponsor)) return 'fee payer is not the sponsor';
  let message;
  try { message = tx.compileMessage(); } catch { return 'cannot compile message'; }
  if (message.header.numRequiredSignatures !== 2) return 'expected exactly two signers';
  const owner = message.accountKeys[1];
  if (!owner || owner.equals(sponsor)) return 'owner missing';
  if (feeWallet && feeWallet.equals(sponsor)) return 'fee wallet is the sponsor';

  let reclaims = 0;
  let sawCuLimit = false;
  let sawCuPrice = false;
  let refundCount = 0;
  let refundLamports = 0;
  let feeCount = 0;
  let feeLamports = 0;
  let referrerCount = 0;
  let referrerLamports = 0;

  for (const ix of tx.instructions) {
    const pid = ix.programId;
    const keys = ix.keys.map((k) => k.pubkey);
    const d = ix.data;

    if (pid.equals(ComputeBudgetProgram.programId)) {
      const view = new DataView(d.buffer, d.byteOffset, d.byteLength);
      if (d[0] === 2 && d.length === 5) {
        if (sawCuLimit) return 'duplicate compute limit';
        sawCuLimit = true;
        if (view.getUint32(1, true) > SPONSOR_MAX_CU_LIMIT) return 'compute limit too high';
      } else if (d[0] === 3 && d.length === 9) {
        if (sawCuPrice) return 'duplicate priority fee';
        sawCuPrice = true;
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
      if (pid.equals(TOKEN_2022_PROGRAM_ID) && d.length === 2
        && d[0] === IX_TRANSFER_FEE_EXT && d[1] === IX_HARVEST_TO_MINT) {
        continue; // harvest: verplaatst alleen tokens naar de mint, raakt geen SOL
      }
      return 'token instruction not allowed';
    }

    if (pid.equals(SystemProgram.programId)) {
      const view = new DataView(d.buffer, d.byteOffset, d.byteLength);
      if (d.length !== 12 || view.getUint32(0, true) !== SYSTEM_IX_TRANSFER) {
        return 'system instruction not allowed';
      }
      // [from, to]: alleen de owner betaalt. De sponsor mag nooit de bron zijn.
      if (keys.length !== 2) return 'transfer must have two accounts';
      if (!keys[0].equals(owner)) return 'transfer must come from the owner';
      const lamports = transferLamports(d);
      const to = keys[1];
      if (to.equals(sponsor)) {
        refundCount++;
        refundLamports += lamports;
      } else if (feeWallet && to.equals(feeWallet)) {
        feeCount++;
        feeLamports += lamports;
      } else if (to.equals(owner)) {
        return 'transfer to the owner not allowed';
      } else {
        // Het enige overige adres dat geld mag ontvangen is de referrer (lib/fees).
        referrerCount++;
        referrerLamports += lamports;
      }
      continue;
    }

    return `program not allowed: ${pid.toBase58()}`;
  }

  if (reclaims === 0) return 'nothing to reclaim';

  // De terugbetaling: precies één, precies het bedrag dat bij deze tx hoort. Te laag laat
  // de sponsor betalen, te hoog laat de gebruiker te veel betalen — beide afwijzen.
  if (refundCount !== 1) return 'expected exactly one refund to the sponsor';
  if (refundLamports !== sponsorRefundLamports(tx)) return 'refund is not the expected amount';

  // Fee-split: hooguit één transfer naar de fee-wallet, en een referrer alleen náást die
  // fee-wallet en met het aandeel dat splitFee zou uitrekenen (anders kan elk willekeurig
  // adres meeliften op een gesponsorde transactie).
  if (feeCount > 1) return 'duplicate fee transfer';
  if (referrerCount > 1) return 'more than one other recipient';
  if (referrerCount === 1) {
    if (!feeWallet) return 'fee wallet not configured';
    if (feeCount !== 1) return 'referrer without a fee transfer';
    if (referrerLamports < MIN_REFERRER_LAMPORTS) return 'referrer share too small';
    const total = feeLamports + referrerLamports;
    if (referrerLamports !== Math.floor((total * REFERRER_BPS) / 10_000)) {
      return 'referrer share does not match the split';
    }
  }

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
  readonly code: string;
  constructor(code: string) {
    super('We could not cover the network fee right now. Add about 0.0005 SOL to your wallet and try again.');
    this.name = 'SponsorError';
    this.code = code;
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
