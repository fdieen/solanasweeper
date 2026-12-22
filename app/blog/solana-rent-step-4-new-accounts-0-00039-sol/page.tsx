import type { Metadata } from 'next';
import InnerLayout from '@/components/InnerLayout';
import { getBlog, SITE_URL } from '@/lib/blog';
import { BlogPostSchema } from '@/components/StructuredData';

// Vooruitblik, gepubliceerd 18-12-2026 toen stap 4 nog niet actief was (rent(165) = 754,475).
// Op de activeringsdag herschrijven naar de "is live"-versie met datum en epoch.

const article = getBlog('solana-rent-step-4-new-accounts-0-00039-sol')!;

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

export default function BlogRentStep4() {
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
            Solana rent step 4 is next: what it means for the SOL in your old accounts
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
            <time dateTime={article.datePublished}>December 18, 2026</time>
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
          Step 4 of Solana&apos;s rent reduction is the next one in line. Once it activates, a new token
          account will need 387,346 lamports, about 0.00039 SOL, half of today&apos;s 0.00075. The
          accounts already in your wallet will not change: each one keeps the deposit from the day it
          was opened.
        </p>

        <div className="guide-prose blog-prose">
          <h2>What step 4 changes</h2>
          <p>
            SIMD-0437 lowers the rent rate in five steps, from 6,960 lamports per byte to 696.
            Three steps are live; step 3 activated on December 9, 2026, at epoch 1110. Step 4 takes
            the rate from 2,575 to 1,322. A token account is 165 bytes of data plus 128 bytes of
            overhead, so its deposit becomes{' '}
            <code>(128 + 165) × 1,322 = 387,346 lamports</code>.
          </p>
          <p>
            The gate for step 4 ships in Agave v4.5. Like every step, it only activates after a
            review of the previous one, so there is no fixed date yet. We will update this post the
            day it goes live.
          </p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Opened</th><th>Lamports per byte</th><th>Token account</th></tr>
              </thead>
              <tbody>
                <tr><td>Before Sep 3, 2026 (original)</td><td>6,960</td><td>2,039,280 lamports = 0.00204 SOL</td></tr>
                <tr><td>Step 1 (Sep 2026)</td><td>6,333</td><td>1,855,569 = 0.00186 SOL</td></tr>
                <tr><td>Step 2 (epoch 1033)</td><td>5,080</td><td>1,488,440 = 0.00149 SOL</td></tr>
                <tr><td>Step 3 (Dec 9, 2026, epoch 1110)</td><td>2,575</td><td>754,475 = 0.00075 SOL</td></tr>
                <tr><td>Step 4 (next, no date yet)</td><td>1,322</td><td>387,346 = 0.00039 SOL</td></tr>
              </tbody>
            </table>
          </div>

          <h2>What will not change</h2>
          <p>
            Rent is a deposit, not a fee. An account keeps the lamports it was funded with until it
            is closed. The rate cut only changes what new accounts need. An empty account from 2023
            still holds 0.00204 SOL, and after step 4 that is more than five times what a new one
            will need.
          </p>

          <h2>Why old accounts are now the valuable ones</h2>
          <p>
            The older a wallet, the more of its empty accounts were opened at the original rate.
            Those are the accounts worth closing. A wallet with 100 empty accounts from before
            September 2026 holds about 0.2 SOL in deposits.
          </p>

          <h2>What comes next</h2>
          <p>
            Step 5 is the last: 696 lamports per byte, about 0.0002 SOL for a token account. After
            that, new accounts cost a tenth of what they did at the start of 2026.
          </p>

          <h2>Check your own wallet</h2>
          <p>
            Paste any address into <a href="/">the checker</a> to see how much rent your empty
            accounts hold. No wallet connection needed.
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
              See how much SOL you can reclaim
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
