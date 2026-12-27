import type { Metadata } from 'next';
import LandingArticle from '@/components/LandingArticle';
import { getLanding } from '@/lib/landings';

const page = getLanding('dead-memecoins-sol-back')!;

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
      <h2>What a dead memecoin still owes you</h2>
      <p>
        The coin itself is gone: when liquidity is pulled or everyone sells, nobody is left to pay what
        you paid. But the moment the token landed in your wallet, Solana opened a token account for it
        and locked a rent deposit in that account. The deposit is yours, it never went to the
        project, and it stays locked for as long as the account exists. Accounts opened before
        Solana&apos;s rent reductions hold up to about 0.00204 SOL each; newer ones hold less. A wallet
        that bought thirty coins on launchpads carries thirty of those deposits.
      </p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Dead coin accounts (old deposit)</th><th>Rent locked</th><th>Back after our 10% fee</th></tr>
          </thead>
          <tbody>
            <tr><td>10</td><td>about 0.0204 SOL</td><td>about 0.0184 SOL</td></tr>
            <tr><td>30</td><td>about 0.0612 SOL</td><td>about 0.0551 SOL</td></tr>
            <tr><td>100</td><td>about 0.204 SOL</td><td>about 0.184 SOL</td></tr>
          </tbody>
        </table>
      </div>
      <p>
        These are upper bounds per account; the checker reads the real deposit of every account in
        your wallet, so the number it shows is the one that applies to you.
      </p>

      <h2>Three kinds of dead coin, three ways out</h2>
      <p>
        Solana only returns the deposit when an account is closed, and it only lets you close an
        account whose balance is exactly zero. So the question for each coin is how to get the balance
        to zero without throwing away anything that is still worth something.
      </p>
      <ul>
        <li>
          <strong>Already sold, account left behind.</strong> You sold everything, but the empty account
          stayed. Nothing to decide: close it and the deposit comes back. Fun Mode does exactly this
          and touches no token.
        </li>
        <li>
          <strong>Nearly dead, still a buyer somewhere.</strong> The chart is flat, but a Jupiter route
          still pays a few cents. Selling beats burning: you get the sale and the deposit. Pro Mode
          sells these for SOL and then closes the account.
        </li>
        <li>
          <strong>Truly dead: no route, no price.</strong> Nobody will buy it, so the only way to zero is
          to burn the balance. The token is worth nothing either way; the deposit is what you are
          after. See <a href="/burn-solana-tokens">Burn Solana tokens</a> for what we will and will not
          burn.
        </li>
      </ul>

      <h2>How to do it with SolanaSweeper</h2>
      <ol>
        <li>Paste your address into the checker on the home page. It lists the empty accounts and what your leftovers are worth, without connecting.</li>
        <li>Connect your wallet. Only empty accounts? Fun Mode closes them. Leftover coins too? Pro Mode lists every token with its value and what will happen to it: sell, burn or keep.</li>
        <li>Untick anything you want to keep. A token worth $10 or more is shown but not pre-selected, because that is a position, not dust.</li>
        <li>Approve in your own wallet. If one coin cannot be sold or burned, it is listed with a reason and the rest still goes through.</li>
      </ol>

      <h2>What it costs</h2>
      <p>
        SolanaSweeper takes 10% of the rent that comes back and 2.55% of each dust sale. Both are part
        of the transaction you sign, so you see them before you approve. If all you have is empty
        accounts and you want the lowest fee, some tools charge less for closing; our{' '}
        <a href="/alternatives/unclaimed-sol">comparison with Unclaimed SOL</a> sets the numbers side by
        side. Where we usually come out ahead is a wallet with leftovers that still sell.
      </p>

      <h2>What you will not get back</h2>
      <p>
        The price you paid, any fees you paid to trade, and the deposit in accounts you keep open.
        Tokens in frozen accounts cannot be burned or sold, so those stay. NFTs are never sold, and
        burned only if you tick them yourself. More in{' '}
        <a href="/guide/what-you-cant-reclaim">What you can&apos;t reclaim</a>.
      </p>

      <h2>Is it safe?</h2>
      <p>
        No seed phrase, no smart contract of our own: closes and burns go through Solana&apos;s token
        programs and sales through Jupiter. A close only works on an empty account, and nothing is
        burned that you did not leave ticked. Details on the <a href="/safety">safety page</a>.
      </p>

      <h2>Check what your dead coins left behind</h2>
      <p>
        Paste any Solana address into the checker: it shows the deposits waiting in empty accounts,
        the surplus rent in accounts you keep, and what your leftovers would sell for. Prefer to sell
        everything first? Read <a href="/solana-dust-to-sol">Solana dust to SOL</a>.
      </p>
    </LandingArticle>
  );
}
