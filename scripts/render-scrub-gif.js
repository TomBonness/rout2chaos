// scripts/render-scrub-gif.js
//
// Generates public/scrub.gif — a 4-second looped scrub of the bifurcation
// diagram "filling in" as r sweeps across the chaos onset (r∞ ≈ 3.5699).
//
// Self-contained: pure JS + gifenc, no headless browser, no native deps.
// This keeps `npm ci` on AWS Amplify free of a Chromium download (the plan's
// documented contingency), while still producing the tweet asset.
//
// Usage:
//   node scripts/render-scrub-gif.js           # no-op if public/scrub.gif exists
//   node scripts/render-scrub-gif.js --force   # regenerate
//
// The GIF is committed to the repo; Amplify serves it as a static file.

const fs = require('fs');
const path = require('path');
const { GIFEncoder, quantize, applyPalette } = require('gifenc');

const OUT = path.join(__dirname, '..', 'public', 'scrub.gif');
const FORCE = process.argv.includes('--force');

// CI-safe no-op: the committed GIF is what Amplify serves.
if (fs.existsSync(OUT) && !FORCE) {
  console.log('public/scrub.gif already exists — skipping (pass --force to regenerate).');
  process.exit(0);
}

// --- Logistic map math (inline port of utils/logistic.ts) ---
function f(x, r) {
  return r * x * (1 - x);
}

function orbit(x0, r, transient, plot) {
  let x = x0;
  for (let i = 0; i < transient; i++) {
    x = f(x, r);
    if (!Number.isFinite(x)) return new Array(plot).fill(NaN);
  }
  const out = new Array(plot);
  for (let i = 0; i < plot; i++) {
    x = f(x, r);
    out[i] = Number.isFinite(x) ? x : NaN;
  }
  return out;
}

// --- Render config ---
const W = 600;
const H = 400;
const R_MIN = 2.5;
const R_MAX = 4.0;
const RBINS = 1024;
const TRANSIENT = 1000;
const PLOT = 50;
const X0 = 0.5;
const FRAMES = 40;
const DELAY_MS = 100; // 40 × 100ms = 4s loop
const ONSET = 3.569945672;

// Precompute the full sweep once
console.log('Computing bifurcation sweep (1024 bins × 1050 iterates)...');
const rValues = new Array(RBINS);
const columns = new Array(RBINS);
const span = R_MAX - R_MIN;
for (let i = 0; i < RBINS; i++) {
  const r = R_MIN + (span * i) / (RBINS - 1);
  rValues[i] = r;
  columns[i] = orbit(X0, r, TRANSIENT, PLOT);
}
console.log('Sweep complete.');

// Layout
const marginX = 40;
const rightMargin = 16;
const topMargin = 16;
const bottomMargin = 40;
const plotW = W - marginX - rightMargin;
const plotH = H - topMargin - bottomMargin;
const rToPx = (r) => marginX + ((r - R_MIN) / span) * plotW;
const vToPx = (v) => topMargin + (1 - v) * plotH;

// Ping-pong r across [R_MIN, R_MAX] for a seamless loop
// (frame 0 and frame FRAMES-1 both at R_MIN → empty diagram → seamless wrap).
function frameR(i) {
  const half = FRAMES / 2;
  const t = i < half ? i / (half - 1) : 1 - (i - half) / (half - 1);
  return R_MIN + span * t;
}

function renderFrame(rCurrent) {
  const buf = new Uint8Array(W * H * 4);
  // Paper background (#fcfbfa)
  for (let i = 0; i < W * H; i++) {
    buf[i * 4] = 252;
    buf[i * 4 + 1] = 251;
    buf[i * 4 + 2] = 250;
    buf[i * 4 + 3] = 255;
  }

  const setPx = (x, y, r, g, b) => {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || x >= W || y < 0 || y >= H) return;
    const idx = (y * W + x) * 4;
    buf[idx] = r;
    buf[idx + 1] = g;
    buf[idx + 2] = b;
    buf[idx + 3] = 255;
  };

  // Progressive reveal: only plot columns whose r ≤ rCurrent.
  // rValues is ascending, so we can stop at the cursor.
  const cutoff = rToPx(rCurrent);
  for (let i = 0; i < RBINS; i++) {
    const xPx = rToPx(rValues[i]);
    if (xPx > cutoff + 0.5) break;
    const col = columns[i];
    for (let j = 0; j < col.length; j++) {
      const v = col[j];
      if (Number.isFinite(v)) setPx(xPx, vToPx(v), 0, 0, 0);
    }
  }

  // Red cursor at rCurrent (#e62217)
  const cx = Math.round(rToPx(rCurrent));
  for (let y = Math.round(topMargin); y < topMargin + plotH; y++) {
    setPx(cx, y, 230, 34, 23);
  }

  // Black hairline frame
  for (let x = marginX; x <= marginX + plotW; x++) {
    setPx(x, topMargin, 0, 0, 0);
    setPx(x, topMargin + plotH, 0, 0, 0);
  }
  for (let y = topMargin; y <= topMargin + plotH; y++) {
    setPx(marginX, y, 0, 0, 0);
    setPx(marginX + plotW, y, 0, 0, 0);
  }

  return buf;
}

console.log(`Rendering ${FRAMES} frames (${FRAMES * DELAY_MS}ms loop)...`);
const gif = GIFEncoder();
for (let i = 0; i < FRAMES; i++) {
  const r = frameR(i);
  const rgba = renderFrame(r);
  const palette = quantize(rgba, 256);
  const index = applyPalette(rgba, palette);
  gif.writeFrame(index, W, H, { palette, delay: DELAY_MS });
  if ((i + 1) % 10 === 0) {
    const atOnset = r >= ONSET - 0.01 && r <= ONSET + 0.01;
    console.log(`  frame ${i + 1}/${FRAMES}  r=${r.toFixed(4)}${atOnset ? '  ← chaos onset' : ''}`);
  }
}
gif.finish();

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, Buffer.from(gif.bytes()));
const sizeKB = (fs.statSync(OUT).size / 1024).toFixed(1);
console.log(`Wrote ${OUT} (${sizeKB} KB, ${FRAMES} frames, ${(FRAMES * DELAY_MS) / 1000}s loop)`);
