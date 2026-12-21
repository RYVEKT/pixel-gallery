/**
 * RYVEKT Pixel Gallery - Attack on Pearl Harbor (December 7, 1941, Oahu HST)
 * High-impact edition: pure ES Module Canvas 2D pixel art animation.
 * All rendering is a pure function of time `t` in [0, LOOP).
 *
 * Depiction policy: Depicts only architecture, terrain, ships, aircraft,
 * flags, torpedo wakes, water columns, anti-aircraft tracers/flak, smoke plumes,
 * lighting, and time progression. No depictions of fallen/injured persons.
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
 * Piecewise timeline mapping t (0..64s) to Hawaii Standard Time on 1941-12-07.
 */
const CLOCK_KEYS = [
  [0, 6 * 60],
  [14, 7 * 60 + 45],
  [18, 7 * 60 + 55],
  [24, 8 * 60 + 10],
  [32, 8 * 60 + 54],
  [40, 9 * 60 + 45],
  [44, 10 * 60],
  [54, 15 * 60 + 30],
  [60.5, 17 * 60 + 55],
  [64, 18 * 60 + 30],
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

// High-contrast Hawaiian sky/sea keyframes
const SKY_KEYS = [
  { t: 0.0, top: NIGHT_RGB, up: [18, 30, 72], mid: [48, 58, 106], hor: [128, 92, 104], wat: [16, 30, 68], wHi: [84, 82, 118], mFar: [28, 36, 68], mNear: [18, 28, 52] },
  { t: 8.0, top: NIGHT_RGB, up: [28, 66, 132], mid: [96, 132, 178], hor: [244, 178, 118], wat: [24, 68, 122], wHi: [176, 146, 124], mFar: [48, 72, 108], mNear: [28, 58, 68] },
  { t: 14.5, top: NIGHT_RGB, up: [32, 92, 172], mid: [92, 162, 224], hor: [212, 232, 244], wat: [18, 78, 138], wHi: [124, 192, 232], mFar: [52, 96, 128], mNear: [28, 74, 66] },
  { t: 24.0, top: NIGHT_RGB, up: [42, 68, 124], mid: [132, 108, 112], hor: [232, 134, 82], wat: [26, 48, 84], wHi: [194, 112, 74], mFar: [52, 60, 82], mNear: [30, 40, 48] },
  { t: 34.0, top: NIGHT_RGB, up: [36, 68, 126], mid: [108, 118, 146], hor: [208, 156, 122], wat: [24, 54, 92], wHi: [148, 126, 108], mFar: [48, 64, 88], mNear: [28, 44, 50] },
  { t: 46.0, top: NIGHT_RGB, up: [38, 86, 152], mid: [106, 152, 198], hor: [210, 206, 192], wat: [22, 68, 112], wHi: [126, 168, 202], mFar: [54, 82, 112], mNear: [32, 60, 62] },
  { t: 55.5, top: NIGHT_RGB, up: [52, 46, 102], mid: [164, 78, 88], hor: [248, 128, 68], wat: [28, 34, 72], wHi: [212, 104, 68], mFar: [52, 38, 68], mNear: [28, 22, 46] },
  { t: 60.5, top: NIGHT_RGB, up: [20, 24, 62], mid: [66, 38, 76], hor: [158, 72, 68], wat: [16, 20, 48], wHi: [102, 52, 58], mFar: [26, 22, 50], mNear: [14, 16, 38] },
  { t: 64.0, top: NIGHT_RGB, up: NIGHT_RGB, mid: NIGHT_RGB, hor: NIGHT_RGB, wat: NIGHT_RGB, wHi: NIGHT_RGB, mFar: NIGHT_RGB, mNear: NIGHT_RGB },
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
    wat: lerpRgb(k0.wat, k1.wat, f),
    wHi: lerpRgb(k0.wHi, k1.wHi, f),
    mFar: lerpRgb(k0.mFar, k1.mFar, f),
    mNear: lerpRgb(k0.mNear, k1.mNear, f),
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

function drawLinePx(data, W, x0, y0, x1, y1, rgb, alpha = 1) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const steps = Math.max(Math.abs(dx), Math.abs(dy), 1) | 0;
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const px = Math.round(x0 + dx * f);
    const py = Math.round(y0 + dy * f);
    if (alpha >= 1) setPx(data, W, px, py, rgb[0], rgb[1], rgb[2]);
    else blendPx(data, W, px, py, rgb[0], rgb[1], rgb[2], alpha);
  }
}

// Mountain ridge generators (Koolau Range east/right, Waianae Range west/left)
function koolauHeight(u) {
  const ridge =
    Math.sin(u * 13.0 + 0.5) * 5.2 +
    Math.sin(u * 27.0 + 1.1) * 2.4 +
    Math.sin(u * 51.0) * 1.1;
  const env = smoothstep(0.30, 0.56, u) * (1 - 0.14 * smoothstep(0.86, 1.0, u));
  return Math.max(0, (13.5 + ridge) * env);
}

function waianaeHeight(u) {
  const ridge =
    Math.sin(u * 9.5 + 2.0) * 4.2 +
    Math.sin(u * 20.0 + 0.4) * 1.9 +
    Math.sin(u * 39.0 + 1.0) * 0.9;
  const env = smoothstep(0.0, 0.16, u) * (1 - smoothstep(0.35, 0.62, u));
  return Math.max(0, (11.5 + ridge) * env);
}

// Larger, unmistakable Japanese aircraft sprite with bold red Hinomaru marking
function drawAircraft(data, W, x, y, type, dir, pitch = 0, t = 0) {
  const ix = Math.round(x);
  const iy = Math.round(y);
  const s = dir >= 0 ? 1 : -1;
  const body = type === 'kate' ? [44, 62, 46] : type === 'val' ? [184, 186, 174] : [156, 162, 150];
  const dark = [24, 30, 28];
  const red = [232, 34, 30]; // Bold Hinomaru red
  const prop = [242, 246, 250];

  // Speed streaks behind diving aircraft
  if (Math.abs(pitch) > 0.25) {
    drawLinePx(data, W, ix - s * 7, iy - Math.round(pitch * 6), ix - s * 14, iy - Math.round(pitch * 13), [240, 244, 248], 0.55);
  }

  // Main fuselage (pitched when diving)
  for (let d = -5; d <= 5; d++) {
    const px = ix + s * d;
    const py = iy + Math.round(d * pitch * 0.45);
    setPx(data, W, px, py, body[0], body[1], body[2]);
    setPx(data, W, px, py + 1, dark[0], dark[1], dark[2]);
  }
  // High-contrast vertical tail fin
  const tx = ix - s * 5;
  const ty = iy - Math.round(5 * pitch * 0.45);
  fillRectPx(data, W, tx, ty - 2, 2, 3, body);
  // Spinning nose propeller glint
  const nx = ix + s * 6;
  const ny = iy + Math.round(6 * pitch * 0.45);
  if (Math.sin(t * 42 + x) > -0.2) {
    setPx(data, W, nx, ny - 1, prop[0], prop[1], prop[2]);
    setPx(data, W, nx, ny + 2, prop[0], prop[1], prop[2]);
  }
  setPx(data, W, nx, ny, dark[0], dark[1], dark[2]);

  // Bold wing silhouette
  if (type === 'kate') {
    fillRectPx(data, W, ix - 2, iy - 1, 5, 1, dark);
    fillRectPx(data, W, ix - 1, iy - 2, 3, 1, body);
    // Underslung torpedo silhouette
    fillRectPx(data, W, ix - 1, iy + 2, 4, 1, [64, 70, 78]);
  } else if (type === 'val') {
    fillRectPx(data, W, ix - 2, iy - 1, 5, 1, dark);
    setPx(data, W, ix, iy + 2, dark[0], dark[1], dark[2]); // Fixed gear
  } else {
    fillRectPx(data, W, ix - 1, iy - 1, 3, 1, dark);
  }

  // Unmistakable red Hinomaru dot on fuselage side
  fillRectPx(data, W, ix - s * 2, iy, 2, 2, red);
}

// Waving US flag on battleship stern/aft mast
function drawUSFlag(data, W, x, y, t) {
  // Flagpole
  fillRectPx(data, W, x, y - 5, 1, 7, [202, 206, 212]);
  const w1 = Math.sin(t * 6.5 + x) > 0 ? 0 : 1;
  // Blue canton
  fillRectPx(data, W, x + 1, y - 5, 2, 2, [34, 62, 138]);
  // Red & white stripes waving
  fillRectPx(data, W, x + 3, y - 5, 3, 1, [214, 48, 44]);
  fillRectPx(data, W, x + 3, y - 4 + w1, 3, 1, [242, 240, 232]);
  fillRectPx(data, W, x + 1, y - 3, 5, 1, [214, 48, 44]);
}

// High-impact Battleship silhouette (1.5x larger, crisp turrets, lattice masts, US flag)
function drawBattleship(data, W, cx, waterY, len, tilt, sinkAmt, isArizona, hasFire, fireLevel, firePhase, t) {
  const half = Math.floor(len / 2);
  const sink = Math.floor(sinkAmt * 5.0);
  const base = waterY - sink;

  const hullDark = [42, 50, 62];
  const hullMid = [86, 98, 114];
  const hullHi = [134, 146, 162];
  const bootTop = [148, 44, 42]; // Anti-fouling red waterline stripe
  const deckCol = [112, 102, 82]; // Teak deck
  const mastCol = [166, 174, 184];

  // Hull profile with clear bow flare and red boot-topping stripe
  for (let dx = -half; dx <= half; dx++) {
    const px = cx + dx;
    const edge = Math.abs(dx) - (half - 6);
    const bowLift = edge > 0 ? edge * 0.42 : 0;
    const tiltOff = tilt * (dx / half) * 3.0;
    const topY = Math.round(base - 6 - bowLift * 0.25 + tiltOff);
    const botY = waterY;
    for (let py = topY; py <= botY; py++) {
      if (py >= 0 && py < H) {
        let c = hullMid;
        if (py === topY) c = deckCol;
        else if (py === topY + 1) c = hullHi;
        else if (py >= waterY - 1) c = bootTop;
        else if (py >= topY + 4) c = hullDark;
        setPx(data, W, px, py, c[0], c[1], c[2]);
      }
    }
  }

  // Forward & aft main battery turrets (bold silhouette with long gun barrels)
  const turretSpecs = [
    { off: -0.34, dir: -1, elev: 0 },
    { off: -0.22, dir: -1, elev: 1 },
    { off: 0.23, dir: 1, elev: 1 },
    { off: 0.35, dir: 1, elev: 0 },
  ];
  for (const ts of turretSpecs) {
    const tx = cx + Math.round(len * ts.off);
    const tiltOff = Math.round(tilt * (ts.off * 2) * 3.0);
    const ty = base - 8 - ts.elev + tiltOff;
    fillRectPx(data, W, tx - 2, ty, 5, 3, hullHi);
    fillRectPx(data, W, tx - 2, ty + 2, 5, 1, hullDark);
    // Twin gun barrels
    fillRectPx(data, W, tx + ts.dir * 3, ty, 3, 1, mastCol);
  }

  // Central superstructure bridge & funnel
  const sLen = Math.max(11, Math.round(len * 0.26));
  const sx = cx - Math.floor(sLen / 2);
  fillRectPx(data, W, sx, base - 11, sLen, 5, hullMid);
  fillRectPx(data, W, sx + 2, base - 14, sLen - 4, 3, hullHi);
  // Dark bridge portholes / shadow band
  fillRectPx(data, W, sx + 3, base - 13, sLen - 6, 1, [26, 32, 42]);
  // Funnel
  fillRectPx(data, W, cx + 1, base - 17, 4, 6, hullDark);
  fillRectPx(data, W, cx + 1, base - 17, 4, 1, [24, 28, 36]);

  // Iconic twin lattice/cage masts (taller and crisper)
  const mastH = isArizona ? 22 : 18;
  const m1 = cx - Math.round(len * 0.14);
  const m2 = cx + Math.round(len * 0.13);
  for (let my = 1; my <= mastH; my++) {
    const py = base - 7 - my;
    if (py < waterY - 1 && py >= 4) {
      setPx(data, W, m1, py, mastCol[0], mastCol[1], mastCol[2]);
      if (my % 3 === 0 && my < mastH - 4) setPx(data, W, m1 - 1, py, hullDark[0], hullDark[1], hullDark[2]);
      if (my === mastH - 5 || my === mastH - 1) {
        fillRectPx(data, W, m1 - 2, py, 5, 1, mastCol); // Fighting top / crow's nest
      }
      if (my <= mastH - 3) {
        setPx(data, W, m2, py, mastCol[0], mastCol[1], mastCol[2]);
        if (my === mastH - 7 || my === mastH - 3) {
          fillRectPx(data, W, m2 - 1, py, 3, 1, mastCol);
        }
      }
    }
  }

  // Waving US flag on aft mast / stern
  if (sinkAmt < 0.85) {
    drawUSFlag(data, W, m2, base - 7 - (mastH - 4), t);
  }

  // Intense waterline fires (orange / yellow / white core)
  if (hasFire && fireLevel > 0.12) {
    const flick = 0.72 + 0.28 * Math.sin(t * 16 + firePhase * 5.2);
    const r = (isArizona ? 5.2 : 3.2) * fireLevel + flick * 2.2;
    const fx = cx + Math.sin(firePhase * 2.3 + t * 2.5) * 2.2;
    const fy = base - 7;
    fillCirclePx(data, W, fx, fy, r * 1.15, [196, 42, 24], 0.8);
    fillCirclePx(data, W, fx, fy - 1, r * 0.85, [242, 108, 28], 0.9);
    fillCirclePx(data, W, fx, fy - 1.5, r * 0.5, [255, 214, 78], 1);
  }
}

// Ford Island red-and-white checkerboard Historic S84 Control Tower (larger & sharper)
function drawFordIslandTower(data, W, x, baseY) {
  // Hangar silhouette beside tower
  fillRectPx(data, W, x - 20, baseY - 7, 16, 7, [54, 62, 74]);
  fillRectPx(data, W, x - 19, baseY - 8, 14, 1, [96, 106, 120]);
  // Hangar door recess
  fillRectPx(data, W, x - 17, baseY - 4, 10, 4, [28, 34, 42]);

  // Bold red & white checkerboard shaft
  for (let row = 0; row < 16; row++) {
    const py = baseY - 1 - row;
    const band = Math.floor(row / 3) & 1;
    for (let dx = 0; dx < 5; dx++) {
      const check = (dx >> 1) & 1;
      const isRed = (band ^ check) === 0;
      const c = isRed ? [216, 42, 38] : [242, 240, 232];
      setPx(data, W, x + dx, py, c[0], c[1], c[2]);
    }
  }
  // Observation cab
  fillRectPx(data, W, x - 1, baseY - 19, 7, 3, [240, 238, 230]);
  fillRectPx(data, W, x, baseY - 18, 5, 1, [24, 44, 72]);
  // Roof & beacon
  fillRectPx(data, W, x - 1, baseY - 20, 7, 1, [196, 38, 34]);
  setPx(data, W, x + 2, baseY - 22, 255, 224, 128);
}

// High-contrast billowing black smoke plume with fiery underside lighting
function drawSmokePlume(data, W, baseX, baseY, t, startT, intensity, windDir, seed, isHero) {
  if (t < startT || intensity <= 0.01) return;
  const age = t - startT;
  const puffs = Math.floor((isHero ? 26 : 16) + intensity * 16);
  const coreBlack = [12, 12, 16];
  const deepGrey = [28, 28, 34];
  const edgeGrey = [58, 56, 62];
  const emberGlow = [228, 86, 26];
  const hotGlow = [252, 164, 52];

  for (let i = 0; i < puffs; i++) {
    const frac = i / puffs;
    const hAge = Math.min(age, 16);
    const maxLift = (isHero ? 22 : 14) + hAge * (isHero ? 4.4 : 3.2) * (0.6 + intensity * 0.55);
    const rise = frac * maxLift;
    const wobble = Math.sin(t * 1.5 + i * 0.8 + seed) * (1.5 + frac * 4.0);
    const drift = Math.pow(frac, 1.25) * windDir * (isHero ? 44 : 26) + wobble;
    const px = baseX + drift;
    const py = baseY - rise;
    const rad = (isHero ? 4.0 : 2.6) + frac * (isHero ? 13.5 : 8.0) * (0.8 + intensity * 0.35);

    if (py + rad < 3 || py - rad > H) continue;
    const col = frac < 0.38 ? coreBlack : frac < 0.72 ? deepGrey : edgeGrey;
    const alpha = clamp((1 - frac * 0.36) * (0.82 + 0.18 * intensity));
    fillCirclePx(data, W, px, py, rad, col, alpha);

    // High-contrast fiery underside reflection near base of plume
    if (frac < 0.28 && intensity > 0.3) {
      const gx = px + (hash(i + seed * 19) - 0.5) * 4;
      const gy = py + rad * 0.28;
      fillCirclePx(data, W, gx, gy, rad * 0.55, emberGlow, 0.7 * intensity);
      if (isHero && frac < 0.14) {
        fillCirclePx(data, W, gx, gy + 1, rad * 0.3, hotGlow, 0.85 * intensity);
      }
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

    const horizonY = 64;
    const waterTop = 64;
    const fordY = 71;
    const rowY = 89;

    // Event curves (pure functions of t)
    const wave1 = smoothstep(14.5, 16.5, t) * (1 - smoothstep(28.5, 31.0, t));
    const wave2 = smoothstep(31.0, 33.0, t) * (1 - smoothstep(42.0, 44.5, t));
    const activeRaid = Math.max(wave1, wave2);
    const arizonaBlast = smoothstep(23.4, 24.1, t) * (1 - smoothstep(26.2, 29.0, t));
    const shawBlast = smoothstep(36.0, 36.6, t) * (1 - smoothstep(38.5, 40.5, t));
    const blastFlash = Math.max(arizonaBlast * 0.65, shawBlast * 0.28);

    // 1. Sky with 4x4 Bayer dithering; top 3 rows locked to NIGHT (#0a1230)
    for (let y = 0; y < horizonY; y++) {
      const f = y / (horizonY - 1);
      let c0, c1, lf;
      if (f < 0.24) {
        c0 = pal.top; c1 = pal.up; lf = f / 0.24;
      } else if (f < 0.60) {
        c0 = pal.up; c1 = pal.mid; lf = (f - 0.24) / 0.36;
      } else {
        c0 = pal.mid; c1 = pal.hor; lf = (f - 0.60) / 0.40;
      }
      if (blastFlash > 0.05 && f > 0.35) {
        c0 = lerpRgb(c0, [218, 84, 34], blastFlash * 0.45);
        c1 = lerpRgb(c1, [246, 128, 42], blastFlash * 0.65);
      }
      for (let x = 0; x < W; x++) {
        const rgb = y < 3 ? NIGHT_RGB : bayerPick(x, y, lf, c0, c1);
        setPx(data, W, x, y, rgb[0], rgb[1], rgb[2]);
      }
    }

    // 2. Pre-dawn / dusk stars
    const starVis = clamp(1 - smoothstep(4, 12, t) + smoothstep(56, 61, t));
    if (starVis > 0.05) {
      for (let i = 0; i < 30; i++) {
        const sx = Math.floor(hash(i * 31 + 3) * W);
        const sy = 5 + Math.floor(hash(i * 47 + 7) * 32);
        const twinkle = 0.6 + 0.4 * Math.sin(t * 2.5 + i * 1.9);
        if (starVis * twinkle > 0.45) {
          const b = Math.round(188 + 64 * twinkle);
          setPx(data, W, sx, sy, b - 12, b - 4, b);
        }
      }
    }

    // 3. Morning / sunset sun disk
    if (t >= 6 && t <= 16) {
      const p = (t - 6) / 10;
      const sx = Math.round(W * 0.80);
      const sy = Math.round(lerp(horizonY + 2, horizonY - 24, p));
      fillCirclePx(data, W, sx, sy, 6.2, [252, 206, 134], 0.9);
      fillCirclePx(data, W, sx, sy, 4.2, [255, 244, 206], 1);
    } else if (t >= 52 && t <= 61) {
      const p = (t - 52) / 9;
      const sx = Math.round(W * 0.18);
      const sy = Math.round(lerp(horizonY - 22, horizonY + 3, p));
      fillCirclePx(data, W, sx, sy, 6.5, [248, 114, 52], 0.92);
      fillCirclePx(data, W, sx, sy, 4.2, [255, 204, 118], 1);
    }

    // 4. Oahu trade-wind cumulus clouds
    const cloudTint = t > 50 ? [196, 114, 92] : t < 10 ? [136, 114, 136] : [238, 242, 244];
    const cloudShade = t > 50 ? [108, 56, 70] : [132, 152, 178];
    for (let i = 0; i < 6; i++) {
      const baseCx = ((hash(i * 19 + 5) * W + t * (0.45 + (i % 3) * 0.15)) % (W + 40)) - 20;
      const cy = 20 + (i % 3) * 8 + Math.floor(hash(i * 11) * 5);
      const cw = 14 + (i % 3) * 5;
      fillCirclePx(data, W, baseCx, cy, cw * 0.34, cloudShade, 0.72);
      fillCirclePx(data, W, baseCx - 3, cy - 1, cw * 0.28, cloudTint, 0.82);
      fillCirclePx(data, W, baseCx + 4, cy - 1, cw * 0.26, cloudTint, 0.82);
    }

    // 5. Mountain backdrops: Waianae Range (left) & Koolau Range (right)
    for (let x = 0; x < W; x++) {
      const u = x / W;
      const peak = Math.max(Math.round(waianaeHeight(u)), Math.round(koolauHeight(u)));
      for (let py = horizonY - peak; py < horizonY; py++) {
        const shade = py < horizonY - peak + 3 ? pal.mFar : pal.mNear;
        setPx(data, W, x, py, shade[0], shade[1], shade[2]);
      }
    }

    // 6. Pearl Harbor water surface (with blast glow reflection across harbor)
    for (let y = waterTop; y < H; y++) {
      const wf = (y - waterTop) / (H - waterTop);
      let base = lerpRgb(pal.wHi, pal.wat, Math.pow(wf, 0.6));
      if (blastFlash > 0.05) {
        base = lerpRgb(base, [224, 92, 32], blastFlash * (0.55 - wf * 0.3));
      }
      for (let x = 0; x < W; x++) {
        const wave = Math.sin(x * 0.19 + t * 1.6 + y * 0.7) * Math.cos(x * 0.05 - t * 0.7 + y * 0.3);
        let c = base;
        if (wave > 0.65) c = lerpRgb(base, pal.wHi, 0.38);
        else if (wave < -0.72) c = lerpRgb(base, NIGHT_RGB, 0.26);
        setPx(data, W, x, y, c[0], c[1], c[2]);
      }
    }

    // 7. Ford Island landmass & prominent red-white checkerboard control tower
    const fordLeft = Math.round(W * 0.12);
    const fordRight = Math.round(W * 0.88);
    for (let x = fordLeft; x <= fordRight; x++) {
      const edge = Math.min(x - fordLeft, fordRight - x);
      const landH = edge < 6 ? Math.ceil(edge * 0.65) : 4;
      fillRectPx(data, W, x, fordY - landH, 1, landH + 1, [42, 62, 46]);
      setPx(data, W, x, fordY, 114, 108, 86);
    }
    drawFordIslandTower(data, W, Math.round(W * 0.26), fordY - 2);

    // 8. White torpedo wakes racing straight toward Battleship Row during attacks
    if (activeRaid > 0.1) {
      const wakeTargets = [0.22, 0.50, 0.78];
      for (let i = 0; i < wakeTargets.length; i++) {
        const cyc = 2.8 + i * 0.55;
        const p = ((t + i * 1.07) % cyc) / cyc;
        const tx = Math.round(W * wakeTargets[i]);
        const startX = tx - 26 + i * 12;
        const startY = H - 10;
        const curX = Math.round(lerp(startX, tx, p));
        const curY = Math.round(lerp(startY, rowY + 3, p));
        drawLinePx(data, W, startX, startY, curX, curY, [238, 248, 255], 0.85 * activeRaid);
        drawLinePx(data, W, startX + 1, startY, curX + 1, curY, [186, 222, 246], 0.55 * activeRaid);
        // Leading foam head
        fillCirclePx(data, W, curX, curY, 1.3, [255, 255, 255], activeRaid);
      }
    }

    // 9. Larger Battleship Row (USS Oklahoma left, HERO USS Arizona center, USS Nevada right)
    const heroLen = Math.max(38, Math.round(W * 0.25));
    const sideLen = Math.max(28, Math.round(W * 0.18));

    const smokeArizona = smoothstep(23.5, 24.8, t) * (1 - smoothstep(58.5, 62.5, t));
    const smokeOklahoma = smoothstep(18.5, 21.5, t) * (1 - smoothstep(56.0, 62.0, t));
    const smokeNevada = smoothstep(32.0, 35.0, t) * (1 - smoothstep(56.0, 62.0, t));

    const ships = [
      { id: 'oklahoma', u: 0.20, y: rowY + 4, len: sideLen, tilt: 0.72 * smoothstep(18, 28, t), sink: 0.65 * smoothstep(18, 31, t), hero: false, fire: smokeOklahoma },
      { id: 'arizona', u: 0.52, y: rowY + 1, len: heroLen, tilt: -0.2 * smoothstep(24, 34, t), sink: 0.72 * smoothstep(24, 33, t), hero: true, fire: smokeArizona },
      { id: 'nevada', u: 0.83 + 0.04 * smoothstep(31, 41, t), y: rowY + 5, len: sideLen, tilt: 0.14 * smoothstep(33, 42, t), sink: 0.28 * smoothstep(33, 43, t), hero: false, fire: smokeNevada },
    ];

    for (let i = 0; i < ships.length; i++) {
      const s = ships[i];
      const cx = Math.round(W * s.u);
      drawBattleship(data, W, cx, s.y, s.len, s.tilt, s.sink, s.hero, s.fire > 0.2, s.fire, i * 1.9, t);

      // Bold harbor water reflections
      for (let ry = 1; ry <= 9; ry++) {
        const py = s.y + ry;
        if (py >= H - 5) break;
        const shift = Math.round(Math.sin(t * 2.4 + py * 0.85 + i) * 1.6);
        const span = Math.floor(s.len * (0.46 - ry * 0.032));
        for (let dx = -span; dx <= span; dx += 2) {
          const refCol = s.fire > 0.3 && ry < 6
            ? (ry < 3 ? [252, 168, 56] : [208, 72, 28])
            : lerpRgb(pal.wat, [64, 76, 94], 0.42 - ry * 0.035);
          setPx(data, W, cx + dx + shift, py, refCol[0], refCol[1], refCol[2]);
        }
      }
    }

    // 10. Anti-aircraft RED TRACER streaks slicing upward from battleships
    if (activeRaid > 0.1) {
      const tracerCount = wave2 > 0.2 ? 10 : 6;
      for (let i = 0; i < tracerCount; i++) {
        const shipIdx = i % ships.length;
        const ox = Math.round(W * ships[shipIdx].u) + ((i & 1) ? 8 : -8);
        const oy = rowY - 12;
        const ang = -1.25 + (hash(i * 37 + Math.floor(t * 4)) - 0.5) * 1.1;
        const prog = ((t * 2.6 + hash(i * 19)) % 1.0);
        const len1 = prog * 54;
        const len2 = Math.max(0, len1 - 14);
        const x1 = ox + Math.cos(ang) * len1;
        const y1 = oy + Math.sin(ang) * len1;
        const x2 = ox + Math.cos(ang) * len2;
        const y2 = oy + Math.sin(ang) * len2;
        drawLinePx(data, W, x2, y2, x1, y1, [255, 76, 48], 0.9 * activeRaid);
        setPx(data, W, x1, y1, 255, 236, 174);
      }
    }

    // 11. MASSIVE white water columns erupting up to half the sky height
    if (activeRaid > 0.05) {
      for (let g = 0; g < 5; g++) {
        const period = 3.0 + (g % 3) * 0.65;
        const local = ((t + g * 0.97) % period) / period;
        if (local < 0.52) {
          const phase = local / 0.52;
          const colH = Math.sin(phase * Math.PI) * (36 + (g % 2) * 14) * activeRaid;
          const gx = Math.round(W * (0.14 + g * 0.175));
          const gy = rowY + 3 + (g % 2) * 2;
          const colW = 2 + Math.round((1 - phase * 0.4) * 4);
          // Outer spray
          fillRectPx(data, W, gx - colW, gy - colH * 0.85, colW * 2 + 1, colH * 0.85 + 2, [196, 224, 242]);
          // Bright crisp white core column
          fillRectPx(data, W, gx - Math.floor(colW * 0.5), gy - colH, colW + 1, colH + 2, [248, 252, 255]);
          // Explosive crown splash
          fillCirclePx(data, W, gx, gy - colH, 3.2 + phase * 3.5, [255, 255, 255], 0.85 * (1 - phase * 0.5));
          // Base harbor splash ring
          fillRectPx(data, W, gx - colW - 3, gy, (colW + 3) * 2 + 1, 2, [236, 246, 255]);
        }
      }
    }

    // 12. 08:10 USS Arizona CATACLYSMIC magazine explosion (massive fireball + column)
    if (arizonaBlast > 0.02) {
      const ax = Math.round(W * 0.52);
      const ay = rowY - 8;
      const blastR = 12 + arizonaBlast * 34;
      // Outer deep crimson shock halo
      fillCirclePx(data, W, ax, ay - blastR * 0.55, blastR * 1.15, [186, 32, 22], 0.72 * arizonaBlast);
      // Blazing orange fireball
      fillCirclePx(data, W, ax, ay - blastR * 0.58, blastR * 0.88, [246, 108, 26], 0.92 * arizonaBlast);
      // Bright yellow heart
      fillCirclePx(data, W, ax, ay - blastR * 0.62, blastR * 0.56, [255, 214, 68], 0.98 * arizonaBlast);
      // White-hot core
      fillCirclePx(data, W, ax, ay - blastR * 0.66, blastR * 0.28, [255, 252, 232], arizonaBlast);
      // Reflected fire streak on water right beneath Arizona
      for (let ry = 1; ry <= 16; ry++) {
        const py = rowY + ry;
        if (py >= H - 4) break;
        const w = Math.round((1 - ry / 20) * 28 * arizonaBlast);
        fillRectPx(data, W, ax - w, py, w * 2, 1, ry < 7 ? [255, 198, 74] : [234, 88, 28]);
      }
    }
    if (shawBlast > 0.02) {
      const sx = Math.round(W * 0.88);
      const sy = fordY - 5;
      const r = 6 + shawBlast * 16;
      fillCirclePx(data, W, sx, sy - r * 0.4, r, [238, 92, 26], 0.85 * shawBlast);
      fillCirclePx(data, W, sx, sy - r * 0.45, r * 0.5, [255, 228, 126], shawBlast);
    }

    // 13. Towering pitch-black smoke plumes drifting diagonally across the sky
    const windDir = -1;
    drawSmokePlume(data, W, W * 0.52, rowY - 6, t, 23.5, smokeArizona, windDir, 1, true);
    drawSmokePlume(data, W, W * 0.20, rowY - 4, t, 18.5, smokeOklahoma * 0.9, windDir, 2, false);
    drawSmokePlume(data, W, W * 0.83, rowY - 2, t, 32.0, smokeNevada * 0.8, windDir, 3, false);

    // 14. Dense anti-aircraft black flak bursts blooming across the sky
    const flakIntensity = wave1 * 0.6 + wave2 * 1.0;
    if (flakIntensity > 0.08) {
      const burstCount = Math.round(10 + flakIntensity * 16);
      for (let b = 0; b < burstCount; b++) {
        const cyc = 1.6 + (b % 4) * 0.35;
        const age = ((t + hash(b * 23) * cyc) % cyc) / cyc;
        if (age < 0.78) {
          const fx = Math.round(W * (0.06 + hash(b * 41 + Math.floor(t / cyc)) * 0.88));
          const fy = 8 + Math.round(hash(b * 59 + Math.floor(t / cyc)) * 44);
          const rad = 1.6 + age * 3.0;
          const puffCol = age < 0.14 ? [255, 226, 122] : [18, 18, 24];
          fillCirclePx(data, W, fx, fy, rad, puffCol, clamp((1 - age * 0.75) * flakIntensity));
        }
      }
    }

    // 15. Dynamic Japanese aircraft formations (larger, steep dive bombers + low torpedo runs)
    if (t >= 13.0 && t <= 30.5) {
      const p = (t - 13.0) / 17.5;
      for (let i = 0; i < 8; i++) {
        const type = i < 3 ? 'kate' : i < 6 ? 'val' : 'zero';
        const startX = -20 - i * 24;
        const x = startX + p * (W + 220);
        const y = type === 'kate'
          ? 56 + (i % 3) * 4 + Math.sin(t * 2.4 + i) * 1.2 // Low torpedo run
          : type === 'val'
            ? 14 + Math.sin(p * Math.PI) * 30 + (i % 2) * 8 // Steep dive arc
            : 12 + (i % 2) * 6;
        const pitch = type === 'val' ? 0.65 * Math.cos(p * Math.PI) : 0;
        drawAircraft(data, W, x, y, type, 1, pitch, t);
      }
    }
    if (t >= 30.5 && t <= 44.0) {
      const p = (t - 30.5) / 13.5;
      for (let i = 0; i < 7; i++) {
        const type = i < 4 ? 'val' : 'zero';
        const startX = W + 20 + i * 22;
        const x = startX - p * (W + 200);
        const y = type === 'val'
          ? 12 + Math.sin(p * Math.PI) * 28 + (i % 2) * 7
          : 13 + (i % 2) * 6;
        const pitch = type === 'val' ? -0.65 * Math.cos(p * Math.PI) : 0;
        drawAircraft(data, W, x, y, type, -1, pitch, t);
      }
    }

    // 16. Dark foreground shoreline framing
    const fgTop = H - 5;
    for (let x = 0; x < W; x++) {
      const hump = Math.sin(x * 0.11) > 0.5 ? 1 : 0;
      for (let y = fgTop - hump; y < H; y++) {
        setPx(data, W, x, y, 14, 18, 30);
      }
    }

    // 17. Smooth 4x4 Bayer dissolve to NIGHT (#0a1230) at loop start (t<2.0) and end (t>60.5)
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
