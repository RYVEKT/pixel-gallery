/**
 * RYVEKT Pixel Gallery - 1960 Anpo Protests (June 15, 1960, National Diet South Gate, Tokyo)
 * Pure ES Module Canvas 2D pixel art animation.
 * All rendering is a pure function of time `t` in [0, LOOP).
 *
 * Depiction policy: Depicts only architecture (National Diet Building), gates,
 * fences, police trucks, crowd silhouettes, banners/placards/lanterns, water-cannon arcs,
 * searchlights, lighting, and time progression. No depictions of injured/fallen persons.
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
 *   0.0 -> 13:00 (afternoon gathering around National Diet)
 *  16.0 -> 17:40 (confrontation builds at South Gate)
 *  28.0 -> 19:00 (sunset / dusk, water cannons & lanterns)
 *  42.0 -> 21:30 (night height, searchlights sweeping)
 *  54.0 -> 23:45 (crowds thinning)
 *  60.5 -> 00:45 (quiet late night)
 *  64.0 -> 01:00 (stillness)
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

// Sky palette keyframes (early summer Tokyo, June 15, 1960)
const SKY_KEYS = [
  { t: 0.0, top: NIGHT_RGB, up: [44, 82, 138], mid: [106, 148, 192], hor: [198, 210, 218], stone: [212, 208, 198], stoneShade: [148, 144, 138], tree: [34, 62, 42], road: [58, 58, 66] },
  { t: 14.0, top: NIGHT_RGB, up: [52, 74, 128], mid: [122, 126, 160], hor: [224, 164, 126], stone: [216, 196, 182], stoneShade: [138, 124, 118], tree: [28, 48, 38], road: [48, 48, 58] },
  { t: 24.0, top: NIGHT_RGB, up: [46, 36, 86], mid: [142, 66, 82], hor: [232, 114, 74], stone: [186, 134, 124], stoneShade: [102, 74, 82], tree: [24, 30, 36], road: [38, 34, 48] },
  { t: 32.0, top: NIGHT_RGB, up: [18, 24, 60], mid: [34, 38, 76], hor: [64, 54, 88], stone: [118, 120, 136], stoneShade: [62, 64, 84], tree: [14, 22, 32], road: [24, 26, 40] },
  { t: 54.0, top: NIGHT_RGB, up: [12, 18, 48], mid: [18, 24, 58], hor: [30, 36, 70], stone: [104, 108, 126], stoneShade: [52, 56, 76], tree: [12, 18, 30], road: [18, 22, 36] },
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

// Draw the iconic symmetrical National Diet Building (1936, granite, 65.45m central pyramid tower)
function drawDietBuilding(data, W, baseY, stone, shade, nightLit) {
  const cx = Math.round(W * 0.5);
  const wingSpan = Math.round(W * 0.72);
  const halfWing = Math.floor(wingSpan / 2);
  const wingH = 19;
  const towerW = Math.max(22, Math.round(W * 0.16));
  const halfT = Math.floor(towerW / 2);
  const winColor = nightLit > 0.25 ? [246, 214, 134] : [48, 56, 72];
  const winDim = nightLit > 0.25 ? [146, 126, 86] : [58, 66, 82];
  const darkRecess = lerpRgb(shade, [20, 24, 38], 0.45);

  // Main horizontal wings (left: House of Representatives, right: House of Councillors)
  fillRectPx(data, W, cx - halfWing, baseY - wingH, wingSpan, wingH, stone);
  // Roof cornice band
  fillRectPx(data, W, cx - halfWing - 1, baseY - wingH - 1, wingSpan + 2, 2, shade);
  // Ground plinth
  fillRectPx(data, W, cx - halfWing, baseY - 3, wingSpan, 3, shade);

  // Outer wing end-pavilions (slightly taller corner blocks)
  const pavW = Math.max(10, Math.round(wingSpan * 0.11));
  fillRectPx(data, W, cx - halfWing, baseY - wingH - 3, pavW, wingH + 3, stone);
  fillRectPx(data, W, cx + halfWing - pavW, baseY - wingH - 3, pavW, wingH + 3, stone);
  fillRectPx(data, W, cx - halfWing - 1, baseY - wingH - 4, pavW + 2, 1, shade);
  fillRectPx(data, W, cx + halfWing - pavW - 1, baseY - wingH - 4, pavW + 2, 1, shade);

  // Symmetrical window rows across both wings
  for (let row = 0; row < 3; row++) {
    const wy = baseY - 6 - row * 4;
    for (let dx = 4; dx < halfWing - 3; dx += 4) {
      if (dx < halfT + 2) continue;
      const litL = hash(dx * 7 + row * 19) > 0.28;
      const litR = hash(dx * 11 + row * 23) > 0.28;
      const cL = litL ? winColor : winDim;
      const cR = litR ? winColor : winDim;
      fillRectPx(data, W, cx - dx - 2, wy, 2, 2, cL);
      fillRectPx(data, W, cx + dx, wy, 2, 2, cR);
    }
  }

  // Central tower base (stepped classical shaft)
  const towerH = 26;
  fillRectPx(data, W, cx - halfT, baseY - wingH - towerH, towerW, wingH + towerH, stone);
  fillRectPx(data, W, cx - halfT - 1, baseY - wingH - 2, towerW + 2, 2, shade);
  fillRectPx(data, W, cx - halfT - 1, baseY - wingH - 14, towerW + 2, 2, shade);
  fillRectPx(data, W, cx - halfT - 1, baseY - wingH - towerH, towerW + 2, 2, shade);

  // Colonnade pillars on upper tower
  for (let px = cx - halfT + 3; px <= cx + halfT - 3; px += 4) {
    fillRectPx(data, W, px, baseY - wingH - 23, 2, 9, darkRecess);
    if (nightLit > 0.3) {
      setPx(data, W, px, baseY - wingH - 20, winColor[0], winColor[1], winColor[2]);
    }
  }

  // Central arched entrance portico
  const portW = Math.max(10, Math.round(towerW * 0.62));
  fillRectPx(data, W, cx - Math.floor(portW / 2), baseY - 12, portW, 12, shade);
  fillRectPx(data, W, cx - Math.floor(portW / 2) + 2, baseY - 9, portW - 4, 9, darkRecess);
  if (nightLit > 0.25) {
    fillRectPx(data, W, cx - 2, baseY - 6, 4, 4, winColor);
  }

  // Iconic stepped pyramid roof of the National Diet Building
  const pyrBaseY = baseY - wingH - towerH - 1;
  const pyrH = 14;
  for (let py = 0; py < pyrH; py++) {
    const w = Math.max(2, Math.round(towerW * (1 - py / pyrH)));
    const x0 = cx - Math.floor(w / 2);
    fillRectPx(data, W, x0, pyrBaseY - py, w, 1, py % 3 === 0 ? shade : stone);
    // Subtle sunlit/moonlit left edge
    setPx(data, W, x0, pyrBaseY - py, lerpRgb(stone, [242, 240, 232], 0.35)[0], lerpRgb(stone, [242, 240, 232], 0.35)[1], lerpRgb(stone, [242, 240, 232], 0.35)[2]);
  }
  // Flagpole / finial
  fillRectPx(data, W, cx, pyrBaseY - pyrH - 3, 1, 4, shade);
  // Subtle red aviation beacon at night
  if (nightLit > 0.5) {
    setPx(data, W, cx, pyrBaseY - pyrH - 4, 240, 74, 64);
  }
}

// Police / security truck silhouette lined up inside the South Gate
function drawSecurityTruck(data, W, x, baseY, lightsOn, t, phase) {
  const body = [34, 40, 54];
  const cab = [46, 54, 70];
  const wheel = [18, 20, 26];
  const canvasTop = [64, 68, 76];

  // Truck bed + tarpaulin canopy
  fillRectPx(data, W, x, baseY - 9, 14, 5, canvasTop);
  fillRectPx(data, W, x, baseY - 4, 14, 3, body);
  // Cab facing left toward gate
  fillRectPx(data, W, x - 5, baseY - 7, 5, 6, cab);
  fillRectPx(data, W, x - 4, baseY - 6, 3, 2, [104, 128, 152]);
  // Wheels
  fillRectPx(data, W, x - 3, baseY - 2, 3, 2, wheel);
  fillRectPx(data, W, x + 2, baseY - 2, 3, 2, wheel);
  fillRectPx(data, W, x + 9, baseY - 2, 3, 2, wheel);

  // Headlight beam & roof beacon at night
  if (lightsOn) {
    setPx(data, W, x - 5, baseY - 3, 255, 242, 184);
    for (let dx = 1; dx <= 8; dx++) {
      blendPx(data, W, x - 5 - dx, baseY - 3, 255, 232, 150, 0.25 * (1 - dx / 9));
      blendPx(data, W, x - 5 - dx, baseY - 2, 255, 232, 150, 0.16 * (1 - dx / 9));
    }
    const blink = Math.sin(t * 7.2 + phase) > 0.1;
    if (blink) {
      setPx(data, W, x - 3, baseY - 8, 244, 58, 48);
    }
  }
}

// Sweeping searchlight beam (pure function of t)
function drawSearchlight(data, W, ox, oy, targetX, targetY, width, intensity) {
  if (intensity <= 0.02) return;
  const dx = targetX - ox;
  const dy = targetY - oy;
  const steps = Math.max(Math.abs(dx), Math.abs(dy), 1) | 0;
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const cx = ox + dx * f;
    const cy = oy + dy * f;
    const halfW = 0.6 + f * width;
    const alpha = intensity * (1 - f * 0.65) * 0.34;
    for (let wx = -Math.ceil(halfW); wx <= Math.ceil(halfW); wx++) {
      const falloff = 1 - Math.abs(wx) / (halfW + 0.5);
      if (falloff > 0) {
        blendPx(data, W, Math.round(cx + wx), Math.round(cy), 228, 238, 255, alpha * falloff);
      }
    }
  }
}

// Water-cannon parabolic jet (iconic visual of the June 15 South Gate confrontation)
function drawWaterCannon(data, W, x0, y0, x1, y1, peakH, t, intensity, seed) {
  if (intensity <= 0.02) return;
  const steps = 42;
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const px = lerp(x0, x1, f);
    const arc = Math.sin(f * Math.PI) * peakH;
    const jitter = Math.sin(f * 26 - t * 18 + seed) * (0.4 + f * 1.4);
    const py = lerp(y0, y1, f) - arc + jitter;
    const spread = f > 0.7 ? 2.4 : f > 0.4 ? 1.4 : 0.8;
    const col = f > 0.75 ? [204, 224, 240] : [238, 246, 255];
    fillCirclePx(data, W, px, py, spread, col, intensity * (0.65 + 0.35 * (1 - f * 0.4)));
  }
  // Mist spray at impact zone
  for (let m = 0; m < 10; m++) {
    const mx = x1 + (hash(m * 17 + Math.floor(t * 10) + seed) - 0.5) * 14;
    const my = y1 - hash(m * 29 + Math.floor(t * 10) + seed) * 10;
    blendPx(data, W, mx, my, 214, 232, 248, 0.45 * intensity);
  }
}

// Crowd silhouette with raised placards, banners (nobori), and swaying night lanterns
function drawCrowd(data, W, baseY, crowdDensity, nightLit, t) {
  if (crowdDensity <= 0.02) return;
  const sil1 = [16, 18, 28];
  const sil2 = [26, 28, 42];
  const bannerCols = [
    [194, 46, 46],   // deep red
    [226, 220, 206], // off-white placard
    [54, 88, 148],   // slate blue
    [224, 188, 86],  // amber/gold
  ];

  const count = Math.floor(W * 0.85 * crowdDensity);
  for (let i = 0; i < count; i++) {
    const seed = hash(i * 53 + 11);
    const px = Math.round(W * (0.04 + seed * 0.92));
    const sway = Math.sin(t * 2.2 + i * 0.7) * 0.8;
    const rowOff = (i % 3) * 3;
    const py = baseY + rowOff;
    const h = 6 + (i % 3);
    const bodyCol = (i & 1) === 0 ? sil1 : sil2;

    // Head & torso silhouette (upright demonstrators)
    fillRectPx(data, W, px - 1, py - h + 2, 3, h - 1, bodyCol);
    fillRectPx(data, W, px, py - h, 2, 2, bodyCol);

    // Placards & tall nobori banners
    if (i % 7 === 0) {
      const bCol = bannerCols[i % bannerCols.length];
      const bx = Math.round(px + sway);
      const poleH = 12 + (i % 5);
      fillRectPx(data, W, bx, py - h - poleH, 1, poleH, [78, 70, 62]);
      fillRectPx(data, W, bx - 3, py - h - poleH, 7, 4, bCol);
      // Horizontal text-like accent bar
      setPx(data, W, bx - 2, py - h - poleH + 1, 28, 26, 26);
      setPx(data, W, bx, py - h - poleH + 1, 28, 26, 26);
      setPx(data, W, bx + 2, py - h - poleH + 1, 28, 26, 26);
    } else if (i % 11 === 0) {
      // Vertical nobori flag
      const bCol = bannerCols[(i + 1) % bannerCols.length];
      const bx = Math.round(px + sway * 1.4);
      const poleH = 16 + (i % 6);
      fillRectPx(data, W, bx, py - h - poleH, 1, poleH, [64, 58, 54]);
      fillRectPx(data, W, bx + 1, py - h - poleH + 1, 3, 10, bCol);
    }

    // Glowing paper lanterns (chochin) during dusk and night
    if (nightLit > 0.25 && i % 8 === 0) {
      const lx = Math.round(px + sway * 1.1);
      const ly = py - h - 5 - (i % 3);
      const pulse = 0.8 + 0.2 * Math.sin(t * 4.1 + i * 1.3);
      const warm = i % 16 === 0 ? [246, 98, 74] : [252, 206, 114];
      // Soft radial glow
      fillCirclePx(data, W, lx, ly, 3.2, warm, 0.24 * nightLit * pulse);
      // Lantern body
      fillRectPx(data, W, lx - 1, ly - 1, 2, 3, warm);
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
    const dietBaseY = 74;
    const fenceY = 86;
    const roadTop = 86;

    const nightLit = smoothstep(20.0, 29.0, t);
    const duskGlow = smoothstep(16.0, 24.0, t) * (1 - smoothstep(27.0, 34.0, t));
    const crowdDensity =
      lerp(0.32, 0.92, smoothstep(0.0, 14.0, t)) *
      (1 - smoothstep(46.0, 59.0, t) * 0.94);
    const waterActive = smoothstep(22.0, 25.0, t) * (1 - smoothstep(43.0, 47.0, t));
    const searchlightActive = smoothstep(26.0, 30.0, t) * (1 - smoothstep(50.0, 56.0, t));

    // 1. Sky gradient with 4x4 Bayer dithering; top edge locked to NIGHT (#0a1230)
    for (let y = 0; y < dietBaseY; y++) {
      const f = y / (dietBaseY - 1);
      let c0, c1, lf;
      if (f < 0.25) {
        c0 = pal.top; c1 = pal.up; lf = f / 0.25;
      } else if (f < 0.60) {
        c0 = pal.up; c1 = pal.mid; lf = (f - 0.25) / 0.35;
      } else {
        c0 = pal.mid; c1 = pal.hor; lf = (f - 0.60) / 0.40;
      }
      for (let x = 0; x < W; x++) {
        const rgb = y < 3 ? NIGHT_RGB : bayerPick(x, y, lf, c0, c1);
        setPx(data, W, x, y, rgb[0], rgb[1], rgb[2]);
      }
    }

    // 2. Subtle night stars
    if (nightLit > 0.3) {
      for (let i = 0; i < 24; i++) {
        const sx = Math.floor(hash(i * 41 + 9) * W);
        const sy = 5 + Math.floor(hash(i * 37 + 3) * 28);
        const twinkle = 0.6 + 0.4 * Math.sin(t * 2.1 + i * 2.3);
        if (nightLit * twinkle > 0.5) {
          const b = Math.round(170 + 70 * twinkle);
          setPx(data, W, sx, sy, b - 10, b - 5, b);
        }
      }
    }

    // 3. Soft evening clouds drifting across Nagatacho
    const cloudCol = duskGlow > 0.2 ? [174, 88, 86] : nightLit > 0.5 ? [28, 34, 62] : [224, 226, 228];
    for (let i = 0; i < 5; i++) {
      const cx = ((hash(i * 23 + 2) * W + t * 0.5) % (W + 40)) - 20;
      const cy = 18 + (i % 3) * 8;
      fillCirclePx(data, W, cx, cy, 6 + (i % 2) * 3, cloudCol, 0.55);
      fillCirclePx(data, W, cx + 6, cy + 1, 5, cloudCol, 0.48);
    }

    // 4. Sweeping searchlights behind/over the National Diet Building at night
    if (searchlightActive > 0.02) {
      const s1TargetX = W * (0.28 + 0.24 * Math.sin(t * 0.62));
      const s2TargetX = W * (0.72 + 0.22 * Math.cos(t * 0.53 + 1.1));
      drawSearchlight(data, W, Math.round(W * 0.22), fenceY - 4, s1TargetX, 6, 11, searchlightActive);
      drawSearchlight(data, W, Math.round(W * 0.78), fenceY - 4, s2TargetX, 8, 11, searchlightActive);
    }

    // 5. Flanking Nagatacho trees (ginkgo / camphor silhouettes around the Diet)
    for (let x = 0; x < W; x++) {
      const edgeDist = Math.min(x, W - 1 - x);
      const isSide = edgeDist < W * 0.19;
      if (isSide) {
        const crown = 10 + Math.round(Math.sin(x * 0.28) * 3 + Math.cos(x * 0.13) * 2.5);
        fillRectPx(data, W, x, dietBaseY - crown, 1, crown + 12, pal.tree);
      }
    }

    // 6. National Diet Building (symmetrical granite landmark)
    drawDietBuilding(data, W, dietBaseY, pal.stone, pal.stoneShade, nightLit);

    // 7. Courtyard ground & asphalt road foreground
    for (let y = dietBaseY; y < H; y++) {
      const isRoad = y >= roadTop;
      const base = isRoad ? pal.road : lerpRgb(pal.stoneShade, [34, 38, 46], 0.45);
      for (let x = 0; x < W; x++) {
        let c = base;
        if (isRoad && ((x + y * 2) % 13 === 0)) {
          c = lerpRgb(base, NIGHT_RGB, 0.18);
        }
        setPx(data, W, x, y, c[0], c[1], c[2]);
      }
    }

    // Wet pavement reflections at night (lanterns, streetlamps, water-cannon spray)
    if (nightLit > 0.25) {
      const refStrength = nightLit * (waterActive > 0.1 ? 0.55 : 0.30);
      for (let i = 0; i < 16; i++) {
        const rx = Math.round(W * (0.08 + hash(i * 61) * 0.84));
        const ry = roadTop + 4 + Math.floor(hash(i * 29) * (H - roadTop - 8));
        const rw = 3 + (i % 4) * 2;
        const rc = i % 3 === 0 ? [246, 178, 92] : i % 3 === 1 ? [216, 86, 74] : [188, 212, 236];
        for (let dx = 0; dx < rw; dx++) {
          blendPx(data, W, rx + dx, ry, rc[0], rc[1], rc[2], refStrength * (0.6 + 0.4 * Math.sin(t * 3 + i)));
        }
      }
    }

    // 8. South Gate (南通用門) & iron perimeter fence
    const gateW = Math.max(24, Math.round(W * 0.18));
    const gateLeft = Math.round(W * 0.5 - gateW / 2);
    const gateRight = gateLeft + gateW;

    // Iron fence bars across the left and right sides
    const fenceCol = [24, 28, 36];
    fillRectPx(data, W, 0, fenceY - 8, gateLeft, 1, fenceCol);
    fillRectPx(data, W, gateRight, fenceY - 8, W - gateRight, 1, fenceCol);
    fillRectPx(data, W, 0, fenceY - 2, gateLeft, 2, pal.stoneShade);
    fillRectPx(data, W, gateRight, fenceY - 2, W - gateRight, 2, pal.stoneShade);
    for (let x = 2; x < W; x += 3) {
      if (x > gateLeft - 1 && x < gateRight + 1) continue;
      fillRectPx(data, W, x, fenceY - 9, 1, 7, fenceCol);
    }

    // Stone gate pillars framing the South Gate
    fillRectPx(data, W, gateLeft - 4, fenceY - 12, 5, 12, pal.stone);
    fillRectPx(data, W, gateRight, fenceY - 12, 5, 12, pal.stone);
    fillRectPx(data, W, gateLeft - 5, fenceY - 13, 7, 1, pal.stoneShade);
    fillRectPx(data, W, gateRight - 1, fenceY - 13, 7, 1, pal.stoneShade);

    // Gate lamp globes (always warm amber at dusk/night)
    if (nightLit > 0.18) {
      const lamp = [255, 224, 148];
      fillCirclePx(data, W, gateLeft - 2, fenceY - 15, 3.8, lamp, 0.25 * nightLit);
      fillCirclePx(data, W, gateRight + 2, fenceY - 15, 3.8, lamp, 0.25 * nightLit);
      fillRectPx(data, W, gateLeft - 3, fenceY - 15, 2, 2, lamp);
      fillRectPx(data, W, gateRight + 1, fenceY - 15, 2, 2, lamp);
    }

    // 9. Police / security truck row parked behind the South Gate
    const truckPositions = [gateLeft - 20, Math.round(W * 0.5) - 6, gateRight + 8];
    for (let i = 0; i < truckPositions.length; i++) {
      drawSecurityTruck(data, W, truckPositions[i], fenceY + 1, nightLit > 0.25, t, i * 2.1);
    }

    // 10. Iconic white parabolic water-cannon jets during peak South Gate confrontation
    if (waterActive > 0.02) {
      drawWaterCannon(data, W, gateLeft + 6, fenceY - 6, W * 0.26, roadTop + 14, 18, t, waterActive, 1);
      drawWaterCannon(data, W, gateRight - 6, fenceY - 6, W * 0.72, roadTop + 15, 20, t, waterActive, 2);
    }

    // 11. Crowd of students & citizens with placards, nobori banners, and lanterns
    drawCrowd(data, W, roadTop + 16, crowdDensity, nightLit, t);

    // 12. Streetlamps framing left and right foreground
    const lampXs = [Math.round(W * 0.08), Math.round(W * 0.92)];
    for (const lx of lampXs) {
      fillRectPx(data, W, lx, roadTop - 16, 2, 32, [22, 26, 36]);
      fillRectPx(data, W, lx - 2, roadTop - 17, 6, 1, [22, 26, 36]);
      if (nightLit > 0.15) {
        fillCirclePx(data, W, lx + 1, roadTop - 15, 5.5, [252, 214, 134], 0.20 * nightLit);
        fillRectPx(data, W, lx, roadTop - 16, 2, 2, [255, 238, 184]);
      }
    }

    // 13. Smooth 4x4 Bayer dissolve to NIGHT (#0a1230) at loop start (t<2.0) and end (t>60.5)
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
