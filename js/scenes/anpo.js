/**
 * RYVEKT Pixel Gallery - 1960 Anpo Protests (June 15, 1960, National Diet South Gate, Tokyo)
 * High-impact edition: pure ES Module Canvas 2D pixel art animation.
 * All rendering is a pure function of time `t` in [0, LOOP).
 *
 * Depiction policy: Depicts only architecture (National Diet Building), gates,
 * barbed-wire barricades, security trucks, dense crowd silhouettes, red flags,
 * placards, glowing lanterns, sweeping searchlights, water-cannon arcs, lighting,
 * and time progression. No depictions of fallen/injured persons.
 */

export const LOOP = 64;

const H = 120;
const NIGHT = '#0a1230';
const NIGHT_RGB = [0x0a, 0x12, 0x30];

// 4x4 Bayer ordered dithering threshold matrix
const BAYER4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

function hash(n) {
  let x = (n | 0) ^ 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x21f0aaad);
  x = Math.imul(x ^ (x >>> 15), 0x735a2d97);
  return ((x ^ (x >>> 15)) >>> 0) / 4294967296;
}

function clamp(v, lo = 0, hi = 1) {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a, b, f) {
  return a + (b - a) * f;
}

function smoothstep(e0, e1, x) {
  const f = clamp((x - e0) / (e1 - e0));
  return f * f * (3 - 2 * f);
}

function lerpRgb(c1, c2, f) {
  const t = clamp(f);
  return [
    Math.round(c1[0] + (c2[0] - c1[0]) * t),
    Math.round(c1[1] + (c2[1] - c1[1]) * t),
    Math.round(c1[2] + (c2[2] - c1[2]) * t),
  ];
}

function bayerPick(x, y, f, c0, c1) {
  const threshold = (BAYER4[y & 3][x & 3] + 0.5) / 16;
  return f > threshold ? c1 : c0;
}

function modLoop(rawT) {
  const m = rawT % LOOP;
  return m < 0 ? m + LOOP : m;
}

/**
 * Piecewise timeline mapping t (0..64s) to JST on June 15–16, 1960.
 */
const CLOCK_KEYS = [
  [0, 13 * 60],
  [16, 17 * 60 + 40],
  [28, 19 * 60],
  [42, 21 * 60 + 30],
  [54, 23 * 60 + 45],
  [60.5, 24 * 60 + 45],
  [64, 25 * 60],
];

export function clockAt(rawT) {
  const t = modLoop(rawT);
  let mins = CLOCK_KEYS[CLOCK_KEYS.length - 1][1];
  for (let i = 0; i < CLOCK_KEYS.length - 1; i++) {
    const [t0, m0] = CLOCK_KEYS[i];
    const [t1, m1] = CLOCK_KEYS[i + 1];
    if (t >= t0 && t <= t1) {
      mins = Math.round(lerp(m0, m1, (t - t0) / (t1 - t0)));
      break;
    }
  }
  const hh = Math.floor(mins / 60) % 24;
  const mm = mins % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

// Dramatic high-contrast sky/stone keyframes (Tokyo, June 15, 1960)
const SKY_KEYS = [
  { t: 0.0, top: NIGHT_RGB, up: [38, 86, 152], mid: [104, 154, 206], hor: [206, 222, 232], stone: [232, 228, 218], stoneShade: [148, 144, 138], tree: [30, 58, 38], road: [52, 54, 64] },
  { t: 14.0, top: NIGHT_RGB, up: [54, 66, 128], mid: [142, 118, 152], hor: [242, 158, 112], stone: [232, 202, 186], stoneShade: [136, 114, 112], tree: [26, 44, 34], road: [44, 44, 56] },
  { t: 24.0, top: NIGHT_RGB, up: [52, 28, 82], mid: [176, 56, 72], hor: [248, 108, 56], stone: [216, 134, 114], stoneShade: [98, 62, 74], tree: [20, 26, 32], road: [34, 30, 44] },
  { t: 32.0, top: NIGHT_RGB, up: [14, 20, 54], mid: [28, 32, 70], hor: [54, 46, 82], stone: [138, 144, 164], stoneShade: [64, 68, 92], tree: [12, 18, 30], road: [20, 22, 36] },
  { t: 54.0, top: NIGHT_RGB, up: [12, 18, 48], mid: [16, 22, 54], hor: [28, 34, 68], stone: [112, 118, 138], stoneShade: [52, 56, 78], tree: [10, 16, 28], road: [16, 20, 34] },
  { t: 64.0, top: NIGHT_RGB, up: NIGHT_RGB, mid: NIGHT_RGB, hor: NIGHT_RGB, stone: NIGHT_RGB, stoneShade: NIGHT_RGB, tree: NIGHT_RGB, road: NIGHT_RGB },
];

function samplePalette(t) {
  let k0 = SKY_KEYS[0];
  let k1 = SKY_KEYS[SKY_KEYS.length - 1];
  for (let i = 0; i < SKY_KEYS.length - 1; i++) {
    if (t >= SKY_KEYS[i].t && t <= SKY_KEYS[i + 1].t) {
      k0 = SKY_KEYS[i];
      k1 = SKY_KEYS[i + 1];
      break;
    }
  }
  const f = k1.t === k0.t ? 0 : (t - k0.t) / (k1.t - k0.t);
  return {
    top: lerpRgb(k0.top, k1.top, f),
    up: lerpRgb(k0.up, k1.up, f),
    mid: lerpRgb(k0.mid, k1.mid, f),
    hor: lerpRgb(k0.hor, k1.hor, f),
    stone: lerpRgb(k0.stone, k1.stone, f),
    stoneShade: lerpRgb(k0.stoneShade, k1.stoneShade, f),
    tree: lerpRgb(k0.tree, k1.tree, f),
    road: lerpRgb(k0.road, k1.road, f),
  };
}

function setPx(data, W, x, y, r, g, b) {
  const ix = x | 0;
  const iy = y | 0;
  if (ix < 0 || ix >= W || iy < 0 || iy >= H) return;
  const idx = (iy * W + ix) * 4;
  data[idx] = r;
  data[idx + 1] = g;
  data[idx + 2] = b;
  data[idx + 3] = 255;
}

function blendPx(data, W, x, y, r, g, b, alpha) {
  const ix = x | 0;
  const iy = y | 0;
  if (ix < 0 || ix >= W || iy < 0 || iy >= H) return;
  const idx = (iy * W + ix) * 4;
  const a = clamp(alpha);
  data[idx] = Math.round(data[idx] * (1 - a) + r * a);
  data[idx + 1] = Math.round(data[idx + 1] * (1 - a) + g * a);
  data[idx + 2] = Math.round(data[idx + 2] * (1 - a) + b * a);
  data[idx + 3] = 255;
}

function fillRectPx(data, W, x, y, w, h, rgb) {
  const x0 = Math.max(0, x | 0);
  const y0 = Math.max(0, y | 0);
  const x1 = Math.min(W, (x + w) | 0);
  const y1 = Math.min(H, (y + h) | 0);
  const r = rgb[0], g = rgb[1], b = rgb[2];
  for (let py = y0; py < y1; py++) {
    let idx = (py * W + x0) * 4;
    for (let px = x0; px < x1; px++) {
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = 255;
      idx += 4;
    }
  }
}

function fillCirclePx(data, W, cx, cy, rad, rgb, ditherAlpha = 1) {
  const r2 = rad * rad;
  const x0 = Math.max(0, Math.floor(cx - rad));
  const x1 = Math.min(W - 1, Math.ceil(cx + rad));
  const y0 = Math.max(0, Math.floor(cy - rad));
  const y1 = Math.min(H - 1, Math.ceil(cy + rad));
  for (let py = y0; py <= y1; py++) {
    for (let px = x0; px <= x1; px++) {
      const dx = px - cx;
      const dy = py - cy;
      if (dx * dx + dy * dy <= r2) {
        if (ditherAlpha >= 1 || ditherAlpha > (BAYER4[py & 3][px & 3] + 0.5) / 16) {
          setPx(data, W, px, py, rgb[0], rgb[1], rgb[2]);
        }
      }
    }
  }
}

// Commanding National Diet Building (dominant centerpiece, crisp stepped pyramid)
function drawDietBuilding(data, W, baseY, stone, shade, nightLit, searchlightBoost) {
  const cx = Math.round(W * 0.5);
  const wingSpan = Math.round(W * 0.84);
  const halfWing = Math.floor(wingSpan / 2);
  const wingH = 22;
  const towerW = Math.max(28, Math.round(W * 0.20));
  const halfT = Math.floor(towerW / 2);

  const litStone = searchlightBoost > 0.1 ? lerpRgb(stone, [238, 244, 255], searchlightBoost * 0.36) : stone;
  const winColor = nightLit > 0.2 ? [255, 224, 134] : [38, 48, 66];
  const winDim = nightLit > 0.2 ? [152, 128, 84] : [52, 62, 80];
  const deepRecess = lerpRgb(shade, [14, 18, 30], 0.55);

  // Main symmetrical granite wings
  fillRectPx(data, W, cx - halfWing, baseY - wingH, wingSpan, wingH, litStone);
  fillRectPx(data, W, cx - halfWing - 1, baseY - wingH - 1, wingSpan + 2, 2, shade);
  fillRectPx(data, W, cx - halfWing, baseY - 3, wingSpan, 3, shade);

  // Prominent outer corner pavilions
  const pavW = Math.max(12, Math.round(wingSpan * 0.11));
  fillRectPx(data, W, cx - halfWing, baseY - wingH - 4, pavW, wingH + 4, litStone);
  fillRectPx(data, W, cx + halfWing - pavW, baseY - wingH - 4, pavW, wingH + 4, litStone);
  fillRectPx(data, W, cx - halfWing - 1, baseY - wingH - 5, pavW + 2, 2, shade);
  fillRectPx(data, W, cx + halfWing - pavW - 1, baseY - wingH - 5, pavW + 2, 2, shade);

  // Symmetrical window rows
  for (let row = 0; row < 3; row++) {
    const wy = baseY - 7 - row * 5;
    for (let dx = 4; dx < halfWing - 3; dx += 4) {
      if (dx < halfT + 2) continue;
      const cL = hash(dx * 7 + row * 19) > 0.24 ? winColor : winDim;
      const cR = hash(dx * 11 + row * 23) > 0.24 ? winColor : winDim;
      fillRectPx(data, W, cx - dx - 2, wy, 2, 3, cL);
      fillRectPx(data, W, cx + dx, wy, 2, 3, cR);
    }
  }

  // Central tower shaft (commanding height)
  const towerH = 29;
  fillRectPx(data, W, cx - halfT, baseY - wingH - towerH, towerW, wingH + towerH, litStone);
  fillRectPx(data, W, cx - halfT - 1, baseY - wingH - 2, towerW + 2, 2, shade);
  fillRectPx(data, W, cx - halfT - 1, baseY - wingH - 15, towerW + 2, 2, shade);
  fillRectPx(data, W, cx - halfT - 1, baseY - wingH - towerH, towerW + 2, 2, shade);

  // High-contrast upper colonnade pillars
  for (let px = cx - halfT + 3; px <= cx + halfT - 3; px += 4) {
    fillRectPx(data, W, px, baseY - wingH - 26, 2, 11, deepRecess);
    if (nightLit > 0.25) {
      setPx(data, W, px, baseY - wingH - 22, winColor[0], winColor[1], winColor[2]);
    }
  }

  // Grand arched central portico
  const portW = Math.max(14, Math.round(towerW * 0.64));
  fillRectPx(data, W, cx - Math.floor(portW / 2), baseY - 14, portW, 14, shade);
  fillRectPx(data, W, cx - Math.floor(portW / 2) + 2, baseY - 11, portW - 4, 11, deepRecess);
  if (nightLit > 0.2) {
    fillRectPx(data, W, cx - 3, baseY - 7, 6, 5, winColor);
  }

  // Iconic stepped pyramid roof dominating the skyline
  const pyrBaseY = baseY - wingH - towerH - 1;
  const pyrH = 16;
  const hiEdge = lerpRgb(litStone, [252, 250, 244], 0.55);
  for (let py = 0; py < pyrH; py++) {
    const w = Math.max(2, Math.round(towerW * (1 - py / pyrH)));
    const x0 = cx - Math.floor(w / 2);
    fillRectPx(data, W, x0, pyrBaseY - py, w, 1, py % 3 === 0 ? shade : litStone);
    setPx(data, W, x0, pyrBaseY - py, hiEdge[0], hiEdge[1], hiEdge[2]);
    setPx(data, W, x0 + w - 1, pyrBaseY - py, shade[0], shade[1], shade[2]);
  }
  // Finial & red aviation beacon
  fillRectPx(data, W, cx, pyrBaseY - pyrH - 3, 1, 4, shade);
  if (nightLit > 0.4) {
    setPx(data, W, cx, pyrBaseY - pyrH - 4, 255, 58, 48);
  }
}

// Solid black security/police truck forming the barricade wall behind the South Gate
function drawSecurityTruck(data, W, x, baseY, lightsOn, t, phase) {
  const body = [18, 22, 32];
  const cab = [28, 34, 48];
  const wheel = [10, 12, 18];
  const canvasTop = [44, 48, 60];

  fillRectPx(data, W, x, baseY - 11, 18, 6, canvasTop);
  fillRectPx(data, W, x, baseY - 5, 18, 4, body);
  // Cab
  fillRectPx(data, W, x - 6, baseY - 8, 6, 7, cab);
  fillRectPx(data, W, x - 5, baseY - 7, 4, 2, [118, 146, 178]);
  // Wheels
  fillRectPx(data, W, x - 4, baseY - 2, 3, 2, wheel);
  fillRectPx(data, W, x + 2, baseY - 2, 3, 2, wheel);
  fillRectPx(data, W, x + 12, baseY - 2, 3, 2, wheel);

  // Blazing headlights & blinking red roof beacon at night
  if (lightsOn) {
    fillRectPx(data, W, x - 6, baseY - 4, 1, 2, [255, 248, 198]);
    for (let dx = 1; dx <= 12; dx++) {
      blendPx(data, W, x - 6 - dx, baseY - 4, 255, 238, 162, 0.34 * (1 - dx / 13));
      blendPx(data, W, x - 6 - dx, baseY - 3, 255, 238, 162, 0.24 * (1 - dx / 13));
      blendPx(data, W, x - 6 - dx, baseY - 2, 255, 238, 162, 0.14 * (1 - dx / 13));
    }
    if (Math.sin(t * 7.8 + phase) > -0.1) {
      fillCirclePx(data, W, x - 3, baseY - 9, 2.2, [255, 58, 48], 0.55);
      setPx(data, W, x - 3, baseY - 9, 255, 120, 108);
    }
  }
}

// Thick, bold white sweeping searchlight beam slicing through night sky
function drawSearchlight(data, W, ox, oy, targetX, targetY, width, intensity) {
  if (intensity <= 0.02) return;
  const dx = targetX - ox;
  const dy = targetY - oy;
  const steps = Math.max(Math.abs(dx), Math.abs(dy), 1) | 0;
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const cx = ox + dx * f;
    const cy = oy + dy * f;
    const halfW = 1.0 + f * width;
    const alpha = intensity * (1 - f * 0.45) * 0.46;
    for (let wx = -Math.ceil(halfW); wx <= Math.ceil(halfW); wx++) {
      const falloff = 1 - Math.abs(wx) / (halfW + 0.6);
      if (falloff > 0) {
        blendPx(data, W, Math.round(cx + wx), Math.round(cy), 238, 246, 255, alpha * falloff);
      }
    }
  }
}

// Vivid white parabolic water-cannon arc & explosive mist spray
function drawWaterCannon(data, W, x0, y0, x1, y1, peakH, t, intensity, seed) {
  if (intensity <= 0.02) return;
  const steps = 54;
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const px = lerp(x0, x1, f);
    const arc = Math.sin(f * Math.PI) * peakH;
    const jitter = Math.sin(f * 28 - t * 22 + seed) * (0.35 + f * 1.6);
    const py = lerp(y0, y1, f) - arc + jitter;
    const rad = f > 0.72 ? 3.2 : f > 0.35 ? 2.1 : 1.3;
    const col = f > 0.75 ? [216, 238, 255] : [255, 255, 255];
    fillCirclePx(data, W, px, py, rad, col, intensity * (0.78 + 0.22 * (1 - f * 0.3)));
  }
  // Dramatic splash burst at impact zone
  for (let m = 0; m < 18; m++) {
    const mx = x1 + (hash(m * 17 + Math.floor(t * 14) + seed) - 0.5) * 20;
    const my = y1 - hash(m * 29 + Math.floor(t * 14) + seed) * 14;
    fillCirclePx(data, W, mx, my, 1.3, [238, 248, 255], 0.65 * intensity);
  }
}

// Coiled barbed-wire silhouette across the barricade fence
function drawBarbedWire(data, W, y, x0, x1) {
  const wire = [14, 16, 24];
  const glint = [132, 144, 162];
  for (let x = x0; x < x1; x++) {
    const wy = y + Math.round(Math.sin(x * 0.95) * 1.5);
    setPx(data, W, x, wy, wire[0], wire[1], wire[2]);
    if (x % 6 === 0) {
      setPx(data, W, x, wy - 1, glint[0], glint[1], glint[2]);
    }
  }
}

// Overwhelming surging crowd with red flags, large white 「安保反対」 placards, and red lantern sea
function drawCrowd(data, W, baseY, crowdDensity, nightLit, t) {
  if (crowdDensity <= 0.02) return;
  const sil1 = [12, 14, 24];
  const sil2 = [22, 24, 38];
  const crimson = [228, 36, 34];
  const whiteCard = [246, 244, 236];
  const ink = [20, 20, 28];

  // Dense foreground mass surging in a rhythmic zigzag wave
  const total = Math.floor(W * 1.45 * crowdDensity);
  for (let i = 0; i < total; i++) {
    const seed = hash(i * 53 + 11);
    const zigzag = Math.sin(t * 3.1 + Math.floor(i / 6) * 0.7) * 2.2;
    const px = Math.round(W * (0.01 + seed * 0.98) + zigzag * 0.5);
    const rowOff = (i % 4) * 3;
    const py = baseY + rowOff;
    const h = 7 + (i % 3);
    const bodyCol = (i & 1) === 0 ? sil1 : sil2;

    fillRectPx(data, W, px - 1, py - h + 2, 3, h, bodyCol);
    fillRectPx(data, W, px, py - h, 2, 2, bodyCol);
  }

  // Hero layer: towering red flags, large white placards, and sea of glowing red lanterns
  const flagCount = Math.floor(W * 0.14 * crowdDensity);
  for (let i = 0; i < flagCount; i++) {
    const u = (i + 0.5) / Math.max(1, flagCount) + (hash(i * 31) - 0.5) * 0.05;
    const px = Math.round(clamp(u, 0.04, 0.96) * W);
    const sway = Math.sin(t * 3.4 + i * 1.1) * 1.8;
    const py = baseY + (i % 3) * 2;
    const poleH = 16 + (i % 6);

    if (i % 3 === 0) {
      // Large white placard with bold dark horizontal/vertical strokes evoking 「安保反対」
      const bx = Math.round(px + sway * 0.7);
      const by = py - 8 - poleH;
      fillRectPx(data, W, bx, by + 6, 1, poleH, [72, 64, 56]);
      fillRectPx(data, W, bx - 6, by, 13, 7, whiteCard);
      // Dark crisp border
      fillRectPx(data, W, bx - 6, by, 13, 1, [164, 158, 148]);
      // 4 crisp glyph-like pixel marks
      fillRectPx(data, W, bx - 5, by + 2, 2, 3, ink);
      fillRectPx(data, W, bx - 2, by + 2, 2, 3, crimson);
      fillRectPx(data, W, bx + 1, by + 2, 2, 3, ink);
      fillRectPx(data, W, bx + 4, by + 2, 2, 3, crimson);
    } else {
      // Tall waving crimson protest flag
      const bx = Math.round(px + sway);
      const by = py - 9 - poleH;
      fillRectPx(data, W, bx, by, 1, poleH + 3, [58, 52, 48]);
      const wave = Math.sin(t * 5.2 + i) > 0 ? 0 : 1;
      fillRectPx(data, W, bx + 1, by, 8, 5, crimson);
      fillRectPx(data, W, bx + 7, by + wave, 3, 4, [186, 26, 26]);
      // White horizontal banner stripe
      fillRectPx(data, W, bx + 2, by + 2, 6, 1, [248, 224, 212]);
    }
  }

  // Sea of glowing red paper lanterns (chochin) from dusk through night
  if (nightLit > 0.16) {
    const lanternCount = Math.floor(W * 0.24 * crowdDensity);
    for (let i = 0; i < lanternCount; i++) {
      const lx = Math.round(W * (0.03 + hash(i * 47 + 5) * 0.94) + Math.sin(t * 2.8 + i) * 1.1);
      const ly = baseY - 9 - (i % 4) * 3;
      const pulse = 0.8 + 0.2 * Math.sin(t * 4.6 + i * 1.7);
      const redGlow = [252, 68, 48];
      const core = [255, 198, 128];
      fillCirclePx(data, W, lx, ly, 4.2, redGlow, 0.30 * nightLit * pulse);
      fillRectPx(data, W, lx - 1, ly - 1, 3, 3, redGlow);
      setPx(data, W, lx, ly, core[0], core[1], core[2]);
    }
  }
}

export function createScene(canvas) {
  let W = 180;
  let ctx = canvas.getContext('2d');
  let imgData = ctx.createImageData(W, H);

  function resize() {
    const css = canvas.clientWidth || 360;
    const scale = css < 640 ? 2 : css < 1800 ? 3 : 4;
    W = Math.max(140, Math.ceil(css / scale));
    canvas.width = W;
    canvas.height = H;
    if (canvas.style) {
      canvas.style.height = `${H * scale}px`;
    }
    ctx = canvas.getContext('2d');
    imgData = ctx.createImageData(W, H);
  }

  function render(rawT) {
    const t = modLoop(rawT);
    const data = imgData.data;
    const pal = samplePalette(t);
    const dietBaseY = 72;
    const fenceY = 85;
    const roadTop = 85;

    const nightLit = smoothstep(19.0, 28.0, t);
    const duskGlow = smoothstep(15.0, 24.0, t) * (1 - smoothstep(27.0, 34.0, t));
    const crowdDensity =
      lerp(0.45, 1.0, smoothstep(0.0, 12.0, t)) *
      (1 - smoothstep(46.0, 59.0, t) * 0.94);
    const waterActive = smoothstep(21.0, 24.0, t) * (1 - smoothstep(43.5, 47.0, t));
    const searchlightActive = smoothstep(25.0, 29.0, t) * (1 - smoothstep(50.0, 56.0, t));

    // 1. Sky with 4x4 Bayer dithering; top 3 rows locked to NIGHT (#0a1230)
    for (let y = 0; y < dietBaseY; y++) {
      const f = y / (dietBaseY - 1);
      let c0, c1, lf;
      if (f < 0.24) {
        c0 = pal.top; c1 = pal.up; lf = f / 0.24;
      } else if (f < 0.60) {
        c0 = pal.up; c1 = pal.mid; lf = (f - 0.24) / 0.36;
      } else {
        c0 = pal.mid; c1 = pal.hor; lf = (f - 0.60) / 0.40;
      }
      for (let x = 0; x < W; x++) {
        const rgb = y < 3 ? NIGHT_RGB : bayerPick(x, y, lf, c0, c1);
        setPx(data, W, x, y, rgb[0], rgb[1], rgb[2]);
      }
    }

    // 2. Night stars
    if (nightLit > 0.3) {
      for (let i = 0; i < 24; i++) {
        const sx = Math.floor(hash(i * 41 + 9) * W);
        const sy = 5 + Math.floor(hash(i * 37 + 3) * 26);
        const twinkle = 0.6 + 0.4 * Math.sin(t * 2.1 + i * 2.3);
        if (nightLit * twinkle > 0.5) {
          const b = Math.round(176 + 70 * twinkle);
          setPx(data, W, sx, sy, b - 10, b - 5, b);
        }
      }
    }

    // 3. Dramatic clouds catching sunset crimson
    const cloudCol = duskGlow > 0.15 ? [214, 78, 72] : nightLit > 0.5 ? [26, 32, 60] : [232, 236, 240];
    for (let i = 0; i < 5; i++) {
      const cx = ((hash(i * 23 + 2) * W + t * 0.55) % (W + 40)) - 20;
      const cy = 17 + (i % 3) * 8;
      fillCirclePx(data, W, cx, cy, 7 + (i % 2) * 3, cloudCol, 0.58);
      fillCirclePx(data, W, cx + 6, cy + 1, 5, cloudCol, 0.5);
    }

    // 4. Sweeping diagonal white searchlights behind the Diet Building
    if (searchlightActive > 0.02) {
      const s1X = W * (0.34 + 0.28 * Math.sin(t * 0.68));
      const s2X = W * (0.66 + 0.28 * Math.cos(t * 0.58 + 0.9));
      drawSearchlight(data, W, Math.round(W * 0.14), fenceY - 2, s1X, 4, 15, searchlightActive);
      drawSearchlight(data, W, Math.round(W * 0.86), fenceY - 2, s2X, 4, 15, searchlightActive);
    }

    // 5. Flanking Nagatacho tree silhouettes
    for (let x = 0; x < W; x++) {
      const edgeDist = Math.min(x, W - 1 - x);
      if (edgeDist < W * 0.14) {
        const crown = 11 + Math.round(Math.sin(x * 0.28) * 3 + Math.cos(x * 0.13) * 2.5);
        fillRectPx(data, W, x, dietBaseY - crown, 1, crown + 14, pal.tree);
      }
    }

    // 6. Commanding National Diet Building centerpiece
    drawDietBuilding(data, W, dietBaseY, pal.stone, pal.stoneShade, nightLit, searchlightActive);

    // 7. Courtyard & asphalt avenue
    for (let y = dietBaseY; y < H; y++) {
      const isRoad = y >= roadTop;
      const base = isRoad ? pal.road : lerpRgb(pal.stoneShade, [30, 34, 42], 0.5);
      for (let x = 0; x < W; x++) {
        let c = base;
        if (isRoad && ((x + y * 2) % 13 === 0)) {
          c = lerpRgb(base, NIGHT_RGB, 0.18);
        }
        setPx(data, W, x, y, c[0], c[1], c[2]);
      }
    }

    // Wet pavement red-and-white shimmer reflections at night
    if (nightLit > 0.2) {
      const refStrength = nightLit * (waterActive > 0.1 ? 0.65 : 0.34);
      for (let i = 0; i < 20; i++) {
        const rx = Math.round(W * (0.04 + hash(i * 61) * 0.92));
        const ry = roadTop + 3 + Math.floor(hash(i * 29) * (H - roadTop - 6));
        const rw = 4 + (i % 4) * 2;
        const rc = i % 2 === 0 ? [252, 74, 52] : [212, 232, 255];
        for (let dx = 0; dx < rw; dx++) {
          blendPx(data, W, rx + dx, ry, rc[0], rc[1], rc[2], refStrength * (0.65 + 0.35 * Math.sin(t * 3.5 + i)));
        }
      }
    }

    // 8. South Gate (南通用門), iron fence & coiled barbed wire
    const gateW = Math.max(28, Math.round(W * 0.22));
    const gateLeft = Math.round(W * 0.5 - gateW / 2);
    const gateRight = gateLeft + gateW;

    const fenceCol = [18, 22, 30];
    fillRectPx(data, W, 0, fenceY - 8, gateLeft, 1, fenceCol);
    fillRectPx(data, W, gateRight, fenceY - 8, W - gateRight, 1, fenceCol);
    fillRectPx(data, W, 0, fenceY - 2, gateLeft, 2, pal.stoneShade);
    fillRectPx(data, W, gateRight, fenceY - 2, W - gateRight, 2, pal.stoneShade);
    for (let x = 2; x < W; x += 3) {
      if (x > gateLeft - 1 && x < gateRight + 1) continue;
      fillRectPx(data, W, x, fenceY - 9, 1, 7, fenceCol);
    }
    drawBarbedWire(data, W, fenceY - 10, 0, gateLeft);
    drawBarbedWire(data, W, fenceY - 10, gateRight, W);

    // Stone gate pillars
    fillRectPx(data, W, gateLeft - 4, fenceY - 13, 5, 13, pal.stone);
    fillRectPx(data, W, gateRight, fenceY - 13, 5, 13, pal.stone);
    fillRectPx(data, W, gateLeft - 5, fenceY - 14, 7, 1, pal.stoneShade);
    fillRectPx(data, W, gateRight - 1, fenceY - 14, 7, 1, pal.stoneShade);

    if (nightLit > 0.15) {
      const lamp = [255, 228, 148];
      fillCirclePx(data, W, gateLeft - 2, fenceY - 16, 4.2, lamp, 0.28 * nightLit);
      fillCirclePx(data, W, gateRight + 2, fenceY - 16, 4.2, lamp, 0.28 * nightLit);
      fillRectPx(data, W, gateLeft - 3, fenceY - 16, 2, 2, lamp);
      fillRectPx(data, W, gateRight + 1, fenceY - 16, 2, 2, lamp);
    }

    // 9. Solid wall of black security trucks blocking the South Gate
    const truckXs = [gateLeft - 22, gateLeft - 2, Math.round(W * 0.5) + 4, gateRight + 12];
    for (let i = 0; i < truckXs.length; i++) {
      drawSecurityTruck(data, W, truckXs[i], fenceY + 2, nightLit > 0.22, t, i * 1.9);
    }

    // 10. Bold white parabolic water-cannon arcs blasting out from the gate
    if (waterActive > 0.02) {
      drawWaterCannon(data, W, gateLeft + 8, fenceY - 7, W * 0.22, roadTop + 13, 24, t, waterActive, 1);
      drawWaterCannon(data, W, gateRight - 8, fenceY - 7, W * 0.78, roadTop + 14, 26, t, waterActive, 2);
    }

    // 11. Foreground sea of demonstrators with red flags, white 「安保反対」 placards & red lanterns
    drawCrowd(data, W, roadTop + 16, crowdDensity, nightLit, t);

    // 12. Foreground diagonal searchlight wash cutting across crowd at night
    if (searchlightActive > 0.05) {
      drawSearchlight(data, W, Math.round(W * 0.5), fenceY - 6, W * (0.28 + 0.16 * Math.sin(t * 0.9)), H - 4, 18, searchlightActive * 0.45);
    }

    // 13. Streetlamps framing left and right foreground
    const lampXs = [Math.round(W * 0.06), Math.round(W * 0.94)];
    for (const lx of lampXs) {
      fillRectPx(data, W, lx, roadTop - 18, 2, 34, [18, 22, 32]);
      fillRectPx(data, W, lx - 2, roadTop - 19, 6, 1, [18, 22, 32]);
      if (nightLit > 0.15) {
        fillCirclePx(data, W, lx + 1, roadTop - 17, 6.0, [255, 222, 138], 0.24 * nightLit);
        fillRectPx(data, W, lx, roadTop - 18, 2, 2, [255, 244, 196]);
      }
    }

    // 14. Smooth 4x4 Bayer dissolve to NIGHT (#0a1230) at loop start (t<2.0) and end (t>60.5)
    let fade = 0;
    if (t < 2.0) fade = 1 - t / 2.0;
    else if (t > 60.5) fade = (t - 60.5) / (LOOP - 60.5);
    if (fade > 0) {
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const threshold = (BAYER4[y & 3][x & 3] + 0.5) / 16;
          if (fade > threshold) {
            setPx(data, W, x, y, NIGHT_RGB[0], NIGHT_RGB[1], NIGHT_RGB[2]);
          }
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);
  }

  resize();
  return { render, resize };
}
