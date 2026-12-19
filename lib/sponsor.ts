import {
  ComputeBudgetProgram,
  PublicKey,
  SystemInstruction,
  SystemProgram,
  type Transaction,
} from '@solana/web3.js';
import { TOKEN_2022_PROGRAM_ID, TOKEN_PROGRAM_ID } from '@solana/spl-token';

/**
 * Gesponsorde netwerkfee
 * ----------------------
 * Wallets vol dode tokens hebben vaak bijna geen SOL, en konden daardoor niet sweepen:
 * de netwerkfee moet vooraf betaald worden, de rent komt pas binnen in de transactie zelf.
 *
 * Oplossing: een aparte sponsor-wallet (NIET de fee-wallet) betaalt als feePayer de
 * netwerkfee, en krijgt die in dezelfde transactie terug uit de vrijgekomen rent
 * (SPONSOR_REIMBURSE_LAMPORTS). De platform-fee gaat zoals altijd naar de fee-wallet.
 * Mislukt de transactie, dan gaat er niets van de gebruiker weg; de sponsor verliest
 * alleen de netwerkfee. Omdat de sleutel van de sponsor-wallet op de server staat, houd je
 * daar bewust weinig SOL op; de fee-wallet zelf komt nooit op een server.
 *
 * Alleen voor Fun Mode (lege accounts sluiten). De server (/api/sponsor) tekent pas mee
 * nadat validateSponsoredTransaction() de transactie heeft goedgekeurd en een simulatie
 * geslaagd is. Die validatie is de beveiliging: wat hier niet expliciet is toegestaan,
 * wordt geweigerd.
 */

/**
 * Publiek adres van de sponsor-wallet. Aan in de browser als NEXT_PUBLIC_SPONSOR_ENABLED=1
 * én NEXT_PUBLIC_SPONSOR_WALLET een geldig adres is (pas zetten als SPONSOR_SECRET_KEY op
 * de server staat).
 */
export const SPONSOR_WALLET: PublicKey | null = (() => {
  if (process.env.NEXT_PUBLIC_SPONSOR_ENABLED !== '1') return null;
  try {
    const raw = process.env.NEXT_PUBLIC_SPONSOR_WALLET;
    return raw ? new PublicKey(raw) : null;
  } catch {
    return null;
  }
})();
export const SPONSOR_ENABLED = SPONSOR_WALLET !== null;

/** Twee handtekeningen: de sponsor (feePayer) en de eigenaar van de accounts. */
export const SPONSORED_SIGNATURES = 2;
export const LAMPORTS_PER_SIGNATURE = 5_000;
/** Wat de sponsor per transactie terugkrijgt: precies de basis-netwerkfee. */
export const SPONSOR_REIMBURSE_LAMPORTS = SPONSORED_SIGNATURES * LAMPORTS_PER_SIGNATURE;

export const MAX_SPONSORED_TX_PER_REQUEST = 8;

/** Terugbetaling aan de sponsor; komt ná de closes, dus uit de vrijgekomen rent. */
export function addSponsorReimbursement(tx: Transaction, owner: PublicKey, sponsor: PublicKey): void {
  tx.add(
    SystemProgram.transfer({ fromPubkey: owner, toPubkey: sponsor, lamports: SPONSOR_REIMBURSE_LAMPORTS }),
  );
}

export type SponsorValidation =
  | { ok: true; owner: PublicKey; closes: number }
  | { ok: false; reason: string };

const CLOSE_ACCOUNT = 9; // SPL Token / Token-2022 instructie-index
const TRANSFER_FEE_EXTENSION = 26; // Token-2022 TransferFeeExtension
const HARVEST_WITHHELD_TO_MINT = 4; // sub-instructie binnen TransferFeeExtension
const CB_SET_COMPUTE_UNIT_LIMIT = 2;

/**
 * Keurt een door de gebruiker al ondertekende transactie goed of af, vóórdat de sponsor
 * meetekent. Toegestaan is uitsluitend:
 *  - ComputeBudget: alleen setComputeUnitLimit (géén priority fee: die betaalt de sponsor);
 *  - SPL Token / Token-2022: CloseAccount met de eigenaar als bestemming én authority;
 *  - Token-2022: HarvestWithheldTokensToMint (permissionless, raakt de sponsor niet);
 *  - System: Transfer VAN de eigenaar (fee, referral, terugbetaling). Nooit van de sponsor.
 * De sponsor mag verder alleen voorkomen als feePayer en als ontvanger van een transfer,
 * en moet minstens SPONSOR_REIMBURSE_LAMPORTS terugkrijgen.
 */
export function validateSponsoredTransaction(tx: Transaction, sponsor: PublicKey): SponsorValidation {
  if (!tx.feePayer || !tx.feePayer.equals(sponsor)) return { ok: false, reason: 'fee_payer_not_sponsor' };
  if (!tx.recentBlockhash) return { ok: false, reason: 'no_blockhash' };
  if (tx.signatures.length !== SPONSORED_SIGNATURES) return { ok: false, reason: 'unexpected_signers' };

  const ownerSig = tx.signatures.find((s) => !s.publicKey.equals(sponsor));
  if (!ownerSig || !ownerSig.signature) return { ok: false, reason: 'owner_not_signed' };
  const owner = ownerSig.publicKey;
  // Controleert alle aanwezige handtekeningen (die van de sponsor ontbreekt nog).
  if (!tx.verifySignatures(false)) return { ok: false, reason: 'bad_owner_signature' };

  let closes = 0;
  let toSponsor = 0;

  for (const ix of tx.instructions) {
    const pid = ix.programId;

    if (pid.equals(ComputeBudgetProgram.programId)) {
      if (ix.data[0] !== CB_SET_COMPUTE_UNIT_LIMIT) return { ok: false, reason: 'compute_budget_not_allowed' };
      continue;
    }

    if (pid.equals(TOKEN_PROGRAM_ID) || pid.equals(TOKEN_2022_PROGRAM_ID)) {
      if (ix.keys.some((k) => k.pubkey.equals(sponsor))) return { ok: false, reason: 'sponsor_in_token_ix' };
      if (ix.data[0] === CLOSE_ACCOUNT) {
        const destination = ix.keys[1]?.pubkey;
        const authority = ix.keys[2]?.pubkey;
        if (!destination?.equals(owner) || !authority?.equals(owner)) {
          return { ok: false, reason: 'close_not_to_owner' };
        }
        closes++;
        continue;
      }
      if (
        pid.equals(TOKEN_2022_PROGRAM_ID) &&
        ix.data[0] === TRANSFER_FEE_EXTENSION &&
        ix.data[1] === HARVEST_WITHHELD_TO_MINT
      ) {
        continue;
      }
      return { ok: false, reason: 'token_ix_not_allowed' };
    }

    if (pid.equals(SystemProgram.programId)) {
      let type: string;
      try {
        type = SystemInstruction.decodeInstructionType(ix);
      } catch {
        return { ok: false, reason: 'system_ix_undecodable' };
      }
      if (type !== 'Transfer') return { ok: false, reason: 'system_ix_not_allowed' };
      const { fromPubkey, toPubkey, lamports } = SystemInstruction.decodeTransfer(ix);
      if (!fromPubkey.equals(owner)) return { ok: false, reason: 'transfer_not_from_owner' };
      if (toPubkey.equals(sponsor)) toSponsor += Number(lamports);
      continue;
    }

    return { ok: false, reason: 'program_not_allowed' };
  }

  if (closes === 0) return { ok: false, reason: 'no_closes' };
  if (toSponsor < SPONSOR_REIMBURSE_LAMPORTS) return { ok: false, reason: 'no_reimbursement' };
  return { ok: true, owner, closes };
}
