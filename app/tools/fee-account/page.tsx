'use client';

import { useEffect, useState } from 'react';
import { useAppKit, useAppKitAccount, useAppKitProvider } from '@reown/appkit/react';
import { PublicKey, Transaction } from '@solana/web3.js';
import {
  NATIVE_MINT,
  getAssociatedTokenAddressSync,
  createAssociatedTokenAccountIdempotentInstruction,
} from '@solana/spl-token';
import InnerLayout from '@/components/InnerLayout';
import { getProxyConnection, pollConfirm } from '@/lib/solanaProxy';

// Fee-wallet die de Jupiter swap-fee ontvangt. Het fee-account is zijn wSOL-ATA; dat moet
// on-chain bestaan, anders faalt elke swap met platformFee. Iedereen mag een ATA voor een
// andere owner aanmaken: de verbonden wallet betaalt alleen de rent (~0.00204 SOL).
const FEE_OWNER = new PublicKey('Gf9BqLToisFi27X6Y1qMavKEq4jkQ7U6NRi3c4pEpA6x');
const FEE_ACCOUNT = getAssociatedTokenAddressSync(NATIVE_MINT, FEE_OWNER);
const CONFIGURED = process.env.NEXT_PUBLIC_JUP_FEE_ACCOUNT || '';

type SolanaSigner = {
  signTransaction?: (tx: Transaction) => Promise<Transaction>;
  signAndSendTransaction?: (tx: Transaction) => Promise<string>;
};
type Status = 'checking' | 'missing' | 'exists' | 'working' | 'error';

export default function FeeAccountPage() {
  const { open } = useAppKit();
  const { address, isConnected } = useAppKitAccount();
  const { walletProvider } = useAppKitProvider('solana');
  const [status, setStatus] = useState<Status>('checking');
  const [msg, setMsg] = useState('');
  const [sig, setSig] = useState('');

  async function check() {
    setStatus('checking');
    try {
      const info = await getProxyConnection().getAccountInfo(FEE_ACCOUNT, 'confirmed');
      setStatus(info ? 'exists' : 'missing');
    } catch (e) {
      setStatus('error');
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }

  useEffect(() => { check(); }, []);

  async function create() {
    if (!address) return;
    const signer = walletProvider as SolanaSigner;
    if (!signer?.signTransaction && !signer?.signAndSendTransaction) { setStatus('error'); setMsg('This wallet cannot sign transactions.'); return; }
    setStatus('working');
    setMsg('');
    try {
      const conn = getProxyConnection();
      const payer = new PublicKey(address);
      // Blockhash pas ophalen vlak voor het tekenen; finalized is op elke RPC-node bekend.
      const { blockhash, lastValidBlockHeight } = await conn.getLatestBlockhash('finalized');
      const tx = new Transaction({ feePayer: payer, blockhash, lastValidBlockHeight }).add(
        createAssociatedTokenAccountIdempotentInstruction(payer, FEE_ACCOUNT, FEE_OWNER, NATIVE_MINT),
      );
      let s: string;
      try {
        // Wallet tekent én verstuurt zelf (Phantom ververst zo nodig zelf de blockhash).
        if (!signer.signAndSendTransaction) throw new Error('not supported by the wallet');
        s = await signer.signAndSendTransaction(tx);
      } catch (e) {
        const m = e instanceof Error ? e.message : String(e);
        if (!/not supported|unsupported method|method not|is not a function/i.test(m) || !signer.signTransaction) throw e;
        const signed = await signer.signTransaction(tx);
        s = await conn.sendRawTransaction(signed.serialize(), { skipPreflight: true, maxRetries: 5 });
      }
      setSig(s);
      const ok = await pollConfirm(conn, s, { lastValidBlockHeight });
      if (!ok) throw new Error('Transaction was not confirmed. Check it on Solscan and try again.');
      await check();
    } catch (e) {
      setStatus('error');
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }

  const mismatch = CONFIGURED && CONFIGURED !== FEE_ACCOUNT.toBase58();
  const box: React.CSSProperties = { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, padding: 18, margin: '16px 0', fontSize: '0.9rem', lineHeight: 1.6, wordBreak: 'break-all' };
  const btn: React.CSSProperties = { background: '#9945FF', color: '#fff', border: 0, borderRadius: 10, padding: '12px 20px', fontWeight: 700, fontSize: '1rem', cursor: 'pointer' };

  return (
    <InnerLayout bg="radial-gradient(ellipse 72% 48% at 50% 0%, rgba(50,26,95,0.24) 0%, transparent 62%)">
      <div style={{ maxWidth: 620, margin: '0 auto', padding: '48px 20px', color: '#fff' }}>
        <h1 style={{ fontFamily: 'General Sans, sans-serif', fontSize: '1.8rem', margin: '0 0 8px' }}>Fee account setup</h1>
        <p style={{ color: 'rgba(255,255,255,0.65)' }}>
          Creates the wrapped-SOL account that receives the Pro Mode swap fee. Any wallet can pay for it;
          the account itself belongs to the fee wallet.
        </p>

        <div style={box}>
          <div><strong>Fee wallet:</strong> {FEE_OWNER.toBase58()}</div>
          <div><strong>Fee account:</strong> {FEE_ACCOUNT.toBase58()}</div>
          <div style={{ marginTop: 8 }}>
            <strong>Status:</strong>{' '}
            {status === 'checking' && 'checking…'}
            {status === 'missing' && <span style={{ color: '#FFB347' }}>does not exist yet</span>}
            {status === 'exists' && <span style={{ color: '#14F195' }}>exists. Swaps can collect the fee.</span>}
            {status === 'working' && 'waiting for your wallet / confirmation…'}
            {status === 'error' && <span style={{ color: '#FF6B6B' }}>error: {msg}</span>}
          </div>
          {mismatch && (
            <div style={{ color: '#FF6B6B', marginTop: 8 }}>
              Warning: NEXT_PUBLIC_JUP_FEE_ACCOUNT is set to {CONFIGURED}, which is a different address.
            </div>
          )}
          {sig && (
            <div style={{ marginTop: 8 }}>
              <a href={`https://solscan.io/tx/${sig}`} target="_blank" rel="noopener" style={{ color: '#14F195' }}>View transaction on Solscan</a>
            </div>
          )}
        </div>

        {status !== 'exists' && (
          !isConnected
            ? <button style={btn} onClick={() => open({ view: 'Connect' })}>Connect wallet</button>
            : <button style={btn} disabled={status === 'working' || status === 'checking'} onClick={create}>
                Create fee account (~0.002 SOL)
              </button>
        )}
      </div>
    </InnerLayout>
  );
}
