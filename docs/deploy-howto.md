# デプロイ手順書 — Cloudflare Workers + R2 + D1

> ADR-0001 実装完了後の初回デプロイ〜疎通確認までの手順書です。
> 実行環境: ローカル PC（Windows / WSL2 いずれも可）
> 前提: `node` / `npm` / `wrangler` CLI が使える状態であること

---

## GitHub Actions による自動更新（`cf-api-sync.yml`）

`develop` / `addon-ai-tag` ブランチへの push 時に、変更パスに応じて自動実行される:

| 変更パス                                                                               | 実行されるジョブ                               |
| -------------------------------------------------------------------------------------- | ---------------------------------------------- |
| `data/**`                                                                              | R2/D1 データ同期（`--clean` 付きで全件再投入） |
| `pkg/cloudflare/worker.js` / `media.js` / `wrangler.toml` / `schema/**` / `scripts/**` | Worker デプロイ                                |

VRM・GLB・MP4 の R2 同期は、公開サイトのワークフロー（`jekyll-gh-pages.yml`）が `develop` への push のたびに行う（§8）。

### 初回セットアップ: GitHub Secrets の登録

GitHub リポジトリの **Settings → Secrets and variables → Actions** で以下を登録する:

| Secret 名               | 値の取得方法                                                                                                                                     |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `CLOUDFLARE_API_TOKEN`  | Cloudflare ダッシュボード → My Profile → API Tokens → Create Token<br>テンプレート「**Edit Cloudflare Workers**」を使い、D1・R2 の権限も追加する |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare ダッシュボード右サイドバー「Account ID」                                                                                              |

> **addon-ai-tag ブランチの追加設定**: `AI_ACCESS_TOKEN`（AIHints Bearer 認証トークン）は GitHub Secret ではなく **Cloudflare Secret** で管理する（`wrangler secret put AI_ACCESS_TOKEN --name creationsdb-api-ai`）。GitHub Actions の deploy-worker ジョブは `wrangler.toml` の `name` を参照して自動的に `creationsdb-api-ai` へデプロイするため、`cf-api-sync.yml` の編集は不要。

#### API Token に必要な権限

| リソース                       | 権限 |
| ------------------------------ | ---- |
| Workers Scripts                | Edit |
| Workers Routes                 | Edit |
| D1                             | Edit |
| R2 Storage                     | Edit |
| Zone (numbertales-radiann.net) | Read |

---

## 0. 前提: wrangler ログイン確認

```bash
npx wrangler whoami
```

未ログインの場合:

```bash
npx wrangler login
```

ブラウザが開くので Cloudflare アカウントでログイン。

---

## 1. Worker デプロイ

```bash
npx wrangler deploy --config pkg/cloudflare/wrangler.toml
```

成功するとデプロイ URL が表示される。カスタムドメインルートが設定済みなので、
以下の URL で応答が返れば OK。

- `develop` ブランチ（`creationsdb-api`）: `database.numbertales-radiann.net/api/v1/works`
- `addon-ai-tag` ブランチ（`creationsdb-api-ai`）: `database.numbertales-radiann.net/api/ai/works`

### よくあるエラー

| エラー                         | 対処                                              |
| ------------------------------ | ------------------------------------------------- |
| `[ERROR] No account id found.` | `wrangler.toml` の `account_id` を確認            |
| `[ERROR] Route already exists` | Cloudflare ダッシュボードで既存ルートを確認・削除 |
| `authentication error`         | `npx wrangler login` を再実行                     |

---

## 2. R2 + D1 初回データ投入（migrate.mjs）

### 2-1. ドライランで確認

```bash
node pkg/cloudflare/scripts/migrate.mjs --repo-root . --dry-run
```

何件の JSON が対象になるか、D1 に何行 INSERT されるかが表示される。
エラーがないことを確認してから実行へ進む。

D1 を更新する全体同期と `--d1-only` では、本番 D1 と本番 R2 を対にする。検証時は検証用の D1 名とバケット名を両方指定する。片方だけが本番の場合は dry-run でも書き込み前に終了する。本番 D1 のバインディング名 `DB` も本番扱いになる。

```bash
node pkg/cloudflare/scripts/migrate.mjs --dry-run --d1-only --db-id staging-db --bucket staging-bucket
```

`--d1-only` の実同期でも、D1 更新前に対象 R2 の AI 許可表を無効化する。AI 向け本文 API は `addon-ai-tag` で同じ対象の同期が完了し、許可表を再公開するまで 503 を返す。

### 2-2. R2 のみ先に投入

```bash
node pkg/cloudflare/scripts/migrate.mjs --repo-root . --r2-only
```

`data/**/*.json` が R2 バケット `creationsdb-data` にアップロードされる。
途中でエラーが出た場合、再実行しても上書きされるだけなので何度でも安全に再実行可能。

### 2-3. D1 のみ投入

```bash
node pkg/cloudflare/scripts/migrate.mjs --repo-root . --d1-only
```

`works` / `dbs` / `records` テーブルにデータが挿入される。
中間 SQL ファイルは `.cache/migrate/` に生成されるので、エラー時に内容を確認できる。

### 2-4. R2 + D1 まとめて投入（通常運用）

```bash
# 初回・再投入共通（--clean で D1 既存データを全削除してから再投入）
node pkg/cloudflare/scripts/migrate.mjs --repo-root . --clean
```

> `records` の各 INSERT は、投入済みの同じ行を数え、入力にある件数に達していれば再試行でも追加しない。
> `--clean` を付けると投入前に既存の records・dbs・works を削除し、入力から消えた行や過去の重複も解消する。
> GitHub Actions (`cf-api-sync.yml`) も `--clean` 付きで実行する。

---

## 3. 疎通確認

Worker デプロイ + データ投入が完了したら以下のエンドポイントを順番に確認する。

> **Worker 実 API の URL 書式について**
> Cloudflare Workers 実 API のルートは `/api/v1/:work/:db/records` 形式（`works/` プレフィックスと `db/` インフィックスを持たない）。
> Service Worker 疑似 API の `/api/v1/works/:work/db/:db/records` 形式と異なる点に注意。
> 詳細は `docs/api-sw-spec.md` §0 の書式対比表を参照。

### 3-1. 作品一覧

```
GET https://database.numbertales-radiann.net/api/v1/works
```

期待レスポンス例（配列形式）:

```json
[
  { "key": "#Works_NumberTales", "Title": "ナンバーテールズ", "Title_EN": "NumberTales", ... },
  ...
]
```

### 3-2. 特定作品のDB一覧

```
GET https://database.numbertales-radiann.net/api/v1/Works_NumberTales/dbs
```

### 3-3. レコード一覧

```
GET https://database.numbertales-radiann.net/api/v1/Works_NumberTales/Primary/records
```

### 3-4. 単一レコード取得

```
GET https://database.numbertales-radiann.net/api/v1/Works_NumberTales/Primary/records/1
```

インデックスキーを明示する場合:

```
GET https://database.numbertales-radiann.net/api/v1/Works_NumberTales/Primary/records/1?idxKey=Num
```

### 3-5. 全文検索（DB 内）

```
GET https://database.numbertales-radiann.net/api/v1/Works_NumberTales/Primary/search?q=ハジメ
```

### 3-6. 全文検索（作品横断）

```
GET https://database.numbertales-radiann.net/api/v1/Works_NumberTales/search?q=ハジメ
```

---

## 4. D1 データの再投入（data/ 更新時）

`data/` 配下の JSON を更新した場合は以下の手順でデータを同期する。

```bash
# R2 + D1 を一括再投入（推奨: --clean で既存データをクリアしてから再投入）
node pkg/cloudflare/scripts/migrate.mjs --repo-root . --clean

# R2 のみ更新したい場合
node pkg/cloudflare/scripts/migrate.mjs --repo-root . --r2-only

# D1 のみ再投入したい場合（--clean で既存データを削除してから投入）
node pkg/cloudflare/scripts/migrate.mjs --repo-root . --d1-only --clean
```

> FTS5 トリガーが自動で同期するため、`records_fts` の手動操作は不要。
> `--clean` なしで `--d1-only` を使う場合は、先に手動でテーブルをクリアすること:
>
> ```bash
> npx wrangler d1 execute b8bf7187-1966-4831-88d2-2b8906cfa745 --remote --yes \
>   --command "DELETE FROM records; DELETE FROM dbs; DELETE FROM works;"
> ```

---

## 5. Worker コードの更新デプロイ

`pkg/cloudflare/worker.js` を変更したら再デプロイするだけ:

```bash
npx wrangler deploy --config pkg/cloudflare/wrangler.toml
```

R2 / D1 のデータはそのまま維持される。

---

## 6. ローカルでの動作確認（オプション）

```bash
npx wrangler dev --config pkg/cloudflare/wrangler.toml --remote
```

`--remote` を付けることで本番の R2/D1 を参照した状態でローカル確認できる。
`http://localhost:8787/api/v1/works` でアクセス可能。

---

## 7. AIHints D1 投入（addon-ai-tag ブランチ）

> このセクションは `addon-ai-tag` ブランチのみ対象。AIHints テーブルのスキーマ適用と、
> `data/` 内の `AIHints` フィールドを D1 `aihints` テーブルへ投入する手順です。

### 7-1. スキーマ適用（初回のみ）

```bash
npx wrangler d1 execute b8bf7187-1966-4831-88d2-2b8906cfa745 \
  --file="pkg/cloudflare/schema/d1-aihints.sql" --remote --yes
```

`CREATE TABLE IF NOT EXISTS` なので、2回実行しても安全。

### 7-2. AIHints データ投入

```bash
# ドライランで確認
node pkg/cloudflare/scripts/migrate-aihints.mjs --repo-root . --dry-run

# 実投入（--clean で既存データを全削除してから再投入）
node pkg/cloudflare/scripts/migrate-aihints.mjs --repo-root . --clean
```

### 7-3. AI_ACCESS_TOKEN シークレット設定

AIHints エンドポイントは Bearer トークン認証を使用する。トークンは Cloudflare Secret として設定する。

```bash
# リポジトリルートで実行（addon-ai-tag ブランチの Worker 名で設定）
npx wrangler secret put AI_ACCESS_TOKEN --name creationsdb-api-ai
```

プロンプトが表示されたらトークン文字列を入力して Enter。
設定後は再デプロイ不要（Secrets は即時反映される）。

GitHub Actions から自動デプロイする場合は、GitHub Secrets にも `CF_AI_ACCESS_TOKEN`（任意の名前）を追加して
`cf-api-sync.yml` 内で `wrangler secret put` を実行するよう設定すること。

### 7-4. 疎通確認

```bash
# AIHints 一覧（Bearer トークン必須）
curl -H "Authorization: Bearer <your-token>" \
  https://database.numbertales-radiann.net/api/ai/Works_NumberTales/Primary/aihints

# 1 件取得（例: Num=1）
curl -H "Authorization: Bearer <your-token>" \
  https://database.numbertales-radiann.net/api/ai/Works_NumberTales/Primary/aihints/1

# 形態絞り込み
curl -H "Authorization: Bearer <your-token>" \
  "https://database.numbertales-radiann.net/api/ai/Works_NumberTales/Primary/aihints/1?form=humanoid"
```

> **注意**: `addon-ai-tag` の Worker は `/api/ai/` プレフィックスを使用する（`develop` の `/api/v1/` とは別）。
> `:work` / `:db` パラメータは大文字小文字を Worker が正規化するので
> `works_numbertales/primary` と入力しても動作する。

GitHub Actions（`cf-api-sync.yml`）は `data/**` に変更があると自動でスキーマ適用 + データ投入を実行する。

詳細仕様: `docs/aihints-spec.md`

---

## 8. Google Cloud Run デプロイ（ADR-0002 / 将来手順）

> 現時点では未実装。`numbertales-imagegen` のコンテナ化が完了したら実施。

```bash
# 1. Artifact Registry リポジトリ作成（初回のみ）
gcloud artifacts repositories create numbertales-imagegen \
  --repository-format=docker \
  --location=asia-northeast1 \
  --project=claude-radiannkswg

# 2. イメージビルド & プッシュ
gcloud builds submit --tag \
  asia-northeast1-docker.pkg.dev/claude-radiannkswg/numbertales-imagegen/app:latest \
  --project=claude-radiannkswg

# 3. Cloud Run デプロイ
gcloud run deploy numbertales-imagegen \
  --image asia-northeast1-docker.pkg.dev/claude-radiannkswg/numbertales-imagegen/app:latest \
  --platform managed \
  --region asia-northeast1 \
  --no-allow-unauthenticated \
  --timeout 300 \
  --memory 4Gi \
  --project=claude-radiannkswg
```

詳細は `_work_in_progress/2026-06-21_progress_cloudflare-api-adr2-gcloud.md` を参照。

---

## 8. VRM・GLB・MP4 の R2 同期（sync-media.mjs）

`data/Works_<作品>/VRMs/`・`MP4s/` の `.vrm` / `.glb` / `.mp4` を、リポジトリと同じパスをキーにして `creationsdb-data` へ置く。配信は `pkg/cloudflare/media.js`（`docs/api-sw-spec.md` §0）。

| ジョブ（`jekyll-gh-pages.yml`） | 内容 |
| --- | --- |
| `media-sync` | 中身が違うファイルだけを送り、全件の MD5 を照合する。1 件でも合わなければ失敗し、公開も止まる |
| `build` | Jekyll のビルド後に、3 種類のファイルを公開物から外す（サムネイルは残す） |
| `media-prune` | 公開が終わったあと、Git から消えたファイルを R2 からも消す |

どちらも `develop` でだけ動く。JSON・D1・AI 許可表には触れないので、この同期で AI 向け本文 API が 503 になることはない。

手元で差だけを見る（書き込まない。環境変数 `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` が要る）:

```bash
node pkg/cloudflare/scripts/sync-media.mjs --dry-run
node pkg/cloudflare/scripts/sync-media.mjs --prune --dry-run
```

R2 からの配信に問題が出たら、`build` の「Remove media served from R2」の手順を消して push する。公開サイトに同じ URL でファイルが戻り、Worker は R2 に無いものと R2 の障害時にそちらを返す（公開容量が 1 GB を超えないか、先に確かめる）。

VRM・動画を持つ作品が増えたら、`pkg/cloudflare/wrangler.toml` の `routes` に `/data/Works_<作品>/VRMs/*` か `/MP4s/*` を足す（ルートの途中に `*` は書けない）。書き忘れは `tests/cloudflare-media.test.js` が検出する。`addon-ai-tag` の Worker（`creationsdb-api-ai`）にはこのルートを入れない。同じルートの取り合いになる。

---

## 参考

| 対象                        | 参照先                                                                |
| --------------------------- | --------------------------------------------------------------------- |
| Workers 実 API 仕様         | `docs/api-sw-spec.md` §0                                              |
| AIHints 仕様                | `docs/aihints-spec.md`                                                |
| Cloudflare セットアップ全般 | `pkg/cloudflare/README.md`                                            |
| ADR-0001 実装記録           | `_work_in_progress/2026-06-21_progress_cloudflare-api-adr.md`         |
| ADR-0002 Google Cloud 設計  | `_work_in_progress/2026-06-21_progress_cloudflare-api-adr2-gcloud.md` |
