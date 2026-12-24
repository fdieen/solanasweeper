import type { Connection, PublicKey } from '@solana/web3.js';

/** Grenzen in microLamports per compute unit. Zelfs op het plafond kost een burn-batch
 *  (400.000 CU) hooguit 0,00008 SOL extra, een close-batch van 17 hooguit 0,000025 SOL. */
// Rustige accounts melden vaak alleen nul-fees; dan geldt deze ondergrens.
export const PRIORITY_FEE_MIN = 10_000;
export const PRIORITY_FEE_MAX = 200_000;
export const PRIORITY_FEE_FALLBACK = 10_000;

const MAX_ACCOUNTS = 128; // limiet van getRecentPrioritizationFees

/**
 * Priority fee voor close- en burn-transacties: p75 van de recente niet-nul fees op de
 * accounts die we beschrijven, begrensd. Zonder priority fee werden transacties bij
 * drukte door het netwerk gedropt. Gooit nooit: bij een RPC-fout geldt de fallback.
 */
export async function getPriorityFee(
  connection: Connection,
  writableAccounts: PublicKey[],
): Promise<number> {
  try {
    const recent = await connection.getRecentPrioritizationFees({
      lockedWritableAccounts: writableAccounts.slice(0, MAX_ACCOUNTS),
    });
    const fees = recent.map((r) => r.prioritizationFee).filter((f) => f > 0).sort((a, b) => a - b);
    const p75 = fees.length > 0 ? fees[Math.ceil(fees.length * 0.75) - 1] : 0;
    return Math.min(PRIORITY_FEE_MAX, Math.max(PRIORITY_FEE_MIN, Math.ceil(p75)));
  } catch (e) {
    console.warn('[sweep] getRecentPrioritizationFees failed, using fallback', e);
    return PRIORITY_FEE_FALLBACK;
  }
}
