import type { Metadata } from 'next';
import LandingArticle from '@/components/LandingArticle';
import { getLanding } from '@/lib/landings';

const page = getLanding('solana-dust-to-sol')!;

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
      <h2>What counts as dust</h2>
      <p>
        Dust is the small balance a trade leaves behind: a few cents of a memecoin you mostly sold,
        an airdrop you never asked for, the remainder after a swap that did not use the whole
        balance. Each of those tokens sits in its own token account, and each account holds a rent
        deposit of up to about 0.00204 SOL. So dust costs you twice: the token is too small to
        bother selling, and the account it keeps open locks SOL.
      </p>

      <h2>Two pieces of SOL per token</h2>
      <p>
        Selling the dust gives you its market value in SOL. Once the balance is zero, the account
        can be closed and its rent deposit comes back as well. For a token worth a few cents, the
        rent is often worth more than the token itself. Doing only half leaves SOL behind: selling
        without closing leaves the deposit locked, and an account that still holds a few crumbs
        cannot be closed at all.
      </p>

      <h2>Sell or burn?</h2>
      <p>
        Many cleaners simply burn small balances, which throws away whatever they were worth. A
        token with a market should be sold. Only tokens nobody will buy are worth burning, and only
        because burning empties the account so it can be closed.
      </p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Token</th><th>What SolanaSweeper does</th></tr>
          </thead>
          <tbody>
            <tr><td>Has a Jupiter route and is worth under $10</td><td>Pre-selected to sell for SOL</td></tr>
            <tr><td>Has a route and is worth $10 or more</td><td>Shown but not pre-selected: that is a position, not dust</td></tr>
            <tr><td>No route, no price, or a dead coin with only a stale price under $10</td><td>Pre-selected to burn, so the account can close</td></tr>
            <tr><td>NFTs</td><td>Never sold; burning is opt-in</td></tr>
            <tr><td>Frozen accounts</td><td>Skipped: the issuer has locked them</td></tr>
          </tbody>
        </table>
      </div>
      <p>
        A token with any sign of value, such as a route or a token-list entry, is never put in the
        burn list. You can untick anything before you sign. More on the trade-off in{' '}
        <a href="/guide/burn-or-swap-dust">Burn or swap dust?</a>
      </p>

      <h2>How to do it with SolanaSweeper</h2>
      <ol>
        <li>Paste your address into the checker on the home page. It shows how many dust tokens the wallet holds and roughly what they are worth in SOL, without connecting.</li>
        <li>Connect your wallet and open Pro Mode. It lists every token with its value and what it will do with it.</li>
        <li>Check the selection. Sales go through Jupiter with 1% slippage protection.</li>
        <li>Approve in your own wallet. Accounts that were already empty close in the same run. The accounts your sales just emptied show up after the automatic refresh; approve once more to close them and get their rent back.</li>
      </ol>
      <p>
        If a single token cannot be sold at that moment, it is left out with a reason and the rest of
        the sweep goes ahead. Only want the empty accounts? Fun Mode closes those without selling
        anything. See <a href="/reclaim-solana-rent">How to reclaim Solana rent</a>.
      </p>

      <h2>What it costs</h2>
      <p>
        SolanaSweeper takes 2.55% of each dust sale and 10% of the rent it returns from closed
        accounts. Both fees are part of the transactions you sign, so you see them before you
        approve. Jupiter&apos;s routing and Solana network fees come on top; the network fee is a
        fraction of a cent per transaction.
      </p>

      <h2>Doing it by hand</h2>
      <p>
        You can sell each leftover yourself on Jupiter and then close the account in a wallet that
        supports it. It costs only network fees, but with dozens of tokens it means dozens of swaps
        and approvals, and tiny balances often need a custom amount to empty the account fully.
      </p>

      <h2>Is it safe?</h2>
      <p>
        SolanaSweeper never asks for a seed phrase and has no smart contract of its own. It builds
        swaps through Jupiter and instructions for Solana&apos;s token programs, and your wallet
        shows each one before you approve. Solana refuses to close an account that still holds
        tokens, so a close cannot take anything of value. The details are on the{' '}
        <a href="/safety">safety page</a>.
      </p>

      <h2>Start with a check</h2>
      <p>
        Paste any Solana address into the checker. It shows the empty accounts, the surplus rent
        from accounts you keep and what the dust is worth, in one number. Connect only when you
        want to sweep. Surplus rent is explained in{' '}
        <a href="/solana-surplus-rent">Solana surplus rent</a>.
      </p>
    </LandingArticle>
  );
}
