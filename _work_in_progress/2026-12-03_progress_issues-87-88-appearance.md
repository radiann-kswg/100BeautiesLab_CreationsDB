# Issue #87・#88 の外見修正と類似項目の点検

sub3 で作業。権利設定と外見の照合基準は `develop` の `e9be3560`、AIHints は `addon-ai-tag` の `302a481c`。外見の修正は NumberTales の Primary と SemiPrimary、AIHints の再同期は同じ3レコードが対象。 [Issue #87](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/87) · [Issue #88](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/88)

## 外見の修正

| 対象 | 公式画と記述を照合した結果 | 根拠 |
| --- | --- | --- |
| NTS-36 | 両形態で本人左の耳の下に短い結び毛束が1房。毛束を共通の髪項目として追加し、`Laterality` を `#Lat_Left` にした。耳の高さは角度の影響を切り分けられなかった。 | [設定画](https://database.numbertales-radiann.net/data/Works_NumberTales/Images/DB_Primary/concept/cnsp_imgNTS-36.png) · [コアフォルダ](https://database.numbertales-radiann.net/data/Works_NumberTales/Images/DB_Primary/corefolder/36/emstk_corefolderNTS-36-1.png) |
| NTS-63 | 両形態で本人左の耳の後ろにサーモンピンクのリボンが張り出す。首前の蝶ネクタイとは別の項目にし、`Laterality` を `#Lat_Left` にした。 | [設定画](https://database.numbertales-radiann.net/data/Works_NumberTales/Images/DB_Primary/concept/cnsp_imgNTS-63.png) · [コアフォルダ](https://database.numbertales-radiann.net/data/Works_NumberTales/Images/DB_Primary/corefolder/63/emstk_corefolderNTS-63-1.png) |
| NTS-333 | 両形態で首前の灰色のリボン中央に青い丸型ブローチが1個。光輪は輪・丸い点・淡灰色の三角面・黄と橙の三角・上端の短い棒を外見に記載した。CLI 検証時に見つかった番号項目の空の画像名は `null` に正規化した。 | [前後の設定画](https://database.numbertales-radiann.net/data/Works_NumberTales/Images/DB_SemiPrimary/concept/cnsp_imgNTS-333.png) · [コアフォルダ](https://database.numbertales-radiann.net/data/Works_NumberTales/Images/DB_SemiPrimary/corefolder/333/emstk_corefolderNTS-333-1.png) |

光輪の意匠の由来はダイアル式通話機と通信マーク。ShapeChangerAI と GeneratorsAI は `AppearanceDetail` の注記も描画・検査用の入力にするため、光輪の `Note_JP` と `Note_EN` は空欄とし、由来はこのログに記録する。首元のリボン、ブローチ、光輪の英語表記3点は作者承認済み。 [下流からの指摘](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/pull/90#issuecomment-7367166569) · [作者の承認](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/pull/90#discussion_r4779895186)

## 類似項目の点検

作品・DB・カテゴリ・レコード・画像フィールド・個別画像の除外を適用し、画像を共有する別レコードの不許可も優先した。衣装の除外が該当し、許可された衣装だと照合できない画像や、確認用の形態・衣装に対応しないと明記された参考画像は対象外にした。

許可と実在を確認できた設定画・コアフォルダ画などは335件の画像参照。NumberTales はレコードと画像フィールドごとに先頭1枚を選び、他作品は候補全体を確認した。同じファイルをまとめた結果、NumberTales 123、獣爾騎兵7、豹変系女子15の計145レコードを代表画像256枚で点検した。左右、結び髪や装飾の位置、光輪の図形、装飾の個数を中心に見比べた。表の候補は今回の Issue の修正範囲と分けて記録する。

| 候補 | 公式画と現在の AIHints の差 | 根拠 |
| --- | --- | --- |
| NTS-3 | 黄色いヘアクリップは本人右のこめかみに3本。現行タグは `yellow hair clip` で側と本数がない。 | [設定画](https://database.numbertales-radiann.net/data/Works_NumberTales/Images/DB_Primary/concept/cnsp_imgNTS-3.png) |
| NTS-57・75 | 結び髪が57は本人右、75は本人左。設定画の人型・コアフォルダに共通している。現行タグは `blonde ponytail` と `yellow side-tail hair`。 | [57の設定画](https://database.numbertales-radiann.net/data/Works_NumberTales/Images/DB_Primary/concept/cnsp_imgNTS-57.png) · [75の設定画](https://database.numbertales-radiann.net/data/Works_NumberTales/Images/DB_Primary/concept/cnsp_imgNTS-75.png) |
| NTS-81 | 短く結んだ毛束とオレンジの結び具が本人左の耳の下にある。現行タグ `short brown side-tail hair with orange hairband` には側がない。 | [設定画](https://database.numbertales-radiann.net/data/Works_NumberTales/Images/DB_Primary/concept/cnsp_imgNTS-81.png) |
| NTS-97 | 長い三つ編みは本人左。帽子の白い意匠は中央の菱形と枝のような線を持つ。現行タグは `long side braid with very long blue hair` と `white cross emblem`。 | [意匠を含む設定画](https://database.numbertales-radiann.net/data/Works_NumberTales/Images/DB_Primary/concept/cnsp_imgNTS-97.png) |
| NTS-666 | 六角形のブローチは、人型では腰ベルト中央、コアフォルダでは襟の直下中央にそれぞれ1個見える。両形態のAIHintsに六角形のブローチと「六角形のブローチ付きベルト」が別々に入り、コアフォルダにベルトや二つ目のブローチを描き足す解釈が生じ得る。 | [設定画](https://database.numbertales-radiann.net/data/Works_NumberTales/Images/DB_SemiPrimary/concept/cnsp_imgNTS-666.png) · [コアフォルダ](https://database.numbertales-radiann.net/data/Works_NumberTales/Images/DB_SemiPrimary/corefolder/666/emstk_corefolderNTS-666-1.png) |

既存 Issue #67 の対象だった公開済みの NTS-216KZ・148・216 は、今回も外見と原典 AIHints の未入力を確認した。画像は照合できたので、個別の特徴を入れるには外見データの入力が先になる。 [Issue #67](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/67)

## 適用と確認

- `patch-appearance-detail.mjs` の dry-run で3レコードの根拠画像と型を確認後、外見の差分を適用。データの項目順は1467レコードすべて一致し、`develop` の Vitest は88ファイル1554テストが通過。
- `addon-ai-tag` 側へ該当する外見修正を取り込み、`patch-aihints.mjs --resync-structural` を対象番号に絞って実行。生成側での画像再現試験は未実施。
- #90 のレビュー対応後、ShapeChangerAI と GeneratorsAI の外見テキスト整形を人型・コアフォルダの両方で実行。光輪の行から由来の語が消え、三角面と棒の記述、首前のブローチ1個の記述が残ることを確認した。
- PR #86 の同期ツールは、区切り線の後ろの空白行、複数の区切り線、Setext 見出し、コード内の記号を含むケースを修正し、25テストが通った。Tarot の Python による生成処理はこの環境で未実行。 [PR #86](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/pull/86)
