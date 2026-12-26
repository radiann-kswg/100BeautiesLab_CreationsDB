# DB 更新後の直リンクと Git 履歴のテスト修正（2026-12-25）

本体ローカル（main）の `develop`、`a61aa2ae` で `npm test` の失敗 5 件を再現し、原因を切り分けた。

## 原因と変更範囲

- [URL の照合](../tests/pages.characters.url-params.test.js) と [詳細画面のリンク](../tests/pages.characters.ui-output.test.js) で 4 件。直前の `04cd48b8` から `PrimaryMobs` の `K155` が 1 件から 5 件に増えた。対象は系統と番号 `ID1` の組で選び、系統だけなら同系統の全件、番号付きなら対象 1 件に一致することを確認する。画面では同系統が 1 件の条件も残した。テスト用の起動設定と DB 一覧を指定し、空の DOM での初期化と不要な通信を防いだ。
- [写しの更新判定](../tests/sync-roleplay-consumers.test.js) で 1 件。単独の計測でも Git の呼び出し 23 回はすべて成功したが、合計でテストの既定上限 5 秒を超えた。`notify` の 1 件だけ上限を 20 秒とし、実際の履歴で `ok`・`unknown`・`stale` を引き続き検証する。
- [変更履歴](../CHANGELOG.md) に影響範囲を記録した。アプリと DB は変更していない。

## 検証と残作業

- Windows、Node.js 24.16.0 で対象 7 件が成功。`npm test` は 98 ファイル、1,797 件すべて成功。
- この修正に関する残作業はなし。
