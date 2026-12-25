import type { Metadata } from 'next';
import LandingArticle from '@/components/LandingArticle';
import { getLanding } from '@/lib/landings';

const page = getLanding('solana-surplus-rent')!;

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
      <h2>Why your accounts hold more than they need</h2>
      <p>
        Every token account on Solana holds a deposit called rent. It keeps the account alive and
        comes back when the account is closed. For years that deposit was about 0.00204 SOL for a
        standard token account. In 2026 Solana lowered the rent rate in steps, and since
        9 December 2026 a new token account needs only about 0.00075 SOL.
      </p>
      <p>
        The rent cut did not touch existing accounts. An account opened before September 2026 still
        holds its original 0.00204 SOL, while the network now asks for about 0.00075 SOL. The
        difference, roughly 0.0013 SOL per account, is surplus rent. It is still your SOL, but it
        sits inside the account until someone withdraws it. Background on the rate changes is in{' '}
        <a href="/blog/solana-rent-step-3-old-accounts-worth-more">Solana rent step 3: old accounts are worth more</a>.
      </p>

      <h2>Surplus rent versus closing an account</h2>
      <p>
        Closing an empty account returns its whole deposit, but you can only close an account with a
        zero balance. Accounts for tokens you still hold cannot be closed without selling or
        burning the tokens first. Surplus rent is the part you can get back from those accounts
        without giving anything up: the account stays open, your tokens stay where they are, and
        only the extra SOL moves to your wallet.
      </p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Account</th><th>What you can get back</th></tr>
          </thead>
          <tbody>
            <tr><td>Empty, opened before September 2026</td><td>about 0.00204 SOL by closing it</td></tr>
            <tr><td>Holds tokens, opened before September 2026</td><td>about 0.0013 SOL surplus, account and tokens stay</td></tr>
            <tr><td>Holds tokens, opened September to early December 2026</td><td>a smaller surplus, depending on the rate at the time</td></tr>
            <tr><td>Holds tokens, opened since 9 December 2026</td><td>nothing: it already holds the new minimum</td></tr>
          </tbody>
        </table>
      </div>

      <h2>How the withdrawal works</h2>
      <p>
        The SPL Token program has an instruction called <code>WithdrawExcessLamports</code>. Signed
        by the account owner, it moves everything above the rent-exempt minimum to an address the
        owner chooses, and nothing else. It cannot touch the token balance and it leaves the account
        rent-exempt, so the account keeps working exactly as before. Your wallet shows the
        instruction before you approve it.
      </p>

      <h2>How to withdraw it with SolanaSweeper</h2>
      <ol>
        <li>Paste your address into the checker on the home page. No connection is needed to see the number.</li>
        <li>The result shows the empty accounts to close and, in the same line, the surplus rent from accounts you keep.</li>
        <li>Connect your wallet and start Fun Mode. It closes the empty accounts and withdraws the surplus in the same batch.</li>
        <li>Approve the transactions in your own wallet. The SOL lands in the same wallet.</li>
      </ol>
      <p>
        If you also want to sell leftover dust for SOL, Pro Mode does that through Jupiter first.
        The full walkthrough is in <a href="/guide/how-to-reclaim-your-sol">How to reclaim your SOL</a>.
      </p>

      <h2>What SolanaSweeper skips</h2>
      <ul>
        <li>Token-2022 accounts: the withdrawal is not yet verified on-chain for that program, so they are left alone.</li>
        <li>Wrapped SOL accounts: the instruction does not support them.</li>
        <li>Frozen accounts: the issuer has locked them.</li>
        <li>Surplus below 0.0001 SOL: too small to be worth an instruction.</li>
      </ul>

      <h2>What it costs</h2>
      <p>
        SolanaSweeper takes 10% of the rent it returns, surplus included, and 2.55% of any dust it
        sells. The fee is a plain transfer inside the transaction you sign, so you see it before you
        approve. If nothing comes back, nothing is charged. Network fees are a fraction of a cent
        per transaction. Prefer to do it yourself? Any tool that builds a{' '}
        <code>WithdrawExcessLamports</code> instruction works too; you then pay only network fees.
      </p>

      <h2>Is it safe?</h2>
      <p>
        The instruction can only move SOL above the rent minimum, and only the account owner can
        sign it. SolanaSweeper never asks for a seed phrase, has no smart contract of its own and
        builds only instructions for Solana&apos;s token programs and Jupiter. What exactly you
        sign is on the <a href="/safety">safety page</a>.
      </p>

      <h2>Start with a check</h2>
      <p>
        A wallet that has held 50 tokens since before September 2026 carries about 0.065 SOL of
        surplus rent on top of whatever its empty accounts hold. Paste any address into the checker
        to see your own number, then decide. For the empty accounts, see{' '}
        <a href="/reclaim-solana-rent">How to reclaim Solana rent</a>.
      </p>
    </LandingArticle>
  );
}
