# `addon-ai-tag`: develop 取り込みマージのコンフリクト解消 + ログ棚卸し（2026-07-14）

## 目的

`develop` 側の棚卸し（[`2026-07-14_progress_wip-tidy.md`](./2026-07-14_progress_wip-tidy.md)）をコミット後、
`develop` → `addon-ai-tag` の取り込みマージで発生したコンフリクトを解消し、本ブランチ側の進捗ログも棚卸しする。

**本ログは、退避した AIHints 系ログから引き継いだ残課題の台帳も兼ねる**（下記「AIHints 残課題台帳」節）。

## 1. マージのコンフリクト解消

- マージ: `develop`（`06e1461` 進捗ログ整備・軽微な調整）→ `addon-ai-tag`（`b8c989b`）。マージコミット `a1e259d`。
- コンフリクト: **`_work_in_progress/README.md` の 1 ファイルのみ**（2 箇所）。
- 解消方針: **どちらの記載も失わずに統合**した。
  1. **「系列の補足」**: develop 側で新規追加された 4 項目（Issue 機能系 / Calling 表示系 / pkg 追従系 / アンオースドロジカ Index 系）と、`addon-ai-tag` 固有の「addon-ai-tag / AIHints系」項目の**両方を保持**。
     あわせて、addon 側の項目にあった「GitHub Issues機能は develop 側の `issue-feature` / `fix_calling-schema-duplication` を参照」の記述を、両ログが 2026-07-14 に完了・退避済みである旨へ更新。
  2. **「整理履歴」**: addon 側の履歴（2026-07-08 / 2026-07-11）と develop 側の 2026-07-14 エントリの**両方を保持**し、時系列順に並べ直した。
- 検証: リポジトリ全体でコンフリクトマーカー残存 0 件。`npm test` **36 ファイル / 427 件 全成功**。

## 2. 裏取り（棚卸しの根拠づくり）

**本ブランチでは「実装がログを追い越している」状態が複数あった。** 書面の「未着手」を鵜呑みにせず、
コードと実データで実状を確認した結果、提案書のまま残っていた 2 件が**実際には完了済み**と判明した。

### 2-1. AIHints 構造的再同期（第1階）は実装・適用済みだった

`2026-07-08_progress_aihints-structural-resync-proposal.md` は「📝 提案書のみ・実装未着手・User の優先度判断待ち」
と記載され、README の索引にもそう載っていたが、**実際には完全に実装・適用済み**だった。

| 提案項目 | 実状（2026-07-14 実測） |
| --- | --- |
| `--resync-structural` モード | ✅ CLI + `resyncStructuralAihints()` 実装済み |
| `_meta.structuralEntries` / `structuralSourceHash` | ✅ 実データ **92/92 件**に存在 |
| `.github/workflows/aihints-structural-resync.yml` | ✅ 存在。push で起動・成功を確認済み |
| テスト | ✅ `tests/patch-aihints.resync.test.js` **26 件全成功** |
| `docs/ai-hints-usage.md` への追記 | ❌ **未実施だった** → 本棚卸しで対応（下記 3.） |

### 2-2. `palette-deadlock` ログが自己矛盾していた

`2026-07-13_progress_aihints-palette-deadlock.md` は第0階の診断ログとして始まり、その後 AIHints 全体
（第0〜2階）の親ログへ育った。その結果、**上部に残る「残る課題」節（2 か所）が、下部の実装結果と矛盾**していた。

| 古い「残る課題」の記載 | 実状（2026-07-14 実測） |
| --- | --- |
| `--suggest --force` は依然として全面上書き | **解消済み**。人の手仕上げがあるレコードでは `--force` がブロックされ、`--force-destructive` を明示しない限り上書きされない |
| `prompt_export` がタグ変更後も再生成されない | **解消済み**。`regenerateFormExports()` が再同期の最後にソース配列から常に作り直す |
| GitHub Actions からの自動 PR 作成は未着手 | **実装済み**（PR 作成自体の実証のみ残。下記台帳 4） |
| 実データ 92 件の palette は未入力 | **完了**。確定値を持つレコード **91 件** |

→ 3 階すべて完了。第2階は当初案（median-cut 推定）ではなく、`develop` 側の `ColorPalette`
（設定画のカラーチップ実測）＋ `--apply-colorpalette` による**機械導出**で達成されている。

### 2-3. EarShapeType 追従は実データへ反映済み

`2026-07-08_progress_addon-ai-tag-earshapetype-aihints.md` の「ビルド範囲を User に確認中」は解消済み。
実データで**誤タグ `"nekomata ears"` の残存 0 件**、Num:11 の耳情報は `AppearanceDetail` 由来の
`"Cat (hidden under the hood)"`（尻尾形状からの推測なし）であることを確認した。
該当ビルドは `852ae6a` / `b211f5b` / `8ebb1a3` / `b8c989b` で着地済み。

### 2-4. 実データの現況（NumberTales / Primary、2026-07-14 実測）

- レコード総数 105 / `AIHints` あり **92**
- `palette_priority` 確定 **91** / `null` **1**（`10-alt` = `ColorPalette` を持たないレコード）
- `_meta.structuralEntries` / `structuralSourceHash` あり **92/92**
- `AIHints` 内の `TODO:` 文字列 **4 件**（Num 29 / 58 / 85 / 92、いずれも `marking placement`）
- 誤タグ `"nekomata ears"` **0 件**

## 3. 見つかった不備と対処: `docs/ai-hints-usage.md` の記載欠落

実装済みの主要モード 2 つが**未文書化**だった（提案ログ自身が `docs/ai-hints-usage.md` を実装対象に挙げていたが、
コードだけ入って docs が追従していなかった）。

**対処**: `docs/ai-hints-usage.md` に以下を追記した。

- **§9.10 `--resync-structural` モード**（provenance による構造的再同期）
  基本方針（provenance の記録 / find-exact-and-replace / `structuralSourceHash` による no-op 判定 /
  `regenerateFormExports()` による導出値の再生成）、コマンド、集計ラベル（`resync-applied` / `resync-unchanged`）、
  CI 連携と `workflow_dispatch` が使えない制約。
- **§9.11 `--apply-colorpalette` モード**（`ColorPalette` から `palette_priority` を機械導出）
  基本方針（`Role` × `Hex` からの導出 / `#ColorRole_Sub` は未使用 / 確定値の保護と `--force-palette`）、
  コマンド、集計ラベル（`palette-applied` / `palette-unchanged` / `palette-no-colorpalette`）、注意事項。
- あわせて §9.9 の注意事項に、`--force` が人の手仕上げをブロックする挙動（`--force-destructive` で解除）を追記。

記述はすべて**実装済みの挙動のみ**であり、創作内容は含まない。

## 4. 退避（4 件 → `.completed/`）

**`_work_in_progress/` 直下: 17 件 → 13 件（+README）**

| ログ | 退避理由 |
| --- | --- |
| `2026-07-08_progress_aihints-structural-resync-proposal.md` | 第1階の実装・適用・テスト・CI まで完了を裏取り（記載が陳腐化していた） |
| `2026-07-13_progress_aihints-palette-deadlock.md` | 第0〜2階すべて完了。自己矛盾していた「残る課題」節を最終状態として整理し退避 |
| `2026-07-08_progress_addon-ai-tag-earshapetype-aihints.md` | 実データで誤タグ 0 件を確認。ビルドも着地済み |
| `2026-07-11_progress_addon-ai-tag-identitymotif-removal.md` | 「未完了タスク: なし」。マージ後も全テスト成功を確認 |

4 件とも、移動前に確認結果を追記した。

## AIHints 残課題台帳（退避ログから引き継ぎ）

> 共有の母艦（`2026-07-08_remaining-task.md` → 現在は `2026-07-25_remaining-task.md`）は `develop` と
> 共通のファイルであり、AIHints 固有の項目を書き込むと取り込みマージのたびに衝突しやすい。
> そのため **AIHints の残課題は本ログに集約**する。

### 2026-12-09 の再開点

`sub1` の `addon-ai-tag@323e2cdf` で確認。ローカルには `develop@0f6c7ea2` の進捗整理を取り込み済み。公開側は `addon-ai-tag@e4d0f599` で、ローカルが4コミット先。両者の差分は進捗ログ。 [全体の未完了一覧](./2026-12-09_remaining-task.md)

| 項目 | 確認済み | 次に進めること |
| --- | --- | --- |
| #61 表情・仕草 | `#Element_Expression` と外見パッチで収録できる。 | 作者が認めた根拠で1レコード・1候補を監修する。原典の採用後に addon 側で構造的再同期の差分と配布を照合する。 |
| #63 形態・衣装と参考用区分 | 画像対応表と参考用・未確認素材の代表除外は DB PR #73 と CreationsAI PR #6 で反映済み。 | 44・66・85 を作者が確認する。CreationsAI で同じ対応行の形態と衣装を照合する代表選定と、権利拒否・参考用区分の対照テストを試す。 |
| #88 NTS-333 | 光輪の図形とブローチ1個は日英原典・配布・清書で確認済み。 | Issue は OPEN。対象2点の確認記録をもとにクローズを判断する。残る描画品質は GeneratorsAI #63・ShapeChangerAI #41 で追う。 |

#61・#63・#88 の作業分担、受け入れ条件と根拠は [AIヒント品質の検討](./2026-12-09_progress_ai-hint-quality.md) に記録済み。

- **公開確認**。#127 を含む `03da354a` の R2/D1 同期、AIHints 投入、AI画像許可表の公開が成功。PR #112 と #115 はマージ済み。 [Cloudflare の実行](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/actions/runs/48227777086)・[構造的再同期の実行](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/actions/runs/48227777094)
- **運用上の残り**。T-09 の全体テスト依存と T-41 の共有画像・非推奨素材の配布確認は、共有の [残タスク台帳](./2026-07-25_remaining-task.md) で追う。

### AIHints 固有課題の状態

件数は `323e2cdf` の追跡 DB を再集計した値。

| 項目 | 状態 | 備考 |
| --- | --- | --- |
| A1 `common.natural_language_description` の未入力 | 🟡 作者判断待ち | AIHints 保持131件のうち128件が未入力。対象と入力範囲を作者が決める。 |
| A2 `TODO: marking placement` の残存 | ✅ クローズ | 現行 DB で0件。 |
| A3 AIHints 未保持・視覚情報の補完 | 🔴 継続 | NumberTales Primary は93／103件が保持。保持93件は全件に共通配色の値がある。未保持分と準一次・自作二次の視覚情報は、権利・進捗・現行データを照合して補完対象を確認する。 |
| A4 CI の自動 PR 作成が未実証 | ✅ **クローズ** | PR #14 で実証（2026-07-25） |
| A5 `--suggest --force` の運用 | 🟢 運用ルールとして確定 | `docs/ai-hints-usage.md` §9.9 / §9.10 |
| A6 D1 投入時のカテゴリ別 `AI_Optout` | 🔴 継続 | DB 単位の投入ガードと API 側のカテゴリ除外は実装済み。AIHints を持つ SelfSecondary についても、D1 投入で `_Secondaries` のカテゴリを判定する対応が残る。 |
| A7 `_Secondaries` マッチャの三重化 | 🔴 継続 | **`develop` 側 T-08 項目 1** として登録済み |
| A8 `CLASS_NAMES_EN` のレジスタ乖離 | 🟡 User 判断待ち | **`develop` 側 T-08 項目 7** として登録済み |
| A9 `extract-enum-lists-to-dictionaries.mjs` のシェバン残存 | 🔴 継続 | **`develop` 側 T-08 項目 6** として登録済み |
| A10 母艦 T-02 の誤記 | ✅ **クローズ** | `develop` 側で訂正 → 2026-07-29 に T-02 ごと畳まれた |
| A11 検索テストの API プレフィックス分岐 | 🟡 addon 側は対処済み | `develop` の T-08 項目8で共通化を追う。 |
| A12 `--apply-vision-results` の実データ実行が未検証 | 🔴 継続 | `2026-08-08_progress_aihints-refactor.md` から引き継ぎ（12-05） |
| A13 Num 64 の `common.palette_priority` | 🟡 作者判断待ち | 再照合でも AIHints は `secondary: #6AA6D7` / `accent: #F26383`、ColorPalette の Secondary は `#F26383`。確定値を更新するか作者が判断する。 |
| A14 構造的再同期の整形だけの差分 | ✅ 反映済み | [PR #112](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/pull/112) を `766497dd` でマージ済み。DB 一括整形を外し、再実行で差分0を確認した。 |

> **`develop` 所有ファイルの課題（A7 / A9 / A11）は本ブランチで直さないこと。**
> 逆マージ禁止のため、本ブランチで触ると永久分岐します（A8 は加えて創作判断が要る）。

#### A14. PR #112 の確認と修正（2026-12-06）

- main の分離作業ツリー `.cache/pr-112` で `addon-ai-tag` の `5db76b2a` と [PR #112](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/pull/112) の修正前 `c51445bc` を照合。NumberTales の 3 DB は JSON 値が同じで、AIHints 保持 DB すべてへの Prettier 実行が差分の原因だった。ワークフローからこのステップを削除した。
- NNE・SSW のハッシュは `AnotherRegions_DBLink` から `GenderType` を補ったレコードで再計算すると一致した。データ差分は `db_PrimaryStabilities.json` の 2 件のハッシュと再同期日のみ。`docs/ai-hints-usage.md` §9.10 と `CHANGELOG.md` を更新した。
- `Images_Appearance` の更新 0 件。AIHints を持つ 7 DB に 2 回続けて再同期を実行し、2 周目は全 DB が書き込みなし。最終差分のデータでも同じ結果を確認した。SemiPrimary 222 の構造ソース欠損はベースから出ているスキップ警告で、今回の差分はない。
- PR #112 は `766497dd` でマージ済み。全体テストへの依存は T-09 で継続。

### A1. 自然言語説明の未入力（初回調査）

`buildAihintsFromAppearanceDetail()` が毎回 `null` へ潰しており、実データでも全件 `null`。
`VisionResult` typedef に対応フィールドが無いため視覚解析ワークフローの対象外でもある。
`forms.*.natural_language_description` も 91/92 件で `null` を含む。
**別タスクとして扱う**（palette と同様に「据え置き + 別経路で埋める」設計が要る）。

### A2. `TODO: marking placement` が 4 件あったときの記録

Num **29 / 58 / 85 / 92**。`common.immutable_traits` の number marking 行が抽出できず TODO が残っている。
`AppearanceDetail` の `#Element_NumberMark` エントリの有無・記述を確認して埋める必要がある。

### A3. AIHints・配色の不足（初回調査）

- `AIHints` なし: 13 件（対象外とするか、scaffold するかの方針判断が要る）
- `palette_priority` が `null`: 1 件（`10-alt`。`ColorPalette` を持たないため導出不可）

> **2026-07-25 の再実測**: 状況は変わらず（AIHints 92 件 / `palette_priority` 確定 **91 件** / `_meta` 92 件）。
> `--apply-colorpalette` の dry-run は `No changes to write.`＝**適用済みかつ冪等**であることを確認した。
> `10-alt` は `palette-no-colorpalette` として正しくスキップされており、**導出漏れではない**。
>
> あわせて他 DB を実測: `SemiPrimary` / `SelfSecondary` / `Secondary` はいずれも **AIHints 0 件**（seed 待ち）だが、
> **`ColorPalette` は投入済み**（8 / 7 / 11 件）。**seed 時に `--apply-colorpalette` を続けて実行すれば
> 同じ経路で palette も埋まる**ため、`2026-07-17_progress_aihints-scope-semiprimary-selfsecondary.md` の
> seed 手順にこの一手を含めること。
>
> **2026-07-29 の再実測（取り込みマージ直後）**: AIHints **92 件** / `_meta` **92 件** /
> `palette_priority` 確定 **91 件** / `null` **1 件**（`10-alt`）で **前回から不変**。
> `--resync-structural` と `--apply-colorpalette` の dry-run はいずれも **`No changes to write.`**。
> 今回のマージは `dict_Faction.json` の構造（`Belonging` → `Faction` 一本化）を含むが、
> `STRUCTURAL_SOURCE_FIELDS`（`Num` / `GenderType` / `ConceptAge` / `Height_cm` / `TailsUnit` /
> `AppearanceDetail` / `ColorPalette`）に `Belonging` は入っていないため **AIHints への波及はゼロ**。

### A4. ✅ CI の自動 PR 作成が未実証（優先度: 低・監視のみ）— **2026-07-25 に実証・クローズ**

`.github/workflows/aihints-structural-resync.yml` は push で起動・成功するが、構造ソース無変更のため
**no-op で停止した状態しか確認できていない**。PR 作成そのものは、構造ソースが変わる次回 push で初めて実証される。
`workflow_dispatch`（手動実行）はワークフローがデフォルトブランチに無いため利用できない。

> **クローズ（2026-07-25 実証 / 2026-07-29 に台帳へ反映）**: 本番 Actions で
> **PR #14「AIHints: 構造的再同期（自動生成）」が自動作成 → マージ（`6bf1e50`）→ 以降 no-op** まで確認済み。
> PR 作成経路は実証されたため本項はクローズする。残る監視観点は **T-09**（このワークフローが
> リポジトリ全体の `npm test` に依存し、無関係な赤で静かに止まる）へ一本化。

### A5. `--suggest --force` の運用（優先度: 低・運用ルール）

`--force` は人の手仕上げが残るレコードをブロックするようになったが、`--force-destructive` を付ければ
依然として全面上書きできる。**構造だけ最新化したい場合は必ず `--resync-structural` を使う**運用とする
（`docs/ai-hints-usage.md` §9.9 / §9.10 に明記済み）。

### A6. `migrate-aihints.mjs` の per-record `_Secondaries` opt-out 判定（優先度: 中）

2026-07-17 に DB レベルの `AI_Optout: true` を D1 投入前に遮断する処理を追加した。現行では AIHints を持つ SelfSecondary にもカテゴリ別設定がある。配信側の AI 許可表はカテゴリを判定し、D1 投入時の `_Secondaries` 照合が残っている。実装時は `tools/patch-aihints.mjs` の `findSecondaryDef()` と同じ3軸の条件（A7）を確認する。
→ 詳細: [`2026-07-17_progress_aihints-scope-semiprimary-selfsecondary.md`](./2026-07-17_progress_aihints-scope-semiprimary-selfsecondary.md)

### A7. `_Secondaries` マッチャの三重化（優先度: 低・保守負債）

2026-07-17 時点で同一ロジックが 3 箇所に存在する。**正は `lib/sw-common.js`。仕様変更時は手動同期すること。**

| 実装 | 返り値 | 備考 |
| --- | --- | --- |
| `lib/sw-common.js`（**正**） | 定義そのもの | Service Worker classic script |
| `pkg/nodejs/index.mjs:335` | `_Commons` のみ | `applyCommonsToRecords` 内のクロージャ・未 export |
| `tools/patch-aihints.mjs` `findSecondaryDef()` | 定義そのもの | 2026-07-17 追加。`AI_Optout` と `_Commons` を 1 回の解決から取るため |

`pkg/nodejs` 版が `_Commons` だけを返して `AI_Optout` を捨てている点が既に乖離している。
`pkg/nodejs/index.mjs` は `develop` 所有ファイルのため、統合するなら `develop` 側で行う必要がある
（`addon-ai-tag` で触ると逆マージ禁止により永久分岐する）。

### A8. `CLASS_NAMES_EN` と Class 辞書のレジスタ乖離（優先度: 低）

2026-07-17 に Class 辞書への fallback を入れたが、ハードコード（AI プロンプト用タグ `'uni-digits class'`）と
辞書（固有名詞の表示名 `"Uni-Digits"`）はレジスタが異なり、29 件中 28 件で値が違う。
fallback で入る辞書値は AI タグとしては行儀が悪い。中期的には**辞書側へ AI タグ用フィールド
（例 `Class_AITag`）を足してハードコードを退役**させるのが筋だが、スキーマ変更 + User の創作判断が要るため別議論。

### A9. `tools/extract-enum-lists-to-dictionaries.mjs` のシェバン残存（優先度: 低・`develop` 側課題）

2026-07-22 のマージ棚卸しで、`.completed/2026-07-18_progress_roleplay-shebang-fix.md` から引き継いだ項目。

`tools/build-roleplay-prompts.mjs` のシェバンは vitest 4.1.0 で suite ごと `SyntaxError` にする実害があり
除去済みだが、**`tools/extract-enum-lists-to-dictionaries.mjs` にはシェバンが残っている**（2026-07-22 実測）。
現状テストから import されていないため無害だが、将来テストが import すると同じ事故が起きる。

`tools/` は `develop` 所有のため、**本ブランチで触ると逆マージ禁止により永久分岐する**（A7 と同じ理由）。
`develop` 側で対応すること。

### A10. ✅ `develop` 側の統合母艦 T-02 が「未実装」と誤記されている（優先度: 中・`develop` 側課題）— **2026-07-29 にクローズ**

> **クローズ（2026-07-29 の取り込みマージで確認）**: 下記「対処」の 1・2 とも `develop` 側で完了済み。
> さらに 2026-07-29 の `develop` 棚卸しで **T-02 のエントリ自体が完了として畳まれ**、根拠となっていた
> 2 ログ（`aihints-palette-deadlock` / `aihints-structural-resync-proposal`）も `develop` 側で `.completed/` へ
> 退避された（本ブランチでは 2026-07-14 に先行退避済みだったため、**これで両ブランチの状態が揃った**）。
> 母艦の「運用ルール」にも「AIHints の状態は `develop` 側のログだけで判断しない」旨が明文化されている。

<details><summary>当時の記録（2026-07-25 発見時）</summary>

2026-07-25 のマージ棚卸しで発見。`develop` で新設された統合母艦
`2026-07-25_remaining-task.md` の **T-02（AIHints への配色導出）** に、次の誤った記載がある。

> ❌ **`ColorPalette` → `palette_priority` の導出モードが無い**
> 現状は本体 DB に色があるのに AIHints からは見えず、**92/92 件 `null` のまま**

**実際は実装・適用ともに完了済み**（`--apply-colorpalette` / `applyColorPaletteToAihints()` /
`palette_priority` 確定 **91 件** / dry-run で差分ゼロ）。

**原因**: `develop` 側の 2 ログ（`aihints-palette-deadlock` / `colorpalette-schema`）が 2026-07-13 時点の記述のままで、
その後の本ブランチでの実装が `develop` からは見えないため。**`develop` 側のログだけを読むと構造的にこの誤解が起きる。**

**対処（`develop` 側で行うこと）**:

1. 母艦 `2026-07-25_remaining-task.md` の T-02 を「✅ 完了」へ訂正する
2. `2026-07-13_progress_aihints-palette-deadlock.md` / `2026-07-13_progress_colorpalette-schema.md` へ
   「本ブランチ（`addon-ai-tag`）では適用済み・確定 91 件」の注記を入れる

母艦は `develop` と共通のファイルのため、**本ブランチで書き換えるとマージのたびに衝突する**。
本項は「`develop` 側でやるべきこと」の申し送りとして台帳に置く（A7 / A9 と同じ扱い）。

</details>

### A11. `tests/cloudflare-search-errors.test.js` の API プレフィックス分岐（優先度: 中・`develop` 側課題）

2026-07-29 の取り込みマージで発見。`develop` で新設された同テストは
`/api/v1/:work/search?q=*` を**ハードコード**で叩くが、本ブランチの Worker は
`pathname.match(/^\/api\/ai(\/.*)?$/)` で **`/api/ai` しかルーティングしない**（`pkg/cloudflare/worker.js`）。
そのため `develop` では通るテストが、本ブランチでは **404 を返して必ず落ちる**（実測: 1 failed / 745）。

**これは T-09 の実例**（AIHints と無関係な赤が 1 件でも残ると、構造的再同期の自動 PR が静かに止まる）。

**本ブランチでの対処（2026-07-29 実施済み）**: テスト側で `/api/v1` → `/api/ai` の順に `/works` を叩き、
**404 以外を返したプレフィックスを採用**する `resolveApiPrefix()` を追加した。これで同一ファイルが
両ブランチで成立する（マージ後 `npm test` 54 ファイル / **745 件全緑**）。

**対処（`develop` 側で行うこと）**: `develop` の同ファイルにも**同じ prefix 検出版を入れる**。
入れないと、同名ファイルが両ブランチで別内容のまま分岐し続ける（A7 / A9 と同じ構造の負債）。
`develop` 側は現状 `/api/v1` 固定でも緑のままなので**急を要さないが、次に同ファイルを触るときは必ず揃える**こと。

## 影響範囲（編集ファイル）

- `_work_in_progress/README.md`（コンフリクト解消 + 索引・退避一覧・整理履歴の更新）
- `docs/ai-hints-usage.md`（§9.10 / §9.11 を追記、§9.9 の注意事項に追記）
- `_work_in_progress/2026-07-14_progress_addon-ai-tag-log-inventory.md`（本ファイル・新規）
- 退避した 4 件（`.completed/` へ移動、Git 管轄外。移動前に確認結果を追記）

## 検証

- `npm test`: 36 ファイル / 427 件 全成功
- コンフリクトマーカー残存: リポジトリ全体で 0 件
- 実データの確認結果は上記「2-4」のとおり

## 追記（2026-08-20）: 逆マージ事故ログの後日談（T-31）

- `develop` 側で保留として残していた「`addon-ai-tag` 側 2026-07-01 ログへの後日談追記」を実施するため、
  本ブランチで実体確認を行った。
- 結果として、対象とされていた
  `_work_in_progress/2026-07-01_progress_addon-ai-tag-merge-conflict-and-log-cleanup.md` は
  `origin/addon-ai-tag` に存在しないことを確認した。
- そのため、後日談の追記先は本ログ（`2026-07-14_progress_addon-ai-tag-log-inventory.md`）を正として統合し、
  逆マージ事故ログ（`2026-07-02_progress_addon-ai-tag-reverse-merge-incident.md`）および
  母艦台帳（`2026-07-25_remaining-task.md`）へ状態を同期した。

### 補足

- 本追記により T-31 の「addon-ai-tag 側での後日談追記」は完了扱いとする。
- 以後、逆マージ事故関連の参照先は `2026-07-02`（事故経緯）と本ログ `2026-07-14`（addon 側棚卸し）を正とする。

## 未完了タスク

- **なし**（棚卸し作業自体は完了）。AIHints の残課題は上記「AIHints 残課題台帳」を参照。

## 参考

- [`2026-07-14_progress_wip-tidy.md`](./2026-07-14_progress_wip-tidy.md)（`develop` 側の同日棚卸し）
- `.completed/2026-07-03_progress_addon-ai-tag-log-inventory.md`（前回の addon-ai-tag ログ棚卸し）
- `docs/ai-hints-usage.md` §9.10 / §9.11（本棚卸しで追記）
- `CLAUDE.md` / `AGENTS.md`（ブランチ運用方針: `develop` → `addon-ai-tag` の一方向マージのみ）
