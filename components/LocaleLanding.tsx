import InnerLayout from '@/components/InnerLayout';
import WalletScan from '@/components/WalletScan';
import ConnectWalletButton from '@/components/ConnectWalletButton';
import OpenInWalletButtons from '@/components/OpenInWalletButtons';
import WalletPreview from '@/components/WalletPreview';
import type { LocaleCopy } from '@/lib/locales';
import { PREVIEW_UI_EN } from '@/lib/previewUi';

/** Gelokaliseerde landingspagina: hero + checker + sweep-kaart + korte FAQ in de eigen taal. */
export default function LocaleLanding({ c }: { c: LocaleCopy }) {
  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    inLanguage: c.lang,
    mainEntity: c.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
  return (
    <InnerLayout>
      <section lang={c.lang} style={{ maxWidth: 760, margin: '0 auto', padding: '110px 20px 80px', color: '#fff' }}>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
        <div style={{ display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/sol-e.png" alt="SOL-E" width={120} height={123} />
          <div style={{ flex: 1, minWidth: 260 }}>
            <h1 style={{ fontFamily: 'General Sans, sans-serif', fontSize: '2rem', lineHeight: 1.2, margin: '0 0 10px' }}>{c.h1}</h1>
            <p style={{ color: 'rgba(255,255,255,0.72)', lineHeight: 1.6, margin: 0 }}>{c.sub}</p>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', margin: '28px 0 8px' }}>
          {/* Checker eerst (zoals op de homepage): op mobiel stond hij anders onder de vouwlijn. */}
          <p style={{ color: '#14F195', fontWeight: 600, margin: '0 0 4px', textAlign: 'center' }}>{c.checkerHint}</p>
          <WalletPreview ui={{ ...PREVIEW_UI_EN, ...c.ui }} fallbackAction={`/${c.slug}`} />
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: 24 }}>
            <OpenInWalletButtons />
            <ConnectWalletButton />
            <WalletScan />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14, marginTop: 28 }}>
          {c.points.map((pt) => (
            <div key={pt.h} style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, padding: 16 }}>
              <h2 style={{ fontSize: '1.05rem', margin: '0 0 6px', color: '#14F195' }}>{pt.h}</h2>
              <p style={{ fontSize: '0.9rem', lineHeight: 1.55, color: 'rgba(255,255,255,0.72)', margin: 0 }}>{pt.p}</p>
            </div>
          ))}
        </div>

        <p style={{ marginTop: 24, fontSize: '0.88rem', color: 'rgba(255,255,255,0.6)', lineHeight: 1.6 }}>{c.safety}</p>

        <section style={{ marginTop: 32 }}>
          {c.faq.map((f) => (
            <div key={f.q} style={{ marginBottom: 18 }}>
              <h3 style={{ fontSize: '1.05rem', margin: '0 0 4px' }}>{f.q}</h3>
              <p style={{ fontSize: '0.92rem', color: 'rgba(255,255,255,0.7)', lineHeight: 1.6, margin: 0 }}>{f.a}</p>
            </div>
          ))}
        </section>
      </section>
    </InnerLayout>
  );
}
