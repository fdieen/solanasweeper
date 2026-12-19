// ---------- SolanaSweeper brand kit (shared by the three Shorts) ----------
const BR = { bg: '#07090C', ink: '#F2F4F7', green: '#14F195', purple: '#9945FF', dim: '#2A2F3A', card: '#11141C', line: '#262B36', mute: '#8A91A0', red: '#FF5C7A' };
const HALF_H = () => 1920 / 1080 / 2;   // world half-height for 9:16

function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function mono(g, str, x, y, size, color, align = 'center', weight = 400, alpha = 1) {
  if (alpha <= 0) return;
  g.save(); g.scale(0.01, 0.01); g.globalAlpha *= alpha; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle';
  setType(g, TYPE, 'mono', size * 100, { short: 200, weight }); g.fillText(str, x * 100, y * 100); g.restore();
}
function sans(g, str, x, y, size, color, align = 'center', weight = 700, alpha = 1) {
  if (alpha <= 0) return;
  g.save(); g.scale(0.01, 0.01); g.globalAlpha *= alpha; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle';
  setType(g, TYPE, 'display', size * 100, { short: 200, weight }); g.fillText(str, x * 100, y * 100); g.restore();
}
// a headline of lines; words wrapped in *stars* are green. Each line rises in, staggered from t0.
function headline(g, t, t0, lines, y, size, o = {}) {
  const gap = size * 1.18;
  lines.forEach((ln, i) => {
    const k = MOTION.at(t, t0 + i * (o.stagger ?? 0.18), o.dur ?? 0.45), e = MOTION.back(EASE.out(k), 1.2);
    if (k <= 0) return;
    const yy = y + i * gap + (1 - e) * size * 0.6;
    g.save(); g.globalAlpha = clamp(k * 2) * (o.alpha ?? 1);
    // measure parts to colour starred words
    g.save(); g.scale(0.01, 0.01); setType(g, TYPE, 'display', size * 100, { short: 200, weight: 700 });
    const parts = ln.split(/(\*[^*]+\*)/).filter(Boolean).map(p => ({ s: p.replace(/\*/g, ''), hi: p.startsWith('*') }));
    const widths = parts.map(p => g.measureText(p.s).width / 100); g.restore();
    let x = -widths.reduce((a, b) => a + b, 0) / 2;
    parts.forEach((p, j) => { sans(g, p.s, x, yy, size, p.hi ? BR.green : BR.ink, 'left'); x += widths[j]; });
    g.restore();
  });
}
function nebula(g, S, t) {
  const H = HALF_H() + 0.4, W = 0.9;
  g.fillStyle = BR.bg; g.fillRect(-W, -H, 2 * W, 2 * H);
  const blob = (x, y, r, c, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c + a); gr.addColorStop(1, c + '00'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
  blob(-0.38 + 0.05 * Math.sin(t * 0.3), -0.62, 0.95, '#9945FF', '40');
  blob(0.42, 0.62 + 0.05 * Math.cos(t * 0.25), 0.95, '#14F195', '26');
  const stars = starField();
  for (const [sx, sy, sr, sp] of stars) { g.globalAlpha = 0.25 + 0.35 * noise1(sp * 10 + t * 0.6); g.fillStyle = '#cfd6ff'; g.beginPath(); g.arc(sx, sy, sr, 0, TAU); g.fill(); }
  g.globalAlpha = 1;
}
const starField = lazy(() => { const r = rng(42); return Array.from({ length: 90 }, () => [(r() - 0.5) * 1.6, (r() - 0.5) * 2.6, 0.0012 + r() * 0.002, r()]); });

// SOL-E: white TV-head robot, dark screen, green glowing eyes, purple antenna. s = head width.
function solE(g, S, x, y, s, t, o = {}) {
  const bob = Math.sin(t * 2.4) * s * 0.03, ph = (t * 0.7) % 3.1, blink = ph < 0.12 ? 0.15 : 1;
  const lx = (o.look?.[0] ?? 0) * s * 0.06, ly = (o.look?.[1] ?? 0) * s * 0.05;
  g.save(); g.translate(x, y + bob); g.rotate(o.tilt ?? 0); g.globalAlpha *= o.alpha ?? 1;
  // body + arms
  g.fillStyle = '#E6E8EE'; rr(g, -s * 0.28, s * 0.42, s * 0.56, s * 0.42, s * 0.12); g.fill();
  g.fillStyle = '#C9CDD6'; rr(g, -s * 0.08, s * 0.36, s * 0.16, s * 0.1, s * 0.03); g.fill();
  g.strokeStyle = '#E6E8EE'; g.lineCap = 'round'; g.lineWidth = s * 0.09;
  const wave = o.wave ? Math.sin(t * 9) * 0.5 : 0, armL = o.armL ?? 0.3, armR = (o.armR ?? 0.3) + wave;
  g.beginPath(); g.moveTo(-s * 0.28, s * 0.52); g.lineTo(-s * 0.28 - Math.cos(armL) * s * 0.26, s * 0.52 + Math.sin(armL) * s * 0.26); g.stroke();
  g.beginPath(); g.moveTo(s * 0.28, s * 0.52); g.lineTo(s * 0.28 + Math.cos(armR) * s * 0.26, s * 0.52 - Math.sin(armR) * s * 0.26); g.stroke();
  // antenna
  g.strokeStyle = '#D9DCE3'; g.lineWidth = s * 0.035; g.beginPath(); g.moveTo(0, -s * 0.38); g.lineTo(s * 0.1, -s * 0.62); g.stroke();
  g.save(); g.shadowColor = BR.purple; g.shadowBlur = S.u * s * 0.25; g.fillStyle = BR.purple; g.beginPath(); g.arc(s * 0.1, -s * 0.65, s * 0.065, 0, TAU); g.fill(); g.restore();
  // head + screen
  g.fillStyle = '#F4F5F7'; rr(g, -s / 2, -s * 0.4, s, s * 0.8, s * 0.17); g.fill();
  g.fillStyle = '#0A0D13'; rr(g, -s * 0.4, -s * 0.3, s * 0.8, s * 0.6, s * 0.11); g.fill();
  // eyes
  g.save(); g.shadowColor = BR.green; g.shadowBlur = S.u * s * 0.18; g.fillStyle = BR.green;
  const ew = s * 0.13, eh = s * 0.2 * blink * (o.squint ? 0.45 : 1);
  for (const ex of [-0.15, 0.15]) { rr(g, ex * s - ew / 2 + lx, -eh / 2 + ly, ew, eh, ew * 0.45); g.fill(); }
  g.restore();
  g.restore();
}
// a token account row; k: 0..1 entry, closeK: 0..1 closing
function tokenCard(g, S, x, y, w, name, o = {}) {
  const h = o.h ?? 0.125, k = o.k ?? 1, ck = o.closeK ?? 0;
  if (k <= 0 || ck >= 1) return;
  g.save(); g.translate(x, y); const sc = (0.85 + 0.15 * MOTION.back(k, 1.4)) * (1 - 0.6 * EASE.in(ck)); g.scale(sc, sc);
  g.globalAlpha *= clamp(k * 2) * (1 - EASE.in(ck));
  g.fillStyle = BR.card; rr(g, -w / 2, -h / 2, w, h, 0.02); g.fill();
  g.strokeStyle = o.hi ? BR.green : BR.line; g.lineWidth = 0.003; g.stroke();
  const hue = hash1(name.length * 7 + name.charCodeAt(1)) * 360;
  g.fillStyle = `hsl(${hue},60%,55%)`; g.beginPath(); g.arc(-w / 2 + 0.06, 0, 0.034, 0, TAU); g.fill();
  mono(g, name, -w / 2 + 0.115, -0.019, 0.036, BR.ink, 'left', 700);
  mono(g, o.sub ?? 'balance 0', -w / 2 + 0.115, 0.026, 0.025, BR.mute, 'left');
  if (o.right) mono(g, o.right, w / 2 - 0.035, 0, 0.03, o.rightColor ?? BR.ink, 'right', 700);
  if (o.lock != null && o.lock > 0) {
    const a = clamp(o.lock * 2); g.save(); g.globalAlpha *= a;
    const px = w / 2 - 0.022, pw = 0.33, e = MOTION.back(EASE.out(clamp(o.lock)), 1.6);
    g.translate(px - pw / 2, 0); g.scale(e, e);
    g.fillStyle = 'rgba(20,241,149,0.13)'; rr(g, -pw / 2, -0.03, pw, 0.06, 0.03); g.fill();
    mono(g, o.lockText ?? '0.002 SOL', 0, 0, 0.026, BR.green, 'center', 700);
    g.restore();
  }
  g.restore();
}
function solCoin(g, S, x, y, r, o = {}) {
  g.save(); g.translate(x, y); g.globalAlpha *= o.alpha ?? 1;
  const gr = g.createLinearGradient(-r, -r, r, r); gr.addColorStop(0, BR.purple); gr.addColorStop(1, BR.green);
  g.shadowColor = BR.green; g.shadowBlur = S.u * r * 0.6; g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.shadowBlur = 0;
  g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = r * 0.08; g.beginPath(); g.arc(0, 0, r * 0.78, 0, TAU); g.stroke();
  mono(g, 'SOL', 0, r * 0.04, r * 0.55, '#07090C', 'center', 700);
  g.restore();
}
function walletIcon(g, S, x, y, w, glow = 0) {
  const h = w * 0.72; g.save(); g.translate(x, y);
  if (glow > 0) { g.shadowColor = BR.green; g.shadowBlur = S.u * w * 0.4 * glow; }
  g.fillStyle = '#1A1F2B'; rr(g, -w / 2, -h / 2, w, h, w * 0.12); g.fill(); g.shadowBlur = 0;
  g.strokeStyle = BR.purple; g.lineWidth = w * 0.035; g.stroke();
  g.fillStyle = '#242A38'; rr(g, w * 0.12, -h * 0.17, w * 0.38, h * 0.34, w * 0.07); g.fill();
  g.fillStyle = BR.green; g.beginPath(); g.arc(w * 0.27, 0, w * 0.05, 0, TAU); g.fill();
  g.restore();
}
function pill(g, S, str, x, y, size, fg, bg, k = 1, stroke = null) {
  if (k <= 0) return;
  g.save(); g.scale(0.01, 0.01); setType(g, TYPE, 'mono', size * 100, { short: 200, weight: 700 }); const w = g.measureText(str).width / 100; g.restore();
  const pw = w + size * 1.4, ph = size * 2.1, e = MOTION.back(EASE.out(k), 1.4);
  g.save(); g.translate(x, y); g.scale(e, e); g.globalAlpha *= clamp(k * 2);
  g.fillStyle = bg; rr(g, -pw / 2, -ph / 2, pw, ph, ph / 2); g.fill();
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = 0.003; g.stroke(); }
  mono(g, str, 0, 0, size, fg, 'center', 700); g.restore();
}
// the shared end card: SOL-E, wordmark, URL pill, one promise line
function endCard(g, S, t, t0, promise) {
  const k = (d, dur = 0.5) => MOTION.at(t, t0 + d, dur);
  solE(g, S, 0, -0.36 + (1 - EASE.out(k(0))) * 0.15, 0.3, t, { alpha: clamp(k(0) * 2), wave: true, armR: 0.9 });
  const kk = k(0.25);
  g.save(); g.globalAlpha = clamp(kk * 2);
  g.save(); g.scale(0.01, 0.01); setType(g, TYPE, 'display', 9, { short: 200, weight: 700 }); const w1 = g.measureText('Solana').width / 100, w2 = g.measureText('Sweeper').width / 100; g.restore();
  const x0 = -(w1 + w2) / 2, yy = 0.03 + (1 - EASE.out(kk)) * 0.05;
  sans(g, 'Solana', x0, yy, 0.09, BR.ink, 'left'); sans(g, 'Sweeper', x0 + w1, yy, 0.09, BR.green, 'left');
  g.restore();
  pill(g, S, 'solanasweeper.com', 0, 0.17, 0.042, '#07090C', BR.green, k(0.55));
  const kp = k(0.9); if (kp > 0) sans(g, promise, 0, 0.3, 0.038, BR.mute, 'center', 500, clamp(kp * 2));
}
