# 2026-12-02 ConversationPattern 推敲（NumberTales）

- 作業場所: main ローカル / `develop`（未コミット）

## 目的

`DialogueExamples` と `Relation` の `Comments` を原典に、`ConversationPattern` の説明文 6 項目を推敲する。

## 対象

- NumberTales の 59 件（Primary 53 / PrimaryHuman 2 / SemiPrimary 4）。6 項目がすべて記入済みで台詞例があるレコード。
- 対象外: カタログが `AI_Optout: true` の DB に属する 4 件（DestinyFoxRecords/Proxy 1、FLInvestigator78/PrimaryDealer 2、UnauthedLogica/Primary 1）。

## 変更点の要約

1. 推敲案レポート（約 130 項目、現行 → 案 JP/EN ＋ 根拠の台詞）を `.cache/conversation-pattern-review/report.md` に作成。**説明文への反映は未実施**（採否は User 判断）。
2. User 確定の誤字・誤表現 5 件を反映: 27「収縮度→習熟度」、78「聴講」（JP は User 修正、EN を追従）、60「演出側→出演側」、76「おどおどしい→おどおどしている」「自信不振→自信不足」、000「愛撫する→愛でる」。3(ナオ)「お嬢際」は意図的な表記のため変更しない。
3. 呼称欄を台詞に揃えた（追記が基本）: 1・2・6・22・29・44・47・56・零 零、EN のみ 60・62。
4. 既存 EN の規則ずれを修正: `Comments_EN` の代名詞（相手の GenderType 準拠）、`lol`→`hehe`、崩れた英文、`Comments_EN` の引用符抜け（77・78・85・87・93・97）、「契約時の自己紹介」の `about_EN` 表記ゆれ。

適用内容の一覧は `.cache/conversation-pattern-review/apply-fixes.mjs` の `ops`。

## 影響範囲

- `data/Works_NumberTales/DataBases/db_Primary.json` / `db_PrimaryHuman.json` / `db_SemiPrimary.json`

## 検証

- `npm test`: 174 files / 3081 tests 成功。

## 追加反映（User 回答後）

5. 推敲案 118 項目を説明文へ反映（JP / EN）。EN の語尾例示は日本語のまま示す形に統一。見送り 9 項目: 3 AvoidedTopics（「お嬢際」は意図的）、11 TalkingTone・14 ConversationNotes・零 零 TopicPreference（加筆が強すぎる懸念）、44 TalkingTone・000 TalkingTone（根拠 2 箇所のみ）、22 TopicPreference・3×11 PreferredTopics（意図未確認）、78 AvoidedTopics（対応済み）。80 TalkingTone は「他のナンバーテールズには砕けた物言い」の一文だけ除外。
6. User 回答の個別反映: 26「周りに引けを取らない」、47「周りに自分の素質をどう理解されずとも」、61「周りからの視線にもなりふり構わず」、32「姉や(ねえや)」、52 イカサマへの静観・黙認、57 人目に触れない範囲で漫画を描く＋まれに一人称「ぼく」（呼称欄にも追記）、54 `GenderType: "FemaleNeutral"`（仮置き。27→54 のコメント EN を She へ）。2「対称的」・85「Mk.D7」は意図的なので変更なし。
7. 台詞・コメント側の明確な誤字 21 箇所を修正（一覧は `.cache/conversation-pattern-review/apply-fixes2.mjs`）。
8. JP にあって EN に無かった語句を補完（11・15・1・7・12・56・58・93・6・57・3・222A）。

検証: `npm test` 174 files / 3081 tests 成功、`npm run data:order:check` 整列対象 0。

## 追加反映 2（User 再回答後）

9. 一人称「ぼく」の付け替え: 57 への追記を取り消し（漫画の記述は維持）、50 の呼称欄を「ぼく ※稀」へ。50 の慌てる描写（台詞 1・コメント 1・説明文の例示）を「ぼく」に統一。
10. 見送り項目の採用: 11（一昔前の軍師風の語尾）、14（自然な文面へ整えて加筆）、44・000（過去作の口調どおり採用）、零 零（「早急に持ち場へ戻りたがる」。根拠の台詞は本人の復帰の話）、22「大口をたたきすぎる」、3×11「新人と談笑することを好み」。80 の「砕けた物言い」は省略のまま。
11. 台詞側: 12「防災点検」、60「顔に泥を塗る」、35→44「賢明なフリ」、76「やめてください」。61 は説明文に「60(ムソ)ちゃん」呼びを明記（台詞は既に統一済み）。10「業務執行妨害」、14・52 の略語表現は User 判断で現状維持。
一覧は `.cache/conversation-pattern-review/apply-fixes3.mjs`。検証: `npm test` 174 files / 3081 tests 成功、`data:order:check` 整列対象 0。

## 未完了タスク・User 判断待ち

- 75(シチゴ) の一人称への追記内容（現状「私(わたし)」のまま未変更）。
- 未回答の台詞側表記: 24「曜日ドラマ」、77「ガドゲ連中」「取っ掛りやすい」、80 の語尾表記ゆれ ほか（レポート各キャラの「気づき」参照）。
- `AI_Optout: true` の 4 件は User 判断により対象外で確定。
- 未コミット（`data/Works_NumberTales/DataBases/` の 3 ファイルと本ログ）。
