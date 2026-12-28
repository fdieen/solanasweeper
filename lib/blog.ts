/**
 * Blog-registry — één bron van waarheid voor /blog (pagina-metadata + sitemap).
 * Nieuw artikel = een entry hier + een map onder app/blog/<slug>/.
 */
export const SITE_URL = 'https://solanasweeper.com';

export type BlogArticle = {
  slug: string;
  title: string; // <title> + OG/Twitter + JSON-LD headline
  /** Korte <title> (50–60 tekens mét ' · SolanaSweeper'); valt terug op title. Alleen metadata. */
  metaTitle?: string;
  description: string; // meta description
  datePublished: string; // YYYY-MM-DD
  readingTime: string;
};

// Nieuwste eerst: /blog rendert deze volgorde ongewijzigd.
export const BLOG_ARTICLES: BlogArticle[] = [
  {
    slug: 'how-many-empty-token-accounts-solana-wallet',
    title: 'How Many Empty Token Accounts Does a Solana Wallet Have? Data From 31 Wallets',
    metaTitle: 'Empty Token Accounts per Wallet: Real Data',
    description:
      'Our own sweep logs from 31 wallets: the median wallet had 12 empty token accounts, the average 26.1, the largest 246. What that is worth in SOL, and the limits of the data.',
    datePublished: '2026-12-28',
    readingTime: '3 min read',
  },
  {
    slug: 'solana-wallet-cleaner-comparison',
    title: '11 Solana Wallet Cleaners Compared: Fees, Dust and No-Connect Checks',
    metaTitle: 'Solana Wallet Cleaners Compared: 11 Tools',
    description:
      'SolanaSweeper, Sol Incinerator, Unclaimed SOL, Solana Compass, SOLTidy, Refundary, SolDuster, Jupiter and more, compared on their own published fees, dust handling and checking before you connect.',
    datePublished: '2026-12-19',
    readingTime: '6 min read',
  },
  {
    slug: 'solana-rent-step-4-new-accounts-0-00039-sol',
    title: 'Solana Rent Step 4: New Accounts Drop to 0.00039 SOL',
    metaTitle: 'Solana Rent Step 4: New Accounts 0.00039 SOL',
    description:
      'Rent step 4 of SIMD-0437 is next. A new token account will need about 0.00039 SOL. Accounts you opened earlier keep up to 0.00204 SOL each, and closing them returns all of it.',
    datePublished: '2026-12-18',
    readingTime: '3 min read',
  },
  {
    slug: 'solana-rent-step-3-old-accounts-worth-more',
    title: 'Solana Rent Step 3: Old Accounts Are Worth More',
    metaTitle: 'Solana Rent Step 3: Old Accounts Worth More',
    description:
      'Step 3 of SIMD-0437 roughly halves rent for new Solana accounts. Accounts opened before September keep their full 0.00204 SOL deposit, and closing one still returns all of it.',
    datePublished: '2026-12-09',
    readingTime: '4 min read',
  },
  {
    slug: 'why-rent-scanners-show-different-numbers',
    title: 'Why two rent scanners give you different numbers for the same wallet',
    metaTitle: 'Why Rent Scanners Show Different SOL Numbers',
    description:
      'Run two rent tools on one wallet and the totals rarely match. Dust, frozen accounts, Token-2022 coverage, metadata and gross-versus-net all move the number, and usually neither tool is wrong.',
    datePublished: '2026-09-19',
    readingTime: '4 min read',
  },
  {
    slug: 'solana-rent-reduction-live-what-it-means',
    title: 'Solana Cut Rent by 9%: What It Means for You',
    description:
      'The first rent cut is live: 9% lower, four steps to go. Empty accounts still return the full deposit — accounts that hold tokens now sit on a surplus that has to be withdrawn.',
    datePublished: '2026-09-07',
    readingTime: '3 min read',
  },
  {
    slug: 'insufficient-funds-for-rent-solana',
    title: 'Insufficient Funds for Rent on Solana? 3 Fixes That Work',
    metaTitle: 'Insufficient Funds for Rent on Solana? Fixes',
    description:
      'Phantom, Solflare or Jupiter says insufficient funds for rent while you still have SOL? Why that happens, and three fixes, one of which gets SOL back.',
    datePublished: '2026-09-07',
    readingTime: '3 min read',
  },
  {
    slug: 'every-solana-token-costs-0002-sol',
    title: 'Why every Solana token you held left SOL behind',
    metaTitle: 'Why Every Solana Token Left SOL Behind',
    description:
      'Each token you receive on Solana locks a rent deposit in a token account, up to 0.002 SOL, and it stays locked after you sell. How the math adds up, how to see your number, and how to get it back.',
    datePublished: '2026-09-07',
    readingTime: '3 min read',
  },
  {
    slug: 'agave-4-2-rent-reduction-reclaimable-sol',
    title: 'Agave 4.2 Rent Reduction and Your Locked SOL',
    description:
      "Solana is cutting rent by up to 10x. Your existing token accounts are not affected — here's the math, the activation schedule, and what actually changes.",
    datePublished: '2026-07-31',
    readingTime: '4 min read',
  },
];

export const getBlog = (slug: string) => BLOG_ARTICLES.find((a) => a.slug === slug);
