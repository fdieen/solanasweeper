import Link from 'next/link';
import InnerLayout from './InnerLayout';
import { type LandingPage } from '@/lib/landings';
import { GUIDE_ARTICLES } from '@/lib/guide';
import { LandingSchema } from './StructuredData';

const landingBg = `
  radial-gradient(ellipse 70% 45% at 50% 0%, rgba(50,26,95,0.20) 0%, transparent 62%),
  radial-gradient(ellipse 45% 34% at 8% 5%, rgba(153,69,255,0.14) 0%, transparent 55%),
  radial-gradient(ellipse 44% 30% at 94% 8%, rgba(20,241,149,0.08) 0%, transparent 55%)
`;

/**
 * Leeslayout voor de SEO-landingspagina's op de root (/reclaim-solana-rent, …).
 * Zelfde typografie als guide en errors. Het antwoord staat in de lead, de checker-CTA
 * direct daaronder (wie zoekt wil weten hoeveel híj terugkrijgt) en nog eens onderaan.
 * De body levert alleen h2/h3 + p/ul/table; de enige h1 komt hieruit.
 */
function Cta() {
  return (
    <aside
      style={{
        margin: '28px 0 8px', padding: '22px 24px', borderRadius: '16px',
        background: 'linear-gradient(135deg, rgba(20,241,149,0.07), rgba(153,69,255,0.07))',
        border: '1px solid rgba(255,255,255,0.1)',
        display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '16px',
      }}
    >
      <div>
        <p style={{ fontFamily: 'General Sans, sans-serif', fontWeight: 600, fontSize: '1rem', color: '#fff', margin: '0 0 3px' }}>
          See how much SOL your wallet holds
        </p>
        <p style={{ fontFamily: 'General Sans, sans-serif', fontSize: '0.85rem', color: 'rgba(255,255,255,0.6)', margin: 0 }}>
          Paste any address. No wallet connection needed.
        </p>
      </div>
      <Link
        href="/"
        style={{
          flexShrink: 0, minHeight: '44px', display: 'inline-flex', alignItems: 'center',
          fontFamily: 'General Sans, sans-serif', fontWeight: 600, fontSize: '0.9rem',
          color: '#05140d', background: 'linear-gradient(135deg, #14F195 0%, #9945FF 150%)',
          padding: '0 20px', borderRadius: '12px', textDecoration: 'none',
        }}
      >
        Check a wallet
      </Link>
    </aside>
  );
}

export default function LandingArticle({
  page,
  children,
}: {
  page: LandingPage;
  children: React.ReactNode;
}) {
  return (
    <InnerLayout bg={landingBg}>
      <LandingSchema page={page} />

      <article
        style={{
          maxWidth: '70ch',
          fontSize: '1.06rem',
          margin: '0 auto',
          padding: 'clamp(96px, 13vw, 148px) clamp(24px, 6vw, 32px) 72px',
        }}
      >
        <header>
          <h1
            style={{
              fontFamily: 'General Sans, sans-serif', fontWeight: 700,
              fontSize: 'clamp(1.9rem, 4vw, 2.9rem)', letterSpacing: '-0.03em',
              lineHeight: 1.12, color: '#fff', margin: '0 0 14px',
            }}
          >
            {page.h1}
          </h1>
          <p
            style={{
              fontFamily: 'General Sans, sans-serif', fontSize: '0.82rem', fontWeight: 500,
              color: 'rgba(255,255,255,0.55)', margin: '0 0 24px',
              display: 'flex', alignItems: 'center', gap: '10px',
            }}
          >
            <span style={{ color: '#14F195' }}>Answer</span>
            <span style={{ color: 'rgba(255,255,255,0.3)' }}>·</span>
            <span>{page.readingTime}</span>
            <span style={{ color: 'rgba(255,255,255,0.3)' }}>·</span>
            <span>Updated {page.dateModified}</span>
          </p>
        </header>

        <p
          style={{
            fontFamily: 'General Sans, sans-serif', fontSize: '1.2rem', lineHeight: 1.65,
            color: 'rgba(255,255,255,0.86)', margin: 0,
          }}
        >
          {page.excerpt}
        </p>

        <Cta />

        <div className="guide-prose blog-prose" style={{ marginTop: '24px' }}>{children}</div>

        <Cta />

        <nav aria-label="Read more" style={{ marginTop: '44px' }}>
          <h2
            style={{
              fontFamily: 'General Sans, sans-serif', fontSize: '0.78rem', fontWeight: 600,
              letterSpacing: '0.1em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.5)',
              margin: '0 0 14px',
            }}
          >
            From the guide
          </h2>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {GUIDE_ARTICLES.map((g) => (
              <li key={g.slug} style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                <a
                  href={`/guide/${g.slug}`}
                  style={{
                    display: 'block', padding: '13px 4px', minHeight: '44px', boxSizing: 'border-box',
                    textDecoration: 'none', fontFamily: 'General Sans, sans-serif',
                    fontSize: '0.95rem', color: 'rgba(255,255,255,0.75)',
                  }}
                >
                  {g.h1}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </article>
    </InnerLayout>
  );
}
