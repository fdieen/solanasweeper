import type { Metadata } from 'next';
import LocaleLanding from '@/components/LocaleLanding';
import { getLocale, LOCALES } from '@/lib/locales';

const c = getLocale('ko')!;

export const metadata: Metadata = {
  title: { absolute: c.title },
  description: c.description,
  alternates: {
    canonical: '/ko',
    languages: Object.fromEntries([['en', '/'], ['x-default', '/'], ...LOCALES.map((l) => [l.lang, `/${l.slug}`])]),
  },
  openGraph: { images: ['/og.png'], title: c.title, description: c.description, url: '/ko', locale: c.lang.replace('-', '_') },
};

export default function Page() {
  return <LocaleLanding c={c} />;
}
