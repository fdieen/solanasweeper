import { PublicKey } from '@solana/web3.js';
import { TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID } from '@solana/spl-token';
import { FEE_BPS } from './pricing';

/* ── Constanten ── */
export { FEE_BPS };                     // fee-bron staat in lib/pricing.ts (web3.js-vrij)
export const MAX_CLOSES_PER_TX = 20;   // veilige batchgrootte (tx-limiet 1232 bytes)
export const LAMPORTS_PER_SOL = 1_000_000_000;

// Minimale SOL-balance (lamports) die de wallet moet hebben om de tx te kunnen
// laten simuleren/betalen. Onder deze drempel bestaat de fee-payer feitelijk
// niet → Phantom's simulatie faalt met "AccountNotFound" en toont een rode
// warning. We vangen dat vóór de tx af met een eigen vriendelijke melding.
// Twee drempels omdat de kosten per pad verschillen; tunebaar indien nodig:
//  - CLOSE/BURN: de fee-betaler moet na de fee rent-exempt blijven (getMinimumBalanceForRentExemption(0):
//    329.600 lamports sinds stap 3, lager na stap 4) + base fee (5.000/tx) + begrensde priority fee
//    (max 80.000, zie lib/priorityFee) → 0,0005 SOL. Was 0,001: blokkeerde wallets die het prima konden.
//  - SWAP (Jupiter): wrapAndUnwrapSol maakt een transient wSOL-account; het SPL token-account
//    rent-exempt minimum is 2.039.280 lamports, dus 2M is te laag → 0,003 SOL.
export const MIN_SOL_FOR_CLOSE = 500_000;   // 0.0005 SOL — close/burn (rent-exempt minimum wallet + fees)
export const MIN_SOL_FOR_SWAP = 3_000_000;  // 0.003 SOL — Jupiter-swap (transient wSOL rent + marge)

/**
 * Close-authority-check. Een token-account met een gezette closeAuthority die NIET de
 * owner is, kan alleen door die authority gesloten worden (Token-programma: 0x4
 * "owner does not match"). Drainers en sommige airdrop-scams zetten dit om de rent
 * zelf te kunnen innen. Zulke accounts zijn voor ons onsluitbaar: niet meetellen,
 * geen tx voor bouwen — anders faalt elke poging en blijft de gebruiker retryen.
 */
export function hasForeignCloseAuthority(
  closeAuthority: string | null | undefined,
  owner: string | null | undefined,
): boolean {
  return Boolean(closeAuthority && owner && closeAuthority !== owner);
}

/** Zelfde check op ruwe AccountLayout-data (closeAuthorityOption 1 = gezet). */
export function rawHasForeignCloseAuthority(data: {
  closeAuthorityOption: number;
  closeAuthority: PublicKey;
  owner: PublicKey;
}): boolean {
  return data.closeAuthorityOption === 1 && !data.closeAuthority.equals(data.owner);
}

/**
 * Close-fee schakelaar (analoog aan BURN_FEE_ENABLED voor burns). De close-tx int
 * 10% van de teruggewonnen rent naar de fee-wallet via een SystemProgram.transfer.
 *
 * Stond tijdelijk op `false` (test, commit eb78374) om te isoleren of Phantom/
 * Blowfish de close-only-tx op schaal flagt vanwege de fee-transfer. Weer aan.
 */
export const CLOSE_FEE_ENABLED: boolean = true;

export { TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID };

/* ── Types ── */
export type ClosableAccount = {
  pubkey: PublicKey;
  programId: PublicKey;
  lamports: number; // rent die terugkomt bij sluiten
  /**
   * Token-2022 met openstaande withheld transfer-fees. Zulke accounts zijn pas
   * sluitbaar ná een harvest-instructie; lib/sweep.ts (planSweep) doet dat.
   * Ze tellen wél mee in de scan en de reclaimable-som — vroeger werden ze
   * stilzwijgend weggefilterd, waardoor die rent onzichtbaar bleef.
   */
  needsHarvest?: boolean;
  /**
   * Account dat de gebruiker HOUDT (heeft tokens) maar meer rent bevat dan nu nodig is
   * sinds SIMD-0437. lamports = alleen dat surplus; het account blijft open en de tokens
   * blijven staan (WithdrawExcessLamports, SPL Token-instructie 38).
   */
  excess?: boolean;
};

/** Surplus kleiner dan dit laten we staan (niet de moeite van een instructie). */
export const MIN_EXCESS_LAMPORTS = 100_000; // 0.0001 SOL
/** SPL Token-accounts (legacy programma) zijn altijd 165 bytes. */
export const TOKEN_ACCOUNT_SIZE = 165;

export type Summary = {
  count: number;
  grossLamports: number;
  feeLamports: number;
  netLamports: number;
};

// Losse vorm van een item uit getParsedTokenAccountsByOwner().value
type ParsedInfo = NonNullable<NonNullable<ParsedTokenItem['account']['data']['parsed']>['info']>;
type ParsedTokenItem = {
  pubkey: PublicKey;
  account: {
    lamports: number;
    data: {
      parsed?: {
        info?: {
          tokenAmount?: { amount?: string };
          state?: string;
          owner?: string;
          closeAuthority?: string;
          extensions?: Array<{
            extension?: string;
            state?: { withheldAmount?: string };
          }>;
        };
      };
    };
  };
};

/* ── Filter: ALLEEN écht lege, sluitbare accounts ──
 * - ruwe amount === "0" (string, geen floats)
 * - niet 'frozen'
 * - Token-2022 met openstaande withheld transfer-fees wordt NIET meer weggegooid:
 *   die krijgt needsHarvest en is sluitbaar zodra planSweep er een harvest vóór zet.
 *   Zo telt die rent mee in de checker i.p.v. onzichtbaar te blijven.
 */
export function filterClosable(
  items: ParsedTokenItem[],
  programId: PublicKey
): ClosableAccount[] {
  const out: ClosableAccount[] = [];
  for (const item of items) {
    const info = item.account?.data?.parsed?.info;
    if (!info) continue;

    if (info.tokenAmount?.amount !== '0') continue; // niet leeg
    // Bevroren + leeg sluit gewoon bij het klassieke Token-programma (on-chain getoetst);
    // Token-2022 niet geverifieerd → daar overslaan.
    if (info.state === 'frozen' && programId.equals(TOKEN_2022_PROGRAM_ID)) continue;
    if (hasForeignCloseAuthority(info.closeAuthority, info.owner)) continue; // alleen de authority kan sluiten

    // Token-2022: openstaande withheld transfer-fees moeten eerst geharvest worden.
    // De parsed accountdata hebben we hier al, dus dit kost geen extra RPC-ronde.
    const hasWithheld = (info.extensions ?? []).some(
      (e) =>
        e.extension === 'transferFeeAmount' &&
        e.state?.withheldAmount !== undefined &&
        e.state.withheldAmount !== '0'
    );

    out.push({
      pubkey: item.pubkey,
      programId,
      lamports: item.account.lamports,
      needsHarvest: hasWithheld,
    });
  }
  return out;
}

/* ── Surplus rent op accounts die je houdt ──
 * Alleen het klassieke Token-programma (Token-2022 nog niet on-chain getoetst).
 * Overslaan: lege accounts (die worden gesloten), wrapped SOL (niet ondersteund door
 * de instructie), bevroren accounts, en surplus onder MIN_EXCESS_LAMPORTS.
 */
export function filterExcess(items: ParsedTokenItem[], rentMinLamports: number): ClosableAccount[] {
  const out: ClosableAccount[] = [];
  for (const item of items) {
    const info = item.account?.data?.parsed?.info as (ParsedInfo & { isNative?: boolean }) | undefined;
    if (!info) continue;
    if (info.tokenAmount?.amount === '0' || info.tokenAmount?.amount === undefined) continue;
    if (info.isNative) continue;
    if (info.state === 'frozen') continue;
    const surplus = item.account.lamports - rentMinLamports;
    if (surplus < MIN_EXCESS_LAMPORTS) continue;
    out.push({ pubkey: item.pubkey, programId: TOKEN_PROGRAM_ID, lamports: surplus, excess: true });
  }
  return out;
}

/* ── Hulp ── */
export function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

export function summarize(accounts: ClosableAccount[], feeBps = FEE_BPS): Summary {
  const gross = accounts.reduce((s, a) => s + a.lamports, 0);
  const fee = Math.floor((gross * feeBps) / 10_000);
  return {
    count: accounts.length,
    grossLamports: gross,
    feeLamports: fee,
    netLamports: gross - fee,
  };
}

export function lamportsToSol(lamports: number): number {
  return lamports / LAMPORTS_PER_SOL;
}

/* Bouwen van close-transacties zit in lib/sweep.ts (buildSweepTransaction +
 * planFromAccounts). buildBatchTransaction/buildBatches stonden hier, maar hadden
 * geen harvest-instructie voor Token-2022 en een eigen batchgrootte; Fun Mode en
 * Pro Mode gebruiken nu dezelfde bouwer, zodat ze niet uit elkaar kunnen lopen. */

/** UI-tekst voor een lijst: "3 empty accounts to close + 12 accounts with surplus rent". */
export function describeAccounts(accounts: ClosableAccount[]): string {
  const ex = accounts.filter((a) => a.excess).length;
  const em = accounts.length - ex;
  const parts: string[] = [];
  if (em > 0) parts.push(`${em} empty token account${em === 1 ? '' : 's'} to close`);
  if (ex > 0) parts.push(`surplus rent from ${ex} account${ex === 1 ? '' : 's'} you keep`);
  return parts.join(' + ');
}
