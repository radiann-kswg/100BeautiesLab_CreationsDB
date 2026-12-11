# 進捗: 会話シーン DB（#51 A）

- 日付: 2026-12-11
- ブランチ: `roleplay-feat`（#132 のマージ後に push）
- 決めたこと（User、grilling）: 作品ごとの `#Ref_Scene`（Q4 a）、キャラシートから場面への逆引き（Q5 a）、A と B は別 PR（Q14 a）、最初は `DB_Hidden: true`・`AI_Optout: true`（Q15）

## やったこと

- `data/Works_NumberTales/References/`: `#Ref_Scene` のカタログ、`ref_Scene.json`（空配列）、`$IndexDef_Scene` と `SceneId` / `Participants_DBLink` / `Lines` の型
- `data/db_meta.json`: `$Def_SceneLine`（`Speaker` は `$Def_DBLinkRef`、`$display.role: "dialogueSpeaker"`）
- `lib/basic-renders/keyedDialogue.js`: 話し手ラベルの接頭辞
- `pages/characters.js`: 「登場する会話シーン」節（`findScenesForRecord()`）、トップレベルの台詞リストの整形
- テスト: `tests/keyedDialogue.render.test.js`、`tests/pages.characters.ui-output.test.js`（架空の 2 人と 1 場面）、`tests/data.scenes.test.js`

## 残り（User）

- 最初の場面の入力（創作内容なので User が入れる）。入れたら `DB_Hidden` を外し、`AI_Optout` を見直す
- 他作品へ広げるときは、その作品の References に同じカタログと型を足す
