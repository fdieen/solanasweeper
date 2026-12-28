import type { Metadata } from 'next';
import LandingArticle from '@/components/LandingArticle';
import { getLanding } from '@/lib/landings';

const page = getLanding('close-token-accounts-phantom')!;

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
      <h2>Why Phantom shows less SOL than you think you have</h2>
      <p>
        Every token that ever landed in your Phantom wallet got its own token account, and Solana locked
        a rent deposit in it: up to about 0.00204 SOL for accounts opened before the rent reductions,
        less for newer ones. Selling the token, or sending all of it away, empties the account but does
        not close it. The deposit stays locked, and Phantom does not count it in your SOL balance. A
        wallet that traded a few dozen memecoins can have a few tenths of a SOL sitting there.
      </p>

      <h2>What Phantom itself can and cannot do</h2>
      <ul>
        <li>
          <strong>Hide a token:</strong> removes it from your list. The account still exists and the deposit
          stays locked. Hiding is cosmetic.
        </li>
        <li>
          <strong>Burn an NFT:</strong> Phantom&apos;s own burn option destroys the NFT and returns its rent
          deposit to you. That works one item at a time and is meant for NFTs.
        </li>
        <li>
          <strong>Close empty token accounts in bulk:</strong> not something Phantom offers. For that you
          connect Phantom to a tool that builds the close transactions, and you approve them in Phantom.
        </li>
      </ul>

      <h2>How to close token accounts from Phantom with SolanaSweeper</h2>
      <ol>
        <li>
          Copy your Phantom address (tap your account name, then copy the Solana address) and paste it into
          the checker on the home page. It shows how many empty accounts you have and what they hold,
          without connecting.
        </li>
        <li>
          Connect Phantom. On a computer, Phantom shows up in the connect window by itself. On a phone, use
          the &quot;Open in Phantom&quot; button: it opens the same page inside Phantom&apos;s browser, where
          the wallet can sign.
        </li>
        <li>
          Only empty accounts? Fun Mode closes them and touches no token. Leftover dust too? Pro Mode lists
          every token with its value and what will happen to it: sell, burn or keep. You untick anything you
          want to keep.
        </li>
        <li>
          Approve in Phantom. Phantom simulates each transaction first and shows what changes in your
          wallet. The rent goes straight back to the same Phantom wallet.
        </li>
      </ol>
      <p>
        Many accounts are split over several transactions to stay within Solana&apos;s size limit, so you
        may approve more than one. If one account cannot be closed, it is listed with a reason and the rest
        still goes through.
      </p>

      <h2>What it costs</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Empty accounts (old deposit)</th><th>Rent locked</th><th>Back after our 10% fee</th></tr>
          </thead>
          <tbody>
            <tr><td>10</td><td>about 0.0204 SOL</td><td>about 0.0184 SOL</td></tr>
            <tr><td>25</td><td>about 0.051 SOL</td><td>about 0.0459 SOL</td></tr>
            <tr><td>100</td><td>about 0.204 SOL</td><td>about 0.184 SOL</td></tr>
          </tbody>
        </table>
      </div>
      <p>
        SolanaSweeper takes 10% of the rent that comes back and 2.55% of each dust sale, both inside the
        transaction you see in Phantom. Some tools charge less for closing only; our{' '}
        <a href="/alternatives/unclaimed-sol">comparison with Unclaimed SOL</a> puts the numbers side by side.
        You also need a little SOL in the wallet for network fees, about 0.0005 SOL is enough for closing.
      </p>

      <h2>When Phantom shows a warning</h2>
      <p>
        If Phantom says the simulation failed or there are insufficient funds, nothing was sent and nothing
        was charged. The usual cause is too little SOL for the fee. See{' '}
        <a href="/errors/insufficient-funds-for-simulation">Insufficient funds for simulation</a> and{' '}
        <a href="/errors/transaction-simulation-failed">Transaction simulation failed</a> for the fixes.
      </p>

      <h2>Is it safe?</h2>
      <p>
        You never share a seed phrase, and there is no contract of our own: closes go through Solana&apos;s
        token programs and sales through Jupiter. A close only works on an account with a zero balance, so
        it cannot take a token from you. Details on the <a href="/safety">safety page</a>.
      </p>

      <h2>Check your Phantom wallet</h2>
      <p>
        Paste your Phantom address into the checker to see the deposits waiting in empty accounts and what
        your leftovers would sell for. Dead coins in there? Read{' '}
        <a href="/dead-memecoins-sol-back">Dead memecoins: get some SOL back</a>.
      </p>
    </LandingArticle>
  );
}
