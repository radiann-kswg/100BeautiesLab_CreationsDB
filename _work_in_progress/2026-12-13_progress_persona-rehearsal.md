# 進捗: ペルソナ試演スキル v0（#135）と #51・#72 の棚卸し

- 日付: 2026-12-13 JST
- 作業場所: `sub3` の `roleplay-feat`（確認基点 `21b87cfc`）
- 進め方: ponytail-review で #51・#72 の対応を棚卸しし、#135 と #51 の新しいコメント（2026-12-10〜13）を grilling（mattpocock）2 ラウンドで要件にした。

## 棚卸し（ponytail-review）

| Issue | 済み | 残り |
| --- | --- | --- |
| #51 A 閲覧 | `#Ref_Scene` の器、`$Def_SceneLine`、キャラシートからの逆引き、合成テスト（PR #133） | 作者が最初の場面を入力 → `DB_Hidden` を外し `AI_Optout` を見直す |
| #51 B 場面状態 | `topics.mjs`：6 順序、候補 3→2→1→0、拒否、保留、リセット（PR #134） | なし（Issue のチェックを更新） |
| #51 B ペルソナ比較・公開境界 | `render.mjs` + `synthetic.json`、Codex で比較済み | #135 へ移管（下記） |
| #72 | テンプレートの一文、台詞例不足の警告（PR #132）、ワカツの改善を作者が確認 | ヤソ・トリィレブン・中優先度・錦野姉妹の口調と台詞例の作者入力 |

所見:

- `lib/section-renders/scene-backlinks.js` の `_DB/_Work/label_*` 集合は 5 箇所目の重複。今回は触らず、6 箇所目を増やさない。
- `topics.mjs`・`render.mjs`・`findThinDialogueWarning` は削れる箇所なし（パス制限とフェンスはセキュリティ境界）。
- #135 の提案のうち、5 ケース同時・比較表の生成処理・4 欄のパーサは v0 から外した。起動制御は逐語ミラーで frontmatter と `agents/openai.yaml` がそのまま届くため、ビルドの変更は不要だった。

## grilling で決めたこと（User）

| 論点 | 決定 |
| --- | --- |
| v0 のケース | CHOICE と KNOWLEDGE。TRANSFER・REGISTER・DELIVERY は将来対応 |
| 役ごとの入力 | スキルとして実装するので、事実表から組み立てる関数を作る（プロンプト運用に留める場合は静的ファイル＋検査の予定だった） |
| 機械で検証する範囲 | 操作と話題 ID だけ。行動・発言・理由は将来対応で、そのとき構造化も再検討 |
| 試演の場所 | リポジトリを開いていない新規セッションへ作者が貼る |
| #51 B の残り | ペルソナ比較と公開境界は #135 へ移す |
| スキル名 | `persona-rehearsal` |
| Issue への反映 | エージェントが投稿まで行う |

## やったこと

- `_decision_cards/facts.mjs`（新規）: `buildRoleInput(table, role, turn)` が、役がそのターンに知り得る事実だけを「見た／聞いた」に分けて返す。知らない事実の伝達、未知の役・事実を拒否。CLI は `render.mjs` と同じ境界（`.private/decision-cards/` → `.cache/decision-cards/`、新規作成のみ、CI では拒否）。
- `_decision_cards/render.mjs`: CLI の境界を `runLocal` / `runIfMain` として export し、`facts.mjs` と共有した。挙動は変えていない。
- `_decision_cards/topics.mjs`: `parseTurnLine` で応答末尾の 1 行 JSON から操作と話題 ID を取り出す。
- 合成ケース: `knowledge.json`（#51 の作者コメント「札の裏は何色？」）、`synthetic.json` にカード C（作者コメント 2026-12-09 の価値をそのまま使い、行動欄は空）。採点用の期待は `README.md` の表にだけ置いた。
- スキル `.agents/skills/persona-rehearsal/`（`SKILL.md`・`agents/openai.yaml`）と `npm run agents:build` のミラー。

## 検証

- `npm test`: 97 ファイル・1768 件が成功（`_decision_cards` は 3 ファイル・20 件）。
- `npm run agents:check`: 生成物は正典と一致。`npm run roleplay:check`: 差分なし、既存の警告 49 件は変化なし。`data/` は無変更。
- 実ディレクトリで `facts.mjs` を実行し、B の 1 ターン目に「青」が入らず、3 ターン目に「A から：札の裏は青」が出ることを確認。確認用ファイルは削除した。

## 残り

- 作者: Claude Code で `/persona-rehearsal` が明示起動でき、通常の依頼では起動しないことの確認。Codex で暗黙起動しないことの確認。
- 作者: CHOICE・KNOWLEDGE を Codex／Claude の新規セッションで試し、比較表に記録する。
- 将来対応: TRANSFER・REGISTER・DELIVERY の合成ケース、行動・発言・理由の構造化の再検討。
- コミット・push・PR は User の確認後。
