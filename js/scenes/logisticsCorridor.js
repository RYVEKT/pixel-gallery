/**
 * フッターのピクセルアニメーション「東名・駿河湾SA ＆ 物流回廊」。
 * RestPilot（トラックドライバーの休憩計画支援）の趣旨を踏まえ、
 * 富士山を望む東名・新東名沿いの大型物流拠点とサービスエリア（駿河湾SA）、
 * 大型車駐車マスで確実に休憩をとる RestPilot 車両、そして昼夜を問わず
 * 高速道路を行き交う 10t ウイング車・冷凍車・海上コンテナトレーラー・4t 配送車を
 * 64 秒（06:00〜22:00）で描く。
 * 描画はすべて時刻 t(秒) の純関数なので、任意の時点を再現できる。
 */
export const LOOP = 64;
const H = 120;
const GROUND_Y = 76;
const BARRIER_Y = 93;
const ROAD_TOP = 95;
const MEDIAN_Y = 106;
const SHOULDER_Y = 117;
const NIGHT = '#0a1230'; // フッター背景と同色（空の上端と継ぎ目なくつなぐ）
// ---------- math ----------
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const smooth = (p) => p * p * (3 - 2 * p);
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
// ---------- timeline (06:00 -> 22:00) ----------
/** [t, 中空, 地平線, 環境光の明るさ, 夕焼け・朝焼け暖色度, 夜間照明度] */
const SKY = [
    [0, '#121c44', '#314070', 0.44, 0.18, 0.72],
    [7, '#284a8e', '#ebb08c', 0.78, 0.45, 0.25],
    [14, '#2662be', '#b8dbf2', 0.98, 0.0, 0.0],
    [30, '#225ec2', '#cde6f7', 1.0, 0.0, 0.0],
    [38, '#3858a4', '#f2c282', 0.9, 0.48, 0.16],
    [45, '#4f3878', '#f28044', 0.7, 0.88, 0.68],
    [52, '#212256', '#6b3868', 0.46, 0.28, 0.95],
    [58, '#0f183d', '#1d2752', 0.34, 0.0, 1.0],
    [64, '#121c44', '#314070', 0.44, 0.18, 0.72],
];
const CLOCK = [
    [0, 360], // 06:00
    [14, 540], // 09:00
    [28, 810], // 13:30
    [44, 1050], // 17:30
    [56, 1230], // 20:30
    [64, 1320], // 22:00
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
const HIGHWAY_TRAFFIC = [
    // Westbound (右→左: 東京 → 岐阜羽島方面)
    { kind: 'container', lane: 'w1', speed: 24, offset: 30, accent: '#b9382c', body: '#e2e8f0' },
    { kind: 'wing10t', lane: 'w1', speed: 24, offset: 210, accent: '#0055ff', body: '#f8fafc' },
    { kind: 'box4t', lane: 'w2', speed: 32, offset: 115, accent: '#10b981', body: '#f4f6f8' },
    { kind: 'patrol', lane: 'w2', speed: 36, offset: 330, accent: '#f59e0b', body: '#facc15' },
    // Eastbound (左→右: 名古屋・静岡 → 東京方面)
    { kind: 'reefer10t', lane: 'e1', speed: 27, offset: 75, accent: '#38bdf8', body: '#f1f5f9' },
    { kind: 'box4t', lane: 'e1', speed: 27, offset: 265, accent: '#f97316', body: '#f8fafc' },
    { kind: 'wing10t', lane: 'e2', speed: 22, offset: 15, accent: '#0055ff', body: '#ffffff' },
    { kind: 'container', lane: 'e2', speed: 22, offset: 195, accent: '#0f766e', body: '#e5e7eb' },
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
    /** 環境光と朝焼け・夕焼け暖色を合成した色 */
    const shadeColor = (hex, light, warm) => {
        const base = rgb(hex);
        const night = rgb(NIGHT);
        const sunset = [242, 138, 86];
        const lit = base.map((v, n) => mix(night[n], v, light));
        return toHex(lit.map((v, n) => mix(v, sunset[n], warm * 0.24)));
    };
    /** 空・星・雲・富士山・遠景の山並み・SAエプロン・高速道路路面（0.5秒単位でキャッシュ） */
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
        const apronBase = rgb('#7a828f').map((v, n) => mix(top[n], v, Math.max(0.36, light)));
        const apronShade = rgb('#6c7482').map((v, n) => mix(top[n], v, Math.max(0.36, light)));
        const barrierBase = rgb('#c4cad4').map((v, n) => mix(top[n], v, Math.max(0.42, light)));
        const roadBase = rgb('#343a47').map((v, n) => mix(top[n], v, Math.max(0.34, light)));
        const roadGrain = rgb('#2b303c').map((v, n) => mix(top[n], v, Math.max(0.34, light)));
        const shoulderBase = rgb('#565e6d').map((v, n) => mix(top[n], v, Math.max(0.38, light)));
        for (let y = 0; y < H; y++) {
            for (let x = 0; x < W; x++) {
                const d = bayer(x, y);
                let col;
                if (y < GROUND_Y) {
                    const s = clamp(y / GROUND_Y) * BANDS;
                    const bi = Math.min(BANDS - 1, Math.floor(s));
                    col = s - bi > d ? bands[bi + 1] : bands[bi];
                }
                else if (y < BARRIER_Y) {
                    col = (x + y) % 5 === 0 && d > 0.5 ? apronShade : apronBase;
                }
                else if (y < ROAD_TOP) {
                    col = barrierBase;
                }
                else if (y < SHOULDER_Y) {
                    col = (x * 3 + y * 7) % 11 === 0 && d > 0.45 ? roadGrain : roadBase;
                }
                else {
                    col = shoulderBase;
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
            for (let i = 0; i < 44; i++) {
                const sx = Math.floor(rnd(i * 19.3) * W);
                const sy = Math.floor(3 + rnd(i * 7.1) * 32);
                const twinkle = 0.55 + 0.45 * Math.sin(t * 2.2 + i * 1.9);
                if (twinkle * starVis > 0.55) {
                    b.fillStyle = i % 3 === 0 ? '#dbeafe' : '#ffffff';
                    b.fillRect(sx, sy, 1, 1);
                }
            }
        }
        // 昼間の薄いピクセル雲
        if (light > 0.58) {
            const cloudCol = shadeColor('#eef4fa', Math.min(1, light + 0.1), warm * 0.7);
            b.fillStyle = cloudCol;
            for (let i = 0; i < 6; i++) {
                const cw = 22 + Math.floor(rnd(i + 3) * 26);
                const cxCloud = ((rnd(i + 21) * (W + 80) + t * (1.0 + (i % 3) * 0.35)) % (W + 80)) - 40;
                const cyCloud = 10 + Math.floor(rnd(i + 55) * 18);
                b.fillRect(Math.round(cxCloud), cyCloud, cw, 2);
                b.fillRect(Math.round(cxCloud + 4), cyCloud - 2, Math.max(6, cw - 9), 2);
                b.fillRect(Math.round(cxCloud + 9), cyCloud - 3, Math.max(4, cw - 18), 1);
            }
        }
        const cx = Math.floor(W / 2);
        // 富士山シルエット（駿河湾SA・東名回廊の象徴）
        const fujiX = cx - 26;
        const fujiPeakY = 25;
        const fujiBody = shadeColor('#3f5578', Math.max(0.32, light * 0.92), warm * 0.45);
        const fujiShade = shadeColor('#2f4160', Math.max(0.28, light * 0.88), warm * 0.2);
        const fujiSnow = shadeColor('#f1f5f9', Math.max(0.45, light), warm * 0.9);
        const fujiSnowShade = shadeColor('#cbd5e1', Math.max(0.38, light * 0.92), warm * 0.4);
        for (let y = fujiPeakY; y < GROUND_Y; y++) {
            const p = (y - fujiPeakY) / (GROUND_Y - fujiPeakY);
            // 裾野が緩やかに広がる富士山特有のコサイン曲線
            const half = Math.round(4 + Math.pow(p, 1.32) * 58);
            const lx = fujiX - half;
            const w = half * 2;
            b.fillStyle = fujiBody;
            b.fillRect(lx, y, w, 1);
            // 右側斜面の影
            const shadeW = Math.max(2, Math.round(half * 0.52));
            b.fillStyle = fujiShade;
            b.fillRect(fujiX + half - shadeW, y, shadeW, 1);
            // 雪冠（ギザギザの雪渓ライン）
            if (y < fujiPeakY + 15) {
                for (let sx = lx; sx < lx + w; sx++) {
                    const tooth = Math.floor(Math.sin((sx - fujiX) * 0.65) * 2.2 + Math.cos((sx - fujiX) * 1.1) * 1.4);
                    if (y < fujiPeakY + 11 + tooth) {
                        b.fillStyle = sx > fujiX + 2 ? fujiSnowShade : fujiSnow;
                        b.fillRect(sx, y, 1, 1);
                    }
                }
            }
        }
        // 遠景の山並み（愛鷹山・箱根連山）
        const ridgeFar = shadeColor('#394c6b', Math.max(0.3, light * 0.85), warm * 0.25);
        const ridgeNear = shadeColor('#2b3c56', Math.max(0.28, light * 0.8), warm * 0.15);
        for (let x = 0; x < W; x++) {
            const hFar = 6 + Math.round(Math.sin(x * 0.032 + 0.8) * 4 + Math.cos(x * 0.075) * 2);
            b.fillStyle = ridgeFar;
            b.fillRect(x, GROUND_Y - hFar, 1, hFar);
            const hNear = 4 + Math.round(Math.sin(x * 0.055 + 2.4) * 3 + Math.cos(x * 0.11) * 1.5);
            b.fillStyle = ridgeNear;
            b.fillRect(x, GROUND_Y - hNear, 1, hNear);
        }
        // 大型車駐車マス（SAエプロンの白線：3台のトラック枠をきれいに区切る）
        const bayLine = shadeColor('#d4dae3', Math.max(0.45, light), 0);
        b.fillStyle = bayLine;
        for (const dx of [-56, -20, 17, 50]) {
            const bx = cx + dx;
            if (bx < 4 || bx > W - 4)
                continue;
            b.fillRect(bx, GROUND_Y + 5, 1, 9);
        }
        if (cx - 55 > 0 && cx + 50 < W) {
            b.fillRect(cx - 55, GROUND_Y + 5, 105, 1);
        }
        // 減速・合流レーンの誘導破線
        for (let x = 4; x < W; x += 10) {
            b.fillRect(x, BARRIER_Y - 2, 5, 1);
        }
        // ガードレール影と路面マーク
        b.fillStyle = shadeColor('#687180', Math.max(0.38, light), 0);
        b.fillRect(0, BARRIER_Y + 1, W, 1);
        // 4車線高速道路の白線・中央分離帯
        const laneMark = shadeColor('#d8dde6', Math.max(0.55, light), 0);
        b.fillStyle = laneMark;
        b.fillRect(0, ROAD_TOP, W, 1);
        b.fillRect(0, SHOULDER_Y - 1, W, 1);
        for (let x = 2; x < W; x += 14) {
            b.fillRect(x, ROAD_TOP + 5, 7, 1); // 下り車線区切り
            b.fillRect(x, MEDIAN_Y + 5, 7, 1); // 上り車線区切り
        }
        // 中央分離帯（オレンジライン＋夜間反射鋲）
        b.fillStyle = shadeColor('#d97706', Math.max(0.65, light), 0);
        b.fillRect(0, MEDIAN_Y, W, 1);
        for (let x = 6; x < W; x += 16) {
            b.fillStyle = glow > 0.25 ? '#fde047' : '#fbbf24';
            b.fillRect(x, MEDIAN_Y, 2, 1);
        }
    }
    /** 左側：大型物流拠点（倉庫・バース・コンテナヤード・フォークリフト） */
    function drawLogisticsHub(t, light, warm, glow) {
        const cx = Math.floor(W / 2);
        const hubRight = cx - 72;
        const hubW = 92;
        const hubLeft = hubRight - hubW;
        if (hubRight < 0)
            return;
        const wall = shadeColor('#cbd5e1', light, warm * 0.35);
        const wallShade = shadeColor('#94a3b8', light, warm * 0.3);
        const roof = shadeColor('#334155', Math.max(0.45, light), warm * 0.2);
        const fascia = shadeColor('#1e293b', Math.max(0.45, light), 0);
        // 倉庫本体
        const topY = GROUND_Y - 24;
        px(hubLeft, topY, hubW, 24, wall);
        px(hubRight - 8, topY, 8, 24, wallShade);
        // 波形鋼板の縦リブ
        for (let x = hubLeft + 4; x < hubRight - 10; x += 6) {
            px(x, topY + 6, 1, 10, wallShade);
        }
        // 屋根・ファサード帯＋RYVEKTコバルトアクセントライン
        px(hubLeft - 1, topY - 2, hubW + 2, 3, roof);
        px(hubLeft, topY + 1, hubW, 3, fascia);
        px(hubLeft + 2, topY + 3, hubW - 4, 1, '#0055ff');
        // 屋上空調ユニットと照明塔
        px(hubLeft + 14, topY - 5, 10, 3, wallShade);
        px(hubLeft + 34, topY - 4, 8, 2, wallShade);
        px(hubLeft + 62, topY - 5, 12, 3, wallShade);
        // ヤード照明塔
        const mastX = hubLeft + 6;
        px(mastX, topY - 14, 1, 14, fascia);
        px(mastX - 2, topY - 15, 5, 2, fascia);
        if (glow > 0.25) {
            px(mastX - 2, topY - 14, 5, 1, '#fff6cc');
            g.fillStyle = `rgba(255, 244, 200, ${glow * 0.16})`;
            g.fillRect(mastX - 8, GROUND_Y - 2, 17, 5);
        }
        // 荷役バース（4箇所）とステータスLED
        for (let i = 0; i < 4; i++) {
            const dx = hubLeft + 10 + i * 19;
            const isLoading = i === 1 || i === 3;
            px(dx, GROUND_Y - 10, 12, 10, '#182032');
            // 軒先庇
            px(dx - 1, GROUND_Y - 11, 14, 1, fascia);
            // バース上部ランプ（夜間は荷役灯が点く）
            if (glow > 0.2) {
                px(dx + 2, GROUND_Y - 10, 8, 1, '#ffe8a3');
                if (isLoading) {
                    g.fillStyle = `rgba(255, 232, 163, ${glow * 0.24})`;
                    g.fillRect(dx, GROUND_Y - 9, 12, 9);
                }
            }
            // 空き/荷役中LEDインジケータ
            px(dx + 13, GROUND_Y - 9, 2, 2, isLoading ? '#f59e0b' : '#22c55e');
        }
        // バース2に接車中の10tトラック（荷役中）
        const dockTruckX = hubLeft + 25;
        px(dockTruckX, GROUND_Y - 7, 17, 7, shadeColor('#f8fafc', Math.max(0.68, light), 0));
        px(dockTruckX + 1, GROUND_Y - 4, 15, 1, '#0055ff');
        px(dockTruckX + 17, GROUND_Y - 6, 5, 6, shadeColor('#e2e8f0', Math.max(0.68, light), 0));
        px(dockTruckX + 19, GROUND_Y - 5, 2, 2, '#1e293b');
        px(dockTruckX + 3, GROUND_Y, 2, 1, '#0f172a');
        px(dockTruckX + 13, GROUND_Y, 2, 1, '#0f172a');
        px(dockTruckX + 19, GROUND_Y, 2, 1, '#0f172a');
        // 倉庫左側の積み上げISOコンテナ群
        const contX = hubLeft - 36;
        if (contX + 34 > 0) {
            const drawContainer = (x, y, w, col) => {
                const c = shadeColor(col, Math.max(0.5, light), warm * 0.2);
                const cDark = shadeColor('#1e293b', Math.max(0.5, light), 0);
                px(x, y, w, 7, c);
                for (let rx = x + 2; rx < x + w - 1; rx += 3) {
                    px(rx, y + 1, 1, 5, cDark);
                }
            };
            drawContainer(contX, GROUND_Y - 7, 16, '#0055ff');
            drawContainer(contX + 17, GROUND_Y - 7, 16, '#b9382c');
            drawContainer(contX + 4, GROUND_Y - 14, 16, '#0f766e');
        }
        // 荷役ヤードを行き来するフォークリフト（往復アニメ）
        const forkPhase = Math.sin(t * 0.55);
        const forkX = hubLeft + 52 + forkPhase * 12;
        const forkDir = Math.cos(t * 0.55) >= 0 ? 1 : -1;
        const forkY = GROUND_Y + 3;
        px(forkX, forkY - 4, 5, 3, shadeColor('#eab308', Math.max(0.7, light), 0));
        px(forkX + (forkDir > 0 ? 1 : 2), forkY - 6, 2, 2, '#1e293b'); // 運転席フレーム
        // マスト＆パレット
        const mastPos = forkDir > 0 ? forkX + 5 : forkX - 1;
        px(mastPos, forkY - 6, 1, 5, '#475569');
        px(mastPos + (forkDir > 0 ? 1 : -3), forkY - 3, 3, 2, shadeColor('#d97706', Math.max(0.65, light), 0));
        px(forkX + 1, forkY - 1, 1, 1, '#0f172a');
        px(forkX + 3, forkY - 1, 1, 1, '#0f172a');
        if (glow > 0.25 && Math.floor(t * 4) % 2 === 0) {
            px(forkX + 2, forkY - 7, 1, 1, '#f59e0b'); // 回転灯
        }
    }
    /** 中央〜右側：駿河湾SA（サービスエリア施設・大型車空き表示・休憩ドライバー） */
    function drawServiceArea(t, light, warm, glow) {
        const cx = Math.floor(W / 2);
        const saW = 74;
        const saLeft = cx - 22;
        const saRight = saLeft + saW;
        const topY = GROUND_Y - 18;
        const wall = shadeColor('#e8ecf2', Math.max(0.55, light), warm * 0.35);
        const wood = shadeColor('#9c6b43', Math.max(0.5, light), warm * 0.45);
        const roof = shadeColor('#273349', Math.max(0.45, light), 0);
        const roofHi = shadeColor('#475569', Math.max(0.5, light), 0);
        const winDark = '#233146';
        const winWarm = '#ffe29a';
        // SA 建物本体（モダンな片流れ・大庇デザイン）
        px(saLeft, topY + 2, saW, 16, wall);
        // 木調の軒天井と水平キャノピー（大庇）
        px(saLeft - 4, topY, saW + 8, 2, roof);
        px(saLeft - 2, topY - 1, saW + 4, 1, roofHi);
        px(saLeft - 3, topY + 2, saW + 6, 2, wood);
        // 中央の緩やかな傾斜屋根アクセント
        px(saLeft + 10, topY - 3, saW - 20, 2, roof);
        px(saLeft + 14, topY - 4, saW - 28, 1, roofHi);
        // フードコート・ドライバー休憩ラウンジの広いガラス窓
        const isLit = glow > 0.2;
        for (let wx = saLeft + 4; wx < saRight - 6; wx += 10) {
            // 中央エントランスは後で描く
            if (wx >= saLeft + 28 && wx <= saLeft + 42)
                continue;
            px(wx, topY + 6, 8, 8, isLit ? winWarm : winDark);
            px(wx, topY + 6, 8, 1, roofHi);
            // 窓内のテーブル・人影シルエット
            if (isLit) {
                px(wx + 2, topY + 11, 4, 3, '#c89d54');
            }
        }
        // 中央エントランス自動ドア＋暖かい照明
        const entX = saLeft + 30;
        px(entX, topY + 5, 14, 13, isLit ? '#fff0bd' : '#334155');
        px(entX + 6, topY + 5, 2, 13, '#64748b'); // ドア枠
        px(entX - 1, topY + 4, 16, 1, '#0055ff'); // SA エントランスアクセント
        // 軒下ダウンライト（夕暮れ〜夜間）
        if (glow > 0.25) {
            for (let lx = saLeft; lx < saRight; lx += 8) {
                px(lx, topY + 3, 2, 1, '#fff6cc');
            }
            g.fillStyle = `rgba(255, 226, 154, ${glow * 0.22})`;
            g.fillRect(saLeft - 2, GROUND_Y, saW + 4, 3);
        }
        // 自販機コーナー（SA右脇、夜間に明るく光る）
        const vmX = saRight + 2;
        if (vmX + 10 < W) {
            px(vmX, GROUND_Y - 8, 4, 8, shadeColor('#f8fafc', Math.max(0.65, light), 0));
            px(vmX + 1, GROUND_Y - 7, 2, 4, glow > 0.2 ? '#fef08a' : '#38bdf8');
            px(vmX + 5, GROUND_Y - 8, 4, 8, shadeColor('#e2e8f0', Math.max(0.65, light), 0));
            px(vmX + 6, GROUND_Y - 7, 2, 4, glow > 0.2 ? '#bae6fd' : '#ef4444');
        }
        // 日本の高速道路グリーン SA 看板 ＆ 大型車満空LED表示板（RestPilot の象徴）
        const signX = saLeft - 14;
        if (signX > 2) {
            px(signX + 4, GROUND_Y - 24, 2, 24, shadeColor('#475569', Math.max(0.5, light), 0));
            // 緑のSAサインボード
            px(signX, GROUND_Y - 26, 11, 8, '#0f7648');
            px(signX + 1, GROUND_Y - 25, 9, 6, '#15803d');
            // 白い「SA / P」ピクセル表記
            px(signX + 2, GROUND_Y - 24, 3, 1, '#ffffff');
            px(signX + 2, GROUND_Y - 22, 3, 1, '#ffffff');
            px(signX + 7, GROUND_Y - 24, 2, 4, '#ffffff');
            // 満空LED表示（「大型 空」エメラルド点灯）
            const heroInBay = t >= 8 && t < 49;
            px(signX + 1, GROUND_Y - 17, 9, 4, '#0f172a');
            px(signX + 2, GROUND_Y - 16, 2, 2, '#38bdf8'); // 大型アイコン
            px(signX + 6, GROUND_Y - 16, 3, 2, heroInBay ? '#34d399' : '#22c55e'); // 空きOKランプ
        }
        // SA両脇の植栽（松・常緑樹）
        const leaf = shadeColor('#2d5a3c', light, warm * 0.4);
        const leafHi = shadeColor('#437a52', light, warm * 0.5);
        const trunk = shadeColor('#524234', light, 0);
        for (const dx of [-58, -42, 68, 82]) {
            const tx = cx + dx;
            if (tx < 2 || tx > W - 8)
                continue;
            px(tx + 2, GROUND_Y - 4, 2, 4, trunk);
            px(tx, GROUND_Y - 9, 6, 5, leaf);
            px(tx + 1, GROUND_Y - 11, 4, 2, leafHi);
        }
        // SA駐車場の両端街灯（駐車トラックのシルエットに重ならない位置）
        const poleCol = shadeColor('#334155', Math.max(0.5, light), 0);
        for (const dx of [-63, 62]) {
            const lx = cx + dx;
            if (lx < 4 || lx > W - 4)
                continue;
            px(lx, BARRIER_Y - 15, 1, 15, poleCol);
            px(lx - 1, BARRIER_Y - 16, 3, 1, poleCol);
            if (glow > 0.25) {
                px(lx - 1, BARRIER_Y - 15, 3, 1, '#ffe89c');
                g.fillStyle = `rgba(255, 232, 156, ${glow * 0.18})`;
                g.fillRect(lx - 6, BARRIER_Y - 3, 13, 3);
            }
        }
    }
    /** 右側：高速道路オーバーヘッド標識ゲート（ETC・方面案内） */
    function drawHighwayGantry(light, glow) {
        const cx = Math.floor(W / 2);
        const gx = cx + 116;
        if (gx > W - 8)
            return;
        const steel = shadeColor('#64748b', Math.max(0.45, light), 0);
        const steelDark = shadeColor('#334155', Math.max(0.45, light), 0);
        // 門型トラス支柱
        px(gx, GROUND_Y - 22, 2, 22 + (BARRIER_Y - GROUND_Y), steel);
        px(gx + 2, GROUND_Y - 22, 1, 22 + (BARRIER_Y - GROUND_Y), steelDark);
        px(gx + 44, GROUND_Y - 22, 2, 22 + (BARRIER_Y - GROUND_Y), steel);
        // 横梁トラス
        px(gx, GROUND_Y - 22, 46, 2, steel);
        px(gx, GROUND_Y - 19, 46, 1, steelDark);
        for (let x = gx + 3; x < gx + 43; x += 5) {
            px(x, GROUND_Y - 20, 1, 1, steel);
        }
        // 緑の高速道路方面案内板（新東名・名古屋/岐阜羽島方面）
        px(gx + 6, GROUND_Y - 25, 22, 8, '#0f7648');
        px(gx + 7, GROUND_Y - 24, 20, 6, '#15803d');
        px(gx + 9, GROUND_Y - 23, 8, 1, '#ffffff');
        px(gx + 9, GROUND_Y - 21, 14, 1, '#ffffff');
        px(gx + 23, GROUND_Y - 23, 2, 3, '#fde047'); // IC番号バッジ
        // ETC レーン紫・青サイン
        px(gx + 31, GROUND_Y - 24, 10, 6, '#4338ca');
        px(gx + 32, GROUND_Y - 23, 8, 4, glow > 0.25 ? '#6366f1' : '#4f46e5');
        px(gx + 33, GROUND_Y - 22, 6, 1, '#ffffff');
    }
    /** トラック・物流車両の共通ピクセルスプライト描画 */
    function drawTruck(x, wheelY, dir, kind, accent, bodyHex, light, glow, opts) {
        const body = shadeColor(bodyHex, Math.max(0.68, light), 0);
        const bodyShade = shadeColor('#cbd5e1', Math.max(0.55, light), 0);
        const cabCol = shadeColor('#e8edf4', Math.max(0.68, light), 0);
        const glass = '#1e293b';
        const tire = '#0f172a';
        const rim = '#64748b';
        const headlightsOn = !opts?.lightsOff && glow > 0.22;
        if (kind === 'patrol') {
            // NEXCO 風 道路パトロールカー（黄色＋回転灯）
            const w = 13;
            const y = wheelY;
            px(x, y - 4, w, 3, body);
            px(x + 3, y - 6, 7, 2, body);
            px(x + 4, y - 5, 5, 1, glass);
            px(x, y - 2, w, 1, '#ffffff');
            px(x + 2, y - 1, 2, 1, tire);
            px(x + 9, y - 1, 2, 1, tire);
            // 黄色回転灯
            const blink = Math.floor((opts?.t ?? 0) * 6) % 2 === 0;
            px(x + 5, y - 7, 3, 1, blink ? '#fef08a' : '#d97706');
            if (headlightsOn) {
                if (dir === 1) {
                    px(x + w, y - 3, 3, 1, '#fff3b0');
                    px(x - 1, y - 3, 1, 1, '#ef4444');
                }
                else {
                    px(x - 3, y - 3, 3, 1, '#fff3b0');
                    px(x + w, y - 3, 1, 1, '#ef4444');
                }
            }
            return;
        }
        if (kind === 'box4t') {
            // 4t 中型配送トラック（全長 20px）
            const boxW = 14;
            const cabW = 6;
            const bx = dir === 1 ? x : x + cabW;
            const cxPos = dir === 1 ? x + boxW : x;
            // 荷台
            px(bx, wheelY - 7, boxW, 6, body);
            px(bx, wheelY - 2, boxW, 1, bodyShade);
            px(bx + 1, wheelY - 5, boxW - 2, 1, accent);
            // キャブ
            px(cxPos, wheelY - 6, cabW, 5, cabCol);
            px(cxPos + (dir === 1 ? 3 : 1), wheelY - 5, 2, 2, glass);
            // タイヤ
            px(x + 3, wheelY - 1, 2, 1, tire);
            px(x + 15, wheelY - 1, 2, 1, tire);
            drawVehicleLights(x, wheelY, boxW + cabW, dir, headlightsOn, opts?.hazard, opts?.t);
            return;
        }
        if (kind === 'container') {
            // 40ft 海上コンテナトレーラー（全長 33px）
            const contW = 24;
            const cabW = 7;
            const bx = dir === 1 ? x : x + cabW + 2;
            const cxPos = dir === 1 ? x + contW + 2 : x;
            const contCol = shadeColor(accent, Math.max(0.55, light), 0);
            const contRib = shadeColor('#0f172a', Math.max(0.5, light), 0);
            // シャーシ
            px(bx, wheelY - 2, contW + 2, 1, '#334155');
            // ISO コンテナ本体（波形リブ付き）
            px(bx, wheelY - 9, contW, 7, contCol);
            for (let rx = bx + 2; rx < bx + contW - 1; rx += 3) {
                px(rx, wheelY - 8, 1, 5, contRib);
            }
            // トラクタヘッド（風防付き）
            px(cxPos, wheelY - 7, cabW, 6, body);
            px(cxPos + (dir === 1 ? 1 : 2), wheelY - 8, 4, 1, body); // ルーフ風防
            px(cxPos + (dir === 1 ? 4 : 1), wheelY - 6, 2, 2, glass);
            // 多軸タイヤ（後部2軸 + トラクタ2軸）
            const wheels = dir === 1 ? [3, 6, 26, 30] : [2, 6, 26, 29];
            for (const wx of wheels) {
                px(x + wx, wheelY - 1, 2, 1, tire);
                px(x + wx, wheelY - 2, 1, 1, rim);
            }
            drawVehicleLights(x, wheelY, contW + cabW + 2, dir, headlightsOn, opts?.hazard, opts?.t);
            return;
        }
        // 10t 大型ウイング車 / 冷凍車（全長 28px）
        const boxW = 20;
        const cabW = 7;
        const bx = dir === 1 ? x : x + cabW + 1;
        const cxPos = dir === 1 ? x + boxW + 1 : x;
        // 荷台
        px(bx, wheelY - 9, boxW, 8, body);
        px(bx, wheelY - 2, boxW, 1, bodyShade);
        px(bx + 1, wheelY - 6, boxW - 2, 1, accent);
        if (kind === 'wing10t') {
            // ウイング開閉ライン
            px(bx + 1, wheelY - 8, boxW - 2, 1, bodyShade);
        }
        else {
            // 冷凍機ユニット（荷台前部上端）
            const unitX = dir === 1 ? bx + boxW - 3 : bx;
            px(unitX, wheelY - 9, 3, 2, '#94a3b8');
            px(unitX + 1, wheelY - 9, 1, 1, '#38bdf8');
        }
        // 大型キャブ + ルーフ風防
        px(cxPos, wheelY - 7, cabW, 6, cabCol);
        px(cxPos + (dir === 1 ? 0 : 2), wheelY - 8, 5, 1, cabCol);
        px(cxPos + (dir === 1 ? 4 : 1), wheelY - 6, 2, 2, glass);
        // タイヤ（大型3軸）
        const wheels = dir === 1 ? [3, 6, 23] : [3, 20, 23];
        for (const wx of wheels) {
            px(x + wx, wheelY - 1, 2, 1, tire);
        }
        // 夜間ルーフマーカーランプ
        if (glow > 0.25) {
            px(bx + 1, wheelY - 9, 1, 1, '#fde047');
            px(bx + boxW - 2, wheelY - 9, 1, 1, '#fde047');
        }
        drawVehicleLights(x, wheelY, boxW + cabW + 1, dir, headlightsOn, opts?.hazard, opts?.t);
    }
    /** ヘッドライトビーム・テールランプ・ハザード点滅 */
    function drawVehicleLights(x, wheelY, totalW, dir, headlightsOn, hazard, t) {
        if (hazard && Math.floor((t ?? 0) * 4) % 2 === 0) {
            px(x - 1, wheelY - 3, 1, 1, '#f59e0b');
            px(x + totalW, wheelY - 3, 1, 1, '#f59e0b');
        }
        if (!headlightsOn)
            return;
        if (dir === 1) {
            px(x + totalW, wheelY - 3, 2, 1, '#fff6cc');
            g.fillStyle = 'rgba(255, 246, 204, 0.44)';
            g.fillRect(Math.round(x + totalW + 2), Math.round(wheelY - 3), 5, 1);
            g.fillStyle = 'rgba(255, 246, 204, 0.24)';
            g.fillRect(Math.round(x + totalW + 2), Math.round(wheelY - 4), 12, 3);
            px(x - 1, wheelY - 3, 1, 1, '#ef4444');
        }
        else {
            px(x - 2, wheelY - 3, 2, 1, '#fff6cc');
            g.fillStyle = 'rgba(255, 246, 204, 0.44)';
            g.fillRect(Math.round(x - 7), Math.round(wheelY - 3), 5, 1);
            g.fillStyle = 'rgba(255, 246, 204, 0.24)';
            g.fillRect(Math.round(x - 14), Math.round(wheelY - 4), 12, 3);
            px(x + totalW, wheelY - 3, 1, 1, '#ef4444');
        }
    }
    /** SA 大型車駐車マスの休憩トラック ＆ RestPilot 主役トラックの休憩サイクル */
    function drawServiceAreaTrucks(t, light, glow) {
        const cx = Math.floor(W / 2);
        const bayY = GROUND_Y + 12; // y = 88（SA建物と高速道路ガードレールの間）
        // Bay 1（左マス）：常駐休憩中の 10t 冷凍車
        const bay1X = cx - 52;
        if (bay1X > -20) {
            drawTruck(bay1X, bayY, 1, 'reefer10t', '#38bdf8', '#f1f5f9', light, glow, {
                parked: true,
                lightsOff: true,
                t,
            });
        }
        // Bay 3（右マス）：休憩中の 4t 配送トラック
        const bay3X = cx + 23;
        if (bay3X < W + 10) {
            drawTruck(bay3X, bayY, 1, 'box4t', '#10b981', '#f8fafc', light, glow, {
                parked: true,
                lightsOff: true,
                t,
            });
        }
        // Bay 2（中央マス）：RestPilot 主役 10t ウイング車の「入庫 → 休憩 → リフレッシュ出発」サイクル
        const targetBayX = cx - 15;
        let heroX = targetBayX;
        let lightsOff = false;
        let hazard = false;
        let visible = true;
        if (t < 8) {
            // 0..8秒：左からSA減速レーンへ入り、駐車マスに滑らかに停車
            const p = smooth(ramp(t, 0, 8));
            heroX = mix(-36, targetBayX, p);
            hazard = t > 6.2;
        }
        else if (t < 48) {
            // 8..48秒：SA大型車マスで安全に休憩（ヘッドライト消灯）
            heroX = targetBayX;
            lightsOff = true;
            hazard = t < 10.0 || t > 46.5;
        }
        else if (t < 58) {
            // 48..58秒：休憩完了・再出発（右の本線合流レーンへ加速）
            const p = smooth(ramp(t, 48, 58));
            heroX = mix(targetBayX, W + 24, p);
        }
        else {
            visible = false;
        }
        if (visible) {
            drawTruck(heroX, bayY, 1, 'wing10t', '#0055ff', '#ffffff', light, glow, {
                parked: lightsOff,
                lightsOff,
                hazard,
                t,
            });
        }
        // 休憩するドライバーの歩行アニメーション（キャブ ↔ SA入口）
        const cabDoorX = targetBayX + 24;
        const saEntranceX = cx + 14;
        if (t >= 10 && t < 15) {
            const p = ramp(t, 10, 15);
            const dx = mix(cabDoorX, saEntranceX, p);
            const dy = mix(bayY - 1, GROUND_Y + 2, p);
            drawDriverFigure(dx, dy, t);
        }
        else if (t >= 41 && t < 46) {
            const p = ramp(t, 41, 46);
            const dx = mix(saEntranceX, cabDoorX, p);
            const dy = mix(GROUND_Y + 2, bayY - 1, p);
            drawDriverFigure(dx, dy, t);
        }
        // 休憩中の穏やかな RestPilot ステータスドット（駐車マスの路面センサー風）
        if (t >= 8 && t < 48) {
            const pulse = 0.55 + 0.45 * Math.sin(t * 2.6);
            g.fillStyle = `rgba(0, 85, 255, ${pulse * 0.85})`;
            g.fillRect(Math.round(targetBayX + 12), bayY + 1, 4, 1);
        }
    }
    /** SA へ向かう・戻るトラックドライバーの小さなピクセル人物 */
    function drawDriverFigure(x, y, t) {
        const step = Math.floor(t * 6) % 2;
        px(x, y - 4, 2, 1, '#e8be9e'); // 頭
        px(x, y - 3, 2, 2, '#1d4ed8'); // 作業ブルゾン（ブルー）
        px(x + (step ? 0 : 1), y - 1, 1, 1, '#1e293b'); // 足
    }
    /** 前面の4車線高速道路を行き交うトラック群 */
    function drawHighwayTraffic(t, light, glow) {
        const cx = Math.floor(W / 2);
        const span = W + 160;
        const laneConfig = {
            w1: { wheelY: ROAD_TOP + 4, dir: -1 },
            w2: { wheelY: ROAD_TOP + 9, dir: -1 },
            e1: { wheelY: MEDIAN_Y + 5, dir: 1 },
            e2: { wheelY: MEDIAN_Y + 10, dir: 1 },
        };
        // 高速道路ガードレール沿いの街灯（SA駐車トラック正面を避けて配置）
        const poleCol = shadeColor('#334155', Math.max(0.45, light), 0);
        for (let x = 22; x < W - 12; x += 56) {
            if (x > cx - 60 && x < cx + 56)
                continue;
            px(x, BARRIER_Y - 11, 1, 11, poleCol);
            px(x, BARRIER_Y - 12, 3, 1, poleCol);
            if (glow > 0.25) {
                px(x + 2, BARRIER_Y - 11, 2, 1, '#ffd98a');
                g.fillStyle = `rgba(255, 217, 138, ${glow * 0.18})`;
                g.fillRect(x - 3, ROAD_TOP, 10, 4);
            }
        }
        // 奥の車線から手前の車線へ順に描画（重なり順を自然に保つ）
        const order = ['w1', 'w2', 'e1', 'e2'];
        for (const lane of order) {
            const cfg = laneConfig[lane];
            for (const v of HIGHWAY_TRAFFIC) {
                if (v.lane !== lane)
                    continue;
                const raw = (t * v.speed + v.offset) % span;
                const x = cfg.dir === 1 ? raw - 60 : span - raw - 60;
                drawTruck(x, cfg.wheelY, cfg.dir, v.kind, v.accent, v.body ?? '#f8fafc', light, glow, { t });
            }
        }
    }
    function render(rawT) {
        const t = ((rawT % LOOP) + LOOP) % LOOP;
        drawBackdrop(t);
        g.drawImage(backdrop, 0, 0);
        const { light, warm, glow } = skyAt(t);
        drawLogisticsHub(t, light, warm, glow);
        drawServiceArea(t, light, warm, glow);
        drawHighwayGantry(light, glow);
        drawServiceAreaTrucks(t, light, glow);
        drawHighwayTraffic(t, light, glow);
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
