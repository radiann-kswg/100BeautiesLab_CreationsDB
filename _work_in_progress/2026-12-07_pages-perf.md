# 2026-12-07 GitHub Pages 軽量化・高速化の点検（定期点検）

> 読み取りと計測だけを行った。コード・ワークフロー・画像・書体・`data/` は書き換えていない。改善はすべて提案。
> このリポジトリは最上流なのでフォーク同期の点検対象外（同期レポートは無し）。今週は**前回から悪化した値と新しい改善案がある**ため書いた。

## 点検の前提

| 項目 | 値 |
| --- | --- |
| 点検日時 | 2026-12-07 01:40 UTC 頃（scheduled task `weekly-fork-sync-pages-check`） |
| このリポジトリの `develop` | `fccf0f5`（`origin/develop` と一致） |
| Pages ワークフロー | `.github/workflows/jekyll-gh-pages.yml`（`actions/jekyll-build-pages@v1` で `source: ./` → `_site`。`_config.yml` は無い） |
| 前回の計測 | 2026-11-30 01:13 UTC（`./.cache/pages-perf/prev.json`） |

## 計測値（前回比）

| 指標 | 今回 | 前回比 |
| --- | --- | --- |
| 追跡ファイル数 / 合計 | 1,523 / 166.36 MB | +125 / **+42.17 MB** |
| └ `data/` | 144.71 MB | +27.02 MB（制作途中のコアフォルダ VRM 8 体など） |
| └ `pages/` | 17.00 MB | **+14.77 MB**（`pages/fonts/` の書体 19 ファイル 約 14.7 MB） |
| `index.html` が読む CSS / JS | 4 件・15.3 KB gzip（`characters.css` 10.5 + `lab-theme.css` 3.2 + `fonts/fonts.css` 0.6 + `lab-motion.js` 0.85） | +3 件 / +5.1 KB |
| `pages/characters.html` が読む CSS | 3 件（`fonts.css`・`characters.css`・`lab-theme.css`） | +2 件 |
| **和文表示で必ず読まれる書体**（太さ別の基本ファイル） | **約 2.10 MB**（M 719 KB + B 688 KB + H 670 KB + PenchantManufacture 25 KB） | **+2.10 MB（新規）** |
| └ 第一水準外の漢字が 1 字でもあるとき追加で読む補助ファイル | 太さごとに最大 1.52 MB（`-2`）/ 2.34 MB（`-3`） | 新規 |
| `pages/characters.js` 静的 import グラフ | 30 モジュール / 190.6 KB gzip | +2 / +14.9 KB |
| `pages/relations.js` 静的 import グラフ | 14 モジュール / 117.5 KB gzip | ±0 / +1.2 KB |
| Service Worker（`svc/sw.js`） | 0.7 KB gzip。`lib/sw-common.js` は今週変更なし、書体は事前キャッシュの対象外 | ±0 |
| 実サイト `/` | 200 / TTFB 0.25 s / 1,063 B `br` / `max-age=600` | TTFB −0.35 s |
| 実サイト `/pages/characters.html` | 200 / TTFB 0.29 s / 4,044 B `br` / `max-age=600` | +232 B |
| 実サイト `/pages/characters.js` | 200 / TTFB 0.09 s / 104,990 B `br` / `max-age=14400` | +5.4 KB |
| 実サイト `/pages/characters.css` | 200 / TTFB 0.06 s / 11,525 B `br` / `max-age=14400` | +0.9 KB（前回は `gzip`、今回は `br`） |
| 実サイト `/pages/fonts/GenSekiGothic2PJP-M.woff2` | 200 / 718,912 B（woff2 なので再圧縮なし）/ `max-age=14400` | 新規 |
| 公開物への混入 | `/docs/api-sw-spec.md` 200・`/tests/data.sanity.test.js` 200・`/AGENTS.md` 200 | 変化なし（未対応のまま） |

**初回表示の転送量の見込み**: 前回は HTML・CSS・JS で約 120 KB（`br`）だったものが、書体の基本ファイル 3 太さぶん（約 2.1 MB）が加わり**約 2.2 MB（約 18 倍）**。
CSS は `font-weight` 400 / 500 / 600 / 700 / 800 / 900 を使っていて、マッチングで 500（M）・700（B）・900（H）の 3 ファイルすべてが読まれる。
キャラ名・DB 本文に第一水準外の漢字があると、その太さの補助ファイル（最大 2.3 MB）がさらに乗る。`font-display: swap` なので表示は止まらないが、モバイル回線では書体の差し替えが数秒遅れる。

大きいファイル上位 10 件: コアフォルダ VRM の PNG 2 件（5.34 / 5.31 MB）、**書体の補助ファイル `-3` 3 件（2.34 / 2.33 / 2.27 MB）**、VRM 3 件（2.07 / 1.90 / 1.76 MB）、
`NTsCatalog-Summary.png`（1.99 MB）、`db_Primary.json`（1.98 MB、前回 1.71 MB から +0.27 MB）。

## 改善案（3 件以内）

| # | 内容 | 効果 | 変更箇所 | 直す場所 |
| --- | --- | --- | --- | --- |
| 1 | **書体の太さを 2 つに絞る**（900 の H をやめ、800/900 指定は B の 700 で描くか `font-synthesis` に任せる） | 初回 **−670 KB**（約 −32%）、補助ファイルの最悪ケースも 1 太さぶん（最大 −3.8 MB）減る。公開物 −4.8 MB | `pages/fonts/fonts.css`（H の 5 面を削除）、`pages/fonts/GenSekiGothic2PJP-H*.woff2` 5 ファイル | 上流固有（中流・下流は書体を除外済みなので降りない）。見た目の判断が要るので **要相談** |
| 2 | **補助ファイル（`-2`〜`-4`）の宣言をやめ、基本ファイルに無い字はシステム書体に任せる**。あわせて M の基本ファイルに `<link rel="preload" as="font" crossorigin>` を付ける | 第一水準外の漢字を含むページで、太さごとに最大 **−3.8 MB**（`-2` 1.5 MB + `-3` 2.3 MB。3 太さで最大 約 −11.5 MB）。公開物 −12.2 MB。preload で本文書体の差し替えが 1 往復早まる | `pages/fonts/fonts.css`、`index.html`・`pages/characters.html`・`pages/relations.html` の `<head>` | 上流固有。混植の見え方（固有名詞だけ書体が変わる）を許容できるかの判断が要るので **要相談** |
| 3 | **Jekyll の公開物から開発用ファイルを外す**（`_config.yml` の `exclude` に `tests` `docs` `tools` `scripts` `AGENTS.md` `CLAUDE.md` `pages/fonts/README.md` 等、または中流と同じ `_site` へのホワイトリスト `cp` 方式） | 公開物 約 −2.0 MB / 約 150 ファイル（`tests/` 951 KB・`tools/` 558 KB・`docs/` 385 KB ほか）。指示書が公開 URL で読めなくなる | `.github/workflows/jekyll-gh-pages.yml` か新規 `_config.yml` | 上流固有（中流・下流は 2026-11-23 までに対応済み）。2026-11-09 から継続中の提案 |

## 次にやるべき 1 手

改善案 1・2 のどちらで書体を軽くするかを決める（決まれば `pages/fonts/fonts.css` の数行と書体ファイルの削除で済む）。
