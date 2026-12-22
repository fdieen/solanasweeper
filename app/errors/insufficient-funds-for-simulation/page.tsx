import type { Metadata } from 'next';
import ErrorArticle from '@/components/ErrorArticle';
import { getErrorPage } from '@/lib/errors';

const page = getErrorPage('insufficient-funds-for-simulation')!;

export const metadata: Metadata = {
  title: page.metaTitle ?? page.title,
  description: page.description,
  keywords: page.keywords,
  alternates: { canonical: `/errors/${page.slug}` },
  openGraph: { images: ['/og.png'], type: 'article', title: page.title, description: page.description, url: `/errors/${page.slug}` },
  twitter: { card: 'summary_large_image', title: page.title, description: page.description },
};

// Rentcijfers gecontroleerd op 19-12-2026 via getMinimumBalanceForRentExemption:
// 165 bytes = 754,475 lamports (stap 3), 0 bytes = 329,600 lamports. Bijwerken na stap 4.
export default function Page() {
  return (
    <ErrorArticle page={page}>
      <p>
        Before Phantom sends anything, it runs the transaction as a simulation. When that test runs
        short, Phantom shows <code>Not enough SOL</code> or <code>Insufficient funds</code>, often
        next to <code>Simulation failed</code>. The transaction never reached the network, so
        nothing left your wallet and no fee was paid.
      </p>

      <h2>Which funds ran out?</h2>
      <p>
        There are two kinds of &ldquo;insufficient funds&rdquo;, and they need different fixes.
      </p>
      <p>
        <strong>SOL.</strong> The message names SOL, or the transaction works once you add a little
        SOL. This is by far the most common case, and the rest of this page is about it.
      </p>
      <p>
        <strong>The token.</strong> The details show <code>err 1</code> or{' '}
        <code>custom program error: 0x1</code>. Then the token program is saying you do not hold
        as much of the token as the transaction tries to move, and adding SOL changes nothing.{' '}
        <a href="/errors/custom-program-error-0x1">Error 0x1 has its own page</a>.
      </p>

      <h2>Why do I need SOL I am not spending?</h2>
      <p>
        Every Solana transaction pays a small network fee in SOL, whatever you are swapping or
        sending. On top of that, two deposits can come into play:
      </p>
      <ul>
        <li>
          <strong>A new token account.</strong> Receiving or swapping into a token you have never
          held creates an account for it, and that account needs a refundable rent deposit. Since
          December 9, 2026 that is about 0.00075 SOL.
        </li>
        <li>
          <strong>Your wallet itself.</strong> Your main account has to keep a minimum of about
          0.00033 SOL. A transaction that would leave it with less, but more than zero, is refused.
        </li>
      </ul>
      <p>
        So a wallet can show some SOL and still fail: the fee plus a deposit is more than what is
        there. Pressing max on a SOL swap or send runs into the same wall.{' '}
        <a href="/blog/insufficient-funds-for-rent-solana">Insufficient funds for rent</a>{' '}
        covers that error in more detail.
      </p>

      <h2>How do I fix it?</h2>
      <p>
        <strong>Add a little SOL.</strong> Phantom&apos;s own help center suggests keeping a small
        buffer for fees and rent. A few cents&apos; worth is usually enough for ordinary swaps.
      </p>
      <p>
        <strong>Do not send or swap all of your SOL.</strong> Leave some behind, so the fee and any
        new deposit still fit.
      </p>
      <p>
        <strong>Free up SOL you already own.</strong> Every token you ever held left an account
        behind, and the empty ones still hold their deposit, up to 0.00204 SOL each for older
        accounts. Closing them returns that SOL to the same wallet.{' '}
        <a href="/guide/how-to-reclaim-your-sol">How to reclaim your SOL</a>{' '}shows three ways,
        including the free command line route.
      </p>
      <p>
        <strong>On mobile, try a gasless swap.</strong> Phantom can take the fee out of the token
        you swap into instead of your SOL balance, which gets you out of an empty-SOL wallet.
      </p>

      <h2>Watch out for &ldquo;support&rdquo; pages</h2>
      <p>
        Search results for this error include pages that push a phone number or a live
        &ldquo;audit&rdquo; of your wallet. Phantom&apos;s real support runs through its help center at
        help.phantom.com, and no fix for this error needs your seed phrase, your private key or a
        phone call. The fix is always one of the steps
        above, done in your own wallet.
      </p>
      <p>
        Seeing <code>Transaction simulation failed</code> with a different code?{' '}
        <a href="/errors/transaction-simulation-failed">Start here</a>{' '}to find out which error is
        hiding behind it.
      </p>
    </ErrorArticle>
  );
}
