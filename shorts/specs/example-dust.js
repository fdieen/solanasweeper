// META TITLE: 'Turn dust into SOL'
// META DURATION: 24
// META BPM: 120
const CUES = { hook: 0, list: 3.5, swap: 9.5, done: 15.5, end: 20.5, fin: DURATION };
const VO = [];
const CAPTIONS = null;
const CAPTION_STYLE = { role: 'display', accentRole: 'display', size: 0.062, caps: false, ink: BR.ink, hi: BR.ink, accent: BR.green, punch: 0.07 };
const SCENES = [
  { chapter: 'C1', from: CUES.hook, to: CUES.list, draw: s3Hook, action: 'forgotten tokens drift around SOL-E', amb: { kind: 'air', gain: 0.03 } },
  { chapter: 'C1', from: CUES.list, to: CUES.swap, draw: s3List, action: 'the dust stacks up and its total counts up', in: { type: 'whip', dur: 0.3, dir: 'up' }, amb: { kind: 'room', gain: 0.03 } },
  { chapter: 'C1', from: CUES.swap, to: CUES.done, draw: s3Swap, action: 'the dust tokens pour into one SOL coin', in: { type: 'dissolve', dur: 0.3 }, amb: { kind: 'room', gain: 0.03 } },
  { chapter: 'C1', from: CUES.done, to: CUES.end, draw: s3Done, action: 'three results tick in next to SOL-E', in: { type: 'whip', dur: 0.3, dir: 'left' }, amb: { kind: 'room', gain: 0.03 } },
  { chapter: 'C1', from: CUES.end, to: CUES.fin, draw: s3End, action: 'the logo and the link land', in: { type: 'dissolve', dur: 0.35 }, amb: { kind: 'air', gain: 0.02 } },
];
const SFX = [
  { at: CUES.list - 0.15, voice: 'whoosh', dur: 0.4, gain: 0.22, wet: 0.2 },
  ...[0, 1, 2, 3, 4].map(i => ({ at: 3.9 + i * 0.22, voice: 'tick', gain: 0.2, wet: 0.15 })),
  { at: 10.6, voice: 'riser', dur: 1.6, gain: 0.22, wet: 0.2 },
  { at: 12.2, voice: 'hit', gain: 0.75, wet: 0.35 },
  ...[0, 1, 2].map(i => ({ at: 16.1 + i * 0.7, voice: 'tick', gain: 0.25, wet: 0.2 })),
  { at: CUES.end, voice: 'hit', gain: 0.55, wet: 0.4 },
];
const ROOM = { secs: 1.8, decay: 3.2, tone: 6000 };
const ARRANGEMENT = [
  { section: 'intro', from: 0, to: CUES.list, parts: ['pad', 'pulse'] },
  { section: 'groove', from: CUES.list, to: CUES.done, parts: ['pad', 'kick', 'hat', 'bass'] },
  { section: 'lift', from: CUES.done, to: CUES.end, parts: ['pad', 'kick', 'hat', 'bass', 'arp'] },
  { section: 'outro', from: CUES.end, to: CUES.fin, parts: ['pad'] },
];
const DUST = [['$FROGZ', 0.41], ['$MOONCAT', 1.12], ['$PEPU2', 0.08], ['$BONKER', 2.35], ['$AIRDROP', 0.91]];
const TOTAL = DUST.reduce((a, d) => a + d[1], 0);
function checkMark(g, S, x, y, s, k = 1) {
  if (k <= 0) return; g.save(); g.translate(x, y); g.fillStyle = 'rgba(20,241,149,0.15)'; g.beginPath(); g.arc(0, 0, s, 0, TAU); g.fill();
  g.strokeStyle = BR.green; g.lineWidth = s * 0.22; g.lineCap = 'round'; g.lineJoin = 'round';
  const p = [[-s * 0.45, 0], [-s * 0.1, s * 0.35], [s * 0.5, -s * 0.35]], e = EASE.out(clamp(k));
  g.beginPath(); g.moveTo(...p[0]); if (e < 0.4) g.lineTo(lerp(p[0][0], p[1][0], e / 0.4), lerp(p[0][1], p[1][1], e / 0.4));
  else { g.lineTo(...p[1]); const f = (e - 0.4) / 0.6; g.lineTo(lerp(p[1][0], p[2][0], f), lerp(p[1][1], p[2][1], f)); } g.stroke(); g.restore();
}
function dustCoin(g, x, y, r, name, a = 1) {
  if (a <= 0) return; const hue = hash1(name.length * 7 + name.charCodeAt(1)) * 360;
  g.save(); g.globalAlpha *= a; g.fillStyle = `hsl(${hue},60%,55%)`; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.3)'; g.lineWidth = r * 0.1; g.stroke(); mono(g, name.slice(1, 3), x, y, r * 0.75, '#07090C', 'center', 700); g.restore();
}
const FLOAT = lazy(() => { const r = rng(9); return Array.from({ length: 12 }, (_, i) => ({ n: DUST[i % 5][0], x: (r() - 0.5) * 0.85, y: -0.05 + (r() - 0.5) * 0.7, s: 0.03 + r() * 0.03, p: r() * TAU })); });
function s3Hook(g, k, t, S) {
  // push in, 3.5 s, ease-out, toward SOL-E among the drifting coins
  const cam = CAM.base(); CAM.dolly(cam, EASE.out(k), 1.12, 0.97);
  plane(g, S, cam, 0.6, (g) => nebula(g, S, t));
  plane(g, S, cam, 0.25, (g) => { for (const f of FLOAT()) dustCoin(g, f.x + Math.sin(t * 0.8 + f.p) * 0.03, f.y + Math.cos(t * 0.7 + f.p) * 0.03 - t * 0.02, f.s, f.n, 0.7 * clamp(MOTION.at(t, 0, 0.6) * 2)); });
  plane(g, S, cam, 0, (g) => {
    headline(g, t, 0, ['Those *$2 bags*', 'you forgot about?'], -0.6, 0.085, { dur: 0.35 });
    solE(g, S, 0, 0.4, 0.34, t, { look: [Math.sin(t * 2), -0.6], squint: true });
  });
}
function s3List(g, k, t, S) {
  // slow push, 6 s, ease-in-out, down the list
  const cam = CAM.base(); CAM.dolly(cam, EASE.inOut(k), 1.0, 0.94);
  plane(g, S, cam, 0.6, (g) => nebula(g, S, t));
  plane(g, S, cam, 0, (g) => {
    headline(g, t, 3.55, ['Too small to sell.', '*Too many to ignore.*'], -0.66, 0.068);
    mono(g, 'example wallet', -0.43, -0.46, 0.026, BR.mute, 'left', 400, clamp((t - 3.7) * 3));
    DUST.forEach(([nm, v], i) => tokenCard(g, S, 0, -0.36 + i * 0.145, 0.9, nm, { k: MOTION.at(t, 3.9 + i * 0.22, 0.4), sub: 'dust', right: '$' + v.toFixed(2), rightColor: BR.ink }));
    const kt = EASE.out(MOTION.at(t, 6.2, 1.2));
    if (t > 6.1) { sans(g, `$${(TOTAL * kt).toFixed(2)}`, 0, 0.47, 0.12, BR.green, 'center', 700, clamp((t - 6.1) * 4)); mono(g, 'of dust, just sitting there', 0, 0.58, 0.032, BR.mute, 'center', 400, clamp((t - 6.6) * 3)); }
  });
}
function s3Swap(g, k, t, S) {
  // static frame with a slow push, 6 s; the coins move, not the camera
  const cam = CAM.base(); CAM.dolly(cam, EASE.inOut(k), 1.02, 0.97);
  plane(g, S, cam, 0.6, (g) => nebula(g, S, t));
  plane(g, S, cam, 0, (g) => {
    pill(g, S, 'PRO MODE', 0, -0.7, 0.036, '#fff', BR.purple, MOTION.at(t, 9.6, 0.4));
    headline(g, t, 9.75, ['Pro Mode swaps', 'your dust into *SOL.*'], -0.56, 0.072);
    const target = [0, 0.22];
    DUST.forEach(([nm], i) => {
      const x0 = -0.36 + i * 0.18, y0 = -0.24 + (i % 2) * 0.07, fk = EASE.inOut(MOTION.at(t, 10.7 + i * 0.25, 0.9));
      const q = MOTION.arc(fk, x0, y0, target[0], target[1], 0.2 * (i % 2 ? 1 : -1));
      dustCoin(g, q[0], q[1], 0.068 * (1 - 0.6 * fk), nm, clamp(MOTION.at(t, 9.7 + i * 0.08, 0.3) * 2) * (1 - clamp((fk - 0.85) / 0.15)));
    });
    mono(g, 'swapped via Jupiter', 0, 0.03, 0.034, BR.mute, 'center', 400, clamp((t - 10.8) * 2) * (1 - clamp((t - 12.6) * 3)));
    const kc = MOTION.at(t, 12.15, 0.5); if (kc > 0) { const e = MOTION.back(EASE.out(kc), 1.8); solCoin(g, S, target[0], target[1], 0.13 * e); }
    flash(g, S, Math.max(0, 1 - Math.abs(t - 12.2) * 8) * 0.25);
    pill(g, S, '+ empty accounts closed, rent back', 0, 0.45, 0.03, BR.green, 'rgba(20,241,149,0.12)', MOTION.at(t, 13.0, 0.4), BR.green);
  });
}
function s3Done(g, k, t, S) {
  // slow push, 5 s, ease-in-out, on SOL-E and the list
  const cam = CAM.base(); CAM.dolly(cam, EASE.inOut(k), 1.04, 0.98);
  plane(g, S, cam, 0.6, (g) => nebula(g, S, t));
  plane(g, S, cam, 0, (g) => {
    headline(g, t, 15.55, ['One sweep.', '*Clean wallet.*'], -0.6, 0.085);
    const items = ['Dust swapped into SOL', 'Empty accounts closed', 'Rent back in your wallet'];
    items.forEach((s, i) => { const ki = MOTION.at(t, 16.1 + i * 0.7, 0.45); if (ki <= 0) return; const y = -0.24 + i * 0.12;
      g.save(); g.globalAlpha = clamp(ki * 2); g.translate((1 - EASE.out(ki)) * 0.08, 0);
      checkMark(g, S, -0.36, y, 0.035, ki); sans(g, s, -0.3, y, 0.044, BR.ink, 'left', 500); g.restore(); });
    solE(g, S, 0, 0.36, 0.3, t, { wave: t > 18.3, armR: 0.9 });
  });
}
function s3End(g, k, t, S) {
  // slow push, 3.5 s, ease-out, on the logo
  const cam = CAM.base(); CAM.dolly(cam, EASE.out(k), 1.06, 1.0);
  plane(g, S, cam, 0.6, (g) => nebula(g, S, t));
  plane(g, S, cam, 0, (g) => endCard(g, S, t, 20.55, 'Dust in. SOL out.'));
}
const PROG = ['Em7', 'Cmaj7', 'G', 'D'];
function score(ctx, out) {
  for (const [a, b] of spans('pad')) for (let tt = a; tt < b - 0.01; tt += bar(1)) pad(ctx, out, tt, Math.min(bar(1), b - tt) + 0.2, chord(chordAt(PROG, tt), 3, { open: true }), 0.05);
  for (const tt of beats('pulse', beat(1))) tick(ctx, out, tt, 0.06);
  for (const tt of beats('kick', beat(1))) kick(ctx, out, tt, 0.45);
  for (const tt of beats('hat', beat(0.5))) hat(ctx, out, tt, 0.035);
  for (const tt of beats('bass', beat(1))) bass(ctx, out, tt, beat(0.9), chord(chordAt(PROG, tt), 1)[0], 0.18, { cutoff: 700 });
  for (const tt of beats('arp', beat(0.5))) { const ns = chord(chordAt(PROG, tt), 4); pluck(ctx, out, tt, ns[Math.round(tt / beat(0.5)) % ns.length], 0.045); }
}
