import type { Metadata } from 'next';
import LandingArticle from '@/components/LandingArticle';
import { getLanding } from '@/lib/landings';

const page = getLanding('reclaim-solana-rent')!;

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
      <h2>Where the locked SOL comes from</h2>
      <p>
        Solana does not keep your token balances inside your wallet. Every token you have ever
        bought, received or been airdropped got its own token account, and every token account holds
        a small SOL deposit called rent. Selling the token empties the account but does not remove
        it. The deposit stays there, out of reach, until the account is closed.
      </p>
      <p>
        Nothing is being charged. The SOL is still yours; it is just parked. Closing the account
        tells the token program to delete it and send the deposit back to the owner. The full
        background is in{' '}
        <a href="/guide/what-is-rent-on-solana">What is rent on Solana?</a>
      </p>

      <h2>How much can you get back?</h2>
      <p>
        It depends on when each account was opened. Solana has been cutting the rent rate in steps,
        and closing an account returns what that account actually holds, not today&apos;s rate.
      </p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Account opened</th><th>Rent per account</th></tr>
          </thead>
          <tbody>
            <tr><td>Before September 2026</td><td>about 0.00204 SOL</td></tr>
            <tr><td>September to early December 2026</td><td>about 0.0015 to 0.0019 SOL</td></tr>
            <tr><td>Since 9 December 2026</td><td>about 0.00075 SOL</td></tr>
          </tbody>
        </table>
      </div>
      <p>
        A wallet from the last memecoin cycle with 100 old empty accounts holds about 0.2 SOL.
        Token accounts you keep can also hold surplus rent: an account opened before the rent cut
        carries about 0.0013 SOL more than it now needs, and that surplus can be withdrawn without
        closing the account or touching its tokens.
      </p>

      <h2>Three ways to reclaim it</h2>
      <h3>1. The Solana CLI (free)</h3>
      <p>
        If you are comfortable with a terminal, <code>spl-token gc --close-empty-associated-accounts</code> closes your empty
        associated token accounts in one go. It charges no service fee, only network fees. It
        signs with your wallet&apos;s keypair on that machine, so it suits people who already use
        the Solana CLI.
      </p>
      <h3>2. One account at a time in your wallet</h3>
      <p>
        Some wallets can close a single empty account from the token screen. It works, but with
        dozens of accounts it means dozens of approvals, and it does not handle accounts that still
        hold a few crumbs of a token.
      </p>
      <h3>3. A wallet cleaner</h3>
      <p>
        A cleaner like SolanaSweeper finds every closeable account, batches them into a few
        transactions and lets you approve them in your own wallet. Fun Mode closes the empty
        accounts and withdraws surplus rent. Pro Mode also sells leftover dust for SOL through
        Jupiter first, so the accounts that still hold something can be closed too. The step-by-step
        version, with batching limits, is in{' '}
        <a href="/guide/how-to-reclaim-your-sol">How to reclaim your SOL</a>.
      </p>

      <h2>What it costs</h2>
      <p>
        SolanaSweeper takes 10% of the rent it returns and 2.55% of any dust it sells. The fee is a
        plain transfer inside the same transaction you sign, so you see it before you approve.
        If nothing is reclaimed, nothing is charged. Solana network fees come on top and are a
        fraction of a cent per transaction.
      </p>

      <h2>Is it safe?</h2>
      <p>
        Solana itself refuses to close an account that still holds tokens, so a close cannot take
        anything of value. SolanaSweeper never asks for a seed phrase, has no smart contract of its
        own and only builds instructions for Solana&apos;s token programs and Jupiter. Your wallet
        shows every instruction before you approve it. What exactly you sign is on the{' '}
        <a href="/safety">safety page</a>.
      </p>

      <h2>What you cannot reclaim</h2>
      <ul>
        <li>
          Frozen accounts that still hold tokens: the issuer has locked them, so the tokens cannot be
          sold or burned. An empty frozen account on the classic token program closes normally.
        </li>
        <li>Compressed NFTs: they hold no per-item rent, so there is nothing to get back.</li>
        <li>
          Accounts whose close authority belongs to someone else: only that address can close them.
        </li>
      </ul>
      <p>
        More detail, including NFT metadata accounts, is in{' '}
        <a href="/guide/what-you-cant-reclaim">What you can&apos;t reclaim</a>.
      </p>

      <h2>Start with a check</h2>
      <p>
        You do not have to connect anything to see the number. Paste any Solana address into the
        checker on the home page and it shows how many empty accounts the wallet has, how much
        surplus rent it can withdraw and what its dust is worth. Connect only when you want to
        sweep, and approve each transaction yourself.
      </p>
    </LandingArticle>
  );
}
