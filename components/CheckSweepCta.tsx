'use client';

import '@/components/appkitSetup';
import { useEffect, useRef } from 'react';
import { useAppKit, useAppKitAccount } from '@reown/appkit/react';
import { track } from '@/lib/analytics';

/**
 * "Sweep this wallet" direct onder het bedrag op /check/<wallet>.
 *
 * Wie zijn eigen wallet checkt vóórdat de JS geladen is (form-fallback via /check), of
 * zijn eigen kaart terug opent, zag hier alleen deel-knoppen: de sweep-knop stond pas
 * onderaan, onder een tweede checker. Nu staat de sweep-actie bovenaan, met dezelfde
 * intentie als de checker-CTA (na verbinden direct de juiste modus + bevestigingsscherm),
 * en na verbinden scrollt de pagina naar de sweep-kaart.
 */
export default function CheckSweepCta({ hasDust, primary }: { hasDust: boolean; primary: boolean }) {
  const { open } = useAppKit();
  const { isConnected } = useAppKitAccount();
  const clicked = useRef(false);

  useEffect(() => {
    if (!isConnected || !clicked.current) return;
    clicked.current = false;
    // Even wachten tot WalletScan zijn kaart rendert, dan erheen.
    const t = window.setTimeout(() => {
      try { document.getElementById('sweep')?.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch { /* oude browsers */ }
    }, 400);
    return () => window.clearTimeout(t);
  }, [isConnected]);

  const onClick = () => {
    track('check_sweep_click', { has_dust: hasDust, mine: primary });
    if (isConnected) {
      try { document.getElementById('sweep')?.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch { /* oude browsers */ }
      return;
    }
    clicked.current = true;
    try { sessionStorage.setItem('ss_intent', JSON.stringify({ mode: hasDust ? 'pro' : 'fun', ts: Date.now() })); } catch { /* geblokkeerd */ }
    open({ view: 'Connect' });
  };

  return (
    <div style={{ margin: '14px auto 18px', maxWidth: 360 }}>
      <button
        onClick={onClick}
        style={{
          width: '100%', minHeight: 48,
          fontFamily: 'General Sans, sans-serif', fontWeight: 600, fontSize: '0.98rem',
          background: primary ? 'linear-gradient(135deg, #14F195 0%, #9945FF 140%)' : 'rgba(20,241,149,0.12)',
          color: primary ? '#05140d' : '#14F195',
          border: primary ? 'none' : '1px solid rgba(20,241,149,0.45)',
          borderRadius: 999, padding: '12px 20px', cursor: 'pointer',
        }}
      >
        {primary ? 'Connect this wallet and sweep it' : 'My wallet? Connect and sweep it'}
      </button>
      <a
        href="/safety"
        style={{ display: 'block', marginTop: 8, padding: '4px 0', fontSize: '0.74rem', color: 'rgba(255,255,255,0.7)', textDecoration: 'none' }}
      >
        No seed phrase · you approve every item · <span style={{ textDecoration: 'underline' }}>why it&apos;s safe</span>
      </a>
    </div>
  );
}
