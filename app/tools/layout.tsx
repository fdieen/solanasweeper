import WalletProviders from '@/components/WalletProviders';

// /tools/* gebruikt AppKit-hooks direct in de pagina. Sinds AppKit niet meer in de
// root-layout zit (components/appkitSetup.ts) initialiseren we het hier.
export default function ToolsLayout({ children }: { children: React.ReactNode }) {
  return <WalletProviders>{children}</WalletProviders>;
}
