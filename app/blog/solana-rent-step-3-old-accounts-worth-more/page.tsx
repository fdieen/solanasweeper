import type { Metadata } from 'next';
import InnerLayout from '@/components/InnerLayout';
import { getBlog, SITE_URL } from '@/lib/blog';
import { BlogPostSchema } from '@/components/StructuredData';

const article = getBlog('solana-rent-step-3-old-accounts-worth-more')!;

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

export default function BlogRentStep3OldAccounts() {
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
            Solana rent step 3: why your old empty accounts are worth more than new ones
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
            <time dateTime={article.datePublished}>December 9, 2026</time>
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
            Solana is halfway through cutting rent by 90%, and the next step is close. Anza&apos;s
            first monthly Activation Update, published on 30 November, lists step 3 of SIMD-0437
            among the feature gates it expects to switch on mainnet before the next update. As of
            early December the gate is live on testnet and devnet and still pending on mainnet.
          </p>
          <p>
            Most coverage frames this as cheaper accounts for everyone. That is true for new
            accounts. For the empty ones already sitting in your wallet it means something else:
            they are now the most valuable token accounts on the network, and the gap keeps growing.
          </p>

          <h2>Where the rent schedule stands</h2>
          <p>
            Rent is <code>(128 + data size) × lamports per byte</code>. A standard SPL token
            account is 165 bytes, so 293 bytes in total. Here is what that account costs to open at
            each step:
          </p>
          <ul>
            <li><strong>Original, 6,960 lamports/byte:</strong> 0.00203928 SOL</li>
            <li><strong>Step 1, 6,333 (live since 3 September):</strong> about 0.00186 SOL</li>
            <li><strong>Step 2, 5,080 (live since 11 September):</strong> about 0.00149 SOL</li>
            <li><strong>Step 3, 2,575 (expected next):</strong> about 0.00075 SOL</li>
            <li><strong>Step 4, 1,322 (gate ships in Agave v4.5):</strong> about 0.00039 SOL</li>
            <li><strong>Step 5, 696:</strong> about 0.0002 SOL</li>
          </ul>
          <p>
            Each step is its own feature gate and is only activated after a risk review, so none of
            the remaining dates are promises. Step 3 alone roughly halves the deposit for a new
            account.
          </p>

          <h2>Your old accounts keep their old deposit</h2>
          <p>
            The lower rate applies to accounts opened after each activation. An account opened
            before September still holds the full 0.00203928 SOL it locked on day one, and closing
            it returns every lamport in it, not the new, lower minimum.
          </p>
          <p>
            So after step 3 an empty account from 2024 returns almost three times what an account
            opened today would. After step 5 it is ten times. The rent cut does not shrink what you
            can reclaim from the accounts you already have. It only makes new ones cheaper.
          </p>

          <h2>What this means for a cleanup</h2>
          <p>
            Nothing about the old accounts decays, so there is no deadline. But two practical
            things change.
          </p>
          <p>
            First, rent scanners that multiply your account count by one hardcoded number will drift
            further from reality with every step. A wallet that mixes 2023 accounts with ones opened
            last week holds different amounts per account, and only a tool that reads the actual
            lamports gets the total right. We covered this in{' '}
            <a href="/blog/why-rent-scanners-show-different-numbers">why rent scanners disagree</a>.
          </p>
          <p>
            Second, new token accounts you open from now on lock up much less SOL, so the pile that
            builds up after a cleanup grows more slowly. A cleanup now recovers the expensive, old
            deposits. The ones that replace them are cheap.
          </p>

          <h2>What about accounts that still hold tokens?</h2>
          <p>
            An old account that still holds a token is now over-funded: it carries more than the new
            minimum. That surplus is real, but it does not come back by closing, because a token
            account with a balance cannot be closed. It needs a separate withdraw step, which
            SolanaSweeper does not support yet. Empty accounts are the clean case: close them and
            the full original deposit returns.
          </p>

          <h2>A note for developers</h2>
          <p>
            Anza&apos;s update is blunt about one thing: do not hardcode rent. Read it from the Rent
            sysvar or <code>getMinimumBalanceForRentExemption</code>, because every step makes a
            hardcoded value wrong. SDK default values are being updated after each activation too.
          </p>

          <h2>The short version</h2>
          <ul>
            <li>Step 3 is expected on mainnet soon and roughly halves rent for new accounts.</li>
            <li>Accounts opened before September still hold about 0.00204 SOL each.</li>
            <li>Closing an empty account returns everything in it, old rate included.</li>
            <li>Accounts with a token balance hold a surplus that closing cannot reach.</li>
            <li>Totals based on a single hardcoded rent number get less accurate every step.</li>
          </ul>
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
