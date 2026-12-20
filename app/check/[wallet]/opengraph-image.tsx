import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseWallet, summarizeWallet, shortWallet } from '@/lib/serverScan';

export const alt = 'SOL-E checked this Solana wallet';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const revalidate = 600;

export default async function Image({ params }: { params: Promise<{ wallet: string }> }) {
  const { wallet } = await params;
  const pk = parseWallet(wallet);
  const sole = `data:image/png;base64,${(await readFile(join(process.cwd(), 'public/sol-e.png'))).toString('base64')}`;

  let big = 'Check your wallet';
  let line1 = 'Dead memecoins still lock SOL.';
  let line2 = 'SOL-E digs it up.';
  let who = '';
  if (pk) {
    try {
      const s = await summarizeWallet(pk);
      who = shortWallet(s.wallet);
      const dust = s.dust?.count ?? 0;
      if (s.deadCount + s.surplusCount + dust === 0) {
        big = 'Squeaky clean';
        line1 = 'No dead tokens, no stuck rent.';
        line2 = 'Rare. Respect.';
      } else {
        big = `${s.totalSol.toFixed(4)} SOL`;
        line1 = s.deadCount > 0
          ? `RIP ${s.deadCount} dead token${s.deadCount === 1 ? '' : 's'} 🪦`
          : s.surplusCount > 0
            ? `${s.surplusCount} bag${s.surplusCount === 1 ? '' : 's'} holding extra rent`
            : `${dust} dust token${dust === 1 ? '' : 's'} worth selling`;
        line2 = 'still locked in this wallet. SOL-E can dig it up.';
      }
    } catch { /* RPC-hik: generieke kaart */ }
  }

  return new ImageResponse(
    (
      <div style={{
        width: '100%', height: '100%', display: 'flex', alignItems: 'center',
        background: 'radial-gradient(ellipse 70% 60% at 75% 40%, #2a1258 0%, #07060f 70%)',
        color: '#fff', padding: '0 70px', fontFamily: 'sans-serif',
      }}>
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
          {who && <div style={{ fontSize: 28, color: 'rgba(255,255,255,0.5)', marginBottom: 10 }}>{`wallet ${who}`}</div>}
          <div style={{ fontSize: 40, color: '#ffffff', marginBottom: 6 }}>{line1}</div>
          <div style={{ fontSize: 104, fontWeight: 800, color: '#14F195', lineHeight: 1.05 }}>{big}</div>
          <div style={{ fontSize: 34, color: 'rgba(255,255,255,0.8)', marginTop: 10, maxWidth: 640 }}>{line2}</div>
          <div style={{ display: 'flex', marginTop: 40, fontSize: 30, color: '#9945FF', fontWeight: 700 }}>
            solanasweeper.com · check without connecting
          </div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={sole} width={380} height={389} alt="" />
      </div>
    ),
    { ...size },
  );
}
