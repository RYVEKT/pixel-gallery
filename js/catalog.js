import * as waterloo from './scenes/waterloo.js';
import * as sekigahara from './scenes/sekigahara.js';
import * as gomisenso from './scenes/gomisenso.js';
import * as logisticsCorridor from './scenes/logisticsCorridor.js';
import * as taxiScene from './scenes/taxiScene.js';
import * as tokyoStation from './scenes/tokyoStation.js';
import * as juken from './scenes/juken.js';
import * as pearlHarbor from './scenes/pearlHarbor.js?v=20261221-6';
import * as anpo from './scenes/anpo.js?v=20261221-6';
import * as yasuda from './scenes/yasuda.js?v=20261221-6';
import * as sanrizuka from './scenes/sanrizuka.js?v=20261221-6';
import * as kigen2600 from './scenes/kigen2600.js?v=20261221-7';
import * as ageo from './scenes/ageo.js?v=20261221-8';
import * as tsushima from './scenes/tsushima.js?v=20261221-9';
import * as waterlooAscii from './ascii/waterloo.js?v=20261222-1';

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
  {
    id: 'pearl-harbor',
    number: '08',
    title: '真珠湾攻撃',
    caption: 'Pearl Harbor, 1941.12.07',
    description:
      '1941年12月7日のオアフ島真珠湾。静かな朝の水面に航空編隊が迫り、フォード島と戦艦列から黒煙と炎が昇り、夕暮れまで長い煙がたなびく。',
    ariaLabel: '真珠湾攻撃のピクセルアニメーション',
    stillTime: 24.0,
    module: pearlHarbor,
  },
  {
    id: 'anpo',
    number: '09',
    title: '安保闘争',
    caption: 'Anpo Protests, Tokyo 1960.06.15',
    description:
      '1960年6月15日の国会議事堂南通用門前。午後の集結から夕焼け、夜の投光器と放水と揺れる提灯を経て、静まり返る深夜までの記録。',
    ariaLabel: '安保闘争のピクセルアニメーション',
    stillTime: 34.0,
    module: anpo,
  },
  {
    id: 'yasuda',
    number: '10',
    title: '東大安田講堂事件',
    caption: 'Yasuda Auditorium, 1969.01.18–19',
    description:
      '冬の銀杏並木が揺れる本郷に、放水の白い弧と催涙ガスの白煙が立ち昇る。夜を照らす投光器の光がみぞれの午後に静まり、時計台に静寂が戻る。',
    ariaLabel: '東大安田講堂事件のピクセルアニメーション',
    stillTime: 19.0,
    module: yasuda,
  },
  {
    id: 'sanrizuka',
    number: '11',
    title: '三里塚闘争',
    caption: 'Sanrizuka, Narita 1971–1978',
    description:
      '朝霧の北総台地に農家の屋根と妨害鉄塔、並ぶA滑走路と管制塔。日中の白煙と対峙を越え、夕暮れを離陸する機影の脇に、畑の灯りがなお残る。',
    ariaLabel: '三里塚闘争のピクセルアニメーション',
    stillTime: 46.0,
    module: sanrizuka,
  },
  {
    id: 'kigen2600',
    number: '12',
    title: '紀元二千六百年式典',
    caption: 'Imperial Year 2600 Ceremony, 1940.11.10',
    description:
      '昭和15年秋晴れの皇居外苑にそびえる光華殿と紅白幕の回廊。祝賀の小旗の波と編隊飛行を経て、夜は「2600」の電飾と提灯行列がお濠に映る。',
    ariaLabel: '紀元二千六百年式典のピクセルアニメーション',
    stillTime: 52.0,
    module: kigen2600,
  },
  {
    id: 'ageo',
    number: '13',
    title: '上尾事件',
    caption: 'Ageo Incident, JNR Takasaki Line 1973.03.13',
    description:
      '赤信号のまま動かない湘南色の高崎線電車と、ホームから線路へ溢れ出す通勤客の波。機動隊バスと大宮行き代行バスの往来を経て、夕暮れに青信号が灯る。',
    ariaLabel: '上尾事件のピクセルアニメーション',
    stillTime: 20.0,
    module: ageo,
  },
  {
    id: 'tsushima',
    number: '14',
    title: '日本海海戦',
    caption: 'Battle of Tsushima, 1905.05.27',
    description:
      '白波うねる対馬海峡に、Z旗を掲げる戦艦三笠と黄煙突のバルチック艦隊が対峙する。砲火と高い水柱、夕焼けを経て、夜は探照灯と水雷艇の航跡が海面を走る。',
    ariaLabel: '日本海海戦のピクセルアニメーション',
    stillTime: 24.0,
    module: tsushima,
  },
];

export const ASCII_ARTWORKS = [
  {
    id: 'waterloo-ascii',
    number: '01',
    title: 'ワーテルローの戦い',
    caption: 'Waterloo, 1815.06.18 — ASCII',
    description:
      '西側から望む戦場の一日を等幅アスキーアートで再構成。左に連合軍、右にフランス軍、奥からプロイセン軍が進軍し、砲煙と騎兵突撃の果てに夕闇が降りる。',
    ariaLabel: 'ワーテルローの戦いのアスキーアートアニメーション',
    stillTime: 33.6,
    renderMode: 'ascii',
    module: waterlooAscii,
  },
];
