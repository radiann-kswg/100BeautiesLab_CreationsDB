# コアフォルダの制作途中VRM 8体を登録（2026-12-04）

- 導入先は本体ローカルの develop。取得済みの d1345ca8 に既存の進捗バッジ対応が含まれている。
- 制作元は 100BeautiesLab-CharacterVRMs の codex-training（0abb55a）。#5・#6・#23・#49・#57・#58・#75・#85 の Modeling/ にあるVRMを使用した。同じ版をUnityで撮影した正面画像をサムネイルに使用した。
- [NumberTales の型定義](../data/Works_NumberTales/DataBases/db_type.json)で VRMs.corefolderWip_VRMPath に isWIP と isAIGeneration を宣言した。[Primary DB](../data/Works_NumberTales/DataBases/db_Primary.json)から [VRMとサムネイル](../data/Works_NumberTales/VRMs/DB_Primary/corefolderWip/)を参照する。
- 8体のVRMのSHA-256が制作元のUnity検証記録と一致した。フィールド順チェックとVitest全3,220件が成功。ローカルChromeで8体のサムネイル、「進捗」「AI生成」バッジ、3Dビューアの起動を確認した。基準モデル #4 のサムネイルとバッジ表示も確認した。
- 8 体の DB 参照・実ファイル・型定義を `tests/data.shape.test.js` に追加した。
- 確認した運用では、制作途中または AI 生成の素材は `AI_Optout: null`（非推奨）とし、許可済みなら AI 向け API に返す。公式デザイン参照の自動選定では除外する。NumberTales の制作途中 VRM と UnauthedLogica の検討画像で `null` を明示した。
- 本体ローカルで `develop` の変更を `addon-ai-tag` へ取り込み、各ブランチで `npm test -- --dir tests` とフィールド順の検証を行う。成功後に両ブランチを一緒に push する。`--dir tests` は別の Claude 作業ツリーにあるテストを重複して拾わないために使う。
- `develop` の c1c6e131 は全 1,684 テストに成功した。`addon-ai-tag` へのマージ（8acc4cf9）では、既存の AIHints を残したまま VRM の参照を追加した。AI 向け API では `discouragedPaths` を使って公式参照を絞り、`vrmReferences` を使って許可済みの VRM を返す。
