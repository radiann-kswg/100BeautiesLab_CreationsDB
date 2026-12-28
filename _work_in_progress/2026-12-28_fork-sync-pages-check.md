# 2026-12-28 フォーク同期＆GitHub Pages 軽量化点検（週次・定期）

> **本番の `git merge`・`data/`・`.sync/upstream.json`・Pages/ワークフロー/Cloudflare 設定は変更していない（点検と提案のみ）。**
> 試し merge は使い捨て worktree で行い、終了後に消した。依存の導入で一時的に書き換えた `package.json` / lock は `git checkout` で戻した。中流・下流へは push していない。

## 1. 点検の前提

| 項目 | 値 |
| --- | --- |
| 点検日時 | 2026-12-28 00:41〜 UTC（09:41〜 JST。scheduled task・Claude Code クラウド） |
| 最上流 `100BeautiesLab_CreationsDB` `develop` | `1f6311f`（前回 `60ed2c5`。間に merge を除き 43 コミット） |
| 中流 `JsonCharacterDB-Framework` `develop` | `1adcd23`（前回 `eb0db7f`。増えたのは Dependabot の更新だけ） |
| 下流 `RadianNs_SecondaryWorksDB` `develop` | `7ba7be8`（前回 `77718b4`。同上） |
| 中流の比較基準 | 取り込み済みベンダーコミット `332aa12`（上流 `60ed2c5`）。正常 |
| 下流の比較基準 | 取り込み済みベンダーコミット `88d635e`（中流 `5bdd086`）。正常 |
| 前回の結果 | [`2026-12-21_fork-sync-pages-check.md`](./2026-12-21_fork-sync-pages-check.md) |

## 2. フォーク同期

### 2.1 件数と結果

| 区間 | 同期対象 | 未取り込み（前回） | 試し merge | テスト |
| --- | --- | --- | --- | --- |
| 最上流 → 中流 | 186 | **26 件**（0） | コンフリクト **1** | 64 ファイル / 900 passed・**3 failed**・1 skipped |
| 中流 → 下流（現状） | 86 | **0 件**（0） | — | — |
| 中流 → 下流（中流が取り込んだ後の見込み） | 92 | **17 件** | コンフリクト **1** | A: 37 ファイル / 301 passed・失敗 3 ファイル、B: 34 ファイル / 295 passed・**1 failed**（各 1 skipped） |

- A はコンフリクトだけを解いた形（`mp4Player.js` は読み込む）。B は §2.4 の除外案を当てた形。
- 中流の失敗 3 件、下流 B の失敗 1 件は、どれも**最上流の実データを読むテスト**。取り込んだ処理の不具合を示す失敗は無かった。

### 2.2 コンフリクトと解き方

| 場所 | 内容 | 解き方（案） |
| --- | --- | --- |
| 中流 `pages/characters.html` | `asset-version` と、隣の行の `fonts/fonts.css` | `asset-version` は上流の `2026.12.28.1` を採る。`fonts.css` の行は入れない（中流は `pages/fonts/**` を除外） |
| 下流 `pages/characters.js` | `vrmViewer.js` / `mp4Player.js` の import | `vrmViewer.js` は入れない（下流は VRM を採用していない）。`mp4Player.js` は §2.4 の判断に合わせる |

### 2.3 中流の未取り込み 26 件の分類

| 分類 | ファイル | 理由 |
| --- | --- | --- |
| 取り込むべき | `lib/graph/graph-badge.js` | `whenNotPrefixOf` の追加。宣言が無ければ従来と同じ |
| 取り込むべき | `lib/section-renders/vrmViewer.js`・`lib/section-renders/mp4Player.js`・`tests/section-renders.mp4Player.test.js` | 3D の再生操作と動画欄。宣言の無い作品の表示は変わらない |
| 取り込むべき | `pages/characters.js` | 上の 2 つと一緒に入れる。旧 DB の読み替えは `UnauthedLogica/PrimaryMobs` だけに効く |
| 取り込むべき | `pkg/ai-image-policy.mjs`・`tests/ai-image-policy.test.js` | `isWIP: null` を許す |
| 取り込むべき | `tools/extract-palette.mjs` | DB ごとの共通配色。宣言が無ければ従来と同じ |
| 取り込むべき | `pkg/cloudflare/media.js`・`worker.js`・`README.md`・`scripts/sync-media.mjs`・`tests/cloudflare-media.test.js` | `worker.js` が `media.js` を import するので一式で入れる。配信ルート（`wrangler.toml`）は除外済みなので、入れても配信は変わらない |
| 取り込むべき | `tools/compress-media.mjs`・`tests/compress-media.test.js`・`docs/media-compression.md` | 使うなら `package.json` に `media:plan` / `media:write` を手で足す（`package.json` は同期対象外） |
| 取り込むべき | `docs/` の残り 6 件（`api-sw-spec`・`db-update-guidelines`・`localization-en-rules`・`schema-meta-processing`・`viewer-guide`・`wrapper-summary-registry`） | 上の変更の説明 |
| 要注意 | `pages/characters.html` | コンフリクト（§2.2） |
| 要注意 | `tests/graph.badge.test.js` | `Works_UnauthedLogica` の `db_type.json` を読むテスト 1 件が失敗 |
| 要注意 | `tests/section-renders.vrmViewer.test.js` | 「Works_UnauthedLogica の VRMs 宣言」1 件が失敗（CHANGELOG 12-23 に予告あり） |
| 要注意 | `tests/sw.deftype.slot.test.js` | `Works_NumberTales` / `Works_UnauthedLogica` を読むテスト 1 件が失敗 |

- **CSS は同期されない**: 中流は `pages/*.css` / `*.sass` を除外しているので、`.mp4-player*`・`.model-viewer__transport*`・`.detail-hero__media` の規則は届かない。中流の `data/` に `VRMs` / `MP4s` の宣言は無く、今の表示には影響しない。欄を使うときに手で移す。

### 2.4 下流への連鎖（17 件）

下流は `pkg/cloudflare/` と VRM を採用していない。中流が 26 件を取り込むと、次の対応が要る。

| 対象 | 起きること | 案 |
| --- | --- | --- |
| `tests/cloudflare-media.test.js` | `pkg/cloudflare/worker.js` が無く読み込めない | `exclude` に追加 |
| `tools/compress-media.mjs`・`tests/compress-media.test.js`・`docs/media-compression.md` | ツールが `pkg/cloudflare/media.js` を import するため読み込めない | 3 点とも `exclude` に追加 |
| `lib/section-renders/mp4Player.js`・`tests/section-renders.mp4Player.test.js` | 単体では動く（テストも合格） | **要相談**。動画欄を使わないなら VRM と同じく対で `exclude` し、import も外す |
| `tests/sw.deftype.slot.test.js` | 実データを読む 1 件が失敗 | 最上流で直す（§4 の 1）。`exclude` すると残りの検査まで失う |

残りの 10 件（`docs/` 5、`graph-badge.js`、`characters.html` / `.js`、`ai-image-policy.mjs`、`extract-palette.mjs`）は取り込むべき。`characters.js` だけコンフリクトを解く。

### 2.5 上流の責務の点検（`60ed2c5..1f6311f`）

フレームワーク（fw）と `data/` が同じコミットに混在したものは 10 件。

| コミット | 日付 | fw / data | 所見 |
| --- | --- | --- | --- |
| `73d9293` | 12-28 | 14 / 408 | DB の 3 分割と、読み替え・共通配色の処理が同居。処理だけ先に分けられた |
| `d35c44f` | 12-27 | 3 / 487 | 画像・VRM の移動と、テスト・docs |
| `002e5a0` | 12-27 | 4 / 14 | 圧縮ツールの追加と、ナンバーテールズのデータ。分けられた |
| `af2bdb0` | 12-26 | 5 / 2 | `isWIP: null` と typedef |
| `678f32a` | 12-26 | 2 / 4 | キー順の宣言・データとテスト |
| `376900d` | 12-25 | 3 / 1 | テストの修正と辞書。別の話題 |
| `3f60999` | 12-25 | 10 / 2 | 動画欄の追加と typedef |
| `c514a60` | 12-23 | 2 / 1 | 3D モデル欄の分割 |
| `9c5af37` | 12-23 | 8 / 2 | 3D ビューアと typedef |
| `d1ff772` | 12-23 | 5 / 4 | `whenNotPrefixOf` と、アンオースドロジカのデータ |

新しいツールは `tools/compress-media.mjs` と `pkg/cloudflare/scripts/sync-media.mjs`。下流で要る除外は §2.4 のとおり。

### 2.6 CHANGELOG の「下流への影響」と実際の差

- **12-26「VRM・動画を軽くする手順」**: 「ツール・テスト・手順書と `package.json` の 2 行を一緒に取り込む」とあるが、12-27 の `b7d3e65` で `pkg/cloudflare/media.js` への依存が増えた。`pkg/cloudflare/` を持たない下流では、この 3 点だけでは動かない。
- **12-27「R2 から配信」**: ワークフローとルートの話だけで、`tests/cloudflare-media.test.js` と圧縮ツールが下流で読み込めなくなることが書かれていない。
- **12-26「キー順を画像の直後に」・12-23「`whenNotPrefixOf`」**: 実データを読むテストが加わり、`Works_NumberTales` / `Works_UnauthedLogica` の無い下流で失敗することが書かれていない。

### 2.7 open PR

| リポジトリ | open PR | 所見 |
| --- | --- | --- |
| 最上流・中流 | なし | 前回の #141・#35 は処理済み |
| 下流 | #18 glob 15.0.8→15.0.11（12-28 作成） | review は success、mergeable `clean`。放置ではない |

## 3. GitHub Pages 軽量化

### 3.1 デプロイと配信

`asset-version` は `characters.html` = `2026.12.28.1`、`relations.html` = `2026.12.13.1` で、どちらも `develop` と一致。`1f6311f` のデプロイは 00:40 UTC に成功していて、**計測はその直後**（エッジキャッシュは `MISS` / `EXPIRED` が中心）。

| URL | TTFB / 転送 | cache-control | 前回の転送 |
| --- | --- | --- | --- |
| `/` | 0.26 s / 2,367 B br | max-age=600 | 2,369 B |
| `/pages/characters.html` | 0.14 s / 4,109 B br | max-age=600 | 4,102 B |
| `/pages/characters.js` | 0.20 s / 109,332 B gzip | max-age=14400 | 106,168 B br |
| `/pages/characters.css` | 0.27 s / 11,317 B gzip | max-age=14400 | 11,599 B br |
| `/lib/sw-common.js` | 0.16 s / 27,394 B gzip | max-age=14400 | 28,028 B br |
| `/pages/fonts/GenSekiGothic2PJP-M.woff2` | 0.40 s / 718,912 B | max-age=14400 | 同じ |
| `/data/Works_NumberTales/DataBases/db_Primary.json` | 0.39 s / 469,811 B gzip | max-age=600 | 467,570 B gzip |

- JS / CSS は圧縮方式が前回と違うため、転送サイズの差をそのまま増減とは読めない。
- **VRM・MP4 の R2 配信**: VRM・MP4 を 1 件ずつ確かめた。どちらも 200・`public, max-age=600`・ETag あり。MP4 は Range に 206 を返す。

### 3.2 実行時の計測（1 context で初回＋再訪 6 回）

| 計測 | 初回 | 再訪の中央値（範囲） | 前回の再訪中央値 | SW 発の要求（再訪） |
| --- | --- | --- | --- | --- |
| キャラシート 本番 1 回目 | 4,865 ms | **451 ms**（422〜623） | 580 ms | 31 本 |
| キャラシート 本番 2 回目 | 3,834 ms | **471 ms**（436〜526） | 600 ms | 31 本 |
| キャラシート ローカル `1f6311f` 1 / 2 回目 | 573 / 544 ms | **365 / 368 ms**（346〜394） | 428 ms | 31 本 |
| キャラシート ローカル `60ed2c5`（前回の版） | 536 ms | 363 ms（348〜392） | — | 31 本 |
| 相関図 本番 1 回目 | 6,738 ms | **851 ms**（844〜1,002） | 695 ms | 16 本 |
| 相関図 本番 2 回目 | 5,412 ms | **901 ms**（811〜935） | 863 ms | 16 本 |
| 相関図 ローカル `1f6311f` | 1,138 ms | **749 ms**（699〜783） | 606 ms | 16 本 |
| 相関図 ローカル `60ed2c5`（前回の版） | 1,144 ms | 715 ms（642〜749） | — | 16 本 |

- 全回で SW がページを制御していた。再訪の中央値はすべて 1,000 ms 未満。
- **キャラシート**: 退行なし。今の版と前回の版は、同じコンテナのローカルで 365〜368 ms 対 363 ms とほぼ同じ。
- **相関図**: 前回より遅い値だが、前回の版も今日のコンテナでは 715 ms（前回の計測は 606 ms）で、**差の大半はコンテナの違い**。今の版との差は約 35 ms（5%）で、各 6 回の範囲が重なるため、退行とは言い切れない。次回も見る。
- 本番 − ローカルは、キャラシート約 +85〜105 ms（前回 +150〜170 ms）、相関図約 +100〜150 ms（前回 +90〜260 ms）。
- **SW 発の要求が前回の 7 本から 31 本になったのは、増加ではない**。内訳は一覧の画像 24 本と JSON 7 本で、前回の版でも同じ 31 本。JSON は前回と同じ 7 本なので、画像を数えたかどうかの違いとみられる。
- 初回の SW 発の要求は、キャラシート 123〜124 本（前回 123）、相関図 293 本（前回 285）。ローカルの前回の版も 285 本なので、8 本は実際の増加。アンオースドロジカの DB 分割などでファイルが増えた分とみられる（個別には追っていない）。
- DB 一覧 API の再訪時の所要は、本番 95〜132 ms（1 回だけ 268 ms）、ローカル 19〜28 ms。相関図の `bootstrap` は本番 374〜410 ms、ローカル 334〜400 ms。
- `static.cloudflareinsights.com` は、この環境のネットワーク設定で拒否された。計測スクリプトはコミットしていない。

### 3.3 退行チェック（コード）

- `lib/ pages/ svc/ api/` の差分を読んだ。直 `fetch`・`cache: 'no-store'`・`reg.update()` の await・再パースの追加は**無し**。`sw-common.js`・`data-common.js`・`pages/sw.js`・`svc/`・`api/` は変更なし。
- 旧 DB の読み替え（`resolveSplitDbName()`）は、旧い直リンクで開いたときだけ DB を順に読む。通常のロードでは表を 1 回引くだけ。
- 動画は `preload="metadata"`、3D は起動ボタンを押すまで読み込まない。動画のあるキャラシートの表示時間は、今回は計測していない。
- `npx vitest run tests/sw.datafetcher-memo.test.js`: **21 / 21 passed**。

### 3.4 公開物とリポジトリ

| 指標 | 今回 | 前回 |
| --- | --- | --- |
| 追跡ファイル | 2,027 / **849.84 MB** | 1,636 / 176.68 MB |
| └ VRM・GLB・MP4 | 124 / **622.25 MB** | 14 / 21.10 MB |
| └ `pages/`（うち書体） | 17.04 MB（14.73 MB） | 17.03 MB（14.73 MB） |
| 公開サイトの合計（`media:plan`。R2 配信分を除く） | **227.6 MB**（見直しの目安 850 MB・上限 1,000 MB） | — |
| GitHub 上のリポジトリの大きさ（API の `size`） | 約 **1.56 GB** | 未計測 |

- **公開サイトは R2 への移行で余裕がある**。増えているのは Git の側で、VRM・動画は差し替えるたびに旧い版が履歴に残る。
- 書体は `@font-face` 16・サイズとも変化なし。初回転送の見込みも変わらない。
- 開発用ファイルの公開（`/docs/`・`/tests/`・`/AGENTS.md` が 200）は変化なし。
- 継続中の提案（書体の太さ削減・補助ファイルの宣言削除・Jekyll の `exclude`）は、いずれも**未着手・User 判断待ち**。

## 4. 改善・申し送りの提案（3 件）

| # | 内容 | 根拠 | 直す場所 |
| --- | --- | --- | --- |
| 1 | 実データを読む 3 件のテストを `data.*` のテストへ分ける（12-18 の `data.scenes-numbertales` と同じ方法）。`graph.badge` は宣言をテスト内に書けば分けずに済む | 中流で 3 件、下流で 1 件が失敗する（§2.1） | 最上流 `tests/`。分けたファイルは中流・下流で `exclude` |
| 2 | CHANGELOG 12-23・12-26・12-27 の「下流への影響」に、§2.6 の不足を追記する | `pkg/cloudflare/` を持たない下流では、圧縮ツールとテストが読み込めない | 最上流 `CHANGELOG.md` |
| 3 | VRM・動画の正本を Git に置き続けるかを決める | 1 週間で追跡ファイルが +673 MB、リポジトリは約 1.56 GB（§3.4） | 運用の判断。設定は変えていない |

## 5. User への依頼・判断事項

- 提案 1・2 を最上流で直すか。
- 中流の 26 件の取り込み（コンフリクトは 1 件だけ）。
- 下流で動画欄（`mp4Player.js`）を採用するか。
- VRM・動画の正本の置き場所（提案 3）。
- 実機（Windows Chrome）での初回訪問の計測（前回からの継続。コンテナでは 3.8〜6.7 秒と過大に出る）。

## 6. 次にやるべき 1 手

最上流で提案 1（テストの分離）を先に直し、そのあと中流で取り込む。順番を逆にすると、中流のテストが 3 件失敗したままになる。

## 7. 追記: User の回答への対応（2026-12-28 午後）

§1〜§6 は 09:41 JST 時点の記録。**その直後（09:51 JST）に User が中流へ `1f6311f` を取り込んだ**ため、§2.3 の 26 件は取り込み済みで、§6 の順番は当てはまらなくなった。中流は、失敗していた 3 件のテストも自前で直していた。

| 項目 | User の回答 | 対応 |
| --- | --- | --- |
| 1. 実データを読むテストの分離 | 分けて直す | 対応済み。`tests/data.schema-declarations.test.js` へ移し、`graph.badge` と `sw.deftype.slot` には中流と同じ、作品に依存しないテストを置いた |
| 2. CHANGELOG の追記 | 追記する | 対応済み。12-23〜12-27 の各項目と `docs/fork-sync.md` の表に書いた |
| 3. VRM・動画の正本 | Git に置き続けたい（最終決定は実際の動作と要相談） | 置き場所は変えない。容量は次回以降の点検で見る |
| 4. 下流の動画欄 | 採用したい（急ぎではない） | 未着手。採用した形で動くことは下の試し merge で確かめた |

### 確かめたこと（最上流の `develop@687c99a` に上の修正を重ねた版）

| 対象 | 未取り込み | コンフリクト | テスト |
| --- | --- | --- | --- |
| 中流 `0168d89` | 23 件 | 2（`pages/characters.html`・`tests/section-renders.vrmViewer.test.js`） | 64 ファイル / 903 passed・1 skipped・**失敗 0** |
| 下流 `7ba7be8`（中流が取り込んだ後の見込み。動画欄を採用） | 15 件 | 1（`pages/characters.js`） | 35 ファイル / 303 passed・1 skipped・**失敗 0** |

どちらも使い捨て worktree でだけ行った。本番の merge・push・`.sync/upstream.json` の変更はしていない。

### 次の取り込みで行うこと

- **中流**: `exclude` に `tests/data.schema-declarations.test.js` を足してから取り込む。`characters.html` は `asset-version` だけ上流を採り、`fonts.css` の行は入れない。`section-renders.vrmViewer.test.js` は上流側（実データの検査を移した形）を採る。
- **下流**: `exclude` に `tests/data.schema-declarations.test.js`・`tests/cloudflare-media.test.js`・`tools/compress-media.mjs`・`tests/compress-media.test.js`・`docs/media-compression.md` を足す。`characters.js` は `mp4Player.js` の import だけを残す。動画欄の見た目は CSS を手で移す必要がある（CHANGELOG 12-25）。
