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
  {
    slug: 'solana-surplus-rent',
    title: 'Solana Surplus Rent: Withdraw the Extra SOL',
    h1: 'Solana surplus rent: get the extra SOL out of accounts you keep',
    description:
      'Token accounts opened before the 2026 rent cut hold about 0.0013 SOL more than Solana now needs. Withdraw it without closing the account or selling your tokens.',
    keywords: [
      'Solana surplus rent', 'excess rent Solana', 'withdraw excess lamports', 'Solana rent cut',
      'Solana rent reduction', 'over-funded token accounts', 'get SOL back',
    ],
    excerpt:
      'Surplus rent is the part of a token account\'s deposit that Solana no longer requires after the 2026 rent cuts: about 0.0013 SOL on an account opened before September 2026. You can withdraw it and keep the account and its tokens.',
    datePublished: '2026-12-25',
    dateModified: '2026-12-25',
    readingTime: '4 min read',
  },
  {
    slug: 'solana-dust-to-sol',
    title: 'Solana Dust to SOL: Sell Leftover Tokens',
    h1: 'How to turn Solana dust into SOL',
    description:
      'Small token leftovers can be sold for SOL through Jupiter, and the emptied accounts closed so their rent comes back too. Check any wallet first, no connection needed.',
    keywords: [
      'Solana dust to SOL', 'convert dust to SOL', 'sell Solana dust', 'Solana dust sweeper',
      'swap small tokens to SOL', 'clean Solana wallet', 'dust tokens Solana',
    ],
    excerpt:
      'To turn Solana dust into SOL, sell each small leftover for SOL through a swap aggregator like Jupiter, then close the empty token account so its rent deposit comes back as well.',
    datePublished: '2026-12-25',
    dateModified: '2026-12-25',
    readingTime: '4 min read',
  },
  {
    slug: 'burn-solana-tokens',
    title: 'Burn Solana Tokens and Get SOL Back',
    h1: 'How to burn Solana tokens and get your SOL back',
    description:
      'Burning a worthless Solana token empties its account so it can be closed and the rent deposit returns. Sell anything with a market first. Check any wallet free.',
    keywords: [
      'burn Solana tokens', 'burn tokens Solana', 'burn spam tokens Solana', 'burn and close token account',
      'Solana token burner', 'burn dead memecoins', 'get SOL back',
    ],
    excerpt:
      'Burning a Solana token destroys the balance so the account is empty and can be closed, which returns its rent deposit of up to about 0.002 SOL. Only burn tokens nobody will buy: anything with a market is worth more sold for SOL.',
    datePublished: '2026-12-26',
    dateModified: '2026-12-26',
    readingTime: '4 min read',
  },
  {
    slug: 'dead-memecoins-sol-back',
    title: 'Dead Memecoins? Get Some SOL Back From Them',
    h1: 'Dead memecoins: how to get some SOL back',
    description:
      'A dead memecoin will not return what you paid, but its token account still holds a rent deposit of up to about 0.002 SOL. Sell what still trades, burn the rest, close the accounts.',
    keywords: [
      'dead memecoins', 'get SOL back from dead memecoins', 'dead memecoin SOL', 'rugged token Solana',
      'pump.fun dead coins', 'sell dead tokens Solana', 'close token accounts',
    ],
    excerpt:
      'You cannot get back what you paid for a memecoin that died. What you can get back is the rent deposit in its token account, up to about 0.002 SOL each, plus whatever the leftover still sells for. Sell what has a buyer, burn what has none, close every emptied account. Thirty accounts at the old deposit come to about 0.055 SOL after fees.',
    datePublished: '2026-12-27',
    dateModified: '2026-12-27',
    readingTime: '4 min read',
  },
  {
    slug: 'close-token-accounts-phantom',
    title: 'Close Token Accounts in Phantom, Get SOL Back',
    h1: 'How to close token accounts in Phantom',
    description:
      'Phantom can burn an NFT and return its rent, but hiding a token does not close its account. How to close empty token accounts from a Phantom wallet and get the SOL deposit back.',
    keywords: [
      'close token accounts Phantom', 'Phantom close empty token accounts', 'Phantom reclaim rent',
      'Phantom get SOL back', 'Phantom hide token rent', 'Phantom burn token account', 'close token account Solana',
    ],
    excerpt:
      'Phantom has no button that closes your empty token accounts in bulk, and hiding a token only removes it from the list: the account and its deposit stay. Connect Phantom to a closer such as SolanaSweeper, approve the close in Phantom, and the rent comes back to the same wallet, up to about 0.002 SOL per account before fees.',
    datePublished: '2026-12-28',
    dateModified: '2026-12-28',
    readingTime: '4 min read',
  },
  {
    slug: 'alternatives/unclaimed-sol',
    title: 'Unclaimed SOL Alternative: Fees Compared',
    h1: 'Unclaimed SOL alternative: how SolanaSweeper compares',
    description:
      'Unclaimed SOL and SolanaSweeper both reclaim Solana rent and let you check a wallet without connecting. The real differences: fees, burning versus selling dust, and what you sign.',
    keywords: [
      'Unclaimed SOL alternative', 'Unclaimed SOL vs SolanaSweeper', 'unclaimedsol alternative',
      'Solana rent reclaim tool', 'Solana wallet cleaner', 'sell dust instead of burn',
    ],
    excerpt:
      'Unclaimed SOL is cheaper for closing empty accounts (2% against our 10%). SolanaSweeper sells dust for SOL through Jupiter in the same flow instead of burning it, and runs on Solana\'s own token programs with no contract of its own. Which one fits depends on what your wallet holds.',
    datePublished: '2026-12-25',
    dateModified: '2026-12-25',
    readingTime: '4 min read',
  },
  {
    slug: 'alternatives/claimyoursol',
    title: 'ClaimYourSol Alternative: Fees Compared',
    h1: 'ClaimYourSol alternative: how SolanaSweeper compares',
    description:
      'ClaimYourSol and SolanaSweeper both close empty Solana token accounts for their rent. The real differences: 5% versus 10%, checking before you connect, selling dust instead of burning it, and gas.',
    keywords: [
      'ClaimYourSol alternative', 'ClaimYourSol vs SolanaSweeper', 'claim your sol alternative',
      'CYS Solana alternative', 'Solana rent reclaim tool', 'check Solana wallet without connecting',
    ],
    excerpt:
      'ClaimYourSol is cheaper on rent (5% against our 10%, 1% on the first of each month) and can pay the network fee for wallets with no SOL. SolanaSweeper lets you see the number before you connect anything, sells dust for SOL through Jupiter instead of burning it, and also withdraws surplus rent from accounts you keep.',
    datePublished: '2026-12-29',
    dateModified: '2026-12-29',
    readingTime: '4 min read',
  },
  {
    slug: 'alternatives/sol-incinerator',
    title: 'Sol Incinerator Alternative: Fees Compared',
    h1: 'Sol Incinerator alternative: how SolanaSweeper compares',
    description:
      'Sol Incinerator and SolanaSweeper both close empty Solana token accounts for their rent. The honest differences: about 2% versus 10%, checking before you connect, and selling dust inside the sweep.',
    keywords: [
      'Sol Incinerator alternative', 'Sol Incinerator vs SolanaSweeper', 'sol-incinerator alternative',
      'Solana incinerator alternative', 'Solana rent reclaim tool', 'sell Solana dust instead of burning',
    ],
    excerpt:
      'Sol Incinerator is cheaper for closing empty accounts (about 0.00004 SOL per account, roughly 2%, against our 10%), pays the network fee for wallets with no SOL, and covers NFTs, domains and LP positions. SolanaSweeper shows your number before you connect, sells leftover tokens for SOL in the same sweep and withdraws surplus rent from accounts you keep.',
    datePublished: '2026-12-30',
    dateModified: '2026-12-30',
    readingTime: '4 min read',
  },
];

export const getLanding = (slug: string): LandingPage | undefined =>
  LANDING_PAGES.find((p) => p.slug === slug);
