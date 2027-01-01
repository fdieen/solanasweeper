import type { Metadata } from 'next';
import InnerLayout from '@/components/InnerLayout';
import MultiWalletCheck, { MAX_ADDRESSES } from '@/components/MultiWalletCheck';

const SITE_URL = 'https://solanasweeper.com';
const title = 'Check Multiple Solana Wallets for Reclaimable Rent';
const description = `Paste up to ${MAX_ADDRESSES} Solana wallet addresses and see the SOL locked in empty token accounts and surplus rent for each one, plus the total. Read-only, no wallet connection.`;

export const metadata: Metadata = {
  title: 'Check Multiple Solana Wallets at Once',
  description,
  alternates: { canonical: '/check-multiple-wallets' },
  openGraph: { title, description, url: '/check-multiple-wallets', images: [`${SITE_URL}/og.png`] },
  twitter: { card: 'summary_large_image', title, description, images: [`${SITE_URL}/og.png`] },
};

export default function CheckMultipleWallets() {
  return (
    <InnerLayout>
      <section
        style={{
          maxWidth: '640px', margin: '0 auto',
          padding: 'clamp(96px, 13vw, 148px) clamp(20px, 6vw, 32px) 72px',
        }}
      >
        <h1
          style={{
            fontFamily: 'General Sans, sans-serif', fontWeight: 700,
            fontSize: 'clamp(1.9rem, 4vw, 2.6rem)', letterSpacing: '-0.03em',
            lineHeight: 1.1, color: '#fff', margin: '0 0 12px',
          }}
        >
          Check several wallets at once
        </h1>
        <p style={{ fontFamily: 'General Sans, sans-serif', fontSize: '1rem', lineHeight: 1.6, color: 'rgba(255,255,255,0.7)', margin: '0 0 24px' }}>
          Got a main wallet, a trading-bot wallet and a few old ones? Paste up to {MAX_ADDRESSES} addresses
          and see the SOL locked in each, plus the total. Only public addresses: nothing to connect, nothing
          to sign.
        </p>
        <MultiWalletCheck />
        <div className="guide-prose" style={{ marginTop: 40 }}>
          <h2>What it counts</h2>
          <p>
            For every address: empty token accounts you can close, and surplus rent in accounts you keep
            (Token and Token-2022), after the 10% fee. Each row links to that wallet&apos;s own check,
            which also values dust you could sell. To reclaim, open the wallet, connect it and approve the
            transactions in your own wallet app, one wallet at a time.
          </p>
          <p>
            New to this? <a href="/how-it-works">How it works</a> and{' '}
            <a href="/guide/is-it-safe">is it safe</a> explain what closing an account does.
          </p>
        </div>
      </section>
    </InnerLayout>
  );
}
