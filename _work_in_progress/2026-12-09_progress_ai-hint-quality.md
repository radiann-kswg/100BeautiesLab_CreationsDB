# AIヒント品質の検討（Issue #61・#63・#88）

2026-12-09 JST。作業場所は `sub1` の `addon-ai-tag`（確認基点 `03da354a`）。原典は `sub2` の `develop`（確認基点 `d6549041`）、配布処理は CreationsAI `master@e4ec3d0` と照合した。このブランチの変更範囲は進捗ログ。以下の手順と設計は提案。

| 管轄 | 変更する場合の担当範囲 |
| --- | --- |
| `develop` | `AppearanceDetail` の日英原典、元画像の登録と権利指定、観察候補の準備・適用 |
| `addon-ai-tag` | `Images_Appearance` の対応表・同期・検証、原典からの AIHints 再同期と配布確認 |
| CreationsAI → GeneratorsAI / ShapeChangerAI | manifest の画像属性と代表選定、各サービスへの形態・衣装指定の伝達と生成前プレビュー |

原典に修正があるときは通常の `develop` → `addon-ai-tag` の取り込み後に配布側を確認する。 [原典の対応台帳（T-23）](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/blob/develop/_work_in_progress/2026-07-25_remaining-task.md)

## #61 許諾済み原画から表情・仕草の候補を監修する

既存の `#Element_Expression` と `patch-appearance-detail.mjs` で収録経路は揃っている。残りは作者が認めた原画から何を候補にし、どう採否を決めるか。最初の単位は1レコード・1候補。作者の手入力と、作者が利用を認めた原画の観察を既存 `sources` で記録する。 [#61](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/61)・[外見パッチの使い方](../docs/appearance-detail-tools.md)

1. 元画像のフィールド・値・実ファイル・作者許諾を確認し、作品・DB・カテゴリ・レコード・画像・共有参照元・該当衣装の拒否を適用する。DB の `DB_Hidden` または `AI_Optout: true` は除外。非推奨の `null` は公式デザイン参照の自動選定から外す。手入力を根拠にする場合も、利用を拒否された画像を観察元に流用しない。
2. `--prepare` で候補を保存し、手入力なら作者判断の根拠、原画なら観察箇所・画像キーと値・許諾根拠を残す。絵に写る表情・姿勢と作者が設定した傾向を区別し、場面や習慣、未確認の形態・衣装は保留する。#63 で参考用と判断された衣装から新規外見項目を起こさない。
3. `--apply` を付けない dry-run の before / after と根拠を作者が確認し、採用分だけ `develop` へ反映する。対象外のレコードや項目に差分がないこと、日英と `Formation` / `Costume` の適用範囲が揃うことを確認する。適用後は対象テスト・フィールド順チェックと差分の英訳校正を行う。
4. 配布側は `--records` と `--resync-structural` で影響を見る。現行処理は共通の表情を `common.expression_tendency` に、形態に該当する文言を各形態の `ai_tags` に組み立てる。試行では、共通／個別が意図どおりで、手仕上げが保たれ、別形態や権利除外資料から文言が混入しないことを差分・両 manifest・生成前プレビューで確認する。 [構造的再同期のワークフロー](../.github/workflows/aihints-structural-resync.yml)

## #63 画像ごとの形態・衣装と参考用区分を引き継ぐ

PR #73 と CreationsAI PR #6 により、元の `Images` を保った `Images_Appearance`、入力検証、manifest の属性、参考用画像と未確認の完成絵を形態別代表から除く処理が入った。Issue 本文の旧案から更新されており、`Formation` / `Costume` は**辞書コード＝確認済み、`null`＝作者が明示した共通、キー省略＝未確認**。複数形態は複数行で記録し、連名画像は manifest の `characters` と各人の `form` / `forms` で扱う。作者名の出典は既存の `AdditionalDesigned_JP/EN` を再利用し、画像・衣装への対応が不足した実例が出たら参照の追加を検討する。 [#63 の進捗コメント](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/63#issuecomment-7150563093)・[画像対応表の仕様](../docs/appearance-detail-tools.md#衣装参考用区分issue-63)・[CreationsAI PR #6](https://github.com/radiann-kswg/100BeautiesLab_CreationsAI/pull/6)

| 残作業 | 最小案と受け入れ条件 |
| --- | --- |
| 参考用画像の作者照合 | 44・66・85 の仮装として登録された画像が意図したものか確認する。他の #60 B/C の参考用指定を含め、必要な行だけ手修正し、外見項目は追加しない。再同期で手入力の衣装・参考用・共通指定が保存されることも確認する。 |
| 衣装指定つきの代表選定 | CreationsAI の既存 `buildPreferredReferenceImages(images)` を起点に、権利判定済み候補から明示された形態・衣装を選ぶ経路を試す。衣装指定時は一致コードを優先し、作者が共通と明記した候補を次点とする。片方が未確認、または参考用だけなら該当なしとする。衣装指定なしの従来の優先順と、衣装指定時に旧フォールバックが別衣装を拾わないことを同時に確認する。 |
| 権利判定の直接テスト | CreationsAI には参考用画像や非推奨画像の統合検証がある。既存の build → validate → manifest のテストに、許可＋参考用は画像一覧に残るが代表から外れ、上位拒否または衣装・画像拒否＋同じ参考用区分では両方から消える対照ケースを足す案。掲載と代表選定が別の判定であることを、呼び出し側と同じ出力から確認する。 |
| 入力補助・UI・下流 | `docs/appearance-detail-tools.md` のコード／共通／未確認を入力補助と出力の説明で揃える。公開画像の表示は従来の `Images` を使う。画像用途の公開ラベルや設定画の出典表示が必要なら、作者の用途が決まった時点で既存スキーマ表示を試す。下流2サービスでは、1形態・2衣装の合成 fixture と該当なしのケースで、指定した衣装の候補だけが生成前に届くことを確認する。 |

現行 CreationsAI は選定時に `reference_only` を除外する一方、衣装を引数で受け取る選定はない。また、manifest の組み立て時は同じ画像・人物の形態と衣装を別々の集合にまとめる。指定つき選定には元の対応行を使い、1行の形態と衣装の組が一致することを確認する。たとえば同一画像に形態A・衣装Xと形態B・衣装Yの2行がある場合、形態A・衣装Yは該当なしとする。衣装ごとの正規化・除外・優先順はこの選定処理の近くで一度だけ決め、両サービス側では結果を消費する形を第一候補とする。消費側が衣装を渡す箇所と後方互換を確かめてから、配布出力への追加形状を決める。 [画像属性の組み立て](https://github.com/radiann-kswg/100BeautiesLab_CreationsAI/blob/e4ec3d0cc90569838e088762d5030739768d7384/scripts/build-dataset.js)・[代表選定の実装](https://github.com/radiann-kswg/100BeautiesLab_CreationsAI/blob/e4ec3d0cc90569838e088762d5030739768d7384/scripts/lib/dataset-helpers.js)・[既存の権利テスト](https://github.com/radiann-kswg/100BeautiesLab_CreationsAI/blob/e4ec3d0cc90569838e088762d5030739768d7384/scripts/lib/image-policy.test.js)

## #88 NTS-333 の光輪と首元ブローチは修正確認済み

現行の `develop` で和英 `AppearanceDetail`、`addon-ai-tag` でヒューマノイドとコアフォルダの `AIHints` を照合した。光輪の内側は淡灰色の三角面と黄・橙の小三角、首前の灰色リボン中央には青い丸ブローチ1個。作者コメントには両 manifest と両サービスの生成前入力、GA のコアフォルダ清書3枚、SC の長箱清書で改善を確認した記録がある。GA の場面指定にあった実物の電話機は清書に残っていた。 [清書の確認](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/88#issuecomment-7454062073)・[配布と生成前入力の確認](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/88#issuecomment-7454330746)

今回の2点は既存の修正・検証記録を完了の根拠にできる。Issue は OPEN のため、クローズ判断はこの記録をもとに行う。瞳孔、ブローチ内の細かな模様、幅広い節尾3本の編み束は下流の品質課題へ引き継ぐ。再発時は、同じ配布版で和英原典 → 形態別 AIHints → 両 manifest → 生成前入力 → 清書の順に見て、差が入り始める段階を特定する。 [GeneratorsAI #63](https://github.com/radiann-kswg/100BeautiesLab_GeneratorsAI/issues/63)・[ShapeChangerAI #41](https://github.com/radiann-kswg/100BeautiesLab_ShapeChangerAI/issues/41)

## 着手順と検証

#61 は既存 CLI で作者監修を1件通す。#63 は参考用画像の作者照合と権利の対照テストから始め、衣装指定を1経路で試す。#88 は対象2点の確認記録を使って整理できる。ponytail の観点では、既存ツールと小さい入力例で適用可否を確かめる。mattpocock の codebase-design の観点では、画像の権利判定、確認済み対応表、代表選定の責務を各入口で明確にし、配布結果からテストする。

`sub1` の既存テストは4ファイル91件通過（画像対応表、AIHints 再同期、画像のオプトアウト、外見パッチ）。今回は原典・配布コードを照合した。作者監修、衣装指定の試作、下流サービスでの新規プレビューと本番画像生成は未実施。
