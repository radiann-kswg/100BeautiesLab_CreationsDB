# 2026-12-05 AI_Optout の三値化（null＝非推奨を DB・カテゴリへ広げる）計画

> 状態: **develop 側の実装・コミット済み（`d5df93ad`・`54226c76`）・未 push**（2026-12-05）。作業場所は `main` の `develop`。
> User 決定（2026-12-05）: 案 A で進める。運命線探偵・UL Primary は `AI_Optout: null`（非推奨）前提で開く（学習を避けたい画像フィールドは `AI_Optout: true` 済み）。
> 分担（User 指示）: このスレッドは develop 側。addon-ai-tag と CreationsAI への反映・進捗ログの棚卸は sub1 環境の別スレッドで行う。

## 目的

`AI_Optout` を作品・DB・カテゴリ・レコード・フィールドの全層で三値として扱う。

| 値 | 意味 |
| --- | --- |
| `true` | 除外。AI 学習・生成・参照に使わない |
| `null` | 非推奨。利用はできるが、公式デザイン参照の自動選定（代表参照）から外す |
| `false` / 省略 | 通常 |

層の合成は Strong Kleene の `or`（`@radiann-kswg/trit-logic` と同じ真理値表）。どれか 1 つでも `true` なら除外。`true` が無く `null` が 1 つでもあれば非推奨。すべて `false` なら通常。
`Works_Hidden` / `DB_Hidden` / `isPrivate` の `true` は `true`（除外）として同じ合成に入る。
レコード単位の `AI_Optout` は今までどおり boolean のみ（null は検証で弾く）。

## 現状の解釈（2026-12-05 調査）

DB・カテゴリの `AI_Optout: null` の読み方がツールごとに違う。

| 場所 | DB・カテゴリの null | 備考 |
| --- | --- | --- |
| CreationsDB `tools/patch-appearance-detail.mjs` `deniedByParent` | 除外 | `!== false` を拒否 |
| addon `pkg/cloudflare/scripts/build-ai-image-policy.mjs`（Worker の AI 許可表） | 除外 | `flags.every(undefined or false)`。フィールドの null は `discouraged` へ集計済み |
| addon `migrate-aihints.mjs` / `tools/patch-aihints.mjs` のガード | 許可 | `=== true` のみ拒否（AIHints は D1 に入るが、Worker の許可表で落ちる） |
| CreationsAI `getAITrainingPolicy` / `buildSecondaryOptoutMap`（テキスト） | 許可 | `=== true` のみ拒否 |
| CreationsAI `getImageRecordPolicy`（画像の事前検証） | **例外で停止** | `AI_Optout は boolean が必要です`。毎朝 6:00 JST の再ビルドが失敗する |
| CreationsAI 代表参照（`buildPreferredReferenceImages`） | — | フィールドの null・`isAIGeneration`・`isWIP` を見ていない |
| docs（third-party-policy / api-sw-spec / schema-meta-processing） | 未定義 | DB 単位は `true` だけ定義 |

CreationsAI の `sync-dataset.yml` は毎朝 `git submodule update --remote` で addon-ai-tag の最新を取り込む。**CreationsAI の修正が入る前に null が addon-ai-tag へ届くと、毎朝のビルドが止まる。**

## 影響範囲（案 A を実装した場合）

User の入力で `true` → `null` にした DB は、除外から「非推奨・利用可」へ変わる。Progress の `AI_Unready`（addon 側の定義）でまだ止まるものを除いた、新たに AI 向けに出るレコード数は次のとおり。

| DB | 公開レコード | 新たに利用可（AI_Unready でないもの） |
| --- | --- | --- |
| FLInvestigator78 / Primary | 34 | 10（released 8・released(beta) 2） |
| FLInvestigator78 / PrimaryDealer | 12 | 2（unreleased） |
| FLInvestigator78 / MinorArcana | 0 | 0 |
| FLInvestigator78 / MinorsDealer | 20 | 0（すべて notProceeded） |
| FLInvestigator78 / UnprocessedDealer | — | 0（`DB_Hidden: true`） |
| UnauthedLogica / Primary | 98 | 0（notProceeded 97・nowCreating 1）。Progress が進むと開く |
| NumberTales / UnprocessedSecondary | — | 0（`DB_Hidden: true`） |

`false` → `null` にした DB（SinisterChangingGirls の SemiPrimary・Regioministrators、UnauthedLogica の PrimaryMobs）は、利用可のまま「非推奨」が付く（代表参照に選ばれなくなる）。

上のレコードのテキスト（AIHints を含む）と、`AI_Optout: true` でない画像フィールドの画像が、CreationsAI のデータセットと Worker の AI 向け API に載る。**実装前に、運命線探偵（12 件）と UL Primary（現時点 0 件・Progress 次第）を開いてよいか User に再確認する。**

## 実装手順（順序が重要）

### 1. CreationsAI（master へ PR・先に入れる）
- `scripts/lib/policy.js`: `getImageRecordPolicy` の型検証を「作品・DB・カテゴリは boolean か null、レコードは boolean」に緩める。`getAITrainingPolicy` / `getCharacterAIPolicy` は `=== true` で除外のまま（null は許可側）。DB・カテゴリ・フィールドのどれかが null なら、出力に非推奨の印（例: `ai_training.discouraged: true`）を付ける。
- `buildPreferredReferenceImages`: 非推奨（null・`isAIGeneration`・`isWIP`）の画像を代表参照に選ばない。判定は上流 `resolveAssetAIOptout` の戻り値 `null` を使う（既存の export。新しい依存は足さない）。
- テスト: null の DB・カテゴリでビルドが止まらないこと、非推奨が代表参照に選ばれないこと、`true` の除外が変わらないこと。
- AGENTS.md の「UnauthedLogica は Works_Hidden」の古い記述を直す。
- null がまだ届いていない状態でも挙動が変わらない（後方互換）ので、先に入れて安全。

### 2. CreationsDB develop（作業ブランチ → develop へ PR。データもこの PR）
- `pkg/ai-image-policy.mjs`: 判定の本体はそのまま。trit-logic は devDependency なので pkg から import しない（CreationsAI はサブモジュールから直接 import するため、裸の指定子は解決できない）。
- `tests/ai-image-policy.test.js`: `resolveAssetAIOptout` の全組み合わせが trit-logic の `or` を重ねた結果と一致することを、trit-logic を基準にして確認するテストを足す。
- `tools/patch-appearance-detail.mjs` `deniedByParent`: `AI_Optout` は `=== true` だけを不許可にする（null＝非推奨は観察に使える）。`Works_Hidden` / `DB_Hidden` / `isPrivate` の扱いは変えない。
- docs: `third-party-policy.md`（DB・カテゴリの null の定義）、`schema-meta-processing.md`（三値と合成規則）、`api-sw-spec.md` §5.x。AGENTS.md の「DB 単位の AI 除外」を更新して `npm run agents:build`。CHANGELOG（下流へ波及する仕様変更として理由と影響を書く）。
- データ: User の入力 10 ファイル（User に確認してからこの PR に入れる）。
- 任意: `$MetaType.$Def_DatabaseCatalog` に `AI_Optout`（`#Boolean|#Null`）を宣言する。現状は未宣言でも表示・テストに影響しないため、必要なら。

### 3. addon-ai-tag（develop をマージ）
- `pkg/cloudflare/scripts/build-ai-image-policy.mjs`: DB・カテゴリの `AI_Optout` は `true` だけを拒否、null はレコードの画像を `discouraged` へ入れる。
- `migrate-aihints.mjs` / `patch-aihints.mjs` のガードは `=== true` のままでよい（案 A の定義と一致）。
- Worker の再デプロイと R2/D1 同期は User の承認後（外部サービスへの書き込み）。

## User 確認事項（回答済み）

1. 運命線探偵・UL Primary を開く → **開く**（null＝非推奨前提）。
2. NT `corefolder_VRMPath` → `isAIGeneration` を付けず、予防の `AI_Optout: null` だけ。AI 生成の VRM は既存の `corefolderWip_VRMPath`（`isAIGeneration: true` / `isWIP: true`）と、ファイル単位の `VRMs_AIGeneration`（宣言済み・使用レコードなし）で分けて扱う。
3. CreationsAI の非推奨の印 → 下書きでは `ai_training.discouraged: true`（未確定。sub1 側で最終判断）。

## develop 側で実施したこと（2026-12-05・`main`）

- データ: User がコミット済み（`d5df93ad` 「AIオプトアウト設定整備」。この計画ファイルも同梱）。
- `tools/patch-appearance-detail.mjs`: 作品・DB・カテゴリの `AI_Optout: null` を不許可にしない。レコードの null は従来どおり停止。
- `pkg/ai-image-policy.mjs`: 判定は変えず、`resolveAssetAIOptout` の注釈に三値と合成規則を追記。trit-logic は import しない。
- テスト: `tests/ai-image-policy.test.js` に「trit-logic の or 畳み込みと全 96 通りで一致」「作品・DB・カテゴリの `AI_Optout` が三値のどれか」、`tests/patch-appearance-detail.test.js` に null の扱いを追加。
- docs / AGENTS.md（`npm run agents:build` 済み）/ CHANGELOG（下流への申し送りを記載）。
- `npm test`: 92 files / 1713 tests 成功。
- User がコミット済み（`54226c76`）。develop への push は User が行う。

## sub1（addon-ai-tag・CreationsAI 担当）への申し送り

**流す順番を守ること。** CreationsAI の `sync-dataset.yml` は毎朝 6:00 JST に addon-ai-tag の最新を自動で取り込む。CreationsAI の修正より先に null を含む develop を addon-ai-tag へマージすると、画像の事前検証（`getImageRecordPolicy` の「AI_Optout は boolean が必要です」）で毎朝のビルドが止まる。

1. **CreationsAI を先に**（master へ PR）。→ **2026-12-05 仕上げ済み・draft PR [#12](https://github.com/radiann-kswg/100BeautiesLab_CreationsAI/pull/12)**（`claude/project-thread-8n90to` の `6f99058`）。User が develop / addon-ai-tag を先に push したため、毎朝の再生成は PR マージまで止まる（run 47490166084）。
   - テスト 48/48 成功。最新 addon-ai-tag（`eda85858`）でビルド・検証が成功：キャラ 1516、許可 202（190 → +12。FLInvestigator78 Primary 10・PrimaryDealer 2）、非推奨 16（その 12 件＋SCG Regioministrators 4）。UL Primary は Progress で 0 件のまま。
   - 追加で直したもの: `map.get() ?? false` が null を false に潰していた箇所、作品単位の `AI_Optout` がテキスト側の判定に入っていなかった箇所。
   - Codex レビューの P2 を 3 件修正（`a041c2c`・`2e4360c`・`e96d14b`）: カテゴリの null は 3 軸マッチャの選択結果だけで決める（タイトル単独マップは master と同じく true だけ）／Images 以外（部位図・TailsUnit・DB_Image）で宣言した持ち主画像にも非推奨を登録する。最終コミットで Claude・Codex とも指摘なし、CI 成功。最新 addon-ai-tag（`5db76b2a`）でビルド・検証が成功し、現行データの出力は変わらない。マージは User。
   - Worker の許可表には Progress（AI_Unready）判定が無い。Progress だけで CreationsAI が除外しているレコードは 356 件（うち今回 null で開いた FLI78 54・UL Primary 98、以前からの差が NT SelfSecondary 119・SemiPrimary 48 など 204）。User 決定（2026-12-05 15:51 JST、develop スレッド。sub1 での「現状のまま」を更新）: **Worker にも Progress 判定を足す**。実装は sub1。CreationsAI（`scripts/lib/policy.js`）にそろえる点:
     - 場所: `pkg/cloudflare/scripts/build-ai-image-policy.mjs` の `flags` / `allowed` 判定（182 行付近）。
     - 値: `data/db_meta.json` の `General.$VarsDef.$EnumDef_Progress[*].AI_Unready`。未宣言なら `isForSecondary === true` で代替し、どちらにも当たらないエントリがあれば許可にせずビルドを止める。
     - `_Commons` / `_Secondaries._Commons` 適用後のレコードの Progress で判定する。Progress を持たないレコードには適用しない。
     - 共有画像（Issue #5）: `_DBCrossLinkPath` で参照する側が Progress だけで止まっているときは、持ち主レコードの画像を拒否しない。共有画像の拒否に数えるのは権利軸（`Works_Hidden` / `DB_Hidden` / `AI_Optout` / `isPrivate` / カテゴリ別 `AI_Optout` / `Images_AIOptout`）だけ。
     - 見込み: CreationsAI が Progress だけで外している約 356 件が Worker の許可から外れる。Worker 再デプロイと R2/D1 同期は User 承認後。
   - 以下は着手前のメモ。
   - 済: `scripts/lib/policy.js`（作品・DB・カテゴリの null を許可＋`discouraged: true`、カテゴリは Kleene or で合成、レコードは boolean のまま）、`scripts/build-dataset.js`（`resolveAssetAIOptout` で非推奨の実画像を集め、`isDiscouraged()` で `preferred_reference_images` から外す）。
   - 残: `buildDerivedAiHints`（build-dataset.js 581 行付近）にも非推奨を除いた images を渡す／`validate-dataset.js` に「代表参照へ非推奨画像が入っていない」検査／`scripts/lib/policy.test.js` と `image-policy.test.js`（DB null の fixture）／`aiTrainingPolicySummary`（policy.json の説明文）／AGENTS.md の「`AI_Optout` は宣言時 boolean 必須」と「UnauthedLogica は Works_Hidden」（現データでは Works_Hidden なし）の記述更新。
2. **addon-ai-tag**（develop をマージ）
   - `pkg/cloudflare/scripts/build-ai-image-policy.mjs`: 現在は `flags.every(flag => flag === undefined || flag === false)` で DB・カテゴリの null を拒否している。`AI_Optout` の null は許可にして、そのレコードの画像を `discouraged` へ入れる（`Works_Hidden` / `DB_Hidden` / `isPrivate` は従来どおり）。
   - `migrate-aihints.mjs` / `tools/patch-aihints.mjs` のガードは `=== true` のままで案 A と一致。
   - Worker 再デプロイ・R2/D1 同期は User の承認後。
3. 運命線探偵 78 の `#DB_UnprocessedDealer`・NT の `#DB_UnprocessedSecondary` は `DB_Hidden: true` のため、null でも除外のまま。

## 未完了タスク
- develop の push（User）と、この進捗ログ追記分のコミット。
- 上記「sub1 への申し送り」の 1〜2。
