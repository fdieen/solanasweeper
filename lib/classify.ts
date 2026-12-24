import { PublicKey } from '@solana/web3.js';
import { TOKEN_PROGRAM_ID } from '@solana/spl-token';

/**
 * Classificatie voor Pro Mode.
 * Kernregel: een token met route/prijs/lijst komt NOOIT in de burn-bak.
 */

export type TokenHolding = {
  tokenAccount: PublicKey;
  mint: PublicKey;
  programId: PublicKey;
  amountRaw: string; // ruwe balance (string, geen floats)
  decimals: number;
  lamports: number;  // rent in het token-account (terug bij sluiten)
  frozen: boolean;
  /**
   * closeAuthority staat op een ander adres dan de owner: alleen die authority kan
   * het account sluiten, dus de rent is voor de gebruiker onbereikbaar. Zie
   * hasForeignCloseAuthority in lib/funMode.ts.
   */
  closeLocked?: boolean;
  isNft: boolean;
  compressed: boolean;
  name?: string;     // metadata (DAS) — voor de burn-UI (naam herkennen)
  image?: string;    // logo/afbeelding (DAS)
  /**
   * Token-2022 met openstaande withheld transfer-fees. Zo'n account is pas
   * sluitbaar nadat de fees geharvest zijn; buildSweepTransaction zet daarvoor
   * een harvest-instructie per mint vóór de closes. Zonder dat faalt de close
   * met 0x23. Wordt gezet in lib/holdings.ts uit dezelfde parsed accountdata.
   */
  needsHarvest?: boolean;
};

export type Valuation = {
  hasRoute: boolean;    // Jupiter kan naar SOL routen
  hasPrice: boolean;    // bekende prijs (Jupiter Price API)
  inTokenList: boolean; // staat in een (geverifieerde) tokenlijst
  outLamports?: number;
  usdPrice?: number;    // prijs per token (Jupiter Price V3), voor de UI
  /** De waardebepaling kreeg geen antwoord van Jupiter: waarde onbekend. */
  unchecked?: boolean;
};

/**
 * Tokens die nooit verbrand mogen worden, wat de prijs-API ook zegt: stablecoins en
 * wrapped SOL. Laatste vangnet voor als de waardebepaling ooit weer stil faalt.
 */
export const NEVER_BURN_MINTS = new Set<string>([
  'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', // USDC
  'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', // USDT
  'So11111111111111111111111111111111111111112',  // wrapped SOL
  '2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo', // PYUSD
]);

export type Category =
  | 'empty'           // amount 0 → Fun Mode (sluiten)
  | 'swap'            // heeft waarde → swappen, NOOIT burnen
  | 'burn'            // fungible junk → burn-kandidaat (opt-in)
  | 'nft'             // NFT → burn-kandidaat (opt-in), nooit swap
  | 'skip-frozen'     // bevroren → niet burn/close-baar
  | 'skip-close-locked' // vreemde closeAuthority → close faalt altijd (0x4)
  | 'skip-compressed';// compressed NFT → v1 uitgesloten

/**
 * Een token heeft waarde zodra er een route, prijs, óf tokenlijst-vermelding is.
 * Fail-safe: geen waardebepaling, of een die geen antwoord kreeg, telt als waarde.
 * Liever een token dat we niet kunnen swappen dan een token dat we ten onrechte burnen.
 */
export function hasValue(v: Valuation | undefined): boolean {
  if (!v || v.unchecked) return true;
  return Boolean(v.hasRoute || v.hasPrice || v.inTokenList);
}

/** Boven deze USD-waarde is een token een positie, geen restje (zie ook DUST_PRESELECT_MAX_USD). */
export const DUST_MAX_USD = 10;

/**
 * Dode memecoin: Jupiter gaf een echt antwoord en heeft géén route naar SOL, maar de
 * Price API houdt nog een (oude) prijs vast, en die prijs maakt het geheel minder dan
 * DUST_MAX_USD waard. Zo'n token is niet te verkopen; zonder burn bleef het account met
 * zijn rent voor altijd staan (23 dec: 93 tokens bij één wallet, die de gebruiker daarna
 * bij een andere tool liet verbranden). Telt als junk, mag dus in de burn-bak.
 * Nooit bij: mislukte opvraag (unchecked), een route, een tokenlijst-vermelding, of een
 * waarde vanaf DUST_MAX_USD.
 */
export function isDeadWithStalePrice(h: TokenHolding, v: Valuation | undefined): boolean {
  if (!v || v.unchecked || v.hasRoute || v.inTokenList || !v.hasPrice) return false;
  if (!v.usdPrice) return false;
  const amount = Number(h.amountRaw) / 10 ** h.decimals;
  if (!Number.isFinite(amount)) return false;
  return amount * v.usdPrice < DUST_MAX_USD;
}

/** Fungible token dat verbrand mag worden: geen enkele waarde-indicatie, of dood met oude prijs. */
export function isBurnableJunk(h: TokenHolding, v: Valuation | undefined): boolean {
  return !hasValue(v) || isDeadWithStalePrice(h, v);
}

/**
 * Bepaalt de categorie van één token.
 * Belangrijk: zodra hasValue(v) → 'swap'. Een token met route/prijs kan
 * onmogelijk 'burn' worden (de waarde-check zit vóór de burn-uitkomst).
 */
export function classifyToken(h: TokenHolding, v: Valuation | undefined): Category {
  if (h.compressed) return 'skip-compressed'; // v1: cNFTs uitsluiten
  // Bevroren: niet te burnen. Leeg + klassiek Token-programma sluit wél (on-chain getoetst).
  if (h.frozen && !(h.amountRaw === '0' && h.programId.equals(TOKEN_PROGRAM_ID))) return 'skip-frozen';
  // Swappen kan nog (owner mag transfereren); sluiten/burn+close niet — de burn-tx
  // sluit het account erna en zou dus als geheel falen.
  if (h.closeLocked && (h.amountRaw === '0' || h.isNft || isBurnableJunk(h, v))) return 'skip-close-locked';
  if (h.amountRaw === '0') return 'empty';      // Fun Mode
  if (h.isNft) return 'nft';                    // NFT → opt-in burn, nooit swap
  if (NEVER_BURN_MINTS.has(h.mint.toBase58())) return 'swap';
  if (isDeadWithStalePrice(h, v)) return 'burn'; // dood: oude prijs, geen route, < $10
  if (hasValue(v)) return 'swap';               // WAARDE → nooit burnen
  return 'burn';                                 // junk → burn-kandidaat (voorgevinkt)
}

export type Buckets = {
  empty: TokenHolding[];
  swap: TokenHolding[];
  burn: TokenHolding[];
  nft: TokenHolding[];
  skipped: TokenHolding[];
};

export function classifyHoldings(
  holdings: TokenHolding[],
  valuations: Map<string, Valuation>
): Buckets {
  const b: Buckets = { empty: [], swap: [], burn: [], nft: [], skipped: [] };
  for (const h of holdings) {
    const v = valuations.get(h.mint.toBase58());
    switch (classifyToken(h, v)) {
      case 'empty': b.empty.push(h); break;
      case 'swap': b.swap.push(h); break;
      case 'burn': b.burn.push(h); break;
      case 'nft': b.nft.push(h); break;
      default: b.skipped.push(h); break;
    }
  }
  return b;
}
