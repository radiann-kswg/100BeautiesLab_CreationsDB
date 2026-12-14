# 2026-12-14 NumberTales のロールプレイプロンプト補完状況（バイナの仮入力と一覧）

2026-12-14 JST。作業場所は `sub2` の `develop`（確認基点 `c3ed2325`）。作者の依頼で、バイナ（NTS-2B / `Num: "2-alt"`）の `ConversationPattern` と台詞の英訳を仮入力し、あわせて NumberTales の入力状況を実データで数え直した。関連タスクは [T-21](./2026-07-25_remaining-task.md)。

## 目的

- バイナの配布用ロールプレイプロンプトを生成できる状態にする。
- 2026-08-29 時点で Git 管轄外のメモ（`.private/ConversationPattern残留タスク.md`）に置いていた 52 件の残留一覧を、実測値で作り直し、共有できる進捗ログへ移す。

## 変更点の要約

### バイナ（`2-alt`）

- [T-21](./2026-07-25_remaining-task.md) の「`DialogueExamples` 先行方式」に従った。根拠は、作者が入力した台詞 4 件（初対面の挨拶／開発支援ソフトウェアとして／コアフォルダ形態時／22(フジ)のコアフォルダに関して）、`DB_Secondary` の 0xA(エース) とのやりとりにあるバイナの返答 1 件、既存フィールド（`Character` / `Hobby` / `SpecialSkill` / `Favor` / `Unlike` / `Strength` / `Weakness` / `Relation` の一言）だけ。台詞本文（`value_JP` / `about_JP`）は変更していない。
- `ConversationPattern` の 6 項目の JP/EN を仮入力した。作者が確認して手直しする前提の下書き。0xA の名前や関係性は書かず、「同じ電脳個体のような相手には驚きつつ素性を尋ねる」という一般形にした。
- 台詞 4 件の `value_EN` / `about_EN` と、`Relation` の一言 5 件の `Comments_EN` を英訳した。代名詞は `GenderType` に従い、状況説明は既存の訳（「初対面の挨拶」→ `Introduction upon first meeting` など）にそろえた。
- `ConversationPattern` の位置は `data:order:write` で正準順（`RelationNotes_JP` の前）へ整列した。
- 作者が `c3ed2325` で [roleplay-prompt-2-alt.md](../data/Works_NumberTales/RoleplayPrompts/DB_Primary/roleplay-prompt-2-alt.md)（9,299B）を書き出し、`develop` へコミットした。

### 入力状況の一覧

下の表は、`db_Primary.json` / `db_SemiPrimary.json` の実データと、`node tools/build-roleplay-prompts.mjs --work=NumberTales` のレポート（`roleplay-report.json`）から作った。元の 52 件は 2026-08-29 時点の残留メモと同じ対象で、各行の状態だけを今日の値に更新している。

## 影響範囲（編集したファイル）

- [db_Primary.json](../data/Works_NumberTales/DataBases/db_Primary.json)（バイナのレコードのみ。他レコードの意味差分は 0）
- [roleplay-prompt-2-alt.md](../data/Works_NumberTales/RoleplayPrompts/DB_Primary/roleplay-prompt-2-alt.md)（新規生成）
- 本ログ、[残タスク台帳](./2026-07-25_remaining-task.md)（T-21 の追記と索引の 1 行）

## 集計（全 52 件）

| 状態 | 件数 | 対象 |
| ---- | ---- | ---- |
| 完了（本文6・英訳6・台詞例あり・プロンプト有） | 5 | 42, 70, 2-alt, 222A, 222B |
| 台詞例のみ残り（本文・英訳は6/6） | 36 | 16, 17, 18, 19, 21, 23, 28, 30, 34, 40, 43, 45, 46, 48, 51, 53, 63, 65, 66, 67, 68, 69, 71, 72, 73, 74, 75, 81, 84, 86, 88, 89, 92, 94, 98, 99 |
| 本文の一部が欠け | 2 | 55, 64 |
| 本文が未入力（プロンプト未生成） | 9 | 82, 10-alt, 111, 216-cub, 666, 777, 777.Jackpot, 888, 64-sxp |

- 列の見かた: 本文/英訳 は `ConversationPattern` の 6 テキスト項目のうち入力済みの数。台詞例 は `DialogueExamples` の件数（括弧内は `value_EN` 入り）。⚠ は `roleplay:plan` の `WARN[dialogue]`（台詞例が少ないのに口調の説明に語尾・口癖系の語がある）。
- `TouchReactions`（接触への反応）は、この表の全キャラで未入力。

## 一覧

| Num | 名前 | Progress | DB | 本文 | 英訳 | 台詞例 | プロンプト | ⚠ | 残り |
| --- | ---- | -------- | -- | ---- | ---- | ------ | ---------- | -- | ---- |
| 16 | 16(ソロク) | released | Primary | 6/6 | 6/6 | 0(0) | ✅ | 語尾 | 台詞例 |
| 17 | 17(トナ) | released | Primary | 6/6 | 6/6 | 0(0) | ✅ | 台詞例少 | 台詞例 |
| 18 | 18(トウヤ) | released | Primary | 6/6 | 6/6 | 0(0) | ✅ | 台詞例少 | 台詞例 |
| 19 | 19(トク) | released | Primary | 6/6 | 6/6 | 0(0) | ✅ | 台詞例少 | 台詞例 |
| 21 | 21(ハツヒ) | released | Primary | 6/6 | 6/6 | 0(0) | ✅ | 台詞例少 | 台詞例 |
| 23 | 23(ツグミ) | released | Primary | 6/6 | 6/6 | 0(0) | ✅ | 台詞例少 | 台詞例 |
| 28 | 28(ニハチ) | released | Primary | 6/6 | 6/6 | 0(0) | ✅ | 台詞例少 | 台詞例 |
| 30 | 30(ミツト) | released | Primary | 6/6 | 6/6 | 0(0) | ✅ | 台詞例少 | 台詞例 |
| 34 | 34(サトシ) | released | Primary | 6/6 | 6/6 | 0(0) | ✅ | 台詞例少 | 台詞例 |
| 40 | 40(ヨソ) | released | Primary | 6/6 | 6/6 | 0(0) | ✅ | 崩 | 台詞例 |
| 42 | 42(ヨツグ) | released | Primary | 6/6 | 6/6 | 6(6) | ✅ |  | — |
| 43 | 43(シトミ) | released | Primary | 6/6 | 6/6 | 0(0) | ✅ | 崩 | 台詞例 |
| 45 | 45(シゴ) | released | Primary | 6/6 | 6/6 | 0(0) | ✅ | 台詞例少 | 台詞例 |
| 46 | 46(シロー) | released | Primary | 6/6 | 6/6 | 0(0) | ✅ | 語尾・崩 | 台詞例 |
| 48 | 48(シハチ) | released | Primary | 6/6 | 6/6 | 0(0) | ✅ | 台詞例少 | 台詞例 |
| 51 | 51(イソイチ) | released | Primary | 6/6 | 6/6 | 0(0) | ✅ | 台詞例少 | 台詞例 |
| 53 | 53(イツゾウ) | released | Primary | 6/6 | 6/6 | 0(0) | ✅ | 台詞例少 | 台詞例 |
| 55 | 55(イソゴ) | released | Primary | 4/6 | 4/6 | 0(0) | ✅ | 台詞例少 | 本文の欠け: TalkFrequency・AvoidedTopics / 台詞例 |
| 63 | 63(ムツミ) | released | Primary | 6/6 | 6/6 | 0(0) | ✅ | 語尾 | 台詞例 |
| 64 | 64(ムトシ) | released | Primary | 5/6 | 5/6 | 0(0) | ✅ | 語尾・崩 | 本文の欠け: AvoidedTopics / 台詞例 |
| 65 | 65(ロクゴ) | released | Primary | 6/6 | 6/6 | 0(0) | ✅ | 台詞例少 | 台詞例 |
| 66 | 66(ムロク) | released | Primary | 6/6 | 6/6 | 0(0) | ✅ | 崩 | 台詞例 |
| 67 | 67(ムナ) | released | Primary | 6/6 | 6/6 | 0(0) | ✅ | 台詞例少 | 台詞例 |
| 68 | 68(ロクヤ) | released | Primary | 6/6 | 6/6 | 0(0) | ✅ | 台詞例少 | 台詞例 |
| 69 | 69(ロック) | released | Primary | 6/6 | 6/6 | 0(0) | ✅ | 崩 | 台詞例 |
| 70 | 70(ナナト) | released | Primary | 6/6 | 6/6 | 5(5) | ✅ |  | — |
| 71 | 71(ナナヒ) | released | Primary | 6/6 | 6/6 | 0(0) | ✅ | 語尾 | 台詞例 |
| 72 | 72(ナフタ) | released | Primary | 6/6 | 6/6 | 0(0) | ✅ | 台詞例少 | 台詞例 |
| 73 | 73(ナトミ) | released | Primary | 6/6 | 6/6 | 0(0) | ✅ | 台詞例少 | 台詞例 |
| 74 | 74(ナナヨ) | released | Primary | 6/6 | 6/6 | 0(0) | ✅ | 台詞例少 | 台詞例 |
| 75 | 75(シチゴ) | released | Primary | 6/6 | 6/6 | 0(0) | ✅ | 台詞例少 | 台詞例 |
| 81 | 81(ヤイチ) | released | Primary | 6/6 | 6/6 | 0(0) | ✅ | 台詞例少 | 台詞例 |
| 82 | 82(ヤソジ) | **nowCreating** | Primary | 0/6 | 0/6 | 0(0) | — |  | 本文6項目すべて |
| 84 | 84(ヤツヨ) | released | Primary | 6/6 | 6/6 | 0(0) | ✅ | 語尾 | 台詞例 |
| 86 | 86(ハチロ) | released | Primary | 6/6 | 6/6 | 0(0) | ✅ | 台詞例少 | 台詞例 |
| 88 | 88(ヤソハチ) | released | Primary | 6/6 | 6/6 | 0(0) | ✅ | 台詞例少 | 台詞例 |
| 89 | 89(ヤスモ) | released | Primary | 6/6 | 6/6 | 0(0) | ✅ | 語尾・崩 | 台詞例 |
| 92 | 92(コトジ) | released | Primary | 6/6 | 6/6 | 0(0) | ✅ | 台詞例少 | 台詞例 |
| 94 | 94(ツクシ) | released | Primary | 6/6 | 6/6 | 0(0) | ✅ | 語尾 | 台詞例 |
| 98 | 98(キュウヤ) | released | Primary | 6/6 | 6/6 | 0(0) | ✅ | 台詞例少 | 台詞例 |
| 99 | 99(ツクモ) | released | Primary | 6/6 | 6/6 | 0(0) | ✅ | 台詞例少 | 台詞例 |
| 2-alt | バイナ | released | Primary | 6/6 | 6/6 | 4(4) | ✅ |  | — |
| 10-alt | ディケ | **stillTentative** | Primary | 0/6 | 0/6 | 0(0) | — |  | 本文6項目すべて |
| 111 | 111(アイズ) | released | SemiPrimary | 0/6 | 0/6 | 0(0) | — |  | 本文6項目すべて |
| 216-cub | 216(リク) | **stillTentative** | SemiPrimary | 0/6 | 0/6 | 0(0) | — |  | 本文6項目すべて |
| 222A | 222(ペルゲン) | released | SemiPrimary | 6/6 | 6/6 | 6(6) | ✅ |  | — |
| 222B | 222(ドッペル) | released | SemiPrimary | 6/6 | 6/6 | 6(6) | ✅ |  | — |
| 666 | 666(リリス) | released | SemiPrimary | 0/6 | 0/6 | 0(0) | — |  | 本文6項目すべて |
| 777 | 777(ヨロコビ) | released | SemiPrimary | 0/6 | 0/6 | 0(0) | — |  | 本文6項目すべて |
| 777.Jackpot | 777(ヨロコビ)【Jackpot】 | released | SemiPrimary | 0/6 | 0/6 | 0(0) | — |  | 本文6項目すべて |
| 888 | 888(ムゲン) | released | SemiPrimary | 0/6 | 0/6 | 0(0) | — |  | 本文6項目すべて |
| 64-sxp | ゼフィア | **stillTentative** | SemiPrimary | 0/6 | 0/6 | 0(0) | — |  | 本文6項目すべて |

## 検証

| 確認 | 結果 |
| ---- | ---- |
| `node tools/build-roleplay-prompts.mjs --id=2-alt`（書き出し前の dry-run） | changed=1、errors=0、`WARN[dialogue]` なし |
| `node tools/build-roleplay-prompts.mjs --work=NumberTales`（書き出し後） | unchanged=103、noCpSkip=235、enriched=5、errors=0。`WARN[dialogue]` は 49 件（上の一覧の ⚠ 付き 38 件を含む） |
| `npm run data:order:check` | 0/1472 |
| `tests/data.sanity` / `data.shape` / `data.field-order` / `data.roleplay-prompts` | 4 ファイル・153 件 成功 |
| `npm test` 全体、`roleplay:check`、キャラシートのブラウザ確認 | 未実施 |
| `localize-proofread`（今回のバイナの JP/EN 差分） | 実施済み（2026-12-14）。fix 0 / suggest 4。[校正判断台帳](./2026-10-07_localize-proofread-ledger.md)の W-NTS-01〜04 に追記し、4 件とも反映済み（01 は 42 側、04 は口調に敬語の例外を追記） |

## 未完了・作者判断待ち

### バイナ

- 仮入力の確認と手直し（6 項目の JP/EN）。
- 二人称: `SecondPersonCalling_JP` は `[※名前呼び]` だが、台詞 3 件目（「あなたのぬくもり…」）と `DB_Secondary` の返答は「あなた」「あなたたち」と呼びかけている。生成プロンプトの二人称は今のところ「名前呼び」だけになる。
- 台詞例の 5 件目: `DB_Secondary` の返答（英訳済み）を `DialogueExamples` へ足すか。4 件以下で口調の説明に語尾などの語があると警告が出る（今回は語を避けたので警告なし）。
- `Related` へ 12(トウジ)・1(ハジメ) を足すか。2 人のプロンプトにはバイナへの言及があるが、バイナ側の `Related` には無い。
- `TouchReactions`: 一覧の全員が未入力。作るなら作者の台詞が先。

### 一覧全体

- 台詞例のみ残り 36 件: 作者が `DialogueExamples` を入力する（T-21 の手順 1）。
- 本文の欠け 2 件: 55 は `TalkFrequency` と `AvoidedTopics`、64 は `AvoidedTopics`。根拠になる既存フィールドが無い項目は、12/03 の仮入力でも空欄のままにしている。
- 本文が未入力の 9 件: 進捗待ちが 4 件（82 は `nowCreating`、10-alt・216-cub・64-sxp は `stillTentative`）、リリース済みが 5 件（111・666・777・777.Jackpot・888）。後者は作者の台詞入力が先。
- Git 管轄外の旧メモ（`.private/ConversationPattern残留タスク.md`）は、同じ表を持つ二重管理になっている。残すか、本ログへのポインタに置き換えるかは作者が決める。

## 申し送り

- [.claude/settings.json](../.claude/settings.json) の PostToolUse フックは、Edit/Write した `.json` に、設定ファイルなしの素の `npx prettier --write` をかける。`db_Primary.json` の現行書式は Prettier の既定出力と異なるため、そのまま整形すると 1 レコードの変更に対して約 3,700 行の差分が出る。今回は整形後に、HEAD の書式を保ったまま対象の 2 ブロック（`ConversationPattern` と `Relation`）だけを戻し、意味の差分がバイナのみであることを確かめた。巨大な JSON をエージェントが直接編集するときは、差分の行数を必ず確認する。フックの対象から外すか Prettier の設定を揃えるかは未決定（作者判断）。

## 参考

- [残タスク台帳 T-21](./2026-07-25_remaining-task.md)
- [12/03 の仮入力](./2026-12-03_progress_conversation-pattern-rough.md)
- [12/02 の推敲](./2026-12-02_progress_conversation-pattern-review.md)
- [12/09 のプロンプト品質の検討](./2026-12-09_progress_roleplay-prompt-quality.md)
- [ロールプレイプロンプト生成の仕様](../docs/roleplay-prompt-generation.md)
- [英訳ルール](../docs/localization-en-rules.md)
