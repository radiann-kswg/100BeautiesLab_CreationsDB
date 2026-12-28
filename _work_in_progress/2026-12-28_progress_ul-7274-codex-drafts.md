# 2026-12-28 7274 オートマトンの Codex 検討案 41 機を仮収録

## 目的

Codex（GPT）がまとめた 7274 の仮メカデザイン 41 機（監修前）を、User の依頼で `db_Mobs7274.json` へ仮収録する。

## 作業場所・出典

- `main` 環境・`develop`。コミットは User（未コミットのまま渡す）。
- 出典: CharacterVRMs `claude-training` の `f1150622`（`codex-training` の `61ef8726` をマージ）、`100BeautiesLab-CharacterNative/UnauthedLogica/DesignSystem/7400sCCP8/concepts.md`。番号と根拠は同じフォルダの `sources.md`。

## 変更点（`data/Works_UnauthedLogica/DataBases/db_Mobs7274.json` のみ、24 → 52 件）

| 区分 | 件数 | 入れ方 |
| --- | ---: | --- |
| 新規 | 28 | `Logic`・`Progress: "notProceeded"`・`AppearanceDetail` 4 項目・`LogicspecStats.MotifCommentaries`（IC の機能）だけのレコードを番号順に追加 |
| 再検討 | 12 | 既存レコードの `AppearanceDetail` の末尾へ 4 項目を追加。既存の値と `Progress`（`stillTentative`）は変えていない |
| 141 の比較案 | 1 | User が作った 74x141 の `AppearanceDetail: null` を 4 項目で埋めた。ほかの値は変えていない |

- `AppearanceDetail` の 4 項目は「輪郭の主役」（`Formation: null`）、「通常姿と駆動」（`normalBody`）、「コアへの収納案」（`coreMode`）、「武装の構えと可動部」（`armoredBody`）。どれも `#Element_BodyType` / `#DesignAttr_Overview` で、本文は Codex の文をそのまま入れた。
- 監修前の印は `Note_JP`: 新規「Codex（GPT）による検討案（監修前）」、再検討「Codex（GPT）による再検討案（監修前）」、141「Codex（GPT）による7274での比較案（監修前）」。
- Codex の案に無い項目（名前・型番・コードネーム・クラス・身長体重・レア度・`LogicspecAbout`）と英訳（`_EN` は `null`）は入れていない。
- 「7400sCCP8での役割」「見分ける試験」は合う欄が無いので DB に入れていない（出典を参照）。

## 検証

- 追加は取り消し前で 3,214 行（取り消し後は約 2,500 行）で、既存行の書き換えは `"AppearanceDetail": null`（141）と、配列を続けるためのカンマだけ。差し込み後の JSON が「既存の値＋追加分」と一致することをスクリプトで確かめた。
- `prettier --check`・`npm run data:order:check`（整列 0 件）は通過。
- `npm test` は 3 件失敗。`graph.edge-route` の処理時間（41.0ms / 上限 40ms）と、`pages.characters.ui-output` の K155 の 2 件。後者は同時に進んでいる `LogicAlt` → `SameLogica_DBLink` の変更に関わるテストで、今回の追加とは別。

## 未完了・User 判断待ち

- 公開範囲: `Mobs7274` は公開 DB で、`notProceeded` もサイト・実 API に出る。隠す場合は `isPrivate: true`。CreationsAI では `notProceeded` / `stillTentative` とも `AI_Unready` で除外される。
- 28 機の名前・型番などの設定、英訳、`localize-proofread` の差分校正は未実施。
- 60 と 141 の `SameLogica_DBLink` の `_DB` が `Mobs7274`（相手の K155 は `Mobs755`）。未修正。

## 追記（2026-12-28 夜）: 新規 28 機のモチーフ情報とレア度

User が 28 機へ名前などを仮入力したあと、依頼を受けて次を入れた。

- `ExistingRarity`: `7400SeriesCollection`（`main` の `91b0f4b0`）の `overview/7400_series_ic_overview.json` の `Rarity` を、`dict_ExistingRarity.json` の記号へ置き換えて入力（C 8・N 9・N+ 2・R 5・R+ 1・UR 2）。
- `LogicspecStats.MotifCommentaries`: `value_JP` を Codex の IC 欄の文から資料の `Description_JP` へ差し替え、`value_EN` に `Description` を入れた。2026-12-04 の入力ルールに合わせ、74x521 のメーカー型番の例示だけ外した。
- 74x154 の `AppearanceDetail` が名前より前にあり `tests/data.field-order.test.js` が 2 件失敗していたので、キーの位置だけ正準順へ移した（値は不変）。
- 名前の変更（11・20・27・30・93・112）: 旧名は `data/`・`docs/`・`lib/`・`pages/`・`tests/`・`tools/` に残っていなかった。74 の `CodeName` だけ旧 11 番機と同じ「トリプルトライAND」のまま（User に確認中、未変更）。

検証: `prettier --check` 通過、`npm run data:order:check` 整列 0/1536 件、`npm test` 100 ファイル・1,855 件通過。

## 追記（2026-12-28 夜 その2）: クラスとキリル名の仮埋め

User の依頼で、新規 28 機の空欄だけを仮埋めした（入力済みの値は不変。スキーマに仮の印が無いので、ここの一覧で見分ける。監修前）。

- `Class`（同じ種類の既存機に合わせた）: 10・32・132 ＝ ベーシックコモンズ、109 ＝ メモリカ、374 ＝ ベーシックコモンズ＋メモリカ（574 と同じ）、521 ＝ ジャッチャー、760 ＝ ベーシックバッファーズ。
- `Name_RU`（`Name_EN` の音写）: 161 Синкроунт、193 ЭджКроунт、221 Бив、240 Инвуфферлайн、241/244/541 Буфферлайн Мк.1/Мк.2/Мк.3、257 Малплекс、284 Апмалтер、285 Лоумалтер、374 Трлоп、574 ТреБайДФФлип。
- `ModelNumber_RU`: 221・257 ＝ `АМ-ЛГ 7274ИС<番号>`。

検証: `prettier --check` 通過、`data:order:check` 0/1536 件、`npm test` 1,855 件通過。既存機（82・89・93・124・189・225・280・381・382）のキリル名は空のまま。
