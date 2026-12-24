import { SWAP_FEE_BPS } from '@/lib/pricing';
import { VersionedTransaction } from '@solana/web3.js';
import type { Valuation } from './classify';

export const SOL_MINT = 'So11111111111111111111111111111111111111112';

// 10% — Jupiter-docs noemen geen harde cap (uint16). LIVE bevestigen met een quote-test
// vóór we erop vertrouwen; anders verlagen we deze constante.
export const PLATFORM_FEE_BPS = SWAP_FEE_BPS; // max 255 bij Jupiter swap/v1

// Jupiter weigert een swap met platformFee zonder feeAccount ("feeAccount is required for
// swap with platformFee"). Zonder geconfigureerd fee-account vragen we dus een quote
// zónder fee, zodat de swap van de gebruiker niet stil faalt.
const FEE_ACCOUNT_CONFIGURED = Boolean(process.env.NEXT_PUBLIC_JUP_FEE_ACCOUNT);

// Jupiter heeft quote-api.jup.ag/v6 (DNS weg) en price/v2 (HTTP-fout) uitgefaseerd. Elke
// quote en prijs faalde daardoor stil, waardoor alles met een saldo — ook USDC — als
// waardeloos in de burn-bak viel en Pro Mode-swaps nooit een route vonden.
// lite-api.jup.ag is het keyless endpoint met dezelfde paden als api.jup.ag (dat een
// API-key wil). Live getest 2026-12-19: price/v3 en swap/v1/quote antwoorden zonder key.
const QUOTE_URL = 'https://lite-api.jup.ag/swap/v1/quote';
const SWAP_URL = 'https://lite-api.jup.ag/swap/v1/swap';
const PRICE_URL = 'https://lite-api.jup.ag/price/v3';

export type Quote = { outAmount: string; platformFee?: { amount?: string; feeBps?: number } | null; [k: string]: unknown };

/** Uitkomst van een opvraag: `failed` = Jupiter gaf geen bruikbaar antwoord (netwerk, 5xx,
 *  429, 401/403/404) — dat is iets anders dan "geen route" of "geen prijs". */
type Lookup<T> = { value: T | null; failed: boolean };

async function fetchQuote(inputMint: string, amountRaw: string, slippageBps: number): Promise<Lookup<Quote>> {
  if (inputMint === SOL_MINT) return { value: null, failed: false };
  const url =
    `${QUOTE_URL}?inputMint=${inputMint}&outputMint=${SOL_MINT}` +
    `&amount=${amountRaw}&slippageBps=${slippageBps}` +
    (FEE_ACCOUNT_CONFIGURED ? `&platformFeeBps=${PLATFORM_FEE_BPS}` : '');
  try {
    const res = await fetch(url);
    // 400 = Jupiter zegt inhoudelijk nee (geen route, niet verhandelbaar): een echt antwoord.
    if (res.status === 400) return { value: null, failed: false };
    if (!res.ok) return { value: null, failed: true };
    const q = await res.json();
    if (!q || q.error || !q.outAmount || q.outAmount === '0') return { value: null, failed: false };
    return { value: q as Quote, failed: false };
  } catch {
    return { value: null, failed: true };
  }
}

/** Haal een swap-quote (token → SOL). null = geen route (of opvraag mislukt). */
export async function getQuote(
  inputMint: string,
  amountRaw: string,
  slippageBps = 100
): Promise<Quote | null> {
  return (await fetchQuote(inputMint, amountRaw, slippageBps)).value;
}

/*
 * Prijzen gebundeld opvragen. lite-api's price/v3 staat maar een handvol losse calls per
 * venster toe (x-ratelimit-remaining 4 na één call, gemeten 24 dec). valuateAll en de
 * checker vroegen per mint een prijs op, dus vanaf ~5 tokens kreeg de rest 429 → unchecked
 * → "waarde onbekend" → swap-bak zonder route → "No swap route" (23 dec: 93 tokens).
 * price/v3 accepteert tot 50 ids per call: aanvragen binnen ~25 ms worden samengevoegd.
 * Elke bestaande aanroeper (valuateMint, getPrice) gaat hier automatisch doorheen.
 */
const PRICE_BATCH = 50;
const PRICE_FLUSH_MS = 25;
let pendingPrices: Map<string, ((r: Lookup<number>) => void)[]> | null = null;

async function fetchPriceChunk(mints: string[]): Promise<Map<string, Lookup<number>>> {
  const out = new Map<string, Lookup<number>>();
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(`${PRICE_URL}?ids=${mints.join(',')}`);
      if (res.status === 429) {
        await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
        continue;
      }
      if (!res.ok) break;
      const j = await res.json();
      // V3: { [mint]: { usdPrice, ... } }. Ontbreekt de mint, dan heeft Jupiter geen prijs.
      for (const m of mints) {
        const p = j?.[m]?.usdPrice;
        out.set(m, { value: typeof p === 'number' && p > 0 ? p : null, failed: false });
      }
      return out;
    } catch {
      break;
    }
  }
  for (const m of mints) out.set(m, { value: null, failed: true });
  return out;
}

async function flushPrices() {
  const batch = pendingPrices;
  pendingPrices = null;
  if (!batch) return;
  const mints = [...batch.keys()];
  for (let i = 0; i < mints.length; i += PRICE_BATCH) {
    const chunk = mints.slice(i, i + PRICE_BATCH);
    const results = await fetchPriceChunk(chunk);
    for (const m of chunk) for (const resolve of batch.get(m) ?? []) resolve(results.get(m)!);
  }
}

function fetchPrice(mint: string): Promise<Lookup<number>> {
  return new Promise((resolve) => {
    if (!pendingPrices) {
      pendingPrices = new Map();
      setTimeout(flushPrices, PRICE_FLUSH_MS);
    }
    const waiting = pendingPrices.get(mint) ?? [];
    waiting.push(resolve);
    pendingPrices.set(mint, waiting);
  });
}

/** Bekende prijs (USD) of null. */
export async function getPrice(mint: string): Promise<number | null> {
  return (await fetchPrice(mint)).value;
}

/** Waardebepaling van een mint: route + prijs. inTokenList optioneel (v2). */
export async function valuateMint(mint: string, amountRaw: string): Promise<Valuation> {
  const [quote, price] = await Promise.all([fetchQuote(mint, amountRaw, 100), fetchPrice(mint)]);
  return {
    hasRoute: quote.value != null,
    hasPrice: price.value != null,
    inTokenList: false,
    // Bruto opbrengst: Jupiter's outAmount is al ná de platform-fee. De UI trekt de
    // fee zelf af (SWAP_FEE_BPS), dus hier de fee er weer bij optellen.
    outLamports: quote.value
      ? Number(quote.value.outAmount) + Number(quote.value.platformFee?.amount ?? 0)
      : undefined,
    usdPrice: price.value ?? undefined,
    // Alleen als béíde opvragen een echt antwoord gaven weten we dat een token waardeloos
    // is. Anders is het onbekend, en onbekend wordt nooit burn (zie hasValue).
    unchecked: quote.failed || price.failed,
  };
}

/**
 * Bouw de swap-transactie uit een quote.
 * feeAccount = vooraf geïnitialiseerd wSOL fee-token-account (voor de swap-fee, SWAP_FEE_BPS).
 */
export async function buildSwapTransaction(
  quote: Quote,
  userPublicKey: string,
  feeAccount?: string
): Promise<VersionedTransaction> {
  const body: Record<string, unknown> = {
    quoteResponse: quote,
    userPublicKey,
    wrapAndUnwrapSol: true,
    dynamicComputeUnitLimit: true,
  };
  if (feeAccount) body.feeAccount = feeAccount;

  const res = await fetch(SWAP_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    // Status + begin van Jupiter's antwoord meegeven, zodat sweep_events laat zien wáárom.
    const detail = (await res.text().catch(() => '')).slice(0, 160);
    throw new Error(`Jupiter swap build failed (${res.status}) ${detail}`.trim());
  }
  const { swapTransaction } = await res.json();
  const buf = Uint8Array.from(atob(swapTransaction), (c) => c.charCodeAt(0));
  return VersionedTransaction.deserialize(buf);
}
