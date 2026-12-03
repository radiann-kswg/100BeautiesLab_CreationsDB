# 2026-12-03 ConversationPattern ラフ入力（NumberTales）

- 作業場所: sub2 ローカル / `develop`（未コミット）

## 目的

「」付きの台詞（`Relation` の `Comments`、`DialogueExamples`）があるキャラについて、`ConversationPattern` の説明文 6 項目（JP/EN）を仮入力する。User が手直ししてから確定させる前提の下書き。

## 対象（User 確定）

- `ConversationPattern` が無く、「」付き `Comments` があってプロンプト未生成の NumberTales/Primary 38 体:
  16, 17, 18, 19, 21, 23, 28, 30, 34, 40, 43, 45, 46, 48, 51, 53, 55, 63, 64, 65, 66, 67, 68, 69, 71, 72, 73, 74, 75, 81, 84, 86, 88, 89, 92, 94, 98, 99
- プロンプト生成済みで空欄が残る 2 体: Primary 95（`TalkingTone` 以外の 5 項目）、SemiPrimary 100（`TalkFrequency` / `AvoidedTopics`）
- 対象外: DestinyFoxRecords/Proxy のラジアン(初代)扇小春（`AI_Optout` の DB。2026-12-02 の判断を継続）、CP が他 DB からの enrich 由来のレコード（錦野姉妹、FLInvestigator78/Primary 79・80）

## 方針

- 2026-07-10 の台詞先行方式に従い、既存フィールドだけを根拠にした（`Character` / `Hobby` / `SpecialSkill` / `Favor` / `Unlike` / `Strength` / `Weakness` / `Summary` / `InStory` / `NumerospecAbout` / 呼称 / `Relation` の `Comments` と他キャラからの返答）。
- User 提供の `data/Works_NumberTales/DataBases/.private/既存会話文.txt` は、16・23・45・63・64・65・66・68・73・89・98 の根拠として読んだだけ。`DialogueExamples` へ転記はしていない（User 判断）。
- `DialogueExamples` は新規作成していない。台詞本文も新たに作っていない。
- 根拠が無い項目は空欄のまま（キー自体を置いていない）。

## 変更点

- `data/Works_NumberTales/DataBases/db_Primary.json`: 38 体に `ConversationPattern` を新設、95 に 5 項目を追記
- `data/Works_NumberTales/DataBases/db_SemiPrimary.json`: 100 に 2 項目を追記
- HEAD 版の本文に文字列で差し込み、`npm run data:order:write` で位置を整列（JSON の往復と prettier の全体整形はしていない。HEAD の時点で prettier 未適用の箇所があるため）

## 追加反映（User 指示）

- EN では日本語の呼称を前に出さない（User 指示）。今回入れた 40 体の EN 49 項目を書き直した。一人称・二人称は日本語を出さずに性質だけ書き（例: a rough feminine first person）、主人の呼び方は `ForMasterCalling_EN` の英語表記にした。日本語の補足（例: `(迷い子さん)` `(如何様)`）も外した。続く User 指示で、語尾・台詞の日本語例示も EN から外した（2026-12-02 の「EN の語尾例示は日本語のまま」は、今回の 40 体では採らない）。意味のある短い台詞は英訳し（例: 'Mind your own business...'）、語尾だけの例は口調の説明に置き換えた。今回の 40 体の EN には日本語が残っていない。
- 既存の CP（15 など今回の対象外）の EN に残る日本語の呼称には手を付けていない。

## 検証

- `npm run data:order:check`: 整列対象 0
- `npm test`: 87 files / 1540 tests 成功。`tests/sync-roleplay-consumers.test.js` だけ読み込み時に SyntaxError（`tools/sync-roleplay-consumers.mjs` 先頭のシバン行が原因とみられる。今回のデータ変更とは無関係）
- `node tools/build-roleplay-prompts.mjs`（plan）: changed=41。プロンプトはまだ書き出していない（CP の手直し後に `npm run roleplay:write`）

## User 確認待ち

- 63: 既存会話文の一人称「私」と呼称欄の「僕」が食い違う。下書きの口調欄は呼称欄の「僕」で書いた。
- 34: 二人称が 2 行あり、名前（34(サトシ) / サンジ）のどちらと対応するかは書いていない。
- 55: `TalkFrequency` / `AvoidedTopics` が空欄（根拠なし。`Unlike` が hideText）。
- 64: `AvoidedTopics` が空欄（`Unlike` が hideText）。
- 28: 78(ナナハ) 宛ての Comment は読めない表記のため根拠に使っていない。
- 75: 一人称の追記内容は前回から保留のまま。下書きでは「私」だけを使った。
- 根拠が薄く 1 文にとどめた項目は主に `TalkFrequency` と `AvoidedTopics`（`Unlike` が 1 語だけのキャラ）。

## 残作業

1. User による手直し（自然な言い回し・設定とのずれの修正）
2. `npm run roleplay:write` で 38 体のプロンプト生成と 95・100 の更新
3. コミット
