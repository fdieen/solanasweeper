'use client';

// Rendert niets extra's: zorgt alleen dat AppKit in de client-bundel van deze route zit en
// geïnitialiseerd is. Voor routes waar de pagina zelf AppKit-hooks gebruikt maar geen van de
// componenten die appkitSetup al importeren (bv. /tools/fee-account).
import '@/components/appkitSetup';

export default function WalletProviders({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
