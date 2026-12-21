/**
 * RYVEKT Pixel Gallery - Attack on Pearl Harbor (December 7, 1941, Oahu HST)
 * Pure ES Module Canvas 2D pixel art animation.
 * All rendering is a pure function of time `t` in [0, LOOP).
 *
 * Depiction policy: Depicts only architecture, terrain, ships, aircraft,
 * smoke plumes, water columns, anti-aircraft puffs, lighting, and time progression.
 * No depictions of injured/fallen persons or violence against individuals.
 */

export const LOOP = 64;

const H = 120;
const NIGHT = '#0a1230';
const NIGHT_RGB = [0x0a, 0x12, 0x30];

// 4x4 Bayer ordered dithering threshold matrix (normalized to 0..15)
const BAYER4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

// Deterministic hash PRNG so every pixel/particle is a pure function of (t, seed)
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

function hexToRgb(hex) {
  const v = parseInt(hex.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

function rgbToHex(r, g, b) {
  const rr = Math.max(0, Math.min(255, r | 0)).toString(16).padStart(2, '0');
  const gg = Math.max(0, Math.min(255, g | 0)).toString(16).padStart(2, '0');
  const bb = Math.max(0, Math.min(255, b | 0)).toString(16).padStart(2, '0');
  return `#${rr}${gg}${bb}`;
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
 *   0.0 -> 06:00 (calm pre-dawn harbor)
 *  14.0 -> 07:45 (first wave approaching north Oahu)
 *  18.0 -> 07:55 (first wave attack begins)
 *  24.0 -> 08:10 (USS Arizona explosion)
 *  32.0 -> 08:54 (second wave attack begins)
 *  40.0 -> 09:45 (attack waning)
 *  44.0 -> 10:00 (attack concludes, Japanese planes withdrawing)
 *  54.0 -> 15:30 (afternoon drifting smoke)
 *  60.5 -> 17:55 (dusk falling)
 *  64.0 -> 18:30 (nightfall)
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

// Sky palette keyframes: [time, top, upperMid, lowerMid, horizon, waterBase, waterHighlight, mountainFar, mountainNear]
const SKY_KEYS = [
  { t: 0.0, top: NIGHT_RGB, up: [18, 28, 66], mid: [44, 52, 92], hor: [110, 82, 94], wat: [16, 26, 56], wHi: [66, 68, 98], mFar: [28, 34, 62], mNear: [19, 25, 48] },
  { t: 8.0, top: NIGHT_RGB, up: [30, 52, 102], mid: [96, 108, 138], hor: [228, 156, 114], wat: [28, 52, 86], wHi: [148, 118, 104], mFar: [52, 62, 92], mNear: [34, 46, 66] },
  { t: 15.0, top: NIGHT_RGB, up: [44, 86, 146], mid: [108, 152, 198], hor: [204, 212, 214], wat: [28, 68, 108], wHi: [122, 168, 196], mFar: [64, 92, 118], mNear: [40, 68, 72] },
  { t: 24.0, top: NIGHT_RGB, up: [46, 78, 128], mid: [118, 136, 162], hor: [198, 168, 140], wat: [32, 58, 86], wHi: [140, 126, 112], mFar: [58, 72, 92], mNear: [36, 52, 58] },
  { t: 34.0, top: NIGHT_RGB, up: [42, 74, 122], mid: [104, 124, 150], hor: [182, 154, 132], wat: [28, 52, 78], wHi: [124, 116, 104], mFar: [52, 66, 84], mNear: [34, 48, 52] },
  { t: 46.0, top: NIGHT_RGB, up: [46, 88, 140], mid: [112, 146, 180], hor: [196, 190, 174], wat: [30, 64, 96], wHi: [120, 152, 174], mFar: [62, 82, 104], mNear: [40, 60, 62] },
  { t: 55.5, top: NIGHT_RGB, up: [58, 56, 104], mid: [148, 88, 96], hor: [232, 132, 86], wat: [34, 38, 70], wHi: [184, 102, 78], mFar: [56, 44, 72], mNear: [32, 28, 50] },
  { t: 60.5, top: NIGHT_RGB, up: [22, 26, 64], mid: [66, 42, 78], hor: [148, 74, 74], wat: [16, 20, 48], wHi: [96, 54, 62], mFar: [28, 24, 52], mNear: [16, 18, 40] },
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

// Color helper for pixel buffer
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

// Mountain ridge generators (Koolau Range east/right, Waianae Range west/left)
function koolauHeight(u) {
  // Dramatic steep serrated volcanic peaks on the right half
  const ridge =
    Math.sin(u * 14.0 + 0.6) * 4.5 +
    Math.sin(u * 29.0 + 1.2) * 2.2 +
    Math.sin(u * 53.0) * 1.1;
  const env = smoothstep(0.32, 0.58, u) * (1 - 0.18 * smoothstep(0.85, 1.0, u));
  return Math.max(0, (12 + ridge) * env);
}

function waianaeHeight(u) {
  // Broader, slightly softer range on the left half
  const ridge =
    Math.sin(u * 10.0 + 2.1) * 3.8 +
    Math.sin(u * 21.0 + 0.4) * 1.8 +
    Math.sin(u * 41.0 + 1.0) * 0.9;
  const env = smoothstep(0.0, 0.18, u) * (1 - smoothstep(0.35, 0.62, u));
  return Math.max(0, (11 + ridge) * env);
}

// Aircraft pixel sprites (facing left or right)
function drawAircraft(data, W, x, y, type, dir, flash) {
  const ix = x | 0;
  const iy = y | 0;
  const body = flash ? [232, 232, 224] : type === 'kate' ? [52, 66, 52] : type === 'val' ? [126, 128, 118] : [138, 142, 130];
  const wing = [34, 42, 36];
  const mark = [196, 46, 40]; // Hinomaru emblem accent
  const prop = [210, 214, 218];

  const s = dir >= 0 ? 1 : -1;
  // Fuselage
  fillRectPx(data, W, ix - 3, iy, 7, 1, body);
  setPx(data, W, ix + s * 4, iy, prop[0], prop[1], prop[2]); // Nose / prop glint
  setPx(data, W, ix - s * 3, iy - 1, body[0], body[1], body[2]); // Tail fin
  setPx(data, W, ix - s * 2, iy - 1, mark[0], mark[1], mark[2]); // Marking
  // Wings
  if (type === 'kate') {
    fillRectPx(data, W, ix - 1, iy - 1, 3, 1, wing);
    setPx(data, W, ix, iy + 1, 70, 74, 78); // Torpedo silhouette underneath
  } else if (type === 'val') {
    fillRectPx(data, W, ix - 1, iy - 1, 2, 1, wing);
    setPx(data, W, ix, iy + 1, wing[0], wing[1], wing[2]); // Fixed gear silhouette
  } else {
    setPx(data, W, ix, iy - 1, wing[0], wing[1], wing[2]);
  }
}

// Detailed battleship silhouette for Battleship Row
function drawBattleship(data, W, cx, waterY, len, tilt, sinkAmt, rgbHull, rgbSuper, rgbMast, rgbDeck, hasFire, firePhase, t) {
  const half = Math.floor(len / 2);
  const sink = Math.floor(sinkAmt * 4.5);
  const base = waterY - sink;

  // Hull
  for (let dx = -half; dx <= half; dx++) {
    const px = cx + dx;
    const bowTaper = Math.abs(dx) > half - 4 ? (Math.abs(dx) - (half - 4)) * 0.45 : 0;
    const tiltOff = tilt * (dx / half) * 2.5;
    const topY = Math.round(base - 4 + bowTaper + tiltOff);
    const botY = waterY;
    for (let py = topY; py <= botY; py++) {
      if (py >= 0 && py < H) {
        const isDeck = py === topY;
        const c = isDeck ? rgbDeck : rgbHull;
        setPx(data, W, px, py, c[0], c[1], c[2]);
      }
    }
  }

  // Forward & aft gun turrets
  const turretOffsets = [-Math.floor(len * 0.31), -Math.floor(len * 0.2), Math.floor(len * 0.22), Math.floor(len * 0.32)];
  for (const off of turretOffsets) {
    const tx = cx + off;
    const tiltOff = Math.round(tilt * (off / half) * 2.5);
    fillRectPx(data, W, tx - 1, base - 6 + tiltOff, 3, 2, rgbSuper);
    // Gun barrels
    const dir = off < 0 ? -1 : 1;
    setPx(data, W, tx + dir * 2, base - 6 + tiltOff, rgbMast[0], rgbMast[1], rgbMast[2]);
  }

  // Central superstructure, funnel & cage masts
  const sx = cx - Math.floor(len * 0.06);
  const sLen = Math.max(7, Math.floor(len * 0.22));
  fillRectPx(data, W, sx, base - 8, sLen, 4, rgbSuper);
  fillRectPx(data, W, sx + 2, base - 11, Math.max(4, sLen - 4), 3, rgbSuper);
  // Funnel
  fillRectPx(data, W, cx + 1, base - 12, 3, 4, rgbHull);
  // Lattice masts (characteristic 1941 US battleship silhouette)
  const mast1 = cx - Math.floor(len * 0.14);
  const mast2 = cx + Math.floor(len * 0.12);
  for (let my = 1; my <= 15; my++) {
    const py = base - 5 - my;
    if (py < waterY - 1) {
      setPx(data, W, mast1, py, rgbMast[0], rgbMast[1], rgbMast[2]);
      if (my === 11 || my === 14) {
        setPx(data, W, mast1 - 1, py, rgbMast[0], rgbMast[1], rgbMast[2]);
        setPx(data, W, mast1 + 1, py, rgbMast[0], rgbMast[1], rgbMast[2]);
      }
      if (my <= 12) {
        setPx(data, W, mast2, py, rgbMast[0], rgbMast[1], rgbMast[2]);
        if (my === 9) {
          setPx(data, W, mast2 - 1, py, rgbMast[0], rgbMast[1], rgbMast[2]);
          setPx(data, W, mast2 + 1, py, rgbMast[0], rgbMast[1], rgbMast[2]);
        }
      }
    }
  }

  // Waterline glow / flames (no people depicted)
  if (hasFire) {
    const flicker = 0.75 + 0.25 * Math.sin(t * 14 + firePhase * 7);
    const rOuter = 2.5 + flicker * 1.8;
    const orange = [226, 98, 28];
    const yellow = [248, 188, 64];
    fillCirclePx(data, W, cx + Math.sin(firePhase * 3) * 2, base - 5, rOuter, orange, 0.85);
    fillCirclePx(data, W, cx + Math.sin(firePhase * 3) * 2, base - 6, rOuter * 0.55, yellow, 0.9);
  }
}

// Ford Island control tower (red & white checkerboard Historic S84 Tower)
function drawFordIslandTower(data, W, x, baseY) {
  // Hangar silhouette beside tower
  fillRectPx(data, W, x - 14, baseY - 5, 11, 5, [58, 64, 72]);
  fillRectPx(data, W, x - 13, baseY - 6, 9, 1, [82, 88, 96]);
  // Tower shaft (red & white checkerboard)
  for (let row = 0; row < 12; row++) {
    const py = baseY - 1 - row;
    const isRed = ((row >> 1) & 1) === 0;
    const c1 = isRed ? [184, 52, 46] : [222, 222, 214];
    const c2 = isRed ? [222, 222, 214] : [184, 52, 46];
    setPx(data, W, x, py, c1[0], c1[1], c1[2]);
    setPx(data, W, x + 1, py, c2[0], c2[1], c2[2]);
    setPx(data, W, x + 2, py, c1[0], c1[1], c1[2]);
  }
  // Observation cab
  fillRectPx(data, W, x - 1, baseY - 14, 5, 2, [216, 216, 208]);
  setPx(data, W, x, baseY - 13, 34, 48, 70);
  setPx(data, W, x + 2, baseY - 13, 34, 48, 70);
  // Roof & beacon
  fillRectPx(data, W, x - 1, baseY - 15, 5, 1, [160, 48, 42]);
  setPx(data, W, x + 1, baseY - 16, 232, 204, 128);
}

// Rising smoke plume driven purely by t
function drawSmokePlume(data, W, baseX, baseY, t, startT, intensity, windDir, seed) {
  if (t < startT || intensity <= 0.01) return;
  const age = t - startT;
  const puffs = Math.floor(14 + intensity * 18);
  const darkSmoke = [22, 22, 26];
  const midSmoke = [44, 42, 46];
  const lightSmoke = [76, 72, 74];
  const litEdge = [174, 88, 46];

  for (let i = 0; i < puffs; i++) {
    const frac = i / puffs;
    const hAge = Math.min(age, 18);
    const maxLift = 12 + hAge * 3.1 * (0.55 + intensity * 0.55);
    const rise = frac * maxLift;
    const wobble = Math.sin(t * 1.4 + i * 0.9 + seed) * (1.2 + frac * 3.5);
    const drift = Math.pow(frac, 1.35) * windDir * (14 + hAge * 1.8) + wobble;
    const px = baseX + drift;
    const py = baseY - rise;
    const rad = (2.0 + frac * (7.5 + intensity * 5.0)) * (0.85 + 0.15 * Math.sin(t * 1.8 + i + seed));

    if (py + rad < 4 || py - rad > H) continue;
    const col = frac < 0.25 ? darkSmoke : frac < 0.65 ? midSmoke : lightSmoke;
    const alpha = clamp((1 - frac * 0.52) * intensity);
    fillCirclePx(data, W, px, py, rad, col, alpha);

    // Warm fire reflection on underside near origin
    if (frac < 0.22 && intensity > 0.35) {
      fillCirclePx(data, W, px + (hash(i + seed * 17) - 0.5) * 3, py + 1, rad * 0.5, litEdge, 0.45 * intensity);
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

    const horizonY = 66;
    const waterTop = 66;
    const fordY = 72;

    // 1. Sky with 4x4 Bayer dithering; top edge locked to NIGHT (#0a1230)
    for (let y = 0; y < horizonY; y++) {
      const f = y / (horizonY - 1);
      let c0, c1, lf;
      if (f < 0.25) {
        c0 = pal.top; c1 = pal.up; lf = f / 0.25;
      } else if (f < 0.62) {
        c0 = pal.up; c1 = pal.mid; lf = (f - 0.25) / 0.37;
      } else {
        c0 = pal.mid; c1 = pal.hor; lf = (f - 0.62) / 0.38;
      }
      for (let x = 0; x < W; x++) {
        // Lock very top rows to NIGHT for seamless gallery edge
        const rgb = y < 3 ? NIGHT_RGB : bayerPick(x, y, lf, c0, c1);
        setPx(data, W, x, y, rgb[0], rgb[1], rgb[2]);
      }
    }

    // 2. Subtle pre-dawn / dusk stars (only visible when sky is dark)
    const starVis = clamp(1 - smoothstep(4, 12, t) + smoothstep(56, 61, t));
    if (starVis > 0.05) {
      for (let i = 0; i < 28; i++) {
        const sx = Math.floor(hash(i * 31 + 3) * W);
        const sy = 5 + Math.floor(hash(i * 47 + 7) * 34);
        const twinkle = 0.6 + 0.4 * Math.sin(t * 2.5 + i * 1.9);
        if (starVis * twinkle > 0.45) {
          const b = Math.round(180 + 70 * twinkle);
          setPx(data, W, sx, sy, b - 15, b - 5, b);
        }
      }
    }

    // 3. Sun disk (rising near east / Koolau side in morning, setting west / Waianae side at dusk)
    if (t >= 6 && t <= 16) {
      const sunProg = (t - 6) / 10;
      const sx = Math.round(W * 0.78);
      const sy = Math.round(lerp(horizonY + 2, horizonY - 22, sunProg));
      fillCirclePx(data, W, sx, sy, 5.5, [252, 206, 134], 0.9);
      fillCirclePx(data, W, sx, sy, 3.8, [255, 240, 200], 1);
    } else if (t >= 52 && t <= 61) {
      const sunProg = (t - 52) / 9;
      const sx = Math.round(W * 0.19);
      const sy = Math.round(lerp(horizonY - 20, horizonY + 3, sunProg));
      fillCirclePx(data, W, sx, sy, 6, [242, 126, 64], 0.9);
      fillCirclePx(data, W, sx, sy, 4, [255, 198, 118], 1);
    }

    // 4. Oahu trade-wind cumulus clouds (drifting slowly left-to-right)
    const cloudTint = t > 50 ? [184, 112, 98] : t < 10 ? [126, 108, 126] : [224, 224, 220];
    const cloudShade = t > 50 ? [108, 62, 74] : [142, 152, 170];
    for (let i = 0; i < 6; i++) {
      const baseCx = ((hash(i * 19 + 5) * W + t * (0.45 + (i % 3) * 0.15)) % (W + 36)) - 18;
      const cy = 22 + (i % 3) * 9 + Math.floor(hash(i * 11) * 5);
      const cw = 12 + (i % 3) * 5;
      fillCirclePx(data, W, baseCx, cy, cw * 0.34, cloudShade, 0.72);
      fillCirclePx(data, W, baseCx - 3, cy - 1, cw * 0.28, cloudTint, 0.78);
      fillCirclePx(data, W, baseCx + 4, cy - 1, cw * 0.26, cloudTint, 0.78);
    }

    // 5. Mountain backdrops: Waianae Range (west/left) & Koolau Range (east/right)
    for (let x = 0; x < W; x++) {
      const u = x / W;
      const hW = Math.round(waianaeHeight(u));
      const hK = Math.round(koolauHeight(u));
      const peak = Math.max(hW, hK);
      for (let py = horizonY - peak; py < horizonY; py++) {
        const shade = py < horizonY - peak + 2 ? pal.mFar : pal.mNear;
        setPx(data, W, x, py, shade[0], shade[1], shade[2]);
      }
    }

    // 6. Calm Pearl Harbor water base + horizon ripples
    for (let y = waterTop; y < H; y++) {
      const wf = (y - waterTop) / (H - waterTop);
      const base = lerpRgb(pal.wHi, pal.wat, Math.pow(wf, 0.65));
      for (let x = 0; x < W; x++) {
        const wave = Math.sin(x * 0.18 + t * 1.4 + y * 0.7) * Math.cos(x * 0.05 - t * 0.6 + y * 0.3);
        let c = base;
        if (wave > 0.68) c = lerpRgb(base, pal.wHi, 0.35);
        else if (wave < -0.72) c = lerpRgb(base, NIGHT_RGB, 0.25);
        setPx(data, W, x, y, c[0], c[1], c[2]);
      }
    }

    // 7. Distant Ford Island landmass & red-white checkerboard control tower
    const fordLeft = Math.round(W * 0.16);
    const fordRight = Math.round(W * 0.84);
    for (let x = fordLeft; x <= fordRight; x++) {
      const edge = Math.min(x - fordLeft, fordRight - x);
      const landH = edge < 5 ? Math.ceil(edge * 0.6) : 3;
      fillRectPx(data, W, x, fordY - landH, 1, landH + 1, [48, 62, 48]);
      // Subtle sandy shoreline strip
      setPx(data, W, x, fordY, 96, 92, 74);
    }
    // Palm silhouettes along Ford Island
    for (let i = 0; i < 8; i++) {
      const px = Math.round(W * (0.20 + i * 0.082));
      if (Math.abs(px - Math.round(W * 0.44)) < 18) continue;
      fillRectPx(data, W, px, fordY - 6, 1, 4, [38, 44, 34]);
      fillRectPx(data, W, px - 2, fordY - 7, 5, 1, [42, 62, 40]);
    }
    drawFordIslandTower(data, W, Math.round(W * 0.44), fordY - 2);

    // 8. Attack intensity curves (pure functions of t)
    const wave1 = smoothstep(16.0, 18.0, t) * (1 - smoothstep(28.0, 31.0, t));
    const wave2 = smoothstep(31.0, 33.0, t) * (1 - smoothstep(42.0, 44.5, t));
    const activeRaid = Math.max(wave1, wave2);
    const arizonaBlast = smoothstep(23.6, 24.3, t) * (1 - smoothstep(25.8, 28.0, t));
    const shawBlast = smoothstep(36.0, 36.6, t) * (1 - smoothstep(38.2, 40.0, t));

    const smokeArizona = smoothstep(23.8, 25.0, t) * (1 - smoothstep(58.5, 62.5, t));
    const smokeOklahoma = smoothstep(19.5, 22.0, t) * (1 - smoothstep(56.0, 62.0, t));
    const smokeWestVa = smoothstep(20.5, 23.0, t) * (1 - smoothstep(57.0, 62.0, t));
    const smokeCalifornia = smoothstep(22.0, 25.0, t) * (1 - smoothstep(55.0, 62.0, t));
    const smokeNevada = smoothstep(32.5, 35.0, t) * (1 - smoothstep(56.0, 62.0, t));

    // 9. Battleship Row (moored along Ford Island SE side, proportional to W)
    const hullCol = [74, 82, 92];
    const superCol = [104, 112, 122];
    const mastCol = [132, 138, 146];
    const deckCol = [86, 82, 74];
    const shipLen = Math.max(22, Math.round(W * 0.135));
    const rowY = 84;

    const ships = [
      { id: 'california', u: 0.15, y: rowY + 8, tilt: -0.25 * smoothstep(21, 32, t), sink: 0.45 * smoothstep(21, 38, t), fire: smokeCalifornia },
      { id: 'oklahoma', u: 0.30, y: rowY + 3, tilt: 0.85 * smoothstep(19, 28, t), sink: 0.72 * smoothstep(19, 31, t), fire: smokeOklahoma },
      { id: 'westva', u: 0.46, y: rowY + 5, tilt: 0.1 * smoothstep(20, 30, t), sink: 0.65 * smoothstep(20, 35, t), fire: smokeWestVa },
      { id: 'arizona', u: 0.62, y: rowY + 4, tilt: -0.18 * smoothstep(24, 34, t), sink: 0.78 * smoothstep(24, 32, t), fire: smokeArizona },
      // USS Nevada moves slightly right during Wave 2
      { id: 'nevada', u: 0.79 + 0.05 * smoothstep(31, 41, t), y: rowY + 7, tilt: 0.12 * smoothstep(33, 42, t), sink: 0.25 * smoothstep(33, 43, t), fire: smokeNevada },
    ];

    for (let i = 0; i < ships.length; i++) {
      const s = ships[i];
      const cx = Math.round(W * s.u);
      drawBattleship(
        data, W, cx, s.y,
        i === 3 ? shipLen + 2 : shipLen,
        s.tilt, s.sink,
        hullCol, superCol, mastCol, deckCol,
        s.fire > 0.25, i * 1.7, t
      );

      // Hull reflection in harbor water
      const refY0 = s.y + 1;
      for (let ry = 0; ry < 7; ry++) {
        const py = refY0 + ry;
        if (py >= H) break;
        const shift = Math.round(Math.sin(t * 2.1 + py * 0.9 + i) * 1.2);
        const span = Math.floor(shipLen * (0.45 - ry * 0.03));
        for (let dx = -span; dx <= span; dx += 2) {
          const refCol = s.fire > 0.35 && ry < 4 ? [184, 88, 42] : lerpRgb(pal.wat, hullCol, 0.35 - ry * 0.04);
          setPx(data, W, cx + dx + shift, py, refCol[0], refCol[1], refCol[2]);
        }
      }
    }

    // 10. Water columns / torpedo geysers during active attacks
    if (activeRaid > 0.05) {
      for (let g = 0; g < 6; g++) {
        const period = 3.2 + (g % 3) * 0.7;
        const local = ((t + g * 1.13) % period) / period;
        if (local < 0.45) {
          const phase = local / 0.45;
          const colH = Math.sin(phase * Math.PI) * (12 + (g % 3) * 5) * activeRaid;
          const gx = Math.round(W * (0.14 + g * 0.145));
          const gy = rowY + 4 + (g % 2) * 3;
          fillRectPx(data, W, gx - 1, gy - colH, 3, colH + 1, [206, 222, 232]);
          fillRectPx(data, W, gx, gy - colH - 2, 1, colH + 2, [242, 248, 252]);
        }
      }
    }

    // 11. USS Arizona magazine explosion (08:10 / t=24.0) & USS Shaw drydock flash (t=36.3)
    if (arizonaBlast > 0.02) {
      const ax = Math.round(W * 0.62);
      const ay = rowY - 4;
      const blastR = 6 + arizonaBlast * 22;
      fillCirclePx(data, W, ax, ay - blastR * 0.45, blastR, [226, 92, 28], 0.85 * arizonaBlast);
      fillCirclePx(data, W, ax, ay - blastR * 0.5, blastR * 0.65, [248, 186, 62], 0.92 * arizonaBlast);
      fillCirclePx(data, W, ax, ay - blastR * 0.55, blastR * 0.32, [255, 246, 210], arizonaBlast);
    }
    if (shawBlast > 0.02) {
      const sx = Math.round(W * 0.90);
      const sy = fordY - 4;
      const r = 4 + shawBlast * 12;
      fillCirclePx(data, W, sx, sy - r * 0.4, r, [232, 108, 34], 0.8 * shawBlast);
      fillCirclePx(data, W, sx, sy - r * 0.45, r * 0.5, [252, 218, 118], shawBlast);
    }

    // 12. Rising black smoke plumes (trade winds drift plumes west/southwest)
    const windDir = -1;
    drawSmokePlume(data, W, W * 0.62, rowY - 3, t, 23.8, smokeArizona, windDir, 1);
    drawSmokePlume(data, W, W * 0.30, rowY - 2, t, 19.5, smokeOklahoma * 0.82, windDir, 2);
    drawSmokePlume(data, W, W * 0.46, rowY - 1, t, 20.5, smokeWestVa * 0.78, windDir, 3);
    drawSmokePlume(data, W, W * 0.15, rowY + 3, t, 22.0, smokeCalifornia * 0.65, windDir, 4);
    drawSmokePlume(data, W, W * 0.79, rowY + 1, t, 32.5, smokeNevada * 0.62, windDir, 5);

    // 13. Anti-aircraft flak bursts in sky (especially heavier during Wave 2)
    const flakIntensity = wave1 * 0.45 + wave2 * 0.95;
    if (flakIntensity > 0.08) {
      const burstCount = Math.round(5 + flakIntensity * 11);
      for (let b = 0; b < burstCount; b++) {
        const cyc = 1.9 + (b % 4) * 0.4;
        const age = ((t + hash(b * 23) * cyc) % cyc) / cyc;
        if (age < 0.7) {
          const fx = Math.round(W * (0.08 + hash(b * 41 + Math.floor(t / cyc)) * 0.84));
          const fy = 10 + Math.round(hash(b * 59 + Math.floor(t / cyc)) * 42);
          const rad = 1.2 + age * 2.2;
          const puffCol = age < 0.14 ? [252, 222, 134] : [30, 30, 36];
          fillCirclePx(data, W, fx, fy, rad, puffCol, clamp((1 - age) * flakIntensity));
        }
      }
    }

    // 14. Aircraft formations (Wave 1: 14s..30s, Wave 2: 31s..44s)
    if (t >= 13.5 && t <= 30.5) {
      const p = (t - 13.5) / 17.0;
      const count = 9;
      for (let i = 0; i < count; i++) {
        const type = i < 4 ? 'kate' : i < 7 ? 'val' : 'zero';
        const row = i % 3;
        const startX = -15 - i * 16;
        const x = startX + p * (W + 170);
        const y = type === 'kate'
          ? 52 + row * 4 + Math.sin(t * 2 + i) * 1.5
          : type === 'val'
            ? 26 + row * 5 + Math.sin(p * Math.PI) * 12
            : 18 + row * 4;
        drawAircraft(data, W, x, y, type, 1, false);
      }
    }
    if (t >= 30.5 && t <= 44.0) {
      const p = (t - 30.5) / 13.5;
      const count = 8;
      for (let i = 0; i < count; i++) {
        const type = i < 5 ? 'val' : 'zero';
        const startX = W + 15 + i * 15;
        const x = startX - p * (W + 160);
        const y = type === 'val'
          ? 24 + (i % 3) * 6 + Math.sin(p * Math.PI) * 14
          : 16 + (i % 2) * 5;
        drawAircraft(data, W, x, y, type, -1, false);
      }
    }

    // 15. Foreground dark harbor shoreline framing at bottom edge
    const fgTop = H - 7;
    for (let x = 0; x < W; x++) {
      const hump = Math.sin(x * 0.09) > 0.5 ? 1 : 0;
      for (let y = fgTop - hump; y < H; y++) {
        setPx(data, W, x, y, 16, 20, 32);
      }
    }
    // Harbor mooring buoys / channel lights
    const buoyBlink = (Math.sin(t * 3.1) > 0.35);
    const buoyXs = [Math.round(W * 0.08), Math.round(W * 0.92)];
    for (const bx of buoyXs) {
      fillRectPx(data, W, bx, H - 14, 2, 3, [44, 50, 62]);
      if (buoyBlink) {
        setPx(data, W, bx, H - 15, 250, 194, 94);
      }
    }

    // 16. Smooth 4x4 Bayer dissolve to NIGHT (#0a1230) at loop start (t<2.0) and end (t>60.5)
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
