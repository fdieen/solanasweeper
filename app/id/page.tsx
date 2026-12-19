import type { Metadata } from 'next';
import LocaleLanding from '@/components/LocaleLanding';
import { getLocale, LOCALES } from '@/lib/locales';

const c = getLocale('id')!;

export const metadata: Metadata = {
  title: { absolute: c.title },
  description: c.description,
  alternates: {
    canonical: '/id',
    languages: Object.fromEntries([['en', '/'], ['x-default', '/'], ...LOCALES.map((l) => [l.lang, `/${l.slug}`])]),
  },
  openGraph: { images: ['/og.png'], title: c.title, description: c.description, url: '/id', locale: c.lang.replace('-', '_') },
};

export default function Page() {
  return <LocaleLanding c={c} />;
}
