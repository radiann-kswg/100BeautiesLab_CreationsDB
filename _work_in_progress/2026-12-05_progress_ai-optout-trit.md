# 2026-12-05 AI_Optout の三値化（null＝非推奨を DB・カテゴリへ広げる）計画

> 状態: **計画のみ（実装前・User 確認待ち）**。作業場所は `main`（DB 更新と addon-ai-tag マージの担当環境）。
> User の未コミット入力（10 ファイル。下記「データ」）は User のもので、この計画の作業では触らない・ステージしない。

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

## User 確認事項

1. 運命線探偵（Primary・PrimaryDealer で計 12 件）と UL Primary を AI 向けに開いてよいか。
2. NT `corefolder_VRMPath`（完成版 VRM）: 理由は「生成モデルに入れると過学習の傾向が見えたので予防的に null」。AI 生成物ではないので `isAIGeneration` は付けない案。ベースメッシュを Tripo Studio で作った VRM を AI 生成物として表示したい場合は、別途 User が指定する。
3. CreationsAI の出力に足す非推奨の印の名前・場所（案: `ai_training.discouraged`）。

## 未完了タスク
- 上記すべて（計画段階）。
