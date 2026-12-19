// META TITLE: 'Check your wallet without connecting it'
// META DURATION: 24
// META BPM: 120
const CUES = { hook: 0, paste: 3.5, result: 9.5, safe: 15, end: 20.5, fin: DURATION };
const VO = [];
const CAPTIONS = null;
const CAPTION_STYLE = { role: 'display', accentRole: 'display', size: 0.062, caps: false, ink: BR.ink, hi: BR.ink, accent: BR.green, punch: 0.07 };
const SCENES = [
  { chapter: 'C1', from: CUES.hook, to: CUES.paste, draw: s2Hook, action: 'the connect-wallet button gets crossed out', amb: { kind: 'air', gain: 0.03 } },
  { chapter: 'C1', from: CUES.paste, to: CUES.result, draw: s2Paste, action: 'an address is pasted and checked', in: { type: 'whip', dur: 0.3, dir: 'up' }, amb: { kind: 'room', gain: 0.03 } },
  { chapter: 'C1', from: CUES.result, to: CUES.safe, draw: s2Result, action: 'the result counts up the reclaimable SOL', in: { type: 'dissolve', dur: 0.3 }, amb: { kind: 'room', gain: 0.03 } },
  { chapter: 'C1', from: CUES.safe, to: CUES.end, draw: s2Safe, action: 'three promises tick in next to SOL-E', in: { type: 'whip', dur: 0.3, dir: 'left' }, amb: { kind: 'room', gain: 0.03 } },
  { chapter: 'C1', from: CUES.end, to: CUES.fin, draw: s2End, action: 'the logo and the link land', in: { type: 'dissolve', dur: 0.35 }, amb: { kind: 'air', gain: 0.02 } },
];
const SFX = [
  { at: 1.0, voice: 'hit', gain: 0.6, wet: 0.25 },
  { at: CUES.paste - 0.15, voice: 'whoosh', dur: 0.4, gain: 0.22, wet: 0.2 },
  { at: 6.8, voice: 'foley', kind: 'tap', gain: 0.4, wet: 0.15 },
  { at: 10.0, voice: 'hit', gain: 0.55, wet: 0.3 },
  ...[0, 1, 2].map(i => ({ at: 15.6 + i * 0.7, voice: 'tick', gain: 0.25, wet: 0.2 })),
  { at: CUES.end, voice: 'hit', gain: 0.55, wet: 0.4 },
];
const ROOM = { secs: 1.8, decay: 3.2, tone: 6000 };
const ARRANGEMENT = [
  { section: 'intro', from: 0, to: CUES.paste, parts: ['pad', 'pulse'] },
  { section: 'groove', from: CUES.paste, to: CUES.safe, parts: ['pad', 'kick', 'hat', 'bass'] },
  { section: 'lift', from: CUES.safe, to: CUES.end, parts: ['pad', 'kick', 'hat', 'bass', 'arp'] },
  { section: 'outro', from: CUES.end, to: CUES.fin, parts: ['pad'] },
];
const ADDR = '7xKqP3mVz9TdGr2hW5wNcB8eYs4uF1jA6pQ';
function panel(g, x, y, w, h, stroke = BR.line) { g.fillStyle = BR.card; rr(g, x - w / 2, y - h / 2, w, h, 0.03); g.fill(); g.strokeStyle = stroke; g.lineWidth = 0.003; g.stroke(); }
function checkMark(g, S, x, y, s, k = 1) {
  if (k <= 0) return; g.save(); g.translate(x, y); g.fillStyle = 'rgba(20,241,149,0.15)'; g.beginPath(); g.arc(0, 0, s, 0, TAU); g.fill();
  g.strokeStyle = BR.green; g.lineWidth = s * 0.22; g.lineCap = 'round'; g.lineJoin = 'round';
  const p = [[-s * 0.45, 0], [-s * 0.1, s * 0.35], [s * 0.5, -s * 0.35]], e = EASE.out(clamp(k));
  g.beginPath(); g.moveTo(...p[0]); if (e < 0.4) g.lineTo(lerp(p[0][0], p[1][0], e / 0.4), lerp(p[0][1], p[1][1], e / 0.4));
  else { g.lineTo(...p[1]); const f = (e - 0.4) / 0.6; g.lineTo(lerp(p[1][0], p[2][0], f), lerp(p[1][1], p[2][1], f)); } g.stroke(); g.restore();
}
function s2Hook(g, k, t, S) {
  // push in, 3.5 s, ease-out, toward the button
  const cam = CAM.base(); CAM.dolly(cam, EASE.out(k), 1.12, 0.96); if (t > 1 && t < 1.5) CAM.handheld(cam, t * 9, 3 * (1.5 - t) * 2);
  plane(g, S, cam, 0.6, (g) => nebula(g, S, t));
  plane(g, S, cam, 0, (g) => {
    headline(g, t, 0, ['Stop connecting', 'your wallet', '*just to check it.*'], -0.6, 0.078, { dur: 0.35, stagger: 0.12 });
    const kb = MOTION.at(t, 0.1, 0.4), e = MOTION.back(EASE.out(kb), 1.4);
    g.save(); g.translate(0, -0.02); g.scale(e, e); g.globalAlpha = clamp(kb * 2) * (t > 1 ? 0.45 : 1);
    g.fillStyle = BR.purple; rr(g, -0.3, -0.065, 0.6, 0.13, 0.065); g.fill(); sans(g, 'Connect Wallet', 0, 0, 0.05, '#fff', 'center', 700); g.restore();
    const kx = EASE.out(MOTION.at(t, 1.0, 0.25));
    if (kx > 0) { g.save(); g.strokeStyle = BR.red; g.lineWidth = 0.02; g.lineCap = 'round';
      g.beginPath(); g.moveTo(-0.33, 0.07); g.lineTo(lerp(-0.33, 0.33, kx), lerp(0.07, -0.11, kx)); g.stroke(); g.restore(); }
    solE(g, S, 0, 0.42, 0.32, t, { look: [Math.sin(t * 6) * (t > 1.1 && t < 2.6 ? 1 : 0), 0], squint: t > 1.1 });
  });
}
function s2Paste(g, k, t, S) {
  // slow push, 6 s, ease-in-out, on the checker
  const cam = CAM.base(); CAM.dolly(cam, EASE.inOut(k), 1.0, 0.93);
  plane(g, S, cam, 0.6, (g) => nebula(g, S, t));
  plane(g, S, cam, 0, (g) => {
    headline(g, t, 3.55, ['Paste any address.', "*That's it.*"], -0.62, 0.072);
    const kp = MOTION.at(t, 3.7, 0.45), e = 0.9 + 0.1 * MOTION.back(EASE.out(kp), 1.4);
    g.save(); g.globalAlpha = clamp(kp * 2); g.translate(0, -0.05); g.scale(e, e);
    panel(g, 0, 0, 0.9, 0.5);
    sans(g, 'Check a wallet', -0.4, -0.18, 0.042, BR.ink, 'left', 700);
    mono(g, 'wallet address', -0.4, -0.1, 0.024, BR.mute, 'left');
    g.fillStyle = '#0A0D13'; rr(g, -0.41, -0.065, 0.82, 0.09, 0.02); g.fill(); g.strokeStyle = t > 4.2 && t < 6.6 ? BR.purple : BR.line; g.lineWidth = 0.003; g.stroke();
    const n = Math.floor(clamp((t - 4.2) / 1.9) * ADDR.length), shown = ADDR.slice(0, n);
    mono(g, shown, -0.385, -0.02, 0.025, BR.ink, 'left');
    if (t > 4.2 && t < 6.7 && Math.floor(t * 3) % 2 === 0) { g.save(); g.scale(0.01, 0.01); setType(g, TYPE, 'mono', 2.5, { short: 200, weight: 400 }); const cw = g.measureText(shown).width / 100; g.restore(); g.fillStyle = BR.green; g.fillRect(-0.385 + cw + 0.004, -0.045, 0.003, 0.05); }
    const press = 1 - 0.08 * Math.max(0, 1 - Math.abs(t - 6.85) / 0.12);
    g.save(); g.translate(0, 0.12); g.scale(press, press); g.fillStyle = BR.green; rr(g, -0.41, -0.055, 0.82, 0.11, 0.055); g.fill();
    if (t > 6.9 && t < 8.0) { for (let i = 0; i < 3; i++) { g.globalAlpha = 0.4 + 0.6 * Math.max(0, Math.sin(t * 10 - i)); g.fillStyle = '#07090C'; g.beginPath(); g.arc(-0.04 + i * 0.04, 0, 0.011, 0, TAU); g.fill(); } g.globalAlpha = 1; }
    else sans(g, t >= 8.0 ? 'Checked' : 'Check wallet', 0, 0, 0.042, '#07090C', 'center', 700);
    g.restore(); g.restore();
    solE(g, S, 0.22, 0.6, 0.24, t, { look: [-1, -1], armL: t > 8.0 ? -0.6 : 0.3, wave: t > 8.2 });
    pill(g, S, 'no wallet connection', 0, 0.33, 0.03, BR.green, 'rgba(20,241,149,0.12)', MOTION.at(t, 8.0, 0.4), BR.green);
  });
}
function s2Result(g, k, t, S) {
  // pull back, 5.5 s, ease-out, on the result card
  const cam = CAM.base(); CAM.dolly(cam, EASE.out(k), 0.94, 1.0);
  plane(g, S, cam, 0.6, (g) => nebula(g, S, t));
  plane(g, S, cam, 0, (g) => {
    const kp = MOTION.at(t, 9.6, 0.45); g.save(); g.globalAlpha = clamp(kp * 2); g.translate(0, -0.12 + (1 - EASE.out(kp)) * 0.06);
    panel(g, 0, 0, 0.9, 0.62, BR.green);
    mono(g, 'example wallet', -0.4, -0.25, 0.028, BR.mute, 'left');
    mono(g, ADDR.slice(0, 4) + '…' + ADDR.slice(-4), 0.4, -0.25, 0.028, BR.mute, 'right');
    const roll = EASE.out(MOTION.at(t, 10.0, 1.4));
    const rows = [['Empty accounts', String(Math.round(37 * roll))], ['Dust tokens', String(Math.round(5 * roll))]];
    rows.forEach(([a, b], i) => { const y = -0.15 + i * 0.09; mono(g, a, -0.4, y, 0.036, BR.ink, 'left'); mono(g, b, 0.4, y, 0.04, BR.ink, 'right', 700); g.fillStyle = BR.line; g.fillRect(-0.4, y + 0.045, 0.8, 0.002); });
    mono(g, 'reclaimable rent', 0, 0.08, 0.028, BR.mute, 'center');
    sans(g, `${(0.075 * roll).toFixed(3)} SOL`, 0, 0.18, 0.1, BR.green, 'center', 700);
    g.restore();
    headline(g, t, 11.8, ['See what you can *reclaim*', 'before you sign anything.'], 0.42, 0.058);
  });
}
function s2Safe(g, k, t, S) {
  // slow push, 5.5 s, ease-in-out, on SOL-E and the list
  const cam = CAM.base(); CAM.dolly(cam, EASE.inOut(k), 1.04, 0.98);
  plane(g, S, cam, 0.6, (g) => nebula(g, S, t));
  plane(g, S, cam, 0, (g) => {
    headline(g, t, 15.05, ['Connect only', "when *you're ready.*"], -0.6, 0.078);
    const items = ['No connect needed to check', 'Non-custodial: you sign every tx', 'Connect only to sweep'];
    items.forEach((s, i) => { const ki = MOTION.at(t, 15.6 + i * 0.7, 0.45); if (ki <= 0) return; const y = -0.24 + i * 0.12;
      g.save(); g.globalAlpha = clamp(ki * 2); g.translate((1 - EASE.out(ki)) * 0.08, 0);
      checkMark(g, S, -0.38, y, 0.035, ki); sans(g, s, -0.32, y, 0.04, BR.ink, 'left', 500); g.restore(); });
    solE(g, S, 0, 0.36, 0.3, t, { wave: t > 17.8, armR: 0.9, look: [0, 0] });
  });
}
function s2End(g, k, t, S) {
  // slow push, 3.5 s, ease-out, on the logo
  const cam = CAM.base(); CAM.dolly(cam, EASE.out(k), 1.06, 1.0);
  plane(g, S, cam, 0.6, (g) => nebula(g, S, t));
  plane(g, S, cam, 0, (g) => endCard(g, S, t, 20.55, 'Paste. Check. Then decide.'));
}
const PROG = ['Dm7', 'Bbmaj7', 'Fmaj7', 'C'];
function score(ctx, out) {
  for (const [a, b] of spans('pad')) for (let tt = a; tt < b - 0.01; tt += bar(1)) pad(ctx, out, tt, Math.min(bar(1), b - tt) + 0.2, chord(chordAt(PROG, tt), 3, { open: true }), 0.05);
  for (const tt of beats('pulse', beat(1))) tick(ctx, out, tt, 0.06);
  for (const tt of beats('kick', beat(1))) kick(ctx, out, tt, 0.45);
  for (const tt of beats('hat', beat(0.5))) hat(ctx, out, tt, 0.035);
  for (const tt of beats('bass', beat(1))) bass(ctx, out, tt, beat(0.9), chord(chordAt(PROG, tt), 1)[0], 0.18, { cutoff: 700 });
  for (const tt of beats('arp', beat(0.5))) { const ns = chord(chordAt(PROG, tt), 4); pluck(ctx, out, tt, ns[Math.round(tt / beat(0.5)) % ns.length], 0.045); }
}
