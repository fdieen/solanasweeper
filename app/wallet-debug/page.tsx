import type { Metadata } from 'next';
import WalletDebug from './WalletDebug';

// Tijdelijke diagnosepagina voor "Connection declined" in de Phantom in-app browser.
// Niet indexeren; weghalen zodra de oorzaak bekend is.
export const metadata: Metadata = {
  title: 'Wallet debug',
  robots: { index: false, follow: false },
};

export default function Page() {
  return <WalletDebug />;
}
