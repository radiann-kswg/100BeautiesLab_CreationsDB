# 2026-12-17 百花繚乱研究所 GitHub Project #2 の定期監視

[初期整備](./2026-12-14_progress_github-project-2.md)で未設定だった[公開 Project #2](https://github.com/users/radiann-kswg/projects/2)の定期照合を、端末の Codex タスク「百花繚乱研究所 案件の毎時同期と日次照合」で開始した。本体の develop（4dc572cb）を参照した。リポジトリの変更はこの記録のみ。実行用の `_project-monitor/project-2.mjs` と照合記録は端末の百花繚乱研究所フォルダー内で各クローンの外に置いた。

## 運用範囲

- 日本時間の毎時15分に、開始時の連携済み公開18リポジトリを照合する。下書きPRを含む未完了案件と12月17日10時20分以降に作成・再開・終了した案件を対象とする。休止中の漏れは次回の全履歴照合で確認する。
- 元の Issue・PR を追加し、再開を確認できた同一カードをアーカイブから戻す。12月20日から、連携先の公開 Issue のチェックリストと Project #2 の Status も進捗に合わせて更新する。変更前後に再照合し、連携先や公開範囲の変化、同時編集があれば保留する。連携外の既存カードは保持する。
- 毎日03時台に作品・関連コンテンツ・制作基盤・AIプロンプトの台帳とビューも確認する。区分、公開状況、対応ブランチ、PR の Status、チェック記号以外の本文は編集しない。Done は元の Issue を閉じるため操作しない。

## 初回確認と残作業

- GitHub CLI の更新権限が不足していたため、Chrome 拡張から [CreationsDB PR #138](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/pull/138) を追加し、[全件](https://github.com/users/radiann-kswg/projects/2/views/1)で確認した。元のPRは下書きのまま。
- 10時30分の再照合で履歴584件、対象の未完了 Issue 14件・PR 3件。登録漏れと状態矛盾は各0件。連携外の既存案件1件を含め案件カードは18件。[リリース管理](https://github.com/users/radiann-kswg/projects/2/views/11)の台帳33件は必須3項目の欠落と同名重複が各0件。
- 模擬試験と実データの再照合に合格した。アーカイブ解除は模擬試験のみ。初回の定時起動は未確認。端末や Chrome 拡張を利用できない間の処理は復帰後に確認する。

## 2026-12-20　Issue の区分・公開状況を任意に変更

- 15時台の監視で、連携先の Issue 13件を区分・公開状況の入力により誤って競合と判定した。サークル主の確認を受けて、端末の `project-2.mjs` と既存の定期タスクを更新した。本体 develop（60ed2c59）での変更はこの記録のみ。
- Issue は両方・片方・未入力のいずれも許容する。PR の判定、状態の整合性、再開の確認、台帳の必須項目と重複の検査は維持した。修正前に誤判定をテストで再現し、修正後に構文検査と模擬試験に合格した。
- Halvan の Chrome 拡張で [ShapeChangerAI #95](https://github.com/radiann-kswg/100BeautiesLab_ShapeChangerAI/pull/95) と GeneratorsAI [#124](https://github.com/radiann-kswg/100BeautiesLab_GeneratorsAI/pull/124)・[#125](https://github.com/radiann-kswg/100BeautiesLab_GeneratorsAI/pull/125)・[#126](https://github.com/radiann-kswg/100BeautiesLab_GeneratorsAI/pull/126) を追加した。4件ともマージ済みで、GitHub 側で Done になった。元の案件・台帳・ビューは編集していない。
- 15時27分（日本時間）に公開18リポジトリの履歴595件を再照合し、登録漏れ・競合は各0件。7ビューの件数は絞り込み条件と一致した。「リリース管理」46件の内訳は台帳33件と Issue 13件。台帳の必須項目の欠落と同名重複は各0件で、保留案件はない。

## 2026-12-20　チェックリストと Issue の Status を進捗に合わせる

- 毎時は Issue・カード・同じリポジトリの PR や push に変化があった案件を `progressReview` に出す。日次は連携先の未アーカイブのオープン Issue 全件を見直す。時刻だけで完了扱いにせず、実装・テストや実施記録を確認する。未確認のまま繰り越す場合は `--record --defer-progress` で次回の再確認対象にする。
- [GeneratorsAI #119](https://github.com/radiann-kswg/100BeautiesLab_GeneratorsAI/issues/119) は [本番反映の PR #122](https://github.com/radiann-kswg/100BeautiesLab_GeneratorsAI/pull/122) と [候補の検査処理](https://github.com/radiann-kswg/100BeautiesLab_GeneratorsAI/blob/698673605459fa98730b894802e7f247fd5e919f/src/pipeline/three_stage.py)・[テスト](https://github.com/radiann-kswg/100BeautiesLab_GeneratorsAI/blob/698673605459fa98730b894802e7f247fd5e919f/tests/test_three_stage.py) を確認し、準備段の設計・経路切替・画像別の判定と再検査の3項目をチェックした。候補は個別に検査するため、一括検査の親項目は未チェックのまま。
- [CreationsDB #135](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/135) は [roleplay-feat の実装](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/commit/9c16aff130bd8241e788da4d93e2f77a886deebf) と検証残を確認し、Backlog から In progress に変更した。両 Issue ともオープンのまま。
- [Framework PR #36](https://github.com/radiann-kswg/JsonCharacterDB-Framework/pull/36) を下書きのまま追加した。15時46分（日本時間）の再照合では履歴596件、オープン Issue 13件・PR 2件、登録漏れ・競合は各0件。監視スクリプトの構文検査・模擬試験に合格し、既存の定期タスクの更新と稼働設定を確認した。
