# AIHints 仕様メモ（addon-ai-tag ブランチ）

> `AIHints` フィールドのデータ構造、D1 テーブル仕様、Worker エンドポイント、
> および移行スクリプトの設計をまとめた技術メモです。

---

## 1. AIHints フィールドの構造

キャラクターレコード（`data/Works_*/DataBases/db_*.json`）の `AIHints` フィールドは以下の二層構造を持つ。

```json
{
  "AIHints": {
    "common": {
      "base_prompt": "...",
      "negative_prompt": "..."
    },
    "forms": {
      "corefolder": {
        "form_tags": ["..."],
        "outfit_features": ["..."],
        "ai_tags": ["..."],
        "prompt_export": "...",
        "negative_prompt_export": "..."
      },
      "humanoid": {
        "form_tags": ["..."],
        "outfit_features": ["..."],
        "ai_tags": ["..."],
        "prompt_export": "...",
        "negative_prompt_export": "..."
      }
    }
  }
}
```

| キー | 型 | 説明 |
|-----|-----|------|
| `common` | object | 全形態共通のプロンプト・タグ |
| `forms` | object | 形態ごとのプロンプト定義。キーが形態名（例: `corefolder`, `humanoid`） |
| `forms.*.form_tags` | string[] | 形態を区別するタグ群 |
| `forms.*.outfit_features` | string[] | 衣装・外見の特徴 |
| `forms.*.ai_tags` | string[] | 画像生成 AI へのプロンプトタグ |
| `forms.*.prompt_export` | string | 生成 AI へ渡すプロンプト文字列（展開済み） |
| `forms.*.negative_prompt_export` | string | ネガティブプロンプト文字列 |

> **形態キーと索引キーは作品ごとに違います**（2026-11-19）。
>
> | 作品 | `forms` のキー | `idx_key`（`idx_value` の例） |
> |------|----------------|-------------------------------|
> | ナンバーテールズ | `corefolder` / `humanoid` | `Num`（`57`） |
> | 獣爾騎兵 | `normal` / `beasted` | `BeastType`（`Beast:Mouse`） |
> | 豹変系女子 | `beforeChange` / `afterChanged` | `Drc`（`E`） |
>
> 形態キーの正は各作品の `db_type.json` の `$VersDef.$Def_AIHintsForms`、索引キーの正は `$IndexDef` です
> （`docs/ai-hints-usage.md` §2.1 / §9.12）。`aihints.forms` カラムと `?form=<form>` はこのキーをそのまま使います。
>
> ネスト型 `$IndexDef`（獣爾騎兵の `BeastType`、アンオースドロジカの `Logic` など）は、D1 `records` と同じく
> `idx_key` をルート名、`idx_value` を `$slot` を除く子を宣言順に並べた複合トークン（`LogicSeries:74x,Num:181`）にします
> （2026-12-04。`pkg/cloudflare/scripts/migrate-common.mjs` の `buildIdxValue()`。値の `,` / `:` / `%` は `%2C` / `%3A` / `%25`）。
> 子 1 つの値では同じ分類の行が重複するためです。フラット型（`Num` / `Drc`）は値そのままです。

---

## 2. D1 aihints テーブル

### スキーマ

```sql
CREATE TABLE IF NOT EXISTS aihints (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  work_key    TEXT    NOT NULL,               -- 例: #Works_NumberTales
  db_name     TEXT    NOT NULL,               -- 例: Primary
  idx_key     TEXT    NOT NULL DEFAULT 'Num', -- インデックスキー
  idx_value   TEXT    NOT NULL,               -- インデックス値 (例: 1, 15)
  forms       TEXT,                           -- 利用可能な形態名のカンマ区切り
  common_json TEXT,                           -- AIHints.common の JSON
  forms_json  TEXT,                           -- AIHints.forms  の JSON
  data_json   TEXT    NOT NULL                -- AIHints オブジェクト全体の JSON
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_aihints_lookup
  ON aihints (work_key, db_name, idx_key, idx_value);

CREATE INDEX IF NOT EXISTS idx_aihints_list
  ON aihints (work_key, db_name);
```

スキーマファイル: `pkg/cloudflare/schema/d1-aihints.sql`

### カラム設計の意図

| カラム | 設計意図 |
|-------|---------|
| `forms` | カンマ区切り文字列。利用可能な形態を D1 クエリ結果だけで把握できるようにする |
| `common_json` | `forms_json` と分離することで、`common` のみを軽量取得できる |
| `forms_json` | 形態ごとの詳細データを一括取得できる |
| `data_json` | `AIHints` 全体。Cloud Run 等が完全なデータを一発で取得できるようにする |
| UNIQUE INDEX | `INSERT OR REPLACE` によるupsert を有効にするために必須 |

---

## 3. Worker エンドポイント

`pkg/cloudflare/worker.js` に実装済み（addon-ai-tag ブランチ）。

ベース URL: `https://database.numbertales-radiann.net/api/ai/`

> **addon-ai-tag ブランチのルーティングについて**:
> `develop` ブランチの公開 Worker は `/api/v1/*`（閲覧者向け）。
> `addon-ai-tag` の AI Worker は `/api/ai/*`（サークル関係者向け）。
> AIHints エンドポイント（`/aihints`）は Bearer トークン認証が必要。

### 3-0. 認証

AIHints エンドポイントへのリクエストには `Authorization` ヘッダーが必要。

```
Authorization: Bearer <AI_ACCESS_TOKEN>
```

| 認証結果 | レスポンス |
|---------|----------|
| トークン一致 | 200（通常レスポンス） |
| トークン不一致・ヘッダーなし | 401 `{"error":"Unauthorized","status":401}` |
| `AI_ACCESS_TOKEN` 未設定（ローカル開発） | 認証バイパス（全リクエスト通過） |

トークンは Cloudflare Secret で管理: `npx wrangler secret put AI_ACCESS_TOKEN`

### 3-1. AIHints 一覧取得

```
GET /api/ai/:work/:db/aihints
```

| パラメータ | 説明 |
|----------|------|
| `:work` | 作品キー（大文字小文字不問, 例: `works_numbertales`） |
| `:db` | DB 名（例: `primary`） |

レスポンス例:

```json
[
  {
    "work_key": "#Works_NumberTales",
    "db_name": "Primary",
    "idx_key": "Num",
    "idx_value": "1",
    "forms": "corefolder,humanoid",
    "common_json": "{...}",
    "forms_json": "{...}",
    "data_json": "{...}"
  }
]
```

### 3-2. 1 件取得

```
GET /api/ai/:work/:db/aihints/:idx
```

| パラメータ | 説明 |
|----------|------|
| `:idx` | インデックス値（例: `1`, `15`）。ネスト型の DB は複合トークン（例: `LogicSeries:74x,Num:181`） |
| `?form=<form>` | 任意。指定した形態の `forms_json` のみを `form_data` キーで付加して返す |

`:idx` は `idx_value` の完全一致で引きます。当たらず `:idx` が複合トークンとして読め、DB がネスト型
（R2 の `$IndexDef` に子がある、または読めない）のときは、指定した子がすべて一致する行を探します
（`Num:181` だけでも 1 件に決まれば返す）。複数一致は 409（子を足して絞る）、0 件は 404 です。
フラット型の DB は値に `:` を含んでも完全一致だけで引きます。records の単件取得（`docs/api-sw-spec.md`）と同じ規則です。

レスポンス例（`?form=humanoid`）:

```json
{
  "work_key": "#Works_NumberTales",
  "db_name": "Primary",
  "idx_key": "Num",
  "idx_value": "1",
  "forms": "corefolder,humanoid",
  "common_json": "{...}",
  "forms_json": "{...}",
  "data_json": "{...}",
  "form_data": {
    "form_tags": ["..."],
    "ai_tags": ["..."],
    "prompt_export": "..."
  }
}
```

`?form` が指定されていない場合は `form_data` キーなしで返す。
指定した形態が存在しない場合も `form_data` キーなし（エラーにしない）。

---

## 4. 移行スクリプト（migrate-aihints.mjs）

`pkg/cloudflare/scripts/migrate-aihints.mjs`

### コマンドオプション

| オプション | 説明 |
|----------|------|
| `--repo-root <path>` | リポジトリルート（省略時は自動解決） |
| `--dry-run` | 実際の投入はせず処理内容だけ表示 |
| `--clean` | 投入前に `DELETE FROM aihints` を実行（全件再投入。CI / 再投入推奨） |
| `--db-id <name>` | D1 データベース**名**（省略時: `creationsdb-d1`。UUID ではない） |

### 動作仕様

1. `data/db_meta.json` → `CreationWorks` から作品一覧を取得
2. 各作品の `DataBases/db_meta.json` → DB 一覧を取得（`DB_Hidden=true` / `AI_Optout=true` をスキップ）
3. `db_type.json` → `$IndexDef` からインデックスキーを解決
4. `db_*.json` を読み込み、`AIHints` フィールドを持つレコードのみ抽出
5. 10件ずつ SQL ファイルに書き出し、`wrangler d1 execute --remote --yes` で投入
   - 1レコード1 INSERT 文方式（D1 の 100KB/statement 制限を回避）
   - `INSERT OR REPLACE` + UNIQUE INDEX によりupsert として動作

> **`AI_Optout` による抑止（多層防御）**
>
> 通常 `tools/patch-aihints.mjs` 側のガードが `AI_Optout: true` の DB への AIHints **書き込み**自体を拒否するため、該当レコードは存在しないはずです。本スクリプトの DB レベル判定は、手編集や `--force-ai-optout` で混入した場合に D1 → `/api/ai/*` へ素通りするのを防ぐための二重化です。
>
> **既知の未対応**: `_Secondaries` のカテゴリ単位 `AI_Optout` はレコード単位の 3 軸解決が必要で、本スクリプトは未対応です。仕様は `docs/api-sw-spec.md` §5.5 を参照。
>
> **2026-08-19: 対応の優先度が上がりました。** カテゴリ単位の opt-out を持つ DB が `#DB_Secondary` に加えて **`#DB_SelfSecondary`（「散狐アタストさん協賛」= `sec_SeriesTitle: "D-Vines"`。該当 2 件）** にも生まれています。`#DB_SelfSecondary` は AIHints の seed 予定 DB（`docs/ai-hints-usage.md` §9）であるため、**seed する前に本スクリプトのカテゴリ単位判定を実装してください**。書き込み側（`tools/patch-aihints.mjs`）は既に対応済み（該当レコードを `skipped-ai-optout`）なので現時点では D-Vines の AIHints が生成されず latent のままですが、`--force-ai-optout` や手編集で混入した瞬間に D1 → `/api/ai/*` へ素通りします。

> **本仕様書の守備範囲**
>
> 本書は AIHints の**転送経路**（JSON → R2/D1 → Worker）を扱います。AIHints を**どう作るか**（`AppearanceDetail` を正源とした再構築、`_meta.structuralEntries` / `structuralSourceHash` による provenance、`tools/patch-aihints.mjs` の各モード）は `docs/ai-hints-usage.md` を参照してください。

### バッチサイズの制約

D1 は 1 SQL 文あたり最大約 100KB の制限がある。AIHints の `data_json` は 1 レコードあたり最大
数十KB になり得るため、multi-VALUES INSERT は `SQLITE_TOOBIG` エラーになる。
スクリプトは 1 レコード 1 INSERT 文 × 10 件/ファイルで分割投入する（`D1_BATCH_SIZE = 10`）。

---

## 5. GitHub Actions での自動同期

`.github/workflows/cf-api-sync.yml` の `sync-r2-d1` ジョブが
`develop` OR `addon-ai-tag` への `data/**` 変更 push 時に以下を自動実行する:

1. **D1 スキーマ適用**（idempotent）
   - `d1-init.sql`（基本テーブル）
   - `d1-aihints.sql`（AIHints テーブル）
2. **R2 + D1 データ同期**（`migrate.mjs --clean`）
3. **AIHints D1 同期**（`migrate-aihints.mjs --clean`）

---

## 6. Cloud Run との連携（ADR-0002 / 将来予定）

画像生成バックエンド（Cloud Run: `numbertales-imagegen`）は `aihints` エンドポイントを参照して
`AIHints.forms.*.prompt_export` / `negative_prompt_export` を取得し、画像生成ジョブを実行する予定。

```
Cloud Run POST /generate
  → GET /api/ai/:work/:db/aihints/:idx?form=<form>
  → Stable Diffusion / SDXL へプロンプト送信
  → 生成画像を R2 / GCS へ保存
```

設計詳細: `_work_in_progress/2026-06-21_progress_cloudflare-api-adr2-gcloud.md`

---

## AI画像・衣装・レコードの権利判定（2026-11-20）

`/api/ai/` の records・検索・AIHints 応答は、`policy/ai-image-policy.json`（R2）で許可されたレコードと画像だけを返します。共有画像はどのレコードからの拒否でも全参照に優先し、`Images_AIOptout` の生値、typedef の `AI_Optout`、作品・DB・カテゴリ・レコードの拒否を合成します。旧相対パスと `_DBCrossLinkPath` も同じ物理画像へ解決します。cross-link だけで画像の許可は成立せず、参照先自身の直接宣言を必要とします。

衣装辞書の `AI_Optout: true` は `AppearanceDetail` の該当衣装と、その衣装を明示した AIHints の文へ適用します。自由文に拒否衣装の記述が混ざる場合は、その文全体を除きます。衣装辞書は `Dictionaries/db_meta.json` の `keyField` / `dictFile` 宣言から読み、サイトの表示用原JSONは変更しません。

AI 生成・進捗の印がある素材と `AI_Optout: null` の素材は、公式デザイン参照の自動選定で非推奨です。許可済みの画像は `Images` に残り、非推奨の実パスを記録した `discouragedPaths` と旧形式の `generatedPaths` を使って、AIHints の `reference_images` から外します。`tools/patch-aihints.mjs` の参照画像選定にも同じ判定を使います。

作品・DB・二次創作カテゴリの `AI_Optout` は三値です（`true` 除外 / `null` 非推奨 / `false`・未指定は通常）。`null` の層の下にあるレコードは許可表の `allowed` に入り、その画像は `discouragedPaths` に入ります（`pkg/cloudflare/scripts/build-ai-image-policy.mjs`）。`tools/patch-aihints.mjs` と `migrate-aihints.mjs` は `true` だけを拒否するので、AIHints の生成と D1 投入は通常どおり行い、配信時に Worker が `reference_images` から外します。`Works_Hidden` / `DB_Hidden` / `isPrivate` とレコードの `AI_Optout` は今までどおり `true` で除外します。

Progress が `$EnumDef_Progress` で `AI_Unready` と宣言された段階のレコードも `allowed` から外し、そのレコード自身の画像・VRM を許可しません（2026-12-05）。判定は CreationsAI の `buildProgressUnreadySet()` と同じで、`AI_Unready` の boolean、未宣言なら `isForSecondary === true` を使い、どちらでもない段階があれば許可表を作りません。`AI_Unready` は権利ではなく充填の軸なので、`_DBCrossLinkPath` や AIHints の `reference_images` で指した参照先の画像へは拒否を伝えず、参照先自身の判定に任せます。Progress の無いレコードは通常どおり許可します。

API は実ファイルと利用許諾を確認した `VRMs` の参照を `vrmReferences` で照合します。画像・VRM の AI 生成と進捗の印は、API の応答に残るアセットに絞って返します。許可表に追加項目がない場合は空の一覧として扱います。詳しい指定方法は [schema/meta 詳解](schema-meta-processing.md) を参照してください。

許可表の `records[<work>/<db>]` は `{ indexKey, subKeys, allowed, denied }` です（2026-12-04）。ネスト型 `$IndexDef` の DB は `indexKey` がルート名、`subKeys` が子の並びで、`allowed` / `denied` は D1 の `idx_value` と同じ複合トークンです。API はレコード本体から同じトークンを組み立てて照合し（`aiRecordIndex()`）、AIHints の行は `idx_value` で照合します。フラット型は `subKeys: null` で従来の値のままです。`subKeys` を持たない旧形式の表は `indexKey` のドット記法で照合し、形の壊れた `subKeys` を持つ表は不明な表として扱います。

AI除外レコードは一覧・検索へ出さず、単件は404です。メタ応答では除外画像一覧や画像の例を取り除きます。許可表が未生成・旧形式・更新途中の場合、衣装とレコードの権利も判定できないため records・検索・AIHints は503で閉じます。表は各リクエストでR2から直接読み、API応答も `Cache-Control: no-store` とします。通常のサイトと `develop` の `/api/v1/` は対象外です。

更新手順は次の3段階です。`.github/workflows/cf-api-sync.yml` は同じ順序で実行します。

```sh
node pkg/cloudflare/scripts/migrate.mjs --repo-root . --clean
node pkg/cloudflare/scripts/migrate-aihints.mjs --repo-root . --clean
node pkg/cloudflare/scripts/build-ai-image-policy.mjs --repo-root .
```

同期の開始時には許可表を無効化します。最後の公開処理は、同じlocal・ソースJSONの指紋・R2バケット・D1名で両同期が成功したマーカー（`.cache/migrate/ai-image-policy-sync.json`）がある場合だけ通ります。片側だけの同期・途中失敗・その後のJSON変更では公開できません。公開成功後はマーカーを消費するため、後日の単独AIHints同期から古い表を再利用できません。`--r2-only` / `--d1-only` は表を有効化しません。`--bucket` / `--db-id` を変える場合は3コマンドでそろえてください。

本番へ書かずに内容を検証するには `node pkg/cloudflare/scripts/build-ai-image-policy.mjs --repo-root . --dry-run` を使います。生成物・マーカーは `.cache/` のみへ保存します。

## 参考

| 対象 | 参照先 |
|------|--------|
| aihints テーブルスキーマ | `pkg/cloudflare/schema/d1-aihints.sql` |
| 移行スクリプト | `pkg/cloudflare/scripts/migrate-aihints.mjs` |
| Worker 実装 | `pkg/cloudflare/worker.js`（`getAihintsFromD1` / `getAihintFromD1`） |
| 基本 API 仕様 | `docs/api-sw-spec.md` §0 |
| デプロイ手順 | `docs/deploy-howto.md` §7 |
