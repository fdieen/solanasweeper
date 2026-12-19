import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import InnerLayout from '@/components/InnerLayout';
import ShareButtons from '@/components/ShareButtons';
import WalletPreview from '@/components/WalletPreview';
import WalletScan from '@/components/WalletScan';
import ConnectWalletButton from '@/components/ConnectWalletButton';
import OpenInWalletButtons from '@/components/OpenInWalletButtons';
import { parseWallet, summarizeWallet, shortWallet, type WalletSummary } from '@/lib/serverScan';

export const revalidate = 600;

type Props = { params: Promise<{ wallet: string }> };

async function load(wallet: string): Promise<WalletSummary | null> {
  const pk = parseWallet(wallet);
  if (!pk) return null;
  try { return await summarizeWallet(pk); } catch { return null; }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { wallet } = await params;
  const s = await load(wallet);
  const title = s && s.deadCount + s.surplusCount > 0
    ? `${s.netSol.toFixed(4)} SOL locked in this wallet (${s.deadCount} dead tokens)`
    : 'Check your Solana wallet for locked SOL';
  return {
    title,
    description: 'Dead memecoins leave empty token accounts that keep your SOL. SOL-E finds it. Check any wallet without connecting.',
    robots: { index: false, follow: true },
    openGraph: { title, url: `/check/${wallet}` },
    twitter: { card: 'summary_large_image', title },
  };
}

export default async function CheckPage({ params }: Props) {
  const { wallet } = await params;
  const s = await load(wallet);
  const valid = !!parseWallet(wallet);
  if (!valid) notFound();
  const has = !!s && s.deadCount + s.surplusCount > 0;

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
            <h1 style={{ ...h1, fontSize: '3rem', color: '#14F195', margin: '4px 0' }}>{s.netSol.toFixed(4)} SOL</h1>
            <p style={p}>
              still locked{s.surplusCount > 0 ? `, incl. surplus rent from ${s.surplusCount} token${s.surplusCount === 1 ? '' : 's'} still held` : ''}.
              Any dust on top can be sold too. SOL-E digs it all up in one sweep.
            </p>
          </>
        )}

        {/* Eigen wallet checken zonder deze pagina te verlaten: kortste pad naar een sweep. */}
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 28, textAlign: 'left' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            {/* Na verbinden verschijnt hier de sweep-kaart; geen omweg via de homepage. */}
            <OpenInWalletButtons />
            <ConnectWalletButton />
            <WalletScan />
            <div style={{ height: 14 }} />
            <WalletPreview />
          </div>
        </div>
        <p style={{ marginTop: 14 }}><Link href="/" style={{ color: '#14F195' }}>How SolanaSweeper works</Link></p>
        {s && <ShareButtons wallet={s.wallet} netSol={s.netSol} deadCount={s.deadCount} />}
        <p style={{ ...p, fontSize: '0.8rem', marginTop: 28, color: 'rgba(255,255,255,0.4)' }}>
          Read-only check from public on-chain data. To sweep, connect your own wallet: you see every item and sign every transaction yourself.
        </p>
      </section>
    </InnerLayout>
  );
}

const h1: React.CSSProperties = { fontFamily: 'General Sans, sans-serif', fontSize: '1.7rem', fontWeight: 700, margin: '0 0 8px' };
const p: React.CSSProperties = { color: 'rgba(255,255,255,0.7)', lineHeight: 1.6, margin: '0 0 8px' };
