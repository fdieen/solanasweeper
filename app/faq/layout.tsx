import type { Metadata } from "next";
import { FaqSchema } from "@/components/StructuredData";
import { FAQS } from "@/lib/faq";

export const metadata: Metadata = {
  title: { absolute: `Solana Rent & Token Account FAQ — ${FAQS.length} Common Questions · SolanaSweeper` },
  description:
    `${FAQS.length} common questions about Solana rent and token accounts: how much you reclaim, whether it is safe, the fee, Token-2022 support and supported wallets.`,
  alternates: { canonical: "/faq" },
  openGraph: { images: ['/og.png'],
    title: "FAQ · SolanaSweeper",
    description:
      "Answers about reclaiming SOL, safety, fees, and how SolanaSweeper cleans your Solana wallet.",
    url: "https://solanasweeper.com/faq",
  },
};

// Het FAQPage-schema staat hier en niet in page.tsx: die is een client component,
// terwijl de layout server-side is. Beide lezen FAQS uit lib/faq, dus de structured
// data blijft woordelijk gelijk aan de zichtbare antwoorden.
export default function FaqLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <FaqSchema />
      {children}
    </>
  );
}
