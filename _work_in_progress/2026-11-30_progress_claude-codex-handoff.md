# 2026-11-30 Claude の作業振り返りと Codex への引き継ぎ

作業場所は `main`（本体ローカル）の `develop`。振り返りの基点は CreationsDB `06c9d84c`、`origin/addon-ai-tag` は `1e967419`。目的は、Claude で進めた作業の成果と残件を確認し、別のエージェントが同じリポジトリから作業を再開できるようにすること。

## 調査範囲

- 対象プロジェクトのローカル Claude Code 記録 32 ファイルを確認した。内訳は `main` 27、`sub1` 3、`sub2` 1、Claude の一時 worktree 1。保存されていた会話は 2026-10-21〜11-30。依頼、最終報告、ツールの利用状況を確認した。
- それ以前は Git と進捗ログから確認した。ローカルにある Git refs の非マージコミットのうち、Claude の共著表記があるものは 6〜11 月に 137 件。共著表記が無い共同作業もあるため、表記件数は履歴の目安として使った。
- 実装の着地は Git、検証結果や当時の判断は進捗ログ・作業報告を根拠とした。Cowork 専用の会話と削除済みのセッションは、リポジトリと残存ログに記録された範囲まで確認した。

## 6〜10 月の主な作業

| 月 | 共著表記 | 成果と引き継ぎ先 |
| --- | ---: | --- |
| 6 月 | 69 | JP/EN フィールドの標準化と UI の言語切り替え、`Day`・`StoryEra`・呼称の renderer 分離、誕生日・記念日の ICS 配信。Cloudflare Workers / R2 / D1 の実 API、AIHints 用の経路と同期、Windows の D1 マイグレーションと CI の修正。基点は `33acf786`、`70274998`、`2438c0e6`、`4d6af681`。 |
| 7 月 | 22 | DeepL と英訳補助、フィールド順の `$slot` 化、データ整列と CI ガード。進捗ログにはロールプレイ生成、外見・TailsUnit、DB 横断参照、複合 Index 直リンクの作業も残る。基点は `c893767b`、`800cbb26`、`76e50385`、`0cffac41`。 |
| 8 月 | 14 | SW の入口を共通化して未知パスを 404 に修正。詳細描画の分解、D1 マイグレーションの共通化、AIHints 側への追従。相関図ページは Claude Code と Copilot の共同作業としてローカルの作業分担メモにも記録。基点は `f77f85ba`、`6feef222`、`cf6f2948`、`28a900b8`。 |
| 9 月 | 5 | CI の Node 系列をそろえ、獣爾騎兵の旧綴り解決をクライアントへ追従。grilling 系スキルをリポジトリ管理に取り込んだ。基点は `3d10a0a6`、`908e64ca`、`a9e01853`。 |
| 10 月 | 2 | 合同絵の拒否判定と、メタ定義のテストの実データ依存を修正。ローカルの会話では、作品横断の概要、資料の `BodyBlocks_EN`、作品と DB の概要を既存 JP と指定の用語に合わせて翻訳。基点は `8ab0fc97`、`e0dd24ff`。 |

継続作業は [残タスク台帳](./2026-07-25_remaining-task.md)、完了系列は [進捗ログ README](./README.md) からたどれる。

## 11 月の作業と着地

### Pages・下流同期・辞書

- **11/02 高速化の追従**。Copilot の最適化をベースに、SW の裏再取得で 404 を Cache API から削除する修正と `_DBLink` の回帰テストを追加した（`dc5e513d`）。中流・下流の取り込み後は双方の `sync:check` が 0 件。別途、`addon-ai-tag` のテストで AI 用 API の経路違いを直した。高速化予算と計測対象を `AGENTS.md` に残した。[高速化ログ](./2026-11-02_progress_pages-load-time.md)
- **11/08 UI とデータ表示**。SF 風 UI の下流取り込みで、Live Sass Compiler の CSS とソースマップを更新（`4f481923`）。作者が編集した DB の変更とはコミットを分けた。データ表示はローカルサイトとテストで `*_DBLink`、別バージョン表示、キー順を確認した。[SF UI の進捗](./2026-11-08_progress_sf-ui-redesign.md)
- **11/15 Class 辞書**。辞書ファイルを `Dictionaries/Class/` にまとめ、`dictFile` 宣言から解決する方式を採った。Ponytail のレビュー後、実ファイル・所属スコープ・未登録値・英語ラベル・早見表・キー順を確認した（当時の報告は 79 ファイル／1,439 件成功）。
- **11/23〜30 定期点検**。`weekly-fork-sync-pages-check` を Cowork から Claude Code に移し、試運転と定期実行を確認。11/23 は中流で `ENABLE_PAGES` を有効にして再実行が成功。11/30 はベンダーブランチまで更新し、中流に `@RelationComments` のツール・仕様 2 ファイル、下流にドキュメント 1 ファイルの未取り込みを報告した。中流・下流とも、公開対象を絞った Pages で `tests/`・`tools/`・`AGENTS.md` が 404 になることを確認した。未取り込みは 11/30 の Claude 点検結果なので、実施前に再計測・再照合する。[下流同期仕様](../docs/fork-sync.md)

### ロールプレイ・英訳・画像観察

- **11/24 Issue #72**。`sub2` で生成済み 73 プロンプトの台詞例を数え、作者が加筆する優先度を記録。PR #74 では既存の関係コメントを `@RelationComments` で既存プロンプトへ取り込む処理と 4 作品のテンプレートを整備した。作者追記と競合したプロンプトは作者版から再生成し、双方の節を保持。11/28 に `RelationTo_*` / `RelationOriginalTo_*` の拾い方を仕様へ追記した（`2e593e29`）。[台詞例の優先度](./2026-11-24_progress_issue72-dialogue-priority.md)・[仕様](../docs/roleplay-prompt-generation.md)
- **英訳と配色**。11/09 の概要・性格、11/17 の所属と DB メタ、11/28 の更新済み原文と呼称を翻訳し、用語や表記を作者と合わせた。配色では共通色の上書き、作品間で同デザインの参照、部位の根拠を確認した。11/28 の外見補完では、原画から確定できない部位や色の用途を作者の確認へ回して修正した。[英訳ルール](../docs/localization-en-rules.md)・[外見補完ツール](../docs/appearance-detail-tools.md)
- **11/27 画像観察の設定**。`2ee5944b` で、AI 利用許可済みの原画を GPT 系モデルで観察する方針と Claude からの `codex exec` 入口を追加。部位と役割は候補として扱い、Hex は抽出ツールの実測、適用は dry-run を経る。11/28 の Claude 記録では、画像観察 CLI のモデル設定変更も報告された。モデルの現行値はその環境の設定を参照する。[画像利用ポリシー](../docs/third-party-policy.md)

### AIHints・本番同期・レビュー

- **11/17〜21 許諾と入力支援**。カテゴリ変更後の AI 除外テストを見直し、作者が確認した権利設定を基準にした。画像フィールドと個別画像の除外、共有画像の拒否優先、外見・配色候補の dry-run を整備した。構造と検証の作業は `develop`、AIHints 側の追従は `addon-ai-tag`、データセットへの反映は CreationsAI で確認する。[画像利用ポリシー](../docs/third-party-policy.md)・[外見補完ツール](../docs/appearance-detail-tools.md)
- **11/19〜26 構造と素材対応**。`develop` で形態辞書・外見英訳・元データを整理し、`addon-ai-tag` で獣爾騎兵と豹変系女子の AIHints 補完・構造的再同期を確認。再構築条件に手入力記述・タグの保護を入れた。Issue #63／PR #73 は `Images_Appearance` の形態・衣装・参考用区分と、共通指定や複数衣装の手入力行を保持するよう修正。Issue #75／PR #76 は年賀絵の形態対応と通常形態の代表画像を整備した。いずれも `origin/addon-ai-tag` に着地済み。[develop 側の準備](./2026-11-19_progress_aihints-develop-db-prep.md)・[完成絵の棚卸し](./2026-11-22_progress_issue28-art.md)
- **11/22 完成絵の収録**。Issue #28 の作者確認後に画像をギャラリーと許可済み画像索引へ収録し、拡張子と実形式が違った画像も画素を保って修正した。117 レコードを対象に、画像の許諾と実パスを照合して制作候補をまとめ、`Images_Appearance` の再生成と CreationsAI の検証を実行した。[Issue #28 の集計・再現コマンド](./2026-11-22_progress_issue28-art.md)
- **11/24 PR #70・#71**。`db_meta.json` の宣言順をキャラシート初期表示の既定に採用（`261f00d0`）。NumberTales 実データを読む AI 除外のテストは、下流で共有する汎用テストから分離（`48ab00f2`）。両方とも `develop` と `origin/addon-ai-tag` で確認済み。Claude の最終報告では下流への取り込みと #71 の CodeQL 成功まで確認した。
- **11/25〜28 Issue・PR レビュー**。#72 と #63 には進捗確認のコメントを投稿した。#61 と #51 は当時それぞれ外見入力と設計に残件があった。11/26 に Claude Code Review を追加し、11/28 に Bot 作成の自動 PR が非人間アクターとして拒否されることを確認。ジョブから Bot PR を外し、#78 をマージした（`dbdfbca2`、`ba600515`）。[ワークフロー](../.github/workflows/claude-code-review.yml)
- **11/28 NumberTales の人間 DB 分離**。`develop` でレコードと添付画像・参照先を新 DB へ移動し、`sub1` の `addon-ai-tag` で専用の `AIHints`・`Images_Appearance` を合流。ローカルはテスト 103 ファイル／1,878 件、データ順・マイグレーション dry-run・CreationsAI データセットを確認した。続いて切れた参照画像 URL 6 本の回帰テストと修正、作者判断後の 2 レコードの参照補完を実施。履歴上は自動 PR #79 の検証、本番 API・AI 画像許可表の反映とデータセットの許可 187 件を確認した。退避した addon 側ログはコミット `7db27b53` から読める。[分離の進捗](./2026-11-28_progress_numbertales-human-db-split.md)
- **11/30 内容ポリシー**。日英の違反行為 5 件と OK/NG 表 119 セルを `data/ai_content_policy.json` へ生成する経路と同期テストを追加。段階の異なる 2 セルは作者の明示依頼で厳しい側にそろえた（`00e49eac`、`929cd9fc`）。Claude の最終報告と Git を照合し、両ブランチへの push、CreationsAI PR #8 の `master` 取り込み（`bbed6bc`）、`creations-db@1e967419` のデータセット生成（`44a5cbd`、許可 187 件）を確認した。フォーク除外リストの扱いと本番 R2 の最新状態は未確認。[内容ポリシーの進捗](./2026-11-30_progress_ai-content-policy.md)

## Codex で再開するときの変更

| 着手時に抜けていたこと | 今回の変更 |
| --- | --- |
| `AGENTS.md` は見直し前に 91,628 bytes（LF 換算）。Codex の既定上限 32 KiB では、ブランチ運用・テスト・禁止事項が初期入力に入り切らない。起点がリポジトリ直下の場合、`data/AGENTS.md` も別途確認が要る。 | 正典冒頭に末尾までの明示的な読み直し、作業分担確認、対象パス指示とスキルの開き方を置いた。[Codex 公式仕様](https://learn.chatgpt.com/docs/agent-configuration/agents-md#how-codex-discovers-guidance) |
| Claude の会話や作業ブランチだけでは、あとから push・取り込みされた結果まで追えない。 | §9 に進捗台帳 → 対象クローンの Git → 必要な Issue／PR・CI を照合する順番を追加した。再開点を既存の進捗ログに残す。 |
| Claude の JSON 整形フックと、VS Code の保存時整形・SASS 生成はエディター環境に依存する。 | 既存の Prettier と Live Sass Compiler を使う条件と、CSS・ソースマップの差分確認を正典に記載した。PowerShell の `npm.cmd` / `npx.cmd` の読み替えも共通化した。 |
| Claude の画像観察は Codex CLI 委譲が必要だった。 | Codex 自身で許可済み画像の所見を取れることを明記し、Claude 固有の呼び出し例は `CLAUDE.md` に置いた。 |
| `CLAUDE.md` は同一のロールプレイ本文を `AGENTS.md` と `SOUL.md` から取り込んでいた。実装プレイブックには生成済み Copilot 指示を更新先とする記述もあった。 | `SOUL.md` と正典の該当本文の一致を確認して重複 import を外した。指示の更新先は正典にそろえた。 |

影響範囲は [正典](../AGENTS.md)、[Claude 入口](../CLAUDE.md)、[Copilot 生成物](../.github/copilot-instructions.md)、[実装プレイブック](../docs/implementation-playbook.md)、[残タスク台帳](./2026-07-25_remaining-task.md) と本ログ。

## 今回の検証

- `npm.cmd run agents:build` で Copilot 向けの指示を再生成し、`agents:check` で全 8 対象の一致を確認した。
- 正典の先頭 32 KiB に着手手順、データ配下の指示への参照、作業の引き継ぎが入ることを確認した。正典と `SOUL.md` の人格本文も一致した。
- `npm.cmd test` は 87 ファイル／1,543 件成功。追加した相対リンクの参照先と `git diff --check` も確認した。
- 新規 CLI セッションの入力を出力する `codex debug prompt-input` は、この環境ではアクセス拒否またはタイムアウトで取得できなかった。

## 再開時に照合する残件

- 台詞追加・外見の確定には作者判断を使う。優先度一覧は追加済みの台詞と差分を照合してから使う。
- 中流・下流は 11/30 時点の未取り込みを `sync:check` で確認する。内容ポリシーのツールとテストを同期除外にする場合は、両者を対で扱う。
- Claude で確認済みの定期点検は既存の担当で継続。Codex 側の定期実行を依頼された場合は、対象・予定・実施範囲を既存タスクと照合してから設定する。
