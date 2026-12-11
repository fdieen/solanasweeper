'use client';

/**
 * Mobiele browsers (Safari/Chrome op iOS en Android) hebben geen ingebouwde wallet.
 * De Reown-modal verbindt dan via een sprong naar de wallet-app en terug. Op iOS zet
 * Safari de verbinding van de pagina stil zodra je naar de app wisselt, waardoor een
 * goedkeuring in Phantom niet terugkomt en de modal "Connection declined" toont.
 *
 * Oplossing: op zo'n browser openen we de site direct in de in-app browser van de
 * wallet (officiele universal links van Phantom en Solflare). Daar is de wallet wel
 * ingebouwd en werkt verbinden en tekenen gewoon. Binnen een wallet-browser, of op
 * desktop, blijft de gewone Reown-modal.
 */

export const MOBILE_WALLET_EVENT = 'ss:open-mobile-wallets';

type InjectedWindow = Window & {
  phantom?: { solana?: { isPhantom?: boolean } };
  solflare?: { isSolflare?: boolean };
  solana?: unknown;
  backpack?: unknown;
};

export function isMobileBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  if (/iPhone|iPad|iPod|Android/i.test(ua)) return true;
  // iPadOS meldt zich als Macintosh, maar heeft wel touch
  return /Macintosh/i.test(ua) && (navigator.maxTouchPoints ?? 0) > 1;
}

export function hasInjectedWallet(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as InjectedWindow;
  return Boolean(w.phantom?.solana?.isPhantom || w.solflare?.isSolflare || w.solana || w.backpack);
}

/** Mobiel zonder ingebouwde wallet: dan de site in de wallet-app openen. */
export function needsWalletBrowser(): boolean {
  return isMobileBrowser() && !hasInjectedWallet();
}

/** Huidige pagina (incl. ?ref= voor referrals) openen in de in-app browser van de wallet. */
export function walletBrowseUrl(wallet: 'phantom' | 'solflare'): string {
  const url = encodeURIComponent(window.location.href);
  const ref = encodeURIComponent(window.location.origin);
  return wallet === 'phantom'
    ? `https://phantom.app/ul/browse/${url}?ref=${ref}`
    : `https://solflare.com/ul/v1/browse/${url}?ref=${ref}`;
}

/**
 * Gebruik dit overal waar eerst `open({ view: 'Connect' })` stond. Op mobiel zonder
 * wallet toont het de keuze uit MobileWalletSheet, anders de gewone Reown-modal.
 */
export function connectWallet(openModal: () => void): void {
  if (needsWalletBrowser()) {
    window.dispatchEvent(new Event(MOBILE_WALLET_EVENT));
    return;
  }
  openModal();
}
