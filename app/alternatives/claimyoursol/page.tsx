import type { Metadata } from 'next';
import LandingArticle from '@/components/LandingArticle';
import { getLanding } from '@/lib/landings';

const page = getLanding('alternatives/claimyoursol')!;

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
        <li><strong>Only empty accounts, and you want the lowest fee?</strong> ClaimYourSol charges 5%, and 1% on the first day of each month.</li>
        <li><strong>No SOL at all in the wallet?</strong> ClaimYourSol can pay the network fee for you and settle it from what is recovered. SolanaSweeper needs a little SOL in the wallet first.</li>
        <li><strong>Want to see the amount before you connect?</strong> SolanaSweeper checks any pasted address. ClaimYourSol asks you to connect first.</li>
        <li><strong>Leftover tokens still worth something?</strong> SolanaSweeper sells them for SOL instead of burning them.</li>
      </ul>

      <h2>Side by side</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th></th><th>SolanaSweeper</th><th>ClaimYourSol</th></tr>
          </thead>
          <tbody>
            <tr><td>Fee on closing empty accounts</td><td>10% of the rent returned</td><td>5% of recovered SOL, 1% on the 1st of each month</td></tr>
            <tr><td>Check a wallet without connecting</td><td>Yes, paste any address</td><td>Not offered: connect first</td></tr>
            <tr><td>Surplus rent on accounts you keep</td><td>Yes, 10%</td><td>Not stated</td></tr>
            <tr><td>Tokens that still hold a balance</td><td>Sold for SOL via Jupiter (2.55%), junk without a market burned</td><td>Burn flow; selling not stated</td></tr>
            <tr><td>Wallet with no SOL for gas</td><td>Needs about 0.0005 SOL first</td><td>Fee Payer mode covers the network fee</td></tr>
            <tr><td>On-chain program you sign for</td><td>None of its own: SPL Token programs and Jupiter</td><td>Not stated</td></tr>
            <tr><td>Token-2022</td><td>Yes, including withheld-fee harvest</td><td>&quot;Both major token programs&quot;</td></tr>
            <tr><td>NFTs</td><td>Opt-in burn</td><td>Burn flow for four NFT standards</td></tr>
            <tr><td>Referral</td><td>25% of the fee, paid in the same transaction</td><td>20% of its fee, linked to you permanently</td></tr>
          </tbody>
        </table>
      </div>
      <p>
        ClaimYourSol figures are from its homepage, its fee post, its v2 post and its referral guide,
        read on 29 December 2026. Fees change; check{' '}
        <a href="https://claimyoursol.com" rel="noopener nofollow">claimyoursol.com</a> before you
        rely on them.
      </p>

      <h2>Where ClaimYourSol is the better pick</h2>
      <h3>Lower fee on rent</h3>
      <p>
        On a wallet that only holds empty accounts, 5% leaves you more than our 10%. A wallet with
        100 old empty accounts holds about 0.2 SOL; the difference is roughly 0.01 SOL. Wait for the
        first of the month and its 1% rate makes the gap bigger.
      </p>
      <h3>Wallets with nothing left for gas</h3>
      <p>
        Every Solana transaction pays a small network fee. SolanaSweeper asks for about 0.0005 SOL in
        the wallet before it closes anything. If you sold everything and the wallet is at zero,
        ClaimYourSol&apos;s Fee Payer mode covers that fee and takes it from what you recover. With
        SolanaSweeper you would first send a tiny amount of SOL to the wallet.
      </p>

      <h2>Where SolanaSweeper is the better pick</h2>
      <h3>See the number before you connect</h3>
      <p>
        Paste any address into the checker and you get the amount: rent from empty accounts, surplus
        rent, and dust that can be sold. Nothing to connect, nothing to approve. You only connect once
        you know it is worth it, and you can check a wallet you are not signed in to.
      </p>
      <h3>Dust is sold, not burned</h3>
      <p>
        An account can only be closed once its balance is zero. SolanaSweeper first checks every
        leftover against Jupiter: if it has a route and is worth under $10 it is pre-selected to sell
        for SOL, and only tokens with no route or price are pre-selected to burn. A few dollars of
        forgotten tokens can be worth more than the rent of the account they sit in. More in{' '}
        <a href="/solana-dust-to-sol">Solana dust to SOL</a>.
      </p>
      <h3>Surplus rent from accounts you keep</h3>
      <p>
        Some token accounts hold more SOL than the rent they need. SolanaSweeper withdraws that extra
        without closing the account, so you keep the token. See{' '}
        <a href="/solana-surplus-rent">Solana surplus rent</a>.
      </p>
      <h3>No contract of our own</h3>
      <p>
        SolanaSweeper builds instructions for Solana&apos;s own token programs and Jupiter&apos;s
        swap program, and the fee is a plain transfer inside the transaction you sign. There is no
        SolanaSweeper program in between. What exactly you sign is on the{' '}
        <a href="/safety">safety page</a>.
      </p>

      <h2>What to watch with any cleaner</h2>
      <ul>
        <li>Only connect on the real domain, and never enter a seed phrase or private key.</li>
        <li>Read what your wallet shows before you approve: closes, burns, swaps and the fee transfer should all be visible.</li>
        <li>A burn cannot be undone. Check that nothing you want to keep is selected.</li>
      </ul>
      <p>
        For eleven tools side by side, see{' '}
        <a href="/blog/solana-wallet-cleaner-comparison">Solana wallet cleaners compared</a>, or read
        the <a href="/alternatives/unclaimed-sol">comparison with Unclaimed SOL</a>.
      </p>

      <h2>See your own number</h2>
      <p>
        Tap Check a wallet on this page and paste your address. If it is all empty accounts and
        the fee is what counts, ClaimYourSol costs less. If the checker finds dust worth selling or
        surplus rent, SolanaSweeper gets you more SOL back. Either way, you decide after seeing the
        number.
      </p>
    </LandingArticle>
  );
}
