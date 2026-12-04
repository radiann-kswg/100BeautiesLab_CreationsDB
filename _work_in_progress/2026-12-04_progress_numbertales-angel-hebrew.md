# 2026-12-04 ナンバーテールズのモチーフ解説入力

`main` の `develop`（起点 `6758a8f1`）で、T-25 の `NumerospecStats.MotifCommentaries` を更新した。

| データベース | Angel の入力 | HebrewNumeral の移動 |
| --- | ---: | ---: |
| [Primary](../data/Works_NumberTales/DataBases/db_Primary.json) | 102 | 101 |
| [SemiPrimary](../data/Works_NumberTales/DataBases/db_SemiPrimary.json) | 14 | 14 |
| [PrimaryHuman](../data/Works_NumberTales/DataBases/db_PrimaryHuman.json) | 2 | 0 |
| 合計 | 118 | 115 |

- `Angel` の `value_JP` / `value_EN` に、110種類の番号の解釈を短く要約して入れた。`about_JP` / `about_EN` に各番号の掲載ページを記載した。11・22はマスターナンバーの個別記事、3桁のゾロ目はゾロ目の記事を参照し、0・00・000は表記ごとの解説を使った。[Timeless Edition](https://www.timeless-edition.com/angel-numbers/)
- `HebrewNumeral` は `TopicValue` の末尾の括弧から文字名と字義を取り出し、指定された `value` に移した。`א׳（アレフ＝牛）` は `TopicValue: "א׳"` と `value: "アレフ＝牛"` に分かれる。既存の日本語の語釈は日本語ページで表示される。

## 検証と残作業

- JSON を比較し、対象の233行に限定した変更であることを確認した。キャラシートの整形関数で、Angel 118件の日英表示と HebrewNumeral 115件の日本語表示を確認した。
- `npm test` は3,205件通過。`data:order:check` は1,467レコードで差分なし。
- `roleplay:plan -- --work=NumberTales` では、配布用プロンプト100件に「数秘についての語り」の追加差分が出た。今回の反映範囲はDB。

前回の入力記録は [2026-12-03 の作業ログ](./2026-12-03_progress_motif-topic-autofill.md) を参照。
