'use client';

import { useEffect, useState } from 'react';
import { useAppKit, useAppKitAccount } from '@reown/appkit/react';

type PhantomProvider = {
  isPhantom?: boolean;
  isConnected?: boolean;
  publicKey?: { toString(): string } | null;
  connect: (opts?: { onlyIfTrusted?: boolean }) => Promise<{ publicKey: { toString(): string } }>;
  disconnect: () => Promise<void>;
};

function errText(e: unknown): string {
  if (!e) return String(e);
  const o = e as Record<string, unknown>;
  const parts = [o.name, o.code !== undefined ? `code=${String(o.code)}` : '', o.message].filter(Boolean);
  let extra = '';
  try { extra = JSON.stringify(e, Object.getOwnPropertyNames(e as object)).slice(0, 400); } catch { /* */ }
  return `${parts.join(' | ')}\n${extra}`;
}

export default function WalletDebug() {
  const [log, setLog] = useState<string[]>([]);
  const { open } = useAppKit();
  const { address, isConnected, status } = useAppKitAccount();
  const add = (s: string) => setLog((l) => [`${new Date().toLocaleTimeString()}  ${s}`, ...l].slice(0, 40));

  useEffect(() => {
    const w = window as unknown as { phantom?: { solana?: PhantomProvider }; solana?: PhantomProvider };
    add(`UA: ${navigator.userAgent}`);
    add(`window.phantom.solana: ${Boolean(w.phantom?.solana)} isPhantom=${String(w.phantom?.solana?.isPhantom)} connected=${String(w.phantom?.solana?.isConnected)}`);
    add(`window.solana: ${Boolean(w.solana)}`);
    const onErr = (e: ErrorEvent) => add(`window error: ${e.message}`);
    const onRej = (e: PromiseRejectionEvent) => add(`unhandled rejection: ${errText(e.reason)}`);
    window.addEventListener('error', onErr);
    window.addEventListener('unhandledrejection', onRej);
    const origError = console.error;
    console.error = (...a: unknown[]) => { add(`console.error: ${a.map((x) => (x instanceof Error ? errText(x) : String(x))).join(' ')}`.slice(0, 600)); origError(...a); };
    return () => {
      window.removeEventListener('error', onErr);
      window.removeEventListener('unhandledrejection', onRej);
      console.error = origError;
    };
  }, []);

  useEffect(() => { add(`AppKit: status=${status} connected=${String(isConnected)} address=${address ?? '-'}`); }, [status, isConnected, address]);

  const direct = async (onlyIfTrusted: boolean) => {
    const p = (window as unknown as { phantom?: { solana?: PhantomProvider } }).phantom?.solana;
    if (!p) { add('Geen window.phantom.solana in deze browser'); return; }
    add(`direct connect(onlyIfTrusted=${onlyIfTrusted}) gestart`);
    try {
      const r = await p.connect(onlyIfTrusted ? { onlyIfTrusted: true } : undefined);
      add(`direct connect OK: ${r.publicKey.toString()}`);
    } catch (e) { add(`direct connect FOUT: ${errText(e)}`); }
  };

  const disconnect = async () => {
    const p = (window as unknown as { phantom?: { solana?: PhantomProvider } }).phantom?.solana;
    try { await p?.disconnect(); add('direct disconnect OK'); } catch (e) { add(`disconnect FOUT: ${errText(e)}`); }
  };

  const btn = { padding: '14px', borderRadius: '12px', border: '1px solid #9945FF', background: '#121628', color: '#fff', fontSize: '1rem', width: '100%' } as const;

  return (
    <main style={{ padding: '20px', color: '#fff', fontFamily: 'monospace', display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <h1 style={{ fontSize: '1.2rem', margin: 0 }}>Wallet debug</h1>
      <button style={btn} onClick={() => direct(false)}>1. Direct verbinden met Phantom</button>
      <button style={btn} onClick={() => open({ view: 'Connect' })}>2. Verbinden via de wallet-lijst (AppKit)</button>
      <button style={btn} onClick={() => direct(true)}>3. Stil verbinden (onlyIfTrusted)</button>
      <button style={btn} onClick={disconnect}>4. Phantom loskoppelen</button>
      <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all', fontSize: '0.72rem', background: '#05060a', padding: '12px', borderRadius: '10px', margin: 0 }}>
        {log.join('\n')}
      </pre>
    </main>
  );
}
