import { Connection, PublicKey } from '@solana/web3.js';
import { scanClosable } from './solanaProxy';
import { summarize, lamportsToSol } from './funMode';
import { scanHoldings, valuateAll } from './holdings';
import { valuateMint } from './jupiter';
import { classifyHoldings } from './classify';
import { isPreselectableDust, usdValueOf } from './proMode';
import { SWAP_FEE_PERCENT } from './pricing';

/** Samenvatting van een wallet voor deelpagina's, OG-afbeeldingen en de Telegram-bot. Alleen lezen. */
export type WalletSummary = {
  wallet: string;
  /** Lege accounts = tokens die je ooit had en die weg zijn ("dode tokens"). */
  deadCount: number;
  /** Accounts die je houdt met surplus rent. */
  surplusCount: number;
  /** SOL die je terugkrijgt na de 10% fee (rent + surplus, zonder dust). */
  netSol: number;
  /** Dust die Pro Mode zou verkopen (zelfde logica als de checker); null = niet te prijzen. */
  dust: { count: number; usd: number; sol: number } | null;
  /** netSol + dust-SOL na swap-fee: hetzelfde totaal als de checker toont. */
  totalSol: number;
};

// Zelfde grens als MAX_DUST_MINTS in components/WalletPreview.tsx (Jupiter-calls beperken).
const MAX_DUST_MINTS = 40;
// Dust is een extraatje: duurt Jupiter te lang, dan tonen we alleen de rent.
const DUST_TIMEOUT_MS = 8000;
// Pauze vóór elke herhaalde Jupiter-opvraag (zie scanDust).
const RETRY_PAUSE_MS = 250;

/** Spiegel van scanDust in components/WalletPreview.tsx, server-side. Alleen lezen. */
async function scanDust(conn: Connection, owner: PublicKey): Promise<WalletSummary['dust']> {
  const holdings = (await scanHoldings(conn, owner)).filter((h) => h.amountRaw !== '0' && !h.isNft);
  const limited = holdings.slice(0, MAX_DUST_MINTS);
  const vals = await valuateAll(limited);
  // Op Vercel deelt de functie zijn uitgaande IP met veel andere apps, en lite-api.jup.ag
  // weigert dan soms een deel van de parallelle opvragen (429). Zo'n mint komt terug als
  // `unchecked` en telt niet mee, waardoor de kaart lager uitviel dan de checker (22 dec:
  // 0.0173 SOL op de kaart tegen 0.1698 SOL in de checker voor dezelfde wallet). Daarom de
  // mislukte opvragen nog een keer, één voor één, met een korte pauze ertussen.
  for (const h of limited) {
    const key = h.mint.toBase58();
    if (!vals.get(key)?.unchecked) continue;
    await new Promise((r) => setTimeout(r, RETRY_PAUSE_MS));
    try {
      vals.set(key, await valuateMint(key, h.amountRaw));
    } catch {
      /* blijft unchecked: telt niet mee, net als in de checker */
    }
  }
  const { swap } = classifyHoldings(limited, vals);
  let count = 0, usd = 0, lamports = 0;
  for (const h of swap) {
    const v = vals.get(h.mint.toBase58());
    if (!isPreselectableDust(h, v) || !v?.outLamports) continue;
    count += 1;
    usd += usdValueOf(h, v) ?? 0;
    lamports += v.outLamports;
  }
  // Diagnose (22 dec): op Vercel viel één dust-token weg dat de checker in de browser wél
  // telt. Eén regel per kaart in de Vercel-logs laat zien in welke stap het verdwijnt.
  try {
    const swapSet = new Set(swap.map((h) => h.mint.toBase58()));
    console.info('[check-card dust]', owner.toBase58().slice(0, 4), JSON.stringify(limited.map((h) => {
      const v = vals.get(h.mint.toBase58());
      return [h.mint.toBase58().slice(0, 6), swapSet.has(h.mint.toBase58()) ? 'swap' : 'other',
        v?.unchecked ? 'unchecked' : 'ok', v?.outLamports ?? null, Math.round((usdValueOf(h, v) ?? -1) * 100) / 100];
    })));
  } catch { /* logging mag nooit de kaart breken */ }
  return { count, usd, sol: lamportsToSol(lamports) * (1 - SWAP_FEE_PERCENT / 100) };
}

function withTimeout<T>(p: Promise<T>, ms: number, fallback: T): Promise<T> {
  return Promise.race([p.catch(() => fallback), new Promise<T>((r) => setTimeout(() => r(fallback), ms))]);
}

export function parseWallet(raw: string): PublicKey | null {
  try {
    const pk = new PublicKey(decodeURIComponent(raw).trim());
    return PublicKey.isOnCurve(pk.toBytes()) ? pk : null;
  } catch {
    return null;
  }
}

export async function summarizeWallet(owner: PublicKey): Promise<WalletSummary> {
  const url = process.env.HELIUS_RPC_URL || 'https://api.mainnet-beta.solana.com';
  const conn = new Connection(url, { commitment: 'confirmed', disableRetryOnRateLimit: true });
  const [found, dust] = await Promise.all([
    scanClosable(conn, owner),
    withTimeout(scanDust(conn, owner), DUST_TIMEOUT_MS, null),
  ]);
  const surplusCount = found.filter((a) => a.excess).length;
  const netSol = lamportsToSol(summarize(found).netLamports);
  return {
    wallet: owner.toBase58(),
    deadCount: found.length - surplusCount,
    surplusCount,
    netSol,
    dust,
    totalSol: netSol + (dust?.sol ?? 0),
  };
}

export function shortWallet(w: string): string {
  return `${w.slice(0, 4)}…${w.slice(-4)}`;
}
