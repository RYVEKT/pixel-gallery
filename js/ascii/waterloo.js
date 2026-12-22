/**
 * アスキーアートアニメーション「ワーテルローの戦い」。
 * 西側から見た構図: 左(北)=連合軍、右(南)=フランス軍、奥(東)からプロイセン軍。
 * js/scenes/waterloo.js と同じ 64 秒ループ・時刻 t(秒) の純関数で、全戦況を等幅 ASCII 文字で再現する。
 */
export const LOOP = 64;

const ROWS = 36;
const HORIZON = 19;
const NIGHT = '#0a1230';

// ---------- math ----------
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const ease = (t, a, b) => {
  const p = ramp(t, a, b);
  return p * p * (3 - 2 * p);
};
const mix = (a, b, p) => a + (b - a) * p;
const rnd = (n) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const toHex = (c) =>
  '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');

// ---------- timeline ----------
/** [t, 中空, 地平線, 地面の明るさ] */
const SKY = [
  [0, '#1f3a6e', '#8fa3b8', 0.72],
  [8, '#2f62b0', '#c9dbe6', 1.0],
  [32, '#2c62bd', '#dbe6e2', 1.0],
  [43, '#3c5aa6', '#f3cf8e', 0.95],
  [51, '#5b3f7c', '#f58a4b', 0.82],
  [58, '#33285e', '#b8465a', 0.6],
  [64, '#141a42', '#2b2a5c', 0.42],
];

const CLOCK = [
  [0, 690],
  [14, 810],
  [28, 960],
  [45, 1170],
  [64, 1260],
];

export function clockAt(t) {
  t = ((t % LOOP) + LOOP) % LOOP;
  const i = Math.max(
    0,
    CLOCK.findIndex(([k], n) => t >= k && t < (CLOCK[n + 1]?.[0] ?? Infinity))
  );
  const [a, b] = [CLOCK[i], CLOCK[i + 1] ?? CLOCK[i]];
  const m = Math.floor(mix(a[1], b[1], ramp(t, a[0], b[0])) / 10) * 10;
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
}

function skyAt(t) {
  let i = 0;
  while (i < SKY.length - 2 && t >= SKY[i + 1][0]) i++;
  const [a, b] = [SKY[i], SKY[i + 1]];
  const p = ramp(t, a[0], b[0]);
  const lerp = (x, y) => rgb(x).map((v, n) => mix(v, rgb(y)[n], p));
  return { mid: lerp(a[1], b[1]), low: lerp(a[2], b[2]), light: mix(a[3], b[3], p) };
}

// ---------- ASCII sprites ----------
// 各セルは [文字, パレットキー] で定義（スペースは無描画）
function flipChar(ch) {
  const map = { '/': '\\', '\\': '/', '<': '>', '>': '<', '(': ')', ')': '(', '[': ']', ']': '[' };
  return map[ch] ?? ch;
}

function makeSprite(charRows, keyRows, pal) {
  const h = charRows.length;
  const w = Math.max(...charRows.map((r) => r.length));
  const build = (flip) => {
    const cells = [];
    for (let y = 0; y < h; y++) {
      const cr = charRows[y];
      const kr = keyRows[y];
      for (let x = 0; x < cr.length; x++) {
        const ch = cr[x];
        const k = kr[x];
        if (ch === ' ' || !pal[k]) continue;
        cells.push({
          dx: (flip ? w - 1 - x : x) - Math.floor(w / 2),
          dy: y - h,
          ch: flip ? flipChar(ch) : ch,
          col: pal[k],
        });
      }
    }
    return cells;
  };
  return { r: build(false), l: build(true), w, h };
}

const BRIT_PAL = {
  k: '#9aa4b8', // シャコー帽（暗背景上で視認しやすいスレート）
  f: '#f0be96', // 顔
  c: '#e2434b', // 赤上着
  w: '#f6efe0', // 交差帯
  t: '#a8b0c0', // 灰ズボン
  m: '#dfe6ee', // 銃剣
};

const FR_PAL = {
  k: '#8896b8', // シャコー帽
  f: '#f0be96', // 顔
  c: '#4e7cf5', // 青上着
  w: '#f6efe0', // 白帯
  t: '#f0eadc', // 白ズボン
  m: '#dfe6ee', // 銃剣
};

function makeInfantry(pal) {
  return {
    march: [
      makeSprite([' ^ ', 'H/|', '/ \\'], [' k ', 'cwm', 't t'], pal),
      makeSprite([' ^ ', 'H| ', ' | '], [' k ', 'cm ', ' t '], pal),
    ],
    aim: makeSprite([' ^  ', 'H==-', '/ \\ '], [' k  ', 'cmmm', 't t '], pal),
  };
}

function makeCuirassier(horseCol) {
  const pal = {
    p: '#e8524a', // 兜の羽飾り
    k: '#e8c462', // 真鍮兜
    s: '#dce6f2', // 鋼鉄胸甲
    w: '#ffffff', // サーベル
    h: horseCol,  // 馬体
    t: '#f2ead8', // 乗馬ズボン
  };
  return [
    makeSprite(
      [' ~o\\ ', '/===>', '\\ / \\'],
      [' pkw ', 'hsssh', 'h h h'],
      pal
    ),
    makeSprite(
      [' ~o\\ ', '/===>', ' / \\ '],
      [' pkw ', 'hsssh', ' h h '],
      pal
    ),
  ];
}

const CANNON_PAL = { b: '#dba14f', o: '#9c6e4b', a: '#c48d5e' };
const CANNON_SPRITE = makeSprite([' ==[=', '(O)  '], [' bbbb', 'oao  '], CANNON_PAL);

const NAPOLEON_SPRITE = makeSprite(
  [' /^\\ ', ' [N] ', '/===\\', ' | | '],
  [' kkk ', ' ccc ', 'hhhhh', ' h h '],
  { k: '#c6cde0', c: '#b8becb', h: '#eceae2' }
);

const WELLINGTON_PAL = { k: '#c6cde0', c: '#5c78c8', h: '#a86238', f: '#f0be96' };
const WELLINGTON_SPRITE = makeSprite(
  [' ^=^ ', ' [W] ', '/===\\', ' | | '],
  [' kkk ', ' ccc ', 'hhhhh', ' h h '],
  WELLINGTON_PAL
);
const WELLINGTON_HAT_SPRITE = makeSprite(
  ['  o/^', ' [W] ', '/===\\', ' | | '],
  ['  fkk', ' ccc ', 'hhhhh', ' h h '],
  WELLINGTON_PAL
);

// ラ・エ・サント農場（中央の象徴的建築）
const FARM_CHAR = [
  '   /^^^^^^^\\   /^^^\\   ',
  '  /=========\\ /=====\\  ',
  '==| [] []   | | [ ] |==',
  '==|   [##]  |_|_____|==',
];
const FARM_KEY = [
  '   rrrrrrrrr   sssss   ',
  '  rrrrrrrrrrr sssssss  ',
  'wwWWWWWWWWWWW WWWWWWWww',
  'wwWWWWddddWWWWWWWWWWWww',
];
const FARM_PAL = {
  r: '#c96f5b', // 瓦屋根
  s: '#7c8db0', // スレート屋根
  W: '#e8dfc9', // 石壁
  w: '#cfc3a8', // 中庭塀
  d: '#996847', // 納屋の大扉
};

// ---------- scene ----------
export function createScene(canvas) {
  const ctx = canvas.getContext('2d');
  const brit = makeInfantry(BRIT_PAL);
  const fr = makeInfantry(FR_PAL);
  const horses = ['#9c633f', '#7a4d32', '#b5784d'];
  const cuirassiers = horses.map((h) => makeCuirassier(h));

  let COLS = 160;
  let cellW = 6;
  let cellH = 10;
  let fontSize = 10;
  let cssW = 960;
  let cssH = ROWS * cellH;
  let dpr = 1;

  let chars = new Array(COLS * ROWS);
  let colors = new Array(COLS * ROWS);

  const farY = (col) =>
    Math.round(HORIZON + 1 + Math.sin(col / 14) * 0.8 + Math.sin(col / 32 + 2) * 1.1);

  const groundY = (col) => {
    const u = col / COLS;
    return Math.round(
      29 - 3.3 * (1 - ease(u, 0.2, 0.46)) - 2.1 * ease(u, 0.56, 0.86) + Math.sin(u * 23) * 0.3
    );
  };

  function putChar(x, y, ch, col) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= COLS || iy < 0 || iy >= ROWS) return;
    const idx = iy * COLS + ix;
    chars[idx] = ch;
    colors[idx] = col;
  }

  function putSprite(sp, x, y, right) {
    const cx = Math.round(x);
    const cy = Math.round(y);
    const list = right ? sp.r : sp.l;
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      putChar(cx + c.dx, cy + c.dy, c.ch, c.col);
    }
  }

  function drawBackdrop(t) {
    const { mid, low, light } = skyAt(t);
    const top = rgb(NIGHT);

    const skyCol = (p) => {
      const c = top.map((v, n) =>
        p < 0.5 ? mix(v, mid[n], p * 2) : mix(mid[n], low[n], p * 2 - 1)
      );
      return toHex(c);
    };

    const lit = (hex) => toHex(rgb(hex).map((v, n) => mix(top[n], v, light)));
    const SKY_RAMPS = [' ', '.', '·', ':', '-'];
    const HILL_COLS = [lit('#7e9c8c'), lit('#698775')];
    const FIELD_COLS = ['#8fa552', '#a8ac58', '#7c9a4c', '#c2b062'].map(lit);
    const GRASS_COLS = ['#6d8f41', '#5f8139', '#87a850'].map(lit);
    const MUD_COL = lit('#9c7a52');
    const RYE_COLS = [lit('#d4b259'), lit('#ad8b3d')];

    // 行ごとの空色を事前計算
    const rowSkyHex = new Array(HORIZON + 4);
    for (let y = 0; y < rowSkyHex.length; y++) {
      rowSkyHex[y] = skyCol(clamp(y / HORIZON));
    }

    for (let x = 0; x < COLS; x++) {
      const fy = farY(x);
      const gy = groundY(x) - 4;
      const u = x / COLS;

      for (let y = 0; y < ROWS; y++) {
        const d = bayer(x, y);
        const idx = y * COLS + x;

        if (y < fy) {
          // 空: 地平線に近づくほど文字密度が上がり、上空は静かな夜空へ溶ける
          const v = clamp(y / HORIZON);
          const level = v * (SKY_RAMPS.length - 1);
          const i = Math.floor(level);
          const pick = Math.min(SKY_RAMPS.length - 1, i + (level - i > d ? 1 : 0));
          chars[idx] = SKY_RAMPS[pick];
          colors[idx] = rowSkyHex[y] ?? rowSkyHex[rowSkyHex.length - 1];
        } else if (y === fy) {
          const slope = farY(x + 1) - farY(x - 1);
          chars[idx] = slope < 0 ? '/' : slope > 0 ? '\\' : d > 0.55 ? '^' : '_';
          colors[idx] = HILL_COLS[d > 0.5 ? 1 : 0];
        } else if (y < gy) {
          const patch = Math.floor((x + (y - HORIZON) * 2) / 14 + Math.floor((y - fy) / 2) * 1.7) & 3;
          const n = rnd(x * 2.7 + y * 31.1);
          chars[idx] = n < 0.25 ? ',' : n < 0.5 ? '.' : n < 0.75 ? '-' : ';';
          colors[idx] = FIELD_COLS[patch];
        } else {
          const n = rnd(x * 3.1 + y * 57.3);
          let ch = n < 0.28 ? "'" : n < 0.55 ? ',' : n < 0.78 ? '.' : '`';
          let col = GRASS_COLS[n < 0.1 ? 2 : (y - gy) / 8 > d ? 1 : 0];

          // 前夜の雨でぬかるんだ谷
          if (Math.abs(u - 0.5) < 0.13 && Math.sin(x / 3.5 + y * 1.3) + Math.sin(y * 2.1) > 0.85) {
            ch = n < 0.5 ? ':' : '~';
            col = MUD_COL;
          }
          if (y >= ROWS - 3 && rnd(x + y * 13) > 0.35) {
            ch = (x + y) % 2 === 0 ? '|' : '/';
            col = RYE_COLS[(x + y) % 3 === 0 ? 1 : 0];
          }
          chars[idx] = ch;
          colors[idx] = col;
        }
      }
    }
  }

  function drawSun(t) {
    const p = ramp(t, 4, 57);
    const x = Math.round(COLS * mix(0.4, 0.09, p));
    const y = Math.round(6 + 14 * p * p);
    const col = p > 0.72 ? '#ffc46b' : '#fff3cf';
    const rayCol = p > 0.72 ? '#e8964c' : '#e6d6a8';
    const twinkle = Math.floor(t * 2) & 1;

    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        if (y + dy < farY(x + dx)) putChar(x + dx, y + dy, ' ', NIGHT);
      }
    }
    if (y < farY(x)) {
      putChar(x - 1, y, '(', col);
      putChar(x, y, 'O', '#ffffff');
      putChar(x + 1, y, ')', col);
    }
    const rays = twinkle
      ? [
          [-2, 0, '-'],
          [2, 0, '-'],
          [0, -1, '|'],
          [0, 1, '|'],
          [-2, -1, '\\'],
          [2, -1, '/'],
          [-2, 1, '/'],
          [2, 1, '\\'],
        ]
      : [
          [-2, 0, '~'],
          [2, 0, '~'],
          [-1, -1, '\\'],
          [1, -1, '/'],
          [-1, 1, '/'],
          [1, 1, '\\'],
        ];
    for (const [dx, dy, ch] of rays) {
      if (y + dy < farY(x + dx)) putChar(x + dx, y + dy, ch, rayCol);
    }
  }

  function drawClouds(t) {
    if (t >= 57) return;
    const col = t > 44 ? '#e09182' : '#dfe8ee';
    const shapes = ['.-~~~-.', '(~~~~~~~)', '.-~~~~~-.', '(~~~~~)', '.-~~~~-.'];
    for (let i = 0; i < 5; i++) {
      const s = shapes[i];
      const x = Math.round(((rnd(i + 9) * COLS * 1.25 + t * (0.45 + rnd(i + 3) * 0.45)) % (COLS * 1.25)) - s.length);
      const y = Math.round(5 + rnd(i + 20) * 8);
      for (let k = 0; k < s.length; k++) {
        if (y < farY(x + k) - 1) putChar(x + k, y, s[k], col);
      }
      // 雲の下段の柔らかい影
      for (let k = 1; k < s.length - 1; k++) {
        if (y + 1 < farY(x + k) - 1 && (k + i) % 2 === 0) putChar(x + k, y + 1, '~', col);
      }
    }
  }

  function drawWindmill(col, t) {
    const x = Math.round(col);
    const y = farY(x);
    putChar(x, y - 3, '^', '#8f6954');
    putChar(x - 1, y - 2, '/', '#cfc7b4');
    putChar(x, y - 2, '#', '#cfc7b4');
    putChar(x + 1, y - 2, '\\', '#cfc7b4');
    putChar(x - 1, y - 1, '|', '#cfc7b4');
    putChar(x, y - 1, '#', '#9e9684');
    putChar(x + 1, y - 1, '|', '#cfc7b4');
    putChar(x - 1, y, '/', '#cfc7b4');
    putChar(x, y, '_', '#cfc7b4');
    putChar(x + 1, y, '\\', '#cfc7b4');

    // 回転する羽根（十字 ⇔ X字）
    const diag = Math.floor(t * 2.4) % 2 === 1;
    const bladeCol = '#f4efe2';
    const cy = y - 2;
    if (diag) {
      putChar(x - 2, cy - 1, '\\', bladeCol);
      putChar(x + 2, cy - 1, '/', bladeCol);
      putChar(x - 2, cy + 1, '/', bladeCol);
      putChar(x + 2, cy + 1, '\\', bladeCol);
      putChar(x, cy, 'X', bladeCol);
    } else {
      putChar(x, cy - 2, '|', bladeCol);
      putChar(x, cy - 1, '|', bladeCol);
      putChar(x - 2, cy, '-', bladeCol);
      putChar(x - 1, cy, '-', bladeCol);
      putChar(x + 1, cy, '-', bladeCol);
      putChar(x + 2, cy, '-', bladeCol);
      putChar(x, cy + 1, '|', bladeCol);
      putChar(x, cy, '+', bladeCol);
    }
  }

  function drawTree(x, y, large) {
    const cx = Math.round(x);
    const cy = Math.round(y);
    if (!large) {
      putChar(cx, cy - 1, '&', '#567a55');
      putChar(cx, cy, 'T', '#3f6146');
      return;
    }
    const canopy = ['  &@&  ', ' &@@@% ', '&@@%@@&', '  |||  ', '   |   '];
    for (let r = 0; r < canopy.length; r++) {
      for (let c = 0; c < canopy[r].length; c++) {
        const ch = canopy[r][c];
        if (ch === ' ') continue;
        const col = ch === '|' ? '#7a563e' : c < 3 && r < 2 ? '#619657' : '#3d6e43';
        putChar(cx - 3 + c, cy - 5 + r, ch, col);
      }
    }
  }

  function drawFarm(x, y) {
    const cx = Math.round(x);
    const cy = Math.round(y);
    const w = FARM_CHAR[0].length;
    const left = cx - Math.floor(w / 2);
    for (let r = 0; r < FARM_CHAR.length; r++) {
      for (let c = 0; c < w; c++) {
        const ch = FARM_CHAR[r][c];
        const k = FARM_KEY[r][c];
        if (!FARM_PAL[k]) continue;
        if (ch === ' ') {
          putChar(left + c, cy - FARM_CHAR.length + r, ' ', NIGHT);
          continue;
        }
        const col = ch === '[' || ch === ']' ? '#5c4b44' : FARM_PAL[k];
        putChar(left + c, cy - FARM_CHAR.length + r, ch, col);
      }
    }
  }

  function drawFlag(x, y, kind, t) {
    const cx = Math.round(x);
    const cy = Math.round(y);
    for (let j = 1; j <= 5; j++) putChar(cx, cy - j, '|', '#8c694d');
    if (kind === 'fr') putChar(cx, cy - 6, '*', '#f0c14e');

    const wave = Math.floor(t * 5) & 1;
    for (let i = 0; i < 3; i++) {
      const dy = i === 2 && wave ? 1 : 0;
      if (kind === 'fr') {
        const c = i === 0 ? '#3b6ef5' : i === 1 ? '#f6f1e6' : '#e04347';
        putChar(cx + 1 + i, cy - 5 + dy, '#', c);
        putChar(cx + 1 + i, cy - 4 + dy, '=', c);
      } else if (kind === 'uk') {
        const cTop = i === 1 ? '#e04347' : '#3458b8';
        const cBot = i === 1 ? '#e04347' : '#f6f1e6';
        putChar(cx + 1 + i, cy - 5 + dy, i === 1 ? '+' : '=', cTop);
        putChar(cx + 1 + i, cy - 4 + dy, i === 1 ? '+' : '*', cBot);
      } else {
        const c = i === 1 ? '#1e2236' : '#f6f1e6';
        putChar(cx + 1 + i, cy - 5 + dy, i === 1 ? '+' : '=', c);
        putChar(cx + 1 + i, cy - 4 + dy, '=', '#f6f1e6');
      }
    }
  }

  function drawPuff(x, y, age, size, seed) {
    const LIFE = 3.6;
    if (age < 0 || age > LIFE) return;
    const p = age / LIFE;
    const fade = 1 - p;
    const smokeChars = ['@', '%', '#', 'o', ':', '.'];
    const charIdx = Math.min(smokeChars.length - 1, Math.floor(p * smokeChars.length));
    const count = Math.max(2, Math.round(size * 1.4));

    for (let k = 0; k < count; k++) {
      const spreadX = (rnd(seed + k * 3) - 0.5) * size * (1.2 + p * 2.4) + p * 4.5;
      const spreadY = -p * size * 0.9 + (rnd(seed + k * 5) - 0.5) * size * 0.5;
      const cx = Math.round(x + spreadX);
      const cy = Math.round(y + spreadY);
      if (fade * 1.25 > bayer(cx, cy)) {
        const ch = smokeChars[Math.min(smokeChars.length - 1, charIdx + (k % 2))];
        const col = p < 0.45 ? '#f4f1ea' : p < 0.75 ? '#cbccd0' : '#8f96a8';
        putChar(cx, cy, ch, col);
      }
    }
  }

  function drawFlash(x, y, age, dir, big) {
    if (age < 0 || age > 0.18) return;
    const cx = Math.round(x);
    const cy = Math.round(y);
    if (big) {
      putChar(cx, cy, '*', '#ffffff');
      putChar(cx + dir, cy, dir > 0 ? '>' : '<', '#ffd45e');
      putChar(cx + dir * 2, cy, '=', '#ffd45e');
      putChar(cx + dir, cy - 1, dir > 0 ? '/' : '\\', '#ffd45e');
      putChar(cx + dir, cy + 1, dir > 0 ? '\\' : '/', '#ffd45e');
    } else {
      putChar(cx, cy, '*', '#ffffff');
      putChar(cx + dir, cy, dir > 0 ? '>' : '<', '#ffd45e');
    }
  }

  function render(time) {
    const t = ((time % LOOP) + LOOP) % LOOP;
    const small = COLS < 120;
    const step = (seed) => Math.floor(t * 5 + seed) & 1;

    drawBackdrop(t);
    drawSun(t);
    drawClouds(t);

    // --- 遠景 ---
    drawWindmill(COLS * 0.185, t);
    for (let i = 0; i < 14; i++) {
      const x = COLS * (0.7 + 0.29 * rnd(i + 40));
      drawTree(x, farY(Math.round(x)) + 1, false);
    }

    // 遠景の大隊
    for (let b = 0; b < 6; b++) {
      const allied = b < 3;
      const away = allied ? 0 : ease(t, 50, 62) * COLS * 0.4;
      const bx = COLS * (allied ? 0.24 + b * 0.09 : 0.6 + (b - 3) * 0.1) + away;
      const col = allied ? '#d6454b' : '#4a76e8';
      for (let i = 0; i < 6; i++) {
        const x = Math.round(bx + i);
        putChar(x, farY(x) + 2, 'i', col);
      }
      for (let s = 0; s < 4; s++) {
        drawPuff(bx + 3, farY(Math.round(bx)) + 2, t - (6 + b * 1.3 + s * 11), 2, b * 9 + s);
      }
    }

    // プロイセン軍: 奥の森から街道を下りてくる (t > 42)
    if (t > 42) {
      for (let i = 0; i < 28; i++) {
        const p = (t - 42) / 17 - i * 0.018;
        if (p <= 0) continue;
        const q = Math.min(p, 0.95 - i * 0.016);
        const x = Math.round(COLS * (0.9 - q * 0.36) + (i % 2));
        const y = Math.round(farY(x) + 1 + q * 3 + (i % 2));
        const moving = p < 0.95 - i * 0.016;
        putChar(x, y - 1, moving && step(i) ? 'o' : 'i', '#7a8eb8');
        putChar(x, y, '#', '#2c4178');
        if (i % 9 === 0) drawFlag(x, y + 1, 'pr', t + i);
      }
      for (let s = 0; s < 6; s++) {
        drawPuff(
          COLS * (0.58 + rnd(s) * 0.14),
          farY(Math.round(COLS * 0.6)) + 3,
          t - (52 + s * 1.1),
          2.5,
          s + 70
        );
      }
    }

    // --- 中景以降は足元の y でソート ---
    const queue = [];
    const add = (y, draw) => queue.push({ y, draw });
    const over = [];

    // ラ・エ・サント農場と左端のニレの木
    const fx = COLS * 0.52;
    add(groundY(fx) - 3, () => drawFarm(fx, groundY(fx) - 3));
    const ex = COLS * 0.045;
    add(groundY(ex) - 2, () => drawTree(ex, groundY(ex) - 2, true));

    // 連合軍: 横隊 → 方陣 → 横隊で前進
    const squares = small ? 2 : 3;
    const files = small ? 3 : 4;
    const form = ease(t, 24, 27.5) * (1 - ease(t, 45, 48));
    const advance = ease(t, 51.5, 63) * COLS * 0.3;
    const alliedMoving = (t > 24 && t < 27.5) || (t > 45 && t < 48) || t > 51.5;

    for (let b = 0; b < squares; b++) {
      const cx = COLS * (small ? 0.17 + b * 0.23 : 0.12 + b * 0.115) + advance;
      const n = files * 2 + 2;
      const volleys = [
        13.2 + b * 0.5,
        16 + b * 0.5,
        30.4 + b * 0.5,
        33.4 + b * 0.6,
        36.6 + b * 0.5,
        40 + b * 0.4,
      ];

      for (let i = 0; i < n; i++) {
        const half = n / 2;
        const lx = ((i % half) - (half - 1) / 2) * 3.1;
        const ly = i < half ? -1 : 1;
        let sx, sy, right;
        if (i < files) {
          [sx, sy, right] = [(i - (files - 1) / 2) * 3.1, -2.4, i >= files / 2];
        } else if (i < files * 2) {
          [sx, sy, right] = [(i - files - (files - 1) / 2) * 3.1, 2.2, i - files >= files / 2];
        } else {
          const k = i - files * 2;
          [sx, sy, right] = [(k === 0 ? -1 : 1) * (files / 2) * 3.1, 0, k === 1];
        }
        const x = cx + mix(lx, sx, form);
        const y = groundY(x) + mix(ly, sy, form);
        const faceR = form > 0.5 ? right : true;
        const aiming = !alliedMoving && ((t > 12 && t < 19.5) || (t > 28 && t < 43.5));
        const sp = alliedMoving ? brit.march[step(i)] : aiming ? brit.aim : brit.march[1];
        add(y, () => putSprite(sp, x, y, faceR));

        if (aiming) {
          volleys.forEach((v, k) => {
            const age = t - v - rnd(i + k * 5) * 0.35;
            const dir = faceR ? 1 : -1;
            const mx = Math.round(x + dir * 2);
            over.push(() => drawFlash(mx, y - 2, age, dir, false));
            if (i % 2 === 0) {
              over.push(() => drawPuff(mx + dir * 2, y - 2, age, 2.2, i + k * 31 + b * 7));
            }
          });
        }
      }
      add(groundY(cx) - 0.5, () => drawFlag(cx, groundY(cx) - 0.5, 'uk', t + b));
    }

    // フランス軍歩兵: 縦隊で前進 → 射撃 → 後退 → 夕刻に撤収
    const cols = small ? 2 : 3;
    const forward = ease(t, 5, 13.5) - ease(t, 19.5, 26);
    const leave = ease(t, 50.5, 62) * COLS * 0.55;
    const frMoving = (t > 5 && t < 13.5) || (t > 19.5 && t < 26) || t > 50.5;
    const back = t > 19.5 && t < 26 ? true : t > 50.5;

    for (let c = 0; c < cols; c++) {
      const cx =
        COLS * ((small ? 0.74 : 0.68) + c * (small ? 0.18 : 0.115)) -
        forward * COLS * 0.2 +
        leave;
      for (let i = 0; i < 9; i++) {
        const x = cx + ((i % 3) - 1) * 3.2 + (Math.floor(i / 3) - 1) * 1.2;
        const y = groundY(x) + (Math.floor(i / 3) - 1) * 1.8;
        const lead = c === 0 && i % 3 === 0 && t > 13.5 && t < 19.5;
        const sp = frMoving ? fr.march[step(i + c)] : lead ? fr.aim : fr.march[1];
        add(y, () => putSprite(sp, x, y, back));

        if (lead) {
          [14.4, 17].forEach((v, k) => {
            const age = t - v - rnd(i + k) * 0.4;
            over.push(() => drawFlash(Math.round(x - 2), y - 2, age, -1, false));
            over.push(() => drawPuff(x - 4, y - 2, age, 2.2, i + k * 17));
          });
        }
      }
      add(groundY(cx) - 0.5, () => drawFlag(cx + 2, groundY(cx) - 0.5, 'fr', t + c * 2));
    }

    // 胸甲騎兵: 方陣の手前を駆け抜け、折り返して奥を戻る
    const riders = small ? 6 : 12;
    for (let i = 0; i < riders; i++) {
      const wave = i % 2;
      const start = 27.5 + wave * 5 + rnd(i + 2) * 2.2;
      const p = (t - start) / 10.5;
      if (p <= 0 || p >= 1) continue;
      const reach = COLS * (0.03 + rnd(i + 5) * 0.05);
      const goLeft = p < 0.5;
      const q = goLeft ? p * 2 : 2 - p * 2;
      const x = mix(COLS * 1.06, reach, q);
      const lane = 3.2 + Math.floor(rnd(i + 11) * 3) * 0.7;
      const y = groundY(x) + mix(lane, -lane, ease(p, 0.44, 0.56));
      const sp = cuirassiers[i % 3][Math.floor(t * 8 + i) & 1];
      add(y, () => putSprite(sp, x, y, !goLeft));

      // 泥はね
      const d = goLeft ? 1 : -1;
      if (Math.floor(t * 8 + i) & 1) {
        add(y, () => {
          putChar(x + d * 3, y - 1, '.', '#9c7a52');
          putChar(x + d * 4, y - 2, ',', '#9c7a52');
        });
      }
    }

    // 砲兵
    const guns = [
      ...(small ? [0.06, 0.3] : [0.05, 0.2, 0.33]).map((u) => ({ u, dir: 1 })),
      ...(small ? [0.7, 0.91] : [0.64, 0.74, 0.84, 0.93]).map((u) => ({ u, dir: -1 })),
    ];
    guns.forEach(({ u, dir }, n) => {
      const x = COLS * u;
      const y = Math.min(ROWS - 2, groundY(x) + 4.5);
      const crew = dir > 0 ? brit : fr;
      const shots =
        dir > 0 ? [4.6, 8.4, 12.2, 27, 48.5] : [2.6, 5.2, 8, 10.8, 14, 24.5, 45.5];
      const ages = shots.map((s) => t - s - n * 0.37);
      const recent = ages.filter((a) => a >= 0 && a < 0.9)[0];
      const kick = recent === undefined ? 0 : Math.round(1.5 * (1 - recent / 0.9));
      const gone = dir < 0 ? leave : 0;

      add(y, () => {
        putSprite(CANNON_SPRITE, x - dir * kick, y, dir > 0);
        putSprite(crew.march[gone ? step(n) : 1], x - dir * 4 + gone, y, dir > 0 || gone > 0);
      });

      ages.forEach((age, k) => {
        const mx = Math.round(x + dir * 3);
        over.push(() => drawFlash(mx, y - 2, age, dir, true));
        over.push(() => drawPuff(mx + dir * 2, y - 2, age, 3.6, n * 13 + k));

        // 砲弾の放物線と谷の泥しぶき
        const f = age / 0.9;
        const tx = COLS * (0.5 + (rnd(n + k * 3) - 0.5) * 0.12);
        if (f > 0 && f < 1) {
          over.push(() =>
            putChar(
              mix(mx, tx, f),
              mix(y - 2, groundY(tx) + 2, f) - Math.sin(f * Math.PI) * 8,
              'o',
              '#d6dde8'
            )
          );
        }
        const s = (age - 0.9) / 0.7;
        if (s > 0 && s < 1) {
          over.push(() => {
            const by = groundY(tx) + 2;
            const spread = Math.round(s * 3);
            putChar(tx - spread, by - 1, '\\', '#9c7a52');
            putChar(tx, by - 2, '|', '#b89062');
            putChar(tx + spread, by - 1, '/', '#9c7a52');
            putChar(tx - spread - 1, by, ',', '#7a5c3c');
            putChar(tx + spread + 1, by, '.', '#7a5c3c');
          });
        }
      });
    });

    // 指揮官: 51秒でウェリントンが帽子を振って総前進の合図
    const wx = COLS * (small ? 0.08 : 0.055) + advance * 0.8;
    const wave = t > 49.5 && t < 54 && Math.floor(t * 4) % 2 === 0;
    add(groundY(wx) + 1.5, () =>
      putSprite(wave ? WELLINGTON_HAT_SPRITE : WELLINGTON_SPRITE, wx, groundY(wx) + 1.5, true)
    );
    const nx = COLS * 0.96 + leave;
    add(groundY(nx) + 1, () => putSprite(NAPOLEON_SPRITE, nx, groundY(nx) + 1, t > 50.5));

    queue.sort((a, b) => a.y - b.y).forEach((q) => q.draw());
    over.forEach((d) => d());

    // 手前のライ麦（風に揺れる穂）
    const { light } = skyAt(t);
    const ryeCol = light > 0.9 ? '#e6c566' : '#c39a4a';
    for (let x = 0; x < COLS; x += 2) {
      const sway = Math.sin(t * 1.6 + x / 5);
      const ch = sway > 0.35 ? '/' : sway < -0.35 ? '\\' : '|';
      putChar(x, ROWS - 1, ch, '#8d7030');
      if (rnd(x + 500) > 0.35) {
        putChar(x, ROWS - 2, ch, ryeCol);
      }
    }

    // 夕闇: ディザで夜空色(#0a1230)へ溶かし、ループの継ぎ目を隠す
    const dark = Math.max(ramp(t, 55, 63.6), 1 - ramp(t, 0, 2.2));
    if (dark > 0) {
      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          if (bayer(x, y) < dark) {
            chars[y * COLS + x] = ' ';
          }
        }
      }
    }

    // --- Canvas 2D へ一括レンダリング ---
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = NIGHT;
    ctx.fillRect(0, 0, cssW, cssH);

    ctx.font = `500 ${fontSize}px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';

    const offsetX = Math.max(0, (cssW - COLS * cellW) * 0.5);
    let lastCol = '';
    for (let y = 0; y < ROWS; y++) {
      const py = y * cellH;
      const rowOffset = y * COLS;
      for (let x = 0; x < COLS; x++) {
        const idx = rowOffset + x;
        const ch = chars[idx];
        if (!ch || ch === ' ') continue;
        const col = colors[idx];
        if (col !== lastCol) {
          ctx.fillStyle = col;
          lastCol = col;
        }
        ctx.fillText(ch, offsetX + x * cellW, py);
      }
    }
  }

  function resize() {
    cssW = Math.max(300, canvas.clientWidth);
    if (cssW < 640) {
      cellH = 7;
      cellW = 4.6;
      fontSize = 7.5;
    } else if (cssW < 1800) {
      cellH = 10;
      cellW = 6.2;
      fontSize = 10;
    } else {
      cellH = 13;
      cellW = 8.0;
      fontSize = 13;
    }

    COLS = Math.max(64, Math.floor(cssW / cellW));
    cssH = ROWS * cellH;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    canvas.style.height = `${cssH}px`;

    chars = new Array(COLS * ROWS);
    colors = new Array(COLS * ROWS);
  }

  resize();
  return { render, resize };
}
