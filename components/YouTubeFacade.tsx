'use client';

import { useState } from 'react';

/**
 * Lichte YouTube-speler: eerst alleen de thumbnail met een afspeelknop, de iframe
 * (~500 KB aan YouTube-scripts) pas na een klik. youtube-nocookie: geen cookies vóór afspelen.
 */
export default function YouTubeFacade({ id, title, short }: { id: string; title: string; short: boolean }) {
  const [play, setPlay] = useState(false);
  const ratio = short ? '9 / 16' : '16 / 9';
  const box: React.CSSProperties = {
    position: 'relative', width: '100%', maxWidth: short ? 360 : 860, margin: '0 auto',
    aspectRatio: ratio, borderRadius: 14, overflow: 'hidden', background: '#000',
    border: '1px solid rgba(255,255,255,0.12)',
  };
  if (play) {
    return (
      <div style={box}>
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }}
        />
      </div>
    );
  }
  return (
    <button type="button" onClick={() => setPlay(true)} aria-label={`Play video: ${title}`} style={{ ...box, display: 'block', padding: 0, cursor: 'pointer' }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
      <span aria-hidden style={{
        position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)',
        width: 72, height: 50, borderRadius: 12, background: 'rgba(20,241,149,0.92)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ width: 0, height: 0, borderTop: '11px solid transparent', borderBottom: '11px solid transparent', borderLeft: '18px solid #0b0b12', marginLeft: 4 }} />
      </span>
    </button>
  );
}
