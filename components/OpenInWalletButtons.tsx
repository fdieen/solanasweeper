'use client';

import '@/components/appkitSetup';
import { useSyncExternalStore } from 'react';
import { useAppKitAccount } from '@reown/appkit/react';
import { useAppKitWallet } from '@reown/appkit-wallet-button/react';
import { track } from '@/lib/analytics';

/**
 * "Open in Phantom" / "Open in Solflare" — alleen op mobiel én alleen als er geen
 * Solana-provider in de browser zit.
 *
 * Waarom: op een mobiele browser zonder wallet-app-context doet de connect-knop niets
 * nuttigs (WalletConnect-QR op hetzelfde scherm scannen kan niet). De deeplink opent
 * dezelfde pagina in de in-app browser van de wallet, waar wél een provider zit.
 *
 * De deeplink krijgt de VOLLEDIGE huidige URL mee, inclusief query-string, zodat een
 * ?ref=<wallet> uit een referral-link niet verdwijnt bij de overstap naar de wallet-app.
 * Let op de dubbele betekenis van "ref": de ?ref= áchter de deeplink is die van Phantom/
 * Solflare zelf (de verwijzende app), niet onze referral-parameter. Die van ons zit
 * percent-encoded ín het eerste deel en blijft dus intact.
 */

const MOBILE_QUERY = '(max-width: 767px)';

const PHANTOM_BROWSE = 'https://phantom.app/ul/browse/';
const SOLFLARE_BROWSE = 'https://solflare.com/ul/v1/browse/';

type InjectedWindow = Window & {
  phantom?: { solana?: unknown };
  solflare?: unknown;
  solana?: unknown;
  backpack?: unknown;
};

/** Zit er al een wallet in deze browser? Dan is de deeplink alleen maar in de weg. */
function hasInjectedProvider(): boolean {
  const w = window as InjectedWindow;
  return Boolean(w.phantom?.solana || w.solflare || w.solana || w.backpack);
}

/* useSyncExternalStore i.p.v. useState + useEffect: geen setState in een effect (extra
 * renderronde, en de react-hooks-regel klaagt terecht), en geen hydration-mismatch —
 * de server rendert niets en de client beslist erna. */
function subscribe(onChange: () => void): () => void {
  const mql = window.matchMedia(MOBILE_QUERY);
  mql.addEventListener('change', onChange);
  // Een extensie die zich ná hydration registreert (Wallet Standard) verbergt de knoppen alsnog.
  window.addEventListener('wallet-standard:register-wallet', onChange);
  // Extensies injecteren soms pas na de eerste render: nog twee keer kijken, zodat een
  // geïnstalleerde Phantom/Solflare niet als "Get …" blijft staan.
  const t1 = window.setTimeout(onChange, 600);
  const t2 = window.setTimeout(onChange, 2000);
  window.addEventListener('load', onChange);
  return () => {
    window.clearTimeout(t1); window.clearTimeout(t2);
    window.removeEventListener('load', onChange);
    mql.removeEventListener('change', onChange);
    window.removeEventListener('wallet-standard:register-wallet', onChange);
  };
}

/**
 * Snapshot als string (stabiel voor useSyncExternalStore):
 * 'mobile'       → mobiel zonder provider: deeplinks naar de in-app browser
 * 'desktop:PS'   → desktop; P/S = 1 als Phantom/Solflare-extensie aanwezig is
 * ''             → niets tonen (mobiel mét provider: de connect-knop werkt al)
 */
function getSnapshot(): string {
  const mobile = window.matchMedia(MOBILE_QUERY).matches;
  if (mobile) return hasInjectedProvider() ? '' : 'mobile';
  const w = window as InjectedWindow;
  return `desktop:${w.phantom?.solana ? 1 : 0}${w.solflare ? 1 : 0}`;
}
const getServerSnapshot = () => '';

/** Deeplink naar de in-app browser van de wallet, met onze volledige URL erin. */
function deeplink(base: string): string {
  const target = encodeURIComponent(window.location.href);
  const referrer = encodeURIComponent(window.location.origin);
  return `${base}${target}?ref=${referrer}`;
}

export default function OpenInWalletButtons() {
  const mode = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const { isConnected } = useAppKitAccount();
  const { connect } = useAppKitWallet({ namespace: 'solana' });
  if (!mode || isConnected) return null;
  if (mode.startsWith('desktop')) {
    return <DesktopWalletButtons hasPhantom={mode[8] === '1'} hasSolflare={mode[9] === '1'} onConnect={(w) => { void connect(w); }} />;
  }

  return (
    <div
      style={{
        display: 'flex', alignItems: 'stretch', gap: '8px',
        width: '100%', maxWidth: '360px', marginBottom: '12px',
      }}
    >
      <a
        href={deeplink(PHANTOM_BROWSE)}
        onClick={() => track('open_in_wallet', { wallet: 'phantom' })}
        rel="noopener noreferrer"
        style={{
          flex: 1,
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '9px',
          minHeight: '46px', padding: '12px 18px',
          fontFamily: 'General Sans, sans-serif', fontWeight: 600, fontSize: '0.92rem',
          color: '#fff', textDecoration: 'none',
          background: 'rgba(153,69,255,0.16)',
          border: '1px solid rgba(171,159,242,0.45)',
          borderRadius: '999px',
        }}
      >
        <GhostIcon />
        Open in Phantom
      </a>

      <a
        href={deeplink(SOLFLARE_BROWSE)}
        onClick={() => track('open_in_wallet', { wallet: 'solflare' })}
        rel="noopener noreferrer"
        aria-label="Open in Solflare"
        style={{
          flexShrink: 0,
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '7px',
          minHeight: '46px', padding: '12px 15px',
          fontFamily: 'General Sans, sans-serif', fontWeight: 600, fontSize: '0.82rem',
          color: 'rgba(255,255,255,0.72)', textDecoration: 'none',
          background: 'rgba(255,255,255,0.05)',
          border: '1px solid rgba(255,255,255,0.14)',
          borderRadius: '999px',
        }}
      >
        <FlareIcon />
        Solflare
      </a>
    </div>
  );
}

/**
 * Desktop: geïnstalleerde extensie → direct verbinden; niet geïnstalleerd → downloadpagina
 * van de wallet zelf, zodat een nieuwe gebruiker niet vastloopt op een lege connect-lijst.
 */
function DesktopWalletButtons({ hasPhantom, hasSolflare, onConnect }: { hasPhantom: boolean; hasSolflare: boolean; onConnect: (w: 'phantom' | 'solflare') => void }) {
  // Direct naar de wallet, zonder keuzevenster: met extensie opent de extensie-popup,
  // zonder extensie toont AppKit 'Not detected' met een downloadknop.
  const base: React.CSSProperties = {
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
    minHeight: '44px', padding: '10px 16px', flex: 1,
    fontFamily: 'General Sans, sans-serif', fontWeight: 600, fontSize: '0.88rem',
    color: '#fff', cursor: 'pointer', borderRadius: '999px',
    background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.18)',
  };
  const btn = (w: 'phantom' | 'solflare', label: string, installed: boolean, icon: React.ReactNode) => (
    <button key={w} type="button"
      style={{ ...base, background: w === 'phantom' ? 'rgba(153,69,255,0.18)' : base.background, border: w === 'phantom' ? '1px solid rgba(171,159,242,0.45)' : base.border }}
      onClick={() => { track('desktop_wallet_click', { wallet: w, installed }); onConnect(w); }}>
      {icon}Open {label}
    </button>
  );
  return (
    <div style={{ width: '100%', maxWidth: '360px', marginBottom: '12px' }}>
      <div style={{ display: 'flex', gap: '8px' }}>
        {btn('phantom', 'Phantom', hasPhantom, <GhostIcon />)}
        {btn('solflare', 'Solflare', hasSolflare, <FlareIcon />)}
      </div>
      {!hasPhantom && !hasSolflare && (
        <p style={{ margin: '6px 0 0', fontSize: '0.74rem', color: 'rgba(255,255,255,0.55)', textAlign: 'center' }}>
          No wallet extension yet?{' '}
          <a href="https://phantom.com/download" target="_blank" rel="noopener noreferrer" style={{ color: '#14F195' }}>Get Phantom</a>, or check any wallet here without connecting.
        </p>
      )}
    </div>
  );
}

/* Eigen, monochrome glyphs (currentColor) — herkenbaar als wallet-icoon zonder de
 * merklogo's van Phantom/Solflare na te maken. */
function GhostIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true" style={{ flexShrink: 0 }}>
      <path
        d="M8 1.6c3 0 5.1 2.2 5.1 5.2v6.1c0 .7-.8 1.1-1.3.6l-.9-.8-1 .9c-.4.3-.9.3-1.3 0l-.9-.8-.9.8c-.4.3-.9.3-1.3 0l-1-.9-.9.8c-.5.5-1.3.1-1.3-.6V6.8c0-3 2.1-5.2 5.1-5.2Z"
        fill="currentColor" opacity="0.9"
      />
      <circle cx="6.2" cy="6.6" r="0.95" fill="#1a1030" />
      <circle cx="9.9" cy="6.6" r="0.95" fill="#1a1030" />
    </svg>
  );
}

function FlareIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" style={{ flexShrink: 0 }}>
      <circle cx="8" cy="8" r="3.1" fill="currentColor" />
      <g stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" opacity="0.75">
        <path d="M8 1.4v1.6M8 13v1.6M1.4 8h1.6M13 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M12.6 3.4l-1.1 1.1M4.5 11.5l-1.1 1.1" />
      </g>
    </svg>
  );
}
