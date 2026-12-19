/** YouTube-video's van SolanaSweeper, met een korte tekstsamenvatting zodat zoekmachines en AI-assistenten ze kunnen begrijpen. */
export type Video = { id: string; title: string; date: string; summary: string; short: boolean };

export const VIDEOS: Video[] = [
  { id: '_BUfb_GOyj8', date: '2026-12-19', short: true, title: '100 empty token accounts = 0.2 SOL locked',
    summary: 'Every empty token account on Solana keeps a rent deposit. Accounts opened before September 2026 hold up to 0.00204 SOL each, so 100 of them lock about 0.2 SOL. SolanaSweeper closes them and sends the SOL back.' },
  { id: 'j7pogv0TOo8', date: '2026-12-19', short: true, title: 'Rent fact: only the close authority can close a token account',
    summary: 'Only the close authority of a token account, normally the wallet owner, can close it and receive its rent. That is why reclaiming always needs your own signature and never your seed phrase.' },
  { id: 'x5OZi39JXXs', date: '2026-12-19', short: false, title: 'SolanaSweeper: reclaim your rent, sweep your dust into SOL',
    summary: 'A walkthrough of SolanaSweeper: check any wallet without connecting, close empty token accounts, withdraw surplus rent from accounts you keep, and sell dust for SOL through Jupiter instead of burning it.' },
  { id: 'W6W49_I_hGA', date: '2026-12-16', short: false, title: 'Your Solana wallet is holding SOL you forgot about',
    summary: 'Why old memecoins and airdrops leave SOL behind in your wallet, and how to see the amount before connecting anything.' },
  { id: '7gKv39SInPk', date: '2026-12-16', short: true, title: 'A rent reclaim tool should never need your seed phrase',
    summary: 'Safety rule for wallet cleaners: a legitimate rent reclaim tool asks you to sign transactions in your own wallet and never asks for a seed phrase or private key.' },
  { id: 'Qe1gAQNYNyo', date: '2026-12-14', short: true, title: 'Your 2021 memecoins left something behind',
    summary: 'Tokens you sold or that went to zero years ago still have token accounts holding rent. Those deposits can be reclaimed by closing the empty accounts.' },
  { id: 'n3RkemNzqpc', date: '2026-12-09', short: true, title: "Rent on Solana just got cheaper. Your old accounts didn't",
    summary: 'Solana lowered rent (SIMD-0437), but accounts opened earlier still hold the old, higher deposit. The surplus can be withdrawn without closing the account.' },
  { id: '_ZVonnR24t4', date: '2026-08-10', short: true, title: "Your SOL isn't gone, it's stuck in empty token accounts",
    summary: 'Explains where the missing SOL in a Solana wallet often is: rent deposits in empty token accounts that were never closed.' },
  { id: 'Q6o-_BzURjM', date: '2026-07-24', short: true, title: 'Most Solana wallets are owed SOL they don’t know about',
    summary: 'Most active Solana wallets have empty token accounts with rent inside. Check yours for free without connecting your wallet.' },
  { id: 'TENnnWGizlw', date: '2026-07-23', short: false, title: 'Earn SOL every time someone sweeps with your link',
    summary: 'The SolanaSweeper referral program: share your link and receive 25% of the platform fee from every sweep it brings, paid on-chain inside the same transaction.' },
  { id: 'J7fYetXOQGg', date: '2026-07-23', short: false, title: 'Meet SOL-E and reclaim the SOL locked in your empty token accounts',
    summary: 'Introduces SOL-E, the SolanaSweeper robot, and shows how a sweep closes empty token accounts and returns the rent to your wallet.' },
];
