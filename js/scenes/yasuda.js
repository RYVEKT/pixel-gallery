// yasuda.js — 東大安田講堂事件 (1969年1月18日 07:00 〜 1月19日 17:46)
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

// Timeline: 1969-01-18 07:00 -> 1969-01-19 17:46 (2086 minutes over LOOP = 64s)
const TOTAL_MINUTES = 34 * 60 + 46;

export function clockAt(rawT) {
  const t = ((rawT % LOOP) + LOOP) % LOOP;
  const minsFromStart = Math.round((t / LOOP) * TOTAL_MINUTES);
  const absMin = 7 * 60 + minsFromStart;
  const hh = Math.floor((absMin % 1440) / 60);
  const mm = absMin % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

// High-contrast sky palette keyframes (top always anchored to NIGHT #0a1230)
const SKY_KEYS = [
  { t: 0.0, mid: '#121b38', hor: '#263452', amb: 0.22 }, // Jan 18 07:00 cold pre-dawn
  { t: 5.0, mid: '#3a5078', hor: '#9e847b', amb: 0.68 }, // Jan 18 pale winter dawn
  { t: 10.5, mid: '#4b6b94', hor: '#b8c8d8', amb: 0.96 }, // Jan 18 crisp winter morning
  { t: 19.0, mid: '#46668f', hor: '#adc0d4', amb: 1.00 }, // Jan 18 bright peak standoff
  { t: 23.0, mid: '#3b3759', hor: '#c46b47', amb: 0.68 }, // Jan 18 dramatic amber dusk
  { t: 26.5, mid: '#0d1530', hor: '#172242', amb: 0.14 }, // Jan 18 pitch-dark night
  { t: 36.0, mid: '#0c142e', hor: '#16203d', amb: 0.14 }, // Jan 19 deep pre-dawn
  { t: 42.0, mid: '#374254', hor: '#707d8e', amb: 0.60 }, // Jan 19 overcast morning
  { t: 50.0, mid: '#3d4759', hor: '#7d8896', amb: 0.72 }, // Jan 19 heavy sleet afternoon
  { t: 57.5, mid: '#262e42', hor: '#535869', amb: 0.45 }, // Jan 19 quiet twilight
  { t: 64.0, mid: '#0d1633', hor: '#192440', amb: 0.18 }, // fade back to NIGHT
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
    const colorA = v < 0.42 ? sky.top : sky.mid;
    const colorB = v < 0.42 ? sky.mid : sky.hor;
    const local = v < 0.42 ? v / 0.42 : (v - 0.42) / 0.58;
    for (let x = 0; x < W; x++) {
      const bayer = BAYER4[y & 3][x & 3] / 16;
      ctx.fillStyle = local > bayer ? colorB : colorA;
      ctx.fillRect(x, y, 1, 1);
    }
  }

  // Stars visible in the deep night sky
  const nightAmt = Math.max(
    smooth(24.0, 27.5, t) * (1 - smooth(35.5, 39.5, t)),
    (1 - smooth(0, 4.0, t)) * 0.55
  );
  if (nightAmt > 0.1) {
    const count = Math.floor(W * 0.18);
    for (let i = 0; i < count; i++) {
      const sx = Math.floor(hash(i * 19 + 7) * W);
      const sy = 5 + Math.floor(hash(i * 31 + 13) * (horizonY * 0.46));
      const tw = 0.5 + 0.5 * Math.sin(t * 2.4 + i * 1.9);
      if (tw * nightAmt > 0.42) {
        pxRect(ctx, sx, sy, 1, 1, tw * nightAmt > 0.78 ? '#ffffff' : '#9ab0de');
      }
    }
  }
}

function drawClouds(ctx, W, sky, t) {
  const dayFactor = clamp((sky.amb - 0.22) / 0.75, 0, 1);
  if (dayFactor < 0.08) return;
  const overcast = smooth(39, 48, t);
  const duskTint = smooth(20.5, 23.0, t) * (1 - smooth(24.5, 26.5, t));
  const cloudColor = mixHex(
    '#27324b',
    mixHex(mixHex('#dce4ee', '#98a3b3', overcast), '#eb9b73', duskTint),
    dayFactor
  );
  const shadowColor = mixHex('#182136', mixHex('#8f9fb2', '#647080', overcast), dayFactor);
  const count = Math.max(4, Math.floor(W / 54));

  for (let i = 0; i < count; i++) {
    const bw = 26 + Math.floor(hash(i * 11 + 3) * 30);
    const bh = 5 + Math.floor(hash(i * 17 + 5) * 4);
    const span = W + bw + 26;
    const cx = Math.floor(((hash(i * 23 + 1) * span + t * (1.5 + (i % 3) * 0.25)) % span) - bw);
    const cy = 9 + Math.floor(hash(i * 29 + 9) * (overcast > 0.3 ? 30 : 22));
    pxRect(ctx, cx, cy + 2, bw, bh - 1, shadowColor);
    pxRect(ctx, cx + 2, cy, bw - 4, bh - 2, cloudColor);
    pxRect(ctx, cx + 6, cy - 2, Math.max(6, bw - 14), 2, cloudColor);
  }
}

// Distant Hongo campus buildings flanking the auditorium
function drawCampusHorizon(ctx, W, groundY, sky) {
  const silDark = mixHex('#0d1324', '#394254', sky.amb);
  const silLight = mixHex('#151e36', '#525e73', sky.amb);
  const roof = mixHex('#0a0f1f', '#262d3b', sky.amb);

  const lw = Math.round(W * 0.20);
  pxRect(ctx, 0, groundY - 28, lw, 28, silDark);
  pxRect(ctx, 0, groundY - 30, lw, 2, roof);
  for (let x = 3; x < lw - 4; x += 6) {
    pxRect(ctx, x, groundY - 23, 2, 4, silLight);
    pxRect(ctx, x, groundY - 15, 2, 4, silLight);
  }

  const rx = Math.round(W * 0.80);
  pxRect(ctx, rx, groundY - 26, W - rx, 26, silDark);
  pxRect(ctx, rx, groundY - 28, W - rx, 2, roof);
  for (let x = rx + 4; x < W - 4; x += 6) {
    pxRect(ctx, x, groundY - 21, 2, 4, silLight);
    pxRect(ctx, x, groundY - 13, 2, 4, silLight);
  }
}

// Bold winter bare ginkgo trees framing the grand auditorium
function drawGinkgo(ctx, x, groundY, height, spread, sky, t) {
  const trunk = mixHex('#141217', '#382c26', sky.amb);
  const twig = mixHex('#1c1a24', '#524036', sky.amb);
  const sway = Math.sin(t * 1.1 + x * 0.13) > 0.72 ? 1 : 0;

  pxRect(ctx, x - 2, groundY - height, 4, height, trunk);
  pxRect(ctx, x - 3, groundY - 6, 6, 6, trunk);

  const tiers = [
    { dy: Math.round(height * 0.42), len: spread, dir: -1 },
    { dy: Math.round(height * 0.48), len: spread, dir: 1 },
    { dy: Math.round(height * 0.68), len: Math.round(spread * 0.88), dir: -1 },
    { dy: Math.round(height * 0.73), len: Math.round(spread * 0.84), dir: 1 },
    { dy: Math.round(height * 0.90), len: Math.round(spread * 0.6), dir: -1 },
    { dy: Math.round(height * 0.94), len: Math.round(spread * 0.56), dir: 1 },
  ];
  for (const b of tiers) {
    const by = groundY - b.dy;
    for (let s = 1; s <= b.len; s++) {
      const bx = x + b.dir * s + (s > 3 ? sway : 0);
      const lift = Math.floor(s * 0.7);
      pxRect(ctx, bx, by - lift, 1, 2, s < 4 ? trunk : twig);
      if (s % 2 === 0 && s > 1) pxRect(ctx, bx, by - lift - 3, 1, 3, twig);
      if (s === b.len) {
        pxRect(ctx, bx + b.dir, by - lift - 4, 1, 3, twig);
        pxRect(ctx, bx - b.dir, by - lift - 5, 1, 3, twig);
      }
    }
  }
  pxRect(ctx, x + sway, groundY - height - 6, 1, 6, twig);
  pxRect(ctx, x - 2 + sway, groundY - height - 5, 1, 5, twig);
  pxRect(ctx, x + 2 + sway, groundY - height - 4, 1, 4, twig);
}

// Monumental Yasuda Auditorium: huge scratch-tile tower, bold clock face, barricades, banner & 3 flags
function drawYasudaAuditorium(ctx, cx, groundY, W, sky, searchlightAmt, t) {
  const scaleW = clamp(W / 205, 0.85, 1.55);
  const brickBase = mixHex('#2e1615', '#9c3f2e', sky.amb);
  const brickDark = mixHex('#1a0c0c', '#612218', sky.amb);
  const brickLite = mixHex('#4a221d', '#c45b43', sky.amb);
  const stoneTrim = mixHex('#2e3340', '#c2c5c8', sky.amb);
  const winGlass = mixHex('#090d1a', '#1d283d', sky.amb);
  const barWood = mixHex('#2b1e14', '#8a5d36', sky.amb);
  const barDesk = mixHex('#473220', '#b8834d', sky.amb);

  // Powerful floodlight illumination turns the facade bright ivory/white at night
  const lit = (hex, boost) => mixHex(hex, '#f5f1e4', clamp(searchlightAmt * boost, 0, 0.78));

  const mainW = Math.round(100 * scaleW);
  const wingW = Math.round(34 * scaleW);
  const wingH = 36;
  const centerW = Math.round(34 * scaleW);
  const towerH = 74;
  const hallW = Math.round(58 * scaleW);
  const hallH = 44;

  // Rear semicircular auditorium dome
  const hallX = cx - Math.floor(hallW / 2);
  pxRect(ctx, hallX, groundY - hallH, hallW, hallH, lit(brickDark, 0.35));
  pxRect(ctx, hallX + 4, groundY - hallH - 4, hallW - 8, 4, lit(stoneTrim, 0.5));

  // Flanking left & right wings
  const leftWingX = cx - Math.floor(mainW / 2);
  const rightWingX = cx + Math.floor(mainW / 2) - wingW;
  const barricadeAmt = 1 - smooth(54, 59, t);

  for (const wx of [leftWingX, rightWingX]) {
    pxRect(ctx, wx, groundY - wingH, wingW, wingH, lit(brickBase, 0.45));
    // Scratch-tile horizontal bands
    for (let y = groundY - wingH + 3; y < groundY - 2; y += 3) {
      pxRect(ctx, wx + 1, y, wingW - 2, 1, lit(brickDark, 0.3));
    }
    // Bold stone cornice & upper parapet
    pxRect(ctx, wx - 1, groundY - wingH - 3, wingW + 2, 3, lit(stoneTrim, 0.65));
    pxRect(ctx, wx, groundY - wingH - 6, wingW, 3, lit(brickLite, 0.48));

    // Rooftop desk & chair barricade silhouette piled densely along wing parapets
    if (barricadeAmt > 0.12) {
      for (let bx = wx + 2; bx < wx + wingW - 4; bx += 5) {
        const bh = Math.round((3 + ((bx * 7) % 3)) * barricadeAmt);
        pxRect(ctx, bx, groundY - wingH - 6 - bh, 4, bh, barWood);
        pxRect(ctx, bx, groundY - wingH - 6 - bh, 3, 1, barDesk);
      }
    }

    // Tall arched Gothic windows packed with desk barricades
    const cols = Math.max(4, Math.floor((wingW - 6) / 6));
    const step = (wingW - 6) / cols;
    for (let c = 0; c < cols; c++) {
      const gx = Math.round(wx + 3 + c * step);
      pxRect(ctx, gx, groundY - 30, 4, 21, winGlass);
      pxRect(ctx, gx + 1, groundY - 31, 2, 1, winGlass);
      // Horizontal stone mullion bar
      pxRect(ctx, gx, groundY - 21, 4, 1, lit(stoneTrim, 0.4));
      if (barricadeAmt > 0.12) {
        const bh = Math.round(11 * barricadeAmt);
        pxRect(ctx, gx, groundY - 9 - bh, 4, bh, barWood);
        pxRect(ctx, gx, groundY - 9 - bh, 3, 1, barDesk);
        if (bh > 5) pxRect(ctx, gx + 1, groundY - 9 - Math.floor(bh * 0.5), 3, 1, barDesk);
      }
    }
  }

  // Central entrance portico & grand stone steps
  const porticoW = Math.round(44 * scaleW);
  const porticoX = cx - Math.floor(porticoW / 2);
  pxRect(ctx, porticoX, groundY - 38, porticoW, 38, lit(brickBase, 0.52));
  pxRect(ctx, porticoX - 3, groundY - 3, porticoW + 6, 3, lit(stoneTrim, 0.5));
  pxRect(ctx, porticoX + 2, groundY - 6, porticoW - 4, 3, lit(stoneTrim, 0.55));

  // Triple entrance archways packed with wooden barricades
  for (let i = -1; i <= 1; i++) {
    const ax = cx + i * Math.round(12 * scaleW) - 3;
    pxRect(ctx, ax, groundY - 19, 7, 13, '#080a12');
    pxRect(ctx, ax + 1, groundY - 21, 5, 2, '#080a12');
    if (barricadeAmt > 0.15) {
      pxRect(ctx, ax, groundY - 13, 7, 7, barWood);
      pxRect(ctx, ax + 1, groundY - 15, 5, 2, barDesk);
      pxRect(ctx, ax, groundY - 10, 6, 1, barDesk);
    }
  }

  // Iconic monumental central clock tower (時計台)
  const tx = cx - Math.floor(centerW / 2);
  const topY = groundY - towerH;
  pxRect(ctx, tx, topY, centerW, towerH - 30, lit(brickBase, 0.62));
  // Bold vertical buttress pilasters
  pxRect(ctx, tx + 2, topY + 2, 3, towerH - 32, lit(brickLite, 0.68));
  pxRect(ctx, tx + centerW - 5, topY + 2, 3, towerH - 32, lit(brickLite, 0.68));
  for (let y = topY + 6; y < groundY - 32; y += 3) {
    pxRect(ctx, tx + 5, y, centerW - 10, 1, lit(brickDark, 0.35));
  }
  // Upper crown & stone cornice
  pxRect(ctx, tx - 2, topY - 3, centerW + 4, 4, lit(stoneTrim, 0.72));
  pxRect(ctx, tx + 3, topY - 6, centerW - 6, 3, lit(brickLite, 0.65));

  // Large, razor-sharp white clock dial (大時計文字盤)
  const clockX = cx;
  const clockY = topY + 13;
  pxRect(ctx, clockX - 6, clockY - 5, 13, 11, '#262933');
  pxRect(ctx, clockX - 5, clockY - 6, 11, 13, '#262933');
  pxRect(ctx, clockX - 5, clockY - 5, 11, 11, '#f2f0e6');
  pxRect(ctx, clockX - 4, clockY - 6, 9, 13, '#f2f0e6');
  // Clock tick marks
  pxRect(ctx, clockX, clockY - 5, 1, 1, '#3b3e4a');
  pxRect(ctx, clockX, clockY + 5, 1, 1, '#3b3e4a');
  pxRect(ctx, clockX - 5, clockY, 1, 1, '#3b3e4a');
  pxRect(ctx, clockX + 5, clockY, 1, 1, '#3b3e4a');
  // Clock hands
  const angle = (t / LOOP) * Math.PI * 10;
  pxRect(ctx, clockX, clockY, 1, 1, '#14161f');
  for (let r = 1; r <= 4; r++) {
    pxRect(ctx, clockX + Math.round(Math.cos(angle) * r), clockY + Math.round(Math.sin(angle) * r), 1, 1, '#14161f');
  }
  for (let r = 1; r <= 3; r++) {
    pxRect(ctx, clockX + Math.round(Math.cos(angle * 0.18) * r), clockY + Math.round(Math.sin(angle * 0.18) * r), 1, 1, '#14161f');
  }

  // Tall slit windows flanking the vertical banner
  pxRect(ctx, tx + 6, topY + 25, 3, 15, winGlass);
  pxRect(ctx, tx + centerW - 9, topY + 25, 3, 15, winGlass);
  if (searchlightAmt > 0.25 && t < 53) {
    pxRect(ctx, tx + 6, topY + 33, 2, 2, '#f0a646');
  }

  // Heavy rooftop desk barricades stacked along clock tower roof edge
  if (barricadeAmt > 0.1) {
    const bh = Math.ceil(4 * barricadeAmt);
    pxRect(ctx, tx - 1, topY - 9, 8, bh, barWood);
    pxRect(ctx, tx + centerW - 7, topY - 9, 8, bh, barDesk);
    pxRect(ctx, tx + 9, topY - 8, 5, Math.max(1, bh - 1), barWood);
  }

  // HUGE white vertical hanging banner (垂れ幕) down the clock tower center
  const bannerAmt = 1 - smooth(53.5, 58, t);
  if (bannerAmt > 0.1) {
    const bh = Math.round(24 * bannerAmt);
    const flutter = Math.sin(t * 3.8) > 0.5 ? 1 : 0;
    pxRect(ctx, cx - 3 + flutter, topY + 22, 6, bh, '#f2efe6');
    pxRect(ctx, cx - 3 + flutter, topY + 22, 1, bh, '#c9c5b8');
    // Bold vertical slogan strokes
    for (let by = 2; by < bh - 2; by += 3) {
      pxRect(ctx, cx - 1 + flutter, topY + 22 + by, 3, 2, '#1d1d26');
    }
  }

  // THREE LARGE, fiercely fluttering rooftop flags (赤・白・青) during standoff -> lowered at 17:46
  const flagConfigs = [
    { ox: 0, h: 19, color: '#d92f29', shade: '#9e1c18', phase: 0 },
    { ox: -10, h: 14, color: '#f0eee6', shade: '#b8b5ab', phase: 1.7 },
    { ox: 10, h: 15, color: '#275bb8', shade: '#193c7a', phase: 3.1 },
  ];
  for (const fg of flagConfigs) {
    const fx = cx + fg.ox;
    const fBase = topY - 6;
    pxRect(ctx, fx, fBase - fg.h, 1, fg.h, '#9ba3b0');
    if (t < 56.5) {
      const wave1 = Math.sin(t * 6.5 + fg.phase) > 0 ? 0 : 1;
      const wave2 = Math.cos(t * 6.5 + fg.phase) > 0 ? 1 : 0;
      const fw = fg.ox === 0 ? 11 : 8;
      const fh = fg.ox === 0 ? 6 : 4;
      pxRect(ctx, fx + 1, fBase - fg.h + wave1, Math.floor(fw * 0.65), fh, fg.color);
      pxRect(ctx, fx + 1 + Math.floor(fw * 0.6), fBase - fg.h + wave2, Math.ceil(fw * 0.45), fh, fg.shade);
    } else if (fg.ox === 0 && t > 57.5) {
      // Quiet calm pennant at 17:46
      pxRect(ctx, fx + 1, fBase - fg.h, 6, 4, '#ebedf2');
      pxRect(ctx, fx + 3, fBase - fg.h + 1, 2, 2, '#b8322c');
    }
  }

  return { topY, wingH, tx, centerW };
}

// Thick, bold high-pressure white water cannon arc with violent wall splash
function drawWaterArc(ctx, x0, y0, x1, y1, t, phase) {
  const steps = 42;
  for (let i = 0; i <= steps; i++) {
    const s = i / steps;
    const wob = Math.sin(t * 16 + s * 11 + phase) * 1.1;
    const x = lerp(x0, x1, s);
    const arcLift = Math.sin(s * Math.PI) * 22;
    const y = lerp(y0, y1, s) - arcLift + wob;
    const thick = s > 0.55 ? 2 : 1;
    const col = i % 3 === 0 ? '#ffffff' : s > 0.6 ? '#e6f2ff' : '#c2d9f0';
    pxRect(ctx, x, y, thick, thick, col);
    // Heavy splash burst off the scratch-tile wall
    if (s > 0.80) {
      for (let k = 0; k < 2; k++) {
        const spx = x + (hash(i * 19 + k * 7 + Math.floor(t * 18)) - 0.5) * 10;
        const spy = y + (hash(i * 29 + k * 11 + Math.floor(t * 18)) - 0.3) * 9;
        pxRect(ctx, spx, spy, 2, 1, k === 0 ? '#ffffff' : '#cfe3f7');
      }
    }
  }
}

// Dense billowing tear-gas smoke clouds across the auditorium base & plaza
function drawSmoke(ctx, cx, groundY, W, intensity, t) {
  if (intensity < 0.05) return;
  const count = Math.round(42 * intensity);
  for (let i = 0; i < count; i++) {
    const seed = hash(i * 41 + 3);
    const cycle = (t * (0.26 + seed * 0.24) + seed * 5) % 1;
    const dir = i % 2 === 0 ? 1 : -1;
    const sx = cx + dir * (6 + cycle * W * 0.38) + Math.sin(t * 1.2 + i) * 7;
    const sy = groundY - 4 - cycle * 48 - hash(i * 17) * 10;
    const r = 3 + Math.floor(cycle * 6);
    const fade = 1 - Math.abs(cycle - 0.42) * 1.65;
    if (fade <= 0.1) continue;
    const col = fade > 0.58 ? '#edf2f7' : fade > 0.32 ? '#b6c1cf' : '#738091';
    pxRect(ctx, sx - r, sy - Math.floor(r * 0.6), r * 2, Math.max(3, r), col);
    pxRect(ctx, sx - r + 2, sy - Math.floor(r * 0.6) - 1, Math.max(2, r * 2 - 4), 1, '#f7f9fc');
  }
}

// Multiple water-cannon trucks (2 left, 2 right) firing simultaneously + buses
function drawPoliceVehicles(ctx, cx, groundY, W, sky, t) {
  const busBody = mixHex('#182136', '#2b4375', sky.amb);
  const busRoof = mixHex('#242f48', '#98a6ba', sky.amb);
  const truckBody = mixHex('#1f2633', '#4d607d', sky.amb);
  const wheel = '#0d1017';
  const strobe = Math.sin(t * 12) > 0;

  const drawCannon = (x, dir, idx) => {
    pxRect(ctx, x, groundY - 10, 20, 8, truckBody);
    pxRect(ctx, x + (dir > 0 ? 13 : 1), groundY - 12, 6, 4, busRoof);
    pxRect(ctx, x + (dir > 0 ? 1 : 9), groundY - 11, 10, 2, busBody);
    pxRect(ctx, x + 3, groundY - 2, 3, 2, wheel);
    pxRect(ctx, x + 14, groundY - 2, 3, 2, wheel);
    pxRect(ctx, x + (dir > 0 ? 15 : 3), groundY - 13, 2, 1, strobe === (idx % 2 === 0) ? '#ff4236' : '#7a1f1b');
    return [x + (dir > 0 ? 18 : 2), groundY - 12];
  };

  const l1 = Math.max(6, Math.round(cx - W * 0.30));
  const l2 = Math.max(2, Math.round(cx - W * 0.43));
  const r1 = Math.min(W - 26, Math.round(cx + W * 0.30) - 20);
  const r2 = Math.min(W - 22, Math.round(cx + W * 0.43) - 20);

  const nozzles = [];
  nozzles.push(drawCannon(l1, 1, 0));
  nozzles.push(drawCannon(r1, -1, 1));
  if (l2 + 21 < l1) nozzles.push(drawCannon(l2, 1, 2));
  if (r2 > r1 + 21) nozzles.push(drawCannon(r2, -1, 3));
  return nozzles;
}

// Standing riot squad silhouettes with shields (neutral, no violence or fallen figures)
function drawStandingSquad(ctx, cx, groundY, W, sky, t) {
  const coat = mixHex('#141b2c', '#26385c', sky.amb);
  const shield = mixHex('#43516e', '#b4c0cf', sky.amb);
  const helmet = mixHex('#232c42', '#425882', sky.amb);
  const presence = 1 - smooth(56, 61, t) * 0.5;
  const count = Math.round(clamp(W / 20, 6, 16) * presence);

  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const rank = Math.floor(i / 2);
    const sx = cx + side * (Math.round(W * 0.16) + rank * 6);
    if (sx < 4 || sx > W - 5) continue;
    const bob = Math.sin(t * 1.5 + i) > 0.85 ? 1 : 0;
    pxRect(ctx, sx, groundY - 5 + bob, 2, 4, coat);
    pxRect(ctx, sx, groundY - 6 + bob, 2, 1, helmet);
    pxRect(ctx, sx - side, groundY - 6 + bob, 1, 5, shield);
  }
}

// Larger, unmistakable Metropolitan Police helicopter circling overhead
function drawHelicopter(ctx, W, cx, towerTopY, t) {
  const vis = smooth(6.5, 10.5, t) * (1 - smooth(52.5, 56.5, t));
  if (vis < 0.05) return;
  const hx = Math.round(cx + Math.sin(t * 0.58) * W * 0.36);
  const hy = Math.round(16 + Math.cos(t * 1.16) * 4);
  const dir = Math.cos(t * 0.58) >= 0 ? 1 : -1;

  // Wide spinning main rotor blur
  const rotorHalf = Math.sin(t * 32) > 0 ? 13 : 9;
  pxRect(ctx, hx - rotorHalf, hy - 4, rotorHalf * 2 + 1, 1, '#dce6f5');
  pxRect(ctx, hx - 1, hy - 3, 3, 1, '#687382');
  // Bold fuselage, blue police stripe & cockpit glass
  pxRect(ctx, hx - 6, hy - 2, 12, 4, '#2a3345');
  pxRect(ctx, hx - 5, hy, 10, 1, '#4b73b8');
  pxRect(ctx, hx + dir * 3, hy - 2, 3, 3, '#a9c7e6');
  // Tail boom & rotor fin
  pxRect(ctx, hx - dir * 13, hy - 1, 7, 2, '#2a3345');
  pxRect(ctx, hx - dir * 13, hy - 4, 2, 4, '#4b576e');
  // Skids
  pxRect(ctx, hx - 5, hy + 2, 10, 1, '#1a1f2b');
  pxRect(ctx, hx - 3, hy + 1, 1, 2, '#1a1f2b');
  pxRect(ctx, hx + 2, hy + 1, 1, 2, '#1a1f2b');
  // Tail beacon
  if (Math.sin(t * 14) > 0.1) {
    pxRect(ctx, hx - dir * 13, hy - 4, 2, 1, '#ff453a');
  }

  // Sweeping searchlight beam cutting down at dusk/night
  const beamAmt = smooth(22.5, 26.5, t) * (1 - smooth(36.5, 40.5, t));
  if (beamAmt > 0.2) {
    const targetX = cx + Math.sin(t * 0.45) * 20;
    for (let y = hy + 3; y < towerTopY + 26; y++) {
      const s = (y - hy) / (towerTopY + 26 - hy);
      const bx = lerp(hx, targetX, s);
      const bw = 1 + Math.floor(s * 12);
      for (let x = Math.round(bx - bw); x <= Math.round(bx + bw); x++) {
        const bayer = BAYER4[y & 3][Math.abs(x) & 3] / 16;
        if (beamAmt * 0.34 * (1 - Math.abs(x - bx) / (bw + 1)) > bayer) {
          pxRect(ctx, x, y, 1, 1, '#e8f0ff');
        }
      }
    }
  }
}

// Blazing ground-based searchlight / floodlight beams bathing Yasuda Auditorium in stark white
function drawSearchlights(ctx, W, cx, groundY, towerTopY, amt) {
  if (amt < 0.08) return;
  const bases = [
    Math.round(cx - W * 0.34),
    Math.round(cx - W * 0.18),
    Math.round(cx + W * 0.18),
    Math.round(cx + W * 0.34),
  ];
  for (let b = 0; b < bases.length; b++) {
    const bx = bases[b];
    pxRect(ctx, bx - 2, groundY - 3, 4, 3, '#ffffff');
    const tx = cx + (b < 2 ? -10 : 10);
    const ty = towerTopY + 4;
    for (let y = ty; y < groundY - 3; y++) {
      const s = (groundY - 3 - y) / Math.max(1, groundY - 3 - ty);
      const xCenter = lerp(bx, tx, s);
      const halfW = 1 + Math.floor(s * 14);
      for (let x = Math.round(xCenter - halfW); x <= Math.round(xCenter + halfW); x++) {
        const bayer = BAYER4[y & 3][Math.abs(x) & 3] / 16;
        const density = amt * 0.42 * (1 - Math.abs(x - xCenter) / (halfW + 1));
        if (density > bayer) {
          pxRect(ctx, x, y, 1, 1, '#fffbe8');
        }
      }
    }
  }
}

function drawCourtyard(ctx, W, groundY, sky, searchlightAmt, t) {
  const pavBase = mixHex('#111624', '#636b78', sky.amb);
  const pavDark = mixHex('#0b0f1a', '#444b57', sky.amb);
  const puddle = mixHex('#203152', '#8296ad', sky.amb);
  const reflect = mixHex('#3c5582', '#f7f0d6', searchlightAmt);

  pxRect(ctx, 0, groundY, W, H - groundY, pavBase);
  for (let y = groundY + 2; y < H; y += 3) {
    pxRect(ctx, 0, y, W, 1, pavDark);
  }
  const cx = Math.floor(W / 2);
  for (let i = -9; i <= 9; i++) {
    const topX = cx + i * 10;
    const botX = cx + i * 24;
    for (let y = groundY; y < H; y += 2) {
      const s = (y - groundY) / (H - groundY);
      pxRect(ctx, lerp(topX, botX, s), y, 1, 1, pavDark);
    }
  }
  const wetAmt = smooth(9, 18, t);
  if (wetAmt > 0.1) {
    const pw = Math.round(W * 0.48 * wetAmt);
    const px = cx - Math.floor(pw / 2);
    pxRect(ctx, px, groundY + 5, pw, 3, puddle);
    pxRect(ctx, px + 10, groundY + 11, Math.round(pw * 0.72), 2, puddle);
    if (searchlightAmt > 0.18) {
      pxRect(ctx, px + 8, groundY + 5, Math.round(pw * 0.44), 2, reflect);
      pxRect(ctx, px + 18, groundY + 11, Math.round(pw * 0.36), 1, reflect);
    }
  }
}

function drawSleet(ctx, W, t) {
  const amt = smooth(42, 50, t) * (1 - smooth(59.5, 62, t));
  if (amt < 0.08) return;
  const count = Math.round(W * 0.38 * amt);
  for (let i = 0; i < count; i++) {
    const sx = (hash(i * 37 + 11) * W + t * 26) % W;
    const sy = (hash(i * 53 + 19) * H + t * 68) % H;
    const isSnow = i % 3 === 0;
    pxRect(ctx, sx, sy, isSnow ? 2 : 1, isSnow ? 1 : 3, isSnow ? '#f0f6ff' : '#b2c8de');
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
    const groundY = 100;
    const cx = Math.floor(W / 2);
    const sky = sampleSky(t);

    const searchlightAmt = Math.max(
      smooth(22.0, 26.0, t) * (1 - smooth(37.5, 41.5, t)),
      (1 - smooth(0, 3.8, t)) * 0.45
    );

    drawSky(ctx, W, groundY, sky, t);
    drawClouds(ctx, W, sky, t);

    drawCampusHorizon(ctx, W, groundY, sky);
    drawGinkgo(ctx, Math.round(W * 0.08), groundY, 40, 10, sky, t);
    drawGinkgo(ctx, Math.round(W * 0.17), groundY, 30, 7, sky, t);
    drawGinkgo(ctx, Math.round(W * 0.83), groundY, 31, 7, sky, t);
    drawGinkgo(ctx, Math.round(W * 0.92), groundY, 42, 10, sky, t);

    drawCourtyard(ctx, W, groundY, sky, searchlightAmt, t);

    const hall = drawYasudaAuditorium(ctx, cx, groundY, W, sky, searchlightAmt, t);

    drawSearchlights(ctx, W, cx, groundY, hall.topY, searchlightAmt);

    const nozzles = drawPoliceVehicles(ctx, cx, groundY, W, sky, t);
    drawStandingSquad(ctx, cx, groundY, W, sky, t);

    // 4 simultaneous high-pressure water arcs striking the clock tower & rooftop
    const waterAmt = Math.max(
      smooth(7.5, 10.5, t) * (1 - smooth(24.0, 26.5, t)),
      smooth(37.5, 40.5, t) * (1 - smooth(49.5, 52.5, t))
    );
    if (waterAmt > 0.2) {
      for (let i = 0; i < nozzles.length; i++) {
        const nz = nozzles[i];
        const targetX = cx + (i % 2 === 0 ? -9 : 9);
        const targetY = hall.topY + (i < 2 ? 12 : 20);
        drawWaterArc(ctx, nz[0], nz[1], targetX, targetY, t, i * 1.6);
      }
    }

    const smokeAmt = Math.max(
      smooth(8.5, 13.5, t) * (1 - smooth(27.0, 34.0, t)),
      smooth(38.0, 42.5, t) * (1 - smooth(52.5, 57.5, t)) * 0.88
    );
    drawSmoke(ctx, cx, groundY, W, smokeAmt, t);

    drawHelicopter(ctx, W, cx, hall.topY, t);
    drawSleet(ctx, W, t);
    drawNightFade(ctx, W, t);
  }

  resize();
  return { render, resize };
}
