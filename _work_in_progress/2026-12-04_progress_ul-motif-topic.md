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
