'use client';

import { useState } from 'react';
import { PublicKey } from '@solana/web3.js';
import { getProxyConnection, scanClosable } from '@/lib/solanaProxy';
import { summarize, lamportsToSol } from '@/lib/funMode';
import { FEE_PERCENT } from '@/lib/pricing';
import { track } from '@/lib/analytics';

/**
 * Meerdere adressen tegelijk checken (backlog p). Alleen lezen: per adres dezelfde scan als
 * de checker op de homepage (lege accounts + surplus rent), via /api/rpc. Geen wallet-connectie.
 * Dust laten we hier weg (Jupiter-calls × 25 adressen); de knop per adres opent /check/<adres>
 * met het volledige beeld.
 */

export const MAX_ADDRESSES = 25;
const CONCURRENCY = 3;

type Row =
  | { addr: string; status: 'pending' }
  | { addr: string; status: 'done'; empty: number; excess: number; netSol: number }
  | { addr: string; status: 'error'; message: string };

function parseList(text: string): { valid: string[]; invalid: string[]; duplicates: number; tooMany: number } {
  const seen = new Set<string>();
  const valid: string[] = [];
  const invalid: string[] = [];
  let duplicates = 0;
  for (const part of text.split(/[\s,;]+/)) {
    const raw = part.trim();
    if (!raw) continue;
    let key: string;
    try {
      key = new PublicKey(raw).toBase58();
    } catch {
      invalid.push(raw);
      continue;
    }
    if (seen.has(key)) { duplicates += 1; continue; }
    seen.add(key);
    valid.push(key);
  }
  const tooMany = Math.max(0, valid.length - MAX_ADDRESSES);
  return { valid: valid.slice(0, MAX_ADDRESSES), invalid, duplicates, tooMany };
}

const short = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`;

export default function MultiWalletCheck() {
  const [text, setText] = useState('');
  const [rows, setRows] = useState<Row[]>([]);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  async function run() {
    const { valid, invalid, duplicates, tooMany } = parseList(text);
    const notes: string[] = [];
    if (invalid.length) notes.push(`${invalid.length} line${invalid.length === 1 ? ' is' : 's are'} not a valid Solana address and ${invalid.length === 1 ? 'was' : 'were'} skipped.`);
    if (duplicates) notes.push(`${duplicates} duplicate${duplicates === 1 ? '' : 's'} removed.`);
    if (tooMany) notes.push(`Only the first ${MAX_ADDRESSES} addresses are checked; ${tooMany} left out.`);
    if (!valid.length) {
      setNotice(notes.length ? notes.join(' ') : 'Paste one or more Solana wallet addresses first, one per line.');
      setRows([]);
      return;
    }
    setNotice(notes.join(' '));
    setBusy(true);
    const state: Row[] = valid.map((addr) => ({ addr, status: 'pending' }));
    setRows([...state]);
    track('multi_check', { addresses: valid.length });

    const conn = getProxyConnection();
    let next = 0;
    const worker = async () => {
      while (next < valid.length) {
        const i = next++;
        const addr = valid[i];
        let row: Row | null = null;
        for (let attempt = 0; attempt < 2 && !row; attempt++) {
          try {
            const found = await scanClosable(conn, new PublicKey(addr));
            const excess = found.filter((a) => a.excess).length;
            row = { addr, status: 'done', empty: found.length - excess, excess, netSol: lamportsToSol(summarize(found).netLamports) };
          } catch (e) {
            const msg = String((e as { message?: string })?.message ?? e);
            if (attempt === 1) {
              row = { addr, status: 'error', message: /429|rate.?limit/i.test(msg) ? 'Busy, open this wallet on its own to retry.' : 'Could not scan (network). Open it on its own to retry.' };
            } else {
              await new Promise((r) => setTimeout(r, 1500));
            }
          }
        }
        state[i] = row!;
        setRows([...state]);
      }
    };
    await Promise.all(Array.from({ length: CONCURRENCY }, worker));
    setBusy(false);
  }

  const done = rows.filter((r): r is Extract<Row, { status: 'done' }> => r.status === 'done');
  const total = done.reduce((s, r) => s + r.netSol, 0);
  const withSol = done.filter((r) => r.empty + r.excess > 0).length;

  return (
    <div style={{ fontFamily: 'General Sans, sans-serif' }}>
      <label htmlFor="multi-addrs" style={{ display: 'block', fontSize: '0.85rem', color: 'rgba(255,255,255,0.7)', marginBottom: 8 }}>
        Wallet addresses, one per line (up to {MAX_ADDRESSES})
      </label>
      <textarea
        id="multi-addrs"
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={7}
        spellCheck={false}
        autoCapitalize="none"
        autoCorrect="off"
        placeholder={'paste wallet addresses here\none per line'}
        style={{
          width: '100%', boxSizing: 'border-box', resize: 'vertical',
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: '0.8rem', color: '#fff',
          background: 'rgba(0,0,0,0.28)', border: '1px solid rgba(255,255,255,0.14)',
          borderRadius: 12, padding: '12px 14px', outline: 'none',
        }}
      />
      <button
        onClick={run}
        disabled={busy}
        style={{
          marginTop: 12, width: '100%', fontFamily: 'General Sans, sans-serif', fontWeight: 600, fontSize: '0.95rem',
          background: 'linear-gradient(135deg, #14F195 0%, #9945FF 150%)', color: '#05140d',
          border: 'none', borderRadius: 12, padding: '12px 18px', cursor: busy ? 'wait' : 'pointer', opacity: busy ? 0.6 : 1,
        }}
      >
        {busy ? 'Checking…' : 'Check all wallets'}
      </button>
      {notice && <p style={{ margin: '10px 0 0', fontSize: '0.8rem', color: 'rgba(255,200,150,0.85)' }}>{notice}</p>}

      {rows.length > 0 && (
        <div style={{ marginTop: 20 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
            <span style={{ fontSize: '1.8rem', fontWeight: 700, color: '#14F195', lineHeight: 1 }}>{total.toFixed(4)}</span>
            <span style={{ fontSize: '0.95rem', fontWeight: 600, color: 'rgba(255,255,255,0.8)' }}>SOL</span>
            <span style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.55)' }}>
              in rent across {withSol} of {rows.length} wallets, after {FEE_PERCENT}% fee{busy ? ' (still checking)' : ''}
            </span>
          </div>
          <div style={{ border: '1px solid rgba(255,255,255,0.09)', borderRadius: 12, overflow: 'hidden' }}>
            {rows.map((r) => (
              <div key={r.addr} style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10,
                padding: '10px 14px', borderTop: '1px solid rgba(255,255,255,0.06)', fontSize: '0.82rem',
              }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', color: '#fff' }} title={r.addr}>{short(r.addr)}</div>
                  <div style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.55)', marginTop: 2 }}>
                    {r.status === 'pending' && 'checking…'}
                    {r.status === 'error' && <span style={{ color: 'rgba(255,150,150,0.85)' }}>{r.message}</span>}
                    {r.status === 'done' && (r.empty + r.excess === 0
                      ? 'already clean'
                      : [r.empty ? `${r.empty} empty account${r.empty === 1 ? '' : 's'}` : '', r.excess ? `surplus rent in ${r.excess}` : ''].filter(Boolean).join(' · '))}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                  {r.status === 'done' && <span style={{ color: 'rgba(255,255,255,0.9)', whiteSpace: 'nowrap' }}>{r.netSol.toFixed(4)} SOL</span>}
                  <a href={`/check/${r.addr}`} style={{ color: '#14F195', textDecoration: 'none', whiteSpace: 'nowrap', fontWeight: 600 }}>
                    Open →
                  </a>
                </div>
              </div>
            ))}
          </div>
          <p style={{ margin: '10px 0 0', fontSize: '0.74rem', color: 'rgba(255,255,255,0.6)' }}>
            Rent only: empty accounts and surplus rent. Dust that could be sold is shown when you open a wallet on its own.
            To reclaim, open the wallet and connect it; you sign every transaction in your own wallet app.
          </p>
        </div>
      )}
    </div>
  );
}
