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
    status: 'current',
    caption: 'Waterloo, 1815.06.18',
    ariaLabel: 'ワーテルローの戦いのピクセルアニメーション',
    stillTime: 33.6,
    module: waterloo,
  },
  {
    id: 'sekigahara',
    number: '02',
    status: 'current',
    caption: 'Sekigahara, 1600.10.21',
    ariaLabel: '関ヶ原の戦いのピクセルアニメーション',
    stillTime: 44.2,
    module: sekigahara,
  },
  {
    id: 'gomisenso',
    number: '03',
    status: 'current',
    caption: 'Tokyo Garbage War, 1973.05.22',
    ariaLabel: '東京ごみ戦争のピクセルアニメーション',
    stillTime: 24.0,
    module: gomisenso,
  },
  {
    id: 'logistics-corridor',
    number: '04',
    status: 'current',
    caption: 'Tomei Corridor, Suruga Bay SA',
    ariaLabel: '東名高速道路・駿河湾SAと物流回廊のピクセルアニメーション',
    stillTime: 44.5,
    module: logisticsCorridor,
  },
  {
    id: 'taxi-scene',
    number: '05',
    status: 'current',
    caption: 'Tokyo Night Shift, Taxi',
    ariaLabel: '東京のタクシー隔日勤務と事前休憩のピクセルアニメーション',
    stillTime: 44.5,
    module: taxiScene,
  },
  {
    id: 'tokyo-station',
    number: '06',
    status: 'archive',
    caption: 'Tokyo Station, Marunouchi',
    ariaLabel: '東京駅とその周辺風景のピクセルアニメーション',
    stillTime: 42.0,
    module: tokyoStation,
  },
  {
    id: 'juken',
    number: '07',
    status: 'archive',
    caption: 'Juken Senso, Tokyo 2026.02.25',
    ariaLabel: '日本の受験戦争のピクセルアニメーション',
    stillTime: 44.0,
    module: juken,
  },
];
