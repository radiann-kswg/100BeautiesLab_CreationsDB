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

## 第二弾（User の返事を受けて実施）

第一弾は `ee3bc5b8`、第二弾の `develop` 分は `d80f2b7a`、`addon-ai-tag` 分は `888f17d6` で User がコミット済み。

| # | 候補 | 結果 |
| --- | --- | --- |
| 1 | `scripts/` の移行スクリプト 6 本 | 削除（1,295 行）。どれも 2026-07 の一回限りの移行で、参照は `CHANGELOG.md` と互いだけだった |
| 2 | `tools/deepl_py/` | 残す（User 判断。DeepL の機能は Python 版も含めて維持） |
| 3 | `characters.sass` の未使用クラス | 10 個と `@keyframes` 2 つを削除（`.sass` 95 行・`.css` 104 行減）。`bilingual-lines--jp`／`--en` は `characters.js` が `bilingual-lines--${langClass}` で組み立てて使っていたので残した |
| 4 | `glob` → `fs.globSync` | 10 ファイルを置き換え、`glob` を devDependency から外した |
| 5 | `addon-ai-tag` の `all_images_list.txt` | 削除。2026-05-18 に入った画像パスの書き出しで、古いフォルダ名（`Works_Proxies`・`Works_ShouArRiders`）のまま、484 件中 16 件しか現存せず、参照も無かった |
| 6 | VRM の sparse-checkout | `sub3` だけに設定。`sub1`・`sub4` はそのまま |

- CSS は、コマンドラインの Sass では autoprefixer の分が再現できなかったので、新旧の `.sass` をコンパイルした差分を、コミット済みの `.css` に当てた。当てたあとの `.css` と新しいコンパイル結果の差が、元どうしの差と同じであることを確かめた。
- sparse-checkout は `git sparse-checkout set --no-cone '/*' '!/data/Works_UnauthedLogica/VRMs/**/*.vrm'`。`sub3` の `data/Works_UnauthedLogica/VRMs` は 540 MB から 26 MB になり（サムネイルの PNG は残る）、全テスト 102 ファイル・1,847 件が通る。戻すときは `git sparse-checkout disable`。外したパスに新しい `.vrm` を足すと `git add` が断るので、VRM を登録する環境（`sub1`・`sub4`・`main`）には設定していない。
- 検証：`sub4` の `develop` で `npx vitest run --no-file-parallelism` が 100 ファイル・1,828 件成功、`npm run agents:check` と `npm run data:order:check` も成功。`sub1` は `all_images_list.txt` を消しただけなので、テストは回していない。ブラウザでの見た目は確かめていない。

## 調べて、削らないと判断したもの

- フォント（`pages/fonts/` 14.7 MB）：3 つの太さをすべて使っていて、文字の範囲ごとに分けて必要な分だけ読む作りになっている。
- 公開サイト：VRM・GLB・MP4 は 2026-12-27 に R2 配信へ移って公開物から外れている。
- `roleplay-feat` 固有の分（`_decision_cards/` 841 行と Skill `persona-rehearsal`）：参照ゼロのコードは無い。
- `addon-ai-tag` 固有のコード（`tools/patch-aihints.mjs` 4,786 行ほか）：参照ゼロの関数は無い。AIHints のデータは対象外。
- `playwright`：コードからの import は無いが、公開ページの確認で使っている。

## 未完了

- `CHANGELOG.md` の第二弾の項目と本ログの更新は未コミット（`sub4`・`develop`）。
- `develop` → `roleplay-feat` のマージ（`sub3`）は User が行う。
