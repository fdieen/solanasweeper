import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ComputeBudgetProgram, Keypair, PublicKey, SystemProgram, Transaction, TransactionInstruction,
} from '@solana/web3.js';
import {
  TOKEN_PROGRAM_ID, AuthorityType,
  createCloseAccountInstruction, createSetAuthorityInstruction,
} from '@solana/spl-token';
import {
  validateSponsoredTx, sponsorTransaction, sponsorRefundLamports, resyncSponsorRefund,
  networkFeeLamports, closedAccountsOf, SPONSOR_MAX_CU_PRICE,
} from './sponsor.ts';
import { MIN_REFERRER_LAMPORTS } from './fees.ts';

/**
 * Tests voor de allowlist van /api/sponsor.
 *
 * Dit is de plek waar de sponsor-sleutel tekent, dus de vraag is niet "werkt het" maar
 * "wat tekent hij níét". Elke test bouwt een echte Transaction (geen mock), zodat de
 * instructiedata precies zo in elkaar zit als in productie, en controleert dat de
 * allowlist hem accepteert of met een reden weigert.
 *
 * Draaien: npm test
 */

const SPONSOR = Keypair.generate().publicKey;
const OWNER = Keypair.generate().publicKey;
const FEE_WALLET = Keypair.generate().publicKey;
const TOKEN_ACCOUNT = Keypair.generate().publicKey;
const STRANGER = Keypair.generate().publicKey;
/** 32 nulbytes: compileMessage wil alleen een decodeerbare blockhash, geen echte. */
const BLOCKHASH = PublicKey.default.toBase58();

const CU_LIMIT = 26_000;
const CU_PRICE = 10_000;
const FEE_LAMPORTS = 20_000;

const allow = { sponsor: SPONSOR, feeWallet: FEE_WALLET };

/**
 * Een gesponsorde close-batch zoals buildSweepTransaction hem bouwt: compute budget,
 * één close naar de owner, de platform-fee, en daarna de terugbetaling aan de sponsor.
 */
function validCloseBatch(): Transaction {
  const tx = new Transaction();
  tx.add(ComputeBudgetProgram.setComputeUnitLimit({ units: CU_LIMIT }));
  tx.add(ComputeBudgetProgram.setComputeUnitPrice({ microLamports: CU_PRICE }));
  tx.add(createCloseAccountInstruction(TOKEN_ACCOUNT, OWNER, OWNER, [], TOKEN_PROGRAM_ID));
  tx.add(SystemProgram.transfer({ fromPubkey: OWNER, toPubkey: FEE_WALLET, lamports: FEE_LAMPORTS }));
  tx.feePayer = OWNER;
  tx.recentBlockhash = BLOCKHASH;
  return sponsorTransaction(tx, OWNER, SPONSOR);
}

/** Het bedrag van een System-transfer in een al gebouwde tx overschrijven. */
function overwriteTransferLamports(tx: Transaction, to: PublicKey, lamports: number): void {
  const ix = tx.instructions.find((i) => i.programId.equals(SystemProgram.programId)
    && i.keys.length === 2 && i.keys[1].pubkey.equals(to));
  assert.ok(ix, 'transfer not found in the transaction');
  new DataView(ix.data.buffer, ix.data.byteOffset, ix.data.byteLength)
    .setBigUint64(4, BigInt(lamports), true);
}

/* ── Geaccepteerd ── */

test('a valid close batch is accepted', () => {
  assert.equal(validateSponsoredTx(validCloseBatch(), allow), null);
});

test('the refund is numSignatures * 5000 plus the priority fee of this transaction', () => {
  const tx = validCloseBatch();
  // 2 handtekeningen (sponsor + owner) + ceil(26.000 * 10.000 / 1e6) = 10.000 + 260.
  const expected = networkFeeLamports(2, CU_LIMIT, CU_PRICE);
  assert.equal(expected, 10_260);
  assert.equal(sponsorRefundLamports(tx), expected);
  assert.equal(tx.compileMessage().header.numRequiredSignatures, 2);
});

test('a valid batch with a referral split is accepted', () => {
  const tx = new Transaction();
  tx.add(ComputeBudgetProgram.setComputeUnitLimit({ units: CU_LIMIT }));
  tx.add(ComputeBudgetProgram.setComputeUnitPrice({ microLamports: CU_PRICE }));
  tx.add(createCloseAccountInstruction(TOKEN_ACCOUNT, OWNER, OWNER, [], TOKEN_PROGRAM_ID));
  // splitFee(80.000, referrer) = 25% naar de referrer, de rest naar de fee-wallet.
  const referrerShare = Math.floor((80_000 * 2500) / 10_000);
  assert.ok(referrerShare >= MIN_REFERRER_LAMPORTS);
  tx.add(SystemProgram.transfer({ fromPubkey: OWNER, toPubkey: FEE_WALLET, lamports: 80_000 - referrerShare }));
  tx.add(SystemProgram.transfer({ fromPubkey: OWNER, toPubkey: STRANGER, lamports: referrerShare }));
  tx.feePayer = OWNER;
  tx.recentBlockhash = BLOCKHASH;
  assert.equal(validateSponsoredTx(sponsorTransaction(tx, OWNER, SPONSOR), allow), null);
});

test('closedAccountsOf reports the accounts whose rent is reclaimed', () => {
  assert.deepEqual(
    closedAccountsOf(validCloseBatch()).map((k) => k.toBase58()),
    [TOKEN_ACCOUNT.toBase58()],
  );
});

/* ── Geweigerd ── */

test('a transfer from the sponsor is rejected', () => {
  const tx = validCloseBatch();
  tx.add(SystemProgram.transfer({ fromPubkey: SPONSOR, toPubkey: STRANGER, lamports: 1 }));
  assert.equal(validateSponsoredTx(tx, allow), 'transfer must come from the owner');
});

test('a SetAuthority instruction is rejected', () => {
  const tx = new Transaction();
  tx.add(ComputeBudgetProgram.setComputeUnitLimit({ units: CU_LIMIT }));
  tx.add(ComputeBudgetProgram.setComputeUnitPrice({ microLamports: CU_PRICE }));
  tx.add(createCloseAccountInstruction(TOKEN_ACCOUNT, OWNER, OWNER, [], TOKEN_PROGRAM_ID));
  tx.add(createSetAuthorityInstruction(
    TOKEN_ACCOUNT, OWNER, AuthorityType.CloseAccount, STRANGER, [], TOKEN_PROGRAM_ID,
  ));
  tx.feePayer = OWNER;
  tx.recentBlockhash = BLOCKHASH;
  assert.equal(
    validateSponsoredTx(sponsorTransaction(tx, OWNER, SPONSOR), allow),
    'token instruction not allowed',
  );
});

test('an unknown program is rejected', () => {
  const unknown = Keypair.generate().publicKey;
  const tx = validCloseBatch();
  tx.add(new TransactionInstruction({
    programId: unknown,
    keys: [{ pubkey: OWNER, isSigner: true, isWritable: true }],
    data: Buffer.from([1, 2, 3]),
  }));
  assert.equal(validateSponsoredTx(tx, allow), `program not allowed: ${unknown.toBase58()}`);
});

test('a refund that is too high is rejected', () => {
  const tx = validCloseBatch();
  overwriteTransferLamports(tx, SPONSOR, sponsorRefundLamports(tx) + 1);
  assert.equal(validateSponsoredTx(tx, allow), 'refund is not the expected amount');
});

test('a refund that is too low is rejected', () => {
  const tx = validCloseBatch();
  overwriteTransferLamports(tx, SPONSOR, sponsorRefundLamports(tx) - 1);
  assert.equal(validateSponsoredTx(tx, allow), 'refund is not the expected amount');
});

test('a transaction without anything to reclaim is rejected', () => {
  const tx = new Transaction();
  tx.add(ComputeBudgetProgram.setComputeUnitLimit({ units: CU_LIMIT }));
  tx.add(SystemProgram.transfer({ fromPubkey: OWNER, toPubkey: FEE_WALLET, lamports: FEE_LAMPORTS }));
  tx.feePayer = OWNER;
  tx.recentBlockhash = BLOCKHASH;
  assert.equal(validateSponsoredTx(sponsorTransaction(tx, OWNER, SPONSOR), allow), 'nothing to reclaim');
});

test('a close that pays someone other than the owner is rejected', () => {
  const tx = new Transaction();
  tx.add(ComputeBudgetProgram.setComputeUnitLimit({ units: CU_LIMIT }));
  tx.add(createCloseAccountInstruction(TOKEN_ACCOUNT, STRANGER, OWNER, [], TOKEN_PROGRAM_ID));
  tx.feePayer = OWNER;
  tx.recentBlockhash = BLOCKHASH;
  assert.equal(
    validateSponsoredTx(sponsorTransaction(tx, OWNER, SPONSOR), allow),
    'close must pay the owner',
  );
});

test('a second recipient besides the fee wallet and the referrer is rejected', () => {
  const tx = new Transaction();
  tx.add(ComputeBudgetProgram.setComputeUnitLimit({ units: CU_LIMIT }));
  tx.add(createCloseAccountInstruction(TOKEN_ACCOUNT, OWNER, OWNER, [], TOKEN_PROGRAM_ID));
  tx.add(SystemProgram.transfer({ fromPubkey: OWNER, toPubkey: FEE_WALLET, lamports: FEE_LAMPORTS }));
  tx.add(SystemProgram.transfer({ fromPubkey: OWNER, toPubkey: STRANGER, lamports: 9_000 }));
  tx.add(SystemProgram.transfer({ fromPubkey: OWNER, toPubkey: Keypair.generate().publicKey, lamports: 9_000 }));
  tx.feePayer = OWNER;
  tx.recentBlockhash = BLOCKHASH;
  assert.equal(
    validateSponsoredTx(sponsorTransaction(tx, OWNER, SPONSOR), allow),
    'more than one other recipient',
  );
});

test('a referrer share that does not match the split is rejected', () => {
  const tx = new Transaction();
  tx.add(ComputeBudgetProgram.setComputeUnitLimit({ units: CU_LIMIT }));
  tx.add(createCloseAccountInstruction(TOKEN_ACCOUNT, OWNER, OWNER, [], TOKEN_PROGRAM_ID));
  tx.add(SystemProgram.transfer({ fromPubkey: OWNER, toPubkey: FEE_WALLET, lamports: 10_000 }));
  // 25% van (10.000 + 70.000) zou 20.000 zijn, niet 70.000.
  tx.add(SystemProgram.transfer({ fromPubkey: OWNER, toPubkey: STRANGER, lamports: 70_000 }));
  tx.feePayer = OWNER;
  tx.recentBlockhash = BLOCKHASH;
  assert.equal(
    validateSponsoredTx(sponsorTransaction(tx, OWNER, SPONSOR), allow),
    'referrer share does not match the split',
  );
});

test('the owner cannot be the fee payer', () => {
  const tx = validCloseBatch();
  tx.feePayer = OWNER;
  assert.equal(validateSponsoredTx(tx, allow), 'fee payer is not the sponsor');
});

/* ── Grenzen en herberekening ── */

test('the priority fee is capped when the transaction is sponsored', () => {
  const tx = new Transaction();
  tx.add(ComputeBudgetProgram.setComputeUnitLimit({ units: CU_LIMIT }));
  tx.add(ComputeBudgetProgram.setComputeUnitPrice({ microLamports: SPONSOR_MAX_CU_PRICE * 3 }));
  tx.add(createCloseAccountInstruction(TOKEN_ACCOUNT, OWNER, OWNER, [], TOKEN_PROGRAM_ID));
  tx.feePayer = OWNER;
  tx.recentBlockhash = BLOCKHASH;
  const sponsored = sponsorTransaction(tx, OWNER, SPONSOR);
  assert.equal(validateSponsoredTx(sponsored, allow), null);
  assert.equal(sponsorRefundLamports(sponsored), networkFeeLamports(2, CU_LIMIT, SPONSOR_MAX_CU_PRICE));
});

test('resyncSponsorRefund recomputes the refund after the transaction changes', () => {
  const tx = validCloseBatch();
  const before = sponsorRefundLamports(tx);

  // Zoals bij een retry: verse blockhash en een hogere priority fee voor deze poging.
  tx.recentBlockhash = new PublicKey(new Uint8Array(32).fill(7)).toBase58();
  const priceIx = tx.instructions.find((i) => i.programId.equals(ComputeBudgetProgram.programId)
    && i.data[0] === 3);
  assert.ok(priceIx);
  new DataView(priceIx.data.buffer, priceIx.data.byteOffset, priceIx.data.byteLength)
    .setBigUint64(1, BigInt(CU_PRICE * 4), true);

  const after = resyncSponsorRefund(tx, SPONSOR);
  assert.equal(after, networkFeeLamports(2, CU_LIMIT, CU_PRICE * 4));
  assert.notEqual(after, before);
  // En de tx klopt daarna weer met zichzelf.
  assert.equal(validateSponsoredTx(tx, allow), null);
});

test('resyncSponsorRefund leaves an unsponsored transaction alone', () => {
  const tx = new Transaction();
  tx.add(createCloseAccountInstruction(TOKEN_ACCOUNT, OWNER, OWNER, [], TOKEN_PROGRAM_ID));
  tx.feePayer = OWNER;
  tx.recentBlockhash = BLOCKHASH;
  assert.equal(resyncSponsorRefund(tx, SPONSOR), -1);
});
