# NTS-333 の光輪・ブローチと NTS-78 の尻尾の原画照合

本体ローカルの `develop`（`5b45f226`）で確認した。配布版の照合基点は `origin/addon-ai-tag`（`766497dd`）。

## 確認した画像と DB の修正

現行 `develop` の権利設定と `patch-appearance-detail.mjs` の変更なし dry-run で、作品・DB・カテゴリ・レコード・画像単位の拒否、共有参照元の拒否、実ファイルの有無を確認した。NumberTales の作品指定 `AI_Optout: null` は非推奨・利用可のため、作者依頼による個別照合にのみ使用した。対象の外見は共通衣装で、除外対象の `idol` 衣装は使用していない。

- **NTS-333（#88）**。設定画とコアフォルダ画2枚を確認。淡灰色の輪と三角面、黄・橙の小三角、輪上の丸い点、上端の短い棒が現行の `AppearanceDetail` と一致した。ヒューマノイドとコアフォルダのどちらも、灰色の首前リボン中央に青い丸ブローチ1個。`addon-ai-tag` の両形態の AIHints も一致している。 [Issue #88](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/88#issuecomment-7454062073) · [設定画](https://database.numbertales-radiann.net/data/Works_NumberTales/Images/DB_SemiPrimary/concept/cnsp_imgNTS-333.png) · [コアフォルダ画](https://database.numbertales-radiann.net/data/Works_NumberTales/Images/DB_SemiPrimary/corefolder/333/emstk_corefolderNTS-333-1.png)
- **NTS-78（#114）**。設定画の尾を指す手書き注記に「8本」「上7本が2束」とある。上段は7本・2束、下段は総数から残る1本・既存の1束とし、`db_Primary.json` の `TailsUnit` の本数2箇所を修正した。コアフォルダ画2枚と完成絵も照合し、段別の本数は設定画の明記に基づいた。ロールプレイプロンプト `roleplay-prompt-78.md` に同じ内訳を反映した。 [Issue #114](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/114) · [設定画](https://database.numbertales-radiann.net/data/Works_NumberTales/Images/DB_Primary/concept/cnsp_imgNTS-78.png)

## 検証

- `npm test` は92ファイル・1,713件通過。`npm run data:order:check` は30ファイル・1,467レコードすべて一致。正典 JSON は対象レコードの `TailCount` 2箇所だけが変わったことを照合した。
- ロールプレイプロンプトは既存の生成処理が返す尻尾の要約1行だけを反映した。対象IDで CLI を実行すると今回の修正前後とも同じ別節の追加が計画されるため、その差分は今回の範囲から外した。

## 配布用データ

- `.cache/issues-88-114-distribution/` の隔離環境で `addon-ai-tag` の NTS-78 を `--records 78 --resync-structural` で dry-run、適用、再検査した。パッチ `addon-ai-tag.patch` は `766497dd` への適用を検証済み。
- ローカル Worker の AIHints API はヒューマノイド・コアフォルダの両方で HTTP 200 を返し、修正後の内訳が届いた。`addon-ai-tag` の Vitest は再実行で112ファイル・2,105件通過、1件スキップ。初回に別作品の参照解決テストが時間切れになったが、再実行では通過した。
- CreationsAI の `e1be0a4` の生成・検証スクリプトでビルドした。検証結果は11作品・1,516キャラクター・画像参照542件。`manifest.jsonl` と `manifest-training.jsonl` の両方で、`data.TailsUnit` と `source` 由来の AIHints に正しい内訳が入ることを確認した。
- CreationsAI のポリシーテスト48件も通過した。
- 本番配布への反映は、正典のレビュー・取り込み後に `develop` → `addon-ai-tag` → CreationsAI の順で行う。現時点の確認はローカルで、本番の manifest 更新は未実施。
