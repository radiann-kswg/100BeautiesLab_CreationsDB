# 2026-12-09 未完了タスク一覧

`main` の `develop@0f6b654a` と `sub1` の `addon-ai-tag@c74570aa` を基点に、2026-12-09（JST）時点の残作業をまとめた。タスクの詳細と以後の状態更新は [残タスク台帳](./2026-07-25_remaining-task.md) と [AIHints 台帳](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/blob/03da354a98cfc8bbb3d2a2c4adea783556107b3d/_work_in_progress/2026-07-14_progress_addon-ai-tag-log-inventory.md#aihints-残課題台帳退避ログから引き継ぎ) で追う。

## 技術作業と公開後の確認

| ID | 未完了の作業 | 確認先 |
| --- | --- | --- |
| T-04 | キー順整列の Phase 4。表示順へ影響しない `Images` の子キーだけを対象に、`normalize-field-order.mjs` のネスト整列を実装・検証する。 | [フィールド順のログ](./2026-07-17_progress_field-order-typedef.md) |
| T-05 | 4作品の `$VersDef` と `$VarsDef` の読み込み経路を照合する。改名する場合は作品側の宣言と参照箇所を一緒に変更する。 | [フィールド順のログ](./2026-07-17_progress_field-order-typedef.md) |
| T-08 | API・検索・ツールの技術負債を個別に再確認する。内訳は下記。 | [残タスク台帳](./2026-07-25_remaining-task.md) |
| T-09 | `addon-ai-tag` の構造的再同期を、無関係な全体テストの失敗だけで自動 PR が止まらないようにするか検討する。テスト範囲と再実行方法を確認する。 | [構造的再同期ワークフロー](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/blob/03da354a98cfc8bbb3d2a2c4adea783556107b3d/.github/workflows/aihints-structural-resync.yml) |
| T-11 | Drive ミラーのイベント JSON を別名義の反映込みで再生成・再アップロードし、誕生日・記念日カレンダーの表示を確認する。 | [残タスク台帳](./2026-07-25_remaining-task.md) |
| T-12 | `#IndexAlt` でエイリアス Index を宣言する。主 Index が DB によって変わる経路とキー順の検査を保つ。 | [残タスク台帳](./2026-07-25_remaining-task.md) |
| T-33 | キャラ詳細で所属・出身地と複数所属の改行を確認する。Cloudflare 実 API に `_enrichment.dictRefs` を返すかを判断する。 | [所属の実装ログ](./2026-07-29_progress_belonging-faction-typedef.md) |
| T-38 | 公開されたデザイン刷新と #119 を同条件で再計測する。書体の軽量化は見た目を確認して採否を決め、公開物の絞り込みは Pages の定期点検で追う。キャラシートの実機目視と紹介文も残る。 | [Pages の定期点検](./2026-12-07_pages-perf.md)・[キャラシート改修](./2026-11-08_progress_sf-ui-redesign.md) |
| T-39 | #121・#122 を含む本番の `--clean` R2/D1 同期は成功。残りは本番での #122 の重複解消の照合、#121 の中流での取り込み範囲、NumberTales 人間DBの実機表示・配布版 AIHints・仮ラベルの確認。 | [同期結果](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/actions/runs/48227439695)・[#121・#122 のログ](./2026-12-08_progress_issues-119-123.md)・[DB 分割](./2026-11-28_progress_numbertales-human-db-split.md) |
| T-41 | フォーク2本で、内容ポリシー生成ツールと同期テストをどこまで同期対象にするか決める。Worker の `AI_Unready` 判定と許可表公開は反映済み。共有画像の権利継承・非推奨素材の代表参照除外を、配布先と実際の応答で照合する。ガイドラインの「その他」の Cross over 注釈差と旧タグの扱いは作者判断。 | [AI 利用条件](./2026-12-05_progress_ai-optout-trit.md)・[内容ポリシー](./2026-11-30_progress_ai-content-policy.md)・[許可表の公開結果](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/actions/runs/48227777086)・[ガイドラインの申し送り](./2026-09-11_progress_guideline-new-titles.md) |

### T-08 の内訳

1. `_Secondaries` の照合条件を SW・Worker・Node・AIHints ツール間で比較し、Node が `AI_Optout` を引き継ぐかを確認する（A7）。
2. `ImageProcessor.resolveImagePath()` の `folderHint` と、値にスラッシュを含むパスの扱いを確認する。
3. `ref_Reference.json` の `catalog_PNGName` に残る相対パス1件について、`_DBCrossLinkPath` へ移すか判断する。
4. Python・C# クライアントの回帰テストを整備する。C# の旧綴り別名対応もビルドで確認する（台帳の項目4・10）。
5. Worker の `_DBLink` / `_Jump` 参照解決と enrich の適用範囲を決める。
6. 列挙辞書抽出ツールの shebang と Vitest からの読み込みを確認する（A9）。
7. AI タグ向け `CLASS_NAMES_EN` と表示用 Class 辞書をどう対応させるか、作者判断を得る（A8）。
8. `develop` の検索エラーテストを、`addon-ai-tag` の API プレフィックス検出と共通化する（A11）。
9. キャラシートの `q=57` の過剰一致と、初回読み込みに記録された 404 を再現確認する。

関連する作者判断として、別作品の `_DBLink` に対する表示レイアウト制約をロールプレイプロンプト生成にも適用するかが残る。 [参照制約のログ](./2026-09-24_progress_crosswork-dblink-meta-guard.md)

## 作者の判断・入力と作品別の確認

| ID | 未完了の作業 | 確認先 |
| --- | --- | --- |
| T-06 | EN 版ロールプレイプロンプトの出力先と、英語呼称を原文フィールド・辞書のどちらから取るかを決める。決定後に生成経路・テンプレートを実装する。 | [EN 版フェーズ4](./2026-07-18_progress_roleplay-prompt-en-phase4.md) |
| T-20 | ColorPalette の `Role`、過検出、色名未解決、画像なしの各候補をレビューする。色名・形態・注記は作者入力。承認済みの `Role` を変えた場合は AIHints への配色導出も更新する。 | [配色スロット](./2026-08-11_progress_colorpalette-slots.md) |
| T-21 | ワカツの改善は作者確認済み。ヤソ・トリィレブンの順に1人ずつ、作者が `TalkingTone_JP` と台詞例を確認・入力する。錦野姉妹の参照先と配布版の共通文言を照合し、再生成後に同一条件で口調を比較する。 | [Issue #72](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/72)・[会話パターンの引き継ぎ](./2026-06-28_progress_conversationpattern-handoff.md)・[sub2 の品質検討](./2026-12-09_progress_roleplay-prompt-quality.md) |
| T-22 | UnibyteLive のアルベッツの苗字・コードネーム案を最終レビューする。I・O の2代目の基本項目とレコード配置を確定する。 | [正式名の下書き](./2026-07-06_progress_unibytelive-formalname-draft.md) |
| T-23 | 参考画像の `10` / `10alt` と保留4枚の割当、未入力3体の外見原本、着衣差分を確認する。#61・#63・#88 の再開点は下記。 | [参考画像](./2026-07-11_progress_appearancedetail-images.md)・[#61 表情・仕草](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/61)・[#63 画像メタ](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/63)・[#77 着衣差分](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/77)・[sub1 の AI ヒント品質検討](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/blob/c74570aaf18de175ef7089c961df2fccd3ad996d/_work_in_progress/2026-12-09_progress_ai-hint-quality.md) |
| T-24 | Summary チェックリストの地名4・人名2・現象／能力3件と第1〜7界を照合する。`TransPolicy` / `Category` と地名の Scope は作者判断。由来は XI／XII と愛嬌 黒／白から候補を照合し、本文・スキーマの保留案とアリスの原作銘板修正は校正台帳で追う。Localization の enum 解決は UI でラベル表示が必要になった時点で対応。 | [Summary チェックリスト](./2026-06-25_progress_localization-summary-inputs.md)・[校正判断台帳](./2026-10-07_localize-proofread-ledger.md#持ち越した他言語校正) |
| T-25 | NumberTales と人形兵ゼロイドの数秘解説を実機で表示し、英訳・英語面の字義・残る本文と語彙を確認する。NumberTales の配布用プロンプト100件の差分も照合する。 | [NumberTales の入力](./2026-12-04_progress_numbertales-angel-hebrew.md)・[人形兵ゼロイドの入力](./2026-12-04_progress_ul-motif-topic.md) |
| T-26 | 創作用語DB・基本資料DBの保存場所、最小フィールド、作品との関連付けを決める。作者確認後に API・UI の受け皿を実装する。 | [残タスク台帳](./2026-07-25_remaining-task.md) |
| T-27 | 耳形状の追加語彙、DestinyFoxRecords の統合履歴文言、ModelSeries／LogicSeries の未設定ラベルを作者が確定する。 | [残タスク台帳](./2026-07-25_remaining-task.md) |
| T-28 | `isPrivate` を typedef に宣言するか、ラベルも含めて判断する。 | [フィールド順のログ](./2026-07-17_progress_field-order-typedef.md) |
| T-37 | 透過素材の被覆率から Role を決め直すか、共通造形色を計測から外すかを判断する。 | [原寸画像と被覆率の記録](./2026-09-06_progress_corefolder-image-resolution.md) |
| T-40 / #51 | A は参考資料DBに合成の1場面を置き、2人のシートから同じ場面へたどれることを確認する。B は既存の判断カードで、3話題の状態遷移、公開データへの混入防止、OAuth 有効化後の Codex・Claude Code 比較を検証し、正式な型の要否を判断する。 | [Issue #51](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/51)・[sub2 の品質検討](./2026-12-09_progress_roleplay-prompt-quality.md) |
| T-42 | UnauthedLogica 人間 DB の説明・種族文面・AI 生成物の指定を作者が確認する。CreationsAI・GeneratorsAI の取り込み結果を照合する。 | [メカデザイン用 DB のログ](./2026-12-03_progress_unauthedlogica-mecha-design.md) |

### T-23 外見と AI ヒントの再開点

- **#61**。作者が許諾した原画または手入力を根拠に、既存外見パッチで1レコード・1候補を監修する。採用後に日英・形態範囲と構造的再同期の差分を確認する。 [Issue #61](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/61)
- **#63**。44・66・85 の仮装画像を作者が照合する。CreationsAI で形態と衣装が同じ対応行の条件に合うこと、権利拒否と参考用区分を別々に判定することを確かめ、下流2サービスに衣装指定を渡す経路を試す。 [Issue #63](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/63)
- **#88**。光輪の図形とブローチ1個は日英原典・配布・清書で確認済み。残りは Issue のクローズ判断。瞳孔・ブローチの細部・節尾の品質は下流で追う。 [Issue #88](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/88)・[GeneratorsAI #63](https://github.com/radiann-kswg/100BeautiesLab_GeneratorsAI/issues/63)・[ShapeChangerAI #41](https://github.com/radiann-kswg/100BeautiesLab_ShapeChangerAI/issues/41)

## `addon-ai-tag` に固有の残作業

| ID | 未完了の作業 |
| --- | --- |
| A1 | `common.natural_language_description` の空欄をどこまで埋めるか作者に確認する。 |
| A3 | AIHints 未保持や配色未入力のレコードと、視覚所見の残作業を現行データで再集計する。 |
| A6 | `migrate-aihints.mjs` のカテゴリ単位の除外を D1 投入時にも適用するか検討する。現状の配信側の許可表と照合する。 |
| A12 | `--apply-vision-results` を代表的な実データで確認し、既存の手入力値が保持されることを検証する。 |
| A13 | Num 64 の `palette_priority` を現行 ColorPalette に合わせるか作者に確認する。確定値の上書きが必要なため判断を先に行う。 |
| **外見・配布** | 巳刻カミツの束縛形態の原本入力後に AIHints を確認する。CreationsAI の配布版と GeneratorsAI／ShapeChangerAI の形態キー・参照更新を照合する。 |

A7・A8・A9・A11 は T-08 で追う。 [AIHints 台帳](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/blob/03da354a98cfc8bbb3d2a2c4adea783556107b3d/_work_in_progress/2026-07-14_progress_addon-ai-tag-log-inventory.md#aihints-残課題台帳退避ログから引き継ぎ)・[sub1 の棚卸し](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/blob/03da354a98cfc8bbb3d2a2c4adea783556107b3d/_work_in_progress/2026-12-05_progress_addon-ai-tag-inventory.md)

## 定常運用と長期保留

| ID | 再開条件・次の確認 |
| --- | --- |
| T-10 | `develop` → `addon-ai-tag` の一方向マージを継続する。現在の差は 2 / 376 で、`develop` 側の未取り込みは校正の引き継ぎ `d6549041` とロールプレイ品質の要件整理 `0f6b654a` の文書2件。[#127 の addon 同期](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/actions/runs/48227777086)では AIHints 投入と許可表公開まで成功。 |
| T-30 | ADR-0002 は構想保留。画像生成バックエンドの採用を決めたら、Docker 化・Cloud Run・秘密情報の管理・Worker の接続範囲を確認する。 [ADR の作業ログ](./2026-06-21_progress_cloudflare-api-adr2-gcloud.md) |
| T-32 | Progress 連動の非公開指定、Day のキー依存の整理、二次創作 UI の拡張は、採用判断が出た項目から検討する。 |

閉鎖した Misskey AI Bot 向けの連携は対応不要として T-25 に記録済み。 [Issue #13 の終了理由](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/13#issuecomment-6516802826)
