/**
 * Teksten van de wallet-checker (WalletPreview). Engels is de standaard; de landingspagina's
 * per taal (lib/locales.ts) geven hun eigen vertaling mee. Placeholders: {n} aantal,
 * {usd} dollarbedrag, {p} feepercentage.
 */
export type PreviewUi = {
  title: string;
  subtitle: string;
  intro: string;
  placeholder: string;
  check: string;
  scanning: string;
  errEmpty: string;
  errInvalid: string;
  errBusy: string;
  errNetwork: string;
  clean: string;
  youGetBack: string;
  afterRentFee: string;
  afterSwapFee: string;
  emptyOne: string;
  emptyMany: string;
  excessOne: string;
  excessMany: string;
  dustOne: string;
  dustMany: string;
  dustLabel: string;
  dustChecking: string;
  dustUnpriced: string;
  ctaAll: string;
  ctaReclaim: string;
  trust: string;
  trustLink: string;
  card: string;
  estimate: string;
};

export const PREVIEW_UI_EN: PreviewUi = {
  title: 'Check any wallet',
  subtitle: 'no connect needed',
  intro: 'See the SOL locked in your token accounts and what your dust is worth.',
  placeholder: 'paste any wallet address',
  check: 'Check',
  scanning: 'Scanning on-chain…',
  errEmpty: 'Paste a Solana wallet address first.',
  errInvalid: "That doesn't look like a valid Solana address.",
  errBusy: 'Busy right now — try again in a few seconds.',
  errNetwork: 'Could not scan that address (network). Try again.',
  clean: 'This wallet is already clean: no empty accounts, no surplus rent and no dust to sell.',
  youGetBack: 'you could get back',
  afterRentFee: 'after 10% fee',
  afterSwapFee: 'after {p}% fee',
  emptyOne: '{n} empty token account to close',
  emptyMany: '{n} empty token accounts to close',
  excessOne: 'surplus rent from {n} account you keep',
  excessMany: 'surplus rent from {n} accounts you keep',
  dustOne: '{n} dust token ({usd}) to sell',
  dustMany: '{n} dust tokens ({usd}) to sell',
  dustLabel: 'Dust',
  dustChecking: 'checking value…',
  dustUnpriced: 'could not price, check in Pro Mode',
  ctaAll: 'Connect wallet to sweep it all',
  ctaReclaim: 'Connect wallet to reclaim',
  trust: 'No seed phrase · You approve every item · No contract of our own',
  trustLink: "Why it's safe",
  card: '🪦 Open the shareable wallet card',
  estimate: 'Estimate. You see every item and sign every transaction in your own wallet.',
};

export function fill(s: string, vars: Record<string, string | number>): string {
  return s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}
