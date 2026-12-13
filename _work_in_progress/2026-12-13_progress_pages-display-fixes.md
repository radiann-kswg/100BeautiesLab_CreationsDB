# 進捗: GitHub Pages 表示不具合の洗い出しと修正（2026-12-13）

ブランチ: `develop` / 観点: break-ui・mobile-native・review-animations・ponytail-review

## 調査方法

- Chrome 拡張が未接続だったため、同梱 Playwright（chromium-1228）でヘッドレス巡回した（スクリプトはセッションの scratchpad のみ。リポジトリには置いていない）。
- 1280px: 全作品・全 DB の一覧と詳細 733 ページ（詳細 690）。コンソール、HTTP 4xx、壊れた画像、未解決コードらしき表示を集計。
- 375px（isMobile / hasTouch）: 129 ページの溢れ検査、CSSOM 監査（未ゲートの `:hover`、transition、入力欄の文字サイズ、tap highlight）、相関図の目視。

## 修正した項目

| # | 症状 | 対応 | 確認 |
|---|---|---|---|
| 1 | SCG PrimaryStabilities の「方角(別義): UN」 | `collectIndexEntries` のスカラー分岐で、主 Index から継いだ `$dict` で引き直す | 実画面「北天 / Celestial-North」、テスト追加 |
| 2 | 作品別の語彙辞書のカードがリンクにならない、直リンクが開かない | `mergeWorkAndLayerTypeDef` でレイヤー側の `$IndexDef` を優先 | 実画面 12 リンク・直リンクで詳細表示、テスト追加 |
| 3 | 非公開作品への DBLink が作品名つきで出る | 404 なら `fetchRecords` が null を返し、タグを隠す | 実画面で非表示、テスト追加（修正前は失敗） |
| 4 | 375px で呼称が右端で切れる | `.calling-tok--plain` を折り返す | 375px で溢れ 0 |
| 5 | 第８界の地域文化辞書の代表画像が 404 | `renderSelectionMeta` で `fetchGlobalMeta()` を待つ | 実画面で 200 |
| 6 | ギャラリー画像が薄いまま | `[loading=lazy]` と `:loaded` の指定を削除 | opacity 1 |
| 7 | References 詳細で「概要」が 2 回 | `shownKeys` に `Summary` を入れる（`_JP`/`_EN` だけのレコードでも） | テスト追加 |
| 8 | 相関図 375px で区画ラベルが重なる | `pickVisibleLabels` + class `label-culled` | スクリーンショットで重なり無し |
| 9–11 | タップ後のホバー残り・入力欄の拡大・タップハイライト | ホバーをメディアクエリで限定、`(pointer: coarse)` で 16px、`-webkit-tap-highlight-color: transparent` | 375px で入力 16px・ハイライト透明 |
| 12 | 画像拡大のイージングが弱い | `var(--dur-base) var(--ease-out)` | — |
| 13 | 一覧の Index バッジが二重 | 右上バッジを削除（User 判断） | `.grid-item__badge` 0 件 |
| 14 | favicon 404 | Google S2 経由で公式サイトの favicon（User 判断） | — |
| 15 | （追加で発見）呼称の ref / demo トークンの装飾が無い | `0b078167` で欠けた `.calling-tok--ref` / `--demo` を復元 | — |
| 16 | 創作基本資料のカードがリンクにならない（User 承認） | `$IndexDef_Reference`（Title_JP）を追加。Index に `$alt`（Title → Term_JP）と `$langPair`（Title_EN → Term_EN）を新設 | NT 3・FLI 3・DFR 1・ShauEr 1・UnibyteLive 1 件がリンク＋直リンクで開く。名前の候補に言語なしの `Title` を足し、UnibyteLive の見出しが JP 表示で「アルベッツについて」になる。ピル「資料名: ナンバーテールズ / NumberTales」 |

## 計測

- `npm test`: 96 ファイル 1767 件パス（#16 追加後）。
- 初期化（2 回目ロード、`?c=NumberTales/Primary`）: HEAD 版と修正版を同条件（route で JS を差し替え）で比べ、どちらも 460〜505ms。後退なし、予算 1000ms 内。

## 残課題・User 判断待ち

- **データ側の指摘（未修正）**: `Works_NumberTales/DataBases/db_Primary.json` 8816 行付近のルート `_DBLink` が、存在しない `SinisterChangingGirls/SemiPrimary`（改名後は `PrimaryUngirls`）を指している。#3 で表示上は隠れる。
- **実機確認**: iOS の入力ズーム、タップハイライト、ホバー残り、相関図のラベル間引きは、エミュレーションでは確認しきれない。
- スキップ: `theme-color`、`100vh` → `dvh`（実害を確認できなかったため）。
