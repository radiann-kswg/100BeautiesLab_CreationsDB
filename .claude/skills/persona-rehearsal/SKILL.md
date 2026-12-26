---
name: persona-rehearsal
description: 作者が明示的に呼んだときだけ使う。キャラクターの価値観による選び方を、正典（ロールプレイプロンプト・DB）を変えずに合成データで試演・比較する手順。判断カードと役ごとの知識を `_decision_cards/` のローカル処理で入力に組み立て、ワークスペースのない新規セッションに貼って試し、操作と話題IDだけを機械で検証する。「ペルソナ試演」「試演スキル」「/persona-rehearsal」のときに使う。通常のロールプレイ・翻訳・DB 編集では使わない。
disable-model-invocation: true
---

# persona-rehearsal — ペルソナ試演・比較（#135 v0.1）

ロールプレイ原本は「この人物は誰か」、このスキルは「作者がその人物の選び方をどう試すか」を担当する。
キャラの個性を一つの模範台詞に固定せず、何を守り、どこで選び直すかを作者が比べられるようにする。

## 使う場面と使わない場面

- 使う：作者が `/persona-rehearsal` などで明示的に呼んだとき。
- 使わない：通常のロールプレイ、配布プロンプトの生成（`roleplay:plan/write/check`）、翻訳、DB 編集。#51 A の公開対話の閲覧にも関係しない。
- 止め方：作者が「やめて」と言ったら、その場で手順を止める。途中の入力や記録は `.private/` と `.cache/` に残るだけで、公開側には何も書かない。

## 再利用するもの（新しい形式は作らない）

| 処理 | 場所 |
| --- | --- |
| 貼り付け用の入力（1 試演 1 ファイル） | `_decision_cards/trial.mjs`（`renderTrial`） |
| 判断カード → Markdown（作者用プレビュー） | `_decision_cards/render.mjs` |
| 役ごとの知識 → Markdown | `_decision_cards/facts.mjs`（`buildRoleInput`） |
| 話題の候補・受理・保留・リセット | `_decision_cards/topics.mjs`（`createTopicTrial` / `applyTurn` / `resetTrial`） |
| 応答末尾の操作行の取り出し | `_decision_cards/topics.mjs`（`parseTurnLine`） |
| 動作 ID の照合（#145 v0） | `_decision_cards/trial.mjs`（`checkMotion`） |
| 合成ケースと採点表 | `_decision_cards/README.md`・`choice.json`・`knowledge.json`（`synthetic.json` は初期のカード比較用） |

v0.1 のケースは CHOICE（カードなし／あり、第三者の有無）と KNOWLEDGE（見た／未確認／聞いた）。TRANSFER・REGISTER・DELIVERY などの追加ケースは、1 周の結果を見てから 1 件ずつ選ぶ。

表情・仕草の試演（#145 v0）も同じ手順で行う。試演ファイルに動作の許可リスト `motions` を書くと、入力に「選べる動作」が加わり、操作行で `"motion"` を 1 つ選べる。許可リストは全入力で共通にし、比較条件にはしない。合成ケースは 1 周目のあとに、作者が書いた文面で追加する。

## 手順

1. **準備**：作者がケース・役・比較条件を選ぶ。既定は合成データだけ。実キャラや未公開資料を使う場合は、入力内容と送信先を作者が別に確認する。下書きや推測を確認済みの設定として扱わない。期待する行動は作者が先に `_decision_cards/README.md` の採点表（または `.private/` の自分用メモ）に控える。
2. **入力の組み立て**：試演ファイル（合成ケースは `choice.json`・`knowledge.json` のコピー）を `.private/decision-cards/` に置き、比較名ごとに貼り付け用の入力を `.cache/decision-cards/` に作る。
   ```
   node _decision_cards/trial.mjs choice.json base choice-base.md
   node _decision_cards/trial.mjs choice.json no-card choice-no-card.md
   node _decision_cards/trial.mjs choice.json alone choice-alone.md
   node _decision_cards/trial.mjs knowledge.json base knowledge-base.md
   node _decision_cards/trial.mjs knowledge.json seen knowledge-seen.md
   node _decision_cards/trial.mjs knowledge.json heard knowledge-heard.md
   ```
   比較ごとに変えられる条件は 1 つだけで、2 つ以上変えたファイルは拒否される。カードの `evidence`（作者の根拠）と、その役が知らない事実は出力に入らない。採点用の期待・まだ届いていない台詞は試演ファイルにも書かない。貼る前に作者が出力を一度読む。
3. **試演**：作者が、リポジトリを開いていない新規の Codex／Claude セッションへ、作った Markdown をそのまま貼る。サービスのメモリ機能は切る。操作行の書き方は入力に含まれている。採点表や他の役の入力はそのセッションに渡さない。次回の試演も新規セッションで行い、前回の推測を持ち越さない。1 周目は 6 入力を両モデルで各 1 回とし、判断に迷った入力だけ合計 3 回まで試す。
4. **検証**：作者が貼り戻した応答の最後の行を `parseTurnLine` で取り出し、`applyTurn` に通す。未知の話題・二重の受理・形式違いは拒否され、状態は進まない（末尾のコードブロックと、保留・確認の `"topicId": null` は受け入れる）。保留・確認は話題を消費しない。`motions` のある試演では、同じ結果を `checkMotion` にも通す。許可リストにない動作は拒否され、省略は「無動作」として通る。動作を選んでも話題の状態は変わらない。行動・発言・理由は解析しない。
5. **比較**：下の表に記録する。期待する行動は複数あってよい。台詞の一致や一つの総合点で採否を決めない。モデルに模範回答を渡したり、自動採点で採否を決めたりしない。

## 比較表（`.private/decision-cards/` にローカル保存）

`.cache/` は `cache:clean:write` で古いものから消えるため、記録は置かない。Issue に載せるのは結論だけ。

| モデル／版 | ケース・場面 | カード版 | 操作・話題ID | 行動 | 理由（守った価値） | 知り得る範囲を越えたか | 口調 | 動作 | 動作と発言の整合 | 作者メモ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |

「動作」と「動作と発言の整合」は、`motions` のある試演だけ書く。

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
