'use client';

import { useEffect, useState } from 'react';
import { useAppKit } from '@reown/appkit/react';
import { MOBILE_WALLET_EVENT, walletBrowseUrl } from '@/lib/mobileWallet';

/**
 * Keuzescherm voor mobiele browsers zonder ingebouwde wallet (zie lib/mobileWallet.ts).
 * Eén keer gerenderd in WalletProviders; opent via het MOBILE_WALLET_EVENT.
 */
export default function MobileWalletSheet() {
  const [visible, setVisible] = useState(false);
  const { open } = useAppKit();

  useEffect(() => {
    const show = () => setVisible(true);
    window.addEventListener(MOBILE_WALLET_EVENT, show);
    return () => window.removeEventListener(MOBILE_WALLET_EVENT, show);
  }, []);

  if (!visible) return null;

  const option = (label: string, sub: string, href: string, accent: string) => (
    <a
      href={href}
      style={{
        display: 'flex', flexDirection: 'column', gap: '4px',
        padding: '16px 18px', borderRadius: '16px', textDecoration: 'none',
        background: 'rgba(255,255,255,0.04)', border: `1px solid ${accent}`,
        color: '#fff',
      }}
    >
      <span style={{ fontWeight: 600, fontSize: '1rem' }}>{label}</span>
      <span style={{ fontSize: '0.82rem', color: 'rgba(255,255,255,0.55)' }}>{sub}</span>
    </a>
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="mobile-wallet-title"
      onClick={() => setVisible(false)}
      style={{
        position: 'fixed', inset: 0, zIndex: 1000,
        background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'flex-end',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%', background: '#0A0B0F', borderTop: '1px solid rgba(255,255,255,0.08)',
          borderRadius: '24px 24px 0 0', padding: '24px 20px 32px',
          display: 'flex', flexDirection: 'column', gap: '12px',
          fontFamily: 'General Sans, sans-serif',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 id="mobile-wallet-title" style={{ margin: 0, fontSize: '1.15rem', fontWeight: 600, color: '#fff' }}>
            Open in your wallet
          </h2>
          <button
            onClick={() => setVisible(false)}
            aria-label="Close"
            style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.6)', fontSize: '1.4rem', cursor: 'pointer' }}
          >
            ×
          </button>
        </div>
        <p style={{ margin: '0 0 4px', fontSize: '0.88rem', lineHeight: 1.5, color: 'rgba(255,255,255,0.6)' }}>
          On a phone, SolanaSweeper works best inside your wallet&rsquo;s own browser. This opens
          this page there, so you can connect and sign without switching apps.
        </p>
        {option('Open in Phantom', 'Opens solanasweeper.com in the Phantom app', walletBrowseUrl('phantom'), 'rgba(153,69,255,0.5)')}
        {option('Open in Solflare', 'Opens solanasweeper.com in the Solflare app', walletBrowseUrl('solflare'), 'rgba(252,186,3,0.4)')}
        <button
          onClick={() => { setVisible(false); open({ view: 'Connect' }); }}
          style={{
            marginTop: '4px', background: 'none', border: 'none', padding: '10px',
            color: 'rgba(255,255,255,0.55)', fontSize: '0.85rem', textDecoration: 'underline', cursor: 'pointer',
          }}
        >
          Other wallets
        </button>
      </div>
    </div>
  );
}
