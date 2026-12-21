import * as waterloo from './scenes/waterloo.js';
import * as sekigahara from './scenes/sekigahara.js';
import * as gomisenso from './scenes/gomisenso.js';
import * as logisticsCorridor from './scenes/logisticsCorridor.js';
import * as taxiScene from './scenes/taxiScene.js';
import * as tokyoStation from './scenes/tokyoStation.js';
import * as juken from './scenes/juken.js';

export const ARTWORKS = [
  {
    id: 'waterloo',
    number: '01',
    title: 'ワーテルローの戦い',
    caption: 'Waterloo, 1815.06.18',
    description:
      '西側から望む戦場の一日。左に連合軍、右にフランス軍、奥からプロイセン軍が進軍し、砲煙と騎兵突撃の果てに夕闇が降りる。',
    ariaLabel: 'ワーテルローの戦いのピクセルアニメーション',
    stillTime: 33.6,
    module: waterloo,
  },
  {
    id: 'sekigahara',
    number: '02',
    title: '関ヶ原の戦い',
    caption: 'Sekigahara, 1600.10.21',
    description:
      '慶長5年、朝霧に包まれた関ヶ原。笹尾山の西軍、陣場野の東軍、松尾山の小早川隊が対峙し、霧の晴れ間とともに戦局が動く。',
    ariaLabel: '関ヶ原の戦いのピクセルアニメーション',
    stillTime: 44.2,
    module: sekigahara,
  },
  {
    id: 'gomisenso',
    number: '03',
    title: '東京ごみ戦争',
    caption: 'Tokyo Garbage War, 1973.05.22',
    description:
      '1973年の東京、朝から夕暮れまで。連絡橋の清掃車列と15号地搬入口の封鎖、自区内処理の稼働を経て、埋立地は緑の夢の島公園へと生まれ変わる。',
    ariaLabel: '東京ごみ戦争のピクセルアニメーション',
    stillTime: 24.0,
    module: gomisenso,
  },
  {
    id: 'logistics-corridor',
    number: '04',
    title: '東名・駿河湾SA ＆ 物流回廊',
    caption: 'Tomei Corridor, Suruga Bay SA',
    description:
      '富士山を望む高速道路と大型物流拠点。4車線を行き交うトラック群と、駿河湾SAの駐車マスで休憩をとる10tウイング車の一日。',
    ariaLabel: '東名高速道路・駿河湾SAと物流回廊のピクセルアニメーション',
    stillTime: 44.5,
    module: logisticsCorridor,
  },
  {
    id: 'taxi-scene',
    number: '05',
    title: '東京のタクシー隔日勤務と事前休憩',
    caption: 'Tokyo Night Shift, Taxi',
    description:
      '朝7時半の出庫から深夜2時の帰庫まで。営業所、都心駅前のタクシー乗り場、静かな休憩所をめぐる東京のタクシーの一勤務。',
    ariaLabel: '東京のタクシー隔日勤務と事前休憩のピクセルアニメーション',
    stillTime: 44.5,
    module: taxiScene,
  },
  {
    id: 'tokyo-station',
    number: '06',
    title: '東京駅とその周辺風景',
    caption: 'Tokyo Station, Marunouchi',
    description:
      '行幸通りから望む赤レンガの東京駅丸の内駅舎。背後の高層ビル群と高架を走る新幹線、広場と通りの往来が朝から夜景へ移ろう。',
    ariaLabel: '東京駅とその周辺風景のピクセルアニメーション',
    stillTime: 42.0,
    module: tokyoStation,
  },
  {
    id: 'juken',
    number: '07',
    title: '日本の受験戦争',
    caption: 'Juken Senso, Tokyo 2026.02.25',
    description:
      '2月25日、国公立大学前期試験の一日。深夜の勉強部屋と始発電車、赤門と時計台の校舎、合格発表と胴上げの広場までを描く。',
    ariaLabel: '日本の受験戦争のピクセルアニメーション',
    stillTime: 44.0,
    module: juken,
  },
];
