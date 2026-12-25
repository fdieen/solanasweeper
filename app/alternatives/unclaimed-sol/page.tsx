import type { Metadata } from 'next';
import LandingArticle from '@/components/LandingArticle';
import { getLanding } from '@/lib/landings';

const page = getLanding('alternatives/unclaimed-sol')!;

export const metadata: Metadata = {
  title: page.title,
  description: page.description,
  keywords: page.keywords,
  alternates: { canonical: `/${page.slug}` },
  openGraph: { images: ['/og.png'], type: 'article', title: page.title, description: page.description, url: `/${page.slug}` },
  twitter: { card: 'summary_large_image', title: page.title, description: page.description },
};

export default function Page() {
  return (
    <LandingArticle page={page}>
      <h2>The short version</h2>
      <ul>
        <li><strong>Only empty accounts and junk tokens?</strong> Unclaimed SOL charges less on rent.</li>
        <li><strong>Leftover tokens that are still worth something?</strong> SolanaSweeper sells them for SOL instead of burning them.</li>
        <li><strong>Prefer not to sign for a tool&apos;s own on-chain program?</strong> SolanaSweeper uses only Solana&apos;s token programs and Jupiter.</li>
      </ul>
      <p>
        Both let you paste an address and see the number before you connect anything, and neither
        asks for a seed phrase.
      </p>

      <h2>Side by side</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th></th><th>SolanaSweeper</th><th>Unclaimed SOL</th></tr>
          </thead>
          <tbody>
            <tr><td>Fee on closing empty accounts</td><td>10% of the rent returned</td><td>Greater of 2% or rent above 0.002 SOL</td></tr>
            <tr><td>Surplus rent on accounts you keep</td><td>Yes, 10%</td><td>Yes, 5%</td></tr>
            <tr><td>Tokens that still hold a balance</td><td>Sold for SOL via Jupiter (2.55%), junk without a market burned</td><td>Burned before the close; swaps offered separately (1.5%)</td></tr>
            <tr><td>Check without connecting</td><td>Yes</td><td>Yes</td></tr>
            <tr><td>On-chain program you sign for</td><td>None of its own: SPL Token programs and Jupiter</td><td>Its own program</td></tr>
            <tr><td>Token-2022</td><td>Yes, including withheld-fee harvest</td><td>Yes</td></tr>
            <tr><td>NFTs</td><td>Opt-in burn</td><td>Metaplex NFT burn at a fixed fee</td></tr>
            <tr><td>Other tools</td><td>Referral: 25% of the fee to whoever shared the link</td><td>Stake recovery, DeFi reward claims, revoke approvals, MCP server, Telegram bot</td></tr>
          </tbody>
        </table>
      </div>
      <p>
        Unclaimed SOL figures are from its own homepage, fee page and security page, read on
        25 December 2026. Fees change; check{' '}
        <a href="https://unclaimedsol.com/fees/" rel="noopener nofollow">unclaimedsol.com/fees</a>{' '}
        before you rely on them.
      </p>

      <h2>Where Unclaimed SOL is the better pick</h2>
      <p>
        On a wallet full of empty accounts and worthless tokens, the 2% fee leaves you more SOL than
        our 10%. A wallet with 100 old empty accounts holds about 0.2 SOL; the difference in fees is
        roughly 0.016 SOL. It also covers far more than token accounts: stake accounts, DeFi
        positions, reward claims and approvals. If you need those, it does things we do not.
      </p>

      <h2>Where SolanaSweeper is the better pick</h2>
      <h3>Dust is sold, not burned</h3>
      <p>
        An account can only be closed once its balance is zero. A burn-and-close flow gets there by
        destroying whatever is left. SolanaSweeper first checks every leftover against Jupiter: if it
        has a route and is worth under $10 it is pre-selected to sell for SOL, and only tokens with no
        route or price are pre-selected to burn. A few dollars of forgotten tokens can be worth more
        than the rent of the account they sit in. How that works is in{' '}
        <a href="/solana-dust-to-sol">Solana dust to SOL</a>.
      </p>
      <h3>No contract of our own</h3>
      <p>
        SolanaSweeper builds instructions for Solana&apos;s own token programs and Jupiter&apos;s
        swap program, and the fee is a plain transfer inside the transaction you sign. There is no
        SolanaSweeper program in between, so there is no SolanaSweeper contract to audit or trust.
        What exactly you sign is on the <a href="/safety">safety page</a>.
      </p>
      <h3>Your sharing pays</h3>
      <p>
        Share your link and 25% of the fee on every sweep it brings goes to your wallet, paid in the
        same transaction. Details on the <a href="/referral">referral page</a>.
      </p>

      <h2>What to watch with any cleaner</h2>
      <ul>
        <li>Check the address before you connect, and only connect on the real domain.</li>
        <li>No cleaner needs your seed phrase or private key.</li>
        <li>Read what your wallet shows before you approve: closes, burns, swaps and the fee transfer should all be visible.</li>
      </ul>
      <p>
        For a wider comparison of eleven tools, see{' '}
        <a href="/blog/solana-wallet-cleaner-comparison">Solana wallet cleaners compared</a>.
      </p>

      <h2>See your own number</h2>
      <p>
        Paste your address into both checkers. If your wallet is all empty accounts, the cheaper fee
        wins. If the checker shows dust worth selling, SolanaSweeper turns it into SOL instead of
        burning it. Either way, you decide after seeing the number.
      </p>
    </LandingArticle>
  );
}
