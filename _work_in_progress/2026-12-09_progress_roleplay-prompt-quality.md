# ロールプレイプロンプト品質の検討（#51・#72）

2026-12-09 JST。作業場所は `sub2` の `develop`（確認基点 `d6549041`）。Issue 本文・作者コメント・現行コードを照合した。変更範囲はこのログと残タスク台帳。以下の実装順と受け入れ条件は提案。

## #72 少数の台詞例から方言や語尾が誇張される

- ワカツは `TalkingTone_JP` の補足と台詞例追加が反映済み。PR #74 で `@RelationComments` も入り、公開プロンプトでは単体の台詞例4件と、相手名・関係性タグを付けない抜粋6件を確認した。作者は再生成版を Claude で試し、改善を確認済み。 [#72 の対応状況](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/72#issuecomment-7150562482)・[作者の再確認](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/72#issuecomment-7454393660)
- 作者コメントには「方言・語尾を例より強めない」一文を足して進めているとある。確認基点の NumberTales のテンプレートと配布版ワカツの該当節では、その共通文言を確認できなかった。作者確認に使ったプロンプトの版と配置を照合し、配布に含める必要があれば既存テンプレートの該当節へ一文を反映する案を優先する。 [NumberTales のテンプレート](../data/Works_NumberTales/RoleplayPrompts/roleplay-prompt.tpl.md)・[配布版ワカツ](../data/Works_NumberTales/RoleplayPrompts/DB_Primary/roleplay-prompt-8.md)
- 残りはヤソとトリィレブンを先に扱う。現在の配布版はいずれも単体の台詞例4件。ヤソには関係コメント抜粋4件があり、トリィレブンにはその節がない。中優先度は旧一覧と現行版を照合してから進める。錦野姉妹は DB ごとの値と `$enrich: true` の参照を確認する。既存の `DialogueExamples` に値があれば穴埋めで追加分は伝わらないため、意図的な作品差も含めて入力先を作者が決める。 [優先度の旧一覧](./2026-11-24_progress_issue72-dialogue-priority.md)・[プロンプト生成仕様](../docs/roleplay-prompt-generation.md)

最初の単位は1キャラ。作者が標準の話し方と訛り・崩れが出る範囲を `TalkingTone_JP` に明記し、代表的な台詞を `DialogueExamples` へ手入力する。既存 CLI の `roleplay:plan` → `roleplay:write` → `roleplay:check` を作品・DB・IDで絞り、手書き部分と既存の別節差分を確認する。3件の初回 plan ではいずれも「数秘についての語り」の追加が既存差分として出たので、口調の差分と区別して確認する。 [CLI 仕様](../docs/roleplay-prompt-generation.md#cli)

受け入れ時は、同じモデル・入力で変更前後を新規セッションから比較する。普段の文章の標準度、設定された場面での方言・語尾の強さ、例にない方言の増幅、未確定の設定を補っていないかを個別に見る。ワカツは作者の改善確認を基準に、ヤソとトリィレブンを新たに確認する。台詞数は優先順位の手掛かりとして使い、合否は作者の想定する口調で決める。

### 2026-12-11 #72 の PR レビュー

`roleplay-feat` → `develop` の PR #132 を本体ローカルから確認した。確認基点は `f269139`。再生成コミットは、配布用プロンプト100本への数秘節の追加と、113本への承認済みの一文の追加。いずれにも削除行はなかった。

台詞の途中に箇条書きがあると警告が消えるケースを再現したため、生成ツールで補完済みレコードの台詞例を 1 要素 1 件で数えるようにした。口調の見出しは既存の Markdown 分解処理で特定する。再生成時の手書き節との合流前に判定することを仕様に記載し、テストと変更履歴を更新した。関連テストは90件成功し、`roleplay:check` は差分0、既存の警告49件は内容まで一致した。

ヤソとトリィレブンへの作者入力と、同じモデル・入力を使った出力比較は引き続き #72 で扱う。 [PR #132](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/pull/132)・[警告の仕様](../docs/roleplay-prompt-generation.md#台詞例不足の警告72)

### 2026-12-28 #72 解決済み

作者が [80（ヤソ、`NTS-80`）の動作確認とレビュー完了を報告](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/72#issuecomment-8140103402)し、14時19分（JST）に [#72](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/72) を完了としてクローズした。GitHub の状態は `closed`（`completed`）。

- 作者は Claude で[ワカツの口調の改善](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/72#issuecomment-7454393660)を確認し、[トレッド（トリィレブン、`NTS-3x11`）と中優先度のキャラクターも問題なしと報告](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/72#issuecomment-8140029316)した。
- `sub2` の `develop`（`687c99a9`）で照合した。ヤソとトレッドは12月2日（`9132b754`）と比べて `TalkingTone_JP` と `DialogueExamples` に差分がなく、台詞例は各4件。関係コメントの抜粋はそれぞれ4件と0件。[中優先度の一覧](./2026-11-24_progress_issue72-dialogue-priority.md)の15レコードも各4例。
- 錦野姉妹は生成処理の `enrichRecordFromLinks` で各4 DB の参照元を確認した。共通の口調なら [FLInvestigator78/PrimaryDealer の79・80](../data/Works_FLInvestigator78/DataBases/db_PrimaryDealer.json) だけに入力すれば、同作の Primary、NumberTales の SemiPrimaryHuman、SinisterChangingGirls の PrimaryStabilities にも再生成時に反映される。作品別に分けるかは作者判断。
- `npm run roleplay:check` は114件すべて差分なし、エラー0件。全件に誇張を抑える一文がある。警告49件にはワカツとトレッドも含まれる。関連テスト3ファイル90件成功。Codex はモデルでの試演、DB・配布版の編集、GitHub の更新を行っていない。

## #51 A 公開できる掛け合いを一つの場面として読む

最小案は参考資料DBに独立した場面を1件持ち、参加する両キャラのシートから同じ直リンクを開く構成。既存の `#Ref_*`、資料の詳細表示、スキーマ駆動のリンクを使える範囲から試す。場面の構造は `sceneId`、タイトル、既存インデックス規約に従う参加者参照、順序を保つ発言配列（話者参照・本文）。場面IDの重複、参加者・話者の未解決、参加者にいない話者を検証する。 [#51 の統合提案](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/51)・[資料DBの配置規約](../docs/schema-meta-processing.md)

関係データに本文を載せる案Aは、場面を複数人・複数関係から参照するたび本文の置き場が増えるため、人物側のリンクだけを採用する。専用ページの案Bは、既存の資料詳細で発言順・話者の読みやすさを満たせないと分かった時点で比較する。資料DBを使う案Cなら、本文・参加者検証を場面単位で扱える。単体の `ConversationPattern.DialogueExamples` は今の口調資料として使う。

受け入れは合成の2人・1場面で、両シートから同じIDへ到達し、話者と発言順が一致し、AI や試演を起動せず読めること。B のリセット前後で公開表示の内容が同一であることも接続時に確認する。実データの収録は作者が公開を承認した場面から手動で行う。

## #51 B ローカルで場面を試し、価値に沿った選び方を比べる

- #123 は #51 への統合でクローズ。マージ済みの `_decision_cards/` は作者確認済みカードをローカルで Markdown にできる。Codex では合成カードで選択・例外・根拠不足を比較済み。以前の Claude Code 実行は OAuth 期限切れでモデル応答がなく、両モデルの比較は残る。 [#123](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/123)・[試作の実測](./2026-12-08_progress_issues-119-123.md#123-の比較)・[既存 CLI](../_decision_cards/README.md)
- A と共有するのは場面IDと参加者参照。B の話題候補・受理順・カードはローカルに持つ。候補の列挙と履歴更新をローカル処理に集め、モデルには該当キャラが知り得る事実と現在の候補を渡す。話題IDの受理で一度だけ消し込み、未知・再選択は拒否し、確認・保留では履歴を進めない。作者指定の問いかけがない順序は共通の返しを使う。最初は3話題の全6順序と候補数3→2→1→0、拒否、保留、リセットを状態の入口から確かめる。画面や複数の保存方式は、この試作の効果を見てから判断する。
- ペルソナ評価は同一の口調・事実・候補でカードなし／ありを比較する。追加ケースは同じ依頼・口調・カード・候補を維持し、第三者が見聞きできるかだけを切り替える。作者が期待する価値・許容できる行動を先に控え、Codex と Claude の新規セッションで選択・具体的な行動・守った価値・例外への反応・未確定事項の扱い・口調を別々に記録する。同じ返事でも、情報の見せ方を変える、場所を変える提案をする、保留するなどで価値に沿っているかを評価する。 [#51 の追加受け入れ案](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/51#issuecomment-7540286969)
- 合成データで、カードや履歴・生成出力が公開DB、Pages、API、配布プロンプト、公開CIログ・成果物、次セッションの記憶へ自動で渡らないことを確認する。通常の `roleplay:plan/write/check` からは独立したまま比較し、両モデルの結果と作者判断が揃った時点で正式な型の必要性を判断する。

## 順序と検証

ponytail の観点で #72 の作者入力・既存生成、#51 A の1場面、B の既存試作をそれぞれ進められるようにした。mattpocock の codebase-design の観点では、A の公開用場面と B の話題状態を独立したインターフェースに置き、テストも同じ入口から確認する。新しい場面を一つ読むための変更と、モデル比較の条件が混ざらず、#72 の口調評価も独立して進められる。

12月9日の読み取り検証では、外見パッチ・ロールプレイ生成・判断カードの既存テスト5ファイル139件が通過。当時の残作業は #51 の追加試作と新規モデル比較、#72 の作者入力と再生成。#72 は12月28日に作者の動作確認をもって完了した。
