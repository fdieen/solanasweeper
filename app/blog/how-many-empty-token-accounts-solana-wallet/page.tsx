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
            How Many Empty Token Accounts Does a Solana Wallet Have? Data From 31 Wallets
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
            <time dateTime={article.datePublished}>December 28, 2026</time>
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
            empty token accounts. We wanted a number we could stand behind, so we looked at our own
            logs: every Fun Mode sweep on SolanaSweeper that confirmed on-chain between{' '}
            <strong>September 6 and December 28, 2026</strong>.
          </p>

          <h2>The data set</h2>
          <ul>
            <li><strong>31 wallets</strong> completed at least one confirmed Fun Mode sweep.</li>
            <li><strong>66 confirmed transactions</strong> between them.</li>
            <li>Counted per wallet: the accounts in every batch that confirmed, added up.</li>
          </ul>
          <p>
            We only log the wallet, the transaction signature and the number of accounts per
            batch. Pro Mode (selling dust through Jupiter) is left out because one large wallet
            would distort everything: it alone pushed more than 2,000 accounts through Pro Mode in
            a single day.
          </p>

          <h2>The numbers</h2>
          <ul>
            <li><strong>Median: 12 accounts</strong> per wallet.</li>
            <li><strong>Average: 26.1 accounts</strong> per wallet.</li>
            <li><strong>Largest: 246 accounts</strong> in one wallet.</li>
          </ul>
          <p>
            The average is more than twice the median, which tells you the shape: most wallets
            have a handful, and a few heavy traders have a lot. Here is the spread:
          </p>
          <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Accounts per wallet</th><th>Wallets</th><th>Share</th></tr>
            </thead>
            <tbody>
              <tr><td>1 to 4</td><td>11</td><td>35%</td></tr>
              <tr><td>5 to 9</td><td>2</td><td>6%</td></tr>
              <tr><td>10 to 19</td><td>8</td><td>26%</td></tr>
              <tr><td>20 to 49</td><td>7</td><td>23%</td></tr>
              <tr><td>50 to 99</td><td>2</td><td>6%</td></tr>
              <tr><td>100 or more</td><td>1</td><td>3%</td></tr>
            </tbody>
          </table>
          </div>
          <p>
            So roughly a third of wallets had fewer than five accounts to clean, and a third had
            twenty or more.
          </p>

          <h2>What that is worth in SOL</h2>
          <p>
            A standard token account opened before the 2026 rent cuts holds{' '}
            <strong>0.00203928 SOL</strong>, and closing it returns all of it. Accounts opened after
            the cuts hold less, which is{' '}
            <a href="/blog/solana-rent-step-4-new-accounts-0-00039-sol">explained here</a>. That makes
            the figures below a ceiling, before fees:
          </p>
          <ul>
            <li>Median wallet, 12 accounts: up to about <strong>0.024 SOL</strong>.</li>
            <li>Average wallet, 26.1 accounts: up to about <strong>0.053 SOL</strong>.</li>
            <li>Largest wallet, 246 accounts: up to about <strong>0.50 SOL</strong>.</li>
          </ul>
          <p>
            Not life-changing for the median wallet. For anyone who traded memecoins for a few
            months it adds up quickly, and it is SOL that is simply sitting there.
          </p>

          <h2>What this data does not tell you</h2>
          <p>
            Be careful with it. Thirty-one wallets is a small sample. The wallets are self-selected:
            people who came to a wallet cleaner probably have more leftover accounts than the
            average Solana user. Some people use several wallets and some sweep in more than one
            session, so a &quot;wallet&quot; here is one address, not one person. And since
            December 19, Fun Mode also withdraws surplus rent from accounts you keep, and those
            accounts are counted in the same batches.
          </p>
          <p>
            We will update these numbers as more sweeps come in.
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
            <li>Median wallet in our data: 12 empty or cleanable token accounts.</li>
            <li>Average: 26.1, pulled up by a few heavy traders.</li>
            <li>A third of wallets had fewer than 5, a third had 20 or more.</li>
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
