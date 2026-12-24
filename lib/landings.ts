/**
 * SEO-landingspagina's (één zoekvraag per pagina, op de root: /reclaim-solana-rent, …)
 * -----------------------------------------------------------------------------------
 * Eén bron van waarheid voor sitemap, Article-JSON-LD en de onderlinge links.
 * Nieuwe pagina = een entry hier + een map onder app/<slug>/ die LandingArticle gebruikt.
 * Vorm: het antwoord in de eerste alinea, daarna de checker-CTA, dan de uitleg.
 * Alleen feiten die elders op de site al staan (rentbedragen, fees, wat we wel en niet doen).
 */

export const SITE_URL = 'https://solanasweeper.com';

export type LandingPage = {
  slug: string;
  /** <title> zonder site-suffix (de template zet ' · SolanaSweeper' erachter), 50–60 tekens totaal. */
  title: string;
  h1: string;
  description: string;
  keywords: string[];
  /** Het antwoord in één of twee zinnen: lead onder de h1. */
  excerpt: string;
  datePublished: string;
  dateModified: string;
  readingTime: string;
};

export const LANDING_PAGES: LandingPage[] = [
  {
    slug: 'reclaim-solana-rent',
    title: 'Reclaim Solana Rent: Get Locked SOL Back',
    h1: 'How to reclaim Solana rent',
    description:
      'Every token you ever held left a SOL deposit behind. Close the empty accounts and the rent comes back to your wallet. Check any address first, free.',
    keywords: [
      'reclaim Solana rent', 'reclaim SOL rent', 'Solana rent refund', 'get SOL back',
      'close empty token accounts', 'Solana rent reclaim', 'locked SOL',
    ],
    excerpt:
      'To reclaim Solana rent, close the token accounts you no longer use. Each one returns its deposit to your wallet: about 0.002 SOL for an account opened before September 2026.',
    datePublished: '2026-12-24',
    dateModified: '2026-12-24',
    readingTime: '4 min read',
  },
];

export const getLanding = (slug: string): LandingPage | undefined =>
  LANDING_PAGES.find((p) => p.slug === slug);
