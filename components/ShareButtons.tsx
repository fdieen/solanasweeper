'use client';

import { useState } from 'react';
import { track } from '@/lib/analytics';

const SITE = 'https://solanasweeper.com';

/**
 * Deelknoppen voor een wallet-resultaat. De link bevat ?ref=<wallet>: wie via deze link
 * sweept, betaalt 25% van de fee aan de deler (bestaand referral-programma).
 */
export default function ShareButtons({ wallet, netSol, deadCount }: { wallet: string; netSol: number; deadCount: number }) {
  const [copied, setCopied] = useState(false);
  const url = `${SITE}/check/${wallet}?ref=${wallet}`;
  const text = netSol > 0
    ? `${deadCount > 0 ? `RIP ${deadCount} dead memecoin${deadCount === 1 ? '' : 's'} 🪦\n` : ''}SOL-E found ${netSol.toFixed(4)} SOL still locked in my wallet.\n\nCheck yours without connecting:`
    : `My Solana wallet is squeaky clean. Yours probably isn't 👀\n\nCheck it without connecting:`;
  const x = `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
  const tg = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;

  const btn: React.CSSProperties = {
    border: '1px solid rgba(255,255,255,0.2)', borderRadius: 999, padding: '10px 18px',
    color: '#fff', textDecoration: 'none', fontSize: '0.9rem', background: 'rgba(255,255,255,0.04)', cursor: 'pointer',
  };
  return (
    <div style={{ marginTop: 18 }}>
      <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
        <a href={x} target="_blank" rel="noopener" style={btn} onClick={() => track('share_click', { to: 'x' })}>Share on X</a>
        <a href={tg} target="_blank" rel="noopener" style={btn} onClick={() => track('share_click', { to: 'telegram' })}>Share on Telegram</a>
        <button
          style={btn}
          onClick={async () => {
            try { await navigator.clipboard.writeText(url); setCopied(true); track('share_click', { to: 'copy' }); } catch { /* geblokkeerd */ }
          }}
        >{copied ? 'Link copied' : 'Copy link'}</button>
      </div>
      <p style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.45)', marginTop: 10 }}>
        Your link earns you 25% of the fee when someone sweeps through it. Paid on-chain, no sign-up.
      </p>
    </div>
  );
}
