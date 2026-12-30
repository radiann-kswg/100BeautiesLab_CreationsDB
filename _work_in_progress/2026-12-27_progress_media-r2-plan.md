# VRM・動画を R2 から配信する（完了）

## 目的

GitHub Pages の公開容量（上限 1 GB）を空けるため、VRM・GLB・MP4 の配信を、API で使っている R2 へ移す。
2026-12-27 に User が案を承認した（R2 への 124 ファイルの送信と、Worker へのルート 3 本の追加を含む）。

## 進み具合

- [x] Worker の配信（`pkg/cloudflare/media.js`）、R2 への同期（`sync-media.mjs`）、ワークフロー、テスト、文書
- [x] User がコミット・push する（1 回目の反映。`01946d85`）
- [x] 公開ページで確かめる（下の「1 回目の反映後に確かめたこと」）
- [x] 2 回目の変更をローカルに用意する（下の「2 回目の変更」）
- [x] User がコミット・push する（2 回目の反映。`b7d3e656`）
- [x] 公開ページの表示と、公開容量が減ったことを確かめる（2026-12-28。124 件とも R2 から返り、公開物の圧縮後の大きさは 499.7 MB から 216.6 MB になった）

### 案から変えた点

- **VRM・GLB は gzip 済みで R2 に置く**。GitHub Pages は gzip で返していて、そのまま置くと転送量が約 2.6 倍になるため。R2 の使用量は 622 MB ではなく約 284 MB になる。VRM・GLB の Range には対応しない（ページは使っていない）。
- **CORS のヘッダーは付けない**。GitHub Pages が `Access-Control-Allow-Origin: *` を返しているという案の記述は誤りで、実際は付いていなかった。今と同じにする。
- **R2 への同期は公開サイトのワークフローで行う**（`jekyll-gh-pages.yml`）。2 回目の反映で「R2 に揃ってから Pages から外す」順番を保証するため。Git から消えたファイルの R2 からの削除は、公開が終わってから行う。

### 確かめたこと

- `npm test`：全件合格。3 分割で同時に走らせたとき、処理時間を測る `graph.edge-route` の 1 件だけが上限を超えたが、単独では合格した。
- `wrangler dev`（手元の模擬 R2。本番には接続していない）：VRM の中身の一致、304、MP4 の中身の一致と Range、ブラウザでの VRM の取得と動画の途中再生。
- 確かめていないこと：本番の R2 への送信（API トークンが要る）と、gzip に対応しないクライアントへの応答（手元の模擬環境では再現できない。Cloudflare の文書では自動で展開される）。

### 1 回目の反映後に確かめたこと（2026-12-27 21 時ごろ）

- `media-sync` は 124 件を送信し、全件の照合に成功した。Worker の更新も成功した。
- 公開 URL から 124 件をすべて取得し、Git の中身と一致した。どれも R2 から返っている（ETag が MD5）。
- 圧縮に対応しないクライアントには、展開済みの中身が返る（VRM と GLB で確認）。
- MP4 の Range（206 / 416）と 304 が正しい。
- Chrome で公開ページを開き、NumberTales の 16 の VRM と、アンオースドロジカのアリスの VRM 2 件・GLB 1 件・動画 3 本を表示した。動画は途中の位置からも再生できた。

### 1 回目の反映後に見る項目

1. Actions の `media-sync` が成功し、「送信 124 件」と出ている。
2. 公開ページで VRM・GLB・動画が表示され、動画の途中再生ができる。
3. `curl -sI <VRM の URL>` に `cache-control: public, max-age=600` と、MD5 の ETag が付く（R2 から返っている印）。
4. `curl -s <VRM の URL> | head -c 4` が `glTF` になる（gzip に対応しないクライアントでも中身が読める）。ならなければ、2 回目へ進む前に `media.js` を直す。

### 2 回目の変更

`jekyll-gh-pages.yml` の `build`：

```yaml
  build:
    needs: [test, media-sync] # R2 に全件揃ったことを確かめてから公開物を作る
```

`Build with Jekyll` と `Upload artifact` の間：

```yaml
      # VRM・GLB・MP4 は R2 から配信する（pkg/cloudflare/media.js）ので、公開物から外す
      - name: Remove media served from R2
        run: >-
          sudo find _site/data -type f \( -path '*/VRMs/*' -o -path '*/MP4s/*' \)
          \( -name '*.vrm' -o -name '*.glb' -o -name '*.mp4' \) -delete
```

あわせて、`tools/compress-media.mjs` の公開容量の計算から 3 種類を除き、`docs/media-compression.md`・`docs/deploy-howto.md`・`docs/api-sw-spec.md`・`AGENTS.md`・`CHANGELOG.md` を直した。戻し方は `docs/deploy-howto.md` §8。

## 現状（2026-12-27 に計測。コミット `71e3b884` の Git 管理ファイル）

| 種類 | 数 | 容量 |
| --- | ---: | ---: |
| VRM | 68 | 519.6 MB |
| GLB | 1 | 23.3 MB |
| MP4 | 55 | 79.3 MB |
| **移す対象の合計** | **124** | **622.2 MB** |
| 残り（画像・JSON・コードなど） | — | 227.7 MB |
| 全体 | — | 849.9 MB |

- R2 のバケットは `creationsdb-data` の 1 つだけで、`data/**` の JSON の写しが入っている。キーはリポジトリ内のパスと同じ。
- D1（`creationsdb-d1`）は作品・DB・レコードの検索用。ファイル本体の置き場には使わない。
- Worker `creationsdb-api` は `database.numbertales-radiann.net` の `/api/v1/*` と `/dashboard` を受け持つ。サイト本体（GitHub Pages）も同じドメインで、Cloudflare を通っている。
- `addon-ai-tag` の Worker は `creationsdb-api-ai`（`/api/ai/*`）で別物なので、ルートは衝突しない。
- ページは VRM・動画を `/data/<作品>/VRMs/...`、`/data/<作品>/MP4s/...` のパスで読む（`pages/characters.js` の `buildVrmAssetUrl` / `resolveMp4Asset`）。Service Worker はこのパスに触れない。

## 案：URL を変えずに、Worker が R2 から返す

1. **置き場**：既存の `creationsdb-data` に、リポジトリと同じパスをキーにして置く。新しいバケットは作らない。
2. **配信**：`creationsdb-api` に次のルートを足す。ルートの途中に `*` は書けないため、作品ごとに書く。
   - `/data/Works_NumberTales/VRMs/*`
   - `/data/Works_UnauthedLogica/VRMs/*`
   - `/data/Works_UnauthedLogica/MP4s/*`
3. **Worker の動き**：拡張子が `.vrm` / `.glb` / `.mp4` のときだけ R2 を見る。R2 に無いものと、同じフォルダのサムネイル（PNG）は、これまでどおり GitHub Pages へ渡す。動画の途中再生（Range）と、変わっていないファイルの再ダウンロード省略（ETag / 304）に対応する（VRM・GLB は後に変更。上の「案から変えた点」）。
4. **同期**：GitHub Actions が、R2 の一覧とリポジトリのファイルを MD5 で比べ、違うものだけを送る。リポジトリから消した VRM・GLB・MP4 は R2 からも消す（JSON や許可表には触れない）。認証は、いまの同期で使っている GitHub の Secrets をそのまま使う。
5. **Pages から外す**：公開用のビルドで、R2 に同じ内容があると確かめた 3 種類だけを除く。1 つでも確かめられなければビルドを止め、前の公開状態を残す。
6. **Git には残す**：正本・テスト・サブモジュール先・手元での表示は変わらない。

ページのコード、DB の JSON、直リンクは変更しない。同じドメインなので、サイト内の読み込みに CORS の設定は要らない。

### 見送る案

- **R2 専用のサブドメイン**：ページの URL の組み立て、CORS、手元での表示の切り替えが増える。
- **Git からも外して R2 を正本にする**：テスト、下流、履歴からの復元に影響する。Git の容量が問題になったときに改めて考える。

## 非公開レコード・AI 利用の扱い

- VRM・MP4 を持つレコードに、`isPrivate`・`Works_Hidden`・`DB_Hidden` のものは今は無い（2026-12-27 に確認）。
- リポジトリは公開なので、Git に入れたファイルは GitHub でも見られる。置き場を R2 に変えても、見える範囲は今と同じ。見せたくない素材は、これまでどおりコミットしない。
- `AI_Optout`・`isAIGeneration`・`isWIP` は JSON 側の宣言なので変わらない。AI 向けの API と許可表に、VRM・MP4 を新しく足すことはしない。

## 費用の見込み

- R2 の無料枠は、月に保存 10 GB・書き込み系 100 万回・読み取り系 1,000 万回。転送は無料。622 MB なら 0 円の見込み。
- 10 GB を超えた分は 1 GB・月あたり $0.0185（2027-01-01 からの新料金。既存の契約は 2027-03-15 から）。
- Worker は無料プランで 1 日 10 万リクエストまで。`/api/v1` などと共有し、対象フォルダのサムネイルも数に入る。契約中のプランは確かめていない。

出典：[R2 の料金](https://developers.cloudflare.com/r2/pricing/)、[Workers の制限](https://developers.cloudflare.com/workers/platform/limits/)、[ルートの書き方](https://developers.cloudflare.com/workers/configuration/routing/routes/)、[GitHub Pages の制限](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)

## 進め方

1. ローカルで Worker・同期スクリプト・テストを書き、手元の模擬環境で確かめる。
2. **1 回目の反映**：User がコミット・push すると、R2 への送信と Worker のルート追加が走る。Pages にも同じファイルが残っているので、R2 に無いファイルは Pages から返る。
3. 公開ページで VRM・GLB・動画の表示、途中再生、読み込み時間を確かめる。
4. **2 回目の反映**：Pages のビルドから 3 種類を外す。公開容量は約 228 MB になる見込み。
5. `AGENTS.md`・`docs/media-compression.md`・`docs/api-sw-spec.md`・`CHANGELOG.md` を合わせて直す。

## 戻し方

- 1 回目の後：足したルートを外せば、すぐ今の配信に戻る。
- 2 回目の後：ビルドの除外を外して公開し直してから、ルートを外す。
- ファイルは Git に残るので失われない。ただし、全体が 1 GB を超えた後は、そのままでは Pages だけの配信に戻せない。

## 残る注意点

- Git の容量は減らない。GitHub 側のリポジトリは約 1.28 GB（未 push の 4 コミットを除く）。GitHub の推奨は 1 GB 未満、強い推奨は 5 GB 未満（[GitHub の説明](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github)）。軽量化してからコミットする決まりは続ける。
- 新しい作品に VRM・MP4 を足すときは、ルートの追加も要る。書き忘れはテストで見つける。
