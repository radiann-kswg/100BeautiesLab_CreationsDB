# コードの軽量化（参照ゼロのコードを削除）と、残りの削減候補（2026-12-28）

作業場所は `sub4`（`D:\VisualStudio Code Userfile\WebSites\100BeautiesLab_CreationsDB-sub4`）、ブランチは `develop`（`73029316`）。**未コミット**（コミットと push は User が行う）。`sub1`（`addon-ai-tag`）と `sub3`（`roleplay-feat`）は調べただけで、ファイルは変えていない。

## 目的

User の依頼で、`sub4`・`sub1`・`sub3` が担当する各ブランチのコードと構成の無駄を削る。共通のコードは `develop` で直し、拡張ブランチへは通常の一方向マージで届ける。

## 今回の変更（`develop`・6 ファイル・272 行減）

どこからも呼ばれていない関数と定数だけを消した。動作は変わらない。

| ファイル | 消したもの |
| --- | --- |
| `pages/characters.js`（138 行減） | `renderDBLinkResolved()`（表示は `lib/section-renders/dblink.js` が担当）、`buildIndexChipText()`、`appendAIGenerationNote()`、`$$`、テストから使われていない `__isWIPAssetForTest()` |
| `pkg/cloudflare/worker.js`（77 行減） | `resolveAndFetchDbFromR2()` と、それだけが使っていた `existsInR2()`・`CONVENTIONAL_DB_FILES`・空になった区切りコメント |
| `lib/graph/graph-edge-route.js`（44 行減） | `__unusedOffsetBendParallel()` |
| `tools/normalize-callings.mjs`（9 行減） | `findNextQuote()` |
| `pages/relations.js`（3 行減） | `THUMB_CONCURRENCY` |
| `README.md`（1 行減） | 関数一覧の `renderDBLinkResolved()` の行 |

- `pkg/cloudflare/worker.js` の `isValidJsonFile()` も未使用だが、入力検証なので残した。
- `addon-ai-tag` 側の `worker.js` は、消した範囲を変えていないので、マージで衝突しない見込み。

## 検証

- `npx vitest run --no-file-parallelism`（1 ファイルずつ）：100 ファイル・1,828 件が成功（85.6 秒）。
- `npm run agents:check`：生成物は正典と一致。
- 変更した 5 つの JS は `node --check` で構文を確認。改行は CRLF のまま。
- ブラウザでの表示とロード時間は測っていない（消したのは呼ばれていないコードだけ）。

## 残りの候補（User の判断待ち。まだ何も消していない）

| # | ブランチ | 候補 | 減る量 | 判断が要る理由 |
| --- | --- | --- | --- | --- |
| 1 | `develop` | `scripts/` の移行スクリプト 6 本（`migrate-appearance-detail` など。参照は `CHANGELOG.md` と互いだけ） | 1,295 行 | 済んだ移行の道具を消す判断。Git 履歴には残る |
| 2 | `develop` | `tools/deepl_py/`（`tools/deepl/` の Python 版。2026-07-02 から更新なし） | 約 780 行 | Skill `localize-en-draft` と `docs/deepl-localization.md` が案内している。機能を消す判断 |
| 3 | `develop` | `pages/characters.sass` の使われていないクラス 12 個（`btn-secondary`・`btn-ghost`・`btn-error`・`btn-sm`・`btn-lg`・`error-actions`・`no-images`・`bilingual-lines--jp/--en`・`slide-in`・`pulse`・`skip-link`） | 数十行 | CSS は VS Code の Live Sass Compiler で作り直す必要がある |
| 4 | `develop` | devDependency の `glob` を Node 標準の `fs.globSync` に替える（テスト 10 ファイル・19 か所） | 依存 1 個 | オプションの書き方が少し違うので、テストを 1 本ずつ確かめながら替える |
| 5 | `addon-ai-tag` | ルートの `all_images_list.txt`（画像パスの一覧・UTF-16・74 KB。どこからも参照なし） | 1 ファイル | このブランチだけにあるファイルを消す判断 |
| 6 | 各クローン | `.git` が 1 つ 1.7〜1.8 GB、作業ツリーの `data/Works_UnauthedLogica` が 721 MB。VRM を触らない環境は sparse-checkout で外せる | 1 環境あたり約 0.7 GB | ローカルの構成を変える判断。履歴の書き換えはしない |

調べて、削らないと判断したもの。

- フォント（`pages/fonts/` 14.7 MB）：3 つの太さをすべて使っていて、文字の範囲ごとに分けて必要な分だけ読む作りになっている。
- 公開サイト：VRM・GLB・MP4 は 2026-12-27 に R2 配信へ移って公開物から外れている。
- `roleplay-feat` 固有の分（`_decision_cards/` 841 行と Skill `persona-rehearsal`）：参照ゼロのコードは無い。
- `addon-ai-tag` 固有のコード（`tools/patch-aihints.mjs` 4,786 行ほか）：参照ゼロの関数は無い。AIHints のデータは対象外。
- `playwright`：コードからの import は無いが、公開ページの確認で使っている。

## 未完了

- User によるコミットと push（`develop`）。そのあと `develop` → `addon-ai-tag`・`roleplay-feat` の一方向マージで届く。
- 上の候補 1〜6 の判断。
