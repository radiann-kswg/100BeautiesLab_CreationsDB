# 2026-12-13 カモミール（SCG-WSW）の外見と配色

- main の `develop`（`5e4781c1`）で、作者が追加した[設定画](../data/Works_SinisterChangingGirls/Images/DB_PrimaryStabilities/concept/cnsp_imgSCG-WSW.png)から[対象DB](../data/Works_SinisterChangingGirls/DataBases/db_PrimaryStabilities.json)の WSW に外見17項目と配色9色を追加。既存の画像参照は維持。
- 作者指定と[形態辞書](../data/Works_SinisterChangingGirls/Dictionaries/dict_Formation.json)に従い、左の「釈放後」は豹変前、右の「釈放前」は豹変後。毛先の2色は色見本の再走査と両全身図で照合。
- 画像利用可否と両パッチの dry-run を確認。[形態別テスト](../tests/appearance-state-data.test.js)を2件追加し、全1,769件とキー順検査が成功。[日英校正台帳](2026-10-07_localize-proofread-ledger.md)に44組の結果を記録。
- 入力範囲の残作業なし。
