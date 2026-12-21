// sanrizuka.js — 三里塚闘争 (新東京国際空港建設反対運動 / 1971年9月〜1978年開港期を05:30〜20:30の1日として構成)
// Pure ES Module Canvas 2D pixel-art animation for RYVEKT Pixel Gallery.
// Pure function of time t (seconds): deterministic, stateless rendering.

export const LOOP = 64;

const H = 120;
const NIGHT = '#0a1230';

// 4x4 Bayer ordered dithering matrix (normalized 0..15)
const BAYER4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

function hash(n) {
  let x = (n | 0) * 374761393;
  x = ((x ^ (x >> 13)) * 1274126177) | 0;
  return ((x ^ (x >> 16)) >>> 0) / 4294967296;
}

function clamp(v, a, b) {
  return v < a ? a : v > b ? b : v;
}

function lerp(a, b, k) {
  return a + (b - a) * k;
}

function smooth(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r, g, b) {
  const to = (v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`;
}

function mixHex(a, b, k) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  return rgbToHex(
    lerp(ca[0], cb[0], k),
    lerp(ca[1], cb[1], k),
    lerp(ca[2], cb[2], k)
  );
}

function pxRect(ctx, x, y, w, h, color) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const rw = Math.round(w);
  const rh = Math.round(h);
  if (rw <= 0 || rh <= 0) return;
  ctx.fillStyle = color;
  ctx.fillRect(rx, ry, rw, rh);
}

// Timeline: 05:30 -> 20:30 (15 hours = 900 minutes over LOOP = 64s)
const START_MIN = 5 * 60 + 30;
const TOTAL_MIN = 15 * 60;

export function clockAt(rawT) {
  const t = ((rawT % LOOP) + LOOP) % LOOP;
  const absMin = START_MIN + Math.round((t / LOOP) * TOTAL_MIN);
  const hh = Math.floor((absMin % 1440) / 60);
  const mm = absMin % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

// Sky keyframes across one symbolic day on the Hokusō plateau
const SKY_KEYS = [
  { t: 0.0, mid: '#182442', hor: '#3c3b56', amb: 0.25 }, // 05:30 pre-dawn
  { t: 7.0, mid: '#486085', hor: '#c8a58f', amb: 0.65 }, // ~07:08 misty sunrise
  { t: 16.0, mid: '#5680ad', hor: '#b7c9d9', amb: 0.96 }, // ~09:15 crisp morning
  { t: 28.0, mid: '#4c79ad', hor: '#b9cad8', amb: 1.00 }, // ~12:03 midday
  { t: 38.0, mid: '#496c99', hor: '#d1b596', amb: 0.88 }, // ~14:24 warm afternoon
  { t: 46.5, mid: '#4e3c63', hor: '#de784b', amb: 0.62 }, // ~16:24 vivid sunset
  { t: 52.5, mid: '#23244b', hor: '#7a454d', amb: 0.34 }, // ~17:48 dusk twilight
  { t: 58.0, mid: '#101936', hor: '#1e2b4a', amb: 0.18 }, // ~19:05 night
  { t: 64.0, mid: '#0d1633', hor: '#172240', amb: 0.16 }, // 20:30 deep night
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
  const k = b.t === a.t ? 0 : (t - a.t) / (b.t - a.t);
  return {
    top: NIGHT,
    mid: mixHex(a.mid, b.mid, k),
    hor: mixHex(a.hor, b.hor, k),
    amb: lerp(a.amb, b.amb, k),
  };
}

// Bayer-dithered sky gradient (upper edge strictly NIGHT)
function drawSky(ctx, W, horizonY, sky, t) {
  for (let y = 0; y < horizonY; y++) {
    if (y < 4) {
      ctx.fillStyle = NIGHT;
      ctx.fillRect(0, y, W, 1);
      continue;
    }
    const v = y / Math.max(1, horizonY - 1);
    const colA = v < 0.45 ? sky.top : sky.mid;
    const colB = v < 0.45 ? sky.mid : sky.hor;
    const local = v < 0.45 ? v / 0.45 : (v - 0.45) / 0.55;
    for (let x = 0; x < W; x++) {
      const bayer = BAYER4[y & 3][x & 3] / 16;
      ctx.fillStyle = local > bayer ? colB : colA;
      ctx.fillRect(x, y, 1, 1);
    }
  }

  // Sun disc descending softly toward the west horizon
  if (t > 6 && t < 50) {
    const s = (t - 6) / 44;
    const sx = Math.round(W * lerp(0.84, 0.24, s));
    const sy = Math.round(horizonY - 8 - Math.sin(s * Math.PI) * 42);
    const sunCol = t > 39 ? '#ffaa66' : '#fff0c4';
    pxRect(ctx, sx - 2, sy - 2, 5, 5, sunCol);
    pxRect(ctx, sx - 1, sy - 3, 3, 1, sunCol);
    pxRect(ctx, sx - 1, sy + 3, 3, 1, sunCol);
    pxRect(ctx, sx - 3, sy - 1, 1, 3, sunCol);
    pxRect(ctx, sx + 3, sy - 1, 1, 3, sunCol);
  }

  // Stars after twilight
  const starAmt = Math.max(smooth(51, 56, t), (1 - smooth(0, 5.5, t)) * 0.65);
  if (starAmt > 0.1) {
    const count = Math.floor(W * 0.18);
    for (let i = 0; i < count; i++) {
      const sx = Math.floor(hash(i * 17 + 5) * W);
      const sy = 5 + Math.floor(hash(i * 29 + 11) * (horizonY * 0.5));
      const tw = 0.5 + 0.5 * Math.sin(t * 2.0 + i * 2.1);
      if (tw * starAmt > 0.45) {
        pxRect(ctx, sx, sy, 1, 1, tw * starAmt > 0.78 ? '#e6eeff' : '#8598bf');
      }
    }
  }
}

// Drifting Hokusō plain clouds
function drawClouds(ctx, W, sky, t) {
  const vis = clamp((sky.amb - 0.18) / 0.8, 0, 1);
  if (vis < 0.08) return;
  const sunsetTint = smooth(40, 46.5, t) * (1 - smooth(49, 54, t));
  const lit = mixHex(mixHex('#cfd9e3', '#f29e74', sunsetTint), '#313b54', 1 - vis);
  const shd = mixHex(mixHex('#8d9fb3', '#965458', sunsetTint), '#1a2338', 1 - vis);
  const count = Math.max(4, Math.floor(W / 60));

  for (let i = 0; i < count; i++) {
    const cw = 20 + Math.floor(hash(i * 13 + 7) * 26);
    const ch = 4 + Math.floor(hash(i * 19 + 3) * 4);
    const span = W + cw + 30;
    const cx = Math.floor(((hash(i * 23 + 1) * span + t * (1.2 + (i % 3) * 0.35)) % span) - cw);
    const cy = 12 + Math.floor(hash(i * 31 + 9) * 26);
    pxRect(ctx, cx, cy + 2, cw, ch - 1, shd);
    pxRect(ctx, cx + 2, cy, cw - 4, ch - 2, lit);
    pxRect(ctx, cx + 5, cy - 1, Math.max(5, cw - 12), 1, lit);
  }
}

// Cedar windbreak trees (防風林・杉並木) framing the Hokusō plateau horizon
function drawWindbreak(ctx, W, horizonY, sky, t) {
  const leafDark = mixHex('#0e1c1b', '#23422b', sky.amb);
  const leafMid = mixHex('#152925', '#345c38', sky.amb);
  const trunk = mixHex('#171312', '#3a2d24', sky.amb);
  const leftEnd = Math.round(W * 0.44);

  for (let x = 2; x < leftEnd; x += 6) {
    const h = 11 + Math.floor(hash(x * 13 + 5) * 11);
    const sway = Math.sin(t * 1.1 + x * 0.15) > 0.78 ? 1 : 0;
    pxRect(ctx, x + 2, horizonY - 4, 1, 5, trunk);
    for (let tier = 0; tier < 4; tier++) {
      const tw = 7 - tier * 1.4;
      const ty = horizonY - 4 - tier * Math.floor(h / 4);
      const sx = x + 2 + (tier >= 2 ? sway : 0);
      pxRect(ctx, sx - Math.floor(tw / 2), ty, tw, Math.ceil(h / 4) + 1, tier % 2 === 0 ? leafDark : leafMid);
    }
  }
}

// Farmland on the left & Runway A under construction/operation on the right
function drawTerrain(ctx, W, horizonY, sky, lightOn, t) {
  const splitX = Math.round(W * 0.50);
  const soilDark = mixHex('#141210', '#4a3a2d', sky.amb);
  const soilMid = mixHex('#1f1a15', '#6b533e', sky.amb);
  const crop = mixHex('#14241a', '#486b3a', sky.amb);
  const concrete = mixHex('#1f2430', '#7e838c', sky.amb);
  const concreteDark = mixHex('#141822', '#5b6069', sky.amb);
  const gravel = mixHex('#1a191a', '#69625a', sky.amb);

  // Base Hokusō farmland on left half
  pxRect(ctx, 0, horizonY, splitX, H - horizonY, soilMid);
  // Perspective plowed furrows radiating slightly across the field
  for (let i = 0; i < 9; i++) {
    const topX = Math.round((i / 9) * splitX);
    const botX = Math.round(lerp(-18, splitX + 12, i / 9));
    for (let y = horizonY; y < H; y++) {
      const s = (y - horizonY) / (H - horizonY);
      const fx = Math.round(lerp(topX, botX, s));
      pxRect(ctx, fx, y, 2, 1, i % 2 === 0 ? soilDark : crop);
    }
  }

  // Airport apron / Runway A construction ground on right half
  pxRect(ctx, splitX, horizonY, W - splitX, H - horizonY, gravel);
  // Runway A diagonal concrete strip receding toward horizon
  for (let y = horizonY + 1; y < H; y++) {
    const s = (y - horizonY) / (H - horizonY);
    const rx0 = Math.round(lerp(splitX + 8, splitX + 2, s));
    const rx1 = Math.round(lerp(W - 8, W + 4, s));
    pxRect(ctx, rx0, y, rx1 - rx0, 1, concrete);
    pxRect(ctx, rx0, y, 2, 1, concreteDark);
    // Dashed centerline markings
    if ((y - horizonY) % 4 < 2) {
      pxRect(ctx, Math.round((rx0 + rx1) * 0.5), y, Math.max(1, Math.round(s * 2)), 1, mixHex('#3b4252', '#e6e8ed', sky.amb));
    }
    // Runway edge lights turning on at dusk/night
    if (lightOn > 0.25 && (y - horizonY) % 5 === 0) {
      const pulse = 0.8 + 0.2 * Math.sin(t * 4 + y);
      if (pulse > 0.7) {
        pxRect(ctx, rx0 + 1, y, 1, 1, '#ffe899');
        pxRect(ctx, Math.min(W - 2, rx1 - 2), y, 1, 1, '#ffe899');
      }
    }
  }

  // Boundary fence / embankment separating farmland from airport zone
  for (let y = horizonY; y < H; y += 2) {
    pxRect(ctx, splitX - 1, y, 2, 1, mixHex('#1d2028', '#555b66', sky.amb));
  }
}

// Left landmarks: farmhouse roof, Solidarity Hut (団結小屋), and tall steel lattice tower (岩山大鉄塔 motif)
function drawFarmAndTower(ctx, W, horizonY, sky, nightLamp, t) {
  const roofDark = mixHex('#171a24', '#38404d', sky.amb);
  const wallFarm = mixHex('#241f1b', '#8e8473', sky.amb);
  const hutWall = mixHex('#261d17', '#735840', sky.amb);
  const hutRoof = mixHex('#2b1514', '#85382e', sky.amb);
  const steel = mixHex('#2e3340', '#8f96a3', sky.amb);
  const steelDark = mixHex('#1b202b', '#565d6b', sky.amb);

  // Farmhouse tucked beside the cedar windbreak
  const fx = Math.round(W * 0.06);
  const fy = horizonY + 12;
  pxRect(ctx, fx, fy - 8, 22, 8, wallFarm);
  pxRect(ctx, fx - 2, fy - 12, 26, 4, roofDark);
  pxRect(ctx, fx + 1, fy - 14, 20, 2, roofDark);
  // Warm amber window light still burning at night on the farm
  const winCol = nightLamp > 0.2 ? '#ffbf5e' : '#1b2230';
  pxRect(ctx, fx + 4, fy - 5, 4, 3, winCol);
  pxRect(ctx, fx + 13, fy - 5, 4, 3, winCol);

  // Solidarity Hut (団結小屋)
  const hx = Math.round(W * 0.21);
  const hy = horizonY + 17;
  pxRect(ctx, hx, hy - 9, 18, 9, hutWall);
  pxRect(ctx, hx - 1, hy - 11, 20, 2, hutRoof);
  // Painted signboard & warm doorway lamp at dusk/night
  pxRect(ctx, hx + 2, hy - 7, 14, 2, '#e3dfd3');
  pxRect(ctx, hx + 7, hy - 4, 4, 4, nightLamp > 0.2 ? '#ffa84a' : '#261f1a');

  // Tall steel lattice obstruction tower (岩山大鉄塔 motif, ~62m symbolic scale)
  const tx = Math.round(W * 0.34);
  const tBaseY = horizonY + 8;
  const tTopY = 20;
  const tH = tBaseY - tTopY;
  for (let y = tTopY; y <= tBaseY; y++) {
    const s = (y - tTopY) / tH;
    const halfW = Math.round(lerp(2, 9, s));
    pxRect(ctx, tx - halfW, y, 1, 1, steel);
    pxRect(ctx, tx + halfW, y, 1, 1, steel);
    // Horizontal crossbars and diagonal X-bracing
    if ((y - tTopY) % 6 === 0) {
      pxRect(ctx, tx - halfW, y, halfW * 2 + 1, 1, steelDark);
    } else if ((y - tTopY) % 6 === 3) {
      const mid = Math.round(halfW * 0.5);
      pxRect(ctx, tx - mid, y, 1, 1, steelDark);
      pxRect(ctx, tx + mid, y, 1, 1, steelDark);
    }
  }
  // Upper platform & fluttering resistance banner on the tower
  pxRect(ctx, tx - 5, tTopY + 12, 11, 2, steel);
  const wave = Math.sin(t * 4.2) > 0 ? 0 : 1;
  pxRect(ctx, tx + 3, tTopY + 4 + wave, 8, 4, '#c73a32');
  // Red aviation obstruction beacon blinking at the apex
  const blink = Math.sin(t * 5.0) > 0.0;
  pxRect(ctx, tx, tTopY - 3, 1, 3, steel);
  pxRect(ctx, tx, tTopY - 4, 1, 1, blink ? '#ff4236' : '#5e1a18');
}

// Farmers and supporters holding placards and tall fluttering nobori flags
function drawSupporters(ctx, W, horizonY, sky, t) {
  const silhouette = mixHex('#141824', '#2e3440', sky.amb);
  const towel = mixHex('#3c414f', '#e5e2d8', sky.amb);
  const startX = Math.round(W * 0.14);
  const endX = Math.round(W * 0.46);
  const count = Math.max(8, Math.floor((endX - startX) / 5));

  for (let i = 0; i < count; i++) {
    const px = startX + i * 5 + (i % 2);
    const py = horizonY + 18 + (i % 3) * 2;
    const sway = Math.sin(t * 2.1 + i * 1.3) > 0.7 ? 1 : 0;
    // Standing figure
    pxRect(ctx, px, py - 5, 2, 4, silhouette);
    pxRect(ctx, px, py - 6, 2, 1, i % 3 === 0 ? towel : silhouette);

    // Tall nobori banners (のぼり) and placards
    if (i % 4 === 0) {
      pxRect(ctx, px + 2, py - 18, 1, 14, '#70685d');
      pxRect(ctx, px + 3 + sway, py - 17, 3, 7, i % 8 === 0 ? '#d9453b' : '#ebe6d8');
    } else if (i % 4 === 2) {
      pxRect(ctx, px + 1, py - 10, 1, 5, '#6e6559');
      pxRect(ctx, px - 1, py - 12, 5, 3, '#ded9cc');
    }
  }
}

// Right landmarks: white control tower, construction crane, heavy machinery & security vehicles
function drawAirportSide(ctx, W, horizonY, sky, lightOn, t) {
  const towerWhite = mixHex('#293142', '#d7dce3', sky.amb);
  const towerShade = mixHex('#1a2030', '#9aa3b0', sky.amb);
  const cabGlass = lightOn > 0.25 ? '#ffe79e' : '#1b2b3d';
  const craneYellow = mixHex('#3b321c', '#d49a2a', sky.amb);
  const secBlue = mixHex('#162038', '#2c4473', sky.amb);
  const beaconOn = Math.sin(t * 9) > 0;

  // Iconic white Narita-style control tower (管制塔)
  const cx = Math.round(W * 0.76);
  const baseY = horizonY + 10;
  pxRect(ctx, cx - 3, baseY - 38, 6, 38, towerWhite);
  pxRect(ctx, cx + 1, baseY - 38, 2, 38, towerShade);
  // Flared observation cab
  pxRect(ctx, cx - 7, baseY - 43, 14, 5, towerWhite);
  pxRect(ctx, cx - 6, baseY - 42, 12, 3, cabGlass);
  pxRect(ctx, cx - 8, baseY - 44, 16, 1, towerShade);
  // Rooftop radar antenna
  pxRect(ctx, cx, baseY - 50, 1, 6, towerShade);
  pxRect(ctx, cx - 2, baseY - 48, 5, 1, towerShade);
  pxRect(ctx, cx, baseY - 51, 1, 1, Math.sin(t * 4.5) > 0 ? '#ff4a3d' : '#631d19');

  // Distant terminal silhouette next to control tower
  const termX = Math.min(W - 30, cx + 14);
  pxRect(ctx, termX, baseY - 11, 24, 11, towerShade);
  pxRect(ctx, termX + 2, baseY - 8, 20, 2, lightOn > 0.25 ? '#ffdf94' : '#2a3548');

  // Construction crane gently pivoting
  const crx = Math.round(W * 0.62);
  const cry = horizonY + 6;
  pxRect(ctx, crx, cry - 28, 2, 28, craneYellow);
  const boomDir = Math.sin(t * 0.35) > -0.1 ? 1 : -1;
  pxRect(ctx, crx - (boomDir < 0 ? 16 : 5), cry - 28, 22, 2, craneYellow);
  pxRect(ctx, crx + boomDir * 14, cry - 26, 1, 9, '#6a707d');

  // Security vehicles lined near the embankment
  for (let i = 0; i < 3; i++) {
    const vx = Math.round(W * 0.54) + i * 18;
    const vy = horizonY + 18 + (i % 2) * 3;
    if (vx + 13 >= W) continue;
    pxRect(ctx, vx, vy - 5, 12, 4, secBlue);
    pxRect(ctx, vx + 1, vy - 6, 10, 1, towerShade);
    pxRect(ctx, vx + 2, vy - 1, 2, 1, '#11131a');
    pxRect(ctx, vx + 8, vy - 1, 2, 1, '#11131a');
    if (i < 2) {
      pxRect(ctx, vx + 5, vy - 7, 2, 1, beaconOn === (i === 0) ? '#ff473d' : '#731e19');
    }
  }
}

// Morning mist drifting low across the Hokusō plateau fields
function drawMorningMist(ctx, W, horizonY, t) {
  const mistAmt = 1 - smooth(8.5, 15.5, t);
  if (mistAmt < 0.05) return;
  for (let y = horizonY - 8; y < horizonY + 16; y += 2) {
    for (let x = 0; x < W; x += 2) {
      const wave = 0.5 + 0.5 * Math.sin(x * 0.06 + t * 0.8 + y * 0.25);
      if (wave * mistAmt > 0.55) {
        pxRect(ctx, x, y, 2, 1, '#c6d1de');
      }
    }
  }
}

// Daytime white smoke drifting between the farmland edge and runway construction zone
function drawMiddaySmoke(ctx, W, horizonY, t) {
  const amt = smooth(13, 18, t) * (1 - smooth(33, 39, t));
  if (amt < 0.05) return;
  const originX = Math.round(W * 0.49);
  const count = Math.round(18 * amt);
  for (let i = 0; i < count; i++) {
    const seed = hash(i * 37 + 9);
    const cycle = (t * (0.22 + seed * 0.16) + seed * 4) % 1;
    const sx = originX + cycle * W * 0.16 + Math.sin(t + i) * 4;
    const sy = horizonY + 10 - cycle * 32;
    const r = 2 + Math.floor(cycle * 4);
    const col = cycle < 0.4 ? '#dce2e8' : cycle < 0.72 ? '#aeb8c4' : '#798594';
    pxRect(ctx, sx - r, sy - 1, r * 2, 3, col);
  }
}

// Passenger jet approaching / taking off along Runway A at dusk & night (航跡灯・ヘッドライト)
function drawAircraft(ctx, W, horizonY, t) {
  // Jet 1: dusk arrival/departure (t = 42..53)
  // Jet 2: night climb (t = 55..62)
  let s = -1;
  if (t >= 42 && t <= 53) s = (t - 42) / 11;
  else if (t >= 55 && t <= 62) s = (t - 55) / 7;
  if (s < 0) return;

  const px = Math.round(lerp(W * 0.54, W + 14, s));
  const py = Math.round(lerp(horizonY + 4, 16, Math.pow(s, 0.92)));
  const body = '#d8dee8';
  const wing = '#7c8799';

  // Faint twin contrail / exhaust dots
  for (let i = 1; i <= 7; i++) {
    if (px - i * 4 > W * 0.45 && (i + Math.floor(t * 8)) % 2 === 0) {
      pxRect(ctx, px - i * 4, py + Math.round(i * 1.4), 1, 1, '#98a6bd');
    }
  }
  // Fuselage, swept wing & tail fin
  pxRect(ctx, px - 4, py, 9, 2, body);
  pxRect(ctx, px - 2, py + 2, 5, 1, wing);
  pxRect(ctx, px - 4, py - 2, 2, 2, body);
  // Navigation & landing lights
  pxRect(ctx, px + 5, py, 2, 1, '#fff6c4'); // landing headlight
  pxRect(ctx, px - 2, py + 2, 1, 1, '#ff3f33'); // red port nav light
  if (Math.sin(t * 14) > 0) {
    pxRect(ctx, px + 1, py - 1, 1, 1, '#ffffff'); // strobe
  }
}

// Seamless 4x4 Bayer dissolve to NIGHT (#0a1230) at loop start (t < 2.0) and end (t > 60.5)
function drawNightFade(ctx, W, t) {
  let fade = 0;
  if (t < 2.0) fade = 1 - t / 2.0;
  else if (t > 60.5) fade = clamp((t - 60.5) / 3.5, 0, 1);
  if (fade <= 0) return;

  ctx.fillStyle = NIGHT;
  if (fade >= 0.99) {
    ctx.fillRect(0, 0, W, H);
    return;
  }
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (fade > BAYER4[y & 3][x & 3] / 16) {
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
}

export function createScene(canvas) {
  const ctx = canvas.getContext('2d');
  let W = 240;

  function resize() {
    const css = canvas.clientWidth || 360;
    const scale = css < 640 ? 2 : css < 1800 ? 3 : 4;
    W = Math.max(140, Math.ceil(css / scale));
    canvas.width = W;
    canvas.height = H;
    if (canvas.style) {
      canvas.style.height = `${H * scale}px`;
    }
  }

  function render(rawT) {
    const t = ((rawT % LOOP) + LOOP) % LOOP;
    const horizonY = 74;
    const sky = sampleSky(t);
    const lightOn = smooth(43, 50, t);
    const nightLamp = Math.max(smooth(45, 51, t), 1 - smooth(0, 6.5, t));

    // 1. Sky gradient & clouds
    drawSky(ctx, W, horizonY, sky, t);
    drawClouds(ctx, W, sky, t);

    // 2. Windbreak cedar trees & Hokusō terrain (farmland vs Runway A)
    drawWindbreak(ctx, W, horizonY, sky, t);
    drawTerrain(ctx, W, horizonY, sky, lightOn, t);

    // 3. Left zone: farmhouse, Solidarity Hut, tall lattice tower & supporters
    drawFarmAndTower(ctx, W, horizonY, sky, nightLamp, t);
    drawSupporters(ctx, W, horizonY, sky, t);

    // 4. Right zone: white control tower, crane & security vehicles
    drawAirportSide(ctx, W, horizonY, sky, lightOn, t);

    // 5. Atmospheric events: morning mist, midday smoke, dusk/night aircraft
    drawMorningMist(ctx, W, horizonY, t);
    drawMiddaySmoke(ctx, W, horizonY, t);
    drawAircraft(ctx, W, horizonY, t);

    // 6. Loop-edge Bayer dissolve into NIGHT (#0a1230)
    drawNightFade(ctx, W, t);
  }

  resize();
  return { render, resize };
}
