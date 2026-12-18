# 2026-12-14 フォーク同期＆GitHub Pages 軽量化点検（週次・定期）

> **`git merge`・`data/`・`.sync/upstream.json`・Pages/ワークフロー/Cloudflare 設定は変更していない（点検と提案のみ）。**
> 試し merge はスクラッチパッドの使い捨て worktree で行い、終了後に削除した。中流のローカルのベンダーブランチ
> `upstream/creationsdb` だけ `sync:update` で進めた（push はしていない）。下流で連鎖確認用に作ったローカルの
> `upstream/framework` は確認後に削除した。

## 1. 点検の前提

| 項目 | 値 |
| --- | --- |
| 点検日時 | 2026-12-14 00:40〜 UTC（09:40〜 JST。scheduled task「JSONDBフォーク同期＆Pages軽量化点検」・Claude Code クラウド） |
| 最上流 `100BeautiesLab_CreationsDB` `develop` | `aeb23ff`（前回点検時 `fccf0f5`。間に 91 コミット） |
| 中流 `JsonCharacterDB-Framework` `develop` | `4f86eec`（12-07 に上流 `fccf0f5` を `911ffdc` で取り込み済み） |
| 下流 `RadianNs_SecondaryWorksDB` `develop` | `3a33b79` |
| 中流の比較基準 | 取り込み済みベンダーコミット `911ffdc`（上流 `fccf0f5`）。**「比較基準: HEAD」ではない（正常）** |
| 下流の比較基準 | 取り込み済みベンダーコミット `c98d965`（中流 `32508b3`）。正常 |
| 前回の結果 | 最上流 `2026-12-07_pages-perf.md`、中流 `_work_in_progress/2026-12-07_upstream-sync.md`（`*_fork-sync-pages-check.md` は今回が初回） |

## 2. フォーク同期

### 2.1 件数

| 区間 | 同期対象 | 未取り込み | 前回 |
| --- | --- | --- | --- |
| 最上流 → 中流 | 177 ファイル | **25 件**（M 20 / A 5 / D 0） | 75 件（12-07 に取り込み済み） |
| 中流 → 下流 | 83 ファイル | **0 件** | 0 件（下流は 12-09 に中流 `32508b3` まで取り込み済み） |

`sync:update` で中流のベンダーブランチを `bd438ec`（上流 `aeb23ff`）へ進めた（ローカルのみ）。

### 2.2 試し merge（中流・使い捨て worktree）

- **コンフリクト 4 ファイル**。どれも中流の意図的な差（`pages/lab-theme.*`・`pages/fonts/**` を除外し、テーマと書体を持たない）か、中流が先に付けたコメントとの衝突で、ロジックの衝突は無い。

| ファイル | 衝突の中身 | 解き方の提案 |
| --- | --- | --- |
| `api/index.html` | 上流が `../pages/fonts/fonts.css`・`lab-theme.css`・`lab-motion.js` の読み込みを追加 | **中流側（HEAD）を残す**（読み込み先を中流は持たない） |
| `pages/characters.html` / `pages/relations.html` | `asset-version` の更新と `./fonts/fonts.css` の `<link>` 追加 | **`<link>` は入れず、`asset-version` だけ上流値（`2026.12.13.3` / `2026.12.13.1`）を採る**（`characters.js` / `relations.js` が更新されるため） |
| `pages/characters.js`（6 箇所） | 空の画像名ガード（#121）を中流が先にコメント付きで入れており、上流は同じコードをコメント無しで入れた | どちらでも同じ動作。中流側（コメント付き）を残す |

- 上の方針で解いた結果のテスト（Node 22.23.5、`npx vitest run --reporter=dot`）:

```
Test Files  1 failed | 60 passed (61)
     Tests  1 failed | 860 passed | 1 skipped (862)
```

| 失敗 | 原因 |
| --- | --- |
| `tests/data.scenes.test.js` › ナンバーテールズに ref_Scene.json がある | 上流の実データ（`Works_NumberTales`）前提。中流は `Works_Sample` だけなので 0 件で落ちる。同ファイルの「検査は架空の入力ミスを見つける」は純関数テストで通る |

- 依存: `npm ci` は `codeload.github.com` の 403（`@radiann-kswg/trit-logic`）で落ちたため、`trit-logic` を clone → `bb7257e` を `npm pack` → worktree の `package.json` を一時的に `file:` 指定にして導入し、終了後に `package.json` / lock を `git checkout` で戻した。

### 2.3 連鎖の見込み（中流の試し merge → 下流）

中流の試し merge コミット `a665cfa` を下流へ fetch し、`--check --no-fetch --ref` → 使い捨て worktree で `--update` → `git merge upstream/framework`。

- 下流の未取り込みは **16 件**の見込み。**コンフリクト 0**。
- `npx vitest run`: **35 ファイル中 2 失敗 / 290 件中 1 失敗**（288 passed / 1 skipped）。

| 失敗 | 原因 | 下流の exclude 追加案（ツールとテストは対で） |
| --- | --- | --- |
| `tests/cloudflare-record-migration.test.js`（読み込み失敗） | `../pkg/cloudflare/scripts/migrate-common.mjs` を import。下流は `pkg/` を採用せず `pkg/ai-image-policy.mjs` だけ include | `tests/cloudflare-record-migration.test.js`（対象ツール `pkg/cloudflare/**` は既に取り込んでいない） |
| `tests/data.scenes.test.js` › ナンバーテールズに ref_Scene.json がある | 上流の実データ前提（中流と同じ） | 中流で exclude されれば下流には降りない。中流が取り込む場合は下流でも `tests/data.scenes.test.js` |

### 2.4 分類（最上流 → 中流の 25 件）

#### 取り込むべき（20 件）

| ファイル | 判断理由 |
| --- | --- |
| `lib/basic-renders/termOrigin.js`（A）・`faction.js`・`type-common.js` | 命名由来 `Origin`（`termOriginSummary`）と原綴りの併記（CHANGELOG 12-09）。`pages/characters.js`・`pages/sw.js` の import と対で取り込む |
| `lib/basic-renders/keyedDialogue.js`・`lib/section-renders/scene-backlinks.js`（A） | 会話シーン DB の話し手接頭辞と逆引き（#51）。CHANGELOG の申し送りどおり `pages/characters.js` と対で |
| `lib/data-common.js` | エイリアス Index の辞書引き直し・References レイヤーの `$IndexDef` 優先（12-13）。中流の固有差分と重ならない |
| `lib/section-renders/dblink.js` | 参照先 404 のタグを隠す（非公開作品名の漏れ防止・12-13） |
| `lib/graph/graph-layout.js`・`pages/relations.js`・`tests/graph.layout.test.js` | 区画ラベルの重なり回避 `pickVisibleLabels`。**片方だけだと相関図が開かない**（CHANGELOG の申し送り）ので 3 件一緒に |
| `pages/characters.js`・`pages/sw.js` | 上記の表示仕様と import。コンフリクトはコメントだけ（§2.2） |
| `pkg/cloudflare/scripts/migrate.mjs`・`migrate-common.mjs`・`tests/cloudflare-record-migration.test.js`（A） | D1 再試行で行が重複する問題の修正（#122・12-08）。中流は `pkg/cloudflare` を持つのでテストも通る |
| `tools/build-roleplay-prompts.mjs` | 方言・語尾の警告（#72・12-11）。中流のロールプレイ生成テストは通過 |
| `docs/api-sw-spec.md`・`localization-en-rules.md`・`roleplay-prompt-generation.md`・`schema-meta-processing.md`・`wrapper-summary-registry.md` | 上記仕様の追記 |

#### 要注意（コンフリクト・テスト失敗）

| ファイル | 判断理由 |
| --- | --- |
| `api/index.html`・`pages/characters.html`・`pages/relations.html` | §2.2 のコンフリクト。中流は書体とテーマを持たないので HEAD 側＋上流の `asset-version` で解く |
| `tests/data.scenes.test.js`（A） | 実データ前提で落ちる。**推奨は上流で実データ部分を別ファイルへ分ける**（11-22 の `ai-image-policy` と同じ形）。分かれるまでは中流で exclude |

#### 要相談

| ファイル | 判断理由 |
| --- | --- |
| `pages/characters.html`・`pages/relations.html` の favicon | 上流 12-13 で `https://www.google.com/s2/favicons?domain=www.numbertales-radiann.com` が入り、merge で中流にも降りる（コンフリクトの外なので自動で入る）。汎用フレームワークに上流公式サイトの favicon と Google への外部要求を持ち込むかは User 判断。外すなら中流の固有差分になる |

### 2.5 CHANGELOG の「下流への波及」と実際の差

- **12-08「相関図・画像参照・D1 再試行を改善」**: 「`pkg/cloudflare/scripts/` と対応テストを通常の同期で取り込める」とあるが、**下流は `pkg/cloudflare` を持たないため `tests/cloudflare-record-migration.test.js` が読み込みで落ちる**（§2.3）。中流までは正しい。
- **12-11「会話シーン DB の器を追加」**: `tests/data.scenes.test.js` が実データ前提で中流・下流とも落ちることが書かれていない。
- **12-13**: 「`data/References/db_type.json` の `$IndexDef_Reference` は `pages/characters.js` と一緒に取り込むこと」とあるが、`data/**` は下流の同期対象外なので下流向けの申し送りとしては空振り（中流・下流が自前の References を持つときの注意として読むのが正しい）。
- **「命名の由来言語 `Origin`」のエントリが `2026-10-07` 付けで 12-09 の位置にある**（実コミットは `3fc74a4a` 2026-12-09）。日付で並べる下流の読み手が見落としやすい。

### 2.6 上流の責務の点検（`fccf0f5..aeb23ff`）

フレームワーク（`lib/ pages/ tools/ tests/ pkg/ svc/ api/ docs/`）と `data/` が同じコミットに混在したもの（merge を除く 10 件）:

| コミット | 日付 | 内容 | 所見 |
| --- | --- | --- | --- |
| `21b87cfc` キャラページ動作改善 | 12-13 | fw 19 / data 1 | **分けられた**（`data/References/db_type.json` の `$IndexDef_Reference` 追加と UI 修正が同居） |
| `6365e130` 会話シーン DB の器 (#51) | 12-11 | fw 7 / data 4 | 機能の器とデータ宣言が一体。分けにくいが、`tests/data.scenes.test.js` の実データ部分は分けたい |
| `77554f45` 方言・語尾の誇張を抑える (#72) | 12-11 | fw 3 / data 4 | テンプレート（data）とツールの一体変更。許容 |
| `3fc74a4a` 命名由来の共通スキーマと表示 | 12-09 | fw 8 / data 3 | スキーマ宣言と wrapper。許容 |
| `13ede3b5` ローカライズ校正 その２ | 12-09 | fw 8 / data 6 | **分けられた**（校正データと `lib/basic-renders/*` の機能追加が同居） |
| `aaef3f7b` ローカライズ校正 その１ / `1f6d1989` 英訳ローカライズ対応 | 12-09 | docs 1 / data 多数 | docs は除外済み（`localization-glossary-quickref.md`）か軽微。許容 |
| `aeb23ffe`・`453b2af4`・`79318963` | 12-09〜13 | 実データ前提テスト 1 件 + data | 対象テストは中流・下流で除外済み。影響なし |

新しい上流固有ツールの追加は無し（追加ファイルは `termOrigin.js`・`scene-backlinks.js`・テスト 2 件のみ）。下流の除外更新が要るのは §2.3 の `tests/cloudflare-record-migration.test.js` だけ。

### 2.7 open PR（Dependabot）

| リポジトリ | open PR | 所見 |
| --- | --- | --- |
| 最上流 | #136 dev-minor-patch 3 件（12-14） | 本日作成。前回の #117・#118 は処理済み |
| 中流 | #35 dev-minor-patch 3 件（12-14） | 本日作成。前回の #29・#30 は処理済み |
| 下流 | #11 glob 14.0.6→15.0.3（12-12・メジャー）・#12 dev-minor-patch 2 件（12-14）・#13 jsdom 30→31（12-14・メジャー） | 前回まで続いていた下流の Dependabot ジョブの cancelled は**解消**（12-12 に #6〜#10 を merge 済み）。#11・#13 はメジャー更新なので `npm test` の確認が要る |

放置（1 週間以上）の PR は無し。

## 3. GitHub Pages 軽量化

### 3.1 デプロイと配信ヘッダー

本番 `pages/characters.html` の `asset-version` = `2026.12.13.3` で `develop` と一致（デプロイ済み）。

| URL | 状態 / TTFB / 転送 | cache-control | 前回比 |
| --- | --- | --- | --- |
| `/` | 200 / 0.64 s / 1,105 B br | max-age=600 | +42 B（TTFB はぶれの範囲） |
| `/pages/characters.html` | 200 / 0.18 s / 4,106 B br | max-age=600 | +62 B（favicon・fonts.css の `<link>`） |
| `/pages/characters.js` | 200 / 0.24 s / 107,137 B br | max-age=14400 | +2.1 KB |
| `/pages/characters.css` | 200 / 0.39 s / 11,643 B br | max-age=14400 | +0.1 KB |
| `/pages/fonts/GenSekiGothic2PJP-M.woff2` | 200 / 0.60 s / 718,912 B | max-age=14400 | ±0 |
| `/data/Works_NumberTales/DataBases/db_Primary.json` | 200 / 0.20 s / 464,383 B gzip | max-age=600 | — |
| 公開物への混入 `/docs/api-sw-spec.md`・`/tests/data.sanity.test.js`・`/AGENTS.md` | すべて 200 | — | 変化なし（未対応のまま） |

### 3.2 実行時の計測（Playwright・同じコンテナ・1 context で初回＋再訪 6 回）

| 計測 | 初回 | 再訪の中央値（範囲） | SW 制御 | SW 発の要求（再訪） |
| --- | --- | --- | --- | --- |
| キャラシート 本番 1 回目 | ログ取得できず | 1,092 ms（869〜4,174） | 全回あり | 7〜93 本 |
| キャラシート 本番 2 回目 | 5,496 ms | **896 ms**（841〜1,096） | 全回あり | 7 本（1 回目の再訪のみ 78 本） |
| キャラシート ローカル（`python3 -m http.server`・`develop@aeb23ff`） | 852 ms | **571 ms**（525〜676） | 全回あり | 7 本 |
| 相関図 本番 1 回目 | 7,998 ms | 1,076 ms（956〜1,202） | 全回あり | 20 本 |
| 相関図 本番 2 回目 | 6,050 ms | **1,001 ms**（903〜1,134） | 全回あり | 20 本 |
| 相関図 ローカル | 1,405 ms | **726 ms**（620〜841） | 全回あり | 20 本 |

- 本番 − ローカル（中央値）: キャラシート **約 +330〜520 ms**、相関図 **約 +275〜350 ms**。ほぼネットワーク（プロキシ経由）分。
- 前回比: 12-07 の点検ではコンテナでの実行時計測をしていないため直接の比較値は無い。12-08 の Windows Chrome 実機計測（統合後: キャラシート 611 ms・相関図 740 ms、全回 1,000 ms 未満）・12-09 の Edge 実測（472〜573 / 598〜654 ms）と比べ、**ローカル値は同水準で退行の兆候なし**。コンテナは実機より遅くプロキシ経由なので、本番の約 900〜1,000 ms は予算の不合格とはみなさない。
- **観測したボトルネック**: キャラシートの再訪で毎回出る SW 発の 7 本は、DB 一覧 API（`/pages/v1/works/Works_NumberTales/db`）の `DataFetcher.listWorkDBs()` が、Cache API にまだ本文が無い DB（`db_PrimaryHuman` / `db_SemiPrimary` / `db_SemiPrimaryHuman` / `db_SelfSecondary` / `db_Secondary` / `ref_Vocabulary` / `ref_Reference`）の存在確認 `HEAD` を **DB ごとに直列で await** しているもの。本番では 1 本 45〜80 ms で、この API が **400〜440 ms**（ローカル 60 ms）かかり、本番とローカルの差の大部分を占める。2026-07 からある既存の挙動で今回の退行ではないが、References の DB が増えるほど伸びる。
- 本番の初回訪問（5〜8 秒）はコンテナ＋プロキシの影響が大きい。実機での初回の確認は User 依頼（§5）。
- `static.cloudflareinsights.com` への要求はこの環境のネットワーク設定で拒否された（計測値には影響しない想定）。

### 3.3 退行チェック（コード）

`fccf0f5..aeb23ff` の `lib/ pages/ svc/ api/`（23 ファイル +722 / −292）を読んだ。

- `DataFetcher._fetchTextShared()` 迂回の直 `fetch`・`cache: 'no-store'` の追加: **無し**。
- `ensureApiSW()` の `reg.update()`: 3 箇所とも await せず `.catch()` のみ（変化なし）。
- ホットパス: 追加は `structuredClone`（#119 の `_Jump` 無しノードの切り離し）1 件で、方針どおり。`scene-backlinks.js` は `listWorkDBs()` をクライアント側の `workDbCatalogCache` 経由で呼ぶので、詳細表示ごとの API 再取得は無い。
- `npx vitest run tests/sw.datafetcher-memo.test.js`: **21 / 21 passed**。

### 3.4 公開物

| 指標 | 今回 | 前回比 |
| --- | --- | --- |
| 追跡ファイル数 / 合計 | 1,541 / 149.70 MB | +18 / **−16.66 MB** |
| └ `data/` | 128.83 MB | −15.88 MB（VRM 添付 PNG の縮小 #120 ほか） |
| └ `pages/` | 16.23 MB | −0.77 MB |
| 書体 | 基本 3 太さ＋補助 12＋PenchantManufacture（`fonts.css` の `@font-face` 16）。変化なし | ±0 |
| Jekyll の公開範囲 | `source: ./`・`_config.yml` 無し（開発用ファイルも公開） | 変化なし |

継続中の提案の状態: 書体の太さ削減（12-07 案 1）・補助ファイルの宣言削除（案 2）・Jekyll の `exclude`（案 3）は**いずれも未着手・User 判断待ち**。

## 4. 改善・申し送りの提案（3 件）

| # | 内容 | 根拠 | 直す場所 |
| --- | --- | --- | --- |
| 1 | **`tests/data.scenes.test.js` の実データ部分を別ファイル（例: `tests/data.scenes-numbertales.test.js`）へ分ける**。CHANGELOG 12-08 の下流波及に「下流（RadianNs）は `pkg/cloudflare` を持たないので `tests/cloudflare-record-migration.test.js` を除外」と追記 | 中流・下流の試し merge で落ちるのはこの 2 件だけ（§2.2・§2.3） | 最上流（テスト分割・CHANGELOG）。分割だけでは解消しない: 中流は `tests/**` を include するので、分割先 `tests/data.scenes-numbertales.test.js` を中流の `.sync/upstream.json` の exclude に足してから `sync:update` する（2026-12-18 #140 で上流の分離と手順の明記まで対応。中流の設定は別作業） |
| 2 | **`listWorkDBs()` の存在確認 `HEAD` を DB 間で並列化する**（`for … await` を `Promise.all` にし、候補ファイルの順序は DB 内で維持）。直す前に本番で同じスクリプトを再計測して効果を確かめる | 本番再訪で DB 一覧 API が 400〜440 ms（ローカル 60 ms）、SW 発 7 本が直列（§3.2） | 最上流 `lib/sw-common.js`（中流・下流へは同期で降りる） |
| 3 | 中流の merge は §2.2 の解き方（HTML は HEAD＋上流 `asset-version`、`characters.js` は HEAD）で行い、favicon を受け入れるか決める | コンフリクトは中流の意図的な差だけ | 中流（User 判断） |

## 5. User への依頼・判断事項

- 提案 1・2 を最上流で進めるか。
- 中流: favicon（Google S2・上流公式サイト）を受け入れるか、`tests/data.scenes.test.js` を当面 exclude するか（提案 1 が入れば不要）。
- 下流: 中流が今回分を取り込んだら `tests/cloudflare-record-migration.test.js` を `.sync/upstream.json` の exclude へ（ツールは既に未採用）。Dependabot のメジャー更新 #11（glob 15）・#13（jsdom 31）の確認。
- 実機（Windows Chrome）で本番の SW 制御下の再訪と初回訪問を 1 回ずつ測ってほしい（コンテナでは本番の初回が 5〜8 秒と過大に出る）。

## 6. 次にやるべき 1 手

中流で `git merge upstream/creationsdb`（ベンダーブランチはローカルの `sync:update` で上流 `aeb23ff` から作り直せる）を §2.2 の解き方で行い、`tests/data.scenes.test.js` を exclude するか上流の分割を待つかを決める。

## 7. 2026-12-18 追記　[PR #140](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/pull/140) の検証

本体ローカル（main）で develop `5cfc14e1` と Claude の `claude/project-thread-h7h1hb`（`27084edd`）を比較し、提案 1・2 をレビューした。以下は §5・6 時点の状況からの更新。

- Claude Code との再確認で、メタの公開候補が全て欠けると従来名の探索が非公開 DB と翻訳辞書を再掲する既存の問題を確認。`lib/sw-common.js` で除外名を再探索に引き継いだ。`docs/api-sw-spec.md` §2.1 と `CHANGELOG.md` に反映した。
- `tests/sw.db-layer-routing.test.js` で修正前に Primary・Secondary・Mobs が返り、修正後は Mobs だけになった。メタ欠損時の並列探索、指定ファイルの HEAD 失敗後の代替、成功時に後続候補を探さないことも検証した。
- `tests/data.scenes.test.js` を Works_Sample だけの一時環境で実行し 2 件成功。上流では `tests/data.scenes-numbertales.test.js` を含め、Node 24.16.0 で `npm test` が 97 ファイル・1,772 件成功。一時 Git クローンのテストはサンドボックスの一時パスで失敗したため、TEMP・TMP を .cache に指定して通常環境で再実行した。

### 再訪性能

Windows のヘッドレス Chrome で §3.2 と同じ 2 ページを各 1 回開き、SW 制御下の再訪 6 回を計測した。単位は ms、初回以外は中央値。キャラシートは初期化完了ログ、相関図は canvas の aria-busy 解除、一覧はキャラシートの Resource Timing を使用した。ローカルは遅延の追加なし。

| 対象 | キャラシート 初回 / 再訪 | 相関図 初回 / 再訪 | DB 一覧 | 再訪の SW 要求数（キャラ / 相関図） |
| --- | ---: | ---: | ---: | ---: |
| 反映前の本番 | 15371 / 511 | 7391 / 684 | 123 | 7～97 / 20 |
| ローカル develop | 779 / 537 | 909 / 699 | 37 | 102 / 20 |
| ローカル修正後 | 756 / 528 | 902 / 628 | 25.5 | 102 / 20 |

再訪時の HEAD は各条件でキャラシート 7 本、相関図 0 本。ローカル修正後の再訪は 511～557 ms、576～699 ms。ページ側の初回再訪の CPU プロファイルでは前後ともキャラシートは imageFromRecord、相関図は fetchJSON が自サイト内の最多サンプル。生データは .cache に保存。公開版の初回は目安の 2 秒を超過しており、反映後の本番値は別途確認する。

### 同期時の残作業

中流・下流の既定ブランチのマニフェストでは該当テストは未除外。同期前に中流で `tests/data.scenes-numbertales.test.js`、下流で `tests/cloudflare-record-migration.test.js` を除外する。favicon は中流以降に入れない。今回は上流の PR のみを対象にした。
