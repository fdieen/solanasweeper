import type { Metadata } from 'next';
import InnerLayout from '@/components/InnerLayout';
import { getBlog, SITE_URL } from '@/lib/blog';
import { BlogPostSchema } from '@/components/StructuredData';

const article = getBlog('solana-rent-step-three-old-accounts')!;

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

// Externe referentie-link: nieuw tabblad + veilige rel (zoals in de Agave-post).
function Ref({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

export default function BlogRentStepThree() {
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
            Solana rent just dropped 63%. Your old token accounts are now worth the most.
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

        {/* Body: guide-prose typografie, blog-prose voegt tabel + codeblok toe */}
        <div className="guide-prose blog-prose">
          <p>
            Step three of Solana&rsquo;s{' '}
            <a href="/blog/solana-rent-reduction-live-what-it-means">rent reduction</a> went live
            on December 9, 2026. A new token account now locks about 0.00075 SOL instead of 0.00204.
            Your existing accounts were not touched: an empty account you opened before the cuts
            still holds up to 0.00204 SOL, and closing it returns all of it.
          </p>

          <h2>What changed on December 9</h2>
          <p>
            Anza activated step three of SIMD-0437 at epoch 1110. Rent is now 2,575 lamports per
            byte, down from 5,080 after step two and 6,960 at genesis. That is the biggest single cut
            in the five-step plan.
          </p>
          <p>For the accounts most people own, that means:</p>
          <table>
            <thead>
              <tr>
                <th>Account</th>
                <th>Rent before the cuts</th>
                <th>Rent now (step three)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Standard token account (165 bytes)</td>
                <td>0.00204 SOL</td>
                <td>0.00075 SOL</td>
              </tr>
              <tr>
                <td>Your wallet itself (0 bytes)</td>
                <td>0.00089 SOL</td>
                <td>0.00033 SOL</td>
              </tr>
            </tbody>
          </table>
          <p>
            Every account on Solana also carries 128 bytes of overhead, which is why a 165-byte
            token account is billed for 293 bytes.
          </p>

          <h2>Why your old accounts are now the valuable ones</h2>
          <p>
            <a href="/guide/what-is-rent-on-solana">Rent</a> is a deposit, locked when the account is
            created. The network never went back and changed existing balances. So what an account
            holds depends on when it was opened:
          </p>
          <table>
            <thead>
              <tr>
                <th>Token account opened</th>
                <th>SOL locked inside</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Before step one (September 3, 2026)</td>
                <td>about 0.00204</td>
              </tr>
              <tr>
                <td>After step one</td>
                <td>about 0.00186</td>
              </tr>
              <tr>
                <td>After step two</td>
                <td>about 0.00149</td>
              </tr>
              <tr>
                <td>After step three (December 9, 2026)</td>
                <td>about 0.00075</td>
              </tr>
            </tbody>
          </table>
          <p>
            Closing an empty token account returns everything inside it, not the current minimum.
            An account from your 2021 memecoin run returns about 0.00204 SOL. The same account
            opened today would return about 0.00075.
          </p>
          <p>
            That is the short version of this cut: new accounts get cheaper, and the accounts you
            already have become the ones worth cleaning up.
          </p>

          <h2>What about accounts that still hold tokens?</h2>
          <p>
            Those also hold more than they now need, but that surplus does not move by itself. It
            can only be taken out with an explicit withdraw instruction (
            <code>WithdrawExcessLamports</code> in the SPL Token program). Most wallets do not offer
            it yet, and SolanaSweeper does not support it yet either. Empty accounts are a different
            story: <a href="/guide/how-to-reclaim-your-sol">closing them</a> already returns 100% of
            the deposit.
          </p>

          <h2>What comes next</h2>
          <p>
            Two steps are left. Step four lowers rent to 1,322 lamports per byte, and step five to
            696. After step five a new token account will lock about 0.0002 SOL. Each step has its
            own feature gate and no dates are fixed, so expect them when the network is ready, not
            on a calendar.
          </p>
          <p>
            Every step makes the same point stronger: the older the account, the larger its deposit
            compared with today&rsquo;s rules.
          </p>

          <h2>Short version</h2>
          <ul>
            <li>Rent is down 63% from where it started. A new token account locks about 0.00075 SOL.</li>
            <li>Empty accounts you already own still hold their original deposit, up to 0.00204 SOL each.</li>
            <li>Closing them returns all of it. Nothing about that changed.</li>
            <li>
              Accounts that still hold tokens carry a surplus that needs a separate withdraw. We do
              not support that yet.
            </li>
          </ul>
          <p>
            <a href="/">Check your address</a> on solanasweeper.com. No wallet connection needed for
            the check.
          </p>

          <h2>Sources</h2>
          <ul>
            <li>
              <Ref href="https://x.com/anza_xyz/status/2130751837749891294">
                Anza: rent reduction step three live on mainnet (December 9, 2026)
              </Ref>
            </li>
            <li>
              <Ref href="https://github.com/solana-foundation/solana-improvement-documents/blob/main/proposals/0437-incremental-rent-reduction.md">
                SIMD-0437: Incremental Reduction of <code>lamports_per_byte</code> to 696
              </Ref>
            </li>
            <li>
              Current minimums checked on mainnet with <code>getMinimumBalanceForRentExemption</code>:
              754,475 lamports for 165 bytes, 329,600 lamports for 0 bytes (December 9, 2026)
            </li>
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
