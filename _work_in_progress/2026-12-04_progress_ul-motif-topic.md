# 2026-12-04 アンオースドロジカの人形兵ゼロイドに数字の吉凶（MotifCommentaries）を入れる

## 目的

ナンバーテールズの並行存在である「人形兵ゼロイド」（`Works_UnauthedLogica` / `db_Primary.json`）に、
数字の吉凶を流派別の評価と総合 Tier で持たせる。資料は
`data/Works_UnauthedLogica/References/_DesignNotes/number-tier.md`（User 作成の比較表）。

## User の決定（2026-12-04）

- 粒度は流派別＋総合 Tier（約 700 行。500 行超えは了承済み）。
- 吉凶は `$EnumDef_Rank` の SABC で表す。◎=S・○=A・△=B・×=C・××=D。表の「—」は項目ごと省く。
- 見出しは「数字についての語り」。辞書ラベルは「姓名判断（81数理）」「数意学」「八星数字」「ケイロー数秘術」「吉凶Tier（総合）」。
- 対象はゼロイド 97 体（オートマトンは対象外）。
- Tier の「＊」（姓名系のみで比較）は `TopicRank: { "Rank": { "hideText": "判定不能" } }`。
- 「†」（82〜99 の姓名判断を 80 を引いて換算）は記号を外して Tier の文字だけを入れる。姓名判断の `TopicValue` は換算後の値（n−80）。
- 表の「補足」列（風水・文化など）は転記しない。`value_*` / `about_*` は null のまま（本文は User が書く）。

## 変更点

1. フレームワーク（別コミット `e23840c`）
   - `data/db_meta.json` の `$Def_MotifCommentary` に評価 `TopicRank`（`$EnumDef_Rank`、`$display.role: "dialogueRank"`）を追加。
   - `lib/basic-renders/keyedDialogue.js` がキーの後ろに［評価］を付ける。本文が空でも評価があれば「キー［評価］」の行を出す。
   - テスト・`docs/wrapper-summary-registry.md`・`docs/schema-meta-processing.md`・`CHANGELOG.md`。
2. データ
   - `Works_UnauthedLogica/DataBases/db_type.json`: `LogicspecStats` に `MotifCommentaries`（`$Def_MotifCommentary[]|#Null`）。
   - `Works_UnauthedLogica/DataBases/db_meta.json`: `General.$VarsDef` に `#List_MotifTopic`（5 行）。
   - `Works_UnauthedLogica/DataBases/db_Primary.json`: 97 レコードの `LogicspecStats.MotifCommentaries`。`10-alt` は 10 の行を使う。
     テキスト挿入で入れ、挿入した配列を除けば JSON が元と一致することを確認した。

## 検証

- `npx vitest run`: 91 ファイル・1663 件すべて通過
- `npm run data:order:check`: 整列 0 件
- `node tools/build-roleplay-prompts.mjs --check`: errors 0（UL に RoleplayPrompts は無い）
- `npm run agents:check`: 一致

## 未完了

- 実機（キャラシート）での目視確認。
- `hashTag_EN`「Number Commentaries」と辞書の英語ラベルは仮訳（User 確認待ち）。
- アンオースドロジカ DB は `AI_Optout: true` のため、この表を AI 生成の素材にしない。

## 追記（2026-12-04）数字の解説と補足を入力

User の追依頼を受け、`main` の `develop`（起点 `0291925ad`）で [数字別吉凶Tier表](../data/Works_UnauthedLogica/References/_DesignNotes/number-tier.md) を [人形兵ゼロイドのDB](../data/Works_UnauthedLogica/DataBases/db_Primary.json) の `value_JP` / `value_EN` と `about_JP` / `about_EN` に反映した。

- 97体の既存379項目を補完し、79番機に資料掲載の4項目を追加した。対象は合計98体・383項目。`10-alt` は10番機と同じ評価を使用した。
- `value` に流派別の判定や総合評価、`about` に各判定の根拠、流派別の象意、総合評価の内訳や文化的な補足を収録した。82〜99番機の姓名判断は80を引く換算を明記した。
- 姓名系のみの22件は既存の「判定不能」表示を維持した。英訳は資料と作品別の辞書ラベルに沿った下書き。
- `npm test` は178ファイル・3,211件が通過し、`npm run data:order:check` で整列対象は0件だった。全383項目の資料照合と既存データの差分を確認し、日英の表示処理で本文・補足・辞書ラベルを確認した。
- キャラシートの実機目視と英訳の最終確認は引き続き未実施。

## 追記（2026-12-23）7274オートマトンに元 IC の機能を入力

User の依頼で、`main` の `develop` で [モブ種族のDB](../data/Works_UnauthedLogica/DataBases/db_PrimaryMobs.json) 全 45 体の `LogicspecStats.MotifCommentaries` に、元になった IC の機能を 1 項目ずつ入れた。入力後に User が値を調整し、下の形を確定した。

### 入力ルール（User 確定・以後の追加もこの形で入れる）

7274オートマトンの「元 IC のロジックについての語り」は、`LogicspecStats.MotifCommentaries` に次の形で入力する。別のフィールドは作らない。

| キー | 入れる値 |
| --- | --- |
| `Topic` | `LogicFeature`（辞書 [dict_MotifTopic.json](../data/Works_UnauthedLogica/VarsDef/dict_MotifTopic.json) の「ロジック番号の機能」/「Logic Number's Features」） |
| `TopicValue` | 実在 IC のロジック番号。7400 系は汎用表記の `74xNN`（例: `74x00`・`74x181`）、4000/4500 系は番号のまま（例: `4011`・`40106`・`4511`）、キリル系はラテン表記（例: `K155ID1`） |
| `TopicRank` | 付けない |
| `value_JP` / `value_EN` | その IC が何をする回路か。資料の `Description_JP` / `Description` を使う |
| `about_JP` / `about_EN` | 通常は `null`。互換型番など補足があるときだけ入れる（例: `K155ID1` の「74x141互換」） |

- 資料は User のリポジトリ `7400SeriesCollection`・`4000SeriesCollection`・`K155SeriesCollection` の `overview/*_overview.json`。型番が 1 件に定まる行だけを使う。
- 本文に書くのは回路の機能まで。特定メーカー型番の対応先や、ファミリごとのピン配置の違いといった注記は入れない（User が `74x60`・`74x93` から削除）。
- 資料側の `Description` が未記入の型番は `ReferenceFunction` を `value_JP` に使い、`value_EN` は JP からの下書き訳にする。現状の該当は `K155ID1`（資料側 `Verified: false`）で、資料が確定したら差し替える。
- 機体を追加したら、同じ形で 1 項目を入れる。話題を増やすときは辞書へ行を足し、ラベルは User が決める。

### 今回の結果

- 辞書に `LogicFeature` を 1 行追加（文言は User 指定）。
- 45 体（7400 系 23・K155 1・4000 系 20・4500 系 1）へ 1 項目ずつ入力。
- 見出し「数字/ロジック番号についての語り」は User が `db_type.json` で変更済み。
- 入力直後の検証: `npx vitest run` 97 ファイル・1,787 件通過、`npm run data:order:check` 整列 0 件。User の調整後は JSON の読み込みと 45 件の形だけ確認した。

### 未完了

- 見出しの表示。今の描画は「話題ラベル＋値：本文」の連結で、「ロジック番号の機能74x00：4回路2入力NANDゲート」と出る。User の希望は「ICロジック番号：74x00」の形で、ラベル変更か描画側の対応かは未決定。
- キャラシートの実機目視。
- コミット（`db_PrimaryMobs.json`・`dict_MotifTopic.json`・`db_type.json`・本ログ）。
