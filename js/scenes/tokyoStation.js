/**
 * フッターのピクセルアニメーション「東京駅とその周辺風景」。
 * 丸の内駅前広場・行幸通り側から東京駅丸の内駅舎（赤レンガ＋南北ドーム）と
 * 背後の八重洲・丸の内・大手町の高層ビル群、高架を走る新幹線・在来線、
 * 広場を行き交う人々と通りのトラック・タクシー・バスを 64 秒（06:00〜21:00）で描く。
 * 描画はすべて時刻 t(秒) の純関数なので、任意の時点を再現できる。
 */
export const LOOP = 64;
const H = 120;
const PLAZA_Y = 86;
const ROAD_Y = 101;
const CURB_Y = 115;
const NIGHT = '#0a1230'; // フッター背景と同色（空の上端と継ぎ目なくつなぐ）
// ---------- math ----------
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const mix = (a, b, p) => a + (b - a) * p;
const rnd = (n) => {
    const s = Math.sin(n * 127.1 + 31.7) * 43758.5453;
    return s - Math.floor(s);
};
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
const rgb = (hex) => [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
];
const toHex = (c) => '#' + c.map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
// ---------- timeline (06:00 -> 21:00) ----------
/** [t, 中空, 地平線, 環境光の明るさ, 夕焼け暖色度, 夜間照明度] */
const SKY = [
    [0, '#121c44', '#2e3a68', 0.44, 0.15, 0.72],
    [7, '#284a8e', '#e8a888', 0.78, 0.42, 0.25],
    [14, '#2a64be', '#b8d9f0', 0.98, 0.0, 0.0],
    [30, '#2560c2', '#cfe5f5', 1.0, 0.0, 0.0],
    [38, '#3858a4', '#f2c282', 0.9, 0.48, 0.15],
    [45, '#523b7a', '#f28246', 0.72, 0.85, 0.65],
    [52, '#24245a', '#6e3a68', 0.48, 0.28, 0.95],
    [58, '#10193e', '#1e2854', 0.34, 0.0, 1.0],
    [64, '#121c44', '#2e3a68', 0.44, 0.15, 0.72],
];
const CLOCK = [
    [0, 360], // 06:00
    [14, 540], // 09:00
    [30, 840], // 14:00
    [45, 1050], // 17:30
    [58, 1200], // 20:00
    [64, 1260], // 21:00
];
export function clockAt(t) {
    const ct = ((t % LOOP) + LOOP) % LOOP;
    const i = Math.max(0, CLOCK.findIndex(([k], n) => ct >= k && ct < (CLOCK[n + 1]?.[0] ?? Infinity)));
    const [a, b] = [CLOCK[i], CLOCK[i + 1] ?? CLOCK[i]];
    const m = Math.floor(mix(a[1], b[1], ramp(ct, a[0], b[0])) / 10) * 10;
    return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}
function skyAt(t) {
    let i = 0;
    while (i < SKY.length - 2 && t >= SKY[i + 1][0])
        i++;
    const [a, b] = [SKY[i], SKY[i + 1]];
    const p = ramp(t, a[0], b[0]);
    const lerp = (x, y) => rgb(x).map((v, n) => mix(v, rgb(y)[n], p));
    return {
        mid: lerp(a[1], b[1]),
        low: lerp(a[2], b[2]),
        light: mix(a[3], b[3], p),
        warm: mix(a[4], b[4], p),
        glow: mix(a[5], b[5], p),
    };
}
const TOWERS = [
    // Far left (Otemachi)
    { dx: -215, w: 28, h: 60, base: '#5f6f85', shade: '#48566b', glass: '#7d92ad', crown: 'flat', seed: 11 },
    { dx: -183, w: 30, h: 68, base: '#69788d', shade: '#4e5b70', glass: '#89a0bc', crown: 'step', beacon: true, seed: 23 },
    // Shin-Marunouchi & Marunouchi Oazo (left framing)
    { dx: -148, w: 34, h: 64, base: '#787b82', shade: '#595d66', glass: '#96a5b8', crown: 'step', beacon: true, seed: 37 },
    { dx: -110, w: 26, h: 52, base: '#6c7788', shade: '#525c6c', glass: '#8da1b8', crown: 'flat', seed: 41 },
    // Yaesu side behind Tokyo Station: GranTokyo North, Midtown Yaesu, GranTokyo South
    { dx: -64, w: 30, h: 70, base: '#6f849c', shade: '#51657d', glass: '#97b4d1', crown: 'slope', beacon: true, seed: 53 },
    { dx: -24, w: 32, h: 62, base: '#7c8796', shade: '#5b6675', glass: '#9eb1c7', crown: 'flat', seed: 67 },
    { dx: 18, w: 26, h: 56, base: '#68798e', shade: '#4c5c70', glass: '#8aa2bc', crown: 'antenna', seed: 71 },
    { dx: 48, w: 30, h: 68, base: '#6f849c', shade: '#51657d', glass: '#97b4d1', crown: 'slope', beacon: true, seed: 83 },
    // South Marunouchi: JP Tower (KITTE) & Marunouchi Building (right framing)
    { dx: 96, w: 36, h: 66, base: '#878b91', shade: '#656a73', glass: '#a4b3c4', crown: 'step', beacon: true, seed: 97 },
    { dx: 138, w: 32, h: 60, base: '#767a84', shade: '#575b66', glass: '#95a5b8', crown: 'flat', seed: 109 },
    { dx: 176, w: 28, h: 54, base: '#637388', shade: '#4a586b', glass: '#8398b0', crown: 'antenna', seed: 127 },
    { dx: 210, w: 30, h: 58, base: '#5d6c82', shade: '#455266', glass: '#7a8fa8', crown: 'flat', seed: 139 },
];
// ---------- scene ----------
export function createScene(canvas) {
    const g = canvas.getContext('2d');
    let W = 0;
    let backdrop = document.createElement('canvas');
    let backdropKey = '';
    const px = (x, y, w, h, c) => {
        g.fillStyle = c;
        g.fillRect(Math.round(x), Math.round(y), w, h);
    };
    /** 環境光と夕焼け暖色を合成した色 */
    const shadeColor = (hex, light, warm) => {
        const base = rgb(hex);
        const night = rgb(NIGHT);
        const sunset = [242, 138, 86];
        const lit = base.map((v, n) => mix(night[n], v, light));
        return toHex(lit.map((v, n) => mix(v, sunset[n], warm * 0.24)));
    };
    /** 空・星・雲・背景の高層ビル群（0.5秒単位でキャッシュ） */
    function drawBackdrop(t) {
        const key = `${W}:${Math.floor(t * 2)}`;
        if (key === backdropKey)
            return;
        backdropKey = key;
        backdrop.width = W;
        backdrop.height = H;
        const b = backdrop.getContext('2d');
        const img = b.createImageData(W, H);
        const { mid, low, light, warm, glow } = skyAt(t);
        const top = rgb(NIGHT);
        const BANDS = 9;
        const bands = Array.from({ length: BANDS + 1 }, (_, i) => {
            const p = i / BANDS;
            return top.map((v, n) => (p < 0.5 ? mix(v, mid[n], p * 2) : mix(mid[n], low[n], p * 2 - 1)));
        });
        const plazaBase = rgb('#cbc8c0').map((v, n) => mix(top[n], v, light));
        const plazaGrid = rgb('#b4b1a8').map((v, n) => mix(top[n], v, light));
        const roadBase = rgb('#3f4552').map((v, n) => mix(top[n], v, Math.max(0.35, light)));
        const curbBase = rgb('#a6a49d').map((v, n) => mix(top[n], v, light));
        for (let y = 0; y < H; y++) {
            for (let x = 0; x < W; x++) {
                const d = bayer(x, y);
                let col;
                if (y < PLAZA_Y) {
                    const s = clamp(y / PLAZA_Y) * BANDS;
                    const bi = Math.min(BANDS - 1, Math.floor(s));
                    col = s - bi > d ? bands[bi + 1] : bands[bi];
                }
                else if (y < ROAD_Y) {
                    const isGrid = (y - PLAZA_Y) % 4 === 0 || x % 14 === 0;
                    col = isGrid && d > 0.35 ? plazaGrid : plazaBase;
                }
                else if (y < CURB_Y) {
                    col = roadBase;
                }
                else {
                    col = curbBase;
                }
                const i = (y * W + x) * 4;
                img.data[i] = col[0];
                img.data[i + 1] = col[1];
                img.data[i + 2] = col[2];
                img.data[i + 3] = 255;
            }
        }
        b.putImageData(img, 0, 0);
        // 夜の星（glow > 0.55 で瞬く）
        if (glow > 0.55) {
            const starVis = ramp(glow, 0.55, 0.95);
            for (let i = 0; i < 42; i++) {
                const sx = Math.floor(rnd(i * 19.3) * W);
                const sy = Math.floor(3 + rnd(i * 7.1) * 34);
                const twinkle = 0.55 + 0.45 * Math.sin(t * 2.3 + i * 1.9);
                if (twinkle * starVis > 0.55) {
                    b.fillStyle = i % 3 === 0 ? '#dbeafe' : '#ffffff';
                    b.fillRect(sx, sy, 1, 1);
                }
            }
        }
        // 昼間の薄いピクセル雲
        if (light > 0.6) {
            const cloudCol = shadeColor('#eef4fa', Math.min(1, light + 0.1), warm * 0.7);
            b.fillStyle = cloudCol;
            for (let i = 0; i < 6; i++) {
                const cw = 20 + Math.floor(rnd(i + 3) * 26);
                const cxCloud = ((rnd(i + 21) * (W + 80) + t * (1.2 + (i % 3) * 0.4)) % (W + 80)) - 40;
                const cyCloud = 12 + Math.floor(rnd(i + 55) * 22);
                b.fillRect(Math.round(cxCloud), cyCloud, cw, 2);
                b.fillRect(Math.round(cxCloud + 4), cyCloud - 2, Math.max(6, cw - 9), 2);
                b.fillRect(Math.round(cxCloud + 9), cyCloud - 3, Math.max(4, cw - 18), 1);
            }
        }
        // 背景の高層ビル群（丸の内・八重洲・大手町）
        const cx = Math.floor(W / 2);
        for (const tw of TOWERS) {
            const tx = cx + tw.dx;
            if (tx + tw.w < -4 || tx > W + 4)
                continue;
            const ty = PLAZA_Y - tw.h;
            const bodyCol = shadeColor(tw.base, light, warm);
            const shadeCol = shadeColor(tw.shade, light, warm);
            const glassCol = shadeColor(tw.glass, light, warm * 1.2);
            // 本体と側面影
            b.fillStyle = bodyCol;
            b.fillRect(tx, ty, tw.w, tw.h);
            b.fillStyle = shadeCol;
            b.fillRect(tx + tw.w - Math.max(4, Math.floor(tw.w * 0.22)), ty, Math.max(4, Math.floor(tw.w * 0.22)), tw.h);
            // 屋上シルエット
            if (tw.crown === 'step') {
                b.fillStyle = bodyCol;
                b.fillRect(tx + 4, ty - 4, tw.w - 8, 4);
                b.fillRect(tx + 9, ty - 7, tw.w - 18, 3);
            }
            else if (tw.crown === 'slope') {
                b.fillStyle = glassCol;
                b.fillRect(tx + 2, ty - 4, tw.w - 6, 4);
                b.fillRect(tx + 4, ty - 7, tw.w - 14, 3);
            }
            else if (tw.crown === 'antenna') {
                b.fillStyle = shadeCol;
                b.fillRect(tx + Math.floor(tw.w / 2), ty - 9, 1, 9);
            }
            // ガラスの水平帯と窓明かり
            for (let wy = ty + 4; wy < PLAZA_Y - 12; wy += 4) {
                b.fillStyle = glassCol;
                b.fillRect(tx + 2, wy, tw.w - 6, 1);
                if (glow > 0.15) {
                    for (let wx = tx + 2; wx < tx + tw.w - 5; wx += 3) {
                        const r = rnd(tw.seed * 13 + wx * 7 + wy * 11);
                        if (r < glow * 0.72) {
                            b.fillStyle = r < 0.25 ? '#ffe7a3' : r < 0.5 ? '#dbeafe' : '#ffd27d';
                            b.fillRect(wx, wy, 2, 2);
                        }
                    }
                }
            }
            // 航空障害灯（夕暮れ〜夜間に点滅）
            if (tw.beacon && glow > 0.25 && Math.sin(t * 3.1 + tw.seed) > 0.05) {
                const by = tw.crown === 'step' || tw.crown === 'slope' ? ty - 8 : ty - 2;
                b.fillStyle = '#ff3b30';
                b.fillRect(tx + Math.floor(tw.w / 2), by, 2, 2);
            }
        }
        // 道路の白線（破線）と歩道縁石
        b.fillStyle = shadeColor('#d4d4d8', Math.max(0.55, light), 0);
        b.fillRect(0, ROAD_Y, W, 1);
        b.fillRect(0, CURB_Y, W, 1);
        for (let x = 2; x < W; x += 12) {
            b.fillRect(x, ROAD_Y + 7, 6, 1);
        }
    }
    /** 高架橋と新幹線（N700S・E5系）・在来線（山手線・中央線） */
    function drawViaductAndTrains(t, light, warm, glow) {
        const vy = 71; // 高架の路面高さ
        const concrete = shadeColor('#a3a7ad', light, warm * 0.5);
        const concreteDark = shadeColor('#767b84', light, warm * 0.5);
        // 高架本体
        px(0, vy, W, 4, concrete);
        px(0, vy + 4, W, 1, concreteDark);
        for (let x = 4; x < W; x += 18) {
            px(x, vy + 5, 3, PLAZA_Y - (vy + 5), concreteDark);
        }
        // 新幹線 N700S（左→右、白い車体＋RYVEKTと同じコバルトブルーの2本線）
        const n700Period = W + 220;
        const n700X = ((t * 46) % n700Period) - 110;
        const trainBody = shadeColor('#f4f6f8', Math.max(0.75, light), warm * 0.3);
        const winCol = glow > 0.3 ? '#ffe8a8' : '#2c3d55';
        const len = 84;
        px(n700X, vy - 5, len, 5, trainBody);
        px(n700X + len, vy - 4, 4, 4, trainBody);
        px(n700X + len + 4, vy - 2, 3, 2, trainBody); // 流線型ノーズ
        px(n700X, vy - 2, len + 4, 1, '#0055ff'); // コバルトブルー帯
        px(n700X + 2, vy - 4, len - 2, 1, '#1d6bff');
        for (let wx = 4; wx < len - 4; wx += 5) {
            px(n700X + wx, vy - 4, 3, 1, winCol);
        }
        if (glow > 0.3)
            px(n700X + len + 6, vy - 2, 2, 1, '#fff6cc');
        // 山手線（右→左、ステンレス車体＋ウグイス色帯）
        const yamaPeriod = W + 200;
        const yamaX = W + 90 - (((t * 32 + 95) % yamaPeriod));
        const silver = shadeColor('#cfd6de', Math.max(0.68, light), warm * 0.25);
        px(yamaX, vy - 4, 62, 4, silver);
        px(yamaX, vy - 2, 62, 1, '#80c241');
        for (let wx = 3; wx < 58; wx += 5) {
            px(yamaX + wx, vy - 3, 3, 1, winCol);
        }
        if (glow > 0.3)
            px(yamaX - 1, vy - 2, 2, 1, '#fff6cc');
    }
    /** 東京駅丸の内駅舎（赤レンガ＋白御影石帯＋南北八角ドーム＋中央切妻屋根） */
    function drawTokyoStation(light, warm, glow) {
        const cx = Math.floor(W / 2);
        const sw = W < 190 ? 128 : 156;
        const left = cx - Math.floor(sw / 2);
        const right = left + sw;
        const baseY = PLAZA_Y;
        // 夜間は丸の内駅舎の暖色ライトアップを加える
        const brickLit = Math.max(light, 0.56 + glow * 0.32);
        const brickWarm = Math.max(warm, glow * 0.65);
        const brick = shadeColor('#a84434', brickLit, brickWarm);
        const brickDark = shadeColor('#803024', brickLit, brickWarm);
        const brickHi = shadeColor('#c85e46', brickLit, brickWarm);
        const stone = shadeColor('#e6dfd3', Math.max(light, 0.55 + glow * 0.28), brickWarm * 0.5);
        const roof = shadeColor('#3c4d63', Math.max(0.45, light), warm * 0.3);
        const roofHi = shadeColor('#59708c', Math.max(0.5, light), warm * 0.3);
        const winDark = '#1b2234';
        const winLit = '#ffd98a';
        // 主棟（3階建て赤レンガ）
        const wingTop = baseY - 22;
        px(left + 12, wingTop, sw - 24, 22, brick);
        // 屋根（スレート色）
        px(left + 12, wingTop - 3, sw - 24, 3, roof);
        px(left + 13, wingTop - 4, sw - 26, 1, roofHi);
        // 辰野式 白い御影石の水平帯
        px(left + 12, wingTop + 1, sw - 24, 1, stone);
        px(left + 12, wingTop + 8, sw - 24, 1, stone);
        px(left + 12, wingTop + 15, sw - 24, 1, stone);
        px(left + 12, baseY - 2, sw - 24, 2, stone);
        // 主棟のアーチ窓（3層）
        for (let x = left + 16; x < right - 18; x += 6) {
            // 中央口付近はあとで上書き
            if (Math.abs(x - cx) < 16)
                continue;
            for (const fy of [wingTop + 3, wingTop + 10, wingTop + 17]) {
                const isLit = glow > 0.25 && rnd(x * 3 + fy * 7) < glow * 0.85;
                px(x, fy, 3, 4, isLit ? winLit : winDark);
                px(x + 1, fy - 1, 1, 1, stone);
            }
        }
        // 南北の八角ドーム（左：北口ドーム、右：南口ドーム）
        const drawDome = (dx) => {
            const dw = 22;
            const domeTop = baseY - 26;
            // ドーム下部赤レンガ塔体
            px(dx, domeTop, dw, 26, brick);
            px(dx + dw - 3, domeTop, 3, 26, brickDark);
            px(dx, domeTop + 1, dw, 1, stone);
            px(dx, domeTop + 9, dw, 1, stone);
            px(dx, domeTop + 17, dw, 1, stone);
            px(dx, baseY - 2, dw, 2, stone);
            // 八角形スレート屋根（段階的シルエット）
            px(dx - 1, domeTop - 3, dw + 2, 3, roof);
            px(dx + 1, domeTop - 6, dw - 2, 3, roof);
            px(dx + 3, domeTop - 9, dw - 6, 3, roofHi);
            px(dx + 5, domeTop - 11, dw - 10, 2, roofHi);
            px(dx + 8, domeTop - 13, dw - 16, 2, stone); // 頂部装飾
            px(dx + Math.floor(dw / 2), domeTop - 16, 1, 3, stone); // 尖塔
            // ドーマー窓と正面アーチ窓
            px(dx + Math.floor(dw / 2) - 1, domeTop - 5, 3, 2, glow > 0.3 ? winLit : stone);
            for (const wx of [dx + 4, dx + 10, dx + 15]) {
                px(wx, domeTop + 4, 3, 4, glow > 0.25 ? winLit : winDark);
                px(wx, domeTop + 12, 3, 4, glow > 0.25 ? winLit : winDark);
            }
            // 1階エントランスアーチ
            px(dx + 8, baseY - 7, 6, 5, glow > 0.2 ? '#ffe4a1' : winDark);
            px(dx + 9, baseY - 8, 4, 1, stone);
        };
        drawDome(left);
        drawDome(right - 22);
        // 中央口（皇室専用玄関・切妻屋根ペディメント＋時計）
        const cw = 30;
        const cl = cx - Math.floor(cw / 2);
        const cTop = baseY - 25;
        px(cl, cTop, cw, 25, brickHi);
        px(cl, cTop + 1, cw, 1, stone);
        px(cl, cTop + 9, cw, 1, stone);
        px(cl, cTop + 16, cw, 1, stone);
        px(cl, baseY - 2, cw, 2, stone);
        // 三角ペディメント屋根
        for (let step = 0; step < 8; step++) {
            px(cl + step * 2, cTop - step - 1, cw - step * 4, 1, step === 0 ? stone : roof);
        }
        px(cx - 1, cTop - 5, 3, 3, '#f8fafc'); // 中央時計
        px(cx, cTop - 4, 1, 1, '#09090b');
        // 中央エントランスの列柱と温かな室内光
        for (const wx of [cl + 4, cl + 10, cl + 17, cl + 23]) {
            px(wx, cTop + 4, 3, 4, glow > 0.2 ? winLit : winDark);
            px(wx, cTop + 11, 3, 4, glow > 0.2 ? winLit : winDark);
        }
        px(cx - 6, baseY - 7, 12, 5, glow > 0.15 ? '#ffe7a6' : '#2a2220');
        px(cx - 7, baseY - 8, 14, 1, stone);
        // 夜間ライトアップの淡い地面反射
        if (glow > 0.4) {
            g.fillStyle = `rgba(255, 214, 133, ${(glow - 0.4) * 0.22})`;
            g.fillRect(left + 4, baseY, sw - 8, 3);
        }
    }
    /** 丸の内駅前広場のイチョウ並木・街灯・歩行者 */
    function drawPlazaDetails(t, light, warm, glow) {
        const cx = Math.floor(W / 2);
        const leafCol = shadeColor('#4f7a44', light, warm * 0.8);
        const leafHi = shadeColor('#729b52', light, warm * 0.9);
        const trunkCol = shadeColor('#524234', light, 0);
        const poleCol = shadeColor('#2f3640', Math.max(0.5, light), 0);
        // 広場の対称なイチョウ並木（左右に配置）
        const treeOffsets = [-96, -78, 74, 92, -138, 134];
        for (const dx of treeOffsets) {
            const tx = cx + dx;
            if (tx < 4 || tx > W - 8)
                continue;
            const ty = PLAZA_Y + 6;
            px(tx + 3, ty - 5, 2, 6, trunkCol);
            px(tx, ty - 11, 8, 6, leafCol);
            px(tx + 1, ty - 13, 6, 3, leafHi);
            px(tx + 2, ty - 14, 4, 1, leafHi);
        }
        // 丸の内のクラシック街灯（夕暮れから点灯）
        for (let x = 18; x < W - 12; x += 36) {
            const ly = PLAZA_Y + 12;
            px(x, ly - 10, 1, 10, poleCol);
            px(x - 1, ly - 11, 3, 1, poleCol);
            if (glow > 0.25) {
                px(x - 1, ly - 13, 3, 2, '#ffe89c');
                g.fillStyle = `rgba(255, 232, 156, ${glow * 0.24})`;
                g.fillRect(x - 4, ly - 1, 9, 2);
            }
            else {
                px(x, ly - 12, 1, 1, '#e4e4e7');
            }
        }
        // 広場を行き交う人々（スーツ・私服の通勤客・旅行者）
        const peopleCount = Math.max(8, Math.floor(W / 24));
        for (let i = 0; i < peopleCount; i++) {
            const dir = i % 2 === 0 ? 1 : -1;
            const speed = 3.2 + rnd(i + 5) * 2.4;
            const span = W + 24;
            const raw = (rnd(i * 13.7) * span + t * speed * dir) % span;
            const pxPos = ((raw + span) % span) - 12;
            const pyPos = PLAZA_Y + 4 + Math.floor(rnd(i * 29.1) * 9);
            const step = Math.floor(t * 5 + i) % 2;
            const coat = i % 4 === 0 ? '#273654' : i % 4 === 1 ? '#4b5563' : i % 4 === 2 ? '#7c6f64' : '#1e293b';
            px(pxPos, pyPos - 4, 2, 1, '#e8be9e'); // 頭
            px(pxPos, pyPos - 3, 2, 2, coat); // 胴
            px(pxPos + (step ? 0 : 1), pyPos - 1, 1, 1, '#18181b'); // 足
        }
    }
    /** 前面の通り（配送トラック・東京タクシー・路線バス） */
    function drawTraffic(t, light, glow) {
        const laneTop = ROAD_Y + 4; // 右→左
        const laneBot = ROAD_Y + 10; // 左→右
        const span = W + 90;
        // 1. 配送トラック（左→右、RestPilot の象徴：白荷台＋コバルトライン）
        const truckX = ((t * 20 + 25) % span) - 45;
        px(truckX, laneBot - 6, 15, 6, shadeColor('#f8fafc', Math.max(0.75, light), 0));
        px(truckX + 1, laneBot - 4, 13, 1, '#0055ff');
        px(truckX + 15, laneBot - 5, 5, 5, shadeColor('#e4e4e7', Math.max(0.7, light), 0));
        px(truckX + 17, laneBot - 4, 2, 2, '#1e293b');
        px(truckX + 3, laneBot, 2, 1, '#111827');
        px(truckX + 16, laneBot, 2, 1, '#111827');
        if (glow > 0.25) {
            px(truckX + 20, laneBot - 2, 3, 1, '#fff3b0');
            px(truckX - 1, laneBot - 2, 1, 1, '#ef4444');
        }
        // 2. 東京タクシー（黒・黄色、屋根に行灯）
        const drawTaxi = (offset, speed, dir, bodyHex) => {
            const y = dir === 1 ? laneBot : laneTop;
            const raw = dir === 1 ? (t * speed + offset) % span : span - ((t * speed + offset) % span);
            const x = raw - 30;
            const body = shadeColor(bodyHex, Math.max(0.65, light), 0);
            px(x, y - 3, 10, 3, body);
            px(x + 2, y - 5, 6, 2, body);
            px(x + 3, y - 4, 4, 1, '#94a3b8');
            px(x + 4, y - 6, 2, 1, glow > 0.25 ? '#ffe066' : '#f59e0b'); // タクシー行灯
            px(x + 2, y, 2, 1, '#111827');
            px(x + 7, y, 2, 1, '#111827');
            if (glow > 0.25) {
                if (dir === 1) {
                    px(x + 10, y - 2, 3, 1, '#fff3b0');
                    px(x - 1, y - 2, 1, 1, '#ef4444');
                }
                else {
                    px(x - 3, y - 2, 3, 1, '#fff3b0');
                    px(x + 10, y - 2, 1, 1, '#ef4444');
                }
            }
        };
        drawTaxi(140, 28, 1, '#18181b');
        drawTaxi(60, 25, -1, '#eab308');
        drawTaxi(240, 30, -1, '#18181b');
        // 3. 丸の内シャトル / 都営バス（右→左）
        const busX = span - ((t * 17 + 160) % span) - 40;
        px(busX, laneTop - 6, 22, 6, shadeColor('#f4f4f5', Math.max(0.75, light), 0));
        px(busX, laneTop - 2, 22, 1, '#d93829');
        for (let wx = 2; wx < 19; wx += 4) {
            px(busX + wx, laneTop - 5, 3, 2, glow > 0.3 ? '#ffe8a8' : '#334155');
        }
        px(busX + 3, laneTop, 2, 1, '#111827');
        px(busX + 17, laneTop, 2, 1, '#111827');
        if (glow > 0.25) {
            px(busX - 3, laneTop - 2, 3, 1, '#fff3b0');
            px(busX + 22, laneTop - 2, 1, 1, '#ef4444');
        }
    }
    function render(rawT) {
        const t = ((rawT % LOOP) + LOOP) % LOOP;
        drawBackdrop(t);
        g.drawImage(backdrop, 0, 0);
        const { light, warm, glow } = skyAt(t);
        drawViaductAndTrains(t, light, warm, glow);
        drawTokyoStation(light, warm, glow);
        drawPlazaDetails(t, light, warm, glow);
        drawTraffic(t, light, glow);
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
