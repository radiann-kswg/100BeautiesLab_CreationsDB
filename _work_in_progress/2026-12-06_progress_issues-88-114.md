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
- 上の検証は push 前の隔離環境で実施した。

## push・デプロイ後の確認（2026-12-06）

- 正典 `develop` は `0ea7a450`。公開の静的 JSON では NTS-78 が上段7本・2束、下段1本・1束。確認時点で Cloudflare のレコード API は旧値を返し、R2/D1 の同期は実行中だった。 [正典の変更](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/commit/0ea7a4506ad47ea28a4dd500ad24e27d7d85bcf3) · [Cloudflare 同期](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/actions/runs/47626992266)
- CreationsAI の公開版 `b8b0f2b` は `addon-ai-tag` の `9e849556` を取り込み済み。両 manifest で NTS-78 の `TailsUnit` は新内訳、`AIHints` は旧内訳。未マージの PR #115 の構造化データ差分は、NTS-78 1件の `AIHints` に限られ、尾の新内訳を含む。 [CreationsAI 同期](https://github.com/radiann-kswg/100BeautiesLab_CreationsAI/actions/runs/47627146733) · [PR #115](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/pull/115)
- GeneratorsAI と ShapeChangerAI の稼働中サービスを両形態で dry-run した。NTS-333 は両サービスで幾何学的な光輪と青い丸ブローチ1個を確認。NTS-78 は両サービスとも旧内訳で、いずれも CreationsAI `13db8c4` を固定していた。現行公開 manifest を ShapeChangerAI のローカルプレビューに渡した場合も、尾の構造は新内訳、外見説明は旧内訳だった。画像の本番生成は行っていない。
- JsonCharacterDB-Framework と RadianNs_SecondaryWorksDB の同期マニフェストは `data/**` を取り込まない。今回の作品データ修正は CreationsAI 経由で配布する。
- 残りは PR #115 の取り込み、CreationsAI の再同期、GeneratorsAI と ShapeChangerAI の参照更新・再デプロイ後の入力確認。Issue のコメントに検証結果を記録した。 [#88 のコメント](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/88#issuecomment-7454330746) · [#114 のコメント](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/114#issuecomment-7454326387)

## #115 取り込み後の再デプロイ（2026-12-06）

- PR #115 のマージコミット `2a4182e9` を取り込んだ CreationsAI 公開版 `23dadcd` の通常版・学習用 manifest で、NTS-78 の `TailsUnit` と共通 `AIHints` が上段7本・2束、下段1本・1束に一致した。 [配布ジョブ](https://github.com/radiann-kswg/100BeautiesLab_CreationsAI/actions/runs/47627799741)
- GeneratorsAI は `develop` と `master` の `_creations-ai` を `23dadcd` に更新した。`master` の `a7875371` から Cloud Run に再デプロイ。自動起動を確認できなかったため既存のデプロイワークフローを手動起動し、成功を確認した。 [PR #92](https://github.com/radiann-kswg/100BeautiesLab_GeneratorsAI/pull/92) · [デプロイ](https://github.com/radiann-kswg/100BeautiesLab_GeneratorsAI/actions/runs/47628603180)
- ShapeChangerAI は `develop` と `main` の `_creations-ai` を同じ版に更新した。`main` の `5ca81af0` の自動デプロイが成功し、サブモジュールを再帰取得した Actions 環境で全テストが通過した。ローカルの隔離検証は202/203件で、残る1件は ZIP 展開にサブモジュールの Git メタデータがないため失敗した。 [開発版 PR #67](https://github.com/radiann-kswg/100BeautiesLab_ShapeChangerAI/pull/67) · [本番版 PR #68](https://github.com/radiann-kswg/100BeautiesLab_ShapeChangerAI/pull/68) · [デプロイ](https://github.com/radiann-kswg/100BeautiesLab_ShapeChangerAI/actions/runs/47628747310)
- 再デプロイ後、稼働中の両サービスでヒューマノイド・コアフォルダを dry-run した。4件とも新しい内訳で、旧内訳・生成ジョブの登録はなかった。画像の本番生成は行っていない。 [#114 の完了確認コメント](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/114#issuecomment-7454539971)
