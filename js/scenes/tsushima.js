/**
 * RYVEKT Pixel Gallery - 日本海海戦 (May 27, 1905, Tsushima Strait)
 * Pure ES Module Canvas 2D pixel art animation.
 * All rendering is a pure function of time `t` in [0, LOOP).
 *
 * Landmarks & motifs:
 * - "Weather fine, but waves high" (本日天気晴朗なれども浪高し): heavy rolling waves & whitecaps
 * - Left: Imperial Japanese Combined Fleet flagship Mikasa (battle gray, twin funnels, vivid Z-flag raised at 13:55)
 * - Right: Russian Baltic Fleet flagship Knyaz Suvorov & battle line (distinctive black hulls & ochre-yellow funnels)
 * - Dramatic artillery duel: muzzle flashes, high parabolic shell arcs, towering white water spouts, coal & battle smoke
 * - Crimson sunset over Tsushima Strait transitioning to night searchlights and torpedo-boat wakes
 * - No depictions of fallen/injured persons.
 */

export const LOOP = 64;

const H = 120;
const NIGHT = '#0a1230';
const NIGHT_RGB = [0x0a, 0x12, 0x30];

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

// Timeline: 1905-05-27 13:30 to 21:00
const CLOCK_KEYS = [
  [0.0, 13 * 60 + 30],  // 13:30 Fleets sighting each other across rough Tsushima Strait
  [8.0, 13 * 60 + 55],  // 13:55 Z-flag hoisted atop Mikasa
  [14.0, 14 * 60 + 10], // 14:10 Togo Turn completed; Mikasa opens fire on Suvorov
  [26.0, 15 * 60 + 15], // 15:15 Intense daylight gunnery duel, towering spouts & fires
  [38.0, 17 * 60 + 10], // 17:10 Late afternoon engagement
  [46.0, 18 * 60 + 45], // 18:45 Crimson sunset over the strait
  [54.0, 19 * 60 + 50], // 19:50 Nightfall: searchlights & torpedo boat attacks
  [60.5, 20 * 60 + 35], // 20:35 Deep night over Tsushima
  [64.0, 21 * 60 + 0],  // 21:00 End of loop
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

// Sky & sea palette keyframes (top always anchored to NIGHT #0a1230)
const SKY_KEYS = [
  { t: 0.0, up: [34, 72, 136], mid: [98, 146, 198], hor: [204, 216, 224], seaTop: [22, 56, 102], seaBot: [12, 30, 66], foam: [224, 236, 246], amb: 0.94 },
  { t: 18.0, up: [38, 76, 134], mid: [108, 148, 192], hor: [208, 214, 216], seaTop: [24, 58, 102], seaBot: [12, 32, 68], foam: [228, 238, 248], amb: 0.96 },
  { t: 36.0, up: [44, 70, 120], mid: [126, 132, 160], hor: [222, 174, 132], seaTop: [26, 48, 86], seaBot: [14, 26, 56], foam: [228, 214, 196], amb: 0.78 },
  { t: 45.0, up: [52, 42, 92], mid: [168, 78, 82], hor: [244, 132, 68], seaTop: [32, 32, 66], seaBot: [16, 18, 44], foam: [242, 178, 134], amb: 0.48 },
  { t: 52.0, up: [16, 24, 58], mid: [34, 36, 72], hor: [84, 50, 74], seaTop: [12, 20, 48], seaBot: [10, 16, 40], foam: [132, 152, 192], amb: 0.24 },
  { t: 60.5, up: NIGHT_RGB, mid: [14, 22, 54], hor: [26, 34, 68], seaTop: [10, 18, 44], seaBot: NIGHT_RGB, foam: [96, 118, 162], amb: 0.16 },
  { t: 64.0, up: NIGHT_RGB, mid: NIGHT_RGB, hor: NIGHT_RGB, seaTop: NIGHT_RGB, seaBot: NIGHT_RGB, foam: NIGHT_RGB, amb: 0.12 },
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
    seaTop: lerpRgb(a.seaTop, b.seaTop, f),
    seaBot: lerpRgb(a.seaBot, b.seaBot, f),
    foam: lerpRgb(a.foam, b.foam, f),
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

// Rising coal / battle smoke trail drifting with the strait wind
function drawCoalSmoke(data, W, x, y, intensity, darkMode, t, seed) {
  const count = Math.round(10 + intensity * 10);
  const c0 = darkMode ? [22, 22, 28] : [52, 56, 66];
  const c1 = darkMode ? [46, 44, 52] : [92, 98, 108];
  for (let i = 0; i < count; i++) {
    const f = i / count;
    const dx = -f * (18 + intensity * 24) + Math.sin(t * 2.0 + i * 0.7 + seed) * (1.0 + f * 2.4);
    const dy = -f * (8 + intensity * 14);
    const rad = 1.6 + f * (3.2 + intensity * 3.0);
    const col = f < 0.4 ? c0 : c1;
    fillCirclePx(data, W, x + dx, y + dy, rad, col, clamp((1 - f * 0.58) * (0.65 + intensity * 0.35)));
  }
}

// Iconic Pre-Dreadnought Battleship (Japanese Mikasa vs Russian Knyaz Suvorov)
function drawBattleship(data, W, cx, waterY, len, isRussian, amb, nightAmt, showZFlag, firing, fireAmt, t, seed) {
  const bob = Math.round(Math.sin(t * 2.2 + seed) * 1.1);
  const baseY = waterY + bob;
  const half = Math.floor(len / 2);

  // Historic contrast: Battle Gray (IJN) vs Black hull + Ochre-Yellow funnels (Baltic Fleet)
  const hull = isRussian
    ? lerpRgb([14, 16, 22], [28, 30, 38], Math.max(0.4, amb))
    : lerpRgb([34, 40, 52], [116, 126, 138], Math.max(0.45, amb));
  const hullHi = isRussian
    ? lerpRgb([24, 26, 34], [54, 58, 68], Math.max(0.4, amb))
    : lerpRgb([48, 56, 72], [156, 166, 178], Math.max(0.45, amb));
  const funnelCol = isRussian
    ? lerpRgb([112, 78, 24], [232, 176, 56], Math.max(0.55, amb)) // Distinctive Baltic Fleet yellow-ochre funnels!
    : lerpRgb([32, 36, 48], [104, 114, 126], Math.max(0.45, amb));
  const mastCol = lerpRgb([32, 36, 48], [122, 128, 138], Math.max(0.45, amb));
  const redWaterline = lerpRgb([72, 22, 24], [156, 46, 42], Math.max(0.4, amb));

  // Hull with flared bow & stern
  for (let dx = -half; dx <= half; dx++) {
    const px = cx + dx;
    const edge = Math.abs(dx) > half - 5 ? (Math.abs(dx) - (half - 5)) * 0.4 : 0;
    const hTop = Math.round(baseY - 6 + edge);
    fillRectPx(data, W, px, hTop, 1, baseY - hTop + 1, dx % 7 === 0 ? hullHi : hull);
    // Waterline red stripe
    setPx(data, W, px, baseY, redWaterline[0], redWaterline[1], redWaterline[2]);
  }
  // White bow wave splashing against the rough Tsushima waves!
  const bowX = isRussian ? cx - half - 2 : cx + half + 1;
  fillRectPx(data, W, bowX, baseY - 2, 3, 3, [232, 242, 250]);
  setPx(data, W, bowX + (isRussian ? -1 : 3), baseY - 1, 255, 255, 255);

  // Main gun turrets (fore & aft)
  const foreT = cx + (isRussian ? -Math.floor(len * 0.28) : Math.floor(len * 0.28));
  const aftT = cx + (isRussian ? Math.floor(len * 0.28) : -Math.floor(len * 0.28));
  fillRectPx(data, W, foreT - 2, baseY - 9, 5, 3, hullHi);
  fillRectPx(data, W, aftT - 2, baseY - 9, 5, 3, hullHi);
  // Long 12-inch gun barrels pointing toward opponent
  const gunDir = isRussian ? -1 : 1;
  fillRectPx(data, W, foreT + gunDir * 3, baseY - 9, 4 * gunDir > 0 ? 4 : 4, 1, mastCol);
  if (gunDir < 0) fillRectPx(data, W, foreT - 6, baseY - 9, 4, 1, mastCol);

  // Bridge superstructure
  const brX = cx + (isRussian ? -Math.floor(len * 0.14) : Math.floor(len * 0.04));
  fillRectPx(data, W, brX, baseY - 13, 10, 7, hullHi);
  fillRectPx(data, W, brX + 2, baseY - 16, 6, 3, hull);

  // Twin tall funnels (2本煙突)
  const f1x = cx - 4;
  const f2x = cx + 3;
  for (const fx of [f1x, f2x]) {
    fillRectPx(data, W, fx, baseY - 17, 4, 11, funnelCol);
    // Iconic black top band on funnels
    fillRectPx(data, W, fx, baseY - 17, 4, 2, [20, 22, 28]);
    drawCoalSmoke(data, W, fx + 2, baseY - 18, isRussian ? 0.65 : 0.45, isRussian, t, seed + fx);
  }

  // Twin military masts with fighting tops
  const m1x = cx - Math.floor(len * 0.18);
  const m2x = cx + Math.floor(len * 0.18);
  fillRectPx(data, W, m1x, baseY - 29, 1, 23, mastCol);
  fillRectPx(data, W, m1x - 2, baseY - 22, 5, 1, mastCol);
  fillRectPx(data, W, m2x, baseY - 26, 1, 20, mastCol);
  fillRectPx(data, W, m2x - 2, baseY - 20, 5, 1, mastCol);

  // Iconic Z-Flag hoisted atop Mikasa's mainmast from 13:55 (t >= 7.5)!
  if (!isRussian && showZFlag) {
    const wave = Math.sin(t * 5.2) > 0 ? 0 : 1;
    const zx = m1x + 1;
    const zy = baseY - 29 + wave;
    // Authentic 4-color Z-flag pixel emblem: Yellow(top), Black(left), Red(bottom), Blue(right)
    fillRectPx(data, W, zx, zy, 6, 4, [232, 198, 42]);     // Yellow base
    fillRectPx(data, W, zx, zy + 1, 2, 2, [20, 22, 28]);   // Black hoist triangle
    fillRectPx(data, W, zx + 4, zy + 1, 2, 2, [34, 96, 208]); // Blue fly triangle
    fillRectPx(data, W, zx + 1, zy + 3, 4, 1, [212, 42, 38]); // Red bottom triangle
  }

  // Stern Naval Ensign (Rising Sun on Mikasa / St. Andrew's Blue Cross on Suvorov)
  const wave = Math.sin(t * 4.6 + seed) > 0 ? 0 : 1;
  if (!isRussian) {
    const ex = cx - half - 5;
    fillRectPx(data, W, ex, baseY - 11 + wave, 6, 4, [246, 246, 240]);
    fillRectPx(data, W, ex + 2, baseY - 10 + wave, 2, 2, [208, 36, 36]);
  } else {
    const ex = cx + half;
    fillRectPx(data, W, ex, baseY - 11 + wave, 6, 4, [242, 244, 248]);
    setPx(data, W, ex + 1, baseY - 11 + wave, 34, 92, 196);
    setPx(data, W, ex + 4, baseY - 11 + wave, 34, 92, 196);
    setPx(data, W, ex + 2, baseY - 10 + wave, 34, 92, 196);
    setPx(data, W, ex + 3, baseY - 10 + wave, 34, 92, 196);
    setPx(data, W, ex + 1, baseY - 8 + wave, 34, 92, 196);
    setPx(data, W, ex + 4, baseY - 8 + wave, 34, 92, 196);
  }

  // Muzzle flash when firing main battery!
  if (firing) {
    const mx = foreT + gunDir * 7;
    const my = baseY - 9;
    fillCirclePx(data, W, mx, my, 4.2, [255, 134, 34], 0.92);
    fillCirclePx(data, W, mx, my, 2.4, [255, 244, 178], 1);
    addGlowPx(data, W, mx, my, 255, 198, 92, 0.55);
  }

  // Battle fires & heavy black smoke on damaged ship
  if (fireAmt > 0.1) {
    const flicker = 0.75 + 0.25 * Math.sin(t * 15 + seed * 3);
    const fx = cx - 2;
    const fy = baseY - 9;
    fillCirclePx(data, W, fx, fy, (2.4 + fireAmt * 2.4) * flicker, [232, 86, 26], 0.88);
    fillCirclePx(data, W, fx, fy - 1, (1.4 + fireAmt * 1.4) * flicker, [255, 212, 82], 0.95);
    drawCoalSmoke(data, W, fx, fy - 3, 0.9 + fireAmt * 0.9, true, t, seed + 50);
  }

  return { cx, baseY, foreT };
}

// Towering white shell-splash water column!
function drawWaterSpout(data, W, x, waterY, life, maxH) {
  if (life <= 0 || life >= 1) return;
  const h = Math.round(Math.sin(life * Math.PI) * maxH);
  if (h < 2) return;
  const w = Math.max(2, Math.round(4 - life * 2));
  fillRectPx(data, W, x - Math.floor(w / 2), waterY - h, w, h, [232, 242, 252]);
  fillRectPx(data, W, x - 1, waterY - h + 2, 2, Math.max(1, h - 3), [255, 255, 255]);
  // Spray crown at top
  fillCirclePx(data, W, x, waterY - h, 2.2 + life * 2.4, [224, 238, 250], 0.72 * (1 - life * 0.4));
}

// High parabolic artillery shell arc across the Tsushima sky
function drawShellArc(data, W, x0, y0, x1, y1, prog) {
  if (prog <= 0 || prog >= 1) return;
  for (let trail = 0; trail < 6; trail++) {
    const p = prog - trail * 0.025;
    if (p < 0 || p > 1) continue;
    const px = lerp(x0, x1, p);
    const py = lerp(y0, y1, p) - Math.sin(p * Math.PI) * 26;
    const col = trail === 0 ? [255, 248, 198] : trail < 3 ? [255, 168, 62] : [196, 98, 52];
    setPx(data, W, px, py, col[0], col[1], col[2]);
    if (trail === 0) addGlowPx(data, W, px, py, 255, 210, 110, 0.45);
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
    const nightAmt = clamp((0.5 - amb) / 0.35);

    const horizonY = 66;
    const seaFarY = 74;
    const seaMidY = 89;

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
        const sx = Math.floor(hash(i * 23 + 7) * W);
        const sy = 5 + Math.floor(hash(i * 37 + 11) * 36);
        const tw = 0.55 + 0.45 * Math.sin(t * 2.2 + i);
        if (nightAmt * tw > 0.45) setPx(data, W, sx, sy, 224, 236, 255);
      }
    }

    // 3. Distant Tsushima island silhouette on far horizon
    const islCol = lerpRgb([14, 20, 42], [74, 92, 114], amb);
    for (let x = Math.round(W * 0.36); x < Math.round(W * 0.64); x++) {
      const u = (x - W * 0.36) / (W * 0.28);
      const ih = Math.round(Math.sin(u * Math.PI) * 7 + Math.sin(u * 9) * 1.5);
      if (ih > 0) fillRectPx(data, W, x, horizonY - ih, 1, ih, islCol);
    }

    // 4. Rolling Tsushima Strait Sea ("Waves high" — 浪高し)
    for (let y = horizonY; y < H; y++) {
      const f = (y - horizonY) / (H - horizonY);
      const base = lerpRgb(sky.seaTop, sky.seaBot, f);
      const waveAmp = 0.8 + f * 3.0;
      for (let x = 0; x < W; x++) {
        const swell = Math.sin(x * (0.09 - f * 0.03) + t * (2.4 + f * 1.4) + y * 0.35) * waveAmp;
        const crest = swell > waveAmp * 0.62;
        const col = crest ? lerpRgb(base, sky.foam, 0.35 + f * 0.42) : base;
        setPx(data, W, x, y, col[0], col[1], col[2]);
      }
    }

    // 5. Nighttime Naval Searchlights sweeping across the strait (t >= 48)
    if (nightAmt > 0.2) {
      const beams = [
        { ox: Math.round(W * 0.24), oy: seaMidY - 12, ang: 0.72 + Math.sin(t * 0.7) * 0.16 },
        { ox: Math.round(W * 0.76), oy: seaMidY - 12, ang: -0.78 + Math.cos(t * 0.6) * 0.18 },
      ];
      for (const b of beams) {
        const dx = Math.sin(b.ang);
        const dy = -Math.cos(b.ang) * 0.38;
        for (let d = 0; d < W * 0.55; d++) {
          const frac = d / (W * 0.55);
          const bx = b.ox + dx * d;
          const by = b.oy + dy * d;
          const hw = 1 + frac * 6;
          for (let wy = -Math.ceil(hw); wy <= Math.ceil(hw); wy++) {
            const py = by + wy;
            if (py < 4) continue;
            const topFade = clamp((py - 4) / 10);
            addGlowPx(data, W, bx, py, 232, 244, 255, topFade * (1 - frac * 0.75) * 0.24 * nightAmt * (1 - Math.abs(wy) / (hw + 1)));
          }
        }
      }
    }

    // 6. Distant line-ahead ships on far horizon (2nd/3rd ships of both fleets)
    const farLeftX = Math.round(W * 0.11);
    const farRightX = Math.round(W * 0.88);
    // Distant Japanese battleship Shikishima
    fillRectPx(data, W, farLeftX - 10, seaFarY - 3, 20, 3, lerpRgb([24, 30, 44], [96, 108, 122], amb));
    fillRectPx(data, W, farLeftX - 3, seaFarY - 7, 2, 4, lerpRgb([24, 30, 44], [88, 98, 112], amb));
    fillRectPx(data, W, farLeftX + 1, seaFarY - 7, 2, 4, lerpRgb([24, 30, 44], [88, 98, 112], amb));
    drawCoalSmoke(data, W, farLeftX, seaFarY - 8, 0.3, false, t, 3);
    // Distant Russian battleship Imperator Aleksandr III (yellow funnels)
    fillRectPx(data, W, farRightX - 10, seaFarY - 3, 20, 3, [22, 26, 36]);
    fillRectPx(data, W, farRightX - 3, seaFarY - 7, 2, 4, lerpRgb([98, 70, 22], [216, 162, 52], Math.max(0.5, amb)));
    fillRectPx(data, W, farRightX + 1, seaFarY - 7, 2, 4, lerpRgb([98, 70, 22], [216, 162, 52], Math.max(0.5, amb)));
    drawCoalSmoke(data, W, farRightX, seaFarY - 8, 0.65, true, t, 9);

    // 7. Main Duel: Flagship Mikasa (left) vs Flagship Knyaz Suvorov (right)
    const battleActive = t >= 13.0 && t <= 48.0;
    const zFlagRaised = t >= 7.5;
    const mikasaFiring = battleActive && ((t * 1.4) % 1) < 0.16;
    const suvorovFiring = battleActive && t < 38.0 && (((t * 1.1) + 0.5) % 1) < 0.14;
    const suvorovDamage = smoothstep(18.0, 32.0, t) * (1 - smoothstep(54.0, 62.0, t) * 0.4);

    const mikasaX = Math.round(W * 0.27);
    const suvorovX = Math.round(W * 0.74);
    const shipLen = clamp(Math.round(W * 0.19), 34, 62);

    const mikasa = drawBattleship(data, W, mikasaX, seaMidY, shipLen, false, amb, nightAmt, zFlagRaised, mikasaFiring, 0, t, 1.1);
    const suvorov = drawBattleship(data, W, suvorovX, seaMidY, shipLen, true, amb, nightAmt, false, suvorovFiring, suvorovDamage, t, 4.7);

    // 8. Artillery shell arcs & towering white water spouts!
    if (battleActive) {
      // Japanese salvos arching left -> right onto Baltic Fleet
      for (let s = 0; s < 3; s++) {
        const cyc = (t * 0.58 + s * 0.33) % 1;
        const tx = suvorovX + (s - 1) * 14;
        if (cyc < 0.62) {
          drawShellArc(data, W, mikasa.foreT + 5, mikasa.baseY - 9, tx, seaMidY, cyc / 0.62);
        } else {
          drawWaterSpout(data, W, tx, seaMidY + 1, (cyc - 0.62) / 0.38, 28 + (s % 2) * 8);
        }
      }
      // Russian return salvos arching right -> left near Mikasa
      if (t < 39.0) {
        const cycR = (t * 0.44 + 0.25) % 1;
        const rx = mikasaX + 12;
        if (cycR < 0.64) {
          drawShellArc(data, W, suvorov.foreT - 5, suvorov.baseY - 9, rx, seaMidY, cycR / 0.64);
        } else {
          drawWaterSpout(data, W, rx, seaMidY + 1, (cycR - 0.64) / 0.36, 22);
        }
      }
    }

    // 9. Nighttime Japanese Torpedo Boat silhouette & white torpedo wakes (t >= 49)
    if (t >= 49.0 && t <= 61.5) {
      const tbProg = (t - 49.0) / 12.5;
      const tbX = Math.round(lerp(W * 0.12, W * 0.58, tbProg));
      const tbY = 104 + Math.round(Math.sin(t * 4.5) * 0.8);
      // Fast dark torpedo boat hull + foam wake
      fillRectPx(data, W, tbX - 7, tbY - 2, 15, 3, [20, 24, 36]);
      fillRectPx(data, W, tbX - 2, tbY - 4, 3, 2, [34, 40, 56]);
      for (let wx = 1; wx <= 18; wx++) {
        if ((wx + Math.floor(t * 14)) % 2 === 0) {
          setPx(data, W, tbX - 7 - wx, tbY + (wx % 2), 204, 222, 242);
        }
      }
      // Straight white torpedo wake streaking toward right
      const torpX = tbX + 10 + Math.round(((t - 49.0) * 28) % (W * 0.36));
      for (let tx = 0; tx < 16; tx++) {
        setPx(data, W, torpX - tx, tbY - Math.round(tx * 0.15), 226, 242, 255);
      }
    }

    // 10. Foreground dramatic whitecap wave crests (breaking across bottom)
    for (let x = 0; x < W; x++) {
      const wv = Math.sin(x * 0.08 + t * 3.8) * 2.5 + Math.sin(x * 0.19 - t * 2.1) * 1.2;
      const wy = Math.round(112 + wv);
      if (wv > 1.6) {
        setPx(data, W, x, wy, sky.foam[0], sky.foam[1], sky.foam[2]);
        setPx(data, W, x, wy + 1, sky.foam[0], sky.foam[1], sky.foam[2]);
      }
    }

    // 11. Loop boundary 4x4 Bayer dithering fade to/from NIGHT (#0a1230)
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

    // Guarantee seamless NIGHT (#0a1230) top edge across all viewport widths
    for (let y = 0; y < 3; y++) {
      for (let x = 0; x < W; x++) {
        setPx(data, W, x, y, NIGHT_RGB[0], NIGHT_RGB[1], NIGHT_RGB[2]);
      }
    }

    ctx.putImageData(imgData, 0, 0);
  }

  resize();
  return { render, resize };
}
