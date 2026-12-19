import { Connection, PublicKey } from '@solana/web3.js';
import { scanClosable } from './solanaProxy';
import { summarize, lamportsToSol } from './funMode';

/** Samenvatting van een wallet voor deelpagina's, OG-afbeeldingen en de Telegram-bot. Alleen lezen. */
export type WalletSummary = {
  wallet: string;
  /** Lege accounts = tokens die je ooit had en die weg zijn ("dode tokens"). */
  deadCount: number;
  /** Accounts die je houdt met surplus rent. */
  surplusCount: number;
  /** SOL die je terugkrijgt na de 10% fee (rent + surplus, zonder dust). */
  netSol: number;
};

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
  const found = await scanClosable(conn, owner);
  const surplusCount = found.filter((a) => a.excess).length;
  return {
    wallet: owner.toBase58(),
    deadCount: found.length - surplusCount,
    surplusCount,
    netSol: lamportsToSol(summarize(found).netLamports),
  };
}

export function shortWallet(w: string): string {
  return `${w.slice(0, 4)}…${w.slice(-4)}`;
}
