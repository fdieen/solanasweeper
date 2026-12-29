import Image from 'next/image';
import type { Metadata } from 'next';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CircuitBackground from '@/components/CircuitBackground';
import HelpBot from '@/components/HelpBot';
import ConnectWalletButton from '@/components/ConnectWalletButton';
import OpenInWalletButtons from '@/components/OpenInWalletButtons';
import WalletScan from '@/components/WalletScan';
import WalletPreview from '@/components/WalletPreview';
import { HomeSchema } from '@/components/StructuredData';
import { Fragment } from 'react';
import { FEE_PERCENT } from '@/lib/pricing';

// Titel en description komen uit de root-layout (title.default). Alleen de canonical
// staat hier: de homepage wordt ook met ?ref=<wallet> gedeeld en moet zichzelf als
// origineel aanwijzen. Geen redirect — de bezoeker blijft op de parameter-URL, anders
// verdwijnt de referral-attributie die ReferralCapture client-side uitleest.
export const metadata: Metadata = {
  alternates: {
    canonical: '/',
    languages: { en: '/', 'x-default': '/', ko: '/ko', id: '/id', tr: '/tr', ru: '/ru', 'en-NG': '/ng' },
  },
};

// Answer-first content onder de hero — kop = vraag, eerste zin = antwoord, met één
// contextuele link per sectie. Volgorde: rent, amount, safety. Cost + de overige feitclaims
// staan één keer in het FAQ-blok hieronder (schema-gedekt), niet dubbel hier.
const answers: { q: string; paras: string[]; link?: { text: string; href: string } }[] = [
  {
    q: 'What is the SOL locked in my token accounts?',
    paras: [
      'It is rent: a deposit Solana charges to store each token account on-chain, up to 0.00204 SOL per account, depending on when it was opened.',
      'Every token you have ever received opened its own account and locked that deposit. Selling the token does not give it back. The empty account sits there holding your SOL until someone closes it. It is not an airdrop or a reward, it is money you already paid.',
    ],
    link: { text: 'What is rent on Solana?', href: '/guide/what-is-rent-on-solana' },
  },
  {
    q: 'How much can I reclaim?',
    paras: [
      'Three things come back. Accounts you keep still hold the old, higher deposit; since Solana cut rent, the difference (about 0.0013 SOL per account opened before September 2026) can be withdrawn without closing anything. Then the empty accounts and the dust. The rent depends on when the account was opened: up to 0.00204 SOL for accounts from before September 2026, about 0.0015 SOL for ones from this autumn, and about 0.00075 SOL for accounts opened since December 9. A wallet with 100 old accounts holds roughly 0.2 SOL. The dust is not predictable. Some wallets hold a few cents, some hold a few hundred dollars in coins nobody bothered to sell. Airdrop farmers and memecoin traders almost always find more than they expected, on both counts.',
      'Run the checker to see your own numbers. It does not need your wallet connected.',
    ],
    link: { text: 'See how it works', href: '/how-it-works' },
  },
  {
    q: 'Why we swap your dust instead of burning it',
    paras: [
      'Most wallet cleaners burn whatever is left in your accounts. Burning destroys the token and hands you the rent deposit, up to 0.00204 SOL, and nothing else. That is fine when the token is truly worthless, but a lot of dust is not worthless. It is a few dollars of a coin you stopped watching.',
      'Pro Mode routes that dust through Jupiter and sells it for SOL, so the value comes back to you instead of going up in smoke. The accounts that were already empty are closed in the same sweep and their rent comes with it. An account that only empties because of the swap is closed the next time you sweep. Fun Mode skips the swap and simply closes the empty accounts, which is what you want when there is nothing left to sell.',
      'The fee follows the same logic. We take 10% of the rent we reclaim for you, and only 2.55% of what your dust sells for. Most tools that sell dust charge 5 to 10% on it. If you would rather keep a token, untick it: anything worth $10 or more is never selected for you.',
    ],
  },
  {
    q: 'Is it safe to close token accounts?',
    paras: [
      'Yes. Solana refuses to close any account that still holds a balance, so tokens you own cannot be touched.',
      'SolanaSweeper is non-custodial and has no smart contract of its own. Every instruction in your transaction belongs to Solana itself, and nothing happens until you sign it in your own wallet. We never see your keys and never ask for your seed phrase.',
    ],
    link: { text: 'Read the safety page', href: '/safety' },
  },
];

// Homepage-FAQ — feitclaims voor AI-vindbaarheid, als zichtbare tekst. Bewust ZONDER
// FAQPage-schema: dat stond hier én op /faq, wat twee concurrerende FAQPages voor
// grotendeels dezelfde vragen opleverde. Het schema hoort bij de volledige FAQ; deze
// sectie is de samenvatting die daarnaartoe doorverwijst.
const homeFaq: { q: string; a: string; link?: { text: string; href: string } }[] = [
  {
    q: `Why do I get "insufficient funds for rent" when I still have SOL?`,
    a: `Solana rejects any transaction that would leave an account below its rent minimum — a small minimum for your wallet and a deposit for each new token account, about 0.00075 SOL since step three of the rent cut on December 9, 2026. Topping up fixes it, and so does closing the empty token accounts you already own: older accounts return about 0.00204 SOL each, straight back to your wallet.`,
    link: { text: 'Insufficient funds for rent: what it means and how to fix it', href: '/blog/insufficient-funds-for-rent-solana' },
  },
  {
    q: `Does SolanaSweeper have its own smart contract?`,
    a: `No. SolanaSweeper has no smart contract of its own. It only builds instructions to Solana's SPL Token Program, which your wallet already trusts.`,
  },
  {
    q: `Is SolanaSweeper non-custodial?`,
    a: `Yes, SolanaSweeper is non-custodial. Your private keys never leave your wallet and you sign every transaction yourself.`,
  },
  {
    q: `What does SolanaSweeper cost?`,
    a: `SolanaSweeper charges ${FEE_PERCENT}% of the rent it reclaims, paid only from the SOL you actually get back. You never pay anything up front.`,
  },
  {
    q: `Which wallets does SolanaSweeper support?`,
    a: `SolanaSweeper works with Phantom and Solflare, plus any Solana wallet supporting the Wallet Standard or WalletConnect, including Backpack.`,
  },
  {
    q: `What does SolanaSweeper clean?`,
    a: `SolanaSweeper closes empty SPL Token and Token-2022 accounts, returning the locked rent deposit, up to 0.00204 SOL per account, to your wallet.`,
  },
  {
    q: `What if my token accounts still hold dust?`,
    a: `Pro Mode swaps leftover dust through Jupiter before closing the account, and can burn junk tokens and NFTs that have no market.`,
  },
  {
    q: `Can I check my wallet without connecting it?`,
    a: `Yes. SolanaSweeper's checker shows your reclaimable rent without a wallet connection. You only connect when you actually want to sweep.`,
  },
  {
    q: `How does SolanaSweeper's referral program work?`,
    a: `Referrers earn 25% of the platform fee, paid atomically within the same sweep transaction. There is no claim step, and it does not reduce what the user gets back.`,
  },
];

export default function Home() {
  return (
    <main style={{ minHeight: '100vh', background: '#04040a', display: 'flex', flexDirection: 'column' }}>
      {/* WebApplication — alleen hier; Organization komt uit de root-layout. */}
      <HomeSchema />

      <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
        <Header />

        <section style={{
          flex: 1,
          position: 'relative',
          minHeight: '100vh',
          overflow: 'hidden',
          background: '#04040a',
        }}>
          {/* Foto-achtergrond */}
          <Image src="/hero-bg.jpg" alt="" aria-hidden="true" className="hero-bg-img" fill sizes="100vw" loading="eager" />

          {/* Circuit-draden transparant over de foto */}
          <CircuitBackground showLogo={false} background="transparent" />

          {/* Donkere gradient links voor leesbare tekst, rechts foto zichtbaar */}
          <div className="hero-overlay" aria-hidden="true" />

          {/* SOL-E (mascotte) op schermmidden — met de paarse glow eronder; klik/tap triggert
              de circuit-flits via CircuitBackground ('sol-e-tap'). */}
          <div className="hero-gem-glow" aria-hidden="true" />
          <div className="hero-gem-3d">
            <HelpBot variant="hero" />
          </div>

          {/* Hero-grid: mobiel verticale stack; desktop 3 kolommen —
              links tekst + trust-cards, midden de diamant (leeg), rechts de actie-kolom. */}
          <div className="hero-grid">

            {/* Links: hero-tekst. Op mobiel is .hero-intro `display: contents`, zodat de twee
                helften losse flex-items worden en de actie-kolom er tussen kan schuiven
                (zie .hero-grid in globals.css). Op desktop is het één grid-cel. */}
            <div className="hero-intro">
              <div className="hero-intro-top">
              <h1 style={{
                fontFamily: 'General Sans, sans-serif',
                fontWeight: 700,
                fontSize: 'clamp(2.4rem, 3.6vw, 3rem)',
                lineHeight: 1.02,
                letterSpacing: '-0.035em',
                color: '#fff',
                margin: '0 0 22px',
              }}>
                Reclaim your rent, sweep your dust into&nbsp;SOL
              </h1>
              {/* Op mobiel de korte versie, zodat de checker boven de vouwlijn staat. */}
              <p className="hero-desc-short" style={{
                fontFamily: 'General Sans, sans-serif',
                fontWeight: 400,
                fontSize: '1rem',
                lineHeight: 1.55,
                color: 'rgba(255,255,255,0.62)',
                margin: 0,
                maxWidth: '380px',
              }}>
                Every token you ever held left a rent deposit behind. Paste any wallet to see how much SOL you get back, no connect needed.
              </p>
              <p className="hero-desc-long" style={{
                fontFamily: 'General Sans, sans-serif',
                fontWeight: 400,
                fontSize: '1rem',
                lineHeight: 1.65,
                color: 'rgba(255,255,255,0.62)',
                margin: '0 0 14px',
                maxWidth: '380px',
              }}>
                Every token you have ever held left an account behind with a rent deposit inside, up to 0.00204 SOL for older accounts.
                SolanaSweeper swaps the dust instead of burning it, closes the accounts, pulls the surplus rent out of the ones you keep, and sends the SOL back to your wallet.
              </p>
              </div>

              <div className="hero-intro-bottom">
              <p style={{
                fontFamily: 'General Sans, sans-serif',
                fontWeight: 700,
                fontSize: '1rem',
                lineHeight: 1.5,
                color: 'rgba(255,255,255,0.9)',
                margin: 0,
                maxWidth: '380px',
              }}>
                Check what yours is worth before you connect.
              </p>

              <p className="hero-trust-line">
                You sign every transaction · Keys never leave your wallet · Dust sold via Jupiter for a 2.55% fee
              </p>

              <p style={{
                fontFamily: 'General Sans, sans-serif',
                fontWeight: 400,
                fontSize: '0.86rem',
                margin: '14px 0 0',
              }}>
                <a href="/how-it-works" style={{ color: '#14F195', textDecoration: 'none', borderBottom: '1px solid rgba(20,241,149,0.3)' }}>
                  See how it works
                </a>
              </p>
              </div>
            </div>

            {/* Rechts: actie-kolom */}
            <div className="hero-action">
              {/* Mobiel zonder wallet-provider: deeplinks naar de in-app browser. Desktop: Connect/Get Phantom en Solflare.
                  de in-app browser van Phantom/Solflare. Rendert null in alle andere gevallen. */}
              {/* Op mobiel staat de checker (.hero-preview) bovenaan en volgen de wallet-knoppen
                  (.hero-connect) eronder; op desktop blijft de volgorde knoppen → of → checker. */}
              <div className="hero-connect">
                <OpenInWalletButtons />
                <ConnectWalletButton />
                <WalletScan />
              </div>

              {/* Logische scheiding: primaire actie (Connect Wallet) vs. de gratis preview */}
              <div className="hero-or" style={{ display: 'flex', alignItems: 'center', gap: '12px', width: '100%', maxWidth: '360px', margin: '18px 0 0' }}>
                <span style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.1)' }} />
                <span style={{ fontFamily: 'General Sans, sans-serif', fontSize: '0.72rem', fontWeight: 500, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.35)' }}>or</span>
                <span style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.1)' }} />
              </div>

              <div className="hero-preview">
                <WalletPreview />
              </div>
            </div>

            {/* Links-onder (desktop) / onderaan (mobiel): de reclaim-rekensom.
                De losse trust-chips zijn vervangen door de trustregel in de hero-tekst. */}
            <div className="hero-trust" style={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: '10px', width: '100%', maxWidth: '360px' }}>
              {/* Reclaim-box — zelfde chip-stijl (gelijke breedte), met de oplopende rekensom erin */}
              <div style={{
                display: 'flex', alignItems: 'flex-start', gap: '10px',
                fontFamily: 'General Sans, sans-serif', fontSize: '0.85rem',
                color: 'rgba(255,255,255,0.6)',
                background: 'linear-gradient(135deg, rgba(20,241,149,0.08) 0%, rgba(153,69,255,0.08) 100%)',
                border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', padding: '11px 16px',
                backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.08)',
              }}>
                <svg width={15} height={15} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0, marginTop: '2px' }}>
                  <path d="M8 2.5v6M5.2 6 8 8.8 10.8 6M3.5 13h9" stroke="#14F195" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                  <span style={{ fontWeight: 500, lineHeight: 1.3 }}>
                    Reclaim <b style={{ color: '#14F195', fontWeight: 700 }}>up to 0.002&nbsp;SOL</b> per account you close
                  </span>
                  <span style={{ fontSize: '0.76rem', color: 'rgba(255,255,255,0.42)', letterSpacing: '0.2px', lineHeight: 1.45 }}>
                    Adds up the more you sweep:<br />
                    25 ≈ 0.05 · 50 ≈ 0.10 · 100 ≈ <b style={{ color: 'rgba(255,255,255,0.72)', fontWeight: 700 }}>0.20&nbsp;SOL</b>
                  </span>
                </div>
              </div>
            </div>

          </div>
        </section>

        {/* Answer-first content — de substance vóór de referral. Elke kop is een vraag,
            de eerste zin is het antwoord, met één contextuele link per sectie. */}
        <section style={{
          position: 'relative', zIndex: 10,
          background: '#04040a', borderTop: '1px solid rgba(255,255,255,0.06)',
          padding: 'clamp(56px, 8vw, 88px) clamp(24px, 6vw, 80px)',
        }}>
          <div className="guide-prose" style={{ maxWidth: '720px', margin: '0 auto' }}>
            {answers.map((a) => (
              <Fragment key={a.q}>
                <h2>{a.q}</h2>
                {a.paras.map((t, i) => (
                  <p key={i}>{t}</p>
                ))}
                {a.link && (
                  <p style={{ margin: '0 0 8px' }}>
                    <span style={{ color: 'rgba(255,255,255,0.3)' }}>→ </span>
                    <a href={a.link.href}>{a.link.text}</a>
                  </p>
                )}
              </Fragment>
            ))}
          </div>
        </section>

        {/* FAQ — feitclaims voor AI-vindbaarheid. Vóór de referral: bewijs vóór promo,
            geen feitclaims in een marketingcontext. Het FAQPage-schema staat op /faq. */}
        <section
          aria-labelledby="home-faq-heading"
          style={{
            position: 'relative', zIndex: 10,
            background: '#04040a', borderTop: '1px solid rgba(255,255,255,0.06)',
            padding: 'clamp(56px, 8vw, 88px) clamp(24px, 6vw, 80px)',
          }}
        >
          <div style={{ maxWidth: '720px', margin: '0 auto' }}>
            <h2
              id="home-faq-heading"
              style={{
                fontFamily: 'General Sans, sans-serif', fontWeight: 700,
                fontSize: 'clamp(1.6rem, 3vw, 2.2rem)', letterSpacing: '-0.02em',
                color: '#fff', margin: '0 0 28px',
              }}
            >
              Frequently asked questions
            </h2>
            {homeFaq.map((f) => (
              <div key={f.q} style={{ padding: '20px 0', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                <h3 style={{
                  fontFamily: 'General Sans, sans-serif', fontWeight: 600,
                  fontSize: '1.05rem', color: '#fff', margin: '0 0 10px', lineHeight: 1.35,
                }}>
                  {f.q}
                </h3>
                <p style={{
                  fontFamily: 'General Sans, sans-serif', fontWeight: 400,
                  fontSize: '0.98rem', lineHeight: 1.65, color: 'rgba(255,255,255,0.66)', margin: 0,
                }}>
                  {f.a}
                </p>
                {f.link && (
                  <p style={{ margin: '8px 0 0', fontSize: '0.9rem' }}>
                    <a href={f.link.href} style={{ color: '#14F195', textDecoration: 'none' }}>
                      {f.link.text} →
                    </a>
                  </p>
                )}
              </div>
            ))}
            <p style={{
              fontFamily: 'General Sans, sans-serif', fontWeight: 400, fontSize: '0.9rem',
              color: 'rgba(255,255,255,0.5)', margin: '24px 0 0',
            }}>
              Sixteen more answers in{' '}
              <a href="/faq" style={{ color: '#14F195', textDecoration: 'none' }}>
                the full Solana rent and token account FAQ
              </a>
              , covering seed phrases, Token-2022 accounts, supported wallets and the fee math.
            </p>
          </div>
        </section>

        {/* Aankondigingsbanner — subtiel, groen accent, direct onder de hero */}
        <a href="/referral" className="ref-banner">
          <span className="ref-banner-tag">New</span>
          <span>earn 25% of fees by referring sweeps</span>
          <span className="ref-banner-arrow" aria-hidden="true">→</span>
        </a>

        {/* Referral-sectie — na de hero, drie kernpunten + CTA */}
        <section className="ref-section" aria-labelledby="ref-heading">
          <div className="ref-section-inner">
            <p className="ref-eyebrow">Referral program</p>
            <h2 id="ref-heading" className="ref-title">
              Share your link, earn <b>25%</b> of every sweep
            </h2>
            <p className="ref-lead" style={{ marginBottom: '18px' }}>
              Refer wallets to SolanaSweeper and 25% of the fee goes straight to you, inside the sweep
              transaction itself, on-chain, settled immediately.
            </p>
            <p className="ref-lead">
              There is no claim step and no dashboard to chase. The split happens in the same
              transaction the sweep does, which means your share arrives at the moment the sweep confirms.
            </p>

            <a href="/referral" className="ref-cta">
              Get your link
              <span className="ref-cta-arrow" aria-hidden="true">→</span>
            </a>
          </div>
        </section>

        <Footer />
      </div>
    </main>
  );
}
