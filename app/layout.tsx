import type { Metadata } from "next";
import { preload } from "react-dom";
import "./globals.css";
import WalletProviders from "@/components/WalletProviders";
import ReferralCapture from "@/components/ReferralCapture";
import { SiteSchema } from "@/components/StructuredData";
import { Analytics } from "@vercel/analytics/next";
import { GoogleAnalytics } from "@next/third-parties/google";
import { FEE_PERCENT } from "@/lib/pricing";

const SITE_URL = "https://solanasweeper.com";

// GA4 meet-ID. Bewust een constante en geen NEXT_PUBLIC_-variabele: het ID staat sowieso
// leesbaar in de HTML van elke bezoeker, dus er valt niets te verbergen, en een vergeten
// env-var op Vercel is precies waarom de property wekenlang leeg bleef.
const GA_MEASUREMENT_ID = "G-VQNERBSQL5";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  // Zoekterm vooraan, merk erachter. Kindpagina's die de generieke term zelf al
  // vooraan zetten, gebruiken title.absolute i.p.v. deze template.
  title: {
    default: "Reclaim SOL Rent: Close Empty Token Accounts · SolanaSweeper",
    template: "%s · SolanaSweeper",
  },
  description:
    "Claim back the SOL locked in empty token accounts (up to 0.00204 SOL each), withdraw surplus rent, and sell dust to SOL instead of burning it. Non-custodial.",
  applicationName: "SolanaSweeper",
  keywords: [
    "claim SOL",
    "recover SOL",
    "solana rent refund",
    "burn solana tokens",
    "solana token burner",
    "remove spam tokens solana",
    "solana dust to SOL",
    "solana wallet cleaner",
    "solana surplus rent",
    "Solana",
    "SOL",
    "reclaim SOL",
    "rent reclaim",
    "close token accounts",
    "clean Solana wallet",
    "burn tokens",
    "Token-2022",
    "Jupiter swap",
    "non-custodial dApp",
    "crypto wallet cleaner",
  ],
  authors: [{ name: "SolanaSweeper" }],
  creator: "SolanaSweeper",
  publisher: "SolanaSweeper",
  // Bewust GEEN alternates.canonical hier: metadata erft naar beneden door, dus een
  // canonical in de root-layout laat elke route zonder eigen canonical naar de homepage
  // wijzen (dat maakte /links een "duplicaat" in Search Console). Elke route zet nu zijn
  // eigen self-referencing canonical naar de schone URL — zonder queryparameters, zodat
  // ?ref=-varianten naar het origineel verwijzen terwijl de bezoeker op de parameter-URL
  // blijft (de referral-attributie in lib/referral.ts leest die client-side).
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "SolanaSweeper",
    title: "SolanaSweeper – Reclaim SOL rent from empty token accounts | Solana cleaner",
    description:
      "Reclaim the SOL locked in your wallet's empty token accounts, up to 0.00204 SOL each, and swap dust to SOL instead of burning it. Non-custodial Solana cleaner.",
    locale: "en_US",
    // Statische PNG in /public i.p.v. een dynamische edge-route: die gaf 0 bytes
    // terug, waardoor de X/OG-card leeg bleef. Statisch is betrouwbaar voor crawlers.
    images: [
      {
        url: `${SITE_URL}/og.png`,
        width: 1200,
        height: 630,
        alt: "SolanaSweeper — Reclaim your SOL",
        type: "image/png",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "SolanaSweeper · Reclaim Your SOL",
    description:
      `Non-custodial Solana wallet cleaner. Close empty token accounts and reclaim locked SOL rent. ${FEE_PERCENT}% fee, no smart contract of its own.`,
    images: [`${SITE_URL}/og.png`],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  category: "technology",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // Body (400) en koppen (700) meteen ophalen, zodat de tekst niet eerst in de
  // fallback-font verschijnt en daarna verspringt.
  for (const w of [400, 700]) {
    preload(`/fonts/GeneralSans-${w}.woff2`, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  }
  return (
    <html lang="en">
      <body>
        <SiteSchema />
        <ReferralCapture />
        <WalletProviders>{children}</WalletProviders>
        <Analytics />
      </body>
      {/* Laadt gtag.js na hydration, zodat het de LCP niet vertraagt. Alleen in een
          productiebuild: anders telt elke `next dev`-sessie mee in de cijfers. Een
          preview-deploy op Vercel stuurt wél data — filter die in GA4 op hostname als
          het storend wordt. */}
      {process.env.NODE_ENV === "production" && <GoogleAnalytics gaId={GA_MEASUREMENT_ID} />}
    </html>
  );
}
