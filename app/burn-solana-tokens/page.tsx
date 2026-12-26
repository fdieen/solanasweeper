import type { Metadata } from 'next';
import LandingArticle from '@/components/LandingArticle';
import { getLanding } from '@/lib/landings';

const page = getLanding('burn-solana-tokens')!;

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
      <h2>Why burn a token at all</h2>
      <p>
        Every token you ever received sits in its own token account, and every token account holds a
        rent deposit of up to about 0.00204 SOL. Solana only lets you close an account, and get that
        deposit back, once its balance is exactly zero. A dead memecoin nobody will buy, or a spam
        airdrop, can never reach zero by selling. Burning destroys the balance, the account is empty,
        and closing it returns the SOL. That is the only good reason to burn: the token itself is
        gone either way, the rent is what you are after.
      </p>

      <h2>Burn only what has no market</h2>
      <p>
        Burning throws away whatever a token was worth. Many wallet cleaners burn every small balance
        because it is simpler than routing a swap. A token that still has a buyer should be sold for
        SOL first; then its account is empty and closes like any other. Burning is for what is left
        after that: tokens with no route, no price, or only an old price from a coin that no longer
        trades.
      </p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Token</th><th>What SolanaSweeper does</th></tr>
          </thead>
          <tbody>
            <tr><td>Has a Jupiter route and is worth under $10</td><td>Sold for SOL, never burned</td></tr>
            <tr><td>Has a route and is worth $10 or more</td><td>Shown but not pre-selected: that is a position</td></tr>
            <tr><td>No route and no price</td><td>Pre-selected to burn and close</td></tr>
            <tr><td>Only a stale price, no route, under $10</td><td>Pre-selected to burn and close</td></tr>
            <tr><td>Stablecoins and wrapped SOL</td><td>Never burned</td></tr>
            <tr><td>NFTs</td><td>Never sold; burned only if you tick them yourself</td></tr>
            <tr><td>Frozen accounts</td><td>Skipped: the token program blocks burning them</td></tr>
          </tbody>
        </table>
      </div>
      <p>
        The check is also built into the code that makes the burn transaction, not only into the
        screen: a token with a route or a real price is refused for burning even if it ends up in the
        selection. More on the trade-off in <a href="/guide/burn-or-swap-dust">Burn or swap dust?</a>
      </p>

      <h2>What a burn transaction does</h2>
      <p>
        For each selected token, SolanaSweeper adds a burn instruction for the full balance and then a
        close instruction that sends the rent deposit to your wallet, both through Solana&apos;s own
        token programs. Up to eight tokens go in one transaction. Token-2022 tokens that hold withheld
        transfer fees get an extra step that returns those fees to the mint first, because Solana will
        not close the account otherwise. Your wallet shows every instruction before you approve.
      </p>

      <h2>How to do it with SolanaSweeper</h2>
      <ol>
        <li>Paste your address into the checker on the home page to see what the wallet holds, without connecting.</li>
        <li>Connect your wallet and open Pro Mode. Every token is listed with its value and what will happen to it: sell, burn or keep.</li>
        <li>Untick anything you want to keep. Nothing is burned that you did not leave ticked.</li>
        <li>Approve in your own wallet. Sales go through Jupiter, burns and closes through the token programs, and already empty accounts close in the same run.</li>
      </ol>
      <p>
        If one token cannot be burned or sold, it is listed with a reason and the rest goes ahead.
        Only want to close accounts that are already empty? Fun Mode does that without touching any
        token. See <a href="/reclaim-solana-rent">How to reclaim Solana rent</a>.
      </p>

      <h2>What it costs</h2>
      <p>
        SolanaSweeper takes 10% of the rent that comes back from accounts it closes, burned ones
        included, and 2.55% of each dust sale. The fee is part of the transaction you sign, so you see
        it before you approve. The Solana network fee is a fraction of a cent per transaction.
      </p>

      <h2>Doing it by hand</h2>
      <p>
        Some wallets can burn a token and close its account from the token&apos;s detail screen. It costs
        only the network fee, but you do it one token at a time, and you have to judge yourself which
        tokens are really worthless before you destroy them.
      </p>

      <h2>Is it safe?</h2>
      <p>
        SolanaSweeper never asks for a seed phrase and has no smart contract of its own. A burn cannot
        touch any token you did not select, and a close only works on an account that is already
        empty. The details are on the <a href="/safety">safety page</a>.
      </p>

      <h2>Start with a check</h2>
      <p>
        Paste any Solana address into the checker. It shows the empty accounts, the surplus rent from
        accounts you keep and what the dust is worth. If you would rather sell leftovers than burn
        them, read <a href="/solana-dust-to-sol">Solana dust to SOL</a>.
      </p>
    </LandingArticle>
  );
}
