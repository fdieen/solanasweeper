import type { Metadata } from 'next';
import InnerLayout from '@/components/InnerLayout';
import { getBlog, SITE_URL } from '@/lib/blog';
import { BlogPostSchema } from '@/components/StructuredData';

const article = getBlog('reclaim-sol-pepeboost-wallet')!;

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

export default function BlogPepeBoostWallet() {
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
            How to Reclaim SOL From Your Old PepeBoost Wallet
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
            <time dateTime={article.datePublished}>January 1, 2027</time>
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
            PepeBoost is a Telegram trading bot for Solana, used mostly for pump.fun and Raydium
            memecoins. When you let it generate a wallet, that wallet is a normal Solana wallet and
            the bot shows you its private key. Every token you bought with it opened a token
            account, and every token account locked a small SOL deposit called rent. Selling the
            token does not close the account, so the deposit stays behind.
          </p>

          <h2>Do PepeBoost wallets really leave empty accounts?</h2>
          <p>
            We checked before writing this. On January 1, 2027 we took five public wallets that had
            just traded through PepeBoost (their transactions paid a fee to one of the PepeBoost fee
            wallets that DefiLlama tracks) and read their token accounts straight from the chain.
            All five had empty token accounts left open: between 4 and 72 per wallet, holding
            roughly 0.003 to 0.055 SOL in rent. Those are active wallets. A wallet you stopped using
            months ago usually has more, because nothing ever closed the accounts from the trades
            you made back then.
          </p>
          <p>
            How much each account holds depends on when it was opened. Accounts from before the
            2026 rent cuts hold up to <strong>0.00204 SOL</strong> each, newer ones less, as{' '}
            <a href="/blog/solana-rent-step-4-new-accounts-0-00039-sol">this article</a> explains.
            Closing an empty account returns all of it.
          </p>

          <h2>Step 1: check the wallet with only its address</h2>
          <p>
            You do not need to import anything to see what is there. Copy your PepeBoost wallet
            address (the public address, not the private key) and paste it into the{' '}
            <a href="/">checker</a>. It lists the empty accounts, the surplus rent in accounts you
            keep and the dust tokens you could sell, with the SOL you would get back after fees.
            Nothing is signed and nothing moves. If it says the wallet is already clean, you can
            stop here.
          </p>

          <h2>Step 2: import the wallet into Phantom or Solflare</h2>
          <p>
            To close accounts, the wallet has to sign. That means importing the PepeBoost private
            key into a wallet app you control: Phantom and Solflare both have an option to import a
            private key when you add a wallet. If you saved the key when PepeBoost generated the
            wallet, use that. If you did not, look in the bot&apos;s wallet menu in Telegram; we
            have not checked whether every version of the bot shows the key again later.
          </p>
          <div className="note">
            <p>
              <strong>Never paste a private key into a website</strong>, including this one. A
              private key belongs only in your own wallet app. SolanaSweeper never asks for it: you
              connect the wallet and approve each transaction in Phantom or Solflare.
            </p>
          </div>
          <p>
            Once the key is imported, the wallet app holds the same address as the bot. You can keep
            using the bot afterwards; importing does not change anything in PepeBoost.
          </p>

          <h2>Step 3: sweep it</h2>
          <p>
            Open <a href="/">solanasweeper.com</a> in the wallet app&apos;s browser (or on desktop
            with the extension) and connect the imported wallet.
          </p>
          <ul>
            <li>
              <strong>Fun Mode</strong> closes the empty accounts and withdraws surplus rent from
              accounts you keep. Your tokens stay where they are. The fee is 10% of the SOL
              reclaimed.
            </li>
            <li>
              <strong>Pro Mode</strong> also sells dust tokens through Jupiter and closes those
              accounts in the same transaction. The swap fee is 2.55%.
            </li>
          </ul>
          <p>
            You see every account before you approve, and you sign every transaction in your own
            wallet. If a token cannot be sold or closed, it is listed with the reason and the rest
            of the sweep still goes through. Old memecoins that are worth nothing are a separate
            decision: <a href="/guide/burn-or-swap-dust">burn or swap</a> explains the options.
          </p>

          <h2>Questions people ask</h2>
          <h3>Is this a PepeBoost feature?</h3>
          <p>
            No. SolanaSweeper is not affiliated with PepeBoost. It works with any Solana wallet you
            can import, and a PepeBoost-generated wallet is one of them.
          </p>
          <h3>What about bots that keep the key themselves?</h3>
          <p>
            Some bots are custodial and never give you the private key. Then you cannot sign with
            your own wallet app, so no outside tool can close those accounts for you. The bot itself
            would have to do it.
          </p>
          <h3>Will closing accounts hurt the bot?</h3>
          <p>
            No. An empty account has no tokens in it. If you buy the same token again later, a new
            account is opened automatically. See <a href="/guide/is-it-safe">is it safe</a> for the
            details.
          </p>

          <h2>The short version</h2>
          <ul>
            <li>PepeBoost-generated wallets leave empty token accounts behind after trades.</li>
            <li>Check the address first on the <a href="/">checker</a>; no connection needed.</li>
            <li>Import the private key into Phantom or Solflare, never into a website.</li>
            <li>Connect and sweep: Fun Mode for empty accounts, Pro Mode to sell dust too.</li>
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
