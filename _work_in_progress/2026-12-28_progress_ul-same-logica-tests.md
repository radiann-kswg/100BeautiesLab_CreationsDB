# アンオースドロジカの機体間参照とテストの修復

## 目的と作業範囲

`main` 環境の `develop`（開始時 `581a6829`）で、DB 更新後に失敗した 3 ファイル・6 テストを修復する。既存の DB 差分と並行作業の 7274 外見案は保持した。

## 変更点

- [Mobs7274](../data/Works_UnauthedLogica/DataBases/db_Mobs7274.json) と [Mobs755](../data/Works_UnauthedLogica/DataBases/db_Mobs755.json) の 74x/60 ↔ K155/LD1、74x/141 ↔ K155/ID1 の 4 参照を修正した。両方向とも相手の DB を指定し、`Logic` に系統と番号をまとめた。
- [全体メタ](../data/db_meta.json) の当該作品の `subFields` に `SameLogica_DBLink` を登録した。既存の空欄補完を維持し、[作品別型定義](../data/Works_UnauthedLogica/DataBases/db_type.json) で DB ごとにパスの異なる VRM と動画の補完を止めた。7274 の 2 件では 755 側のコードネームが補完される。
- [辞書補完](../tests/enrich.index-alias-dict.test.js)・[詳細表示](../tests/pages.characters.ui-output.test.js)・[URL](../tests/pages.characters.url-params.test.js) の検証で、独立した機体の実データとエイリアス用の入力を分けた。[直リンクの例](../docs/viewer-guide.md) と [変更履歴](../CHANGELOG.md) も更新した。
- [整列ツール](../tools/normalize-field-order.mjs) と [フィールド順テスト](../tests/data.field-order.test.js) の対象列挙を共通化し、数字を含む DB 名を対象に加えた。

## 検証と残作業

- 修正前は新規の参照テスト 4 件がすべて失敗。参照修正後、実データの 4 方向で相手から元の機体に戻れること、既存の名前・型番・メディアが変わらないことを確認した。
- `npm test` は 100 ファイル・1,855 件成功。詳細表示とリンクは jsdom で確認した。
- `npm run data:order:check` は 32 ファイル・1,536 件で差分なし。Mobs7274・Mobs72TS・Mobs755 の 78 件を含む。`git diff --check` も成功。
- テスト修復の残作業なし。コミット・公開は行っていない。
