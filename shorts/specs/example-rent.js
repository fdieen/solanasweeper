// META TITLE: 'Your wallet is hiding SOL'
// META DURATION: 25
// META BPM: 120
const CUES = { hook: 0, accounts: 3.5, math: 10, sweep: 15.5, end: 21, fin: DURATION };
const VO = [];
const CAPTIONS = null;
const CAPTION_STYLE = { role: 'display', accentRole: 'display', size: 0.062, caps: false, ink: BR.ink, hi: BR.ink, accent: BR.green, punch: 0.07 };

const SCENES = [
  { chapter: 'C1', from: CUES.hook, to: CUES.accounts, draw: s1Hook, action: 'SOL-E finds SOL locked in the wallet', amb: { kind: 'air', gain: 0.03 } },
  { chapter: 'C1', from: CUES.accounts, to: CUES.math, draw: s1Accounts, action: 'empty token accounts stack up, each locking SOL', in: { type: 'whip', dur: 0.3, dir: 'up' }, amb: { kind: 'room', gain: 0.03 } },
  { chapter: 'C1', from: CUES.math, to: CUES.sweep, draw: s1Math, action: 'a hundred accounts fill the grid and the locked SOL adds up', in: { type: 'dissolve', dur: 0.3 }, amb: { kind: 'room', gain: 0.03 } },
  { chapter: 'C1', from: CUES.sweep, to: CUES.end, draw: s1Sweep, action: 'SOL-E sweeps the accounts closed and the SOL flies back to the wallet', amb: { kind: 'room', gain: 0.03 } },
  { chapter: 'C1', from: CUES.end, to: CUES.fin, draw: s1End, action: 'the logo and the link land', in: { type: 'dissolve', dur: 0.35 }, amb: { kind: 'air', gain: 0.02 } },
];
const SFX = [
  { at: CUES.accounts - 0.15, voice: 'whoosh', dur: 0.4, gain: 0.25, wet: 0.2 },
  ...[0, 1, 2, 3, 4, 5].map(i => ({ at: 3.9 + i * 0.25, voice: 'tick', gain: 0.22, wet: 0.15 })),
  { at: 12.2, voice: 'hit', gain: 0.7, wet: 0.3 },
  { at: 14.0, voice: 'riser', dur: 1.5, gain: 0.22, wet: 0.2 },
  { at: CUES.end, voice: 'hit', gain: 0.55, wet: 0.4 },
];
const ROOM = { secs: 1.8, decay: 3.2, tone: 6000 };
const ARRANGEMENT = [
  { section: 'intro', from: 0, to: CUES.accounts, parts: ['pad', 'pulse'] },
  { section: 'groove', from: CUES.accounts, to: CUES.sweep, parts: ['pad', 'kick', 'hat', 'bass'] },
  { section: 'lift', from: CUES.sweep, to: CUES.end, parts: ['pad', 'kick', 'hat', 'bass', 'arp'] },
  { section: 'outro', from: CUES.end, to: CUES.fin, parts: ['pad'] },
];

const NAMES = ['$DOGEZ', '$MOONCAT', '$PEPU2', '$BONKER', '$FROGZ', '$AIRDROP'];
function padlock(g, x, y, s, color) {
  g.save(); g.translate(x, y); g.strokeStyle = color; g.lineWidth = s * 0.14; g.beginPath(); g.arc(0, -s * 0.2, s * 0.3, Math.PI, 0); g.stroke();
  g.fillStyle = color; rr(g, -s * 0.45, -s * 0.2, s * 0.9, s * 0.7, s * 0.12); g.fill(); g.fillStyle = '#07090C'; g.beginPath(); g.arc(0, s * 0.12, s * 0.1, 0, TAU); g.fill(); g.restore();
}
function s1Hook(g, k, t, S) {
  // push in, 3.5 s, ease-out, toward SOL-E
  const cam = CAM.base(); CAM.dolly(cam, EASE.out(k), 1.1, 0.96);
  plane(g, S, cam, 0.6, (g) => nebula(g, S, t));
  plane(g, S, cam, 0, (g) => {
    headline(g, t, 0, ['Your Solana wallet', 'is *hiding SOL.*'], -0.56, 0.088, { dur: 0.35 });
    const up = EASE.out(MOTION.at(t, 0, 0.7));
    solE(g, S, -0.1, 0.32 + (1 - up) * 0.5, 0.42, t, { look: [1, 0.3] });
    const kc = MOTION.at(t, 1.2, 0.5);
    if (kc > 0) { const e = MOTION.back(EASE.out(kc), 1.6); g.save(); g.translate(0.27, 0.12); g.scale(e, e); solCoin(g, S, 0, 0, 0.075); padlock(g, 0.05, 0.06, 0.07, BR.ink); g.restore(); }
  });
}
function s1Accounts(g, k, t, S) {
  // slow push, 6.5 s, ease-in-out, down the stack
  const cam = CAM.base(); CAM.dolly(cam, EASE.inOut(k), 1.0, 0.94);
  plane(g, S, cam, 0.6, (g) => nebula(g, S, t));
  plane(g, S, cam, 0, (g) => {
    headline(g, t, 3.55, ['Every token you touched', '*opened an account.*'], -0.7, 0.062);
    NAMES.forEach((nm, i) => tokenCard(g, S, 0, -0.4 + i * 0.145, 0.9, nm, { k: MOTION.at(t, 3.9 + i * 0.25, 0.4), lock: MOTION.at(t, 6.3 + i * 0.12, 0.3), lockText: '0.002 SOL locked' }));
    headline(g, t, 7.7, ['Older ones lock *up to 0.002 SOL*'], 0.5, 0.052);
    const km = MOTION.at(t, 8.3, 0.4); if (km > 0) mono(g, 'even with 0 tokens left', 0, 0.6, 0.034, BR.mute, 'center', 400, clamp(km * 2));
  });
}
const GRID = lazy(() => { const out = [], n = 10, sz = 0.066, gap = 0.009, W = n * sz + (n - 1) * gap;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) out.push({ x: -W / 2 + sz / 2 + c * (sz + gap), y: -W / 2 + sz / 2 + r * (sz + gap) + 0.02, i: r * n + c, sz });
  return out; });
function tile(g, S, x, y, sz, a, closeK = 0, hi = 0) {
  if (a <= 0 || closeK >= 1) return;
  g.save(); g.translate(x, y); const s = (0.7 + 0.3 * MOTION.back(a, 1.5)) * (1 - EASE.in(closeK)); g.scale(s, s); g.globalAlpha *= clamp(a * 2);
  g.fillStyle = BR.card; rr(g, -sz / 2, -sz / 2, sz, sz, sz * 0.18); g.fill(); g.strokeStyle = hi > 0 ? BR.green : BR.line; g.lineWidth = 0.0025; g.stroke();
  g.save(); g.shadowColor = BR.green; g.shadowBlur = S.u * 0.01; g.fillStyle = BR.green; g.globalAlpha *= 0.85; g.beginPath(); g.arc(0, 0, sz * 0.13, 0, TAU); g.fill(); g.restore();
  g.restore();
}
function s1Math(g, k, t, S) {
  // pull back, 5.5 s, ease-out, to the whole grid
  const cam = CAM.base(); CAM.dolly(cam, EASE.out(k), 0.92, 1.02);
  plane(g, S, cam, 0.6, (g) => nebula(g, S, t));
  plane(g, S, cam, 0, (g) => {
    const shown = Math.min(100, Math.floor(clamp((t - 10.15) / 1.9) * 100));
    for (const p of GRID()) tile(g, S, p.x, p.y, p.sz, MOTION.at(t, 10.15 + p.i * 0.019, 0.3));
    mono(g, `${shown} empty accounts`, 0, -0.5, 0.045, BR.ink, 'center', 700);
    const kr = EASE.out(MOTION.at(t, 12.2, 1.1));
    if (t > 12.1) {
      sans(g, `≈ ${(0.204 * kr).toFixed(2)} SOL`, 0, 0.52, 0.12, BR.green, 'center', 700, clamp((t - 12.1) * 4));
      mono(g, 'if they were opened before Sept 2026', 0, 0.64, 0.032, BR.mute, 'center', 400, clamp((t - 12.8) * 3));
    }
  });
}
const WALLET = [0, -0.63];
function s1Sweep(g, k, t, S) {
  // static frame, SOL-E crosses it: the subject moves, the camera holds with a slight drift
  const cam = CAM.base(); CAM.dolly(cam, EASE.inOut(k), 1.02, 1.0);
  plane(g, S, cam, 0.6, (g) => nebula(g, S, t));
  plane(g, S, cam, 0, (g) => {
    const sx = lerp(-0.55, 0.3, EASE.inOut(MOTION.at(t, 15.6, 3.6)));
    let closed = 0;
    for (const p of GRID()) {
      const raw = (sx - p.x + 0.2) / 0.1 - (p.y + 0.4) * 0.3, ck = clamp(raw);
      if (ck >= 1) closed++;
      tile(g, S, p.x, p.y, p.sz, 1, ck, ck > 0 ? 1 : 0);
      const fk = clamp((raw - 1) / 2.5 + Math.max(0, t - 19.1) * 2.5); // coin flight after the tile closes
      if (fk > 0 && fk < 1) { const q = MOTION.arc(EASE.inOut(fk), p.x, p.y, WALLET[0], WALLET[1], 0.25); solCoin(g, S, q[0], q[1], 0.018, { alpha: 1 - fk * 0.3 }); }
    }
    walletIcon(g, S, WALLET[0], WALLET[1], 0.17, clamp(closed / 100));
    const got = 0.184 * closed / 100;
    if (closed > 0) { mono(g, `+${got.toFixed(3)} SOL`, 0.2, WALLET[1], 0.042, BR.green, 'left', 700); }
    if (t > 19.4) mono(g, 'you keep 90%', 0.2, WALLET[1] + 0.055, 0.026, BR.mute, 'left', 400, clamp((t - 18.6) * 3));
    solE(g, S, sx, 0.47, 0.22, t, { tilt: t < 19.4 ? 0.12 : 0, armR: t < 19.4 ? -0.4 : 0.9, armL: 0.9, look: [t < 19.4 ? 1 : -1, 0], wave: t > 19.5 });
    headline(g, t, 19.35, ['Close them.', '*Get your SOL back.*'], 0.05, 0.085);
  });
}
function s1End(g, k, t, S) {
  // slow push, 4 s, ease-out, on the logo
  const cam = CAM.base(); CAM.dolly(cam, EASE.out(k), 1.06, 1.0);
  plane(g, S, cam, 0.6, (g) => nebula(g, S, t));
  plane(g, S, cam, 0, (g) => endCard(g, S, t, 21.05, 'Check any wallet. No connect needed.'));
}
const PROG = ['Am7', 'Fmaj7', 'Cmaj7', 'G'];
function score(ctx, out) {
  for (const [a, b] of spans('pad')) for (let tt = a; tt < b - 0.01; tt += bar(1)) pad(ctx, out, tt, Math.min(bar(1), b - tt) + 0.2, chord(chordAt(PROG, tt), 3, { open: true }), 0.05);
  for (const tt of beats('pulse', beat(1))) tick(ctx, out, tt, 0.06);
  for (const tt of beats('kick', beat(1))) kick(ctx, out, tt, 0.45);
  for (const tt of beats('hat', beat(0.5))) hat(ctx, out, tt, 0.035);
  for (const tt of beats('bass', beat(1))) bass(ctx, out, tt, beat(0.9), chord(chordAt(PROG, tt), 1)[0], 0.18, { cutoff: 700 });
  for (const tt of beats('arp', beat(0.5))) { const ns = chord(chordAt(PROG, tt), 4); pluck(ctx, out, tt, ns[Math.round(tt / beat(0.5)) % ns.length], 0.045); }
}
