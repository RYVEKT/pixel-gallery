// sanrizuka.js — 三里塚闘争 (新東京国際空港建設反対運動 / 1971年9月〜1978年開港期を05:30〜20:30の1日として構成)
// High-impact pure ES Module Canvas 2D pixel-art animation for RYVEKT Pixel Gallery.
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

// Dramatic sky progression across the Hokusō plateau (top always NIGHT #0a1230)
const SKY_KEYS = [
  { t: 0.0, mid: '#142040', hor: '#3d3659', amb: 0.24 }, // 05:30 pre-dawn
  { t: 7.0, mid: '#486694', hor: '#dbad8f', amb: 0.72 }, // misty golden sunrise
  { t: 16.0, mid: '#4f82bd', hor: '#c4d6e8', amb: 0.98 }, // crisp blue morning
  { t: 28.0, mid: '#4476b5', hor: '#bfd2e4', amb: 1.00 }, // vivid midday
  { t: 38.0, mid: '#48649c', hor: '#e0b182', amb: 0.88 }, // warm afternoon
  { t: 46.5, mid: '#4d305e', hor: '#f26f3f', amb: 0.68 }, // fiery dramatic sunset climax
  { t: 52.5, mid: '#1f1f47', hor: '#8c3d46', amb: 0.34 }, // twilight crimson
  { t: 57.5, mid: '#0e1736', hor: '#1d2b4f', amb: 0.16 }, // crisp night sky
  { t: 64.0, mid: '#0c1430', hor: '#16203d', amb: 0.14 }, // 20:30 fade to NIGHT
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

function drawSky(ctx, W, horizonY, sky, t) {
  for (let y = 0; y < horizonY; y++) {
    if (y < 4) {
      ctx.fillStyle = NIGHT;
      ctx.fillRect(0, y, W, 1);
      continue;
    }
    const v = y / Math.max(1, horizonY - 1);
    const colA = v < 0.42 ? sky.top : sky.mid;
    const colB = v < 0.42 ? sky.mid : sky.hor;
    const local = v < 0.42 ? v / 0.42 : (v - 0.42) / 0.58;
    for (let x = 0; x < W; x++) {
      const bayer = BAYER4[y & 3][x & 3] / 16;
      ctx.fillStyle = local > bayer ? colB : colA;
      ctx.fillRect(x, y, 1, 1);
    }
  }

  // Prominent sun disc sinking over the western Hokusō horizon
  if (t > 6 && t < 50) {
    const s = (t - 6) / 44;
    const sx = Math.round(W * lerp(0.84, 0.22, s));
    const sy = Math.round(horizonY - 8 - Math.sin(s * Math.PI) * 42);
    const isSunset = t > 39;
    const sunCol = isSunset ? '#ff944d' : '#fff3c4';
    pxRect(ctx, sx - 3, sy - 3, 7, 7, sunCol);
    pxRect(ctx, sx - 2, sy - 4, 5, 1, sunCol);
    pxRect(ctx, sx - 2, sy + 4, 5, 1, sunCol);
    pxRect(ctx, sx - 4, sy - 2, 1, 5, sunCol);
    pxRect(ctx, sx + 4, sy - 2, 1, 5, sunCol);
  }

  // Stars at twilight & night
  const starAmt = Math.max(smooth(51, 56, t), (1 - smooth(0, 5.5, t)) * 0.65);
  if (starAmt > 0.1) {
    const count = Math.floor(W * 0.20);
    for (let i = 0; i < count; i++) {
      const sx = Math.floor(hash(i * 17 + 5) * W);
      const sy = 5 + Math.floor(hash(i * 29 + 11) * (horizonY * 0.5));
      const tw = 0.5 + 0.5 * Math.sin(t * 2.2 + i * 2.1);
      if (tw * starAmt > 0.44) {
        pxRect(ctx, sx, sy, 1, 1, tw * starAmt > 0.78 ? '#ffffff' : '#94a8d4');
      }
    }
  }
}

function drawClouds(ctx, W, sky, t) {
  const vis = clamp((sky.amb - 0.16) / 0.8, 0, 1);
  if (vis < 0.08) return;
  const sunsetTint = smooth(40, 46.5, t) * (1 - smooth(49, 54, t));
  const lit = mixHex(mixHex('#dce6f2', '#ff8c59', sunsetTint), '#2c354f', 1 - vis);
  const shd = mixHex(mixHex('#8ca1b8', '#99424b', sunsetTint), '#1a2338', 1 - vis);
  const count = Math.max(4, Math.floor(W / 55));

  for (let i = 0; i < count; i++) {
    const cw = 22 + Math.floor(hash(i * 13 + 7) * 28);
    const ch = 4 + Math.floor(hash(i * 19 + 3) * 4);
    const span = W + cw + 30;
    const cx = Math.floor(((hash(i * 23 + 1) * span + t * (1.3 + (i % 3) * 0.35)) % span) - cw);
    const cy = 10 + Math.floor(hash(i * 31 + 9) * 24);
    pxRect(ctx, cx, cy + 2, cw, ch - 1, shd);
    pxRect(ctx, cx + 2, cy, cw - 4, ch - 2, lit);
    pxRect(ctx, cx + 5, cy - 1, Math.max(5, cw - 12), 1, lit);
  }
}

// Tall layered cedar windbreak trees (防風林・杉並木) framing the left farmland
function drawWindbreak(ctx, W, horizonY, sky, t) {
  const leafDark = mixHex('#0d1d18', '#1d4525', sky.amb);
  const leafMid = mixHex('#142c22', '#356e35', sky.amb);
  const trunk = mixHex('#171210', '#3d2c20', sky.amb);
  const leftEnd = Math.round(W * 0.44);

  for (let x = 2; x < leftEnd; x += 6) {
    const h = 14 + Math.floor(hash(x * 13 + 5) * 14);
    const sway = Math.sin(t * 1.15 + x * 0.15) > 0.78 ? 1 : 0;
    pxRect(ctx, x + 2, horizonY - 5, 1, 6, trunk);
    for (let tier = 0; tier < 4; tier++) {
      const tw = 8 - tier * 1.6;
      const ty = horizonY - 5 - tier * Math.floor(h / 4);
      const sx = x + 2 + (tier >= 2 ? sway : 0);
      pxRect(ctx, sx - Math.floor(tw / 2), ty, tw, Math.ceil(h / 4) + 1, tier % 2 === 0 ? leafDark : leafMid);
    }
  }
}

// Razor-sharp split terrain: vivid green farmland (left) vs long Runway A (right)
function drawTerrain(ctx, W, horizonY, sky, lightOn, t) {
  const splitX = Math.round(W * 0.48);
  const soilDark = mixHex('#12100e', '#4f3b28', sky.amb);
  const soilMid = mixHex('#1c1812', '#70553a', sky.amb);
  const cropBright = mixHex('#12291a', '#4c8c38', sky.amb);
  const concrete = mixHex('#1b202e', '#868b94', sky.amb);
  const concreteDark = mixHex('#121622', '#5b6069', sky.amb);
  const gravel = mixHex('#18171a', '#69625a', sky.amb);

  // Farmland left half
  pxRect(ctx, 0, horizonY, splitX, H - horizonY, soilMid);
  for (let i = 0; i < 10; i++) {
    const topX = Math.round((i / 10) * splitX);
    const botX = Math.round(lerp(-20, splitX + 10, i / 10));
    for (let y = horizonY; y < H; y++) {
      const s = (y - horizonY) / (H - horizonY);
      const fx = Math.round(lerp(topX, botX, s));
      pxRect(ctx, fx, y, 3, 1, i % 2 === 0 ? cropBright : soilDark);
    }
  }

  // Airport zone & long Runway A right half
  pxRect(ctx, splitX, horizonY, W - splitX, H - horizonY, gravel);
  for (let y = horizonY + 1; y < H; y++) {
    const s = (y - horizonY) / (H - horizonY);
    const rx0 = Math.round(lerp(splitX + 10, splitX + 2, s));
    const rx1 = Math.round(lerp(W - 6, W + 6, s));
    pxRect(ctx, rx0, y, rx1 - rx0, 1, concrete);
    pxRect(ctx, rx0, y, 2, 1, concreteDark);
    // Bold dashed white centerline markings
    if ((y - horizonY) % 5 < 3) {
      const cw = Math.max(1, Math.round(1 + s * 2));
      pxRect(ctx, Math.round((rx0 + rx1) * 0.5) - Math.floor(cw / 2), y, cw, 1, mixHex('#404859', '#f2f4f7', sky.amb));
    }
    // Piano-key threshold markings near bottom foreground
    if (y > H - 10 && y < H - 5 && ((y - H + 10) % 2 === 0)) {
      pxRect(ctx, rx0 + 6, y, Math.max(4, Math.round((rx1 - rx0) * 0.25)), 1, mixHex('#4a5366', '#f2f4f7', sky.amb));
      pxRect(ctx, rx1 - 6 - Math.max(4, Math.round((rx1 - rx0) * 0.25)), y, Math.max(4, Math.round((rx1 - rx0) * 0.25)), 1, mixHex('#4a5366', '#f2f4f7', sky.amb));
    }
    // Blazing runway edge & approach lights at dusk/night
    if (lightOn > 0.2 && (y - horizonY) % 4 === 0) {
      pxRect(ctx, rx0 + 1, y, 2, 1, '#fff09e');
      pxRect(ctx, Math.min(W - 2, rx1 - 2), y, 2, 1, '#fff09e');
      // Centerline green/amber lead-in lights
      if ((y - horizonY) % 8 === 0) {
        pxRect(ctx, Math.round((rx0 + rx1) * 0.5), y, 1, 1, y < horizonY + 14 ? '#6bff95' : '#ffcf66');
      }
    }
  }

  // Stark boundary embankment separating farmland from airport
  for (let y = horizonY; y < H; y++) {
    pxRect(ctx, splitX - 1, y, 2, 1, mixHex('#1a1d26', '#4c525e', sky.amb));
  }
}

// Left Stronghold: Farmhouse, Solidarity Hut (団結小屋) with forest of red flags, and GIANT red-and-white Iwayama Tower
function drawFarmAndTower(ctx, W, horizonY, sky, nightLamp, t) {
  const roofDark = mixHex('#171a24', '#38404d', sky.amb);
  const wallFarm = mixHex('#241f1b', '#a1947e', sky.amb);
  const hutWall = mixHex('#261d17', '#826142', sky.amb);
  const hutRoof = mixHex('#2b1514', '#9c362c', sky.amb);

  // Red-and-white painted steel truss colors for the iconic obstruction tower (岩山大鉄塔)
  const steelRed = mixHex('#47191a', '#d9382e', sky.amb);
  const steelWhite = mixHex('#383e4d', '#f0f2f5', sky.amb);
  const steelShade = mixHex('#1e222e', '#636a78', sky.amb);

  // Farmhouse beside the cedar windbreak
  const fx = Math.round(W * 0.04);
  const fy = horizonY + 15;
  pxRect(ctx, fx, fy - 10, 26, 10, wallFarm);
  pxRect(ctx, fx - 2, fy - 14, 30, 4, roofDark);
  pxRect(ctx, fx + 2, fy - 17, 22, 3, roofDark);
  // Warm amber window light burning steadily at night right beside the bright airport
  const winCol = nightLamp > 0.18 ? '#ffbe4d' : '#1b2230';
  pxRect(ctx, fx + 4, fy - 7, 5, 4, winCol);
  pxRect(ctx, fx + 16, fy - 7, 5, 4, winCol);
  if (nightLamp > 0.35) {
    // Subtle warm spill onto yard
    pxRect(ctx, fx + 3, fy + 1, 7, 2, '#694922');
    pxRect(ctx, fx + 15, fy + 1, 7, 2, '#694922');
  }

  // Solidarity Hut (団結小屋) with vivid white signboard & dense cluster of red flags
  const hx = Math.round(W * 0.19);
  const hy = horizonY + 20;
  pxRect(ctx, hx, hy - 11, 22, 11, hutWall);
  pxRect(ctx, hx - 1, hy - 14, 24, 3, hutRoof);
  // Crisp white signboard
  pxRect(ctx, hx + 2, hy - 10, 18, 3, '#f2efe6');
  pxRect(ctx, hx + 4, hy - 9, 14, 1, '#26242e');
  // Warm glowing doorway lantern
  pxRect(ctx, hx + 9, hy - 5, 4, 5, nightLamp > 0.18 ? '#ffad42' : '#261f1a');
  // Forest of fluttering red flags on the Solidarity Hut roof
  for (let i = 0; i < 3; i++) {
    const rfx = hx + 3 + i * 7;
    const wave = Math.sin(t * 5.2 + i * 1.4) > 0 ? 0 : 1;
    pxRect(ctx, rfx, hy - 24, 1, 10, '#857d70');
    pxRect(ctx, rfx + 1, hy - 24 + wave, 6, 4, i === 1 ? '#e0352b' : '#c92e26');
  }

  // COLOSSAL Red-and-White Steel Lattice Obstruction Tower (岩山大鉄塔 motif, soaring near top edge!)
  const tx = Math.round(W * 0.34);
  const tBaseY = horizonY + 10;
  const tTopY = 7;
  const tH = tBaseY - tTopY;
  for (let y = tTopY; y <= tBaseY; y++) {
    const s = (y - tTopY) / tH;
    const halfW = Math.round(lerp(3, 12, s));
    const band = Math.floor((y - tTopY) / 11) % 2;
    const col = band === 0 ? steelRed : steelWhite;
    // Thick outer steel legs
    pxRect(ctx, tx - halfW, y, 2, 1, col);
    pxRect(ctx, tx + halfW - 1, y, 2, 1, col);
    // Crisp horizontal crossbars
    if ((y - tTopY) % 7 === 0) {
      pxRect(ctx, tx - halfW, y, halfW * 2 + 1, 1, col);
    } else {
      // Diagonal X-truss lacing
      const diag = ((y - tTopY) % 7) / 7;
      const dx1 = Math.round(lerp(-halfW, halfW, diag));
      const dx2 = Math.round(lerp(halfW, -halfW, diag));
      pxRect(ctx, tx + dx1, y, 1, 1, steelShade);
      pxRect(ctx, tx + dx2, y, 1, 1, steelShade);
    }
  }
  // Upper steel lookout platform & large fluttering red flag
  pxRect(ctx, tx - 7, tTopY + 13, 15, 2, steelWhite);
  const twave = Math.sin(t * 5.8) > 0 ? 0 : 1;
  pxRect(ctx, tx + 3, tTopY + 4 + twave, 12, 5, '#e02f26');
  pxRect(ctx, tx + 11, tTopY + 5 + twave, 4, 4, '#ab1f18');
  // Blinking bright red aviation warning beacon at the peak
  const blink = Math.sin(t * 5.5) > 0.0;
  pxRect(ctx, tx, tTopY - 3, 1, 3, steelWhite);
  pxRect(ctx, tx - 1, tTopY - 4, 3, 2, blink ? '#ff3c30' : '#6b1a16');
  if (blink) {
    pxRect(ctx, tx, tTopY - 5, 1, 4, '#ff8e87');
  }
}

// Strong column of farmers & supporters with tall fluttering red/white banners & placards
function drawSupporters(ctx, W, horizonY, sky, t) {
  const silhouette = mixHex('#141824', '#2c3240', sky.amb);
  const towel = mixHex('#3c414f', '#f0ede4', sky.amb);
  const startX = Math.round(W * 0.12);
  const endX = Math.round(W * 0.46);
  const count = Math.max(9, Math.floor((endX - startX) / 5));

  for (let i = 0; i < count; i++) {
    const px = startX + i * 5 + (i % 2);
    const py = horizonY + 23 + (i % 3) * 2;
    const sway = Math.sin(t * 2.4 + i * 1.2) > 0.65 ? 1 : 0;
    pxRect(ctx, px, py - 5, 2, 4, silhouette);
    pxRect(ctx, px, py - 6, 2, 1, i % 3 === 0 ? towel : silhouette);

    if (i % 3 === 0) {
      pxRect(ctx, px + 2, py - 21, 1, 17, '#756c5e');
      pxRect(ctx, px + 3 + sway, py - 20, 4, 8, i % 6 === 0 ? '#de352c' : '#f2ede0');
    } else if (i % 3 === 1) {
      pxRect(ctx, px + 1, py - 11, 1, 6, '#6e6559');
      pxRect(ctx, px - 1, py - 14, 6, 3, '#ebe6d8');
    }
  }
}

// Right Side: GIANT white control tower (with rotating radar), crane, bulldozer & security line
function drawAirportSide(ctx, W, horizonY, sky, lightOn, t) {
  const towerWhite = mixHex('#293142', '#e8edf2', sky.amb);
  const towerShade = mixHex('#1a2030', '#a4aebc', sky.amb);
  const cabGlass = lightOn > 0.2 ? '#ffea99' : '#1b2d42';
  const craneYellow = mixHex('#3b321c', '#e6a322', sky.amb);
  const secBlue = mixHex('#162038', '#2c4880', sky.amb);
  const beaconOn = Math.sin(t * 10) > 0;

  // GIANT white Narita-style control tower (管制塔)
  const cx = Math.round(W * 0.78);
  const baseY = horizonY + 11;
  pxRect(ctx, cx - 4, baseY - 52, 8, 52, towerWhite);
  pxRect(ctx, cx + 1, baseY - 52, 3, 52, towerShade);
  // Flared bright observation cab
  pxRect(ctx, cx - 9, baseY - 58, 18, 6, towerWhite);
  pxRect(ctx, cx - 8, baseY - 57, 16, 4, cabGlass);
  pxRect(ctx, cx - 10, baseY - 60, 20, 2, towerShade);
  // Rotating rooftop radar dish
  const radarW = Math.max(2, Math.abs(Math.round(Math.cos(t * 2.8) * 7)));
  pxRect(ctx, cx, baseY - 66, 1, 6, towerShade);
  pxRect(ctx, cx - Math.floor(radarW / 2), baseY - 66, radarW, 2, towerWhite);
  pxRect(ctx, cx, baseY - 68, 1, 2, Math.sin(t * 4.5) > 0 ? '#ff4236' : '#631d19');

  // Distant terminal building
  const termX = Math.min(W - 28, cx + 16);
  pxRect(ctx, termX, baseY - 12, 24, 12, towerShade);
  pxRect(ctx, termX + 2, baseY - 9, 20, 2, lightOn > 0.2 ? '#ffe18f' : '#2a3548');

  // Construction crane pivoting slowly
  const crx = Math.round(W * 0.61);
  const cry = horizonY + 8;
  pxRect(ctx, crx, cry - 32, 2, 32, craneYellow);
  const boomDir = Math.sin(t * 0.35) > -0.1 ? 1 : -1;
  pxRect(ctx, crx - (boomDir < 0 ? 18 : 5), cry - 32, 24, 2, craneYellow);
  pxRect(ctx, crx + boomDir * 15, cry - 30, 1, 10, '#6a707d');

  // Yellow bulldozer near the boundary
  const bx = Math.round(W * 0.56);
  const by = horizonY + 13;
  pxRect(ctx, bx, by - 5, 9, 4, craneYellow);
  pxRect(ctx, bx + 3, by - 8, 4, 3, craneYellow);
  pxRect(ctx, bx - 2, by - 4, 2, 4, '#595f6b');
  pxRect(ctx, bx, by - 1, 9, 2, '#14171f');

  // Security vehicles lined along the boundary
  for (let i = 0; i < 3; i++) {
    const vx = Math.round(W * 0.51) + i * 16;
    const vy = horizonY + 23 + (i % 2) * 3;
    if (vx + 13 >= W) continue;
    pxRect(ctx, vx, vy - 5, 13, 4, secBlue);
    pxRect(ctx, vx + 1, vy - 6, 11, 1, towerShade);
    pxRect(ctx, vx + 2, vy - 1, 2, 1, '#0d1017');
    pxRect(ctx, vx + 9, vy - 1, 2, 1, '#0d1017');
    pxRect(ctx, vx + 5, vy - 7, 2, 1, beaconOn === (i % 2 === 0) ? '#ff4036' : '#6e1c18');
  }
}

// Morning mist low over the Hokusō plateau fields
function drawMorningMist(ctx, W, horizonY, t) {
  const mistAmt = 1 - smooth(8.0, 14.5, t);
  if (mistAmt < 0.05) return;
  for (let y = horizonY - 8; y < horizonY + 15; y += 2) {
    for (let x = 0; x < W; x += 2) {
      const wave = 0.5 + 0.5 * Math.sin(x * 0.06 + t * 0.85 + y * 0.25);
      if (wave * mistAmt > 0.52) {
        pxRect(ctx, x, y, 2, 1, '#cfd9e6');
      }
    }
  }
}

// Dramatic dual smoke plumes at the boundary: white smoke screen + dark black tire smoke
function drawBoundarySmoke(ctx, W, horizonY, t) {
  const amt = smooth(11, 16, t) * (1 - smooth(35, 41, t));
  if (amt < 0.05) return;
  const originX = Math.round(W * 0.48);

  // White smoke screen
  const whiteCount = Math.round(22 * amt);
  for (let i = 0; i < whiteCount; i++) {
    const seed = hash(i * 37 + 9);
    const cycle = (t * (0.24 + seed * 0.18) + seed * 4) % 1;
    const sx = originX + 2 + cycle * W * 0.14 + Math.sin(t + i) * 5;
    const sy = horizonY + 12 - cycle * 36;
    const r = 2 + Math.floor(cycle * 5);
    const col = cycle < 0.45 ? '#edf2f7' : cycle < 0.75 ? '#b4bfcc' : '#798594';
    pxRect(ctx, sx - r, sy - 1, r * 2, 3, col);
  }

  // Dark rising tire smoke column right beside the boundary
  const blackCount = Math.round(18 * amt);
  for (let i = 0; i < blackCount; i++) {
    const seed = hash(i * 53 + 17);
    const cycle = (t * (0.21 + seed * 0.16) + seed * 5) % 1;
    const sx = originX - 8 + cycle * W * 0.08 + Math.cos(t * 0.9 + i) * 4;
    const sy = horizonY + 14 - cycle * 52;
    const r = 2 + Math.floor(cycle * 4);
    const col = cycle < 0.35 ? '#1c1d24' : cycle < 0.7 ? '#31333d' : '#4f525e';
    pxRect(ctx, sx - r, sy - 1, r * 2, 3, col);
  }
}

// HUGE climactic passenger jet flying past the red-and-white lattice tower at dusk & night!
function drawAircraft(ctx, W, horizonY, t) {
  let s = -1;
  if (t >= 41 && t <= 53) s = (t - 41) / 12;
  else if (t >= 54.5 && t <= 61.5) s = (t - 54.5) / 7;
  if (s < 0) return;

  // Sweep dynamically from near the tower top across the sky
  const px = Math.round(lerp(W * 0.30, W + 26, s));
  const py = Math.round(lerp(horizonY - 26, 15, Math.pow(s, 0.88)));

  // Long luminous contrail / exhaust wake trailing behind the jet
  for (let i = 1; i <= 18; i++) {
    const cx = px - 10 - i * 4;
    const cy = py + Math.round(i * 1.15);
    if (cx > W * 0.22 && cy < horizonY - 2) {
      pxRect(ctx, cx, cy, 3, 1, i < 6 ? '#f5efe1' : i < 12 ? '#b8c4d9' : '#6f7e9c');
    }
  }

  // Dazzling landing headlight cone projecting forward
  for (let d = 1; d <= 14; d++) {
    const lx = px + 11 + d;
    const halfH = Math.floor(d * 0.28);
    if ((d & 1) === 0) {
      pxRect(ctx, lx, py - halfH, 1, halfH * 2 + 1, d < 5 ? '#fffbe0' : '#ffd87a');
    }
  }

  // Large iconic passenger jet silhouette (white fuselage, bright RED tail fin)
  pxRect(ctx, px - 10, py - 1, 20, 4, '#f0f4fa'); // main fuselage
  pxRect(ctx, px + 9, py, 3, 3, '#f0f4fa'); // nose cone
  pxRect(ctx, px - 10, py + 2, 18, 1, '#98a6ba'); // underside shadow
  pxRect(ctx, px - 11, py - 7, 5, 6, '#e02f26'); // iconic vivid red tail fin
  pxRect(ctx, px - 8, py - 8, 3, 2, '#f03e35');
  pxRect(ctx, px - 3, py + 2, 9, 2, '#8c99ad'); // swept wing
  pxRect(ctx, px - 1, py + 4, 4, 1, '#5d687a'); // engine pod

  // Crisp red/green navigation lights & flashing white strobe
  pxRect(ctx, px + 11, py + 1, 2, 1, '#ffffff'); // nose landing light
  pxRect(ctx, px + 3, py + 3, 1, 1, '#ff3b30'); // port red nav light
  pxRect(ctx, px + 3, py - 2, 1, 1, '#4cff7a'); // starboard green nav light
  if (Math.sin(t * 16) > 0) {
    pxRect(ctx, px - 1, py - 2, 2, 1, '#ffffff'); // top strobe
  }
}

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
    const lightOn = smooth(42, 49, t);
    const nightLamp = Math.max(smooth(45, 51, t), 1 - smooth(0, 6.5, t));

    drawSky(ctx, W, horizonY, sky, t);
    drawClouds(ctx, W, sky, t);
    drawWindbreak(ctx, W, horizonY, sky, t);
    drawTerrain(ctx, W, horizonY, sky, lightOn, t);
    drawFarmAndTower(ctx, W, horizonY, sky, nightLamp, t);
    drawSupporters(ctx, W, horizonY, sky, t);
    drawAirportSide(ctx, W, horizonY, sky, lightOn, t);
    drawMorningMist(ctx, W, horizonY, t);
    drawBoundarySmoke(ctx, W, horizonY, t);
    drawAircraft(ctx, W, horizonY, t);
    drawNightFade(ctx, W, t);
  }

  resize();
  return { render, resize };
}
