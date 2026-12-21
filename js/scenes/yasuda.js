// yasuda.js — 東大安田講堂事件 (1969年1月18日 07:00 〜 1月19日 17:46)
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

// Deterministic integer hash for repeatable pseudo-random pixel detail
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

// Smoothstep helper
function smooth(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

// Timeline mapping: t in [0, 64] -> 1969-01-18 07:00 to 1969-01-19 17:46 (2086 minutes)
const TOTAL_MINUTES = 34 * 60 + 46;

export function clockAt(rawT) {
  const t = ((rawT % LOOP) + LOOP) % LOOP;
  const minsFromStart = Math.round((t / LOOP) * TOTAL_MINUTES);
  const absMin = 7 * 60 + minsFromStart;
  const hh = Math.floor((absMin % 1440) / 60);
  const mm = absMin % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

// Keyframe palette interpolation for sky & ambient mood across the 35-hour timelapse
// Top color is always anchored to NIGHT (#0a1230) so the canvas merges seamlessly into background.
const SKY_KEYS = [
  { t: 0.0, mid: '#182442', hor: '#2b3957', amb: 0.25 }, // Jan 18 07:00 cold pre-dawn
  { t: 5.0, mid: '#3b4e70', hor: '#8b7a78', amb: 0.62 }, // Jan 18 ~09:40 pale winter dawn
  { t: 11.0, mid: '#4d6584', hor: '#9eaec0', amb: 0.92 }, // Jan 18 ~13:00 crisp winter day
  { t: 19.0, mid: '#49617f', hor: '#95a5b7', amb: 0.95 }, // Jan 18 ~17:20 (compressed midday action)
  { t: 23.0, mid: '#353e5e', hor: '#9b644f', amb: 0.65 }, // Jan 18 ~19:30 dusk amber glow
  { t: 27.0, mid: '#121d3b', hor: '#222f4d', amb: 0.22 }, // Jan 18 night
  { t: 36.0, mid: '#0f1833', hor: '#1c2742', amb: 0.20 }, // Jan 19 pre-dawn
  { t: 42.0, mid: '#354054', hor: '#667180', amb: 0.58 }, // Jan 19 overcast morning
  { t: 50.0, mid: '#3d4757', hor: '#737d8a', amb: 0.72 }, // Jan 19 cloudy afternoon + sleet
  { t: 57.5, mid: '#2f374a', hor: '#5c5b69', amb: 0.52 }, // Jan 19 late afternoon stillness
  { t: 64.0, mid: '#111a36', hor: '#222d48', amb: 0.22 }, // fade back to night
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

// Fill a rectangle with integer pixel snapping
function pxRect(ctx, x, y, w, h, color) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const rw = Math.round(w);
  const rh = Math.round(h);
  if (rw <= 0 || rh <= 0) return;
  ctx.fillStyle = color;
  ctx.fillRect(rx, ry, rw, rh);
}

// Bayer-dithered sky gradient (upper edge strictly NIGHT)
function drawSky(ctx, W, horizonY, sky, t) {
  const cTop = sky.top;
  const cMid = sky.mid;
  const cHor = sky.hor;
  for (let y = 0; y < horizonY; y++) {
    const v = y / Math.max(1, horizonY - 1);
    let colorA, colorB, local;
    if (v < 0.45) {
      colorA = cTop;
      colorB = cMid;
      local = v / 0.45;
    } else {
      colorA = cMid;
      colorB = cHor;
      local = (v - 0.45) / 0.55;
    }
    // Keep top 4 rows pure NIGHT for seamless blending with gallery background
    if (y < 4) {
      ctx.fillStyle = NIGHT;
      ctx.fillRect(0, y, W, 1);
      continue;
    }
    for (let x = 0; x < W; x++) {
      const bayer = BAYER4[y & 3][x & 3] / 16;
      ctx.fillStyle = local > bayer ? colorB : colorA;
      ctx.fillRect(x, y, 1, 1);
    }
  }

  // Stars during night window (t ~ 24..39)
  const nightAmt = Math.max(
    smooth(23.5, 27.5, t) * (1 - smooth(35.5, 39.5, t)),
    (1 - smooth(0, 4.5, t)) * 0.55
  );
  if (nightAmt > 0.1) {
    const starCount = Math.floor(W * 0.16);
    for (let i = 0; i < starCount; i++) {
      const sx = Math.floor(hash(i * 19 + 7) * W);
      const sy = 5 + Math.floor(hash(i * 31 + 13) * (horizonY * 0.48));
      const twinkle = 0.55 + 0.45 * Math.sin(t * 2.2 + i * 1.7);
      if (twinkle * nightAmt > 0.48) {
        pxRect(ctx, sx, sy, 1, 1, twinkle * nightAmt > 0.78 ? '#dce6ff' : '#8094bf');
      }
    }
  }
}

// Distant winter clouds drifting slowly across the sky
function drawClouds(ctx, W, sky, t) {
  const dayFactor = clamp((sky.amb - 0.25) / 0.7, 0, 1);
  if (dayFactor < 0.08) return;
  const overcast = smooth(39, 48, t);
  const cloudColor = mixHex('#27324b', mixHex('#c8d2de', '#8a95a3', overcast), dayFactor);
  const shadowColor = mixHex('#1a2338', mixHex('#8594a8', '#5f6978', overcast), dayFactor);
  const drift = t * 1.3;
  const count = Math.max(4, Math.floor(W / 58));

  for (let i = 0; i < count; i++) {
    const baseW = 24 + Math.floor(hash(i * 11 + 3) * 28);
    const baseH = 4 + Math.floor(hash(i * 17 + 5) * 5);
    const span = W + baseW + 24;
    const cx = Math.floor(((hash(i * 23 + 1) * span + drift * (0.65 + (i % 3) * 0.2)) % span) - baseW);
    const cy = 10 + Math.floor(hash(i * 29 + 9) * (overcast > 0.3 ? 32 : 24));
    pxRect(ctx, cx, cy + 2, baseW, baseH - 1, shadowColor);
    pxRect(ctx, cx + 2, cy, baseW - 4, baseH - 2, cloudColor);
    pxRect(ctx, cx + 6, cy - 2, Math.max(6, baseW - 14), 2, cloudColor);
  }
}

// Distant campus buildings silhouette (Faculty of Engineering / Science wings)
function drawCampusHorizon(ctx, W, groundY, sky) {
  const silDark = mixHex('#0e1529', '#384152', sky.amb);
  const silLight = mixHex('#161e36', '#4a5568', sky.amb);
  const roof = mixHex('#0b1122', '#2b3342', sky.amb);

  // Left distant academic block
  const lw = Math.round(W * 0.26);
  pxRect(ctx, 0, groundY - 26, lw, 26, silDark);
  pxRect(ctx, 0, groundY - 28, lw, 2, roof);
  for (let x = 4; x < lw - 4; x += 6) {
    pxRect(ctx, x, groundY - 22, 2, 3, silLight);
    pxRect(ctx, x, groundY - 15, 2, 3, silLight);
  }

  // Right distant academic block
  const rx = Math.round(W * 0.74);
  const rw = W - rx;
  pxRect(ctx, rx, groundY - 24, rw, 24, silDark);
  pxRect(ctx, rx, groundY - 26, rw, 2, roof);
  for (let x = rx + 4; x < W - 4; x += 6) {
    pxRect(ctx, x, groundY - 20, 2, 3, silLight);
    pxRect(ctx, x, groundY - 13, 2, 3, silLight);
  }
}

// Bare winter ginkgo tree (銀杏並木) drawn recursively/deterministically
function drawGinkgo(ctx, x, groundY, height, spread, sky, t) {
  const trunk = mixHex('#181518', '#3c302b', sky.amb);
  const twig = mixHex('#1f1b1f', '#52423a', sky.amb);
  const sway = Math.sin(t * 0.9 + x * 0.13) > 0.7 ? 1 : 0;

  // Main trunk
  pxRect(ctx, x - 1, groundY - height, 3, height, trunk);
  pxRect(ctx, x - 2, groundY - 5, 5, 5, trunk);

  // Primary vertical-ish branches typical of pruned Hongo ginkgos
  const tiers = [
    { dy: Math.round(height * 0.45), len: spread, dir: -1 },
    { dy: Math.round(height * 0.52), len: spread, dir: 1 },
    { dy: Math.round(height * 0.72), len: Math.round(spread * 0.85), dir: -1 },
    { dy: Math.round(height * 0.76), len: Math.round(spread * 0.82), dir: 1 },
    { dy: Math.round(height * 0.92), len: Math.round(spread * 0.55), dir: -1 },
    { dy: Math.round(height * 0.95), len: Math.round(spread * 0.52), dir: 1 },
  ];
  for (let i = 0; i < tiers.length; i++) {
    const b = tiers[i];
    const by = groundY - b.dy;
    for (let s = 1; s <= b.len; s++) {
      const bx = x + b.dir * s + (s > 3 ? sway : 0);
      const lift = Math.floor(s * 0.65);
      pxRect(ctx, bx, by - lift, 1, 1, s < 3 ? trunk : twig);
      if (s % 2 === 0 && s > 1) {
        pxRect(ctx, bx, by - lift - 2, 1, 2, twig);
      }
      if (s === b.len) {
        pxRect(ctx, bx + b.dir, by - lift - 3, 1, 2, twig);
        pxRect(ctx, bx - b.dir, by - lift - 4, 1, 2, twig);
      }
    }
  }
  // Top crown twigs
  pxRect(ctx, x + sway, groundY - height - 5, 1, 5, twig);
  pxRect(ctx, x - 2 + sway, groundY - height - 4, 1, 4, twig);
  pxRect(ctx, x + 2 + sway, groundY - height - 3, 1, 3, twig);
}

// Iconic Yasuda Auditorium (赤褐色スクラッチタイル・中央時計台・左右翼・半円講堂)
function drawYasudaAuditorium(ctx, cx, groundY, W, sky, searchlightAmt, t) {
  const scaleW = clamp(W / 240, 0.82, 1.38);
  const brickBase = mixHex('#2b1817', '#8b3e2f', sky.amb);
  const brickDark = mixHex('#1d1010', '#5e271e', sky.amb);
  const brickLite = mixHex('#432420', '#ab5640', sky.amb);
  const stoneTrim = mixHex('#2c2e38', '#9ea2a6', sky.amb);
  const winGlass = mixHex('#0d1220', '#202b3d', sky.amb);
  const barricadeWood = mixHex('#291d16', '#7b583b', sky.amb);
  const barricadeDesk = mixHex('#38281c', '#9e754c', sky.amb);

  // Subtle floodlight brightening on the scratch-tile facade at night
  const lit = (hex, boost) => mixHex(hex, '#e8d7b2', clamp(searchlightAmt * boost, 0, 0.58));

  const mainW = Math.round(78 * scaleW);
  const wingW = Math.round(28 * scaleW);
  const wingH = 26;
  const centerW = Math.round(26 * scaleW);
  const towerH = 60;
  const hallW = Math.round(46 * scaleW);
  const hallH = 34;

  // Rear semicircular auditorium dome silhouette
  const hallX = cx - Math.floor(hallW / 2);
  pxRect(ctx, hallX, groundY - hallH, hallW, hallH, lit(brickDark, 0.25));
  pxRect(ctx, hallX + 3, groundY - hallH - 3, hallW - 6, 3, stoneTrim);

  // Left and right flanking wings
  const leftWingX = cx - Math.floor(mainW / 2);
  const rightWingX = cx + Math.floor(mainW / 2) - wingW;
  for (const wx of [leftWingX, rightWingX]) {
    pxRect(ctx, wx, groundY - wingH, wingW, wingH, lit(brickBase, 0.32));
    // Horizontal scratch-tile texture bands
    for (let y = groundY - wingH + 3; y < groundY - 2; y += 3) {
      pxRect(ctx, wx + 1, y, wingW - 2, 1, lit(brickDark, 0.22));
    }
    // Stone cornice & parapet
    pxRect(ctx, wx - 1, groundY - wingH - 2, wingW + 2, 2, lit(stoneTrim, 0.45));
    pxRect(ctx, wx, groundY - wingH - 4, wingW, 2, lit(brickLite, 0.35));

    // Tall arched Gothic-inspired windows
    const cols = Math.max(3, Math.floor((wingW - 6) / 6));
    const step = (wingW - 6) / cols;
    for (let c = 0; c < cols; c++) {
      const gx = Math.round(wx + 3 + c * step);
      pxRect(ctx, gx, groundY - 21, 3, 14, winGlass);
      pxRect(ctx, gx + 1, groundY - 22, 1, 1, winGlass);
      // Desk/chair barricade stacked inside windows (reduced after 19th 16:00)
      const barricadeLeft = 1 - smooth(54, 59, t);
      if (barricadeLeft > 0.15) {
        const bh = Math.round(6 * barricadeLeft);
        pxRect(ctx, gx, groundY - 7 - bh, 3, bh, barricadeWood);
        if (bh >= 3) pxRect(ctx, gx, groundY - 7 - bh, 2, 1, barricadeDesk);
      }
    }
  }

  // Central entrance portico & wide steps
  const porticoW = Math.round(34 * scaleW);
  const porticoX = cx - Math.floor(porticoW / 2);
  pxRect(ctx, porticoX, groundY - 30, porticoW, 30, lit(brickBase, 0.38));
  pxRect(ctx, porticoX - 2, groundY - 3, porticoW + 4, 3, stoneTrim);
  pxRect(ctx, porticoX + 2, groundY - 5, porticoW - 4, 2, stoneTrim);
  // Entrance triple archways
  for (let i = -1; i <= 1; i++) {
    const ax = cx + i * Math.round(9 * scaleW) - 2;
    pxRect(ctx, ax, groundY - 14, 5, 9, '#0b0e18');
    pxRect(ctx, ax + 1, groundY - 15, 3, 1, '#0b0e18');
    // Barricade at main doorway
    const doorBar = 1 - smooth(52, 58, t);
    if (doorBar > 0.2) {
      pxRect(ctx, ax, groundY - 9, 5, 4, barricadeWood);
      pxRect(ctx, ax + 1, groundY - 10, 3, 1, barricadeDesk);
    }
  }

  // Iconic central clock tower (時計台)
  const tx = cx - Math.floor(centerW / 2);
  const topY = groundY - towerH;
  pxRect(ctx, tx, topY, centerW, towerH - 22, lit(brickBase, 0.44));
  // Vertical buttress pilasters
  pxRect(ctx, tx + 2, topY + 2, 2, towerH - 24, lit(brickLite, 0.48));
  pxRect(ctx, tx + centerW - 4, topY + 2, 2, towerH - 24, lit(brickLite, 0.48));
  // Horizontal scratch-tile bands
  for (let y = topY + 6; y < groundY - 24; y += 3) {
    pxRect(ctx, tx + 4, y, centerW - 8, 1, lit(brickDark, 0.28));
  }
  // Upper crown & stone cornice
  pxRect(ctx, tx - 1, topY - 2, centerW + 2, 3, lit(stoneTrim, 0.55));
  pxRect(ctx, tx + 2, topY - 5, centerW - 4, 3, lit(brickLite, 0.48));

  // Clock face (white circle with dark hands showing approximate time)
  const clockX = cx;
  const clockY = topY + 11;
  pxRect(ctx, clockX - 4, clockY - 4, 9, 9, '#d9d8cc');
  pxRect(ctx, clockX - 3, clockY - 5, 7, 1, '#d9d8cc');
  pxRect(ctx, clockX - 3, clockY + 5, 7, 1, '#d9d8cc');
  pxRect(ctx, clockX - 5, clockY - 3, 1, 7, '#d9d8cc');
  pxRect(ctx, clockX + 5, clockY - 3, 1, 7, '#d9d8cc');
  // Hands
  const angle = (t / LOOP) * Math.PI * 10;
  pxRect(ctx, clockX, clockY, 1, 1, '#1a1a22');
  pxRect(ctx, clockX + Math.round(Math.cos(angle) * 2), clockY + Math.round(Math.sin(angle) * 2), 1, 1, '#1a1a22');
  pxRect(ctx, clockX + Math.round(Math.cos(angle * 0.2) * 3), clockY + Math.round(Math.sin(angle * 0.2) * 3), 1, 1, '#1a1a22');

  // Vertical tall slit windows below clock
  pxRect(ctx, cx - 5, topY + 21, 3, 12, winGlass);
  pxRect(ctx, cx + 3, topY + 21, 3, 12, winGlass);
  // Subtle warm interior lantern glow at night inside barricaded upper room
  if (searchlightAmt > 0.3 && t < 53) {
    pxRect(ctx, cx - 4, topY + 26, 2, 2, '#9e6b32');
  }

  // Rooftop desk barricade silhouettes (cleared by ~17:46)
  const roofBarAmt = 1 - smooth(51, 57, t);
  if (roofBarAmt > 0.1) {
    pxRect(ctx, tx - 1, topY - 8, 6, Math.ceil(3 * roofBarAmt), barricadeWood);
    pxRect(ctx, tx + centerW - 5, topY - 8, 5, Math.ceil(3 * roofBarAmt), barricadeDesk);
  }

  // Hanging vertical banner (垂れ幕) on the central tower front
  const bannerAmt = 1 - smooth(53.5, 58, t);
  if (bannerAmt > 0.1) {
    const bh = Math.round(16 * bannerAmt);
    const flutter = Math.sin(t * 3.1) > 0.55 ? 1 : 0;
    pxRect(ctx, cx - 1 + flutter, topY + 19, 3, bh, '#e2dfd5');
    for (let by = 2; by < bh - 2; by += 3) {
      pxRect(ctx, cx + flutter, topY + 19 + by, 1, 2, '#22222b');
    }
  }

  // Rooftop flagpole: fluttering red flag during occupation -> lowered/bare mast after 17:46
  const mastX = cx;
  const mastBase = topY - 5;
  pxRect(ctx, mastX, mastBase - 14, 1, 14, '#7d8491');
  if (t < 56.5) {
    const wave = Math.sin(t * 5.0) > 0 ? 0 : 1;
    pxRect(ctx, mastX + 1, mastBase - 14 + wave, 7, 4, '#c4312d');
    pxRect(ctx, mastX + 7, mastBase - 13 + wave, 2, 3, '#9c221f');
  } else if (t > 57.5) {
    // Calm post-clearance bare pennant/flag outline
    const wave = Math.sin(t * 2.5) > 0 ? 0 : 1;
    pxRect(ctx, mastX + 1, mastBase - 14 + wave, 5, 3, '#dce0e6');
    pxRect(ctx, mastX + 3, mastBase - 13 + wave, 1, 1, '#b8322c');
  }

  return { topY, wingH, tx, centerW };
}

// High-pressure white water cannon arc (放水車からの放水)
function drawWaterArc(ctx, x0, y0, x1, y1, t, phase) {
  const steps = 34;
  for (let i = 0; i <= steps; i++) {
    const s = i / steps;
    const wob = Math.sin(t * 14 + s * 10 + phase) * 0.9;
    const x = lerp(x0, x1, s);
    // Parabolic high arc
    const arcLift = Math.sin(s * Math.PI) * 18;
    const y = lerp(y0, y1, s) - arcLift + wob;
    const col = s > 0.72 ? '#e8f1fa' : i % 3 === 0 ? '#ffffff' : '#bfd4e8';
    pxRect(ctx, x, y, s > 0.65 ? 2 : 1, 1, col);
    if (s > 0.78 && (i + Math.floor(t * 20)) % 2 === 0) {
      // Mist spray scattering off scratch-tile wall
      const sx = x + (hash(i * 13 + Math.floor(t * 12)) - 0.5) * 6;
      const sy = y + (hash(i * 29 + Math.floor(t * 12)) - 0.2) * 5;
      pxRect(ctx, sx, sy, 1, 1, '#dbe8f5');
    }
  }
}

// Drifting tear-gas smoke plumes (催涙ガス白煙)
function drawSmoke(ctx, cx, groundY, W, intensity, t) {
  if (intensity < 0.05) return;
  const count = Math.round(28 * intensity);
  for (let i = 0; i < count; i++) {
    const seed = hash(i * 41 + 3);
    const cycle = (t * (0.28 + seed * 0.22) + seed * 5) % 1;
    const dir = i % 2 === 0 ? 1 : -1;
    const sx = cx + dir * (10 + cycle * W * 0.34) + Math.sin(t * 1.1 + i) * 6;
    const sy = groundY - 6 - cycle * 42 - hash(i * 17) * 8;
    const r = 2 + Math.floor(cycle * 5);
    const fade = 1 - Math.abs(cycle - 0.45) * 1.7;
    if (fade <= 0.12) continue;
    const col = fade > 0.6 ? '#d9e0e8' : fade > 0.35 ? '#a5b0bd' : '#6c7785';
    pxRect(ctx, sx - r, sy - Math.floor(r * 0.6), r * 2, Math.max(2, r), col);
    pxRect(ctx, sx - r + 1, sy - Math.floor(r * 0.6) - 1, Math.max(2, r * 2 - 2), 1, col);
  }
}

// Riot police vehicles & water cannon trucks parked around the courtyard
function drawPoliceVehicles(ctx, cx, groundY, W, sky, t) {
  const busBody = mixHex('#182136', '#2b406b', sky.amb);
  const busRoof = mixHex('#242f48', '#8d9bb0', sky.amb);
  const truckBody = mixHex('#1f2633', '#495a73', sky.amb);
  const wheel = '#11131a';
  const strobeOn = Math.sin(t * 10) > 0;

  // Left water-cannon truck
  const ltx = Math.max(12, Math.round(cx - W * 0.27));
  pxRect(ctx, ltx, groundY - 9, 18, 7, truckBody);
  pxRect(ctx, ltx + 12, groundY - 11, 5, 4, busRoof);
  pxRect(ctx, ltx + 1, groundY - 10, 10, 2, busBody);
  pxRect(ctx, ltx + 3, groundY - 2, 3, 2, wheel);
  pxRect(ctx, ltx + 13, groundY - 2, 3, 2, wheel);
  pxRect(ctx, ltx + 14, groundY - 12, 2, 1, strobeOn ? '#ff4a3d' : '#7a1f1b');

  // Right water-cannon truck
  const rtx = Math.min(W - 30, Math.round(cx + W * 0.27) - 18);
  pxRect(ctx, rtx, groundY - 9, 18, 7, truckBody);
  pxRect(ctx, rtx + 1, groundY - 11, 5, 4, busRoof);
  pxRect(ctx, rtx + 7, groundY - 10, 10, 2, busBody);
  pxRect(ctx, rtx + 2, groundY - 2, 3, 2, wheel);
  pxRect(ctx, rtx + 12, groundY - 2, 3, 2, wheel);
  pxRect(ctx, rtx + 2, groundY - 12, 2, 1, !strobeOn ? '#ff4a3d' : '#7a1f1b');

  // Distant armored transport buses
  const lb = Math.max(2, ltx - 24);
  if (lb + 20 < ltx - 2) {
    pxRect(ctx, lb, groundY - 8, 20, 6, busBody);
    pxRect(ctx, lb + 1, groundY - 9, 18, 1, busRoof);
    pxRect(ctx, lb + 3, groundY - 6, 14, 2, '#141a29');
    pxRect(ctx, lb + 3, groundY - 2, 3, 2, wheel);
    pxRect(ctx, lb + 14, groundY - 2, 3, 2, wheel);
  }
  const rb = Math.min(W - 22, rtx + 22);
  if (rb > rtx + 20) {
    pxRect(ctx, rb, groundY - 8, 20, 6, busBody);
    pxRect(ctx, rb + 1, groundY - 9, 18, 1, busRoof);
    pxRect(ctx, rb + 3, groundY - 6, 14, 2, '#141a29');
    pxRect(ctx, rb + 3, groundY - 2, 3, 2, wheel);
    pxRect(ctx, rb + 14, groundY - 2, 3, 2, wheel);
  }

  return {
    leftNozzle: [ltx + 16, groundY - 11],
    rightNozzle: [rtx + 2, groundY - 11],
  };
}

// Standing crowd/squad silhouettes with shields (neutral, no violence or fallen figures)
function drawStandingSquad(ctx, cx, groundY, W, sky, t) {
  const coat = mixHex('#141b2c', '#263654', sky.amb);
  const shield = mixHex('#39455e', '#9ba8b8', sky.amb);
  const helmet = mixHex('#232c42', '#3c5078', sky.amb);
  const presence = 1 - smooth(56, 61, t) * 0.45;
  const count = Math.round(clamp(W / 24, 5, 14) * presence);

  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const rank = Math.floor(i / 2);
    const sx = cx + side * (Math.round(W * 0.14) + rank * 6);
    if (sx < 4 || sx > W - 5) continue;
    const bob = Math.sin(t * 1.4 + i) > 0.85 ? 1 : 0;
    pxRect(ctx, sx, groundY - 5 + bob, 2, 4, coat);
    pxRect(ctx, sx, groundY - 6 + bob, 2, 1, helmet);
    pxRect(ctx, sx - side, groundY - 5 + bob, 1, 4, shield);
  }
}

// Metropolitan Police helicopter circling overhead (警視庁ヘリコプター)
function drawHelicopter(ctx, W, cx, towerTopY, t) {
  const vis = smooth(8, 12, t) * (1 - smooth(52, 56, t));
  if (vis < 0.05) return;
  const hx = Math.round(cx + Math.sin(t * 0.52) * W * 0.34);
  const hy = Math.round(18 + Math.cos(t * 1.04) * 4);
  const dir = Math.cos(t * 0.52) >= 0 ? 1 : -1;

  // Main rotor spinning
  const rotorHalf = Math.sin(t * 28) > 0 ? 7 : 5;
  pxRect(ctx, hx - rotorHalf, hy - 3, rotorHalf * 2 + 1, 1, '#c8d2e0');
  pxRect(ctx, hx, hy - 2, 1, 1, '#687382');
  // Fuselage & tail boom
  pxRect(ctx, hx - 4, hy - 1, 8, 3, '#2f394a');
  pxRect(ctx, hx + dir * 2, hy - 1, 2, 2, '#99b4d1');
  pxRect(ctx, hx - dir * 8, hy, 5, 1, '#2f394a');
  pxRect(ctx, hx - dir * 8, hy - 2, 1, 3, '#4c576b');
  // Skids
  pxRect(ctx, hx - 3, hy + 2, 6, 1, '#1d222e');
  // Navigation strobe
  if (Math.sin(t * 12) > 0.2) {
    pxRect(ctx, hx - dir * 8, hy - 2, 1, 1, '#ff4d42');
  }
  // Faint downward searchlight at night
  const beamAmt = smooth(23, 27, t) * (1 - smooth(36, 40, t));
  if (beamAmt > 0.2) {
    const targetX = cx + Math.sin(t * 0.4) * 18;
    for (let y = hy + 3; y < towerTopY + 18; y += 2) {
      const s = (y - hy) / (towerTopY + 18 - hy);
      const bx = lerp(hx, targetX, s);
      const bw = 1 + Math.floor(s * 8);
      if ((y & 2) === 0) {
        for (let x = -bw; x <= bw; x += 2) {
          pxRect(ctx, bx + x, y, 1, 1, '#d8e4ff');
        }
      }
    }
  }
}

// Ground-based searchlight / floodlight beams sweeping the facade at night
function drawSearchlights(ctx, W, cx, groundY, towerTopY, amt) {
  if (amt < 0.08) return;
  const bases = [Math.round(cx - W * 0.22), Math.round(cx + W * 0.22)];
  for (let b = 0; b < bases.length; b++) {
    const bx = bases[b];
    pxRect(ctx, bx - 1, groundY - 3, 3, 3, '#fff6d6');
    const tx = cx + (b === 0 ? -8 : 8);
    const ty = towerTopY + 8;
    for (let y = ty; y < groundY - 3; y++) {
      const s = (groundY - 3 - y) / Math.max(1, groundY - 3 - ty);
      const xCenter = lerp(bx, tx, s);
      const halfW = 1 + Math.floor(s * 9);
      for (let x = Math.round(xCenter - halfW); x <= Math.round(xCenter + halfW); x++) {
        // Sparse Bayer pattern creates convincing volumetric light rays without alpha blur
        const bayer = BAYER4[y & 3][Math.abs(x) & 3] / 16;
        const density = amt * 0.26 * (1 - Math.abs(x - xCenter) / (halfW + 1));
        if (density > bayer) {
          pxRect(ctx, x, y, 1, 1, '#f7ecc8');
        }
      }
    }
  }
}

// Courtyard pavement, puddle reflections, and subtle winter sleet (みぞれ)
function drawCourtyard(ctx, W, groundY, sky, searchlightAmt, t) {
  const pavBase = mixHex('#141926', '#616873', sky.amb);
  const pavDark = mixHex('#0e121e', '#464d59', sky.amb);
  const puddle = mixHex('#1f2f4d', '#7b8ea3', sky.amb);
  const reflectCol = mixHex('#31446b', '#d9d0b4', searchlightAmt);

  pxRect(ctx, 0, groundY, W, H - groundY, pavBase);
  // Perspective paving joints
  for (let y = groundY + 2; y < H; y += 3) {
    pxRect(ctx, 0, y, W, 1, pavDark);
  }
  const cx = Math.floor(W / 2);
  for (let i = -8; i <= 8; i++) {
    const topX = cx + i * 10;
    const botX = cx + i * 22;
    for (let y = groundY; y < H; y += 2) {
      const s = (y - groundY) / (H - groundY);
      pxRect(ctx, lerp(topX, botX, s), y, 1, 1, pavDark);
    }
  }
  // Wet puddles reflecting floodlights & sky from water cannons
  const wetAmt = smooth(11, 20, t);
  if (wetAmt > 0.1) {
    const pw = Math.round(W * 0.36 * wetAmt);
    const px = cx - Math.floor(pw / 2);
    pxRect(ctx, px, groundY + 6, pw, 2, puddle);
    pxRect(ctx, px + 8, groundY + 11, Math.round(pw * 0.65), 2, puddle);
    if (searchlightAmt > 0.2) {
      pxRect(ctx, px + 6, groundY + 6, Math.round(pw * 0.35), 1, reflectCol);
      pxRect(ctx, px + 14, groundY + 11, Math.round(pw * 0.28), 1, reflectCol);
    }
  }
}

function drawSleet(ctx, W, t) {
  const amt = smooth(44, 52, t) * (1 - smooth(59.5, 62, t));
  if (amt < 0.08) return;
  const count = Math.round(W * 0.28 * amt);
  for (let i = 0; i < count; i++) {
    const sx = (hash(i * 37 + 11) * W + t * 22) % W;
    const sy = (hash(i * 53 + 19) * H + t * 62) % H;
    const isSnow = i % 3 === 0;
    pxRect(ctx, sx, sy, 1, isSnow ? 1 : 2, isSnow ? '#e4edf7' : '#a9bdd4');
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
    const groundY = 98;
    const cx = Math.floor(W / 2);
    const sky = sampleSky(t);

    // Searchlight activation during Jan 18 dusk/night & pre-dawn
    const searchlightAmt = Math.max(
      smooth(22.0, 26.0, t) * (1 - smooth(37.5, 41.5, t)),
      (1 - smooth(0, 4.0, t)) * 0.45
    );

    // 1. Sky & clouds
    drawSky(ctx, W, groundY, sky, t);
    drawClouds(ctx, W, sky, t);

    // 2. Distant campus buildings & bare winter ginkgo boulevard
    drawCampusHorizon(ctx, W, groundY, sky);
    drawGinkgo(ctx, Math.round(W * 0.11), groundY, 34, 8, sky, t);
    drawGinkgo(ctx, Math.round(W * 0.21), groundY, 26, 6, sky, t);
    drawGinkgo(ctx, Math.round(W * 0.79), groundY, 27, 6, sky, t);
    drawGinkgo(ctx, Math.round(W * 0.89), groundY, 36, 9, sky, t);

    // 3. Courtyard pavement & puddle reflections
    drawCourtyard(ctx, W, groundY, sky, searchlightAmt, t);

    // 4. Yasuda Auditorium landmark
    const hall = drawYasudaAuditorium(ctx, cx, groundY, W, sky, searchlightAmt, t);

    // 5. Night searchlights sweeping the tower
    drawSearchlights(ctx, W, cx, groundY, hall.topY, searchlightAmt);

    // 6. Vehicles & standing riot police silhouettes
    const nozzles = drawPoliceVehicles(ctx, cx, groundY, W, sky, t);
    drawStandingSquad(ctx, cx, groundY, W, sky, t);

    // 7. High-pressure water arcs (active during daytime/dusk clashes & Jan 19 morning)
    const waterAmt = Math.max(
      smooth(8.5, 11.5, t) * (1 - smooth(24.0, 26.5, t)),
      smooth(38.0, 41.0, t) * (1 - smooth(50.0, 53.0, t))
    );
    if (waterAmt > 0.2) {
      drawWaterArc(ctx, nozzles.leftNozzle[0], nozzles.leftNozzle[1], cx - 6, hall.topY + 18, t, 0);
      drawWaterArc(ctx, nozzles.rightNozzle[0], nozzles.rightNozzle[1], cx + 8, hall.topY + 14, t, 2.1);
    }

    // 8. Tear-gas white smoke plumes
    const smokeAmt = Math.max(
      smooth(9.0, 14.0, t) * (1 - smooth(27.0, 34.0, t)),
      smooth(38.5, 43.0, t) * (1 - smooth(53.0, 58.0, t)) * 0.85
    );
    drawSmoke(ctx, cx, groundY, W, smokeAmt, t);

    // 9. Police helicopter overhead
    drawHelicopter(ctx, W, cx, hall.topY, t);

    // 10. Afternoon sleet on Jan 19
    drawSleet(ctx, W, t);

    // 11. Loop-edge Bayer dissolve into NIGHT (#0a1230)
    drawNightFade(ctx, W, t);
  }

  resize();
  return { render, resize };
}
