# 2026-12-21 フォーク同期＆GitHub Pages 軽量化点検（週次・定期）

> **`git merge`・`data/`・`.sync/upstream.json`・Pages/ワークフロー/Cloudflare 設定は変更していない（点検と提案のみ）。**
> 今回は中流・下流とも未取り込み 0 件だったため、試し merge・ベンダーブランチの更新（`sync:update`）・連鎖の確認は行っていない。
> 依存の導入で一時的に書き換えた中流・最上流の `package.json` / lock は `git checkout` で戻した。

## 1. 点検の前提

| 項目 | 値 |
| --- | --- |
| 点検日時 | 2026-12-21 00:40〜 UTC（09:40〜 JST。scheduled task「JSONDBフォーク同期＆Pages軽量化点検」・Claude Code クラウド） |
| 最上流 `100BeautiesLab_CreationsDB` `develop` | `60ed2c5`（前回点検時 `aeb23ff`。間に merge を除き 18 コミット） |
| 中流 `JsonCharacterDB-Framework` `develop` | `eb0db7f`（12-20 PR #36 で上流 `60ed2c5` を取り込み済み） |
| 下流 `RadianNs_SecondaryWorksDB` `develop` | `77718b4`（12-20 PR #15 で中流 `5bdd086` を取り込み済み） |
| 中流の比較基準 | 取り込み済みベンダーコミット `332aa12`（上流 `60ed2c5`）。**「比較基準: HEAD」ではない（正常）** |
| 下流の比較基準 | 取り込み済みベンダーコミット `88d635e`（中流 `5bdd086`）。正常 |
| 前回の結果 | [`2026-12-14_fork-sync-pages-check.md`](./2026-12-14_fork-sync-pages-check.md) |

## 2. フォーク同期

### 2.1 件数

| 区間 | 同期対象 | 未取り込み | 前回 |
| --- | --- | --- | --- |
| 最上流 → 中流 | 178 ファイル | **0 件** | 25 件（12-20 に取り込み済み） |
| 中流 → 下流 | 86 ファイル | **0 件** | 0 件 |

前回の申し送り（中流の merge・`tests/data.scenes-numbertales.test.js` の exclude・favicon を外す・下流の `tests/cloudflare-record-migration.test.js` の exclude）は、12-20 の取り込みで**すべて対応済み**（中流 `_work_in_progress/2026-12-20_upstream-sync.md`、下流 同名ファイル）。

### 2.2 現行 `develop` のテスト（差分が無いため試し merge の代わりに実施）

| リポジトリ | `npx vitest run --reporter=dot` | 前回（試し merge 後） |
| --- | --- | --- |
| 中流 `eb0db7f` | **61 ファイル / 867 passed・1 skipped・失敗 0** | 61 ファイル / 860 passed・1 失敗 |
| 下流 `77718b4` | **34 ファイル / 295 passed・1 skipped・失敗 0** | 35 ファイル / 288 passed・1 失敗 |

- 依存: 中流・最上流は `npm ci` が `codeload.github.com` の 403（`@radiann-kswg/trit-logic`）で落ちたため、`trit-logic` を clone → `bb7257e` を `npm pack` → `package.json` を一時的に `file:` 指定にして `npm install` → `package.json` / lock を `git checkout` で戻した。下流は `trit-logic` に依存しておらず `npm ci` がそのまま通った。

### 2.3 上流の責務の点検（`aeb23ff..60ed2c5`）

フレームワーク（`lib/ pages/ tools/ tests/ pkg/ svc/ api/ docs/`）と `data/` が同じコミットに混在したもの:

| コミット | 日付 | 内容 | 所見 |
| --- | --- | --- | --- |
| `60ed2c5` DB・API構造大幅整備 | 12-20 | fw 40 / data 64 | `$VarsDef` のファイル分割。SW・クライアントは**インライン形式も読める（後方互換）**ので、「読み取り側（fw）→ データ移行（data）」の 2 コミットに**分けられた**。加えて CHANGELOG にある「辞書リンクと一覧表示の修正」「番号チップの文字色」も同じコミットに入っており、下流の読み手が範囲を追いにくい |

ほかの 17 コミットは fw だけ / data だけ / docs だけで、混在は無し。

新規ファイルは `pkg/nodejs/vars-def.mjs` と `tests/data.scenes-numbertales.test.js` の 2 件。後者は中流で除外済み。前者は `pkg/` を採用しない下流が `include` に足して取り込み済み。新しい上流固有ツールの追加は無し。

### 2.4 CHANGELOG の「下流への波及」と実際の差

- **12-20「フィールド別定義を VarsDef に分割」**: 「Node.js 用の `pkg/nodejs/vars-def.mjs` はクライアント・編集ツール・R2 投入にも必要」とあるが、**`pkg/` を採用しない下流（RadianNs）では `include` へ個別に足す必要があったこと**、**`tests/sw.deftype.merge.test.js` が `pkg/nodejs/index.mjs` を import するようになり、下流は exclude して自前版を維持したこと**は書かれていない（下流 12-20 レポート §3 で判明）。実害は無いが、次に同様の変更をするときの申し送りとして不足。
- 12-18 のエントリ（並列化・テスト分離・favicon 方針・下流の除外）は実際の取り込みと一致。

### 2.5 open PR（Dependabot）

| リポジトリ | open PR | 所見 |
| --- | --- | --- |
| 最上流 | #141 dev-minor-patch 3 件（12-21） | 本日作成。前回の #136 は処理済み |
| 中流 | **#35 dev-minor-patch 3 件（12-14・7 日経過）** | CI（test・CodeQL・review）すべて success、mergeable `clean`。**放置気味** |
| 下流 | #16 playwright 1.66.0→1.66.1（12-21）・#17 glob 14.0.6→15.0.8（12-21・メジャー） | 前回の #13（jsdom 31）は merge、#11（glob 15）・#12 は 12-20 に **Dependabot が自動で close**（User が見送ったものではない。12-23 訂正）。#17 は #11 と同じメジャー更新の再提案 |

## 3. GitHub Pages 軽量化

### 3.1 デプロイと配信ヘッダー

本番 `pages/characters.html` の `asset-version` = `2026.12.20.2`、`pages/relations.html` = `2026.12.13.1`。どちらも `develop` と一致（デプロイ済み）。

| URL | 状態 / TTFB / 転送 | cache-control | 前回比 |
| --- | --- | --- | --- |
| `/` | 200 / 0.28 s / 2,369 B br | max-age=600 | +1,264 B（12-18 のトップページ作り替え） |
| `/pages/characters.html` | 200 / 0.23 s / 4,102 B br | max-age=600 | −4 B |
| `/pages/characters.js` | 200 / 0.31 s / 106,168 B br | max-age=14400 | −1.0 KB（直リンク生成の全件走査を削除） |
| `/pages/characters.css` | 200 / 0.22 s / 11,599 B br | max-age=14400 | −0.0 KB |
| `/lib/sw-common.js` | 200 / 0.21 s / 28,028 B br | max-age=14400 | — |
| `/pages/fonts/GenSekiGothic2PJP-M.woff2` | 200 / 0.43 s / 718,912 B | max-age=14400 | ±0 |
| `/data/Works_NumberTales/DataBases/db_Primary.json` | 200 / 0.34 s / 467,570 B gzip | max-age=600 | +3.2 KB |
| 公開物への混入 `/docs/api-sw-spec.md`・`/tests/data.sanity.test.js`・`/AGENTS.md` | すべて 200 | — | 変化なし（未対応のまま） |

### 3.2 実行時の計測（Playwright・同じコンテナ・1 context で初回＋再訪 6 回）

| 計測 | 初回 | 再訪の中央値（範囲） | SW 制御 | SW 発の要求（再訪） | 前回の再訪中央値 |
| --- | --- | --- | --- | --- | --- |
| キャラシート 本番 1 回目 | 3,504 ms | **580 ms**（480〜628） | 全回あり | 7 本（初回直後の再訪 78 本・1 回 51 本） | 1,092 ms |
| キャラシート 本番 2 回目 | 3,733 ms | **600 ms**（443〜857） | 全回あり | 7 本（初回直後の再訪 78 本） | 896 ms |
| キャラシート ローカル（`python3 -m http.server`・`develop@60ed2c5`） | 688 ms | **428 ms**（401〜532） | 全回あり | 7 本（同 78 本） | 571 ms |
| 相関図 本番 1 回目 | 6,418 ms | **695 ms**（651〜899） | 全回あり | 16 本 | 1,076 ms |
| 相関図 本番 2 回目 | 5,883 ms | **863 ms**（776〜1,118） | 全回あり | 16 本 | 1,001 ms |
| 相関図 ローカル | 1,192 ms | **606 ms**（551〜757） | 全回あり | 16 本 | 726 ms |

- **DB 一覧 API（`/pages/v1/works/Works_NumberTales/db`）の再訪時の所要**: 本番 105〜172 ms（2 回目の後半に 292〜496 ms が 3 回）、ローカル 30〜49 ms。前回は本番 400〜440 ms。**12-18 の並列化（#137/#140）の効果が本番でも出ている**。
- 再訪の中央値は本番・ローカルとも前回より下がり、本番もこのコンテナで 1,000 ms 未満に収まった。本番 − ローカルの差はキャラシート約 +150〜170 ms（前回 +330〜520 ms）、相関図約 +90〜260 ms（前回 +275〜350 ms）。
- 相関図の再訪の SW 発要求は 20 本 → 16 本。相関図の `bootstrap` はローカルでも 318〜449 ms かかり（本番 346〜673 ms）、再訪時間の大半を占める（ネットワークより CPU 側）。
- 初回訪問: キャラシートは前回 5.5 s → 3.5〜3.7 s。相関図は 6.0〜8.0 s → 5.9〜6.4 s。初回の SW 発要求はキャラシート 123 本・相関図 285 本（`$VarsDef` 分割で初回の取得ファイルが増えることは 12-20 の進捗ログに記録済み）。コンテナ＋プロキシの影響が大きく、実機での確認は User 依頼（§5）。
- `static.cloudflareinsights.com` への要求はこの環境のネットワーク設定で拒否された（計測値には影響しない想定）。
- 計測スクリプトと生データはこのセッションのスクラッチパッドのみ（コミットしていない）。

### 3.3 退行チェック（コード）

`aeb23ff..60ed2c5` の `lib/ pages/ svc/ api/`（12 ファイル +867 / −250。うち `lab-theme.*`・`lab-motion.js` はトップページの見た目）を読んだ。

- `DataFetcher._fetchTextShared()` 迂回の直 `fetch`・`cache: 'no-store'` の追加: **無し**。新設の `resolveVarsDefFiles()` は `fetchJSON()`（`_fetchTextShared()` 経由・リクエストスコープのメモ化）で定義ファイルを並列取得する。
- `ensureApiSW()` の `reg.update()`: 変更なし（await しない）。
- メモ化は既存の `_memoizeInScope()`（リクエスト内だけの Promise 共有・TTL 無し）を使っており、新しいキャッシュ層は無い。`pages/characters.js` は直リンク生成の全件走査を削った（−161 行の大半）。ホットパスへの再パース・再帰探索の追加は見当たらない。
- `npx vitest run tests/sw.datafetcher-memo.test.js`: **21 / 21 passed**。

### 3.4 公開物

| 指標 | 今回 | 前回比 |
| --- | --- | --- |
| 追跡ファイル数 / 合計 | 1,636 / 176.68 MB | +95 / **+26.98 MB** |
| └ `data/` | 154.69 MB | +25.86 MB（アンオースドロジカの mechaWip 画像追加 12-17〜18、VarsDef 54 ファイル） |
| └ `pages/` | 17.03 MB | +0.80 MB |
| 書体 | `fonts.css` の `@font-face` 16。変化なし | ±0 |
| Jekyll の公開範囲 | `source: ./`・`_config.yml` 無し（開発用ファイルも公開）。ワークフローの変更なし | 変化なし |

継続中の提案の状態: 書体の太さ削減（12-07 案 1）・補助ファイルの宣言削除（案 2）・Jekyll の `exclude`（案 3）は**いずれも未着手・User 判断待ち**。

## 4. 改善・申し送りの提案（3 件）

| # | 内容 | 根拠 | 直す場所 |
| --- | --- | --- | --- |
| 1 | CHANGELOG 12-20 の「下流への影響」に、`pkg/` を採用しない下流では `pkg/nodejs/vars-def.mjs` を `include` に足すこと・`tests/sw.deftype.merge.test.js` が `pkg/nodejs/index.mjs` を import するようになったことを 1 行ずつ追記する | 下流 12-20 の取り込みで初めて判明した（§2.4） | 最上流 `CHANGELOG.md`（User 判断） |
| 2 | 実データの移行を伴う仕様変更は「読み取り側（fw・後方互換）」→「データ移行（data）」の順に分けてコミットする | `60ed2c5` が fw 40 / data 64 の混在（§2.3） | 最上流の今後の運用 |
| 3 | 初回訪問の要求本数（キャラシート 123・相関図 285）を実機で確かめ、2 秒前後のベストエフォートから大きく外れるならプロファイルを取る（**推測で直さない**） | コンテナでは初回 3.5〜6.4 s。`$VarsDef` 分割で初回の取得は増えている（12-20 進捗ログ） | 計測は User（実機）。直すなら最上流 `lib/sw-common.js` |

## 5. User への依頼・判断事項

- 中流 Dependabot **#35**（12-14・CI green・clean）の merge。
- 下流 Dependabot **#17**（glob 15・メジャー）の merge（#11 は Dependabot の自動 close で、見送りの判断は出ていない。検証結果は §7。12-23 訂正）。#16（playwright パッチ）は通常どおり。
- 提案 1・2 を最上流で採るか。
- 実機（Windows Chrome）で本番の初回訪問と SW 制御下の再訪を 1 回ずつ測ってほしい（コンテナでは初回が過大に出る）。

## 6. 次にやるべき 1 手

実機で本番のキャラシート（`?c=NumberTales/Primary`）と相関図（`?r=NTS`）の**初回訪問**を 1 回ずつ測る。再訪は前回より速くなっていて予算内なので、残る確認は `$VarsDef` 分割後の初回だけ。

## 7. 追記: PR #142 への対応（2026-12-23）

- **提案 1 は対応済み**: CHANGELOG 12-20 の「下流への影響」に、`pkg/nodejs/vars-def.mjs` の `include` と `tests/sw.deftype.merge.test.js` の `exclude` を追記した。
- **訂正**: 下流 #11・#12 の close は Dependabot の自動処理だった（§2.5・§5 を修正）。最上流・中流はすでに glob 15 系で、下流だけが 14 系に残っている。
- **依存更新の検証**（各 `develop` に PR を重ねて `npx vitest run`。いずれも失敗 0）:

| 対象 | 結果 |
| --- | --- |
| 中流 `eb0db7f` ＋ #35 | 61 ファイル / 867 passed・1 skipped |
| 下流 `77718b4` ＋ #16 ＋ #17 | 34 ファイル / 295 passed・1 skipped |

  中流は `trit-logic` を取得できない環境のため `bb7257e` を `npm pack` した `file:` 指定に置き換えた。1 回目は取得漏れで `tests/ai-image-policy.test.js` だけ読み込めず、用意し直してこの 1 ファイル（29 件）を再実行した。上の件数は両方の合計。
- **残り（User）**: 中流 #35・下流 #16 / #17 の merge、提案 2（読み取り側とデータ移行のコミットを分ける）を運用ルールにするか、実機での初回訪問の計測。
