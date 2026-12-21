/**
 * RYVEKT Pixel Gallery - 上尾事件 (March 13, 1973, JNR Takasaki Line Ageo Station)
 * Pure ES Module Canvas 2D pixel art animation.
 * All rendering is a pure function of time `t` in [0, LOOP).
 *
 * Landmarks & motifs:
 * - JNR Ageo Station (elevated footbridge, platform roof, JNR station sign, overhead catenary)
 * - Iconic Shonan-color JNR trains (115/165 series deep green & vivid orange) halted at platform
 * - Red stop signals holding trains due to work-to-rule (順法闘争)
 * - Massive commuter crowd overflowing platform & tracks, fluttering tickets/newspapers
 * - Arrival of riot police buses with flashing red beacons, followed by shuttle buses to Omiya
 * - Evening sunset, signal finally turning green, lit Shonan train departing into dusk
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

// Timeline: 1973-03-13 06:30 to 18:30 (12 hours)
const CLOCK_KEYS = [
  [0.0, 6 * 60 + 30],   // 06:30 Chilly early spring morning, commuters gathering
  [10.0, 7 * 60 + 15],  // 07:15 Delayed Shonan train halted at Ageo Station
  [18.0, 8 * 60 + 0],   // 08:00 Commuters overflowing onto tracks, tickets/papers flying
  [26.0, 9 * 60 + 10],  // 09:10 10,000 commuters stalled; police buses arrive
  [36.0, 10 * 60 + 45], // 10:45 Full line suspension; shuttle buses dispatched to Omiya
  [48.0, 14 * 60 + 30], // 14:30 Crowd thinning, afternoon calm
  [56.0, 17 * 60 + 15], // 17:15 Sunset, signal turns green, train departs
  [60.5, 18 * 60 + 5],  // 18:05 Dusk falling over station
  [64.0, 18 * 60 + 30], // 18:30 Nightfall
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

// Sky keyframes (top always anchored to NIGHT #0a1230)
const SKY_KEYS = [
  { t: 0.0, up: [24, 38, 82], mid: [84, 96, 134], hor: [216, 162, 136], amb: 0.56 },
  { t: 10.0, up: [42, 76, 132], mid: [116, 150, 188], hor: [208, 214, 218], amb: 0.90 },
  { t: 24.0, up: [48, 82, 134], mid: [124, 154, 184], hor: [212, 214, 214], amb: 0.96 },
  { t: 40.0, up: [44, 78, 132], mid: [118, 148, 182], hor: [214, 212, 206], amb: 0.92 },
  { t: 52.0, up: [52, 46, 94], mid: [164, 86, 88], hor: [238, 136, 76], amb: 0.54 },
  { t: 58.0, up: [22, 28, 66], mid: [58, 42, 78], hor: [148, 76, 74], amb: 0.30 },
  { t: 60.5, up: [14, 22, 54], mid: [26, 30, 64], hor: [62, 44, 72], amb: 0.20 },
  { t: 64.0, up: NIGHT_RGB, mid: NIGHT_RGB, hor: NIGHT_RGB, amb: 0.14 },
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

// Iconic JNR 115 / 165 Series Shonan-color train (緑2号 + 黄かん色オレンジ帯)
function drawShonanTrain(data, W, startX, railY, numCars, amb, nightAmt, damagedAmt, interiorLit, headRight) {
  const green = lerpRgb([14, 46, 30], [28, 102, 58], Math.max(0.45, amb));
  const greenDark = lerpRgb([10, 32, 22], [18, 72, 42], Math.max(0.45, amb));
  const orange = lerpRgb([124, 52, 18], [238, 108, 28], Math.max(0.55, amb));
  const roof = lerpRgb([32, 36, 46], [122, 126, 132], amb);
  const under = lerpRgb([14, 16, 24], [38, 42, 48], amb);
  const winDark = lerpRgb([14, 22, 34], [34, 52, 72], amb);
  const winWarm = [255, 226, 148];

  const carW = 46;
  const carH = 17;
  const gap = 2;

  for (let c = 0; c < numCars; c++) {
    const cx = Math.round(startX + c * (carW + gap));
    const topY = railY - carH - 2;
    if (cx + carW < -4 || cx > W + 4) continue;

    // Undercarriage & bogies
    fillRectPx(data, W, cx + 2, railY - 3, carW - 4, 3, under);
    fillRectPx(data, W, cx + 6, railY - 2, 7, 2, [22, 24, 30]);
    fillRectPx(data, W, cx + carW - 13, railY - 2, 7, 2, [22, 24, 30]);

    // Roof + iconic globe ventilators
    fillRectPx(data, W, cx + 1, topY, carW - 2, 2, roof);
    for (let vx = 6; vx < carW - 6; vx += 10) {
      fillRectPx(data, W, cx + vx, topY - 1, 4, 1, lerpRgb([24, 28, 38], [94, 98, 106], amb));
    }

    // Pantograph on middle cars
    if (c % 2 === 1) {
      const px = cx + Math.floor(carW / 2);
      fillRectPx(data, W, px - 4, topY - 5, 9, 1, [68, 72, 82]);
      setPx(data, W, px - 2, topY - 4, 78, 82, 92);
      setPx(data, W, px + 2, topY - 4, 78, 82, 92);
      setPx(data, W, px - 1, topY - 3, 78, 82, 92);
      setPx(data, W, px + 1, topY - 3, 78, 82, 92);
      setPx(data, W, px, topY - 2, 78, 82, 92);
    }

    // Body: Shonan deep green upper & lower + vivid orange middle band!
    fillRectPx(data, W, cx, topY + 2, carW, 3, green);
    fillRectPx(data, W, cx, topY + 5, carW, 8, orange);
    fillRectPx(data, W, cx, topY + 13, carW, 4, greenDark);

    // Classic curved orange nose accent on lead & tail cars
    const isLead = c === 0;
    const isTail = c === numCars - 1;
    if (isLead) {
      fillRectPx(data, W, cx, topY + 2, 3, 15, orange);
      fillRectPx(data, W, cx + 1, topY + 11, 4, 4, green);
      // Red tail/stop lamp or warm headlight
      if (!headRight) {
        setPx(data, W, cx, topY + 3, 255, 236, 168);
        setPx(data, W, cx, topY + 13, 255, 58, 48);
        addGlowPx(data, W, cx - 1, topY + 13, 255, 48, 38, 0.55);
      } else {
        setPx(data, W, cx, topY + 13, 255, 48, 42);
      }
    }
    if (isTail) {
      fillRectPx(data, W, cx + carW - 3, topY + 2, 3, 15, orange);
      if (headRight) {
        setPx(data, W, cx + carW - 1, topY + 3, 255, 242, 180);
        if (nightAmt > 0.25 || interiorLit) {
          for (let b = 1; b <= 16; b++) {
            addGlowPx(data, W, cx + carW + b, topY + 4 + Math.floor(b * 0.2), 255, 234, 154, 0.28 * (1 - b / 18));
          }
        }
      } else {
        setPx(data, W, cx + carW - 1, topY + 13, 255, 48, 42);
      }
    }

    // Side passenger windows (and crowded dark silhouettes inside during stall!)
    const winCol = interiorLit ? winWarm : winDark;
    for (let wx = 5; wx < carW - 6; wx += 7) {
      fillRectPx(data, W, cx + wx, topY + 5, 5, 5, winCol);
      // Cracked glass highlight on stalled lead car after peak frustration
      if (damagedAmt > 0.3 && (isLead || c === 1) && (wx === 5 || wx === 19)) {
        setPx(data, W, cx + wx + 1, topY + 6, 210, 224, 236);
        setPx(data, W, cx + wx + 2, topY + 7, 170, 184, 198);
        setPx(data, W, cx + wx + 3, topY + 8, 210, 224, 236);
      }
    }

    // Gangway coupler between cars
    if (c < numCars - 1) {
      fillRectPx(data, W, cx + carW, topY + 3, gap, 13, [26, 28, 36]);
    }
  }
}

// Retro 1970s Japanese bus (riot police blue bus or cream/red shuttle bus to Omiya)
function drawBus(data, W, x, roadY, kind, amb, nightAmt, t) {
  const bx = Math.round(x);
  const by = roadY - 11;
  if (bx + 26 < 0 || bx > W) return;

  const isPolice = kind === 'police';
  const body = isPolice
    ? lerpRgb([24, 42, 74], [52, 92, 158], Math.max(0.5, amb))
    : lerpRgb([118, 114, 102], [238, 232, 214], Math.max(0.55, amb));
  const stripe = isPolice
    ? lerpRgb([110, 120, 134], [228, 232, 238], Math.max(0.55, amb))
    : lerpRgb([106, 28, 28], [204, 46, 42], Math.max(0.5, amb));
  const win = nightAmt > 0.35 && !isPolice ? [255, 226, 154] : [32, 46, 62];

  // Body & stripe
  fillRectPx(data, W, bx, by, 24, 9, body);
  fillRectPx(data, W, bx, by + 5, 24, 2, stripe);
  // Windows
  for (let wx = 2; wx <= 18; wx += 4) {
    fillRectPx(data, W, bx + wx, by + 2, 3, 3, win);
  }
  // Wheels
  fillRectPx(data, W, bx + 3, roadY - 2, 4, 2, [18, 20, 26]);
  fillRectPx(data, W, bx + 17, roadY - 2, 4, 2, [18, 20, 26]);

  // Flashing red beacon on police bus roof
  if (isPolice) {
    const flash = Math.sin(t * 14 + bx * 0.3) > 0;
    const rc = flash ? [255, 54, 46] : [132, 28, 28];
    fillRectPx(data, W, bx + 10, by - 2, 3, 2, rc);
    if (flash) {
      addGlowPx(data, W, bx + 11, by - 2, 255, 58, 42, 0.55);
      addGlowPx(data, W, bx + 11, by - 3, 255, 58, 42, 0.32);
    }
  } else if (nightAmt > 0.25) {
    // Shuttle bus headlights
    setPx(data, W, bx + 24, by + 6, 255, 242, 180);
    addGlowPx(data, W, bx + 26, by + 6, 255, 230, 150, 0.35);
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

    const horizonY = 64;
    const platformY = 78;
    const railY = 93;
    const roadY = 115;

    // 1. Sky with 4x4 Bayer dithering; top edge strictly NIGHT (#0a1230)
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

    // Fill midground band between horizonY and platformY so every pixel is deterministically written
    const midBg = lerpRgb([18, 22, 36], [88, 92, 100], amb);
    fillRectPx(data, W, 0, horizonY, W, platformY - horizonY, midBg);

    // 2. Distant Ageo suburban town & Nakasendo low skyline
    const townDark = lerpRgb([18, 22, 36], [68, 74, 88], amb);
    const townLite = lerpRgb([26, 30, 46], [96, 102, 114], amb);
    for (let x = 0; x < W; x += 10) {
      const bh = 6 + Math.floor(hash(x * 13 + 5) * 14);
      const bw = 8 + Math.floor(hash(x * 7) * 4);
      fillRectPx(data, W, x, horizonY - bh, bw, bh, (x / 10) % 2 === 0 ? townDark : townLite);
      if (nightAmt > 0.25 && hash(x * 17) > 0.3) {
        setPx(data, W, x + 2, horizonY - bh + 3, 255, 224, 146);
        setPx(data, W, x + 5, horizonY - bh + 6, 255, 224, 146);
      }
    }

    // 3. Overhead JNR catenary poles & wires (高崎線架線柱)
    const poleCol = lerpRgb([22, 26, 40], [72, 76, 86], amb);
    const wireCol = lerpRgb([28, 34, 52], [96, 102, 116], amb);
    fillRectPx(data, W, 0, 56, W, 1, wireCol);
    fillRectPx(data, W, 0, 61, W, 1, wireCol);
    for (let px = Math.round(W * 0.08); px < W; px += Math.round(W * 0.22)) {
      fillRectPx(data, W, px, 42, 2, railY - 42, poleCol);
      fillRectPx(data, W, px - 5, 55, 12, 1, poleCol);
    }

    // 4. Ageo Station elevated footbridge (跨線橋) & concrete station building on left
    const stBase = lerpRgb([30, 34, 50], [164, 162, 156], amb);
    const stDark = lerpRgb([20, 24, 38], [108, 110, 114], amb);
    const stWin = nightAmt > 0.25 ? [255, 224, 142] : [42, 54, 72];
    const stW = Math.round(W * 0.28);
    // Station building (left)
    fillRectPx(data, W, 4, 46, stW, platformY - 46, stBase);
    fillRectPx(data, W, 2, 44, stW + 4, 3, stDark);
    for (let wx = 8; wx < stW - 4; wx += 8) {
      fillRectPx(data, W, wx, 52, 5, 6, stWin);
    }
    // Overpass footbridge spanning across the tracks
    const bridgeX = Math.round(W * 0.24);
    const bridgeW = Math.round(W * 0.44);
    fillRectPx(data, W, bridgeX, 46, bridgeW, 11, stBase);
    fillRectPx(data, W, bridgeX, 45, bridgeW, 2, stDark);
    for (let bx = bridgeX + 4; bx < bridgeX + bridgeW - 4; bx += 7) {
      fillRectPx(data, W, bx, 49, 4, 4, stWin);
    }

    // 5. Platform canopy roof + iconic JNR "あげお" station sign
    const canopyX = Math.round(W * 0.06);
    const canopyW = Math.round(W * 0.72);
    fillRectPx(data, W, canopyX, 60, canopyW, 3, stDark);
    for (let cx = canopyX + 10; cx < canopyX + canopyW - 6; cx += 28) {
      fillRectPx(data, W, cx, 63, 2, platformY - 63, poleCol);
    }
    // Hanging JNR station board (white sign with JNR navy bottom stripe)
    const signX = Math.round(W * 0.36);
    fillRectPx(data, W, signX, 63, 24, 8, lerpRgb([112, 118, 134], [244, 244, 240], Math.max(0.55, amb)));
    fillRectPx(data, W, signX, 69, 24, 2, [24, 58, 128]); // JNR blue band
    // Crisp dark glyph dots representing "あげお"
    fillRectPx(data, W, signX + 4, 65, 3, 2, [20, 24, 34]);
    fillRectPx(data, W, signX + 10, 65, 3, 2, [20, 24, 34]);
    fillRectPx(data, W, signX + 16, 65, 3, 2, [20, 24, 34]);

    // 6. Platform deck & concrete edge (yellow safety line)
    const platTop = lerpRgb([28, 32, 46], [136, 134, 128], amb);
    const platSide = lerpRgb([18, 22, 34], [86, 86, 84], amb);
    fillRectPx(data, W, 0, platformY, W, 6, platTop);
    fillRectPx(data, W, 0, platformY + 6, W, 4, platSide);
    fillRectPx(data, W, 0, platformY + 4, W, 1, lerpRgb([96, 84, 30], [228, 198, 56], Math.max(0.45, amb)));

    // 7. Ballast & twin steel rails
    const ballast = lerpRgb([18, 20, 30], [76, 72, 68], amb);
    fillRectPx(data, W, 0, platformY + 10, W, railY - (platformY + 10) + 4, ballast);
    fillRectPx(data, W, 0, railY, W, 1, lerpRgb([44, 48, 60], [164, 168, 174], amb));
    fillRectPx(data, W, 0, railY + 2, W, 1, lerpRgb([30, 34, 46], [116, 120, 128], amb));

    // 8. Railway signal mast on right (RED during strike/chaos -> turns GREEN at t=53!)
    const sigX = Math.round(W * 0.87);
    fillRectPx(data, W, sigX, 54, 2, railY - 54, poleCol);
    fillRectPx(data, W, sigX - 2, 50, 6, 11, [24, 26, 34]);
    const isGreen = t >= 53.0;
    const redBlink = !isGreen && (t < 12 || Math.sin(t * 7.0) > -0.45);
    if (isGreen) {
      fillRectPx(data, W, sigX, 52, 2, 2, [58, 242, 132]);
      addGlowPx(data, W, sigX + 1, 53, 58, 242, 132, 0.6);
      addGlowPx(data, W, sigX, 53, 58, 242, 132, 0.45);
    } else if (redBlink) {
      fillRectPx(data, W, sigX, 57, 2, 2, [255, 52, 46]);
      addGlowPx(data, W, sigX + 1, 58, 255, 52, 46, 0.65);
      addGlowPx(data, W, sigX, 58, 255, 52, 46, 0.45);
    }

    // 9. Iconic Shonan-color JNR train on track!
    // Arrives slowly 0..8s, stalls completely 8..54s, finally departs right 54..62s!
    let trainX;
    if (t < 8.0) {
      trainX = lerp(-60, Math.round(W * 0.28), smoothstep(0, 8.0, t));
    } else if (t < 54.0) {
      trainX = Math.round(W * 0.28);
    } else {
      trainX = lerp(Math.round(W * 0.28), W + 80, smoothstep(54.0, 62.5, t));
    }
    const damagedAmt = smoothstep(14.0, 24.0, t);
    const trainLit = nightAmt > 0.22 || t >= 53.0;
    drawShonanTrain(data, W, trainX, railY, 4, amb, nightAmt, damagedAmt, trainLit, t >= 53.0);

    // 10. Massive commuter crowd on platform & overflowing onto tracks! (10,000 stalled)
    // Peaks between t=12..36, thins out as shuttle buses carry people away
    const platDensity = smoothstep(1.0, 10.0, t) * (1 - smoothstep(42.0, 56.0, t) * 0.85);
    const trackOverflow = smoothstep(12.0, 19.0, t) * (1 - smoothstep(35.0, 44.0, t));
    const suitDark = lerpRgb([14, 16, 26], [34, 38, 48], amb);
    const coatGray = lerpRgb([22, 26, 38], [66, 70, 78], amb);
    const skin = lerpRgb([70, 56, 50], [218, 180, 146], Math.max(0.48, amb));

    // Platform commuters
    for (let px = 4; px < W - 4; px += 3) {
      if (hash(px * 13 + 7) > platDensity) continue;
      const jostle = Math.round(Math.sin(t * 4.5 + px * 0.4) * (trackOverflow > 0.2 ? 0.7 : 0.2));
      const py = platformY - 1 + (px % 2);
      fillRectPx(data, W, px + jostle, py, 2, 4, (px % 6 === 0) ? coatGray : suitDark);
      setPx(data, W, px + jostle, py - 1, skin[0], skin[1], skin[2]);
      // Raised arms waving in protest during peak frustration (no violence/fallen people)
      if (trackOverflow > 0.35 && hash(px * 31) > 0.65 && Math.sin(t * 7 + px) > 0.2) {
        setPx(data, W, px + jostle + 1, py - 2, coatGray[0], coatGray[1], coatGray[2]);
      }
    }

    // Commuters overflowing onto the track ballast in front of the stalled Shonan train
    if (trackOverflow > 0.05) {
      for (let px = 8; px < W - 8; px += 4) {
        if (hash(px * 19 + 3) > trackOverflow * 0.88) continue;
        const py = railY + 1 + (px % 3);
        const sway = Math.round(Math.sin(t * 3.8 + px * 0.3) * 0.6);
        fillRectPx(data, W, px + sway, py, 2, 4, (px % 8 === 0) ? coatGray : suitDark);
        setPx(data, W, px + sway, py - 1, skin[0], skin[1], skin[2]);
      }
    }

    // 11. Swirling white paper tickets & newspapers scattered in the air (chaos peak)
    const paperAmt = smoothstep(13.0, 18.0, t) * (1 - smoothstep(34.0, 44.0, t));
    if (paperAmt > 0.05) {
      const count = Math.round(36 * paperAmt);
      for (let i = 0; i < count; i++) {
        const seed = hash(i * 41 + 9);
        const cyc = (t * (0.45 + seed * 0.4) + seed * 8) % 1;
        const px = Math.round(W * (0.08 + hash(i * 17) * 0.82) + Math.sin(t * 4 + i) * 6);
        const py = Math.round(lerp(platformY - 2, platformY - 26, Math.sin(cyc * Math.PI)));
        setPx(data, W, px, py, 240, 238, 228);
        if (i % 3 === 0) setPx(data, W, px + 1, py, 212, 212, 204);
      }
    }

    // Scattered white papers remaining on the platform floor afterward
    if (t > 18.0) {
      for (let i = 0; i < 24; i++) {
        const px = Math.floor(hash(i * 29 + 3) * W);
        const py = platformY + 1 + (i % 3);
        setPx(data, W, px, py, 216, 214, 204);
      }
    }

    // 12. Foreground station-front roadway (駅前通り — police buses & Omiya shuttle buses)
    const roadCol = lerpRgb([16, 20, 32], [58, 62, 70], amb);
    fillRectPx(data, W, 0, railY + 5, W, H - (railY + 5), roadCol);
    // Dashed center road markings
    for (let rx = 4; rx < W; rx += 14) {
      fillRectPx(data, W, rx, roadY - 4, 7, 1, lerpRgb([48, 52, 66], [178, 178, 172], amb));
    }

    // Police buses arriving around 09:10 (t=24..46)
    if (t >= 23.0 && t <= 48.0) {
      const pEnter = smoothstep(23.0, 27.0, t);
      const pLeave = smoothstep(43.0, 48.0, t);
      const px1 = lerp(-32, Math.round(W * 0.10), pEnter) - pLeave * (W * 0.4);
      const px2 = lerp(-62, Math.round(W * 0.24), pEnter) - pLeave * (W * 0.4);
      drawBus(data, W, px1, roadY, 'police', amb, nightAmt, t);
      drawBus(data, W, px2, roadY, 'police', amb, nightAmt, t);
    }

    // Substitute shuttle buses departing continuously to Omiya (t=34..56)
    if (t >= 34.0 && t <= 57.0) {
      for (let b = 0; b < 3; b++) {
        const span = W + 90;
        const bx = (((t - 34.0) * 20 + b * (span / 3)) % span) - 40;
        drawBus(data, W, bx, roadY, 'shuttle', amb, nightAmt, t);
      }
    }

    // 13. Warm platform fluorescent/sodium lamps lighting up at dusk
    if (nightAmt > 0.18) {
      for (let lx = canopyX + 16; lx < canopyX + canopyW - 12; lx += 30) {
        fillRectPx(data, W, lx, 63, 4, 1, [255, 244, 198]);
        for (let gy = 1; gy <= 8; gy++) {
          addGlowPx(data, W, lx + 1, 63 + gy, 255, 232, 164, 0.22 * nightAmt * (1 - gy / 9));
          addGlowPx(data, W, lx + 2, 63 + gy, 255, 232, 164, 0.22 * nightAmt * (1 - gy / 9));
        }
      }
    }

    // 14. Loop boundary 4x4 Bayer dithering fade to/from NIGHT (#0a1230)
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
