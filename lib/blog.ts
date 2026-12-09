/**
 * Blog-registry — één bron van waarheid voor /blog (pagina-metadata + sitemap).
 * Nieuw artikel = een entry hier + een map onder app/blog/<slug>/.
 */
export const SITE_URL = 'https://solanasweeper.com';

export type BlogArticle = {
  slug: string;
  title: string; // <title> + OG/Twitter + JSON-LD headline
  description: string; // meta description
  datePublished: string; // YYYY-MM-DD
  readingTime: string;
};

// Nieuwste eerst: /blog rendert deze volgorde ongewijzigd.
export const BLOG_ARTICLES: BlogArticle[] = [
  {
    slug: 'solana-rent-step-3-old-accounts-worth-more',
    title: 'Solana rent step 3: why your old empty accounts are worth more than new ones',
    description:
      'Step 3 of SIMD-0437 roughly halves rent for new Solana accounts. Accounts opened before September keep their full 0.00204 SOL deposit, and closing one still returns all of it.',
    datePublished: '2026-12-09',
    readingTime: '4 min read',
  },
  {
    slug: 'why-rent-scanners-show-different-numbers',
    title: 'Why two rent scanners give you different numbers for the same wallet',
    description:
      'Run two rent tools on one wallet and the totals rarely match. Dust, frozen accounts, Token-2022 coverage, metadata and gross-versus-net all move the number, and usually neither tool is wrong.',
    datePublished: '2026-09-19',
    readingTime: '4 min read',
  },
  {
    slug: 'solana-rent-reduction-live-what-it-means',
    title: 'Solana just cut rent by 9%. Here is what that actually means for your wallet.',
    description:
      'The first rent cut is live: 9% lower, four steps to go. Empty accounts still return the full deposit — accounts that hold tokens now sit on a surplus that has to be withdrawn.',
    datePublished: '2026-09-07',
    readingTime: '3 min read',
  },
  {
    slug: 'insufficient-funds-for-rent-solana',
    title: 'Insufficient funds for rent on Solana: what it means and how to fix it',
    description:
      "Seeing 'insufficient funds for rent' or 'InsufficientFundsForRent' in Phantom, Solflare or Jupiter? Here's what Solana rent is, why the error appears even when you have SOL, and three ways to fix it in under a minute.",
    datePublished: '2026-09-07',
    readingTime: '3 min read',
  },
  {
    slug: 'every-solana-token-costs-0002-sol',
    title: 'Why every Solana token you ever held costs you 0.002 SOL',
    description:
      'Each token you receive on Solana quietly locks 0.002 SOL in a token account — and it stays locked after you sell. Here\'s how the math adds up, how to see your number, and how to get it back.',
    datePublished: '2026-09-07',
    readingTime: '3 min read',
  },
  {
    slug: 'agave-4-2-rent-reduction-reclaimable-sol',
    title:
      'Agave 4.2 Rent Reduction: What It Actually Means for the SOL Locked in Your Token Accounts',
    description:
      "Solana is cutting rent by up to 10x. Your existing token accounts are not affected — here's the math, the activation schedule, and what actually changes.",
    datePublished: '2026-07-31',
    readingTime: '4 min read',
  },
];

export const getBlog = (slug: string) => BLOG_ARTICLES.find((a) => a.slug === slug);
