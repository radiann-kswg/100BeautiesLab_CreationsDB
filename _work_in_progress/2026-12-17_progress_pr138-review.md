# 2026-12-17　PR #138 レビュー

[PR #138](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/pull/138) の検討用画像を `develop` に取り込めるか確認した。本体は `develop`（`4dc572cb`）のまま、`.cache/` の検証用コピーで `feat/7274-mecha-wip-roughs-20261217`（`76ef6243`）を検証した。

## 指摘と修正案

- `data/Works_UnauthedLogica/DataBases/db_PrimaryMobs.json` の追加12件すべてで `Images` が名前より前にあり、`tests/data.field-order.test.js` の正準順と冪等性の2件が失敗。GitHub 上のチェック4件は成功していた。
- `npm run data:order:write` で `Images` を `Name_EN` の後（7IU55ID1 のみ `Name_RU` の後）へ移す。検証用コピーでは変更がこの1ファイルの12行の移動に限られ、JSON の値はすべて一致した。

## 検証

- 12体の型番と各2件の参照先が一致。追加PNG 24枚は欠落・重複・CRCエラーなし。`pkg/ai-image-policy.mjs` で全件がAI生成・進捗、判定は非推奨（`null`）。画像内の表記などはPR記載どおり検討中として扱う。
- 整列後の `npm run data:order:check` は未整列0件。`npm test -- --maxWorkers=4` は96ファイル・1,761件成功。一時クローンを作るテストはサンドボックス外で再確認した。

## 再レビューと修正

初回の確認後に `70533b0c` で 7274IS14 の設定画と一枚絵が追加された。最新版から整列し直し、`28f04470` で12件のキー順のみを修正してPRに反映した。PR本文の枚数は追加前のもの。最終差分は12体・26枚（7274IS14 は4枚、ほか11体は各2枚）。

- 全26枚の実体、型番との対応、AI生成・進捗・非推奨の判定を再確認。整列前後でデータの値は同一。
- `npm run data:order:check` で全1,472件の未整列0件。`npm test -- --maxWorkers=4` で96ファイル・1,761件成功。`git diff --check` も成功。

## 取り込み結果

GitHubの最新チェック4件は成功。ドラフト解除に伴い旧reviewはキャンセルされ、再実行は成功。ClaudeとCodexのレビュー完了後、未解決の指摘がないことを確認し、[6714a684](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/commit/6714a6848c488e2fd7f0a26422975a50898f14fd) で `develop` にマージした。検証したコミットとマージ後のツリーは一致し、本体ローカルも同コミットへ早送り済み。キー順修正の残作業なし。
