# 2026-12-20　AIHints 公開に向けた辞書分割の取り込み

## 目的と範囲

本体ローカルの `addon-ai-tag`（`fb0566d1`）へ `develop`（`8af8a5cc`、`60ed2c59`）を取り込み、[フィールド別辞書への移行](./2026-12-20_progress_varsdef.md)後も AIHints の進捗判定と公開範囲を維持する。対象ブランチへの未解決の PR は作業開始時に確認されなかった。

## 競合解消と関連修正

- `data/db_meta.json` は取り込み元の参照形式を使い、拡張側の `AI_Unready` 9件（true 4件、false 5件）を `data/VarsDef/enum_Progress.json` に移した。
- `pkg/cloudflare/scripts/migrate.mjs` はメタの事前検証後に許可表を一度無効化する。フル同期と AIHints 同期の完了を照合する処理を維持した。`pkg/cloudflare/README.md` に辞書の検証と認証設定の両手順を残した。
- `tools/patch-aihints.mjs` と `pkg/cloudflare/scripts/build-ai-image-policy.mjs` で `readMetaSync` を使用。競合解消だけでは見送り対象の8段階を読めず、進捗による除外が抜けることをテストで再現した。
- `tests/cloudflare-ai-image-policy.test.js` と `tests/patch-aihints.gates.test.js` で分割後の判定と辞書欠損を検証。宣言場所を [API 仕様](../docs/api-sw-spec.md)、[AIHints 運用](../docs/ai-hints-usage.md)、エージェント指示と変更履歴に反映した。

## 公開前の確認

- 10本のメタから54定義を展開。レア度の更新と2作品の関係定義の移動をそろえて旧メタと一致。拡張側と `develop` の差分を含む14ファイルの権利・非公開指定に相違なし。
- AIHints を含む7本の DB は取り込み前と同一。構造再同期の試行でも131件すべて変更なし。`sync-numbertales-art.mjs --write` は更新対象なし。
- `npm run agents:check`、`npm run data:order:check` と Vitest 全117ファイルが成功。2,179件成功、1件は PrimaryHuman に対象の corefolder がないためスキップ。
- フル同期、AIHints 同期、画像許可表のドライランが成功。R2 対象270ファイル、D1 レコード715件、AIHints 131件、許可画像479件、参照488件。

## 残作業（コミット時点）

`addon-ai-tag` への push 後に [Cloudflare API 自動更新](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/actions/workflows/cf-api-sync.yml?query=branch%3Aaddon-ai-tag) の各工程と [AI API のメタ](https://database.numbertales-radiann.net/api/ai/meta)、AIHints の認証を確認する。
