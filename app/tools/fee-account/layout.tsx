import type { Metadata } from 'next';

// Interne beheerpagina: niet indexeren, niet in sitemap of menu.
export const metadata: Metadata = {
  title: 'Fee account setup',
  robots: { index: false, follow: false },
};

export default function FeeAccountLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
