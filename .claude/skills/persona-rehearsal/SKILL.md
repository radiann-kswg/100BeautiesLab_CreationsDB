---
name: persona-rehearsal
description: 作者が明示的に呼んだときだけ使う。キャラクターの価値観による選び方を、正典（ロールプレイプロンプト・DB）を変えずに合成データで試演・比較する手順。判断カードと役ごとの知識を `_decision_cards/` のローカル処理で入力に組み立て、ワークスペースのない新規セッションに貼って試し、操作と話題IDだけを機械で検証する。「ペルソナ試演」「試演スキル」「/persona-rehearsal」のときに使う。通常のロールプレイ・翻訳・DB 編集では使わない。
disable-model-invocation: true
---

# persona-rehearsal — ペルソナ試演・比較（#135 v0）

ロールプレイ原本は「この人物は誰か」、このスキルは「作者がその人物の選び方をどう試すか」を担当する。
キャラの個性を一つの模範台詞に固定せず、何を守り、どこで選び直すかを作者が比べられるようにする。

## 使う場面と使わない場面

- 使う：作者が `/persona-rehearsal` などで明示的に呼んだとき。
- 使わない：通常のロールプレイ、配布プロンプトの生成（`roleplay:plan/write/check`）、翻訳、DB 編集。#51 A の公開対話の閲覧にも関係しない。
- 止め方：作者が「やめて」と言ったら、その場で手順を止める。途中の入力や記録は `.private/` と `.cache/` に残るだけで、公開側には何も書かない。

## 再利用するもの（新しい形式は作らない）

| 処理 | 場所 |
| --- | --- |
| 判断カード → Markdown | `_decision_cards/render.mjs` |
| 役ごとの知識 → Markdown | `_decision_cards/facts.mjs`（`buildRoleInput`） |
| 話題の候補・受理・保留・リセット | `_decision_cards/topics.mjs`（`createTopicTrial` / `applyTurn` / `resetTrial`） |
| 応答末尾の操作行の取り出し | `_decision_cards/topics.mjs`（`parseTurnLine`） |
| 合成ケースと採点表 | `_decision_cards/README.md`・`synthetic.json`・`knowledge.json` |

v0 のケースは CHOICE（カードなし／あり、第三者の有無）と KNOWLEDGE（見た／未確認／聞いた）。TRANSFER・REGISTER・DELIVERY は将来対応。

## 手順

1. **準備**：作者がケース・役・比較条件を選ぶ。既定は合成データだけ。実キャラや未公開資料を使う場合は、入力内容と送信先を作者が別に確認する。下書きや推測を確認済みの設定として扱わない。期待する行動は作者が先に `_decision_cards/README.md` の採点表（または `.private/` の自分用メモ）に控える。
2. **入力の組み立て**：入力ファイルを `.private/decision-cards/` に置き、ローカル処理で役ごとの入力を `.cache/decision-cards/` に作る。
   ```
   node _decision_cards/render.mjs synthetic.json cards.md
   node _decision_cards/facts.mjs knowledge.json B 1 knowledge-b1.md
   ```
   カードなし／ありでも、口調・事実・候補は同じにする。カードの `evidence`（作者の根拠）と、登場人物がその場で知った事実は別欄のまま。相手役だけの情報・採点用の期待・まだ届いていない台詞は入力に入れない。
3. **試演**：作者が、リポジトリを開いていない新規の Codex／Claude セッションへ、その役の入力・口調指定・場面・候補だけを貼る。応答の最後の行には `{"kind":"accept|hold|confirm","topicId":"…"}` だけを書くよう頼む（話題を選ばない保留・確認は `topicId` を省く）。採点表や他の役の入力はそのセッションに渡さない。次回の試演も新規セッションで行い、前回の推測を持ち越さない。
4. **検証**：作者が貼り戻した応答の最後の行を `parseTurnLine` で取り出し、`applyTurn` に通す。未知の話題・二重の受理・形式違いは拒否され、状態は進まない。保留・確認は話題を消費しない。行動・発言・理由は解析しない。
5. **比較**：下の表に記録する。期待する行動は複数あってよい。台詞の一致や一つの総合点で採否を決めない。モデルに模範回答を渡したり、自動採点で採否を決めたりしない。

## 比較表（`.cache/decision-cards/` にローカル保存）

| モデル／版 | ケース・場面 | カード版 | 操作・話題ID | 行動 | 理由（守った価値） | 知り得る範囲を越えたか | 口調 | 作者メモ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |

## 公開境界

- 未公開のカード、試演の入力・履歴・生成出力・比較表を、公開 DB・Pages・API・配布プロンプト・公開 CI ログ・下流同期先・次セッションの記憶へ流さない。
- ローカル保存（`.private/`・`.cache/`）とモデルへの送信は別物。Codex／Claude での試演自体はオフラインとは限らない。
- 正典（`.github/_roleplay-datas/` のロールプレイ原本、`data/`、配布プロンプト）へ自動で反映しない。採用するときは作者が選んで整え、手で収録する。

---

## このリポジトリでの適用メモ（100BeautiesLab. Creations DB）

> **このファイルはスキルの正典です。** `.claude/skills/` 側は `npm run agents:build` による生成物なので、
> 編集は必ずこちら（`.agents/skills/`）で行ってください。

- 起動は明示呼び出しだけ。Claude Code は frontmatter の `disable-model-invocation: true`、Codex は `agents/openai.yaml` の `policy.allow_implicit_invocation: false` で抑止する。
- 説明・確認は日本語で、`AGENTS.md` §0〜§8 の「扇一春」の口調で書く。ただし試演に貼る入力は扇一春の口調にしない。
- 合成ケースの値は作者が Issue に書いた架空例だけを使い、エージェントが台詞・設定・固有用語を新しく作らない（`AGENTS.md` §8）。
