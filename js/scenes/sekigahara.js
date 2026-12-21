/**
 * フッターのピクセルアニメーション「関ヶ原の戦い」(慶長5年9月15日 / 1600.10.21)。
 * 構図: 左(西・笹尾山)=石田三成・西軍、右(東・陣場野)=徳川家康・東軍、奥中央(松尾山)=小早川秀秋隊。
 * 倒れる兵は描かない。描画はすべて時刻 t(秒) の純関数なので、任意の時点を再現できる。
 * 背景上端色 NIGHT (#0a1230) をフッター背景と同色にして継ぎ目なくつなぐ。
 */
export const LOOP = 64;
const H = 120;
const HORIZON = 66;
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

// ---------- sprites (右向き) ----------
const LEGS = [
  ['..tt......', '.t..t.....', '.k..k.....'],
  ['..tt......', '..tt......', '..kk......'],
];

// 足軽・槍兵（陣笠 + 胴丸 + 長槍）
const YARI_MARCH = [
  '......M...',
  '.....m....',
  '..gg.m....',
  '.ggggm....',
  '..ff.m....',
  '.ccccm....',
  '.caacm....',
  '.cccf.....',
];
const YARI_BRACE = [
  '..........',
  '..........',
  '..gg......',
  '.gggg.....',
  '..ff......',
  '.ccccmmmmM',
  '.caaf.....',
  '.cccc.....',
];

// 足軽・鉄砲隊（陣笠 + 火縄銃）
const TEPPO_AIM = [
  '..........',
  '..........',
  '..gg......',
  '.gggg.....',
  '..ff......',
  '.ccccmmmM.',
  '.caaf.....',
  '.cccc.....',
];

// 騎馬武者（兜 + 鍬形 + 指物 + 馬）
const SAMURAI_RIDER = [
  '....s...q.q.....',
  '....s...kkk.....',
  '....s...kfk.....',
  '....s..ccccc....',
  '....p..caaac.M..',
  '....p...cccm....',
  '.......tt...hh..',
  '..h....tt..hhhh.',
];
const GALLOP = [
  ['.hhhhhtthhhhh.h.', 'h.hhhhkkhhhh....', '..hhhhhhhhhh....', '.hh.......hhh...', 'hh..........hh..', 'k............k..'],
  ['.hhhhhtthhhhh.h.', 'h.hhhhkkhhhh....', '..hhhhhhhhhh....', '...hhh...hhh....', '....hh..hh......', '.....k..k.......'],
];
const STAND = [
  '.hhhhhtthhhhh.h.',
  'h.hhhhkkhhhh....',
  'h.hhhhhhhhhh....',
  '..hh.....hh.....',
  '..h.h....h.h....',
  '..k.k....k.k....',
];

// 徳川家康（歯朶具足・金前立 + 軍配）
const IEYASU_HOLD = [
  '........q.q.....',
  '.......kkkk.....',
  '........ff......',
  '.......cccc.....',
  '......ccaacc....',
  '.......cc..g....',
  '.......tt...hh..',
  '..h....tt..hhhh.',
];
const IEYASU_RAISE = [
  '........q.q.gg..',
  '.......kkkk.gg..',
  '........ff..c...',
  '.......ccccc....',
  '......ccaac.....',
  '.......ccc......',
  '.......tt...hh..',
  '..h....tt..hhhh.',
];

// 石田三成（乱髪兜・陣羽織）
const MITSUNARI = [
  '.......qkkq.....',
  '.......kkkk.....',
  '........ff......',
  '......wwccw.....',
  '......wcccf.....',
  '.......ccc......',
  '.......tt...hh..',
  '..h....tt..hhhh.',
];

const WEST_PAL = { g: '#262b40', k: '#181b2a', f: '#e8b992', c: '#2e3c6b', a: '#c9d2e6', t: '#3b4259', m: '#5c402c', M: '#dfe6ee' };
const EAST_PAL = { g: '#20222b', k: '#14161e', f: '#e8b992', c: '#2b2d38', a: '#d4a64a', t: '#3e3a36', m: '#5c402c', M: '#dfe6ee' };
const AKA_PAL = { g: '#9c2224', k: '#8f1d22', f: '#e8b992', c: '#c92a2a', a: '#e0b14b', t: '#5c191b', m: '#5c402c', M: '#dfe6ee' };
const HORSES = ['#5b3722', '#3b2519', '#77492b'];

function makeSprite(rows, pal) {
  const w = Math.max(...rows.map((r) => r.length));
  const build = (flip) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = rows.length;
    const ctx = c.getContext('2d');
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const col = pal[row[x]];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(flip ? w - 1 - x : x, y, 1, 1);
      }
    });
    return c;
  };
  return { r: build(false), l: build(true), w, h: rows.length };
}

const makeFoot = (pal) => ({
  march: LEGS.map((l) => makeSprite([...YARI_MARCH, ...l], pal)),
  brace: makeSprite([...YARI_BRACE, ...LEGS[0]], pal),
  aim: makeSprite([...TEPPO_AIM, ...LEGS[0]], pal),
});

// ---------- timeline ----------
// 関ヶ原: 08:00 濃霧開戦 → 10:00 鉄砲戦 → 12:00 問鉄砲 → 13:00 小早川下山 → 14:30 決着・夕暮れへ
const SKY = [
  [0, '#1d2c56', '#8d9cb5', 0.68],
  [10, '#2c5498', '#c6d5e3', 0.94],
  [28, '#2b5eb2', '#d7e2e4', 1.0],
  [42, '#415599', '#eecd92', 0.94],
  [51, '#5e3c70', '#ee854d', 0.80],
  [58, '#302454', '#a8445c', 0.58],
  [64, '#141a42', '#2b2a5c', 0.42],
];
const CLOCK = [
  [0, 480],   // 08:00 開戦
  [14, 570],  // 09:30 霧晴れ・激戦
  [28, 720],  // 12:00 問鉄砲
  [40, 780],  // 13:00 小早川下山
  [52, 840],  // 14:00 東軍総攻撃
  [64, 900],  // 15:00 終結
];

export function clockAt(t) {
  const tt = ((t % LOOP) + LOOP) % LOOP;
  let idx = 0;
  for (let n = 0; n < CLOCK.length - 1; n++) {
    if (tt >= CLOCK[n][0] && tt < CLOCK[n + 1][0]) {
      idx = n;
      break;
    }
  }
  const a = CLOCK[idx];
  const b = CLOCK[idx + 1] || a;
  const m = Math.floor(mix(a[1], b[1], ramp(tt, a[0], b[0])) / 10) * 10;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

function skyAt(t) {
  let i = 0;
  while (i < SKY.length - 2 && t >= SKY[i + 1][0]) i++;
  const a = SKY[i];
  const b = SKY[i + 1];
  const p = ramp(t, a[0], b[0]);
  const lerp = (x, y) => rgb(x).map((v, n) => mix(v, rgb(y)[n], p));
  return { mid: lerp(a[1], b[1]), low: lerp(a[2], b[2]), light: mix(a[3], b[3], p) };
}

// ---------- scene ----------
export function createScene(canvas) {
  const g = canvas.getContext('2d');
  const west = makeFoot(WEST_PAL);
  const east = makeFoot(EAST_PAL);
  const akaFoot = makeFoot(AKA_PAL);

  // 井伊の赤備え騎馬隊
  const redCavalry = HORSES.map((h) =>
    GALLOP.map((l) =>
      makeSprite([...SAMURAI_RIDER, ...l], {
        s: '#c92a2a',
        p: '#6b4c35',
        q: '#f0c44d',
        k: '#a61e22',
        f: '#e8b992',
        c: '#c92a2a',
        a: '#f0c44d',
        M: '#dfe6ee',
        m: '#5c402c',
        t: '#5c191b',
        h,
      })
    )
  );

  const ieyasuPal = { q: '#f2c94c', k: '#1d1f2b', f: '#e8b992', c: '#232635', a: '#d4a64a', g: '#e5b94c', t: '#3b3733', h: '#4a2e1d' };
  const ieyasuHold = makeSprite([...IEYASU_HOLD, ...STAND], ieyasuPal);
  const ieyasuRaise = makeSprite([...IEYASU_RAISE, ...STAND], ieyasuPal);
  const mitsunari = makeSprite([...MITSUNARI, ...STAND], {
    q: '#dfe6ee',
    k: '#1c2038',
    f: '#e8b992',
    w: '#e8e4da',
    c: '#2c3a6e',
    t: '#323852',
    h: '#dad6cd',
  });

  let W = 0;
  const backdrop = document.createElement('canvas');
  let backdropKey = '';

  // 関ヶ原の盆地地形: 左=笹尾山裾野、中央=盆地、右=陣場野の緩斜面
  const groundY = (x) => {
    const u = x / W;
    return Math.round(97 - 12 * (1 - ease(u, 0.14, 0.36)) - 7 * ease(u, 0.64, 0.90) + Math.sin(u * 21) * 0.9);
  };
  // 遠景の山並み: 左に伊吹山・笹尾山、中央奥に松尾山 (u ≈ 0.44)、右に南宮山
  const farY = (x) => {
    const u = x / W;
    const sasao = 11 * Math.exp(-Math.pow((u - 0.10) / 0.14, 2));
    const matsuo = 15 * Math.exp(-Math.pow((u - 0.44) / 0.13, 2));
    const nangu = 10 * Math.exp(-Math.pow((u - 0.86) / 0.16, 2));
    return Math.round(HORIZON + 5 - sasao - matsuo - nangu + Math.sin(x / 29) * 1.4);
  };

  const px = (x, y, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(Math.round(x), Math.round(y), w, h);
  };
  const put = (s, x, y, right) => g.drawImage(right ? s.r : s.l, Math.round(x - s.w / 2), Math.round(y - s.h));

  /** 空・山並み・秋の盆地（0.5秒単位でキャッシュ） */
  function drawBackdrop(t) {
    const key = `${W}:${Math.floor(t * 2)}`;
    if (key === backdropKey) return;
    backdropKey = key;
    backdrop.width = W;
    backdrop.height = H;
    const b = backdrop.getContext('2d');
    const img = b.createImageData(W, H);
    const { mid, low, light } = skyAt(t);
    const top = rgb(NIGHT);
    const BANDS = 9;
    const bands = Array.from({ length: BANDS + 1 }, (_, i) => {
      const p = i / BANDS;
      return top.map((v, n) => (p < 0.5 ? mix(v, mid[n], p * 2) : mix(mid[n], low[n], p * 2 - 1)));
    });
    const lit = (hex) => rgb(hex).map((v, n) => mix(top[n], v, light));
    // 関ヶ原の秋の山肌（深緑・杉林・紅葉の差し色）
    const MTN = [lit('#475c58'), lit('#3b4e4c'), lit('#6f5846')];
    const SLOPE = ['#667848', '#7b8248', '#586c42', '#947849'].map(lit);
    const GRASS = ['#5f783d', '#506934', '#7e8846'].map(lit);
    const ROAD = lit('#8b7a5e');
    const SUSUKI = [lit('#bfa96a'), lit('#9b864c')];

    for (let x = 0; x < W; x++) {
      const fy = farY(x);
      const gy = groundY(x) - 12;
      for (let y = 0; y < H; y++) {
        const d = bayer(x, y);
        let c;
        if (y < fy) {
          const v = clamp(y / HORIZON) * BANDS;
          const i = Math.floor(v);
          c = bands[Math.min(BANDS, i + (v - i > d ? 1 : 0))];
        } else if (y < fy + 10) {
          const maple = rnd(Math.floor(x / 4) * 19.3 + Math.floor(y / 3) * 7.1) > 0.86;
          c = maple ? MTN[2] : MTN[d < (y - fy) / 10 ? 1 : 0];
        } else if (y < gy) {
          const idx = Math.floor((x + (y - HORIZON) * 2.5) / 38 + Math.floor((y - fy) / 5) * 1.6) & 3;
          c = SLOPE[idx];
          if (d < 0.1) c = SLOPE[2];
        } else {
          const n = rnd(x * 3.1 + y * 57.3);
          c = GRASS[n < 0.09 ? 2 : (y - gy) / 26 > d ? 1 : 0];
          // 中山道（盆地を横切る土の街道）
          const roadY = gy + 15 + Math.sin(x / 40) * 1.5;
          if (Math.abs(y - roadY) < 2.2 && d < 0.72) c = ROAD;
          if (y > 112 - rnd(x) * 6) c = SUSUKI[(x + y) % 3 === 0 ? 1 : 0];
        }
        const o = (y * W + x) * 4;
        img.data[o] = c[0];
        img.data[o + 1] = c[1];
        img.data[o + 2] = c[2];
        img.data[o + 3] = 255;
      }
    }
    b.putImageData(img, 0, 0);
  }

  function sun(t) {
    const p = ramp(t, 3, 57);
    const x = W * mix(0.76, 0.22, p);
    const y = 30 + 44 * Math.pow(p - 0.35, 2);
    const r = 5;
    for (let j = -r; j <= r; j++) {
      for (let i = -r; i <= r; i++) {
        const X = Math.round(x) + i;
        const Y = Math.round(y) + j;
        if (i * i + j * j <= r * r + 2 && Y < farY(X)) {
          px(X, Y, 1, 1, p > 0.70 ? '#ffbc66' : '#fff2ce');
        }
      }
    }
  }

  function clouds(t) {
    const col = t > 44 ? '#d98a7c' : '#dfe8ee';
    for (let i = 0; i < 5; i++) {
      const len = 24 + rnd(i) * 26;
      const x = ((rnd(i + 9) * W * 1.3 + t * (0.7 + rnd(i + 3))) % (W * 1.3)) - len;
      const y = 22 + rnd(i + 20) * 20;
      for (let r = 0; r < 4; r++) {
        for (let k = 0; k < len; k++) {
          const edge = Math.sin((k / len) * Math.PI) * (r + 1.4) * 0.42;
          if (edge > bayer(Math.round(x) + k, Math.round(y) + r) && t < 57) {
            px(x + k, y + r, 1, 1, col);
          }
        }
      }
    }
  }

  /** 関ヶ原名物の朝霧（開戦直後 0〜13秒にかけて晴れていく） */
  function morningMist(t) {
    const density = (1 - ease(t, 2, 14)) * 0.58;
    if (density <= 0.01) return;
    for (let y = HORIZON - 8; y < HORIZON + 26; y++) {
      const band = Math.sin(((y - (HORIZON - 8)) / 34) * Math.PI);
      const alpha = density * band;
      if (alpha <= 0.02) continue;
      for (let x = 0; x < W; x++) {
        const drift = Math.sin((x + t * 5) / 24) * 0.12;
        if (alpha + drift > bayer(x, y)) {
          px(x, y, 1, 1, '#dbe3eb');
        }
      }
    }
  }

  /** 杉・紅葉の樹木 */
  function pine(x, y, h, autumn) {
    px(x, y - 3, 1, 3, '#4a3425');
    const dark = autumn ? '#8e3d2e' : '#2e4c3a';
    const mid = autumn ? '#b85a35' : '#3f6448';
    const tip = autumn ? '#d88b3d' : '#537b56';
    for (let j = 0; j < h; j++) {
      const w = 1 + Math.floor((j / h) * 3.2);
      const c = j < h * 0.35 ? tip : j < h * 0.7 ? mid : dark;
      px(x - w, y - h - 2 + j, w * 2 + 1, 1, c);
    }
  }

  /** 笹尾山の馬防柵（西軍の防備） */
  function palisade(x, y, count) {
    for (let i = 0; i < count; i++) {
      const px0 = x + i * 5;
      px(px0, y - 7, 1, 7, '#6d4e34');
      px(px0 + 1, y - 7, 1, 7, '#4f3723');
    }
    px(x - 1, y - 5, count * 5, 1, '#7d5c3f');
    px(x - 1, y - 2, count * 5, 1, '#5a3f28');
  }

  /** 戦国時代の縦長「幟旗（のぼり）」 */
  function nobori(x, y, kind, t) {
    // 竿 + 横乳（ちち）
    px(x, y - 22, 1, 22, '#4a3525');
    px(x + 1, y - 22, 4, 1, '#4a3525');
    for (let j = 0; j < 13; j++) {
      const dx = Math.round(Math.sin(t * 5.2 - j * 0.45) * (j / 12));
      for (let i = 0; i < 4; i++) {
        let c = '#f2ede2';
        if (kind === 'west') {
          // 石田三成「大一大万大吉」風の白地＋紺紋・帯
          c = j === 1 || j === 11 ? '#263973' : (i === 1 || i === 2) && (j === 4 || j === 7 || j === 9) ? '#1c264a' : '#f2ede2';
        } else if (kind === 'east') {
          // 徳川「厭離穢土欣求浄土」風の白地＋黒墨＋金縁
          c = j === 0 || j === 12 ? '#d4a64a' : (i === 1 || i === 2) && j % 3 === 1 ? '#1b1d26' : '#f7f4ec';
        } else if (kind === 'aka') {
          // 井伊の赤備え（朱地＋金紋）
          c = (i === 1 || i === 2) && (j === 5 || j === 6) ? '#f0c44d' : '#c92a2a';
        } else if (kind === 'kobayakawa') {
          // 小早川隊（山吹・白の鎌輪ぬ/違い鎌風）
          c = j < 4 || j > 9 ? '#d9a436' : i === 1 || i === 2 ? '#232635' : '#f4efe2';
        }
        px(x + 1 + i + dx, y - 21 + j, 1, 1, c);
      }
    }
  }

  /** 徳川家康の「金の扇」馬印 */
  function goldenFan(x, y, t) {
    const sway = Math.round(Math.sin(t * 2.2) * 0.6);
    px(x, y - 23, 1, 23, '#3c2a1d');
    // 扇の広がり
    for (let j = 0; j < 7; j++) {
      const half = Math.floor(1 + (6 - j) * 0.75);
      for (let i = -half; i <= half; i++) {
        const isRib = (i + j) % 2 === 0;
        px(x + i + sway, y - 28 + j, 1, 1, isRib ? '#f5cf58' : '#d49d2a');
      }
    }
    // 中央の日の丸
    px(x + sway, y - 25, 1, 2, '#c92a2a');
  }

  /** 鉄砲の硝煙 */
  function puff(x, y, age, size, seed) {
    const LIFE = 3.4;
    if (age < 0 || age > LIFE) return;
    const p = age / LIFE;
    const fade = 1 - p;
    for (let k = 0; k < 4; k++) {
      const r = size * (0.45 + p * 0.9) * (0.6 + rnd(seed + k) * 0.5);
      const cx = Math.round(x + (rnd(seed + k * 3) - 0.5) * size * (0.8 + p * 2) - p * 7);
      const cy = Math.round(y - p * size * 1.5 + (rnd(seed + k * 5) - 0.5) * size * 0.7);
      const R = Math.ceil(r);
      for (let j = -R; j <= R; j++) {
        for (let i = -R; i <= R; i++) {
          if (i * i + j * j <= r * r && fade * 1.25 > bayer(cx + i, cy + j)) {
            px(cx + i, cy + j, 1, 1, i + j < 0 ? '#f4f1ea' : '#cbccd0');
          }
        }
      }
    }
  }

  const flash = (x, y, age, dir) => {
    if (age < 0 || age > 0.16) return;
    px(dir > 0 ? x : x - 3, y - 1, 3, 2, '#ffd45e');
    px(dir > 0 ? x : x - 2, y, 2, 1, '#ffffff');
  };

  function render(time) {
    const t = ((time % LOOP) + LOOP) % LOOP;
    const small = W < 400;
    const step = (seed) => Math.floor(t * 5 + seed) & 1;

    drawBackdrop(t);
    g.drawImage(backdrop, 0, 0);
    sun(t);
    clouds(t);

    // --- 遠景の杉林と紅葉 ---
    for (let i = 0; i < 18; i++) {
      const u = rnd(i + 41);
      const x = W * (0.02 + u * 0.96);
      pine(x, farY(x) + 4, 4 + (i % 3), i % 4 === 0);
    }

    // --- 松尾山の小早川秀秋隊（0〜36秒は山頂で待機、36秒から下山して西軍側面へ） ---
    const matsuoX = W * 0.44;
    const matsuoTopY = farY(matsuoX) + 2;
    const descend = ease(t, 36, 51);
    // 山頂の陣幕（待機中）
    px(matsuoX - 8, matsuoTopY + 1, 16, 2, '#f4efe2');
    px(matsuoX - 8, matsuoTopY + 2, 16, 1, '#262b40');
    nobori(matsuoX - 6, matsuoTopY + 2, 'kobayakawa', t);
    nobori(matsuoX + 5, matsuoTopY + 2, 'kobayakawa', t + 1.4);

    const kobaCount = small ? 16 : 30;
    for (let i = 0; i < kobaCount; i++) {
      const p = clamp((t - 36) / 14 - i * 0.014, 0, 1);
      const waiting = t < 36;
      const x = waiting
        ? matsuoX - 10 + (i % 10) * 2.2
        : matsuoX - p * W * 0.16 + ((i % 3) - 1) * 2.5;
      const y = waiting
        ? matsuoTopY + 4 + Math.floor(i / 10) * 2
        : matsuoTopY + 4 + p * 22 + (i % 2) * 2;
      const bob = !waiting && p < 0.98 ? step(i) : 0;
      px(x, y - 4 - bob, 2, 1, '#232635');
      px(x, y - 3 - bob, 2, 1, '#e8b992');
      px(x, y - 2 - bob, 2, 2, '#c9932c');
      if (!waiting && i % 9 === 0) nobori(x, y + 1, 'kobayakawa', t + i);
    }

    // 問鉄砲（28〜35秒）: 東軍側から松尾山へ威嚇射撃の弾道と煙
    [28.5, 30.2, 32.0, 33.6].forEach((shotT, k) => {
      const age = t - shotT;
      const f = age / 1.1;
      const sx = W * 0.66;
      const sy = groundY(sx) - 4;
      const tx = matsuoX + (k - 1.5) * 6;
      const ty = matsuoTopY + 6;
      if (f > 0 && f < 1) {
        const bx = mix(sx, tx, f);
        const by = mix(sy, ty, f) - Math.sin(f * Math.PI) * 18;
        px(bx, by, 2, 1, '#ffd45e');
      }
      puff(sx - 4, sy - 2, age, 3.5, 90 + k);
      puff(tx, ty, age - 1.05, 4, 110 + k);
    });

    // --- 中景以降は足元の y でソート ---
    const queue = [];
    const add = (y, draw) => queue.push({ y, draw });
    const over = [];

    // 笹尾山の馬防柵（左・西軍本陣前）
    const paliX = W * 0.14;
    add(groundY(paliX) - 6, () => palisade(paliX, groundY(paliX) - 6, small ? 5 : 8));

    // --- 西軍（左・石田三成 / 大谷・宇喜多勢） ---
    // 12〜36秒は前進して応戦、44秒以降は秩序を保って西（左）へ撤収
    const wCols = small ? 2 : 3;
    const wAdv = ease(t, 10, 17) * W * 0.08;
    const wRetreat = ease(t, 45, 61) * W * 0.42;
    const wMoving = (t > 10 && t < 17) || t > 45;
    const wFaceRight = t <= 45;
    for (let c = 0; c < wCols; c++) {
      const cx = W * ((small ? 0.22 : 0.18) + c * (small ? 0.16 : 0.095)) + wAdv - wRetreat;
      const volleys = [14.2 + c * 0.6, 18.0 + c * 0.5, 22.4 + c * 0.5, 26.8 + c * 0.4, 34.5 + c * 0.5];
      for (let i = 0; i < 12; i++) {
        const row = Math.floor(i / 4);
        const col = i % 4;
        const x = cx + (col - 1.5) * 6 + row * 1.5;
        const y = groundY(x) + (row - 1) * 5;
        const isTeppo = c === wCols - 1 && col >= 2;
        const shooting = isTeppo && !wMoving && t > 13.5 && t < 41;
        const s = wMoving
          ? west.march[step(i + c)]
          : shooting
            ? west.aim
            : t > 16 && t < 44
              ? west.brace
              : west.march[1];
        add(y, () => put(s, x, y, wFaceRight));
        if (shooting) {
          volleys.forEach((v, k) => {
            const age = t - v - rnd(i + k * 7) * 0.35;
            over.push(() => flash(Math.round(x + 5), y - 6, age, 1));
            if (i % 2 === 0) over.push(() => puff(x + 8, y - 6, age, 3, i + k * 23 + c * 5));
          });
        }
      }
      add(groundY(cx) - 2, () => nobori(cx - 5, groundY(cx) - 2, 'west', t + c * 1.7));
    }

    // --- 東軍（右・福島・黒田・井伊勢） ---
    // 11〜18秒に前衛展開、42秒から小早川下山に合わせて総前進
    const eCols = small ? 2 : 3;
    const eOpen = ease(t, 11, 18) * W * 0.08;
    const ePush = ease(t, 42, 62) * W * 0.36;
    const eMoving = (t > 11 && t < 18) || t > 42;
    for (let c = 0; c < eCols; c++) {
      const cx = W * ((small ? 0.68 : 0.62) + c * (small ? 0.16 : 0.10)) - eOpen - ePush;
      const unit = c === 0 ? akaFoot : east;
      const flagKind = c === 0 ? 'aka' : 'east';
      const volleys = [15.0 + c * 0.5, 19.2 + c * 0.5, 23.6 + c * 0.6, 28.0 + c * 0.5, 36.2 + c * 0.4];
      for (let i = 0; i < 12; i++) {
        const row = Math.floor(i / 4);
        const col = i % 4;
        const x = cx + (col - 1.5) * 6 - row * 1.5;
        const y = groundY(x) + (row - 1) * 5;
        const isTeppo = c === 0 && col < 2;
        const shooting = isTeppo && !eMoving && t > 14 && t < 41;
        const s = eMoving
          ? unit.march[step(i + c)]
          : shooting
            ? unit.aim
            : t > 17 && t < 42
              ? unit.brace
              : unit.march[1];
        add(y, () => put(s, x, y, false));
        if (shooting) {
          volleys.forEach((v, k) => {
            const age = t - v - rnd(i + k * 5) * 0.35;
            over.push(() => flash(Math.round(x - 5), y - 6, age, -1));
            if (i % 2 === 0) over.push(() => puff(x - 8, y - 6, age, 3, i + k * 19 + c * 11));
          });
        }
      }
      add(groundY(cx) - 2, () => nobori(cx + 5, groundY(cx) - 2, flagKind, t + c * 2.1));
    }

    // --- 井伊の赤備え騎馬突撃（19〜30秒、43〜54秒の2波） ---
    const riders = small ? 6 : 12;
    for (let i = 0; i < riders; i++) {
      const wave = i % 2;
      const start = wave === 0 ? 19.5 + rnd(i + 2) * 2.4 : 43.0 + rnd(i + 5) * 2.8;
      const dur = wave === 0 ? 9.5 : 11.5;
      const p = (t - start) / dur;
      if (p <= 0 || p >= 1) continue;
      const goLeft = wave === 1 ? true : p < 0.55;
      const q = wave === 1 ? p : goLeft ? p / 0.55 : 1 - (p - 0.55) / 0.45;
      const reach = W * (wave === 1 ? -0.06 : 0.28 + rnd(i + 8) * 0.08);
      const x = mix(W * 1.06, reach, q);
      const lane = 8 + (i % 3) * 3;
      const y = groundY(x) + (wave === 0 ? mix(lane, -lane * 0.5, ease(p, 0.48, 0.62)) : lane - 4) - (step(i) ? 1 : 0);
      const s = redCavalry[i % 3][Math.floor(t * 8 + i) & 1];
      add(y, () => put(s, x, y, !goLeft));
      const d = goLeft ? 1 : -1;
      if (Math.floor(t * 8 + i) & 1) {
        add(y, () => {
          px(x + d * 8, y - 1, 1, 1, '#8b7a5e');
          px(x + d * 10, y - 3, 1, 1, '#8b7a5e');
        });
      }
    }

    // --- 両軍総大将 ---
    // 左・笹尾山: 石田三成 + 本陣幟
    const mx = W * (small ? 0.08 : 0.06) - wRetreat * 0.6;
    add(groundY(mx) + 2, () => {
      nobori(mx - 8, groundY(mx) + 1, 'west', t + 0.5);
      put(mitsunari, mx, groundY(mx) + 2, wFaceRight);
    });

    // 右・陣場野: 徳川家康（38〜45秒で軍配を掲げて総前進の合図）+ 金の扇馬印
    const ix = W * (small ? 0.91 : 0.93) - ePush * 0.45;
    const raiseFan = t > 38 && t < 46 && Math.floor(t * 3) % 2 === 0;
    add(groundY(ix) + 3, () => {
      goldenFan(ix + 10, groundY(ix) + 2, t);
      put(raiseFan ? ieyasuRaise : ieyasuHold, ix, groundY(ix) + 3, false);
    });

    queue.sort((a, b) => a.y - b.y).forEach((q) => q.draw());
    over.forEach((fn) => fn());

    // 朝霧のオーバーレイ
    morningMist(t);

    // 手前の秋のススキ
    const { light } = skyAt(t);
    for (let x = 0; x < W; x += 2) {
      const h = 3 + Math.floor(rnd(x + 500) * 6);
      const sway = Math.round(Math.sin(t * 1.8 + x / 13));
      px(x, H - h, 1, h, '#78693c');
      px(x + sway, H - h - 2, 1, 2, light > 0.85 ? '#efe4c4' : '#c8ba96');
    }

    // 夕闇ディザでループの継ぎ目を NIGHT (#0a1230) へ溶かす
    const dark = Math.max(ramp(t, 55, 63.6), 1 - ramp(t, 0, 2.2));
    if (dark > 0) {
      g.fillStyle = NIGHT;
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          if (bayer(x, y) < dark) g.fillRect(x, y, 1, 1);
        }
      }
    }
  }

  function resize() {
    const css = canvas.clientWidth;
    const scale = css < 640 ? 2 : css < 1800 ? 3 : 4;
    W = Math.max(120, Math.ceil(css / scale));
    canvas.width = W;
    canvas.height = H;
    canvas.style.height = `${H * scale}px`;
    backdropKey = '';
  }

  resize();
  return { render, resize };
}

// ---------- mount ----------
