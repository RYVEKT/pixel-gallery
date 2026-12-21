/**
 * RYVEKT Pixel Gallery - 紀元二千六百年式典 (November 10, 1940, Imperial Palace Outer Garden)
 * Pure ES Module Canvas 2D pixel art animation.
 * All rendering is a pure function of time `t` in [0, LOOP).
 *
 * Landmarks & motifs:
 * - 光華殿 (Shinden-zukuri ceremonial pavilion built between Nijubashi and Sakashitamon)
 * - Outer moat stone walls, reflecting water, and sculpted black pines (皇居外苑・お濠・黒松)
 * - Ceremonial crowd of 55,000, synchronized raising of small Hinomaru flags at 11:00
 * - Festive red-and-white banners, distant Tokyo skyline, celebratory V-formation flyover
 * - Evening golden illumination with "2600" light tower, searchlights, and glowing lantern procession
 */

export const LOOP = 64;

const H = 120;
const NIGHT = '#0a1230';
const NIGHT_RGB = [0x0a, 0x12, 0x30];

// 4x4 Bayer ordered dithering matrix (0..15)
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
  const k = clamp(f);
  return [
    Math.round(c1[0] + (c2[0] - c1[0]) * k),
    Math.round(c1[1] + (c2[1] - c1[1]) * k),
    Math.round(c1[2] + (c2[2] - c1[2]) * k),
  ];
}

function bayerPick(x, y, f, c0, c1) {
  const th = (BAYER4[y & 3][x & 3] + 0.5) / 16;
  return f > th ? c1 : c0;
}

function modLoop(rawT) {
  const m = rawT % LOOP;
  return m < 0 ? m + LOOP : m;
}

// Timeline: t in [0, 64] -> 1940-11-10 07:30 to 21:30
const CLOCK_KEYS = [
  [0.0, 7 * 60 + 30],   // 07:30 Crisp autumn morning preparation
  [10.0, 9 * 60 + 45],  // 09:45 Attendees gathering across the plaza
  [18.0, 11 * 60 + 0],  // 11:00 Official ceremony begins
  [26.0, 11 * 60 + 45], // 11:45 Banzai cheers & V-formation flyover
  [36.0, 15 * 60 + 30], // 15:30 Late autumn afternoon sunlight
  [44.0, 17 * 60 + 10], // 17:10 Crimson sunset over Imperial Palace pines
  [52.0, 19 * 60 + 0],  // 19:00 Illumination & lantern procession peak
  [60.5, 20 * 60 + 45], // 20:45 Late evening fading glow
  [64.0, 21 * 60 + 30], // 21:30 Nightfall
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

// Sky & environment color keyframes (top row always anchored to NIGHT #0a1230)
const SKY_KEYS = [
  { t: 0.0, up: [26, 42, 86], mid: [78, 108, 152], hor: [204, 176, 156], wat: [20, 36, 68], wHi: [142, 134, 128], amb: 0.58 },
  { t: 10.0, up: [36, 76, 138], mid: [102, 152, 206], hor: [212, 222, 228], wat: [24, 62, 106], wHi: [132, 176, 208], amb: 0.94 },
  { t: 24.0, up: [38, 84, 152], mid: [110, 164, 218], hor: [222, 232, 236], wat: [26, 68, 114], wHi: [150, 192, 220], amb: 1.0 },
  { t: 36.0, up: [44, 76, 128], mid: [126, 138, 168], hor: [232, 178, 128], wat: [28, 52, 88], wHi: [184, 146, 112], amb: 0.82 },
  { t: 44.0, up: [52, 42, 92], mid: [164, 78, 84], hor: [242, 138, 72], wat: [32, 30, 62], wHi: [220, 126, 72], amb: 0.52 },
  { t: 50.0, up: [16, 26, 62], mid: [34, 38, 74], hor: [88, 52, 74], wat: [12, 20, 48], wHi: [118, 74, 62], amb: 0.24 },
  { t: 60.5, up: NIGHT_RGB, mid: [16, 24, 56], hor: [30, 38, 72], wat: [10, 18, 44], wHi: [66, 56, 78], amb: 0.16 },
  { t: 64.0, up: NIGHT_RGB, mid: NIGHT_RGB, hor: NIGHT_RGB, wat: NIGHT_RGB, wHi: NIGHT_RGB, amb: 0.12 },
];

function sampleSky(t) {
  let a = SKY_KEYS[0];
  let b = SKY_KEYS[SKY_KEYS.length - 1];
  for (let i = 0; i < SKY_KEYS.length - 1; i++) {
    if (t >= SKY_KEYS[i].t && t <= SKY_KEYS[i + 1].t) {
      a = SKY_KEYS[i];
      b = SKY_KEYS[i + 1];
      break;
    }
  }
  const f = b.t === a.t ? 0 : (t - a.t) / (b.t - a.t);
  return {
    top: NIGHT_RGB,
    up: lerpRgb(a.up, b.up, f),
    mid: lerpRgb(a.mid, b.mid, f),
    hor: lerpRgb(a.hor, b.hor, f),
    wat: lerpRgb(a.wat, b.wat, f),
    wHi: lerpRgb(a.wHi, b.wHi, f),
    amb: lerp(a.amb, b.amb, f),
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

function addGlowPx(data, W, x, y, r, g, b, amt) {
  const ix = x | 0;
  const iy = y | 0;
  if (ix < 0 || ix >= W || iy < 0 || iy >= H) return;
  const idx = (iy * W + ix) * 4;
  data[idx] = Math.min(255, data[idx] + Math.round(r * amt));
  data[idx + 1] = Math.min(255, data[idx + 1] + Math.round(g * amt));
  data[idx + 2] = Math.min(255, data[idx + 2] + Math.round(b * amt));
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

function fillCirclePx(data, W, cx, cy, rad, rgb, alpha = 1) {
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
        if (alpha >= 1 || alpha > (BAYER4[py & 3][px & 3] + 0.5) / 16) {
          setPx(data, W, px, py, rgb[0], rgb[1], rgb[2]);
        }
      }
    }
  }
}

// Crisp 3x5 pixel bitmap glyphs for "2600" celebratory illumination sign
const GLYPHS_2600 = {
  '2': ['111', '001', '111', '100', '111'],
  '6': ['111', '100', '111', '101', '111'],
  '0': ['111', '101', '101', '101', '111'],
};

function draw2600Sign(data, W, cx, topY, nightAmt, amb, t) {
  const str = '2600';
  const totalW = str.length * 4 - 1; // 15px wide
  const sx = Math.round(cx - totalW / 2);

  // Dark slate backing board mounted above the golden archway
  fillRectPx(data, W, sx - 2, topY - 2, totalW + 4, 9, lerpRgb([24, 28, 42], [108, 46, 36], amb * 0.6));
  // Gold trim border
  const trim = nightAmt > 0.3 ? [255, 214, 96] : [206, 168, 72];
  fillRectPx(data, W, sx - 2, topY - 2, totalW + 4, 1, trim);
  fillRectPx(data, W, sx - 2, topY + 6, totalW + 4, 1, trim);

  const pulse = 0.85 + 0.15 * Math.sin(t * 4.0);
  const litCol = nightAmt > 0.25
    ? [255, Math.round(224 * pulse), Math.round(110 * pulse)]
    : [248, 224, 146];

  for (let i = 0; i < str.length; i++) {
    const g = GLYPHS_2600[str[i]];
    const gx = sx + i * 4;
    for (let ry = 0; ry < 5; ry++) {
      for (let rx = 0; rx < 3; rx++) {
        if (g[ry][rx] === '1') {
          setPx(data, W, gx + rx, topY + ry, litCol[0], litCol[1], litCol[2]);
          if (nightAmt > 0.35) {
            addGlowPx(data, W, gx + rx, topY + ry - 1, 255, 196, 80, 0.28 * nightAmt);
            addGlowPx(data, W, gx + rx, topY + ry + 1, 255, 196, 80, 0.22 * nightAmt);
          }
        }
      }
    }
  }
}

// Iconic Imperial Palace sculpted Japanese black pine (クロマツ)
function drawBlackPine(data, W, x, baseY, scale, amb, nightAmt) {
  const trunk = lerpRgb([20, 18, 22], [68, 52, 42], amb);
  const leafDark = lerpRgb([12, 22, 24], [26, 56, 40], amb);
  const leafMid = lerpRgb([18, 34, 30], [42, 82, 54], amb);
  const leafLite = lerpRgb([28, 48, 42], [68, 108, 68], amb);

  // Curved trunk
  const h = Math.round(18 * scale);
  for (let i = 0; i < h; i++) {
    const dx = Math.round(Math.sin(i * 0.22) * 2.5 * scale);
    fillRectPx(data, W, x + dx - 1, baseY - i, Math.max(2, Math.round(2.5 * scale)), 1, trunk);
  }

  // Layered cloud-pruned foliage pads
  const pads = [
    { dx: -7, dy: -11, r: 5.5 },
    { dx: 6, dy: -13, r: 5.8 },
    { dx: -2, dy: -17, r: 6.2 },
    { dx: 8, dy: -18, r: 4.5 },
    { dx: 1, dy: -22, r: 5.2 },
  ];
  for (const p of pads) {
    const px = x + Math.round(p.dx * scale);
    const py = baseY + Math.round(p.dy * scale);
    const rr = p.r * scale;
    fillCirclePx(data, W, px, py + 1, rr, leafDark, 1);
    fillCirclePx(data, W, px, py, rr * 0.88, leafMid, 0.92);
    fillCirclePx(data, W, px - 1, py - 1, rr * 0.55, nightAmt > 0.4 ? leafMid : leafLite, 0.8);
  }
}

// Celebratory red-and-white ceremonial pillar / arch (奉祝門・紅白幕タワー)
function drawFestiveTower(data, W, x, baseY, h, amb, nightAmt, t) {
  const red = lerpRgb([74, 20, 26], [198, 42, 40], Math.max(0.45, amb));
  const white = lerpRgb([112, 114, 128], [242, 238, 228], Math.max(0.55, amb));
  const gold = nightAmt > 0.35 ? [255, 214, 96] : [224, 184, 72];

  // Vertical red & white striped wrap
  for (let row = 0; row < h; row++) {
    const col = ((row >> 1) & 1) === 0 ? red : white;
    fillRectPx(data, W, x - 2, baseY - 1 - row, 5, 1, col);
  }
  // Golden finial ornament at top
  fillRectPx(data, W, x - 3, baseY - h - 2, 7, 2, gold);
  setPx(data, W, x, baseY - h - 4, gold[0], gold[1], gold[2]);
  setPx(data, W, x, baseY - h - 3, 255, 240, 176);

  // Small fluttering flag on top
  const wave = Math.sin(t * 4.5 + x * 0.1) > 0 ? 0 : 1;
  fillRectPx(data, W, x + 1, baseY - h - 8 + wave, 6, 4, white);
  setPx(data, W, x + 3, baseY - h - 6 + wave, 204, 38, 36);
  setPx(data, W, x + 4, baseY - h - 6 + wave, 204, 38, 36);

  // Nighttime vertical illumination bulbs
  if (nightAmt > 0.25) {
    for (let row = 3; row < h; row += 5) {
      setPx(data, W, x, baseY - row, 255, 226, 132);
      addGlowPx(data, W, x, baseY - row, 255, 198, 86, 0.24 * nightAmt);
    }
  }
}

// Iconic 光華殿 (Shinden-zukuri ceremonial pavilion, built for the 1940 ceremony)
function drawKokadenPavilion(data, W, cx, groundY, amb, nightAmt, t) {
  const scaleW = clamp(W / 240, 0.85, 1.35);

  const roofDark = lerpRgb([18, 22, 34], [52, 54, 62], amb);
  const roofMid = lerpRgb([28, 32, 46], [82, 76, 72], amb);
  const roofHi = lerpRgb([42, 46, 62], [116, 102, 92], amb);
  const wood = lerpRgb([58, 42, 32], [176, 134, 88], Math.max(0.45, amb));
  const vermilion = lerpRgb([96, 26, 26], [198, 48, 38], Math.max(0.48, amb));
  const whiteWall = lerpRgb([92, 96, 114], [244, 240, 228], Math.max(0.55, amb));
  const gold = nightAmt > 0.35 ? [255, 222, 112] : [232, 188, 74];
  const warmLit = [255, 212, 128];

  const wingLen = Math.round(48 * scaleW);
  const mainW = Math.round(46 * scaleW);
  const mainH = 22;

  // Extended left & right covered corridors (渡殿・回廊)
  const leftX = cx - Math.floor(mainW / 2) - wingLen;
  const rightX = cx + Math.floor(mainW / 2);
  for (const wx of [leftX, rightX]) {
    // Low white stone plinth
    fillRectPx(data, W, wx, groundY - 3, wingLen, 3, lerpRgb([44, 48, 62], [164, 162, 154], amb));
    // Red-and-white ceremonial bunting (紅白幕) along the corridor
    for (let dx = 0; dx < wingLen; dx += 6) {
      const segW = Math.min(6, wingLen - dx);
      fillRectPx(data, W, wx + dx, groundY - 12, segW, 9, ((dx / 6) & 1) === 0 ? whiteWall : vermilion);
    }
    // Corridor wooden pillars
    for (let dx = 0; dx <= wingLen; dx += 8) {
      fillRectPx(data, W, wx + dx, groundY - 15, 2, 12, wood);
    }
    // Sloped hinoki-bark corridor roof
    fillRectPx(data, W, wx - 1, groundY - 17, wingLen + 2, 3, roofMid);
    fillRectPx(data, W, wx, groundY - 18, wingLen, 1, roofHi);
    // Warm eaves lanterns at dusk/night
    if (nightAmt > 0.2) {
      for (let dx = 4; dx < wingLen - 2; dx += 10) {
        setPx(data, W, wx + dx, groundY - 14, warmLit[0], warmLit[1], warmLit[2]);
        addGlowPx(data, W, wx + dx, groundY - 13, 255, 190, 88, 0.25 * nightAmt);
      }
    }
  }

  // Central grand podium & white ceremonial stairs
  const mx = cx - Math.floor(mainW / 2);
  fillRectPx(data, W, mx - 4, groundY - 5, mainW + 8, 5, lerpRgb([54, 56, 70], [192, 188, 178], amb));
  fillRectPx(data, W, cx - 10, groundY - 4, 20, 4, whiteWall);
  for (let s = 0; s < 4; s++) {
    fillRectPx(data, W, cx - 9, groundY - 4 + s, 18, 1, s % 2 === 0 ? whiteWall : lerpRgb([64, 68, 84], [156, 152, 144], amb));
  }

  // Central hall body (white shoji/plaster & warm vermilion/hinoki columns)
  fillRectPx(data, W, mx + 2, groundY - mainH, mainW - 4, mainH - 5, whiteWall);
  if (nightAmt > 0.28) {
    // Soft golden ceremonial glow radiating from the sanctuary
    fillRectPx(data, W, cx - 12, groundY - 18, 24, 12, lerpRgb(whiteWall, [255, 224, 148], nightAmt * 0.72));
  }
  for (let dx = 2; dx <= mainW - 4; dx += 7) {
    fillRectPx(data, W, mx + dx, groundY - mainH, 2, mainH - 5, vermilion);
  }
  // Golden transom & ceremonial curtain (御簾 / 紫白の幕)
  fillRectPx(data, W, cx - 14, groundY - mainH + 1, 28, 3, gold);
  fillRectPx(data, W, cx - 11, groundY - mainH + 4, 22, 2, vermilion);

  // Grand sweeping hip-and-gable roof (入母屋・檜皮葺き大屋根)
  const roofH = 14;
  for (let ry = 0; ry < roofH; ry++) {
    const f = ry / (roofH - 1);
    const span = Math.round(lerp(mainW + 14, mainW * 0.44, f));
    const rx = cx - Math.floor(span / 2);
    const py = groundY - mainH - 1 - ry;
    const c = ry < 2 ? roofDark : ry < roofH - 3 ? roofMid : roofHi;
    fillRectPx(data, W, rx, py, span, 1, c);
  }
  // Golden ridge beam & ornamental end finials (棟飾・黄金の鴟尾)
  const ridgeW = Math.round(mainW * 0.48);
  const ridgeY = groundY - mainH - roofH;
  fillRectPx(data, W, cx - Math.floor(ridgeW / 2), ridgeY - 1, ridgeW, 2, gold);
  fillRectPx(data, W, cx - Math.floor(ridgeW / 2) - 2, ridgeY - 3, 2, 3, gold);
  fillRectPx(data, W, cx + Math.floor(ridgeW / 2), ridgeY - 3, 2, 3, gold);
  // Central imperial chrysanthemum-inspired round golden emblem on gable
  fillCirclePx(data, W, cx, ridgeY + 5, 3.0, gold, 1);
  setPx(data, W, cx, ridgeY + 5, 255, 246, 200);

  // Pair of crossed celebratory flags flanking the stairs
  const wave = Math.sin(t * 3.8) > 0 ? 0 : 1;
  for (const side of [-1, 1]) {
    const fx = cx + side * 15;
    fillRectPx(data, W, fx, groundY - 20, 1, 15, gold);
    fillRectPx(data, W, fx + (side > 0 ? 1 : -6), groundY - 20 + wave, 6, 4, whiteWall);
    setPx(data, W, fx + (side > 0 ? 3 : -4), groundY - 18 + wave, 206, 36, 36);
    setPx(data, W, fx + (side > 0 ? 4 : -3), groundY - 18 + wave, 206, 36, 36);
  }
}

// Celebratory V-formation aircraft flyover (祝賀奉祝飛行)
function drawFlyover(data, W, t) {
  if (t < 18 || t > 31) return;
  const prog = (t - 18) / 13;
  const leadX = lerp(-24, W + 40, prog);
  const leadY = 25 + Math.sin(prog * Math.PI) * -4;

  const offsets = [
    [0, 0],
    [-9, -4], [-9, 4],
    [-18, -8], [-18, 8],
    [-27, -12], [-27, 12],
  ];
  for (const [ox, oy] of offsets) {
    const px = Math.round(leadX + ox);
    const py = Math.round(leadY + oy);
    if (px < -10 || px > W + 10) continue;
    // Crisp dark fuselage & wings silhouette against crisp autumn sky
    fillRectPx(data, W, px - 2, py, 5, 1, [48, 54, 66]);
    setPx(data, W, px, py - 1, [34, 38, 48][0], [34, 38, 48][1], [34, 38, 48][2]);
    setPx(data, W, px, py + 1, [34, 38, 48][0], [34, 38, 48][1], [34, 38, 48][2]);
    setPx(data, W, px + 3, py, 210, 222, 232); // Nose glint
    // Subtle white contrail dot
    setPx(data, W, px - 4, py, 230, 236, 244);
    setPx(data, W, px - 7, py, 198, 214, 230);
  }
}

// Searchlight beams sweeping across the autumn night sky (奉祝投光器)
function drawSearchlights(data, W, horizonY, nightAmt, t) {
  if (nightAmt < 0.22) return;
  const sources = [
    { bx: W * 0.14, baseAng: -0.52, spd: 0.42, phase: 0.2 },
    { bx: W * 0.36, baseAng: -0.22, spd: 0.35, phase: 1.5 },
    { bx: W * 0.64, baseAng: 0.24, spd: 0.38, phase: 2.7 },
    { bx: W * 0.86, baseAng: 0.50, spd: 0.45, phase: 0.9 },
  ];
  for (const s of sources) {
    const ang = s.baseAng + Math.sin(t * s.spd + s.phase) * 0.18;
    const dx = Math.sin(ang);
    const dy = -Math.cos(ang);
    const len = 72;
    for (let d = 0; d < len; d++) {
      const f = d / len;
      const halfW = 0.8 + f * 4.5;
      const cx = s.bx + dx * d;
      const cy = horizonY + 8 + dy * d;
      const intensity = (1 - f * 0.72) * 0.30 * nightAmt;
      for (let w = -Math.ceil(halfW); w <= Math.ceil(halfW); w++) {
        const px = Math.round(cx + w);
        const py = Math.round(cy);
        if (py < 4 || py >= horizonY + 10) continue;
        const falloff = 1 - Math.abs(w) / (halfW + 0.5);
        addGlowPx(data, W, px, py, 255, 240, 196, intensity * falloff);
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
    const sky = sampleSky(t);
    const amb = sky.amb;
    const nightAmt = clamp((0.55 - amb) / 0.4);

    const horizonY = 66;
    const groundY = 78;
    const moatTop = 94;
    const cx = Math.floor(W * 0.5);

    // 1. Sky with 4x4 Bayer dithering; top edge locked to NIGHT (#0a1230)
    for (let y = 0; y < horizonY; y++) {
      const f = y / (horizonY - 1);
      let c0, c1, lf;
      if (f < 0.25) {
        c0 = sky.top; c1 = sky.up; lf = f / 0.25;
      } else if (f < 0.62) {
        c0 = sky.up; c1 = sky.mid; lf = (f - 0.25) / 0.37;
      } else {
        c0 = sky.mid; c1 = sky.hor; lf = (f - 0.62) / 0.38;
      }
      for (let x = 0; x < W; x++) {
        const rgb = y < 3 ? NIGHT_RGB : bayerPick(x, y, lf, c0, c1);
        setPx(data, W, x, y, rgb[0], rgb[1], rgb[2]);
      }
    }

    // 2. Stars at night
    if (nightAmt > 0.15) {
      for (let i = 0; i < Math.floor(W * 0.14); i++) {
        const sx = Math.floor(hash(i * 23 + 11) * W);
        const sy = 5 + Math.floor(hash(i * 41 + 5) * 34);
        const tw = 0.55 + 0.45 * Math.sin(t * 2.1 + i * 1.4);
        if (nightAmt * tw > 0.46) {
          setPx(data, W, sx, sy, 224, 232, 255);
        }
      }
    }

    // 3. Distant autumn clouds
    const cloudCol = t > 38 && t < 49 ? [242, 162, 118] : t >= 49 ? [44, 48, 76] : [236, 238, 240];
    const cloudShade = t > 38 && t < 49 ? [156, 82, 86] : t >= 49 ? [24, 30, 56] : [168, 184, 204];
    for (let i = 0; i < 6; i++) {
      const bx = ((hash(i * 19 + 3) * W + t * (0.4 + (i % 3) * 0.14)) % (W + 36)) - 18;
      const by = 16 + (i % 3) * 9;
      const cw = 13 + (i % 3) * 5;
      fillCirclePx(data, W, bx, by + 1, cw * 0.3, cloudShade, 0.7);
      fillCirclePx(data, W, bx - 3, by, cw * 0.25, cloudCol, 0.75);
      fillCirclePx(data, W, bx + 4, by, cw * 0.23, cloudCol, 0.75);
    }

    // 4. Night searchlights behind pavilion
    drawSearchlights(data, W, horizonY, nightAmt, t);

    // 5. Celebratory V-formation flyover around 11:00–11:45
    drawFlyover(data, W, t);

    // 6. Distant Imperial Palace green embankment & stone wall
    const treeBack = lerpRgb([14, 20, 34], [32, 56, 44], amb);
    for (let x = 0; x < W; x++) {
      const th = 7 + Math.round(Math.sin(x * 0.11) * 2.5 + Math.cos(x * 0.27) * 1.5);
      fillRectPx(data, W, x, horizonY - th, 1, th + 12, treeBack);
    }

    // 7. Distant festive Marunouchi skyline silhouettes on far edges
    const bldgCol = lerpRgb([22, 28, 46], [88, 96, 114], amb);
    const bldgLit = [255, 224, 146];
    for (let i = 0; i < 8; i++) {
      const side = i < 4 ? 0 : 1;
      const bx = side === 0 ? i * 11 : W - 11 - (i - 4) * 11;
      const bh = 14 + ((i * 7) % 12);
      fillRectPx(data, W, bx, horizonY - bh + 2, 9, bh, bldgCol);
      if (nightAmt > 0.25) {
        for (let wy = horizonY - bh + 5; wy < horizonY; wy += 4) {
          if (hash(i * 13 + wy) > 0.35) setPx(data, W, bx + 2, wy, bldgLit[0], bldgLit[1], bldgLit[2]);
          if (hash(i * 19 + wy) > 0.45) setPx(data, W, bx + 6, wy, bldgLit[0], bldgLit[1], bldgLit[2]);
        }
      }
    }

    // 8. Outer garden gravel plaza (皇居外苑の玉砂利広場)
    const plazaBase = lerpRgb([24, 30, 48], [166, 158, 142], amb);
    const plazaHi = lerpRgb([32, 38, 58], [190, 182, 166], amb);
    for (let y = horizonY; y < moatTop; y++) {
      const isBand = (y & 3) === 0;
      fillRectPx(data, W, 0, y, W, 1, isBand ? plazaHi : plazaBase);
    }

    // 9. Celebratory red-and-white towers flanking the Kokaden pavilion
    const towerOff = Math.round(W * 0.31);
    drawFestiveTower(data, W, cx - towerOff, groundY + 1, 26, amb, nightAmt, t);
    drawFestiveTower(data, W, cx + towerOff, groundY + 1, 26, amb, nightAmt, t);

    // 10. Iconic 光華殿 (Shinden-zukuri ceremonial pavilion)
    drawKokadenPavilion(data, W, cx, groundY, amb, nightAmt, t);

    // 11. Iconic "2600" illuminated emblem mounted above center plaza gate
    const signVis = smoothstep(2.0, 5.0, t);
    if (signVis > 0.05) {
      draw2600Sign(data, W, cx, 13, nightAmt, amb, t);
    }

    // 12. Sculpted black pines framing left and right
    drawBlackPine(data, W, Math.round(W * 0.09), moatTop - 4, 1.05, amb, nightAmt);
    drawBlackPine(data, W, Math.round(W * 0.91), moatTop - 4, 1.05, amb, nightAmt);
    if (W > 260) {
      drawBlackPine(data, W, Math.round(W * 0.21), moatTop - 5, 0.78, amb, nightAmt);
      drawBlackPine(data, W, Math.round(W * 0.79), moatTop - 5, 0.78, amb, nightAmt);
    }

    // 13. Ceremonial crowd of 55,000 + synchronized Hinomaru flags & evening lantern parade
    const crowdBuild = smoothstep(2.0, 12.0, t);
    const banzaiPeak = smoothstep(18.0, 21.5, t) * (1 - smoothstep(29.0, 34.0, t));
    const lanternAmt = smoothstep(42.0, 48.0, t) * (1 - smoothstep(59.0, 63.0, t));

    const crowdDark = lerpRgb([18, 22, 36], [42, 46, 58], amb);
    const crowdTone = lerpRgb([26, 30, 44], [62, 62, 72], amb);
    const skin = lerpRgb([64, 52, 48], [218, 182, 148], Math.max(0.45, amb));

    for (let row = 0; row < 4; row++) {
      const py = groundY + 4 + row * 3;
      const step = row < 2 ? 4 : 5;
      for (let px = 6; px < W - 6; px += step) {
        if (hash(px * 13 + row * 7) > crowdBuild) continue;
        // Leave ceremonial central aisle slightly open
        if (Math.abs(px - cx) < 6 && row < 2) continue;

        const sway = Math.round(Math.sin(t * 2.4 + px * 0.15 + row) * 0.5);
        const col = (px + row) % 3 === 0 ? crowdDark : crowdTone;
        fillRectPx(data, W, px + sway, py, 2, 3, col);
        setPx(data, W, px + sway, py - 1, skin[0], skin[1], skin[2]);

        // Synchronized small Hinomaru flags during daytime ceremony (peak at 11:00 Banzai!)
        if (lanternAmt < 0.2 && hash(px * 17 + row * 31) > (0.76 - banzaiPeak * 0.58)) {
          const raise = Math.round(banzaiPeak * 3 + Math.sin(t * 6.0 + px * 0.22) * banzaiPeak);
          const fx = px + sway + 1;
          const fy = py - 3 - raise;
          setPx(data, W, fx, fy, 248, 246, 240);
          setPx(data, W, fx + 1, fy, 248, 246, 240);
          setPx(data, W, fx, fy - 1, 208, 38, 36);
        }

        // Glowing red/orange paper lanterns (提灯行列) filling the evening & night!
        if (lanternAmt > 0.1 && hash(px * 29 + row * 11) > (0.62 - lanternAmt * 0.45)) {
          const bob = Math.round(Math.sin(t * 3.2 + px * 0.19 + row) * 0.9);
          const lx = px + sway + Math.round(Math.sin(t * 1.1 + row) * 1.5);
          const ly = py - 3 + bob;
          const isGold = hash(px * 43 + row * 7) > 0.65;
          const lc = isGold ? [255, 206, 92] : [255, 76, 52];
          setPx(data, W, lx, ly, lc[0], lc[1], lc[2]);
          setPx(data, W, lx, ly + 1, Math.min(255, lc[0]), Math.min(255, lc[1] + 24), Math.min(255, lc[2] + 12));
          addGlowPx(data, W, lx, ly, lc[0], lc[1], lc[2], 0.36 * lanternAmt);
        }
      }
    }

    // 14. Heavy granite moat stone wall (皇居のお濠・石垣)
    const stoneDark = lerpRgb([18, 22, 34], [74, 76, 80], amb);
    const stoneLite = lerpRgb([28, 34, 48], [116, 114, 108], amb);
    for (let y = moatTop - 3; y < moatTop; y++) {
      for (let x = 0; x < W; x++) {
        const brick = ((x + (y & 1) * 3) % 6 === 0) ? stoneDark : stoneLite;
        setPx(data, W, x, y, brick[0], brick[1], brick[2]);
      }
    }

    // 15. Outer moat water with animated reflections of sky, Kokaden, "2600", and lanterns
    for (let y = moatTop; y < H; y++) {
      const f = (y - moatTop) / (H - moatTop);
      const base = lerpRgb(sky.wat, NIGHT_RGB, f * 0.38);
      for (let x = 0; x < W; x++) {
        const ripple = Math.sin(t * 2.1 + x * 0.22 + y * 0.55);
        const col = ripple > 0.55 ? lerpRgb(base, sky.wHi, 0.28 * (1 - f * 0.45)) : base;
        setPx(data, W, x, y, col[0], col[1], col[2]);

        // Warm golden shimmer from Kokaden pavilion & "2600" illumination
        if (Math.abs(x - cx) < 28 && nightAmt > 0.2 && ripple > 0.25) {
          addGlowPx(data, W, x, y, 255, 204, 96, 0.24 * nightAmt * (1 - Math.abs(x - cx) / 28) * (1 - f * 0.5));
        }
        // Crimson & amber reflection ribbons from the lantern procession
        if (lanternAmt > 0.15 && ((x + Math.round(ripple * 2)) % 7 === 0) && hash(x * 11 + y) > 0.45) {
          addGlowPx(data, W, x, y, 255, 92, 54, 0.34 * lanternAmt * (1 - f * 0.6));
        }
      }
    }

    // 16. Loop boundary 4x4 Bayer dithering fade to/from NIGHT (#0a1230)
    const fadeIn = 1 - smoothstep(0.0, 2.0, t);
    const fadeOut = smoothstep(60.5, 63.9, t);
    const fadeAmt = Math.max(fadeIn, fadeOut);
    if (fadeAmt > 0.001) {
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const th = (BAYER4[y & 3][x & 3] + 0.5) / 16;
          if (fadeAmt > th) {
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
