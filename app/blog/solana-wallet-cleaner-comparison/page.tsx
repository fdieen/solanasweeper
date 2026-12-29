import type { Metadata } from 'next';
import InnerLayout from '@/components/InnerLayout';
import { getBlog, SITE_URL } from '@/lib/blog';
import { BlogPostSchema } from '@/components/StructuredData';

const article = getBlog('solana-wallet-cleaner-comparison')!;

export const metadata: Metadata = {
  title: article.metaTitle ?? article.title,
  description: article.description,
  alternates: { canonical: `/blog/${article.slug}` },
  openGraph: {
    type: 'article',
    title: article.title,
    description: article.description,
    url: `/blog/${article.slug}`,
    publishedTime: article.datePublished,
    // Next erft de root-og.png niet in een eigen openGraph → expliciet zetten.
    images: [`${SITE_URL}/og.png`],
  },
  twitter: {
    card: 'summary_large_image',
    title: article.title,
    description: article.description,
    images: [`${SITE_URL}/og.png`],
  },
};

const blogBg = `
  radial-gradient(ellipse 70% 45% at 50% 0%, rgba(50,26,95,0.20) 0%, transparent 62%),
  radial-gradient(ellipse 45% 34% at 8% 5%, rgba(153,69,255,0.14) 0%, transparent 55%),
  radial-gradient(ellipse 44% 30% at 94% 8%, rgba(20,241,149,0.08) 0%, transparent 55%)
`;

export default function BlogWalletCleanerComparison() {
  return (
    <InnerLayout bg={blogBg}>
      <BlogPostSchema article={article} />

      <article
        style={{
          maxWidth: '70ch',
          fontSize: '1.06rem',
          margin: '0 auto',
          padding: 'clamp(96px, 13vw, 148px) clamp(24px, 6vw, 32px) 72px',
        }}
      >
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          style={{
            fontFamily: 'General Sans, sans-serif', fontSize: '0.8rem', fontWeight: 500,
            color: 'rgba(255,255,255,0.4)', marginBottom: '24px',
            display: 'flex', alignItems: 'center', gap: '8px',
          }}
        >
          <a href="/" className="guide-crumb">Home</a>
          <span style={{ color: 'rgba(255,255,255,0.25)' }}>/</span>
          <a href="/blog" className="guide-crumb">Blog</a>
        </nav>

        <header>
          <h1
            style={{
              fontFamily: 'General Sans, sans-serif', fontWeight: 700,
              fontSize: 'clamp(2rem, 4vw, 3rem)', letterSpacing: '-0.03em',
              lineHeight: 1.1, color: '#fff', margin: '0 0 14px',
            }}
          >
            11 Solana wallet cleaners compared
          </h1>
          <p
            style={{
              fontFamily: 'General Sans, sans-serif', fontSize: '0.82rem', fontWeight: 500,
              color: 'rgba(255,255,255,0.4)', margin: '0 0 30px',
              display: 'flex', alignItems: 'center', gap: '10px',
            }}
          >
            <span style={{ color: '#14F195' }}>Blog</span>
            <span style={{ color: 'rgba(255,255,255,0.22)' }}>·</span>
            <time dateTime={article.datePublished}>December 19, 2026</time>
            <span style={{ color: 'rgba(255,255,255,0.22)' }}>·</span>
            <span>{article.readingTime}</span>
          </p>
        </header>

        {/* Lead */}
        <p
          style={{
            fontFamily: 'General Sans, sans-serif', fontSize: '1.2rem', lineHeight: 1.65,
            color: 'rgba(255,255,255,0.82)', margin: '0 0 8px',
            paddingBottom: '32px', borderBottom: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          {article.description}
        </p>

        <div className="guide-prose blog-prose">
          <p>
            One thing first: we are one of the tools in this comparison. Most comparisons of Solana
            wallet cleaners are written by one of the tools, ours included, so treat this as a
            starting point and check the numbers yourself. Everything below comes from each
            tool&apos;s own website or docs, read on December 19, 2026. Where a tool does not say
            something, we write &quot;not stated&quot; instead of guessing.
          </p>
          <p>
            That matters more than it sounds. Sol Incinerator&apos;s own comparison lists
            ClaimYourSol at a 20% fee, while ClaimYourSol&apos;s site mentions a 5% donation.
            We list what each tool says about itself.
          </p>

          <h2>The short version</h2>
          <p>
            Every tool here closes empty token accounts and returns the rent deposit. They differ
            in how the fee is calculated, what happens to dust, and whether you can check a wallet
            before connecting it.
          </p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Tool</th><th>Fee (as published)</th><th>Check without connecting</th><th>Dust</th></tr>
              </thead>
              <tbody>
                <tr><td>SolanaSweeper</td><td>10% of rent, 2.55% on dust sales</td><td>Yes</td><td>Sold via Jupiter (Pro Mode)</td></tr>
                <tr><td>Sol Incinerator</td><td>~0.00004 SOL per account (~2%)</td><td>Not stated</td><td>Burned in Pro Mode, if you choose</td></tr>
                <tr><td>Unclaimed SOL</td><td>Greater of 2% or rent above 0.002 SOL</td><td>Yes</td><td>Burned before close</td></tr>
                <tr><td>Solana Compass</td><td>10% of SOL reclaimed</td><td>Not stated</td><td>Sold if priced, burn offered if not</td></tr>
                <tr><td>SOLTidy</td><td>5%, dust sales included</td><td>No, connect to scan</td><td>Sold via Jupiter or burned, your pick</td></tr>
                <tr><td>Refundary</td><td>15% on rent, 10% on dust sales</td><td>Yes</td><td>Sold, or burned after a 48h vault</td></tr>
                <tr><td>SolDuster</td><td>10%, 3% on the part above 1 SOL</td><td>Yes</td><td>Burned if under 0.001 SOL</td></tr>
                <tr><td>Jupiter Rent Reclaim</td><td>Not stated in Jupiter&apos;s docs</td><td>No, inside jup.ag</td><td>Empty accounts only</td></tr>
                <tr><td>Reclaim SOL</td><td>Not stated, shown per batch</td><td>Yes</td><td>Not stated</td></tr>
                <tr><td>ClaimYourSol</td><td>5% &quot;donation&quot; plus a service fee</td><td>Not stated</td><td>Not stated</td></tr>
                <tr><td>SolWipe</td><td>&quot;A small service fee&quot;, amount not stated</td><td>No, connect to scan</td><td>Not stated</td></tr>
              </tbody>
            </table>
          </div>
          <p>
            Some tools reach past token accounts. Sol Incinerator covers compressed NFTs, editions,
            domains and LP positions. Solana Compass also withdraws surplus rent from accounts you
            keep open, closes stake and OpenOrders accounts and unwraps wrapped SOL. Reclaim SOL can
            also withdraw surplus rent without closing, and so does SolanaSweeper since December 2026. SolanaSweeper does not handle stake, OpenOrders or compressed NFTs.
          </p>

          <h2>Why fees range from 2% to 15%</h2>
          <p>
            Mostly because they are percentages of different numbers. A tool that burns your dust
            takes its cut of the rent only, up to 0.00204 SOL per account opened before September
            2026. The dust is destroyed and returns nothing. A tool that sells the dust first,
            like SolanaSweeper Pro Mode, Solana Compass, SOLTidy or Refundary, also takes a fee
            from whatever the dust sold for. SolanaSweeper charges 10% on the rent and 2.55% on
            the dust sale.
          </p>
          <p>
            Whether selling is the better deal depends entirely on your dust. Take a wallet with
            100 empty accounts opened before September 2026, holding 0.2039 SOL in rent, and
            compare a 2% burner with SolanaSweeper Pro Mode:
          </p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Your wallet</th><th>2%, dust burned</th><th>SolanaSweeper, dust sold</th></tr>
              </thead>
              <tbody>
                <tr><td>Rent only, dust worthless</td><td>you keep 0.1999 SOL</td><td>you keep 0.1835 SOL</td></tr>
                <tr><td>Rent + dust that sells for 0.03 SOL</td><td>you keep 0.1999 SOL</td><td>you keep 0.2127 SOL</td></tr>
              </tbody>
            </table>
          </div>
          <p>
            The break-even point is dust worth about 8% of your rent, roughly 0.017 SOL for those
            100 accounts, before price impact. Below that, a 2% tool leaves you more. Above it,
            selling leaves you more. SOLTidy charges 5% on rent and dust alike, so on these
            numbers it leaves you a little more than we do. Once your dust is worth more than about
            twice your rent, we leave you more. Thin pools can eat part of a small swap, which{' '}
            <a href="/guide/burn-or-swap-dust">Burn or swap</a>{' '}covers in detail.
          </p>
          <p>
            If your dust is worthless and you are comfortable in a terminal,{' '}
            <code>spl-token gc --close-empty-associated-accounts</code> in the Solana CLI closes empty
            accounts without a service fee.
            Every tool on this list, us included, is selling batching, checks and a screen, not
            a capability you lack.
          </p>

          <h2>Checking before you connect</h2>
          <p>
            Connecting a wallet to a site you have never used is the riskiest step in this whole
            process, and fake &quot;SOL claimer&quot; sites exist to exploit it. Five of the tools
            above let you skip it while you look: SolanaSweeper, Unclaimed SOL, Refundary,
            SolDuster and Reclaim SOL all take a pasted public address and show what is
            reclaimable from public on-chain data. A public address cannot be used to move funds.
          </p>

          <h2>What none of them should ask for</h2>
          <p>
            Your seed phrase or private key. Not one of these tools needs either, and a site that
            asks is not a cleaner. Beyond that, the transaction is the proof: your wallet shows
            every instruction before you sign. For a close-only sweep you should see account
            closes, a fee transfer you can read the amount and destination of, and nothing that
            changes an authority or approves a token.
          </p>
          <p>
            SolanaSweeper runs no on-chain program of its own. Closes use the SPL Token and
            Token-2022 programs, the fee is a plain System Program transfer and swaps are
            transactions built by Jupiter. Our source is public at{' '}
            <a href="https://github.com/fdieen/solanasweeper" rel="noopener">github.com/fdieen/solanasweeper</a>.
            We have not had a third-party security audit, and we say so on our{' '}
            <a href="/safety">safety page</a>.
          </p>

          <h2>Which one to use</h2>
          <ul>
            <li><strong>Many empty accounts, worthless dust:</strong> a 2% tool such as Sol Incinerator or Unclaimed SOL, or the free CLI.</li>
            <li><strong>Dust with real value:</strong> a tool that sells it instead of burning it: SolanaSweeper at 2.55% on the sale (10% on rent), SOLTidy at 5%, Solana Compass at 10%.</li>
            <li><strong>You want to look before connecting:</strong> SolanaSweeper, Unclaimed SOL, Refundary, SolDuster or Reclaim SOL.</li>
            <li><strong>Surplus rent on accounts you keep:</strong> Solana Compass or Reclaim SOL.</li>
            <li><strong>Compressed NFTs, domains or LP positions:</strong> Sol Incinerator.</li>
          </ul>
          <p>
            Deciding between us and one tool in particular? See{' '}
            <a href="/alternatives/unclaimed-sol">Unclaimed SOL vs SolanaSweeper</a>.
            Run the same address through two checkers and the totals may differ slightly.{' '}
            <a href="/blog/why-rent-scanners-show-different-numbers">This post</a>{' '}explains why,
            and why usually neither is wrong.
          </p>

          <h2>Sources</h2>
          <p>
            Each tool&apos;s own website or docs, read on December 19, 2026:{' '}
            <a href="https://sol-incinerator.com" rel="noopener nofollow">sol-incinerator.com</a>,{' '}
            <a href="https://unclaimedsol.com" rel="noopener nofollow">unclaimedsol.com</a>,{' '}
            <a href="https://solanacompass.com/tools/solana-token-account-rent-reclaim" rel="noopener nofollow">solanacompass.com</a>,{' '}
            <a href="https://soltidy.com" rel="noopener nofollow">soltidy.com</a>,{' '}
            <a href="https://refundary.app" rel="noopener nofollow">refundary.app</a>,{' '}
            <a href="https://solduster.com" rel="noopener nofollow">solduster.com</a>,{' '}
            <a href="https://docs.jup.ag/user-docs/trade/terminal" rel="noopener nofollow">docs.jup.ag</a>,{' '}
            <a href="https://reclaim.mwh.app" rel="noopener nofollow">reclaim.mwh.app</a>,{' '}
            <a href="https://claimyoursol.com" rel="noopener nofollow">claimyoursol.com</a>,{' '}
            <a href="https://solwipe.com" rel="noopener nofollow">solwipe.com</a>{' '}and our own{' '}
            <a href="/faq">FAQ</a>. Fees change. If one of these numbers is out of date, tell us
            and we will correct it.
          </p>
        </div>

        {/* CTA terug naar de checker (zelfde patroon als de guide-artikelen) */}
        <aside
          style={{
            marginTop: '48px', padding: '22px 24px', borderRadius: '16px',
            background: 'linear-gradient(135deg, rgba(20,241,149,0.07), rgba(153,69,255,0.07))',
            border: '1px solid rgba(255,255,255,0.1)',
            display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '16px',
          }}
        >
          <div>
            <p style={{ fontFamily: 'General Sans, sans-serif', fontWeight: 600, fontSize: '1rem', color: '#fff', margin: '0 0 3px' }}>
              See what your wallet holds first
            </p>
            <p style={{ fontFamily: 'General Sans, sans-serif', fontSize: '0.85rem', color: 'rgba(255,255,255,0.5)', margin: 0 }}>
              Paste any address on solanasweeper.com. No connection needed.
            </p>
          </div>
          <a
            href="/"
            style={{
              flexShrink: 0,
              fontFamily: 'General Sans, sans-serif', fontWeight: 600, fontSize: '0.9rem',
              color: '#05140d', background: 'linear-gradient(135deg, #14F195 0%, #9945FF 150%)',
              padding: '11px 20px', borderRadius: '12px', textDecoration: 'none',
            }}
          >
            Check a wallet
          </a>
        </aside>
      </article>
    </InnerLayout>
  );
}
