/**
 * フッターのピクセルアニメーション「ワーテルローの戦い」。
 * 西側から見た構図: 左(北)=連合軍、右(南)=フランス軍、奥(東)からプロイセン軍。
 * 倒れる兵は描かない。描画はすべて時刻 t(秒) の純関数なので、任意の時点を再現できる。
 */
export const LOOP = 64;
const H = 120;
const HORIZON = 66;
const NIGHT = '#0a1230'; // フッター背景と同色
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
const MARCH = ['.....m....', '..kk.m....', '..kk.m....', '..ff.m....', '.cwwcm....', '.ccccm....', '.cccf.....'];
const AIM = ['..........', '..kk......', '..kk......', '..ff......', '.cwcmmmmMM', '.ccff.....', '.ccc......'];
const RIDER = [
    '........p.......',
    '.......kkp......',
    '.......kf.......',
    '......sss....w..',
    '.....csssc..w...',
    '......cscccw....',
    '......tt....hh..',
    '..h...tt...hhhh.',
];
const GALLOP = [
    ['.hhhhhtthhhhh.h.', 'h.hhhhkkhhhh....', '..hhhhhhhhhh....', '.hh.......hhh...', 'hh..........hh..', 'k............k..'],
    ['.hhhhhtthhhhh.h.', 'h.hhhhkkhhhh....', '..hhhhhhhhhh....', '...hhh...hhh....', '....hh..hh......', '.....k..k.......'],
];
const STAND = ['.hhhhhtthhhhh.h.', 'h.hhhhkkhhhh....', 'h.hhhhhhhhhh....', '..hh.....hh.....', '..h.h....h.h....', '..k.k....k.k....'];
// 二角帽: ナポレオンは横向き(側面からは高く)、ウェリントンは前後向き(側面からは長く)
const NAPOLEON = ['................', '.......kk.......', '......kkkk......', '.......ff.......', '......ccc.......', '.....cccccf.....', '......cc....hh..', '..h...tt...hhhh.'];
const WELLINGTON = ['................', '.......k........', '.....kkkkk......', '.......ff.......', '......ccc.......', '.....cccccf.....', '......cc....hh..', '..h...tt...hhhh.'];
const HAT_OFF = ['...........kkk..', '..........kkkkk.', '.......kk..c....', '.......ff.c.....', '......cccc......', '.....cccc.......', '......cc....hh..', '..h...tt...hhhh.'];
const CANNON = ['.......bbbbb', '..oo.bbbbbb.', '.oaaobb.....', 'oaooao......', 'oaooao......', 'ooaao.......', 'o.oo........'];
const BRITISH = { k: '#1b1b28', f: '#e6b48c', c: '#c8313a', w: '#f3ead8', t: '#8d93a1', m: '#4b3324', M: '#dfe6ee' };
const FRENCH = { k: '#171a2b', f: '#e6b48c', c: '#2b4fb5', w: '#f3ead8', t: '#e9e4d6', m: '#4b3324', M: '#dfe6ee' };
const HORSES = ['#5b3722', '#3b2519', '#77492b'];
function sprite(rows, pal) {
    const w = Math.max(...rows.map((r) => r.length));
    const make = (flip) => {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = rows.length;
        const g = c.getContext('2d');
        rows.forEach((row, y) => [...row].forEach((ch, x) => {
            if (!pal[ch])
                return;
            g.fillStyle = pal[ch];
            g.fillRect(flip ? w - 1 - x : x, y, 1, 1);
        }));
        return c;
    };
    return { r: make(false), l: make(true), w, h: rows.length };
}
const foot = (pal) => ({
    march: LEGS.map((l) => sprite([...MARCH, ...l], pal)),
    aim: sprite([...AIM, ...LEGS[0]], pal),
});
// ---------- timeline ----------
/** [t, 中空, 地平線, 地面の明るさ] */
const SKY = [
    [0, '#1f3a6e', '#8fa3b8', 0.72],
    [8, '#2f62b0', '#c9dbe6', 1],
    [32, '#2c62bd', '#dbe6e2', 1],
    [43, '#3c5aa6', '#f3cf8e', 0.95],
    [51, '#5b3f7c', '#f58a4b', 0.82],
    [58, '#33285e', '#b8465a', 0.6],
    [64, '#141a42', '#2b2a5c', 0.42],
];
const CLOCK = [[0, 690], [14, 810], [28, 960], [45, 1170], [64, 1260]];
export function clockAt(t) {
    t %= LOOP;
    const i = Math.max(0, CLOCK.findIndex(([k], n) => t >= k && t < (CLOCK[n + 1]?.[0] ?? Infinity)));
    const [a, b] = [CLOCK[i], CLOCK[i + 1] ?? CLOCK[i]];
    const m = Math.floor(mix(a[1], b[1], ramp(t, a[0], b[0])) / 10) * 10;
    return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
}
function skyAt(t) {
    let i = 0;
    while (i < SKY.length - 2 && t >= SKY[i + 1][0])
        i++;
    const [a, b] = [SKY[i], SKY[i + 1]];
    const p = ramp(t, a[0], b[0]);
    const lerp = (x, y) => rgb(x).map((v, n) => mix(v, rgb(y)[n], p));
    return { mid: lerp(a[1], b[1]), low: lerp(a[2], b[2]), light: mix(a[3], b[3], p) };
}
// ---------- scene ----------
export function createScene(canvas) {
    const g = canvas.getContext('2d');
    const brit = foot(BRITISH);
    const fr = foot(FRENCH);
    const cuirassier = HORSES.map((h) => GALLOP.map((l) => sprite([...RIDER, ...l], { p: '#d8453e', k: '#c9a24a', f: '#e6b48c', s: '#d3dce6', c: '#2b4fb5', w: '#ffffff', t: '#efe8d8', h })));
    const napoleon = sprite([...NAPOLEON, ...STAND], { k: '#15161f', f: '#e6b48c', c: '#8b8f98', t: '#efe8d8', h: '#e4e2dc' });
    const wellPal = { k: '#15161f', f: '#e6b48c', c: '#26335f', t: '#efe8d8', h: '#7d4522' };
    const wellington = sprite([...WELLINGTON, ...STAND], wellPal);
    const wellingtonHat = sprite([...HAT_OFF, ...STAND], wellPal);
    const cannon = sprite(CANNON, { b: '#c08a3e', o: '#4a3020', a: '#80573a' });
    let W = 0;
    let backdrop = document.createElement('canvas');
    let backdropKey = '';
    const groundY = (x) => {
        const u = x / W;
        return Math.round(97 - 11 * (1 - ease(u, 0.2, 0.46)) - 7 * ease(u, 0.56, 0.86) + Math.sin(u * 23) * 0.8);
    };
    const farY = (x) => Math.round(HORIZON + 4 + Math.sin(x / 37) * 2.2 + Math.sin(x / 91 + 2) * 3);
    const px = (x, y, w, h, c) => {
        g.fillStyle = c;
        g.fillRect(Math.round(x), Math.round(y), w, h);
    };
    /** 足元 (x, y) を基準に描く */
    const put = (s, x, y, right) => g.drawImage(right ? s.r : s.l, Math.round(x - s.w / 2), Math.round(y - s.h));
    /** 空・遠景・地面。変化がゆっくりなので 0.5 秒単位で使い回す */
    function drawBackdrop(t) {
        const key = `${W}:${Math.floor(t * 2)}`;
        if (key === backdropKey)
            return;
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
        const HILL = [lit('#6f8a7c'), lit('#617d6c')];
        const FIELD = ['#8fa552', '#a8ac58', '#7c9a4c', '#c2b062'].map(lit);
        const GRASS = ['#6d8f41', '#5f8139', '#7d9c48'].map(lit);
        const MUD = lit('#8a6b47');
        const RYE = [lit('#d0ae55'), lit('#a98739')];
        for (let x = 0; x < W; x++) {
            const fy = farY(x);
            const gy = groundY(x) - 13;
            for (let y = 0; y < H; y++) {
                const d = bayer(x, y);
                let c;
                if (y < fy) {
                    const v = clamp(y / HORIZON) * BANDS;
                    const i = Math.floor(v);
                    c = bands[Math.min(BANDS, i + (v - i > d ? 1 : 0))];
                }
                else if (y < fy + 5) {
                    c = HILL[d < (y - fy) / 5 ? 1 : 0];
                }
                else if (y < gy) {
                    c = FIELD[Math.floor((x + (y - HORIZON) * 3) / 46 + Math.floor((y - fy) / 6) * 1.7) & 3];
                    if (d < 0.1)
                        c = FIELD[2];
                }
                else {
                    const n = rnd(x * 3.1 + y * 57.3);
                    c = GRASS[n < 0.08 ? 2 : (y - gy) / 26 > d ? 1 : 0];
                    // 前夜の雨でぬかるんだ谷
                    const u = x / W;
                    if (Math.abs(u - 0.5) < 0.13 && Math.sin(x / 9 + y * 1.3) + Math.sin(y * 2.1) > 1.05)
                        c = MUD;
                    if (y > 112 - rnd(x) * 6)
                        c = RYE[(x + y) % 3 === 0 ? 1 : 0];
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
        const p = ramp(t, 4, 57);
        const x = W * mix(0.4, 0.09, p);
        const y = 28 + 48 * p * p;
        const r = 5;
        for (let j = -r; j <= r; j++)
            for (let i = -r; i <= r; i++) {
                const X = Math.round(x) + i;
                const Y = Math.round(y) + j;
                if (i * i + j * j <= r * r + 2 && Y < farY(X))
                    px(X, Y, 1, 1, p > 0.72 ? '#ffc46b' : '#fff3cf');
            }
    }
    function clouds(t) {
        const col = t > 44 ? '#d98a7c' : '#dfe8ee';
        for (let i = 0; i < 5; i++) {
            const len = 22 + rnd(i) * 26;
            const x = ((rnd(i + 9) * W * 1.3 + t * (0.8 + rnd(i + 3))) % (W * 1.3)) - len;
            const y = 26 + rnd(i + 20) * 24;
            for (let r = 0; r < 4; r++)
                for (let k = 0; k < len; k++) {
                    const edge = Math.sin((k / len) * Math.PI) * (r + 1.4) * 0.42;
                    if (edge > bayer(Math.round(x) + k, Math.round(y) + r) && t < 57)
                        px(x + k, y + r, 1, 1, col);
                }
        }
    }
    function tree(x, y, r, dark, light) {
        px(x - 1, y - r, 2, r, '#4b3324');
        for (let j = -r; j <= r; j++)
            for (let i = -r; i <= r; i++)
                if (i * i + j * j <= r * r - rnd(i * 7 + j * 13 + x) * r * 1.6)
                    px(x + i, y - r * 1.8 + j, 1, 1, i + j < -r * 0.3 ? light : dark);
    }
    function windmill(x, t) {
        const y = farY(x) + 1;
        for (let j = 0; j < 12; j++)
            px(x - 2 - (j >> 2), y - 12 + j, 4 + (j >> 2) * 2, 1, '#cfc7b4');
        px(x - 2, y - 14, 4, 2, '#6b4a3a');
        for (let k = 0; k < 4; k++) {
            const a = t * 0.9 + (k * Math.PI) / 2;
            for (let r = 1; r < 10; r++)
                px(x + Math.cos(a) * r, y - 12 + Math.sin(a) * r, 1, 1, r > 3 ? '#f4efe2' : '#5a4030');
        }
    }
    /** ラ・エ・サント農場 */
    function farm(x, y) {
        px(x - 17, y - 9, 24, 9, '#e8dfc9');
        px(x + 7, y - 12, 12, 12, '#d8ccb2');
        for (let i = 0; i < 6; i++) {
            px(x - 18 + i, y - 10 - i, 26 - i * 2, 1, i % 2 ? '#8f4a3c' : '#a35645');
            px(x + 6 + i, y - 13 - i, 14 - i * 2, 1, i % 2 ? '#4c5670' : '#5a6580');
        }
        px(x - 13, y - 6, 2, 3, '#4b3a34');
        px(x - 7, y - 6, 2, 3, '#4b3a34');
        px(x, y - 6, 4, 6, '#6a4630');
        px(x + 12, y - 8, 2, 3, '#4b3a34');
        px(x - 27, y - 4, 10, 4, '#d8ccb2');
        px(x + 19, y - 4, 9, 4, '#d8ccb2');
    }
    function flag(x, y, kind, t) {
        px(x, y - 20, 1, 20, '#5a4030');
        if (kind === 'fr')
            px(x - 1, y - 21, 3, 1, '#f0c14e');
        for (let i = 0; i < 9; i++) {
            const dy = Math.round(Math.sin(t * 6 - i * 0.8) * (i / 7));
            for (let j = 0; j < 6; j++) {
                let c = i < 3 ? '#2b4fb5' : i < 6 ? '#f6f1e6' : '#d23b3f';
                if (kind === 'uk')
                    c = j === 2 || j === 3 || i === 4 ? '#d23b3f' : i === 3 || i === 5 || i % 4 === j % 5 ? '#f6f1e6' : '#27408f';
                if (kind === 'pr')
                    c = (i > 2 && i < 6 && j > 0 && j < 5) || j === 5 ? '#1b1b28' : '#f6f1e6';
                px(x + 1 + i, y - 20 + j + dy, 1, 1, c);
            }
        }
    }
    function puff(x, y, age, size, seed) {
        const LIFE = 3.6;
        if (age < 0 || age > LIFE)
            return;
        const p = age / LIFE;
        const fade = 1 - p;
        for (let k = 0; k < 4; k++) {
            const r = size * (0.45 + p * 0.9) * (0.6 + rnd(seed + k) * 0.5);
            const cx = Math.round(x + (rnd(seed + k * 3) - 0.5) * size * (0.8 + p * 2) + p * 9);
            const cy = Math.round(y - p * size * 1.5 + (rnd(seed + k * 5) - 0.5) * size * 0.7);
            const R = Math.ceil(r);
            for (let j = -R; j <= R; j++)
                for (let i = -R; i <= R; i++)
                    if (i * i + j * j <= r * r && fade * 1.25 > bayer(cx + i, cy + j))
                        px(cx + i, cy + j, 1, 1, i + j < 0 ? '#f4f1ea' : '#cbccd0');
        }
    }
    const flash = (x, y, age, dir, big) => {
        if (age < 0 || age > 0.17)
            return;
        const n = big ? 5 : 2;
        px(dir > 0 ? x : x - n, y - 1, n, big ? 3 : 1, '#ffd45e');
        px(dir > 0 ? x : x - n + 1, y, n - 1, 1, '#ffffff');
    };
    function render(time) {
        const t = ((time % LOOP) + LOOP) % LOOP;
        const small = W < 400;
        const step = (seed) => Math.floor(t * 5 + seed) & 1;
        drawBackdrop(t);
        g.drawImage(backdrop, 0, 0);
        sun(t);
        clouds(t);
        // --- 遠景 ---
        windmill(W * 0.185, t);
        for (let i = 0; i < 16; i++) {
            const x = W * (0.7 + 0.3 * rnd(i + 40));
            tree(x, farY(x) + 3, 3, '#3f6146', '#567a55');
        }
        for (let b = 0; b < 6; b++) {
            const allied = b < 3;
            const away = allied ? 0 : ease(t, 50, 62) * W * 0.4;
            const bx = W * (allied ? 0.24 + b * 0.09 : 0.6 + (b - 3) * 0.1) + away;
            for (let i = 0; i < 14; i++) {
                const x = bx + (i % 7) * 2;
                px(x, farY(x) + 8 + (i > 6 ? 2 : 0), 1, 2, allied ? '#b8373d' : '#2b4fb5');
            }
            for (let s = 0; s < 4; s++)
                puff(bx + 6, farY(bx) + 7, t - (6 + b * 1.3 + s * 11), 3, b * 9 + s);
        }
        // プロイセン軍: 奥の森から街道を下りてくる
        if (t > 42) {
            for (let i = 0; i < 44; i++) {
                const p = (t - 42) / 17 - i * 0.0125;
                if (p <= 0)
                    continue;
                const q = Math.min(p, 0.95 - i * 0.012);
                const x = W * (0.9 - q * 0.36) + (i % 2) * 2;
                const y = farY(x) + 3 + q * 9 + (i % 2) * 2;
                const bob = p < 0.95 - i * 0.012 ? step(i) : 0;
                px(x, y - 5 - bob, 2, 1, '#14141d');
                px(x, y - 4 - bob, 2, 1, '#e6b48c');
                px(x, y - 3 - bob, 2, 2, '#22305c');
                px(x + (bob ? 0 : 1), y - 1, 1, 1, '#6c7079');
                if (i % 12 === 0)
                    flag(x, y + 2, 'pr', t + i);
            }
            for (let s = 0; s < 7; s++)
                puff(W * (0.58 + rnd(s) * 0.14), farY(W * 0.6) + 8, t - (52 + s * 1.1), 4, s + 70);
        }
        // --- 中景以降は足元の y でソート ---
        const queue = [];
        const add = (y, draw) => queue.push({ y, draw });
        const over = [];
        const fx = W * 0.52;
        add(groundY(fx) - 11, () => farm(fx, groundY(fx) - 11));
        const ex = W * 0.045;
        add(groundY(ex) - 9, () => tree(ex, groundY(ex) - 9, 8, '#35603a', '#4f8247'));
        // 連合軍: 横隊 → 方陣 → 横隊で前進
        const squares = small ? 2 : 3;
        const files = small ? 4 : 6;
        const form = ease(t, 24, 27.5) * (1 - ease(t, 45, 48));
        const advance = ease(t, 51.5, 63) * W * 0.3;
        const alliedMoving = (t > 24 && t < 27.5) || (t > 45 && t < 48) || t > 51.5;
        for (let b = 0; b < squares; b++) {
            const cx = W * (small ? 0.16 + b * 0.24 : 0.12 + b * 0.115) + advance;
            const n = files * 2 + 4;
            const volleys = [13.2 + b * 0.5, 16 + b * 0.5, 30.4 + b * 0.5, 33.4 + b * 0.6, 36.6 + b * 0.5, 40 + b * 0.4];
            for (let i = 0; i < n; i++) {
                const half = n / 2;
                const lx = ((i % half) - (half - 1) / 2) * 5;
                const ly = i < half ? -3 : 2;
                let sx, sy, right;
                if (i < files)
                    [sx, sy, right] = [(i - (files - 1) / 2) * 5, -7, i >= files / 2];
                else if (i < files * 2)
                    [sx, sy, right] = [(i - files - (files - 1) / 2) * 5, 6, i - files >= files / 2];
                else {
                    const k = i - files * 2;
                    [sx, sy, right] = [(k < 2 ? -1 : 1) * (files / 2) * 5, k % 2 ? -3 : 2, k >= 2];
                }
                const x = cx + mix(lx, sx, form);
                const y = groundY(x) + mix(ly, sy, form);
                const faceR = form > 0.5 ? right : true;
                const aiming = !alliedMoving && ((t > 12 && t < 19.5) || (t > 28 && t < 43.5));
                const s = alliedMoving ? brit.march[step(i)] : aiming ? brit.aim : brit.march[1];
                add(y, () => put(s, x, y, faceR));
                if (aiming)
                    volleys.forEach((v, k) => {
                        const age = t - v - rnd(i + k * 5) * 0.35;
                        const dir = faceR ? 1 : -1;
                        const mx = Math.round(x + dir * 5);
                        over.push(() => flash(mx, y - 6, age, dir, false));
                        if (i % 2 === 0)
                            over.push(() => puff(mx + dir * 3, y - 6, age, 3, i + k * 31 + b * 7));
                    });
            }
            add(groundY(cx) - 1, () => flag(cx, groundY(cx) - 1, 'uk', t + b));
        }
        // フランス軍歩兵: 縦隊で前進 → 射撃 → 後退 → 夕刻に撤収
        const cols = small ? 2 : 3;
        const forward = ease(t, 5, 13.5) - ease(t, 19.5, 26);
        const leave = ease(t, 50.5, 62) * W * 0.55;
        const frMoving = (t > 5 && t < 13.5) || (t > 19.5 && t < 26) || t > 50.5;
        const back = t > 19.5 && t < 26 ? true : t > 50.5;
        for (let c = 0; c < cols; c++) {
            const cx = W * ((small ? 0.74 : 0.68) + c * (small ? 0.18 : 0.115)) - forward * W * 0.2 + leave;
            for (let i = 0; i < 15; i++) {
                const x = cx + ((i % 5) - 2) * 5.5 + (Math.floor(i / 5) - 1) * 2;
                const y = groundY(x) + (Math.floor(i / 5) - 1) * 5 - 1;
                const lead = c === 0 && i % 5 < 2 && t > 13.5 && t < 19.5;
                const s = frMoving ? fr.march[step(i + c)] : lead ? fr.aim : fr.march[1];
                add(y, () => put(s, x, y, back));
                if (lead)
                    [14.4, 17].forEach((v, k) => {
                        const age = t - v - rnd(i + k) * 0.4;
                        over.push(() => flash(Math.round(x - 5), y - 6, age, -1, false));
                        over.push(() => puff(x - 8, y - 6, age, 3, i + k * 17));
                    });
            }
            add(groundY(cx) - 1, () => flag(cx + 4, groundY(cx) - 1, 'fr', t + c * 2));
        }
        // 胸甲騎兵: 方陣の手前を駆け抜け、折り返して奥を戻る
        const riders = small ? 8 : 18;
        for (let i = 0; i < riders; i++) {
            const wave = i % 2;
            const start = 27.5 + wave * 5 + rnd(i + 2) * 2.2;
            const p = (t - start) / 10.5;
            if (p <= 0 || p >= 1)
                continue;
            const reach = W * (0.02 + rnd(i + 5) * 0.05);
            const goLeft = p < 0.5;
            const q = goLeft ? p * 2 : 2 - p * 2;
            const x = mix(W * 1.08, reach, q);
            const lane = 10 + Math.floor(rnd(i + 11) * 3) * 2;
            const y = groundY(x) + mix(lane, -lane, ease(p, 0.44, 0.56)) - (step(i) ? 1 : 0);
            const s = cuirassier[i % 3][Math.floor(t * 8 + i) & 1];
            add(y, () => put(s, x, y, !goLeft));
            // 泥はね
            const d = goLeft ? 1 : -1;
            if (Math.floor(t * 8 + i) & 1)
                add(y, () => {
                    px(x + d * 8, y - 1, 1, 1, '#8a6b47');
                    px(x + d * 10, y - 3, 1, 1, '#8a6b47');
                });
        }
        // 砲兵
        const guns = [
            ...(small ? [0.05, 0.3] : [0.045, 0.2, 0.33]).map((u) => ({ u, dir: 1 })),
            ...(small ? [0.7, 0.92] : [0.64, 0.74, 0.84, 0.94]).map((u) => ({ u, dir: -1 })),
        ];
        guns.forEach(({ u, dir }, n) => {
            const x = W * u;
            const y = groundY(x) + 15;
            const crew = dir > 0 ? brit : fr;
            const shots = dir > 0 ? [4.6, 8.4, 12.2, 27, 48.5] : [2.6, 5.2, 8, 10.8, 14, 24.5, 45.5];
            const ages = shots.map((s) => t - s - n * 0.37);
            const recent = ages.filter((a) => a >= 0 && a < 0.9)[0];
            const kick = recent === undefined ? 0 : Math.round(3 * (1 - recent / 0.9));
            const gone = dir < 0 ? leave : 0;
            add(y, () => {
                put(cannon, x - dir * kick, y, dir > 0);
                put(crew.march[gone ? step(n) : 1], x - dir * 10 + gone, y + 1, dir > 0 || gone > 0);
                put(crew.march[gone ? step(n + 1) : 1], x - dir * 15 + gone, y - 2, dir > 0 || gone > 0);
            });
            ages.forEach((age, k) => {
                const mx = Math.round(x + dir * 7);
                over.push(() => flash(mx, y - 7, age, dir, true));
                over.push(() => puff(mx + dir * 5, y - 7, age, 6, n * 13 + k));
                // 砲弾は谷の泥に落ちて土を跳ね上げるだけ
                const f = age / 0.9;
                const tx = W * (0.5 + (rnd(n + k * 3) - 0.5) * 0.12);
                if (f > 0 && f < 1)
                    over.push(() => px(mix(mx, tx, f), mix(y - 7, groundY(tx) + 8, f) - Math.sin(f * Math.PI) * 26, 2, 2, '#15161f'));
                const s = (age - 0.9) / 0.7;
                if (s > 0 && s < 1)
                    over.push(() => {
                        for (let i = 0; i < 9; i++)
                            px(tx + (i - 4) * s * 2.4, groundY(tx) + 8 - Math.sin(s * Math.PI) * (4 + rnd(i) * 9), 1, 1, i % 2 ? '#8a6b47' : '#5f4830');
                    });
            });
        });
        // 指揮官。51秒でウェリントンが帽子を振って総前進の合図
        const wx = W * (small ? 0.07 : 0.055) + advance * 0.8;
        const wave = t > 49.5 && t < 54 && Math.floor(t * 4) % 2 === 0;
        add(groundY(wx) + 4, () => put(wave ? wellingtonHat : wellington, wx, groundY(wx) + 4, true));
        const nx = W * 0.965 + leave;
        add(groundY(nx) + 3, () => put(napoleon, nx, groundY(nx) + 3, t > 50.5));
        queue.sort((a, b) => a.y - b.y).forEach((q) => q.draw());
        over.forEach((d) => d());
        // 手前のライ麦
        const { light } = skyAt(t);
        for (let x = 0; x < W; x += 2) {
            const h = 3 + Math.floor(rnd(x + 500) * 5);
            const sway = Math.round(Math.sin(t * 1.6 + x / 14));
            px(x, H - h, 1, h, '#8d7030');
            px(x + sway, H - h - 2, 1, 2, light > 0.9 ? '#e6c566' : '#c39a4a');
        }
        // 夕闇: 地上もディザで暗くし、ループの継ぎ目を夜に隠す
        const dark = Math.max(ramp(t, 55, 63.6), 1 - ramp(t, 0, 2.2));
        if (dark > 0) {
            g.fillStyle = NIGHT;
            for (let y = 0; y < H; y++)
                for (let x = 0; x < W; x++)
                    if (bayer(x, y) < dark)
                        g.fillRect(x, y, 1, 1);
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
