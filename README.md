# RYVEKT Pixel Gallery

RYVEKT の各サイトのフッターに収録してきた 64 秒ループ・Canvas 2D ピクセルアニメーションのギャラリーサイトです。現行サイトに掲載中の 5 作品に加え、過去の刷新前バージョン 2 作品を合わせた全 7 作品を収録しています。

**Live URL**: https://ryvekt.github.io/pixel-gallery/

## 収録作品（全 7 作品）

| # | 作品名 | キャプション | 状態 | 掲載元・履歴 |
|---|---|---|---|---|
| 01 | ワーテルローの戦い | `Waterloo, 1815.06.18` | 現行 | RYVEKT Web (`RYVEKT/ryvekt-web`) |
| 02 | 関ヶ原の戦い | `Sekigahara, 1600.10.21` | 現行 | Floor OS (`RYVEKT/floor-os`, PR #12) |
| 03 | 東京ごみ戦争 | `Tokyo Garbage War, 1973.05.22` | 現行 | LIFE OS (`RYVEKT/life-os`, PR #6) |
| 04 | 東名・駿河湾SA ＆ 物流回廊 | `Tomei Corridor, Suruga Bay SA` | 現行 | RestPilot v2 (`RYVEKT/restpilot-v2`, PR #10) |
| 05 | 東京のタクシー隔日勤務と事前休憩 | `Tokyo Night Shift, Taxi` | 現行 | RestPilot Taxi (`RYVEKT/restpilot-taxi`, PR #7) |
| 06 | 東京駅とその周辺風景 | `Tokyo Station, Marunouchi` | アーカイブ | RestPilot v2 旧版（PR #9 → PR #10 で刷新） |
| 07 | 日本の受験戦争 | `Juken Senso, Tokyo 2026.02.25` | アーカイブ | RestPilot Taxi 旧版（PR #4 → PR #7 で刷新） |

## 機能

- **タイムラインスクラバー**: すべてのシーンが時刻 `t`（0〜64秒）の純関数で描画されているため、任意の時刻へリアルタイムにシーク可能
- **見どころチャプター**: 各作品の象徴的なシーンへワンクリックでジャンプ
- **再生速度切替**: `0.5×` / `1×` / `2×`
- **シアター拡大モード**: `#0A1230` のフルスクリーン表示とキーボード操作（`Space`, `←/→`, `[/]`, `Esc`）
- **フィルタ＆省電力**: 現行 / アーカイブ絞り込み、`IntersectionObserver` による画面内のみ描画、`prefers-reduced-motion` 対応

## 技術・ライセンスメモ

- ビルド不要の静的 HTML / CSS / ES Modules 構成（GitHub Pages `main` ブランチ `/` より直接配信）
- 公開リポジトリのため、フォントはオープンソースの `Inter` / `Noto Sans JP` / `Space Grotesk` / `JetBrains Mono` のみを使用
