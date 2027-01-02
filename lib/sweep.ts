/**
 * Sweep-logica voor Fun Mode (close-only).
 * ----------------------------------------
 * Drie verbeteringen t.o.v. lib/funMode.ts:
 *  1. Verse state vlak vóór het bouwen van de tx (filtert al-gesloten / niet-lege accounts)
 *  2. Token-2022 withheld fees harvesten vóór closeAccount. lib/funMode.ts sloeg zulke
 *     accounts stilzwijgend over (filterClosable), waardoor die rent bleef staan.
 *  3. Preflight: saldo-check + simulatie vóór ondertekenen, met split-retry — een batch
 *     die faalt wordt gehalveerd i.p.v. in zijn geheel overgeslagen.
 *
 * Aangepast t.o.v. de aangeleverde versie, om te passen op deze codebase:
 *  - FEE_BPS komt uit lib/pricing (één bron van waarheid), niet hardcoded 500.
 *  - De fee-wallet komt als parameter mee uit NEXT_PUBLIC_FEE_WALLET i.p.v. een
 *    hardcoded adres, zodat een andere env niet stil naar de verkeerde wallet betaalt.
 *  - De fee loopt via addFeeInstructions, zodat de 25%-referral-split in dezelfde
 *    transactie blijft werken. Een kale transfer naar de fee-wallet zou het
 *    referral-programma stilzwijgend uitschakelen.
 *  - Meldingen in het Engels, net als de rest van de UI.
 *  - executeSweep is vervangen door planSweep: die tekent niet zelf, maar levert
 *    kant-en-klare transacties op. FunMode tekent ze in één keer met
 *    signAllTransactions (één wallet-approval i.p.v. één per batch), en dat kan
 *    alleen als preflight en split-retry vóór het tekenen gebeuren.
 */

import {
  Connection,
  PublicKey,
  Transaction,
  VersionedTransaction,
  ComputeBudgetProgram,
  TransactionInstruction,
  LAMPORTS_PER_SOL,
  type Blockhash,
} from '@solana/web3.js';
import {
  TOKEN_PROGRAM_ID,
  TOKEN_2022_PROGRAM_ID,
  AccountLayout,
  ExtensionType,
  getExtensionData,
  createCloseAccountInstruction,
  createHarvestWithheldTokensToMintInstruction,
} from '@solana/spl-token';
import { addFeeInstructions } from './fees';
import { FEE_BPS } from './pricing';
import { getPriorityFee } from './priorityFee';
import {
  sponsorTransaction, SponsorError, sponsorRefundLamports, SPONSOR_MIN_RENT_MARGIN,
} from './sponsor';
import type { ConfirmOutcome } from './solanaProxy';
import { CLOSE_FEE_ENABLED, MIN_EXCESS_LAMPORTS, TOKEN_ACCOUNT_SIZE, rawHasForeignCloseAuthority } from './funMode';

/* ── Config ── */
// Rent-exempt minimum van een lege wallet (329.600 lamports sinds stap 3) plus marge. Samen met de
// tx-fee (≤ ~85.000) blijft dit onder MIN_SOL_FOR_CLOSE, zodat wat de UI toelaat ook preflight haalt.
const MIN_WALLET_RESERVE = 400_000;
const CLOSES_PER_TX_MAX = 17;         // bewezen in productie
const CLOSES_PER_TX_WITH_HARVEST = 8; // harvest-ix kost extra ruimte
// Gesponsord: extra handtekening (64 B), sponsor-key (32 B) en een transfer erbij.
const SPONSORED_CLOSES_PER_TX_MAX = 14;
const SPONSORED_CLOSES_PER_TX_WITH_HARVEST = 6;
const MAX_SPLIT_DEPTH = 3;

/* ── Types ── */
/** Begin van de Token-2022-extensies: basisaccount (165 bytes) + account-type (1 byte). */
const TLV_OFFSET = 166;

export interface CloseableAccount {
  address: PublicKey;
  mint: PublicKey;
  programId: PublicKey;
  needsHarvest: boolean; // Token-2022 met withheld fees > 0
  rentLamports: number;
  /** Niet sluiten: alleen het rent-surplus opnemen (WithdrawExcessLamports). rentLamports = surplus. */
  excessOnly?: boolean;
}

export type SkipReason =
  | 'not_empty' | 'already_closed' | 'foreign_close_authority' | 'preflight_failed'
  /** Fee Payer mode: de rent van deze batch dekt de terugbetaling + marge niet. */
  | 'sponsor_not_worth_it';

export interface SkippedAccount {
  address: PublicKey;
  reason: SkipReason;
}

export interface ScanResult {
  closeable: CloseableAccount[];
  skipped: SkippedAccount[];
}

/* ── 1. Verse state ── */
/**
 * Haalt alle token accounts van de wallet op (Token + Token-2022) en houdt alleen
 * de écht lege over. Anders dan filterClosable in lib/funMode.ts worden Token-2022
 * accounts met withheld fees NIET overgeslagen: die krijgen needsHarvest, zodat
 * buildSweepTransaction er een harvest-instructie vóór de close zet.
 */
export async function scanCloseableAccounts(
  connection: Connection,
  owner: PublicKey,
): Promise<ScanResult> {
  const [legacy, t22] = await Promise.all([
    connection.getTokenAccountsByOwner(owner, { programId: TOKEN_PROGRAM_ID }, 'confirmed'),
    connection.getTokenAccountsByOwner(owner, { programId: TOKEN_2022_PROGRAM_ID }, 'confirmed'),
  ]);

  const closeable: CloseableAccount[] = [];
  const skipped: SkippedAccount[] = [];
  let rentMin: number | null = null;
  try { rentMin = await connection.getMinimumBalanceForRentExemption(TOKEN_ACCOUNT_SIZE); } catch { rentMin = null; }

  for (const { pubkey, account } of [...legacy.value, ...t22.value]) {
    const data = AccountLayout.decode(account.data);
    const isT22 = account.owner.equals(TOKEN_2022_PROGRAM_ID);

    if (data.amount !== BigInt(0)) {
      // Account dat de gebruiker houdt: alleen het rent-surplus opnemen, als dat er is.
      const surplus = rentMin == null ? 0 : account.lamports - rentMin;
      if (!isT22 && rentMin != null && data.isNativeOption === 0 && data.state !== 2 && surplus >= MIN_EXCESS_LAMPORTS) {
        closeable.push({
          address: pubkey, mint: new PublicKey(data.mint), programId: account.owner,
          needsHarvest: false, rentLamports: surplus, excessOnly: true,
        });
      } else {
        skipped.push({ address: pubkey, reason: 'not_empty' });
      }
      continue;
    }
    // Bevroren + leeg is gewoon sluitbaar, bij Token én Token-2022 (beide getoetst met een
    // mainnet-simulatie, ook met harvest vooraf). Daarom geen aparte check op data.state.
    if (rawHasForeignCloseAuthority(data)) { skipped.push({ address: pubkey, reason: 'foreign_close_authority' }); continue; }

    let needsHarvest = false;
    if (isT22) {
      // getExtensionData verwacht alleen de TLV-data (ná de 165 bytes + 1 byte account-type).
      // Met de volledige accountdata geeft hij altijd null en blijft de harvest achterwege.
      const ext = getExtensionData(ExtensionType.TransferFeeAmount, account.data.subarray(TLV_OFFSET));
      if (ext) needsHarvest = ext.readBigUInt64LE(0) > BigInt(0);
    }

    closeable.push({
      address: pubkey,
      mint: new PublicKey(data.mint),
      programId: account.owner,
      needsHarvest,
      rentLamports: account.lamports,
    });
  }

  return { closeable, skipped };
}

/**
 * Herbevestigt vlak vóór ondertekenen dat de accounts nog bestaan en leeg zijn.
 * Voorkomt InvalidAccountData bij gebruikers die snel achter elkaar sweepen.
 */
export async function refreshBatch(
  connection: Connection,
  batch: CloseableAccount[],
): Promise<CloseableAccount[]> {
  const infos = await connection.getMultipleAccountsInfo(batch.map((a) => a.address), 'processed');
  const needsMin = batch.some((a) => a.excessOnly);
  const rentMin = needsMin ? await connection.getMinimumBalanceForRentExemption(TOKEN_ACCOUNT_SIZE) : 0;
  const out: CloseableAccount[] = [];
  batch.forEach((a, i) => {
    const info = infos[i];
    if (!info || info.data.length === 0) return; // al gesloten
    if (!info.owner.equals(a.programId)) return; // verkeerd programma
    const data = AccountLayout.decode(info.data);
    if (a.excessOnly) {
      // Surplus opnieuw berekenen op de verse stand; te klein geworden → overslaan.
      const surplus = info.lamports - rentMin;
      if (data.state === 2 || data.isNativeOption !== 0 || surplus < MIN_EXCESS_LAMPORTS) return;
      out.push({ ...a, rentLamports: surplus });
      return;
    }
    if (rawHasForeignCloseAuthority(data)) return; // authority intussen gewijzigd
    if (data.amount === BigInt(0)) out.push(a);
  });
  return out;
}

/**
 * SPL Token WithdrawExcessLamports (discriminator 38, sinds p-token op mainnet):
 * verplaatst lamports boven het rent-minimum naar destination. Tokens en account blijven.
 * Accounts: source (w), destination (w), authority (signer) = de owner.
 */
export function withdrawExcessLamportsInstruction(
  source: PublicKey, owner: PublicKey, programId: PublicKey,
): TransactionInstruction {
  return new TransactionInstruction({
    programId,
    keys: [
      { pubkey: source, isSigner: false, isWritable: true },
      { pubkey: owner, isSigner: false, isWritable: true },
      { pubkey: owner, isSigner: true, isWritable: false },
    ],
    data: Buffer.from([38]),
  });
}

/* ── 2. Tx bouwen incl. harvest ── */
export function buildSweepTransaction(params: {
  owner: PublicKey;
  batch: CloseableAccount[];
  feeWallet: PublicKey | null;
  blockhash: Blockhash;
  referrer?: PublicKey | null;
  feeBps?: number;
  computeUnitPrice?: number;
  /** Fee Payer mode: deze wallet betaalt het netwerkfee, de tx betaalt het terug (lib/sponsor). */
  sponsor?: PublicKey | null;
}): Transaction {
  const {
    owner, batch, feeWallet, blockhash,
    referrer = null, feeBps = FEE_BPS, computeUnitPrice = 0, sponsor = null,
  } = params;

  const tx = new Transaction();
  tx.add(ComputeBudgetProgram.setComputeUnitLimit({ units: 6_000 * batch.length + 20_000 }));
  if (computeUnitPrice > 0) {
    tx.add(ComputeBudgetProgram.setComputeUnitPrice({ microLamports: computeUnitPrice }));
  }

  // Harvests groeperen per mint: één instructie neemt meerdere accounts van dezelfde mint mee.
  const harvestByMint = new Map<string, PublicKey[]>();
  for (const a of batch) {
    if (!a.needsHarvest) continue;
    const key = a.mint.toBase58();
    harvestByMint.set(key, [...(harvestByMint.get(key) ?? []), a.address]);
  }
  for (const [mint, sources] of harvestByMint) {
    tx.add(
      createHarvestWithheldTokensToMintInstruction(new PublicKey(mint), sources, TOKEN_2022_PROGRAM_ID),
    );
  }

  // closeAccount: rent gaat naar de owner zelf. Accounts die de gebruiker houdt: alleen
  // het surplus opnemen, het account en de tokens blijven staan.
  for (const a of batch) {
    tx.add(a.excessOnly
      ? withdrawExcessLamportsInstruction(a.address, owner, a.programId)
      : createCloseAccountInstruction(a.address, owner, owner, [], a.programId));
  }

  // Fee over de teruggewonnen rent van DEZE batch. addFeeInstructions splitst bij een
  // geldige referrer 25%/75% binnen dezelfde transactie — niet vervangen door een
  // kale transfer, anders vervalt de referral-uitbetaling.
  const batchGross = batch.reduce((s, a) => s + a.rentLamports, 0);
  const batchFee = Math.floor((batchGross * feeBps) / 10_000);
  if (CLOSE_FEE_ENABLED && feeWallet && batchFee > 0) {
    addFeeInstructions(tx, owner, feeWallet, batchFee, referrer);
  }

  tx.feePayer = owner;
  tx.recentBlockhash = blockhash;
  // Als laatste: de terugbetaling aan de sponsor komt ná de closes en de fee.
  if (sponsor) sponsorTransaction(tx, owner, sponsor);
  return tx;
}

export function chunkBatches(accounts: CloseableAccount[], sponsored = false): CloseableAccount[][] {
  // Accounts die harvest nodig hebben in kleinere batches (extra instructies per account)
  const plain = accounts.filter((a) => !a.needsHarvest);
  const harvest = accounts.filter((a) => a.needsHarvest);
  const perTx = sponsored ? SPONSORED_CLOSES_PER_TX_MAX : CLOSES_PER_TX_MAX;
  const perTxHarvest = sponsored ? SPONSORED_CLOSES_PER_TX_WITH_HARVEST : CLOSES_PER_TX_WITH_HARVEST;
  const out: CloseableAccount[][] = [];
  for (let i = 0; i < plain.length; i += perTx) {
    out.push(plain.slice(i, i + perTx));
  }
  for (let i = 0; i < harvest.length; i += perTxHarvest) {
    out.push(harvest.slice(i, i + perTxHarvest));
  }
  return out;
}

/* ── 3. Preflight ── */
export class PreflightError extends Error {
  constructor(
    public code: 'insufficient_sol' | 'simulation_failed' | 'rpc_unavailable',
    msg: string,
    public logs?: string[],
    /** Technische oorzaak voor sweep_events (nooit in de UI). Zonder dit veld logden we
     *  bij een preflight-fout alleen de UI-tekst en was niet te zien wát er faalde. */
    public detail?: string,
  ) {
    super(msg);
    this.name = 'PreflightError';
  }
}

/** Eén tekst voor de hele klasse "RPC deed het niet" — nooit rauwe JSON in de UI. */
export const FEE_ESTIMATE_MESSAGE = 'Could not estimate fee, please retry.';

const BASE_FEE_PER_SIGNATURE = 5_000;

/**
 * Priority fee uit de ComputeBudget-instructies van de tx zelf, zodat de fallback
 * niet te laag uitkomt bij een sweep met computeUnitPrice > 0.
 * Data-layout: [2, u32 units] = SetComputeUnitLimit, [3, u64 microLamports] = SetComputeUnitPrice.
 */
function priorityFeeLamports(tx: Transaction): number {
  let units = 0;
  let microLamports = 0;
  for (const ix of tx.instructions) {
    if (!ix.programId.equals(ComputeBudgetProgram.programId)) continue;
    const d = ix.data;
    const view = new DataView(d.buffer, d.byteOffset, d.byteLength);
    if (d[0] === 2 && d.length >= 5) units = view.getUint32(1, true);
    else if (d[0] === 3 && d.length >= 9) microLamports = Number(view.getBigUint64(1, true));
  }
  if (!units || !microLamports) return 0;
  return Math.ceil((units * microLamports) / 1_000_000);
}

/**
 * Fee van de tx, lokaal berekend: 5000 lamports per handtekening plus de priority fee
 * uit de ComputeBudget-instructies. Dat is precies hoe het netwerk de fee rekent, dus
 * getFeeForMessage voegde alleen een RPC-ronde per batch toe — en bij een grote wallet
 * telden die rondes op tot 429's van de proxy ("Could not estimate fee").
 */
function estimateTxFee(tx: Transaction): number {
  const message = tx.compileMessage();
  return BASE_FEE_PER_SIGNATURE * message.header.numRequiredSignatures + priorityFeeLamports(tx);
}

/** Korte technische regel voor de logging: programmafout + de relevante logregels. */
function simDetail(err: unknown, logs: string[]): string {
  const relevant = logs.filter((l) => /error|failed|insufficient|invalid|mismatch/i.test(l));
  // Niets herkenbaars in de logs → de laatste regels, zodat er altijd een aanknopingspunt is.
  const tail = (relevant.length > 0 ? relevant : logs).slice(-2).join(' / ');
  return [JSON.stringify(err), tail].filter(Boolean).join(' :: ').replace(/\s+/g, ' ').slice(0, 300);
}

/**
 * Controleert saldo en simuleert de (nog niet getekende) transactie.
 * Gooit een PreflightError met een melding die direct in de UI kan.
 */
export async function preflight(
  connection: Connection,
  owner: PublicKey,
  tx: Transaction,
  opts: { balance?: number; sponsored?: boolean } = {},
): Promise<void> {
  let balance: number;
  if (opts.sponsored) {
    // De sponsor betaalt het fee; of de owner aan het eind rent-exempt is, toetst de simulatie.
    balance = Number.MAX_SAFE_INTEGER;
  } else if (opts.balance !== undefined) {
    // De planner haalt het saldo één keer op: tijdens het plannen wordt niets verstuurd,
    // dus het verandert niet. Scheelt één RPC-ronde per batch.
    balance = opts.balance;
  } else {
    try {
      balance = await connection.getBalance(owner, 'processed');
    } catch (e) {
      console.error('[sweep] getBalance failed', e);
      throw new PreflightError('rpc_unavailable', FEE_ESTIMATE_MESSAGE, undefined, `getBalance: ${errorDetail(e)}`);
    }
  }
  const txFee = estimateTxFee(tx);

  // De sweep brengt zelf SOL binnen, dus alleen de tx-fee + reserve moet er nú al staan.
  if (balance < txFee + MIN_WALLET_RESERVE) {
    // Naar boven afronden: anders staat er bij een klein tekort "at least 0.0000 SOL".
    const need = (Math.ceil(((txFee + MIN_WALLET_RESERVE - balance) / LAMPORTS_PER_SOL) * 10_000) / 10_000).toFixed(4);
    throw new PreflightError(
      'insufficient_sol',
      `Your wallet does not have enough SOL to pay the network fee. Add at least ${need} SOL and try again.`,
    );
  }

  // Simuleren met replaceRecentBlockhash: de planner bouwt alle batches met één blockhash
  // en doet per batch meerdere RPC-rondes. Bij een grote wallet was die blockhash na
  // 60–90 s verlopen, faalde elke volgende simulatie met BlockhashNotFound, en las de
  // split-retry dat als een rot account — tot honderden "could not be prepared" per
  // wallet. De echte blockhash wordt na het plannen toch al vervangen (FunMode/ProMode),
  // dus hier telt alleen of de instructies kloppen.
  const vtx = new VersionedTransaction(tx.compileMessage());
  let sim: Awaited<ReturnType<Connection['simulateTransaction']>>;
  try {
    sim = await connection.simulateTransaction(vtx, {
      sigVerify: false,
      replaceRecentBlockhash: true,
      commitment: 'processed',
    });
  } catch (e) {
    // Transport/proxy-fout (403 van de allowlist, netwerk, rate-limit) — geen
    // programmafout. Splitsen helpt hier niet; toon één leesbare melding.
    console.error('[sweep] simulateTransaction failed', e);
    throw new PreflightError('rpc_unavailable', FEE_ESTIMATE_MESSAGE, undefined, `simulate: ${errorDetail(e)}`);
  }
  if (sim.value.err) {
    const logs = sim.value.logs ?? [];
    // Gesponsord en de sponsor kan het fee niet betalen (leeg/niet bestaand): niet splitsen,
    // direct de melding met vervolgstap. 'insufficient_sol' gaat in de planner meteen omhoog.
    if (opts.sponsored && /InvalidAccountForFee|InsufficientFundsForFee/.test(JSON.stringify(sim.value.err))) {
      throw new PreflightError('insufficient_sol', new SponsorError('sponsor_unfunded').message, logs,
        `sponsor cannot pay fee: ${JSON.stringify(sim.value.err)}`);
    }
    throw new PreflightError(
      'simulation_failed',
      humanizeSimError(sim.value.err, logs),
      logs,
      simDetail(sim.value.err, logs),
    );
  }
}

export function humanizeSimError(err: unknown, logs: string[]): string {
  const joined = logs.join('\n');
  if (joined.includes('withheld fee balance')) {
    return 'A Token-2022 account still has unharvested fees. Try again — the harvest step is added automatically.';
  }
  if (joined.includes('InvalidAccountData')) {
    return 'One of the accounts changed or was closed in the meantime. The list has been refreshed.';
  }
  if (joined.includes('insufficient lamports')) {
    return 'Not enough SOL to cover the fee transfer. Add a small amount and try again.';
  }
  if (JSON.stringify(err).includes('InsufficientFundsForRent')) {
    return 'This transaction would push your wallet below the rent minimum. Add about 0.002 SOL.';
  }
  // Geen rauwe JSON in de UI — het detail staat in de console voor debuggen.
  console.error('[sweep] simulation error', err, logs);
  return 'This sweep could not be prepared. Please retry in a moment.';
}

/**
 * Wallets die een tekenmethode niet ondersteunen. Trust via WalletConnect gooit
 * 'The method "solana_signAndSendTransaction" is not supported by the wallet'; Pro Mode
 * valt dan terug op signTransaction + sendRawTransaction. Kan de wallet ook dát niet,
 * dan komt de fout hier terecht en moet de gebruiker weten dat het aan de wallet ligt.
 */
function isUnsupportedWalletMethod(e: unknown): boolean {
  const msg = e instanceof Error ? e.message : String(e ?? '');
  return /not supported by the wallet|unsupported method|method not (found|supported)|cannot sign transactions|does not support sign/i.test(
    msg,
  );
}

/** True bij fouten die uit de RPC-laag komen (proxy-allowlist, netwerk, rate-limit). */
function isRpcTransportError(e: unknown): boolean {
  const msg = e instanceof Error ? e.message : String(e ?? '');
  return /method not allowed|failed to get fee for message|rate limit|upstream rpc|origin not allowed|failed to fetch|fetch failed|network(error| request failed)|\b(403|429|502|503)\b/i.test(
    msg,
  );
}

export const USER_CANCELLED_MESSAGE = 'You cancelled the signature.';

/**
 * Weigerde de gebruiker in de wallet? Phantom zegt "User rejected the request", andere
 * wallets (via WalletConnect/Reown) zeggen "Transaction cancelled". Die laatste viel eerst
 * door naar "Something went wrong" en telde als fout in plaats van als annulering.
 */
export function isUserCancel(e: unknown): boolean {
  if (isUnsupportedWalletMethod(e)) return false;
  return e instanceof Error && /reject|denied|cancel|user/i.test(e.message);
}

/**
 * Eén plek waar een sweep-fout een UI-tekst wordt, zodat Fun Mode en Pro Mode
 * hetzelfde tonen — en nooit een rauwe JSON-dump.
 */
export function humanizeSweepError(e: unknown): string {
  if (e instanceof PreflightError) return e.message; // al gebruikersklaar
  if (e instanceof SponsorError) return e.message; // idem: met vervolgstap (SOL bijzetten)
  // Vóór de cancel-check: een "not supported"-melding is geen weigering van de gebruiker.
  if (isUnsupportedWalletMethod(e)) {
    return "Your wallet doesn't support this signing method. Try Phantom, or another wallet that can sign this transaction.";
  }
  if (isUserCancel(e)) return USER_CANCELLED_MESSAGE;
  if (isRpcTransportError(e)) return FEE_ESTIMATE_MESSAGE;
  return 'Something went wrong. No funds moved unless a transaction confirmed.';
}

/**
 * Technische oorzaak van een fout, kort en op één regel, voor sweep_events. De UI blijft
 * de gehumaniseerde tekst tonen; zonder dit detail zag je in de logs alleen "please
 * retry" en was niet te achterhalen wát er faalde (blockhash, programmafout, 429, …).
 * Bevat geen geheimen: hooguit publieke adressen en programmalogs.
 */
export function errorDetail(e: unknown): string {
  try {
    // PreflightError draagt zijn oorzaak zelf mee; zijn message is al de UI-tekst.
    if (e instanceof PreflightError && e.detail) return e.detail.replace(/\s+/g, ' ').slice(0, 300);
    const o = (e ?? {}) as { message?: unknown; logs?: unknown; transactionLogs?: unknown };
    const msg = e instanceof Error ? e.message : typeof e === 'string' ? e : JSON.stringify(e);
    const logs = (Array.isArray(o.logs) ? o.logs : Array.isArray(o.transactionLogs) ? o.transactionLogs : []) as string[];
    const tail = logs.filter((l) => /error|failed|insufficient|invalid|mismatch/i.test(String(l))).slice(-2).join(' / ');
    return [msg, tail].filter(Boolean).join(' :: ').replace(/\s+/g, ' ').slice(0, 300);
  } catch {
    return '';
  }
}

export const BLOCKHASH_EXPIRED_MESSAGE =
  'The approval took too long, so the network would reject the transaction. Nothing was sent. Please try again.';

/**
 * Fout bij sendRawTransaction (met preflight) naar UI-tekst. De node simuleert zelf en
 * geeft programmalogs mee; die zijn specifieker dan de generieke humanizeSweepError.
 */
export function humanizeSendError(e: unknown): string {
  const o = (e ?? {}) as { logs?: unknown; transactionLogs?: unknown };
  const logs = Array.isArray(o.logs) ? o.logs : Array.isArray(o.transactionLogs) ? o.transactionLogs : [];
  if (/blockhash not found|block height exceeded/i.test(errorDetail(e))) return BLOCKHASH_EXPIRED_MESSAGE;
  if (logs.length > 0) return humanizeSimError(e, logs as string[]);
  return humanizeSweepError(e);
}

/**
 * Fee Payer mode, maar de rent dekt het netwerkfee niet dat wij zouden voorschieten.
 * Sponsoren zou de gebruiker netto niets opleveren, dus bieden we het niet aan.
 */
export const SPONSOR_NOT_WORTH_MESSAGE =
  'These empty accounts hold less rent than the network fee. Add a little SOL to close them yourself.';

export const NOT_LANDED_MESSAGE = 'The network dropped this transaction. Nothing changed. Please retry.';
export const RETRY_APPROVAL_MESSAGE = 'The network dropped a transaction. Approve it once more in your wallet to retry.';

/** Niet-bevestigde uitkomst → foutcode + logtekst voor sweep_events en tekst voor de UI. */
export function describeConfirmFailure(
  outcome: Exclude<ConfirmOutcome, { status: 'confirmed' }>,
): { errorCode: 'tx_failed' | 'not_landed' | 'not_confirmed'; uiMessage: string; logMessage: string } {
  if (outcome.status === 'tx_failed') {
    return {
      errorCode: 'tx_failed',
      uiMessage: 'This transaction failed on the network. Only the network fee was charged. Please retry.',
      logMessage: `Failed on-chain: ${JSON.stringify(outcome.err)}`.slice(0, 300),
    };
  }
  if (outcome.status === 'not_landed') {
    return {
      errorCode: 'not_landed',
      uiMessage: NOT_LANDED_MESSAGE,
      logMessage: 'Never landed before the blockhash expired',
    };
  }
  return {
    errorCode: 'not_confirmed',
    uiMessage: 'We could not confirm this transaction. Check your wallet before you retry.',
    logMessage: 'Status unknown: RPC gave no definitive answer',
  };
}

/** UI-tekst + technisch detail, voor de message-kolom van sweep_events. */
export function withErrorDetail(uiMessage: string, e: unknown): string {
  const d = errorDetail(e);
  return d && d !== uiMessage ? `${uiMessage} | ${d}` : uiMessage;
}

/* ── Plannen: scan → chunk → refresh → preflight (met split-retry) ── */
export interface SweepPlan {
  transactions: Transaction[];
  batches: CloseableAccount[][];
  skipped: SkippedAccount[];
  /** Batches die na splitsen alsnog faalden; message is UI-klaar. */
  errors: string[];
  /** Zelfde fouten, met de technische oorzaak erachter — alleen voor de logging. */
  errorDetails: string[];
}

/**
 * Bouwt alle transacties die getekend kunnen worden. Doet géén handtekening en
 * verstuurt niets — dat blijft bij de caller, zodat één signAllTransactions volstaat.
 *
 * Split-retry: faalt de simulatie van een batch, dan wordt die gehalveerd en opnieuw
 * geprobeerd (tot MAX_SPLIT_DEPTH). Zo verliest één rot account niet de hele batch.
 * Bij te weinig SOL heeft splitsen geen zin — die fout gaat direct omhoog.
 */
export async function planSweep(params: {
  connection: Connection;
  owner: PublicKey;
  feeWallet: PublicKey | null;
  blockhash: Blockhash;
  referrer?: PublicKey | null;
  computeUnitPrice?: number;
  sponsor?: PublicKey | null;
}): Promise<SweepPlan> {
  const { connection, ...rest } = params;
  const { closeable, skipped } = await scanCloseableAccounts(connection, params.owner);
  return planFromAccounts({ connection, ...rest, accounts: closeable, skipped });
}

/**
 * Zelfde planner, maar voor een aanroeper die de accounts al heeft. Pro Mode kent
 * zijn lege accounts al uit scanHoldings/classifyHoldings; die hoeft dus niet nóg
 * een scanCloseableAccounts te doen (dat zou twee RPC-rondes extra kosten).
 */
export async function planFromAccounts(params: {
  connection: Connection;
  owner: PublicKey;
  accounts: CloseableAccount[];
  feeWallet: PublicKey | null;
  blockhash: Blockhash;
  referrer?: PublicKey | null;
  computeUnitPrice?: number;
  /** Al bekende skips van de aanroeper; de planner vult aan. */
  skipped?: SkippedAccount[];
  /** Fee Payer mode (lib/sponsor): sponsor betaalt het netwerkfee, de tx betaalt het terug. */
  sponsor?: PublicKey | null;
}): Promise<SweepPlan> {
  const {
    connection, owner, accounts, feeWallet, blockhash,
    referrer = null, sponsor = null,
  } = params;
  // Eén priority fee voor de hele planning (Fun én Pro komen hierlangs).
  const computeUnitPrice = params.computeUnitPrice ?? (accounts.length > 0
    ? await getPriorityFee(connection, [owner, ...(feeWallet ? [feeWallet] : []), ...accounts.map((a) => a.address)])
    : undefined);
  const skipped: SkippedAccount[] = [...(params.skipped ?? [])];
  const closeable = accounts;
  const transactions: Transaction[] = [];
  const batches: CloseableAccount[][] = [];
  const errors: string[] = [];
  const errorDetails: string[] = [];

  // Saldo één keer ophalen voor de hele planning (zie preflight). Faalt dit, dan is de
  // RPC onbereikbaar en heeft plannen geen zin.
  let balance: number;
  try {
    balance = await connection.getBalance(owner, 'processed');
  } catch (e) {
    console.error('[sweep] getBalance failed', e);
    throw new PreflightError('rpc_unavailable', FEE_ESTIMATE_MESSAGE, undefined, `getBalance: ${errorDetail(e)}`);
  }

  const plan = async (batch: CloseableAccount[], depth = 0): Promise<void> => {
    const fresh = await refreshBatch(connection, batch);
    if (fresh.length === 0) {
      for (const a of batch) skipped.push({ address: a.address, reason: 'already_closed' });
      return;
    }

    let tx = buildSweepTransaction({
      owner, batch: fresh, feeWallet, blockhash, referrer, computeUnitPrice, sponsor,
    });

    // Fee Payer mode is geen vrijbrief: per batch beslissen of sponsoren hier klopt.
    let sponsored = !!sponsor;
    if (sponsor) {
      const refund = sponsorRefundLamports(tx);
      if (balance >= refund + MIN_WALLET_RESERVE) {
        // De owner kan het netwerkfee van déze batch zelf betalen — dan niet sponsoren.
        // Kan gebeuren bij een saldo net onder de UI-drempel: die drempel is grover dan
        // het werkelijke fee van de batch.
        sponsored = false;
        tx = buildSweepTransaction({
          owner, batch: fresh, feeWallet, blockhash, referrer, computeUnitPrice, sponsor: null,
        });
      } else {
        // Komt er te weinig rent uit deze batch om de terugbetaling plus een marge te
        // dekken, dan levert de sweep de gebruiker netto niets op: overslaan.
        const batchRent = fresh.reduce((s, a) => s + a.rentLamports, 0);
        if (batchRent < refund + SPONSOR_MIN_RENT_MARGIN) {
          for (const a of fresh) skipped.push({ address: a.address, reason: 'sponsor_not_worth_it' });
          return;
        }
      }
    }

    try {
      await preflight(connection, owner, tx, { balance, sponsored });
    } catch (e) {
      const pe = e as PreflightError;
      // Splitsen lost geen saldo- of RPC-probleem op: direct omhoog.
      if (pe.code === 'insufficient_sol' || pe.code === 'rpc_unavailable') throw pe;
      if (fresh.length > 1 && depth < MAX_SPLIT_DEPTH) {
        const mid = Math.ceil(fresh.length / 2);
        await plan(fresh.slice(0, mid), depth + 1);
        await plan(fresh.slice(mid), depth + 1);
        return;
      }
      for (const a of fresh) skipped.push({ address: a.address, reason: 'preflight_failed' });
      errors.push(humanizeSweepError(e));
      errorDetails.push(withErrorDetail(humanizeSweepError(e), e));
      return;
    }

    transactions.push(tx);
    batches.push(fresh);
  };

  for (const batch of chunkBatches(closeable, !!sponsor)) await plan(batch);

  return { transactions, batches, skipped, errors, errorDetails };
}

/** Fee-berekening over een lijst CloseableAccounts, zelfde vorm als summarize() in funMode. */
export function summarizeCloseable(accounts: CloseableAccount[], feeBps = FEE_BPS) {
  const gross = accounts.reduce((s, a) => s + a.rentLamports, 0);
  const fee = Math.floor((gross * feeBps) / 10_000);
  return { count: accounts.length, grossLamports: gross, feeLamports: fee, netLamports: gross - fee };
}
