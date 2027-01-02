import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import InnerLayout from '@/components/InnerLayout';
import YouTubeFacade from '@/components/YouTubeFacade';
import { VIDEOS } from '@/lib/videos';

// Alleen de video's uit lib/videos.ts; elk ander id is een 404.
export const dynamicParams = false;
export function generateStaticParams() {
  return VIDEOS.map((v) => ({ id: v.id }));
}

type Props = { params: Promise<{ id: string }> };
const SITE = 'https://solanasweeper.com';
const watchUrl = (id: string, short: boolean) =>
  short ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}`;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const v = VIDEOS.find((x) => x.id === id);
  if (!v) return {};
  const image = `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`;
  return {
    title: `${v.title} (video)`,
    description: v.summary,
    alternates: { canonical: `/videos/${v.id}` },
    openGraph: { title: v.title, description: v.summary, url: `/videos/${v.id}`, type: 'video.other', images: [{ url: image, width: 480, height: 360, alt: v.title }] },
    twitter: { card: 'summary_large_image', title: v.title, description: v.summary, images: [image] },
  };
}

export default async function VideoPage({ params }: Props) {
  const { id } = await params;
  const v = VIDEOS.find((x) => x.id === id);
  if (!v) notFound();
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: v.title,
    description: v.summary,
    uploadDate: `${v.date}T18:00:00+01:00`,
    thumbnailUrl: `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`,
    embedUrl: `https://www.youtube.com/embed/${v.id}`,
    contentUrl: watchUrl(v.id, v.short),
    url: `${SITE}/videos/${v.id}`,
    publisher: { '@type': 'Organization', name: 'SolanaSweeper', url: SITE },
  };
  const more = VIDEOS.filter((x) => x.id !== v.id).slice(0, 4);
  return (
    <InnerLayout>
      <section style={{ maxWidth: 900, margin: '0 auto', padding: '110px 20px 80px', color: '#fff' }}>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
        <p style={{ margin: '0 0 10px', fontSize: '0.85rem' }}>
          <Link href="/videos" style={{ color: '#14F195' }}>← All videos</Link>
        </p>
        <h1 style={{ fontFamily: 'General Sans, sans-serif', fontSize: '1.8rem', margin: '0 0 18px', lineHeight: 1.25 }}>{v.title}</h1>
        <YouTubeFacade id={v.id} title={v.title} short={v.short} />
        <p style={{ color: 'rgba(255,255,255,0.75)', lineHeight: 1.65, margin: '20px 0 8px' }}>{v.summary}</p>
        <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.82rem', margin: '0 0 24px' }}>
          Published {new Date(`${v.date}T12:00:00Z`).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })} ·{' '}
          <a href={watchUrl(v.id, v.short)} target="_blank" rel="noopener" style={{ color: '#14F195' }}>Watch on YouTube</a>
        </p>
        <div style={{ padding: '16px 18px', borderRadius: 12, border: '1px solid rgba(20,241,149,0.35)', background: 'rgba(20,241,149,0.06)', margin: '0 0 36px' }}>
          <p style={{ margin: '0 0 8px', fontWeight: 600 }}>See how much SOL is locked in your wallet</p>
          <p style={{ margin: '0 0 12px', color: 'rgba(255,255,255,0.7)', fontSize: '0.9rem' }}>Paste your address. No wallet connection needed for the check.</p>
          <Link href="/" style={{ display: 'inline-block', background: '#14F195', color: '#0b0b12', fontWeight: 700, padding: '10px 18px', borderRadius: 10, textDecoration: 'none' }}>Check my wallet</Link>
        </div>
        <h2 style={{ fontSize: '1.15rem', margin: '0 0 12px' }}>More videos</h2>
        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8 }}>
          {more.map((m) => (
            <li key={m.id}><Link href={`/videos/${m.id}`} style={{ color: 'rgba(255,255,255,0.85)' }}>{m.title}</Link></li>
          ))}
        </ul>
      </section>
    </InnerLayout>
  );
}
