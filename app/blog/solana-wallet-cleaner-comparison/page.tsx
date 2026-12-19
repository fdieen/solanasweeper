import type { Metadata } from 'next';
import InnerLayout from '@/components/InnerLayout';
import { getBlog, SITE_URL } from '@/lib/blog';
import { BlogPostSchema } from '@/components/StructuredData';

const article = getBlog('solana-wallet-cleaner-comparison')!;

export const metadata: Metadata = {
  title: article.title,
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
            SolanaSweeper vs Sol Incinerator vs Unclaimed SOL vs SolWipe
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
            One thing first: we are one of the four tools in this comparison. Most comparisons of
            Solana wallet cleaners are written by one of the tools, ours included, so treat this
            as a starting point and check the numbers yourself. Everything below comes from each
            tool&apos;s own website, read on December 19, 2026. Where a site does not say
            something, we write &quot;not stated&quot; instead of guessing.
          </p>

          <h2>The short version</h2>
          <p>
            All four close empty token accounts and return the rent deposit. They differ in three
            places: how the fee is calculated, what happens to dust, and whether you can check a
            wallet before connecting it.
          </p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th></th><th>Fee (as published)</th><th>Check without connecting</th><th>Dust</th><th>Token-2022</th></tr>
              </thead>
              <tbody>
                <tr><td>SolanaSweeper</td><td>10% of SOL returned, incl. dust sold</td><td>Yes, paste any address</td><td>Swapped to SOL via Jupiter (Pro Mode)</td><td>Yes</td></tr>
                <tr><td>Sol Incinerator</td><td>~0.00004 SOL per account (~2%)</td><td>Not stated</td><td>Burned in Pro Mode, if you choose</td><td>Yes</td></tr>
                <tr><td>Unclaimed SOL</td><td>Greater of 2% or rent above 0.002 SOL</td><td>Yes, free preview by address</td><td>Burned before close</td><td>Yes</td></tr>
                <tr><td>SolWipe</td><td>&quot;A small service fee&quot;, amount not stated</td><td>No, connect to scan</td><td>Not stated</td><td>Not stated</td></tr>
              </tbody>
            </table>
          </div>
          <p>
            Sol Incinerator also covers things the others do not mention: compressed NFTs,
            editions, domains and LP positions. If that is what you need cleaned, it is the
            broadest of the four.
          </p>

          <h2>Why our fee is 10% and theirs is 2%</h2>
          <p>
            Because it is a percentage of a different number. A tool that burns your dust takes
            its cut of the rent only, up to 0.00204 SOL per account opened before September 2026.
            The dust itself is destroyed and returns nothing. Pro Mode sells the dust through
            Jupiter first, so our 10% is taken from the rent plus whatever the dust sold for.
          </p>
          <p>
            Whether that is a better deal depends entirely on your dust. Take a wallet with 100
            empty accounts opened before September 2026, holding 0.2039 SOL in rent:
          </p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Your wallet</th><th>2% tool, dust burned</th><th>SolanaSweeper, 10%</th></tr>
              </thead>
              <tbody>
                <tr><td>Rent only, dust worthless</td><td>you keep 0.1999 SOL</td><td>you keep 0.1835 SOL</td></tr>
                <tr><td>Rent + dust that sells for 0.03 SOL</td><td>you keep 0.1999 SOL</td><td>you keep 0.2105 SOL</td></tr>
              </tbody>
            </table>
          </div>
          <p>
            The break-even point is dust worth about 9% of your rent, roughly 0.018 SOL for those
            100 accounts, before price impact. Below that, a 2% tool leaves you more. Above it,
            selling the dust leaves you more. Thin pools can eat part of a small swap, which{' '}
            <a href="/guide/burn-or-swap-dust">Burn or swap</a>{' '}covers in detail.
          </p>
          <p>
            If your dust is worthless and you are comfortable in a terminal,{' '}
            <code>spl-token close --gc</code> in the Solana CLI closes empty accounts for free.
            Every tool on this list, us included, is selling batching, checks and a screen, not
            a capability you lack.
          </p>

          <h2>Checking before you connect</h2>
          <p>
            Connecting a wallet to a site you have never used is the riskiest step in this whole
            process, and fake &quot;SOL claimer&quot; sites exist precisely to exploit it. Two of
            the four let you skip it while you look: paste a public address into SolanaSweeper or
            Unclaimed SOL and you see what is reclaimable using public on-chain data only. A
            public address cannot be used to move funds.
          </p>
          <p>
            Sol Incinerator&apos;s site describes its scan as happening after you connect, and
            SolWipe asks you to connect to check for SOL.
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
            <li><strong>Many empty accounts, worthless dust:</strong> a 2% tool or the free CLI leaves you the most SOL.</li>
            <li><strong>Dust with real value:</strong> a tool that sells it instead of burning it, such as SolanaSweeper Pro Mode.</li>
            <li><strong>You want to look before connecting:</strong> SolanaSweeper or Unclaimed SOL.</li>
            <li><strong>Compressed NFTs, domains or LP positions:</strong> Sol Incinerator covers the most asset types.</li>
          </ul>
          <p>
            Run the same address through two checkers and the totals may differ slightly.{' '}
            <a href="/blog/why-rent-scanners-show-different-numbers">This post</a>{' '}explains why,
            and why usually neither is wrong.
          </p>

          <h2>Sources</h2>
          <p>
            Each tool&apos;s own website, read on December 19, 2026:{' '}
            <a href="https://sol-incinerator.com" rel="noopener nofollow">sol-incinerator.com</a>,{' '}
            <a href="https://unclaimedsol.com" rel="noopener nofollow">unclaimedsol.com</a>,{' '}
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
