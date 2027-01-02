/**
 * FAQ-registry — één bron van waarheid voor /faq: de zichtbare accordion én de
 * FAQPage-JSON-LD lezen dezelfde array, zodat de structured data woordelijk matcht
 * met wat op de pagina staat (Google-vereiste). Bron: solanasweeper-faq-copy.md.
 * Bewust zonder zware imports, zodat een client component dit kan gebruiken zonder
 * extra bundle-gewicht (net als lib/pricing).
 */
import { FEE_PERCENT, SWAP_FEE_PERCENT } from '@/lib/pricing';

export type Faq = { q: string; a: string; link?: { text: string; href: string } };

export const FAQS: Faq[] = [
  {
    q: 'How do I get my SOL back from empty token accounts?',
    a: `You get it back by closing the account. Every empty SPL token account still holds a rent deposit of up to 0.00204 SOL, depending on when it was opened, and closing it returns that deposit to your wallet in the same transaction. Every token you have ever held opened its own account, and each one locked that deposit when it was created. Selling or transferring the token does not return it — the empty account keeps it until you close it. SolanaSweeper scans your address, finds every empty account, and batches the closes so you sign once instead of a hundred times.`,
    link: { text: 'See how it works', href: '/how-it-works' },
  },
  {
    q: 'Is it safe to close Solana token accounts?',
    a: `Yes. Closing an empty token account is a standard Solana instruction that cannot touch tokens you still hold, because the network refuses to close any account with a non-zero balance. The protocol itself enforces this: if an account still holds a token, the close instruction fails. That means the accounts SolanaSweeper closes are, by definition, ones holding nothing. The transaction you sign contains closeAccount instructions, one plain SOL transfer for the fee and the standard compute-budget settings — no approve, no setAuthority, nothing that moves your tokens.`,
  },
  {
    q: 'How much SOL can I recover from empty accounts?',
    a: `It depends on when each account was opened. Accounts from before September 2026 hold about 0.00204 SOL, accounts from September to early December about 0.0015 to 0.0019 SOL, and accounts opened since December 9, 2026 about 0.00075 SOL. A wallet with 100 old dead accounts has roughly 0.2 SOL waiting. Run the checker to see your own number before you connect.`,
    link: { text: 'Scan an address', href: '/' },
  },
  {
    q: 'Will closing a token account delete my tokens?',
    a: `No. Solana will not close an account that still holds a balance, so tokens you own cannot be removed by closing accounts. This is enforced at protocol level, not by our code. Clearing out worthless dust or spam tokens is a separate, deliberate action — that is burning, and SolanaSweeper keeps it behind Pro Mode so it can never happen by accident.`,
  },
  {
    q: 'What is rent-exempt SOL on Solana?',
    a: `Rent is a one-time deposit Solana charges for the storage an account occupies on-chain, up to 0.00204 SOL for a standard token account, depending on when it was opened. Instead of billing you monthly, the network asks for a deposit that makes the account exempt from being reclaimed. The deposit stays yours the whole time. It is not a fee and not an airdrop — it is your own SOL, parked. Close the account and it comes back.`,
    link: { text: 'Read the guide', href: '/guide/what-is-rent-on-solana' },
  },
  {
    q: 'Why do I get "insufficient funds for rent" when I still have SOL?',
    a: `Because Solana rejects any transaction that would leave an account below its rent minimum, and that minimum is separate from the transaction fee. Your main wallet account needs a small rent minimum to stay rent-exempt, and every new token account needs a deposit of its own, about 0.00075 SOL since step three of the rent cut on December 9, 2026, and falling with each further step — so receiving a token you have never held before can fail even when the swap itself is tiny. Two fixes: top the wallet up with 0.01 SOL, or close the empty token accounts you already own, which returns roughly 0.00204 SOL each for accounts opened before September 2026 to the same wallet. If the error mentions custom program error 0x23, it is a Token-2022 account whose withheld transfer fee has to be harvested to the mint before the account can close.`,
    link: {
      text: 'Insufficient funds for rent: what it means and how to fix it',
      href: '/blog/insufficient-funds-for-rent-solana',
    },
  },
  {
    q: 'What if my wallet has no SOL for network fees?',
    a: `Then the first transaction cannot be sent, even if there is rent waiting in the empty accounts. Solana charges the network fee (0.000005 SOL per signature plus a small priority fee) before anything in the transaction runs, so a wallet at exactly 0 SOL cannot pay it. Send a tiny amount to the wallet from an exchange or another wallet of your own: 0.001 SOL is plenty. After the first transaction the reclaimed rent is in your wallet and pays for the rest. This often happens with old trading-bot wallets that were emptied down to zero. You can still check how much is locked first, with just the address.`,
    link: { text: 'Check an address', href: '/' },
  },
  {
    q: 'Does SolanaSweeper need my seed phrase?',
    a: `No. SolanaSweeper never asks for your seed phrase, never holds your keys, and cannot move funds. Every transaction is signed in your own wallet. The wallet signature is the security boundary: we build a transaction, your wallet shows you exactly what it contains, and nothing happens until you approve it. Any site asking for a seed phrase to "reclaim" SOL is a drainer, without exception.`,
  },
  {
    q: 'What fee does SolanaSweeper charge?',
    a: `SolanaSweeper takes ${FEE_PERCENT}% of the SOL you reclaim, deducted from the returned amount — you keep ${100 - FEE_PERCENT}%, and never pay out of pocket. On an older empty account holding 0.00204 SOL, you keep about 0.00184 SOL and we take about 0.0002 SOL. The fee is a plain SystemProgram.transfer inside the same transaction you sign, so you can see the exact amount and destination in your wallet before approving anything. No subscription, no minimum, and no charge if nothing is reclaimed.`,
  },
  {
    q: 'Which wallets work with SolanaSweeper?',
    a: `SolanaSweeper works with Phantom and Solflare as featured options, plus any Solana wallet supporting the Wallet Standard or WalletConnect, including Backpack. Installed wallets are detected automatically and appear in the connect modal without setup. Mobile wallets connect by QR through WalletConnect. There is no email login, no social login and no account — you connect directly with your wallet and nothing else. Hardware wallet users should expect to approve several batched transactions rather than one, since large numbers of accounts are split across transactions to stay within Solana's size limits.`,
    link: { text: 'See how it works', href: '/how-it-works' },
  },
  {
    q: 'Can I close Token-2022 accounts?',
    a: `Yes. SolanaSweeper handles both classic SPL and Token-2022 accounts, including most extension types. This matters more than it sounds: many cleanup tools only handle classic SPL, which means a chunk of reclaimable rent in active wallets simply never gets found. Some Token-2022 extensions block closing until a withheld transfer fee is harvested to the mint. We detect these and tell you rather than failing silently.`,
  },
  {
    q: 'What happens if I receive that token again later?',
    a: `Nothing breaks. If someone sends you that token again, a fresh account is created automatically at that moment. Closing an account is not permanent in any way that costs you. The new account will lock a new rent deposit, which you can reclaim again later. There is no reason to keep an empty account open just in case.`,
    link: { text: 'See how it works', href: '/how-it-works' },
  },
  {
    q: 'Does SolanaSweeper have its own smart contract?',
    a: `No. SolanaSweeper has no on-chain program of its own — every instruction it builds belongs to Solana's own programs. That means there is no custom contract to audit, no upgrade authority anyone could flip, and no deployed bytecode that could drift from published source. Closing accounts uses the SPL Token and Token-2022 programs, the fee is a plain System Program transfer, priority fees use the Compute Budget program, and swaps in Pro Mode are transactions built by Jupiter. Our source is public at https://github.com/fdieen/solanasweeper, and the transaction itself is the proof: your wallet shows you every instruction before you sign.`,
  },
  {
    q: 'How is SolanaSweeper different from other Solana cleaners?',
    a: `SolanaSweeper runs no smart contract of its own, so there is nothing you have to trust beyond Solana's own programs and the transaction in front of you. You can also scan any address before connecting a wallet at all. Most comparisons of Solana cleanup tools are written by the tools themselves, and the fee figures contradict each other depending on who published them. The honest position is that on up to 0.00204 SOL per account, the difference between a 2% and a 20% fee is a few dollars across a full cleanup — what actually matters is whether you can verify what you are signing. For pure rent reclamation with no third party at all, spl-token gc --close-empty-associated-accounts in the Solana CLI charges no service fee. We are selling batching, safety checks and a UI, not capability.`,
  },
  {
    q: 'Do you burn my tokens?',
    a: `Only tokens nobody can buy. Fun Mode closes empty accounts and touches nothing else. Pro Mode sells your dust through Jupiter, so the value comes back as SOL rather than disappearing. Only tokens with no market are burned: Jupiter has no route for them, and any last known price puts them under $10. Pro Mode ticks those for you so their accounts can close, shows each one before you sign, and asks you to confirm that burning is permanent. Untick anything you want to keep. NFTs are never ticked for you.`,
  },
  {
    q: 'What is the difference between Fun Mode and Pro Mode?',
    a: `Fun Mode closes empty token accounts and returns the rent. Pro Mode also swaps the leftover dust in your accounts to SOL through Jupiter, so you recover the token value as well as the rent. Accounts that are already empty are closed in the same sweep. An account that only becomes empty because of the swap is closed the next time you sweep.`,
  },
  {
    q: 'Why is your fee 10% when other tools charge 2%?',
    a: `The 10% applies to reclaimed rent only, up to 0.002 SOL per account. When Pro Mode sells your dust, the fee on that sale is ${SWAP_FEE_PERCENT}%, collected by Jupiter inside the swap itself. A burner takes less of the rent but destroys the dust, so it returns nothing for it. If your dust is genuinely worthless, a 2% burner leaves you a little more; if it is worth something, selling it here usually leaves you more. The checker shows the amounts before you connect.`,
  },
  {
    q: 'How do I get a Solana rent refund?',
    a: `A rent refund on Solana is the deposit an account gets back when it is closed. Nobody issues it to you: you close your empty token accounts and the network returns each deposit to your wallet in the same transaction. Accounts opened before September 2026 return about 0.00204 SOL each. Paste your address into the checker to see how many you have.`,
    link: { text: 'How to reclaim Solana rent', href: '/reclaim-solana-rent' },
  },
  {
    q: 'What is surplus rent on Solana?',
    a: `Solana lowered the rent rate in 2026, but token accounts opened before the cut still hold the old, larger deposit: about 0.0013 SOL more than they now need. That extra is surplus rent. Fun Mode withdraws it with the SPL Token WithdrawExcessLamports instruction. The account and its tokens stay where they are; only the surplus comes back to you.`,
    link: { text: 'Solana surplus rent explained', href: '/solana-surplus-rent' },
  },
  {
    q: 'Can I burn spam tokens and NFTs?',
    a: `Yes, in Pro Mode. Spam and dead tokens with no market (no Jupiter route, and under $10 at any last known price) are in a burn list that is ticked for you; NFTs are in a separate list that you tick yourself. Burning destroys the token and lets the account close, so its rent comes back. You see every item and confirm that burning is permanent before you sign. A token that can still be sold is never in that list: Pro Mode offers to sell it through Jupiter instead. Compressed NFTs are not supported and hold no per-item rent anyway.`,
    link: { text: 'Burn or swap dust?', href: '/guide/burn-or-swap-dust' },
  },
  {
    q: 'Is SolanaSweeper an alternative to Sol Incinerator?',
    a: `Yes. Both close empty token accounts and return the rent. The differences: SolanaSweeper lets you check any address before you connect, sells dust that still has value through Jupiter instead of burning it, states its fees up front (${FEE_PERCENT}% of the rent, ${SWAP_FEE_PERCENT}% of dust sales) and runs no smart contract of its own. If all you have is worthless junk, a burner is a fine choice too.`,
    link: { text: 'Compare 11 wallet cleaners', href: '/blog/solana-wallet-cleaner-comparison' },
  },
  {
    q: 'Can I clean a wallet from Axiom, GMGN or Photon?',
    a: `You can check it: those platforms give you an ordinary Solana address, and the checker works on any address without connecting. To sweep it, you have to approve the transactions with that wallet, so it needs to be in a wallet that can sign, such as Phantom, Solflare or Backpack. If the platform lets you export the wallet, import it there. Never paste a private key or seed phrase into a website, including this one.`,
    link: { text: 'Example: an old PepeBoost wallet, step by step', href: '/blog/reclaim-sol-pepeboost-wallet' },
  },
];
