import type { Metadata } from 'next';
import InnerLayout from '@/components/InnerLayout';
import { getBlog, SITE_URL } from '@/lib/blog';
import { BlogPostSchema } from '@/components/StructuredData';

const article = getBlog('how-many-empty-token-accounts-solana-wallet')!;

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

export default function BlogEmptyAccountsData() {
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
            How Many Empty Token Accounts Does a Solana Wallet Have? 36 Wallets Checked On-Chain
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
            <time dateTime="2027-01-01">Updated January 1, 2027</time>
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
            Most articles about reclaiming Solana rent say a typical wallet has &quot;dozens&quot; of
            empty token accounts. We wanted a number anyone can check, so we read it straight from
            the chain: on <strong>January 1, 2027</strong> we took the wallets that had just signed
            a transaction involving BONK, WIF or JUP, 36 different addresses, and counted their
            token accounts with a zero balance.
          </p>

          <h2>How we counted</h2>
          <ul>
            <li>12 recent signers per token, skipping any address we had already counted.</li>
            <li>Both token programs: classic SPL Token and Token-2022.</li>
            <li>An account counts as empty when its token balance is exactly zero.</li>
            <li>The SOL figure is the rent those empty accounts actually hold, read per account.</li>
          </ul>

          <h2>The numbers</h2>
          <ul>
            <li><strong>30 of the 36 wallets</strong> had at least one empty token account.</li>
            <li><strong>Median: 8.5 empty accounts</strong> per wallet.</li>
            <li><strong>Median rent locked in them: about 0.015 SOL</strong> per wallet.</li>
            <li><strong>Largest: 3,382 empty accounts</strong>, holding about 2.6 SOL.</li>
          </ul>
          <p>
            The average is far above the median because a few very active addresses, most likely
            bots, have hundreds or thousands of accounts. The median is the better picture of a
            normal wallet. Here is the spread:
          </p>
          <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Empty accounts per wallet</th><th>Wallets</th><th>Share</th></tr>
            </thead>
            <tbody>
              <tr><td>None</td><td>6</td><td>17%</td></tr>
              <tr><td>1 to 4</td><td>4</td><td>11%</td></tr>
              <tr><td>5 to 9</td><td>9</td><td>25%</td></tr>
              <tr><td>10 to 19</td><td>7</td><td>19%</td></tr>
              <tr><td>20 to 49</td><td>3</td><td>8%</td></tr>
              <tr><td>50 to 99</td><td>2</td><td>6%</td></tr>
              <tr><td>100 or more</td><td>5</td><td>14%</td></tr>
            </tbody>
          </table>
          </div>
          <p>
            So more than four in five wallets had something to close, and about a quarter had
            twenty or more.
          </p>

          <h2>What that is worth in SOL</h2>
          <p>
            A standard token account opened before the 2026 rent cuts holds{' '}
            <strong>0.00203928 SOL</strong>, and closing it returns all of it. Accounts opened after
            the cuts hold less, which is{' '}
            <a href="/blog/solana-rent-step-4-new-accounts-0-00039-sol">explained here</a>. In this
            sample the empty accounts held a mix of both, which is why the median wallet&apos;s 8.5
            accounts came to about 0.015 SOL rather than 0.017 SOL.
          </p>
          <p>
            Not life-changing for the median wallet. For anyone who traded memecoins for a few
            months it adds up quickly, and it is SOL that is simply sitting there.
          </p>

          <h2>What this data does not tell you</h2>
          <p>
            Be careful with it. Thirty-six wallets is a small sample, taken on one day. They are
            wallets that were trading at that moment, so they lean towards active traders and bots;
            a wallet someone stopped using a year ago may have fewer accounts, or far more if nobody
            ever cleaned it. One address is also not one person: some people use many wallets. We do
            not publish which addresses we looked at.
          </p>

          <h2>Find your own number</h2>
          <p>
            You do not need a median when you can look at your own wallet. Paste the address into the{' '}
            <a href="/">checker</a> and it lists every empty account and the SOL inside it, without
            connecting anything. If your accounts still hold tokens worth almost nothing,{' '}
            <a href="/guide/burn-or-swap-dust">burn or swap</a> explains what to do with them first,
            and <a href="/guide/is-it-safe">is it safe</a> covers what closing an account does and
            does not do.
          </p>

          <h2>The short version</h2>
          <ul>
            <li>30 of 36 active wallets had empty token accounts left open.</li>
            <li>Median: 8.5 empty accounts, about 0.015 SOL of rent.</li>
            <li>A few bot-like wallets had hundreds or thousands.</li>
            <li>Each pre-2026 account returns up to 0.00203928 SOL when closed.</li>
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
