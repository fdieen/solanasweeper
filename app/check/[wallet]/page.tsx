import type { Metadata } from 'next';
import { cache } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import InnerLayout from '@/components/InnerLayout';
import ShareButtons from '@/components/ShareButtons';
import WalletPreview from '@/components/WalletPreview';
import WalletScan from '@/components/WalletScan';
import CheckSweepCta from '@/components/CheckSweepCta';
import ConnectWalletButton from '@/components/ConnectWalletButton';
import OpenInWalletButtons from '@/components/OpenInWalletButtons';
import { parseWallet, summarizeWallet, shortWallet, type WalletSummary } from '@/lib/serverScan';

export const revalidate = 600;

type Props = {
  params: Promise<{ wallet: string }>;
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
};

// cache(): generateMetadata en de pagina delen één scan per request.
const load = cache(async (wallet: string): Promise<WalletSummary | null> => {
  const pk = parseWallet(wallet);
  if (!pk) return null;
  try { return await summarizeWallet(pk); } catch { return null; }
});

const dustCount = (s: WalletSummary) => s.dust?.count ?? 0;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { wallet } = await params;
  const s = await load(wallet);
  const title = s && s.deadCount + s.surplusCount + dustCount(s) > 0
    ? `${s.totalSol.toFixed(4)} SOL locked in this wallet (${s.deadCount} dead tokens)`
    : 'Check your Solana wallet for locked SOL';
  return {
    title,
    description: 'Dead memecoins leave empty token accounts that keep your SOL. SOL-E finds it. Check any wallet without connecting.',
    robots: { index: false, follow: true },
    openGraph: { title, url: `/check/${wallet}` },
    twitter: { card: 'summary_large_image', title },
  };
}

export default async function CheckPage({ params, searchParams }: Props) {
  const { wallet } = await params;
  // ?mine=1: kwam via de checker-form (eigen wallet) → sweep-knop als hoofdactie.
  const mine = (await searchParams)?.mine === '1';
  const s = await load(wallet);
  const valid = !!parseWallet(wallet);
  if (!valid) notFound();
  const has = !!s && s.deadCount + s.surplusCount + dustCount(s) > 0;

  return (
    <InnerLayout>
      <section style={{ maxWidth: 640, margin: '0 auto', padding: '110px 20px 80px', color: '#fff', textAlign: 'center' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/sol-e.png" alt="SOL-E" width={150} height={154} style={{ margin: '0 auto 16px' }} />
        {!valid && <h1 style={h1}>That is not a Solana wallet address.</h1>}
        {valid && !s && <h1 style={h1}>SOL-E could not read this wallet right now. Try again in a minute.</h1>}
        {s && !has && (
          <>
            <h1 style={h1}>Wallet {shortWallet(s.wallet)} is squeaky clean.</h1>
            <p style={p}>No dead tokens, no stuck rent. Rare. Respect.</p>
          </>
        )}
        {s && has && (
          <>
            <p style={{ ...p, marginBottom: 4 }}>
              {s.deadCount > 0
                ? `RIP ${s.deadCount} dead token${s.deadCount === 1 ? '' : 's'} 🪦 in wallet ${shortWallet(s.wallet)}`
                : `Wallet ${shortWallet(s.wallet)}`}
            </p>
            <h1 style={{ ...h1, fontSize: '3rem', color: '#14F195', margin: '4px 0' }}>{s.totalSol.toFixed(4)} SOL</h1>
            <p style={p}>
              {breakdown(s)}. SOL-E digs it all up in one sweep.
            </p>
          </>
        )}
        {/* Sweepen direct onder het bedrag: kortste pad voor wie zijn eigen wallet checkte. */}
        {s && has && <CheckSweepCta hasDust={dustCount(s) > 0} primary={mine} />}
        {/* Delen direct daaronder: daar is de impuls het grootst. */}
        {s && <ShareButtons wallet={s.wallet} netSol={s.totalSol} deadCount={s.deadCount} />}

        {/* Eigen wallet checken zonder deze pagina te verlaten: kortste pad naar een sweep. */}
        <h2 style={{ ...h1, fontSize: '1.3rem', marginTop: 40 }}>What&apos;s locked in yours?</h2>
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 4, textAlign: 'left' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <WalletPreview />
            <div style={{ height: 18 }} />
            {/* Na verbinden verschijnt hier de sweep-kaart; geen omweg via de homepage. */}
            <div id="sweep" style={{ scrollMarginTop: 90 }} />
            <OpenInWalletButtons />
            <ConnectWalletButton />
            <WalletScan />
          </div>
        </div>
        <p style={{ marginTop: 14 }}><Link href="/" style={{ color: '#14F195' }}>How SolanaSweeper works</Link></p>
        <p style={{ ...p, fontSize: '0.8rem', marginTop: 28, color: 'rgba(255,255,255,0.6)' }}>
          Read-only check from public on-chain data. To sweep, connect your own wallet: you see every item and sign every transaction yourself.
        </p>
      </section>
    </InnerLayout>
  );
}

/** Uitsplitsing onder het bedrag: rent, surplus en dust (na fees, zoals de checker). */
function breakdown(s: WalletSummary): string {
  const parts: string[] = [];
  if (s.deadCount + s.surplusCount > 0) {
    parts.push(`${s.netSol.toFixed(4)} SOL rent${s.surplusCount > 0 ? ` (incl. surplus rent from ${s.surplusCount} token${s.surplusCount === 1 ? '' : 's'} still held)` : ''}`);
  }
  if (s.dust && s.dust.count > 0) {
    parts.push(`${s.dust.sol.toFixed(4)} SOL from selling ${s.dust.count} dust token${s.dust.count === 1 ? '' : 's'}`);
  }
  const lead = `Still locked, after fees: ${parts.join(' + ')}`;
  return s.dust ? lead : `${lead}. Any dust on top can be sold too`;
}

const h1: React.CSSProperties = { fontFamily: 'General Sans, sans-serif', fontSize: '1.7rem', fontWeight: 700, margin: '0 0 8px' };
const p: React.CSSProperties = { color: 'rgba(255,255,255,0.7)', lineHeight: 1.6, margin: '0 0 8px' };
