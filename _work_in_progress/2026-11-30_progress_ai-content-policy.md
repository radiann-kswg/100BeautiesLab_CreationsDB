# 2026-11-30 ガイドラインの違反行為・OK/NG リストを AI 向けに機械可読化

作業環境: `main`（本体ローカル）/ ブランチ `develop`。下流は CreationsAI の作業ツリー（ブランチ `claude/goofy-mendeleev-fe07c5`）。コミット済み（CreationsDB `00e49eac` / CreationsAI `83dfff7`）。`addon-ai-tag` へはローカルでマージ済みで、どのブランチも push は未実施。

## 目的

二次創作ガイドラインの「違反行為（①〜⑤）」と「OK/NG リスト」を、AI 向けの利用側（CreationsAI）が機械的に読めるようにする。これまで下流へ伝わっていたのは「誰の・どの画像を使ってよいか」（`AI_Optout` 系）だけで、「何を生成してはいけないか」は載っていなかった。

## 合意事項（User 回答・2026-11-30）

- 目的は「禁止内容を下流へ宣言する」こと。下流は CreationsAI。
- 表の 4 段階（OK / 黙認 / 許可が必要 / NG）は解釈せずそのまま転記する。AI での扱いは NG を禁止、許可が必要を要許可とする。
- 宣言の正典は `develop`（権利軸の JSON と同じ運用。`addon-ai-tag` は一方向の取り込みで追従）。
- 判断が分かれるところは安全側へ統一する。日英で段階が食い違うセルは厳しい側（`OK` < `Tolerated` < 注釈のみ < `PermitRequired` < `NG`）を採る。注釈のみのセルと、許可を確認できない要許可の項目は、利用側で許可として扱わない。

## 変更点の要約

| リポジトリ | 変更 |
| --- | --- |
| CreationsDB（develop） | `tools/build-ai-content-policy.mjs` が `guideline.md`（正本）/ `guideline.en.md` から `data/ai_content_policy.json` を生成。`tests/ai-content-policy.sync.test.js` が再生成忘れ・注釈参照切れ・作品の列割り当てを検査。npm scripts `content-policy:plan` / `content-policy:write` |
| CreationsAI | `scripts/lib/policy.js` に `buildContentPolicySummary()` を追加。`policy.json` の `content_policy`（作品別の `prohibited` / `permit_required` / `see_notes` と注釈）と、両マニフェストのヘッダー（全作品共通の違反行為）へ出力 |

ガイドライン本文は編集していない（読み取りのみ）。

## データの確認（プロファイル）

- 表は 17 項目 × 7 列 = 119 セル。OK 35 / 黙認 25 / 許可が必要 20 / NG 31 / 注釈のみ 8。表記は 23 種類で、すべて 4 段階の語の先頭一致か注釈参照だけのセルに分類できた（未知の表記は 0）。
- 違反行為は日英とも 5 件、注釈は日英とも 12 件（※1〜※11 と ※4'）。
- 公開中の 10 作品はすべて 1 列に割り当たった。列見出しに名前が無い共通資料は「その他」列。非公開作品は宣言に載せていない。
- **日英で段階が食い違うセルが 2 件ある**（厳しい側を採用）。このため宣言上の件数は OK 34 / 注釈のみ 9 になる。
  - うちよそ × その他: 日 `OK` / 英 `※9` → 英語版の `※9`（2026-09-11 のログで既知の差異）
  - ギャグなど軽い傷物表現 × 獣爾騎兵: 日 `黙認（※6）` / 英 `OK` → 日本語版の `黙認（※6）`（今回見つかった差異）

## 検証

- CreationsDB: `npm test` 87 ファイル 1,543 件すべて成功。生成物の 1 セルを書き換えると同期検査が落ちることを確認。
- CreationsAI: `node --test lib/policy.test.js` 27 件成功（うち新規 2 件）。
- 通し: `addon-ai-tag@70c4159b` の `data/` `pkg/`（画像抜き）へ今回の宣言を足した作業コピーに対して `build-dataset.js` と `validate-dataset.js` を実行し成功。`policy.json` の作品別件数の合計が宣言と一致（NG 31 / 要許可 20 / 注釈のみ 9）。
- `addon-ai-tag` へのマージ後、同ブランチで `npm test` 104 ファイル 1,889 件成功（1 件は既存のスキップ）。`CHANGELOG.md` と `docs/third-party-policy.md` は双方の追記を残して競合を解消した。
- 未実施: 各ブランチの push、CreationsAI の submodule 更新と `ai-dataset/` の再生成（CI が行う）、R2 への反映。

## 未完了タスク

- [x] `develop` → `addon-ai-tag` のマージ（ローカル。2026-11-30）。
- [ ] `develop` / `addon-ai-tag` の push と、CreationsAI の作業ブランチの取り込み（宣言が下流へ届くのはこの後）。
- [ ] 下流 2 リポジトリ（JsonCharacterDB-Framework / RadianNs_SecondaryWorksDB）の除外リストへ、ツールとテストを対で追加するかの判断。テストは `guideline.md` が無ければスキップするので、未対応でも下流の `npm test` は落ちない。
- [x] ガイドライン本文の 2 セルの差異（2026-11-30）。User の明示依頼により、この作業に限りエージェントが本文を編集した。厳しい側へそろえ（日 うちよそ × その他 → `※9`、英 ギャグなど軽い傷物表現 × 獣爾騎兵 → `Tacit Accepts (※6)`）、更新日を 2026.11.30 に改めた。再生成後の日英差異は 0 件、宣言の段階は変化なし。

## 参考

- 利用側への説明: `docs/third-party-policy.md` §3.2「内容面の制限」
- 下流への申し送り: `docs/fork-sync.md` §3 / `CHANGELOG.md` 同日エントリ
