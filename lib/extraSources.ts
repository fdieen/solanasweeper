import { Connection, PublicKey, StakeProgram, SystemProgram } from '@solana/web3.js';

/**
 * Andere plekken waar SOL van een wallet vastzit, naast token-accounts (backlog q). ALLEEN LEZEN:
 * deze module bouwt of tekent niets. We kunnen ze (nog) niet zelf terughalen, dus de pagina
 * labelt ze eerlijk als "found, not reclaimable here yet" en zegt waar het wél kan.
 *
 * - Stake-accounts waarvan deze wallet de withdraw-authority is en die niet (meer) gedelegeerd
 *   zijn: de SOL staat stil en is direct op te nemen in de eigen wallet-app. Actieve stake is een
 *   bewuste belegging en tonen we bewust niet als "gevonden".
 * - Nonce-accounts met deze wallet als authority: de rent (~0.0014 SOL) komt vrij door het
 *   account leeg te halen.
 */
export type ExtraSources = {
  /** Stake die nu op te nemen is (inactief of nooit gedelegeerd). */
  stake: { count: number; sol: number };
  /** Stake die deze epoch nog aan het deactiveren is: volgende epoch op te nemen. */
  stakeCooling: { count: number; sol: number };
  nonce: { count: number; sol: number };
};

const LAMPORTS = 1_000_000_000;
// Stake-account (StakeStateV2): enum u32, rent_exempt_reserve u64, staker (32), withdrawer (32).
const STAKE_WITHDRAWER_OFFSET = 44;
// Nonce-account (80 bytes): version u32, state u32, authority (32).
const NONCE_SIZE = 80;
const NONCE_AUTHORITY_OFFSET = 8;

type ParsedStake = {
  type?: string;
  info?: { stake?: { delegation?: { deactivationEpoch?: string } } };
};

export async function scanExtraSources(conn: Connection, owner: PublicKey): Promise<ExtraSources> {
  const who = owner.toBase58();
  // allSettled: weigert de RPC één van de opvragen (bv. System-program-scan), dan tonen we de rest.
  const [stakeRes, nonceRes, epochRes] = await Promise.allSettled([
    conn.getParsedProgramAccounts(StakeProgram.programId, {
      filters: [{ memcmp: { offset: STAKE_WITHDRAWER_OFFSET, bytes: who } }],
    }),
    conn.getProgramAccounts(SystemProgram.programId, {
      filters: [{ dataSize: NONCE_SIZE }, { memcmp: { offset: NONCE_AUTHORITY_OFFSET, bytes: who } }],
      dataSlice: { offset: 0, length: 0 },
    }),
    conn.getEpochInfo(),
  ]);
  if (epochRes.status === 'rejected' && nonceRes.status === 'rejected') throw epochRes.reason;
  const stakeAccs = stakeRes.status === 'fulfilled' && epochRes.status === 'fulfilled' ? stakeRes.value : [];
  const nonceAccs = nonceRes.status === 'fulfilled' ? nonceRes.value : [];

  const out: ExtraSources = {
    stake: { count: 0, sol: 0 },
    stakeCooling: { count: 0, sol: 0 },
    nonce: { count: 0, sol: 0 },
  };
  const epoch = epochRes.status === 'fulfilled' ? BigInt(epochRes.value.epoch) : BigInt(0);
  for (const { account } of stakeAccs) {
    const data = account.data as { parsed?: ParsedStake } | Buffer;
    const parsed = 'parsed' in data ? data.parsed : undefined;
    const sol = account.lamports / LAMPORTS;
    if (parsed?.type === 'initialized') {
      out.stake.count += 1;
      out.stake.sol += sol;
      continue;
    }
    if (parsed?.type !== 'delegated') continue;
    const raw = parsed.info?.stake?.delegation?.deactivationEpoch;
    if (!raw) continue;
    const deact = BigInt(raw);
    if (deact < epoch) {
      out.stake.count += 1;
      out.stake.sol += sol;
    } else if (deact === epoch) {
      out.stakeCooling.count += 1;
      out.stakeCooling.sol += sol;
    }
    // deact > epoch (u64::MAX) = actieve stake: bewuste belegging, niet tonen.
  }
  for (const { account } of nonceAccs) {
    out.nonce.count += 1;
    out.nonce.sol += account.lamports / LAMPORTS;
  }
  return out;
}

export function hasExtras(x: ExtraSources | null | undefined): x is ExtraSources {
  return !!x && x.stake.count + x.stakeCooling.count + x.nonce.count > 0;
}
