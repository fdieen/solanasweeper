'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAppKitAccount, useAppKitProvider } from '@reown/appkit/react';
import { PublicKey, Transaction, VersionedTransaction } from '@solana/web3.js';
import { getProxyConnection, sendSigned, pollConfirm, pollConfirmMany, freshBlockhash, blockhashExpired } from '@/lib/solanaProxy';
import { scanHoldings, valuateAll } from '@/lib/holdings';
import { classifyHoldings, type TokenHolding, type Valuation } from '@/lib/classify';
import { lamportsToSol, FEE_BPS, MIN_SOL_FOR_CLOSE, MIN_SOL_FOR_SWAP } from '@/lib/funMode';
import { SWAP_FEE_BPS } from '@/lib/pricing';
import {
  planFromAccounts, humanizeSweepError, humanizeSendError, isUserCancel, withErrorDetail, describeConfirmFailure, PreflightError,
  BLOCKHASH_EXPIRED_MESSAGE, NOT_LANDED_MESSAGE, RETRY_APPROVAL_MESSAGE, type CloseableAccount, type SkipReason,
} from '@/lib/sweep';
import { logSweepEvent, logSkipsByReason } from '@/lib/events';
import { getPriorityFee } from '@/lib/priorityFee';
import { buildBurnBatches, buildBurnBatchTransaction, filterBurnSafe, isPreselectableDust, hasNoSellRoute, usdValueOf, DUST_PRESELECT_MAX_USD } from '@/lib/proMode';
import { getQuote, buildSwapTransaction, appendCloseToSwap } from '@/lib/jupiter';
import { TOKEN_PROGRAM_ID } from '@solana/spl-token';
import { resolveReferrer, recordReferralPayout, shortAddress } from '@/lib/referral';
import { splitFee } from '@/lib/fees';
import { formatSol } from '@/lib/pricing';
import { lowGasNotice, SPONSOR_NO_SWAP_NOTICE, SPONSOR_NO_BURN_NOTICE } from '@/lib/messages';
import { track, trackSweepFailure } from '@/lib/analytics';
import { fetchSponsor, cosignWithSponsor, SponsorError, resyncSponsorRefund, sponsorRefundLamports } from '@/lib/sponsor';

type AnyTx = Transaction | VersionedTransaction;
type SolanaSigner = {
  signTransaction?: <T extends AnyTx>(tx: T) => Promise<T>;
  signAllTransactions?: <T extends AnyTx>(txs: T[]) => Promise<T[]>;
  signAndSendTransaction?: (tx: AnyTx) => Promise<string>;
  /** WalletConnect-sessie (Trust, Ledger Live, …): noemt exact welke RPC-methodes de wallet kan. */
  session?: { namespaces?: Record<string, { methods?: string[] }> };
  /** Wallet Standard (injected wallets): feature-map met o.a. 'solana:signAndSendTransaction'. */
  features?: Record<string, unknown>;
};

/**
 * Kan deze wallet zelf tekenen én versturen? AppKit zet signAndSendTransaction altijd op
 * de provider, ook voor wallets die het niet kunnen — Trust via WalletConnect gooit dan pas
 * bij de aanroep 'The method "solana_signAndSendTransaction" is not supported by the wallet'.
 * Daarom eerst de capabilities lezen: de WalletConnect-sessie of de Wallet Standard-features.
 * Onbekend → true, zodat Phantom c.s. hun eigen (veiligere) route houden; een verkeerde gok
 * wordt alsnog opgevangen door isUnsupportedMethodError in sendBurnGroup.
 */
function supportsSignAndSend(signer: SolanaSigner): boolean {
  if (typeof signer.signAndSendTransaction !== 'function') return false;
  const wcMethods = signer.session?.namespaces?.solana?.methods;
  if (Array.isArray(wcMethods)) return wcMethods.includes('solana_signAndSendTransaction');
  if (signer.features && typeof signer.features === 'object') {
    return 'solana:signAndSendTransaction' in signer.features;
  }
  return true;
}

/** Wallet kent de methode niet (los van of hij hem adverteert) → doorschakelen naar sign+send. */
function isUnsupportedMethodError(e: unknown): boolean {
  const msg = e instanceof Error ? e.message : String(e ?? '');
  return /not supported by the wallet|unsupported method|method not (found|supported)|signAndSendTransaction is not a function/i.test(msg);
}

type Phase = 'idle' | 'scanning' | 'ready' | 'confirm' | 'working' | 'done' | 'error';
/** Eén overgeslagen item met de reden erbij — de UI toont die per regel, niet alleen een aantal. */
type SkipDetail = { label: string; reason: string };
type ProResult = { closed: number; swapped: number; burned: number; skipped: number; sol: number; details: SkipDetail[] };

const FEE_ACCOUNT = process.env.NEXT_PUBLIC_JUP_FEE_ACCOUNT || undefined;
const key = (h: TokenHolding) => h.tokenAccount.toBase58();
const shortMint = (m: PublicKey) => `${m.toBase58().slice(0, 4)}…${m.toBase58().slice(-4)}`;
/** Zelfde verkorting, ook voor account-adressen (niet alleen mints). */
const shortPk = shortMint;
/** Herkenbare naam voor in de skip-lijst: metadata-naam, anders het verkorte mint-adres. */
const labelOf = (h: TokenHolding) => h.name ?? shortMint(h.mint);

/** Skip-redenen van de close-planner in UI-taal. */
const CLOSE_SKIP_TEXT: Record<SkipReason, string> = {
  already_closed: 'Account was already closed.',
  not_empty: 'Account is no longer empty.',
  foreign_close_authority: 'Another address controls closing this account, so its rent cannot be reclaimed.',
  preflight_failed: 'Simulation failed, so this account was left untouched.',
  sponsor_not_worth_it: 'Holds less rent than the network fee, so it was left untouched.',
};

export default function ProMode() {
  const { address, isConnected } = useAppKitAccount();
  const { walletProvider } = useAppKitProvider('solana');

  const [phase, setPhase] = useState<Phase>('idle');
  const [empty, setEmpty] = useState<TokenHolding[]>([]);
  const [swap, setSwap] = useState<TokenHolding[]>([]);
  const [burn, setBurn] = useState<TokenHolding[]>([]);
  const [nft, setNft] = useState<TokenHolding[]>([]);
  const [valuations, setValuations] = useState<Map<string, Valuation>>(new Map());

  // Selecties (tokenAccount-keys). Swap voorgevinkt; burn/nft NOOIT.
  const [swapSel, setSwapSel] = useState<Set<string>>(new Set());
  const [burnSel, setBurnSel] = useState<Set<string>>(new Set());
  const [nftSel, setNftSel] = useState<Set<string>>(new Set());

  const [ackPermanent, setAckPermanent] = useState(false);
  const [retrying, setRetrying] = useState(false); // gedropte tx: tweede handtekening nodig
  const [errorMsg, setErrorMsg] = useState('');
  const [balance, setBalance] = useState<number | null>(null); // wallet-SOL, voor de gas-check in de render
  const [result, setResult] = useState<ProResult | null>(null);
  // Wat er zojuist is opgeschoond (na bevestiging). Zolang gezet: toon de success-banner
  // en (na de herscan) de verse staat.
  // Aan het adres gekoppeld opgeslagen: zo hoeft er geen effect te zijn dat de banner wist
  // bij een wallet-wissel (setState in een effect = extra renderronde), en kan de banner van
  // wallet A nooit één render lang boven wallet B hangen.
  const [sweptState, setSwept] = useState<{ addr: string; result: ProResult } | null>(null);
  const swept = sweptState && sweptState.addr === address ? sweptState.result : null;
  const [referrer, setReferrer] = useState<PublicKey | null>(null); // gevalideerde referrer of null
  // Fee Payer mode: staat de sponsor aan, dan blokkeert te weinig SOL de lege accounts niet
  // meer. Swaps en burns kunnen niet mee (zie SPONSOR_NO_SWAP_NOTICE).
  const [sponsor, setSponsor] = useState<PublicKey | null>(null);
  const [notice, setNotice] = useState('');
  useEffect(() => { void fetchSponsor().then(setSponsor); }, []);

  const scan = useCallback(async () => {
    if (!address) return;
    setPhase('scanning');
    setErrorMsg('');
    try {
      const conn = getProxyConnection();
      const owner = new PublicKey(address);
      conn.getBalance(owner).then(setBalance).catch(() => {}); // gas-check in de render
      const holdings = await scanHoldings(conn, owner);
      const vals = await valuateAll(holdings);
      const buckets = classifyHoldings(holdings, vals);
      setEmpty(buckets.empty);
      setSwap(buckets.swap);
      setBurn(buckets.burn);
      setNft(buckets.nft);
      setValuations(vals);
      // Swap: alleen dust (< $10, bekende prijs, met route) vooraf aanvinken; posities en
      // onbekende waarde laat de gebruiker zelf aanvinken.
      setSwapSel(new Set(buckets.swap.filter((h) => isPreselectableDust(h, vals.get(h.mint.toBase58()))).map(key)));
      // Burn: junk-tokens (geen markt, of dood met een oude prijs onder $10) staan
      // voorgevinkt, zodat de accounts sluiten en de rent terugkomt. Besluit Frank,
      // 24 dec. De burn-bak bevat per definitie niets met waarde (classifyToken en de
      // harde guard filterBurnSafe), en het bevestigingsscherm vraagt een expliciet
      // "I understand burning is permanent". NFTs blijven uit: die vinkt de gebruiker zelf aan.
      setBurnSel(new Set(buckets.burn.map(key)));
      setNftSel(new Set());
      setAckPermanent(false);
      setPhase('ready');
    } catch (e) {
      console.error('Pro scan failed', e);
      logSweepEvent({
        wallet: address, mode: 'pro', phase: 'scan', outcome: 'error',
        errorCode: 'scan_failed', message: humanizeSweepError(e),
      });
      setErrorMsg('Could not scan your wallet (RPC). Try again.');
      setPhase('error');
    }
  }, [address]);

  // Onthoudt voor welk adres we al gescand hebben. Voorkomt dat een reconnect/
  // re-render (Reown pingt de sessie) telkens een dure DAS/program-account-scan afvuurt.
  const scannedFor = useRef<string | null>(null);

  useEffect(() => {
    if (!isConnected || !address) return;
    // Ref bewust NIET resetten op disconnect: een reconnect-flikker (zelfde wallet)
    // scant zo niet opnieuw — dat was de dure DAS/program-account-drain.
    if (scannedFor.current === address) return;
    scannedFor.current = address;
    scan();
  }, [isConnected, address, scan]);

  const toggle = (set: Set<string>, k: string, setter: (s: Set<string>) => void) => {
    const next = new Set(set);
    if (next.has(k)) next.delete(k);
    else next.add(k);
    setter(next);
  };

  // Totalen voor het bevestigingsscherm
  const totals = useMemo(() => {
    const emptyRent = empty.reduce((s, a) => s + a.lamports, 0);
    const burnItems = [...burn, ...nft].filter((h) => burnSel.has(key(h)) || nftSel.has(key(h)));
    const burnRent = burnItems.reduce((s, a) => s + a.lamports, 0);
    const swapItems = swap.filter((h) => swapSel.has(key(h)));
    const swapOut = swapItems.reduce((s, h) => s + (valuations.get(h.mint.toBase58())?.outLamports ?? 0), 0);
    // Klassieke SPL-accounts die verkocht worden, sluiten we in dezelfde swap-transactie
    // (appendCloseToSwap): hun rent komt erbij, met de gewone rent-fee. Schatting: past de
    // close er bij uitzondering niet bij, dan blijft dat account leeg achter.
    const swapRent = swapItems
      .filter((h) => h.programId.equals(TOKEN_PROGRAM_ID) && !h.needsHarvest && !h.closeLocked)
      .reduce((s, h) => s + h.lamports, 0);
    const gross = emptyRent + burnRent + swapRent + swapOut;
    // 10% op rent (eigen transfer), 2,55% op swap-opbrengst (Jupiter platformFee).
    const fee = Math.floor(((emptyRent + burnRent + swapRent) * FEE_BPS) / 10_000)
      + Math.floor((swapOut * SWAP_FEE_BPS) / 10_000);
    // De referral-split zit alleen op de rent-fee (close + burn + gesloten swap-accounts),
    // niet op de Jupiter-swapfee: die loopt via het Jupiter fee-account.
    const rentFee = Math.floor(((emptyRent + burnRent + swapRent) * FEE_BPS) / 10_000);
    return {
      rentFeeLamports: rentFee, // basis voor het referral-aandeel in het confirm-scherm
      emptyCount: empty.length,
      swapCount: swapItems.length,
      burnCount: burnItems.length,
      grossSol: lamportsToSol(gross),
      feeSol: lamportsToSol(fee),
      netSol: lamportsToSol(gross - fee),
      hasBurn: burnItems.length > 0,
    };
  }, [empty, burn, nft, swap, burnSel, nftSel, swapSel, valuations]);

  async function signGroup<T extends AnyTx>(txs: T[]): Promise<T[]> {
    const signer = walletProvider as SolanaSigner;
    if (txs.length === 0) return [];
    if (signer.signAllTransactions) return signer.signAllTransactions(txs);
    if (signer.signTransaction) {
      const out: T[] = [];
      for (const tx of txs) out.push(await signer.signTransaction(tx));
      return out;
    }
    throw new Error('Wallet cannot sign transactions');
  }

  // labelsPerTx: de items die in tx i zitten, zodat een mislukte tx per item een reden oplevert.
  // Eerst alles versturen, dan alles in één poll-lus bevestigen. Vroeger wachtte elke tx
  // tot 45 s op bevestiging vóór de volgende ging, waardoor de blockhash van de latere
  // txs verliep en ze allemaal faalden. sendRawTransaction met preflight laat de node
  // simuleren met ónze blockhash (simulateTransaction vervangt die stilletjes).
  // notLanded: indices van txs die het netwerk heeft gedropt. Die staan NIET in skipped;
  // de aanroeper beslist of ze een herkansing krijgen.
  async function sendAndCount(
    conn: ReturnType<typeof getProxyConnection>,
    signed: AnyTx[],
    labelsPerTx: string[][],
    lastValidBlockHeight?: number,
    /** Fee Payer mode: terugbetaling per tx, parallel aan `signed`. Weg = niets gesponsord. */
    refundsPerTx?: number[],
  ) {
    const refundOf = (i: number) => refundsPerTx?.[i] ?? 0;
    let ok = 0;
    const skipped: SkipDetail[] = [];
    const confirmedTxs: { i: number; sig: string }[] = [];
    const notLanded: number[] = [];
    const skipAll = (labels: string[], reason: string) => {
      for (const label of labels) skipped.push({ label, reason });
    };
    const wallet = address ?? '';
    const sent: { i: number; sig: string }[] = [];
    for (let i = 0; i < signed.length; i++) {
      const labels = labelsPerTx[i] ?? [];
      try {
        const sig = await sendSigned(conn, signed[i].serialize());
        sent.push({ i, sig });
      } catch (e) {
        console.error('tx failed', e);
        const reason = humanizeSendError(e);
        skipAll(labels, reason);
        logSweepEvent({
          wallet, mode: 'pro', phase: 'send', outcome: 'error',
          errorCode: 'send_failed', message: withErrorDetail(reason, e),
          accountsPlanned: labels.length, accountsDone: 0,
          sponsored: refundOf(i) > 0, sponsorRefundLamports: refundOf(i),
        });
      }
    }
    const results = await pollConfirmMany(conn, sent.map((x) => x.sig), lastValidBlockHeight, {
      rebroadcast: sent.map((x) => signed[x.i].serialize()),
    });
    sent.forEach(({ i, sig }, k) => {
      const labels = labelsPerTx[i] ?? [];
      const planned = labels.length;
      const outcome = results[k];
      if (outcome.status === 'confirmed') {
        ok += planned;
        confirmedTxs.push({ i, sig });
        logSweepEvent({
          wallet, mode: 'pro', phase: 'confirm', outcome: 'ok',
          signature: sig, accountsPlanned: planned, accountsDone: planned,
          sponsored: refundOf(i) > 0, sponsorRefundLamports: refundOf(i),
        });
      } else {
        const failure = describeConfirmFailure(outcome);
        if (outcome.status === 'not_landed') notLanded.push(i);
        else skipAll(labels, failure.uiMessage);
        logSweepEvent({
          wallet, mode: 'pro', phase: 'confirm', outcome: 'error',
          errorCode: failure.errorCode, signature: sig, message: failure.logMessage,
          accountsPlanned: planned, accountsDone: 0,
          sponsored: refundOf(i) > 0, sponsorRefundLamports: refundOf(i),
        });
      }
    });
    return { ok, skipped, confirmed: confirmedTxs, notLanded };
  }

  function logRetryFailed(e: unknown, planned: number) {
    console.error('retry failed', e);
    logSweepEvent({
      wallet: address ?? '', mode: 'pro', phase: 'sign', outcome: 'error',
      errorCode: 'retry_failed', message: withErrorDetail(humanizeSweepError(e), e),
      accountsPlanned: planned, accountsDone: 0,
    });
  }

  /**
   * Burn-send. Eerste keus blijft signAndSendTransaction: de wallet tekent én verstuurt
   * zelf (de aanbevolen, "veilige" Phantom-route), per tx — geen batch. Kan de wallet dat
   * niet (Trust via WalletConnect), dan gaan de resterende burns over exact hetzelfde pad
   * als de closes: signTransaction/signAllTransactions → sendRawTransaction → pollConfirm.
   * Indices in `confirmed` verwijzen altijd terug naar de oorspronkelijke txs, zodat de
   * referral-registratie en de SOL-telling de juiste batch pakken.
   * Elke poging bouwt de tx opnieuw via `build`, met een verse blockhash; een gedropte burn
   * wordt één keer opnieuw aangeboden.
   */
  async function sendBurnGroup(
    conn: ReturnType<typeof getProxyConnection>,
    build: (i: number, blockhash: string) => Transaction,
    labelsPerTx: string[][],
  ) {
    const signer = walletProvider as SolanaSigner;
    let ok = 0;
    const skipped: SkipDetail[] = [];
    const confirmedTxs: { i: number; sig: string }[] = [];
    if (labelsPerTx.length === 0) return { ok, skipped, confirmed: confirmedTxs };

    let pending = labelsPerTx.map((_, i) => i); // nog niet afgehandeld
    const retried = new Set<number>();

    if (supportsSignAndSend(signer) && signer.signAndSendTransaction) {
      const wallet = address ?? '';
      while (pending.length > 0) {
        const i = pending[0];
        const labels = labelsPerTx[i] ?? [];
        const planned = labels.length;
        try {
          // Elke burn vraagt een eigen approval; verse blockhash per tx zodat een
          // gebruiker die rustig doorklikt niet tegen een verlopen blockhash aanloopt.
          const bh = await freshBlockhash(conn);
          const sig = await signer.signAndSendTransaction(build(i, bh.blockhash));
          const outcome = await pollConfirm(conn, sig, { lastValidBlockHeight: bh.lastValidBlockHeight });
          if (outcome.status === 'confirmed') {
            ok += planned;
            confirmedTxs.push({ i, sig });
            logSweepEvent({
              wallet, mode: 'pro', phase: 'confirm', outcome: 'ok',
              signature: sig, accountsPlanned: planned, accountsDone: planned,
            });
          } else {
            const failure = describeConfirmFailure(outcome);
            logSweepEvent({
              wallet, mode: 'pro', phase: 'confirm', outcome: 'error',
              errorCode: failure.errorCode, signature: sig, message: `Burn: ${failure.logMessage}`,
              accountsPlanned: planned, accountsDone: 0,
            });
            if (outcome.status === 'not_landed' && !retried.has(i)) {
              retried.add(i);
              setRetrying(true);
              continue; // blijft vooraan in pending → nog één keer aanbieden
            }
            for (const label of labels) skipped.push({ label, reason: failure.uiMessage });
          }
        } catch (e) {
          // Wallet kent de methode niet → deze tx NIET als mislukt tellen; hij gaat
          // samen met de rest door de fallback hieronder.
          if (isUnsupportedMethodError(e)) {
            console.warn('signAndSendTransaction unsupported, falling back to sign + send', e);
            break;
          }
          console.error('burn tx failed', e);
          // De wallet weigert of de simulatie faalt → reden tonen i.p.v. stil optellen.
          const reason = humanizeSweepError(e);
          for (const label of labels) skipped.push({ label, reason });
          logSweepEvent({
            wallet, mode: 'pro', phase: 'send', outcome: 'error',
            errorCode: 'burn_send_failed', message: withErrorDetail(reason, e), accountsPlanned: planned, accountsDone: 0,
          });
        }
        setRetrying(false);
        pending.shift();
      }
    }

    // Fallback: zelf tekenen en versturen, met één herkansing voor gedropte txs. signGroup
    // gooit als de wallet ook dit niet kan; bij de eerste poging landt die fout in
    // humanizeSweepError. Bij de herkansing vangen we hem, zodat het resultaat blijft staan.
    for (let attempt = 0; pending.length > 0; attempt++) {
      try {
        const bh = await freshBlockhash(conn);
        const signed = await signGroup(pending.map((i) => build(i, bh.blockhash)));
        const res = await sendAndCount(conn, signed, pending.map((i) => labelsPerTx[i] ?? []), bh.lastValidBlockHeight);
        ok += res.ok;
        skipped.push(...res.skipped);
        for (const c of res.confirmed) confirmedTxs.push({ i: pending[c.i], sig: c.sig });
        pending = res.notLanded.map((k) => pending[k]);
        if (pending.length === 0) break;
      } catch (e) {
        if (attempt === 0) throw e;
        logRetryFailed(e, pending.reduce((s, i) => s + (labelsPerTx[i] ?? []).length, 0));
      }
      if (attempt > 0) {
        for (const i of pending) for (const label of labelsPerTx[i] ?? []) skipped.push({ label, reason: NOT_LANDED_MESSAGE });
        break;
      }
      setRetrying(true);
    }
    setRetrying(false);

    return { ok, skipped, confirmed: confirmedTxs };
  }

  async function execute() {
    if (!address) return;
    track('sweep_started', { mode: 'pro' });
    setPhase('working');
    setRetrying(false);
    setErrorMsg('');
    setNotice('');
    setSwept(null);
    try {
      const conn = getProxyConnection();
      const owner = new PublicKey(address);

      // Gas-poort: te weinig SOL → de fee-payer kan de tx niet laten simuleren,
      // wat in Phantom een rode warning geeft. Vang dat hier rustig af i.p.v.
      // de wallet te openen. Stuurt NIETS naar Phantom als de balance te laag is.
      // Drempel hangt af van het pad: een swap-selectie vraagt de swap-drempel (transient
      // wSOL-rent), een puur close/burn-run alleen de lagere close-drempel.
      const minGas = swapSel.size > 0 ? MIN_SOL_FOR_SWAP : MIN_SOL_FOR_CLOSE;
      const bal = await conn.getBalance(owner);
      setBalance(bal);
      // Fee Payer mode: te weinig SOL hoeft de lege accounts niet te blokkeren. Wij
      // schieten het netwerkfee van de close-batches voor en dezelfde transactie betaalt
      // het terug. Swaps en burns gaan niet mee: een Jupiter-swap en een Burn-instructie
      // staan niet op de allowlist van /api/sponsor, en zonder SOL kan de wallet ze ook
      // niet zelf betalen. Die selectie valt hieronder dus weg, met een melding erbij.
      const useSponsor = bal < MIN_SOL_FOR_CLOSE ? sponsor : null;
      if (bal < minGas && !useSponsor) { setPhase('ready'); return; }
      if (useSponsor) {
        track('sweep_sponsored', { mode: 'pro' });
        setNotice([
          swapSel.size > 0 ? SPONSOR_NO_SWAP_NOTICE : '',
          burnSel.size + nftSel.size > 0 ? SPONSOR_NO_BURN_NOTICE : '',
        ].filter(Boolean).join(' '));
      }

      // Gesponsorde close-txs: de server tekent als fee payer mee, ná de definitieve
      // blockhash. De planner beslist per batch of sponsoren nodig is, dus kijk per tx wie
      // de fee payer is. Vlak vóór het meetekenen de terugbetaling opnieuw uitrekenen: de
      // tx heeft dan net een verse blockhash gekregen (ook op de retry-route).
      const isSponsored = (tx: Transaction): boolean =>
        !!useSponsor && !!tx.feePayer?.equals(useSponsor);
      const cosignAll = async (txs: Transaction[]): Promise<Transaction[]> => {
        if (!useSponsor) return txs;
        const out: Transaction[] = [];
        for (const tx of txs) {
          if (!isSponsored(tx)) { out.push(tx); continue; }
          resyncSponsorRefund(tx, useSponsor);
          out.push(await cosignWithSponsor(tx));
        }
        return out;
      };
      /** Terugbetaling per tx, voor de logging (0 = ongesponsord). */
      const refundsFor = (txs: AnyTx[]): number[] => txs.map((tx) =>
        tx instanceof Transaction && isSponsored(tx) ? sponsorRefundLamports(tx) : 0);

      // ── Verse herclassificatie net vóór bouwen ──
      const freshHoldings = await scanHoldings(conn, owner);
      const freshVals = await valuateAll(freshHoldings);
      const fresh = classifyHoldings(freshHoldings, freshVals);

      // Selectie projecteren op de VERSE buckets (op tokenAccount-key)
      const freshEmpty = fresh.empty; // empties altijd veilig sluiten
      // Gesponsorde run: alleen de closes. Zie de melding bij de gas-poort hierboven.
      const freshSwap = useSponsor ? [] : fresh.swap.filter((h) => swapSel.has(key(h)));
      const selectedBurnRaw = useSponsor ? [] : [...fresh.burn, ...fresh.nft].filter(
        (h) => burnSel.has(key(h)) || nftSel.has(key(h))
      );

      // ── HARD GUARD: filterBurnSafe krijgt de selectie, buildBurnBatches alleen 'safe' ──
      const { safe: burnSafe, rejected: burnRejected } = filterBurnSafe(selectedBurnRaw, freshVals);

      const { blockhash } = await conn.getLatestBlockhash('confirmed');
      const feeWallet = process.env.NEXT_PUBLIC_FEE_WALLET
        ? new PublicKey(process.env.NEXT_PUBLIC_FEE_WALLET)
        : null;

      // Legacy txs: lege accounts sluiten (close) + burn (alleen 'safe') — apart gehouden:
      // closes via onze sendRaw-route, burns via de wallet-adapter (signAndSendTransaction).
      // Closes lopen door dezelfde planner als Fun Mode: harvest-instructie per mint
      // vóór de closes, kleinere batch als er geharvest moet worden, en preflight met
      // split-retry vóór het tekenen. De accounts komen uit de al gedane scanHoldings,
      // dus planFromAccounts i.p.v. planSweep — dat scheelt twee RPC-rondes.
      const closeAccounts: CloseableAccount[] = freshEmpty.map((h) => ({
        address: h.tokenAccount,
        mint: h.mint,
        programId: h.programId,
        needsHarvest: h.needsHarvest ?? false,
        rentLamports: h.lamports,
      }));
      const closeBuilt = await planFromAccounts({
        connection: conn, owner, accounts: closeAccounts, feeWallet, blockhash, referrer,
        sponsor: useSponsor,
      });
      const burnUnitPrice = burnSafe.length > 0
        ? await getPriorityFee(conn, [
            owner, ...(feeWallet ? [feeWallet] : []), ...burnSafe.flatMap((h) => [h.tokenAccount, h.mint]),
          ])
        : 0;
      const burnBuilt = buildBurnBatches({
        owner, accounts: burnSafe, feeWallet, blockhash, referrer, computeUnitPrice: burnUnitPrice,
      });
      const closeLabels = closeBuilt.batches.map((b) => b.map((a) => shortMint(a.mint)));
      const burnLabels = burnBuilt.batches.map((b) => b.map(labelOf));

      // Versioned txs: Jupiter swaps (één per token)
      const versionedTxs: VersionedTransaction[] = [];
      const swapLabels: string[][] = [];
      const swapHoldings: TokenHolding[] = []; // parallel aan versionedTxs, voor de opbrengst per bevestigde swap
      // Parallel aan versionedTxs: rent van het input-account dat in dezelfde tx gesloten wordt
      // (0 = geen close toegevoegd, dan blijft het account leeg achter zoals voorheen).
      const swapCloseRent: number[] = [];
      const swapSkipped: SkipDetail[] = [];
      for (const h of freshSwap) {
        const quote = await getQuote(h.mint.toBase58(), h.amountRaw);
        if (!quote) {
          swapSkipped.push({ label: labelOf(h), reason: 'No swap route available right now.' });
          continue;
        }
        // Eén token dat Jupiter niet kan bouwen (vaak een paar kruimels, onder de
        // minimale swap) mag de hele run niet blokkeren: overslaan en doorgaan, zodat
        // de lege accounts en de andere swaps gewoon doorgaan.
        let vtx: VersionedTransaction;
        try {
          vtx = await buildSwapTransaction(quote, owner.toBase58(), FEE_ACCOUNT);
        } catch (err) {
          console.warn('swap build skipped', h.mint.toBase58(), err);
          swapSkipped.push({
            label: labelOf(h),
            reason: 'Too small to swap right now. The token stays in your wallet.',
          });
          continue;
        }
        // Verkocht account meteen in dezelfde transactie sluiten: één goedkeuring in plaats
        // van een tweede stap achteraf. Alleen in het veilige geval, anders gewone swap.
        const withClose = await appendCloseToSwap({
          connection: conn, vtx, owner, holding: h, quote, feeWallet, referrer, feeBps: FEE_BPS,
        });
        versionedTxs.push(withClose?.tx ?? vtx);
        swapCloseRent.push(withClose?.rentLamports ?? 0);
        swapLabels.push([labelOf(h)]);
        swapHoldings.push(h);
      }

      // Closes + swaps: vooraf tekenen (sign-all), daarna versturen via sendRaw.
      // Verse blockhash pas hier: scannen, quotes ophalen en plannen kosten tijd, en een
      // blockhash leeft maar 60–90 s. De swaps hebben Jupiter's eigen (verse) blockhash.
      const closeHash = await freshBlockhash(conn);
      for (const tx of closeBuilt.transactions) tx.recentBlockhash = closeHash.blockhash;
      const signedCloses = await signGroup(await cosignAll(closeBuilt.transactions));
      const signedVersioned = await signGroup(versionedTxs);
      track('sweep_signed', { mode: 'pro' });

      // Stond de wallet-popup te lang open, dan kunnen de closes niet meer landen.
      const closesExpired = signedCloses.length > 0
        && (await blockhashExpired(conn, closeHash.lastValidBlockHeight));
      if (closesExpired) {
        logSweepEvent({
          wallet: address, mode: 'pro', phase: 'sign', outcome: 'error',
          errorCode: 'blockhash_expired', message: BLOCKHASH_EXPIRED_MESSAGE,
          accountsPlanned: closeBuilt.batches.reduce((s, b) => s + b.length, 0), accountsDone: 0,
        });
      }
      const closeRes = closesExpired
        ? { ok: 0, confirmed: [] as { i: number; sig: string }[], notLanded: [] as number[],
            skipped: closeLabels.flat().map((label) => ({ label, reason: BLOCKHASH_EXPIRED_MESSAGE })) }
        : await sendAndCount(conn, signedCloses, closeLabels, closeHash.lastValidBlockHeight,
            refundsFor(signedCloses));

      // Swaps direct na de closes versturen — vroeger pas ná de burns, die elk een eigen
      // approval vragen; tegen die tijd was Jupiter's blockhash vaak al verlopen.
      const swapRes = await sendAndCount(conn, signedVersioned, swapLabels);
      // Gedropte swaps niet automatisch opnieuw: de quote is verouderd, en een nieuwe prijs
      // hoort de gebruiker eerst te zien.
      for (const i of swapRes.notLanded) {
        for (const label of swapLabels[i]) swapRes.skipped.push({ label, reason: NOT_LANDED_MESSAGE });
      }

      // Bevestigde closes met hun batch, over beide pogingen heen.
      const confirmedCloses = closeRes.confirmed.map((c) => ({ batch: closeBuilt.batches[c.i], sig: c.sig }));
      let closedCount = closeRes.ok;

      // Gedropte closes één keer opnieuw: verse stand, verse blockhash, nieuwe handtekening.
      // Pas ná de swaps, anders verloopt de blockhash van de al getekende swaps.
      const droppedCloses = closeRes.notLanded.flatMap((i) => closeBuilt.batches[i]);
      if (droppedCloses.length > 0) {
        setRetrying(true);
        let unresolved = droppedCloses; // nog zonder uitkomst als er iets gooit
        try {
          const { blockhash: retryPlanHash } = await freshBlockhash(conn);
          const retry = await planFromAccounts({
            connection: conn, owner, accounts: droppedCloses, feeWallet, blockhash: retryPlanHash, referrer,
            sponsor: useSponsor,
          });
          // Bij de gewone planner-skips voegen: die worden hieronder al getoond en gelogd.
          closeBuilt.skipped.push(...retry.skipped);
          closeBuilt.errors.push(...retry.errors);
          closeBuilt.errorDetails.push(...retry.errorDetails);
          unresolved = retry.batches.flat();
          if (retry.transactions.length > 0) {
            const retryHash = await freshBlockhash(conn);
            for (const tx of retry.transactions) tx.recentBlockhash = retryHash.blockhash;
            const retrySigned = await signGroup(await cosignAll(retry.transactions));
            if (await blockhashExpired(conn, retryHash.lastValidBlockHeight)) {
              throw new Error('Blockhash expired while waiting for the retry approval');
            }
            const retryLabels = retry.batches.map((b) => b.map((a) => shortMint(a.mint)));
            const res = await sendAndCount(conn, retrySigned, retryLabels, retryHash.lastValidBlockHeight,
              refundsFor(retrySigned));
            unresolved = res.notLanded.flatMap((i) => retry.batches[i]);
            closedCount += res.ok;
            closeRes.skipped.push(...res.skipped);
            confirmedCloses.push(...res.confirmed.map((c) => ({ batch: retry.batches[c.i], sig: c.sig })));
          }
        } catch (e) {
          logRetryFailed(e, unresolved.length);
        }
        for (const a of unresolved) closeRes.skipped.push({ label: shortMint(a.mint), reason: NOT_LANDED_MESSAGE });
        setRetrying(false);
      }

      // Burns: wallet tekent én verstuurt zelf (veilige Phantom-route).
      const burnRes = await sendBurnGroup(
        conn,
        (i, hash) => buildBurnBatchTransaction({
          owner, accounts: burnBuilt.batches[i], feeWallet, blockhash: hash, referrer, computeUnitPrice: burnUnitPrice,
        }),
        burnLabels,
      );

      // Referral-payouts registreren voor bevestigde close- en burn-batches. De fee-split
      // zit alleen op de rent-fee (SystemProgram-transfer), niet op de Jupiter-swap-fee.
      if (referrer && feeWallet) {
        // Bedrag i.p.v. een array: close-batches dragen rentLamports (CloseableAccount),
        // burn-batches lamports (TokenHolding).
        const rec = (gross: number, sig: string) => {
          const fee = Math.floor((gross * FEE_BPS) / 10_000);
          const { referrerLamports } = splitFee(fee, referrer);
          // Alleen de signature melden; de server verifieert + leidt de rest af.
          if (referrerLamports > 0) recordReferralPayout(sig);
        };
        for (const c of confirmedCloses) {
          rec(c.batch.reduce((s, a) => s + a.rentLamports, 0), c.sig);
        }
        for (const c of burnRes.confirmed) {
          rec(burnBuilt.batches[c.i].reduce((s, a) => s + a.lamports, 0), c.sig);
        }
        for (const c of swapRes.confirmed) {
          if (swapCloseRent[c.i] > 0) rec(swapCloseRent[c.i], c.sig);
        }
      }

      const burnedCount = burnRes.ok;

      // Opbrengst UITSLUITEND uit bevestigde transacties — nooit uit het plan. Zonder
      // bevestiging is er niets teruggewonnen en moet er 0.0000 SOL staan.
      const rentLamports =
        confirmedCloses.reduce((sum, c) => sum + c.batch.reduce((s, a) => s + a.rentLamports, 0), 0)
        + burnRes.confirmed.reduce((sum, c) => sum + burnBuilt.batches[c.i].reduce((s, a) => s + a.lamports, 0), 0)
        + swapRes.confirmed.reduce((sum, c) => sum + swapCloseRent[c.i], 0);
      const swapLamports = swapRes.confirmed.reduce(
            (sum, c) => sum + (freshVals.get(swapHoldings[c.i].mint.toBase58())?.outLamports ?? 0), 0);
      const grossLamports = rentLamports + swapLamports;
      const netLamports = grossLamports
        - Math.floor((rentLamports * FEE_BPS) / 10_000)
        - Math.floor((swapLamports * SWAP_FEE_BPS) / 10_000);

      // Alles wat níét is doorgegaan, met reden: planner-skips, burn-guard, mislukte txs.
      const details: SkipDetail[] = [
        ...closeBuilt.skipped.map((sk) => ({
          label: shortPk(sk.address),
          reason: sk.reason === 'preflight_failed'
            ? (closeBuilt.errors[0] ?? CLOSE_SKIP_TEXT.preflight_failed)
            : CLOSE_SKIP_TEXT[sk.reason],
        })),
        ...burnRejected.map((r) => ({ label: labelOf(r.holding), reason: r.reason })),
        ...swapSkipped,
        ...closeRes.skipped,
        ...burnRes.skipped,
        ...swapRes.skipped,
      ];

      // Skips die niet uit een transactie komen: planner-afwijzingen, de burn-guard en
      // tokens zonder swaproute. Mislukte transacties zijn hierboven al per tx gelogd.
      logSkipsByReason(
        { wallet: address, mode: 'pro', phase: 'preflight' },
        [
          ...closeBuilt.skipped.map((sk) => sk.reason),
          ...burnRejected.map((r) => r.reason),
          ...swapSkipped.map((sk) => sk.reason),
        ],
      );
      for (const message of closeBuilt.errorDetails) {
        logSweepEvent({
          wallet: address, mode: 'pro', phase: 'preflight', outcome: 'error',
          errorCode: 'batch_preflight_failed', message,
        });
      }

      const proResult: ProResult = {
        closed: closedCount,
        burned: burnedCount,
        swapped: swapRes.ok,
        skipped: details.length,
        sol: lamportsToSol(netLamports),
        details,
      };
      setResult(proResult);

      // Pas NA on-chain bevestiging: als er iets is opgeschoond, ververs de kaart naar de
      // nieuwe staat (verse herscan) en seinsein de read-only preview — zelfde flow als Fun Mode.
      if (closedCount + burnedCount + swapRes.ok > 0) {
        track('sweep_confirmed', {
          mode: 'pro',
          closed: closedCount,
          swapped: swapRes.ok,
          burned: burnedCount,
          reclaimed_sol: Number(proResult.sol.toFixed(4)),
        });
        setSwept(address ? { addr: address, result: proResult } : null);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('sweep-confirmed', { detail: { address } }));
        }
        scan(); // verse buckets ophalen → verwerkte items verdwijnen
      } else {
        setPhase('done'); // niets bevestigd → toon de (skip)samenvatting
      }
    } catch (e) {
      console.error(e);
      // Eén bron van waarheid voor de tekst (preflight, cancel, RPC-storing).
      const message = humanizeSweepError(e);
      trackSweepFailure('pro', e, message);
      logSweepEvent({
        wallet: address, mode: 'pro',
        phase: e instanceof PreflightError ? 'preflight' : 'sign',
        outcome: 'error',
        errorCode: e instanceof PreflightError ? e.code
          : e instanceof SponsorError ? `sponsor_${e.code}`.slice(0, 40)
          : isUserCancel(e) ? 'user_cancelled' : 'sweep_failed',
        message: withErrorDetail(message, e),
      });
      setErrorMsg(message);
      setPhase('error');
    }
  }

  // Confirm openen: resolve eerst de referrer (voor de fee-split + weergave), dan het scherm.
  async function openConfirm() {
    if (!address) return;
    setAckPermanent(false);
    try { setReferrer(await resolveReferrer(getProxyConnection(), new PublicKey(address))); }
    catch { setReferrer(null); }
    setPhase('confirm');
  }

  // Funnel: één keer per adres melden dat er werk is maar te weinig SOL om te vegen.
  const gasWarnVisible =
    totals.emptyCount + totals.swapCount + totals.burnCount > 0 &&
    balance != null &&
    balance < (swapSel.size > 0 ? MIN_SOL_FOR_SWAP : MIN_SOL_FOR_CLOSE) &&
    // Met Fee Payer mode en lege accounts is de sweep niet geblokkeerd, alleen beperkt.
    !(balance < MIN_SOL_FOR_CLOSE && !!sponsor && totals.emptyCount > 0);
  const gasBlockLogged = useRef<string | null>(null);
  useEffect(() => {
    if (!gasWarnVisible || !address || gasBlockLogged.current === address) return;
    gasBlockLogged.current = address;
    track('sweep_blocked_low_sol', { mode: 'pro' });
  }, [gasWarnVisible, address]);

  if (!isConnected) return null;
  if ((phase === 'scanning' || phase === 'idle') && !swept) return <p style={muted}>Scanning your wallet…</p>;

  const hasContent = swap.length > 0 || burn.length > 0 || nft.length > 0 || empty.length > 0;
  // Iets te doen? Lege accounts sluiten altijd; swap/burn/nft alleen indien geselecteerd.
  const canClean = totals.emptyCount + totals.swapCount + totals.burnCount > 0;
  const minGasNow = swapSel.size > 0 ? MIN_SOL_FOR_SWAP : MIN_SOL_FOR_CLOSE;
  const lowGas = balance != null && balance < minGasNow;
  // Fee Payer mode: onder MIN_SOL_FOR_CLOSE schieten wij het netwerkfee van de
  // close-batches voor, dus te weinig SOL blokkeert de knop niet zolang er lege accounts
  // zijn. Swaps en burns vallen dan wel weg; dat zegt de melding hieronder.
  const canSponsorClose = balance != null && balance < MIN_SOL_FOR_CLOSE
    && !!sponsor && totals.emptyCount > 0;
  const gasBlocked = lowGas && !canSponsorClose;
  const showGasWarn = canClean && gasBlocked; // niet tonen als er niets te vegen valt (dan wint "Nothing to clean")
  // Wat er bij een gesponsorde run afvalt, al vóór het tekenen in beeld.
  const sponsorLimitNotice = canSponsorClose
    ? [
        swapSel.size > 0 ? SPONSOR_NO_SWAP_NOTICE : '',
        burnSel.size + nftSel.size > 0 ? SPONSOR_NO_BURN_NOTICE : '',
      ].filter(Boolean).join(' ')
    : '';

  return (
    <div style={{ marginTop: '8px' }}>
      {swept && <SweptBanner swept={swept} />}
      {swept && phase === 'scanning' && (
        <p style={{ ...muted, marginTop: '12px' }}>Refreshing your wallet…</p>
      )}
      {swept && phase === 'ready' && !hasContent && (
        <p style={{ ...muted, marginTop: '12px' }}>Nothing left to clean.</p>
      )}
      {/* Een verkochte token laat een leeg account achter (Jupiter sluit het niet). De herscan
          zet ze in 'empty', maar zonder aanwijzing zag niemand dat er nog rent klaarstond:
          de banner zei "Wallet cleaned" en mensen vertrokken. Dus expliciet de tweede stap. */}
      {swept && swept.swapped > 0 && phase === 'ready' && empty.length > 0 && (() => {
        const rent = empty.reduce((s, a) => s + a.lamports, 0);
        const net = lamportsToSol(rent - Math.floor((rent * FEE_BPS) / 10_000));
        return (
          <div style={{ marginTop: '12px', padding: '12px 14px', borderRadius: '12px', background: 'rgba(153,69,255,0.12)', border: '1px solid rgba(153,69,255,0.4)' }}>
            <div style={{ fontWeight: 600, fontSize: '0.88rem', color: '#fff' }}>
              One more step: {empty.length} empty account{empty.length === 1 ? '' : 's'} still hold{empty.length === 1 ? 's' : ''} about {net.toFixed(4)} SOL
            </div>
            <div style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.65)', marginTop: '4px', lineHeight: 1.45 }}>
              Selling a token leaves its account open and empty. Close {empty.length === 1 ? 'it' : 'them'} to get the rent back (after the {FEE_BPS / 100}% fee).
            </div>
            <button
              style={{ ...primaryBtn, marginTop: '10px', opacity: gasBlocked ? 0.4 : 1, cursor: gasBlocked ? 'not-allowed' : 'pointer' }}
              disabled={gasBlocked}
              onClick={() => { track('pro_close_after_swap_click', { empty: empty.length }); openConfirm(); }}
            >
              Close {empty.length} account{empty.length === 1 ? '' : 's'}
            </button>
          </div>
        );
      })()}

      {(!swept || (phase === 'ready' && hasContent)) && (
      <>
      {/* SWAP */}
      {swap.length > 0 && (
        <Section title={`Swap to SOL · ${swap.length}`} sub="Sold via Jupiter — value preserved.">
          {swap.map((h) => (
            <Row key={key(h)} h={h} checked={swapSel.has(key(h))} onToggle={() => toggle(swapSel, key(h), setSwapSel)}
              right={(() => {
                const out = valuations.get(h.mint.toBase58())?.outLamports;
                // Geen quote (Jupiter onbereikbaar of geen route): niet "~0 SOL" tonen, dat
                // leest als waardeloos. De swap wordt bij het bouwen overgeslagen als er dan
                // nog steeds geen route is.
                return out ? `~${lamportsToSol(out).toFixed(4)} SOL` : 'value unknown';
              })()}
              warning={(() => {
                const v = valuations.get(h.mint.toBase58());
                const usd = usdValueOf(h, v);
                if (hasNoSellRoute(v)) {
                  return "Jupiter can't sell this token right now (no route), so it's not selected. It stays in your wallet.";
                }
                if (usd != null && usd >= DUST_PRESELECT_MAX_USD) {
                  return `Worth about $${Math.round(usd).toLocaleString('en-US')}. This is not dust. Selling it here costs a ${SWAP_FEE_BPS / 100}% fee.`;
                }
                if (usd == null) return 'Value unknown, so not selected. Tick it only if you want to sell it.';
                return undefined;
              })()} />
          ))}
        </Section>
      )}

      {/* BURN (junk fungibles) */}
      {burn.length > 0 && (
        <Section
          title={`Burn junk · ${burn.length}`}
          sub="No market to sell them on, so they are burned and their accounts closed for the rent. Selected for you — untick anything you want to keep. Burning is permanent."
          danger
          action={
            <div style={{ display: 'flex', gap: '6px' }}>
              <button style={smallBtn} onClick={() => setBurnSel(new Set(burn.map(key)))}>Select all junk</button>
              <button style={{ ...smallBtn, opacity: burnSel.size === 0 ? 0.4 : 1, cursor: burnSel.size === 0 ? 'not-allowed' : 'pointer' }} onClick={() => setBurnSel(new Set())} disabled={burnSel.size === 0}>Deselect all</button>
            </div>
          }
        >
          {burn.map((h) => (
            <BurnRow key={key(h)} h={h} checked={burnSel.has(key(h))} onToggle={() => toggle(burnSel, key(h), setBurnSel)} />
          ))}
        </Section>
      )}

      {/* BURN NFTs */}
      {nft.length > 0 && (
        <Section
          title={`Burn NFTs · ${nft.length}`}
          sub="Permanently destroyed. Off by default."
          danger
          action={
            <div style={{ display: 'flex', gap: '6px' }}>
              <button style={smallBtn} onClick={() => setNftSel(new Set(nft.map(key)))}>Select all</button>
              <button style={{ ...smallBtn, opacity: nftSel.size === 0 ? 0.4 : 1, cursor: nftSel.size === 0 ? 'not-allowed' : 'pointer' }} onClick={() => setNftSel(new Set())} disabled={nftSel.size === 0}>Deselect all</button>
            </div>
          }
        >
          {nft.map((h) => (
            <BurnRow key={key(h)} h={h} checked={nftSel.has(key(h))} onToggle={() => toggle(nftSel, key(h), setNftSel)} />
          ))}
        </Section>
      )}

      {empty.length > 0 && (
        <p style={{ ...muted, marginTop: '10px' }}>+ {empty.length} empty account{empty.length === 1 ? '' : 's'} will be closed for rent.</p>
      )}

      {/* Gas-blokkade: eigen amber waarschuwings-tier, boven de knop, disablet 'm.
          Alleen tonen als er iets te vegen valt — anders spreekt het "Nothing to clean" tegen. */}
      {showGasWarn && (
        <div style={warn}>
          {warnIcon}
          <span>{lowGasNotice(minGasNow)}</span>
        </div>
      )}

      {/* Fee Payer mode met te weinig SOL: de closes gaan door, de swap/burn niet. */}
      {(sponsorLimitNotice || notice) && (
        <div style={warn}>
          {warnIcon}
          <span>{notice || sponsorLimitNotice}</span>
        </div>
      )}

      <button
        style={{ ...primaryBtn, marginTop: '16px', opacity: (canClean && !gasBlocked) ? 1 : 0.4, cursor: (canClean && !gasBlocked) ? 'pointer' : 'not-allowed' }}
        disabled={!canClean || gasBlocked}
        onClick={openConfirm}
      >
        {canClean ? 'Review & sign' : 'Nothing to clean'}
      </button>

      {phase === 'working' && <p style={{ ...muted, marginTop: '8px' }}>{retrying ? RETRY_APPROVAL_MESSAGE : 'Working — approve in your wallet…'}</p>}
      {phase === 'error' && errorMsg && <p style={{ ...muted, marginTop: '8px', color: 'rgba(255,140,140,0.85)' }}>{errorMsg}</p>}
      {phase === 'done' && result && (
        <>
          <p style={{ ...muted, marginTop: '8px', color: '#14F195' }}>
            {result.closed} closed · {result.swapped} swapped · {result.burned} burned · {result.sol.toFixed(4)} SOL{result.skipped ? ` · ${result.skipped} skipped` : ''}
          </p>
          <SkipList details={result.details} />
        </>
      )}

      {/* Bevestigingsscherm — via portal naar <body> (parent-kaart heeft backdrop-filter,
          wat een fixed-overlay anders inklemt i.p.v. viewport-breed te tonen). */}
      {phase === 'confirm' && typeof document !== 'undefined' && createPortal(
        <div style={overlay} onClick={() => setPhase('ready')}>
          <div style={modal} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: '0 0 14px', fontFamily: 'General Sans, sans-serif', fontWeight: 700, fontSize: '1.15rem', color: '#fff' }}>Confirm cleanup</h3>

            <KV label={`Close ${totals.emptyCount} empty + swap ${totals.swapCount}`} />
            <KV label="Gross" value={`${totals.grossSol.toFixed(4)} SOL`} />
            <KV label={totals.swapCount > 0 ? `Fee (${FEE_BPS / 100}% rent, ${SWAP_FEE_BPS / 100}% swaps)` : `Fee (${FEE_BPS / 100}%)`} value={`− ${totals.feeSol.toFixed(4)} SOL`} dim />
            {referrer && splitFee(totals.rentFeeLamports, referrer).referrerLamports > 0 && (
              <p style={{ margin: '4px 0 0', fontSize: '0.76rem', color: 'rgba(20,241,149,0.85)', lineHeight: 1.4 }}>
                Referral active — 25% of the fee on closed/burned accounts ({formatSol(lamportsToSol(splitFee(totals.rentFeeLamports, referrer).referrerLamports))} SOL)
                {' '}goes to your referrer {shortAddress(referrer.toBase58())}, paid in the transaction.
              </p>
            )}
            <div style={{ height: 1, background: 'rgba(255,255,255,0.1)', margin: '10px 0' }} />
            <KV label="You receive" value={`${totals.netSol.toFixed(4)} SOL`} highlight />

            {totals.hasBurn && (
              <div style={{ marginTop: '16px', padding: '14px', borderRadius: '12px', background: 'rgba(255,60,80,0.08)', border: '1px solid rgba(255,80,100,0.35)' }}>
                <p style={{ margin: '0 0 8px', fontWeight: 700, color: '#ff8b8b', fontSize: '0.9rem' }}>
                  ⚠ {totals.burnCount} item{totals.burnCount === 1 ? '' : 's'} will be PERMANENTLY burned
                </p>
                <p style={{ margin: '0 0 10px', fontSize: '0.78rem', color: 'rgba(255,255,255,0.55)' }}>
                  Burning cannot be undone. The tokens/NFTs are gone forever.
                </p>
                <div
                  role="checkbox"
                  aria-checked={ackPermanent}
                  tabIndex={0}
                  onClick={() => setAckPermanent((v) => !v)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setAckPermanent((v) => !v); } }}
                  style={{ display: 'flex', gap: '8px', alignItems: 'center', cursor: 'pointer', fontSize: '0.82rem', color: '#fff' }}
                >
                  <input type="checkbox" checked={ackPermanent} readOnly tabIndex={-1} aria-hidden="true" style={{ pointerEvents: 'none', flexShrink: 0 }} />
                  I understand burning is permanent
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: '10px', marginTop: '18px' }}>
              <button style={ghostBtn} onClick={() => setPhase('ready')}>Cancel</button>
              <button
                style={{ ...primaryBtn, flex: 1, opacity: totals.hasBurn && !ackPermanent ? 0.4 : 1, cursor: totals.hasBurn && !ackPermanent ? 'not-allowed' : 'pointer' }}
                disabled={totals.hasBurn && !ackPermanent}
                onClick={execute}
              >
                Sign & clean
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
      </>
      )}
    </div>
  );
}

// Success-banner na een bevestigde Pro-clean.
/**
 * Wat er is overgeslagen én waarom. Een kaal aantal ("1 skipped") vertelt de gebruiker
 * niets; per item de reden erbij maakt duidelijk of er iets te doen valt (retry, gas,
 * bevroren account) of niet.
 */
function SkipList({ details }: { details: SkipDetail[] }) {
  if (details.length === 0) return null;
  return (
    <ul style={{ margin: '8px 0 0', padding: 0, listStyle: 'none', display: 'grid', gap: '4px' }}>
      {details.map((d, i) => (
        <li key={`${d.label}-${i}`} style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.55)', lineHeight: 1.45 }}>
          <span style={{ color: 'rgba(255,255,255,0.8)' }}>{d.label}</span> — {d.reason}
        </li>
      ))}
    </ul>
  );
}

function SweptBanner({ swept }: { swept: ProResult }) {
  const parts: string[] = [];
  if (swept.closed) parts.push(`${swept.closed} closed`);
  if (swept.swapped) parts.push(`${swept.swapped} swapped`);
  if (swept.burned) parts.push(`${swept.burned} burned`);
  return (
    <div style={{
      display: 'flex', alignItems: 'flex-start', gap: '10px',
      padding: '12px 14px', borderRadius: '12px',
      background: 'rgba(20,241,149,0.1)', border: '1px solid rgba(20,241,149,0.3)',
    }}>
      <svg width="16" height="16" viewBox="0 0 14 14" fill="none" style={{ flexShrink: 0, marginTop: '2px' }}>
        <path d="M2 7.5L5.5 11L12 3.5" stroke="#14F195" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <div>
        <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#14F195' }}>Wallet cleaned ✓</div>
        <div style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.6)', marginTop: '2px' }}>
          {parts.join(' · ')}{parts.length ? ' · ' : ''}
          <b style={{ color: 'rgba(255,255,255,0.85)', fontWeight: 700 }}>{swept.sol.toFixed(4)} SOL</b> reclaimed
          {swept.skipped ? ` · ${swept.skipped} skipped` : ''}
        </div>
        <SkipList details={swept.details} />
      </div>
    </div>
  );
}

/* ── kleine presentatie-componenten ── */
function Section({ title, sub, danger, action, children }: { title: string; sub: string; danger?: boolean; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div style={{ marginTop: '16px', padding: '14px', borderRadius: '12px', border: `1px solid ${danger ? 'rgba(255,80,100,0.25)' : 'rgba(255,255,255,0.1)'}`, background: danger ? 'rgba(255,60,80,0.04)' : 'rgba(255,255,255,0.03)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
        <span style={{ fontFamily: 'General Sans, sans-serif', fontWeight: 600, fontSize: '0.9rem', color: danger ? '#ff8b8b' : '#fff' }}>{title}</span>
        {action}
      </div>
      <p style={{ margin: '0 0 10px', fontSize: '0.74rem', color: 'rgba(255,255,255,0.45)' }}>{sub}</p>
      <div style={{
        display: 'flex', flexDirection: 'column', gap: '6px',
        maxHeight: 'min(50vh, 280px)',
        overflowY: 'auto',
        WebkitOverflowScrolling: 'touch', // iOS momentum-scroll
        overscrollBehavior: 'contain',    // scroll lekt niet naar de pagina
      }}>{children}</div>
    </div>
  );
}

// Klikbare rij: één expliciet klik-doel (div) i.p.v. label-geneste checkbox.
// Op iOS Safari vuurde de oude <label><input onChange> soms dubbel → selectie
// kwam als 0 binnen. De checkbox is nu presentationeel (readOnly, pointer-events
// uit) en de hele rij toggelt via één onClick. Toetsenbord via Enter/Spatie.
function ToggleRow({ checked, onToggle, children }: { checked: boolean; onToggle: () => void; children: React.ReactNode }) {
  return (
    <div
      role="checkbox"
      aria-checked={checked}
      tabIndex={0}
      onClick={onToggle}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onToggle(); } }}
      style={rowStyle}
    >
      <input
        type="checkbox"
        checked={checked}
        readOnly
        tabIndex={-1}
        aria-hidden="true"
        style={{ pointerEvents: 'none', flexShrink: 0 }}
      />
      {children}
    </div>
  );
}

function Row({ h, checked, onToggle, right, warning }: { h: TokenHolding; checked: boolean; onToggle: () => void; right?: string; warning?: string }) {
  return (
    <div>
      <ToggleRow checked={checked} onToggle={onToggle}>
        {h.image ? <img src={h.image} alt="" width={20} height={20} style={{ borderRadius: '50%' }} /> : <span style={dot} />}
        <span style={{ flex: 1, fontSize: '0.82rem', color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{h.name || shortMint(h.mint)}</span>
        {right && <span style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.55)' }}>{right}</span>}
      </ToggleRow>
      {warning && (
        <p style={{ margin: '2px 0 6px 28px', fontSize: '0.72rem', lineHeight: 1.4, color: checked ? '#FFB86B' : 'rgba(255,255,255,0.45)' }}>
          {warning}
        </p>
      )}
    </div>
  );
}

// Burn-rij: checkbox staat standaard UIT (checked komt uit lege selectie-set)
function BurnRow({ h, checked, onToggle }: { h: TokenHolding; checked: boolean; onToggle: () => void }) {
  return (
    <ToggleRow checked={checked} onToggle={onToggle}>
      {h.image ? <img src={h.image} alt="" width={20} height={20} style={{ borderRadius: '4px' }} /> : <span style={dot} />}
      <span style={{ flex: 1, fontSize: '0.82rem', color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{h.name || shortMint(h.mint)}</span>
      <span style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.4)' }}>{lamportsToSol(h.lamports).toFixed(4)} SOL</span>
    </ToggleRow>
  );
}

function KV({ label, value, dim, highlight }: { label: string; value?: string; dim?: boolean; highlight?: boolean }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '3px 0' }}>
      <span style={{ fontSize: '0.86rem', color: 'rgba(255,255,255,0.6)' }}>{label}</span>
      {value && <span style={{ fontSize: highlight ? '1.05rem' : '0.88rem', fontWeight: highlight ? 700 : 500, color: highlight ? '#14F195' : dim ? 'rgba(255,255,255,0.45)' : '#fff' }}>{value}</span>}
    </div>
  );
}

const rowStyle: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', padding: '2px 0' };
const dot: React.CSSProperties = { width: 20, height: 20, borderRadius: '50%', background: 'rgba(255,255,255,0.12)', flexShrink: 0 };
const muted: React.CSSProperties = { margin: 0, fontFamily: 'General Sans, sans-serif', fontSize: '0.85rem', color: 'rgba(255,255,255,0.6)' };
// Waarschuwings-tier (amber): duidelijk onderscheiden van muted-status én van de rode error.
const warn: React.CSSProperties = {
  display: 'flex', alignItems: 'flex-start', gap: '9px',
  margin: '16px 0 0', fontFamily: 'General Sans, sans-serif', fontSize: '0.85rem', fontWeight: 500, lineHeight: 1.5,
  color: '#F5B740', background: 'rgba(245,183,64,0.12)',
  border: '1px solid rgba(245,183,64,0.32)', borderRadius: '10px', padding: '10px 13px',
};
const warnIcon = (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }}>
    <path d="M12 3 2 20h20L12 3z" stroke="#F5B740" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M12 10v4" stroke="#F5B740" strokeWidth="1.8" strokeLinecap="round" />
    <circle cx="12" cy="17" r="0.9" fill="#F5B740" />
  </svg>
);
const primaryBtn: React.CSSProperties = { fontFamily: 'General Sans, sans-serif', fontWeight: 600, fontSize: '0.9rem', background: '#14F195', color: '#05140d', border: 'none', borderRadius: '999px', padding: '11px 22px', cursor: 'pointer' };
const ghostBtn: React.CSSProperties = { fontFamily: 'General Sans, sans-serif', fontWeight: 600, fontSize: '0.9rem', background: 'rgba(255,255,255,0.08)', color: '#fff', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '999px', padding: '11px 22px', cursor: 'pointer' };
const smallBtn: React.CSSProperties = { fontFamily: 'General Sans, sans-serif', fontWeight: 600, fontSize: '0.72rem', background: 'rgba(255,255,255,0.08)', color: '#fff', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '999px', padding: '4px 10px', cursor: 'pointer' };
const overlay: React.CSSProperties = { position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(4,4,10,0.7)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', overflowY: 'auto' };
const modal: React.CSSProperties = { width: '100%', maxWidth: '400px', maxHeight: '85vh', overflowY: 'auto', background: 'linear-gradient(160deg, #160c2b 0%, #0c0718 100%)', border: '1px solid rgba(153,69,255,0.3)', borderRadius: '18px', padding: '24px', boxShadow: '0 30px 80px rgba(0,0,0,0.6)' };
