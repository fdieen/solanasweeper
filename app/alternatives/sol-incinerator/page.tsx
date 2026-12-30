import type { Metadata } from 'next';
import LandingArticle from '@/components/LandingArticle';
import { getLanding } from '@/lib/landings';

const page = getLanding('alternatives/sol-incinerator')!;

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
        <li><strong>Only empty accounts and the lowest fee matters?</strong> Sol Incinerator takes about 0.00004 SOL per standard account, roughly 2% of an old account&apos;s rent. We take 10%.</li>
        <li><strong>No SOL left in the wallet?</strong> Sol Incinerator can pay the network fee and take it back from what you reclaim. SolanaSweeper needs about 0.0005 SOL in the wallet first.</li>
        <li><strong>NFTs, domains or LP positions to clear out?</strong> Sol Incinerator&apos;s Pro Mode covers them. We burn NFTs only, and not domains or LP positions.</li>
        <li><strong>Want to see the amount before you connect?</strong> SolanaSweeper checks any pasted address. Sol Incinerator&apos;s steps start with connecting your wallet.</li>
        <li><strong>Leftover tokens still worth a few dollars?</strong> SolanaSweeper sells them for SOL inside the same sweep, then closes the account.</li>
      </ul>

      <h2>Side by side</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th></th><th>SolanaSweeper</th><th>Sol Incinerator</th></tr>
          </thead>
          <tbody>
            <tr><td>Fee on closing empty accounts</td><td>10% of the rent returned</td><td>~0.00004 SOL per standard account, ~0.00007 per Token-2022 account</td></tr>
            <tr><td>Check a wallet without connecting</td><td>Yes, paste any address</td><td>Not offered: connect first</td></tr>
            <tr><td>Surplus rent on accounts you keep</td><td>Yes, 10%</td><td>Not stated</td></tr>
            <tr><td>Tokens that still hold a balance</td><td>Sold for SOL via Jupiter in the sweep (2.55%), junk without a market burned</td><td>Burned in Pro Mode if you pick them; Jupiter swap is a separate tool</td></tr>
            <tr><td>Wallet with no SOL for gas</td><td>Needs about 0.0005 SOL first</td><td>Pays the network fee, recovers about twice that from the claim</td></tr>
            <tr><td>Token-2022</td><td>Yes, including withheld-fee harvest</td><td>Yes</td></tr>
            <tr><td>NFTs, domains, LP positions</td><td>Opt-in NFT burn only</td><td>Burn tools for all three in Pro Mode</td></tr>
            <tr><td>Other tools</td><td>Referral link (25% of the fee)</td><td>Mass send, stuck-token recovery, Jupiter swaps</td></tr>
          </tbody>
        </table>
      </div>
      <p>
        Sol Incinerator figures are from its homepage and FAQ, read on 30 December 2026. Fees
        change; check{' '}
        <a href="https://sol-incinerator.com" rel="noopener nofollow">sol-incinerator.com</a> before
        you rely on them.
      </p>

      <h2>Where Sol Incinerator is the better pick</h2>
      <h3>A much lower fee on rent</h3>
      <p>
        An empty account opened before September 2026 holds about 0.00204 SOL. Sol Incinerator
        returns about 0.002 of that; we return about 0.00184. On 100 old empty accounts that is
        roughly 0.016 SOL more in your wallet with Sol Incinerator. If your wallet is nothing but
        empty accounts, that is the number that decides it.
      </p>
      <h3>Wallets at zero, and more than token accounts</h3>
      <p>
        Sold everything and left nothing for gas? Sol Incinerator advances the network fee and
        settles it from the claim. With SolanaSweeper you would first send a tiny amount of SOL to
        the wallet. Its Pro Mode also burns NFTs, domains and liquidity positions, and it has been
        running since 2021.
      </p>

      <h2>Where SolanaSweeper is the better pick</h2>
      <h3>See the number before you connect</h3>
      <p>
        Paste any address into the checker and you get the amount: rent from empty accounts,
        surplus rent, and what your dust would sell for. Nothing to connect or approve. You connect
        only once you know it is worth it, and you can check a wallet you are not signed in to.
      </p>
      <h3>Dust is sold, not burned</h3>
      <p>
        An account can only be closed once its balance is zero. SolanaSweeper checks every leftover
        against Jupiter: tokens with a route and worth under $10 are pre-selected to sell for SOL,
        and only tokens with no route or price are pre-selected to burn. The sale, the close and
        the fee happen in the transactions you approve, in one flow. A few dollars of forgotten
        tokens can be worth more than the rent of the account they sit in. More in{' '}
        <a href="/solana-dust-to-sol">Solana dust to SOL</a>.
      </p>
      <h3>Surplus rent from accounts you keep</h3>
      <p>
        Since Solana lowered rent, a token account opened before September 2026 holds about 0.0013
        SOL more than it needs today. SolanaSweeper withdraws that extra without closing the
        account, so you keep the token. See{' '}
        <a href="/solana-surplus-rent">Solana surplus rent</a>.
      </p>

      <h2>What to watch with any cleaner</h2>
      <ul>
        <li>Only connect on the real domain, and never enter a seed phrase or private key.</li>
        <li>Read what your wallet shows before you approve: closes, burns, swaps and the fee should all be visible.</li>
        <li>A burn cannot be undone. Check that nothing you want to keep is selected.</li>
      </ul>
      <p>
        For eleven tools side by side, see{' '}
        <a href="/blog/solana-wallet-cleaner-comparison">Solana wallet cleaners compared</a>, or our
        comparisons with <a href="/alternatives/unclaimed-sol">Unclaimed SOL</a> and{' '}
        <a href="/alternatives/claimyoursol">ClaimYourSol</a>.
      </p>

      <h2>See your own number</h2>
      <p>
        Tap Check a wallet on this page and paste your address. If it is all empty accounts, Sol
        Incinerator costs less. If the checker finds dust worth selling or surplus rent,
        SolanaSweeper can get you more SOL back. Either way, you decide after seeing the number.
      </p>
    </LandingArticle>
  );
}
