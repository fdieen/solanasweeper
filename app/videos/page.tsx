import type { Metadata } from 'next';
import InnerLayout from '@/components/InnerLayout';
import { VIDEOS } from '@/lib/videos';

export const metadata: Metadata = {
  title: 'Videos: reclaim SOL from empty token accounts, surplus rent and dust',
  description: 'Short videos from SolanaSweeper and SOL-E on Solana rent, empty token accounts, surplus rent after the rent cut, and turning dust into SOL.',
  alternates: { canonical: '/videos' },
};

const SITE = 'https://solanasweeper.com';

export default function VideosPage() {
  const ld = {
    '@context': 'https://schema.org',
    '@graph': VIDEOS.map((v) => ({
      '@type': 'VideoObject',
      name: v.title,
      description: v.summary,
      uploadDate: `${v.date}T18:00:00+01:00`,
      thumbnailUrl: `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`,
      embedUrl: `https://www.youtube.com/embed/${v.id}`,
      url: v.short ? `https://www.youtube.com/shorts/${v.id}` : `https://www.youtube.com/watch?v=${v.id}`,
      publisher: { '@type': 'Organization', name: 'SolanaSweeper', url: SITE },
    })),
  };
  return (
    <InnerLayout>
      <section style={{ maxWidth: 900, margin: '0 auto', padding: '110px 20px 80px', color: '#fff' }}>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
        <h1 style={{ fontFamily: 'General Sans, sans-serif', fontSize: '2rem', margin: '0 0 8px' }}>Videos</h1>
        <p style={{ color: 'rgba(255,255,255,0.7)', margin: '0 0 28px', lineHeight: 1.6 }}>
          SOL-E explains where the SOL in your wallet is stuck and how to get it back. New videos every week on{' '}
          <a href="https://youtube.com/@SolanaSweeperOfficial" style={{ color: '#14F195' }}>YouTube</a>.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 20 }}>
          {VIDEOS.map((v) => (
            <article key={v.id} style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, overflow: 'hidden' }}>
              <a href={v.short ? `https://www.youtube.com/shorts/${v.id}` : `https://www.youtube.com/watch?v=${v.id}`} target="_blank" rel="noopener">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`} alt={v.title} loading="lazy" style={{ width: '100%', aspectRatio: '16/9', objectFit: 'cover', display: 'block' }} />
              </a>
              <div style={{ padding: 14 }}>
                <h2 style={{ fontSize: '1rem', margin: '0 0 6px', lineHeight: 1.35 }}>{v.title}</h2>
                <p style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.65)', lineHeight: 1.55, margin: 0 }}>{v.summary}</p>
              </div>
            </article>
          ))}
        </div>
      </section>
    </InnerLayout>
  );
}
