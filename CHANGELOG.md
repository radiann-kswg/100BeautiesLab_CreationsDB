# 最新のリファクタリング・仕様変更履歴

### アンオースドロジカの K155 機と 7400 シリーズの番号を 1 レコードに共存させた（2026-12-30）

- `Mobs755` の 5 機（LE2・LR1・LR3・LD1・ID1）に、互換番号を `LogicAlt`（74x の 23・50・53・60・141）で持たせた。`Mobs7274` の 60 と 141 の独立したレコードと、両 DB の `SameLogica_DBLink` は消した。
- 旧 URL の `PrimaryMobs/Num:141` は、`Mobs755` のニッキー（K155/ID1）を開く。
- `SameLogica_DBLink` の型定義と表示の登録は残した。実データから使う機体が無くなったので、テストは参照をテスト内に書いて検証する。
- **下流への影響**　`Mobs7274` の 74x/60・74x/141 を直接参照しているところは、`Mobs755` の K155/LD1・K155/ID1 に直す。API・`lib/`・画面の処理の変更は無い。

### DB 名の接頭辞で Index 定義を共有できるようにした（2026-12-30）

- アンオースドロジカの 4 つの Mobs 系 DB が同じ `Logic` 定義を使うため、作品別 typedef の `$IndexDef_Mobs*` に集約した。既存の複合キー・バッジ・直リンクは変わらない。
- キャラシート・相関図・SW・各クライアント・Cloudflare の D1 投入と R2 読み出しが、完全一致 → 末尾 `*` の最長前方一致 → 作品既定の順で選ぶ。
- **下流への影響**　個別指定はそのまま使える。ワイルドカードを使うデータへ移行する前に読み取り側を更新する。旧版は個別指定がないと作品既定の Index を使う。

### 作品の実データを読むテストを分けた（2026-12-28、#147 の点検より）

- `tests/graph.badge.test.js`（`whenNotPrefixOf`）・`tests/sw.deftype.slot.test.js`（`VRMs` / `MP4s` の並び）・`tests/section-renders.vrmViewer.test.js`（アンオースドロジカの `VRMs` 宣言）にあった実データ前提の検査を、`tests/data.schema-declarations.test.js` へ移した。検査の内容は変えていない。`whenNotPrefixOf` と `#ImagesMedia` の処理そのもののテストは、中流（12-28 の取り込み）と同じ、宣言をテスト内に書いた形で元のファイルに置いた。
- 12-23〜12-27 の「下流への影響」に、取り込みに要る対応を追記した。
- **下流への影響**　`Works_NumberTales` / `Works_UnauthedLogica` を持たない下流は、取り込む前に `tests/data.schema-declarations.test.js` を `exclude` に足す。元の 3 ファイルはそのまま取り込める。画面・API・データの変更は無い。
### アンオースドロジカの機体間リンクと DB 更新後の回帰テストを修正した（2026-12-28）

- `Mobs7274` と `Mobs755` の `SameLogica_DBLink` 4 件を複合キー `Logic` で結び、作品の `$DetailLayout.subFields` に登録した。参照先の相対パスを自機の DB で開かないよう、この作品の `VRMs` と `MP4s` は `$enrich: false` にした。
- 旧 URL の `PrimaryMobs/Num:141` は `Mobs7274` の主インデックスに一致する。エイリアス `LogicAlt` の検証には専用の入力を使う。
- **下流への影響**　`tools/normalize-field-order.mjs` と `tests/data.field-order.test.js` は対象一覧の取得処理を共有するため、一緒に取り込む。数字を含む DB 名もフィールド順の検査・整列対象になる。機体間リンクの変更は本リポジトリ固有。

### ロールプレイ写しの同期に、非公開の対応表を足せるようにした（2026-12-28）

- `tools/sync-roleplay-consumers.mjs` に `--extra <追加の対応表>`（複数可）と、`roleplay-consumers.local.json` の `extra` を追加した。非公開リポジトリの写しは、公開の `tools/roleplay-consumers.json` に名前を載せず、そのリポジトリに置いた対応表を足して同期する。
- **下流への影響**　なし。指定しなければ今までと同じ動きになる。

### 使い終えた移行スクリプト・使われていない CSS・`glob` への依存を消した（2026-12-28）

- `scripts/` の一回限りの移行スクリプト 6 本（`migrate-appearance-detail`・`migrate-appearancedetail-to-tailsunit`・`migrate-eartype-to-earshapetype`・`migrate-remove-nummark-identitymotif`・`backfill-tailsunit-image`・`backfill-tailsunit-layoutdirection`、計 1,295 行）を消した。どれも 2026-07 に適用済みで、ほかから参照されていない。`scripts/` フォルダは無くなった（`pkg/cloudflare/scripts/` は別物で、そのまま）。
- `pages/characters.sass`／`.css` から、どこからも使われていないクラス 10 個（`error-actions`・`btn-secondary`・`btn-ghost`・`btn-error`・`btn-sm`・`btn-lg`・`no-images`・`slide-in`・`pulse`・`skip-link`）と `@keyframes slideIn`／`pulse` を消した。`characters.html` の `asset-version` は `2026.12.28.4`。
- テスト 9 本と `tools/normalize-field-order.mjs` の `glob` を、Node 標準の `fs.globSync` に替え、devDependency の `glob` を外した。`ignore` は `exclude`、`posix: true` と `absolute: true` は呼び出し側の変換に置き換えた。集める対象は変わらない（全パターンで件数と中身が一致することを確かめた）。
- **下流への影響**　`tests/` と `tools/normalize-field-order.mjs` を取り込んだあとは、下流でも `glob` を依存から外せる。`fs.globSync` が安定版になった Node 22.17 以上が要る（`engines` は 22.19 以上のまま）。消した CSS クラスや `scripts/` のファイルを下流で独自に使っている場合は、取り込む前に確かめる。

### どこからも呼ばれていないコードを消した（2026-12-28）

- `pages/characters.js` の `renderDBLinkResolved()`・`buildIndexChipText()`・`appendAIGenerationNote()`・`$$`・`__isWIPAssetForTest()`、`pkg/cloudflare/worker.js` の `resolveAndFetchDbFromR2()`・`existsInR2()`・`CONVENTIONAL_DB_FILES`、`lib/graph/graph-edge-route.js` の `__unusedOffsetBendParallel()`、`pages/relations.js` の `THUMB_CONCURRENCY`、`tools/normalize-callings.mjs` の `findNextQuote()` を消した（計 272 行）。
- **下流への影響**　動作・API・DOM は変わらない。消した名前を下流で独自に呼んでいなければ、そのまま取り込める。

### アンオースドロジカのモブ種族 DB を `DB_Mobs*` に改名した（2026-12-28）

- `DB_PrimaryMobs7274`／`DB_PrimaryMobs72TS`／`DB_PrimaryMobs755` を `DB_Mobs7274`／`DB_Mobs72TS`／`DB_Mobs755` に改めた。`db_*.json`、`Images`・`VRMs`・`MP4s` のフォルダ、`$IndexDef_*`、`$EnumDef_CommonColor_*` とそのファイルも同じ名前にそろえた。レコードの値・並び順と、画像・VRM・動画の中身は変えていない。
- 古い直リンク（`?c=UnauthedLogica/PrimaryMobs/…` と `?c=UnauthedLogica/PrimaryMobs7274/…` など）と、DB 名付きの古い短縮リンク（`?b=UAL-74x181/PrimaryMobs` など）は、新しい DB へ読み替えて開く。
- **下流への影響**　API の DB 名（`/works/Works_UnauthedLogica/db/PrimaryMobs7274` など）と、画像・VRM・動画の直接の URL が変わり、転送は無い。これらを直書きしているリポジトリは名前を直す。`lib/` の変更は無い。

### VRM ビューアーの最初の表示で、前後に長いモデルがはみ出さないようにした（2026-12-28）

- `lib/section-renders/vrmViewer.js`（1.2.1）は、カメラの距離を休めの姿勢だけで決めていた。60 と 23・50・53 の合体のように、再生の先頭で 2 機が離れて立つモデルでは、機体がカメラに近づいてはみ出していた。
- 休めの姿勢と先頭のコマの両方が入る範囲で中心と距離を決め、奥行きが縦横に近いか長いモデルは手前の面も入る距離まで引く。それ以外のモデルの見え方は変わらない。
- **下流への影響**　`lib/section-renders/vrmViewer.js` だけ。DOM・登録名・helper の契約は変えていない。

### アンオースドロジカの `DB_PrimaryMobs` を3つに分けた（2026-12-27）

- `Logic.LogicSeries` を基準に、`DB_PrimaryMobs7274`（7400 シリーズ、22 件）・`DB_PrimaryMobs72TS`（4000／4500 シリーズ、21 件）・`DB_PrimaryMobs755`（キリル型番、5 件）へ分けた。レコードの値と並び順は変えていない。
- 画像・VRM・動画の 399 ファイルを、`DB_PrimaryMobs7274/` と `DB_PrimaryMobs755/` へ移した。ファイルの中身は変えていない。
- `_Commons.Belonging` を DB ごとに置いた（ラストラステクニカ・インストゥルメント／照梅テクノロジー／ロジケスキーロマンティカ産業）。`$IndexDef_PrimaryMobs` も DB ごとの宣言に分けた。
- 所属の登録名を「ラストラステクニカ-インストゥルメント」から「ラストラステクニカ・インストゥルメント」に改め、`data/Dictionaries/dict_Faction.json`・`_Commons`・7274 の 22 件のロゴの説明をそろえた。英語名とコード（`LT.Ins`）は変えていない。旧い表記で所属を照合しているところは直す。
- 共通配色を DB ごとに置けるようにした（`$EnumDef_CommonColor_<DB名>`）。7274 は従来の 15 色、755 は 5 機に共通する 9 色。72TS は配色が決まるまで置かない。`tools/extract-palette.mjs` の `readCommonColors()` は DB の宣言を先に読み、無ければ従来の `$EnumDef_CommonColor` を読む。
- 古い直リンク（`?c=UnauthedLogica/PrimaryMobs/…`）は、対象のキャラクターがいる DB へ読み替えて開く。
- **下流への影響**　`db_PrimaryMobs.json`・`enum_CommonColor.json`（アンオースドロジカ）と、`Images`・`VRMs`・`MP4s` の `DB_PrimaryMobs/` は無くなった。API の `/works/Works_UnauthedLogica/db/PrimaryMobs` と、メディアの直接の URL も変わり、転送は無い。これらを直書きしているリポジトリは DB 名を直す。`lib/` の変更は無く、`pages/characters.js` と `tools/` の変更はほかの作品の動作を変えない。

### VRM・GLB・MP4 を Cloudflare R2 から配信するようにした（2026-12-27）

- 実 API の Worker（`creationsdb-api`）に `pkg/cloudflare/media.js` を足し、`/data/Works_NumberTales/VRMs/*`・`/data/Works_UnauthedLogica/VRMs/*`・`/data/Works_UnauthedLogica/MP4s/*` を R2（`creationsdb-data`）から返す。R2 に無いものとサムネイルは GitHub Pages へ渡す。URL・ページ・JSON は変えていない。
- VRM・GLB は gzip 済みで R2 に置く（124 ファイル 622 MB が、R2 では約 284 MB）。MP4 は無圧縮で、途中再生（Range）に対応する。
- `pkg/cloudflare/scripts/sync-media.mjs` を足した。`jekyll-gh-pages.yml` の `media-sync` が変わったファイルだけを送って全件を照合し、`media-prune` が公開後に、Git から消えたファイルを R2 からも消す。
- GitHub Pages の公開物から、VRM・GLB・MP4 を外した（約 850 MB から約 228 MB になる）。R2 への同期と照合が失敗したときは、公開も止まる。正本は今までどおり Git に置く。
- `npm run media:plan` が示す公開容量は、R2 から配信する分を除いた値にした。
- **下流への影響**　この配信を使わないフォークは、`jekyll-gh-pages.yml` の `media-sync` / `media-prune` と、`build` の `media-sync` への依存・「Remove media served from R2」の手順、`wrangler.toml` の `/data/` のルート 3 本を取り込まない。`addon-ai-tag` は `wrangler.toml` のルート 3 本を取り込まない（`tests/cloudflare-media.test.js` が検査する）。`lib/` と `pages/` の変更は無い。
  - `pkg/cloudflare/worker.js` は `media.js` を import するので、`worker.js` を使う下流は一緒に取り込む。
  - `pkg/cloudflare/` を持たない下流は、`tests/cloudflare-media.test.js` を `exclude` する。`tools/compress-media.mjs` も `pkg/cloudflare/media.js` を import するようになったため、`tests/compress-media.test.js`・`docs/media-compression.md` とあわせて `exclude` する。

### 7274／755IU オートマトン 27 機の画像・VRM・動画を正式欄へ移した（2026-12-27）

- アンオースドロジカ `db_PrimaryMobs.json` の `normalBodyWip_VRMPath` / `armedBodyWip_VRMPath` / `transformWip_MP4Path` / `armedMotionWip_MP4Path` / `mechaWip_PNGPath` の値を、`normalBody_VRMPath` / `armoredBody_VRMPath` / `transform_MP4Path` / `armoredMotion_MP4Path` / `mecha_PNGPath` へ移した。755IU ID1 の初期スケッチ 2 枚だけは `mechaWip_PNGPath` に残した。
- 武装姿の識別子を `armed*` から `armored*` に改めた（`armoredBody_VRMPath` / `armoredMotion_MP4Path` と各 `Wip` 欄、`dict_Formation.json` の `armoredBody`）。
- メカ図を最新の VRM から撮り直し、`Images/DB_PrimaryMobs/mecha/<ID>/ss_mechaUAL-<Badge>-<図の種類>.png` に置いた。14 機はメカ図を新しく登録した。
- 旧い形のまま残っていた動画 10 本（`mv_transformUAL-74x182` と、05・11・20・27・30・112・181・182・273 の `mv_armoredMotionUAL-74x*-coremodeBay`）を最新の VRM から撮り直した。181・182 の合体の素材は変えていない。
- 27 機の `AppearanceDetail` を最新の VRM に合わせた。14 機は新しく入れ、13 機は頭・眼の形と、武装姿の番号札の位置（右肩）を直し、武装姿の全体の形を足した。`Note_JP` は「3Dモデルに準拠」に改めた。
- `db_meta.json` の `#Works_UnauthedLogica.$DetailLayout.subFields` に `ColorPalette` を足し、755IU 5 機と、機体固有の色を持つ 74x 4 機（14・124・181・381）に配色を入れた。残りの 74x は共通配色だけなので、各機には入れていない。作品の typedef で `$enrich: false` を指定し、別作品の参照先の配色は引き継がない。
- 共通配色 `enum_CommonColor.json` の武装姿 6 色を、最新の VRM の材質色に合わせた。「3Dモデルに準拠」とした外見と、この 6 色は正式な設定とする。
- 武装姿の刻印を登録し直した。`72／74` を組んだ番号は `#Element_NumberMark`（`attr/numberMark/attr_numberMarkUAL-<Badge>.png`、74x 22 機）、ロジケスキーロマンティカ産業のロゴを添えたキリル文字の型番は `#Element_Emblem`（`attr/emblem/attr_emblemUAL-<Badge>-modelRU.png`、74x 22 機と 755IU の LE2・LR1・LR3・LD1）。画像は最新の VRM の刻印の形から描いた。旧い `attr_tagUAL-*-stack.png` / `*-modelRU.png` 26 枚は外した。
- 755IU の武装姿の番号（LE2・LR1・LR3 の額と右肩、LD1 の右腰）も `#Element_NumberMark` で、ロゴと型番が離れている ID1 はロゴを `#Element_Emblem`（`attr_emblemUAL-LRInd.png`）、型番を `#Element_Tag`（`attr_tagUAL-K155ID1-modelRU.png`）で登録した。
- `#Element_NumberMark` をアンオースドロジカでも使うため、`VarsDef/enum_DesignElement.json` を足して作品の `db_meta.json` に登録した。
- **下流への影響**　旧パスと `armed*` の名前は無くなった。正式欄は `isWIP: false` / `AI_Optout: false` なので、AI 利用の判定が「非推奨・利用可」から「許可」に変わる。アンオースドロジカのキャラシートと API に `ColorPalette` が加わる。`lib/` と `pages/` の変更は無い。

### VRM・動画を軽くする手順とツールを追加した（2026-12-26）

- `tools/compress-media.mjs`（`npm run media:plan` / `media:write`）を追加した。typedef で `isAIGeneration: true` と宣言した VRM / GLB / MP4 だけを軽くし、検査に合格したものを置き換える。変更前のファイルは `.cache/compress-media/` に控える。
- 手順の正典は `docs/media-compression.md`。`AGENTS.md` に、VRM・動画を追加・差し替えるたびにコミット前に行う決まりを足した。
- **下流への影響**　任意。VRM・動画を持つ作品で使うなら、ツール・テスト・手順書と `package.json` の 2 行を一緒に取り込む。2026-12-27 からは `pkg/cloudflare/media.js` も要る。画面と API の変更は無い。

### 画像・3Dモデル欄の印を見直し、`isWIP: null` を使えるようにした（2026-12-26）

- `pkg/ai-image-policy.mjs` `validateWIPMarks()` は、フィールド宣言の `isWIP: null` を受け付ける。完成品と進捗が混ざりうる欄を表し、進捗かどうかはファイル単位の `Images_WIP` だけで決まる。判定結果は `false`・未指定と同じで、`isAIGeneration` の `null` は従来どおり拒否する。
- ナンバーテールズの typedef: 画像・3Dモデルの各欄に `isAIGeneration` / `isWIP` を明示し、`VRMs.corefolderAIGen_VRMPath` を足した。`corefolderWip_VRMPath` は `AI_Optout` を `null` から `true` にし、AI 利用から除外した。使っていない `VRMs_AIGeneration` / `VRMs_WIP` の宣言は外した。
- アンオースドロジカの typedef: 各欄に印を明示し、完成版の欄（`mecha_PNGPath` / `normalBody_VRMPath` / `armedBody_VRMPath` / `transform_MP4Path` / `armedMotion_MP4Path`）を足した。
- **下流への影響**　typedef で `isWIP: null` を使うなら `pkg/ai-image-policy.mjs` を先に取り込む。`lib/` と `pages/` の変更は無い。

### 3Dモデル（VRMs）と動画（MP4s）のキー順を画像の直後にした（2026-12-26）

- `VRMs` / `MP4s` は画像と同じ表示枠に出すようになったため、レコードのキー順も `Images`（と `Images_*`）の直後にそろえた。`data/db_type.json` の `$DefType` に `$slot: "#ImagesMedia"`（`$display.placement: "images"` を拾う）を足し、`Works_NumberTales` の `VRMs_AIGeneration` / `VRMs_WIP` は `$slot` の明示で同じ場所に入れた。
- `npm run data:order:write` で 41 レコードを整列した（ナンバーテールズ Primary 14、アンオースドロジカ PrimaryMobs 27）。値は変えていない。
- 画像欄の中の並びは、これまでと同じ `VRMs` → `MP4s` のまま。
- **下流への影響**　`data/db_type.json` の `$slot` 宣言を取り込んだら、`VRMs` / `MP4s` を持つデータに `npm run data:order:write` をかける。`lib/` の変更は無い。並びを実データで確かめるテストは、2026-12-28 に `tests/data.schema-declarations.test.js` へ移した（作品を持たない下流は `exclude` する）。

### キャラシートの直リンクと Git 履歴のテストを修正した（2026-12-25）

- アンオースドロジカの `K155` が複数件になったため、系統だけで識別できる場合と番号も要る場合の両方で、直リンクの生成と照合を検証する。
- Git の履歴と浅いクローンを使う `notify` のテストだけ、Windows での実行時間を考慮して上限を 20 秒にした。
- **下流への影響**　変更はテストと記録に限る。画面・API・データの更新は不要。

### キャラシートに動画（MP4）の欄を追加し、ループ再生の有無を指定できるようにした（2026-12-25）

- 型 `#MP4FilePath` とコンテナ `MP4s.<category>_MP4Path` を追加した。`data/Works_UnauthedLogica/DataBases/db_type.json` に `MP4s.transformWip_MP4Path`（変形シーケンス）と `MP4s.armedMotionWip_MP4Path`（コアモード格納・合体など武装姿の動作）を宣言し、`data/db_meta.json` の `#Works_UnauthedLogica.$DetailLayout.subFields` に `MP4s` を足した。ファイルの置き場所は `data/Works_UnauthedLogica/MP4s/DB_<DbName>/transformWip/<相対パス>.mp4` と `armedMotionWip/<相対パス>.mp4`。どちらも配列で複数本を並べられる。7274オートマトン 13 機のレコードへ、変形シーケンスの動画を 1 本ずつ登録した（登録済みの通常姿 VRM から描き出した 1080×1080・24fps・8.5 秒。`armedMotionWip_MP4Path` には、コアモードの出し入れを 13 機に 1 本ずつ、181 と 182 の合体を両方のレコードに登録した。どちらも登録済みの武装姿 VRM と `181-182-dock.glb` から描き出した）。
- ループ再生の有無は、欄の `$display.$loop`（`true` / `false`）で指定する。`MP4s` 自身の `$display` に書くと配下の既定値になる。未指定は 1 回で止まる。`transformWip_MP4Path` は `true`、`armedMotionWip_MP4Path` は `false`。自動再生はしない。
- ループの折り返しで待つ秒数は `$display.$loopWait` で指定する（未指定は 0）。`transformWip_MP4Path` は、立ち姿の静止と同じ 1.25 秒をコアモードで待つ。
- 3Dモデル（`VRMs`。ナンバーテールズ・アンオースドロジカ）と動画（`MP4s`）を、右の本文の折りたたみから左の画像欄（ギャラリーの下）へ移した。`$display.placement: "images"` で指定する。ファイルの置き場所は変えていない。
- 表示は `lib/section-renders/mp4Player.js`（`mp4PlayerSection`）。ブラウザ標準のプレーヤーを使い、外部ライブラリは足していない。
- `characters.css` には `characters.sass` と同じ規則を手で足してある（`characters.css.map` は未更新。次に VS Code で再コンパイルすれば揃う）。`asset-version` は `2026.12.25.2`。
- **下流への影響**　`lib/section-renders/mp4Player.js`・`pages/characters.{sass,css,js,html}`・`tests/section-renders.mp4Player.test.js` は一緒に取り込む。`VRMs` も `MP4s` も宣言しない作品の表示は変わらない。
  - 自前の `characters.css` / `.sass` を維持する下流で動画欄を使うときは、`.mp4-player*` と、左の画像欄に並べる `.detail-hero__media` の規則を手で移す。
  - VRM を採用しない下流では、`pages/characters.js` の import 行がコンフリクトする。`mp4Player.js` の行だけを残せば、動画欄だけを使える。

### 7274オートマトンに外見詳細・刻印の画像・共通配色を追加した（2026-12-25）

- `data/Works_UnauthedLogica/VarsDef/enum_CommonColor.json` に共通配色 15 色を置き、作品の `db_meta.json` の `General.$VarsDef.$EnumDef_CommonColor` から読むようにした。対象は 7400 シリーズの IC がモチーフの 7274オートマトン（`LogicSeries` が `74x`）だけで、色名に「（7274オートマトン・7400シリーズ）」と書いて範囲を示す。4000系・4500系、キリルシリーズ、人形兵ゼロイドには当てない。色は制作途中の VRM の材質色から取った。
- `dict_Formation.json` と `#Dict_Formation` を追加した。形態は `normalBody`（通常姿）・`coreMode`（コアモード）・`armedBody`（武装姿）の 3 つ。
- 74x の 13 機に `AppearanceDetail` を入力し、キャラシートに出すため `data/db_meta.json` の `#Works_UnauthedLogica.$DetailLayout.subFields` へ `AppearanceDetail` を足した。
- 番号・型番（ラテン文字／キリル文字）・72／74 を 2 段に組んだ番号・ロゴ・胸の回路記号の PNG を `Images/DB_PrimaryMobs/attr/{emblem,tag}/` に 66 枚置いた。番号と型番の字形は PenchantManufacture（RadianN_kswg、CC BY 4.0）。
- **下流への影響**　`tools/patch-colorpalette.mjs` と `tools/extract-palette.mjs` は `$EnumDef_CommonColor` を作品単位で読むため、アンオースドロジカの全 DB で、この 15 色に一致する色が個別配色の候補から外れる。

### アンオースドロジカに 3D モデルの欄を追加し、3D ビューアで変形アニメーションを再生できるようにした（2026-12-23）

- `data/Works_UnauthedLogica/DataBases/db_type.json` に `VRMs.normalBodyWip_VRMPath`（通常姿）と `VRMs.armedBodyWip_VRMPath`（武装姿）（どちらも `#VRMFilePath[]`、`isAIGeneration: true`、`isWIP: true`、`AI_Optout: null`）を追加し、`data/db_meta.json` の `#Works_UnauthedLogica.$DetailLayout.subFields` に `VRMs` を足した。ファイルの置き場所は `data/Works_UnauthedLogica/VRMs/DB_<DbName>/normalBodyWip/<相対パス>.vrm` と `armedBodyWip/<相対パス>.vrm` と同名の `.png`。この変更ではレコードとファイルは足していない。
- `lib/section-renders/vrmViewer.js`（1.2.0）は、読み込んだファイルに glTF のアニメーションがあるときだけ、ステージの下に再生操作（クリップ選択・1コマ戻す・再生/一時停止・1コマ進める・時間表示・シークバー）を出す。自動再生とループはしない。コマ送りは 1/24 秒。アニメーションの無い既存のモデル（ナンバーテールズのコアフォルダ）の表示は変わらない。値が `.glb` で終わる要素は VRM ではなく glTF バイナリとして読む（合体モーション用。サムネイルは同名の `.png`）。
- `pages/characters.sass` に `.model-viewer__transport` ほかを追加した。`characters.css` には同じ規則を手で足してある（`characters.css.map` は未更新。次に VS Code で再コンパイルすれば揃う）。`asset-version` と `vrmViewer.js` の import クエリは `2026.12.23.1`。
- **下流への影響**　`lib/section-renders/vrmViewer.js`・`pages/characters.{sass,css,js,html}`・`tests/section-renders.vrmViewer.test.js` は通常の同期で取り込める。追加したテストのうち「Works_UnauthedLogica の VRMs 宣言」は実データ前提なので、2026-12-28 に `tests/data.schema-declarations.test.js` へ移した（作品を持たない下流は `exclude` する）。自前の CSS を維持する下流で再生操作を使うときは、`.model-viewer__transport*`・`__time`・`__seek`・`__clip` の規則を手で移す。

### 番号バッジに `whenNotPrefixOf` を追加（2026-12-23）

- `$IndexDef.$badge` の `keys` 要素に `whenNotPrefixOf` を追加した。指定サブキーの値がその要素の値で始まるときは要素を省く。アンオースドロジカの4000系・4500系オートマトン（系統 `40` / `45`）のバッジと短縮リンクが、`404001` ではなく `4001` になる。`74x181` など既存のバッジは変わらない。
- **下流への影響**　`lib/graph/graph-badge.js` と `data/Works_UnauthedLogica/DataBases/db_type.json` を一緒に取り込む。古い `graph-badge.js` では宣言が無視され、`404001` のまま表示される。実データの宣言を確かめるテストは、2026-12-28 に `tests/data.schema-declarations.test.js` へ移した。

### AIHints の進捗判定を分割後の辞書に対応（2026-12-20、addon-ai-tag）

- `AI_Unready` の9件の明示値を `data/VarsDef/enum_Progress.json` に移した。AIHints の付与ツール、画像許可表の作成、R2 へのメタ投入は同じ `readMetaSync` で参照を解決する。フル同期では辞書の参照を検証してから既存の許可表を無効化する。

### フィールド別定義を VarsDef に分割し、辞書リンクと一覧表示を修正（2026-12-20）

- 全10本の `db_meta.json` で `General.$VarsDef` の各値を `{ "varsDefFile": "enum_Rarity.json" }` のような宣言に変更した。全体・各作品・共通資料・翻訳のルートから `VarsDef/` を引く。構造型23本、列挙型24本、リストと列挙リンク7本。NumberTales と FLInvestigator78 の `$Def_Relations` は `General` 直下から `General.$VarsDef` へ移動した。`db_type.json` と行辞書の `dictFile` は従来どおり。
- SW はカタログだけで足りる場合に辞書の取得を省く。辞書の取得は並行し、宣言順で合成したメタをリクエスト内で共有する。共通レイヤー用に `v1/layers/{References|Localization}/meta` を追加した。初回のキャラシートは取得ファイルが増えるため、[計測結果](./_work_in_progress/2026-12-20_progress_varsdef.md) に初回と再訪を分けて記録した。
- キャラシートは入れ子の `$EnumLink` で親名を解決し、残存レア度の作品固有表記を表示する。単一キーの直リンク作成時に全件を繰り返し検索する処理を省き、番号チップの文字色を変更した。
- **下流への影響**　SW、各クライアント、ツール、テストは新しい定義ファイルと一緒に取り込む。直接メタを読む利用者は [配置規則](./docs/schema-meta-processing.md#34-varsdef) に従って展開する。Node.js 用の `pkg/nodejs/vars-def.mjs` はクライアント・編集ツール・R2 投入にも必要。R2 へは投入時に展開したメタを従来と同じキーで保存する。
  - `pkg/**` を同期しない下流でも、`pkg/nodejs/vars-def.mjs` だけは `.sync/upstream.json` の `include` に足す。`tools/extract-palette.mjs` と複数のテストが `readMetaSync()` を import するため（`node:` 組み込みだけに依存する単独モジュール）。
  - `tests/sw.deftype.merge.test.js` は `pkg/nodejs/index.mjs`（`CreationsDBClient`）も import する。Node クライアントを持たない下流はこのテストを `exclude` し、クライアントとの照合だけを外した自前版を維持する。

### DB 一覧 API の存在確認を並列化し、会話シーンの実データ検査を分離（2026-12-18、#137 の点検より）

- `DataFetcher.listWorkDBs()`（`lib/sw-common.js`）の存在確認 `HEAD` を DB 間で並列にした。DB の並び順と、DB 内の候補ファイル名の優先順（`DB_File` → 既定名）は変えていない。2026-12-14 の点検で、本番の再訪時に DB 一覧 API（`/pages/v1/works/<作品>/db`）が未キャッシュの DB ごとに直列で `HEAD` を待ち 400〜440 ms かかっていた。ローカル配信で `HEAD` に 60 ms の遅延を足した計測（SW 制御下・5 回）で 461〜469 ms → 157〜164 ms。本番の効果はデプロイ後の定期点検で測る。
- `tests/data.scenes.test.js` から実データ前提の「ナンバーテールズに ref_Scene.json がある」を `tests/data.scenes-numbertales.test.js` へ分けた（`data.ai-image-policy-numbertales.test.js` と同じ形）。整合検査と純関数テストは作品に依存しない。
- 公開候補が 0 件のとき、従来名の再探索で非公開 DB や翻訳辞書が一覧に戻る不具合を修正。メタ欠損時の探索は維持した。`tests/sw.db-layer-routing.test.js` で両経路の並列性、順序、指定ファイルの通信失敗時の代替、除外対象に `HEAD` を送らないことを検証した。
- **下流への波及**: `lib/sw-common.js` と `tests/data.scenes.test.js` は通常の同期で取り込める。中流（JsonCharacterDB-Framework）は `tests/**` を include しているため、分割先の `tests/data.scenes-numbertales.test.js` もそのままでは取り込まれ、新しい名前で同じ失敗が出る（`Works_Sample` しか持たないため）。**`.sync/upstream.json` の exclude にこのファイルを足してから `npm run sync:update` を実行すること**（順序を逆にするとベンダーブランチに入る）。
- **favicon の扱い（2026-12-18 User 決定）**: 2026-12-13 に入れた公式サイトの favicon（Google S2 経由の `<link rel="icon">`）は最上流だけのもので、中流以降では導入しない。`pages/characters.html` / `pages/relations.html` は同期対象なので、中流は取り込みの merge でこの `<link>` を外し、中流の固有差分として持つこと（`asset-version` は上流値を採る）。中流が外せば下流には降りない。下流が独自に導入していた場合は下流側で外す（2026-12-18 時点で中流・下流とも未導入）。
- 12 月 8 日・11 日の同期手順と、命名の由来言語 `Origin` の変更日（`3fc74a4`）を該当欄で訂正した。下流では `tests/cloudflare-record-migration.test.js` も同期前に除外する。

### トップページを一枚の入口ページに作り替え（2026-12-18）

- `index.html` を全画面ヒーロー → 01 ENTRANCE（キャラシート・相関図・API）→ 02 WORKS → 03 API の構成にした。見出しは番号・英字・日本語の 3 段。ヒーローは画像を読み込まず、輪郭の「100」と作品略号のカードを重ねた装飾だけにした。
- 02 WORKS に載せるのは公式サイトのある 3 作品（ナンバーテールズ・運命線探偵78・獣爾騎兵）だけ。キャラシートの直リンクと公式サイトへのリンクを持つ。ほかの作品は出していない。
- `pages/lab-motion.js` にトップ専用の出現アニメ（`[data-reveal]`、`prefers-reduced-motion` では動かさない）と右端ナビの現在地表示（`aria-current`）を追加した。動かすのは opacity / transform だけ。
- フッターにライセンス（CC BY-NC 4.0）を明記した。`lab-theme.sass` の `.lab-home__*` を差し替えたので、`lab-theme.css` は VS Code で再コンパイルが必要。`index.html` の `lab-theme.css` / `lab-motion.js` は `?v=2026.12.18.1`。

### `roleplay-feat` を暫定の拡張ブランチにする（2026-12-13、運用ルール）

- `AGENTS.md`「ブランチ運用方針」に `roleplay-feat` の節を追加した。AI エージェント用スキルの新規実装と、ロールプレイプロンプト以外のテキスト生成・試演（`_decision_cards/`、スキル `persona-rehearsal`、#51 B・#135）は `roleplay-feat` で扱う。`addon-ai-tag` と同じく `develop` → `roleplay-feat` の一方向マージのみで、逆マージ（PR を含む）は当面行わない。
- ロールプレイプロンプト本体・`data/`・`pages/`・`lib/` と既存スキルの保守は `develop` のまま。指示書の変更も `develop` で行い、マージで `roleplay-feat` へ取り込む。`CLAUDE.md` の最小要点と生成物（`.github/copilot-instructions.md`）も更新した。

### GitHub Pages の表示不具合をまとめて修正（2026-12-13）

- エイリアス Index（例: 豹変系女子の `Drc_Alt`）が自前の辞書を持たないときは、主 Index から継いだ `$dict` で引き直す。「方角(別義): UN」が「北天 / Celestial-North」になる。データは変更していない。
- References レイヤーの DB では、作品 DataBases の `$IndexDef` よりレイヤー側の `$IndexDef` を優先する（`mergeWorkAndLayerTypeDef`）。作品別の語彙辞書のカードがリンクになり、直リンク（`?c=NumberTales/Vocabulary/Term_JP:…`）で詳細が開く。
- `*_DBLink` の参照先が 404（非公開作品・存在しない DB）を返したら、そのタグを隠し、全部隠れたらセクションも隠す。非公開作品の名前が「⇒ …（作品名）」の形で出ていた。通信失敗は従来どおり残す。
- References の詳細で「概要」が 2 回出ていたのを 1 回にした。DB 代表画像は `Works_ImagesDir` を読み終えてから解決する（第８界の地域文化辞書が 404 だった）。
- 一覧カード右上の Index バッジを廃止し、Index は下部のチップだけに出す。
- 相関図の区画ラベルが重なるときは、人数の多い区画のラベルを残して他を隠す（`pickVisibleLabels`、class `label-culled`）。隠れた区画名はホバーラベルと凡例で引ける。
- モバイル: `:hover` を `@media (hover: hover) and (pointer: fine)` に限定し、タップ時のハイライトを消し、タッチ環境の入力欄を 16px にした（iOS のフォーカス時拡大対策）。呼称の平文トークンは折り返す。
- スタイル: ギャラリー画像が `opacity: 0.7` のまま残る指定（存在しない疑似クラス `:loaded`）を削除し、画像の拡大を既存トークン（`--dur-base` / `--ease-out`）にそろえた。`0b078167` で途中まで欠けていた `.calling-tok--ref` / `.calling-tok--demo` の装飾を復元した。
- 3 ページに公式サイトの favicon（Google S2 経由）を設定した。`pages/characters.html` / `pages/relations.html` の `asset-version` を `2026.12.13.1` に上げ、`dblink.js` / `graph-layout.js` の import にもバージョンを付けた。
- 下流への申し送り: `pages/relations.js` は `lib/graph/graph-layout.js` の `pickVisibleLabels` を import する。片方だけ取り込むと相関図が開かないので、両方を一緒に更新すること。
- 創作基本資料（Reference DB）に `$IndexDef_Reference`（`Title_JP`）を追加した。カードがリンクになり、直リンク（`?c=NumberTales/Reference/Title_JP:…`）で詳細が開く。スカラー Index に `$alt`（主キーが空なら代替キーで識別）と `$langPair`（ピルに対訳を併記）を新設し、「資料名: ナンバーテールズ / NumberTales」のように出す。言語なしの `Title` で書かれた UnibyteLive の資料や、`Term_*` で書かれた FLI の資料も同じ Index で開ける。一覧と詳細の名前は、言語なしの `Title` を JP 側の最後の候補として扱う（UnibyteLive の資料が日本語表示でも英題になっていた）。`pages/characters.html` の `asset-version` は `2026.12.13.3`。
- 下流への申し送り: `data/References/db_type.json` の `$IndexDef_Reference` は、`$alt` / `$langPair` を読む `pages/characters.js` と一緒に取り込むこと。古い `characters.js` では FLI の資料がリンクにならず、対訳も出ない。

### 会話シーン DB の器を追加（2026-12-11、#51）

- ナンバーテールズの References に `#Ref_Scene`（`ref_Scene.json`、いまは 0 件）を追加した。場面が入るまで `DB_Hidden: true`・`AI_Optout: true`。
- 1 場面 1 レコードで、`SceneId`・`Participants_DBLink`・`Lines`（`$Def_SceneLine[]`）を持つ。台詞は話し手の `label_JP` / `label_EN` を接頭辞にして 1 行ずつ出す。
- キャラシートの詳細を先に表示し、表示中のキャラが登場する同じ作品の公開場面へ「登場する会話シーン」からリンクする。Scene DB が非公開のあいだは取得しない。表示言語の訳がない発言は収録済み本文を表示する。
- 入力の整合は `tests/data.scenes.test.js` が確かめる。詳しくは `docs/schema-meta-processing.md`「会話シーン」。
- 12 月 18 日に作品固有の存在検査を分離した。中流では同期前に `tests/data.scenes-numbertales.test.js` を除外し、共通の `tests/data.scenes.test.js` は取り込む。
- 下流への申し送り: フレームワークだけ取り込む場合も `lib/basic-renders/keyedDialogue.js` と `pages/characters.js` を一緒に更新すること（片方だけだと話し手の接頭辞が出ない）。

### ロールプレイプロンプトで方言・語尾の誇張を抑える（2026-12-11、#72）

- 4 作品のテンプレートの「口調の例」の直後に、方言・訛り・語尾・口癖を口調の説明と台詞例の範囲にとどめるよう促す一文を追加した。
- `roleplay:plan` / `write` / `check` が、台詞例が 0〜2 件、または 4 件以下で口調に方言・訛・語尾などの語があるキャラを `WARN[dialogue]` で知らせる。複数行の台詞も 1 要素 1 件で数える。警告だけで終了コードは変えない。

### 陣営・クラス・キャラクター名の原綴りを詳細に表示（2026-12-09）

- 陣営とクラスの `Origin`、キャラクターの `NameOrigin` と `FormalNameOrigin` を対応する名前に添える。クラスは所属で絞り込んだ辞書行から取得する。
- 英名・ラテン文字ベースの名称や和英共通のモデル名・型番には、登録されたキリル文字・ギリシャ文字の表記も添える。名前の補助表示に使う描画モジュールは、詳細画面のアセットバージョンとそろえる。

### 命名の由来を8名称に登録（2026-12-09）

- 共通・作品別の辞書および資料に、8名称の原綴りを登録した。アローナ港の由来は `Roma` と `Atena`、龍天国の由来は `LóngTiān`。
- 由来言語の選択肢に英語・イタリア語・ロシア語を追加した。フランス語のアクセント、ピンインの声調、ロシア語のキリル文字などは `OriginTerm` に原綴りで保持する。
- 共通資料の英訳11件を校正し、採否と後続候補を進捗ログに記録した。

### feat: 命名の由来言語 `Origin`（`$Def_TermOrigin` / `#List_OriginLang`）と `localize-proofread` の恒常運用 (2026-12-09)

- **背景**: `localize-proofread` のレーン C（命名由来）は、独語・仏語・拼音・羅語に由来する固有名詞の綴りを点検するが、由来を記録する器が無く、`Symphony.X(Zehn)` の括弧グロスや `Term_JPReading` に情報が散っていた。`_DE` のような言語サフィックスの追加は、`_JP`/`_EN` の 2 言語前提が `lib/` `pages/` `tools/` `pkg/` `tests/` に広く固定されている（`/_(JP|EN)$/` のコピー 8 箇所超・`{jp, en}` ラベルパック・UI トグル 2 値）ため 1,000 行級の改修になり、第三言語で表示するコンテンツも無いので見送った。
- **変更**:
  - `data/db_meta.json` `General.$VarsDef` に `#List_OriginLang`（de / zh / la / fr）と `$Def_TermOrigin`（`OriginLang`: `#ListIndex` + `$dict` / `OriginTerm` / `OriginReading_JP` / `OriginNote_JP/EN`、`$display.wrapper: "termOriginSummary"`）を追加。
  - `data/Localization/db_type.json` / `data/References/db_type.json` に `Origin`（`$Def_TermOrigin[]|#Null`、`section: basic`）を追加（Localization は `basicFields` にも列挙）。既存レコードへの値の記入は無し（候補提示のみ。記入は User）。
  - `lib/basic-renders/termOrigin.js`（新規）: `termOriginSummary` wrapper。`由来言語：原綴り（読み） — 補足` の 1 行整形。`pages/characters.js` / `pages/sw.js` で読み込み。
  - `.agents/skills/localize-proofread/SKILL.md`: レーン C が `Origin` を読み、記入候補を出す。「恒常運用」節（トリガー＝`data/**` の JP 本文・辞書・`Works_Summary` 更新、対象＝`git diff` の差分、判断台帳 `_work_in_progress/2026-10-07_localize-proofread-ledger.md`）を追加。`AGENTS.md` にも同旨の運用ルールを 1 項目追加。
  - docs: `docs/localization-en-rules.md` §9（`Origin` の形と運用）、`docs/schema-meta-processing.md` §4.5、`docs/wrapper-summary-registry.md`。
- **影響範囲**: `data/db_meta.json` / `data/Localization/db_type.json` / `data/References/db_type.json`（宣言のみ）/ `lib/basic-renders/termOrigin.js`（新規）/ `pages/characters.js` / `pages/sw.js`（import 1 行ずつ）/ `tests/pages.characters.ui-output.test.js`（1 件追加）/ `.agents/skills/localize-proofread/**`・`.claude/skills/**`（生成物）/ `AGENTS.md`・`.github/copilot-instructions.md`（生成物）/ `docs/**` / `_work_in_progress/`（判断台帳・進捗ログ）。SW のルーティング・`_enrichment` の形状・API は変更なし（`Origin` は他の `$Def_*` と同じく `wrapperSummaries` に載る）。
- **下流への申し送り**: `Origin` は `$Def_TermOrigin` を宣言した meta がある場合だけ描画される。フレームワークだけ取り込む下流は `lib/basic-renders/termOrigin.js` と `pages/*.js` の import を一緒に取り込むこと（片方だけだと wrapper 未登録で `Origin` が生値表示になる）。`_work_in_progress/` の台帳は本リポジトリ固有。

### 豹変系女子の `SemiPrimary` を `PrimaryUngirls` に改名（2026-12-09）

- DB の表示名を「一次創作(アンガールズ) / Primary(Ungirls)」に変更した。画像と配布用ロールプレイプロンプトを新しい DB 名のフォルダへ移し、`USE` へのキャラシート・画像参照を更新した。

### 相関図・画像参照・D1 再試行を改善（2026-12-08）

- #119 相関図の bootstrap で、参照先付き `_Jump` が無いレコードの処理を軽くし、typedef 由来の解決候補と wrapper の選択を DB 内で再利用する。Node の交互計測で bootstrap の中央値は 844 → 576 ms。API 応答と相関図の件数は一致した。[ブラウザでの計測結果](./_work_in_progress/2026-12-08_progress_issues-119-123.md)
- #121 画像名またはパスが空なら、次の有効な候補かプレースホルダーを表示する。カタログ画像が空配列の場合の例外も防ぐ。
- #122 D1 は元データに含まれる件数まで同一行を追加する。同じ SQL の再試行で `records` と全文検索が重複する問題を修正した。スキーマ移行は不要。過去の重複は通常の `--clean` 再同期で解消できる。
- **下流への波及**: 中流は `lib/`、`pages/`、`pkg/cloudflare/scripts/` と対応テストを取り込める。下流（RadianNs_SecondaryWorksDB）は `pkg/cloudflare/scripts/migrate-common.mjs` がないため、同期前に `tests/cloudflare-record-migration.test.js` を `.sync/upstream.json` の exclude に加える。#123 の判断カード試作は上流のローカル検証用。

### AIHints の構造的再同期 PR から整形だけの差分を除く（2026-12-06・addon-ai-tag）

- `.github/workflows/aihints-structural-resync.yml`: AIHints を持つ DB すべてへの Prettier 実行を削除した。AIHints と `Images_Appearance` を更新するツールが作った差分で PR を判定する。PR #112 ではこれにより、値が同じ NumberTales の 3 DB を再同期差分から外せる。
- `docs/ai-hints-usage.md`: `structuralSourceHash` は `_Commons` と `*_DBLink` で空欄を補った構造ソースで生成・比較することを §9.10 に明記した。

### AI API の許可表に Progress（`AI_Unready`）の判定を足し、CreationsAI と同じ範囲にそろえる（2026-12-05・addon-ai-tag）

- `pkg/cloudflare/scripts/build-ai-image-policy.mjs`: `$EnumDef_Progress` で `AI_Unready` と宣言された Progress のレコードを `records.allowed` から外し、そのレコード自身の画像・VRM も許可しない。判定は CreationsAI の `buildProgressUnreadySet()` と同じ（`AI_Unready` の boolean → 未宣言なら `isForSecondary === true`。どちらでもない段階があれば許可表を作らない）。参照先の画像へは権利の拒否だけを伝える。理由: CreationsAI のデータセットが外している進捗未成熟のレコードを、Worker の AI API が返していたため（User 判断・2026-12-05）。
- 影響: 実データで 356 レコードが外れる（運命線探偵 Primary 24・PrimaryDealer 10・MinorsDealer 20、アンオースドロジカ Primary 98・PrimaryMobs 14、ナンバーテールズ SelfSecondary 119・SemiPrimary 48・Primary 10・PrimaryHuman 1・SemiPrimaryHuman 2、獣爾騎兵 Primary 4、豹変系女子 PrimaryStabilities 3・SemiPrimary 3）。新たに許可されるものはない。画像は 491 → 477、参照は 501 → 486。`tools/sync-numbertales-art.mjs --check` の結果は変わらない。
- `tests/cloudflare-ai-image-policy.test.js` / `tests/cloudflare-ai-composite-index.test.js`: fixture に `$EnumDef_Progress` を足し、未成熟レコードの除外、参照先へ伝えないこと、宣言漏れで止まることを確かめる。実データ検査の SemiPrimary 266（notProceeded）・314（stillTentative）は除外側の期待へ移した。
- 下流への波及: なし（addon-ai-tag の AI API だけ）。反映には `cf-api-sync` の許可表再生成が要る。

### AI API の許可表で、作品・DB・カテゴリの `AI_Optout: null` を許可＋非推奨として扱う（2026-12-05・addon-ai-tag）

- `pkg/cloudflare/scripts/build-ai-image-policy.mjs`: 作品・DB・二次創作カテゴリの `AI_Optout` を三値で読む。`true` は従来どおり除外、`null` はレコードを許可したうえで画像を `discouragedPaths` に入れ、Worker が AIHints の `reference_images` から外す。`Works_Hidden` / `DB_Hidden` / `isPrivate` とレコードの `AI_Optout` は変えない。理由: develop で定義した `null`（非推奨・利用可）を、許可表が除外として読んでいたため（develop の同日項目「下流への波及」）。作品単位の `AI_Optout` も同じ合成に加えた。
- `tests/cloudflare-ai-image-policy.test.js`: DB の `null` を拒否と期待していた項目を、作品・DB・カテゴリの `null` が許可＋非推奨になる検査へ置き換えた（`'false'` / `0` の拒否は残す）。`tests/patch-aihints.gates.test.js`: カタログの `AI_Optout` は boolean か `null`、未整理二次創作 DB の除外は `DB_Hidden` で確かめる。
- `tools/patch-aihints.mjs` / `migrate-aihints.mjs` は `true` だけを拒否しており変更なし。仕様は `docs/aihints-spec.md`。
- 下流への波及: なし（addon-ai-tag の AI API だけ）。反映には `cf-api-sync` の許可表再生成が要る。CreationsAI が `null` を読めるようになってから push すること。

### ロールプレイ写しの同期ツールでクローンの場所をリポジトリごとに指定できるようにした（2026-12-06）

- `tools/sync-roleplay-consumers.mjs` に `--paths <JSON>` を追加した。`{ "paths": { "<dir>": "<クローンの場所>" } }` に載ったリポジトリは `--root` ではなくその場所を見る。省略時は Git 管理外の `tools/roleplay-consumers.local.json` があれば読む。2026-12-05 の移管でクローンが複数のフォルダに分かれ、`--root ..` だけでは届かなくなったため。
- 対応表 `tools/roleplay-consumers.json` の形は変えていない。`tests/sync-roleplay-consumers.test.js` に `paths` の検査を 1 件足した。
- **下流への波及**: `tools/` `tests/` `docs/` の変更。下流がこのツールを除外していなければ、ツールとテストを対で取り込むこと。

### 作品・DB・カテゴリの `AI_Optout: null` を非推奨として定義（2026-12-05）

- 作品・DB・二次創作カテゴリの `AI_Optout` に `null`（非推奨）を追加した。配下の素材は AI 利用を許可したまま、公式デザイン参照の自動選定から外す。画像/VRM フィールドの `null` と同じ意味で、層の合成は Strong Kleene の or（除外 `true` ＞ 非推奨 `null` ＞ 通常 `false`）。レコードの `AI_Optout` は従来どおり boolean のみ。
- `tools/patch-appearance-detail.mjs` は、作品・DB・カテゴリの `null` を不許可として扱わなくなった（レコードの `null` は不正として停止する）。
- `tests/ai-image-policy.test.js` に、`resolveAssetAIOptout` が trit-logic の `or` の畳み込みと全組み合わせで一致することと、作品・DB・カテゴリの `AI_Optout` が三値のどれかであることの検査を足した。
- データ: 運命線探偵 78 の Primary / PrimaryDealer / MinorArcana / MinorsDealer / UnprocessedDealer、アンオースドロジカの Primary / PrimaryMobs、豹変系女子の SemiPrimary / Regioministrators、ナンバーテールズの UnprocessedSecondary を `null` にし、各作品の画像フィールドへ `AI_Optout` を宣言した。`true` から `null` にした DB は、Progress が `AI_Unready` でないレコードから AI 向けに出る（運命線探偵 78 は Primary 10 件・PrimaryDealer 2 件）。
- **下流への波及（要取り込み）**: DB・カテゴリの `null` の読み方が下流でそろっていない。CreationsAI の画像の事前検証（`getImageRecordPolicy`）は `null` で停止し、テキスト側（`getAITrainingPolicy`）は許可として読む。addon-ai-tag の Worker 許可表（`build-ai-image-policy.mjs`）は除外として読む。`null` を非推奨（許可＋代表参照から除外）として読むよう、addon-ai-tag と CreationsAI を先にそろえてから、このデータを addon-ai-tag へ流すこと。計画と影響範囲は [進捗ログ](./_work_in_progress/2026-12-05_progress_ai-optout-trit.md)。

### AI API に非推奨の素材を残し、自動選定の公式参照から除く（2026-12-04）

- 許可表の `discouragedPaths` で `reference_images` を絞り、`patch-aihints.mjs` の候補選定にも共通の 3 値判定を使う。許可済みの `Images` と `VRMs` は API に残し、進捗・AI 生成の印は配信できる値に絞る。

### AI API の許可表と AIHints もネスト型 `$IndexDef` を複合キーで扱う（2026-12-04）

- `pkg/cloudflare/scripts/build-ai-image-policy.mjs`: 許可表の `records[<work>/<db>]` を、D1 `records` と同じ `resolveIdxSpec()` / `buildIdxValue()`（`migrate-common.mjs`）で作る。ネスト型の DB は `indexKey` をルート名（`Logic` / `Card` / `BeastType`）、新しい項目 `subKeys` を子の並び（`["LogicSeries", "Num"]`）にし、`allowed` / `denied` に複合トークン（`LogicSeries:74x,Num:181`）を載せる。フラット型は `subKeys: null` で値は変わらない。理由: 子 1 つ（`Logic.LogicSeries` の `74x`）で許可を記録していたため、同じ分類の別レコードの許可・拒否を取り違え得た（PR #102 の Copilot レビュー指摘「分類と番号を含む一意なインデックスを移行・単件取得・許可表で共通に扱ってください」）。
- `pkg/cloudflare/scripts/migrate-aihints.mjs`: D1 `aihints` の `idx_key` / `idx_value` も同じ規則で入れる（ネスト型は複合トークン。値が空のレコードは投入しない）。理由: 同上。子 1 つの値では `(work_key, db_name, idx_key, idx_value)` の一意索引で同じ分類の行が衝突していた。
- `pkg/cloudflare/ai-image-policy.js`: `aiRecordIndex()` を足し、`filterAIResponse()` がレコード本体を表の形に合わせて照合する（`subKeys` があれば複合トークン、無ければ従来のドット記法）。AIHints の行は D1 の `idx_value` をそのまま使う。`subKeys` の無い旧形式の表は従来どおり受け付け、形の壊れた `subKeys`（空配列・文字列以外）を持つ表は不明な表として 503 で閉じる。`idxScalar()` は Worker に `node:` の移行スクリプトを取り込めないため同じ規則を写しており、一致はテストで確かめる。
- `pkg/cloudflare/worker.js` `getAihintFromD1()`: `/api/ai/:work/:db/aihints/:idx` は `idx_value` の完全一致で引き、当たらず `:idx` が複合トークンとして読めるときは、ネスト型の DB（R2 の `$IndexDef` に子がある、または読めない）に限り、指定した子がすべて一致する 1 件を引く（`Num:181` だけでも可。複数一致は 409）。フラット型の DB は完全一致だけ。records の単件取得（2026-12-03 の項）と同じ規則。
- `tests/cloudflare-composite-index.test.js`: `develop` から取り込んだテストを `addon-ai-tag` でも通るようにした。API のプレフィックス（`/api/v1` / `/api/ai`）を実行時に判定し、AI API が要る許可表を `Name` で全件許可する形で用意する（`tests/cloudflare-search-errors.test.js` と同じやり方）。`develop` の Worker でもそのまま通る。
- 下流への波及: なし（`ai-image-policy.js` / `build-ai-image-policy.mjs` / `migrate-aihints.mjs` と AI API は `addon-ai-tag` だけ）。反映には `cf-api-sync` による D1 `aihints` と許可表の再生成が要る。再生成までは旧形式の表（`subKeys` 無し）のまま従来どおり動く。ネスト型の作品（獣爾騎兵など）で AIHints を分類の値だけ（`Mouse`）で引いていた利用者は、`Beast:Mouse` の形で引く。
- テスト: `tests/cloudflare-ai-composite-index.test.js`（新規。`aiRecordIndex()` と `buildIdxValue()` の一致・許可表の `subKeys` と複合トークン・旧形式の表・AI API の records / aihints の単件取得と 409・フラット型の完全一致）。仕様は `docs/aihints-spec.md`。

### AI API と AIHints の参照画像から AI 生成物と複数パスの相互参照の拒否を正しく扱う（2026-12-03）

- `pkg/cloudflare/scripts/build-ai-image-policy.mjs`: `Images.*` の `_DBCrossLinkPath` を `parseDbCrossLinkPath()` で読み、`_Work` だけで同じ作品の DB を指す書き方と `_IsoPath` の配列の全要素を物理画像へ解決する。拒否側のレコードの参照なら全要素を共有画像の拒否に数え、許可側の参照は全要素が許可されたときだけ `references` に載せる。理由: `_DB` と文字列の `_IsoPath` だけを読んでいたため、PR #98 で入った新しい書き方の参照が拒否から漏れ、AI オプトアウトの DB と同席する画像が AI API に残り得た（PR #102 の Copilot レビュー指摘）。
- 同スクリプト: AI 生成物（`isAIGeneration: true` / `Images_AIGeneration`。`_DBCrossLinkPath` は参照先フィールドの宣言も見る）の物理画像を、許可表の新しい項目 `generatedPaths` に載せる。`pkg/cloudflare/ai-image-policy.js` `filterAIResponse()` は `generatedPaths` の画像を AIHints の `reference_images` からだけ外す。`paths`（権利の許可）と `Images` の値は変えない。`generatedPaths` の無い旧形式の表は空の一覧として受け付け、形の壊れた一覧は不明な表として画像を除く。理由: AI 生成物は公式のデザイン参照に使わない決まり（PR #98）が、AI API の参照画像には効いていなかった（PR #102 の Copilot レビュー指摘）。
- `pkg/cloudflare/ai-image-policy.js` `filterAIResponse()`: レコードの `Images_AIGeneration` を、返す `Images` に残った値だけへ絞って渡す（`null` はそのまま、許可表が不明なら `{}`）。理由: 子キーが `*_PNGName` / `*_PNGPath` なので画像型の例を除く汎用の処理に掛かり、印が `{}` になって AI API の利用者が AI 生成物を見分けられなかった（PR #102 の Copilot レビュー指摘）。`VRMs_AIGeneration` は子キーが `*_VRMPath` で、`VRMs` と同じ経路をそのまま通るため変えていない。
- `tools/patch-aihints.mjs` `resolveImageInfo()`: AI 生成物の印が付いた画像を、AIHints の参照画像（コアフォルダ・arts・設定原画・年賀絵・設定原画の別版・カタログ・デザイン表）の候補に選ばない。年賀絵とデザイン表の配列は、印の無い先頭を代表にする。テストから呼べるよう export した。理由: 同上。
- 下流への波及: なし（`addon-ai-tag` の AI API と `tools/patch-*.mjs` だけ。いずれも下流で除外済み）。反映には許可表の再生成（`cf-api-sync`）が要る。既存データに AI 生成物の指定は無いので、再生成しても応答は変わらない。
- テスト: `tests/cloudflare-ai-image-policy.test.js`（`_IsoPath` の配列・`_Work` だけの DB 指定・複数パスの許可・`generatedPaths` の生成と旧形式／壊れた表・`Images_AIGeneration` の絞り込み）、`tests/patch-aihints.ai-generation.test.js`（新規。印の付いた画像の除外と未宣言フィールドの印）。

### AIHints の参照画像で、AI オプトアウトのキャラが同席する絵を新しい相互参照の書き方でも外す（2026-12-03）

- `tools/patch-aihints.mjs` `collectOptoutImageKeys()`: `Images.*` の `_DBCrossLinkPath` を `parseDbCrossLinkPath()`（`pkg/ai-image-policy.mjs`）で読むようにした。`_Work` だけで同じ作品の DB を指す書き方と、`_IsoPath` の配列の全要素を拾う。理由: `_DB` と文字列の `_IsoPath` だけを読んでいたため、PR #98 で入った新しい書き方の参照が集合から漏れ、AI オプトアウトの DB（例: `#DB_PrimaryHuman` の六花雙葉）と同席する `#DB_PrimaryMobs` の漫画コマ（`cmc_UAL_01-001` / `-002` / `-004`）が、許可された側のキャラの AIHints の参照画像に残り得た（PR #102 の Codex レビュー指摘）。
- 下流への波及: なし（`tools/patch-*.mjs` は下流で除外済み）。
- テスト: `tests/patch-aihints.optout-images.test.js`（`_Work` だけの DB 指定と `_IsoPath` の配列）。

### 二次創作ガイドラインの適用範囲を日英に反映（2026-12-05）

- 合意した比較例と作品別注釈の適用範囲を日英の本文に反映した。機械可読版にも11項目の日英の説明と、条件・説明を区別する注釈の分類を収録した。

### GitHub Pages に研究端末をモチーフにした共通テーマを適用（2026-12-05）

- トップ、キャラシート、相関図、擬似 API GUI の配色と書体を統一。英字の見出しと識別子は PenchantManufacture、和文見出しは源石ゴシックP Bold〜Heavy、日英の本文は源石ゴシックP Medium を使う。書体は WOFF2 で同梱した。
- キャラクター一覧にスクロール追従する DB タブを追加。詳細は左にポートレートとギャラリー、右に基本情報と説明を配置する。画面幅・高さが十分なときは 7:5 のパネル内で両欄をスクロールできる。狭い画面では画像・本文を縦に積み、サムネイルは横一列に並べる。
- 詳細ギャラリーで追加画像を開いた後とライトボックスを閉じた後のキーボードフォーカスを調整した。画像の取得に失敗した場合は代替表示を出す。
- 相関図の盤面を広げ、区画ラベル、ノードの数字と識別子、関係先と描画件数を読みやすくした。接続線のない層は画面幅に合うグリッドに整列し、狭い画面の少数焦点は中心ノードの近くに配置する。拡大・縮小・全体表示は盤面上に置き、狭い画面では設定を畳む。
- 相関図の進捗バーは作品別のスキーマと辞書の取得完了数を表示し、総量が未確定の処理では不定表示に切り替わる。作品・所属・分類のパンくずは URL と同じ辞書コードをバッジで表示する。所属辞書 42 件に `Faction_Code` がそろい、`r=NTS/100BL` や `r=NTS/RaisondetreCompany/NSQ` で開ける。
- 見出しと `Index_Badge` に短いスクランブル、詳細にスライドインを追加。動きを減らす OS 設定に対応する。件数が確定した一覧描画は、既存の描画バッチに合わせて進捗バーを更新する。
- 下流の UI に取り込む場合は `index.html`、`api/index.html`、`pages/` のテーマ・フォント・画面の変更を合わせて参照する。性能計測は [進捗ログ](./_work_in_progress/2026-12-05_progress_pages-design-renewal.md) に記録した。

### 二次創作ガイドラインの説明と注釈参照を機械可読版に残す（2026-12-05）

- `tools/build-ai-content-policy.mjs` が共通違反行為の前文と説明、表の項目ごとの日英の説明、セルと列と注釈本文の参照を `data/ai_content_policy.json` に出力する。共通違反行為⑤の公式設定との軽微な差に関する補足も配布データから参照できる。
- CreationsAI などの利用側は、既存キーに加えて `Detail_JP` / `Detail_EN` と `NoteRefs` を参照できる。日英のセル原文を出力し、段階と注釈参照の差を報告する。

### 誕生日カレンダーの Drive ミラー用スクリプトを `tools/mirror/` に追加（2026-12-05）

- ICS から events JSON を作る `convert-ics-to-events.mjs` と、Google ドライブ上の既存ファイルの中身を差し替える `drive-mirror-upload.mjs`（サービスアカウント・外部依存なし）を足した。スマホ版の誕生日カレンダーが読むミラーを、クラウドの定時実行から更新するためのもの。
- 現行 ICS の説明欄（`英名:` 書式）に合わせ、note は「作品/DB/英名/記念日/出典」以外の行とした。
- DB データ・ブラウザー表示・既存ツールは変更しない。下流への波及: なし。`docs/calendar-ics-spec.md` §5 に関連ファイルを追記した。

### 公開パッケージで強 Kleene の3値論理を検証（2026-12-04）

- 公開版 `@radiann-kswg/trit-logic` v0.1.0 の真理値表と不正入力を開発用テストで検証する。DB データやブラウザーでの動作は変更しない。
- `tests/trit.test.js` で真理値表の全組み合わせと型違いを確認する。

### AI 生成・進捗素材を公式デザイン参照の自動選定で非推奨にする（2026-12-04）

- 画像と VRM の `AI_Optout: null` を非推奨として扱う。AI 生成か進捗の印が付いた素材も同じ判定とし、利用除外を優先する。許可済みの非推奨素材は AI 向け API に残し、公式デザイン参照の自動選定から外す。
- `corefolderWip_VRMPath` と `mechaWip_PNGPath` に `AI_Optout: null` を宣言した。下流へ持ち出す場合は `pkg/ai-image-policy.mjs` の `resolveAssetAIOptout()` で判定できる。

### ナンバーテールズの制作途中のコアフォルダ VRM を登録（2026-12-04）

- NumberTales の `VRMs.corefolderWip_VRMPath`（`#VRMFilePath[]`）に、Primary DB の #5・#6・#23・#49・#57・#58・#75・#85 のモデルと同名の PNG サムネイルを登録した。型定義の `isWIP: true` と `isAIGeneration: true` により、キャラシートの「3Dアバター」に両方のバッジが表示される。
- 登録先は `VRMs/DB_Primary/corefolderWip/`。型・フラグ・DB レコード・ファイルの対応は `tests/data.shape.test.js` で検証する。

### 進捗画像の印（`isWIP` / `Images_WIP` / `VRMs_WIP`）を足す（2026-12-04）

- `pkg/ai-image-policy.mjs` に `validateWIPMarks()` / `isWIPAsset()` を足した。形は `isAIGeneration` と同じで、フィールド定義の `isWIP: true`（そのフィールドのファイルすべて）か、レコードの `Images_WIP` / `VRMs_WIP`（ファイル単位、元の文字列と完全一致）で示す。共通部分は `validateFlagMarks()` / `isFlaggedAsset()` にまとめた。
- `data/db_type.json` に `Images_WIP`、`Works_NumberTales` の typedef に `VRMs_WIP` を足した（`$enrich: false` / `$display.auto: false`）。`lib/data-common.js` `mergeFromLinkedRecord()` は、同じ DB のルート `_DBLink` で `Images` / `VRMs` を継承したとき `<key>_WIP` も一緒に引き継ぐ。
- `pages/characters.js` / `lib/section-renders/vrmViewer.js`: ギャラリー・ポスター・3D アバターに「進捗」/「WIP」バッジ（`.wip-badge`）を付け、AI 生成バッジがあればその後ろに置く。代替テキストの注記は「（AI生成・進捗）」とまとめる。`pages/characters.sass` にバッジの見た目を足し、`asset-version` を `2026.12.04.1` に上げた。
- 下流への波及: あり（`db_type.json` の宣言・`pkg/ai-image-policy.mjs`・`lib/data-common.js` の enrich・`pages/characters.js` の表示）。印の無い画像の表示は変わらない。
- テスト: `tests/ai-image-policy.test.js`・`tests/pages.characters.ui-output.test.js`・`tests/section-renders.vrmViewer.test.js`・`tests/enrich.dblink.jump.merge.test.js`。仕様は `docs/schema-meta-processing.md`。
- データ: UnauthedLogica の `mechaWip_PNGPath` に `isWIP: true` を足した（AI 生成かつ進捗として表示する）。

### アンオースドロジカのオートマトンにメカデザイン検討画像の欄を足す（2026-12-04）

- `data/Works_UnauthedLogica/DataBases/db_type.json` の `Images` に `mechaWip_PNGPath`（`#PNGFilePath[]`、`isAIGeneration: true`、表示名「メカデザイン検討(WIP・AI生成)」）を足した。画像は `Images/DB_<DbName>/mechaWip/<値>.png` に置く。理由: UnauthedLogica-GeneratorsAI のメカデザイン工程（第一〜第三工程）の出力を、AI 生成物かつ進捗絵として仮に収録するため。フィールド単位の宣言なので、この欄の画像はすべてサイトで「AI生成」と表示され、CreationsAI・GeneratorsAI は公式の設定画として参照しない。
- 下流への波及: あり（UnauthedLogica の typedef に画像欄が 1 つ増える）。既存レコードの値は変えていない。

### 台詞リストに評価（`TopicRank` / `dialogueRank`）を足す（2026-12-04）

- `data/db_meta.json` の `$Def_MotifCommentary` に子要素 `TopicRank`（`$EnumDef_Rank,$EnumLink|#Null`、`$display.role: "dialogueRank"`）を足した。`lib/basic-renders/keyedDialogue.js` は、この役割の子要素を見出しの後ろへ `ライフパス3［S］`（英語は `Life Path 3 [S]`）の形で付け、`hideText`（`#List_hideText` のコード）でマスクした評価は辞書ラベル（`判定不能` / `Unjudgeble`）で出す。本文が空でも評価があれば見出しだけの行を出す。理由: アンオースドロジカの人形兵ゼロイドへ、数字の吉凶を流派別・総合の SABC で載せるため（数値は `$EnumDef_Rank` の値で持ち、本文は User が書く）。
- ロールプレイプロンプトでは、本文の無い評価だけの要素は従来どおり省く（`isBodylessDialogueItem()`）。生成済みのプロンプトは変わらない。
- 下流への波及: あり（`db_meta.json` の `$Def_MotifCommentary` の仕様・`lib/basic-renders/keyedDialogue.js` の整形）。`dialogueRank` を宣言しない台詞リストの表示は変わらない。
- テスト: `tests/keyedDialogue.render.test.js`（評価の見出し・本文との連結・hideText・評価も本文も無いとき）。仕様は `docs/wrapper-summary-registry.md` と `docs/schema-meta-processing.md`。

### D1 のインデックスをネスト型 `$IndexDef` で複合キーにする（2026-12-03）

- `pkg/cloudflare/scripts/migrate-common.mjs` に `resolveIdxSpec()` / `buildIdxValue()` を足し、`migrate.mjs` が D1 `records` へ入れる `idx_key` / `idx_value` を変えた。ネスト型 `$IndexDef` の DB は `idx_key` をルート名（`Card` / `Logic`）、`idx_value` を `$slot` を除く子を宣言順に並べた複合トークン（`LogicSeries:74x,Num:181`）にする。フラット型（NumberTales 等の `Num`）は変わらない。理由: 子 1 つ（`#IndexListKey`）だけを `idx_value` にしていたため、ネスト型の全 DB で値が重複していた（UnauthedLogica `#DB_PrimaryMobs` 13 件が `74x`、同 `#DB_Primary` 98 件が `AttackerZeroid`、FLInvestigator78 `#DB_Primary` 12 件が `Major` など）。単件取得が別のレコードを返し、`?idxKey=Card.Num` のような子の指定は当たらなかった（PR #102 の Codex レビュー指摘）。
- 複合トークンの値の `,` / `:` / `%` はパーセント表記（`%2C` / `%3A` / `%25`）にし、移行を止めない（`--clean` の後に止まると D1 が部分的に空になるため）。子が配列なら要素 1 つのときその要素、`{ value }` なら `value` を使い、識別に使えない子は省く。
- `pkg/cloudflare/worker.js`: `/records/:idx` は `:idx` が複合トークン（`LogicSeries:74x,Num:181`）として読めるとき、指定した子がすべて一致する候補を DB 全体で数え、1 件に決まるときだけ返す（部分一致。複数一致は 409）。0 件なら `:` を含むフラット型の文字列インデックスとして完全一致で引き直す。複合トークンとして読めない値は従来どおり完全一致で、見つからず `:` を含むときは 400（形式の崩れ・同じ子の重複指定）。`?idxKey=<root>.<子>` は値を子の値としてそのまま扱い（`:` を含んでも複合トークンと解釈しない）、完全一致（旧形式の D1）か子 1 つの部分一致で引く。D1 のテーブル定義は変えていない（列の中身だけが変わる）。
- 反映: `develop` へのマージで `.github/workflows/cf-api-sync.yml` が Worker のデプロイと R2/D1 の再同期を自動で行う。push で D1 を同期する run は、`data/**` だけの変更でも必ずその commit の Worker を先にデプロイし、デプロイの成功を待ってから同期するようにした（D1 が先に変わると旧 Worker がネスト型 DB の単件取得で 404 を返すため。前の run のデプロイが失敗・実行中でも、同期する run が自分でデプロイする。デプロイが失敗したときは同期しない）。新しい Worker は古い D1 に対しても従来の完全一致で動く。
- Worker は索引の形を R2 の作品別 `db_type.json`（`$IndexDef_<Db>` → `$IndexDef`）で決める。フラット型の DB は `:` を含む値も完全一致だけで引き、ネスト型の DB で `?idxKey=` にルート以外を付けたときはその名前の完全一致だけで引く。ネスト型の DB で D1 に複合トークンの行が無いとき（`addon-ai-tag` の同期が旧形式で書き戻した場合）は、D1 の公開行（`is_private = 0`）の本体を読んで同じ部分一致で引く（R2 は読まないので、D1 の非公開化を迂回しない）。
- `cf-api-sync.yml`: run 全体に `concurrency`（`cancel-in-progress: false`）を付け、後の push の run が前の run のデプロイと同期の間に割り込まないようにした。push のたびにその commit の Worker をデプロイし、R2/D1 の同期は「最後に成功した push の run」の commit からの差分に `data/**`・`pkg/cloudflare/scripts/**`・`schema/**`・`worker.js` の変更があるときだけ行う（置き換わって走らなかった run の変更も拾う。基点より後に、同期のステップまで進んで成功しなかった run があれば、本番が途中まで書き換わっている可能性があるので差分が無くても同期する（置き換わって未実行のままキャンセルされた run は数えない）。`wrangler.toml` だけの変更では同期せず、AI 許可表を無効化しない）。
- 下流への波及: あり（`pkg/cloudflare/` の同期スクリプト・Worker の単件取得）。`addon-ai-tag` の同期（`migrate-aihints.mjs` / `build-ai-image-policy.mjs`）は D1 を旧形式で書く。本変更のマージ後に `develop` を `addon-ai-tag` へマージし、両方が同じ形式を書くようにする（それまでは上の D1 本体の照合で複合トークンの単件取得が動く）。
- テスト: `tests/cloudflare-composite-index.test.js`（トークンの組み立て・実データのネスト型 DB で `idx_value` が一意・Worker の単件取得）。仕様は `docs/api-sw-spec.md` と `pkg/cloudflare/README.md`。

### 継承した画像の作者クレジットを落とさない・`wrapper-common.js` のキャッシュ対策（2026-12-03）

- `lib/data-common.js` `EnrichmentProcessor.mergeFromLinkedRecord()`: 同じ DB のルート `_DBLink` で `Images` / `VRMs` を参照先から穴埋めしたとき、`<key>_AIGeneration` に加えて `<key>_Credits`（`Images_Credits`）も一緒に引き継ぐ。条件は印と同じで、継承先が空値か `{}` のときだけ、クレジットだけの継承はしない（`$enrich: false` のまま）。理由: 画像を継承すると依頼画像の作者表記と「CC BY-NC 対象外」の注記が落ちていた（PR #102 の Copilot 指摘）。`_enrichment` の出力形状は変えていない。
- `pages/characters.js`: `lib/wrapper-common.js` の import に `asset-version` と同じクエリ（`?v=2026.12.03.4`）を付け、`pages/characters.html` の `asset-version` を `2026.12.03.4` に上げた（`characters.js` 自体も新しい URL で読み直させるため。Copilot 指摘）。理由: PR #99 で足した `formatImageCredit()` は `wrapper-common.js` にあり、キャッシュに古いモジュールが残るとクレジットと注記が出ない（PR #102 の Copilot 指摘）。`wrapper-common.js` を import しているのは `characters.js` だけなので、二重読み込みにはならない。
- 下流への波及: あり（`lib/data-common.js` の enrich・`pages/characters.js`）。
- テスト: `tests/enrich.dblink.jump.merge.test.js`（`Images_Credits` の継承・自前の画像を持つとき）。

### 台詞の「本文なしの枠」の判定をキー付きの台詞リストに限る（2026-12-03）

- `tools/roleplay/render.mjs` の `isBodylessDialogueItem()` / `isEmptyForBlock()` に、台詞リストのキー項目名（`$display.role: "dialogueKey"`）を渡す引数を足した。要素がそのキー項目に値を持つときだけ「本文の入っていない枠」とみなし、キー項目名が渡されないときは判定しない。`tools/build-roleplay-prompts.mjs` の `buildVars()` が、`keyedDialogueSummary` のコンテナから集めたキー項目名を合成変数 `__dialogueKeyNames` に載せる。理由: `value` キーの有無だけで台詞と判定していたため、`Height_cm: [{ value: null, about_JP: '不詳' }]` のような通常の `{value, about}` 配列も空扱いされ、条件ブロックごと消え `{{#each}}` でも反復されなかった（PR #102 の Copilot 指摘。PR #100 で入った判定）。
- 生成済みのロールプレイプロンプトは変わらない（`node tools/build-roleplay-prompts.mjs --check` で changed=0）。
- 下流への波及: あり（`tools/roleplay/` の判定）。`isBodylessDialogueItem()` / `isEmptyForBlock()` を直接呼ぶ場合は、キー項目名を渡さないと枠の判定をしなくなる。
- テスト: `tests/roleplay-render.test.js`（`Height_cm` の補足が残ること・キー項目名を渡さないとき）。`docs/roleplay-prompt-generation.md` に判定の範囲を書いた。

### AI 生成物の指定と `_DBCrossLinkPath` の許諾確認を PR #98 のレビュー指摘に合わせて直す（2026-12-03）

- `tools/patch-appearance-detail.mjs`: `_DBCrossLinkPath` の根拠で、参照先として指定した DB（`_Work` を DB 名として読んだ場合を含む）の上位拒否（`Works_Hidden` / `AI_Optout` / `DB_Hidden` / カテゴリ既定）も確認するようにした。理由: 拒否された DB を指定し、`_IsoPath` の親相対パス（`../../DB_Primary/...`）で許可 DB の画像へ戻ると、実体の DB だけを確認して根拠として受理していた（Copilot 指摘）。
- `lib/data-common.js` `EnrichmentProcessor.mergeFromLinkedRecord()`: 同じ DB のルート `_DBLink` で `Images` / `VRMs` を参照先から穴埋めしたとき、参照先の `Images_AIGeneration` / `VRMs_AIGeneration` も一緒に引き継ぐ。印だけの継承はしない（`$enrich: false` のまま）。継承先の印が中身の無いオブジェクト（`{}`）のときも「印なし」とみなして参照先の印を引き継ぐ。理由: 画像を継承しても印が落ち、AI 生成の画像がバッジ無しで表示されていた。`{}` の印も、空値の判定が配列・文字列しか見ていなかったため同じ症状になっていた（どちらも Copilot 指摘）。`_enrichment` の出力形状は変えていない。
- `pages/characters.js` `isAIGeneratedAssetValue()`: フィールド宣言を受け取り、宣言の無いフィールドはファイル単位の印があっても `false` を返す（`pkg` の `isAIGeneratedAsset()` と同じ規則）。ギャラリーの未宣言キーのフォールバックと VRM カードが対象。未宣言キーでも `_DBCrossLinkPath` の参照先フィールドの宣言は読む（Copilot 指摘）。
- `pkg/ai-image-policy.mjs` `isAIGeneratedAsset()`: オプション `resolveTargetFields`（参照先 DB の合流済み `<container>.$type` を返す関数）を足し、渡されたときは `_DBCrossLinkPath` の参照先フィールド（`_Field`、省略時は参照元と同名）の `isAIGeneration: true` も見る。参照先は DB だけを指してレコードを特定しないため、参照先レコードのファイル単位の印は辿れない（`docs/schema-meta-processing.md` に記載）。オプションを渡さない呼び出しの結果は変わらない（Copilot 指摘）。
- `pages/characters.js` `buildImageGallery()`: PR #99（依頼イラスト欄と画像別クレジット）と合わせ、ギャラリーの画像はクレジット（`formatImageCredit()`）と「AI生成」の印（`isAIGeneratedAssetValue()`）を両方持つ。クレジットは `_DBCrossLinkPath` の展開後も元の値で引く。`data/db_type.json` は `Images_AIOptout` → `Images_AIGeneration` → `Images_Credits` の順に並べた。両 PR が同じ値に上げていた `pages/characters.html` の `asset-version` を `2026.12.03.2` に上げ直した。
- `pages/characters.js` `getAssetContainerFieldDefs()`: `Images` / `VRMs` の子フィールドを、作品 typedef とグローバル typedef の両方から集める（作品側が先）。同じフィールドが両方で宣言されていても、どちらかに `isAIGeneration: true` があれば AI 生成物として扱う（`pickAssetFieldDecl()` / `isAIGeneratedAssetWithTypeDefs()`。ギャラリーの `extractImageFields()` も同じ規則で重複宣言の印を合わせる）。理由: 作品側の宣言だけを見ていたため、グローバル側だけに宣言した VRM や、作品側で印を付けた画像フィールドがグローバル側の印の無い宣言に上書きされ、バッジが出なかった（`pkg` の `isAIGeneratedAsset()` は両方を合流していた。Copilot 指摘）。
- `pages/characters.js`: 本 PR で公開 API が増えた `lib/section-renders/dbcrosslinkpath.js` と `vrmViewer.js` の import に `asset-version` と同じクエリを付け、`resolveDBCrossLinkPathAll()` が無い古いモジュールでは `resolveDBCrossLinkPath()` の 1 件に戻る。`pages/characters.html` の `asset-version` を `2026.12.03.3` に上げた。理由: キャッシュに古いモジュールが残ると、新しい `characters.js` が存在しない関数を呼んで画像欄ごと落ちる（Copilot 指摘）。
- 下流への波及: あり（`pkg/ai-image-policy.mjs` の任意オプション・`lib/data-common.js` の enrich・`pages/characters.js` の表示・`tools/patch-appearance-detail.mjs`）。既存データに AI 生成物の指定は無いので、取り込んでも表示は変わらない。
- テスト: `tests/patch-appearance-detail.test.js`（拒否 DB を `_Work` で指定した参照）、`tests/enrich.dblink.jump.merge.test.js`（`Images` / `VRMs` の印の継承・継承先の印が `{}` のとき・自前の値を持つとき）、`tests/pages.characters.ui-output.test.js`（未宣言キーの印・作品とグローバルの重複宣言・VRM 宣言の合流）、`tests/ai-image-policy.test.js`（`resolveTargetFields`）。

### D1 同期で DB の日本語名を `DB_Label_JP` から読む（2026-12-03）

- `pkg/cloudflare/scripts/migrate.mjs` が D1 の `dbs` へ入れる DB 名を、`DB_Label_JP` を優先し、無ければ旧形式の `DB_Label` を読むようにした。理由: カタログの日本語名は `DB_Label_JP` に書く形式へ移っており、`DB_Label` だけを読むと再同期後の `/api/v1/<work>/dbs` が日本語名の代わりに `#DB_<DbName>` を返していた（PR #98 の Copilot レビュー指摘。`#DB_PrimaryHuman` で表面化）。
- 下流への波及: あり（`pkg/cloudflare/` の同期スクリプト）。`DB_Label` だけを持つカタログの結果は変わらない。反映には R2 / D1 の再同期が要る。

### AI 生成物の指定（`isAIGeneration` / `Images_AIGeneration` / `VRMs_AIGeneration`）と「AI生成」表示（2026-12-03）

- AI で生成した 2D 画像・3D モデルを示す指定を足した。フィールド定義（`Images.$type[*]` / `VRMs.$type[*]`）の `isAIGeneration: true` はそのフィールドのファイルすべて（`_DBCrossLinkPath` の値を含む）、レコードの `Images_AIGeneration` / `VRMs_AIGeneration` はファイル単位（形は `Images_AIOptout` と同じ「フィールド名 → 元の文字列値の配列」）。指定の無いファイルは AI 生成物として扱わない。理由: 作者（サークル主）の判断で、アンオースドロジカのメカデザインラフなど AI で作った絵・3D を公式の設定画と見分けられるようにし、CreationsAI・GeneratorsAI がそれを公式のデザイン参照に使わないようにするため。`AI_Optout`（権利軸）とは別の軸で、AI 利用の許否には使わない。
- typedef: グローバル `data/db_type.json` に `Images_AIGeneration`、`data/Works_NumberTales/DataBases/db_type.json` に `VRMs_AIGeneration` を宣言した（どちらも `#Object|#Null`・`$enrich: false`・`$display.auto: false`）。
- `pkg/ai-image-policy.mjs`: `validateAIGenerationMarks`（型・未宣言フィールド・元の値に無い文字列を拒否）と `isAIGeneratedAsset` を export した。`isAIGeneratedAsset` は、渡した `fields` にそのフィールドの宣言が無ければ、ファイル単位の印があっても `false` を返す（スキーマ未取得で `fields` が空のときも同じ）。`Images_AIOptout` の検証と共通の `validateAssetMarks` に寄せた。`validateImageOptouts` / `isImageOptedOut` の挙動は変えていない。
- 表示（`pages/characters.js` / `lib/section-renders/vrmViewer.js` / `pages/characters.sass`）: ギャラリーの画像（「さらに表示」で足した分を含む）とポスター画像の左上、3D アバターのカードの起動ボタン側の先頭に「AI生成」バッジを出し、拡大表示のキャプション、ギャラリー画像・拡大画像・ポスター画像の代替テキストに「（AI生成）」を足す（キャプションが無いときも注記は 1 回だけ）。`vrmViewerSection` は helper `isAIGeneratedVrmAsset` / `createAIGenerationBadge` を受け取り、無ければバッジを出さない。`_DBCrossLinkPath` の値は、参照元フィールドの宣言・ファイル単位の印に加えて、参照先フィールドの `isAIGeneration` も見る（参照先の宣言だけでもバッジが付く。PR #98 の Codex レビュー指摘）。一覧のサムネイルと `AppearanceDetail` / `TailsUnit` の部位図は対象外。`pages/characters.html` の `asset-version` を `2026.12.03.1` に上げた。判定はレコードと typedef の読み取りだけで、ネットワーク要求は増えない。
- ドキュメント: `docs/schema-meta-processing.md`（指定形式と表示）、`docs/third-party-policy.md` §3.2（AI 生成物の扱い）、`docs/wrapper-summary-registry.md`（`vrmViewerSection` の helper）、`AGENTS.md`（運用ルール）。
- 下流への波及: あり（`data/db_type.json` の typedef・`pkg/ai-image-policy.mjs` の export・`lib/section-renders/vrmViewer.js` の helper 契約・`pages/characters.js` の表示）。既存データに指定は無いので、取り込んでも表示は変わらない。CreationsAI の `scripts/build-dataset.js` は、AI 生成物を参照画像（`preferred_reference_images` など）から外す追従が要る。
- テスト: `tests/ai-image-policy.test.js`（フィールド単位とファイル単位の合成・VRMs・型の拒否・全作品 DB の指定値の検証）、`tests/section-renders.vrmViewer.test.js`（バッジの位置と helper が無いとき）、`tests/pages.characters.ui-output.test.js`（ギャラリー・ポスター・フィールド単位・`_DBCrossLinkPath` の参照先の宣言・指定なし）。

### アンオースドロジカの人間のキャラクターを `#DB_PrimaryHuman` へ分ける（2026-12-03）

- 零零（`Model.Num: "0"`）・零百（`"00"`）・六花雙葉（`"Q"`）を `data/Works_UnauthedLogica/DataBases/db_Primary.json` から新しい `db_PrimaryHuman.json` へ移し、作品別 `db_meta.json` に `#DB_PrimaryHuman`（`AI_Optout: true`・「一次創作(人間)」/「Primary (Human)」）を足した。理由: 作者（サークル主）の判断で、ナンバーテールズと同じく種族が人間のキャラクターを別の DB に分けるため。六花雙葉の漫画 2 枚は `Images/DB_PrimaryHuman/comics/` へ移した。
- 他作品からの参照（豹変系女子の `db_Primary.json` / `db_SemiPrimary.json`、スターダストVSカレイドスコープの `db_PrimaryKaleidoscope.json`）の `_DB` を `PrimaryHuman` へ変えた。これらのキャラシートの直リンクは `?c=UnauthedLogica/PrimaryHuman/...` になる。
- 下流への波及: データとテストのみ（フレームワークの変更なし）。R2 / D1 の再同期と `addon-ai-tag` への取り込みが要る。

### `_DBCrossLinkPath` で `_IsoPath` の配列と `_Work` だけの DB 指定を読めるようにする（2026-12-03）

- typedef `data/db_type.json` の `$Def_DBCrossLinkPath` を変えた。`_IsoPath` を `#PNGFilePath|#PNGFilePath[]` にし、1 つのラッパーで複数の画像を指せるようにした。`_DB` を `#String|#Null` にして `$fallbackFrom: "_Work"` を宣言し、`_DB` を省いて `_Work` だけを書いた参照を「現在作品の DB 名」として読むようにした。`#Works_` / `Works_` で始まる値は作品名なので読み替えず、読み替えた DB が現在作品の `db_meta.json` の `Databases` に無ければ解決しない（作品名の書き間違いを DB として扱わないため）。理由: アンオースドロジカの六花雙葉が、同じ作品の `#DB_PrimaryMobs` の漫画 3 ページを `{ "_Work": "PrimaryMobs", "_IsoPath": [...] }` の形で参照しており、作者がこの書き方を正としたため。新しい typedef キー `$fallbackFrom` は `docs/schema-meta-processing.md` §4.5 に記載。
- 読み方を 3 か所で同じ規則にした: クライアント `lib/section-renders/dbcrosslinkpath.js`（`extractCrossLinkEntry` の戻り値に `isoPaths` と `dbFromWork` を追加、`resolveDBCrossLinkPathAll` を新設、ctx に `hasTargetDB` を追加）、SW `lib/data-common.js`（`parseDbCrossLinkPathEntry` を新設、`EnrichmentProcessor.hasCrossLinkTargetDB` / `fetchCrossLinkWorkMeta` を追加）、Node `pkg/ai-image-policy.mjs`（`parseDbCrossLinkPath` を export）。`tools/patch-appearance-detail.mjs` は Node の parser を使い、配列の参照は指す画像のすべてが許可され実在するときだけ根拠にする。参照先の DB が作品のカタログに無ければ（`_Work` を DB 名として読んだ場合を含む）、親相対パスで掲載済み DB の画像を指していても拒否する。これまでの tool は `_DB` の無い参照で「画像の横断参照が不正です」を投げていた。
- `_enrichment.images` の出力形状: `_IsoPath` が配列のとき 1 パスにつき 1 件を追記し、`path` は `Images.<field>[i]._DBCrossLinkPath._IsoPath[j]`（j は元の配列位置。このパスで元のレコードをたどれる）。単一文字列の `_IsoPath` は従来どおり 1 件で `path` も変わらない。`pages/characters.js` のギャラリーは 1 パスにつき 1 枚を並べ、キャプションの `(i/n)` も展開後の枚数で数える。
- 下流への波及: あり（`data/db_type.json` の typedef・SW の `_enrichment.images` の形状・`lib/section-renders/dbcrosslinkpath.js` の公開 API・`pkg/ai-image-policy.mjs` の export・`pages/characters.js` の表示）。既存データ（単一文字列の `_IsoPath` と `_DB` 指定）の解決結果は変わらないので、取り込みは任意。CreationsAI の `scripts/build-dataset.js` は独自の `resolveDbCrossLinkPath` を持つため、`parseDbCrossLinkPath` へ寄せる追従が要る。
- テスト: `tests/enrich.dbcrosslinkpath.test.js`（配列・`_Work` の読み替え・カタログ確認・作品名の書式・クライアントと pkg の読み方の一致）、`tests/patch-appearance-detail.test.js`（配列と `_Work` だけの参照の許諾確認）、`tests/data.shape.test.js`（typedef の宣言）。

### アンオースドロジカのモブ種族 DB の AI オプトアウトを外す（2026-12-03）

- `data/Works_UnauthedLogica/DataBases/db_meta.json` の `#DB_PrimaryMobs.AI_Optout` を `true` から `false` に変えた。理由: 作者（サークル主）の判断で、7274オートマトン（例: 7274IS181:アリス）のメカデザインラフを GeneratorsAI の OpenAI / Gemini パイプラインで生成できるようにするため。`#DB_Primary`（人形兵ゼロイドほか）は `true` のまま。
- 権利軸の JSON なので develop を正典とし、`addon-ai-tag` へは通常の一方向マージで取り込む。CreationsAI の `ai_training.allowed` は、取り込みと再ビルドの後にレコード単位の判定（`isPrivate`・Progress の `AI_Unready` など）を経て決まる。
- 下流への波及: データのみ（フレームワークの変更なし）。

### 依頼イラスト欄（AI 除外）と画像別クレジット表示を追加（2026-12-03）

- `Works_NumberTales` の `Images` に `commissioned_PNGPath`（依頼イラスト（他作家）、`AI_Optout: true`）を追加した。他作家へ依頼して納品された作品を、取り決めで掲載できるものだけ縮小版で載せる欄。CC BY-NC 4.0 の対象外。
- グローバル `db_type.json` にレコードの `Images_Credits`（`#Object|#Null`、`$enrich: false` / `$display.auto: false`）を追加した。形は 画像フィールド名 → 元の値 → `{ Artist_JP, Artist_EN, URL }`。
- `lib/wrapper-common.js` の `CharacterValueWrapperRegistry` に built-in helper `formatImageCredit()` を追加し、`pages/characters.js` のギャラリーはその戻り値をキャプションへ連結するだけにした（main code / subscript 分離原則）。キャプションには作家名・作品 URL・「CC BY-NC 対象外」が付く。`pages/characters.html` の asset-version を 2026.12.03.1 に上げた。
- `db_Primary.json` の 1・6・24・57・61 に `commissioned_PNGPath` の値とクレジットを入れ、縮小版 12 枚を `Images/DB_Primary/commissioned/` に置いた。61 は納品された 3 枚のうち 1 枚目だけを載せる。`tests/data.commissioned-credits.test.js` が `commissioned_PNGPath` の全値にクレジットがあることを、`tests/pages.characters.image-credits.test.js` がキャプションの表示を確かめる。
- 下流への波及: `lib/wrapper-common.js` のレジストリへの helper 追加、`pages/characters.js` の表示仕様（クレジットが無ければ従来どおり）と `db_type.json` の宣言追加。下流で取り込むと、`Images_Credits` を持つレコードでだけキャプションが変わる。

### ナンバーテールズの「数秘についての語り」に Topic を入れ、本文が空の枠をロールプレイプロンプトに出さない（2026-12-03）

- `NumerospecStats.MotifCommentaries` に、`NumerospecStats` を持つ Primary 102 件・SemiPrimary 14 件・PrimaryHuman 2 件（計 118 件）の `Topic` / `TopicValue` を入れた（計 504 項目）。どの `Topic` を持つかは、CheatSheet-of_Numbers（`bf412b0`）の『数秘・占術・文化のいわれ』にその番号の項目があるかで決めた。数秘術・エンジェルナンバー・ヘブライ数字は全番号に付き（ヘブライ数字は 1〜999 のみ）、ゲマトリア・吉凶・伝承・語源・番号のいわれ・語呂・創作作品は項目がある番号だけに付く。ライフパス・ソウルナンバーは番号から決まらないため入れていない。数字（`PlainNumber`）は、番号が数字だけでない 8 件に、User が示した成り立ちだけを入れた。
- `TopicValue` は、数秘術が還元値（11 / 22 / 33 で止める。0 は還元しないので null）、ヘブライ数字がヘブライ数字の表記と各文字の名前・字義（例: `נ״ז（ヌン＝蛇/魚・ザイン＝武器）`）、ほかは番号そのもの。字義は en.wikipedia「Phoenician alphabet」の文字表から取り、別説は「/」で並べた（User 判断）。
- 番号が数字だけでないレコードは、User が示した意図に合わせた。`3x11` はマスターナンバーとしての 33 で、数秘術の還元値 33 がそのまま当たる。`777.Jackpot` は 777 の分類に、番号のいわれ `777（ジャックポット）` と数字 `㐂` を足した。`222A` は 222 の分類に数字 `2×111`、`222B` は数字 `2が3つ`、`216-cub` は 216 に数字 `6³`、`64-sxp` は 64 に数字 `2⁶, 4³, 8²` を足した（2⁶ に通じる 64 ビットの番号のいわれは元からある）。`000` と PrimaryHuman の `00` は零を 3 桁・2 桁で書いた数として、エンジェルナンバーを `000` / `00` と書き、伝承・語源は 0 のものを使い、数字 `000（千）` / `00（百）` を足した。PrimaryHuman の `0` は数字としての零で、数字 `0（零）` を足した。`67-old` / `2-alt` / `10-alt` は 67 / 2 / 10 として扱った。
- 解説本文（`value_JP` / `value_EN` / `about_JP` / `about_EN`）は null のまま。User が手入力する。チートシートの本文は CC BY-SA 4.0 で本リポジトリ（CC BY-NC 4.0）と互換しないため、分類と計算値だけを使い本文は転記していない。2026-08-20 の「レコードへの空の器の事前挿入は行わない」は、この User 依頼で上書きした。
- `tools/roleplay/render.mjs` に `isBodylessDialogueItem()` / `isEmptyForBlock()` を追加した。本文の入っていない台詞の枠は `{{#each}}` で反復せず、枠しか無いリストは条件ブロックでも空とみなす。理由: 枠だけを入れると、ロールプレイプロンプト 100 件に中身の無い「数秘についての語り」の見出しが足されていた。キャラシート UI（`pages/characters.js`）は本文の無い要素を元から出さないので変更なし。
- `tests/roleplay-render.test.js` に枠の判定と条件ブロックのテストを追加し、`docs/roleplay-prompt-generation.md` に枠の扱いを書いた。
- 下流への波及: データは `addon-ai-tag` へ通常のマージで流れる。生成済みのロールプレイプロンプトは変わらない。

### AIHints の構造由来ビルダーに尻尾の分岐内訳と「番号の印字なし」を追加（2026-12-03、addon-ai-tag）

- `tools/patch-aihints.mjs` の `buildAihintsFromAppearanceDetail()`（`--resync-structural` / `--apply-appearancedetail` の経路）が、`TailsUnit[].Branches` に本数と房数があるとき `common.silhouette_features` に `exactly N tails total: Upper: … , Lower: …, no more no less` を足すようにした。雛形経路（`--suggest` / `--upgrade-schema`）は以前から出していたが、再同期の経路だけ "branching fox 8 tails" で止まり、生成画像で房の分け方が崩れていた（GeneratorsAI / ShapeChangerAI の生成記録の振り返り）。
- corefolder の `#Element_NumberMark` 行に `#DesignAttr_Overview` の `value_EN: "no number marking ..."` を置くと「この形態では番号の印字なし」と扱い、NLD に `with no number identifier printed on the body` を出す（`isNoNumberMarkingPhrase()` / `buildCorefolderMarkingClause()`）。行が無いのは未確認なので従来どおり `TODO: marking placement` を残す。`--resync-structural` は NLD のうちその TODO の句だけを宣言済みの句へ差し替える（NLD のほかの文には触れない）。
- 段ごとの本数は `Upper: 3 tails in 2 clusters` と書く（以前は UI と同じ `3 tails x2 clusters`）。`TailCount` はその段の合計本数（`Count` = Σ `TailCount`）だが、`x2` は「3本ずつ2束 = 6本」とも読め、生成 AI へ渡ると段の本数が倍になるおそれがあった（PR #95 のレビュー。36・63 で確認）。1 本・1 束は単数形にする。NumberTales の 3 DB を `--force-resync --apply` で追従した（66 レコード）。UI の表示（`lib/section-renders/tailsUnit.js`）は変えていない。
- `--force-resync` を追加。構造ソースのハッシュが前回と同じでも再同期する（ビルダーの出力仕様を変えたときの一括追従用）。出力が前回と変わらないレコードは書き換えない。
- NumberTales の Primary / SemiPrimary / SelfSecondary を `--force-resync --apply` で追従した（78 レコード）。尻尾の内訳の追加と 444 の NLD の TODO 解消のほか、2026-11-21 の `identity_tags` 5 件上限など、ハッシュが変わらず未反映だったビルダーの既存仕様もいくつかのレコードに反映された。
- 下流への波及: `tools/patch-aihints.mjs` は下流で除外済みのツール（`tools/patch-*.mjs`）。新しいテスト `tests/patch-aihints.marking-tails.test.js` もツールと対で除外が必要。AIHints は addon-ai-tag 限定で develop・SW・`lib/` の変更なし。

### NumberTales-HTML_CSS の Copilot 自動ロード版も同期の対象にする（2026-12-03）

- `tools/roleplay-consumers.json` の NumberTales-HTML_CSS `.github/instructions/roleplay.instructions.md` を `notify` から `character-block`（正本 `nts-00`）へ変えた。理由: このファイルは圧縮版ではなく `copilot-roleplay-prompt.md` の全文転記で、同リポジトリの正本の冒頭注記と AGENTS.md §2.7 は「正本を更新したら自動ロード版も同期する」と定めている。`notify` のままだと同期 PR が正本だけを更新し、Copilot の読み込み経路によって設定が食い違っていた（NumberTales-HTML_CSS PR #8 の Codex レビュー指摘）。キャラクター設定ブロックの外（frontmatter・注記・命令文・末尾の節）は従来どおり書き換えない。
- `docs/roleplay-prompt-generation.md` の `character-block` の説明に、このファイルを `notify` にしない理由を足した。
- 下流への波及: 本リポジトリ固有の対応表とドキュメントのみ。

### トレッドと錦野舞の写しで「性格」の節を残す（2026-12-03）

- `tools/roleplay-consumers.json` の NumberTales-GeneratorsAI（`SOUL.md` と `.roleplay-datas/roleplay-prompt.md`）と Tarot-byFateLineDealer（`roleplay.instructions.md`）に `keep: ["## 「X」の性格"]` を足した。理由: 両リポジトリの写しは「最新版に無い節はこのファイルの文面を保つ」と定めていて、NumberTales-GeneratorsAI の AGENTS.md §2.2 は「性格」の節を名指ししている。正本は性格を「概要」と「口調」へ畳み込んで独立節を持たないため、`keep` が無いと同期のたびにこの節が消え、各リポジトリの運用ルールと食い違っていた（NumberTales-GeneratorsAI PR #8 の Codex レビュー指摘）。ほかの写しは従来どおり正本に無い節を消す。
- `docs/roleplay-prompt-generation.md` の `character-block` の説明に、この 2 リポジトリが `keep` を使う理由を足した。
- 下流への波及: 本リポジトリ固有の対応表とドキュメントのみ。

### sections モードで写しの区切り線（---）を保つ（2026-12-03）

- `tools/sync-roleplay-consumers.mjs` の `sections` モードが、上書きした節の末尾にあった区切り線（`---` 等）を消していたのを直した。節末尾の区切り線は写しの体裁として扱い、上書きした節は写しの区切り線を保つ。`drop` で消す節の区切り線は直前の節へ移し、写しに無い節を差し込むときは区切り線をその後ろへ送る。正本側の節末尾の区切り線は持ち込まない。理由: 2026-12-03 の同期で、SeventyEight-HTML_CSS の写し 3 つから「口調の例」と「キャラクター設定について」の間の `---` が消えた。
- `tests/sync-roleplay-consumers.test.js` に区切り線の保持（上書き・削除・差し込み・冪等）のテストを追加した。
- 下流への波及: 本リポジトリ固有のツールとテストのみ。

### ロールプレイプロンプトの写しの対応表から Tarot の SOUL.md を外す（2026-12-03）

- `tools/roleplay-consumers.json` から Tarot-byFateLineDealer の `SOUL.md` を外した。理由: 2026-12-02 の Tarot 側の更新（f878bca）で `SOUL.md` が `roleplay.instructions.md` を指すだけの案内になり、キャラクター設定ブロックを持たなくなった。対応表に残っていると同期ツールが毎回エラー（写しにキャラクター設定ブロックがありません）を出す。錦野舞の写しは引き続き `roleplay.instructions.md` を `character-block` で同期する。
- Tarot に `post: python3 procedures/build_skills.py` を足した。理由: Tarot の外部配布用スキル（`plugins/tarot-by-fateline-dealer/` の `nishikino-mai/references/persona.md`）は `roleplay.instructions.md` の写しで、Tarot の AGENTS.md §5 が正本を変えたら再生成することを求めている。再生成しないと Tarot 側の `build_skills.py --check` が落ちる。`docs/roleplay-prompt-generation.md` の `post` の例にも足した。
- 下流への波及: 本リポジトリ固有の対応表とドキュメントのみ。

### ロールプレイプロンプトの写しの対応表に零零以外の写しを追加し、浅いクローンの「要確認」誤判定を直す（2026-12-02）

- `tools/roleplay-consumers.json` に、対応表から漏れていた写しを追加した。Tarot-byFateLineDealer の `SOUL.md`（錦野舞。2026-11-30 に `roleplay.instructions.md` と同じ内容で追加されていた）は `character-block` で同期する。GeneratorsAI の `SOUL.md`（57(イズナ)の要約）と、Copilot 自動ロード用の圧縮版（GeneratorsAI の 57、NumberTales-GeneratorsAI のトレッド、CreationsAI・ShauErRider-HTML_CSS・CharacterVRMs の扇一春）は書き換えず `notify` で「要確認」だけ出す。各リポジトリの写しが参照する正本のパスは、すべて develop に実在することを確かめた。
- `notify` の最終コミット時刻を、浅いクローンの履歴の切れ目（`.git/shallow`）のコミットから取った場合は「判定できない（`unknown`）」にした。理由: 深さ 1 のクローンではどのファイルも HEAD のコミットが最終更新に見え、正本と写しの比較が HEAD の日付の比較になっていた（定期タスクの実行環境のクローンも深さ 1）。`--check` は `unknown` も終了コード 1 にする。履歴は `git fetch --filter=blob:none --unshallow origin` で取れる。
- `tests/sync-roleplay-consumers.test.js` に、合成リポジトリで `notify` の一致・要確認・浅いクローンの判定を確かめるテストを追加した。
- 下流への波及: 本リポジトリ固有のツール・対応表・テストのみ（前項の除外リストの申し送りと同じ 3 ファイル）。SW・`lib/`・`pages/`・スキーマの変更なし。

### 下流リポジトリのロールプレイプロンプトの写しを正本へ合わせるツールを追加（2026-12-02）

- `tools/sync-roleplay-consumers.mjs` と対応表 `tools/roleplay-consumers.json` を追加。各リポジトリの `SOUL.md` などの写しを、キャラクター設定の部分だけ正本へ合わせる（`character-block` / `sections` / `full` / `notify` の 4 方式）。既定は差分の一覧だけで、`--write` で書き込む。ブランチ作成・コミット・PR は行わない。
- 理由: 写しはすべて手で同期しており、2026-12-02 時点で 13 リポジトリ中 10 リポジトリの写しが正本より古かった。2026-11-28 の `DB_PrimaryHuman` 分離で `DB_Primary/roleplay-prompt-0.md` が無くなったことにも、写し側は追従できていなかった。
- `tests/sync-roleplay-consumers.test.js` が変換の純関数と対応表の正本パスの実在を検査する。手順は `docs/roleplay-prompt-generation.md`「下流リポジトリの写しの同期」。
- 下流への波及: このツール・対応表・テストは本リポジトリ固有（下流リポジトリ名と `data/` の正本パスに依存）。JsonCharacterDB-Framework の除外リストへ**3 ファイルを対で**追加する必要がある（未対応）。テストは対応表の正本パスが無いと落ちるため、除外せずに同期すると下流の `npm test` が失敗する。SW・`lib/`・`pages/`・スキーマの変更なし。

### Cloudflare 同期の D1 投入に一時エラーのリトライを追加（2026-12-02）

- `pkg/cloudflare/scripts/migrate-common.mjs` の `createD1Runner().d1Execute()` が、`wrangler d1 execute` の失敗時に最大 2 回（5 秒・10 秒待ち）同じ SQL を再実行するようにした。R2 アップロードで使っていた `sleepSync()` を共通モジュールへ移して共用する。
- 理由: `cf-api-sync.yml` の develop 同期（run 46819137663）が、`--clean` で D1 を全削除した後の投入途中に wrangler の `fetch failed`（一時的な通信断）1 回で落ち、本番 D1 のレコードが欠けた状態で止まった。`records` への `INSERT OR REPLACE` は再実行で重複するため、#122 で修正した。
- 下流への波及: `pkg/cloudflare/scripts/` の 2 ファイルのみ。関数シグネチャ・D1 スキーマ・Worker・SW の変更なし。

### `docs/implementation-playbook.md` の `AGENTS.md` 参照から節番号のアンカーを外す（2026-12-01）

- §3.1 の「`AGENTS.md` §9」へのリンク（`#9-入口ファイルとの関係ssot-構成`）を、アンカー無しの `AGENTS.md` へのリンク＋「指示書（正典）を更新する手順」という文言に変えた。
- 理由: 指示書の更新手順の節は、本リポジトリが §9、中流 JsonCharacterDB-Framework が §2、下流 RadianNs_SecondaryWorksDB が §3 と番号も見出しも違い、同期した先でリンクが切れていた（下流 PR のレビューで判明。`tests/docs.links.test.js` はアンカーを検査しない）。
- 下流への波及: docs 1 行のみ。コード・スキーマ・SW の変更なし。

### `tests/data.story-era.test.js` をデータ非依存にし、作品別の創作暦宣言を許可（2026-12-01、JsonCharacterDB-Framework#12）

- 作品別 `db_meta.json` の `General.StoryEraEpochs` で、その作品の元年をグローバル宣言から `EraGen` 単位で上書きできるようにした（`docs/schema-meta-processing.md` §4.4）。UI / SW / `lib/` は元年を読まないため変更なし。
- テストから「元年が 1 件以上宣言されている」検査を外した（元年の無い `EraGen` を使う点は従来どおり個別に失敗する）。「照合できる組が 1 つ以上ある」検査は、実年齢キャラクターが `$enrich: true` の `*_DBLink` を 1 本も持たない場合だけ skip する。上流の実データでは 3 件とも従来どおり実行される。
- 理由: 上流の実データ暦（第6〜9創世紀）を前提にしていたため、`Works_Sample` しか持たない中流では「元年未宣言」で落ち、2026-10-22 から同期の `exclude` に入っていた。
- 下流への波及: 中流は `.sync/upstream.json` の `exclude` から本テストを外して取り込める。`StoryEra` を使う下流作品は、自リポジトリのグローバルか作品別の `General.StoryEraEpochs` に元年を宣言する。data・SW・`pages/` の変更なし（ロード性能への影響なし）。

### エージェント指示の SSOT を Codex でも末尾まで読める形に整備（2026-11-30）

- `AGENTS.md` 冒頭に「着手時の読み込み」を追加。本ファイルは Codex の既定の自動読み込み上限（32 KiB）を超えるため、末尾の禁止事項まで読み直す手順・作業分担の確認・`data/AGENTS.md` とスキルの開き方を先頭 32 KiB 内に置いた。§9 に「作業の引き継ぎ」（進捗台帳 → Git → Issue／PR・CI の照合順と再開点の残し方）を追加。
- 画像観察の節を「GPT を使う」へ改め、Codex は自身の画像認識で所見を取れることを明記。Prettier・Live Sass Compiler・`npm.cmd` / `npx.cmd` の読み替えを Claude 固有メモから正典へ移した。
- `CLAUDE.md` から `@SOUL.md` の重複 import と、正典と重複していた手順を外した（`SOUL.md` は正典の人格本文と一致を確認済み）。`.github/copilot-instructions.md` は `npm run agents:build` で再生成。
- 下流への波及: `docs/implementation-playbook.md` の指示書更新先を「生成済み Copilot 指示」から「正典 + `agents:build`」へ変更（3 箇所）と SASS 確認の 1 行。コード・スキーマ・SW の変更はなし。経緯は `_work_in_progress/2026-11-30_progress_claude-codex-handoff.md`。

### ガイドラインの違反行為・OK/NG リストを AI 向けに機械可読化（2026-11-30）

- `tools/build-ai-content-policy.mjs` を追加。`guideline.md`（正本）/ `guideline.en.md` の「違反行為（①〜⑤）」と「OK/NG リスト」（17 項目 × 7 列）から `data/ai_content_policy.json` を生成する。段階は表の語の先頭一致だけで決め、元の表記も残す。AI での扱いは `Levels[*].AI_Content`（NG は禁止、許可が必要は要許可）。ガイドライン本文は変更していない。
- 理由: 下流の CreationsAI へ伝わっていたのは `AI_Optout` 系（誰の・どの画像を使ってよいか）だけで、内容面の禁止が機械可読な形で載っていなかった。宣言は権利軸の JSON と同じく `develop` を正典とし、`addon-ai-tag` は取り込みで追従する。
- `tests/ai-content-policy.sync.test.js` が、再生成忘れ・注釈参照切れ・公開作品の列割り当てを検査する。npm scripts は `content-policy:plan` / `content-policy:write`。
- 日英で段階が食い違うセルは厳しい側を採る（`OK` < `Tolerated` < 注釈のみ < `PermitRequired` < `NG`）。現状は 2 件で、うちよそ × その他は英語版の `※9`、ギャグなど軽い傷物表現 × 獣爾騎兵は日本語版の `黙認（※6）` を採用。ツールが実行のたびに表示する。
- 同日、User の依頼でガイドライン本文の 2 セルも厳しい側へそろえた（`guideline.md` のうちよそ × その他を `※9`、`guideline.en.md` のギャグなど軽い傷物表現 × 獣爾騎兵を `Tacit Accepts (※6)`）。更新日を 2026.11.30 に改めた。宣言の段階は変わらず、日英差異は 0 件。
- 下流への波及: このツールとテストは本リポジトリ固有（`guideline.md` と作品カタログに依存）。下流の除外リストへ対で追加するかは未対応。テストは `guideline.md` が無ければスキップするため、同期されても下流の `npm test` は落ちない。SW・`lib/`・`pages/` は変更なし（ロード性能への影響なし）。

### AIHints の参照画像 URL が古くなったらテストで検出する（addon-ai-tag、2026-11-28）

- `tests/aihints.schema.test.js` に「自サイトの画像 URL は実ファイルへ解決する」を追加し、全作品の `DataBases/db_*.json` を対象にした。`--resync-structural`（push ごとの自動再同期）は `reference_images` を作り直さないため、画像の改名やレコードの DB 移動のあと古い URL が残っても気づけなかった。獣爾騎兵・豹変系女子だけを見ていた同じ検査（`tests/patch-aihints.other-works.test.js`）はこちらへ一本化。
- このテストで見つかった既存の切れた URL 6 本を修正。`SemiPrimary` の `777`・`777.Jackpot` と `SelfSecondary` の `777-mp`・`777.Jackpot-mp` の `common.reference_images.concept_variants`（画像の改名に未追従）。値は `--fix-refs --records` の出力。
- 形態別の `reference_images` が空欄だった `Primary` の 80（corefolder / humanoid）と `SemiPrimary` の 333（humanoid）を、`--fix-refs --records` の出力（設定画の URL）で補完。
- 同テストの NumberTales 対象 DB に `db_PrimaryHuman.json` を追加（`0`・`00` の移動で対象から外れていた）。corefolder form を持たない DB では corefolder の件数下限を課さない。
- `docs/ai-hints-usage.md` §9.10 に、参照画像は再同期の対象外で `--fix-refs` を `--records` で絞って使う旨を追記。

### 人間キャラクターの DB 分離へ AIHints を追従（addon-ai-tag、2026-11-28）

- `develop` の DB 分離を取り込み、`0`・`00` の `AIHints` / `Images_Appearance` を `db_PrimaryHuman.json` へ移した。`reference_images` は `Images/DB_PrimaryHuman/` を指す。`%`・`∞` は本ブランチ固有のキーを持たない。
- `tests/patch-aihints.gates.test.js` の読み込み先を新 DB へ変更。AIHints ツール・`migrate-aihints.mjs`・画像許可表はカタログ駆動のためコード変更は無い。
- 影響: D1 の `aihints` は `db_name` が `Primary` → `PrimaryHuman` に変わる（`/api/ai/NumberTales/PrimaryHuman/aihints/0`）。CreationsAI の `db_source` と画像パスも新 DB 名になる。経緯は `_work_in_progress/2026-11-28_progress_addon-merge-human-db-split.md`。

### NumberTales の人間キャラクターを `PrimaryHuman` / `SemiPrimaryHuman` へ分離（2026-11-28）

- 種族が人間（コアフォルダを持たない）の 4 レコードを新 DB へ移した。`Primary` の `0`・`00` → `db_PrimaryHuman.json`、`SemiPrimary` の `%`・`∞` → `db_SemiPrimaryHuman.json`。`000` は実体が `PortableHumanoid` のため `Primary` に残す。
- カタログに `#DB_PrimaryHuman` / `#DB_SemiPrimaryHuman` を追加（親 DB の `_Commons` から `RaceType` だけ除外）。`DB_Label` は仮置き、`DB_Summary` は未記入。
- 作品別 typedef に `RelationTo_PrimaryHuman` を追加し、`0`・`00` 宛ての関係 13 件を `Relation` / `RelationTo_Primary` から付け替えた。ラベルは仮置き。
- 4 作品の `_DBLink` 13 箇所と `_DBCrossLinkPath` 2 箇所の `_DB` を更新。画像 5 枚と配布用ロールプレイプロンプト 4 件を `DB_PrimaryHuman` / `DB_SemiPrimaryHuman` 配下へ移動。
- `tools/build-roleplay-prompts.mjs` の `@RelationComments` が `Relation` に加えて `RelationTo_*` / `RelationOriginalTo_*` の台詞も拾うようにした。関係を別 DB 宛てフィールドへ付け替えた 85 の一言がプロンプトから落ちるのを防ぐため（85 は一言の並び順だけ変化、他の既存プロンプトは変化なし）。
- 影響: 旧直リンク `?c=NumberTales/Primary/Num:0` などは開けなくなる（短縮形 `?b=NTS-0` はカタログ順の走査で引き続き解決）。下流への波及は上記ツールの 1 箇所と、テスト 2 ファイルの参照先変更（`Works_NumberTales` の実データを読むテスト）。R2 / D1 の再同期と `addon-ai-tag` 側の追従が別途必要。

### 画像ごとの形態・衣装・参考用区分（addon-ai-tag、2026-11-24、#63）

- `Images_Appearance` を、`arts_PNGPath` 以外の画像フィールドと `Costume` / `ReferenceOnly` まで扱う対応表に広げた。`Formation` / `Costume` は辞書コード＝確認済み、`null`＝作者が明示した「共通」、キー無し＝「未確認」。`ReferenceOnly` は AI 利用の許諾と独立で、除外指定を解除しない。
- `tools/sync-numbertales-art.mjs` は `arts_PNGPath` だけを再生成し、ほかのフィールドの行と、arts の手入力行（`Costume` / `ReferenceOnly` / `Formation: null` を持つ行。同じ画像・形態の複数衣装行も含む）を、画像が許可済みで実在する限り残すよう修正（従来は対応表全体を置き換えていた）。
- `tests/data.images-appearance.test.js` を追加し、不明なフィールド・元画像に無い値・未定義の辞書コードを検出する。#60 B/C の作者判断（5/25/35/44/66/68/69/85/222A/222B の衣装差分は参考画像のみ）を `designAlt_PNGPath` に反映。外見項目は追加していない。
- 下流: CreationsAI は対応表の新しい項目を検証・投影し、未確認・参考用の画像を代表画像に選ばないよう追従する（同日の CreationsAI 側変更）。旧 CreationsAI は `arts_PNGPath` 以外のキーを不正として止まるため、**CreationsAI 側を先にマージ**してから本変更を `addon-ai-tag` へ入れること（新 CreationsAI は旧データも読める）。

### NumberTales 完成絵の形態を addon で自動生成（2026-11-22、#28）

- 既存の構造的再同期 PR で `Images_Appearance` を更新。ギャラリー参照・番号バッジ・画像利用条件に従い、本人の形態を CreationsAI の manifest へ引き渡す。元画像や権利指定は develop が管理する。

### ロールプレイプロンプトに関係キャラへの一言を口調の参考として追加（2026-11-24、#72）

- `tools/build-roleplay-prompts.mjs` に合成変数 `@RelationComments` を追加し、4 作品のテンプレへ「ほかのキャラクターに向けた一言」節を足した。`Relation.*[].Comments` のうち「」で始まる台詞だけを、相手の名前なしで並べる（地の文・`Reply`・`hideText` は除外）。`docs/roleplay-prompt-generation.md` の「他キャラ言及を載せない」方針に、この例外を明記。
- 台詞例が少ないキャラで AI が口調（方言・語尾）を誇張する問題（#72）への補助。配布用プロンプト 51 件を再生成（一言の無い 22 件は変化なし）。台詞例そのものの追加は User の手入力で継続。

### test: AI 除外ポリシーのテストから NumberTales の実データ検証を分離（2026-11-24）

- `tests/ai-image-policy.test.js` にあった「61のアイドル4項目と分数D-Vines4人の指定を維持する」を `tests/data.ai-image-policy-numbertales.test.js` へ移した。テスト内容は変更なし。
- 理由: このテストだけが `data/Works_NumberTales/**` を読むため、Works_NumberTales を持たない下流はファイルごと同期対象から外すしかなく、`pkg/ai-image-policy.mjs` の純粋関数テスト 15 件も失っていた。下流は新ファイルだけを除外すれば、純粋関数テストを取り込める。

### fix: キャラシートの初期表示作品を db_meta.json の先頭タイトルへ（2026-11-24）

- `pages/characters.js` の `populateWorks()` で、作品指定なし（空文字）のとき `endsWith('')` が全作品に一致し、末尾の作品（共通資料等）が選ばれていた不具合を修正。
- リンク指定が無い場合は `data/db_meta.json` の `CreationWorks` で最初に宣言された創作タイトル（`Works_Shared` を除く）を表示する。直リンク（`c=` / `b=` / 旧 `work=`）の挙動は変更なし。下流 2 リポジトリにも同じ不具合があるため取り込み推奨。

### NumberTales の完成絵収録と制作候補の棚卸し（#28、2026-11-22）

- 26番の絵チャットを既存の利用条件で収録し、89番を原寸・画素を保った PNG に修正。許可済みデータセットから制作候補と合同絵の参照元を集計する CLI を追加。
- 登場形態の自動生成は `addon-ai-tag` で管理。CreationsAI は同じ実画像について各人の登場形態をまとめる。

### NumberTales の共通識別タグと外見原本の補完（#67、2026-11-21）

- 公式設定画をもとに瞳21件と髪2件を補い、形態間で記述が一致した7組を共通化した。
- AIHints の外見由来の識別タグは、少ないときに尾の記述で補い、5個を超えるときは素体を優先する。零・百・80・333に原典の AIHints を追加し、対象30件を再同期した。

### fix: 非公開 DB を AIHints の入力と共有参照画像から除外（addon-ai-tag、2026-11-21）

- `patch-aihints.mjs` は `DB_Hidden: true` の DB を全モードで終了コード 2 とし、公開 DB が参照する合同絵にも非公開側の除外を適用する。未整理二次創作 DB の回帰テストをカタログ直下の宣言に合わせた。

### fix: マージで重複したmigration importと無効化処理を整理 (2026-11-20)

- `migrate.mjs` の `invalidateAIImagePolicy` が二重importされ、CIのR2/D1同期が構文エラーで停止していたため、重複importと重複した無効化呼び出しを除去。無効化は同期開始時の1回を維持する。
- 3つのmigration CLIを`node --check`で検査する回帰テストを追加し、修正前の失敗と修正後の成功を確認。関連57テスト、full/AIHints両CLIの実データdry-runが成功。

### fix: NTS衣装概要9件を原画に合わせて校正しAIHintsへ追従（#60 D、2026-11-20）

- developの11ac4911をsub1へf2a22c25でマージ。12/15/20/23/24/25/27/37/39は別私服を追加せず同じ衣装の要約を具体化。20/24/25の色・構造の誤読も原画に沿って校正した。
- AIHintsは対象9人だけ既存resyncと旧AD由来の完全一致23要素を限定校正し、派生文を再計算。手書き保護項目・対象外レコード・画像・権利指定は維持。再resyncは9件ともno-op、関連69テスト成功。
- B/Cの衣装は参考画像のみ。Eの画像と衣装の対応メタは、作者の依頼でIssue #63へ分離・起票した。

### feat: AI向け出力へ画像・衣装・レコードの拒否を反映（addon-ai-tag、2026-11-20）

- `develop` の `a1490f14` を `0b1e6eff` でマージ。既存権利メタの同値重複キー44件だけを除去し、JSONの値は維持した。
- `/api/ai/` のレコード・検索・AIHintsとメタ内の画像例を共通フィルタへ通す。共有画像の拒否を優先し、衣装辞書の拒否は外見項目と該当AIHints文にも適用。レコード拒否は一覧から除き単件404、許可表が不明なら本文ルートは503。
- 同期前に許可表を無効化し、full同期・AIHints同期が同じソース指紋/投入先で成功した後だけ公開する段階を追加。途中の失敗・ソース変更・単独同期・隠し作業ディレクトリによる誤許可を防ぐ。CIもこの順序で実行する。
- 旧相対参照、`_DBCrossLinkPath`、`DB_File`、衣装辞書の`dictFile`、作品別レイヤーのメタ/typedefを検証対象に含める。通常サイトとdevelopの通常APIは対象外。
- CreationsAIの出力も同じ権利指定を反映して再生成。D-Vines4人だけを新たに権利理由で除外し、266/314は進捗理由の拒否を維持する。61の除外衣装と画像3件、designAltの共通代表採用が残らないことを検証する。
- Workerデプロイと最新版a4b1a43dのR2/D1・AIHints同期、許可表公開は本番で成功。61の単件200応答から除外衣装・説明・画像3件が消え、D-Vines4人は404になることを公開APIで確認。CreationsAIの生成コードもmasterへ反映し、後続自動同期2回とも187/732件を維持。検証の集計は `_work_in_progress/2026-11-20_progress_appearance-policy-tools.md`。

### 非公開 DB のカタログ修正と Cloudflare 同期先の検証（2026-11-21）

- NumberTales の未整理二次創作 DB の宣言をカタログ直下に移し、既存の非公開指定と AI 除外指定を通常の判定経路に反映。DB の入れ子と、非公開・AI 除外の片方だけが指定された場合を回帰テストに追加。
- D1 を更新する同期では、本番 D1 と検証 R2、検証 D1 と本番 R2 の両方を、許可表や D1 に書き込む前に拒否。検証 D1 には検証用バケットの明示が必要。R2 単独同期は選択したバケットを使用する。

### fix: 未宣言だった部位図10枚を既存フィールドへ関連付け（2026-11-20）

- 原画と部位図を照合し、NumberTalesの2-alt・5・50・58・63・75・87に既存の尻尾ユニット参考画像を登録。形状・本数・分岐配置は維持する。
- 28の既存項目と表面の番号図を残し、番号意匠の裏面項目を追加。SelfSecondaryの223・753には、両形態の左頬で確認した下線付き番号印字を各1項目追加する。
- schema・権利指定は変更せず、既存の明示参照で部位図を発見できるよう補完。根拠と検証は `_work_in_progress/2026-11-20_progress_attr-image-declarations.md`。

### feat: 外見の形態・衣装・着脱補完と画像単位の AI 除外 (#60 / #61 / #62、2026-11-20)

- **データ**: SCG の作者確認済み形態と小里の衣装差分、SAR カミツの獣化時とハネゝカの私服を補完。独立した着脱品は `AppearanceDetail.Detachable` で表す。画像にない設定は追加しない。
- **画像の権利指定**: `Images` の従来形式を保ち、typedef の `AI_Optout` と `Images_AIOptout` を追加。FLI のカードデザインをフィールド単位、NTS-61 の第三者デザイン衣装の画像3件をファイル単位で除外。サイト表示と配色抽出は維持する。
- **権利 JSON の正典を develop へ移管**: 16メタファイルの既存 `AI_Optout` 44指定（true27/false17）を値不変で移管。他項目も構造比較で不変を確認。画像・設定の登録と同じ工程で指定し、addon へのマージ時に再付与しない。AIHints 本文・API・`AI_Unready`・`AI_TextRP_Allowed` は addon 管理を維持する。
- **追加の作者判断**: NTS の衣装辞書 `idol` を AI 利用除外にし、該当外見4項目と AIHints の衣装説明も AI 向け出力から除く。D-Vines の分数番号4人をレコード単位で除外。266/314はデザイン思想が適用されないため、この除外対象へ含めない。
- **入力補助**: `tools/patch-appearance-detail.mjs` は候補準備・dry-run・明示 apply を提供。複合インデックス、before の一致、schema/辞書、出典画像を検証し、表情・動作の手動入力と原画に基づく校正も扱う。
- **共通処理**: `pkg/ai-image-policy.mjs` に完全一致検証・画像参照の正規化・共有画像の拒否優先を集約。CreationsAI は全 AI 向け画像参照を同じ許可集合で絞る。API 実装は sub1 / `addon-ai-tag` で管理する。
- **同期**: `migrate.mjs` は更新前に AI 向け画像許可表を無効化する。`addon-ai-tag` の同期完了後に再公開するまで AI 向け画像参照は返さない。本番への反映状況は上のaddon変更履歴と進捗ログを参照。
- **下流への申し送り**: DB 固有 CLI と対応テストは対で同期対象から除外する。画像単位ポリシーの利用には上流差分と CreationsAI の追従が必要。詳細と検証結果は `_work_in_progress/2026-11-20_progress_appearance-policy-tools.md`。

### feat: AIHints を獣爾騎兵・豹変系女子へ拡張（形態キー・索引キーを作品別 typedef から解決） (2026-11-19)

> `addon-ai-tag` ブランチ限定。詳細は `_work_in_progress/2026-11-19_progress_aihints-shauer-sinister.md` / `docs/ai-hints-usage.md` §2.1・§9.12。

- **背景**: 2 作品の `AI_Optout: false` 化（User）を受けた対応。`tools/patch-aihints.mjs` は `record.Num` と `corefolder` / `humanoid` 決め打ちで、両作品を「対象なし」のまま正常終了していた。`$Def_AIHints` 一式も NumberTales の `$VersDef` にしか無かった。
- **型定義（DB 構造）**: `Works_ShauErRiders` / `Works_SinisterChangingGirls` の `DataBases/db_type.json` に `$VersDef`（`$Def_AIHints` ほか計 7 定義）を追加。形態キーは User 指定で、獣爾騎兵が `normal`（通常時 / In normal form）・`beasted`（獣化時 / In beast form）、豹変系女子が `beforeChange`（豹変前）・`afterChanged`（豹変後）。豹変系女子は `AppearanceDetail.Formation` と同じ値での統一運用とし、表示名は `dict_Formation.json` から転記した。NumberTales 固有の `work_common` / `alt_modes` は未使用枠（`#Null`）として宣言。
- **ツール（`tools/patch-aihints.mjs`）**:
  - 索引キーを `$IndexDef` から解決（D1 投入と同じ `resolveIdxKey()`）。`--records Mouse` / `--records NE` のように指定できる。
  - 形態キーを `$Def_AIHintsForms` から解決。`corefolder` を宣言しない作品は TODO 雛形を使わず、`buildSeedAihints()` が `AppearanceDetail` / `ColorPalette` / 参照画像から直接組み立てる（provenance も同時に記録）。型定義の無い作品は `skipped-no-typedef` で止まり、NumberTales の雛形は流れない。
  - `resolveLinkFills()`: `$enrich: true` の `*_DBLink`（同一存在）から空の構造ソース（`AppearanceDetail` / `ColorPalette` / `GenderType` / `Height_cm`）を補う。解決規則は `tools/build-roleplay-prompts.mjs` の `enrichRecordFromLinks()` を再利用。**参照先が AI 不可（`AI_Optout`・非公開・Hidden・メタ未登録）なら持ち込まず、2 番目以降の参照へも進まない。**
  - `isPrivate: true` のレコードは `skipped-private`（D1 投入が `isPrivate` を見ないため入口で止める）。
  - 設定原画が無いレコードは年賀絵原画（`Images.newYear_PNGPath`）の先頭を代表参照にする（User 判断）。
  - `Num` を持たない作品の番号印字は `marking: …` と出力（索引値を番号扱いしない）。
  - `#Element_Wing` を「体の部位」へ分類（従来は未登録で衣装側へ落ちていた）。
- **データ**: 17 件へ AIHints を付与（獣爾騎兵 Primary 6 / 豹変系女子 Primary 8・PrimaryStabilities 3）。豹変系女子 `N` は `AnotherRegions_DBLink` 経由でナンバーテールズ `0` の `AppearanceDetail` を継承して生成。巳刻カミツは User 判断で `forms.beasted`（束縛形態。参照画像だけを手で据えた形態）も付与。整形のため対象 3 DB へ prettier を適用（既存の長い配列 7 か所の折り返しを含む）。
- **`#DB_Regioministrators` を `AI_Optout: false` へ（User 判断）**: 豹変系女子 `NE` / `NW` の設定原画を、当初 `AI_Optout: true` だった同 DB の X / Y が `_DBCrossLinkPath` で参照しており、既存の権利ガード（`collectOptoutImageKeys()`）が参照画像から外すため 2 件は `skipped-no-image` だった。User 判断で同 DB を `false` に変更し、2 件へ付与した。『管理主』4 件自身は自前の画像と `AppearanceDetail` を持たないため未付与のまま（`skipped-no-image`）。**この変更で同 DB の 4 件は AI 利用可の表明になる**（CreationsAI の `ai_training` 判定にも波及）。
- **NumberTales への影響**: `#Element_Wing` の分類変更に合わせ、翼を持つ SemiPrimary `666` / SelfSecondary `666-mp`（リリス）の AIHints を User 判断で新分類へ揃えた（`--apply-appearancedetail` → `--fill-todos` → provenance の更新）。変わったのは 2 件の `common.silhouette_features`（翼を追加）/ `forms.*.outfit_features`（翼を削除）/ `forms.*.silhouette_notes.body_description`（翼を追加）/ corefolder の `natural_language_description` と `_meta` のみで、他のレコード・他のフィールドは不変。それ以外の既存 AIHints は 1 バイトも変わっていない（`--resync-structural` は 3 DB とも no-op）。`*_DBLink` 穴埋めは全作品・全モードで効くが、NumberTales で該当するのは AIHints 未付与の 10 件（`GenderType`）のみ。
- **`develop` マージ後の追従**: `develop` 側の整備（下の「chore: AIHints 拡張に合わせた `develop` 側のデータ整備」）をマージ後、ナンバーテールズ `0` の外見英訳修正を継承する豹変系女子 `N` を `--force` で再生成した（`green-brown eyes` → `red eyes`、`long light teal scarf …` → `long light red scarf …`）。参照先の変更は、穴埋め後のレコードから計算する構造ソースのハッシュにより `N` の再同期として検出できる。
- **再同期で丸ごと作り直す（corefolder を宣言しない作品のみ）**: 従来の `--resync-structural` は `outfit_features` / `silhouette_notes` / `negative_visuals` を更新せず、上記の `N` でも再同期だけでは衣装・体の説明に古い文言が残った。この経路の作品では全配列が構造ソース由来のため、**構造ソースが変わっていて人が書いた内容が無いレコードは、再同期時に AIHints を丸ごと作り直す**ようにした（集計ラベル `resync-rebuilt`）。外見データを直したあとの追従は push ごとの CI だけで足りる。参照画像・参照画像を手で据えた形態・`ColorPalette` に対応しない配色スロット・`ConceptAge` が無いときの `age_appearance`・`work_common` 等は残す。人が書いた内容があるレコードは従来どおり構造由来の配列だけを更新して警告する。**NumberTales（corefolder を宣言する作品）の再同期は変えていない。** 詳細は `docs/ai-hints-usage.md` §9.12「外見データを直したとき」。
- **下流への申し送り**:
  - GeneratorsAI / ShapeChangerAI は `forms` を `humanoid` / `corefolder` 固定で読むため、新しい形態キーは下流が対応するまで無視される（`common` と `AppearanceDetail` は使われる）。
  - GeneratorsAI の `tests/test_other_works.py` は「AIHints を持たない作品」を前提にしており、反映後に落ちる見込み。
  - CreationsAI のデータセット再生成とサブモジュール更新が必要。D1 の `aihints` には `idx_key` が `BeastType.Beast` / `Drc` の行が増える。
  - `tools/patch-aihints.mjs` は下流の除外対象のまま。新規テスト `tests/patch-aihints.other-works.test.js` も**対で除外**が必要。
- **検証**: `npm test` 91 ファイル / 1740 件、`data:order:check` 0/1465、`agents:check` 一致、`--resync-structural` は AIHints を持つ 6 DB とも no-op（`#DB_Regioministrators` は AIHints 0 件）、`--force` の全件再生成でバイト一致。下流 2 リポジトリでの実行確認と D1 / Worker への反映は未実施。

### feat: テキストRP推論許諾を従来の学習ゲートから分離 (2026-10-30)

- **変更**: `data/db_type.json` に任意の `AI_TextRP_Allowed`（`#Boolean|#Null`）を宣言。既存 `_Commons` のレコード > 一致カテゴリ > DB の順で補完し、`true` のみ許可とする。`$enrich: false` により参照先キャラの許可を持ち込まない。
- **用途**: 画像入力・デザイン模倣・追加学習のないテキストRP推論専用。テキストだけの追加学習 / FT も旧学習側のまま。`AI_Optout` の値・優先規則・学習許可の挙動と、配布用RPプロンプトは変更しない。
- **安全側の初期状態**: 実キャラへの推測による許可は0件。現権利者を `sec_DesignedBy` / `isOwner` から推定せず、不明は unknown（実行不可）とし、User の確認後に個別有効化する。
- **読出し**: APIルート・応答の包みは変更せず既存レコードの任意キーとして保持。本文projectionは追加せず、利用側でRPテキストを allowlist 抽出する。
- **関連修正**: `pkg/cloudflare/worker.js` の `_Secondaries` 選択を SW / FS の3軸・スコア順へ追従。カテゴリだけの条件を無条件 fallback にする従来の挙動を修正し、別カテゴリへの推論許可の漏れを防ぐ。他の `_Commons` 項目も正しいカテゴリで補完されるため、下流も同時に取り込むこと。D1 の非公開列を再計算する場合は既存 migrate 手順が必要。
- **影響範囲**: `data/db_type.json` / `pkg/cloudflare/worker.js` / `tests/ai.text-rp-permission.test.js` / `docs/{third-party-policy,schema-meta-processing,api-sw-spec,pkg-client-libraries}.md`。既存の画像・学習データやガイドライン本文の編集なし。

### chore: AIHints 拡張（`addon-ai-tag`）に合わせた `develop` 側のデータ整備 (2026-11-19)

> 詳細は `_work_in_progress/2026-11-19_progress_aihints-develop-db-prep.md`。AIHints 本体は `addon-ai-tag` で実装（`develop` には含めない）。

- **形態辞書**: 獣爾騎兵に `Dictionaries/dict_Formation.json`（`normal` = 通常時 / In normal form、`beasted` = 獣化時 / In beast form）を追加し、`Dictionaries/db_meta.json` へ `#Dict_Formation` を登録。`AppearanceDetail.Formation` に形態を入力できるようになった。キーとラベルは User 指定（AIHints の形態キーと同じ値）。既存レコードの値は変更していない。
- **英訳修正**: ナンバーテールズ `0` の外見 2 値（目・マフラー）が `00` の英訳のコピーのままだったため、JP と設定原画に合わせて `red eyes` / `long light red scarf (ends with stripe pattern)` へ修正（User 承認）。豹変系女子 `N` がこの外見を継承するため、`addon-ai-tag` 側で `N` の AIHints の作り直しが必要。
- **整形**: AIHints を載せる 5 DB（獣爾騎兵 Primary / 豹変系女子 Primary・PrimaryStabilities / ナンバーテールズ Primary・SelfSecondary）へ prettier を適用。内容は不変で、`addon-ai-tag` との差が AIHints ブロックの追加だけになる（マージ衝突の予防）。
- **影響範囲**: 創作データのみ。`lib/` / `pages/` / `tools/` / `tests/` は変更なし、下流への波及なし。`npm test` 79 ファイル / 1448 件、`data:order:check` 0/1465。

### fix: SAR / SCG の外見表示と NTS からの外見継承をメタ宣言で整備 (2026-11-19)

- SAR / SCG の `$DetailLayout.subFields` に `AppearanceDetail`、SAR に `ColorPalette` を登録。入力済みの外見詳細が sectionWrapper の表示制御で抑止されていた状態を解消した。
- SAR に鼠・兎・馬の耳／尾、羊の耳を含む形状enumを宣言し、NTS と同じ短い属性形式で外見を記録。SCG の形状は自由記述とし、耳・尾のenumと `#Element_NumberMark` のローカル宣言は持たせない。
- User が追加した `#EarShapeType_Reptile`（鱗耳）はリウロンとカミツに適用。空の英語ラベルは既存の分類名 `Reptile` で補い、リウロンの角の形状説明は保持した。
- SCG-N / USE の外見本文は複製せず、既存の `AnotherRegions_DBLink` から NTS-0 / 00 の `AppearanceDetail` を継承。画像の明示的な相互参照は維持し、Regioministrators のデータは今回の入力前へ戻した。
- SAR の `$EnumDef_CommonColor` に既存4色に加えて黄土色 `#CABE82`・白 `#FFFFFF`・薄灰色 `#E2E6F2` を宣言し、計21行を個別パレットから除いた。白は設定画の値を共通値とし、年賀絵の `#FEFEFE` との差は作業ログへ記録した。
- 衣装の上書きはハッカ4行・ネゝコ6行・ハネゝカ1行を `#ColorRole_CommonOverride` で記録。色名は現在の共通色ラベルへ追従し、HEX・適用部位は維持。ハネゝカの `#CDBD90` は同じ通常制服の設定画と年賀絵での色差として残した。
- ハネゝカの通常制服の外見・配色には適用範囲の補足を付け、紫系の私服差分と区別。画像参照は維持した。
- 表示・継承の適用範囲はメタ宣言で変わる。enrich の処理・API の形式は変更していない。外見rendererは未解決の分類タグを生コードで表示せず、継承した属性本文を保持する。辞書参照、NTS からの継承、SAR / SCG の実データ描画の回帰テストを追加した。
- 追加レビューでネゝコの共通色上書き名を現行メタの「アクセント色①」へ同期し、JP / EN の対応を検証する回帰テストを追加。共通色の読取テストを表形式へ整理し、テスト内の重複した色距離関数を既存の共有関数へ一本化した。
- **検証**: 追加レビュー後の `npm test` 79ファイル / 1,442件、キー順検査、差分チェックが成功。先行のローカルheadless Edge確認では形状と継承本文を表示し、再読込はキャラ一覧421.7ms・相関図517.8ms。本番同期は未実施。

### fix: `scopeField` の値に構造化形式（`{ "Belonging": { "Faction": "…" } }`）を許容 (2026-11-15)

- **背景**: グローバル Class 辞書 12 本の `scopeField` を、対象フィールド `Belonging` の型（`$Def_Faction[]`）に合わせた `{ "Belonging": { "Faction": "…" } }` 形式へ統一した（User 判断。`dict_Faction.json` の `管理主` → `『管理主』` 改名と同時）。従来の解決側は辞書行側の値を `String()` で比較していたため、この形式だと `"[object Object]"` になって**永久に一致せず**、スコープ付き辞書の Class が JP/EN とも生値表示になっていた（全作品監査で未解決 125 件 → 修正後 61 件。残りは辞書行の未作成・異体字など純粋なデータ側）。
- **変更（フレームワーク）**: `lib/basic-renders/type-common.js` の `rowMatchesRecordScope()` が、辞書行側の scope 値もレコード側と同じ `scopeValueCandidates()` で配下スカラーへ展開して比較するようにした。構造化値に複数スカラーが含まれる場合はそのすべてがレコード側に含まれることを要求する。スカラー文字列の `scopeField`（作品別 `Dictionaries/db_meta.json` の既存宣言）は従来どおり動く。`_enrichment` の形状・公開 API のシグネチャは不変。
- **テスト**: `tests/faction.render.test.js` に構造化 `scopeField` の一致 / 不一致ケースを追加。`npm test` 79 ファイル / 1439 件通過。
- **ドキュメント**: `docs/schema-meta-processing.md` §3.4.1 を構造化形式を正とする記述へ更新し、「`scopeField.Belonging` の値は `dict_Faction.json` の `Faction` と同一文字列にする（異体字で一致しない）」の注意を追加。
- **下流への申し送り**: `lib/basic-renders/type-common.js` の 1 関数の内部変更のみ。下流が `scopeField` にスカラー文字列しか使っていなければ挙動差は無い。`pkg/` クライアントは従来どおり `scopeField` 合成を行わないため影響なし。
- **既知の残課題（データ側・User 判断）**: (1) `Works_UnauthedLogica/Dictionaries/db_meta.json` の `#Dict_Battlers.scopeField` が `百戦錬磨開発所`（練）で、`dict_Faction.json` / レコードの `百戦錬磨開発所`（錬）と異体字不一致 → 解決。(2) `Works_SinisterChangingGirls` の `#DB_Regioministrators` は `_Commons.Belonging` が `『管理主』` だが `_ListLinkIf_Regioministration` の Class は `『管理主』代理人` スコープ側の値 → 解決。(3) `Works_PastDivers` の Class 5 値が辞書に未登録 → 解決。(4) NumberTales `D-Vines` 行に `Class_EN` 無し → 解決。

### refactor: グローバル辞書の `Class` 用 12 本を `data/Dictionaries/Class/` へ移動（`dictFile` でサブフォルダ宣言） (2026-11-15)

- **背景**: `data/Dictionaries/` 直下の辞書ファイルが 20 本を超え、そのうち 12 本が所属組織ごとの `Class` 辞書（`keyField: "Class"`）で見通しが悪くなっていた。
- **変更（データ）**: `dict_100BeautiesLab` / `LotusNineaRoyal` / `FLInvestigators` / `IKRoyalSociety` / `WhiteHexagram` / `NeoLotusNinean` / `RaisondetreCompany` / `SymphonyX` / `SymphonyXVI` / `Mikhail` / `RegioministratorAgents` / `Regioministrators` の 12 本を `data/Dictionaries/Class/` へ `git mv`（内容は不変）。`data/Dictionaries/db_meta.json` の該当 12 エントリへ `"dictFile": "Class/dict_<辞書名>.json"` を追加。`#Dict_*`・`compatListKey` は不変。
- **変更（フレームワーク）**: SW（`lib/sw-common.js`）と UI（`pages/characters.js`）は既存の `dictFile` 宣言をそのまま相対パスとして読むため**変更なし**。`pkg/nodejs/index.mjs` / `pkg/python/creationsdb/client.py` / `pkg/csharp/CreationsDBClient.cs` の辞書バンドル読み込みが `dictFile` を読むようにした（従来は `dict_<辞書名>.json` 決め打ちで、`sec_DesignedBy.json` の `#Dict_DesignedBy` も読めていなかったのが同時に直る）。`tools/deepl/build-glossary-source.mjs` の `collectFromDir()` はサブフォルダも再帰で拾う。
- **影響範囲**: API レスポンス・`_enrichment` の形状は不変。変わるのは辞書 JSON の静的 URL（`data/Dictionaries/dict_<X>.json` → `data/Dictionaries/Class/dict_<X>.json`）と、R2 ミラー上の同パス（次回 `scripts/migrate.mjs` で同期）。`docs/localization-glossary-quickref.md` は出典パスのみ変化（211 対訳のまま）。
- **検証**: `npm test` 79 ファイル / 1438 件通過。Node.js / Python クライアントで `#Dict_*` 19 本（`#Dict_Mikhail` / `#Dict_DesignedBy` 含む）の読み込みを確認。C# はビルド未実施（同じ規則の数行変更）。ブラウザでの実機確認は未実施。
- **下流への申し送り**: `dictFile` にサブフォルダ付き相対パスを書けるのは今回の `pkg/` 3 本と `tools/deepl/` の取り込みが前提。下流で辞書をサブフォルダへ移すときは `db_meta.json` の `dictFile` 宣言を忘れないこと（未宣言だと 404 扱いでその辞書だけ静かに欠ける）。`pkg/` クライアントは従来どおり `scopeField` の合成と同一 `compatListKey` の連結を行わない（SW との既存の差分。今回は未対応）。

### feat: `$EnumDef_ColorRole` に `#ColorRole_CommonOverride`（共通配色の上書き）を追加 (2026-11-09)

- **背景**: 設定画のカラーチップに、作品共通の造形色（`$EnumDef_CommonColor` の肌・体毛など）より優先して指定された色があるキャラがいる。既存の 4 役割（主色 / 副色 / 差し色 / 補助色）では「共通配色を上書きする色」を区別できず、`#ColorRole_Secondary` で仮置きしていた。
- **変更**: `data/db_meta.json` の `$EnumDef_ColorRole` に `#ColorRole_CommonOverride`（JP「共通配色の上書き」/ EN「Common Color Override」）を追加。色名は上書き対象の共通配色に合わせる（例: 肌色 / 体毛の色）。
- **データ**: NumberTales の `NTS-0` / `00` / `67A`（Primary）と `NTS-1000`（SemiPrimary）の `ColorPalette` に上書き色を設定。SinisterChangingGirls の `SCG-N`（Primary）/ `USE`（SemiPrimary）/ `NNE` / `SSW`（PrimaryStabilities）に、上書き色を含む `ColorPalette` を新設した。色は各設定画のカラーチップから計測した。
- **錦野姉妹（`NTS-DIV` / `INF`）は `SCG-NNE` / `SSW` と同じパレットを複製して持つ**: `AnotherRegions_DBLink` の `$enrich` 穴埋めは「最初に解決できたエントリ 1 件」だけが対象で、先頭が FLI の `PrimaryDealer`（パレット無し）のため、SCG 側から補完されない。並びを入れ替えると FLI から補完している性別・人称・会話パターン・能力値が失われるため、複製で対応した（User 判断）。片方を変えたら、もう片方も合わせて更新すること。
- **影響範囲**: `data/db_meta.json`（辞書追加のみ）、NumberTales の DB 2 本、SinisterChangingGirls の DB 3 本。`lib/` / SW / UI の変更なし（役割名は既存の辞書解決で表示される）。
- **下流への申し送り**: `db_meta.json` の辞書追加は後方互換。`tools/patch-colorpalette.mjs` の `--assign-slots` は `COLOR_SLOTS` に無い役割を扱わないため、上書き色を持つレコードは「割当できない色が残る」として書き込みがスキップされる（データを壊すことはない）。

### feat: キャラシート UI を現代〜近未来 SF 風へ（motion トークン・セクション番号・詳細設定の折りたたみ） (2026-11-08)

- **背景**: GitHub Pages のキャラシート（`pages/characters.html`）を「閲覧者がキャラの詳細を追いやすい SF 風の紹介ページ」へ寄せる UI 改修。既存の navy × aqua 配色と schema 駆動の詳細スケルトンはそのまま、**モーションの統一・視線誘導・開発者向け UI の退避** の 3 点に絞った。全 `transition: all` を個別プロパティ指定へ置き換え、`:root` に motion / frame トークンを集約して以後の調整点を 1 箇所にしている。
- **変更**:
  - `pages/characters.sass`: `:root` に `--ease-out` / `--ease-in-out` / `--dur-fast`(160ms) / `--dur-base`(240ms) / `--frame-line` / `--frame-glow` を追加。`.btn` / `.chip` / `.ghost` / `.grid-item` / `.image-item` / `.model-viewer__launch-btn` / form 入力の transition を色・影・transform の個別指定へ。カード hover の浮き上がりは `@media (hover: hover)` でゲート、押下は `:active { transform: scale(0.99) }`。`@keyframes fadeIn` を 20px → 8px に縮め、`.fade-in` は `--i` による最大 12 件・40ms 刻みのスタガーに対応。`prefers-reduced-motion` ブロックは opacity のみ残して transform / delay を無効化。詳細側は `.detail-body` に `counter-reset: section`、`.detail-body .section > h3` と `.section__summary > .section__title` に `counter-increment` + `::before` の `decimal-leading-zero` 番号（構造セレクタのみなので `lib/section-renders/*` が出す `.section > h3` も無変更で番号が付く）。`.detail-hero__frame`（CSS のみのコーナーマーク付き枠）、`.detail__placeholder`、`.grid-item__badge`（一覧カード右上の Index バッジ）、`.controls__advanced`（閉じた `<details>`）、`.site-header__intro:empty { display: none }` を新設。モバイルで `.detail-header`（「一覧へ戻る」行）を sticky に。`.pill` / `.detail-stat__value` に `font-variant-numeric: tabular-nums`。
  - `pages/characters.html`: `<meta name="asset-version">` を `2026.11.08.1` へ。`#page-lead` は `site-header__intro` クラスを付けて **空**（紹介文は User が手入力。空のときは非表示）。`.control-row.small` を「相関図リンク + 言語トグル」の常時表示行と、`<details class="controls__advanced"><summary id="label-advanced">詳細設定</summary>` 配下（`#chk-resolve` / `#chk-debug` / `#btn-reset-sw` / `#btn-feature-issue`）へ分割。既存 ID はすべて維持。
  - `pages/characters.js`: 一覧カードに `.grid-item__badge`（主 Index の表示値）を先頭子要素として追加。初回描画のみ `fade-in` + `style="--i: N"` を付与し、2 回目以降（検索・フィルタの再描画）は付けない（モジュール変数 `listPaintedOnce`）。詳細の未選択 / 未取得プレースホルダを `el('div', { class: 'detail__placeholder' }, …)` へ、ヒーローを `class: 'detail-hero detail-hero__frame'` へ。UI 文言辞書は `copy.lead` を削除し `copy.advanced`（JP「詳細設定」/ EN「Advanced settings」）を追加、`setText('#label-advanced', copy.advanced)` に差し替え。
- **影響範囲**: `pages/characters.sass` / `pages/characters.html` / `pages/characters.js` の 3 ファイル（＋ Live Sass が再生成した `pages/characters.css` / `.css.map`）。`lib/` / `data/` / SW / API のレスポンス形状は不変。`pages/relations.*` と `index.html` は未変更（`relations.js` が使う `.btn.btn-primary` は維持）。
- **挙動の変化**: (1) ページ冒頭の紹介文（`#page-lead`）は既定で空＝非表示。(2) 参照解決 / デバッグ / SW リセット / 機能要望リンクは「詳細設定」を開かないと見えない。(3) 詳細セクション見出しに `01` `02` … の番号が付く（折りたたみセクション・`lib/section-renders` 由来のセクション含む）。(4) `prefers-reduced-motion: reduce` では transform 系アニメーションが止まり opacity のみ。
- **検証**: `npm test`（Vitest）通過。`pages/characters.css` / `.css.map` は User の VS Code Live Sass Compiler により再生成済み（手編集・`npx sass` は未使用）。`http://127.0.0.1:5500/pages/characters.html` の 200 応答と `asset-version: 2026.11.08.1` を確認。ロード性能（2 回目以降 1000ms 未満）は継続観測する。
- **下流への申し送り**: `pages/characters.sass` / `.html` / `.js` の 3 点を**対で**取り込み、取り込み先で CSS を再コンパイルすること（`.sass` だけ取り込むと `.css` が旧 UI のまま残る）。新設クラスは `.site-header__intro` / `.controls__advanced` / `.grid-item__badge` / `.detail-hero__frame` / `.detail__placeholder` の 5 つで、作品名のハードコードは無い。`copy.lead` を参照する下流固有コードがあれば `copy.advanced` へ読み替えが必要。

### fix: SW の裏再取得が 404 のとき Cache API から消す／`_DBLink` 参照先の切り離しをテストで固定 (2026-11-02)

- **背景**: 高速化 4 コミット分のコードレビュー（本番で characters 675/426ms・relations の bootstrap 437〜586ms と、両ページ 1 秒未満を確認した時点）で見つかった 2 点。
  (1) `DataFetcher._revalidateInBackground()` が 404 で何もしないため、`data/` から消した・改名した JSON を一度読んだ訪問者には直リンク `/db/<消した DB>` が「キャッシュ/SWリセット」まで旧内容を返し続け、`fileExists()` も true のままだった。
  (2) `readDBShared()` の共有配列から取り出した 1 件を `cloneLinkedRecord()` で切り離す設計に、外しても落ちるテストが無かった。
- **変更**: `lib/sw-common.js` の `_revalidateInBackground()` は 404 で `cache.delete(url)`（ネットワーク失敗時は従来どおり残す）。`lib/data-common.js` の `cloneLinkedRecord()` は `structuredClone` 1 行に（SW / Node 22 とも対応済みで JSON フォールバックは走らない）。
  `tests/sw.datafetcher-memo.test.js` に 404 で消えるケース、`tests/enrich.dblink-clone.test.js`（新規）に `resolveDbLinkSuffixRef` / `resolveDbLinkPrimaryRecord` の切り離し 2 ケースを追加。`docs/api-sw-spec.md` §2.2 に 404 の扱いを追記。
- **影響範囲**: `lib/sw-common.js` / `lib/data-common.js` / `tests/` 2 本 / `docs/api-sw-spec.md`。レスポンス形状は不変。
- **下流への申し送り**: `lib/` 2 ファイルと `tests/` 2 本を対で取り込むこと（新規テストは実データ非依存）。

### perf: `bootstrap` の作品 / DB 収集を並行化（相関図の初回表示 20 秒 → 数秒見込み） (2026-11-02)

- **背景**: その３デプロイ後の本番実測で、Cache API が空の状態から `relations.html` を開くと `/pages/v1/bootstrap` に **20.7 秒**かかった。`handleBootstrapEndpoint()` が作品 → DB を順番に `await` するため、約 230 本のネットワーク往復が数珠つなぎになっていた（2 回目以降は 0.7 秒）。
- **変更**: `lib/sw-common.js` `handleBootstrapEndpoint()` で、作品ごとの収集（`buildWorkItem`）と作品内の DB ごとの収集を `Promise.all` で並行化。`works` / `databases` の順序は保つ（`Object.fromEntries` で DB 順どおり）。リクエストスコープのメモ化は Promise を共有する設計なので並行でも二重取得にならない。
- **影響範囲**: `lib/sw-common.js` のみ。レスポンス形状・順序は不変（Node 計測で出力バイト数一致 6,794,841）。
- **検証**: 開発環境（Live Server）で Cache API 空からの `bootstrap` 1056 → **578ms**、warm 270〜321ms。`npm test` 全件成功。
- **下流への申し送り**: `lib/sw-common.js` を取り込むだけ。

### perf: SW / UI の CPU コスト削減（相関図 bootstrap 1.0s → 0.4s、一覧描画 814ms → 270ms） (2026-11-02)

- **背景**: ネットワークをゼロにした後（下記 2 件）の残り時間を CPU プロファイルで追ったところ、SW 側は `db_Primary.json`（1.6MB）を 1 リクエストで 8 回パースし、`ReferenceResolver.resolveAllInAny()` が全フィールドを await 付きで深いコピーしていた。UI 側は一覧描画でレコード × field の回数だけスキーマ木を再帰探索し、`getQS()`（`URLSearchParams` 生成）と `getWorkIndexAliasDefs()` をレコードごとに呼んでいた。
- **変更**:
  - `lib/sw-common.js`: `DataFetcher.readDBShared(workId, dbName)` を追加（`readDB()` のリクエストスコープ・メモ化版。**読み取り専用**）。
  - `lib/data-common.js`: `_DBLink` / `$enrich` の参照先ルックアップ（`resolveDbLinkPrimaryRecord` / `resolveDbLinkSuffixRef`）が `readLinkedDBRecords()` 経由で `readDBShared()` を使い、取り出した 1 件は `cloneLinkedRecord()`（`structuredClone`）で共有元から切り離す。`ReferenceResolver.resolveAllInAny()` は `hasHashReference()` で参照キー（`#` 始まり × 文字列値）が無ければ引数をそのまま返す。
  - `lib/basic-renders/type-common.js`: `findNestedKey` / `findDictNameInSchema` を IIFE スコープへ出し、探索ルート（object 同一性）× キーで `WeakMap` メモ化。
  - `pages/characters.js`: `getQS()` を `location.search` 単位でメモ化（戻り値は浅いコピー）。`getWorkIndexAliasDefs()` を indexDef / 両 typedef の同一性で直近 1 件メモ化。一覧描画の yield を「5 件ごとの `setTimeout(0)`」から「20 件ごとの `MessageChannel`（`yieldToMain()`）」へ（非表示タブでは `setTimeout` が 1 秒単位に間引かれ、105 件の描画に 15〜20 秒かかる現象を本番で観測）。`asset-version` を `2026.11.02.2` へ。
- **影響範囲**: `lib/sw-common.js` / `lib/data-common.js` / `lib/basic-renders/type-common.js` / `pages/characters.js` / `pages/characters.html` / `tests/data-common.reference-resolver.test.js`（新規）/ `docs/api-sw-spec.md` §2.1。`pkg/nodejs` は `readDBShared` を持たないため従来経路（`readDB`）へ自動フォールバック。
- **検証**: 開発環境（Live Server・キャッシュ全命中）で `characters.html?c=NumberTales/Primary` の初期化 1243ms → **525ms**、`relations.html?r=NTS` の表示 1384ms → **673ms**（`bootstrap` 1056 → 374ms）。`npm test` 78 ファイル / 1435 件成功。
- **下流への申し送り**: `lib/` 3 ファイルと `tests/data-common.reference-resolver.test.js` を対で取り込むこと。`_DBLink` マージの出力は不変（参照先の取り出し方が変わっただけ）。

### perf: SW の `data/**` 取得を Cache API の stale-while-revalidate へ（10 分超の再訪でも 1 秒未満） (2026-11-02)

- **背景**: 直前の `perf`（下記）で 10 分以内の再訪は 0.9 秒になったが、GitHub Pages の `max-age=600` が切れると SW が条件付き要求（304）を**直列に 45 本以上**出して 10 秒へ戻った（本番実測: `/works` だけで 4.4 秒）。ネットワーク往復そのものを消さないと目標に届かない。
- **変更**（`lib/sw-common.js` の `DataFetcher`）:
  - `_fetchTextShared()`: Cache API（既存の `CACHE_NAME` = `100bl-api-v1`）に本文があれば即返し、無ければネットワーク → 200 を保存（404 は保存しない）。
  - `_revalidateInBackground()`: 命中時に裏で `fetch(url, { cache: 'no-cache' })` して差し替え。SW 生存中は同じ URL を 1 回だけ（`REVALIDATED_URLS`）。`no-cache` なのは、既定モードだと `max-age` 内の HTTP キャッシュの旧コピーを保存し直して push 後の反映が遅れるため。
  - `fileExists()`: 本文がキャッシュ済みなら `HEAD` を省く。
  - `_openDataCache()`: `caches` が無い環境（Node / Vitest）では null を返し、従来どおりネットワークだけで動く。
- **鮮度の約束**: `data/` push 後、最初のロードは旧データ（裏で更新）、次のロードから新データ。即時反映は UI の「キャッシュ/SWリセット」（`caches` 全削除）。詳細は `docs/api-sw-spec.md` §2.2。
- **影響範囲**: `lib/sw-common.js` / `tests/sw.datafetcher-memo.test.js`（Cache API フェイクで SWR の 5 ケース追加）/ `docs/api-sw-spec.md`。pages / svc / api の 3 SW すべてに効く。
- **検証**: 開発環境（Live Server）で warm リロード時の **JSON ネットワーク要求 0 本**（cold 57 本 → 0 本。残る HEAD 5 本は本文未キャッシュ DB の存在確認）。本番はデプロイ後に再計測。
- **下流への申し送り**: `lib/sw-common.js` と `tests/sw.datafetcher-memo.test.js` を対で取り込むこと。`CACHE_NAME` を変えている下流は、そのまま自分の名前の箱に入る。

### perf: SW のデータ取得で HTTP キャッシュを使い、進行中フェッチを束ねる（ページロード短縮） (2026-11-02)

- **背景**: 本番（GitHub Pages）でキャラシートが 1 ページ 4〜11 秒（`NumberTales/Primary`）、初回訪問は 17 秒かかっていた。SW の `DataFetcher.fetchJSON()` / `fileExists()` が `cache: 'no-store'` で、かつメモ化が 1 API リクエスト内に閉じていたため、1 ロードで **SW 発のネットワーク要求が 149〜158 本**（辞書 21 ファイル × 各 4 回、1.6MB の `db_Primary.json` × 3 回）出ていた。
- **変更**:
  - `lib/sw-common.js`: `DataFetcher._fetchTextShared(url)` を追加。`fetch` の `cache` モードを既定に戻し（GitHub Pages の `max-age=600` + ETag を活かす）、進行中の同一 URL フェッチをモジュールレベル `INFLIGHT_FETCH` で 1 本へ束ねる。共有するのは本文文字列までで、パースは利用側ごと（レコード本体の `_Commons` in-place 適用が混ざらない）。
  - `lib/page-api-bridge.js`: `ensureApiSW()` の `reg.update()` を await しない（初回訪問で sw.js + importScripts 7 本の再取得を待っていた。更新は次回ロードから効けば十分）。
  - `pages/characters.js` の `page-api-bridge.js?v=` と `pages/characters.html` の `asset-version` を `2026.11.02.1` へ。
- **影響範囲**: `lib/sw-common.js` / `lib/page-api-bridge.js` / `pages/characters.js` / `pages/characters.html` / `tests/sw.datafetcher-memo.test.js` / `docs/api-sw-spec.md` §2.2。pages / svc / api の 3 SW すべてに効く。
- **挙動の変化**: `data/` を push した直後、最大 10 分は旧データが見える可能性がある（HTML / JS と同じルール）。「キャッシュ/SWリセット」ボタンは HTTP キャッシュには触れない。
- **下流への申し送り**: `lib/` と `tests/` を取り込めば同じ効果が出る。`pages/characters.js` の変更は import の `?v=` だけ。

### feat: 相関図ファセットが `$IndexDef` 子要素の `$alt` を解釈 (2026-10-28)

- **背景**: 星屑の万華鏡の `Sign` は「十二宮（`Zodiac`）か惑星（`Planet`）のどちらか」を持つインデックスで、軸 `Sign.Zodiac` は `Planet` だけのレコードから値を取れなかった（`graph.facets.test.js` の実データ不変条件で失敗）。
- **変更**:
  - `lib/graph/graph-facets.js`: `collectFacets()` が `$IndexDef` 子要素の `$alt`（兄弟サブキー名。文字列／配列）を `alts: [{ path, dict, codeFrom }]` として軸に載せる。借り先は独立した軸にしない。`extractFacetValues()` は借り元が空のとき宣言順に借り先から値を取る。`UNSET_GROUP_KEY` の生 NUL 文字を `'\u0000unset'` エスケープへ置換（値は同一。ファイルがバイナリ扱いされるのを回避）。
  - `pages/relations.js`: ファセットのラベル解決（`resolveFacetLabelPack`）と URL code（`encodeDrillValue`）が、借り元の辞書で引けなければ借り先の `$dict` / `$display.facet.codeFrom` で引く。
- **影響範囲**: `$alt` を持たない既存の軸は挙動不変（`alts` は空配列）。下流は `lib/graph/` / `pages/relations.js` / `tests/graph.facets.test.js` を取り込むこと。
- **テスト**: `tests/pkg.nodejs.test.js`（`Works_Hidden` 作品配下の `DB_Hidden` を対象外に）と `tests/enrich.dblink.jump.merge.test.js`（null インデックス合流テストを実データ非依存のフィクスチャへ）も合わせて修正。

### test: `tests/meta.catalog.schema.test.js` を実データ非依存化 (2026-10-22)

- **背景**: 作品名（`Works_NumberTales`）と年代の実値（`EraGen` / `YearInEra` / `byRealYear`）をテストに直書きしていたため、上流でデータを更新するたびに中流 `JsonCharacterDB-Framework` の同期でコンフリクトしていた。
- **変更**: `data/Works_*` を走査し、全作品の `DB_Label_JP/EN` が文字列であること、`StoryEra` の `FromEra` / `ToEra` / `InEra`（`{value, about}` 包み可）が年代点の配列であることだけを検査する。実値は書かない。
- **下流への申し送り**: 中流にも同一ファイルを適用済み。以後このテストは上流／中流／下流で同一内容になるのでコンフリクトしない。

### fix: キャラシート UI の表示整理（重複行・JP/EN 混入・モバイル段組み） (2026-10-17)

- **背景**: References（共通資料）やモバイル幅で、同じ値が 2 行出る・JP 表示に英文が混入する・ヒーロー帯が 2 カラムのまま潰れる等の表示崩れがあった。
- **変更**:
  - `pages/characters.js`
    - `Summary`（suffix 無し・共有言語）を概要の候補に含める。従来は `Summary_JP → Summary_EN` の順だけで、JP 表示に `Summary_EN` が出ていた。
    - 基本情報テーブルで `*_JPReading` を base と同一視（読みは `用語名` 行に「JP （読み）」としてマージ済みのため）。
    - `$alt` で他キーから借りた値の行（enrich 済みは `_enrichment.altFallbacks`、未 enrich は labelKey の差で判定）は、貸し元が同じテーブルに居れば出さない（`Title ← Term_JP` の「資料名」重複）。汎用経路側も `shownKeys` で同様に抑止。
    - EN ラベルの逆引きを `*_JP` キーにも適用（`FormalName_JP` → `FormalName_EN.hashTag_EN`）。EN ラベルが無いときの最終手段は CamelCase を語に分ける（`BasicInfo` → `Basic Info`）。
    - JP 固定だった UI 文言（`画像なし` / `画像ギャラリー` / `画像データがありません` / `基本情報` / `プロフィール/テキスト` / `スペック/能力` / `関連情報` / `非公開` / `詳細情報を読み込んでいます...` / `閉じる` / `相関図を開く` / `さらに N 枚`）を `getUiCopyByLanguage()` へ寄せ、EN 表示で英語にする。
    - ヘッダーピルのラベルと値の間に `: ` を入れる（`進捗公開済み` → `進捗: 公開済み`）。
  - `pages/characters.sass`: `.thumb` / `.poster` の `::before` 文言を削除（JS 側 placeholder と二重で「画像なし画像なし」になっていた）。`.detail-hero` のサイズ指定を本体へ集約し、後勝ちで `@media (max-width: 720px)` の 1 カラム化を潰していた再宣言を削除。モバイルで `.control-row .grow` の `flex-basis: 320px` が縦方向の高さになって空白が出る問題を media query 側の selector に追加して解消。
  - `lib/section-renders/relation.js`: 関係ラベル無しのコメント行を `: - コメント` → `: コメント` に。
  - `data/db_type.json`: `Height_cm` / `Weight_kg` のラベルを `身長` / `Height`・`体重` / `Weight` に（`$display.unit` が値側に単位を付けるため `身長_cm 152 cm` と二重だった）。
- **影響範囲**: `pages/characters.js` / `pages/characters.sass`（`.css` 再生成）/ `pages/characters.html`（asset-version）/ `lib/section-renders/relation.js` / `data/db_type.json` / `tests/pages.characters.ui-output.test.js`。
- **下流への申し送り**: `pages/` と `lib/section-renders/relation.js` はフレームワーク側。`db_type.json` のラベル変更は本リポジトリ固有の data なので取り込み不要（下流で `Height_cm` 等の `hashTag_JP/EN` を持つなら同じ理由で単位を外すとよい）。

### feat: 創世紀元年を meta 宣言（`General.StoryEraEpochs`）し `YearInEra` を元年基準へ統一 + `StoryEra` / `Age` 整合テスト (2026-10-14)

- **背景**: 作品別 `db_meta.json` の `StoryEra` は `EraGen` / `YearInEra` / `byRealYear` を並置するが元年の宣言が無く、第8創世紀の起点が作品により 2045 / 2046、第9創世紀が 2048 / 2050 と食い違っていた。`Age` が DB の `InEra.byRealYear` 時点の年齢であることを機械的に確認する手段も無かった。
- **変更**:
  - `data/db_meta.json` の `General.StoryEraEpochs`（`$Def_StoryEra[]`・`YearInEra: 1` の点）に元年を宣言: 第6=1995 / 第7=2021 / 第8=2046 / 第9=2050。
  - 作品別 `db_meta.json` の `YearInEra` を `byRealYear` を変えずに元年基準へ統一（43 点）。元年より前は負数で表す（`-1` = 元前1年。0 年は無い）。`StoryEraAbout_JP/EN` の年数表記も同じ値へ追従（ShauErRiders は元から整合）。
  - `lib/wrapper-common.js` `eraSummary`: 負の `YearInEra` を「第N創世紀元前M年」/「Gen.N BCE M」で表示。
  - `tests/data.story-era.test.js`（新規）: (1) 全 `StoryEra` 点（`_Secondaries[].StoryEra` 含む）の `YearInEra` が元年との相対年数として `byRealYear` に合うこと、(2) 実年齢キャラクター（`Age` が数値・`BirthDay` に値あり・`ConceptAge` / `AnivDay` に値なし）の `誕生年 = InEra.byRealYear - Age` が、`$enrich: true` の `*_DBLink` で結ばれた参照先（`Age` が数値で `ConceptAge` / `AnivDay` を持たないレコード）と一致すること。
- **影響範囲**: `data/db_meta.json` / `data/Works_{FLInvestigator78,NumberTales,PastDivers,SinisterChangingGirls,UnauthedLogica,UnibyteLive,VirtuesUs}/DataBases/db_meta.json` / `lib/wrapper-common.js` / `tests/data.story-era.test.js` / `tests/wrapper-common.test.js` / `tests/meta.catalog.schema.test.js` / `docs/schema-meta-processing.md` §4.4 / `docs/wrapper-summary-registry.md`。
- **下流への申し送り**: `$Def_StoryEra.YearInEra` に負数（元前）が入り得る。`eraSummary` の表示と `tests/data.story-era.test.js` はフレームワーク側。下流で `StoryEra` を使う場合は自作品の `data/db_meta.json` に `General.StoryEraEpochs` を宣言しないと同テストが「元年未宣言」で落ちる（`StoryEra` や `$enrich: true` の `*_DBLink` を持たない下流は同テストを除外対象にする）。

### feat(addon-ai-tag): 合同絵の `AI_Optout` を OR で判定 (2026-10-12)

- **背景**: `AI_Optout` はレコード（DB / `_Secondaries` カテゴリ）単位でしか効かず、opt-out キャラと opt-in キャラが一緒に写る絵が opt-in 側の AIHints 参照画像に載りうる。
- **変更**: `tools/patch-aihints.mjs` に `collectOptoutImageKeys()` / `imageRefKey()` を追加。全作品・全 DB（ネスト DB 含む）を走査し、opt-out レコードが `Images.*`（`_DBCrossLinkPath` 含む）で参照する画像を `resolveImageInfo()` が返さなくなる。`--force-ai-optout` でもバイパスしない。
- **影響範囲**: `tools/patch-aihints.mjs` / `tests/patch-aihints.optout-images.test.js`（新規）/ `docs/api-sw-spec.md` §5.5。`addon-ai-tag` 限定（`develop` へは流さない）。

### feat: 創作ローカライズ校正 Skill `localize-proofread`（候補提示のみ） (2026-10-07)

- **背景**: `localize-en-draft` と `tools/deepl/` は「空の `_EN` を埋める」導線で、既にある英訳・対訳辞書・キャラスト本文を JP 原文と作品コンセプトに照らして**校正**する手順が無かった。
- **変更**: `.agents/skills/localize-proofread/`（正典）を追加。対訳・用語（造語/固有名詞/劇中スラング）・命名由来（他言語由来の綴り/語形）・文芸（`BodyBlocks` / `#Dialogue` / `Summary_*` / 外部原稿）の 4 レーンで指摘を起こし、`.cache/localize/proofread-report.md` に候補を書く。`data/` は書き換えない（反映は User 判断で `localize-en-draft` の挿入規則に従う）。`npm run deepl:eval` のレポートを前段入力にできる。言語サフィックスの新設（`_DE` 等）はスコープ外（スキーマ変更は `multi-localized` ブランチで別対応）。
- **影響範囲**: `.agents/skills/localize-proofread/**`（新規）/ `.claude/skills/localize-proofread/**`（生成物）/ `AGENTS.md`・`.github/copilot-instructions.md`（生成物）/ `.github/instructions/localization-en.instructions.md` / `docs/deepl-localization.md`（参照追加）。配布は既存の `.agents/skills` → `.claude/skills` ミラーのまま（Codex は `.agents/skills`、Claude は `.claude/skills`、Copilot は両方を自動探索）。スキーマ・UI・SW に変更なし。

### fix: `$alt` フィールドのenrichでアクティブDBを双方向に優先 (2026-10-07)

- **背景**: `$alt` のマージ抑止が `primary → alternative` の片方向だけで、アクティブDBに `BirthDay` がある場合でも、リンク先DBの `AnivDay` が追加されて表示に使われることがあった。
- **変更**: アクティブDBに `$alt` の primary 値がある場合、リンク先から対応する alternative フィールドをマージしない。既存の逆方向の抑止と合わせ、`BirthDay` / `AnivDay` のどちらがアクティブDBにあってもその値を優先する。
- **影響範囲**: `lib/data-common.js` / `tests/enrich.dblink.jump.merge.test.js` / `docs/api-sw-spec.md`。`$alt` のリンク enrich で、アクティブDB側の値がリンク先の代替キーにより表示上覆われるケースを防ぐ。

### feat: キャラクター一覧の並び順を進捗（`Progress`）グループ順にする `$display.listOrder` / `isListTop` (2026-09-24)

- **背景**: 一覧は JSON のレコード順（番号順）固定で、未着手のキャラが公開済みキャラより先に出ていた。
- **変更**:
  - `$DefType` の `$display.listOrder: true` を「このフィールドを一覧の並び順キーにする」宣言として追加。
    並び順は対応する辞書 `$EnumDef_<hashTag>` の宣言順（＝進捗タグごとのグルーピング）。
  - 辞書行の `isListTop` は 3 値。`true` = 1 つのグループにまとめて最上位（直並び・畳まない）、
    `null`・未指定 = 中間、`false` = 末尾。同じ段の中は `listOrderNum`（小さいほど前 / 未指定は辞書の宣言順）。
  - `isListTop: true` 以外のコードはコードごとに `<details class="list-group">` へ入り、折りたためる（既定は閉じる、
    summary は辞書ラベル＋件数）。進捗未設定のレコードは畳まずに末尾へ。
  - `$EnumDef_Progress` の現状値: 最上位 = `unprofiled` / `unreleased` / `released` / `accepted` / `accepted\nremadeReleased`、
    中間 = `nowRecreating`(1) → `nowCreating`(2) → `accepted\nnowRemaking`(3)、末尾 = その他（`isListTop: false`）。
  - 辞書に無いコードは末尾。同順位内は元の並び（番号順）を保つ（`sort` は安定）。
- **影響範囲**: `pages/characters.js`（`renderList()`）/ `pages/characters.sass` / `pages/characters.html`（asset-version）/
  `data/db_type.json`（`Progress.$display`）/ `data/db_meta.json`（`$EnumDef_Progress`）/ `docs/schema-meta-processing.md` §3.3。
  並び替え・グループ化は `$display.listOrder` を宣言したフィールドがある場合のみ働くため、宣言が無い環境は従来どおり。
- **下流への申し送り**: 一覧の表示仕様変更。フレームワークだけ取り込む場合は `$display.listOrder` 未宣言＝無効なので、
  必要な作品側で `$DefType` と辞書行へ宣言を足してください。

### fix: cross-work `$Def_DBLinkRef` enrich に meta（`$DetailLayout`）ガードを追加 + `$enrich: false` を enrich 禁止宣言として一般化 (2026-09-24)

- **背景**: `EnrichmentProcessor.enrichRecords()` のルート `_DBLink` 経路は cross-work 時に
  typedef（`declaredKeys`）と meta（`$DetailLayout.subFields`）の 2 段ガードを掛けていたが、
  `$enrich: true` の `*_DBLink` suffix 経路（`$Def_DBLinkRef`）は typedef ガードだけだった。
  typedef はグローバル `data/db_type.json($DefType)` を含むため実質「全項目許可」となり、
  参照元作品の `$DetailLayout` が列挙していない項目（`Summary_JP` / `ColorPalette` /
  `RelationNotes_JP` / `AdditionalDesigned_*` など）まで参照先作品から流れ込んで表示されていた
  （例: アンオースドロジカ `AttackerZeroid/61` にナンバーテールズ側の本文が丸ごと出る）。
- **変更**:
  - cross-work の `$enrich` マージへ meta ガード（`layoutKeys`）を追加。参照元作品の
    `db_meta.json` の `$DetailLayout`（`headerPills` + `basicFields` + `subFields`、`$alt` 代替キーと
    ベース名 ↔ `_JP` / `_EN` 展開を含む）に列挙された項目だけを持ち込む。`$DetailLayout` が
    無い作品は従来どおりスキップ（欠損耐性）。
  - `$DefType` の `$enrich: false` を「そのフィールドは参照先から穴埋めしない」という
    **enrich 禁止宣言**として通常フィールドにも適用（従来は `*_DBLink` フィールドの
    解決可否のみに作用）。同一 Work / cross-work の双方に効く。
  - cross-work の `declaredKeys`（typedef ガード）へもベース名 ↔ `_JP` / `_EN` の言語別名展開を適用。
    グローバル typedef が `FirstPersonCalling` のように suffix 無しで宣言しているのに対し、
    実データは `FirstPersonCalling_JP` / `_EN` を使うため、従来は meta が宣言していても
    呼称フィールドが cross-work マージから落ちていた。
  - `mergeFromLinkedRecord()` の meta 許可リストを `allowKeys` オプションに一本化し、ルート `_DBLink`
    経路にも `fieldEntriesByKey` を渡すようにした。
- **影響範囲**: `lib/data-common.js` / `tests/enrich.dblink.jump.merge.test.js` / `docs/api-sw-spec.md`。
  cross-work `AnotherRegions_DBLink` を持つ全作品（UnauthedLogica / SinisterChangingGirls /
  PastDivers / VirtuesUs / NumberTales / FLInvestigator78 / UnibyteLive）の enrich 出力から、
  `$DetailLayout` 未宣言の項目が落ちる。同一 Work 内リンクと自前フィールドの表示は変わらない。
- **下流への申し送り**: enrich のマージ規則変更。`tools/build-roleplay-prompts.mjs` の
  `enrichRecordFromLinks()` は同じ規則を独立実装しており、**今回は未追従**（プロンプト生成物の
  差分が出るため別途判断）。揃える場合は meta ガードと `$enrich: false` を同様に実装すること。

### feat: ロールプレイプロンプト生成で不足フィールドを enrich 付き `*_DBLink` から補填 (2026-09-17)

- **背景**: `tools/build-roleplay-prompts.mjs` は DB の実値だけを差し込むため、別作品・別 DB に
  本体設定を持つキャラ（`$enrich: true` の `*_DBLink` で結ばれた同一存在）のプロンプトが
  性格・趣味・呼称などを欠いたまま生成されていた。
- **変更**: 生成対象レコードの空フィールドを、`$enrich: true` を宣言した `*_DBLink` の参照先から
  穴埋めする（`collectEnrichLinkFields()` / `collectDeclaredTopLevelKeys()` / `enrichRecordFromLinks()`）。
  規則は `lib/data-common.js` の `mergeFromLinkedRecord()` に合わせ、空値（`undefined`/`null`/`''`/`[]`）のみ
  穴埋め・`hideText` 尊重・画像と `_` 始まりキーは対象外・cross-work は対象作品 typedef の宣言済み
  トップレベル項目のみ。補填件数はサマリ行の `enriched=N` に出力。
- **影響範囲**: `tools/build-roleplay-prompts.mjs` / `tests/data.roleplay-prompts.test.js` /
  `docs/roleplay-prompt-generation.md`。`ConversationPattern` の充填判定は **enrich 補填後**の値で行うため
  （CP 自体が参照先にしか無いケースがあるため）、同一存在の参照先が CP を持つレコードが新たに
  生成対象へ入る（`plan` で NumberTales SemiPrimary 2 件 / FLInvestigator78 Dealer 2 件が未生成として残る）。
- **下流への申し送り**: フレームワーク側のツール変更。`db_type.json` の `$enrich` 宣言の解釈は SW/enrich と
  同じ規則を独立実装しているため、enrich のマージ規則を変えるときは両方を更新すること。

### feat: 豹変系女子のロールプレイプロンプトテンプレートを追加 (2026-09-17)

- `data/Works_SinisterChangingGirls/RoleplayPrompts/roleplay-prompt.tpl.md` を追加（ベースは
  DestinyFoxRecords 版。二重人格向けに `displayName` を `Name_JP | altquote` へし、`Summary_JP` /
  `CodeName_JP` / `BirthDay` / `AvoidedTopics_JP` の行を追加）。
- `DB_Primary/roleplay-prompt-S.md`（六花雙葉／クィーン・トゥエルヴ）と `-N.md`（零零／千歳 玲）を生成。
  いずれも `ConversationPattern` を自 DB に持たず、上記の enrich 補填（`AnotherRegions_DBLink` →
  アンオースドロジカ / ナンバーテールズ）で揃っている。

### fix: 旧綴り別名解決を Python / C# クライアントへ追従 + エイリアス表のパリティ検査を追加 (2026-09-14)

- **背景**: PR #34 のレビュー指摘（Copilot）。旧綴りの作品IDエイリアス（`ShouArRiders` → `ShauErRiders`）を
  `pkg/nodejs` と `pkg/cloudflare` にだけ追加したため、同一 API サーフェスを持つ
  `pkg/python` / `pkg/csharp` は依然として旧ディレクトリ `Works_ShouArRiders` を読みに行き、
  互換性の挙動が言語ごとに分岐していた（`pkg/mcp` は Node.js クライアント経由のため自動追従）。
- **修正**:
  - `pkg/python/creationsdb/client.py`: `_LEGACY_WORK_ID_ALIASES` を新設し `_to_work_key()` に適用。
    `_LEGACY_WORK_DIR_ALIASES` にも `ShouArRiders` → `Works_ShauErRiders` を追加。
  - `pkg/csharp/CreationsDBClient.cs`: `LegacyWorkIdAliases` を新設し `ToWorkKey()` に適用。
    `LegacyWorkDirAliases` にも同エントリを追加。
  - `pkg/cloudflare/worker.js`: `LEGACY_WORK_ID_ALIASES` の宣言を `toWorkKey()` の**前**へ移動
    （PR #34 では参照より後に宣言していた。挙動は変わらないが宣言順として不適切だったため）。
- **テスト**:
  - `tests/pkg.client-alias-parity.test.js`（新規）: エイリアス表は SSOT を持たず 7 ファイルへ独立に
    書かれているため、各ソースから表を抽出して**全ファイルで一致すること**を機械検査する。
    あわせて「作品IDエイリアスには対応するディレクトリエイリアスが必ず伴う」不変条件
    （PR #33 の取りこぼしそのもの）と、解決先が `data/` と `CreationWorks` に実在することも検証。
    Python / C# は実行環境（python3 / dotnet）が CI に無いためソース解析で担保する。
  - `tests/pkg.nodejs.test.js`: 旧綴り `ShouArRiders` での `getRecords()` / `getWorkMeta()` が
    現行綴りと一致することの回帰テストを追加（レビュー指摘への直接対応）。
- **下流への申し送り**: エイリアス表を追加・変更するときは 7 ファイルすべてを同時更新すること。
  漏れは `tests/pkg.client-alias-parity.test.js` が検出する。API シグネチャの変更は無し。

### fix: 獣爾騎兵の旧綴り別名解決を API / SW 経路へ追加 + `Summary_EN` の旧英名残存を置換 (2026-09-12)

- **背景**: PR #33 の旧直リンク互換（`ShouArRiders` → `ShauErRiders`）が `lib/viewer-locator.js`（ビューア側）にしか無く、
  API / SW 経路（`pkg/cloudflare/worker.js`・`lib/sw-common.js`・`lib/data-common.js`）には無かった。
  D1 を `--clean` で再同期すると works/dbs/records のキーは現行綴りのみになるため、
  `/api/v1/Works_ShouArRiders/...` が 404 になる（GitHub トリアージ報告・実読で確認済み）。
- **修正方針**: ディレクトリ名のエイリアス（`Proxies` 方式）だけでは D1 の `works.key` 検索や
  `db_meta.json` の `CreationWorks` キー参照が旧キーのまま残るため、**作品IDの正規化点で読み替える**。
  - `pkg/cloudflare/worker.js`: `toWorkKey()` に `LEGACY_WORK_ID_ALIASES` を適用（D1 / R2 とも現行キーで引く）。
  - `lib/sw-common.js`: `DataUtils.toWorkKey()` に同エイリアスを適用（api/svc/pages の 3 SW すべてに効く）。
    `LEGACY_WORK_DIR_ALIASES` にも `ShouArRiders → Works_ShauErRiders` を追加。
  - `lib/data-common.js`: `normalizeLegacyWorkKey()` を新設し `normalizeWorkId()` / `toWorkKeyFromWorksTitle()` から利用。
    SW の importScripts 同一グローバル衝突を避けるため const 名は `DATA_COMMON_LEGACY_WORK_ID_ALIASES`。
  - `pkg/nodejs/index.mjs`: `toWorkKey()` / `LEGACY_WORK_DIR_ALIASES` に同エイリアスを追加。
  - `pages/characters.js`: `normalizeWorkKey()` を `workKeyForURL()` ベースに統一（内部キー正規化でも旧綴りを解決）。
    `LEGACY_WORK_DIR_ALIASES` にも追加。
- **データ**: `data/Works_ShauErRiders/DataBases/db_Primary.json` の `Summary_EN` に残っていた旧英名
  `Shou-Ar Riders`（10 レコード・15 箇所）を `Shau'er Riders` へ置換。
- **テスト**: `tests/legacy-shauer-work-alias.test.js`（新規）— sw-common の `toWorkKey()`、data-common の
  `resolveWorksReference('ShouArRiders')` / `normalizeWorkId()`、Workers の `/api/v1/Works_ShouArRiders/meta` が
  D1 / R2 を現行キーで引くこと、`db_Primary.json` に旧英名が残っていないことを検証。
- **下流への申し送り**: `lib/sw-common.js` / `lib/data-common.js` / `pkg/nodejs` の作品ID正規化が旧綴り別名を含むようになった
  （シグネチャ不変）。エイリアス表は 5 箇所（viewer-locator / sw-common / data-common / worker / nodejs）に分散しているため、
  今後の改名時は同時に更新すること。**R2/D1 反映は `wrangler deploy` が必要**（データ再同期は `db_Primary.json` の差分のみ）。

### fix: 獣爾騎兵の英語表記を `ShauErRiders` / `Shau'er Riders` へ全改名 (2026-09-12)

- **背景**: 作品識別子 `ShouArRiders` / 表示英名 `Shou'ar Riders` は、ガイドライン正典（`guideline.en.md`）の
  `Shau'er Riders` と綴りが食い違っていた（2026-09-11 のログで保留していた統一を User 判断で実施）。
- **改名内容**（大文字小文字を区別した一括置換。`Shou'Ar` の揺れも `Shau'er` へ正規化）:
  - 識別子: `Works_ShouArRiders` → `Works_ShauErRiders`（`data/` ディレクトリ改名・`db_meta.json` キー・全 `Scope` 配列・テスト）
  - 表示英名: `Shou'ar Riders` → `Shau'er Riders`、`Shou'arSurpluses` → `Shau'erSurpluses`（辞書・trans・`_EN` 本文。SCG 側の言及含む）
  - コード/docs: `pages/characters.js` の作品ラベル表、`pkg/mcp`・lib コメント、`docs/localization-*` ほか、`AGENTS.md` 作品シリーズ表記
- **旧直リンク互換**: `lib/viewer-locator.js` に `LEGACY_WORK_ALIASES`（`ShouArRiders` → `ShauErRiders`）を追加し、
  `workKeyForURL()` / `parseViewerLocator()` と `pages/characters.js` の `getQS()` read 側で解決。
  公開済みの `?c=ShouArRiders/...` は表示時に新綴りへ書き換わる。`?b=` は `Works_Code: SAR` 基準のため無影響。
  副作用として `getQS().work` は常に短縮形へ正規化される（`normalizeWorkKey()` が接頭辞を付け直すため挙動は等価。
  `tests/pages.characters.url-params.test.js` を追従＋別名解決の回帰テストを追加）。
- **不変のもの**: 公式サイト URL `shouar-riders.com`（実ドメイン）、`Works_Code: SAR`、`guideline*.md`（既に正典表記）、
  過去の履歴ログ（`_work_in_progress/` / 本ファイルの旧記述）。
- **生成物再生成**: `.github/copilot-instructions.md`（`npm run agents:build`）、`calendar/100beautieslab-creations.ics`。
- **下流への申し送り**: `lib/viewer-locator.js` の `workKeyForURL()` が別名解決を含むようになった（シグネチャ不変・出力は短縮形のまま）。
  `pages/characters.js` の `getQS().work` の正規化も同様。データの作品改名自体は創作データのため同期対象外。
  **R2/D1 への反映はマージ後に `scripts/migrate.mjs` 再実行 + `wrangler deploy` が必要**（旧 `ShouArRiders` キーの掃除含む）。

### docs/data: 創作ガイドラインを新規 4 タイトル向けに補填 + 獣爾騎兵の公式サイトを `db_meta.json` へ登録 (2026-09-11)

- **背景**: `guideline.md`（2026.1.27 版）の利用許可タグ列挙と OK/NG 表に、`data/db_meta.json` へ登録済みの
  ハンカクライブ（UBL）／我ら美徳の桜花兄弟（VTU）／アンオースドロジカ（UAL）が無く、豹変系女子（SCG）も表に列が無かった。
- **合意プロセス**: `/grilling`（本 PR で取り込んだスキル）で 3 ラウンドの質問を行い、値・注釈文・英訳はすべて User の回答どおり。
  `AGENTS.md` の「ガイドライン本文はエージェントが編集しない」原則に対し、**この作業に限り User が明示的に直接編集を許可**した。
- **`guideline.md` / `guideline.en.md`**（同じ差分を両言語へ反映、更新日 2026.9.11）:
  - 利用許可のタグ列挙に `#ハンカクライブ` / `#我ら美徳の桜花兄弟` / `#アンオースドロジカ` を追加。二次創作タグ区分は不変。
  - 違反行為⑤の公式サイト一覧に運命線探偵78・獣爾騎兵を追加（どちらも `www.` 無しを正とする）。
  - OK/NG 表: 「ハンカクライブ」列を新設（パストダイヴァーとその他の間）。見出しを「ナンバーテールズ／アンオースドロジカ（※4'）」
    「その他（豹変系女子／我ら美徳の桜花兄弟 ほか）（※9）」へ変更。既存列の値は不変。
  - 注釈: ※4・※5 にアンオースドロジカでの適用範囲を追記、※4' を ※4 直後に新設、※9 を差し替え、※10・※11 を新設。
  - 英語版の獣爾騎兵表記は既存の `Shau'er Riders` のまま（`db_meta.json` の `Shou'ar Riders` との統一は別途）。
- **`data/db_meta.json`**: `#Works_ShouArRiders.Works_OfficialLinks` に公式サイト（`https://shouar-riders.com/`）を追加。
  運命線探偵78 は登録済みの `www.` 無し URL を正として据え置き。
- **下流への申し送り**: `guideline*.md` / `data/**` は創作データのため下流の同期対象外。フレームワークへの波及なし。

### skills: `grilling` / `grill-me` をリポジトリ共通スキルとして取り込み (2026-09-11)

- **背景**: `/grilling`（`/mattpocock-skills:grilling`）を呼んでも `Unknown command` になり、`/skill-doctor` でも未ロードだった。
  Matt Pocock さんのプラグイン `mattpocock-skills` は各ローカルで個別インストールが必要で、リモートセッションや
  他エージェント（Codex / Copilot）には配布されないため。
- **対応**: [mattpocock/skills](https://github.com/mattpocock/skills)（MIT License）の
  `skills/productivity/grilling` と `skills/productivity/grill-me` を `.agents/skills/` へ逐語コピーし、
  `npm run agents:build` で `.claude/skills/` へミラー。`agents/openai.yaml` も同梱（Codex 向けメタ）。
  - `/grill-me` … User が明示的に打つ入口（`disable-model-invocation: true`）。中身は `grilling` へ委譲。
  - `/grilling` … 設計ツリーの「前提が確定した質問」だけをラウンドでまとめて投げるインタビュー本体。
- **リポジトリ固有の適用メモ**（各 SKILL.md の区切り線の下）: 質問は日本語・一春の口調で書く／推奨回答で創作内容の値を
  生成しない（`AGENTS.md` §8）／事実はリポジトリ探索で埋め、User には判断だけを投げる。上流本文は書き換えない。
- `AGENTS.md` §9 に「第三者スキルの取り込み」ルールを追記（`.github/copilot-instructions.md` は再生成）。
- **下流への申し送り**: `.agents/` / `.claude/` は下流の同期対象外（`docs/fork-sync.md`）のため波及なし。

### fix: 資料系 DB の画像ディレクトリ解決が `#Ref_Vocabulary` へ追従できていなかった (2026-09-07)

- **症状**: SW 疑似 API の enrich 出力（`_enrichment.images`）で、References レイヤーの DB `Vocabulary` の画像が
  存在しない `Images/DB_Vocabulary/` へ解決されていた（実測: `/data/Works_NumberTales/Images/DB_Vocabulary/concept-figure/cnsp-fg_NTsHumanoid.png`）。
  正しくは `Ref_Vocabulary`。`ref_Vocabulary.json` の画像保有 2 レコードが該当。
- **原因**: `ImageProcessor.mapDbNameToImageDir()` の `refMapping` が
  `#Ref_Glossary` → `#Ref_Vocabulary` の改名に追従しておらず、旧名 `Glossary` のまま残っていた。
  同メソッドへ渡るのは SW ルート由来の**接頭辞なしの素名**で、`#DB_*` は既定の `DB_` 補完で足りるが
  `#Ref_*` / `#Loc_*` は素名から判別できないため、この例外表が唯一の解決手段になっている。
- **UI 側は無傷だった**: `pages/characters.js` は `DB_Layer` を引数で受け取る汎用分岐
  （`References` → `Ref_<DB名>`）を持ち、`tests/pages.characters.ui-output.test.js` が緑で押さえていた。
  影響は SW/enrich 経路に限定される。
- **対応**:
  - `lib/data-common.js` / `pages/characters.js` の `refMapping` を `Vocabulary` / `Reference` へ修正。
    あわせて `lib/` 側の接頭辞素通し判定に `Loc_` を追加（UI 側と条件を揃えた）。
  - **`dbMapping`（9 エントリ）を両実装から削除**。全エントリが既定補完 `` `DB_${rawName}` `` と同値の
    死にコードだった（実データの `#DB_*` 12 種のうち 4 種は表に無く、既定補完で正しく解決できていた）。
  - 例示が旧名のままだった `README.md` / `docs/schema-meta-processing.md` /
    `pkg/cloudflare/schema/d1-init.sql` のコメントを更新。
- **再発防止**: `tests/image-dir-mapping.test.js` を新設し、**実データのカタログキーと突き合わせて**固定した。
  「画像を持つ資料系 DB は `Vocabulary` / `Reference` の 2 つだけ」を assert しているため、
  新たに画像を持つ `#Ref_*` / `#Loc_*` が増えたら赤くなり、例外表の更新漏れに気づける。
- **原理的な制約を明文化**: 実データに `#Ref_Society` と `#Loc_Society` が併存するため、
  **素名だけの汎用解決は不可能**。表を増やす前に呼び出し側で `DB_Layer` を渡すべきであることを
  JSDoc とテストに残した（現状 `Society` はどちらも画像を持たないため実害なし）。
- `pages/characters.html` の `asset-version` を `2026.09.07.1` へ更新（`characters.js` のキャッシュ影響のため）。
- **下流への申し送り**: `lib/data-common.js` の変更のため下流 2 本へ波及する。挙動が変わるのは
  「素名で `Vocabulary` を渡したとき」と「`Loc_` 接頭辞付きを渡したとき」だけで、`#DB_*` 系の解決は不変。

### fix: AIHints の参照画像 URL 640 件が 404 だったのを修復 (2026-09-07)

> 本エントリは `addon-ai-tag` ブランチ固有（AIHints は `develop` に含めない運用）。

- **症状**: `AIHints` の `reference_images` に載っている URL 723 件のうち **640 件が 404**。
  `develop` 取り込みマージの検証中に発見したもので、**マージが原因ではなく積年の不整合**
  （マージ前の時点で既に 638 件が壊れていた）。下流 GeneratorsAI が原典画像を引く経路そのもので、
  「生成画が原典の作風と似ない」（CreationsAI Issue #1）に効いている可能性がある。
- **原因は 2 系統**:
  1. **456 件**: 2026-08-02 の「画像ファイル名をインデックスバッジへ一括改名（640 ファイル）」に
     AIHints 側が追従していなかった（`cnsp_img1.png` のような旧名を指したまま）。
  2. **184 件**（92 レコード × 2）: 語彙 DB の catalog key が `#Ref_Glossary` → `#Ref_Vocabulary` へ
     改名され画像フォルダも移ったのに、`AIHints.work_common.reference_images` が旧パスのままだった。
     `work_common` はレコード単位ではないため `--fix-refs` の対象外で取り残されていた。
- **対応**: 1 は `tools/patch-aihints.mjs --fix-refs --apply` を 3 DB へ適用（`8dbb901`）。
  2 はデータの URL を `Ref_Vocabulary` へ修正し、あわせて**再発源である
  `resolveWorkCommonRefs()` の走査先**（`Ref_Glossary/concept-figure` → `Ref_Vocabulary/concept-figure`）と
  `docs/ai-hints-usage.md` / `db_type.json` のラベルを追従させた（`b7acebb`）。
  結果、**参照 URL 817 件すべてが実体に解決**（`--upgrade-schema` は `schema-unchanged=92` の no-op で再発しない）。
- **タグ・創作テキストは無変更**: 構造比較で「変化した 107 レコードすべてが `reference_images` のみ」を確認済み。
  `--resync-structural` は 3 DB とも `resync-unchanged` を維持。
- **本番確認**: `Ref_Vocabulary/concept-figure/cnsp-fg_NTsCoreFolder.png` が HTTP 200、
  旧 `Ref_Glossary/...` は 404。
- **申し送り（`develop` 側・未修正）**: `lib/data-common.js` / `pages/characters.js` の
  `mapDbNameToImageDir()` にある `refMapping` が `Glossary: 'Ref_Glossary'` のままで、
  `Vocabulary` を渡すと存在しない `DB_Vocabulary` へ解決される。`Ref_Vocabulary` と完全形で渡す経路は
  正しく動くため潜在バグの可能性が高いが、`develop` 所有ファイルのため本ブランチでは修正していない。
  同様に `README.md` / `docs/schema-meta-processing.md` / `pkg/cloudflare/schema/d1-init.sql` の
  例示も旧名のまま。

### data: corefolder 画像を原寸化（3.25 倍）＋ 画像参照の破損 1 件を修正 (2026-09-07)

- **下流要件**: [CreationsAI Issue #1](https://github.com/radiann-kswg/100BeautiesLab_CreationsAI/issues/1) 依頼2。
  収録画像が Web 用縮小版で、作風の核（線幅・塗りのエッジ）が失われており、生成参照と LoRA 再学習の
  双方のボトルネックになっていた。
- **対応**: `corefolder`（emstk 系）を 3.25 倍で差し替え（`e95b720`）。
  **長辺 1024px 未満は 194 枚 → 0 枚**（最小 1235 / 中央値 1557 / 最大 3481 px）。
  `data/` 全画像は 71.0 MB → 81.0 MB（+10 MB）。
  対象が corefolder のみで足りる根拠（`arts` 中央値 1200px / `concept` 1180px / `catalog` 9000px は対応不要、
  `attr` は属性アイコンのため対象外）は `_work_in_progress/2026-09-06_progress_corefolder-image-resolution.md`。
- **スキーマ・コードの変更は無し**。画像パス解決は解像度を参照しないため、同じパスへの上書きだけで
  SW 疑似 API / Workers 実 API / 下流データセットのすべてに反映される。
  Issue が代案に挙げた「原寸パスを引けるメタの追加」は採らなかった（パス体系の二重化は
  `$image` 解決・`Images/DB_*` 規約・`_DBLink` の画像穴埋め制約すべてに分岐を増やすため）。
- **画像参照の破損 1 件を修正**: `db_Primary.json` の `#47` / `#74` が
  `chattingArt/2023/chart_imgNTS-47,NTS-74-humanoid` を指していたが `chattingArt/` に年フォルダは無い
  （年フォルダ運用は `humanoids/` のみ。`cc0aa87` からのコピペ由来）。該当 2 レコードの絵チャット画像は
  それまで表示されていなかった。全 21 DB の `Images` 参照 **643 件**を照合し、実体なしが 0 件になったことを確認。
- **テストの追従**: 拡大処理の色空間往復で全チャンネルが一律 -1 ずれたため
  （`#ED5D47` → `#EC5C47` / `#FFFFFF` → `#FEFEFD`）、`tests/patch-colorpalette.test.js` の
  完全一致 2 件を**色差による判定**（閾値 3）へ変更。抽出ロジック自体は無傷であることを実測で確認済み
  （チップ値との距離 1.00〜1.73 / 共通色除外は `SOLID_EXCLUDE_TOL = 6` に対し距離 2.45 で正常動作）。
- **申し送り（未修正）**: Role の根拠である `measurePaletteCoverage()` の主色判定が差し替え前後で入れ替わった。
  `buildForegroundMask()` が透過素材に不向きなことが表面化したもので、既存テストでは検知できない。
  配色の主従は創作判断を含むため User 判断待ち（`_work_in_progress/2026-07-25_remaining-task.md` の **T-37**）。
- **下流への申し送り**: 画像バイナリが全面的に入れ替わったため、CreationsAI 側はサブモジュール更新後に
  `image-index.json` の再ビルドが必要（`width` / `height` / `long_edge_px` / `is_large_original_candidate` が変わる）。

### feat: AIHints を `DB_SemiPrimary` / `DB_SelfSecondary` へ seed（NumberTales・18 件）(2026-09-06)

> 本エントリは `addon-ai-tag` ブランチ固有（AIHints は `develop` に含めない運用）。

- **下流要件**: [CreationsAI Issue #1](https://github.com/radiann-kswg/100BeautiesLab_CreationsAI/issues/1) 依頼1。
  `has_ai_hints` で絞る下流の `get_characters()` から SemiPrimary / SelfSecondary が丸ごと列挙できず、
  オフライン・API 障害時に生成不能だった。
- **対応**: 新規コードを足さず既存モードの 4 段適用で seed。
  `--suggest` → `--apply-appearancedetail`（`AppearanceDetail` 保有分のみ）→ `--apply-colorpalette` → `--fill-todos`。
  **SemiPrimary 11 件 / SelfSecondary 7 件**（Issue が名指しした `3x11` を含む）。
  2026-07-17 の基盤整備ログで「`AppearanceDetail` 待ち」としていた前提は解消済みだった
  （画像保有レコードの `ColorPalette` 100% / `AppearanceDetail` 21 件中 16 件）。
- **到達上限**: 残る 158 件は `skipped-no-image`（参照画像が 1 枚も無い）。画像投入待ちの別軸タスク。
- **`--resync-structural` を収束**させた（seed 直後は `resync-applied=10/5` で no-op ではなく、
  そのまま push すると `aihints-structural-resync.yml` が即 PR を起こす）。適用後は 3 DB とも `resync-unchanged`。
- **`tools/patch-aihints.mjs` の既存バグ修正**: `parseRecordSpec()` の許可文字集合 `^[0-9A-Za-z_\-]+$` が
  `777.Jackpot` / `777.Jackpot-mp` を弾いていた（同ファイルの `compareNums()` JSDoc が実在 Num として挙げている値）。
  兄弟ツール `tools/patch-colorpalette.mjs` の同名関数と同じく、範囲でも純整数でもないトークンは
  文字列 Num としてそのまま通す方式へ揃えた（`%` / `∞` にも同時に効く）。
- **テスト**: `tests/aihints.schema.test.js` のレコード側 `describe` を 3 DB へ `describe.each` 化。
  `tests/patch-aihints.gates.test.js` の「まだ 0 件」期待値を「AIHints を持つレコードは必ず `Images` を持つ」へ差し替え
  （件数スナップショットは避ける。同ファイルの 2026-08-19 方針）。
- **`db_Primary.json` は 1 バイトも変更していない**（AIHints 92 件・`resync-unchanged=92`）。
- **下流への申し送り**: `migrate-aihints.mjs` の per-record `_Secondaries` opt-out 判定が未対応のまま。
  SelfSecondary に実データが入ったことで latent ではなくなったため、D1 投入前に対応が必要。
- 詳細: `_work_in_progress/2026-09-06_progress_aihints-seed-semiprimary-selfsecondary.md`

### fix: CI の Node を 22 系へ固定（jsdom/undici の要求と不整合で全ワークフローが Node 20 だった）(2026-09-04)

- **症状**: AIHints 構造的再同期ワークフローの「テスト」ステップが `npm test` で失敗し続けていた
  （[Actions run 33830375654](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/actions/runs/33830375654)）。
  再同期処理そのものは成功しており、落ちていたのは jsdom を使う 4 スイート
  （`pages.characters.ui-output` / `pages.characters.url-params` / `pages.characters.value-format` / `section-renders.relation`）。
- **原因**: `jsdom@30.0.1` が依存する `undici@8.10.0`（`engines: node >=22.19.0`）が
  `require('node:worker_threads').markAsUncloneable` を使う。この関数は **Node 22.10.0 以降にしか存在しない**ため、
  ワークフローが固定していた Node 20 では `undefined` となり
  `TypeError: webidl.util.markAsUncloneable is not a function` で import 段階から落ちていた。
  ローカル（Node 24 系）では素通りするため、手元検証をすり抜け続けていた
  （`_work_in_progress/` に 8/29・8/31・9/2 と 3 回トリアージ済みで未着手のまま再発）。
- **対応**: 全ワークフローの `node-version` を `"20"` → `"22"` に統一（`cf-api-sync.yml` 2 箇所 /
  `gcal-sync.yml` / `jekyll-gh-pages.yml`、および `addon-ai-tag` 側の `aihints-structural-resync.yml`）。
  あわせて `package.json` の `engines.node` を実態に合わせて `>=18.0.0` → `>=22.19.0` へ修正。
- **下流への申し送り**: `engines.node` の引き上げは下流 2 本にも波及する。Node 20 以下の環境では `npm test` が
  動かなくなるため、下流の CI も Node 22 以上へ揃える必要がある（`.github/**` は同期対象外のため各リポジトリで個別対応）。
- 再発防止として `AGENTS.md` の「テスト戦略」に Node 下限の根拠を明記した（生成物も `npm run agents:build` で追従）。

### feat: 相関図の圧縮ロケータ `?r=NTS/100BL` とバッジによるフォーカス `f=NTS-57` (2026-09-03)

- **相関図 URL を `r=[<map>/]<Works_Code>/<段の値...>` へ集約**（旧 `m` / `d` は読み取りのみ互換、生成しない）。
  文法は `lib/relations-locator.js`（新規・DOM 非依存）、値の解決は `pages/relations.js` の `resolveLocators()`。
  `_work_in_progress/2026-08-20_progress_relations-url-locator.md` の設計案を実装したもの。
- **段の値の短縮は宣言駆動**: `lib/graph/graph-facets.js` の facet に `$display.facet.codeFrom`（辞書行の列名）を追加。
  宣言があり辞書行に列があれば code（FLI `Card.Suit` → `Suit_Code`: `M` / `W` …）、無ければ生値へフォールバック。
  `data/db_type.json` の `Belonging`（`Faction_Code`）/ `Class`（`Class_Code`）にも宣言だけ置いた。
  **辞書行の code 値は未入力**（User が `dict_Faction.json` / `dict_Class.json` へ手入力する。それまでは生値のまま動く）。
- **フォーカス `f` はインデックスバッジ**（`NTS-57`。同じバッジのノードが他にあれば `NTS-57/Db`）。旧ノードキー（`|` 区切り）も読める。
- キャラシートの `b=` は `c=` と同時指定時に `c` を優先するよう修正（設計ログの優先順位に合わせた）。
- 辞書 code の文字種は英数字と `.` だけに固定（`_` / `-` は後続機能の区切りに予約）。User 入力済みの `Class_Code` に
  混ざっていた `_` を `.` へ一括置換し（32 件・9 ファイル）、`tests/data.facet-codes.test.js`（新規）で文字種と
  スコープ内一意性を守る。
- fix: `pages/relations.js` の `loadAll()` が同名の `#List_*` を後勝ちで置換していたため、グローバル側の所属別クラス辞書
  （`data/Dictionaries/dict_Mikhail.json` 等）が作品側の `#List_Class` に隠れ、`Class_Code` が引けず生値へ落ちていた（6 値）。
  キャラシートと同じ `TypeResolver.mergeVarsDefLayers()`（配列連結）へ寄せた。
- `pages/relations.html` の `asset-version` を `2026.09.03.1` へ。テスト: `tests/lib.relations-locator.test.js`（新規）、
  `tests/graph.facets.test.js` に `codeFrom` の passthrough を追加。

### feat: キャラシートの短縮リンク（インデックスバッジ直リンク `?b=NTS-57`）(2026-09-03)

- **`characters.html?b=<Works_Code>-<バッジ>[/<DB>]` を新設**（例: `?b=NTS-57`, `?b=FLI-M16/PrimaryDealer`）。
  バッジは相関図と同じ `Works_Code` + `$IndexDef.$badge` 宣言（`lib/graph/graph-badge.js`）で組み立て、
  キャラシート側は `c` 形式（work / db / idx）へ解決してから通常経路へ合流する（表示後の URL は `c` 形式へ書き換わる）。
  DB 省略時は DB カタログ順に走査して最初に一致した DB を採る。一致しなければ URL を触らず通常の初期表示へ進む。
- **詳細ヘッダに「🔗 短縮リンクをコピー」ボタンを追加**（`pages/characters.html` / `pages/characters.js`）。
  カタログ先頭以外の DB（FLI `PrimaryDealer` / UBL `PrimaryPerformer` 等、Primary とバッジが重なる派生 DB）のときだけ
  `/<DB>` を付ける。clipboard API が使えない環境は `prompt` で手動コピーへフォールバック。
- 文法は `lib/viewer-locator.js` の `SHORT_LOCATOR_PARAM` / `parseShortLocator()` / `buildShortQueryString()` に集約
  （`tests/lib.viewer-locator.test.js` に往復テストを追加）。`asset-version` を `2026.09.03.1` へ更新。
- 下流への影響: `lib/viewer-locator.js` の公開 API 追加（既存関数は無変更）。`pages/characters.js` が
  `lib/graph/graph-badge.js` / `lib/graph/graph-model.js` を新たに import する（どちらも DOM 非依存の純関数）。

### fix: 獣騎能力（ShouArRiders `BeastspecStats`）の `SpecLevel` をタグ表示へ (2026-09-02)

- **汎用 `specStatsSection`（`lib/section-renders/specStats.js`）が `SpecLevel` をタグとして描くようにした**。
  従来は `EffectStats` / `SafetyLevel` だけをタググリッドへ載せ、`SpecLevel` は `buildObjectChildBlocks` の
  大ブロックへ落ちていたため、ShouArRiders `BeastspecStats` の「能力レベル」だけが説明文と同じ体裁で
  セクション末尾に並んでいた（同じ形の `SpecLevel` を持つ FLInvestigator78 は `arcanumSpecSection` 側で
  既にタグ化していたため、汎用側の取りこぼし）。描画は既存の `__specStatsHelpers.buildSingleLeafTag()` を
  再利用しており、専用レンダラーの新設はしていない。
- 影響範囲: `*specStats` 配下に `SpecLevel` を宣言している作品のみ。現状は **ShouArRiders `BeastspecStats` だけ**が該当し、
  NumberTales `NumerospecStats` / PastDivers `ChronospecStats` / UnauthedLogica `LogicspecStats` の表示は変わらない。
  FLInvestigator78 は従来どおり `arcanumSpecSection`（`SpecType` の kvTable を持つ派生）を使う。
- 回帰テスト: `tests/pages.characters.ui-output.test.js` に ShouArRiders の
  「`能力レベル: S+（かなり強力 / Quite Powerful）` がタグとして出る」ケースを追加。

### fix: VRMビューアのカメラ中央フィットとサムネイル欠損フォールバック (2026-08-29)

- **`lib/section-renders/vrmViewer.js` のカメラ初期化を修正**。従来は等身の高い人型前提の固定値
  （position `(0, 1.3, 2.2)` / target `(0, 1.0, 0)`）だったため、ちびキャラのVRMが画面下に沈んで見えた。
  読み込んだ `vrm.scene` のバウンディングボックス中心へ `controls.target` を合わせ、モデル実寸と
  カメラの fov / aspect から距離を算出して中央フィットさせる（マージン 1.4 倍）。
- **サムネイルPNG未登録のVRMエントリでも壊れた画像を出さない暫定対応**。ポスター `img` に `onerror` を追加し、
  404 時は `.model-viewer__media` カラムごと畳んで「起動ボタン + 3Dステージのみ」のカードへフォールバックする。
  サムネイル画像が後から追加されれば従来どおりの2カラム表示に自動復帰する（コード変更不要）。
- **`data/Works_NumberTales/VRMs/DB_Primary/corefolder/22/` のVRMファイル名 typo を修正**
  （`vrm_NTS-22-corefloder.vrm` → `vrm_NTS-22-corefolder.vrm`。DB記載の綴りに一致させた）。
- 下流影響: `lib/section-renders/vrmViewer.js` のみ（表示仕様の改善。DOM構造・登録名 `vrmViewerSection` は不変）。

### feat: DeepL 用語集ビルドで併記形（`/` 区切り）を位置対応ペアリング (2026-08-28)

- **`tools/deepl/build-glossary-source.mjs` の併記形の扱いを改善**。従来、`猫又/化猫` ↔ `Nekomata / Warcat` の
  ような JP / EN 双方が併記形の対訳は、訳語側が常に先頭断片へ固定され、`化猫→Warcat` などの対が
  データセットから落ちていた。**断片数が一致する場合は位置対応でペアリング**し、各断片対
  （`猫又→Nekomata` / `化猫→Warcat`）を独立エントリとして JA→EN / EN→JA の双方向へ登録する。
- 断片数が一致しない併記形（例: `人狼惹き` ↔ `Half LunaWolf / Half Warwolf`）は従来どおり
  「先頭断片を訳語に採用＋EN 側全断片をソースキー登録」を維持。丸括弧注釈のスキップ仕様も現状維持。
- 影響範囲: `.cache/deepl/glossary_*.tsv` / `glossary_source.json` / `docs/localization-glossary-quickref.md`
  （JA→EN 185→186 件、EN→JA 188 件）。DeepL 側への反映は `npm run deepl:sync-glossary` の再実行が必要。

### chore: 上流としてのフォーク運用ルールと Dependabot を導入 (2026-08-26)

- **本リポジトリを 3 リポジトリ構成の最上流として明文化**した。`docs/fork-sync.md` を新設し、
  `AGENTS.md` に「下流リポジトリへの波及（上流としての責務）」を追加。
  流れは `100BeautiesLab_CreationsDB` → `JsonCharacterDB-Framework` → `RadianNs_SecondaryWorksDB` の**一方向のみ**。
  同期の仕組み（ベンダーブランチ方式）は下流側に実装されており、本リポジトリに同期スクリプトは持たない。
- **上流としての運用ルールを追加**。フレームワーク部分と創作データを同じコミットに混ぜない／
  下流へ波及する変更（`db_type.json` の仕様、SW ルーティング、`_enrichment` の出力形状、`lib/` の
  共通処理シグネチャ、`pages/characters.js` の表示仕様）は **CHANGELOG に理由と影響範囲を書く**。
  下流の定期点検はファイル差分までしか出せず、取り込み可否の判断材料は CHANGELOG が唯一の情報源になるため。
- **`.github/dependabot.yml` を新規追加**（npm: リポジトリ直下 / `pkg/mcp`、GitHub Actions。毎週月曜 09:00 JST）。
  従来は設定ファイルが無く、動いていたのは**設定不要の security updates のみ**だった。
  定期のバージョン追従は本ファイルが必要。開発依存のマイナー/パッチと GitHub Actions は
  それぞれ 1 本の PR にまとめてレビュー負荷を下げる。

### feat: 和英分離フィールドの suffix なし参照解決と `hideText` の言語共有 (2026-08-20)

- **`_Jump` が `_JP` / `_EN` を意識せず参照できるようになった**。`hashTag` を「完全一致 → 言語別名」の順で探し、
  優先言語は参照元フィールドの suffix を使う。入れ子は明示ドットパスで指す。
  例: `LogicspecAbout_JP: { _Jump: { hashTag: "NumerospecStats.NumerospecAbout" } }` → 参照先の `..._JP` を引く。
  第 1 候補が `hashTag` そのものなので、既存の完全一致・ドットパス参照の挙動は変わらない。
  どの候補にも当たらなければ従来どおりラッパーを維持する（fail-closed）。
- **言語別名の展開を共通化**。`searchRecords` 内のローカルクロージャだった `expandLangAliasCandidates()` を
  `TypeDefUtils` の static へ昇格し、`_Search` と `_Jump` で共用する（`_Search` 側の並びは不変）。
- **`hideText` を言語共有として扱うようにした**。マスク値は `#List_hideText` の辞書コードで
  `formatMaskedValue()` が既に言語別解決していたが、UI の言語ルーティングが EN で `_JP` 側を捨てていたため、
  `_JP` にだけマスクがあるレコード（NumberTales/Secondary の 6 件）が英語ページで空欄になっていた。
  値が `hideText` wrapper のときは EN でも `_JP` 側を採用し、ラベルだけ `_EN` 側の `hashTag_EN` を使う。
  トップレベル（`formatBilingualGroup`）と入れ子（`buildObjectChildBlocks`）の両経路へ適用。
- 既に `_JP` / `_EN` の両方へマスクを書いている既存データ（18 件）は動作が正しいのでそのまま。新規入力は片方でよい。
- **`_Jump` の参照先が `$enrich: true` の `*_DBLink` に連動するようになった**。従来はルート `_DBLink` か
  `_Jump._DBLink` を書かないと参照先が決まらなかったが、`AnotherRegions_DBLink` などで既に参照先を
  書いてあるレコードは、`_Jump` 側へ重複して書かなくても同じ相手を引ける（ルート `_DBLink` と同じ扱いを
  `$enrich` 経路にも適用。複数エントリは先頭の解決済みエントリに従う）。
- `data/Works_UnauthedLogica/DataBases/db_Primary.json` の `_Jump`（6 件）を明示パスへ更新。
  これと上記の連動により、UnauthedLogica/Primary の `_Jump` は **7 件すべてが解決するようになった**
  （`LogicspecAbout_JP` 6 件が NumberTales の `NumerospecStats.NumerospecAbout_JP` を、
  `BirthDay` 1 件が SinisterChangingGirls の `BirthDay` を引く）。

### refactor: モチーフ能力の情報を `*specStats` へ集約（Issue #13 Phase 4） (2026-08-20)

- **`*specAbout` / `*specName` をトップレベルから `*specStats` 配下へ移動**（4 作品 / 155 レコード / 7 ファイル）。
  NumberTales `NumerospecAbout` → `NumerospecStats`、FLInvestigator78 `ArcanamspecAbout` → `ArcanumspecStats`、
  PastDivers `ChronospecName` / `ChronospecAbout` → `ChronospecStats`、ShouArRiders `BeastspecName` / `BeastspecAbout` → `BeastspecStats`。
  `$DetailLayout.subFields` からも該当キーを外し、モチーフ関連の情報が 1 セクションにまとまるようにした。
  `UnauthedLogica` も `LogicspecStats` の器を新設して `LogicspecAbout_*` を収めた（11 レコード）。5 作品すべてで揃った。
  汎用の `specStatsSection`（`lib/section-renders/specStats.js`）へ統合し `chronoSpec.js` を削除。
  ShouArRiders `BeastspecStats` も `statsSection`（値をタグで並べる `AbilityStats` 用）から `specStatsSection` へ移した
  （移動してきた説明文がタグに詰め込まれるのを避けるため）。FLInvestigator78 のみ派生の `arcanumSpecSection` を継続。
- **`pages/characters.js` のフィールド名ハードコードを 2 箇所削除**: `ArcanumspecStats` の既定ラベルと見出し分岐は
  `hashTag_JP` で解決できるため冗長だった（既存の UI テストが通ることで確認）。
- データ移行は `JSON.parse` → `JSON.stringify` の往復を避け、`tools/extract-palette.mjs` / `tools/normalize-field-order.mjs` の
  span スキャナを使った行単位のテキスト手術で行った（書式を壊さない方針。`normalize-field-order.mjs:10`）。
- **綴りを `Arcanum` へ統一**（User 判断）。フィールド名 `ArcanamspecAbout` に加え、`References/ref_Reference.json` の
  用語定義（`Term_EN`）と `ref_Vocabulary.json` の本文中の表記もすべて `Arcanumspec` へ揃えた。

### feat: モチーフ解説 / 接触反応フィールドの追加（Issue #13） (2026-08-20)

- **`ConversationPattern.TouchReactions`**（`$Def_TouchReaction[]|#Null`）をグローバル `data/db_type.json` へ追加。
  なでる / つつく等の行為別の反応台詞を保持する。親の `searchable: false` を継承するため台詞本文は検索索引に載らず、
  `$DetailLayout` は全作品とも無変更で済む。
- **`NumerospecStats.MotifCommentaries`**（`$Def_MotifCommentary[]|#Null`）を NumberTales の作品別 typedef へ追加。
  フィールド名は汎用で、他作品は自分の `*specStats` に同名で宣言すれば同じ器を再利用できる。
- キー項目は生の日本語文字列ではなく **辞書コード**（`#ListIndex` ＋ `$dict`）で持つ。辞書は行為が共通の
  `#List_TouchAction`（グローバル）、モチーフが作品ごとに異なる `#List_MotifTopic`（作品別）。
  `#List_MotifTopic` の分類語彙は [CheatSheet-of_Numbers](https://github.com/radiann-kswg/CheatSheet-of_Numbers) の
  いわれ分類（数秘術 / エンジェルナンバー / ゲマトリア / 吉凶 / 伝承 / 語源 / 番号のいわれ / 語呂 / 創作作品）と 1:1 で対応させた。
- **表示**: `pages/characters.js` の `childKey === 'DialogueExamples'` というフィールド名ハードコードを廃止し、
  schema 駆動の判定（`#Dialogue` を含む配列型 / `$display.wrapper: "keyedDialogueSummary"`）へ置換。
  整形本体は `lib/basic-renders/keyedDialogue.js` へ移し、3 フィールドが同じ描画経路を通るようにした。
  キー項目を持たない従来の `DialogueExamples` は接頭辞なしのまま＝表示は不変（`tests/keyedDialogue.render.test.js` で回帰を固定）。
- **ロールプレイプロンプト**: `tools/roleplay/render.mjs` の `formatDialogueItem()` にキー接頭辞を追加し、
  NumberTales のテンプレへ 2 節を追加（データが空なら節ごと出力されない条件ブロック）。
- 内容本文（`value_JP` / `about_JP`）と辞書語彙の拡張は User の手動入力・監修とし、レコードへの空の器の事前挿入は行わない。

### fix: ロールプレイプロンプト生成の辞書ラベル解決 (2026-08-19)

- **`Class` を辞書の表示名へ解決**。`dict_Class.json` がコード（`Class`）と表示名（`Class_JP`）を
  分離した際、テンプレの `{{Class}}`（レコードの生値）が読みを落としていた
  （`1桁番(ユニデジッツ)` → `1桁番`）。合成変数 `@Class` を追加し、NumberTales /
  FLInvestigator78 / DestinyFoxRecords のテンプレを `{{@Class}}` へ切り替え。
- **辞書コード配列を 1 要素ずつ解決**。`TypeResolver.resolveVarsDefLabel()` はスカラ専用のため、
  配列を渡すと `Array.prototype.toString()` で `"A,B"` となり未解決のまま出力されていた
  （所属 2 件のレコードで顕在化）。`resolveDictLabels()` で要素ごとに解決し `、` 連結へ統一。
- 回帰テストを `tests/data.roleplay-prompts.test.js` へ追加（`buildVars()` の `@Belonging` / `@Class` 限定）。

### fix: `D-Vines`（散狐アタストさん協賛）と未整理枠へ `AI_Optout` を宣言し、opt-out テスト回路を整備 (2026-08-19)

`Works_NumberTales/DataBases/db_meta.json` の 3 箇所へ**権利軸**の opt-out を追加した。

| 宣言箇所                                                                                 | 変更                           |
| ---------------------------------------------------------------------------------------- | ------------------------------ |
| `#DB_SelfSecondary._Secondaries`「散狐アタストさん協賛」（`sec_SeriesTitle: "D-Vines"`） | 新規宣言 → `true`              |
| `#DB_Secondary._Secondaries`「散狐アタストさん協賛」（同上）                             | 未宣言だったのを `true` で明示 |
| `#DB_Secondary.#DB_UnprocessedSecondary`（ネスト DB / `DB_Hidden: true`）                | `false` → `true`               |

- **2026-07-17 の「`AI_Optout` を権利軸へ純化」の巻き戻しではない**。あのとき落とした `#DB_SelfSecondary` catch-all の `true` は「キャラデザ未着手なので AI へ空データを渡したくない」という**充填ガードの代理**（意味論は `AI_Unready` / 画像ゲートへ移譲済み）で、今回は**第三者（散狐アタストさん）の関与に基づく本来の権利軸宣言**。向きが逆であることを `docs/api-sw-spec.md` §5.5 に明記した。
- **影響**: `SelfSecondary` の dry-run が `skipped-ai-optout=2`（Num `266` / `314`）を出すようになった（`patched=7` は不変）。`#DB_SelfSecondary` はカテゴリ単位で opt-in / opt-out が**混在**する初のケースになる。
- **opt-out テスト回路の整備（`tests/patch-aihints.gates.test.js`）**: 宣言の**列挙をやめ、データが増えても成立し続ける規則**へ作り替えた。旧テストは「SelfSecondary の全カテゴリが `false`」という全称で、D-Vines の宣言で成立しなくなっていた。
  - 全作品横断（37 個の `db_meta.json` を**再帰**走査。`#DB_Secondary.#DB_UnprocessedSecondary` のようなネスト DB の宣言も拾う）: 綴りは `AI_Optout` ちょうど 1 種類 / 値は必ず boolean / `sec_DesignedBy` に User 以外が入るカテゴリは必ず `true`。
  - NumberTales の意味論の骨格のみ実データで固定: User 単独作 3 DB は DB レベル `false` / `#DB_Secondary` は全カテゴリ＋ネスト DB が `true` / `#DB_SelfSecondary` の混在を `findSecondaryDef` が撃ち分ける（Num は列挙しない）。
  - 綴り違い混入・文字列 `"true"`・第三者カテゴリの宣言漏れ・D-Vines を `false` へ戻す の 4 通りで「わざと壊して赤くなること」を確認。
- **テスト追従**: `tests/patch-aihints.classdict.test.js` は `develop` の `8829fae`「DB構造整備 bugfix」に伴う `dict_Class.json` の変更（`Class` が `1桁番(ユニデジッツ)` → `1桁番`、ルビ付き表示形は `Class_JP` へ移動）へ追従。辞書キーは `Class`（レコードの生値）である旨を注釈に残した。
- **未対応（申し送り）**: `migrate-aihints.mjs` はカテゴリ単位 `AI_Optout` に未対応。`#DB_SelfSecondary` は seed 予定 DB なので、seed 前に実装が必要（`docs/aihints-spec.md`）。
- 確認: `npm test` の該当 2 ファイル 26 件成功（22 → 26）。dry-run は `SemiPrimary`: `patched=10` / `SelfSecondary`: `patched=7, skipped-ai-optout=2`。

### fix: 二次創作 UI にシリーズタイトルを表示 (2026-08-15)

- `sec_SeriesTitle` を既存の二次創作情報セクションへ表示するよう、`$Def_SecondaryMeta` の表示定義を更新。
- 既存の `_Secondaries` / `_Commons` によるシリーズ情報の補完経路は変更しない。

### feat: 一次創作との関係を初期表示 (2026-08-15)

- 既存の `RelationTo_Primary` typedef に `open: true` を追加し、二次創作キャラクターの原作関係リンクを初期展開する。
- `Relation` renderer が typedef の表示指定を解釈し、他の折りたたみセクションの初期状態は変更しない。

### refactor: `isForSecondary` の共通スコープを null で明示 (2026-08-15)

- 一次・二次共通の `Relation` と `$Def_Relations` の共通項目を `isForSecondary: null` へ統一。
- UI の typedef 抽出と SW の `_DBLink` enrich を三値判定へ集約し、`null` を共通フィールドとして扱う。
- また、一次創作限定フィールドには `isForSecondary: false` を明示し、二次創作限定フィールドには `isForSecondary: true` を明示する。

### feat: 配色スロットを全作品 160 レコードへ展開（完了）と、判定根拠の `AppliesTo` 駆動化 (2026-08-11)

[issue #21](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/21#issuecomment-5249395494) と User 確定の 7 枠スロット表を、**配色を持つ全 160 レコード（975 色）へ展開し終えた**。**画像（設定画・単体絵）を正典**として、`ColorPalette` の並び・`Role`・`ColorName_JP/EN` を確定している。

| Work / DB                           |    件数 |    色数 |
| ----------------------------------- | ------: | ------: |
| NumberTales / Primary               |      96 |     594 |
| NumberTales / Secondary             |      37 |     219 |
| NumberTales / SemiPrimary           |      11 |      68 |
| NumberTales / SelfSecondary         |       7 |      41 |
| UnibyteLive / Primary               |       4 |      18 |
| DestinyFoxRecords / Primary + Proxy |       5 |      35 |
| **合計**                            | **160** | **975** |

- **判定根拠に `AppliesTo` を通した（最大の不備の解消）**: `collectSlotEvidence()` は色語照合（13 語）だけを根拠にしており、issue §1 の適用で埋めた `AppliesTo` 244 部位が判定にも `--slot-report` にも効いていなかった。返り値へ `appliesTo` を追加し、レポートは `AppliesTo` を正・色語を `~` 付きのフォールバックとして表示する。
- **`classifyParts()`（新規）**: 部位を 地毛（髪/耳/尻尾）/ 衣装（胸/腰/脚/肩/腕/背中）/ アクセサリー（それ以外）の 3 クラスへ写す純関数。襟・手袋・靴・帽子は小物なので `Neck` / `Hand` / `Foot` / `Head` を衣装に入れない。クラスは**排他ではない**（1 色が地毛と衣装の両方に出るのは普通）。
- **`proposeSlotAssignment()` の副色を地毛で絞った**: 確定 5 件（Num 1/5/6/8/24）での正解率が **90% → 100%**（主色 5/5・副色 5/5）。旧版は Num 1 のパーカー `#FF8682`（衣装 33.2%）が耳・尻尾の `#FFAC8F`（11.4%）を上回るため副色を外していた。**主色は絞らない**（`AppliesTo` の抜けに巻き込まれる。Num 9 の `#A1A9BF` は球体型姿の 71.8% を占める髪だが `AppliesTo` が空）。
- **下書きが `appliesTo` を出さなくなった**: 色語から組み立てた部位を書くと、User が「侵食されている」として差し戻した経路が下書き経由で復活する。キーを省けば `applySlotAssignment()` が既存値を持ち越す。
- **衣装枠の順序は自動化しない（実測による判断）**: 主色(衣装) と 副色（衣装）の別はシェアでは決まらない（確定 5 件で 3/5）。Num 24 は青灰 `#AEB8DB` のカーディガンが主だが、人姿イラストの計測では藤色 `#C680AF`（19.9%）が青灰（5.8%）を上回る。**最終判断は設定画**とし、ツールは根拠提示に徹する。
- **issue §2「未登録の実測色」23 行の反映**: 20 行は既存登録色との RGB 距離が **1〜8**（アンチエイリアスの拾い違い）だった。User 確定により、距離 10 超の **3 色だけを新規追加**（Num 5 `#E6F2F1` 白テープ / Num 60 `#FFF1F0` 白襟 / Num 74 `#E9F2FB` 半透明ショール）し、残りは最近傍の登録色の `AppliesTo` へ和集合で合流（**8 色を更新**）。**次点との差が 10 未満**の 4 行は取り違えの危険があるため除外した（Num 2 の `#FF9F71`、Num 9 の `#9FA7BE`）。
- **8 色以上のレコード（17 件）**: 7 枠に収まらないぶんは **近い枠へ分散**させる（User 確定）。同じ `ColorName_JP` の行が 2 行並ぶが、`Role` はもともと Primary/Accent/Sub が重複する仕様なので矛盾しない。
- **設定画の実測で判った、issue §1 の誤り**: §1 は AI が公式画像から判断した推定で、髪・衣装の色を近い別の色へ割り当てている例がある。実測した範囲では Num 2（髪は `#FFA073` ではなく **`#FFBD97`**（77.5%）、スカートは `#FFBD97` ではなく **`#FFCFAE`**（89.8%）、スカーフは `#FFA579` ではなく **`#FFA073`**）、Num 3（ケープジャケットは `#FFEE60` ではなく **`#FFBC08`**（35.2%））。**コアフォルダ（球体型姿）の最大シェア＝主色**は確定 5 件で 5/5 一致しており、こちらを正とした。
- **`--figure-bands`（新規モード）— 今回の判定の主力**: 設定画は人姿・球体型姿・表情差分・注釈文字が混在するため、**塗り画素の連結成分**で塊を切り出し（白い襟・手袋・靴下は紙面として落ちて人姿を上下に分断するので、9px 膨張してから連結する）、その外接矩形を**縦 5 帯**に割って帯ごとの配色シェアを出す。共通造形色（`$EnumDef_CommonColor` の肌など）は除外する。「頭＝髪 / 上＝上衣 / 中＝胴 / 下＝下衣 / 足＝靴」として読めるので、**被覆率では潰れる衣装枠の順序が分かれる**。Num 24 は青灰 `#AEB8DB` が「中」帯 46% で首位に来て、シェア順（藤色 19.9% > 青灰 5.8%）の誤りを避けられた。実装は `findFigureBlobs()` / `measureFigureBands()`。
- **`--color-map` が合同絵を含んでいたのを修正**: `resolveImageSources(...).filter(source === 'illustration')` を素通ししており、`resolveSoloArtSources()` のバッジ絞り込みを経ていなかった。他キャラの色が図に混ざる（判定材料の `collectSlotEvidence()` は既に絞っていたので、図だけがずれていた）。
- **実データ**: **160 / 160 件・975 色を確定**。`Hex` / `Formation` / `Note_*` は既存値のまま。User が手で書いた色名（Num 5 の `メインアクセントカラー（瞳, 衣装補足色）`）は `isGeneratedColorName()` が保護した。枠ごとの内訳は 主色 160 / 主色(衣装) 159 / 副色 161 / メインアクセント 155 / サブアクセント 109 / 副色（衣装）148 / 補助色 83。
- **`--records` の数値化バグを修正**: `Number()` に寄せていたため `"000"` / `"00"` / `"0"` が全部 `0` へ潰れ、1 件も選べなかった。数値と文字列の両方を Set へ入れる形にした。
- **`Role` が変わるため**、`addon-ai-tag` 側で `--apply-colorpalette --force-palette` の再実行が必要（`palette_priority` へ反映するため）。
- **検証**: `npm test` **69 files / 1,235 件すべて成功**（`classifyParts` / `collectSlotEvidence` / 下書きの回帰に 8 件追加）。`npm run data:order:check` は **0/1316 レコード整列**（キー順に変化なし）。

### feat: `AppliesTo` をエントリ別 HEX 対応から補完（近似色フィルタ付き） (2026-08-11)

差し戻し（下記）のあと、**根拠のない推測を外して**[issue #21 改訂版](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/21#issuecomment-5249395494)を適用し直した。

- **入れないもの**: 「髪の色には耳・尻尾も足す」規約（前回 318 部位を根拠なく追加した侵食の主因）。`AppliesTo` へ入れるのは**その HEX に該当する部位だけ**という User のルールに従う。
- **近似色フィルタ（新規判断）**: 同一レコード内に **RGB 距離 40 未満**の別の色があるとき、その割当は採用しない。誤りは近似色ペアの取り違えに集中していた（Num 1 のパーカーは `#FF8682` なのに `#FFAC8F`（距離 30）へ割り当てられていた）。人でも設定画から分離できない組なので、判定ごと捨てて既存値を残す。691 行のうち **228 行**がこの条件で落ちた。
- **フィルタ通過分は全件裏が取れた**: 確定済み 5 件で残った追加 6 件を記述と突き合わせた結果、すべて正しかった。当初「余計」と数えていたのは、`AppliesTo` を網羅の意味に統一する前の**抜粋だった既存値**と比べていたための誤検出。
  | 追加 | 提案の根拠 |
  | ---------------------------- | ----------------------------------------------------- |
  | Num 5 `#4CD9E8` +Eye | `dark green eyes with a hint of…`（イズはオッドアイ） |
  | Num 5 `#4CD9E8` +Leg | `light blue short skirt` |
  | Num 6 `#185EBD` +Neck | `hexagonal brooch`（襟元のブローチ） |
  | Num 6 `#FF76A2` +Chest,Waist | `two-tone pink purple dress`（ワンピースは 2 色） |
  | Num 24 `#C680AF` +Eye | `purple eyes` |
- **実データ**: NumberTales の 3 DB で **188 色**を更新（`db_Primary` 160 / `db_SemiPrimary` 18 / `db_SelfSecondary` 10）。HEAD 比で**消えた部位 0 / 増えた部位 244**（対象 700 色）。既存値は 1 つも失っていない。
- **検証**: `npm test` **69 files / 1,225 件すべて成功**。

### fix: `#BodyPart_Halo` の宣言漏れと、`AppliesTo` 一括更新の差し戻し (2026-08-11)

[issue #21](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/21) のエントリ別 HEX 対応で `AppliesTo` を一括更新したが、**User から「侵食されている」と指摘があり全件差し戻した**。あわせて、その過程で露見したスキーマの穴を塞いだ。

- **`#BodyPart_Halo` を `$EnumDef_DesignBodyPart` へ追加**: データ（`db_SemiPrimary` / `db_SelfSecondary` の `AppearanceDetail` と `ColorPalette`）で使われているのに**宣言が漏れていた**。部位 enum を正として値を組み立てたツールがこれを黙って落とし、`AppliesTo` から 3 箇所消えた。ラベルは既存の `#Element_Halo`（`ヘイロー` / `Halo`）から転記。
- **`tests/data.bodypart-enum.test.js`（新規 / 3 件）**: データで使われている `#BodyPart_*` がすべて宣言されているかを検査する。宣言を外すと落ちることを確認済み。**宣言漏れは「静かに消える」形で現れる**ため、宣言側で気づけるようにした。
- **`AppliesTo` は HEAD の状態へ全件復元**（`db_Primary` 297 / `db_SemiPrimary` 28 / `db_SelfSecondary` 17 色）。HEAD に存在した 700 色すべてで HEAD と一致することを確認（差分 0）。
- **`--applies-to`（新規モード）は残す**: `Hex` で行を特定して `AppliesTo` だけを差し替える。`Hex` / `Role` / 色名 / `Formation` / `Note_*` は触らない。部位は `$EnumDef_DesignBodyPart` で検証し、**未宣言の値があればその行を書き換えない**（この guard が復元時に `#BodyPart_Halo` を守った）。
- **差し戻した理由（実測）**: 確定済み 5 件（正解の部位 60 個）で改訂版マッピングを測ると **適合率 40% / 再現率 17%**。割り当てた 25 部位のうち 15 が誤りで、`#FFAC8F`（副色 = 耳・尻尾）にパーカーの首・頭・肩・胸が付くといった明確な誤割当を含む。さらに当方で足した「髪の色には耳・尻尾も足す」規約が **318 部位**を根拠なく追加しており、これが侵食の主因だった。
- **影響範囲**: `data/db_meta.json` / `tests/data.bodypart-enum.test.js` / `tools/patch-colorpalette.mjs` / `data/Works_NumberTales/DataBases/db_{Primary,SemiPrimary,SelfSecondary}.json`。
- **検証**: `npm test` **69 files / 1,225 件すべて成功**。

### feat: 実測 HEX からの配色補完（`--add-colors`）と、issue #20 補完案の検算 (2026-08-11)

`100BeautiesLab_GeneratorsAI` の充足性レビュー（[issue #20](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/20)）が出した 3 つの提案を実データで検算し、**効果が測れたものだけ**を取り込んだ。

- **`--add-colors`（新規モード）**: 既存 `ColorPalette` へ**色を足す**（既存行は 1 つも触らない）。`Hex` と `AppliesTo` だけを書き、`Role` は仮値の `#ColorRole_Sub`（主従はスロット確定の仕事）。既存の色・共通造形色と RGB 距離 10 未満なら重複として飛ばす。
- **実測 HEX 45 件のうち 44 件を投入**（`db_Primary` 39 / `db_SemiPrimary` 4 / `db_SelfSecondary` 1）。1 件は共通造形色に一致（距離 9.5）したため除外。`git diff --numstat` は **440 行追加 / 0 行削除**で、User が確定させた Num 1/5/6/8/24 のスロットは無傷。
- **設定画のチップ再検出で新規 2 色**: 「`ColorPalette` に見当たらない色 84 件」は User の見立てでは `concept` へ後から足した色だったが、チップを全 151 レコードで再検出したところ**新規は 3 色だけ**（うち 1 色は輪郭線の黒で除外）。実際に追加したのは Num 444 / 444-mp の `#64A6C2`（384〜500px、既存 8 色との最短距離 64.7）。
- **色語 275 件の補完案は見送り**: 提案どおり `Attrs` へ色語を足した状態を確定済み 5 件（正解の部位 59 個）で再現したところ、拾えた部位は 18 → 24 に増えるが余計に付く部位が 40 → 58 に増え、**適合率は 31% → 29% と下がる**。原因は提案側ではなく転記の仕組みで、1 つの色語がその色相域の**全色**へ部位を配るため（Num 4 の `cyan` はパレット 5 色すべてに一致し、耳の部位が衣装色にも付く）。「最も近い 1 色だけへ結び付ける」変種も試したが 34% → 31% で再現が半減し、**このルートの上限は 3 割前後**だった。
- **「見当たらない色 84 件」の内訳**: 55 件は隣接する色語なら既存パレットに一致する**語のズレ**（Num 1 の耳を `orange` と読んだが実際は `red orange`）。残り 29 件も、チップ再検出で新規が 2 色しか出なかったことから大半は同種と見られる。
- **影響範囲**: `tools/patch-colorpalette.mjs` / `data/Works_NumberTales/DataBases/db_{Primary,SemiPrimary,SelfSecondary}.json`。
- **検証**: `npm test` **68 files / 1,222 件すべて成功**。追加は純粋な追記（削除 0 行）。

### refactor: 配色検出コードの重複統合・死蔵削除と、手入力色名の保護 (2026-08-11)

配色スロットと分布計測を短期間に足したため、同じ処理が複数箇所に散っていた。**挙動は変えず**、重複を 1 本化して死蔵を削った（3 ファイルのコード行 1,857 → 1,791）。6 エージェントのレビュー（観点別スキャン → 反証）で洗い出し、反証を通った指摘だけを適用している。

- **ピクセル走査の 1 本化**: `profileColorBands()` と `renderColorMap()` は「透過判定 → 前景マスク → 紙面/線画の除外 → 最近傍割当」が行単位で同一だった。`scanAssignedPixels()` へ寄せ、両者は集計だけを持つ形にした。**しきい値を触るときはここ 1 箇所**を見ればよい。
- **JSON 走査の 1 本化**: `scanTopLevelRecords()` と `patch-appearance-bodypart.mjs` の `scanArrayElements()` は同じ状態機械だった。汎用な後者を `extract-palette.mjs` へ置き、前者はトップレベル配列への薄いラッパにした。
- **書式非破壊パッチの共通土台**: 「読む → 走査 → 件数照合 → 壊れた JSON を書かないガード」が 3 つのパッチ関数に重複していた。`openRecordsFile()` / `writeRecordsFile()` へ集約。件数照合は走査ミスで**別のレコードを書き換える**事故を防ぐ安全弁なので、共通化してどの経路でも必ず通るようにした。
- **`ColorPalette` 1 行の形の 1 本化**: 8 キーのリテラルが `buildColorPaletteValue()` と `applySlotAssignment()` に別々にあった。`makePaletteRow()` へ集約（`Role` の出所は別のまま — 抽出直後は `ROLE_ORDER` の仮値、スロット確定後が `COLOR_SLOTS`）。
- **パス組み立ての 1 本化**: `resolveDbPaths()`。`--work` / `--db` で他作品へ使えるという前提がここに集約された。
- **死蔵の削除**: `COLOR_SLOTS[].group`（誰も読まない）、`COSTUME_ELEMENTS` と `hasEye` / `isCostumeWord`（衣装・アクセント推定の撤去で不要に）、`patchColorPaletteSlots` の `applySlotAssignment` 二重実行。
- **渡されないノブを定数へ**: `buildForegroundMask` の 5 つ、`detectSwatchChips` の 5 つ、`extractSolidColors` の 5 つ、`measurePaletteCoverage` の 2 つ。実測で詰めた根拠コメントは定数側へ移した。`extractSolidColors` の統合距離（10）はチップ検出（6）と別物なので分けてある。
- **手入力色名の保護（挙動追加）**: `applySlotAssignment()` は、ツールが生成しうる形（`（瞳）`/`（アクセサリー）`/`（瞳, アクセサリー）`）**以外**の色名を人の手によるものとみなして残す。Num 5 の `メインアクセントカラー（瞳, 衣装補足色）` が再実行のたびに機械の言い回しへ戻る問題への対処。
- **`tests/patch-appearance-bodypart.test.js`（新規 / 10 件）**: `data/` をテキスト置換で直接書き換える唯一の未検証経路だった。実際この整理の途中で import が壊れたが、テストが無いため全 1,219 件が緑のまま通ってしまった。
- **陳腐化した注釈の修正**: ファイルヘッダと CLI ヘルプの「`ColorName_*` は null のまま」（`--assign-slots` で確定するようになった）、`proposeSlotAssignment` の判定順リスト（撤去済みの手順を説明していた）、`rankChipsByCoverage` の測定対象（`concept` は除外済み）、`listImageFields` の「解釈するのは artwork のみ」（`swatch` も解釈する）、チップクラスタの「3〜8 個」（実装は 2〜8 個）ほか。
- **画像ソース解決の typedef 駆動化（挙動変更）**: `resolveImageSources()` が `arts_PNGPath` / `corefolder_PNGPath` / `concept_PNGName` をハードコードしており、スキーマ駆動の `listImageFields()` と二重になっていた。作品ごとに名前が違ううえ**同種の単体絵が今後も別名で増える**ため、`$palette.source` の宣言を正とする形へ寄せた。
  - `$palette.source` に **`"illustration"`（清書イラスト）** を追加し、`arts_PNGPath` へ宣言（NumberTales / DestinyFoxRecords）。優先順は `illustration` → `artwork` → 宣言なし → `swatch`（設定画は注釈だらけなので被覆率の測定に使わない）。
  - 呼び出し側はフィールド名ではなく宣言値で絞る（`rankChipsByCoverage` は `swatch` 以外、`resolveSoloArtSources` は `illustration`）。`workDir` を引数に追加。
  - **効果**: UnibyteLive は `keycapper_PNGPath` しか持たないため従来は画像が 1 枚も解決されず、`rankChipsByCoverage` がチップ面積順のフォールバックに落ちていた。宣言駆動になったことで**実測被覆率で並ぶ**ようになった（4 レコードすべてで測定成功）。NumberTales は宣言が従来の優先順と一致するため挙動不変。
  - 新しい画像フィールドを足したら `$palette.source` を宣言すること。宣言が無いフィールドは最下位で拾われる（消えはしない）。
- **検証**: `npm test` **68 files / 1,222 件すべて成功**。挙動不変の確認として、`--verify-artwork`（90 件 / 277 色 / 一致率 82.7%）、`--all` dry-run のチップ未検出リスト、スロット下書きの正解率（80%）、`--slot-report` の主色・副色提案数（92/96）がリファクタ前後で完全一致することを確認した。`data/` の変更は `db_type.json` 2 ファイルへの `$palette` 宣言 2 行のみ。

### fix: 色語判定の誤爆修正と `AppearanceDetail.BodyPart` 51 件の補完（issue #20 対応） (2026-08-11)

`100BeautiesLab_GeneratorsAI` の `verify_appearance_detail` が出した充足性レビュー（[issue #20](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/20)）への対応。「`BodyPart` 欠落 71 件 / 根拠なし色 197 色」の内訳を実データで裏取りしたところ、**71 = 本当に欠落 67 件 + 色語判定の誤爆 4 件**だった。

- **色語の英単語判定を単語境界へ（`tools/extract-palette.mjs`）**: `collectColorHints()` は `text.includes(w)` で色語を探していたため別語の一部に誤爆していた。実データ 1,464 件の `value_EN` で計測して **50 パターン**を確認（`red` が `colored` / `layered` / `inspired` / `numbered` / `assured` に、`tan` が `rectangular` / `stands` / `tank-top` に一致）。誤爆した色語は無関係な部位を `AppliesTo` へ転記させるため、「表情」のエントリが配色の根拠として扱われる実害が出ていた。`containsColorWordEn()` を追加して単語境界での一致に統一した。
- **正当な派生形は語彙へ明示**: 境界判定を厳しくすると `reddish` / `golden` / `yellowish` / `grayish` を取り逃がすため、これらを `COLOR_WORD_RANGES` へ語として並べた（判定を緩めない）。あわせて issue §1 の不足語から **`amber` / `blonde` / `burgundy`** を追加（`amber` は橙と黄の境目なので両方の語彙へ入れ、実際の HEX 側で振り分ける）。
- **`dark` / `light` は追加しない**: 色相ではなく明度の修飾語であり、`hue: null` の範囲で拾うと「そのキャラの暗い色すべて」に部位が転記される。髪の色に「胸」が付くような誤りを生むため見送った。記述側で実際の色を書くのが筋だが、それは創作内容にあたるので User の判断。
- **複数部位のエントリを全部拾う**: `BodyPart[0]` だけを見ていたため、`["Chest","Leg","Waist"]` のようなエントリで先頭以外へ色を転記できなかった。全部位ぶんのヒントを出すよう変更。
- **`tools/patch-appearance-bodypart.mjs`（新規）**: `AppearanceDetail[].BodyPart` を書式非破壊で埋めるパッチツール。既定 dry-run / `--apply` / `--force`。部位 enum を `data/db_meta.json` から読んで入力検証する。配列要素の走査（`scanArrayElements()`）は文字列リテラルを踏まないブレース追跡。
- **実データ**: 欠落 67 件のうち **51 件**を補完（`db_Primary` 45 / `db_SelfSecondary` 3 / `db_SemiPrimary` 3）。判定は 12 エージェントのワークフローで「記述からの分類 → 別エージェントによる反証」を通し、**反証を通った 51 件だけ**を書き込んだ。残り 16 件は場所が記述に無い等の理由で保留（`_work_in_progress/2026-08-11_progress_colorpalette-slots.md` に一覧）。
- **効果**: `ColorPalette` の色に紐づく部位が **延べ 1,093 → 1,338**（+245、1 色あたり 2.54 → 3.07 部位）。`BodyPart` 欠落（色語あり）は **67 → 16 件**。
- **影響範囲**: `tools/extract-palette.mjs` / `tools/patch-appearance-bodypart.mjs` / `tests/extract-palette.test.js` / `data/Works_NumberTales/DataBases/db_{Primary,SelfSecondary,SemiPrimary}.json`。
- **検証**: `npm test` **67 files / 1209 件すべて成功**。誤爆しないこと・派生形を拾うこと・複数部位を全部出すことを回帰に固定した。

### feat: `ColorPalette` の配色スロット（並び順・Role・色名の確定）と、判定を助ける分布計測 (2026-08-11)

`ColorPalette` は `Hex`（設定画のカラーチップ＝作者指定色）だけが確定しており、`Role` は被覆率の降順という機械的な仮値、`ColorName_JP/EN` は全 160 レコードで `null` のままだった。User が Num 1（`NTS-1`）で手作業により確定させた形を基準に、**7 枠の配色スロット**を定義して並び順・`Role`・色名を機械的に決められるようにした。

- **スロット表（`COLOR_SLOTS`）**: 主色 / 主色(衣装) / 副色 / メインアクセントカラー / サブアクセントカラー / 副色（衣装） / 補助色 の 7 枠。**並びがそのまま `ColorPalette` の出力順**であり、`Role` と `ColorName_JP/EN` の唯一の出所。「主色(衣装)」の `Role` は `#ColorRole_Primary`、衣装のセカンダリは常に `#ColorRole_Sub` の「副色（衣装）」枠へ入れる（User 確定）。
- **色名の部位注記はアクセント枠のみ**（`buildSlotColorName()`）。`AppliesTo` に瞳が含まれれば「瞳」、瞳以外があれば「アクセサリー」を機械的に併記する（`メインアクセントカラー（瞳, アクセサリー）` / `Main Accent Color (Eye Color, Accessory Color)`）。
- **`applySlotAssignment()`**: 割当に従って並べ替え、`Role` / `ColorName` を確定する。**`Hex` / `Formation` / `Note_JP` / `Note_EN` は既存値を持ち越す**（作者指定色と創作内容に触らない）。7 枠のどれとも判定できない色が 1 つでも残るレコードは**書き込まずスキップ**し `unassigned` として報告する（黙って補助色へ流さない）。未知のスロット名・存在しない `Hex` は打ち間違いとして例外にする。
- **`profileColorBands()` / `renderColorMap()`**: 各配色が画像の**どこ**に出ているかを測る。被覆率（`measurePaletteCoverage()`）は「どれだけ使われているか」しか答えないため、RGB 距離 30 程度の近似色ペア（`NTS-1` の `#FFAC8F` / `#FFBFA7`）では主従が入れ替わる。分布なら別領域として分かれる。`renderColorMap()` は粗いテキスト図、`profileColorBands()` はそれを高さ帯（頭/上/中/下/足）の割合へ畳んだもの。**帯は外接矩形の 5 等分目盛りであって部位判定ではない**。
- **CLI**: `--assign-slots` / `--slots <file>` / `--slot-report` / `--color-map` を `tools/patch-colorpalette.mjs` へ追加。`--work` / `--db` を変えれば他作品にも使える。
- **`$EnumDef_ColorRole` の和名を修正**（`data/db_meta.json`）: `#ColorRole_Secondary` が「補助色」、`#ColorRole_Sub` が「副色」とスロット名に対して逆さまだったため入れ替えた。
- **自動推定は成立しない**: `AppearanceDetail` の色語・`DesignElement` と被覆率から下書き（`proposeSlotAssignment()`）を作れるが、NumberTales / Primary の **96 件すべてで不足**した。根拠に使う `BodyPart` / `DesignElement` 自体が画像を見て手動修正された経緯を持つことに加え、近似色の競合と、前景マスクが淡いグレー（靴など）を紙面として落とすことが原因。**下書きは検証前提**であり、確定は設定画と分布計測を見た判断で行う。
- **実データ**: NumberTales / Primary の **5 件**（Num 1 / 5 / 6 / 8 / 24）に適用済み。残り 91 件は 1 件ずつの判定待ち。
- **影響範囲**: `tools/patch-colorpalette.mjs` / `tests/patch-colorpalette.test.js` / `data/db_meta.json` / `data/Works_NumberTales/DataBases/db_Primary.json`。
- **検証**: `npm test` **67 files / 1203 件すべて成功**（スロット確定 7 件・分布計測 3 件を追加）。回帰の要は「順序を崩した入力が `NTS-1` の確定値どおりに整列すること」。
- **要追従**: `Role` が変わったため、`addon-ai-tag` 側で `--apply-colorpalette --force-palette` の再実行が必要（`palette_priority` への反映）。

### fix: レコードが明示した空配列 `[]` を `_Commons` の既定値で上書きしないようにした (2026-08-10)

`_Commons` の空値判定（`isEmptyForCommons()`）が**空配列を「未設定」扱い**にしていたため、レコード側に `Belonging: []`（＝無所属）と明示的に書いても、DB 既定値の `[{ Faction: "アルベッツ" }]` で塗り潰されていた。「キーを書かない＝既定値が欲しい」「`[]` を書く＝該当なしの宣言」を区別できるよう、**空配列は空扱いしない**へ変更した。

- **判定の変更点**: `null` / `undefined` / `''` / `{}` は従来どおり未設定扱い、`{ hideText: '...' }` は従来どおり意図的マスクとして尊重。**変わるのは `[]` だけ**で、既定値が欲しいレコードはキー自体を書かないことで表現する。
- **実データへの影響は 5 件**: 全 21 ファイル 1,316 レコードを新旧ロジックで突き合わせた結果、値が変わるのは `Works_UnibyteLive` / `Primary` の Q:レンズ・R:リャク・T:クギィ・P:フィッシュ・S:ツェット の `Belonging` のみ（`[{ Faction: "アルベッツ" }]` → `[]`）。他作品に「`[]` を書いて `_Commons` に埋めてもらう」運用は存在しなかった。`data/` 自体は 1 行も変更していない。
- **4 実装の同期**: 同じ判定は `pkg/` の移植版にも複製されているため、`lib/sw-common.js`（正）に加えて `pkg/cloudflare/worker.js` / `pkg/nodejs/index.mjs` / `pkg/python/creationsdb/client.py` / `pkg/csharp/CreationsDBClient.cs` を同時に更新した（`pkg/mcp/server.mjs` は nodejs 版、`pkg/cloudflare/scripts/migrate.mjs` は worker.js を import しているため追従不要）。
- **影響範囲**: `lib/sw-common.js` / `pkg/cloudflare/worker.js` / `pkg/nodejs/index.mjs` / `pkg/python/creationsdb/client.py` / `pkg/csharp/CreationsDBClient.cs` / `tests/commons.secondaries.test.js`。
- **検証**: `npm test` **67 files / 1193 件すべて成功**。回帰テストは実データ（`Works_UnibyteLive` / `Primary`）から「`Belonging: []` を明示したレコード」と「キー自体が無いレコード」を拾い、前者が `[]` のまま・後者が既定値で埋まることの両方を守る。

### refactor: 配色検出コードの重複統合と旧 CLI の削除（挙動変更なし） (2026-08-10)

配色検出まわりは同日中に 3 度拡張した（チップ検出の修正 → 透過イラスト抽出 → typedef 宣言駆動）ため、`tools/extract-palette.mjs` に**役目を終えた旧 CLI** と、2 ファイルにまたがる重複定義が残っていた。削除だけで解消し、**挙動は 1 箇所も変えていない**。

- **旧 CLI の削除（約 500 行）**: `extract-palette.mjs` は median-cut で配色を推定し `.cache/` へ候補を出力、`.private/` へ下書きを書き、`--apply` で DB を更新する独立した CLI を持っていた。現在は `patch-colorpalette.mjs` が上位互換（作者指定のチップを読む → 透過イラストから抽出 → 直接パッチ）で、`package.json` の npm script にも未登録だった。median-cut 推定そのものが「複数色の平均＝実在しない中間色を作る」と同日の検証で判明している。削除したのは `annotateCandidates` / `extractPaletteFromImage` / `COLOR_ROLES` / `buildColorPaletteDraft` / `buildDraftDocument` / `insertColorPaletteIntoRecord` / `applyColorPaletteToDb` と CLI 本体（`main` / `printHelpAndExit` / `parseRecordSpec`）、および CLI 専用だった `REPO_ROOT` / `__dirname` / `fileURLToPath` の import。**`extract-palette.mjs` は純粋なライブラリになった**（ヘッダ JSDoc もその旨へ更新）。
- **色語 → HSV 範囲テーブルの一本化**: `patch-colorpalette.mjs` の `colorWordMatchesHex()` が持っていた 13 色のインラインテーブルは、`extract-palette.mjs` の `COLOR_WORD_RANGES` + `matchesColorWord()` と**値まで同一**だった（`red` の色相 345-360/0-12、`brown` の 10-45 など全項目を突き合わせ済み）。`colorWordMatchesHex(word, hex)` を `extract-palette.mjs` 側へ移して export し、`COLOR_WORD_RANGES` を唯一の正にした。
- **RGB 距離の一本化**: 同じ式が 4 箇所に散っていた（`refineChips` のマージ判定 / `isPaperWhite` / `extractSolidColors` のローカル `dist` / patch 側の `colorDistance`）。`colorDistance(hexA, hexB)` を 1 つだけ export して置換。**ピクセル走査ループ内のインライン計算（5 箇所）は意図的に残す** — 数十万画素を回すため関数呼び出しに置き換える意味がなく、差分も増える。その旨を JSDoc に明記した。
- **`parseRecordSpec` の重複**: 両ファイルにあった同名関数は、extract 側が CLI と一緒に消えたことで自動的に解消。
- **テストの追従**: `tests/extract-palette.test.js` から削除機能のテスト（`buildColorPaletteDraft` 8 件 / `insertColorPaletteIntoRecord` 4 件）を除去。統合した `colorDistance` / `colorWordMatchesHex` には新規テストを足していない — 既存の `tests/patch-colorpalette.test.js`「色語（red orange）の色相域に入る色にだけ BodyPart を転記する」が判定経路を通しており、値が変われば落ちる。
- **行数**: `extract-palette.mjs` 1,746 → 1,248 / `patch-colorpalette.mjs` 866 → 823 / `tests/extract-palette.test.js` 367 → 226。差分は **53 insertions / 735 deletions**。
- **検証**: リファクタ前後で `patch-colorpalette.mjs` の 3 コマンド（`--all --force -v` / `--verify-artwork -v` / UnibyteLive の `--from-artwork`）の出力 259 行が**完全一致**（`diff` が空）。チップ経路・透過経路・Role 割当・照合精度 82.3% がすべて同一であることを確認済み。`npm test` **67 files / 1192 件すべて成功**（削除した 12 件ぶん減）。`data/` は 1 行も変更していない。
- **`tools/` に prettier をかけないこと**: 作業中に一度 `npx prettier --write tools/*.mjs` を実行して全体が再フォーマットされ（1,998 insertions / 2,191 deletions）、削除だけのはずの差分が埋もれた。`tools/*.mjs` は他のファイル（`normalize-field-order.mjs` 等）も prettier 非準拠であり、**このリポジトリでは `tools/` を prettier の対象にしていない**。`git checkout` で戻して再実行した。

### feat: 透過キャラクター単体イラストからの配色検出と、配色検出対象の typedef 宣言 (2026-08-10)

`ColorPalette` の抽出は設定画に描き込まれた**カラーチップ**だけを入力にしていたため、チップの無いレコードは配色を取り込めなかった。一方でこのリポジトリには、背景を透過したキャラクター単体イラスト（ナンバーテールズの `corefolder_PNGPath`、ハンカクライブの `keycapper_PNGPath`、運命線狐の記録の `weakening_PNGPath`）という配色抽出に最適な素材がある。ここから配色を読めるようにし、あわせて**どの画像を配色検出の入力にするかを typedef で宣言**できるようにした。

- **`extractSolidColors()`（`tools/extract-palette.mjs`）**: 透過素材から**完全一致の色ヒストグラム**で配色を取る。対象がべた塗りなので、これで作者の使用色そのものが得られる（`medianCut()` は複数色の平均を作るため実在しない中間色になり不適）。`buildForegroundMask()` も使わない — あちらは紙面付きの設定画向けで、透過画像では**キャラクターの白い塗りを紙面と誤判定して落として**しまう。除外するのは (1) 純黒（`v < 0.08 && s < 0.5`＝輪郭線。面積 5〜9% を占めるが配色ではない）、(2) 宣言された共通造形色、(3) 面積比が `minRatio`（既定 2%）未満の色。近似色のマージ後は**必ず面積で再ソート**する（Role の主従がこの並びで決まるため）。
- **`$palette` 宣言（`db_type.json` の `Images` 配下）**: `{ "source": "swatch" }` は設定画のカラーチップ検出、`{ "source": "artwork" }` は透過イラストからの色分布抽出の入力を表す。`patch-colorpalette.mjs` にあった `SWATCH_SOURCES`（`concept` / `catalog` のハードコード）は宣言が優先され、宣言の無い作品のフォールバックとして残る。衣装差分（`designAlt_PNGPath`）のように「透過だが配色の基準にしたくない」画像を宣言で外せるのが利点で、実際これにより照合精度が 80.1% → **82.3%** へ改善し、照合の実行時間も 15 秒 → 3.4 秒に縮んだ。宣言が無い作品では従来どおり全フィールドを候補にし、**透過率**（透過キャラ単体は 26〜36%、背景付きは 0%）で選り分ける。
- **`$EnumDef_CommonColor` 宣言（作品別 `db_meta.json` の `General.$VarsDef`）**: 全キャラ共通の造形色を宣言し、透過イラスト抽出から除外する。ナンバーテールズは `Images/General/catalog/chr-dsgn_NTsCatalog-Summary.png` の「Common Colors & Color Codes」に印字された値（肌 `#FFFDF1` / 舌 `#FF9669` / 電脳躯体 `#FDFFF7`・`#FFCAB3` / コアフォルダの毛 `#FFFFFF`）の転記。**コアフォルダの白は「肌色（毛）」という共通色であってキャラ固有の配色ではない**ため、除外するとチップ由来パレットとの一致率が 60.8% → 82.3% に上がる（配色が空になるレコードは 0 件）。ハンカクライブは User 提供の `#FFFFFF` / `#CEC7B6` / `#F3F1E4`（モチーフアクセサリーの主色・副色・アクセントカラー）。宣言の無い作品では除外を行わない。
- **`--from-artwork` / `--min-ratio` / `--verify-artwork`（`tools/patch-colorpalette.mjs`）**: 透過イラスト経路は**オプトイン**。作者指定の値と機械推定を混ぜないという既存の設計原則（`--drop-unresolved` と同じ理由）に従う。チップが `--min-chips` に満たないときだけ透過素材へ回り、面積比をそのまま被覆率として `Role` を決める。`--verify-artwork` は**チップ由来で確定済みの `ColorPalette` と突き合わせて精度だけを報告**する読み取り専用モード。
- **挿入アンカーのフォールバック**: `upsertColorPaletteInRecord()` は `AppearanceDetail` をアンカーにしていたが、これを持たないレコード（NumberTales SemiPrimary の `222` ほか）では例外で落ちていた。アンカーが無ければ末尾へ追記（`appended`）し、正準順への整列は `npm run data:order:write`（`$DefType` が正）へ委ねる。
- **適用結果（10 件）**: NumberTales `Primary` の `10-alt` / `SemiPrimary` の `100`・`222` / UnibyteLive `Primary` の `I`・`S`・`Z` / DestinyFoxRecords `Primary` の 2 件・`Proxy` の 2 件。うち `222` と DestinyFoxRecords `Primary` の 1 件は**設定画のチップが見つかったのでチップ経路**で入っている（作者指定を優先）。`ColorName_*` / `Formation` / `Note_*` は創作内容のため `null` のまま。
- **既存データは不変**: `--force` を使っていないため、チップ由来で確定済みの `ColorPalette` は 1 件も変更していない（削除された `Hex` 行 0 件を `git diff` で確認）。
- **影響範囲**: `tools/extract-palette.mjs` / `tools/patch-colorpalette.mjs` / `tests/patch-colorpalette.test.js` / 各作品の `db_type.json`・`db_meta.json` / `data/Works_NumberTales/DataBases/db_Primary.json`・`db_SemiPrimary.json` / `data/Works_UnibyteLive/DataBases/db_Primary.json` / `data/Works_DestinyFoxRecords/DataBases/db_Primary.json`・`db_Proxy.json`。
- **検証**: `npm test` **67 files / 1204 件すべて成功**（`tests/patch-colorpalette.test.js` は 21 → 44 件）。`npm run data:order:check` 0/1315 のズレなし。回帰テストは**チップ由来パレットを正解として使い**、一致率 75% 未満でアルゴリズム劣化を検知する。

### fix: 設定画のカラーチップ検出が手描きメッセージに負けていた／二次創作 31 件へ `ColorPalette` を追加 (2026-08-10)

`tools/patch-colorpalette.mjs` を `Works_NumberTales` の `Secondary` へ回すと、ナンバーテールズ化企画絵 **26 件すべてが検出 0〜1 チップ**で落ちていた。原因は設定画の作りの違いで、企画参加者の絵には「thank you for reaction!」のような**手描きメッセージがカラーチップと同じ色で大きく書き込まれている**。`detectSwatchChips()` の第1段（パレット領域の特定）はストロークも `strict` 判定で通してしまい、文字の方が数も広がりも大きいため領域を見失っていた。あわせて成分の代表色の取り方にも誤りが見つかった。

- **領域特定を円形成分に限定**: 第1段のクラスタリング候補を `strict && round`（べた塗り・円形）に絞った。チップは必ず円で描かれるのに対し手描きストロークは `fill` が低く歪むため、これだけで文字が落ちる。副次的に、従来 `--chips` の手入力が必要だった `Primary` の Num 40 が自動検出できるようになった（検出値はヘルプに載っている手入力例とほぼ一致）。
- **近接しきい値の段階的な絞り込み**: 手描き文字の**閉じた字画**（"o" / "a" の丸）はチップと同色・同サイズで残る。既定の「半径 × 7」ではチップ列と 1 つの塊に融合し、「9 個以上 = チップ列ではない」と棄却されていた。`pickSwatchCluster()` へ切り出し、`7 → 5 → 3.5` と狭めながら最初に成立した分割を採る。これで 263RZ / 467RZ が復帰。
- **成分の代表色を最頻色へ**: `rescanPaletteRegion()` は連結成分の色を**起点ピクセル**で決めていた。走査は上から始まるためチップ上端のアンチエイリアス縁が起点になりやすく、**縁の色がチップの色として登録されていた**（実測: Num 8 は塗り `#FFA3A2` 22,375px に対し登録値 `#FFA9A8` は 374px、Num 19 は塗り `#874545` 33,918px に対し登録値 `#854F50` は 253px）。最頻色に変更した。同一チップが縁色と塗り色の 2 エントリに割れる重複も解消する。
- **`Works_NumberTales` / `Secondary` への適用**: ナンバーテールズ化企画 **31 件すべて**が `ColorPalette` を持つ状態になった（新規 26 件 + 既存 4 件の再生成 + 一致していた 337RZ）。`Hex` は設定画のカラーチップそのもの、`Role` は面積順で Primary / Secondary / Accent / Sub。`ColorName_*` / `Formation` / `Note_*` は創作内容のため **null のまま**（User が記入する）。
- **既存 4 件の再生成（User 判断）**: 227RZ / 387RZ / 411RZ / 625RZ は 3〜4 色しか入っておらず、設定画には 6〜7 色描かれていたため画像基準へ揃えた。387RZ は再生成で黒 `#010101` が落ちる副作用があるが、User の判断で許容。
- **未解決**: `0xFF`（ヘキサデミカル・テールズ）は設定画にチップが無く未検出のまま。`Primary` は既存値を温存しており（`--force` を使っていない）、**26 レコードが縁色のまま残っている**。再生成するかは別途 User 判断。
- **影響範囲**: `tools/extract-palette.mjs` / `data/Works_NumberTales/DataBases/db_Secondary.json`。
- **検証**: `npm test` **67 files / 1181 件すべて成功**（`tests/patch-colorpalette.test.js` 21 件を含む）。`npm run data:order:check` 0/1315 のズレなし。`Primary --all --force` の dry-run 差分で退行が無いことを確認済み。

### feat: 相関図に drill 遷移（zoom/pan 補間）を導入し、導線と仕様メモを追加した (2026-08-08)

`pages/relations.js` の再描画時に viewport が即時ジャンプしていたため、drill in/out の前後関係を追いづらかった。`lib/graph/graph-transition.js` を新設して、`from -> to` の zoom/pan を短時間で補間する共通関数へ切り出し、相関図側へ接続した。合わせて導線と記録を整備した。

- **遷移モジュールの新設**: `lib/graph/graph-transition.js` に `planZoomInto` / `planZoomOut` / `computeFrame` / `commitFrame` / `staggerDelays` を追加。DOM 非依存の純関数中心にして、反映だけを `commitFrame` へ分離。
- **`prefers-reduced-motion` の尊重**: `reduced` 時は `duration=0` で即時反映。通常時のみ `requestAnimationFrame` で補間。
- **相関図への接続**: `pages/relations.js` の `renderGraph()` で `prevViewport` と `targetViewport` を比較し、drill 深度の増減に応じて in/out プランを選択。補間中も `scheduleBoardDraw()` を呼んでマス塗り表示を同期。
- **導線追加**: `index.html` に `相関図UI` ボタンを追加。`pages/characters.html` に `相関図を開く` リンクを追加。
- **仕様メモ追加**: `docs/relations-graph.md` を新設（URL パラメータ、遷移方針、運用メモ）。
- **キャッシュ更新**: `pages/relations.html` の `asset-version` を `2026.08.08.2` に更新。
- **検証**: `npm test -- tests/graph.transition.test.js tests/pages.relations.syntax.test.js tests/graph.edge-route.test.js tests/graph.crossing.test.js tests/graph.facets.test.js` で **5 files / 139 tests** 成功。

### fix: `migrate-aihints.mjs` が `migrate.mjs` のコピーのまま 6 箇所で腐っていた (2026-08-08)

`migrate-aihints.mjs` は `migrate.mjs` の前半 168 行を丸ごとコピーして持っており、コピー元へ**後から入った修正がひとつも反映されていなかった**。共通処理を `migrate-common.mjs`（`develop` で新設）の import へ置き換えることで、以下 6 点が同時に解消される。個別に直しても次のコピーでまた腐るため、根本を潰す形にした。

| #   | 乖離                      | コピー側の状態                                     | 影響                                                                                                                                                                                                                                                      |
| --- | ------------------------- | -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | wrangler config の明示    | `--config` 無し                                    | **実測では実害なし**。`--config` を落としても DB 名から解決できた（予防的措置として残す）                                                                                                                                                                 |
| 2   | Windows の shell 対応     | `SPAWN_OPTS_BASE` 無し                             | **実バグ**。Windows / Node v22+ で `npx.cmd` を `execFileSync` が起動できず `spawnSync npx ENOENT` で即死する                                                                                                                                             |
| 3   | 一時 SQL パスの相対化     | 絶対パスのまま                                     | **実バグ**。#2 を直しても、`shell: true` 経由でスペースを含む絶対パスが分割され `Unknown arguments` で失敗する                                                                                                                                            |
| 4   | `idxKey` のフォールバック | `resolveIdxKey(dbSpecificType) \|\| defaultIdxKey` | **`resolveIdxKey()` は引数が無くても `"Num"` を返す**ため `defaultIdxKey` へ絶対フォールバックしない。ネスト型 `$IndexDef` の作品で `idx_value` が取れず AIHints が丸ごと投入されなくなる（`migrate.mjs` 側では同じバグを修正済みで、注釈にも残っていた） |
| 5   | `workDir` の解決          | `workKey.replace(/^#Works_/, "Works_")` のみ       | `Works_Dir` オーバーライド作品（共通資料の疑似作品等）を解決できない                                                                                                                                                                                      |
| 6   | 作品メタの読み込み        | `DataBases/` 固定                                  | `DataBases/` を持たない作品で読み込み失敗警告が出る                                                                                                                                                                                                       |

- **#2 と #3 は実機で確定**: 読み取り SQL（書き込みゼロ）で起動条件を 1 つずつ切り分けたところ、旧実装の再現は `spawnSync npx ENOENT` で即死し（#2）、`shell: true` を足しても SQL の絶対パスに含まれるスペースで引数が分割されて失敗した（#3）。**両方直して初めてローカル実行が通る。** D1 に既存の 92 件が入っていたのは CI（Linux ランナー）経由の投入によるもので、Linux では `shell: true` が不要なため顕在化していなかった。
- **#4 は現状 latent**: AIHints を持つのは `NumberTales/Primary` のみで `$IndexDef` がフラット型のため顕在化していない。ネスト型の作品（`FLInvestigator78` 等）へ AIHints を広げる際に効く。
- **影響範囲**: `pkg/cloudflare/scripts/migrate-aihints.mjs`（293 → 178 行）。
- **検証**: `--dry-run` の出力差分は **2 行のみ**で、いずれも #6 の解消による読み込み失敗警告の消滅。あわせて**実投入も実施**（`--clean` 無しの `INSERT OR REPLACE` のみ）し、10 バッチすべて成功・92 件投入・投入後の `idx_key` が `"Num"` であることを D1 側から確認した。

### refactor: AIHints 生成ツールの重複統合と巨大関数の前段抽出 (2026-08-08)

`develop` の SW / UI リファクタリング（下記）と同じ規律を `tools/patch-aihints.mjs` へ適用した。挙動変更はなく、`--suggest` あり / なしの dry-run 出力はいずれもリファクタ前と**完全一致**する。

- **同じ `db_meta.json` を 2 回読んでいた**: `main()` が AI_Optout ガードと `_Secondaries` 注入で別々に `readFileSync` + `JSON.parse` し、同じ `dbEntry` を 2 回導出していた。1 回に統合。
- **重複統合**: `--apply-vision-results` の「TODO プレースホルダを解析結果へ差し替える」規則が **8 箇所**に手書きされていたため `replaceTodoEntries()` へ集約。`prompt_export` の生成規則 4 箇所を `joinConfirmedTags()` へ（`regenerateFormExports` のローカル `join` は注釈自体が「scaffold 生成時と同じ規則」と宣言していた）。`silhouette_notes` の適用 23 行 ×2 と `ai_tags` の適用 12 行 ×2、`buildHumanoidForm` / `buildSuggestedHumanoidForm` に完全一致で存在した `extraHumanoid` ループ 10 行 ×2 も同様。
- **corefolder と humanoid の差は保持**: `immutable_constraints` / `negative_keywords` は corefolder が「末尾へ追記」（`COREFOLDER_DEFAULT_*` という構造的デフォルトを持つため）、humanoid が「TODO を置換」（TODO 1 行しか持たないため）。**意図的な差**なので `appendUniqueEntries()` / `replaceTodoEntries()` に割り当て、名前で意図が読めるようにした。
- **巨大関数の前段抽出**: 切る位置は境界を跨ぐ変数の数を実測して決めた。`applyVisionResultsToAihints` は crossing 2〜5 で自然に割れるため 230 → 120 行、`main()` は crossing 4 の位置で `resolveDbTarget()`（ファイルを書き換えない前段）を抽出し 176 → 118 行。`buildAihintsFromAppearanceDetail`（最薄 14 だが中盤が 24 / 28 で密）と `patchFileText`（300 行のほぼ全部がループ本体で継ぎ目なし）は据え置いた。
- **統合しなかったもの**: `buildScaffold` と `buildSuggestedScaffold`（骨格は似ているが分岐フラグを入れると「どちらのモードの値か」が読めなくなる）、`earShapeLabel → earAnimalWord` の 1 行導出 3 箇所（ヘルパー化しても純減しない）。
- **影響範囲**: `tools/patch-aihints.mjs`（4311 → 4325 行。重複を消した分をヘルパー 5 本 + JSDoc が上回るため総行数は微増）/ `tests/patch-aihints.vision-apply.test.js`（新規 14 件）。
- **検証**: `npm test` 75 ファイル / **1309 件すべて成功**。`agents:check` / `data:order:check` も緑。回帰テストは**リファクタ前に書いて現行実装で緑になることを確認してから**抽出しており、特に corefolder（追記）と humanoid（置換）の差を固定している。

### refactor: D1 マイグレーションの共通ヘルパーを `migrate-common.mjs` へ集約した (2026-08-08)

`pkg/cloudflare/scripts/migrate.mjs` の引数パース・JSON 読み込み・SQL 整形・D1 投入は、拡張ブランチ側の `migrate-aihints.mjs` が**同じ実装をコピーして**持っている。しかも `d1Execute()` に後から入った 3 つの修正（`--config` による wrangler.toml の明示 / Windows の `shell: true` / SQL パスの相対化）はコピー側へ反映されておらず、**同一処理が 2 実装に分かれて片方だけ腐る**状態だった。SW 入口 3 本を `StandardServiceWorker` へ統合したのと同じ構図なので、同じ扱いで解消する。

- **`pkg/cloudflare/scripts/migrate-common.mjs` の新設**: 純粋関数（`esc` / `resolveIdxKey` / `getByPath` / `findJsonFiles` / `readJson`）、DB 名の解決（`CONVENTIONAL_FILES` / `stripDbPrefix` / `capitalize`）、共通引数（`parseCommonArgs`）、D1 投入（`createD1Runner`）を集約した。`migrate.mjs` 527 → 374 行。
- **wrangler の起動条件を 1 箇所へ**: `--config` / `SPAWN_OPTS_BASE` / 一時 SQL の相対パス化は `createD1Runner()` の内側だけに持たせた。`dryRun` / `dbId` / 出力先はスクリプトごとに違うためファクトリ引数にしている。R2 アップロード（`migrate.mjs` 固有）からも使う `WRANGLER_CMD` / `WRANGLER_BASE_ARGS` / `SPAWN_OPTS_BASE` は export で共有する。
- **`CONVENTIONAL_FILES` / `stripDbPrefix` / `capitalize`**: `migrate.mjs` では STEP 4 の**ブロック内ローカル定義**だったものをトップレベルの共通 export へ移した。挙動は同じ。
- **作品ディレクトリの解決も共通化**: `resolveWorkDirForMigrate`（`Works_Dir` オーバーライド）/ `readWorkBaseFile`（`DataBases/` が無ければ直下へフォールバック）/ `resolveDbBasePath`（`DB_Layer` が `workDir` と同名なら畳み込む）を共通 export へ移した。コピー側はいずれも**素朴な実装のまま**で、`Works_Dir` オーバーライド作品を解決できていない。
- **共通化しなかったもの**: `sleepSync` / R2 アップロード本体は `migrate.mjs` 固有で、対応物が他に無い。
- **AIHints 側の追従**: `migrate-aihints.mjs` をこの共通モジュールへ寄せる作業は、ブランチ運用方針に従い `addon-ai-tag` で実施する（`develop` には AIHints 関連の実装を含めない）。
- **影響範囲**: `pkg/cloudflare/scripts/migrate-common.mjs`（新規）/ `pkg/cloudflare/scripts/migrate.mjs`（527 → 344 行）/ `tests/migrate-common.test.js`（新規 26 件）。
- **検証**: `node pkg/cloudflare/scripts/migrate.mjs --dry-run --repo-root .` の標準出力が**リファクタ前と完全一致**（427 行の差分ゼロ）。`npm test` 66 ファイル / **1177 件すべて成功**。

### fix: `/api/v1` `/svc/v1` の未知パスが 404 ではなくネットワークエラーになっていた (2026-08-08)

`StandardEndpointHandlers.handleAdvancedEndpoints()` は未処理のパスに対して `null` を返す。`api/sw.js` と `svc/sw.js` の `routeApiRequest()` はこれをそのまま return していたため、`ServiceWorkerBase` の `event.respondWith(null)` が呼ばれ、`/api/v1/bogus` のような未知パスが **404 JSON ではなくネットワークエラー**になっていた。`.catch()` は reject しか拾わないため握り潰しもできていない。`pages/sw.js` だけが独自のオーバーライドで `ResponseUtils.notFound()` を返して回避していたため、この不具合は `/pages/v1` では再現しない。

- **修正**: 共通ルート表の末尾で `handleAdvancedEndpoints()` の結果が falsy なら `ResponseUtils.notFound('Unknown API path')` を返す。1 箇所で 3 スコープすべてに効く。
- **あわせて**: `StandardEndpointHandlers.handleWorkVarsdefEndpoint()` へ不正 `works` の 400 検証を引き上げた。従来この検証は `pages/sw.js` のオーバーライド側にしか無く、`api` / `svc` は `workId = null` のまま処理を続けていた。
- **影響範囲**: `lib/sw-common.js` / `api/sw.js` / `svc/sw.js` / `pages/sw.js` / `tests/sw.routing.test.js`（新規）/ `docs/api-sw-spec.md` §1.1。
- **検証**: `tests/sw.routing.test.js` を新設（8 件）。`node:vm` で `sw-common.js` を読み込み、ルート振り分け・`enrich` 既定値・`resolve`・404 フォールバック・入力検証を検証した。**修正前のコードでは 3 件が落ちる**ことを確認済み。

### refactor: SW 入口 3 本の重複統合と、巨大関数 2 本の分解・デッドコード削除 (2026-08-08)

`lib/` `pages/` `api/` `svc/` の JS を対象に、機能追加ではなく削除・統合で解消できる負債をまとめて処理した。挙動変更は上記 404 バグの修正 1 点のみ。

- **`StandardServiceWorker` の新設**: `api/sw.js` と `svc/sw.js` は正規化 diff でコメントとラベル文字列以外に差が無く、`pages/sw.js` もルート表が同一だった。実装を `lib/sw-common.js` へ集約し、スコープ差（プレフィックス / `enrich` 既定値 / 固有エンドポイント）だけをコンストラクタ引数と `routeExtraEndpoints()` へ追い出した。`api/sw.js` 150 → 29 行、`svc/sw.js` 151 → 29 行、`pages/sw.js` 245 → 115 行。
- **デッドコード削除（計 725 行）**: `lib/frontend-common.js`（619 行・リポジトリ全体で import 元ゼロ）、`pages/characters_final.js`（12 行・どの HTML からも読まれず、スコープ外の `main()` を呼ぶ）、`formatValueForDisplay` 内の `extractRankParts` と `resolveTypeDefEntries → getRoleEntries → getRoleRawValues → pickRoleRawValue` の閉じた連鎖（約 90 行）、`renderDetail` 内の `normalizedBasicFieldKeySet` / `schemaKeySet` / `otherRows`、`isPlainObject` ×4 と `schemaTypeIncludes` ×1 の shadow 定義。
- **`formatValueForDisplay` の分解**: 1211 → 792 行。内部クロージャのうち「呼び出し固有の状態を参照しない」10 本と「自然な引数で切り出せる」8 本をモジュールスコープへ移し、呼び出し側には 1 行のアダプタだけを残した（内部の呼び出し箇所は無改修）。
- **`renderDetail` の前段抽出**: 2066 → 1950 行。境界を跨ぐ変数の数を実測し、薄い継ぎ目（12 個・14 個）だけを `loadDetailRenderContext()` / `buildDetailImageSection()` として抽出した。それ以降の境界は 20〜38 個が跨ぐ密結合のため分割していない。
- **`replaceChildren()` を native 化**: `pages/relations.js` の手書き DOM ループを `Element.replaceChildren()` へ委譲（native は文字列を自動でテキストノード化する）。
- **見送った統合**: `el()`（`characters.js` 版は `TRUSTED_EL_NODES` による XSS ガードを持ち、`relations.js` 版は許容側。どちらへ寄せてもガードを外すかノードが黙って消えるかになる）、`isSecondaryDbName()`（部分一致 + `semiprimary` 除外 vs 3 名の完全一致で意味論が違う）、言語ヘルパー（別の localStorage キーと別の別名許容範囲を持ち仕様判断が要る）。いずれも 3〜19 行の小関数で、共有モジュールを新設しても純減しない。
- **性能について**: 当初「クロージャの毎回再生成が一覧描画のボトルネック」と見立てたが、実測したところ一覧描画 1 回相当（最大 DB の 795 レコード × 約 3 呼び出し）で **約 0.43ms** にすぎず、DOM 描画に対して無視できることが分かったため、この見立ては撤回した。本リファクタの目的は可読性に限定している。
- **影響範囲**: `lib/sw-common.js` / `api/sw.js` / `svc/sw.js` / `pages/sw.js` / `pages/characters.js` / `pages/relations.js` / `AGENTS.md`（ディレクトリ図）/ `docs/api-sw-spec.md` / `docs/implementation-playbook.md` / `tests/sw.routing.test.js`（新規 8 件）/ `tests/pages.characters.value-format.test.js`（新規 27 件）/ `tests/faction.render.test.js`。
- **検証**: `npm test` **65 ファイル / 1151 件すべて成功**。`agents:check` / `data:order:check` も緑。

### test: 残っていた赤 3 件を現行 DB へ追従させ、`db_PrimaryPerformer.json` のキー順を整列した (2026-08-04)

ハンカクライブの DB 更新に対してテスト側の追従が漏れており、3 件が赤のまま残っていた（`CHANGELOG` 2026-08-03 / 2026-08-04 で「既存の赤」として据え置き記録していたもの）。`AGENTS.md`「データ更新時のテスト追従」に沿って、テスト期待値・フィクスチャを現行データへ合わせ、データ側のキー順は整列ツールで解消した。

- **Relation 複合インデックスのフィクスチャ差し替え**: `tests/pages.characters.ui-output.test.js` の複合インデックス解決テストは `N:ギザン` を使っていたが、DB 更新でこのレコードは `RelationTo_PrimaryPerformer` を持たなくなり、別DB参照セクションが描画されず落ちていた。**`Z:ジグ`** へ差し替え。同レコードは `Relation.Related[0]` が S/2（S:ナーミィ）、`RelationTo_PrimaryPerformer.Commented[0]` が S/1 を指すため、「`Alphabet` を落とすと A/2（A:エイリ）へ誤爆する」という本テストの検証条件と期待値（`?c=UnibyteLive/Primary/Alphabet:S,AlphaGen:2` / `?c=UnibyteLive/PrimaryPerformer/Alphabet:S,AlphaGen:1`）をそのまま満たす。テスト意図は変えていない。
- **`db_PrimaryPerformer.json` のキー順整列**: `npm run data:order:write` を実行。`$DefType` の正準順に対して `OwningAvatar_DBLink` と `AnotherRegions_DBLink` が入れ替わっていた **2 レコード（I/2・O/2）だけ**が対象で、値は無変更（キーの並べ替えのみ）。他 20 ファイル・1308 レコードは差分ゼロ。`npm run data:order:check` は 0/1310 になった。
- **`StreamingActivity` の EN 期待値**: 前エントリで対応済み（`Main activity within 'Unibyte Universe'` へ追従）。
- **影響範囲**: `tests/pages.characters.ui-output.test.js` / `data/Works_UnibyteLive/DataBases/db_PrimaryPerformer.json`。
- **検証**: `npm test` 59 ファイル / **1072 件すべて成功**（赤ゼロ）。あわせてハンカクライブ全レコード（`db_Primary` 35 件 + `db_PrimaryPerformer` 11 件 × 日英 2 言語 = 92 通り）を `renderDetail()` へ流し、例外・空セクションが出ないことを確認（`.cache/` の一時スクリプト。クロスDB `_DBLink` のハイドレーションは HTTP 不使用のため未検証）。

### fix: `StreamingActivity` の UI を他の standalone subField と同じブロック構成へ揃えた (2026-08-04)

`lib/section-renders/streamingActivity.js` は子フィールドを `ラベル: 値` の 1 タグに詰めた `detail-tag-grid` と `detail-prose` の組み合わせで描画しており、他の subField セクション（`ConversationPattern` 等の汎用 `structuredObjectSection` / `thisMastersSection` / `appearanceDetailSection`）が採る「親ラベルタグ → 子ラベルタグ + 本文ブロックの縦積み」と構成が異なっていた。同じ詳細ページ内でこのセクションだけ浮いて見えるため、DOM 構成を汎用側へ合わせた。

- **ブロック構成の統一**: 出力を `div(margin-bottom:10px) > tag(親ラベル) + div(子ブロック群)`、子ブロックは `div(margin-bottom:10px) > tag(子ラベル) + 本文` へ変更した。`pages/characters.js` の `buildObjectChildBlocks()` が生成する DOM と同じ形で、bilingual wrapper を持たないレコードでは汎用 `structuredObjectSection` と**バイト一致**の出力になる。
- **`SUMMARY_KEYS` のハードコードを削除**: `StreamingSummary_JP` / `_EN` を field 名で判定して `detail-prose` へ振り分けていた分岐を廃止し、`#Summary` も配列系も `preWrapText()`（`white-space: pre-wrap`）の同一ルートへ寄せた。汎用側と同じ扱いになり、`AGENTS.md`「main code / subscript 分離原則」に沿って field 名依存の分岐が本レンダラーから無くなる。
- **維持したもの**: ページ言語による `_JP` / `_EN` フィルタと、`_enrichment.bilingualWrapperFields` 駆動の JP/EN 2 列表示（`ListenerNickname`）は従来どおり。2 列表示は子ブロックの**本文**として入るため、ラベルの出方も他 subField と揃う。本レンダラーが独自に担う処理はこの bilingual 2 列だけになった。
- **schema / データは無改修**: `$display.sectionWrapper: "streamingActivitySection"` の宣言も `db_type.json` / `db_Primary.json` もそのまま。
- **影響範囲**: `lib/section-renders/streamingActivity.js` / `tests/pages.characters.ui-output.test.js`（ブロック構成の回帰テストを新規 1 件。あわせて EN モードの期待値を現行データの英訳 `Main activity within 'Unibyte Universe'` へ追従）。
- **検証**: `npm test` 59 ファイル / 1072 件中 1069 件成功（この時点で残っていた赤 3 件は本変更以前からの既存の赤で、変更前の作業ツリーでも同じく落ちることを確認済み。3 件とも上のエントリで解消し、現在は 1072 件すべて成功）。

### fix: 相関図のエッジ経路で「レーンずらし後の最終形にだけ現れる交差」を折れ方の入れ替えで修復 (2026-08-04)

`lib/graph/graph-edge-route.js` の `routeEdges()` は、折れ方（2 通り）を選ぶ 1 巡目で「既に決めた辺」としか交差を比較しておらず、3 巡目のレーンずらし（多重辺を並行にずらす処理）で実際にレンダリングされる最終形が、1 巡目の想定にない別の辺と新たに交差することがあった（ブラウザ実地確認で発見: 直線の辺と、別の辺のレーンずらし後の脚が交差していた）。

- 1 巡目で各辺の両方の折れ方（`bends`）を保持し、3 巡目のロジックを `buildRouteOutput()` として関数化。4 巡目で最終形の線分どうしを直接調べ、交差に絡む辺のうち折れ方を選べる辺を入れ替えて、全体の「悪さ」（重なりは交差より重く数える）が実際に減るときだけ採用する。
- 折れ方の選択肢は 2 通りしか無いため、両方とも「交差する」か「別の辺と重なる」かの二択になるケースでは、重なりを増やすより交差を残すほうを優先する（重なりは線が 1 本に消えて見えるため、交差より読みにくい）。
- 性能: 候補ごとの評価を「その辺 対 他の全辺」の O(n) に抑え、`options.repairMaxEdges`（既定 80）を超える規模ではこの巡目自体をスキップする。
- **影響範囲**: `lib/graph/graph-edge-route.js` / `pages/relations.html`（`asset-version` → `2026.08.04.8`） / `tests/graph.edge-route.test.js`。
- **検証**: `tests/graph.edge-route.test.js` + `tests/graph.edge-route-tri-axes.test.js` 計31件通過、`npm test` フル実行で新規失敗なし。ブラウザ実地確認で交差の解消を確認済み。

### refactor: 相関図を「鉄道路線図」スタイルへ刷新（エッジ経路を六角格子オンリーに統一・交差最小化を強化・グルーピングをベン図的な組み合わせグループ＋対数比例セル数へ変更） (2026-08-04)

`_work_in_progress/2026-08-04_progress_relations-tri-grid.md` の作業を継続。「エッジは以前の六角格子の方が路線図らしく分かりやすい」「グルーピングはベン図のように共通範囲が分かる構造にし、『その他』は撤去、マス数は対数比例で偏りを抑えたい」という User 指示を受け、3 フェーズを一括で実施した。

- **エッジ経路**: `pages/relations.js` の `applyEdgeRouting()` から `axes: TRI_AXES` の指定を撤去し、既定の `HEX_AXES`（六角格子）へ戻した。`TRI_AXES` 自体は `lib/graph/graph-edge-route.js` に資産として残す。
- **交差最小化の強化**: `lib/graph/graph-crossing.js` の `reduceCrossings()` に、次数 2（乗り換え無しの駅）ノードの曲がり具合を測る `totalBendPenalty()` を追加し、**交差数 → 曲がり → エッジ長**の優先順位で入れ替えを採否する tie-break を実装。路線図の「通過駅は一直線」に近い配置を優先する。
- **グルーピングの組み合わせグループ化**: `lib/graph/graph-facets.js` の `groupNodesByFacet()` を刷新し、複数値を持つノードを**その組み合わせ専用の 1 グループ**（例: `"A,B"`、ラベルは `"A×B"`）へ 1 回だけ配置する方式に変更（新規 `comboKeyForValues()`）。「その他」（`OTHER_GROUP_KEY`）による丸め込みを完全撤去。
- **セル数の対数比例化**: `lib/graph/graph-hexfill.js` に `logProportionalCellCount(memberCount, scale=8)` を追加し、マス塗りの面積を人数に正比例させず対数比例にすることで、1 人のグループと数百人のグループが同居しても最大グループが図の大半を占める問題を緩和。実人数は `count` として別途保持し、ホバー表示はそちらを使う。
- **影響範囲**: `lib/graph/graph-crossing.js` / `lib/graph/graph-facets.js` / `lib/graph/graph-hexfill.js` / `pages/relations.js` / `pages/relations.html`（`asset-version` → `2026.08.04.7`） / `tests/graph.crossing.test.js` / `tests/graph.facets.test.js` / `tests/pages.relations.syntax.test.js`。
- **検証**: `npm test` で 1106 件成功・4 件失敗（失敗は全て `data/Works_UnibyteLive` のフィールド順・`pages/characters.js` の演者セクション解決に関する既存の赤で、本変更のファイルとは無関係。`git status --short` で確認済み）。Playwright によるブラウザ実地確認で、組み合わせグループの区画表示・「その他」撤去・単一値ドリルダウンの継続動作を確認済み。

### refactor: ハンカクライブ `StreamingActivity` の配列系フィールドを和英共有フィールドへ統一した (2026-08-04)

`Works_UnibyteLive` の `StreamingActivity` は、同じ 1 セクションの中に和英の持ち方が **3 流儀** 混在していた（並列 `Field_JP`/`Field_EN` = `StreamingCategory` / `StreamingAwards` / `StreamingSummary`、bilingual wrapper = `StreamingGreeting` / `ListenerNickname`）。うち**配列**を JP/EN で 2 本立てにしていたフィールドは、要素数・順序の対応がデータ上どこにも保証されず（実際 Z:1 は `StreamingCategory_JP: []` だけで `_EN` キーが存在しない状態だった）、`tools/deepl/draft-translate.mjs` の下書き対象からも外れていた（同ツールは兄弟の JP 値が**文字列**のときだけ候補化するため、配列フィールドは丸ごと対象外）。「配列は共有フィールド、単一テキストは並列」という基準で揃えた。

- **配列系 3 つを和英共有フィールドへ**: `StreamingCategory_JP`/`_EN` → `StreamingCategory`、`StreamingAwards_JP`/`_EN` → `StreamingAwards`、`StreamingGreeting`（bilingual wrapper）→ `StreamingGreeting`。いずれも 1 要素に `value_JP` / `value_EN`（＋補足がある `StreamingCategory` は `about_JP` / `about_EN`）を持つ形とし、`ConversationPattern.DialogueExamples` の `#Dialogue_bilingual[]` と同じ流儀に合わせた。`about`（サフィックス無し）は `about_JP` / `about_EN` へ分割している。
- **型宣言**: `#String_withAbout[]|#String_bilingual[]|#Null`（`StreamingAwards` は補足を持たないので `#String[]|#String_bilingual[]|#Null`）。`_bilingual` は既存の `#Dialogue_bilingual[]` に倣った「データの形」の宣言で、UI は型名ではなく**値の形**（`value_JP` / `value_EN` の有無）で分岐する（`pages/characters.js` の `formatValueForDisplay()`）。union に `_withAbout[]` を残すのは、配列の 1 要素 1 行連結（`_withAbout` 判定）を維持するため。
- **据え置いたもの**: `StreamingSummary_JP` / `_EN` は単一の長文で、グローバル標準の `Summary_JP`/`Summary_EN`・`ConversationPattern.*_JP`/`_EN` と同じ並列形のため現状維持（`hashTag_JP` だけ / `hashTag_EN` だけを持つのもこの標準どおり）。`ListenerNickname` は単一の対訳ペアなので bilingual wrapper のまま残し、`_enrichment.bilingualWrapperFields` 駆動の JP/EN 2 列表示を引き続き使う。
- **副次効果**: 1 フィールドになったことで親に `hashTag_JP` と `hashTag_EN` を両方宣言できるようになり、言語モードによるラベル欠けが解消した。`value_JP` / `value_EN` が兄弟同士になるため、DeepL 下書き（`draft-translate.mjs`）と突き合わせ（`evaluate-translations.mjs`）の対象にも載る。
- **UI コードは無改修**: 共有フィールドの表示は `formatValueForDisplay()` の既存 `value_JP`/`value_EN` 分岐がそのまま処理する。`lib/section-renders/streamingActivity.js` の言語フィルタ（`_EN` サフィックスのキーを非表示）も、キー名が `_EN` で終わらなくなるため素通りする。
- **影響範囲**: `data/Works_UnibyteLive/DataBases/db_type.json` / `data/Works_UnibyteLive/DataBases/db_Primary.json`（S:2・Z:1 の 2 レコード）/ `tests/pages.characters.ui-output.test.js`（JP / EN 両モードの回帰テストを新規 2 件）/ `tests/bilingual-fields.test.js`（合成フィクスチャのコメントを実データの現行例へ追従）/ `docs/localization-en-rules.md` §4-7 / `docs/schema-meta-processing.md` §3.2。
- **検証**: `npm test` 59 ファイル / 1073 件中 **1070 件成功**（新規 2 件を含む）。残る 3 件は本変更以前から落ちている既存の赤で、`data.field-order.test.js` の 2 件（`db_PrimaryPerformer.json` のキー順未整列。`CHANGELOG` 2026-08-03 に記録済み）と、`pages.characters.ui-output.test.js` の Relation 複合インデックステスト 1 件（`N:ギザン` レコードが `RelationTo_PrimaryPerformer` を持たない。`git show HEAD:` で変更前も同じく落ちることを確認）。`npm run data:order:check` は `db_Primary.json` 0/35（キー順の乱れなし）。

### fix: オブジェクト型インデックス作品の `Relation` 参照が、サブフィールド 1 つだけで照合され別レコードへ誤爆していたのを直した (2026-08-03)

`lib/section-renders/relation.js` の `getIndexIdentifierFromRelation()` は、参照先の識別子を `pickPrimaryIndexSubDef()` が選ぶ**サブフィールド 1 つ**からしか組み立てていなかった。同関数は `#Number` を最優先（30点）で拾うため、ハンカクライブ（`$IndexDef` = `Letter{ Alphabet: #IndexListKey, AlphaGen: #Number|#Null }`）では `Alphabet` が完全に落ちて `Letter.AlphaGen: 2` だけが条件になり、「S の第2世代（S:ナーミィ）」を指したつもりのリンクが「最初に見つかった第2世代（A:エイリ）」へ飛んでいた。リポジトリには複合条件（`__conditions__` + subset match）の経路が既にあり、`getIndexIdentifierFromRecord()`・`lib/section-renders/dblink.js`・相関図の `extractIndexPairs()` は対応済みで、**Relation だけがこの経路に乗り遅れていた**。

- **複合条件へ正規化**: `collectIndexEntries()` + `buildIndexIdentifier()` を `relationApi` 経由で bridge し、Relation エントリに書かれたサブフィールドを**すべて**含む複合条件（`{ keyPath: '__conditions__', value: '{"Alphabet":"S","AlphaGen":"2"}' }`）を組む。以降は既存の `recordMatchesIndexQuery()` / 圧縮ロケータの subset match 経路へそのまま合流する（解決側の改修は不要）。直リンクは `?c=UnibyteLive/Primary/Alphabet:S,AlphaGen:2` の形になる。
- **root 省略の耐性**: オブジェクト型 Index では `context: 'value'` で収集し、`Letter` 配下・エントリ直下のどちらの書き方でも拾う。スカラー Index（ナンバーテールズの `Num`）は `context: 'record'`（`record.Num` フォールバック込み）のままで、単一キー（`?c=NumberTales/Primary/Num:57`）の挙動は変えていない。
- **キー順は typedef 宣言順**: `collectIndexEntries()` は priority 順（`#Number` サブフィールドが先頭）で返すため、直リンク生成前に `index` で並べ直してカテゴリキー先頭（`Alphabet:S,AlphaGen:2`）へ揃えた。レコード側の `getIndexIdentifierFromRecord()` が出す形（`Suit:Major,SuitNum:16`）と一致する。
- **表示用テキストを分離**: 複合条件の `value` は JSON ペイロードなので画面に出せない。識別子へ `text`（`S2` のようにサブフィールド値を宣言順で連結したもの）を持たせ、クロスDB（`RelationTo_*`）のハイドレーション待ちプレースホルダと、参照先を解決できなかったときのフォールバック表示に使う。`hydrateCharacterName()` の `Num` 直接比較フォールバックも、JSON ペイロードのときは走らせない。
- **後方互換**: `relationApi` が Index ヘルパーを提供しない場合（キャッシュ差分で古い `pages/characters.js` が動いている場合）は、従来の単一サブフィールド経路へフォールバックする。
- **影響範囲**: `lib/section-renders/relation.js` / `pages/characters.js`（`relationApi` へ `collectIndexEntries` / `buildIndexIdentifier` を追加。テスト用フック 2 本も追加）/ `tests/section-renders.relation.test.js`（新規）/ `tests/pages.characters.ui-output.test.js`（`Relation` と `RelationTo_PrimaryPerformer` を同時に持つレコードでの回帰テストを追加）。
- **検証**: `npm test` 59 ファイル / 1071 件中 **1069 件成功**。残る 2 件（`tests/data.field-order.test.js`）は本変更と無関係で、クリーンな作業ツリーでも同じく落ちる**ハンカクライブのデータ入力作業に由来する既存の赤**（`db_PrimaryPerformer.json` のキー順が `$DefType` の正準順へ未整列。`npm run data:order:write` で解消できるが、User のデータ入力作業の範囲として据え置いた）。

### test: `unit_JP` / `unit_EN_ordinal` の回帰テストを、実データ依存から合成 typedef へ組み替えた (2026-08-03)

数値フィールドの単位表示（`$display.unit_JP` / `unit_EN` と、英語を序数化する `unit_EN_ordinal`）を検証していた `tests/pages.characters.ui-output.test.js` のテストが、ハンカクライブの `Generation` フィールドを実データから参照していた。同フィールドは `Class` へ統合されて `db_type.json` から削除されたため、テストが赤のまま残っていた。

- **実装は現役**: `unit_JP` / `unit_EN_ordinal` の描画は `pages/characters.js` に残っている一方、リポジトリ内で `$display.unit_JP` を宣言するフィールドは**全作品を通じて 0 件**になった。テストを消すと実装だけが無検証で残るため、合成 typedef（`DebutGen`）と合成 `$DetailLayout.basicFields` を組み立てて回帰検出のみを維持する形へ変更した。実データに `unit_JP` 宣言が復活したら、そのフィールドを使う形へ戻してよい旨をテスト内に注記している。
- **残った追従漏れ（本変更の対象外）**: `data/db_meta.json` の `CreationWorks.#Works_UnibyteLive.$DetailLayout.basicFields` には `Generation` が残っている（`db_type.json` 側には無い）。表示上は無視されるだけだが、統合時の掃除漏れとして記録する。
- **影響範囲**: `tests/pages.characters.ui-output.test.js`。
- **検証**: 同ファイル 42 件すべて成功。

### refactor: 画像ファイル名の識別子をインデックスバッジ（作品コード付き）へ一括統一した (2026-08-02)

相関図ページ（`_work_in_progress/2026-08-02_progress_relations-graph.md` Phase 2-a / 2-c）で **インデックスバッジ**が宣言駆動で実装された（`lib/graph/graph-badge.js` ＋ 各作品 `db_type.json` の `$IndexDef.$badge` ＋ `data/db_meta.json` の `Works_Code`）一方、画像ファイル名の識別子は作品ごとに体系がバラバラ（`cnsp_img57` / `crddsn_imgFLM16` / `cnsp_imgEZ13` / `cnsp_imgCL3G3` / `cnsp_imgDrcNE` / `design_imgSITh`）で、同じ「キャラの短い識別子」が二重管理になっていた。ファイル名側をバッジの `full` 表記（`Works_Code` + `-` + バッジ本体）へ揃えた。

- **改名の規則**: ファイル名を `{prefix}_{kind}{旧識別子}{残り}` と見て、**旧識別子だけ**を `full`（`NTS-57` / `FLI-M0` / `SAR-EZ1` / `DFR-SIL`）へ差し替える。`{残り}`（`-humanoid` / `-1` / `-newyear2023` 等）は触らない。旧識別子は推測せず、**参照元レコードから導ける候補の最長前方一致**で検出した（未検出 0 件）。
- **対象**: 識別子を含む命名すべて。`img` 296 / `corefolder` 186 / `numberMark` 94 / `catalog` 11 / `tailsUnit` 11 / `costumeItem` 6 / `halo` 6 / `weakening` 5 / `emblem` 5 ほか、計 **640 ファイルを `git mv`**。イベント年月ベースの命名（`sphericateDay202305` / `birthday2025` / `autumnMoon2024` / `destinyFoxRec-2021` 等 37 件）は識別子を持たないので対象外だが、`art_sphericateDay202309-img9` のように**中に識別子を持つもの**は差し替えた。
- **共有ファイルは連名**: 複数レコードから参照される画像は、既存の連名表記（`art_img34,43-parody`）に倣ってカンマ区切りで全バッジを並べる（`art_imgNTS-34,NTS-43-parody`）。15 件。`_DBCrossLinkPath` 経由の参照は「借用であって所有ではない」ため帰属先から除外する。
- **末尾の単一大文字（`A` / `-B`）**: 「同番号の別レコードを区別する記号」として使われている場合はバッジが区別を担うので落とし、落とすと衝突する場合は残す。これにより `cnsp_img67-A`（`Num:"67-old"` = `67B`）/ `cnsp_img67-B`（`Num:67` = `67A`）の **A/B 逆転**がバッジ側を正として解消された。同一レコードの別カット（`cnsp_img14-A` / `-B`）は残す。
- **`Unit_Badge`（DestinyFoxRecords）を新設**: `Unit` の生値に `-(normal)` / `-(tangent)` / `-(quaternion)` があり、そのままではファイル名に使えなかった。`$badge: { keys: ["Unit_Badge"] }` としてレコード側の短縮コード（`SIT` / `SIL` / `SITH` / `RVN` 等）を正にした。
- **`Beast_Badge`（ShouArRiders）は辞書参照**: `dict_Beast.json` に `Beast_Badge` 列（`EZ1`〜`EZ13` の全 15 値。戌年が Raccoon / Fox / Dog の 3 行に分かれるため衝突回避の `EZ11A`(Fox) / `EZ11B`(Raccoon) を含む）を持ち、`$badge` を `{ "keys": [{ "key": "Beast", "codeFrom": "Beast_Badge" }] }` として**レコードへ複製せず辞書行から解決**する。`$dictRef` と同じ「値は辞書で一元管理する」方針。
- **JSON 参照の張り替え**: **733 箇所 / 12 ファイル**。`Images` だけでなく **`AppearanceDetail[].img_PNGName`** と **`TailsUnit[].TailsUnit_PNGName`** にも画像参照がある。`JSON.parse` → `stringify` で書き戻すとファイル全体が再整形されるため、値の境界（`"` の直前／`/` の直後）を lookbehind・lookahead で固定した**テキスト置換**で行った（行数の増減ゼロ＝整形は不変）。
- **既存のリンク切れ 2 件を解消**: DFR セコンドの `design_imgSITec`（実体は参照なしで放置されていた `design_imgSIT.png`）と、DFR メトレの `cnsp_imgSIL`（実体は `cnsp_imgPhysU-m.png`）。作業後、`data/**` の画像参照は**リンク切れ 0 件**。
- **バッジからファイル名は生成しない**: `lib/graph/graph-badge.js` は表示専用のまま。ファイル名には別カットを表す接尾辞や連名が付き、バッジだけからは復元できないため、画像パス解決は従来どおり DB へ手書きされた実名を使う（`lib/data-common.js` の `resolveImagePath()` は無改修）。ヘッダ JSDoc にこの理由を明記した。
- **影響範囲**: `data/Works_*/Images/**`（640 ファイルの改名）/ `data/Works_*/DataBases/db_*.json`（12 ファイル）/ `data/Works_ShouArRiders/DataBases/db_type.json`・`Dictionaries/dict_Beast.json` / `lib/graph/graph-badge.js` / `tests/{data.shape,extract-palette,patch-colorpalette,pages.characters.ui-output}.test.js`（旧ファイル名の追従 13 件）。
- **検証**: `npm test` **904 / 906 成功**。残る 2 件は `data/Works_UnibyteLive/DataBases/db_temp.json`（`.gitignore` の `*_temp.json` 対象で Git 管理外の作業ファイル。2 レコードとも `{Alphabet:"A", AlphaGen:1}` でバッジが重複）由来の**既存の赤**で、本作業とは無関係。当該ファイルを一時退避すると 53 ファイル / 904 件が全件成功することを実測して切り分けた。`npm run data:order:check` は 0/1310 レコード整列（差分なし）。

### perf: `DataFetcher` にリクエストスコープのメモ化を入れ、`bootstrap` のリクエストを 2105 → 252 へ削減した (2026-08-02)

`/pages/v1/bootstrap`（既定 `includeRecords=1&enrich=1`）は全作品 × 全公開DB を総なめするため、`readWorkMeta()` が `readDbMetaEntry()` / `readDB()` / enrich の各所から繰り返し呼ばれ、同一のメタファイルを何度も取り直していた（実測: `Works_FLInvestigator78/DataBases/db_meta.json` が **39 回**）。キャラシートの初回表示が重くなる直接の原因であり、今後追加する相関図ページ（`_work_in_progress/2026-08-02_progress_relations-graph.md`）も同じ経路を通るため、先に解消した。

- **`lib/sw-common.js` の `DataFetcher`**: `beginRequestScope()` / `endRequestScope()` を追加。スコープ有効中は同一パスのフェッチを 1 回へ合流させる。解決値ではなく **Promise 自体**をキャッシュするため、逐次呼び出しと並行呼び出しの双方が合流する。ネストと並行リクエストに備えて**参照カウント**で管理し、0 へ戻った時点でキャッシュごと破棄する（TTL を持たないため、リクエストをまたいだ鮮度の後退は起きない）。
- **メモ化の対象を限定**: `_isMemoizableJsonPath()` により、末尾が `db_meta.json` / `db_type.json` のパスと `/Dictionaries/` 配下のみを対象とし、**レコード本体（`db_*.json` / `ref_*.json` / `trans_*.json`）は決してメモ化しない**。`CommonsProcessor.applyCommonsToRecords()` はレコードを in-place で書き換える（`rec[k] = v`）ため、レコード配列を共有すると 2 番目以降の利用者が `_Commons` 適用済みの配列を受け取り、別 DB 文脈の値が混ざる。`fileExists()`（HEAD）は真偽値しか返さないため常にメモ化対象。
- **失敗の扱い**: 404 等の失敗も同一スコープ内では再試行しない。`readRefMeta()` / `readLocMeta()` のように「無ければ空を返す」分岐が多く、同一リクエスト内で再取得しても結果が変わらないため。保存時に握り潰し用の `catch` を派生させ、unhandled rejection を防いでいる（元の Promise は reject のまま返るので呼び出し側の `try/catch` は従来どおり動作する）。
- **`lib/sw-common.js` の `ServiceWorkerBase`**: `handleApiRequestInScope()` を追加し、`fetch` イベントからの呼び出しをこれに差し替えた。スコープの開閉点をここ 1 箇所に集約したため、各エンドポイントハンドラ側の改修は不要。`try/finally` で例外時も必ず閉じる。
- **実測効果**: リクエスト **2105 → 252（88.0% 減）**、転送 25.46 → 20.14 MiB。取得できるレコード件数は 589 で前後一致。
- **残課題（本変更の対象外）**: 残る 252 リクエストの多くはレコード本体の再読み込みで、`_DBLink` 解決に使う `resolveCache` が `handleBootstrapEndpoint()` の **DB ごとのループ内で作り直されている**ことに由来する。別途の最適化対象として記録した。
- **影響範囲**: `lib/sw-common.js`（`DataFetcher` / `ServiceWorkerBase`）/ `tests/sw.datafetcher-memo.test.js`（新規）/ `docs/api-sw-spec.md` §2.1（新設）。`pages/sw.js` / `api/sw.js` / `svc/sw.js` は無改修（`importScripts` の構成に変更なし）。
- **検証**: `npm test` 47 ファイル / 643 件すべて成功（新規 12 件）。`npm run data:order:check` は 0/1310 レコード整列（差分なし）。ローカル HTTP サーバーでの目視確認は未実施。

### docs: 複数ローカル環境の作業分担を `README.LOCAL.md` の `## 作業分担` 節で共有する運用ルールを追加した (2026-08-02)

`main` / `sub1` / `sub2` / `sub3` の 4 ローカル環境を並行運用する際、「どの環境が今どの作業を担当しているか」を各エージェント（Claude Code / Claude Desktop・Cowork / GitHub Copilot / Codex ほか）が把握できる場所が無かった。Git 管理外の `README.LOCAL.md` を分担の正とし、その読み方・書式・同期手順を正典側で規定した。

- **`AGENTS.md`「サブローカル並行作業運用（予備作業場）」節**: 環境構成の記述を実態へ更新（サブローカル ×2 → **×3**）。4 環境の呼称を **`main` / `sub1` / `sub2` / `sub3`** と定義し、現在の担当は `README.LOCAL.md` に記載する旨を明記。「特定の作業内容を恒久割り当てしない」原則に対し、`## 作業分担` 節で暫定の担当分けが定義されている場合はそれを優先する例外を追加した。
- **`AGENTS.md`「`README.LOCAL.md`」節にサブ節「ローカル環境の作業分担（`## 作業分担` 節）」を新設**: (1) 着手前に `## 作業分担` / `### この環境の担当` を読む義務（担当外の作業は着手前に User へ確認）、(2) 節の位置は `## 定時議事録` より前、(3) 書式（見出し＋状況＋4 環境の分担表＋運用注記＋`### この環境の担当`）、(4) 分担表は全ローカルで同一に保ち、変更時は 4 環境すべてを同じ更新日で書き換える同期ルール、(5) 分担の作成・変更は User の指示があったときのみ、(6) 節が無い／古い場合は「担当未定」として User に確認、(7) 代行時は双方の `### この環境の担当` に引継ぎを明記、(8) 自動議事録タスク `local-readme-minutes` は `## 作業分担` 節を書き換えない、(9) `_work_in_progress/` ・`## 定時議事録` との役割分担、を規定した。
- **背景**: `README.LOCAL.md` は `.gitignore` 対象で commit / pull による自動配布が効かない。そのため「ルール（配布される）」を `AGENTS.md`、「分担内容（配布されない）」を各 `README.LOCAL.md` に置き、変更時は全環境を手動で揃える運用とした。
- **影響範囲**: `AGENTS.md` / 生成物 `.github/copilot-instructions.md`（`npm run agents:build`）。
- **検証**: `npm run agents:check`（生成物は正典と一致）/ `npm test`。

### feat: `Belonging` を `$Def_Faction[]` 構造型へ移行し、辞書行からの参照解決（`$dictRef`）と basicFields 用 wrapper を追加した (2026-07-29)

`Belonging` は `#DictIndex[]`（陣営名の文字列配列）で、辞書 `dict_Faction.json` 側も `Faction` と `Belonging` の 2 列が同じ値を二重管理していた。`FromArea`（`$Def_BaseArea`）と同じ流儀の構造型へ寄せ、辞書行が持つ活動地域（`FactionsBaseArea`）を参照解決して表示・API へ載せられるようにした。

- **`$Def_Faction` を新設（`data/db_meta.json` の `General.$VarsDef`）**: 子要素は `Faction`（`#DictIndex` / `$dict: "Faction"` / `$display.role: "factionCode"`）と `FactionsBaseArea`（`$Def_BaseArea`）。`data/db_type.json` の `Belonging.$type` を `$Def_Faction[]` へ変更した。定義名を `$Def_Belonging` ではなく `$Def_Faction` にしたのは、所属以外のフィールドでも陣営辞書を引く構造として再利用するため。
- **`$dictRef` 宣言の新設**: `$dictRef: { from: "<兄弟の子要素>", field: "<辞書行のキー>" }` で「その子要素は辞書行から参照解決する」ことを宣言する。レコードには持たせず辞書側で一元管理でき、レコードが実値を持つ場合はそちらを優先する（`_DBLink` の穴埋めと同じ方針）。
- **`$shorthand` / `$display.arrayLayout` の新設**: `$shorthand: "Faction"` は旧形式の生文字列（`["百花繚乱研究所"]`）を `{ Faction: ... }` として解釈する後方互換宣言。`arrayLayout`（既定 `multiline`）は配列値の連結方法（1 要素 1 行 / カンマ）を schema 側で決める。
- **辞書の列統合**: `data/Dictionaries/dict_Faction.json` の `Belonging` / `Belonging_JP` / `Belonging_EN` を削除し `Faction` 系へ一本化（31 行）。あわせて活動地域の列名を `BelongingArea` → `FactionsBaseArea` へ改名した。
- **データ移行**: 全作品のレコードと `_Commons` / `_Secondaries[]._Commons` の `Belonging` を `[{ "Faction": "…" }]` 形式へ一括変換（16 ファイル / 83 箇所）。空配列と `{ hideText }` は対象外。整形を壊さないようテキスト置換で行い、prettier で整形した。
- **basicFields 用 UI レンダラーを追加**: `lib/basic-renders/faction.js`（`factionSummary`）が「所属先（活動地域／地域補足）」の 1 行へ整形する。`lib/basic-renders/baseArea.js`（`baseAreaSummary`）は `FromArea` 等の `$Def_BaseArea` を「地域（補足）」へ整形し、`pages/characters.js` にあった `$Def_BaseArea` のハードコード分岐を置き換えた（旧分岐は補足を `about_JP` から読んでいたが、typedef どおり `BaseAreaAbout_JP/_EN` を読む）。共通整形は `lib/basic-renders/def-object-common.js` に集約し、新しい `$Def_*` wrapper は薄い登録ファイルだけで足せる。
- **辞書行の解決 API**: `lib/basic-renders/type-common.js` に `resolveDictRow()`（ラベルではなく辞書行そのものを返す）と `collectVarsDefRoots()` を追加。scopeField 照合（`{ Belonging: "白の六芒星" }` 等）は、レコード側が構造化値でも一致するよう object 配下のスカラーまで展開して比較する。
- **enrich 出力**: `EnrichmentProcessor.buildDictRefResolutions()` を追加し、`$dictRef` の解決結果を `_enrichment.dictRefs` へ載せる（レコード本体の形は変えない）。`TypeDefUtils.looksSearchableType()` に `$Def_Faction` を追加して検索対象を維持した。SW（`pages/api/svc`）の `importScripts` へ `basic-renders` の 4 ファイルを追加している。
- **影響範囲**: `data/db_meta.json` / `data/db_type.json` / `data/Dictionaries/dict_Faction.json` / 各作品の `db_*.json`・`db_meta.json`（16 ファイル）/ `lib/basic-renders/{type-common,def-object-common,faction,baseArea}.js` / `lib/data-common.js` / `pages/characters.js` / `pages/sw.js`・`api/sw.js`・`svc/sw.js` / `tools/build-roleplay-prompts.mjs` / `docs/{schema-meta-processing,wrapper-summary-registry,api-sw-spec}.md`。
- **検証**: `npm test` 44 ファイル / **623 件**すべて成功（新規 30 件）。`npm run data:order:check` は 0/1287 レコード整列（差分なし）、`npm run roleplay:check` は `changed=0`（生成物への影響なし）。

### fix: ロールプレイプロンプト生成物の `[object Object]` / 句点二重化 / 文断裂を解消した (2026-07-25)

配布用のロールプレイプロンプト **66 件中 10 件**に `[object Object]` が出力されていた。`Height_cm` / `Weight_kg` / `ConceptAge` は「素の数値」だけでなく `{ value, about_JP, about_EN }` 形式やその配列を取りうるが、テンプレから素で参照していたため `String(obj)` がそのまま文字列化されていた。あわせて、2026-07-24 のログで「User 判断待ち」として据え置かれていた体裁くずれ 2 件も解消した。

- **`unwrapValueLike()` を新設（`tools/roleplay/render.mjs`）**: `{ value, about }` 形式を表示用プリミティブへ解きほぐす共通実装。解決規則は **`hideText` は出力しない → `value` があればそれ（`0` も有効値）→ 無ければ `about`（改行は 1 行へ畳む）→ どちらも無ければ未定義**。`expandInterpolations()` の文字列化経路へ組み込み、全プレースホルダに効く防波堤とした。
- **旧アンラップの取りこぼしを修正**: `build-roleplay-prompts.mjs` の `unwrapValue` は `'value' in v` を条件にしていたため、**`{ about_JP: '不詳' }` のように `value` を持たない値を素通し**していた（`@Age` が `[object Object]` になっていた直接原因）。共通実装へ寄せて解消。
- **単位付き合成変数 `@HeightText` / `@WeightText` / `@AgeText` を追加**: 単位（cm / kg / 歳）をテンプレ固定にすると、補足だけを持つ値が「不詳歳」という壊れた文になる。単位の付け外しを `formatMeasure()` が受け持ち、テンプレは変数を差し込むだけにした。複数要素は `・` 連結（例: 本体 42kg ＋ 安全装置 4kg → `42kg・4kg`）、補足だけの値は単位を付けない（`不詳` / `可変(球体化姿時は…)`）。
- **句点の二重化を解消**: `commas` フィルタが各行末の「。」を残していたため、テンプレ側の `{{Character_JP | commas}}。` と重なり `…接しやすい。。` になっていた。フィルタ側で末尾句点を落とす（`！？` 等の終止記号は文意に関わるため残す）。
- **`Weakness_JP` 欠落時の文断裂を解消**: `- …である一方、` で文が終わっていた。テンプレの接続語を `{{#Weakness_JP}}` の内側へ移し、`{{^Weakness_JP}}が長所です。{{/Weakness_JP}}` で言い切る形にした（3 作品のテンプレ共通）。
- **影響範囲**: `tools/roleplay/render.mjs` / `tools/build-roleplay-prompts.mjs` / テンプレ 3 本（NumberTales / FLInvestigator78 / DestinyFoxRecords）/ 生成物 11 ファイル / `tests/roleplay-render.test.js`・`tests/data.roleplay-prompts.test.js`。
- **検証**: 再生成は `changed=11 unchanged=46`（想定どおり該当ファイルのみ）→ 再実行で `changed=0`（冪等）。生成物全 66 件で `[object Object]` / `。。` / 接続語での行末をいずれも **0 件**に。`npm test` 42 ファイル / **597 件**すべて成功（新規 15 件）。

### feat: top-level schema の順序合流を canonical 化し、Cloudflare Worker の `/api/v1/works` に公式リンク配列を明示追加 (2026-07-25)

`pages/characters.js` の `extractTopLevelSchemaFields()` が work-first の独自順序でトップレベル schema を組み立てていたため、`lib/data-common.js` の `TypeDefUtils.mergeDefTypes()` と UI/SW の並びがずれていた。`mergeDefTypes(global, work, { detailLayout })` を優先し、`$slotOrder` / `$slotAnchor` を含む共通の順序規則へ寄せた。

- **UI / SW の順序正を統一**: `extractTopLevelSchemaFields()` を canonical な `mergeDefTypes(globalTypeDef, workTypeDef, { detailLayout })` 経路へ寄せ、work-only / global-only / slot / anchor の扱いを `lib/data-common.js` と一致させた。`detailLayout` も呼び出し側から渡すようにして、`$slotOrder` / `$slotAnchor` が detail 表示と同じ前提で解決される。
- **Cloudflare Worker `/api/v1/works` の応答を追従**: `pkg/cloudflare/worker.js` の `works` 返却に `Works_OfficialLinks[]` を追加し、`lib/sw-common.js` / `pages` 側と同じカタログ項目へ揃えた。既存データに無い作品は `[]` フォールバック。
- **仕様書更新**: `docs/api-sw-spec.md` の `/api/v1/works` 説明へ `Works_OfficialLinks[]` を追記。
- **検証メモ**: 変更後はキャラシートの詳細画面で basicFields / subFields の順序確認を実ブラウザで行い、Worker 側はテスト基盤が無いためコード差分とドキュメント整合で追従確認する。

### feat: キャラシートの画像表示順を typedef(`$DefType`) の `Images.$type` 宣言順へ統一し、データのキー順も整列した (2026-07-25)

キャラシートの画像ギャラリーが、画像フィールドを **category ベースの固定 `priority`**（`concept`=1 / `design`=2 / `arts`=3 …）で並べていたため、typedef の宣言順を反映していなかった。例えば ShouArRiders で `Images.$type` の先頭に足した `newYear_PNGPath`（年賀絵）が `other`(priority 6) 扱いになり、卯刻ハネゝカで `designAlt` より後ろへ回っていた。表示順の正はローカル typedef の宣言順であるべき、という User 方針に合わせた。

- **`order`（宣言順インデックス）の導入**: `extractImageFields()` が各画像フィールド spec に、typedef を traverse した push 順 = `Images.$type` 宣言順の `order` を付与する。`priority` はカテゴリ分類・サムネ代表選択のために従来どおり残置する。
- **ギャラリー表示順を `order` 基準へ**: `extractImageFields()` 末尾の基本ソートと `buildImageGallery()` のソートを、`priority` 比較から `order` 比較（未宣言は末尾）へ変更。これで詳細ページの画像は `newYear → concept → designAlt → arts` のように typedef 順で並ぶ。field 名のハードコードは足していない（作品別 typedef の `Images.$type` を更新すれば追従する）。
- **サムネ代表選択も `order` 基準へ**: `resolveImageFromFields()`（一覧カード等の代表画像を 1 枚選ぶ経路）も `priority` 順から `order` 順へ統一。値を持つ最初のフィールド＝ typedef 先頭を代表画像にする（ShouArRiders なら `newYear` が一覧サムネになる）。詳細ギャラリーと代表サムネの並び基準がこれで一致する。
- **データのキー順も整列**: 全作品の各レコードの `Images` 子キー順を、作品別 typedef の `mergeDefTypes` 正準順へ整列（`DestinyFoxRecords/db_Primary`・`db_Proxy`、`NumberTales/db_Primary` の計 3 ファイル 8 レコード）。`normalize-field-order.mjs` と同じ書式非破壊手法（テキスト片の入れ替えのみ・値は非再生成）で実施。他作品は既に正順だった。
- **既知メモ**: `NumberTales/db_Secondary.json` に typedef 未宣言の子キー `conceptAlt_PNGPath`（typedef 側は `conceptAlt_PNGName`）が残存。綴り揺れの可能性があり、宣言追加/修正は創作判断のため User に委ねる（今回は非改変）。
- **影響範囲**: `pages/characters.js`（`extractImageFields` に `order` 付与・2 箇所のギャラリーソートを `order` 基準へ）/ `pages/characters.html`（`asset-version` を `2026.07.25.1` へ）/ `data/Works_DestinyFoxRecords/DataBases/db_Primary.json`・`db_Proxy.json` / `data/Works_NumberTales/DataBases/db_Primary.json`。
- **検証**: `npm test` 42 ファイル / 582 件すべて成功。詳細ページの表示順はローカル HTTP サーバーでの目視確認を推奨。

### fix: ロールプレイプロンプト生成の余分な改行を解消し、複数名を「A」または「B」形式で並べるようにした (2026-07-24)

生成済みプロンプト（24 / 50 / 78 / 87 ほか）に、セクション間の余分な空行・`- )。` という壊れた箇条書き行・省略フィールドの跡の空行が混入していた。原因は 1 つではなく 3 つで、いずれも `tools/roleplay/` 側の取りこぼしだった。あわせて複数名エイリアスの表記を User 要望どおり `「87(ヤシナ)」または「87(ハナ)」` へ改めた。

- **改行コード（CRLF）非対応の解消**: `.gitattributes` の `* text=auto` ＋ `core.autocrlf=true` により、Windows のワークツリーでは `.md` が CRLF でチェックアウトされる。`finalizeText()` の畳み込み（`\n{3,}` → `\n\n` 等）は LF 前提の正規表現のため CRLF テンプレ／既存ファイルでは一致せず、**空行が畳まれないまま出力**されていた。`normalizeEol()` を新設し、`renderTemplate()` / `finalizeText()` / `splitSections()` / `normalizeBlock()` の入口で LF へ正規化する。
- **副次的な効果（差分検知の正常化）**: 既存（CRLF）と生成物（LF）の比較が改行コード差だけで全セクション `updated` になっていた。正規化により差分は実質的な変更のみになり（`plan` で 5 件全節 updated → 10 件の必要な節のみ）、`--check` が改行コードだけで落ちることもなくなった。変更判定も LF へ揃えてから行うため、CRLF に戻ったワークツリーでも `unchanged` になる。
- **括弧内の句点で文が割れる問題**: `sentences` フィルタが `split('。')` だったため、`(姉の『78(ナナハ)』を慕い、…と明るく返す。)` のような括弧内で完結する補足文が、**閉じ括弧だけ次の文へ落ちて `- )。` という行**になっていた。括弧の深度を数える `splitSentences()` を新設し、括弧内の句点・「。）」では切らない。閉じ括弧そのものは文末とみなさない（`（補足）続き。` を割らないため）。既に句点・閉じ括弧で閉じている文へ「。」を重ねない。
- **複数名エイリアスの表記**: `87(ヤシナ) または 87(ハナ)` → **`「87(ヤシナ)」または「87(ハナ)」`**。フィルタ `orquote` / `altquote` を追加し、外側の `「` `」` はテンプレが持つ約束のまま、名の**間**だけを `」または「` で繋ぐ（単一名なら素通しで従来と同一出力）。`@DisplayName` / `@FormalName` / `@FormalNameCompact` と NumberTales テンプレの `CodeName_JP` を切り替え。読み（`@FormalNameReading`）は鉤括弧で括られないため `orjoin` のまま。
- **生成物の再生成**: 複数名 6 件（NumberTales 35 / 61 / 85 / 87 / 3x11、DestinyFoxRecords Proxy 3）は見出し文字列が変わりマージのアンカーが外れるため、手書き独自見出しが無いことを確認のうえ `--force` で再生成。残りは通常の `--write`。再実行で `changed=0`（冪等）を確認。
- **影響範囲**: `tools/roleplay/render.mjs` / `tools/roleplay/sections.mjs` / `tools/build-roleplay-prompts.mjs` / `data/Works_NumberTales/RoleplayPrompts/roleplay-prompt.tpl.md` / 生成物 10 ファイル / `tests/roleplay-render.test.js`・`tests/roleplay-sections.test.js`（CRLF・括弧分割・鉤括弧連結のテストを追加）/ `docs/roleplay-prompt-generation.md`。
- **検証**: `npm test` 42 ファイル / 582 件すべて成功。

### feat: 誕生日カレンダーで `_DBLinkRef` 参照解決による「同一人物」集約に対応した (2026-07-22)

`tools/build-calendar-ics.mjs`（ICS 生成 + Google カレンダー同期の共通源 `collectEvents`）は従来 `_DBLink` / `_Jump` / `$enrich` を一切解決しておらず、参照でしか誕生日が決まらないキャラ（フェニクス＝恐山ユート、六花ルノ、零零×3作品、桜花信/孝、錦野 舞/歌嫁 のアルカナ名義 ほか）がカレンダーに反映されていなかった。ライブアーティファクト `birthday-anniversary-calendar` も、同一人物が複数レコード（作品跨ぎ）にまたがる場合に別人物として重複表示され得た。

- **同一人物の定義 = `$enrich:true` の `*_DBLink`**: `AnotherRegions_DBLink` / `ThisArcanaHolder_DBLink` / `SameModels_DBLink`（typedef の `$enrich` を走査して判定。フォールバック集合も内蔵）。これらで推移的に結ばれたレコードを Union-Find で 1 グループ化し、**同日・同内容の誕生日/記念日を 1 件へ集約**、代表以外の名前を「別名義」として併記する。
- **`$enrich:false` は別人物**: `AnotherVersions_DBLink` / `SameMPSeries_DBLink` / `ThisPerformer_DBLink`（例: VTuber↔中の人 PrimaryPerformer）はマージせず、参照先キャラ本人の誕生日として別枠で扱う（参照先は元々独立に走査・出力されるため自然に別枠）。
- **参照解決 `resolveDayField()`**: `BirthDay`/`AnivDay` を literal・`_Jump`（`hashTag`/`_Search`/`_DBLink`）・`$enrich:true` 継承（自前が空のときのみ穴埋め、`docs/api-sw-spec.md §8` 準拠）に対応。循環は seen セットで防止。非公開DB・`isPrivate` は従来どおり除外し、グルーピングにも参加させない。
- **ICS へのメタ付与**: 各 VEVENT に `X-PERSON-GROUP`（安定 id = メンバーkeyソート集合の sha1 先頭12桁）と `X-PERSON-ALIASES`（全角 `／` 区切り）を追加。DESCRIPTION にも「同一人物の別名義: …」行を追加（`記念日:` 行は aniv かつ `誕生日` 以外のときのみ）。
- **決定性・不変条件維持**: Union-Find は辞書順で親を固定、集約後も UID 一意・出力決定的。`tests/calendar.ics.test.js` / `tests/calendar.gcal-sync.test.js` の前提（VEVENT 数一致・COLOR・`Source:`/`Name:` 不使用・2/29 ルール等）を維持（Node で不変条件を実測確認、正式な `npm test` は Windows 側で要実行）。
- **アーティファクト**: `parseIcs` を現行 DESCRIPTION 形式（作品/DB/英名/出典）へ整合させつつ `X-PERSON-*` を取得（従来の `Name:`/`Source:` 前提で work/db が空になる潜在バグも解消）。読込後に `mergeSamePerson()`（pgid 基準・冪等）で集約し、詳細パネルに別名義を表示。埋め込み SNAPSHOT を新生成器出力（236件・同一人物集約済み）から再生成。
- **影響範囲**: `tools/build-calendar-ics.mjs` / `calendar/100beautieslab-creations.ics`（再生成）/ ライブアーティファクト `birthday-anniversary-calendar`。イベント総数 237→236（同一人物の重複1件が集約）。
- **既知の運用メモ**: アーティファクトのライブ主データ源である Drive ミラー（`100beautieslab-creations-events.json`）は外部データのため、別名義を反映するには同 JSON の再生成・再アップロードが必要（本変更で生成器から出力可能）。

### refactor: エージェント指示書を `AGENTS.md` 単一正典（SSOT）へ再編し、Codex を本採用した (2026-07-22)

技術・運用ルールの実体が `CLAUDE.md`（512行）と `.github/copilot-instructions.md`（936行）に **2 つ**あり、「仕様が固まったら両方へ反映する」運用＝設計としての二重管理になっていた。実際に両者は乖離しており、Copilot 側だけが「日本語注釈・コメント標準化ガイド」を、Claude 側だけが「ブランチ運用方針」「サブローカル並行作業運用」「禁止事項（まとめ）」を持つ状態だった。加えて OpenAI Codex は `AGENTS.md`（ロールプレイ 115 行のみ）しか読まないため、**スキーマ駆動方針・ブランチ運用・禁止事項が一切渡らない**状態だった。

- **`AGENTS.md` を唯一の正典（SSOT）化**: ロールプレイ仕様に加えて技術・運用ルールの全文を統合。両ファイルの内容を突き合わせ、**どちらか一方にしか無かった節をすべて収録**した（日本語注釈標準化ガイド / ブランチ運用 / サブローカル運用 / `README.LOCAL.md` / 会話パターン制約 / 大規模更新時の確認事項 / 主要ドキュメント参照先 / 禁止事項まとめ ほか）。
- **`CLAUDE.md` を薄い入口へ**: `@AGENTS.md` で正典を取り込み、`@` 非展開環境向けの声カードと **Claude 固有の実行環境メモ**（Cowork サンドボックス / PowerShell の `npm.cmd` フォールバック / `PostToolUse` Prettier フック）だけを残した。
- **`.github/copilot-instructions.md` を生成物へ**: `tools/build-agent-instructions.mjs` が `tools/agent-instructions/copilot-header.md`（Copilot 固有ヘッダー）＋ `AGENTS.md` 本文を連結して生成する。**正典本文は 1 バイトも変換しない**（ツール名の機械置換は情報を失い差分レビューを難しくするため、読み替えはヘッダーで宣言する方式）。
- **Codex 入口の整備**: ルート `AGENTS.md` は Codex が直読みするため追加設定は不要。`data/` 配下のパススコープ入口が Claude（`data/CLAUDE.md`）と Copilot（`localization-en.instructions.md`）にしか無かったため、**`data/AGENTS.md` を新設**して 3 エージェントの対称性を回復した。
- **スキルの正典を `.agents/skills/` に一本化**: `.agents/skills/` はエージェント共通のスキル置き場（Claude Code も読み込む）。`.claude/skills/` は同ツールによる逐語ミラー（生成物）とし、文言はツール中立（「エージェント自身が」）へ統一した。
- **ズレ検出**: `npm run agents:plan`（dry-run） / `agents:build`（生成） / `agents:check`（差分があれば exit 1）を追加。`tests/agent-instructions.sync.test.js` が再生成結果とコミット済み生成物の一致を検証するため、**ビルド忘れはテストで落ちる**。ドリフトを注入して exit 1 になることも実地確認済み。
- **設計上の安全策**: 既定は dry-run（`--write` を明示するまで書かない）／ミラー先の余剰ファイルは既定で削除せず報告のみ（`--prune` で明示）／`.gitattributes` の `text=auto` に備え比較時は CRLF を LF へ正規化（Windows チェックアウトでの誤検知防止）。
- **意図的に落としたもの**: 旧 `copilot-instructions.md` 末尾の「まとめ」節（上記内容の再掲）と、実態と合わなくなっていた「コードフォーマット: 手動整形（将来的に Prettier 導入予定）」の記述。
- **影響範囲**: `AGENTS.md`（正典化）/ `CLAUDE.md`（薄い入口へ）/ `.github/copilot-instructions.md`（生成物）/ `data/AGENTS.md`（新規）/ `data/CLAUDE.md`（対称入口の明記）/ `.github/instructions/localization-en.instructions.md`（同上）/ `.agents/skills/localize-en-draft/SKILL.md`（正典化・文言中立化）/ `.claude/skills/localize-en-draft/SKILL.md`（生成物）/ `tools/build-agent-instructions.mjs`・`tools/agent-instructions/copilot-header.md`（新規）/ `tests/agent-instructions.sync.test.js`（新規）/ `package.json`。
- **検証**: `npm test` 42 ファイル / 569 件すべて成功（新規 5 件を含む）。旧 2 ファイルの太字ルールラベル計 499 件を新正典へ突き合わせ、未収録が表記ゆれと意図的削除のみであることを確認。

### fix: 複合インデックス（オブジェクト型 `$IndexDef`）を圧縮ロケータで表現できるようにした (2026-07-21)

複数フィールドを持つオブジェクト型 Index の直リンクが壊れていた。User 報告の 2 件はどちらも「圧縮ロケータが複合インデックスを表現できない」ことが原因で、同じ根に行き着く。

- **症状①（`?c=FLInvestigator78/Primary/Card.SuitNum:16`）**: URL から `Suit` が落ちる。`getIndexIdentifierFromRecord()` が「単一キーで一意に引けたら打ち切り」の作りで、Primary は現状 Major しか公開していないため `SuitNum:16` がたまたま一意になっていた。小アルカナ（`db_UnprocessedDealer`・55件）では `SuitNum:1〜14` が 4 スートぶん重複しており、スート抜きでは原理的に特定できない。
- **症状②（`?work=UnibyteLive&db=Primary&idx={...}&idxKey=__conditions__`）**: `c=` が使われない。`Letter` は `Alphabet` + `AlphaGen` の 2 要素で単独では絶対に一意にならず、必ず複合条件（`__conditions__`）へフォールバックする。`buildViewerQueryString()` は複合条件を「圧縮ロケータで表現できない」として旧形式へ逃がしていたため、**UnibyteLive の 44 レコード全部**が旧形式のままだった（他作品は 0 件）。
- **URL 文法の拡張**: `IdxToken = <値> | <条件>[,<条件>]*`（条件 = `<キーパス>:<値>`）。複合トークンは `idx`（JSON 条件）+ `idxKey=__conditions__` へ正規化し、既存の subset match 経路へ合流させる（解決ロジックの再実装なし）。`%2C` も `%2F` / `%3A` と同様に復元して可読性を保つ。
- **複合条件では主 Index の root を省略**（User 判断）: `$IndexDef` は 1 レコード 1 オブジェクトを前提とするため root に識別情報が無い。`Card.Suit:Major,Card.SuitNum:16` → **`Suit:Major,SuitNum:16`**。単一キーは従来どおり root 付き（`Card.Num:7` / `Chronos.Lunar:Mutsuki`）。
  - root を落とすのは `$IndexDef` を知っている `getIndexIdentifierFromRecord()` 側だけ。`_DBLink` 由来のペイロードはサブ Index（`LogicAlt` 等）を指し得るため root 付きのまま出力する（機械的に剥がすと `LogicAlt` が `Logic` に化ける）。
- **サブ Index（エイリアス）も root 抜きで参照可能に**（`getIndexRootCandidates()` 新設）: 解決側（`recordMatchesIndexQuery()`）は「完全一致 → 主 Index の root 配下 → サブ Index の root 配下」の順に照合する。単一キー・複合の双方に効くため、`?c=UnauthedLogica/PrimaryMobs/Num:141` が `LogicAlt.Num:141` と同じレコードへ解決する。
  - 同名サブキーが複数 Index にある場合は主 Index を優先。値まで重複する指定（`LogicSeries:74x`）は一意にならないが、生成側は一意性を検証してから出力するためその形の URL は作られない。
  - 生成側は不変（サブ Index は root 付きで出力）。root 省略は読み取り側の許容範囲を広げるだけで、URL の見た目は変わらない。
  - 複合と見なすのは**全パートが `キーパス:値` 形式のとき**だけ。値そのものにカンマを含む単一インデックス（`Name:9,10`）は従来どおり値として扱う。
  - 往復できない条件（値に区切り文字を含む等）のみ、従来の個別キー形式へ退避する。
- **識別子生成のポリシー変更（`getIndexIdentifierFromRecord()`）**: カテゴリキー（`#IndexListKey`。`Card.Suit` / `Letter.Alphabet` / `Chronos.Lunar` 等）を常に含め、一意にならない場合だけ link 候補 → 残りの順にサブフィールドを追加する。カテゴリキーを持たない Index（NumberTales の `Num` 等）は従来動作のまま。
  - 例: `?c=FLInvestigator78/Primary/Suit:Major,SuitNum:16` / `?c=UnibyteLive/Primary/Alphabet:S,AlphaGen:2` / `?c=NumberTales/Primary/Num:57`（不変）。
  - **2026-07-15 の Dealer 短縮化を一部巻き戻す**形になる（`Card.Num:79` → `Card.Suit:Dealer,Card.Num:79`）。単独キーの短さより「分類キーを落とさない」ことを優先する方針を User が選択。
- **併せて修正（曖昧リンクの実害）**: 一覧チップ（`renderList`）と詳細ヒーローの Index グループピルが、主Index でも**単一サブフィールドの keyPath でリンクを張っていた**。UnibyteLive では `Letter.AlphaGen:2` となり、踏むと別キャラへ飛ぶ状態だったため、主Index のリンクはレコード識別子を使うようにした（エイリアス Index は従来どおり）。
- **後方互換**: 旧パラメータ（`work` / `db` / `idx` / `idxKey` / `num`）、旧 `__conditions__` URL、カテゴリキーを含まない旧 URL（`Card.SuitNum:16`）はいずれも**読み取り互換**を維持し、開いた時点で新形式へ書き換わる。
- **影響範囲**: `pages/characters.js`（URL 文法 / 識別子生成 / チップ・ピルのリンク先 / テストフック追加）/ `pages/characters.html`（`asset-version` → `2026.07.21.1`）/ `tests/pages.characters.url-params.test.js`（複合インデックスの生成・解釈・往復・後方互換へ再構成）/ `tests/pages.characters.ui-output.test.js`（ピル href の期待値）/ `docs/viewer-guide.md` / `CLAUDE.md` / `.github/copilot-instructions.md`。
- 確認: 実データ 1,254 レコード（オブジェクト型 Index 5 作品 + NumberTales）で「生成 URL → 解釈 → 一致レコード 1 件」の往復を検証。旧形式へ退避したもの **0 件**。`npm test` — 41 ファイル / 554 件成功、失敗 3 件はいずれも本変更前から失敗していた既存分（`data.field-order` の `db_SelfSecondary.json` 2 件、`ui-output` の二次創作メタ 1 件）。

### feat: ロールプレイプロンプトの見出しアンカー方式マージ更新（フェーズ2）と `.private/` 手書きプロンプトの差分・取り込み（フェーズ3）を追加 (2026-07-18)

同日先行のロールプレイプロンプト自動生成（`tools/build-roleplay-prompts.mjs`）に、既存ファイルのマージ更新と手書き実運用プロンプトの取り込みを追加した。生成物はマーカー無しのクリーンな Markdown のまま、**見出し文字列をアンカー**にセクションを識別する（マーカー方式は User フィードバックで撤去済み）。

- **見出しアンカー方式マージ（`tools/roleplay/sections.mjs` 新規・純関数）**: `splitSections`（前文＋セクション分解・コードフェンス内の `#` は無視）/ `mergeByHeadings`（テンプレ由来見出しは DB 最新で上書き・手書き独自見出しは直前の管理見出しをアンカーに位置保全・独自見出しが無ければ生成物をそのまま返し完全冪等）/ `diffSections`（added/updated/unchanged/removed）。旧 `tools/roleplay/markers.mjs`（マーカー方式の下地）は撤去。
- **build のマージ配線**: 既存ファイルの再生成を「`exists && !force` → 保護スキップ」から**マージ更新**へ差し替え。テンプレ由来節のみ DB 最新へ、手書き独自節は保全。書き込みは一時 → rename でアトミック化し、上書き前の内容を `.cache/roleplay-backups/` へ退避。`--force` は構造非依存の丸ごと再生成（脱出口）。
- **フェーズ3 `--reconcile` / `--adopt`**: `.private/roleplay-prompt-<id>.md`（手書き実運用プロンプト）と DB 生成物を扱う。`--reconcile` はドリフト差分の表示のみ（読み取り専用）、`--adopt` は「DB 由来＝最新化／手書き独自＝保全」した管理版を生成場所へ書き出す（既定 dry-run、`--adopt --write` で実書き込み）。**原本 `.private/` はいずれのモードでも不変**。恒久的に残したい手書きは「テンプレに無い独自見出し」に置く運用。
- **既知の非対称**: テンプレは性格を「概要」へ畳み込むため、手書きが `## 性格` を独立節に持つと adopt 後に概要（畳込）＋性格（保全）で内容が重複しうる（ツールは創作本文を書き換えないため User が手動整理）。
- **影響範囲**: `tools/roleplay/sections.mjs`（新）/ `tools/roleplay/markers.mjs`（削除）/ `tools/build-roleplay-prompts.mjs`（マージ・reconcile・adopt・アトミック書き込みの配線、`--reconcile` 追加）/ `tests/roleplay-sections.test.js`（新）/ `tests/data.roleplay-prompts.test.js`（マージ回帰追加）/ `docs/roleplay-prompt-generation.md`。
- 確認: `npm test` — 41 ファイル / 546 件すべて成功（`develop`）。`--reconcile` / `--adopt` を `NumberTales/Primary/57` で疎通確認（手書き独自4節の位置保全・管理節の DB 最新化・原本 `.private/` 不変）。

### fix: `tools/build-roleplay-prompts.mjs` 先頭のシバンを除去し、vitest 4.1.0 でのテスト suite 読み込み失敗を解消 (2026-07-18)

vitest 4.1.0 はテスト対象モジュールを関数ラップして評価するため、先頭でなくなったシバン `#!/usr/bin/env node` の `#` を V8 が不正トークンと解釈し、同ファイルから `generatePrompt` 等を import する `tests/data.roleplay-prompts.test.js` が suite ごと `SyntaxError` で失敗していた。サブローカル `addon-ai-tag` で先行検出・修正されたが、本ファイルは `develop` が source of truth のコアファイルで逆マージを行わない運用のため、`develop` 側にも同じ 1 行削除を適用する。CLI 起動は npm scripts の `node tools/build-roleplay-prompts.mjs` 経由でシバン非依存、entry guard も `import.meta.url` 判定のため動作は不変。

### feat: 符号化フィールドのデコードを `lib/basic-renders/` へ集約し、ロールプレイプロンプト自動生成ツールを追加 (2026-07-18)

各創作タイトルの `RoleplayPrompts/` に蓄積してきた配布用ロールプレイプロンプトを、JSON DB の `ConversationPattern` を中心としたキャラ設定フィールド＋作品別テンプレートから半自動生成する機能を追加。あわせて、これまでキャラシート UI（`pages/characters.js`）に閉じていた符号化フィールド（呼称 DSL / GenderType・RaceType / TailsUnit）のデコードを `lib/` の純関数へ集約し、UI / Service Worker / pkg / 生成ツールで共用できるようにした。

- **符号化フィールドのデコードを基本ライブラリ化（横断・回帰なし）**:
  - `lib/basic-renders/calling-common.js`（新規）… 呼称 DSL（`\n` > `;` > `/` `,`・`*`こそあど・`[※]`/`[*]` 参照）の純パーサ `parseCalling` ＋ 整形 `formatCallingText`。`彼/彼女` は GenderType 非依存（`/` 並列候補）。
  - `lib/basic-renders/type-common.js`（新規）… `$EnumDef_*` / `#List_*` / `#Dict_*` による enum/辞書ラベル解決（`resolveVarsDefLabel` / `resolveVarsDefLabelPack` / `mergeVarsDefLayers` / `findDictScopeCondition` / `normalizeVarsDefKey`）を `pages/characters.js` から移設。
  - `lib/section-renders/calling.js` は純パーサ結果を DOM 描画するだけに縮小。`pages/characters.js` の 5 関数は `globalThis.TypeResolver` への薄いラッパへ（呼び出し箇所は不変）。
  - **キャラシート UI の呼称系表示も刷新**: 呼称系は `$DetailLayout.basicFields` に載るが standalone の calling section renderer は効かないため、`resolveBasicField` に `calling-common` での展開フックを追加（三人称の生 DSL 表示を解消）。
- **ロールプレイプロンプト自動生成（`tools/build-roleplay-prompts.mjs` 新規）**:
  - `tools/roleplay/render.mjs`（自前の軽量テンプレエンジン）＋ `CreationsDBClient.resolveIndexPathRoles()`（出力パスの宣言的判定＝`$IndexDef` の `$display.index.link` フラグ）＋ 3 作品テンプレ `roleplay-prompt.tpl.md`。
  - `ConversationPattern` 充填済みレコードのみ生成。生成物は**マーカー無しのクリーンな Markdown**（フェーズ2 のマージ更新は見出しアンカー方式）。
  - 複数名（`*Name` の改行区切り）は「または」連結、object 値（`{value,about}`）は value 取り出し、`hideText` マスクは省略、型番はインラインコード表示、口調は「。」文分割＋観点（話題傾向・補足）追加で細分化。
  - **制約**: LLM を呼ばず既存値を機械的に差し込むだけ。**複数キャラの描写が絡む記述は User の手動入力判断**（生成はキャラ単体で確実な情報のみ）。詳細は `docs/roleplay-prompt-generation.md`。
- **npm scripts**: `roleplay:plan` / `:write` / `:check`。
- **影響範囲**: `lib/basic-renders/{calling-common,type-common}.js`（新）/ `lib/section-renders/calling.js` / `lib/{data-common,wrapper-common}.js`（配線）/ `pages/characters.{js,html}` / `pkg/nodejs/index.mjs`（`resolveIndexPathRoles`）/ `tools/{build-roleplay-prompts,roleplay/render,roleplay/markers}.mjs`（新）/ `data/Works_{NumberTales,FLInvestigator78,DestinyFoxRecords}/RoleplayPrompts/roleplay-prompt.tpl.md`（新）/ `tests/{calling-common,type-common,roleplay-render,data.roleplay-prompts}.test.js`（新）/ `package.json` / `docs/roleplay-prompt-generation.md`（新）。
- 確認: `npm test` — 40 ファイル / 534 件すべて成功（`develop`）。既存キャラシート UI テスト（`pages.characters.ui-output`）も回帰なし。開発環境（`http://127.0.0.1:5500/pages/characters.html`）で呼称系・GenderType・TailsUnit の表示回帰なしを目視確認。

### feat: `$slotAnchor` を追加し、`$DetailLayout.basicFields` をキー順の宣言面へ昇格 (2026-07-17)

同日先行の `$slot` マーカー整備では `basicFields` を「どれを basic に出すかの選択」に限定し、並び順は `$DefType` 一本へ寄せていた。しかしグローバル `$DefType` に宣言が無い**作品別 typedef のフィールドには「揃えるべき $DefType 上の位置」が存在しない**ため、`basicFields` に載っていても catch-all（`#WorkRest`）で末尾へ流れていた（7 フィールド）。User の `basicFields` / `subFields` 再整備を受け、`basicFields` を作品固有フィールドの位置宣言としても機能させる。

- **`$slotAnchor`（`lib/data-common.js` `TypeDefUtils.mergeDefTypes()` / `applySlotAnchor()`）**: スロットのメンバーをマーカー位置へ**まとめず**、宣言配列上の**直前の隣人の直後**へ散らす。`basicFields` は `TailsUnit` が `BustSize` の直後・`ForMasterCalling` が `ThirdPersonCalling` の直後…と行き先が点在するため、1 箇所へまとめる `$slotOrder` では表現できない（`$slotOrder` と対の概念）。解決順は **移設済みの同 base 兄弟 > 宣言配列を遡って最初に見つかったキー > マーカー位置（フォールバック）**。ツールがレコード側の未宣言キーへ適用している「直前の宣言済みキーへアンカー」規則を typedef 側へ持ち込んだもの。
- **`$slotMatch` の語彙に `$inLayout` を追加（4 種 → 5 種）**: `$DetailLayout` の宣言配列に載っているかで判定する。宣言配列は base 名（`ChronoholderName`）・実フィールドは `_JP` / `_EN` のため base 名で突き合わせる。`detailLayout` 未指定時は一致させず catch-all へ落とす（後方互換）。JS 側の field 名ハードコードは引き続きゼロ。
- **宣言（`data/db_type.json`）**: マーカー `#WorkBasic`（`$inLayout: "basicFields"` + `$slotAnchor: "basicFields"`）を `#Images` の直後・`FormalName_JP` の直前へ追加（5 マーカー → 6）。この位置はアンカーを解決できないメンバーの落とし先も兼ねるため、`basicFields` の**先頭**に宣言された作品固有フィールドは `Images` の直下へ落ちる（`Works_UnibyteLive` の `Generation`）。`#Index` / `#WorkDBLinkRef` / `#Images` より後に宣言し、述語の先勝ちでそれらを横取りしない。
- **`$DetailLayout` の再整備（`data/db_meta.json`）**: User による `basicFields` / `subFields` の並べ替え（人称呼称群を `basicFields` へ、`Numerospec*` / `Arcanamspec*` / `Beastspec*` / `Chronospec*` / `Logicspec*` を `subFields` 先頭側へ 等）。加えて `Works_PastDivers` の `ChronoholderName` を `basicFields` → `subFields` 先頭へ、`Works_UnibyteLive` の `Generation` を `basicFields` 先頭へ（重複宣言を解消）。
- **`basicFields` / `subFields` 両載せキーの正**: 表示は `subFields` が勝つ（UI の「1項目1箇所の原則」= `pages/characters.js` の `isPromotedSubFieldKey` が基本情報テーブル側の行を抑制）、キー順は `basicFields` が勝つ。現状 `Works_NumberTales` の `TailsUnit` のみ該当し、表示位置とキー順がずれるのは User 判断による意図的な例外（`docs/schema-meta-processing.md` §4.2 に理由ごと明記）。
- **データ整列**: 全 19 DB / 1,283 レコードのうち **259 件**を整列。`npm run data:order:check` → 0/1283。データ 11 ファイルすべてで insertions と deletions が同数（行の入れ替えのみ）。
- **テスト追従**: `tests/pages.characters.ui-output.test.js` の「基本情報テーブルへ `時空象器能力名`（`ChronoholderName`）が出る」期待値は、`subFields` 移動により実仕様と乖離。描画自体は subField セクションで維持されている（描画漏れではない）ことを確認のうえ、和英併記の検証価値を残す形で standalone セクション側へ付け替えた。
- **影響範囲**: `lib/data-common.js` / `data/db_type.json` / `data/db_meta.json` / `data/Works_*/DataBases/db_*.json`（11 DB）/ `tests/{sw.deftype.slot,pages.characters.ui-output}.test.js` / `docs/schema-meta-processing.md` / `CLAUDE.md` / `.github/copilot-instructions.md`。
- 確認: `npm test` — 36 ファイル / 479 件すべて成功（`develop`）。`npm run data:order:check` → 0/1283（冪等）。

### feat: AIHints の付与見送り判定を `$EnumDef_Progress` の `AI_Unready` へスキーマ駆動化 (2026-07-17)

同日の「`AI_Optout` を権利軸へ純化」（下記エントリ）で新設した Progress ゲートは、対象が `notProceeded` 1 語のハードコードだった。これを **`stillTentative` / `nowCreating` / `archived` / 二次創作向けの進捗段階**へ広げるにあたり、JS へ語彙リストを積むのではなく **`$EnumDef_Progress` の各エントリへ判定フラグを宣言**する方式（「スキーマ駆動（最優先）」原則）へ移行した。

- **`AI_Unready`（新規・`$EnumDef_Progress` の各エントリ）**: その進捗段階が AIHints 生成に未成熟かを宣言する。**`AI_Optout` を再利用しない**のが要点 — 後者は `docs/api-sw-spec.md` §5.5 が「AI 学習・LLM 取り込みへの opt-out **表明**」（外部スクレイパー向けシグナル）と定義する**権利軸**であり、`#Progress_Yet`（未着手）に立てると「未着手キャラは権利的に AI 学習拒否」という誤った対外宣言になる（デザインが完成すれば全面的に許可される）。同名で強さも違う（`AI_Optout` は全モード exit 2 / `AI_Unready` は scaffold パス限定の soft skip）ため、名前を分けた。
- **解決（`tools/patch-aihints.mjs` の `loadAiUnreadyProgressValues()`）**: 既存の `loadMergedVarsDef()`（グローバル + 作品ローカル合流）を再利用し、**① `AI_Unready` の明示 → ② 未宣言なら `isForSecondary === true` へフォールバック**の順で解決。ツールに語彙のハードコードは無い。現在の対象は 8 語（`notProceeded` / `stillTentative` / `nowCreating` / `archived` は明示、`founded` / `accepted` / `accepted\nnowRemaking` / `accepted\nremadeReleased` はフォールバック）。`nowCreating`（制作中）は弾くが `nowRecreating`（再制作中）は既存デザインの作り直しのため通す。
- **★ 「どちらの網にもかからない値が黙って許可側へ落ちる」失敗モードをテストで恒久検知**: `#Progress_Archived` は `isForSecondary: null` のためフォールバックに引っかからず、`AI_Unready` の明示が無いと素通りしていた（`db_Secondary` の 31 件が `_Commons` から `archived` を継承しているため実害あり）。`tests/data.shape.test.js` に「全エントリが `AI_Unready` の明示か `isForSecondary: true` のいずれかを満たす」ガードを追加し、新しい進捗段階の追加時に判断を強制する。
- **改名**: `--include-not-proceeded` → `--include-ai-unready` / status `skipped-progress-notproceeded` → `skipped-progress`（対象が 8 語へ広がり旧名が実態を表さなくなったため）。
- **波及調査の結果、コード追従は本ツールのみ**: `pkg/` 3 クライアント（nodejs/python/csharp）は **enum エントリのキーを列挙するコードが 1 つも無く** meta を素通しするだけのため対応不要（三言語パリティの追従もゼロ）。`$EnumDef_*` のエントリ形状を縛る schema も存在しない。UI のラベル解決は全て `entry[<fieldBase>_JP]` 形式のキー名指定で、唯一の総当たり走査も `_JP`/`_EN` サフィックス gate + 型不一致で二重に届かない。
- **⚠️ `AI_Unready` は公開される**（隠す層が存在しない）: `migrate.mjs` が `data/**` を無加工で R2 へ上げ、`worker.js` の `/meta` はキー間引きなしで素通し（`/works` が明示射影するのと対照的）。GitHub Pages も `db_meta.json` を直接配信する。→ **`docs/api-sw-spec.md` §5.5 に「`AI_Unready` は権利上の可否を一切表さない。AI 学習の意思表示は `AI_Optout` のみ」と明記**して対処（`AI_Unready: false` を「AI 学習の許諾」と誤読される向きが危険なため）。
- **影響範囲**: `tools/patch-aihints.mjs` / `tests/data.shape.test.js` / `tests/patch-aihints.gates.test.js` / `docs/{api-sw-spec,ai-hints-usage,schema-meta-processing}.md` / `.github/copilot-instructions.md`。**`data/` は 1 バイトも変更していない**（`AI_Unready` の宣言は先行コミット `cdb76e5` / `455cc8b` で投入済み）。
- 確認: `npm test` — 44 ファイル / **586 件**すべて成功（`addon-ai-tag`）。**Primary は全 6 モードでベースラインと一致**（`patched=3, skipped-existing=92, skipped-no-image=10`）・`db_Primary.json` の `git diff` 空・AIHints 92 件不変。`SemiPrimary` は `patched=9 → 8`（Num `100` = `stillTentative` をゲート）、`SelfSecondary` は `patched=7` 不変、**`--force-ai-optout` 付き `db_Secondary` は `patched=37 → 0`**（内訳 `accepted`×6 = フォールバック / `archived`×31 = `_Commons` 継承 → 両機構の実証）。両ガードとも「わざと壊して赤くなること」まで確認。

### fix: AIHints の対象を NumberTales `DB_SemiPrimary` / `DB_SelfSecondary` へ拡張できるよう基盤整備（`AI_Optout` を権利軸へ純化） (2026-07-17)

`DB_SemiPrimary` / `DB_SelfSecondary`（いずれも User 自身が作者）も AI 学習の対象にしたい、という要件に対する**基盤整備のみ**の対応。`AppearanceDetail` の入力が追い付いていないため、**AIHints の実データは 1 件も投入していない**（seed は `AppearanceDetail` が揃ってから）。

調査の結果、パイプライン（`migrate-aihints.mjs` / `worker.js` / `cf-api-sync.yml` / `d1-aihints.sql`）とスキーマ（`AppearanceDetail` / `ColorPalette` / `AIHints` はグローバル `db_type.json` 宣言、`$Def_AIHints` は作品単位の `$VersDef`）はいずれも既に両 DB を射程に収めており、**必要だったのは既存バグの修正だった**。

- **`AI_Optout` を「権利上の可否」専用へ純化（意味論の分離）**: `#DB_SelfSecondary._Secondaries` の catch-all に立っていた `AI_Optout: true` は、実際には「キャラデザ未着手なので AI へ空データを渡したくない」という**データ充填ガードの代理**だった。`docs/api-sw-spec.md` §5.5 は `AI_Optout` を「AI 学習・LLM 取り込みへの opt-out **表明**」（対外シグナル）と定義しており、User 自身の創作物 94 件に `true` が立っている状態は**仕様に反する誤った対外宣言**にあたる。仕様変更ではなく**データを仕様へ合わせる修正**として `false` へ倒し、失う意味論は下記 3 層で受け止める。
  - `AI_Optout` = 権利上の**付与不可**（DB レベルは exit 2 / カテゴリ単位はレコードスキップ。`--force-ai-optout`）
  - `Progress: notProceeded` = 未着手のため**付与不要**（新設 `skipped-progress-notproceeded` の soft skip。`--include-not-proceeded`）
  - 画像なし = 生成の材料が無い（既存 `skipped-no-image`）
  - 実測で `notProceeded` ∩ 画像あり = 0 件（3 DB とも）のため、**フリップしても出力は 1 バイトも変わらない**（`patched=7` のまま、除外理由が「権利」から「データなし」へ移るのみ）。Progress ゲートは、未完成レコードに WIP 画像が 1 枚置かれた瞬間にガードが無音で消えるのを防ぐ保険。
- **`_Secondaries` の opt-out 判定バグ修正（本命）**: `tools/patch-aihints.mjs` は opt-out を `sec_SeriesTitle` のみをキーにした Map で保持していたため、`sec_SeriesTitle: null` の定義が複数ある `#DB_SelfSecondary`（「リクエストナンバー」= `AI_Optout: false` と catch-all = `true` の 2 つが該当）で、**明示的に opt-in の 2 件（`#223-jw` / `#753`）まで既定 opt-out に巻き込んで弾いていた**（実測 `patched=5` → `--force-ai-optout` で `7`）。`lib/sw-common.js`（正）/ `pkg/nodejs/index.mjs:335` の 3 軸マッチャ（`sec_SeriesTitle` 主キー + `sec_Category` / `sec_DesignedBy`）を `findSecondaryDef()` として移植し、**定義を 1 回だけ解決して `AI_Optout` と `_Commons` の両方をそこから取る**方式へ変更（`loadMergedVarsDef` と同じ移植＋手動同期パターン。`pkg/` の公開 API とブランチ横断ファイルを触らないため）。
- **`_Commons` 継承の適用**: `applyCommonsToRecord()` を追加し、`_Secondaries[]._Commons` の `GenderType: "Neutral"` 等が AIHints 生成の入力に効くようにした（継承値は DB へ書き戻さない）。
- **Class 辞書の合流**: `CLASS_NAMES_EN`（29 件・Primary スコープ）に無いクラス名を raw の日本語のまま `identity_tags` へ素通ししていた（未マップ: SemiPrimary 31/40 / SelfSecondary 36/39）。`loadMergedClassDictEN()` で `keyField: "Class"` の辞書（グローバル 5 本 + 作品ローカル 2 本 = 88 対訳）へ fallback し、**3 DB とも未解決 0 件**に。未対訳は `TODO:` を出し日本語を漏らさない。**ハードコードが優先**（両者はレジスタが異なり 29 件中 28 件で値が違う。`営業補助用個体` はハードコードにしか無く辞書は superset ではないため、辞書優先にすると Primary が退行する）。
- **Num ソートの NaN 修正**: `(a, b) => a.num - b.num` は string Num を含むと NaN となりソートが成立しない。`compareNums()` を追加し 3 箇所（結果サマリ / `--records` 表示 / vision tasks）へ適用。number 同士では `a - b` と恒等。あわせて `--records` 表示の重複（`parseRecordSpec` が純整数を Number/String 両形で Set に入れる仕様に由来）も解消。
- **`migrate-aihints.mjs` の多層防御**: DB レベル `AI_Optout: true` を D1 投入時に遮断（カテゴリ単位は未対応・latent として記録）。
- **併せて修正した既存バグ**: `patch-aihints.mjs` の CLI 実行ガードが `process.argv[1]` 未定義時に throw し、かつ `basename('')` により `endsWith('')` が常に true となって **import しただけで `main()` が走り得た**問題。
- **データ修正 + enum ガード**: `db_SemiPrimary.json` のレコード `Num: "%"` / `Num: "∞"` の `"Progress": "notProseed"`（`$EnumDef_Progress` 未定義の不正値）を `notProceeded` へ。`tests/data.shape.test.js` に enum ガードを **2 本**追加した — ①レコード側（全作品の `db_*.json` / 21 ファイル・1285 レコード）、②メタ側（全作品の `db_meta.json` の `_Commons.Progress` を**再帰走査** / 16 箇所）。**正規値に `"accepted\nnowRemaking"` 等の改行複合値があるため `\n` で分割せず完全一致で判定**（分割すると偽陽性 8 件）。②が再帰なのは `#DB_UnprocessedSecondary` が `#DB_Secondary` の中に入れ子で、キー構造を決め打ちすると見えないため。あわせて User が `#DB_UnprocessedSecondary._Commons.Progress` の enum 未登録値（`NotProcessed` → `notProcessed` → `notProceeded`）を修正済み（`b37691a` / `29dca9e`。同 DB の 795 レコードは全て明示的に `notProceeded` を持ち、この既定値を継承するレコードは 0 件だった）。
- **docs**: `docs/api-sw-spec.md` の `## 5.5` 重複（`AI_Optout` と `Works_Dir`）を解消し `Works_Dir` を §5.6 へリナンバー（参照 4 箇所を追従）。実データに存在するのに未文書化だった **per-`_Secondaries` の `AI_Optout` 軸**と解決順を明記。`docs/ai-hints-usage.md` の stale なパス（`Images/DB_Primary/humanoids/` → `arts/humanoids/`）、`docs/aihints-spec.md` の stale な `--db-id <uuid>` 既定（実際は DB 名 `creationsdb-d1`）も修正。
- **影響範囲**: `tools/patch-aihints.mjs` / `pkg/cloudflare/scripts/migrate-aihints.mjs` / `data/Works_NumberTales/DataBases/db_meta.json` / `data/Works_NumberTales/DataBases/db_SemiPrimary.json` / `tests/data.shape.test.js` / `tests/patch-aihints.{secondaries,classdict,gates,numsort}.test.js`（新規 4 本）/ `docs/{api-sw-spec,ai-hints-usage,aihints-spec,schema-meta-processing}.md` / `.github/copilot-instructions.md` / `.github/prompts/aihints-fill.prompt.md` / `.github/workflows/aihints-structural-resync.yml`。**`db_Primary.json` は 1 バイトも変更なし**。
- 確認: `npm test` — 41 ファイル / 481 件すべて成功（`addon-ai-tag`）。Primary は全 6 モードの dry-run でレコード→status の割り当てがベースラインと完全一致（差は表示順のみ。従来 NaN で壊れていたソートが直った結果）、`git diff` 空、AIHints 92 件不変。`SelfSecondary` は `patched=5` → **`7`**（誤スキップ 2 件を救済）、`SemiPrimary` は `patched=9` のまま。新規ガード類は「わざと壊して赤くなること」まで確認（enum ガード 2 本 / Progress ゲートの両方向）。

### refactor: JSON DB のフィールドキー順を typedef（`$DefType` + `$slot`）へ整列 (2026-07-17)

同一 DB 内でもレコードのキー順がバラついており（`NumberTales/db_Primary` は 105 件 76 通り）、レビュー・diff・手書き追記のいずれも辛い状態だった。「表示順の完全な正は `$DefType`」という既存の明文規定（`docs/schema-meta-processing.md`）に実データを追従させる整合作業。**トップレベルのキー順は UI に到達しない**（`pages/characters.js` は typedef 順でループし、スキーマ外キーを捨てる）ため、表示への影響は `basicFields` の整列に限定される。

- **`$slot` マーカー（`lib/data-common.js` `TypeDefUtils.mergeDefTypes()`）**: `Index`（作品ごとに `hashTag` が異なる）・`Images`・作品固有 `_DBLink` はグローバル `$DefType` に宣言が無く、従来の「作品固有は末尾追加」では常に末尾へ落ちていた。位置をツール側の field 名ハードコードで持たず schema で宣言するため、**`hashTag` を持たないマーカーエントリ**を導入。既存の `$DefType` 走査は全 9 箇所が `hashTag` falsy を `continue` するため下流からは不可視で、`mergeDefTypes()` の結果にも含めない。マーカー 0 個なら従来仕様へフォールバックする。
  - `$slotMatch` の語彙は `$type` / `$typeIncludes` / `$display` / `"*"` の 4 種のみに固定（表現力を意図的に低く保ち、field 名依存の分岐への逆戻りを防ぐ）。JS 側に field 名のハードコードはゼロ。
  - `$slotExpand`: `$MetaType.$Def_SecondaryMeta` を参照展開し、`sec_*` をトップレベル `$DefType` へ再掲せず順序へ組み込む。
  - `$slotOrder`: catch-all スロット内を `$DetailLayout.subFields`（詳細画面のセクション順）へ寄せ、ファイルの並びと画面の並びを揃える。解決には `mergeDefTypes(globalType, workType, { detailLayout })` で `$DetailLayout` を渡す。
  - 解決順は **作品側 `$slot` 明示（逃がし弁） > `$slotMatch` 述語 > catch-all**。
- **宣言（`data/db_type.json`）**: マーカー 5 件（`#Index` / `#SecondaryMeta` / `#WorkDBLinkRef` / `#Images` / `#WorkRest`）を追加し、`Index → Progress → _DBLinkRef 群 → Name → Images → FormalName → …` の順を作る。作品別 typedef の編集は原則不要（9 作品すべてが述語で吸着）。
- **`$Def_DBLinkRef` の宣言順を修正**: `_DB > _Work` → **`_Work > _DB`**。実データは `_Work` 先行が 46 件・`_DB` 先行が 0 件で、宣言だけが実態と逆だった（`$Def_DBCrossLinkPath` は宣言とデータが一致するため変更なし）。
- **`$DetailLayout.basicFields` を `$DefType` 順へ整列（`data/db_meta.json`、9 作品）**: `$DetailLayout` は「どれを出すか」の選択に専念し、並び順は `$DefType` 一本へ集約。ただし作品別 typedef で宣言されたフィールド（`TailsUnit` / `Generation` / `ThisPerformer_DBLink` / `BeastspecName` / `Chrono*Name`）は `basicFields` 側の位置に寄せる。**基本情報テーブルの表示順が変わる**（`Age` / `AnivDay` / `BirthDay` が `RaceType` / `Height` 群の後ろへ移動、`UnibyteLive` は `AnotherRegions_DBLink` が先頭）。
- **整列ツール（`tools/normalize-field-order.mjs` 新規）**: 既定 dry-run（`--write` で書き込み / `--check` で CI / `--report` で置換シグネチャ出力）。`npm run data:order:{plan,write,check}`。
  - **書式非破壊**: `JSON.parse` → `JSON.stringify` の往復をしない。往復するとインラインオブジェクト（2,716 行）が展開され、prettier の `objectWrap: "preserve"` は畳み直さないため、キー順と無関係な巨大差分になる。並べ替えは既存テキスト片の入れ替えのみで行う（`tools/extract-palette.mjs` の `scanTopLevelRecords()` / `findValueEnd()` を再利用）。
  - **未宣言キーは直前の宣言済みキーへアンカー**して元の位置に留める。`isTriple` / `Regioministration` / `isPrivate` は「フラグ用にあえて宣言しない」運用のため、整列で末尾へ流さない。
  - **fail-closed**: 書き出し前にキー順以外が変化していないこと（値・レコード数・キー集合）を検証し、失敗したら書かない。
- **`Works_DestinyFoxRecords` の `Unit_FullEN` を宣言**: `Unit`（記号 "s"）の派生（正式名 "second"）として `#Index` スロットへ明示配置。
- **データ整列**: 全 19 DB / 1,283 レコードのうち **1,198 件**を整列。`npm run data:order:check` → 0/1283。全ファイルで insertions と deletions が同数（行の入れ替えのみ）。
- **CI ガード（`tests/data.field-order.test.js` 新規）**: リポジトリ初のキー順テスト。全 DB のキー順・ツールの冪等性・`$slot` マーカーの健全性・要望順（`Index → Progress → _DBLinkRef → Name → Images → FormalName`）を検証。
- **影響範囲**: `lib/data-common.js` / `data/db_type.json` / `data/db_meta.json` / `data/Works_DestinyFoxRecords/DataBases/db_type.json` / `data/Works_*/DataBases/db_*.json`（19 DB）/ `tools/normalize-field-order.mjs` / `tests/{data.field-order,sw.deftype.slot,normalize-field-order}.test.js` / `package.json` / `docs/{schema-meta-processing,db-update-guidelines}.md`。
- 確認: `npm test` — 36 ファイル / 468 件すべて成功（`develop`）。CI ガードが実際に乱れを検知することも、キー順を意図的に崩して確認済み。

> **`addon-ai-tag` での追従（2026-07-17 マージ）**: 本整列機構の上に AIHints を載せるため、グローバル `$DefType` の **catch-all（`#WorkRest`）より後ろ**に `AIHints` を宣言した。`mergeDefTypes()` はグローバル `$DefType` を宣言順に走査し、`hashTag` エントリはその位置へ、`$slot` マーカーの位置には作品固有フィールドを展開するため、この宣言順により **AIHints がレコードの最終キーに固定**される（catch-all の「厳密に 1 個」制約は位置ではなく個数のみを縛るため両立する）。`db_Primary.json` は整列ツールを再適用し、AIHints 92 件を末尾に保ったまま develop の整列結果と等価であることを検証済み。

### feat: 作品公式サイトのリンクをキャラシート「作品情報」欄へ表示 (`Works_OfficialLinks`) (2026-07-16)

創作タイトルに公式 HP がある場合（ナンバーテールズ / 運命線探偵78）、キャラシートの作品情報欄から公式サイトへ導線を張れるようにした。スキーマ駆動（宣言 → SW パススルー → UI 描画）で追加し、UI ハードコードはリンク 1 種の描画に限定している。

- **スキーマ宣言（`data/db_type.json` `$MetaType`）**: 配列サブ定義 `$Def_OfficialLinkCatalog`（`LinkType` / `URL` / `Label_JP` / `Label_EN`）を新設し、`$Def_CreationWorkCatalog` に `Works_OfficialLinks`（`$Def_OfficialLinkCatalog[]|#Null`）を追加。既存の `OldTitles[]`（`$Def_...Catalog[]`）と同じ配列パターンで、将来 pixiv / X / BOOTH 等の追加にも耐える。
- **データ（`data/db_meta.json`）**: `#Works_NumberTales` / `#Works_FLInvestigator78` に公式サイト URL を追加。英語表示ラベルは日本語限定サイトである旨を含め `Official Site (JAPANESE ONLY)`。
- **疑似 API パススルー（`lib/sw-common.js` `buildWorkCatalogEntry()`）**: `/pages/v1/works` 系カタログへ `Works_OfficialLinks` を配列パススルー（未宣言作品は `[]` フォールバック）。
- **UI 描画（`pages/characters.js` `renderSelectionMeta()`）**: `renderWorkOfficialLinks()` を追加し、作品パネル（`#meta-work-links`）へチップ状 `<a>` を描画。`buildSafeExternalUrl()` で `http/https` のみ許可（`javascript:` / `data:` 等は破棄）、`target="_blank"` + `rel="noopener noreferrer"`、ラベルは `textContent` 主体で XSS を防止。有効リンクが 0 件なら枠ごと `hidden`。
- **`pkg/` ミラー同期**: `pkg/nodejs` / `pkg/python` / `pkg/csharp` の `listWorks()` 相当へ `Works_OfficialLinks`（C# は `WorkInfo.OfficialLinks`）を追加し、各 README のフィールド一覧も更新。
- **影響範囲**: `data/db_type.json` / `data/db_meta.json` / `lib/sw-common.js` / `pages/characters.js` / `pages/characters.html`（`asset-version` → `2026.07.16.1`）/ `pages/characters.sass` / `pages/characters.css` / `pkg/{nodejs,python,csharp}` / `docs/api-sw-spec.md` / `tests/sw.work-meta-info.test.js`。
- 確認: `npm test` — 33 ファイル / 373 件すべて成功（`develop`）。

### fix: 主要インデックスが `null` のレコード（錦野姉妹 / Dealer カード）の直リンクを複合条件から短い圧縮ロケータへ (2026-07-15)

圧縮ロケータ導入後、FLInvestigator78 の錦野姉妹（Dealer 79/80）だけが `?work=...&idx={"Card":{"Suit":"Dealer","Num":"80"}}&idxKey=__conditions__` という長い複合条件 URL のままになる「例外」が残っていた。原因は、この作品の `$IndexDef` 主要要素が `Card.SuitNum` である一方、Dealer カードは `SuitNum` が `null` で、**直リンクに使える主要インデックスが無いため複合条件（`__conditions__`）へフォールバック**していたこと。

- **スキーマ駆動の修正（第一候補どおり）**: `data/Works_FLInvestigator78/DataBases/db_type.json` の `$IndexDef.Card.Num` に `"$display": { "index": { "link": true } }` を付与し、`Num` を直リンクキーとしても使えるようにした。
  - `SuitNum`（priority 100）が優先されるため、**Major アルカナの URL は `Card.SuitNum:N` のまま不変**。`SuitNum` が `null` の Dealer カードだけ `Card.Num:80` で一意識別される（`getIndexIdentifierFromRecord` は優先度順に link エントリを試すため、SuitNum が使えないレコードのみ Num へ降りる）。
  - `list` は既定（非主要 = false）のままなので一覧チップは不変。UI ハードコードは追加していない。
- **併せて修正（`openDetail` の URL 癒やし）**: 詳細を開いた際の `setQS()` に `work` / `db` を `__CHAR_STATE__` から明示的に渡すようにした。`db` を省いた旧形式 URL（例: ユーザー報告の `?work=FLInvestigator78&idx={...}&idxKey=__conditions__`）で開かれた場合でも、圧縮ロケータ（`Work/Db/Index`）が `db` セグメント欠落でインデックスを落とさず、`?c=FLInvestigator78/Primary/Card.Num:80` の完全形へ書き換わる。
- **後方互換**: 旧 `__conditions__` URL は引き続き解決可能（開いた時点で短い形へ癒える）。
- **影響範囲**: `data/Works_FLInvestigator78/DataBases/db_type.json` / `pages/characters.js`（`openDetail`）/ `pages/characters.html`（`asset-version` → `2026.07.14.3`）/ `tests/pages.characters.url-params.test.js`（Dealer 識別の回帰 3 件追加）。
- 確認: Playwright 実機で Dealer 79/80 が `?c=.../Card.Num:79|80` へ収束・Major アルカナが `Card.SuitNum` のまま不変・旧 `__conditions__` URL が完全形へ癒えることを確認。`npm test` — 33 ファイル / 全件成功。

### fix: グローバル辞書（`data/Dictionaries`）の妥当性判定を特定フィールド依存からスキーマ形状ベースへ (2026-07-14)

DB 大幅整備（`c99ab37`）で `GenderType` の辞書が `db_meta.json($EnumDef_GenderType)` から `data/Dictionaries/dict_GenderType.json`（`#Dict_GenderType`）へ移設された結果、キャラシートで**グローバル辞書の解決が全滅**していた（性別・所属・種族・作者名などが辞書解決されずコード/素値のまま表示され、`tests/pages.characters.ui-output.test.js` が 6 件失敗）。

- **原因（`pages/characters.js` の `fetchGlobalDefType()`）**: 妥当性判定 `isValid()` が「`General.$VarsDef` に `$EnumDef_GenderType` が存在すること」を**必須条件としてハードコード**していた。移設によりこの条件が成立しなくなり、SW が正しく返した辞書（Dictionaries 合流済み）まで invalid と判定 → キャッシュ破棄 → 直 fetch 救済も同条件で弾かれ、最終的に `globalDefType` が空 `{}` になっていた。作品別辞書（`Works_*/Dictionaries`）は `workMeta` 経由のため影響を受けず、**グローバル辞書だけが落ちる**症状になっていた。
- **修正**: 判定をフィールド名非依存のスキーマ形状ベースへ変更した。
  1. `CreationWorks` を持つ = グローバルメタである（作品別 meta は `Databases` を持つ）。誤って作品別 meta を掴むのを防ぐ従来の意図を維持する。
  2. `$VarsDef` に `#Dict_*` が 1 つ以上合流している。旧 SW / 古いキャッシュが返す「辞書未合流の `db_meta.json` 単体」は引き続き invalid とし、直 fetch 救済へ回す。
- **併せて修正（直 fetch 救済の欠陥）**: `fetchDirectDictionaryBundle()` が辞書カタログの **`dictFile` 宣言を無視**して既定名（`dict_<辞書名>.json`）を決め打ちしていたため、別名ファイルの辞書（`#Dict_DesignedBy` → `sec_DesignedBy.json`）で 404 となり、しかも例外が bundle 全体の `try` で捕まるため**辞書バンドルが丸ごと失われる**作りだった。`dictFile` を尊重し、ファイル単位の `try/catch` で 1 本の欠損が他を巻き添えにしないようにした（`lib/sw-common.js` の `readDictionaryBundle()` と同じ耐性）。
- **テスト追従**: `renders shared RaceType dictionary values in English from the dictionary label` の期待値を `Warfox(Acquired)` → `Warfox (Acquired)` へ更新。`langMode: 'shared'` の英語表示は「辞書に `RaceType_EN` があればそれを使い、無い場合のみベースコードへフォールバック」する仕様で、今回の整備で `RaceType_EN` が追加されたため。従来の期待値はフォールバック結果を固定していた。
- **影響範囲**: `pages/characters.js`（`isValid()` / `fetchDirectDictionaryBundle()` / GenderType デバッグログ）/ `pages/characters.html`（`asset-version`）/ `tests/pages.characters.ui-output.test.js`。**JSON データベースはこの変更では未変更**。
- 確認: `npm test` — 33 ファイル / 370 件すべて成功（`develop`）。上記 6 件の失敗も解消。

### feat: キャラシートの直リンク URL を圧縮ロケータ（`?c=Work/Db/Index`）へ簡略化 (2026-07-14)

キャラシートの URL が `?work=Works_NumberTales&db=Primary&num=57&idx=57&idxKey=Num&q=&lang=` のように冗長で、貼付・手入力に耐えなかった。冗長さの主因は URL 文法ではなく**生成側**にあり、`setQS()` が現在のクエリ全体を `URLSearchParams` へ流し込むため**空の値まで `q=&lang=` として残り**、さらに `idxKey=Num` のときは旧互換の `num=` も併記していた。

- **圧縮ロケータ（新・正）**: `c=<作品>[/<DB>[/<インデックス>]]` の 1 パラメータに統合した。`<インデックス>` は `値` または `キーパス:値`（キーパス省略時は `$IndexDef` の主要要素として解釈）。作品IDは `Works_` 接頭辞なしの短縮形。
  - 例: `?c=NumberTales/Primary/Num:57` / `?c=FLInvestigator78/Primary/Card.Num:7` / `?c=NumberTales/Primary&q=狐`
- **空値を出力しない**: `q` / `lang` は値があるときだけ付与する。
- **後方互換（読み取りのみ）**: 旧パラメータ（`work` / `db` / `idx` / `idxKey` / `num` の個別キー、`Works_` 接頭辞付き作品ID）は引き続き解釈する。既存の貼付URL・ドキュメント内リンクは壊れず、開いた時点で新形式へ書き換わる。
  - `getQS()` の段階で旧 `?num=` を `idx` / `idxKey='Num'` へ正規化している。これをしないと初期化時の `setQS()`（言語の URL 反映）で `num` が落ち、**直リンク先が失われる**。
- **実装の集約**: URL 文法を `buildViewerQueryString()` / `parseViewerLocator()` / `parseIdxToken()` / `buildViewerHref()` に集約し、各所で個別に `new URLSearchParams({...cur, ...})` を組み立てていた 4 箇所（インデックスチップ / 詳細ヒーローのグループピル / `buildIndexHref` / `buildViewerNavigationHref`）を置き換えた。`lib/section-renders/*` は `idx` / `idxKey` を渡す既存契約のままで変更不要（`num` オプションは受理するが出力しない no-op になった）。
- **例外**: `_DBLink` の複合条件（JSON ペイロード + `idxKey=__conditions__`）は圧縮ロケータで表現できないため、従来の個別キー形式で出力する（手入力対象外のため許容）。
- **可読性**: `URLSearchParams` が退避する `%2F` / `%3A` を復元して出力する（どちらもクエリ内では正当な文字。RFC 3986: `query = *( pchar / "/" / "?" )`）。
- **影響範囲**: `pages/characters.js` / `pages/characters.html`（`asset-version`）/ `tests/pages.characters.url-params.test.js`（新規 14 件）/ `tests/pages.characters.ui-output.test.js`（生成 href の期待値を追従。旧形式URLを入力とするケースは後方互換の回帰テストとして維持）/ `docs/viewer-guide.md` / `CLAUDE.md` / `.github/copilot-instructions.md`。
- 確認: `npm test` — URL 関連は全件成功。なお本変更**以前から** `tests/pages.characters.ui-output.test.js` に 6 件の失敗（辞書解決の和英併記・二次創作メタ・`scopeField` 等）があり、URL とは無関係のため本変更では手を入れていない（`_work_in_progress/2026-07-14_progress_url-params.md` に記録）。

### fix: DeepL 用語集ソースの対訳ペア判定を是正（素キー優先 → `_JP`/`_EN` 優先）+ 丸括弧注釈の除去 (2026-07-14)

`dict_RaceType.json` の更新後に `glossary-conflicts.md` へ `Nekomata` / `HalfNekomata` / `LunaWolf` の 3 件が「和文↔英文の対応が取れない衝突」として現れた。調査の結果、辞書データではなく `tools/deepl/build-glossary-source.mjs` の対訳ペア判定バグだった。

- **原因（`extractPairs`）**: JP / EN を解決する際に**素キー（`RaceType`）を `_JP` / `_EN` より優先**していた。素キーの言語はファイルによって異なり（`dict_Area` の `Area` は和名だが `dict_RaceType` の `RaceType` は英語 ID）、後者では **JP 欄に英語 ID が入った偽ペア**（`Nekomata(Acquired)` ↔ `Nekomata / Warcat (Acquired)`）が生成されていた。`_EN` に `/` を含む 3 件だけがキー衝突として顕在化し、残りは**英語→英語の疑似エントリ 34 件**として静かに用語集へ混入していた（`Warfox (Acquired)` → `Warfox(Acquired)` 等）。
- **修正**: 明示された `_JP` / `_EN` を常に優先し、素キーはフォールバックに限定。英→英ゴミは **34 件 → 0 件**、JA→EN 側の英語ソース **31 件 → 0 件**。
- **丸括弧注釈の除去（`stripParenNotes`、旧 `stripReadingGloss` を一般化）**: 丸括弧は読み仮名（`算象(アリスマ)諸国`）にも補足注釈（`猫又(後天的)` / `Human (with Addon)`）にも使われるが、いずれも訳語そのものではないため**キー・訳先の双方から除去**して素形を正とする。これにより `猫又` と `猫又(後天的)` は同じ `Nekomata` へ集約され、注釈違いだけの衝突が生じない。ただし括弧の中身が**かなのみ**の読みグロスは DB 本文にその表記で出現するため、素形に加えて**原形も JA→EN のソースへ登録**する（マッチ網羅の維持）。
- **スラッシュ分割の拡張（`splitMultiForm`）**: 空白の有無を問わず `/` を区切りとして検知する。ただし空白なしのスラッシュは「**値全体に空白を含まない**」場合に限る（`LunaWolf/Warwolf`・`繁殖鼠/生体改造済みモルモット種族` は分割し、`Enigma Division, Demotion/Retrograde Research Department` のフレーズ途中の複合語スラッシュは分割しない）。JP 側にも適用し、併記形の各断片を JA→EN のソースへ展開する。
- **早見表を用語集生成・同期に連結**: Git 管理下の生成物である `docs/localization-glossary-quickref.md` が用語集ソースと食い違わないよう、`deepl:build-glossary` に `build-copilot-quickref.mjs` を連結し、`deepl:sync-glossary` は実行前に `deepl:build-glossary` を通すようにした（`package.json`）。早見表だけを更新しない逃げ道として `deepl:build-glossary:only` を追加。
- **早見表の出典統合（`build-copilot-quickref.mjs`）**: 出典キーの注記サフィックス（`(reading-gloss)`。旧 `(de-glossed)`）を剥がして元ファイルの見出しへ統合し（`normalizeSourceKey`）、同一 JP↔EN ペアの重複行を排除した。従来は `Localization/trans_PlaceName.json (de-glossed)` が別セクションとして末尾に切り出されていた。
- **早見表の base 括り見出し（`BASE_LABELS`）**: 出典ファイルではなく **base（フィールド名）** で横断的に節をまとめる仕組みを追加。`Class` を持つ辞書（`dict_Mikhail` / `dict_NeoLotusNinean` / `dict_SymphonyXVI` / `dict_Zerbas`）は所属ごとにファイルが分かれるが、早見表では「クラス（職掌）」1 つの表に統合される（同じ base の辞書が増えても自動追従）。これに伴い `glossary_source.json` の各エントリへ `base` を出力するようにした（`build-glossary-source.mjs`）。見出しラベルも追加: `dict_GenderType` → 「性別タイプ」、`trans_Society` → 「社会（Localization）」、`ref_Society` → 「社会（References）」。
- **影響範囲**: `tools/deepl/build-glossary-source.mjs` / `tools/deepl/build-copilot-quickref.mjs` / `package.json` / `docs/deepl-localization.md`（§2 コマンド表、§3-1 ワークフロー、§7 を「対訳ペアの判定と丸括弧注釈の除去」に改訂、§8-1 の区切り規則を更新）/ `docs/localization-glossary-quickref.md`（再生成）。**JSON データベースはこの変更では未変更**。
- 確認: `npm run deepl:build-glossary` / `npm run deepl:sync-glossary -- --dry-run` 実行。JA→EN 176 件（衝突 1 = `管理主` の単複差による意図的な登録なし）/ EN→JA 179 件（衝突 0）。並行して User が `dict_Artifact.json` / `ref_Society.json` を正規化したため、`哨戒` / `工作` の素形衝突と WDC/WDP の文脈依存衝突も解消済み。

### fix(addon-ai-tag): `--force` の破壊を provenance で阻止 + `prompt_export` の陳腐化を修正 (2026-07-13)

AIHints 再ビルド問題の**最後の 2 点**。当初 User から相談された「ビルドすると `TODO:` 状態に巻き戻って既存の AIHints が失われる」の**震源そのもの**を塞いだ。

- **`--force` が人の成果を破壊する問題（震源）**: `--suggest --force` は AIHints を TODO 雛形へ全面上書きするため、User が手で仕上げた創作内容（衣装描写・自然文サマリ・独自タグ）を破壊していた。provenance（`_meta`）が入ったことで**ツール由来と人由来の文字列を区別できる**ようになったため、破壊の前に検出して止めるようにした。
  - **`detectHumanAuthoredContent()`**（新規 / export）: 決定論ビルダーが生成しうる文字列と `_meta.structuralEntries` の記録をツール由来とみなし、**それ以外の非 TODO 文字列を人が書いたもの**と判定する。導出値（`prompt_export`）と `ColorPalette` から導出できる `palette_priority` は検出対象から除外し、無用なブロックを避ける。
  - 人の成果を検出したレコードは `blocked-human-content` として**上書きを中止**し、`--resync-structural`（人の手仕上げを残したまま構造だけ最新化）の使用を具体的なコマンド付きで案内する。それでも作り直す場合のみ **`--force-destructive`** を明示する。
  - 実測: 人の成果が無ければ `--force` は従来どおり通る（`overwritten=1`）。自然文サマリと衣装描写を仕込むと `--force --apply` を打っても**両方とも残る**（従来は消えていた）。
- **`prompt_export` / `negative_prompt_export` の陳腐化（実バグ）**: この 2 つは「ソース配列（`ai_tags` / `negative_visuals`）から TODO を除いて `, ` で結合したもの」という**導出値**なのに、`--resync-structural` がタグだけ更新して export を据え置いていた。結果、**タグは新しいのに export は古いまま**という不整合が発生していた（実測: 身長 146cm → 152cm でタグは "152cm"、`prompt_export` は "146cm" のまま）。生成 AI へ渡る文字列が実データと食い違う実害がある。
  - **`regenerateFormExports()`**（新規 / export）で常にソースから作り直し、再同期の最後に全 form へ適用する。
- **`.github/workflows/aihints-structural-resync.yml`**: 未使用だった `workflow_dispatch` の `force` 入力を削除。GitHub の仕様上 `workflow_dispatch` は**デフォルトブランチにワークフローが存在しないと利用できない**が、本ワークフローは AIHints 専用のため `addon-ai-tag` 限定であり、手動実行は機能しない。その旨をファイル冒頭に明記し、手動時はローカル実行して通常の PR を出す手順を案内した。
- **`tests/patch-aihints.resync.test.js` に 11 件追加**（計 26 件）: export がタグに追従すること、TODO を export に含めないこと、ツール生成物だけの AIHints を無用にブロックしないこと、人の自然文サマリ・独自タグを検出すること、TODO / 導出値 / `ColorPalette` 由来の palette を人の成果とみなさないこと。
- 確認: `npm test` 全件成功（36 ファイル / 425 件）。CI ワークフローは `addon-ai-tag` への push で実際に起動・成功することを確認済み（構造ソース無変更のため no-op で停止）。

### feat(addon-ai-tag): 構造的再同期の CI 自動化（差分が出たら PR を立てる） (2026-07-13)

[2026-07-08 の設計提案](_work_in_progress/2026-07-08_progress_aihints-structural-resync-proposal.md) の合意事項2 の実装。DB の構造ソースが変わったとき、CI が AIHints の構造由来部分だけを再同期し、**差分が出た場合のみ PR を立てる**（`addon-ai-tag` への直接 auto-commit はしない）。

- **`.github/workflows/aihints-structural-resync.yml`（新規）**: `addon-ai-tag` への push（`data/Works_*/DataBases/db_*.json` 変更時）と `workflow_dispatch` で起動。`--resync-structural --apply` を実行し、差分があれば `auto/aihints-structural-resync` ブランチへコミットして PR を作成する（既に PR が開いていれば force-push で内容を更新）。
- **対象 DB は動的に列挙**（`"AIHints"` を含む `db_*.json` を走査）。作品を増やしてもワークフローの修正は不要。`AI_Optout: true` の DB は `patch-aihints.mjs` 側のガードが拒否する。
- **無限ループしない**: PR がマージされると `data/**` が変わって再び起動するが、`--resync-structural` は `structuralSourceHash` が一致すれば no-op になるため 2 周目は差分ゼロとなり PR は作られない（第1階の冪等性がそのまま安全装置になっている）。
- **PR を立てる前に `npm test` を実行**し、壊れたデータで PR を作らないようガードする。
- **実装中に見つけて直した不具合**: 整形ステップで `data/Works_*/DataBases/db_*.json` という広い glob を prettier に渡していたため、**リポジトリ上で prettier 準拠になっていない無関係なファイル 4 件**（`db_Secondary.json` / 各作品の `db_type.json`）まで書き換わり、PR に整形ノイズが混入する状態だった。整形を**再同期した DB ファイルのみ**に限定し、あわせて「`data/` 配下で対象外のファイルが変更されていたら失敗させる」ガードを追加した。
- **`tools/patch-aihints.mjs` のサマリ表示を汎用化**: モードごとにステータス名をハードコードした if/else の連鎖だったため、新しいモード（`--resync-structural` / `--apply-colorpalette`）が集計から漏れて `patched=0` としか出ず、**CI のログで何が起きたか読めない**状態だった。実際に発生したステータスをそのまま集計する形へ変更（モードを追加しても壊れない）。
- **運用上の前提**: PR 作成には GitHub リポジトリ設定の **「Allow GitHub Actions to create and approve pull requests」が有効である必要がある**。無効の場合は `gh pr create` が権限エラーで失敗するため、`notify-ai-dataset.yml` と同様に専用 PAT へ切り替える。
- 確認: `npm test` 全件成功（36 ファイル / 414 件）。ワークフローの各ステップ（対象列挙 → 再同期 → 整形 → 差分判定）をローカルで再現し、構造ソース無変更時に no-op で停止すること、変更時に差分が対象ファイル 1 件のみに収まることを実測。

### feat(addon-ai-tag): `--resync-structural` — 人の手仕上げを残したまま構造だけ再同期する (2026-07-13)

[2026-07-08 の設計提案](_work_in_progress/2026-07-08_progress_aihints-structural-resync-proposal.md) の実装（第1階 / provenance）。AIHints の再ビルドには長らく「**全部消す**（`--suggest --force` / `--apply-appearancedetail` の全面上書き）」か「**TODO 文字列だけ拾う**（`--fill-todos`）」かの二択しかなく、その隙間に「構造は最新化したいが、人の手仕上げは残したい」という運用が落ちていた。

- **`_meta`（provenance）を AIHints に新設**: `structuralSourceHash` / `structuralEntries` / `lastStructuralResync`。`structuralEntries` には**ツールが実際に挿入した文字列そのもの**をパスごとに記録する。`AIHints` は `$display: { auto: false }` のため UI へ露出しない。
- **`--resync-structural`**: 再同期は **find-exact-and-replace**。記録に一致する文字列だけを差し替え、記録に無い文字列（= 人が書いた／人が編集した）には**一切触れない**。`_meta` が無い初回は「決定論ビルダーの出力と完全一致する文字列」をツール由来とみなしてブートストラップする。
- **構造ソース**: `Num` / `GenderType` / `ConceptAge` / `Height_cm` / `TailsUnit` / `AppearanceDetail` / `ColorPalette`。これらのハッシュが前回と一致すれば **no-op**（実測: 2 回目の実行は全 92 件が `resync-unchanged`）。
- **再同期の対象外**（人手・視覚由来のため触らない）: `outfit_features` / `silhouette_notes` / `natural_language_description` / `reference_images`。`palette_priority` は `ColorPalette` から導出するが、**既存の確定値は保護**する。
- **効果（実データで実証）**: Num 1 に「人が書いたタグ」を 2 件足し、構造ソース（`Height_cm` 146 → 152）を変えて両モードを比較した。
  | | 人が書いたタグ | 構造タグ（身長） |
  | ----------------------------- | -------------- | ---------------- |
  | 旧 `--apply-appearancedetail` | **消える** | 152cm へ更新 |
  | 新 `--resync-structural` | **残る** | 152cm へ更新 |
- **実データ**: NumberTales / Primary の **92 件**に `_meta` を投入（ブートストラップ）。警告 0 件（= 現データはすべてツール生成物であり、人の手が入る前に provenance を入れられた）。
- **`tests/patch-aihints.resync.test.js`（新規、15 件）**: 人が書いたタグが消えないこと、構造ソースの変化で構造タグが最新化されること、変化が無ければ no-op になること、人が編集したツール由来文字列を上書きせず警告すること、`palette_priority` の確定値を保護すること等を固定。
- **残る課題**: `--suggest --force` そのものは依然として全面上書き（TODO 雛形への巻き戻し）。`--resync-structural` はその安全な代替として使う。`prompt_export` はタグ変更後も再生成されないため、別途対応が必要。
- 確認: `npm test` 全件成功（36 ファイル / 414 件）。`npx prettier --check` パス。

### feat(addon-ai-tag): `palette_priority` を `ColorPalette` から機械導出（palette が構造由来になった） (2026-07-13)

`develop` の `ColorPalette`（設定画のカラーチップを読み取った構造化フィールド）を `addon-ai-tag` へマージし、AIHints の `common.palette_priority` を**そこから機械導出**できるようにした。これにより palette は「画像を目視しないと決まらない値」から「**DB から再生成できる構造由来の値**」へ格上げされ、当初の目的（AIHints をビルドしても配色が失われない）が達成された。

- **`--apply-colorpalette`（`tools/patch-aihints.mjs`）**: `ColorPalette` の `Role`（`#ColorRole_Primary` / `Secondary` / `Accent`）と `Hex` を `palette_priority` の 3 スロットへ対応付ける。`#ColorRole_Sub` は対応先が無いため使わない。既存の確定値は保護し（`--force-palette` で上書き可）、`applyVisionResultsToAihints()` と同じ規約に揃えた。**画像の目視は一切不要**。
- **`derivePaletteFromColorPalette()` / `applyColorPaletteToAihints()`** を追加（export 済み）。
- **実データ**: NumberTales / Primary の **91 件**で `palette_priority` が 3 色すべて確定（修正前は **92 件すべてが `null`**）。残る 1 件は `ColorPalette` を持たないレコード。
- **検証（end-to-end）**:
  - `--apply-appearancedetail --apply` を全 92 件に実行しても **palette が失われない**（かつてこのモードが毎回 `null` へ潰していた）。
  - Num 1 の `palette_priority` を意図的に `null` へ潰したうえで `--apply-colorpalette` を再実行し、**同一の値へ完全復元**されることを確認。palette が構造由来（同じ入力から常に同じ値）になったことの実証。
- **`tests/patch-aihints.palette.test.js` に 7 件追加**: Role → スロットの対応、`ColorPalette` 不在時に推定しないこと、不正な Hex を採用しないこと、潰した palette の完全復元、手仕上げの確定値を上書きしないこと、`--force-palette` の上書きを検証。
- **残る課題**: `--suggest --force` による全面上書きの巻き戻り（構造由来と人手由来を区別する `_meta` provenance / `--resync-structural`）は未解決。ただし palette に関しては、仮に潰されても `--apply-colorpalette` で機械復元できる状態になった。
- 確認: `npm test` 全件成功（35 ファイル / 399 件）。

### feat: 設定画のカラーチップから `ColorPalette` を確定 + 再利用可能なパッチスクリプト (2026-07-13)

前段（下記）では画像全体からの median-cut 推定で `ColorPalette` を入れていたが、**設定画（concept / catalog）に作者がカラーチップ（配色見本の丸）を描き込んでいる**ことが判明した。カタログ画像には `0x00b6d9` のような HEX コードが文字としても併記されており、これが作者の指定した配色そのものである。推定値をこの実測値へ差し替えた。

- **`$EnumDef_ColorRole` に `#ColorRole_Sub`（副色）を追加**: 実データの配色は 5〜6 色あり、Primary / Secondary / Accent の 3 役では足りなかった。4 色目以降を Sub とする。
- **`tools/patch-colorpalette.mjs`（新規）**: `--work` / `--db` を変えれば**他作品・他 DB にも再利用できる**パッチスクリプト（`tools/patch-aihints.mjs` と同じ流儀。既定 dry-run / `--apply` で書き込み / `--force` で再生成 / `--drop-unresolved` で確定できなかったレコードの推測値を削除）。
- **`detectSwatchChips()`（`tools/extract-palette.mjs`）**: カラーチップの検出。**2 段階検出**を採る — 確実なチップだけで**配色領域を特定**し、**その領域の中だけ**条件を緩めて再捜査する（`rescanPaletteRegion()`）。配色見本は 1 箇所にまとめて描かれるため、領域を絞ってしまえば閾値を下げてもノイズを拾う危険が小さい。実装上つまずいた点と対処:
  - チップが**重なって描かれている**（Num 48）→ 単純な「有色の連結成分」では全部が 1 つの塊に融合するため、**色が変わる境界で成分を切る**（同色の平坦領域を成分とする）。
  - チップの**大小が不揃い**（Num 75 は大きい黄色が半径 11.8px、青が 3.7px）→ 収縮回数だけで足切りすると小さいチップを落とす。領域内では下限を大きく下げて救済する。
  - **淡い色のチップが「ほぼ白＝背景」に、黒に近いチップが「暗色＝線画」に分類されて消える**（Num 19 の `#423F3F` 等）→ 領域内では**色による足切りをやめ**、純白（`#FFFFFF` ごく近傍）だけを紙面として除外する。カタログの中間色には `0xf4fae8` のようなほぼ白の色が実在するため、「明るい＝背景」では切れない。
  - **淡い配色では別々のチップが色空間で近接する** → 分割検出の統合しきい値が大きすぎると別チップを 1 つに潰す（Num 12/21 の `#FEF3D9` と `#FFEFE4` は距離 11.75）。分割された断片はべた塗りゆえ色が完全一致するので、しきい値を 6 まで絞った。
  - 検出実績: **5 色以上を検出できたレコードが 93 件**（素朴な実装では 68 件）。
- **`measurePaletteCoverage()`**: Role（主従）は、チップの各色が**キャラクター画像の何割を占めるか**の実測で決める。色そのものは作者指定のチップ値をそのまま使い、順序だけを実測で決める。
- **`--chips` による手入力の受け口**: 自動検出が原理的に届かないレコードのために、User が読み取ったカラーコードを渡せるようにした（`--records 40 --chips "#67bdbd,#a4daef,..."`）。手入力値も自動検出と同じ扱いで、被覆率の降順で Role を決め `AppliesTo` を転記する。設定画を持たない作品・DB へ展開する際の経路にもなる。
- **実データ**: NumberTales / Primary の **94 件**を median-cut 推定からチップ実測へ差し替えた（5 色: 52 件 / 6 色: 20 件 / 7 色: 15 件 / 8 色: 7 件。**全件が 5 色以上**）。うち Num 40 はチップが小さく淡く重なって自動検出では 2 色しか取れなかったため、User 提供の 5 色を `--chips` で投入（5 色すべてが corefolder 画像上で実際に使われていることを被覆率実測で確認）。設定画そのものが無い 11 件は `--drop-unresolved` で既存の推測値を削除し、**DB に推測値と実測値が混在しない**状態にした。
- **`tests/patch-colorpalette.test.js`（新規、21 件）**: Num 4 の検出結果が**カタログに印字された HEX コードと一致する**こと（正解が判っている回帰）、重なったチップの分離（Num 48）、小さいチップの救済（Num 75 の青）、4 色目以降が Sub になること、創作内容を埋めないこと、推測値の削除、手入力チップの正規化と優先を検証。
- 確認: `npm test` 全件成功（32 ファイル / 354 件）。`npx prettier --check` パス。

### feat: `ColorPalette` スキーマ新設 + 既存画像からの配色候補抽出ツール (2026-07-13)

キャラクターの配色（HEX）を本体 DB に構造化フィールドとして持たせる `ColorPalette` を新設した。従来 `AppearanceDetail` には `#DesignAttr_Color` の**色名**（`"赤"` / `"red"`）しか無く HEX が存在しなかったため、AIHints の `palette_priority` は画像を目測するしか埋める手段が無く、実データ 92 件すべてが `null` のままだった（`addon-ai-tag` 側の調査結果。`_work_in_progress/2026-07-13_progress_aihints-palette-deadlock.md`）。色を本体 DB に持たせることで、`palette_priority` を `AppearanceDetail` と同じ **「構造由来」** の値として機械導出できるようにする布石。

- **`data/db_type.json`**: グローバル `$DefType` に `ColorPalette`（`$Def_ColorPalette[]|#Null`）を追加（`AppearanceDetail` の直後、`$display: { section: 'profile' }`）。
- **`data/db_meta.json`（`General.$VarsDef`）**: `$Def_ColorPalette`（`Role` / `Hex` / `ColorName_JP` / `ColorName_EN` / `AppliesTo` / `Formation` / `Note_JP` / `Note_EN`）と `$EnumDef_ColorRole`（`#ColorRole_Primary` / `#ColorRole_Secondary` / `#ColorRole_Accent`）を新設。
- **既存資産の活用**: `Hex` の型には `$ScalarDef` に**定義済みだが未使用だった** `#Hexcode_Color`（`#RRGGBB` / `#RRGGBBAA`）を使用。`AppliesTo` は既存の `$EnumDef_DesignBodyPart` を再利用する。
- **`tools/extract-palette.mjs`（新規）**: 既存画像から配色候補を決定論的に抽出する入力補助ツール。**PNG デコーダを Node 標準 `zlib` のみで自前実装**（依存追加ゼロ。`sharp` 等のネイティブ依存を持ち込まない）。前景マスクは 4 段（透過除去 → 外周フラッドフィル → **外周の色分布からの背景色推定** → 線画の黒・紙面の白の除去）。median-cut で代表色と占有率を求め、`AppearanceDetail` の色語（`#DesignAttr_Color` / `#DesignAttr_Overview`）と HSV 範囲で照合して「この HEX は hair の 'red orange' に対応しそう」という根拠を付与する。`--draft` で `.private/` へ追記用の下書きメモを出力する。
- **`--apply` による実データ追記**: `data/Works_NumberTales/DataBases/db_Primary.json` の **95 件**へ `ColorPalette` を追記した（`AppearanceDetail` の直後 = `$DefType` のフィールド順に一致。画像を持たない 10 件はスキップ）。既定は dry-run で、`--apply` を明示したときだけ書き込む（`tools/patch-aihints.mjs` と同じ流儀）。
  - **書式非破壊**: `JSON.parse` → `JSON.stringify` の往復は prettier が 1 行に畳んでいる短い配列（`"corefolder_PNGPath": ["a", "b"]` 等）をすべて展開してしまい全行が差分になるため、`patch-aihints.mjs` と同様の**テキスト挿入**で実装（`scanTopLevelRecords()` / `findValueEnd()` / `insertColorPaletteIntoRecord()`）。結果 `git diff --numstat` は **3320 行追加 / 0 行削除**。
  - **書き込んだ項目**: `Role`（占有率の降順で Primary / Secondary / Accent を仮割当 = **要 User 確認**）/ `Hex`（既存画像からの機械計測値）/ `AppliesTo`（色語が一致した `AppearanceDetail` の `BodyPart` を転記）。
  - **書き込んでいない項目**: `ColorName_JP` / `ColorName_EN` / `Formation` / `Note_*` は 95 件すべて `null`。**色に名前を付ける行為は創作内容にあたるため、ツールも Claude も埋めない**（User が手入力する）。
- **`tests/extract-palette.test.js`（新規、31 件）**: PNG デコード（実アセットを使用）・色空間変換・median-cut・色語収集・下書き生成・テキスト挿入を検証。特に「主ソースは arts → corefolder → concept の優先順に従う」（前景比率で選ぶと単色のコアフォルダ球体が humanoid 清書イラストを押しのける不具合の回帰）、「創作内容（色名 / Formation / Note）は埋めない」、「挿入箇所以外のテキストを 1 文字も書き換えない」を固定。
- **実績**: NumberTales / Primary の全画像 155 枚をデコードして**エラー 0 件**。105 レコード中 95 件に追記（主ソース内訳: arts 58 / corefolder 28 / concept 9）。追記後の検証で `Hex` の型不適合 0 件 / `Role` の不正値 0 件 / 創作フィールドの誤記入 0 件。
- 確認: `npm test` 全件成功（31 ファイル / 333 件）。`npx prettier --check` パス。

### fix(addon-ai-tag): `palette_priority` が永久に埋まらないデッドロックを解消 (2026-07-13)

AIHints の再ビルドで既存の手仕上げ内容が `TODO:` へ巻き戻る問題を調査したところ、`common.palette_priority`（画像を見ないと決まらないカラーセット）が **NumberTales / Primary の AIHints 保持レコード 92 件すべてで `null` に固定**されており、Agent 連動の視覚解析ワークフロー（`--gen-vision-tasks` → Agent の `view_image` → `--apply-vision-results`）が**一度も palette に到達できていなかった**ことが判明した。パイプライン自体は実装済みで、`null` の扱いが三重に噛み合ってデッドロックを形成していた。

- **根本原因（`tools/patch-aihints.mjs`、3 点）**:
  1. `buildAihintsFromAppearanceDetail()`（`--apply-appearancedetail`）と `clearAihintsTagsForNoSource()` が `palette_priority` を実行のたびに `null` へ潰していた。palette は**画像由来であり AppearanceDetail からは導出できない**ため、そもそも本モードが再構築してよい対象ではない。
  2. `detectVisualTodos()`（`--gen-vision-tasks`）が `TODO:` 接頭辞の**文字列しか**未入力とみなさず、`null` 化されたレコードを視覚タスクに載せなかった。
  3. `applyVisionResultsToAihints()`（`--apply-vision-results`）が `palette_priority` を falsy 判定で弾き、Agent が解析結果を返しても**書き戻さなかった**。
     結果として「(1) が null にする → (2) が検出しない → Agent が見に行かない → (3) が書き戻せない」というループが閉じ、TODO 文字列を復活させる唯一の経路が `--suggest --force`（= 手仕上げの創作内容ごと全面上書き）だけになっていた。これが「ビルドすると巻き戻る」の正体。
- **修正**: `palette_priority` を `age_appearance` / `reference_images` と同じ**据え置き**扱いに変更（`--apply-appearancedetail` は触らない）。`null` / 空文字 / `TODO:` を等しく「未入力」とみなす `isUnfilledPaletteSlot()` を新設し、検出・適用の両側で使用。適用側は `palette_priority` が `null` でも object を組み立て直して書き込むが、**確定済みの HEX は上書きしない**（未入力スロットのみ埋める）。
- **export 追加**: `isUnfilledPaletteSlot` / `detectVisualTodos` / `applyVisionResultsToAihints` / `clearAihintsTagsForNoSource` / `buildAihintsFromAppearanceDetail`。`detectVisualTodos` は `genVisionTasksToFile()` 内のローカル関数だったためモジュールレベルへ引き上げた（挙動は不変）。
- **`tests/patch-aihints.palette.test.js`（新規、17 件）**: デッドロックの 3 点それぞれを回帰として固定。あわせて「確定済み HEX を上書きしない」「`--apply-appearancedetail` が palette を潰さない」も検証。
- **効果（実データで確認）**: `--gen-vision-tasks` が拾う palette 未入力レコードが **0 件 → 92 件**に。Num:1 で end-to-end（`--apply-vision-results --apply` → `--apply-appearancedetail --apply`）を実行し、書き戻した HEX が再ビルド後も**失われない**ことを実証（確認後 `git checkout --` で revert 済み。実データの palette は未入力のまま）。
- **未着手**: `--force` 全面上書きによる巻き戻り問題そのもの（構造由来と人手由来を区別する `_meta` provenance / `--resync-structural`）と、Agent の目視を裏付ける決定論的な色抽出（`tools/extract-palette.mjs`）は別タスク。設計は `_work_in_progress/2026-07-13_progress_aihints-palette-deadlock.md` / `2026-07-08_progress_aihints-structural-resync-proposal.md` を参照。
- 確認: `npm test` 全件成功（33 ファイル / 339 件）。

### fix: R2 が本番へ一度も同期されていなかった問題を修正（`--remote` 欠落）+ CI の再同期条件を是正 (2026-07-13)

下記「`isPrivate` フィルタ順序」修正が本番 API で効いているかを検証したところ、**Cloudflare 実 API の R2 が完全に空**であり、R2 依存機能（グローバルメタ / 作品メタ / `_Commons` 適用）が稼働開始以来ずっと死んでいたことが判明した。`/api/v1/meta` は 503 (`Global meta unavailable`)、`/api/v1/:work/meta` は `{"key":"#Works_..."}` のみを返す状態だった。

- **根本原因（`pkg/cloudflare/scripts/migrate.mjs`）**: R2 アップロードの `wrangler r2 object put` に **`--remote` が付いていなかった**。wrangler v4 の `r2 object put` は既定でローカルシミュレータ（`.wrangler/state`）へ書き込むため、CI は 160 個の JSON を GitHub Actions ランナー内の一時領域に書いて破棄していた。D1 側（`d1 execute`）には元から `--remote` が付いており、R2 だけ欠落していた。CI ログには `[R2] ✓ <file>` と成功表示が出るため、ジョブは常に緑で気付けなかった。`--remote` を追加。
- **影響（実害）**: `getWorkMeta()` が常に null を返すため、**Cloudflare 実 API では `_Commons` / `_Secondaries` が一度も適用されていなかった**。実測で NumberTales / Secondary のレコードに `Belonging` / `RaceType` / `isTriple`（`_Secondaries[]._Commons` 由来）が欠落。さらに `isPrivate` も注入されないため、非公開指定の `0xFF(エフエフ)` が `/api/v1/NumberTales/Secondary/records` から取得できる状態だった（下記の順序修正で入れた Worker 側の多層防御も、workMeta が取れないため機能していなかった）。**D1 の `is_private` 列だけが唯一の防御であり、その算出も誤っていた**（下記参照）。
- **silent failure の再発防止（`migrate.mjs`）**: R2 アップロード失敗を `console.error` するだけで握り潰していたため、1 件でも失敗したら非ゼロ終了して CI を落とすようにした。
- **silent failure の再発防止（`pkg/cloudflare/worker.js`）**: `fetchJsonFromR2()` が全例外を無言で `null` に変換していたため、R2 が丸ごと空でも「データが無い」as-if で応答が続いていた。オブジェクト不在は `console.warn`、例外は `console.error` でログに残すようにした（`wrangler tail` / Workers Logs で追える）。
- **CI の再同期条件を是正（`.github/workflows/cf-api-sync.yml`）**: `sync-r2-d1` ジョブが **`data/**` の変更時にしか実行されない**ため、migration ロジックの変更（`is_private`の算出方法を変える等）が R2/D1 へ反映されなかった。実際、下記の順序修正を push した際も Worker はデプロイされたが D1 同期はスキップされている。新しく`migrate` フィルタ（`pkg/cloudflare/scripts/**`/`schema/**`/`worker.js`）を追加し、これらの変更でも再同期を実行するようにした。`worker.js` を含めるのは、`migrate.mjs`が`applyCommons()`/`isPublicRecord()`を worker.js から import しており、その変更が D1 の`is_private`算出結果を変えるため。あわせて`workflow_dispatch`（`both`/`sync-only`/`deploy-only`）を追加し、`data/\*\*` を変更しなくても手動で強制再同期できるようにした。
- **R2 アップロードのリトライ（`migrate.mjs`）**: 初回の本番同期で R2 API が一時的に `500 Internal Server Error` を返し、160 件中 1 件（`data/Works_FLInvestigator78/Dictionaries/db_meta.json`）が失敗した。逐次アップロードのため 1 件の瞬断で全体が落ちるので、線形バックオフ付きの 3 回リトライを追加。
- **R2 失敗が D1 投入を巻き添えにしないよう修正（`migrate.mjs`）**: 上記の失敗時、R2 ステップ直後の `process.exit(1)` により **D1 投入がスキップ**され、`is_private` の是正が D1 へ反映されなかった。R2 と D1 は独立しているため D1 投入は続行し、終了コードはスクリプト末尾で立てる（CI は赤くなるが D1 は同期済みになる）方式へ変更。
- **反映結果（本番で確認済み）**: develop への push により `sync-r2-d1` が実行され R2 が復旧。`/api/v1/meta` の 503 が解消し、`_Commons` の適用（`Belonging` / `RaceType` / `isTriple` が入る）と非公開レコードの除外（`/api/v1/NumberTales/Secondary/records` が 38 件 → **37 件**、`0xFF(エフエフ)` が消える）を実測で確認。DB 内検索・作品横断検索でも非公開レコードが返らないことを確認。
- 確認: `npm test` 全件成功（30 ファイル / 301 件）。R2 バケットが空であること（`wrangler r2 object get ... --remote` が `The specified key does not exist`）、`--remote` がリモートストレージ操作に必要であること（`wrangler r2 object put --help`）を実行して確認。本番 API への疎通確認まで完了。

### fix: SW / Cloudflare Workers の `isPrivate` フィルタ順序を修正（非公開レコードの公開を停止） (2026-07-13)

`pkg/` 追従作業（下記）で発見した「`isPrivate` の除外が `_Commons` 適用より前に走る」実バグを、本体 Service Worker と Cloudflare Workers 実 API でも修正した。`isPrivate` は `_Secondaries[]._Commons.isPrivate: true` のようにレコード自身ではなく**所属シリーズ側から注入**されることがあるため、`_Commons` 適用前に判定すると注入値が読まれず、非公開指定のレコードが公開されてしまう。実データでは NumberTales / Secondary の `0xFF(エフエフ)`（シリーズ「ヘキサデミカル・テールズ」）が該当し、本番 GitHub Pages で配信されていた。

- **`lib/sw-common.js`（3 経路）**: `filterPublicRecords()` を `applyCommonsToRecords()` の**後**へ移動。
  - `handleDbEndpoint()` / 検索ハンドラ: 順序を入れ替え。メタ欠損で `_Commons` をスキップした場合も、レコード自身の `isPrivate` 宣言は必ず尊重されるよう try/catch の外へ配置。
  - `handleBootstrapEndpoint()`: **非公開フィルタ自体が一度も呼ばれていなかった**（レコード自身が `isPrivate: true` を宣言していても素通り）。`pages/sw.js` はこのエンドポイントを `includeRecords=true` の既定で呼ぶため、キャラシート UI が叩く `/pages/v1/bootstrap` が VirtuesUs / SemiPrimary の非公開 2 件も含めて配信していた。フィルタを新規追加。
- **`pkg/cloudflare/scripts/migrate.mjs`（根本修正）**: D1 の `is_private` 列を**生レコード**から算出していた（`rec?.isPrivate ? 1 : 0`）ため、`_Commons` 経由の非公開指定が取りこぼされ、`records` の SQL フィルタ（`is_private = 0`）と FTS5 検索インデックスの**両方**に公開レコードとして投入されていた。`applyCommons()` 適用後の値から判定するよう修正（実データで `is_private=1` が 2 件 → 3 件に是正）。`data_json` は従来どおり生のまま保持し、`_Commons` 適用は Worker 側の読み取り時に行う。
- **`pkg/cloudflare/worker.js`（多層防御）**: `applyCommons()` / `isPublicRecord()` を named export 化（migrate.mjs から再利用し、ロジックの二重実装による乖離を防ぐ）。レコードを返す 4 経路すべてに `_Commons` 適用後の非公開判定を追加し、`migrate.mjs` を再実行していない古い D1 が残っていても非公開レコードを返さないようにした。あわせて `/api/v1/:work/:db/search` と `/api/v1/:work/search` が `_Commons` を適用せず生レコードを返していた不整合も是正（`records` エンドポイントと同じ扱いに統一）。なお `isPublicRecord()` は定義のみで**どこからも呼ばれていないデッドコード**だった。
- **`tests/private-commons-order.test.js`（新規、10 件）**: 「フィルタは必ず `_Commons` 適用の後」という不変条件を SW（DB 取得 / 検索 / bootstrap）と Workers / migrate の共有ロジックの双方で検証。実データ回帰も含む。修正前のコードへ戻すと 8 件が失敗することを確認済み（空テストでないことの検証）。
- **運用上の注意**: Cloudflare 実 API へ反映するには `scripts/migrate.mjs` の再実行（D1 再投入）が必要。再実行しない場合も Worker 側の多層防御により非公開レコードは返らないが、FTS 検索インデックスには残るため再実行を推奨。
- 確認: `npm test` 全件成功（30 ファイル / 301 件）。`migrate.mjs --dry-run` 完走（475 件）。

### fix: `pkg/` FS クライアント 4 種を本体 DB 機構へ追従（非公開制御バイパス・命名バグを含む） (2026-07-13)

`pkg/cloudflare` のみ 2026-07-11 まで追従していた一方、FS クライアント（`pkg/nodejs` 2026-06-22 / `pkg/python`・`pkg/csharp`・`pkg/mcp` 2026-06-02）が本体の DB 機構追加に追従できておらず、実害のあるバグを含んでいた。`pkg/` は `lib/sw-common.js` / `lib/data-common.js` の移植版であり自動追従しない設計だが、追従漏れを検出するテストが 1 本も無かったことが放置の一因のため、回帰テストも併せて新設した。

- **非公開制御のバイパス（実害あり）**: `DB_Hidden: true` の DB が一覧からは除外されるのに直接アクセス（`getRecords()`）では素通りしていた（`FLInvestigator78` / `UnprocessedDealer` の 55 件が取得可能だった）。`docs/api-sw-spec.md` §5.3 / §5.4 の「リストと直接アクセスの両方から 404」に合わせ、直接アクセスも遮断するよう修正。`Works_Hidden` も同様に対応。専用エラー型（`CreationsDBNotFoundError` / `CreationsDBNotFoundException`）を新設し、リポジトリ所有者のローカルツール向けに `includeHidden` オプション（既定 `false`）でオプトインできるようにした。
- **`isPrivate` フィルタ順序の修正（実害あり）**: `isPrivate` の除外が `_Commons` 適用**より前**に行われていたため、`_Secondaries[]._Commons.isPrivate: true` によってシリーズ単位で非公開指定されたレコードが公開されていた（NumberTales / Secondary の `0xFF(エフエフ)` 1 件。レコード自身は `isPrivate` を宣言していないため注入値が読まれていなかった）。`_Commons` 適用「後」に除外するよう 3 クライアントとも修正。**同じ順序の問題が `lib/sw-common.js` / `pkg/cloudflare/` にも存在したが、本番 GitHub Pages の公開範囲が変わるため本コミットでは修正を見送り、User 判断待ちとして記録した。→ その後 User 判断により修正済み（上記「SW / Cloudflare Workers の `isPrivate` フィルタ順序を修正」を参照）**。
- **JP/EN 命名の未追従（実害あり）**: 2026-06-22 の命名標準化（`Title` → `Title_JP` / `Works_Summary` → `Works_Summary_JP`）が `pkg/nodejs` にしか入っておらず、`pkg/python` / `pkg/csharp` の `list_works()` がタイトル・概要とも**空文字**を返していた。`Title_JP` / `Title_EN` / `Works_Summary_JP` / `Works_Summary_EN` へ追従。
- **`Works_Dir` オーバーライド（2026-07-11 の共通資料）**: `#Works_CommonReferences` が `listWorks()` には現れるのにレコードを一切取得できなかった。`Works_Dir` / `Works_Shared` の解決、`DB_Layer` が物理ディレクトリ名と同名の場合のレイヤー畳み込み、`DataBases/` を持たない作品の root フォールバック（`db_meta.json` / `db_type.json`）を実装。
- **`$IndexDef` のスキーマ駆動解決（2026-07-11 の DB 単位上書きを含む）**: `getRecord()` のインデックスキーが `'Num'` 決め打ちだったため、`Num` を持たない作品（`FLInvestigator78` → `Card.Suit`、`ShouArRiders` → `BeastType.Beast` 等）では常に `null` を返していた。`$IndexDef` / サイドカー `$IndexDef_<DbNorm>` から解決する `getIndexKey()` を新設し、`idxKey` 省略時の既定値として使用（明示指定時はそちらを優先）。導出規則は `pkg/cloudflare/scripts/migrate.mjs` の `resolveIdxKey()` と同一。
- **`_Secondaries` マッチングの完全移植**: `sec_SeriesTitle` のみの簡略一致だったものを、`sec_Category` / `sec_DesignedBy` を追加条件とするスコアリング方式（`lib/sw-common.js` の `findSecondaryCommons()` と同等）へ差し替え。`_ListLinkIf_<Field>` 条件付き commons にも対応。
- **その他の追従**: 旧作品名エイリアス（`Proxies` → `Works_DestinyFoxRecords`）、`DB_Image` / `Works_Shared` の pass-through、`#Loc_*` エントリの DB 一覧からの除外、`getWorkType()` の新設。
- **`pkg/mcp/server.mjs`**: Node.js クライアントを内部利用するため大半は自動追従。`get_record` の `idxKey` 既定値 `"Num"` を撤廃してスキーマ自動解決に委ね、照合に使われたキーを `{ found: false, idxKey }` で返すようにした。インデックスキーを事前確認できる `get_index_key` ツールを新設。
- **`tests/pkg.nodejs.test.js`（新規）**: 上記の全機構を実データに対する不変条件として検証（レコード件数のような変動値には依存させない）。18 件。
- **`docs/pkg-client-libraries.md`**: 「対応する DB 機構」節（対応済み / 未対応の一覧）、インデックスキー解決、非公開制御、テストの各節を追記。API 対応表に `getIndexKey` / `getWorkType` を追加。
- 確認: `npm test` 全件成功（29 ファイル / 289 件）。Node.js / Python / C# の 3 クライアントが同一データに対して同一結果を返すことを実行して確認（C# は Newtonsoft.Json / System.Text.Json 両バックエンドでビルド検証）。

### improve: 詳細ピルを Index ルート単位の集約表示へ変更 (2026-07-13)

複数サブフィールドを持つ Index（例: アンオースドロジカの `Logic` / `LogicAlt`、運命線探偵78の `Card`）の詳細ヒーローピルを、サブフィールドごとの個別ピルから「Index ルートごとに 1 ピル」へ集約した。

- **`pages/characters.js`**:
  - `collectIndexEntries()` の各エントリに `rootKey`（Index ルート名）を追加し、エイリアスIndex エントリにはルートラベル接頭辞を付ける前のテキストを `groupText` として保持。
  - 詳細ヒーローのピル生成を `rootKey` 単位のグループ描画に変更。複数エントリのグループは「ルートラベル（`$DefType` の `hashTag_JP/EN`）+ サブフィールド一覧」の集約ピル（`.pill--index-group`）として描画し、グループ内の直リンク可能エントリ（例: `Logic.Num`）でピル全体をリンク化する。1 エントリのみのグループ（スカラー Index 等）は従来どおりの単一ピル表示を維持。
  - サブフィールドの表示順は `$IndexDef` の typedef 宣言順（`$display.index.order` 指定があれば優先）とし、フィールド情報は `.pill__group-items` の 1 ユニットにまとめて、折り返し時の改行は「ルートラベルとフィールド情報の間」を優先させる（直リンク対象の選択は従来どおり優先度順）。
  - `asset-version` を `2026.07.13.3` へ更新。
- **`pages/characters.sass` / `pages/characters.css`**: `.pill--index-group` / `.pill__group-label` / `.pill__group-items`（フィールド情報の折り返しユニット）/ `.pill__group-item`（項目間は「・」区切り）を追加。
- **`tests/pages.characters.ui-output.test.js`**: UnauthedLogica（`Logic`/`LogicAlt` の 2 グループ集約・宣言順表示・直リンク keyPath）と NumberTales（スカラー Index の非グループ維持）の回帰テスト 2 件を追加。
- 確認: `npm test` 全件成功（28ファイル / 273件）。実ブラウザで UnauthedLogica（ニッキー）・FLInvestigator78（フェニクス）・NumberTales（1）の表示を確認。
- 一覧チップ・直リンク照合（`idx` / `idxKey`）・`_DBLink` 解決には変更なし（表示レイヤーのみの変更）。

### add/fix: Index 機能拡張（エイリアスIndex・Index辞書のルート合流/nullキー対応）とネストIndex二重ネスト修正 (2026-07-13)

アンオースドロジカの `DB_Primary`（`Model`）/ `DB_PrimaryMobs`（`Logic`）Index分割で顕在化した Index 解決不全を修正し、汎用のIndex機能を2点拡張した。

- **fix（実バグ）: `#Index` 正規化の二重ネスト**（`lib/data-common.js` の `TypeDefUtils.normalizeValueByTypeSpec()`）: ネストIndexのフィールド値を rootKey で二重に包んでいた（`Card: {Card:{Suit,...}}`）ため、ネストIndexを持つ全作品（運命線探偵78・パストダイヴァー・アンオースドロジカ等）で一覧チップ・詳細ピル・直リンク照合・辞書補完が黙って外れていた。フィールド値は「サブフィールドを直接持つオブジェクト」（`Card: {Suit, Num}`）を正とし、プリミティブは `{主キー: 値}` へ、旧二重ネスト形は unwrap する。UI 側 `collectIndexEntries()` にも旧形 unwrap 耐性を追加。
- **add: エイリアスIndex（汎用）**: `$DefType` トップレベルで `#Index` 型を宣言した field のうち、現在のDBで解決された `$IndexDef` の rootKey 以外を自動的に「エイリアスIndex」として扱う（例: `LogicAlt`）。形状は hashTag 一致の `$IndexDef*` → 現行 IndexDef の順で継承。enrich（正規化・辞書補完）、詳細ピル表示、直リンク（`idxKey=LogicAlt.Num` 等）に対応。`$display: { index: "none" }` で opt-out 可。`TypeDefUtils.collectIndexAliasDefs()` / `getWorkIndexAliasDefs()`（UI）を新設。
- **add: Index 辞書解決のルート合流フォールバック + null キー許容**（`EnrichmentProcessor.supplementIndexFieldFromVarsDef()`）: 辞書リストの解決を `$Def_<rootKey>.#List_<key>` → ルート `#List_<key>` → ルート `#Dict_<key>` の順にフォールバック（`Dictionaries/dict_*.json` + `compatListKey` の実行時合流がそのまま Index 辞書として機能する）。また、キー値 `null` のレコード（例: `Model: {ModelSeries: null}`）も辞書側に null キー行があれば解決できる（UI では表示のみ・直リンク識別には不使用）。
- **data: `data/Works_UnauthedLogica/Dictionaries/db_meta.json`**: `#Dict_ModelSeries` / `#Dict_LogicSeries` をカタログ登録（辞書本体 `dict_ModelSeries.json` / `dict_LogicSeries.json` は User 作成済み）。null キー行のラベル値は User 入力に委ねる。
- **`pages/characters.js`**: `pickPrimaryIndexSubDef()` に `#IndexListKey` のスコアを追加、詳細の汎用行からエイリアス field の二重表示を抑止、composite 直リンク生成から null キー/エイリアスエントリを除外。`asset-version` を `2026.07.13.1` へ更新。
- **`tests/enrich.index-alias-dict.test.js`（新規）**: 正規化・エイリアス収集・辞書フォールバック/null キー・実データ統合（UnauthedLogica / FLInvestigator78 回帰）の13テストを追加。
- 確認: `npm test` 全件成功（28ファイル / 271件）。実ブラウザで UnauthedLogica（両DB・エイリアス直リンク・辞書ラベル）、FLInvestigator78 / PastDivers / NumberTales / DestinyFoxRecords の一覧チップ・詳細ピル復帰を確認。
- 仕様詳細: `docs/schema-meta-processing.md` §3.5.2（エイリアスIndex）/ §3.5.3（辞書解決と null キー）。

### fix: NumberTales 666(リリス)/3x11 の AppearanceDetail 参考画像の参照切れを修正 (2026-07-12)

外見デザイン詳細（`AppearanceDetail.img_PNGName`）の参照とファイル実体の不一致3件を修正した。

- **`Images/DB_SelfSecondary/attr/numberMark/`**: `attr_numbertMark666-lot.png`（「numbertMark」打ち間違い）→ `attr_numberMark666-lot.png` にリネーム。
- **`db_SemiPrimary.json`（666 humanoid ブローチ）**: `attr_costumeItem666mp-brooch`（SelfSecondary 側にしか無い `mp` 付きファイル名）→ `attr_costumeItem666-brooch` に修正（画像は別DBフォルダから解決しない規約のため）。
- **`db_SemiPrimary.json`（3x11 emblem）+ 画像移動**: DB値 `attr_emblem3x11-brooch` を実ファイル名 `attr_emblem3x11-doubleBrooch` に修正し、`attr/costumeItem/` に誤配置されていた画像を `DesignElement`（`#Element_Emblem`）駆動の規約どおり `attr/emblem/` へ移動。
- **`tests/data.shape.test.js`**: `img_PNGName` の実ファイル存在チェックを db_Primary 限定から NT 全DB（Primary/Secondary/SemiPrimary/SelfSecondary）へ拡張（今回の3件はこの拡張で検出）。
- 確認: `npm test` 全件成功（27ファイル / 258件）。実ブラウザで 666-mp / 666 / 3x11 の参考画像が全件 HTTP 200 で解決されることを確認。

### fix: NumberTales `Costume` 辞書のカタログ未登録によるラベル未解決を修正 (2026-07-12)

`AppearanceDetail` エントリの衣装差分タグ（`usual` / `idol` 等）が生コードのまま表示されていた問題を修正した。辞書本体 `data/Works_NumberTales/Dictionaries/dict_Costume.json` は存在していたが、辞書カタログ（`Dictionaries/db_meta.json`）に `#Dict_Costume` が未登録だったため、実行時の `$VarsDef` 合流から漏れて `formatValueForDisplay` の `#DictIndex` 解決が失敗していた。UI/レンダラー側は無改修。

- **`data/Works_NumberTales/Dictionaries/db_meta.json`**: `#Dict_Costume`（`keyField: "Costume"` / `compatListKey: "#List_Costume"`）をカタログへ登録。
- **`tests/pages.characters.ui-output.test.js`**: `Costume` タグが辞書解決済みラベル（通常衣装/アイドル衣装）で表示され、生コード（usual/idol）が残らないことを検証する回帰テストを追加。
- 確認: `npm test` 全件成功（27ファイル / 255件）。実ブラウザで JP（通常衣装/アイドル衣装）・EN（Usual Costume / Idol Costume）両モードの表示を確認。

### improve: VRM 3Dビューアと subFields 系参考画像を2カラムレイアウト化 (2026-07-12)

キャラシートの縦方向の占有面積を抑えるため、VRM 3Dビューアカードと `AppearanceDetail` / `TailsUnit` エントリを横並びの flex 2カラム構造に変更した。

- **`lib/section-renders/vrmViewer.js`**: カードDOMを「ポスター画像（`.model-viewer__media`）+ 起動ボタン/3Dステージ/ヒント/エラー（`.model-viewer__body`）」の2カラムに再構成。3Dビューアはポスターの右隣に並ぶ。
- **subFields 系共通レイアウトクラスの新設**（`pages/characters.sass`）: `.subfield-entry` / `.subfield-entry__main` / `.subfield-entry__reference-image` を新設し、参考画像付きエントリを「テキスト情報（左）+ 参考画像（右・幅120pxの正方形サムネイル）」で描画する（狭幅時は wrap で縦積み）。field 固有クラス（BEM）に併せて付与する方式で、今後の renderer にも横展開可能。
- **`lib/section-renders/appearanceDetail.js` / `tailsUnit.js`**: エントリを `__main`（ヘッダー/属性/ノート）+ `__reference-image` に分離し、共通クラスを付与。レイアウト用インラインstyleはSASSへ移管。
- **`pages/characters.html`**: `asset-version` を `2026.07.12.3` に更新。
- **`tests/section-renders.vrmViewer.test.js`**: カードDOMの2カラム構造にテストを追従（既存の `.tailsunit__reference-image` 参照テストはクラス名維持により無改修）。
- 確認: `npm test` 全件成功（27ファイル / 254件）。ローカルHTTPサーバー上で実ブラウザ確認済み（3Dビューア起動・外見デザイン詳細・尻尾ユニットの右隣画像表示）。

### add: NumberTales VRMアバターの3Dビューア表示に対応 (2026-07-12)

`data/Works_NumberTales/VRMs/DB_Primary/corefolder/` に格納された VRM 3Dモデル（`.vrm` + 同名 `.png` サムネイル）を、キャラシート上で回転・拡大できる3Dビューアとして表示できるようにした。既存の `Images` 用パイプライン（`ImageProcessor`/ギャラリー描画、PNG専用に決め打ち）には一切手を入れず、`TailsUnit`（構造化データ + 専用 section-renderer + client側URL構築ヘルパー）と同じ設計パターンを踏襲することで、`lib/data-common.js`（enrich/SW共通処理）・Cloudflare Workers 側を無改修のまま UI 層だけで完結させた。three.js / `@pixiv/three-vrm` は「3Dビューアを起動」ボタン押下時にのみ動的 `import()` し、通常のページ閲覧やVRMを持たないキャラの表示では一切ロードしない。

- **`data/Works_NumberTales/DataBases/db_type.json`**: `Images` の直後に新規トップレベル `VRMs`（`corefolder_VRMPath`: `#VRMFilePath[]`）を追加。`$display: { sectionWrapper: "vrmViewerSection" }`。
- **`data/db_meta.json`（グローバル）**: `CreationWorks.#Works_NumberTales.$DetailLayout.subFields` に `"VRMs"` を追加。
- **`data/Works_NumberTales/DataBases/db_Primary.json`**: 該当4レコード（`Num: 4, 16, 20, 25`）に `VRMs.corefolder_VRMPath`（例: `["16/vrm_corefolder16"]`、拡張子なしファイル名規約は `corefolder_PNGPath` と同じ）を追加。
- **`lib/section-renders/vrmViewer.js`（新規）**: `CharacterSectionRendererRegistry` へ `vrmViewerSection` を登録。サムネイル即時表示 + 起動ボタン + 3Dステージのカードを描画し、ボタン押下時のみ three.js 一式を動的import、canvas がDOMから切断されたら自動でレンダリングループを停止・破棄する。
- **`pages/characters.js`**: `buildVrmAssetUrl(relPath, ext)`（`Images` ではなく `VRMs` 配下を組み立てる専用ヘルパー、`buildTailsUnitImageUrl` と同じ役割分担）を追加し、`renderStandaloneFieldSection` の helpers に配線。`lib/section-renders/vrmViewer.js` の import を追加。
- **`pages/characters.html`**: three.js / `@pixiv/three-vrm`（同梱・`pages/vendor/`）解決用の import map を追加。`asset-version` を更新。
- **`pages/vendor/`（新規）**: `three@0.185.1` / `@pixiv/three-vrm@3.5.5` の配布物を同梱（外部CDN非依存）。`THIRD_PARTY_NOTICES.md` にライセンス・更新方法を記載。
- **`pages/characters.sass`/`.css`**: `.model-viewer` 系のスタイルを追加。
- **`tests/data.shape.test.js`**: `VRMs.corefolder_VRMPath` の値規約・参照ファイル実在を検証するケースを追加。
- **`tests/section-renders.vrmViewer.test.js`（新規）**: `vrmViewerSection` の登録・`match()`・空配列時の `null` 返却・カードDOM構築（three.js未importで検証可能）を検証。
- 確認: `npm test` 全件成功（27ファイル / 254件）。Playwright + ローカルHTTPサーバーでの実ブラウザ確認まで完了（3Dビューア起動・マウス操作での回転・別キャラ遷移時のクリーンアップ・遅延ロード・VRM非保持キャラでの非表示）。詳細・発見した修正点（`buildVrmAssetUrl` のカテゴリフォルダ名欠落バグ）は `_work_in_progress/2026-07-12_progress_vrm-viewer.md` に記録。

### refactor(addon-ai-tag): `--apply-identitymotif` モードを撤去し `--apply-appearancedetail` を唯一の AI タグ再構築モードに (2026-07-11)

develop 側での `IdentityMotif` フィールド廃止（下記 refactor）を `addon-ai-tag` へ取り込みマージした際、`tools/patch-aihints.mjs` の `--apply-identitymotif` モード（`IdentityMotif` を正源として `AIHints` の AI タグ系を再構築する約650行のコード）が、正源フィールド自体の消失により全レコード `identitymotif-cleared`（AI タグ系を空にクリアする fallback）しか返せない「死んだモード」になっていたため、コードごと撤去した。放置すると誤って `--apply` 実行された場合に既存92件の `AIHints` が破壊されるリスクがあった。

- **`tools/patch-aihints.mjs`**: `--apply-identitymotif` のオプション解析・help文言・専用関数群（`classifyMotifEntry` / `synthesizeBaseColorFromMotif` / `buildAihintsFromIdentityMotif` / `applyIdentityMotifToAihintsInRecord`）・メイン処理分岐・サマリー集計を削除。`--apply-appearancedetail` モードとの共有ヘルパー（`normalizeMotifEntry` / 旧 `clearAihintsTagsForNoIdentityMotif`）は残し、後者は汎用名 `clearAihintsTagsForNoSource` にリネーム（`--apply-appearancedetail` 側が使っていた別名エイリアス `clearAihintsTagsForNoAppearanceDetail` は廃止し直接呼び出しに統一）。コメント中の「`IdentityMotif` の後継を見据えた並行モード」等の記述も、唯一のモードになった実態に合わせて整理。
- **`docs/ai-hints-usage.md`**: §9.8（`--apply-identitymotif` モード解説）を「廃止済み」の短い注記に置き換え、§9.9（`--apply-appearancedetail`）から「並行モード」「`IdentityMotif` 側は据え置き」等の古い記述を除去。
- **`tests/aihints.schema.test.js`/`tests/patch-aihints.tailsunit.test.js`**: もう存在しない `buildAihintsFromIdentityMotif`/`isStructuralOverride` への言及コメント・テスト名を実装の現状に合わせて更新（テストロジック自体は変更なし）。
- 確認: `node tools/patch-aihints.mjs --apply-identitymotif --dry-run` が `Unknown option` で拒否されることを確認。`--apply-appearancedetail --dry-run` は従来通り動作（`appearancedetail-applied` を正しく返す）。`npm test` 全件成功（270件）。

### refactor: NumberTales `NumberMarkLocation` / `IdentityMotif` を廃止し `AppearanceDetail` へ一本化 (2026-07-11)

両フィールドは `scripts/migrate-appearance-detail.mjs` により `AppearanceDetail`（`$Def_AppearanceDetail[]`）へ試験運用として並走追加されていたが、全該当95レコード（105レコード中）で移行済み（片方のみ持つレコードなし、移行漏れなし）を確認できたため、旧フィールドを廃止した。

- **`data/Works_NumberTales/DataBases/db_type.json`**: `NumberMarkLocation` フィールド宣言、専用型 `$Def_NumberMarkLocation` / `$Def_NumberMark`（他フィールド未使用）を削除。
- **`data/db_type.json`（グローバル）**: `IdentityMotif` フィールド宣言を削除。
- **`data/db_meta.json`（グローバル）**: `IdentityMotif` 専用型 `$Def_FormsMotif`（他フィールド未使用）を削除。
- **`data/Works_NumberTales/DataBases/db_Primary.json`**: 該当95レコードから `NumberMarkLocation` / `IdentityMotif` を削除（`scripts/migrate-remove-nummark-identitymotif.mjs` で実施。ファイル全体の独自インデント記法を壊さないよう、`JSON.stringify` 再シリアライズではなく行ベースの外科的削除で対応）。
- **`lib/section-renders/formsMotif.js`**: `formsMotifSection` レンダラーを削除（参照元フィールドの廃止に伴う）。
- **`pages/characters.js`**: 上記ファイルの `import` を削除。sectionWrapper未登録時のスキップ挙動を説明するコメント例を `IdentityMotif` から `AppearanceDetail` に更新。
- **`docs/wrapper-summary-registry.md`**: `formsMotifSection` の記載を除去。
- **`lib/section-wrapper-common.js`/`tests/section-wrapper-common.test.js`**: built-in section renderer 一覧コメントから `formsMotifSection` を除去。
- 確認: `npm test` 全件成功（243件。既存の無関係な1件失敗 `TailsUnit_PNGName` 拡張子欠落は今回変更前から発生していたため対象外、別課題として記録）。

### fix: SW 登録不能（importScripts 同一スコープでの `const` 再宣言）を修正 (2026-07-11)

`Works_Proxies` 統合（下記 refactor）の際に `lib/data-common.js` へ追加したトップレベル `const LEGACY_WORK_DIR_ALIASES` が、`lib/sw-common.js` 側の同名 `const` と衝突していた。Service Worker は `importScripts()` で両ファイルを**同一グローバルスコープ**へ読み込むため、`const` の同名再宣言は SyntaxError となり、`pages/`・`svc/`・`api/` の 3 つの SW すべてが「ServiceWorker script evaluation failed」で登録・更新不能になっていた（function 宣言同士の重複は classic script では合法＝後勝ちのため無害）。ブラウザは SW 更新失敗時に**古い SW を使い続ける**ため、既存利用者には「共通資料（`#Works_CommonReferences`）だけ 500/404 になる」という形で顕在化し（旧 SW は `Works_Dir` オーバーライド未対応のため `/data/Works_CommonReferences/...` へ直行して 404）、新規訪問者には SW 全機能が動かない状態だった。

- **`lib/data-common.js`**: 衝突していた `const` を `DATA_COMMON_LEGACY_WORK_DIR_ALIASES` へ改名（`resolveWorkDirName()` の function 重複による後勝ち上書き設計はそのまま維持）。
- **`tests/sw.importscripts-scope.test.js`（新設）**: 各 SW スコープ（`pages`/`svc`/`api` + 共通 lib 群）でトップレベル `const`/`let`/`class` のファイル間再宣言が無いことを検証する回帰テストを追加。
- 確認: `npm test` 全件成功（241件 + 新規3件）。実ブラウザで SW 再登録 → 共通資料の meta / DB 一覧 / レコード一覧 / 詳細表示 / Region8 代表画像の表示を確認。

### add: `data/References/`（全作品共通の辞書）と `data/GeneralImages/`（全作品共通の画像）を「共通資料」仮想作品として公開 (2026-07-11)

これまで表示専用の「shared layer 上乗せ」（各作品のReferences層DB表示に `data/References/db_type.json` を合流するだけ）でしか使われていなかったグローバル `data/References/`・`data/GeneralImages/` を、`#Works_CommonReferences`（表示名: 共通資料 / Common References）という仮想作品として、既存の `works/{work}/db/{dbName}` の仕組みでそのまま閲覧できるようにした。物理フォルダは一切移動せず（既存の shared layer 機構を壊さないため）、宣言的なオーバーライドで解決する設計。

- **`data/db_meta.json`（グローバル）**: `CreationWorks` に `#Works_CommonReferences`（`Works_Dir: "References"`, `Works_ImagesDir: "GeneralImages"`, `Works_Shared: true`）を新設。
- **`data/References/db_meta.json`**: 5つの `Databases.#Ref_*` エントリ全てに `DB_Layer: "References"` を追加。`#Ref_Region8` には特定レコードに紐づかないDB全体の代表画像として `DB_Image: "cnsp-map_region8.png"` を追加。
- **`data/References/db_type.json`**: `$IndexDef`（`Term_JP`）を新設（実データが自然キーとして使用している値）。
- **`data/db_type.json`（グローバル）**: `$MetaType.$Def_DatabaseCatalog.$DefType` に `DB_Image`（DB全体の代表画像ファイル名）を追加。
- **`lib/sw-common.js`**: `DataFetcher` に `getWorksDirOverrides()`/`resolveWorkDir()`（`Works_Dir` オーバーライドのTTLキャッシュ付き解決、既存 `WORK_CTX_CACHE` と同じ方式）と `fetchWorkBaseMeta()`（`DataBases/db_meta.json` が無ければ直下へフォールバック）を新設。`readWorkMeta`/`readWorkType`/`readRefMeta`/`readLocMeta`/`readDB`/`listWorkDBs` を更新し、`layer===workDir` の場合にレイヤーセグメントを畳み込む規則を追加（既存作品は非該当のため無影響）。`decorateDatabaseCatalogEntries()`/`buildWorkCatalogEntry()` に `DB_Image`/`Works_Shared` のpass-throughを追加。
- **`pages/characters.js`**: `resolveWorkDirName()` を `Works_Dir` オーバーライド対応に更新（シグネチャ不変）。新設 `resolveImagesRootOverride()`。`buildImagePath()`/`resolveImageStatically()` の画像パス組み立てを `imagesBase`（オーバーライドがあれば別ルート、無ければ従来通り `<wdir>/Images`）経由に統一。新設 `resolveDbCoverImageUrl()` を `renderSelectionMeta()` から呼び出し、DB概要欄に代表画像（`#meta-db-image`）を表示。`populateWorks()` は `Works_Shared:true` の項目を別 `<optgroup>` へ分離し、個別の創作タイトルと混同されないようにした。`renderReferenceConnectionsSection()` の `RelatedTerms` リンク先ハードコード（実在しない `'Glossary'` DBを指して常に壊れていた）を、新設した共通 `Vocabulary` DB（`#Works_CommonReferences`/`Vocabulary`）への参照に修正。
- **`pages/characters.html`/`.sass`/`.css`**: DB概要欄に `#meta-db-image`（`.meta-overview__cover`）を追加。`asset-version` を更新。
- **`pkg/cloudflare/worker.js`**: `getWorksDirOverrides()`/`resolveWorkDirWithOverride()` を新設し、`getWorkMeta()`（root フォールバック追加）・`resolveAndFetchDbFromR2()`（レイヤー畳み込み追加、現状ルーティングからは未使用のためコード整合性維持目的）に反映。
- **`pkg/cloudflare/scripts/migrate.mjs`**: `resolveWorkDirForMigrate()`/`readWorkBaseFile()` を新設し、D1投入（`dbs`/`records`テーブル）の作品別メタ・型定義読み込みに `Works_Dir` オーバーライドとroot フォールバックを反映。R2アップロード（`data/**/*.json` を無条件・再帰的にアップロードする既存実装）は変更不要（既にグローバルReferencesも対象に含まれていたため）。**副次発見の既存バグ修正**: `resolveIdxKey(undefined)` が既定値 `"Num"` を返すため `idxKey = resolveIdxKey(dbSpecificType) || defaultIdxKey` が常に `"Num"` に固定され、work-level `$IndexDef`（ネスト型）が事実上死んでいた（`--dry-run`で発覚: `FLInvestigator78`/`ShouArRiders`/`UnibyteLive` の D1 `records.idx_key` が常に誤って `'Num'`・`idx_value`が空文字になっていた）。`dbSpecificType ? resolveIdxKey(dbSpecificType) : defaultIdxKey` に修正し、正しくネスト型indexKey（`Card.Suit`/`BeastType.Beast`/`Letter.AlphaGen`等）が使われるようにした。
- 既知の制限（今回スコープ外、docsに明記）: サーバ/enrich側の画像解決（`lib/data-common.js`の`ImageProcessor`）はオーバーライド未対応（UIは独自解決のため実害なし）。Cloudflare Workers/D1側は他の実作品自体のReferencesレイヤーマージ（`readRefMeta`相当）に依然未対応（既存の別ギャップ）。`data/GeneralImages/Ref_Region8/cnsp-map_region8.png`はDB代表画像として今回対応、per-record画像としての追加対応は行っていない。
- **`tests/sw.db-layer-routing.test.js`**: `Works_Dir`オーバーライド解決・root フォールバック・レイヤー畳み込みの検証テストを追加。
- **`tests/data.shape.test.js`**: `Works_Dir`/`Works_ImagesDir`/`Works_Shared`・5つの`#Ref_*`エントリの`DB_Layer`・`$IndexDef`の存在検証テストを追加。
- **`tests/pages.characters.ui-output.test.js`**: `resolveWorkDirName`/`resolveImagesRootOverride`のオーバーライド反映、`populateWorks()`の`<optgroup>`分離、`RelatedTerms`リンク先修正の検証テストを追加（既存1件は新しいリンク先に合わせて更新）。
- **`docs/api-sw-spec.md`**: §5.5（新設）に本機構の全体仕様を追記。§3.3/§5.1/§5.2/§7にも関連箇所を追記。
- **`docs/schema-meta-processing.md`**: §2.3/§4.1/§4.3に`Works_Dir`/`Works_ImagesDir`/`Works_Shared`/`DB_Image`/レイヤー畳み込み規則を追記。
- 確認: `npm test` 全件成功（226件）。

### refactor: `Works_Proxies` を `Works_DestinyFoxRecords` へ統合 (2026-07-11)

「運命線狐の記録（フィジカル9）」（`Works_DestinyFoxRecords`）と「ラジアン代理」（`Works_Proxies`）はどちらも作者の近況報告用の作品で、既に `AnotherRegions_DBLink` で相互クロスリンクされていた（DFRの `Unit:"rad"` レコード ⇔ Proxiesの `Generation:2` レコードが同一人物「二春」を指す）。運用上1タイトルにまとめた方が見やすいという方針のもと、`Works_Proxies` を `Works_DestinyFoxRecords` の `Proxy` DB として物理統合した。従来2つの別Worksとして扱っていた理由は `$IndexDef`（Unit=物理単位 vs Generation=代理世代）の型・意味が異なるためで、`$IndexDef` は Work単位に1つしか持てない設計だったため、まず DB単位の上書きを可能にするアーキテクチャ拡張から着手した。

- **`data/db_type.json`（グローバル、変更なし）/ 作品別 `db_type.json`**: `$IndexDef` はサイドカーキー `$IndexDef_<DbNorm>`（例: `$IndexDef_Proxy`）でDB単位の上書きを宣言できるようにした（`pkg/cloudflare/scripts/migrate.mjs` の既存の `$IndexDef_${dbNorm}` 命名規則に合わせた）。未宣言のDB/作品は常に work既定の `$IndexDef` にフォールバックするため、既存9作品は無変化。
- **`lib/data-common.js`**: `EnrichmentProcessor.resolveIndexDefForDb(ctx, dbName)` を新設し、`enrichRecords()`/`searchRecords()`/`normalizeRecordByTypeDef()` の `#Index` 解釈すべてで共通に使用。あわせて `resolveWorkDirName()` に旧作品名エイリアス（`Proxies` → `Works_DestinyFoxRecords`）を追加（SW実行時は `importScripts` の読み込み順でこのファイルの定義が最終的に有効になるため、`lib/sw-common.js` 側の同名関数だけでなく必ずここにも同じ変更が要る）。
- **`pages/characters.js`**: `getWorkIndexField(workKey, globalMeta, dbName)` に第3引数を追加しDB固有Indexを解決。`resolveWorkDirName()` にも同エイリアスを追加。`ISSUE_REPORT_WORK_LABELS` から `Proxies` エントリを削除。起動シーケンスに `?work=Proxies` 直リンク互換シム（`DestinyFoxRecords`/`Proxy` へ読み替えて `history.replaceState` でURL正規化）を追加。
- **`lib/sw-common.js`**: `resolveWorkDirName()` に同エイリアスを追加（多層防御）。`buildDefaultDatabaseCatalogLabels()` の到達しないプリセットキー `Proxies` を実際のDB名 `Proxy` に是正。
- **データ統合**: `data/Works_Proxies/**` を `data/Works_DestinyFoxRecords/**` へ移動・マージ（`Images/DB_Proxy/`, `DataBases/db_Proxy.json`, `Dictionaries/dict_Formation.json` の `orbify` エントリ, `Localization/trans_PersonName.json`/`trans_Rank.json`, `References/ref_Vocabulary.json` 等）。`AnotherRegions_DBLink` は同一Work内リンクとなったため `_Work` 指定を削除。`data/db_meta.json` から `#Works_Proxies` を削除。グローバル `data/Localization/trans_*.json` の `Scope` 配列に残っていた `Works_Proxies` も整理。`data/Works_Proxies/` は削除。
- **`tests/enrich.indexdef.perdb.test.js`（新規）**: `$IndexDef_<DbNorm>` サイドカー解決の単体テスト（既存9作品の後方互換を実データで確認）。
- **`tests/legacy-work-alias.test.js`（新規）**: 旧 `Works_Proxies` → `Works_DestinyFoxRecords` ディレクトリエイリアスの単体テスト。
- **`tests/enrich.dblink.jump.merge.test.js`**: 統合後の同一Work内 `AnotherRegions_DBLink`（`_Work` 省略）マージの実データ回帰テストを追加。
- **`tests/pages.characters.ui-output.test.js`**: `Works_Proxies` 参照パスを `Works_DestinyFoxRecords` へ更新。
- **`tests/data.shape.test.js`**: `Works_Proxies` フォルダの非存在、`$IndexDef_Proxy` 宣言、`#DB_Proxy` カタログ登録を明示的にアサートするテストを追加。
- **`docs/schema-meta-processing.md`**: §3.5.1（新設）にサイドカーキー方式を追記。
- 確認: `npm test` 全件成功（233件）。`OldTitles`/`Works_Summary` への統合履歴文言の追記は creative content のため見送り、User確定待ち。

### add: `#PNGFilePath`/`#PNGFileName` 画像フィールド専用のDB/Work横断参照 `_DBCrossLinkPath` を新設 (2026-07-11)

`../../DB_SemiPrimary/...` のような手書き相対パス（ブラウザのURL正規化に依存した非公式な回避策で、同一作品内のDBまたぎしかできず、SW/enrich側の `ImageProcessor.resolveImagePath()` では別のバグにより `Images/` セグメントが欠落する）を廃止し、`_DBLink` を参考にした画像パス専用の軽量な宣言的機構 `_DBCrossLinkPath` を新設した。`_DBLink`（対象レコードをインデックスで検索してフィールド値を穴埋めするレコード参照機構）とは異なり、`_DBCrossLinkPath` は対象Work/DBの画像フォルダ内の相対パスを直接指すだけで、対象レコードの検索・照合を一切行わない。

- **`data/db_type.json`（グローバル）**: `$Def_DBLinkRef` の直後に `$Def_DBCrossLinkPath`（`_DB`〈必須〉/`_Work`〈省略可〉/`_Field`〈省略可〉/`_IsoPath`〈必須・`#PNGFilePath`〉）を新設。`_DB`/`_IsoPath` は自動解決が困難なため必須、`_Work`/`_Field` は明確なデフォルト（現在Work／wrapperが出現したフィールド名）があるため省略可とした。
- **`lib/section-renders/dbcrosslinkpath.js`（新規）**: `_DBCrossLinkPath` wrapper の判定・値抽出・解決を行うクライアント側ヘルパー。`_DBLink` 系（`dblink.js`）と異なり対象レコードの検索を行わないため、fetch/セッションキャッシュ/曖昧一致ガード/`isPrivate`レコード除外は不要。`CharacterSectionRendererRegistry` には登録せず `globalThis.DBCrossLinkPathResolver` として直接公開。
- **`pages/characters.js`**: `resolveImageValueToUrl()`（新規共通ヘルパー）を追加し、`buildImageGallery()`/`resolveImageFromFields()` の両方から呼び出すよう統一。値が `_DBCrossLinkPath` wrapper ならターゲットWork/DBの `folderHint` を解決して絶対パスを構築、通常の文字列なら従来通り `buildImagePath()` を使う。`buildImageGallery`/`loadMoreImages` を `async` 化（対象Workの typedef/meta 取得が非同期のため）。ターゲットが `Works_Hidden`/`DB_Hidden`（`isCrossLinkTargetHidden()`）の場合は解決しない。
- **`lib/data-common.js`**: `EnrichmentProcessor` に `isCrossLinkTargetHidden()`/`resolveDbCrossLinkPathEntry()`/`resolveDbCrossLinkPathImages()` を追加。`enrichRecords()` のステップ3（画像情報処理）で `_enrichment.images` へ**追記のみ**（`Images.*` の生値は書き換えない、`ImageProcessor` と同じ非破壊方針）。新規トップレベル関数 `buildCrossLinkImageAbsolutePath()`（既存 `ImageProcessor.resolveImagePath()` の「値にスラッシュを含む場合 folderHint を付与しない」既知バグを踏襲せずゼロから構築）/`findDbEntryInWorkMeta()` を追加。**既存の `_DBLink` の「別DBからは画像フィールドを埋めない」ルール（`allowImages` ゲート）・`ImageProcessor.resolveImagePath()` の既知バグには一切手を加えていない**（後者は今回スコープ外で意図的に未修正のまま残置）。
- **`data/Works_NumberTales/DataBases/db_Primary.json`**: Num=22「22(フジ)」の `Images.arts_PNGPath[3]` を、手書き相対パス `"../../DB_SemiPrimary/arts/corefolders/autumnMoon/art_autumnMoon2025"` から `{ "_DBCrossLinkPath": { "_DB": "SemiPrimary", "_IsoPath": "corefolders/autumnMoon/art_autumnMoon2025" } }` へ移行（参照先: `db_SemiPrimary.json` Num="3x11"「トレッド」と同一画像）。`data/Works_NumberTales/References/ref_Reference.json` の類似の `../../` 使用箇所（`#PNGFileName[]` 型・Referencesレイヤー→General、型/レイヤーとも異なる別ケース）は今回のスコープ外として現状維持。
- **`tests/enrich.dbcrosslinkpath.test.js`（新規）**: 同一Work/別DB解決、別Work解決、`_DB`/`_IsoPath` 欠落時の解決失敗、`_Field` 省略時デフォルト/明示指定、`Works_Hidden`/`DB_Hidden` 非公開制御、未宣言フィールドへの安全策ガードを検証。
- **`tests/data.shape.test.js`**: `$Def_DBCrossLinkPath.$DefType` の宣言（フィールド名・`_DB`/`_IsoPath` の必須性）を検証するテストを追加。
- **`docs/api-sw-spec.md`**: §8.3（新設）に `_DBCrossLinkPath` の仕様（ラッパー形状・`_DBLink` との違い・`Works_Hidden`/`DB_Hidden` の尊重・`_enrichment.images` への追記のみで非破壊）を追記。
- **`docs/schema-meta-processing.md`**: `#PNGFileName`/`#PNGFilePath`/`$subfolder` の既存段落に `$Def_DBCrossLinkPath` の導入を追記。
- 確認: `npm test` 全件成功（218件）。

### add: `TailsUnit` に参考画像フィールドを追加 + 新スキーマ属性 `$subfolder` を新設 (2026-07-10)

`$Def_TailsUnit` に、複雑な `Branches`/`LayoutDirection` 構造（特に分岐配置）をテキストだけでは伝えにくい11キャラクター分の参考画像を紐付けられるようにした。あわせて、この画像フィールドを typedef 駆動の画像抽出（`indices.imagePathHints`）が発見できるよう、根本原因だった名前付き `$Def_*` 型参照の未解決問題を修正した。

- **`data/Works_NumberTales/DataBases/db_meta.json`**: `$Def_TailsUnit.$DefType`（`LayoutDirection` と `Note_JP` の間）に `TailsUnit_PNGName`（`$type: "#PNGFileName|#Null"`）を追加。新設した `$subfolder`（`"attr/tailsUnit"`）で画像フォルダを明示宣言（`_PNG` 接頭辞からの自動推測より優先）。
- **`data/db_meta.json`（グローバル）**: `CreationWorks.#Works_NumberTales.$DetailLayout.subFields` に `TailsUnit` を追加。これにより `TailsUnit` は「1項目1箇所の原則」で `basicFields`（基本情報テーブルの一行サマリー）から外れ、`AppearanceDetail` と同様の専用折りたたみセクション（`尻尾ユニット`）として全属性＋参考画像付きで表示されるようになった。
- **`lib/data-common.js`**: `TypeDefUtils.buildImagePathHints()` を拡張。(1) フィールドの `$subfolder` 宣言があれば `inferFolderHintFromKey()` の正規表現推測より優先する新しい汎用スキーマ属性として対応。(2) `"$Def_TailsUnit[]"` のような名前付き型参照文字列を `CharacterValueWrapperRegistry.helpers.resolveTypeDefEntries()`（既存の公開ヘルパーを再利用）経由で解決し再帰的に辿るようにした。従来はインラインの入れ子配列（`$type` が配列）しか展開できず、`$Def_AppearanceDetail.img_PNGName`（既存宣言だが未接続のまま放置されていた先例）や `$Def_TailsUnit` 内の画像フィールドが typedef 駆動の画像抽出から漏れていた根本原因を解消した。副作用として、全作品で共有する `$Def_AppearanceDetail.img_PNGName` も `indices.imagePathHints`/`imageFields` に現れるようになる（実データは null のため実害なし）。
- **`pages/characters.js`**: `extractImageFields()`（詳細画面上部の汎用ギャラリー）の2箇所のフィールドspec構築でも `$subfolder` を優先するよう統一。`renderStandaloneFieldSection` 周辺に `buildTailsUnitImageUrl`（`TailsUnit_PNGName` 専用のURL構築、`buildImagePath`/`resolveWorkDirName` を再利用）を追加し、`context.helpers` 経由で `lib/section-renders/tailsUnit.js` へ供給。
- **`lib/section-renders/tailsUnit.js`**: `tailsUnitSection.render()` で `TailsUnit_PNGName` があれば、スキーマの `$subfolder` を `resolveTypeDefEntries` で解決した上でURLを構築し、既存の `createGalleryImageItem`（ライトボックス拡大表示対応）でサムネイル表示するよう拡張。
- **`data/Works_NumberTales/Images/DB_Primary/attr/tailsUnit/`（新規）**: `.private/`（未追跡の作業用フォルダ）に置かれていた参考画像11枚（`attr_tailsUnit{Num}.png`、Num: 4/6/16/23/39/49/57/61/73/85/93）を移動・追跡開始。
- **`scripts/backfill-tailsunit-image.mjs`（新規）**: `db_Primary.json` の対象11レコードへ `TailsUnit_PNGName` を機械的に付与する一回限りのバックフィルスクリプト（dry-run既定・`--write`で反映）。
- **`tests/data.shape.test.js`**: `$Def_TailsUnit` のフィールド名・`$subfolder` 宣言の検証、対象11件のデータ・画像ファイル存在確認テストを追加。
- **`tests/pages.characters.ui-output.test.js`**: `TailsUnit` が専用セクションとして描画され基本情報テーブルとは重複しないこと、参考画像がある/ない場合双方の描画確認テストを追加（既存2件は新しいセクション構成に合わせて更新）。
- **`tests/enrich.wrapper-summaries.test.js`**: 名前付き `$Def_*` 参照内の画像フィールド解決、および `$subfolder` が `_PNG` 接頭辞推測より優先されることを検証するテストを追加。
- 確認: `npm test` 全件成功（207件）。

### fix: `addon-ai-tag` の AIHints 耳タグ生成を、尻尾形状からの推測から実際の耳データへ追従 (2026-07-08)

`develop` ブランチで「耳の形状」が `AppearanceDetail[].DesignElement:"#Element_Ear"` の `vdict_EarShapeType`（`$EnumDef_EarShapeType`、`TailShapeType` とは独立した軸として work-local 整備）へ改名・整理された（`develop` → `addon-ai-tag` マージ済み）。これに伴い、`tools/patch-aihints.mjs` の `--suggest` モードが使っていた暫定コード（`isEarBearingAnimalWord`: 尻尾形状の allow-list から耳を「推測」していた）を、実際の耳データを読む正しい実装へ置き換えた。

- **`tools/patch-aihints.mjs`**: `isEarBearingAnimalWord`（尻尾形状 allow-list による推測）を削除し、新関数 `resolveEarShapeLabel(record, varsDef)`（`record.AppearanceDetail[]` から `#Element_Ear` エントリを探し `vdict_EarShapeType` を `$EnumDef_EarShapeType` で解決。尻尾形状からの推測は行わない）に置き換え。`buildSuggestedCorefolderForm`/`buildSuggestedHumanoidForm`/`buildSuggestedScaffold`/`buildNegativeVisuals` の耳タグ・耳除外ロジックを全てこの実データ源に追従させた。実データ無し（`#Element_Ear` エントリが存在しない）場合は `TODO: ear type (no AppearanceDetail #Element_Ear entry found)` と正直に表示し、尻尾形状からの誤った推測はしない。
- **確認された実害**: Num:11（Nekomata尻尾・実際はCat耳）で検証したところ、旧allow-list実装は「nekomata ears」という誤ったタグを生成していた（allow-listが `/^(fox|cat|nekomata|dog)/i` で「nekomata」にマッチしてしまうため）。新実装では実データ通り「cat ears」を正しく生成することを確認。
- **`tests/patch-aihints.tailsunit.test.js`**: `resolveEarShapeLabel` の変換結果を検証するテストを追加（狐耳・猫耳・エントリ無し・複数エントリのケース）。
- 確認: `npm test` 全件成功（220件）。`--suggest` モードを NumberTales Primary 全105件に dry-run 実行し例外なし。Num:11 に実 `--apply` して尻尾（nekomata）と耳（cat）が正しく独立して生成されることを確認 → revert。

### fix: `addon-ai-tag` の AIHints 生成ロジックを新しい構造化 `TailsUnit` に追従 (2026-07-08)

`addon-ai-tag` ブランチの AIHints 生成 CLI ツール `tools/patch-aihints.mjs` が、`develop` で構造化型へ移行済みの `TailsUnit`（旧: 自由記述文字列）に未追従で、渡すと常に `null` を返し尻尾関連の生成内容が空・ゴミ文字列化する状態だったのを修正。

- **`tools/patch-aihints.mjs`**: `parseTailsUnit(tailsUnit, varsDef)` を `TailsUnit[0]`（先頭エントリ）から `TailShapeType`/`Count`/`Segment`/`Branches`/`LayoutDirection` を構造的に読み取る実装へ全面書き換え（`$EnumDef_TailShapeType`/`$EnumDef_Laterality` は既存の `resolveEnumLabelEN`/`loadMergedVarsDef` を再利用して解決）。`buildTailDescription` を新形状に追従、新関数 `buildTailBundleDescription` を追加し、シルエット説明テンプレを `Branches[]`/`LayoutDirection` の実データから TODO なしで具体的に自動生成するよう改善。`unit`（feather/blade 区別）は新スキーマに概念が存在しないため廃止。耳タグ（`"fox ears"` 等）は Fox/Cat/Nekomata/Dog 系統のみに限定し、他形状は暫定的に既存の TODO フォールバックへ委ねる（正式な切り分けは `develop` 側の DB/スキーマ調整で対応予定）。死んだ `ELEMENT_CATEGORY` エントリ（`#Element_TailsUnit`、対応する `AppearanceDetail` enum 値が既に削除済みのため到達不能）を削除。
- **副次的なバグ修正**: `tools/patch-aihints.mjs` 冒頭の shebang 行（`#!/usr/bin/env node`）が、Windows 環境の CRLF 改行と組み合わさると Vite/Vitest の SSR モジュール変換で `SyntaxError` を起こす潜在バグを発見（このファイルを import するテストがこれまで存在せず未発見だった）。実行は常に `node tools/patch-aihints.mjs ...` 形式のためshebangは不要と判断し削除。
- **`.github/prompts/aihints-fill.prompt.md`** / **`docs/ai-hints-usage.md`**: 旧フラット文字列前提の「TailsUnit 変換早見表」等を、新しい構造化フィールドの読み方（enum 辞書解決込み）の説明に更新。
- **`tests/patch-aihints.tailsunit.test.js`（新規）**: `parseTailsUnit`/`buildTailDescription`/`buildTailBundleDescription` の変換結果を検証するテストを追加。
- 確認: `npm test` 全件成功（207件）。dry-run（`--suggest`/`--fill-todos`/`--apply-identitymotif`/`--apply-appearancedetail`）を NumberTales Primary 全105件に対して実行し例外なし。1件（Num:12）に対する実 `--apply` → `git diff` 目視確認 → revert、および `--fill-todos` の重複挿入防止（冪等性）を2回連続適用で確認 → revert。

### refactor: NumberTales 耳の形状 `EarType` を `EarShapeType` へ改名・work-local化 (2026-07-08)

`AppearanceDetail[].DesignElement:"#Element_Ear"` の `vdict_EarType`（グローバル `$EnumDef_EarType`、Fox/Catの2値のみ）を、命名を `TailShapeType` と揃えた `vdict_EarShapeType`（`$EnumDef_EarShapeType`）へ改名し、NumberTales work-local `db_meta.json` へ移設した。尻尾形状（`TailShapeType`）と耳の形状は完全に独立した軸として扱う方針（尻尾形状からの導出はしない）。実データ調査の結果、既存の全92件の耳エントリは Fox/Cat の2値で100%カバーされているため、語彙（enum値）の拡張は行っていない（Scorpion/Bud等「耳」概念の無い形状の代替語彙はUser自身の今後の創作判断であり、今回は作らない）。

- **`data/db_meta.json`（グローバル）**: `$EnumDef_DesignAttrLabel.#DesignAttr_Ear.$fields` を `["vdict_EarShapeType", "about_JP", "about_EN"]` に更新。`$EnumDef_EarType` を削除。`#Element_Ear`（`$EnumDef_DesignElement`）自体は他作品も使う共有インフラのためグローバルのまま変更なし。
- **`data/Works_NumberTales/DataBases/db_meta.json`**: `General.$VarsDef` に `$EnumDef_EarShapeType`（`#EarShapeType_Fox`/`#EarShapeType_Cat`、ラベル文言は旧 `EarType_JP`/`EarType_EN` から変更なしで転記）を新設。
- **`scripts/migrate-eartype-to-earshapetype.mjs`（新規）**: `db_Primary.json`（`#Element_Ear` が存在する唯一のファイル）の `vdict_EarType` キー・値を `vdict_EarShapeType` へ機械的に改名する一回限りの移行スクリプト（dry-run既定・`--write`で反映）。91レコード・92件のAttrs行に適用。旧キーの並走維持はしない（値の意味を保つ単純改名のため、通常方針「既存フィールドは削除せず並走追加」の明示的な例外）。
- **`lib/section-renders/appearanceDetail.js`**: 変更なし（`vdict_{DictName}` から動的に `$EnumDef_{DictName}` を解決する規約駆動実装のため、改名・work-local化ともにコード変更不要）。
- **`tests/data.shape.test.js`**: `EarShapeType schema` テスト群を追加（work-local宣言確認・グローバル側の完全移設確認・全Attrs行が新キーを使うことの確認）。
- 確認: `npm test` 全件成功（199件）。

### add: `AppearanceDetail` の `DesignElement` 廃止を宣言する汎用機構 `SupersededDesignElements` を新設 (2026-07-08)

`AppearanceDetail[].DesignElement` の値を専用フィールドへ移行（廃止）した際に、作品別 `db_meta.json` で宣言的に示せる機構を新設した。`TailsUnit`（`#Element_TailsUnit` → `TailsUnit`）移行時はこの機構が無く、テスト・ドキュメント・`addon-ai-tag` 側のAIHintsツールで個別の手作業クリーンアップが必要になった反省を踏まえる。**データ移行は発生せず、既に完了済みのTailsUnit移行を遡って文書化するのみ**。

- **`data/db_type.json`（グローバル）**: `$MetaType.$Def_SupersededDesignElement` を新設（`DesignElement`/`SupersededByField`/`SupersededByType`/`SupersededDate`/`Note_JP`/`Note_EN`）。既存の `$Def_DatabaseCatalog` と同じ「型はグローバル宣言、データは作品別」パターン。
- **`data/Works_NumberTales/DataBases/db_meta.json`**: 新規トップレベル `SupersededDesignElements` に `#Element_TailsUnit → TailsUnit`（2026-07-07完了分）の1件を追加。
- **`tests/data.shape.test.js`**: 従来ハードコードされていた「`#Element_TailsUnit` を使うAppearanceDetailが無いこと」のテストを、`SupersededDesignElements` を読む汎用テストに置き換え。将来別の `DesignElement` を廃止する際は、この配列へ1行追加するだけでテストが自動追従する。
- **`docs/schema-meta-processing.md`**: §2.4/§3.6/§4.8（新設）/§7.6（新設）に本機構の説明を追記。
- 確認: `npm test` 全件成功（199件）。

### add: `TailsUnit` に `LayoutDirection`（分岐の方向性）フィールドを追加 (2026-07-08)

`$Def_TailsUnit` に `LayoutDirection`（`{LayoutFrom, LayoutTo}`、`$EnumDef_Laterality` 参照）を追加し、元の `TailsUnit_JP` にあった「上から下に向かって」「中央から周辺に向かって」のような全体の方向性を構造化した（`Branches[]` の各要素は個別の `Laterality` を持つのみで、段に位置語が無い場合は方向情報が失われていたのを補う）。

- **`data/Works_NumberTales/DataBases/db_meta.json`**: `$Def_TailsUnit.$DefType` に `LayoutDirection`（`Branches` の直後、`Note_JP` の直前）を追加。
- **`lib/section-renders/tailsUnit.js`**: `formatLayoutDirection()` を追加し、`tailsUnitSummary`/`tailsUnitSection` の両方で方向句（JP: 「○○から○○に向かって」/ EN: "From ○○ to ○○"）をBranch内訳の直前に表示するよう更新。
- **`scripts/backfill-tailsunit-layoutdirection.mjs`（新規）**: `db_Secondary.json`/`db_SelfSecondary.json`（narrative形式が存在する2ファイルのみ）の既存 `Branches[]` データから `LayoutDirection` を逆算・付与する一回限りのバックフィルスクリプト（dry-run既定・`--write`で反映）。計44件（22件×2ファイル）に適用。大半は `Branches` 先頭/末尾の `Laterality` から自動導出、8パターン（個別の段の位置語とヘッダ方向語が食い違うケース）は本セッション内での精査記録に基づき直接指定。
- **`tests/data.shape.test.js`** / **`tests/pages.characters.ui-output.test.js`**: `LayoutDirection`/`LayoutFrom`/`LayoutTo` の型宣言・命名規約テストと、方向句の描画確認テストを追加。
- 確認: `npm test` 全件成功（190件）。

### refactor: NumberTales `TailsUnit` を専用構造化型へ移行（`AppearanceDetail` からの離脱） (2026-07-07)

**破壊的変更（例外的にフィールド削除を伴う）**: 尻尾の形状情報を、汎用カタログ `AppearanceDetail[]`（`DesignElement:"#Element_TailsUnit"`）から独立した専用typedef `TailsUnit`（`$Def_TailsUnit[]`）へ全面移行した。旧 `TailsUnit_JP`/`TailsUnit_EN`（自由記述）と、AppearanceDetail 側の `#Element_TailsUnit` エントリは削除（このリポジトリの通常方針「既存フィールドは削除せず並走追加」の明示的な例外）。

- **`data/Works_NumberTales/DataBases/db_meta.json`**:
  - `General.$VarsDef` に `$Def_TailsUnit`（`TailShapeType`/`Count`/`Segment`/`Branches`/`Note_JP`/`Note_EN`）と `$Def_TailsUnitBranch`（`Laterality`/`TailCount`/`ClusterCount`）を新設。`$display:{wrapper:"tailsUnitSummary", sectionWrapper:"tailsUnitSection"}`。
  - `$EnumDef_DesignElement` から `#Element_TailsUnit` を削除（AppearanceDetail側では使用しなくなったため）。
- **`data/Works_NumberTales/DataBases/db_type.json`**: `TailsUnit_JP`/`TailsUnit_EN` を `TailsUnit`（`$Def_TailsUnit[]|#Null`, `$display:{section:"profile", sectionWrapper:"tailsUnitSection"}`）に置き換え。
- **`lib/section-renders/tailsUnit.js`（新規）**: `tailsUnitSummary`（一行サマリー wrapper）と `tailsUnitSection`（標準セクションレンダラー）を自己登録。`pages/characters.js` へ import 追加。
- **`scripts/migrate-appearancedetail-to-tailsunit.mjs`（新規）**: 既存の `AppearanceDetail` Attrs（Shape/Count/Segment/Branch）を新shapeへ機械的変換し、旧フィールドを削除する移行スクリプト（dry-run既定・`--write`で反映）。対象4ファイル計180レコード（`db_Primary.json` 97 / `db_Secondary.json` 37 / `db_SemiPrimary.json` 9 / `db_SelfSecondary.json` 37）に適用済み。
- **`scripts/migrate-appearance-detail.mjs`**: `fromTailsUnit()`（TailsUnit_JP/EN → AppearanceDetail への旧変換）を削除。
- 削除: `scripts/migrate-tailsunit-appearancedetail-secondary.mjs`（前回セッションで作成した TailsUnit→AppearanceDetail 方向の移行スクリプト。今回の方向転換により用済み）。
- **`docs/localization-en-rules.md`** / **`docs/jp-notation-rules.md`**: `TailsUnit_EN` 固有の自由記述翻訳ルール（§3-2）を、`$Def_TailsUnit` 構造化型の説明（辞書ベースの自動生成に置き換わり、レコード単位の翻訳は不要）に更新。
- **`tests/pages.characters.ui-output.test.js`** / **`tests/data.shape.test.js`**: `TailsUnit`/`tailsUnitSection` の描画確認テストと、`$Def_TailsUnit`/`$Def_TailsUnitBranch` の型宣言・命名規約テストを追加。
- 確認: `npm test` 全件成功（既知の無関係な1件を除く）。

### add/fix: AppearanceDetail に `Costume` フィールド新設・BodyPart enum拡張・NumberTales Primary データ修正 (2026-07-06)

- **`data/db_meta.json`**:
  - `$Def_AppearanceDetail.$DefType` に `Costume`（`#DictIndex|#Null`, `$dict: "Costume"`）を新設。衣装バリエーション（例: 通常/ヲタク/アイドル/巫女）を、`value_JP/EN` 内の丸括弧注記だけでなく構造化フィールドとしても表現できるようにした（既存の丸括弧注記は互換のため残置）。
  - `$EnumDef_DesignBodyPart` に `#BodyPart_Interchangeable`（付け替え可能・手持ち小道具用）と `#BodyPart_FaceMaking`（フェイスメイク）を追加。
- **`data/Works_NumberTales/Dictionaries/dict_Costume.json`（新規）**: `usual` / `otaku` / `idol` / `miko` の4値。
- **`lib/section-renders/appearanceDetail.js`**: `resolveCostumeLabel()`（`resolveFormationLabel()` と同パターン）を追加し、`Costume` をヘッダータグとして表示するよう拡張。
- **`data/Works_NumberTales/DataBases/db_Primary.json`**: P1タスク（AppearanceDetailデータ整備）の残件処理。
  - Num 8: JP/EN値コピペ起因の誤り修正（Expression要素のEN値がVRゴーグル要素のものになっていた）。
  - Num 32: Emblem要素に混在していたExpression内容を分離、フェイスメイク該当箇所へ `#BodyPart_FaceMaking` を付与。
  - Num 60: JP/EN値のローテーションずれ4箇所を修正、Expression/CostumeItem混在エントリを分割、衣装別エントリへ `Costume` を付与、「2パターンの衣装」プレースホルダーを削除。
  - Num 61: 衣装別エントリへ `Costume` を付与、プレースホルダー削除、フェイスメイク該当箇所へ `#BodyPart_FaceMaking` を付与。
  - Num 35: 巫女衣装エントリの `BodyPart` 不足を補完（胸・腰を追加）、小道具（御幣）へ `#BodyPart_Interchangeable` を付与、`Costume` 付与、プレースホルダー削除、フェイスメイク該当箇所へ付与。
  - Num 16/18/23/34/53/71/81/99: 同一パターン（丸く剃られた眉・頬の横線メイク）のフェイスメイク該当箇所へ `#BodyPart_FaceMaking` を一括付与（計8箇所）。
- 確認: `npm test`（22 files / 178 tests passed）。ローカルHTTPサーバー + Playwright でNum 35詳細表示を目視確認し、`Costume`（usual/miko）・`FaceMaking`・`Interchangeable` タグの表示とコンソールエラー無しを確認。

### refine: カレンダー(ICS/Google 同期)へ作品色・2/29 平年対応・説明欄の和文統一を追加 (2026-07-04)

- **`data/db_type.json`（$MetaType.$Def_CreationWorkCatalog）**: `CalendarColorId`（カレンダー色ID, `#String|#Null`, internal）を宣言。
- **`data/db_meta.json`（CreationWorks）**: 全9作品へ `CalendarColorId`（Google イベント色 1〜11）を設定（NumberTales=7 Peacock, FLInvestigator78=3 Grape, ShouArRiders=6 Tangerine, UnibyteLive=4 Flamingo, SinisterChangingGirls=11 Tomato, UnauthedLogica=8 Graphite, PastDivers=10 Basil, DestinyFoxRecords=5 Banana, Proxies=1 Lavender）。
- **`tools/build-calendar-ics.mjs`**:
  - 作品色を ICS の RFC 7986 `COLOR`（CSS 色名）として出力（未指定作品は既定パレットを表示順で自動割当）。
  - 2/29 のイベントを `RRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1`（毎年2月末日）へ変更し、平年は 2/28 に表示。`buildRrule()` として共通化。
  - `DESCRIPTION` を和文統一（作品/DB/英名/記念日(`DayAbout_JP`)/出典）。`buildEventDescription()` として共通化・export。
- **`tools/sync-calendar-gcal.mjs`**: 上記共通関数を利用し、Google 側へ `colorId` を反映。変更検知ハッシュに色を含め、色変更でも update が走るように。イベント ID は不変のため既存イベントは削除されず全件 update で移行。
- **`tests/calendar.ics.test.js` / `tests/calendar.gcal-sync.test.js`**: 作品色（作品内同色・複数作品色分け・COLOR 行）、2/29 ルール、和文 DESCRIPTION の回帰テストを追加・追従。
- **`docs/calendar-ics-spec.md`**: §2 / §6 を更新（色・2/29・和文構成）。

### add: Google カレンダー直接同期（push 方式）を追加 — ICS 購読の反映遅延対策 (2026-07-04)

- **`tools/sync-calendar-gcal.mjs`（新規）**: `collectEvents()`（ICS 生成と同一の抽出・除外ルール）を再利用し、サービスアカウント（JWT Bearer・外部依存なし）で Google Calendar API へ**完全ミラー同期**。イベント ID は ICS `UID` と同じ SHA-1 で決定的（冪等 upsert）。`extendedProperties.private.blHash` による変更検知で差分のみ書き込み。`--dry-run` / `--calendar` / `GCAL_SERVICE_ACCOUNT_KEY(_FILE)` 対応。
- **`.github/workflows/gcal-sync.yml`（新規）**: `develop` への push（`data/**`・同期スクリプト変更時）で自動同期。workflow_dispatch で dry-run 選択可。Secrets: `GCAL_SERVICE_ACCOUNT_KEY` / `GCAL_CALENDAR_ID`。
- **`package.json`**: `calendar:sync` / `calendar:sync:dry` を追加。
- **`docs/calendar-ics-spec.md`**: §6「push 方式」を追加（仕組み・初期設定手順・ローカル検証・注意）。§4 の注意書きを push 方式優先の運用へ更新。
- **`tests/calendar.gcal-sync.test.js`（新規）**: 日付導出（うるう日・年末繰越）・ID 決定性（ICS UID と同一ハッシュ）・リソース組み立て・変更検知ハッシュの回帰テスト。
- 背景: ICS 購読(pull)は Google 側のポーリング頻度を制御できず反映されない事象が発生したため、push 方式を実運用の正とする（購読配信は外部公開用に併存）。

### add: データベース改善用に GitHub Issues 機能を追加（サイト連携付き） (2026-07-04)

- **リポジトリ設定**: `radiann-kswg/100BeautiesLab_CreationsDB` の GitHub Issues を有効化。
- **`.github/ISSUE_TEMPLATE/`**:
  - `data-correction.yml` — データ内容の誤り・修正報告用フォーム（対象作品/DB/キャラクター識別情報/該当フィールド/詳細/該当URL）。
  - `feature-suggestion.yml` — 機能・改善提案用フォーム。
  - `config.yml` — 白紙Issueを無効化し、ガイドライン・ホームページへの導線を追加。
- **`pages/characters.html` / `characters.js` / `characters.sass`（`characters.css` も同期反映）**:
  - キャラ詳細表示の `.detail-header` に「⚠ データの誤りを報告」リンク（`#btn-report-issue`）を追加。
  - コントロール行に「⚙ サイト機能を提案」リンク（`#btn-feature-issue`）を追加し、`feature-suggestion.yml` のIssueフォームへ遷移可能に。
  - `buildDataCorrectionIssueUrl()` で表示中の 作品/DB/キャラクター識別情報/現在URL を `data-correction.yml` の各フィールドidへ事前入力し、GitHub Issue作成画面へ遷移させる（サーバー呼び出し無し、静的サイトの制約内で完結）。
  - 言語切替に連動してIssueボタン文言をJP/ENで切替（`#btn-report-issue` / `#btn-feature-issue`）。
  - 非公開キャラクター表示時・一覧表示時はリンクを非表示に維持。
  - `<meta name="asset-version">` を `2026.07.04.1` へ更新。
- 確認: `npm test`（163 tests passed）。ローカルHTTPサーバー + Playwright でキャラ詳細deep link（`?work=NumberTales&db=Primary&idx=2&idxKey=Num`）からのリンク表示・事前入力URL組み立てを目視確認。

### fix: `Relation` のリンク表示名が英名寄りになるケースを修正（pageLang 優先） (2026-07-03)

- **`lib/section-renders/relation.js`**:
  - `Relation` / `RelationTo_*` のリンク名解決に `pickRelationRecordName()` を追加。
  - JP表示時は `Name_JP` 系、EN表示時は `Name_EN` 系を優先するよう統一し、旧互換の `Name` はフォールバックへ移動。
  - 同DB表示（同期）とクロスDBハイドレーション（非同期）で同じ命名優先ロジックを使うように整理。
- **`tests/section-wrapper-common.test.js`**:
  - `pageLang=jp` で `Relation` のリンクラベルが `Name_JP` を優先する回帰テストを追加。
- テスト: `section-wrapper-common` / `pages.characters.ui-output`。

### refine: `sec_Category` / `sec_DesignedBy` の二次創作情報 UI を整理（表示文脈の明確化 + テーブル統一） (2026-07-03)

- **`pages/characters.js`**:
  - `secondaryInfo` セクションを `isSecondaryDbName(dbName)` でガードし、`Secondary` / `SelfSecondary` / `UnprocessedSecondary` 文脈でのみ表示するように整理。
  - セクション内の表示を「タグ + 段落」から `kvTable` ベースへ統一し、基本情報と同じ視認性・読み順に揃えた。
  - `toDisplayNode()` 呼び出しに `recordContext` を渡し、辞書解決の文脈整合を強化。
- **`tests/pages.characters.ui-output.test.js`**:
  - 既存の `secondary metadata fields` 表示テストを維持。
  - Primary 文脈では `sec_*` 値が存在しても `二次創作情報` セクションを出さない回帰テストを追加。
- テスト: `pages.characters.ui-output` / `commons.secondaries`。

### fix: `$display.unit` の和英対応と英語序数化（`0th Gen.`）を追加し、言語切替で別キャラへ飛ぶ不具合を修正 (2026-07-03)

- **`pages/characters.js`**:
  - `formatValueForDisplay()` の unit 処理を拡張し、`$display.unit_JP` / `$display.unit_EN` をページ言語で出し分けるように変更（未定義時は既存 `unit` へフォールバック）。
  - `unit_EN_ordinal: true` 指定時、英語表示で `#Number` 系の値を序数化（`1st/2nd/3rd/...`）してから unit を付与するように対応。
  - `collectIndexEntries()` の比較値 `value` を「表示文字列」ではなく raw 値に変更し、言語切替や表示フォーマット変更の影響を受けない一致判定へ修正。
  - `getIndexIdentifierFromRecord()` を改善し、単一キーで一意に引けない場合は `idxKey=__conditions__` + JSON 条件（複合キー）を生成して同一レコードを再特定できるように対応。
- **`data/Works_UnibyteLive/DataBases/db_type.json`**:
  - `Generation.$display` に `"unit_EN_ordinal": true` を追加（英語表示を `0th Gen.` 形式に統一）。
- **`tests/pages.characters.ui-output.test.js`**:
  - `unit_JP` / `unit_EN + unit_EN_ordinal` の表示回帰（`0期生` / `0th Gen.`）を追加。
  - 単一インデックスが曖昧なケースで複合識別子（`__conditions__`）が生成される回帰を追加。
- テスト: `pages.characters.ui-output` / `wrapper-common` / `enrich.wrapper-summaries`（37 passed）。

### fix: Day wrapper 表示を言語別（JP/EN）へ切替し、`5月19日` / `May.19` を出し分け (2026-07-03)

- **`lib/wrapper-common.js`**: `daySummary` の日付本体を `context.pageLang` で分岐するよう修正。
  - `lang=jp`（既定）: `5月19日`
  - `lang=en`: `May.19`
  - 注釈（`DayAbout_JP` / `DayAbout_EN`）は既存どおり role 解釈に従って末尾へ付与。
- `#List_Month` が読み取れない経路でも、月番号 1..12 を `Jan..Dec` へフォールバックするため EN 表示が安定。
- テスト更新:
  - **`tests/wrapper-common.test.js`**: JP期待値を更新し、`pageLang: 'en'` の `May.19` ケースを追加。
  - **`tests/enrich.wrapper-summaries.test.js`**: enrich の `wrapperSummaries.BirthDay` を JP既定表示へ更新。
  - **`tests/pages.characters.ui-output.test.js`**: 基本情報テーブルの誕生日期待値を JP表示へ更新。
- テスト: `wrapper-common` / `enrich.wrapper-summaries` / `pages.characters.ui-output`（35 passed）。

### add: Day / Era / Area の typedef 駆動を SW/enrich 側へ拡張（role 解釈 + searchable 判定） (2026-07-03)

- **`lib/data-common.js`**:
  - `buildWrapperSummaries()` の wrapper 解決 `typeSources` に `globalMeta` と `mergedVars` 由来 source を追加。これにより `data/db_meta.json` の `General.$VarsDef.$Def_Day.$display.role`（`month`/`dayOfMonth`/`annotation`）を SW/enrich 側でも利用可能にし、field 名依存フォールバック（`Month`/`DayOfMonth` 固定）への依存を緩和。
  - `TypeDefUtils.looksSearchableType()` に `#DictIndex` / `$Def_Day` / `$Def_StoryEra` / `$Def_BaseArea` を追加し、Day / Era / Area 系フィールドを `_enrichment.searchableText` の対象へ typedef 駆動で取り込み。
- **`lib/sw-common.js`**: DB カタログ装飾（bootstrap / `works/{work}/db`）の wrapper summary 解決で `typeSources` に `globalMeta` を追加。
- **`tests/enrich.wrapper-summaries.test.js`**:
  - Day role 定義を vars 側に寄せたケース（`MM`/`DD`/`Note`）で `BirthDay` summary が `1/7（記念日）` になることを追加検証。
  - Day/Era/Area 系型が `_enrichment.searchableText` に含まれることを追加検証。
- テスト: `enrich.wrapper-summaries` / `sw.work-meta-info` / `pages.characters.ui-output`（32 passed）。
- 参照: [`_work_in_progress/2026-07-03_progress_p6-day-era-area-typedef-sw-enrich.md`](_work_in_progress/2026-07-03_progress_p6-day-era-area-typedef-sw-enrich.md)。

### add: bilingual wrapper の UI 列分割表示（StreamingActivity）を `_enrichment.bilingualWrapperFields` 駆動で実装 (2026-07-03)

- **`pages/characters.js`**: enrich メタ `rec._enrichment.bilingualWrapperFields` を path キーで参照する `resolveBilingualWrapperMeta()` を追加。standalone section renderer へ `bilingualColumnsText` と同メタ resolver を helper として受け渡すよう変更。
- **`lib/section-renders/streamingActivity.js`**: `streamingActivitySection` で子フィールドごとに `resolveBilingualWrapperMeta("<親>.<子>")` を照合し、bilingual wrapper（例: `StreamingGreeting` / `ListenerNickname`）は JP/EN を `bilingualColumnsText()` で 2 列表示するルートを追加。既存のタググリッド表示・Summary 表示は維持。
- 目視確認: `Works_UnibyteLive` / `Primary` / `Letter.Generation=5`（S:ナーミィ）で `StreamingActivity` セクション内に `.bilingual-lines-grid` が 2 件生成されることを確認。
- テスト: `pages.characters.syntax` / `pages.characters.ui-output` / `section-wrapper-common` / `enrich.wrapper-summaries`（32 passed）。
- 参照: [`_work_in_progress/2026-07-03_progress_p6-bilingual-wrapper-ui.md`](_work_in_progress/2026-07-03_progress_p6-bilingual-wrapper-ui.md)。

### add: `*_DBLink` タグにクロスワーク参照先の創作名（作品タイトル）を併記 (2026-07-02)

- **`lib/section-renders/dblink.js`**: `dbLinkSection` renderer で、参照先 `_Work` が現在表示中の作品と異なる（クロスワーク）場合のみ、キャラ名リンクの直後に参照先の作品タイトルを併記するようにした（例: `⇒ 零 零（ナンバーテールズ）`）。タイトルは非同期 hydrate で埋め、取得失敗時は無表示のまま（同一作品内の参照には併記しない）。
- **`pages/characters.js`**: `relationApi.getWorkTitle(workKey, lang)` helper を追加。グローバルメタ `CreationWorks.#Works_*.Title_JP / Title_EN` を `fetchGlobalMeta()`（キャッシュ付き）経由で参照し、`lang=jp` は `Title_JP` 優先・`lang=en` は `Title_EN` 優先で返す（和英モード対応）。
- **`pages/characters.sass` / `.css`**: `.tag .dblink-work`（muted・小サイズ）を追加。`pages/characters.html` の `asset-version` を `2026.07.02.1` へ更新。
- テスト: `npm test`（156 passed、回帰なし）。
- 参照: [`_work_in_progress/2026-07-02_progress_jump-dblinkref.md`](_work_in_progress/2026-07-02_progress_jump-dblinkref.md)。

### add: `$enrich` の `$Def_DBLinkRef` 解決で null 入りネストインデックスを許容（1件一致のみ） (2026-07-02)

- **`lib/data-common.js`**:
  - `dbLinkSubsetMatch()`: クエリ側の null を「参照先レコード側も null/undefined」の明示マッチとして扱うよう変更。UnauthedLogica の `Model: { "ModelSeries": null, "Num": null }`（型番未確定インデックス）のような参照を解決可能にした。
  - `dbLinkIndexHasNull()`（新規）: `$Def_DBLinkRef` インデックスに null が含まれるか判定（ネスト対応）。
  - `resolveDbLinkSuffixRef()`: null 入りインデックスは複数レコードに一致し得るため、曖昧一致防止として **1 件一致のみ採用**するガードを追加（null を含まないインデックスは従来どおり先頭一致採用）。
- **`data/Works_UnauthedLogica/DataBases/db_Primary.json`**: `AnotherRegions_DBLink` のインデックスキー誤り `"Num": "N"` / `"Num": "S"` → `"Drc": "N"` / `"Drc": "S"` を修正（SinisterChangingGirls/Primary のインデックスは `Drc`）。
- 効果: SinisterChangingGirls/Primary「六花 雙葉」（Drc: `S`）の `AnotherRegions_DBLink`（→ UnauthedLogica/Primary `Model` 全 null レコード）で `$enrich` マージが機能し、`Height_cm` 等の空値フィールドが参照先から補完されるように。
- テスト: `tests/enrich.dblink.jump.merge.test.js` に成功系（実データ・1件一致）と曖昧一致スキップ（全 null インデックス 2 件一致）の2件を追加。`npm test`（156 passed）。
- ドキュメント: `docs/api-sw-spec.md` §8.2 を新設。
- 参照: [`_work_in_progress/2026-07-02_progress_jump-dblinkref.md`](_work_in_progress/2026-07-02_progress_jump-dblinkref.md)。

### add: `_Jump` に `$Def_DBLinkRef` 形式の `_DBLink` を指定してフィールド単位で参照先を明示できるように (2026-07-02)

- **`lib/data-common.js`**:
  - `EnrichmentProcessor.resolveJumpsWithDbLinkRefs()`（新規）: `{ "_Jump": { "hashTag", "_DBLink": { "_Work", "_DB", "<IndexKey>": <IndexValue> }, "_Search"? } }` 形式の `_Jump` を、レコードルートの `_DBLink`（旧形式・マージ用）が無くても解決・置換できるようにした。参照先の特定は `*_DBLink` suffix フィールドと同じ `resolveDbLinkSuffixRef()`（`$Def_DBLinkRef` 解決・`isPrivate` 除外・ネストインデックス対応）を再利用。解決失敗時は `_Jump` ラッパーを維持し誤置換しない。
  - `enrichRecords()` のステップ 1.75 として組み込み（ルート `_DBLink` 解決より前）。
  - `resolveJumpsInAny()`: 自前 `_DBLink` を持つ `_Jump` はルート `_DBLink` 由来のパスでは置換しないようスキップ条件を追加（二重解決・誤参照防止）。
- **`data/Works_PastDivers/DataBases/db_SemiPrimary.json`**（六花 ルノ）:
  - `BirthDay` の `_Jump` に `_DBLink`（SinisterChangingGirls/Primary の `Drc: "E"`）を明示し、キャラシートで誕生日が表示されるように修正。
  - `AnotherRegions_DBLink` のインデックスキー誤り `"Num": "E"` → `"Drc": "E"` を修正（SinisterChangingGirls/Primary のインデックスは `Drc` のため、旧記述では suffix 解決が常に失敗していた）。
- テスト: `tests/enrich.dblink.jump.merge.test.js` に成功系（実データ参照）と解決失敗時フォールバックの2件を追加。`npm test`（154 passed）。
- ドキュメント: `docs/api-sw-spec.md` §8（順序更新・§8.1 新設）、`docs/db-update-guidelines.md` §6 に追記。
- 参照: [`_work_in_progress/2026-07-02_progress_jump-dblinkref.md`](_work_in_progress/2026-07-02_progress_jump-dblinkref.md)。

### fix: `ChronoizedPurity`（PastDivers）を JP/EN 分割から共有フィールドへ修正 + `data/` 全体の JP→EN 未指定箇所を下書き翻訳 (2026-07-02)

- **`data/Works_PastDivers/DataBases/db_type.json`**: `ChronoizedPurity_JP`（`#String|#String_withAbout`）/`ChronoizedPurity_EN`（`#String_EN|#Null`）の2エントリ構成を、`BustSize` と同じ単一フィールド構成（`ChronoizedPurity`・`hashTag_JP`+`hashTag_EN`両持ち・`$display.langMode: "shared"`）に統合。値がパーセンテージ範囲の数値文字列のみ（例: `91.70-97.11%`）で言語に依存しないにもかかわらず、2026-06-22 の JP/EN 命名標準化作業で機械的に `_JP` サフィックスが付与され、`_EN` 側は一度も入力されていなかった（13レコード中0件）ことが判明したため。
- **`data/Works_PastDivers/DataBases/db_Primary.json`**: `ChronoizedPurity_JP` キーを全13件 `ChronoizedPurity` へリネーム（値は変更なし。`{value, about_JP}` 併記形の `about_JP`/`about_EN` はそのまま翻訳対象として維持）。
- **`data/` 全体の JP→EN 未指定箇所の下書き翻訳**: 一回限りの調査（scratchpad・非コミット）で `data/` の記録系ファイル（`db_*`/`ref_*`/`dict_*`/`trans_*`。スキーマ・メタ系ファイルと `.private/` は除外）を走査し、`localize-en-draft` Skill の手順で下書きを補完:
  - `data/Works_NumberTales/DataBases/db_Primary.json`: `CodeName_EN`（80/90/99番機、§3-1 の桁別変換規則で機械算出）3件、`ConversationPattern.DialogueExamples` の `value_EN`/`about_EN`（2(Twiny)・3(Treiya)・5(Fifa)、GenderType別代名詞ルールに準拠）5件。
  - `data/Works_NumberTales/References/ref_Reference.json`: `Summary_EN`（ヒューマノイド原則法、既存ファイル内パターンに整合）1件。
- 背景: `npm run deepl:build-glossary` の衝突調査（本ファイル前項）に続き、DeepL 用語集とは別に「そもそも `_EN` が未入力の箇所」を User から一通り洗い出すよう依頼された。初回スキャンは `dict_RaceType.json` 等の「素キー=EN・`_JP`が和名」パターン（`extractPairs()` と同型）を誤検知していたため（117→16件に絞り込み）、`obj[base]` が非空文字列なら EN 既存とみなす判定を追加して除外した。`ChronoizedPurity` は残る候補のうち唯一「数値のみで翻訳判断を要さないのに全件未入力」という不自然な傾向を示したため User に確認したところ、`BustSize` 同様の共有フィールド化が妥当と判断し、今回のスキーマ修正に至った。
- 検証: JSON構文確認（両ファイル）、`npm test`（152 passed）。
- 参照: [`_work_in_progress/2026-07-02_progress_data-en-gap-fill.md`](_work_in_progress/2026-07-02_progress_data-en-gap-fill.md)。

### fix: DeepL 用語集ソース生成の EN→JA 衝突を構造的に解消（併記形の分割・単数/複数の除外） (2026-07-02)

- **`tools/deepl/build-glossary-source.mjs`**:
  - `splitMultiForm()`（新規）: `Term_EN` に `"WDCE. / the \"World Development & Creation Era\""` のように略号と全文が併記されているエントリを、`/`（前後空白必須）または改行で分割する。`Demotion/Retrograde` のような複合語中のスラッシュ（前後空白なし）は分割しない。
  - `buildJaEnMap()`: 併記形は**先頭断片**（本文中で優先的に使われる略号・優先表記）を JA→EN の訳語として採用するよう変更。
  - `buildEnJaMap()`: 併記形は**分割後の全断片**を個別の EN ソースキーとして登録するよう変更。これにより `ref_Society.json` の世代呼称（`WDCE.` 系）で、`Term_JP` 由来のペアと `Aliases` 由来のペアが同一の結合文字列キーに集約されて衝突していた問題（EN→JA 10件中ほぼ全てが自己参照ノイズ）を解消。
  - `isPluralPair()`（新規）: 単数形/複数形だけが異なる EN 候補（例: `Regiowner`/`Regiowners`）を検出した場合、JA→EN 用語集への登録を見送り `[文法差につき用語集登録なし]` として `glossary-conflicts.md` に候補を併記するのみに変更。JP側は文法上の数を持たないため、用語集で強制的に片方へ固定すると逆の文脈で誤訳になるため。EN→JA は元々キーが異なり衝突しないため両方とも正しく登録される。
  - `buildEnJaMap()`: `Term_JP` 由来（正式名）のペアと `Aliases` 由来（通称・略称）のペアが同一 EN キーで衝突した場合も同様に**登録を見送る**よう変更（`registerDependent`）。冗長な説明文では通称・略称、該当語自体を定義・説明する文では正式名という文脈依存の使い分けがあり、EN→JA の単一キーには機械的に固定できないため。`glossary-conflicts.md` に `[文脈依存につき用語集登録なし]` として両論併記し、訳出時は人間が文脈判断する運用にした。
- **`data/References/ref_Society.json`**: `Aliases` からEN側の略号トークン（`WDCE.` / `WDC.VII` / `WDP.VII` / `WDC.VIII` / `WDP.VIII`）を削除（本来 JP 別表記のためのリストに EN トークンが紛れていたのが上記衝突の一因だったため）。JP側の本当の別表記（`創世紀` 等）は維持。
- 背景: `npm run deepl:build-glossary` 実行時に EN→JA で 10 件の衝突が発生し、内容（文字化けした端末表示）から原因が分かりにくいとの相談を受けて調査。実際は「略号/全文併記」構造がスクリプト側で考慮されていなかったことが主因で、`創造主`（Regiowner/Regiowners）は本当の単数/複数の表記揺れ、残る10件は「正式名 vs 通称」の文脈依存の使い分けだった。いずれも用語集の単一キーには機械的に固定できないため、強制登録せず人間判断に委ねる方針で統一した。
- 検証: `npm run deepl:build-glossary` で `WDCE.` 系の自己参照ノイズが解消し、JA→EN・EN→JA 双方に略号・全文の両方が個別に登録されることを確認（`WDCE.`→`創世紀`、`the "World Development & Creation Era"`→`創世紀` など）。`創造主` は JA→EN から、`WDC.VII` 系10件は EN→JA から自動除外され、それぞれ `[文法差につき用語集登録なし]` `[文脈依存につき用語集登録なし]` として記録されることを確認。`npm test`（152 passed）。
- ドキュメント: `docs/deepl-localization.md` §8（新規、§8-1〜8-3）に分割ロジック・単数複数・正式名/通称の扱いを追記。
- 参照: [`docs/deepl-localization.md`](docs/deepl-localization.md) §8。

### add: DeepL 下書き翻訳の Python 版 + Claude 自身が翻訳する Skill を追加 (2026-07-02)

- **`tools/deepl_py/`（新規）**: `tools/deepl/draft-translate.mjs`（Node 版）の Python 移植。外部ライブラリ非依存（標準ライブラリの `urllib`/`json`/`re`/`argparse` のみ）。
  - `deepl_client.py`: DeepL REST API 薄いクライアント（`translate()` / `list_glossaries()`。`.env` 自動読込）。用語集の作成・同期は Node 側に一元化し、Python 側には持たせない。
  - `pronoun_normalize.py`: `tools/deepl/pronoun-normalize.mjs` の 1:1 移植（GenderType 別代名詞の確定的正規化、一人称混入・呼称不一致の検知）。Node 版と同じテストケースで出力一致を確認済み。
  - `draft_translate.py`: CLI 本体（`--work --db --id --under --field --limit --apply`）。`.cache/deepl/glossary-ids.json`（Node 版が生成）を共用し、`.cache/deepl/draft-report.md` も Node 版と同じ形式で出力。
  - 用途: Node 環境が無い開発機、または本リポジトリをサブモジュールとして持つ外部リポジトリから Python でローカライズ作業を行いたい場合。`pkg/`（DB 読み取り専用クライアント群）とは目的が異なるため `pkg/` 配下には置かず `tools/deepl_py/` に配置。詳細は [`tools/deepl_py/README.md`](tools/deepl_py/README.md)。
- **`tools/deepl/draft-translate.mjs` に `--field` オプションを追加**: トップレベルの `field_EN` 名で絞り込む（例: `--field Summary` で `Summary_EN` のみ対象）。Python 版にも同時実装。
- **`.claude/skills/localize-en-draft/SKILL.md`（新規）**: Node/Python の下書き翻訳ツールは「既存の `field_EN` キーが空値のときだけ」を対象にし新規キーは追加しないため、まだ一度も `_EN` フィールドが書かれていないレコード（新規キー挿入が必要なケース）向けに、Claude Code / Cowork のセッション内で Claude 自身が `docs/localization-en-rules.md` に従って翻訳・挿入する手順を Skill として型化した。DeepL の MCP コネクタは対話セッション専用でスクリプトから呼び出せないための代替導線。
- 背景: `Works_FLInvestigator78/DataBases/db_Primary.json` の `Summary_JP` はあるが `Summary_EN` キー自体が存在しないレコード（ドゥームズ・ルネ）を手動翻訳した際、(1) 同じ作業を Python からも自動化したい、(2) DeepL の MCP コネクタでは自動化できない旨の要望・質問を受けて対応。
- ドキュメント: `docs/deepl-localization.md` に §2-1（Python 版）・§2-2（Skill）を追加、§3-4 に Python 実行例・`--field` 説明を追記、§6 参照表を更新。
- 検証: `npm test`（152 passed）。Python 側は `pronoun_normalize.py` を Node 版テストと同一ケースで手動突き合わせ、`draft_translate.py` は `translate()` をモック化したフィクスチャで候補抽出・`--field` 絞り込み・`--apply` 書き戻し・スキップ挙動（既存値保持）・レポート出力を確認（DeepL API 呼び出し自体は API キー未設定のため未検証）。
- 参照: [`docs/deepl-localization.md`](docs/deepl-localization.md) §2-1/§2-2。

### add: DeepL 下書き翻訳をキャラ文脈（GenderType・呼称）対応に強化 (2026-07-02)

- **`tools/deepl/pronoun-normalize.mjs`（新規）**: `GenderType`（`FemaleNeutral`/`Female`→she, `MaleNeutral`/`Male`→he, `Neutral`→ze/zir, 未設定→avoid）から代名詞ポリシーを決定し、英文中の代名詞トークンを確定的に正規化する純粋関数群。あわせて一人称混入（`I`/`my` 等）・呼称不一致（`ForMasterCalling_EN` に無い `big bro/sis` 等）を検知するが、これらは自動修正せず警告のみ（文法崩壊やレコード固有の誤爆を避けるため）。
- **`tools/deepl/draft-translate.mjs`（新規・`npm run deepl:draft`）**: `data/Works_*/DataBases/db_*.json` の空 `*_EN` フィールドを再帰走査で収集し、同一レコードの `GenderType`/`ForMasterCalling_EN` 等を踏まえて DeepL 下書き翻訳を行う。代名詞は上記モジュールで正規化、DeepL の `context` パラメータ（`deepl-client.mjs` に追加）もベストエフォートのヒントとして付与。既定では `.cache/deepl/draft-report.md` へレポート出力するのみでデータは書き換えず、`--apply` 指定時のみ**警告が一つも無い候補だけ**を対象レコードの空 `_EN` へ書き戻す。警告付き候補は常にレポート止まり。
- 背景: DeepL は LLM ではなく NMT のため文脈指示に確実には従わない。既存の `evaluate-translations.mjs`（突き合わせ）は書き換えを行わない設計だったが、新規の空 `_EN` を埋める下書き作業では代名詞・呼称の食い違いが頻発していたため、確定的な後処理で補う設計とした。
- テスト: `tests/deepl.pronoun-normalize.test.js`（純粋関数のみ、DeepL API 呼び出しは対象外）。
- 参照: [`docs/deepl-localization.md`](docs/deepl-localization.md) §3-4。

### fix: `/pages/v1/deftype/global` 等が `$DefType` を欠落させる不具合を修正 (2026-07-01)

- **`lib/sw-common.js` `ApiEndpointHandlers.mergeMetaAndTypeVars()`**: `db_type.json` 側の `$VarsDef` / `$MetaType` は合流していたが、**`$DefType`（hashTag / `$dict` 宣言の配列）を結果へコピーしていなかった**。これにより `/pages/v1/deftype/global` と `/pages/v1/works/{work}/meta` のレスポンスから `$DefType` が丸ごと欠落していた。
- 影響: `pages/characters.js` の `findDictNameInSchema()` は `globalDefType.$DefType` を見て「フィールド名→辞書名」（例: `Belonging` → `Faction`）を解決するが、`$DefType` が無いためこの解決が常に失敗し、フィールド名と辞書名が異なる項目（`Belonging`/`FromArea` 等）は EN 表示時に辞書引きへフォールバックできず**未翻訳の生JPテキストがそのまま表示**されていた（`Class` のようにフィールド名＝辞書名の項目は `fn`/`keyBase` 経由のフォールバックで偶然救われていたため気付かれにくかった）。
- 本タスクの `scopeField` 実装とは無関係の既存バグ（今回 Belonging の英語表示崩れを調査する過程で発見）。`type.$DefType` が配列で存在する場合は結果へ `result.$DefType = type.$DefType` として含めるよう修正。
- 検証: Playwright（headless Chromium）で `pages/characters.html?work=Works_SinisterChangingGirls&...&lang=en` を実描画確認。修正前は `Belonging: 百花繚乱研究所`（生JP）だったのが、修正後は `Belonging: HundredBeauties Laboratory` と正しく英訳されることを確認。`npm test` も従来通り 135 passed（既知の無関係2件のみ失敗）。

### 辞書ファイル単位のスコープ条件（`scopeField`）— Belonging別Class辞書の参照解決 (2026-07-01)

- **`data/Dictionaries/db_meta.json`**: `Dictionaries.#Dict_SymphonyXVI` に `"scopeField": { "Belonging": "シンフォニー.XVI(ゼクズィン)" }` を追加。辞書カタログエントリに任意で「その辞書ファイル1本まるごとがどのフィールド＝値のキャラクター向けか」を宣言できる汎用機構（複数キー指定でAND条件）。
- **`data/Dictionaries/dict_SymphonyXVI.json`**: 行ごとのタグ付けは不要（`scopeField` 側にフィールド名・値の両方を持たせたため）。
- **`lib/sw-common.js` / `pages/characters.js`（直fetchフォールバック） / `tests/pages.characters.ui-output.test.js`（テストフィクスチャ）**: 辞書読み込み時（`readDictionaryBundle()` / `fetchDirectDictionaryBundle()` / `loadDictionaryBundle()`）に、カタログの `scopeField` を辞書の全行へ自動合成するよう統一。行側に同名キーがあれば行を優先。
- **`pages/characters.js`**:
  - `findDictScopeCondition()`（旧 `findDictScopeField()`）: カタログから `scopeField` 条件オブジェクトを取得するよう変更。
  - `resolveVarsDefLabelPack()` に第6引数 `recordContext`（対象レコード）を追加。`scopeField` の全キーが同一レコードの対応フィールド値と一致する行を優先解決し、一致が無ければ `scopeField` を持たない共通行へフォールバックする（`rowMatchesRecordScope()` / `rowHasScopeTag()`）。`recordContext` 省略時は従来通りスコープ無視（後方互換）。
  - `formatValueForDisplay()` の `opt.recordContext` を経由して主要な呼び出し箇所（一覧chip・詳細テーブル・関連キャラプレビュー等）へ配線。
  - `mergeVarsDefLayers()` 新設: global/Localization/作品別の `$VarsDef` と `Dictionaries` カタログを、単純な object spread（先勝ち/後勝ち）ではなく「配列は連結・objectは浅いマージ」で合成するよう修正。これにより、global辞書（`#Dict_SymphonyXVI`）と作品別辞書（`data/Works_NumberTales/Dictionaries/dict_Class.json` の `#Dict_Class`）が同じ `compatListKey`（`#List_Class`）を共有していても、作品別辞書に上書きされて global 側が参照不能になる既存の不具合を解消。
- **`docs/schema-meta-processing.md`**: §3.4.1 に `scopeField`（辞書ファイル単位の条件）の仕様と `mergeVarsDefLayers()` の合成方針を追記。
- 背景: NumberTales「錦野 舞」の `Class: ["...", "ベヴストザイン課 D-Vines開発部"]` が、作品別の汎用クラス辞書（`dict_Class.json`）に無い値のため、既存実装では常に未解決（生文字列表示）だった。所属（`Belonging: ["シンフォニー.XVI(ゼクズィン)"]`）を軸に専用辞書 `dict_SymphonyXVI.json` を参照できるようにして解消。
- 詳細は `_work_in_progress/2026-07-01_progress_class-dict-scope-field.md`。

### `tools/patch-aihints.mjs` に新モード `--apply-appearancedetail` を追加（addon-ai-tag） (2026-07-01)

- `IdentityMotif`（自由文）の後継として `AppearanceDetail`（`Formation` × `DesignElement` × `BodyPart[]` × `Laterality` × `Attrs[]` の構造化フィールド）を正源に AIHints の AI タグ系を再構築する並行モードを追加。将来的な `AppearanceDetail` への完全移行に備えた準備段階の実装で、`--apply-identitymotif` モード・既存データは変更しない。
- `DesignElement` → カテゴリ対応で機械的に分類（`Motif`/`BodyType`/`Ear` → body、`Expression` → `common.expression_tendency`（IdentityMotif モードでは未対応だった項目）、`CostumeItem` → outfit、`Halo`/`Emblem`/`Tag` → attached、`NumberMark` → immutable_traits、`TailsUnit` → skip）。`Formation: null`（共通）/ `corefolder` / `humanoid` の明示区分をそのまま common/forms 振り分けに利用。
- `Attrs[]`（`vdict_*` / `value_*` / `about_*`）から英語フレーズを合成する `buildAttrPhraseEN()` を新設。`lib/section-renders/appearanceDetail.js` の `buildAttrRows` と同じ解決規約（`$EnumDef_*` を global + 作品ローカルでマージ）に揃えた。`value_EN` 欠落時は `value_JP` を `[JA] ...` 付きで用い、警告ログに手動翻訳を促す。
- corefolder の `natural_language_description` は AppearanceDetail 由来の body_description / marking フレーズから直接組み立てる専用ビルダー（`buildCorefolderNldFromAppearanceDetail`）を追加（IdentityMotif モードの正規表現抽出とは別実装）。
- 既存 AIHints のスキーマ外トップレベルキー（例: `concept_contains_forms`）・form 単位のスキーマ外キーを保持したまま再構築するよう修正（`--apply-identitymotif` 側は未修正のまま据え置き、別件として認識）。
- **実データ適用まで実施**（User 判断）: `data/Works_NumberTales/DataBases/db_Primary.json` に `--apply-appearancedetail --apply` を実行し、`appearancedetail-applied=92` を反映。適用前に発見したバグ 2 件を修正済み: (1) corefolder NLD の house style 不一致（`tests/aihints.schema.test.js` が要求する `"a spherical cushion-like body in ..."` 形式へ修正）、(2) `Formation: null`（共通）エントリしか無い形態が「言及されていない formation」として誤ってクリアされる不具合（`formationsTouched` を既存 `AIHints.forms` キーとの和集合に修正）。`IdentityMotif` 版との `ai_tags` Jaccard 類似度は平均 0.383（表現方式の差が主因で、内容欠落を示す「ほぼ空」ケースは 0 件。むしろ #32/#51/#67/#70 等は空だった form に新たに内容が入る改善方向）。`npm test` 147 件 pass。
- 詳細は `_work_in_progress/2026-07-01_progress_appearancedetail-aihints-mode.md`、使い方は `docs/ai-hints-usage.md` §9.9。

### `README.LOCAL.md` ローカル作業メモ運用ルール追加 (2026-07-01)

- **`CLAUDE.md`**: 「サブローカル並行作業運用（予備作業場）」節の直後に **「`README.LOCAL.md`（ローカル環境ごとの作業メモ）」** 小節を新設。
- **`.github/copilot-instructions.md`**: 同節を同等内容で反映（指示書の両反映ルールに準拠）。
- 決定事項: `README.LOCAL.md` は `.gitignore` 対象（既存）の**ローカル専用メモファイル**で、各ローカルクローン固有の情報（物理パス・作業中ブランチ・引き継ぎ注意点等）を記録する用途に限定。複数ローカル横断で共有すべき正式な進捗・決定事項は引き続き `_work_in_progress/` に記録し、`README.LOCAL.md` はその代替にはしない。パス以外の内容は User が手動追記する前提とし、Claude/Copilot が創作内容や未確認の推測を書き込まない。
- 詳細は `_work_in_progress/2026-07-01_progress_readme-local-agents-rule.md`。

### Copilot 英訳(\_EN)入力補助 — 用語集対応 (2026-07-01)

- **`.github/instructions/localization-en.instructions.md` 新規追加**: `applyTo: data/**/db_*.json, trans_*.json, ref_*.json, dict_*.json`。Copilot Chat/Agent/Edits が `_EN` を補助するときの追加ルール（既存値の上書き禁止・創作本文の新規生成禁止・固有名詞は辞書対訳固定・`hideText` 尊重・最終採否は User）と、外しやすい中核固有名詞（種族・組織）のインライン早見を収録。
- **`docs/localization-glossary-quickref.md` 新規追加（生成物）**: 監修済み辞書（`trans_*`/`ref_*`/`dict_*`）から抽出した固有名詞 JP↔EN 対訳（164 件）を出典別に整形。Copilot Chat 参照用＋インライン補完（ゴーストテキスト）の隣接タブ文脈用。**インライン補完はカスタム指示を読み込まない**ため、早見表を開いて近傍文脈に入れる運用。
- **`tools/deepl/build-copilot-quickref.mjs` 新規追加 / `npm run deepl:build-quickref`**: 上記早見表を `glossary_source.json`（`deepl:build-glossary` の出力）から再生成するジェネレータ。辞書更新時に作り直す。創作本文は元スクリプト側で除外済み。
- **導線追記**: `.github/copilot-instructions.md`・`CLAUDE.md`（主要ドキュメント参照先表）・`docs/deepl-localization.md`（§6 参照先）に相互リンクを追加。
- 仕組み上の注意: カスタム指示ファイル（`copilot-instructions.md` / `*.instructions.md`）が効くのは Chat/Agent/Edits のみで、インライン補完には直接効かない（英訳精度はデータの `_JP`/`_EN` 近接＋早見表の隣接タブ提示で補う）。
- 作業ローカル: sub1（`develop`）。`data/**` は未変更（回帰対象外）。`node_modules` が Windows ネイティブのためサンドボックスで `npm test` 不可 → 本体/Windows で `npm.cmd test` 確認を推奨。詳細は `_work_in_progress/2026-07-01_progress_copilot-localization-en.md`。

### AppearanceDetail 型付きスキーマ改修 — develop 統合 (2026-06-29)

- **`$Def_AppearanceDetail` / `$Def_AppearanceAttr` 正式スキーマ化**: `data/db_meta.json($VarsDef)` に `$Def_AppearanceDetail` / `$Def_AppearanceAttr` の `$DefType` を追加。`data/db_type.json($DefType)` の `AppearanceDetail` フィールドに `"$type": "$Def_AppearanceDetail[]|#Null"` / `"searchable": false` / `"$display.sectionWrapper": "appearanceDetailSection"` を宣言。`$ScalarDef` に `#Hexcode` / `#Hexcode_Color` の base type を追加。
- **`lib/section-renders/appearanceDetail.js` 新規追加**: `$Def_AppearanceDetail[]` を描画する専用セクションレンダラー。Formation でグループ化し、各エントリを「DesignElement / BodyPart / Laterality タグ ＋ 属性リスト（`vdict_*` / `value_Num_*` / `value_JP` / `about_JP`）＋ 補足テキスト」として描画。`$EnumDef_*` を global+local でマージ（`getMergedEnumDef`）し、NT ローカル辞書（`$EnumDef_DesignElement` 等）と global 辞書（`$EnumDef_DesignBodyPart` 等）の両方に対応。
- **NT Primary `db_Primary.json` 大量更新**: 旧形式の uppercase `Value_JP` / `Value_EN` を規約駆動の `value_JP` / `value_EN` へ全件移行（97 レコード × 複数エントリ）。`Formation: null` / `Laterality: null` の省略化・整合も実施。
- **`pages/characters.js` 修正 2 件**:
  - `quickStats` を **opt-in 専用** に変更（`$DetailLayout.quickStats` 配列が明示されている作品のみヒーロー帯に表示。未設定時は全 basicFields をテーブルに表示し、ヒーロー帯には出さない。以前は未設定時も先頭 3 項目を誤ってヒーロー帯に出していた）。
  - `AppearanceDetail` renderer import 追加（`lib/section-renders/appearanceDetail.js`）。
- **テスト修正 3 件** (既知失敗の解消):
  - テスト「`正式名称` が `''` を返す」「`Model Number` が `''` を返す」: quickStats opt-in 修正に伴い解消。
  - テスト「`資料名` が `''` を返す」: NT References メタフィクスチャに `#Ref_Reference` を追加し、fetch モックに NT References typedef ハンドラを追加して解消。
- **テスト新規追加 5 件** (Phase E):
  - `data.shape.test.js`: AppearanceDetail 正式スキーマ検証（`$DefType` 宣言・`$ScalarDef`・`$Def_AppearanceAttr` 内容・NT Primary uppercase フィールド件数）。
  - `pages.characters.ui-output.test.js`: NT キャラ #9 の AppearanceDetail セクション描画検証（折りたたみセクション・辞書解決ラベル・`vdict_*` / `value_Num` の表示）。
- Vitest: 136 テスト全 pass（修正 3 + 新規 5 込み）。
- ブランチ: `refactor-appearance-detail` → `develop` → `addon-ai-tag` の順でマージ・push 済み（Phase 0–3 完了）。詳細は `_work_in_progress/2026-06-29_progress_appearance-detail-merge-integration.md`。

### ローカライズ辞書 — 大陸名の英語表記統一 (2026-06-28)

- **`南雌大陸` の英訳を `Ivesouth Mainland` に統一**（`Evesouth Mainland`／`Ivesouth Continent` の表記不一致を解消）。対象: `data/Dictionaries/dict_Area.json`・`data/Localization/trans_PlaceName.json`・`data/References/ref_Region8.json`。
- **`然天大陸` の英訳を `Naitus Mainland` に統一**（`Naitus Continent` を是正）。対象: `data/References/ref_Region8.json`。
- これは DeepL 用語集再生成時の「読みグロス正規化」が炙り出した真の表記不一致への対応（User 判断）。修正後、用語集ソースは JA→EN 144／EN→JA 138 で**衝突 0**。DeepL 用語集も再登録（疎通確認済み: `南雌大陸→Ivesouth Mainland`／`然天大陸→Naitus Mainland`）。
- 作業ローカル: sub2（`develop`）。`data/**` 変更のため、本体ローカルで `npm test`（Vitest）の確認を推奨。

### DeepL 用語集 — 読み仮名グロス正規化（衝突対策） (2026-06-28)

- **`tools/deepl/build-glossary-source.mjs` v1.1**: 読み仮名併記形（`漢字(かな)`、例 `算象(アリスマ)諸国`）と素形（`算象諸国`）が同一 EN に対応して **EN→JA で衝突**する問題を構造的に解消。`stripReadingGloss` を追加し、「漢字直後のかなのみ丸括弧」だけを読みグロスとして検出（`(後天的)`/`(拡張装備あり)` 等の修飾括弧は誤爆させない）。
- **EN→JA**: 訳先 JP は常に素形を採用（機械訳にフリガナを混ぜない／素の漢字形を正とする）。**JA→EN**: グロスを剥いた素形もソースへ自動追加し、素形・併記形どちらの入力でも英訳が効くようにした（マッチ網羅の拡張）。
- **衝突ログの意味変更**: 読みグロス差は自動正規化され `glossary-conflicts.md` に出なくなり、残るのは「素形でも EN が食い違う」真の衝突のみ。これにより既存データの英語表記不一致 2 件（`南雌大陸`: Evesouth Mainland vs **I**vesouth Continent / `然天大陸`: Naitus **Mainland** vs **Continent**）を検出（User 判断で正規化）。
- 用語集を再登録: JA-EN 142→144（素形展開分）・EN-JA 140。`docs/deepl-localization.md` に §7「読み仮名グロスの正規化」を追記。作業ローカル: sub2（`develop`）。

### DeepL 翻訳 — 創作 DB ローカライズ運用の組み込み (2026-06-28)

- **監修済み辞書から DeepL 用語集を生成する仕組みを追加**: `data/Localization/trans_*.json` / `data/References/ref_*.json` / `data/Dictionaries/dict_*.json` の JP↔EN 対訳を抽出し、双方向の DeepL 用語集として登録できるようにした。固有名詞（作品名・地名・人物名・種族名等）の訳語ブレを防止。文章系フィールド（`Summary`/`BodyBlocks`/`about` 等）は用語集対象外。
- **`tools/deepl/` 新規スクリプト群**: `build-glossary-source.mjs`（辞書走査→用語集ソース TSV/JSON 生成・キー型自動判定・衝突ログ出力）、`deepl-client.mjs`（DeepL REST API 薄いラッパ・`.env` 自動読込・Node 18 対応）、`sync-glossary.mjs`（同名削除→再作成方式で用語集更新・`glossary_id` 書き戻し）、`evaluate-translations.mjs`（既存 `_EN` と DeepL 機械訳の突き合わせレポート・**データ書き換えなし**の添削補助）。
- **DeepL 用語集を実登録**: `100BL-CreationsDB JA-EN`（142 件）/ `100BL-CreationsDB EN-JA`（140 件）を作成。疎通確認で固有名詞（NumberTales / LotusNinea / Shôbai Technology / Zera Norumber 等）が正規表記に固定されることを確認。
- **npm スクリプト追加**: `deepl:build-glossary` / `deepl:sync-glossary` / `deepl:eval`。
- **ローカル環境設定**: `.env.example`（`DEEPL_API_KEY`）追加、`.gitignore` に `.env` 系を追加。生成物は `.cache/deepl/`（Git 管轄外・再生成可能）。
- **ドキュメント**: `docs/deepl-localization.md`（運用ガイド：用語集の仕組み・ワークフロー・方向別運用・添削補助・上書き禁止の境界・既知の制約）を新規作成し、`docs/localization-en-rules.md` §8 から相互リンク。
- **運用原則**: 既存 `_EN`/`_JP` の自動上書き禁止・創作本文の自動生成禁止を厳守。DeepL は「既存対訳の一貫適用」と「英訳突き合わせ（添削補助）」に限定。
- 作業ローカル: 本体（`develop`）。詳細は `_work_in_progress/2026-06-28_progress_deepl-localization.md`。

### サイトUI 紺×水色サイエンスファンタジー化 — テーマCSS＋キャラ紹介ヒーロー帯 (2026-06-27)

- **共通デザインシステム（`pages/characters.sass` / `pages/characters.css`）を「紺×水色 近代サイエンスファンタジー」へ刷新**: `:root` パレットを再設計（`--bg`/`--card`/`--accent`/`--border` ほか値変更）し、新トークン `--bg-deep` / `--panel` / `--accent-bright` / `--azure` / `--glow` / `--border-strong` を追加。既存変数名を維持して `var(--*)` 参照を一括追従させる最小差分方式。
- **空気感の追加**: `body` に紺グラデーション背景、`body::before` で微細グリッド＋星屑テクスチャ。`.site-header` を紺ガラス＋上端発光ライン、`.site-header h1` / `.name` を白→水色グラデーション文字。`.card` をガラス質＋14px角丸＋影、`.card h2` に左端の水色発光バー（`.detail-header h2` は抑制）。`.poster` を発光ボーダー＋内側グロー、`.pill` / `th` / `.tag` の可読性向上。
- **API GUI（`api/stylesheet.sass` / `api/stylesheet.css`）を同テーマへ統一**: 紺グラデ背景・ガラスカード・水色ボタン/フォーカス・深紺の出力エリア。
- **キャラ紹介ヒーロー帯（`pages/characters.js` + CSS）**: 詳細ビューを「枠付き発光バナー」構成へ再構成。`.detail` を縦積みにし、上部 `.detail-hero`（`.detail-hero__portrait` 縦長ポートレート ＋ `.detail-hero__main` 名前見出し/英名/チップ/クイックステータス）、下部 `.detail-body`（ギャラリー＋各セクション）を全幅で配置。`.detail-hero` は発光ボーダー＋上端アクセントライン＋ラジアルグロー（初回モックアップ準拠）。クイックステータス `.detail-quickstats` / `.detail-stat` は **`$DetailLayout.quickStats` を明示した時のみ**表示し、表示項目は基本情報テーブルから除外する（**1 項目 1 箇所**の原則・重複表示の防止）。既定では非表示。値解決は基本情報テーブルと同じ `resolveBasicField` を再利用。DOM は再構成したが `img.poster` / `.name-en` / `.kv-table` / `.section` 等の要素・クラスは保持し、全 UI 回帰テストのセレクタを維持。
- **`pages/characters.html`**: `<meta name="asset-version">` を `2026.06.27.1` に更新（キャッシュ反映）。
- 検証: jsdom で `renderDetail` を直接実行し、ヒーローバナー構成・クイックステータス生成・既存要素維持を確認（13/13・重複解消/既定オフ含む）。`.css` は正なる `.sass` から再コンパイルして整合（編集ツールの大容量ファイル末尾切断を `sass` 直生成で復旧）。Vitest 本体はローカルで実行（当環境は `rolldown` ネイティブバイナリ不在のため起動不可）。
- **クラッタ低減 / 視線誘導**: 背景テクスチャ（グリッド＋星屑）を `opacity 0.5 → 0.28` に抑制。ヒーローは発光控えめの静かな見出し帯（`--border` / `--shadow-md`、上端アクセントは細く）に調整し、ポートレートは `max-height` でバランス。`.detail-header h2`（#detail-title）はパンくず的に控えめ化し、ヒーローの名前を唯一の主役にして重複感を解消。
- **情報量バランス / 可読性 / サイズ感**: ヒーローを大きめ（ポートレート clamp 最大320px・名前 clamp 最大40px）にして余白の間延びを解消。既定でヒーローに基本情報先頭3項目の「要約タイル」を表示し、その項目はテーブルから除外（**1 項目 1 箇所**・重複なし）。詳細ギャラリーは `minmax(240px, 1fr)` の多列、本文系フォントは 15〜16px に拡大、テーブル行間も拡張。
- 詳細は `_work_in_progress/2026-06-27_progress_sci-fantasy-theme.md`。

### ロールプレイ／AGENTS.md 設定の整理・正典化 (2026-06-27)

- **`AGENTS.md`（リポジトリ直下）を新規作成し、扇一春ロールプレイ仕様の「正典（source of truth）」に集約**: 役割・人物像・口調（一人称/二人称/三人称）・OK/NG 口調例・制約・入口ファイル関係表を一本化。AGENTS.md 規約に従うエージェントの入口も兼ねる。
- **`CLAUDE.md` の `@import` バグ修正**: バックスラッシュエスケープでパス解決不能だった `@.github/\_roleplay-datas/...` を `@AGENTS.md` に修正。Cowork 等の `@import` 非展開環境でも声が届くよう、圧縮版「声カード」（一人称/二人称/OK・NG 例）をインライン保持。
- **重複削減**: `.github/copilot-instructions.md` のロールプレイ節をバナー＋正典参照＋最小声カードに圧縮。`.github/instructions/roleplay.instructions.md` も正典参照＋圧縮版声カード化（フル複製を解消）。`roleplay-technical.instructions.md` は現状維持。
- **リマインダー分散**: 巨大指示書の前半に `[ロールプレイ継続]` リマインダーを追加（CLAUDE 4 / copilot 3 箇所）。
- **付随修復**: 保存事故で末尾が途中切断されていた `CLAUDE.md` / `.github/copilot-instructions.md` / `CHANGELOG.md` の末尾を HEAD から復元。
- 作業ローカル: sub1（`develop`）。

### サブローカル並行作業の運用ルール追加 (2026-06-27)

- **`CLAUDE.md` / `.github/copilot-instructions.md` に「サブローカル並行作業運用（予備作業場）」節を追加**: 同一リモートを参照する複数ローカルクローン（本体ローカル + 汎用予備作業場のサブローカル ×2）の運用ルールを明文化。
- **発動条件**: Claude / AI エージェントは、本体ローカルと同時作業できない状況（特に本体が特定ブランチで作業中に別ブランチを並行する必要があるとき）では、サブローカルでの別ブランチ作業を自律判断で行う（当該状況では必須）。
- **安全則**: 着手前の `git branch --show-current` / `git status` 確認、同一ファイルの多重編集回避、`push`/`pull` による同期明示、`_work_in_progress/` への横断作業ログ記録、既存「ブランチ運用方針」の遵守。
- **配布方式**: git 管理ファイルへの記載で全ローカル環境へ commit / pull 経由共通配布（個別ローカルへの手書き複製は行わない）。`develop` ブランチに反映。

### カレンダー ICS 生成 — SUMMARY 改行バグ修正 (2026-06-26)

- **`tools/build-calendar-ics.mjs` SUMMARY 改行問題を修正**: `Name_JP` に改行文字が含まれるキャラクター名（例: `バイナ\n2(ツギ)`）が ICS の `SUMMARY` フィールドにそのまま流れ込み、Google Calendar のインポート・購読パースが失敗していた問題を修正。`summaryName` 変数を追加し、SUMMARY 生成前に改行を `/` に置換するよう変更。`DESCRIPTION` の英名フィールドは変更なし。

### Localization レイヤー 構造改善・仮データ投入 (2026-06-25)

- **`#Loc_Dict` エントリを `DataBases/db_meta.json` から `Localization/db_meta.json` へ移動**: References レイヤーと同様に、各作品の `Localization/db_meta.json` がカタログ所在地となる。`DataBases/db_meta.json` には `#Loc_Dict` を含めない。
- **`lib/sw-common.js` — `mergeLayerDatabases` 汎用メソッド追加**: `mergeRefDatabases` の実装を `mergeLayerDatabases(baseMeta, layerMeta, defaultLayer)` として一般化。`mergeRefDatabases` は thin wrapper に変更。
- **`DataFetcher.readLocMeta` 追加・`readWorkMeta` で呼び出し**: `Works_*/Localization/db_meta.json` を読み込み、`mergeLayerDatabases` で DataBases にマージする。
- **全 9 作品に `Localization/db_meta.json` 新規作成**: `#Loc_Dict` エントリ（`DB_Layer: "Localization"`）を収録。
- **全 9 作品の仮データ投入**: 作品タイトル + 一次キャラクター全名称（`Name_JP` / `Name_EN`）+ NT FormalName（`ナンバーテールズ#番機 → NumberTales ##`）を `trans_Dict.json` に格納（NT: 211件・FL78: 14件・その他 4〜14件）。`TransPolicy`・`Category` は既存英訳パターンから仮判定（原作者による確認・修正を前提とする）。
- **テスト追加**: `readWorkMeta merges Localization/db_meta.json` + `readDB resolves via Localization/db_meta.json` の 2 ケース追加。
- **全スイート 130/130 pass** ✅

### Localization レイヤー（英訳固有辞書 DB）追加 (2026-06-24)

- **新レイヤー `Localization` を追加**: フォルダ名 `Localization/`、カタログキープレフィックス `#Loc_*`、ファイル命名規則 `trans_*.json`（TRANSlate 由来）。
- **グローバル schema 新規作成**:
  - `data/Localization/db_type.json` — 12 フィールド定義（`Term_JP/EN`, `Term_EN_Alt`, `Category`, `TransPolicy`, `Scope`, `Summary_JP/EN`, `TransNote_JP/EN`, `RelatedTerms`, `Links`）
  - `data/Localization/db_meta.json` — `$EnumDef_TransPolicy`（5 件: 原語維持 / 意音ローカライズ / 意訳 / 音訳 / 和英併記）/ `$EnumDef_Category`（13 件）
- **全 9 作品に `#Loc_Dict` エントリを追加**（後に Localization/db_meta.json へ移動）。
- **9 作品の `trans_Dict.json` 作成**・ルーティング拡張（詳細は上のエントリ参照）。
- **テスト `tests/sw.db-layer-routing.test.js`**: Localization 層ルーティング・`#Loc_` prefix 剥がし・`findMetaDbEntry` の 3 ケースを追加。
- **全スイート 129/129 pass** ✅

### References レイヤー basicFields のレイヤー typedef 駆動化 (2026-06-24)

- **`pages/characters.js` `basicFieldKeys` をレイヤー typedef 駆動に変更**: `renderDetail` 内で、`currentLayerName` が非空のとき（References レイヤー等）、`layeredTypeDef.$DefType` の `$display.section:"basic"` エントリから `basicFieldKeys` を自動収集するよう変更した（従来は常に作品の `$DetailLayout.basicFields` を使用）。
- **`data/Works_NumberTales/DataBases/db_meta.json` に `#Ref_Reference` / `#Ref_Vocabulary` を追加**: `findDbCatalogEntry` が `DB_Layer:"References"` を返せるよう、NT 作品メタの `Databases` 直下に両エントリを追加した。これにより `currentLayerName = "References"` が確定し `fetchSharedLayerTypeDef` が実行される。
- **テスト**: `tests/pages.characters.ui-output.test.js` が 24/24 pass（旧 B-2 テストも解消）。全スイート 126/126 pass。

### Google カレンダー連携: 誕生日・記念日 ICS 自動生成・配信 (2026-06-24)

- **`tools/build-calendar-ics.mjs` 新規追加**: `data/Works_*/DataBases/db_*.json` の全公開レコードから `BirthDay`(単一) / `AnivDay`(配列) を収集し、終日・毎年繰り返し(`RRULE:FREQ=YEARLY`)の iCalendar(.ics) を生成する。
- **公開ルール順守**: `isPrivate` レコード、グローバル `CreationWorks.#Works_*.Works_Hidden`、作品別 `Databases` 配下(ネスト含む)の `#DB_*` に付く `DB_Hidden`/`Works_Hidden`、`{hideText}`・日付欠損を除外する。
- **決定的出力**: UID 安定化(作品+DB+索引+種別の SHA-1)・月日順ソート・固定 DTSTAMP により、購読側の再読込時に冪等反映される。
- **`package.json`** に `calendar:build` スクリプト、**`.gitignore`** に生成物 `/calendar/*.ics`(ビルド成果物・コミット対象外)を追加。
- **`.github/workflows/jekyll-gh-pages.yml`** に Node セットアップ＋生成ステップを追加し、`develop` への push 毎に `.ics` を生成して GitHub Pages へ配信する(`https://database.numbertales-radiann.net/calendar/100beautieslab-creations.ics`)。コミットバック不要。
- **テスト `tests/calendar.ics.test.js` 追加**: 除外ルール・UID 一意・終日繰り返し・行折返し(≤75 オクテット)・決定性を検証。
- **ドキュメント**: 利用方法・Google カレンダー購読手順は `docs/calendar-ics-spec.md` を参照。
- **初回イベント数**: 誕生日 19・記念日 131(計 150)。

### JP/EN 命名規則の標準化（Phase 2〜5 完了）(2026-06-22)

- **Phase 2 — typedef リネーム**: `data/db_type.json` および `data/Works_*/DataBases/db_type.json` の全 `$DefType` エントリで、`Name → Name_JP`、`FormalName → FormalName_JP`、`ModelName → ModelName_JP`、`Title → Title_JP`、`Term → Term_JP`、`DayAbout → DayAbout_JP`、`DB_Label → DB_Label_JP` 等の言語サフィックス付与を適用した。
- **Phase 3 — コードフォールバック追加**: Phase 4 のデータ移行完了まで旧フィールド名を許容する一時フォールバックを `lib/` / `pages/` / `pkg/` に追加した（`Name_JP || Name` 等のチェーン）。
- **Phase 4 — データ一括リネーム**: `data/Works_*/DataBases/*.json` 等の全レコードデータと `db_meta.json`（全 works）の `DB_Label → DB_Label_JP` を一括移行した。
- **Phase 4.5 — テスト修正 & `basicFields`/`subFields` ベース名化**: Phase 4 で生じたテスト失敗（`DB_Label`/`FormalName`/`Character` 参照）を修正し、`db_meta.json`（全 works）の `$DetailLayout.basicFields`/`.subFields` から `_JP`/`_EN` サフィックスを除去するベース名書式へ統一した。コードサイドでは `detailSubFieldKeySet`（`pages/characters.js`）と `detailSubFieldSet`（`lib/data-common.js`）がベース名・`_JP`・`_EN` の 3 バリアントを自動展開するよう拡張した。
- **Phase 5 — フォールバック除去（本 PR）**: Phase 3 で追加した旧フィールド名フォールバックを全箇所から削除した。
  - `lib/wrapper-common.js`: `?? value.DayAbout` 削除
  - `lib/section-renders/dblink.js`、`relation.js`: `|| found?.Name`、`|| found?.FormalName`、`|| found?.ModelName` 削除
  - `pages/characters.js`: `getRecordPrimaryTitle`、`getRecordSecondaryTitle`、画像ログ、`shownKeys` 分岐から旧裸フォームを除去
  - `pkg/cloudflare/scripts/migrate.mjs`: `?? info?.Title`、`?? info?.Works_Summary` 削除
  - `pkg/nodejs/index.mjs`: `listWorks()` 戻り値から廃止フィールド `Title`、`Works_Summary` を除去し JSDoc 更新
- **テストデータ更新**: `tests/wrapper-common.test.js` のテストデータを `DayAbout → DayAbout_JP` に更新。
- **注意**: Cloudflare D1/R2 の再同期（`scripts/migrate.mjs` 再実行 → `wrangler deploy`）は別途実施が必要。

### addon-ai-tag: API エンドポイント分離・AIHints Bearer 認証追加 (2026-06-21)

- **`pkg/cloudflare/wrangler.toml` (addon-ai-tag)**: Worker 名を `creationsdb-api-ai` に変更し、ルートを `/api/v1/*` から `/api/ai/*` に変更。公開 API (`develop` / `creationsdb-api`) との共存体制を確立した。
- **`pkg/cloudflare/worker.js` (addon-ai-tag)**: パスプレフィックス正規表現を `/api/v1` → `/api/ai` に変更。`checkAiAuth()` 関数を追加し、AIHints エンドポイント（`/:work/:db/aihints` / `/:work/:db/aihints/:idx`）への全リクエストに Bearer トークン認証を適用した。`AI_ACCESS_TOKEN` が未設定の場合はローカル開発向けにバイパス。`errorResponse()` を拡張して追加レスポンスヘッダーに対応した。
- **`docs/aihints-spec.md`**: エンドポイント URL を `/api/v1/` → `/api/ai/` に統一更新。認証セクション（§3-0）を新設し、Bearer トークンの取得・設定方法と 401 レスポンス仕様を記載した。
- **`docs/api-sw-spec.md` §0**: API 三層構成（公開実 API `/api/v1/` / AI 実 API `/api/ai/` / 疑似 API）の対比表を更新。`/api/ai/` エンドポイント説明と Bearer 認証注記を追加した。
- **`docs/deploy-howto.md` §7**: AIHints 疎通確認の URL を `/api/ai/` に修正（旧: `/api/v1/`）。`AI_ACCESS_TOKEN` シークレット設定手順を §7-3 に新設した。

### Cloudflare Workers 実 API 初回デプロイ完了・疎通確認 (2026-06-21)

- **`pkg/cloudflare/wrangler.toml` TOML パース修正**: `routes = [...]` が `[vars]` / `[[d1_databases]]` スコープ内に誤配置されており、wrangler が `vars.routes` または `d1_databases[0].routes` として解釈する問題を修正。TOML の root-level キーはすべての `[section]` / `[[array]]` ヘッダーより前に配置しなければならない仕様に従い、`routes = [...]` を先頭スカラー群の直後に移動した。合わせて `[env.production]` セクション（冗長な重複定義）を削除。
- **`pkg/cloudflare/scripts/migrate.mjs` SQLITE_TOOBIG 修正**: `records` テーブルへの D1 INSERT で D1 の 1 文あたり約 100KB 上限を超えて `SQLITE_TOOBIG` が発生する問題を修正。`d1BatchInsert()` を複数 VALUES の一括 INSERT から 1 レコード 1 INSERT 文（`D1_BATCH_SIZE = 10` ファイルあたり 10 文）に変更した（`migrate-aihints.mjs` と同方式）。
- **初回デプロイ・疎通確認完了**: `database.numbertales-radiann.net/api/v1/*` への Worker デプロイが完了し、全エンドポイントの動作を確認した（`/works` 7件・`/Primary/records` 376件・単一レコード取得・FTS5 全文検索）。

### ADR-0001 採択: API 配信基盤を Cloudflare Workers + R2 + D1 へ移行 (2026-06-21)

- **ADR-0001** を採択。API 配信基盤を GitHub Pages + Service Worker の疑似 API から、Cloudflare Workers + R2 + D1 による実 API へ移行する設計を確定した。
- **インフラ作成**: R2 バケット `creationsdb-data`（JSON 静的ミラー）、D1 データベース `creationsdb-d1`（FTS5 検索インデックス）を Cloudflare アカウントに作成した。
- **D1 スキーマ適用**: `pkg/cloudflare/schema/d1-init.sql` を新規作成し、`works` / `dbs` / `records` テーブルと FTS5 仮想テーブル (`records_fts`)・同期トリガーを D1 に適用した。
- **マイグレーションスクリプト**: `pkg/cloudflare/scripts/migrate.mjs` を新規作成。`data/**/*.json` の全 JSON を R2 へアップロードし、作品メタ・DB メタ・レコードを D1 へ投入する。`$IndexDef`（フラット型・ネスト型両対応）から主インデックスキーを自動解決する。
- **Worker 全面改修** (`pkg/cloudflare/worker.js` v2.0.0):
  - データアクセス層を GitHub Pages HTTP fetch → R2 `env.BUCKET.get()` / D1 `env.DB.prepare()` に差し替えた。
  - 検索エンドポイント (`/search`) を D1 FTS5 クエリに変更した。
  - `Works_Hidden` / `DB_Hidden` を D1 クエリレベルで判定するよう改修した。
  - 単一レコード取得を D1 `records` テーブルのインデックスクエリに変更した。
- **wrangler.toml 更新**: R2 バインディング・D1 バインディング・カスタムドメインルーティング (`database.numbertales-radiann.net/api/v1/*`) を追加した。
- **ドキュメント更新**: `CLAUDE.md` / `.github/copilot-instructions.md` / `docs/api-sw-spec.md` / `pkg/cloudflare/README.md` を新アーキテクチャに合わせて更新した。
- **ADR-0002 ドラフト**: Google Cloud (Cloud Run / GCE) を画像生成・バッチ処理専用バックエンドとして設計するドラフトを `_work_in_progress/2026-06-21_progress_cloudflare-api-adr2-gcloud.md` に作成した。GCP プロジェクト ID 確認後に正式着手予定。
- **Service Worker 疑似 API は継続稼働**: `/pages/v1/`, `/svc/v1/` は `_DBLink`/`_Jump` 解決を含む完全 enrich 付き疑似 API として GitHub Pages 上で引き続き稼働する。

### `*_DBLink` suffix セクションレンダラー実装・`ThisMasters` リンク対応

- `lib/section-renders/dblink.js` を新規実装し、`*_DBLink` suffix フィールドを「キャラクターリンク参照」セクションとして描画する `dbLinkSection` renderer を追加した。
  - `$display.sectionWrapper` の指定は不要。`*_DBLink` suffix を自動検出して `CharacterSectionRendererRegistry` に登録する suffix-based dispatch。
  - `$Def_DBLinkRef` 形式（`{ _Work, _DB, {IndexKey: Value} }`）に基づき非同期でキャラクター名をハイドレーション。同DB・クロスDB・クロスワーク参照に対応。ネストインデックス（例: FLInvestigator78 の `Card: { Stoat, StoatNum }`）は subset match で解決。
  - `isPrivate: true` への参照はクライアント側フィルタで非表示にし、全タグ非表示の場合はセクションごと隠す。
- `lib/section-wrapper-common.js` の `structuredObjectSection.match` に `*_DBLink` suffix 除外を追加した。単一オブジェクト形式（`$Def_DBLinkRef|#Null`）の `*_DBLink` フィールドが `structuredObjectSection` に横取りされる問題を修正。
- `lib/section-renders/thisMasters.js` の `hydrateThisMastersLink` を `$Def_DBLinkRef` 形式へ刷新した。
  - 旧フォーマット: `{worksTitle, dbName, _Search: [{hashTag, key}]}` → 新フォーマット: `{_Work, _DB, {IndexKey: Value}}`
  - スカラーインデックス（`Drc: "E"` など）・ネストオブジェクト（`Card: {Stoat, StoatNum}` など）どちらも解決。
  - `about` テキストが空のエントリでリンクが付与されないバグを修正した（`!aboutText` 早期 return がリンク処理を飛ばす問題）。
- `data/Works_NumberTales/DataBases/db_Primary.json`（18件）と `db_SemiPrimary.json`（3件）の `ThisMasters._DBLink` を新フォーマットへ一括移行した。
  - `EnrichmentProcessor` が使うレコードルートの `_DBLink`（マージ用、`db_SelfSecondary.json` 等）は旧フォーマットのまま維持。

### IdentityMotif を正源とした AIHints 再構築モード追加（NumberTales/DB_Primary 全件適用）

- `tools/patch-aihints.mjs` に新モード `--apply-identitymotif` を追加。レコードの `IdentityMotif[]` フィールド（`Array<{Formation: #DictIndex, Motif: {Motif_JP: #String[], Motif_EN: #String[]}}>`）を **AI タグの単一正源**として `AIHints.common` / `AIHints.forms.<formation>` を再構築する。
  - 構造的正源は IdentityMotif より優先する: 尻尾形状 = `TailsUnit`（`parseTailsUnit` + `buildTailDescription`）、外見年齢 = `ConceptAge`（`ageBandOf`）、体格 = `Height_cm`（新ヘルパー `heightBandOf`）。これらの正源由来文字列は `common.silhouette_features` 先頭と `forms.*.ai_tags` の form タグ直後に必ず注入され、IdentityMotif 側に同種記述があっても捨てられる。
  - 番号刻印の位置・デザインは 2026-06-08 セッションで導入した単一スロット記述を正とするため、`common.immutable_traits` から「番号刻印に関する行」（`'#N' number marking` / `number 'N' marking` / `no number identifier` を含む行）のみ既存値を引き継ぐ。これにより `--rewrite-corefolder-nld` テンプレの `marking placement` 部が TODO に戻らない。
  - corefolder 形態には `COREFOLDER_DEFAULT_IMMUTABLE_CONSTRAINTS` / `COREFOLDER_DEFAULT_NEGATIVE_KEYWORDS` の structural default を再注入。humanoid 形態は正源データが無いため `immutable_constraints` / `negative_keywords` を `null` に設定する（schema 上 `#String[]|#Null` で許容）。
  - `forms.*.negative_visuals` は対向 formation の Motif_EN 差分から body 系 + 構造的正源（尻尾本数・体格・年齢）を除外。`prompt_export` / `negative_prompt_export` は `ai_tags` / `negative_visuals` を `, ` 結合で再生成。
  - corefolder の `silhouette_notes.body_description` には球体本体行 + IdentityMotif の body 系から合成した `<color> base coloring (synthesized from IdentityMotif)` 行を必ず投入し、`extractBaseColor()` がテンプレ生成時に正しい色を取り出せるようにする（新ヘルパー `synthesizeBaseColorFromMotif` / `COLOR_WORDS` 約 50 色辞書）。
  - 適用結果: `data/Works_NumberTales/DataBases/db_Primary.json` で `identitymotif-applied = 89` / `identitymotif-cleared = 3`（IdentityMotif が全空のレコード）/ `skipped-no-aihints = 13`。残りは AIHints 未設置レコード。
- IdentityMotif の Motif_EN を分類するためのヘルパー群を追加: `normalizeMotifEntry()`（lowercase + 括弧除去 + 空白正規化）、`classifyMotifEntry()`（`form|attached|outfit|body|misc` を末尾語ベース辞書で判定。未マッチは `misc` で `outfit_features` 末尾に保持して取りこぼし防止）、`buildAihintsFromIdentityMotif()` / `clearAihintsTagsForNoIdentityMotif()` / `applyIdentityMotifToAihintsInRecord()`。
- テスト追従: `tests/aihints.schema.test.js` の humanoid 形態 `immutable_constraints` / `negative_keywords` 期待値を「array または null」へ緩和（IdentityMotif 駆動再構築仕様と schema `#String[]|#Null` 宣言に整合）。aihints.schema 11/11 pass、全体 110/116 pass（残り 6 件は本変更前から残る pre-existing failure: `commons.secondaries` / `data.shape` / `enrich.dblink.jump.merge` / `pages.characters.ui-output`）。

### AIHints `silhouette_notes` の構造化 + corefolder NLD テンプレ化（NumberTales/DB_Primary）

- `Works_NumberTales/DataBases/db_type.json` の `$Def_AIFormVariant.silhouette_notes` を `#String[]` から `$Def_AISilhouetteNotes|#Null` に変更。`$Def_AISilhouetteNotes` は `{ body_description: #String[], attached_items: #String[] }` の 2 フィールド構造で、素体（球体本体・球状コア・人型上半身）と装着付属品（ハーネス・髪飾り・首輪・襷・カフ等）を分離して保持する。
- `tools/patch-aihints.mjs` に 2 つの新モードを追加。
  - `--migrate-silhouette-structure`: 既存の flat array 形式を object 形式へ自動分割移行。`harness` / `ribbon` / `hairband` / `hairclip` / `hairpin` / `collar` / `choker` / `scarf` / `cape` / `cloak` / `halo` / `wristband` / `hood` / `accessory` / `wrapped around` / `barrel-shaped` 等の装着具語を含むエントリは `attached_items` へ、それ以外は安全側に倒して `body_description` に残す。同時に schema 宣言順（`form_tags` → `outfit_features` → `silhouette_notes` → `immutable_constraints` → `negative_keywords` → `ai_tags` → ...）へキーを再整列する。
  - `--rewrite-corefolder-nld`: `forms.corefolder.natural_language_description` を「`Corefolder form: a spherical cushion-like body in {color}, with the number '{N}' {marking placement}; {accessory}.`」のテンプレートで再生成。humanoid 衣装語（`coat` / `dress` / `bodysuit` / `pants` / `shoes` 等。`outfit` は corefolder 衣装バリアントで正当利用があるため除外）の混入を検知して強制再生成し、`extractMarkingInfo()` でローマ数字・漢字・カタカナ・ひらがな番号 / 「no number identifier」明示にも対応する。`--force-rewrite-nld` で全件強制再生成。
- `buildDefaultSilhouetteNotes(num, formKey)` を新設し、`--suggest` / `--upgrade-schema` 経由の scaffold 投入も object 形式へ更新。`detectVisualTodos()` と `applyVisionResultsToAihints()` も object 形式に対応（既存の `corefolderSilhouetteNotes[]` / `humanoidSilhouetteNotes[]` キーは下位互換として `body_description` 側へ追記される）。
- 適用結果: `Works_NumberTales/DataBases/db_Primary.json` で 89 レコードを object 形式へ移行 + 82 レコードの corefolder NLD をテンプレで再生成。`#57` の `immutable_traits` は番号刻印位置を「髪束の上」ではなく「黄色い本体表面（頭部近く）に縦書き」へ手動修正。`#42` は behavior 描写が混入した旧 NLD を再生成で除去。
- テスト追加: `tests/aihints.schema.test.js` の corefolder / humanoid 形態 silhouette_notes アサーションを object 形式へ更新（`body_description` は非空必須、`attached_items` は配列であれば空も許容）。corefolder NLD が球体本体テンプレートに準拠し humanoid 衣装語を含まないことを検査する新規ケースを追加。
- ドキュメント整備: `docs/ai-hints-usage.md` の §4（silhouette_notes の object 化記述）、新節 §9.6（`--migrate-silhouette-structure`）、新節 §9.7（`--rewrite-corefolder-nld`）、`.github/copilot-instructions.md` の AIHints 運用ルール、本 CHANGELOG に反映。
- 回帰確認: `tests/aihints.schema.test.js` 11/11 pass。既存失敗 6 件（commons.secondaries / data.shape / enrich.dblink.jump.merge / pages.characters.ui-output）は本変更前から残る無関係な失敗。

### AIHints corefolder 形態 vision-fill バッチ（NumberTales/DB_Primary）+ `numberMarkingPlacement` 正規表現拡張

- `Works_NumberTales/DataBases/db_Primary.json` の AIHints 保有レコードについて、`tools/patch-aihints.mjs --apply-vision-results --apply` を 4-5 件単位の小バッチで反復実行し、corefolder 形態の `silhouette_notes` / `immutable_constraints` / `negative_keywords` / 番号マーキング位置 (`common.immutable_traits` 内の単一スロット記述) のキャラ固有 TODO を vision 観察結果で穴埋めした。
- 適用範囲: 整数 Num の `#1`〜`#99` のうち 80 件 + 特殊番号 `2-alt` / `10-alt` / `000` の 3 件 = 計 83 件。各バッチは `.cache/vision-results-batch-corefolder-*.json` として保存し、`.cache/merge-batch.mjs` で `.cache/vision-results.json` にマージしてから `--apply` で書き込む（gitignore 配下の `.cache/` のみを一時領域として使用）。
- 個別対応事例: `#5` / `#8` / `#15` は -1 画像でマーキングを確認できず、追加の corefolder 画像（`-2.png`、concept サムネ）から手動補正。`#15` はハーネスベルトに半分隠れたローマ数字 `XV`。`#10-alt` は本体が黒黄縞の保護ケースに完全格納されており、ケース正面のローマ数字 `X` を識別子として記録した。`#2-alt` は化学異性体プレフィックス風表記 `Bi 2 nor`、`#000` はネコ耳バリエーション（フォックス耳でない点を silhouette に明記）+ 下線付き `000` 表記、など。
- スキップ判定: corefolder 画像が未整備のレコード（`#28` / `#51` / `#67` / `#70`）と、キャラデザイン自体が保留中のレコード（`#38` / `#54` / `#59` / `#79` / `#80` / `#82` / `#83` / `#90` / `#91` / `#95`）はバッチから除外し、既存の `TODO:` プレースホルダを保持。残 TODO は `#28`（要画像）と上記未整備キャラのみ。
- `tools/patch-aihints.mjs` の `applyVisionResultsToAihints()` で `numberMarkingPlacement` の置換対象正規表現を 4 パターン（`^TODO: number '...' marking placement` / `^'#N...' number marking` / `^number 'N' marking` / `^number 'N' ...`）に拡張し、`flatMap` + `replacedOnce` フラグで「レコード内 1 件のみ置換」を保証した。これにより既存の `'#N' number marking (immutable)` 形式や `number 'N' as her core identifier` 形式のレガシー記述も vision-fill 対象になる。
- 既知の小バグ: `--records` に整数化できる特殊番号（`000` 等）と他の特殊番号を同時指定した場合、集計表示で `0` に丸められて適用カウントが減ることがある。実体は `parseRecordSpec()` が string/number 両形を Set 追加しており、単独実行では正常に書き込めることを確認済み（`#000` も最終的に書き込み完了）。集計表示の改修は後続セッションで実施予定。
- 編集対象: `data/Works_NumberTales/DataBases/db_Primary.json` のみ。他作品 / 他 DB は `AI_Optout: true` により対象外。
- 回帰確認: `tests/aihints.schema.test.js` を含む AIHints 系テストは pass 維持。既存失敗 6 件（commons.secondaries / data.shape / enrich.dblink.jump.merge / pages.characters.ui-output）は本変更前から残る無関係な失敗。

### AIHints スキーマに corefolder 形態強化フィールドを追加 + `--upgrade-schema` モードを新設

- `Works_NumberTales/DataBases/db_type.json` の `$Def_AIFormVariant` に 3 つの新フィールドを追加した（順序: `outfit_features` → `silhouette_notes` → `immutable_constraints` → `negative_keywords` → `ai_tags`）。
  - `silhouette_notes` (`#String[]|#Null`): 形態シルエットを 1-2 行で視覚言語化（本体形状/突出部/装着具）。
  - `immutable_constraints` (`#String[]|#Null`): キャラ単位で再宣言する不変制約（例: 「腕を描かない」「humanoid 私服にしない」）。
  - `negative_keywords` (`#String[]|#Null`): キャラ別ブラックリスト（`feet` / `legs` / `arms` / `hoodie` 等のフラットな NG キーワード）。
- `$Def_AIHints` トップレベルに 2 つの新セクションを追加した（順序: `common` → `work_common` → `forms` → `alt_modes`）。
  - `work_common.reference_images.corefolder_reference[]` / `humanoid_reference[]`: 作品共通の設計図/カットモデル画像 URL を全キャラから参照可能にする（`Images/Ref_Glossary/concept-figure/` 等の `cnsp-fg_NTsCoreFolder.png` / `cnsp-fg_NTsHumanoid.png` を自動収集）。
  - `alt_modes.corefolder_dressed` (`allowed: #Boolean|#Null`, `outfit_source: #String|#Null`): 「コアフォルダ装着時に humanoid 衣装を重ねる」など将来予約モード（既定 `null`）。
- `tools/patch-aihints.mjs` に `--upgrade-schema` モードを新設。既存レコードへ差分追加のみを行い、入力済み値は上書きしない（`!('field' in obj)` ガード）。corefolder 形態には structural default（`silhouette_notes` の球体本体 + 安全ハーネス記述、`immutable_constraints` の腕脚/手禁止 + 頭部ハーネス保持、`negative_keywords` 10 件）を自動投入し、humanoid 形態とキャラ固有スロットは `TODO:` プレースホルダで残す。
- `--suggest` モードの corefolder scaffold に [D] 尻尾本数テンプレ（`exactly N ${unit} total: upper trunk forks into TODO bundles of TODO ${unit} each, lower trunk has TODO single ${unit}, no more no less`）と [E] 番号マーキング位置 TODO（`TODO: number 'N' marking placement (single fixed slot, e.g., back center / collar tag / harness front)`）を投入し、AI が尻尾本数/番号配置を取り違える問題への耐性を強化した。
- `--fill-todos` モードに、`TailsUnit` から尻尾本数テンプレを `common.silhouette_features` へ自動追記する処理を追加（既に同形式テンプレが存在すれば再追加しない）。
- `--apply-vision-results` の `VisionResult` typedef に 7 フィールドを追加: `corefolderSilhouetteNotes[]` / `humanoidSilhouetteNotes[]` / `corefolderImmutableExtras[]` / `humanoidImmutableExtras[]` / `corefolderNegativeKeywords[]` / `humanoidNegativeKeywords[]` / `numberMarkingPlacement`。corefolder 側は重複除去で追記、humanoid 側は TODO スロット置換、`numberMarkingPlacement` は `common.immutable_traits` の `TODO: number '...' marking placement (...)` を単一スロット記述で置換する。
- 適用範囲: `Works_NumberTales/DataBases/db_Primary.json` の AIHints 保有 92 レコード全てへ `--upgrade-schema --apply` を完了（schema-upgraded=91 + schema-unchanged=1）。AI_Optout 設定済みの他 DB / 他作品は対象外。
- テスト追加: `tests/aihints.schema.test.js`（10 ケース）で schema 宣言・フィールド順序・92 レコードへの structural default 投入を検証。
- ドキュメント整備: `docs/ai-hints-usage.md` の corefolder 形態節と `--upgrade-schema` 節、`.github/copilot-instructions.md` の AIHints 運用ルール、本 CHANGELOG に反映。
- 回帰確認: 新規 10 ケース + 既存 99 ケース pass。既存失敗 6 件は本変更前から残る無関係な失敗。

### `AI_Optout` による DB 単位の AI タグ生成 / AI 学習抑止フラグを追加

- 作品別 `db_meta.json` の `Databases.#DB_<DbName>` 直下に `"AI_Optout": true` を置くことで、対象 DB に対する AI 関連自動処理を抑止する単一フラグを新設した。アクセス制御フラグ（`DB_Hidden` / `Works_Hidden`）と異なり API 配信は遮断せず、AI 利用に対する opt-out 表明として機能する。
- `tools/patch-aihints.mjs` の全モード（`--suggest` / `--apply` / `--fix-refs` / `--fill-todos` / `--gen-vision-tasks` / `--apply-vision-results`）に `AI_Optout` ガードを実装。設定済み DB への書き込み・解析を exit code `2` で拒否する。緊急時のみ `--force-ai-optout` でバイパス可能。
- 作品別 `db_meta.json` 欠損時はチェックをスキップ（既存の欠損耐性方針に追従）。スキーマ (`$Def_DatabaseCatalog`) には宣言しない（`DB_Hidden` / `Works_Hidden` と同設計）。
- 初期適用: `Works_NumberTales/DataBases/db_meta.json` の `#DB_Primary` を**除く 19 DB / Ref エントリ**へ `AI_Optout: true` を付与済み（`DestinyFoxRecords` / `FLInvestigator78` / `NumberTales` の Semi/Self/Secondary / `Ref_Glossary` / `Ref_Reference` / `PastDivers` / `Proxies` / `ShouArRiders` / `SinisterChangingGirls` / `UnauthedLogica` / `UnibyteLive` 各 DB）。`Works_NumberTales/#DB_Primary` のみ既存の自由運用 DB として未付与のまま残す。
- ドキュメント整備: `docs/api-sw-spec.md` §5.5、`docs/ai-hints-usage.md` §7 表、`.github/copilot-instructions.md` の運用ルール、本 CHANGELOG に反映。
- 回帰確認: `tests/data.sanity.test.js` / `tests/sw.enrich.basic.test.js` / `tests/meta.catalog.schema.test.js` / `tests/sw.dbmeta.tolerance.test.js` は全件 pass を維持。

### `tools/patch-aihints.mjs` に特殊番号（string `Num`）レコード対応 + Agent セッション再現プレイブックを整備

- `parseRecordSpec()` を拡張し、`000` / `2-alt` / `10-alt` / `67-old` のような string `Num` トークンを `--records` で受け付けるようにした。純整数トークンは number / string 両形式を Set に追加して後方互換を維持。
- `gen-vision-tasks` / メインループの `typeof num !== 'number'` ガードを number / string 両許容へ緩和。humanoid 画像マッチ正規表現を `art_img([0-9A-Za-z\-]+?)-humanoid` に拡張し、string Num と同体画像の関連付けを可能にした。
- `Works_NumberTales/db_Primary.json` の #97 ・ #98 ・ #99 と、特殊番号レコード #000 ・ #2-alt ・ #10-alt へ `AIHints` を scaffold 生成→視覚解析適用→JSON 由来 TODO 補完まで適用した（vision-applied=6 / todos-filled=3）。詳細は `docs/ai-hints-usage.md` §9 「Agent セッション再現用プレイブック」を参照。
- **適用範囲の明示**: 今回の作業と検証は **`data/Works_NumberTales/DataBases/db_Primary.json` のみを対象に適用されている**。他作品・他 DB（`Secondary` / `SemiPrimary` / `SelfSecondary` / `Proxy` 等）へ転用する際は画像ディレクトリ構造・`Images.*_PNGPath` 規則・作品別 schema の差異を個別に検証の上、`--work` / `--db` / 画像パス解決ロジックを調整すること。
- 現状 `Works_NumberTales/DB_Primary` では参照画像がない以下 13 レコードは恒久的に AI タグ未付与のまま保持し、クエリ件数としてトラッキングする: `#38`, `#54`, `#59`, `#67-old`, `#79`, `#80`, `#82`, `#83`, `#90`, `#91`, `#95`, `#0`, `#00`。
- 回帰確認: `tests/data.sanity.test.js` / `tests/sw.enrich.basic.test.js` は全件 pass を維持。

### `tools/patch-aihints.mjs` に helper の named export と import gate を追加 + 残 TODO 一括補完

- `parseTailsUnit` / `buildTailDescription` / `extractExpressionHints` を named export 化し、外部スクリプトから再利用可能にした。既存挙動への影響なし。
- ファイル末尾の `main()` 呼び出しを `import.meta.url` で CLI 直接実行時のみ起動する import gate に変更し、helper を import した際の副作用（CLI が走り出すこと）を防止した。
- これらを利用して `.cache/fill-residual-todos.mjs`（一回限りスクリプト）で `Works_NumberTales/db_Primary.json` 内の JSON 由来 TODO を一括補完した。対象 TODO: `common.expression_tendency[*]`（`extractExpressionHints` 由来）/ `common.age_appearance` / `forms.*.ai_tags[*]`（age / ear / tail）/ `forms.*.natural_language_description`（既存 `ai_tags` から 1 文生成）/ `common.silhouette_features[*]`（`buildTailDescription` 由来）。
- 26 records, 70 fills 適用後、`Works_NumberTales/db_Primary.json` 内の `AIHints.*` 配下の `TODO:` プレースホルダはゼロになった。
- 書き戻し時は元ファイルの主要 EOL（CRLF/LF）を検出して統一し、混在による差分爆発を防ぐ実装。
- 回帰確認: `tests/data.sanity.test.js` / `tests/sw.enrich.basic.test.js` は全件 pass を維持。

### `tools/patch-aihints.mjs` に視覚解析ワークフロー (`--gen-vision-tasks` / `--apply-vision-results`) を追加

- `patch-aihints.mjs` に 2 つのモードを追加し、視覚 TODO（`palette_priority` / `silhouette_features` の hair・eye / `forms.*.outfit_features` / `forms.*.ai_tags` の hair・eye・outfit）を Agent 画像解析と組み合わせて埋める半自動ワークフローを構築した。
  - `--gen-vision-tasks`: 視覚 TODO が残るレコードを走査し、各レコードの concept / corefolder / humanoid 画像 URL・ローカルパス・既存 ai_tags をまとめた `.cache/vision-tasks.json` を生成する（Agent 解析用マニフェスト）。
  - `--apply-vision-results`: `.cache/vision-results.json`（Agent が画像解析結果を構造化した JSON）を読み込み、`applyVisionResultsToAihints()` で TODO を置換する。欠落フィールドは「変更しない」扱いで TODO を保持し、部分適用に対応する。
- `PatchResult.status` に `vision-applied` / `vision-unchanged` / `vision-no-result` を追加し、サマリ表示で件数を可視化した。
- `genVisionTasksToFile()` に `aihints.forms` が `null` のケースに対する null ガードを追加。
- 適用範囲: `Works_NumberTales` 一次創作 DB の #41-#65 のうち解析が確定した 23 レコードへ palette・silhouette・corefolder outfit を補完した。残レコード（#66-#69 など）は次セッション以降に追加解析する。
- 回帰確認: `tests/data.sanity.test.js` / `tests/sw.enrich.basic.test.js` は全件 pass を維持。

### `$Def_AI*` スキーマを作品別 `$VersDef` へ移動 + `--fix-refs` フラグ追加

- `data/db_type.json` のグローバル `$VarsDef` から `$Def_AIColorPalette` / `$Def_AIReferenceImages` / `$Def_AIHintsCommon` / `$Def_AIFormVariant` / `$Def_AIHintsForms` / `$Def_AIHints` の 6 定義を削除した。
- 上記 6 定義を `data/Works_NumberTales/DataBases/db_type.json` の `$VersDef` へ移動した。AI 形態構造は作品ごとに異なるため、作品固有のスコープへ寄せる設計変更。グローバル `$DefType` 内の `AIHints` フィールド宣言（`"$type": "$Def_AIHints|#Null"`, `"$display": { "auto": false }`）は保持。
- `$Def_AIReferenceImages` に `concept` / `corefolder` / `humanoid` / `corefolder_arts` フィールドを追加し、concept-first 参照構造に対応した。
- `tools/patch-aihints.mjs` に `--fix-refs` フラグを追加。既存 AIHints の `reference_images` のみを `resolveImageInfo()` で再構築し、`identity_tags` / `ai_tags` / `natural_language_description` 等のタグ・テキスト類は保持する。AIHints が存在しないレコードは `skipped-no-aihints` としてスキップする。
- 上記に伴い `resolveImageInfo()` を拡張。全 corefolder 画像を `corefolderImages[]` に収集し先頭を `corefolderUrl` に設定。`arts/corefolders/` 系を `corefolderArtImages[]`、`arts/humanoids/` 系を `humanoidImages[]` に分類して返す。
- `buildFormReferenceImages()` を新規追加。`concept` 画像が存在する場合は `main = conceptUrl`、形態固有画像は `formKey`（`corefolder` / `humanoid`）スロットへ格納する concept-first 構造。
- `fixRefsInRecord()` を新規追加。レコードの AIHints をディープコピーして各 `reference_images` のみ差し替える。
- 回帰確認: `tests/data.sanity.test.js` / `tests/sw.enrich.basic.test.js` は全件 pass を維持。

### `tools/patch-aihints.mjs` に `--suggest` フラグを追加 + Agent プロンプトファイル新規作成

- `patch-aihints.mjs` に `--suggest` フラグを追加。`TailsUnit` / `GenderType` / `Character` / `Summary` などの既存フィールドから機械的に導出できる値を自動入力する半自動モード。視覚情報が必要な項目（`palette_priority` / 髪色・目色）は `TODO:` / `[TRANSLATE → ...]` 形式のプレースホルダで残す。
- 上記に伴い `buildScaffold()` の `palette_priority` バグ（配列 `[...]` 形式）をオブジェクト `{primary, secondary, accent}` 形式に修正し、`$Def_AIColorPalette` schema との整合を確保した。
- `--suggest` を支える補助関数 8 つを追加: `parseTailsUnit` / `buildTailDescription` / `extractExpressionHints` / `buildNlDescriptionHint` / `buildNegativeVisuals` / `buildSuggestedCorefolderForm` / `buildSuggestedHumanoidForm` / `buildSuggestedScaffold`。
- `.github/prompts/aihints-fill.prompt.md` を新規作成。Copilot Agent モードで `AIHints` の残 TODO を既存フィールドの変換・翻訳によって対話的に補完するワークフロープロンプト（Step 0-5 構成、フィールド対応ルールテーブル・変換早見表付き）。
- 回帰確認: `tests/data.sanity.test.js` は 3/3 pass を維持。

### IdentityMotif を正源とした AIHints 再構築モード追加（NumberTales/DB_Primary 全件適用）

- `tools/patch-aihints.mjs` に新モード `--apply-identitymotif` を追加。レコードの `IdentityMotif[]` フィールド（`Array<{Formation: #DictIndex, Motif: {Motif_JP: #String[], Motif_EN: #String[]}}>`）を **AI タグの単一正源**として `AIHints.common` / `AIHints.forms.<formation>` を再構築する。
  - 構造的正源は IdentityMotif より優先する: 尻尾形状 = `TailsUnit`（`parseTailsUnit` + `buildTailDescription`）、外見年齢 = `ConceptAge`（`ageBandOf`）、体格 = `Height_cm`（新ヘルパー `heightBandOf`）。これらの正源由来文字列は `common.silhouette_features` 先頭と `forms.*.ai_tags` の form タグ直後に必ず注入され、IdentityMotif 側に同種記述があっても捨てられる。
  - 番号刻印の位置・デザインは 2026-06-08 セッションで導入した単一スロット記述を正とするため、`common.immutable_traits` から「番号刻印に関する行」（`'#N' number marking` / `number 'N' marking` / `no number identifier` を含む行）のみ既存値を引き継ぐ。これにより `--rewrite-corefolder-nld` テンプレの `marking placement` 部が TODO に戻らない。
  - corefolder 形態には `COREFOLDER_DEFAULT_IMMUTABLE_CONSTRAINTS` / `COREFOLDER_DEFAULT_NEGATIVE_KEYWORDS` の structural default を再注入。humanoid 形態は正源データが無いため `immutable_constraints` / `negative_keywords` を `null` に設定する（schema 上 `#String[]|#Null` で許容）。
  - `forms.*.negative_visuals` は対向 formation の Motif_EN 差分から body 系 + 構造的正源（尻尾本数・体格・年齢）を除外。`prompt_export` / `negative_prompt_export` は `ai_tags` / `negative_visuals` を `, ` 結合で再生成。
  - corefolder の `silhouette_notes.body_description` には球体本体行 + IdentityMotif の body 系から合成した `<color> base coloring (synthesized from IdentityMotif)` 行を必ず投入し、`extractBaseColor()` がテンプレ生成時に正しい色を取り出せるようにする（新ヘルパー `synthesizeBaseColorFromMotif` / `COLOR_WORDS` 約 50 色辞書）。
  - 適用結果: `data/Works_NumberTales/DataBases/db_Primary.json` で `identitymotif-applied = 89` / `identitymotif-cleared = 3`（IdentityMotif が全空のレコード）/ `skipped-no-aihints = 13`。残りは AIHints 未設置レコード。
- IdentityMotif の Motif_EN を分類するためのヘルパー群を追加: `normalizeMotifEntry()`（lowercase + 括弧除去 + 空白正規化）、`classifyMotifEntry()`（`form|attached|outfit|body|misc` を末尾語ベース辞書で判定。未マッチは `misc` で `outfit_features` 末尾に保持して取りこぼし防止）、`buildAihintsFromIdentityMotif()` / `clearAihintsTagsForNoIdentityMotif()` / `applyIdentityMotifToAihintsInRecord()`。
- テスト追従: `tests/aihints.schema.test.js` の humanoid 形態 `immutable_constraints` / `negative_keywords` 期待値を「array または null」へ緩和（IdentityMotif 駆動再構築仕様と schema `#String[]|#Null` 宣言に整合）。aihints.schema 11/11 pass、全体 110/116 pass（残り 6 件は本変更前から残る pre-existing failure: `commons.secondaries` / `data.shape` / `enrich.dblink.jump.merge` / `pages.characters.ui-output`）。

### AIHints `silhouette_notes` の構造化 + corefolder NLD テンプレ化（NumberTales/DB_Primary）

- `Works_NumberTales/DataBases/db_type.json` の `$Def_AIFormVariant.silhouette_notes` を `#String[]` から `$Def_AISilhouetteNotes|#Null` に変更。`$Def_AISilhouetteNotes` は `{ body_description: #String[], attached_items: #String[] }` の 2 フィールド構造で、素体（球体本体・球状コア・人型上半身）と装着付属品（ハーネス・髪飾り・首輪・襷・カフ等）を分離して保持する。
- `tools/patch-aihints.mjs` に 2 つの新モードを追加。
  - `--migrate-silhouette-structure`: 既存の flat array 形式を object 形式へ自動分割移行。`harness` / `ribbon` / `hairband` / `hairclip` / `hairpin` / `collar` / `choker` / `scarf` / `cape` / `cloak` / `halo` / `wristband` / `hood` / `accessory` / `wrapped around` / `barrel-shaped` 等の装着具語を含むエントリは `attached_items` へ、それ以外は安全側に倒して `body_description` に残す。同時に schema 宣言順（`form_tags` → `outfit_features` → `silhouette_notes` → `immutable_constraints` → `negative_keywords` → `ai_tags` → ...）へキーを再整列する。
  - `--rewrite-corefolder-nld`: `forms.corefolder.natural_language_description` を「`Corefolder form: a spherical cushion-like body in {color}, with the number '{N}' {marking placement}; {accessory}.`」のテンプレートで再生成。humanoid 衣装語（`coat` / `dress` / `bodysuit` / `pants` / `shoes` 等。`outfit` は corefolder 衣装バリアントで正当利用があるため除外）の混入を検知して強制再生成し、`extractMarkingInfo()` でローマ数字・漢字・カタカナ・ひらがな番号 / 「no number identifier」明示にも対応する。`--force-rewrite-nld` で全件強制再生成。
- `buildDefaultSilhouetteNotes(num, formKey)` を新設し、`--suggest` / `--upgrade-schema` 経由の scaffold 投入も object 形式へ更新。`detectVisualTodos()` と `applyVisionResultsToAihints()` も object 形式に対応（既存の `corefolderSilhouetteNotes[]` / `humanoidSilhouetteNotes[]` キーは下位互換として `body_description` 側へ追記される）。
- 適用結果: `Works_NumberTales/DataBases/db_Primary.json` で 89 レコードを object 形式へ移行 + 82 レコードの corefolder NLD をテンプレで再生成。`#57` の `immutable_traits` は番号刻印位置を「髪束の上」ではなく「黄色い本体表面（頭部近く）に縦書き」へ手動修正。`#42` は behavior 描写が混入した旧 NLD を再生成で除去。
- テスト追加: `tests/aihints.schema.test.js` の corefolder / humanoid 形態 silhouette_notes アサーションを object 形式へ更新（`body_description` は非空必須、`attached_items` は配列であれば空も許容）。corefolder NLD が球体本体テンプレートに準拠し humanoid 衣装語を含まないことを検査する新規ケースを追加。
- ドキュメント整備: `docs/ai-hints-usage.md` の §4（silhouette_notes の object 化記述）、新節 §9.6（`--migrate-silhouette-structure`）、新節 §9.7（`--rewrite-corefolder-nld`）、`.github/copilot-instructions.md` の AIHints 運用ルール、本 CHANGELOG に反映。
- 回帰確認: `tests/aihints.schema.test.js` 11/11 pass。既存失敗 6 件（commons.secondaries / data.shape / enrich.dblink.jump.merge / pages.characters.ui-output）は本変更前から残る無関係な失敗。

### AIHints corefolder 形態 vision-fill バッチ（NumberTales/DB_Primary）+ `numberMarkingPlacement` 正規表現拡張

- `Works_NumberTales/DataBases/db_Primary.json` の AIHints 保有レコードについて、`tools/patch-aihints.mjs --apply-vision-results --apply` を 4-5 件単位の小バッチで反復実行し、corefolder 形態の `silhouette_notes` / `immutable_constraints` / `negative_keywords` / 番号マーキング位置 (`common.immutable_traits` 内の単一スロット記述) のキャラ固有 TODO を vision 観察結果で穴埋めした。
- 適用範囲: 整数 Num の `#1`〜`#99` のうち 80 件 + 特殊番号 `2-alt` / `10-alt` / `000` の 3 件 = 計 83 件。各バッチは `.cache/vision-results-batch-corefolder-*.json` として保存し、`.cache/merge-batch.mjs` で `.cache/vision-results.json` にマージしてから `--apply` で書き込む（gitignore 配下の `.cache/` のみを一時領域として使用）。
- 個別対応事例: `#5` / `#8` / `#15` は -1 画像でマーキングを確認できず、追加の corefolder 画像（`-2.png`、concept サムネ）から手動補正。`#15` はハーネスベルトに半分隠れたローマ数字 `XV`。`#10-alt` は本体が黒黄縞の保護ケースに完全格納されており、ケース正面のローマ数字 `X` を識別子として記録した。`#2-alt` は化学異性体プレフィックス風表記 `Bi 2 nor`、`#000` はネコ耳バリエーション（フォックス耳でない点を silhouette に明記）+ 下線付き `000` 表記、など。
- スキップ判定: corefolder 画像が未整備のレコード（`#28` / `#51` / `#67` / `#70`）と、キャラデザイン自体が保留中のレコード（`#38` / `#54` / `#59` / `#79` / `#80` / `#82` / `#83` / `#90` / `#91` / `#95`）はバッチから除外し、既存の `TODO:` プレースホルダを保持。残 TODO は `#28`（要画像）と上記未整備キャラのみ。
- `tools/patch-aihints.mjs` の `applyVisionResultsToAihints()` で `numberMarkingPlacement` の置換対象正規表現を 4 パターン（`^TODO: number '...' marking placement` / `^'#N...' number marking` / `^number 'N' marking` / `^number 'N' ...`）に拡張し、`flatMap` + `replacedOnce` フラグで「レコード内 1 件のみ置換」を保証した。これにより既存の `'#N' number marking (immutable)` 形式や `number 'N' as her core identifier` 形式のレガシー記述も vision-fill 対象になる。
- 既知の小バグ: `--records` に整数化できる特殊番号（`000` 等）と他の特殊番号を同時指定した場合、集計表示で `0` に丸められて適用カウントが減ることがある。実体は `parseRecordSpec()` が string/number 両形を Set 追加しており、単独実行では正常に書き込めることを確認済み（`#000` も最終的に書き込み完了）。集計表示の改修は後続セッションで実施予定。
- 編集対象: `data/Works_NumberTales/DataBases/db_Primary.json` のみ。他作品 / 他 DB は `AI_Optout: true` により対象外。
- 回帰確認: `tests/aihints.schema.test.js` を含む AIHints 系テストは pass 維持。既存失敗 6 件（commons.secondaries / data.shape / enrich.dblink.jump.merge / pages.characters.ui-output）は本変更前から残る無関係な失敗。

### AIHints スキーマに corefolder 形態強化フィールドを追加 + `--upgrade-schema` モードを新設

- `Works_NumberTales/DataBases/db_type.json` の `$Def_AIFormVariant` に 3 つの新フィールドを追加した（順序: `outfit_features` → `silhouette_notes` → `immutable_constraints` → `negative_keywords` → `ai_tags`）。
  - `silhouette_notes` (`#String[]|#Null`): 形態シルエットを 1-2 行で視覚言語化（本体形状/突出部/装着具）。
  - `immutable_constraints` (`#String[]|#Null`): キャラ単位で再宣言する不変制約（例: 「腕を描かない」「humanoid 私服にしない」）。
  - `negative_keywords` (`#String[]|#Null`): キャラ別ブラックリスト（`feet` / `legs` / `arms` / `hoodie` 等のフラットな NG キーワード）。
- `$Def_AIHints` トップレベルに 2 つの新セクションを追加した（順序: `common` → `work_common` → `forms` → `alt_modes`）。
  - `work_common.reference_images.corefolder_reference[]` / `humanoid_reference[]`: 作品共通の設計図/カットモデル画像 URL を全キャラから参照可能にする（`Images/Ref_Glossary/concept-figure/` 等の `cnsp-fg_NTsCoreFolder.png` / `cnsp-fg_NTsHumanoid.png` を自動収集）。
  - `alt_modes.corefolder_dressed` (`allowed: #Boolean|#Null`, `outfit_source: #String|#Null`): 「コアフォルダ装着時に humanoid 衣装を重ねる」など将来予約モード（既定 `null`）。
- `tools/patch-aihints.mjs` に `--upgrade-schema` モードを新設。既存レコードへ差分追加のみを行い、入力済み値は上書きしない（`!('field' in obj)` ガード）。corefolder 形態には structural default（`silhouette_notes` の球体本体 + 安全ハーネス記述、`immutable_constraints` の腕脚/手禁止 + 頭部ハーネス保持、`negative_keywords` 10 件）を自動投入し、humanoid 形態とキャラ固有スロットは `TODO:` プレースホルダで残す。
- `--suggest` モードの corefolder scaffold に [D] 尻尾本数テンプレ（`exactly N ${unit} total: upper trunk forks into TODO bundles of TODO ${unit} each, lower trunk has TODO single ${unit}, no more no less`）と [E] 番号マーキング位置 TODO（`TODO: number 'N' marking placement (single fixed slot, e.g., back center / collar tag / harness front)`）を投入し、AI が尻尾本数/番号配置を取り違える問題への耐性を強化した。
- `--fill-todos` モードに、`TailsUnit` から尻尾本数テンプレを `common.silhouette_features` へ自動追記する処理を追加（既に同形式テンプレが存在すれば再追加しない）。
- `--apply-vision-results` の `VisionResult` typedef に 7 フィールドを追加: `corefolderSilhouetteNotes[]` / `humanoidSilhouetteNotes[]` / `corefolderImmutableExtras[]` / `humanoidImmutableExtras[]` / `corefolderNegativeKeywords[]` / `humanoidNegativeKeywords[]` / `numberMarkingPlacement`。corefolder 側は重複除去で追記、humanoid 側は TODO スロット置換、`numberMarkingPlacement` は `common.immutable_traits` の `TODO: number '...' marking placement (...)` を単一スロット記述で置換する。
- 適用範囲: `Works_NumberTales/DataBases/db_Primary.json` の AIHints 保有 92 レコード全てへ `--upgrade-schema --apply` を完了（schema-upgraded=91 + schema-unchanged=1）。AI_Optout 設定済みの他 DB / 他作品は対象外。
- テスト追加: `tests/aihints.schema.test.js`（10 ケース）で schema 宣言・フィールド順序・92 レコードへの structural default 投入を検証。
- ドキュメント整備: `docs/ai-hints-usage.md` の corefolder 形態節と `--upgrade-schema` 節、`.github/copilot-instructions.md` の AIHints 運用ルール、本 CHANGELOG に反映。
- 回帰確認: 新規 10 ケース + 既存 99 ケース pass。既存失敗 6 件は本変更前から残る無関係な失敗。

### `AI_Optout` による DB 単位の AI タグ生成 / AI 学習抑止フラグを追加

- 作品別 `db_meta.json` の `Databases.#DB_<DbName>` 直下に `"AI_Optout": true` を置くことで、対象 DB に対する AI 関連自動処理を抑止する単一フラグを新設した。アクセス制御フラグ（`DB_Hidden` / `Works_Hidden`）と異なり API 配信は遮断せず、AI 利用に対する opt-out 表明として機能する。
- `tools/patch-aihints.mjs` の全モード（`--suggest` / `--apply` / `--fix-refs` / `--fill-todos` / `--gen-vision-tasks` / `--apply-vision-results`）に `AI_Optout` ガードを実装。設定済み DB への書き込み・解析を exit code `2` で拒否する。緊急時のみ `--force-ai-optout` でバイパス可能。
- 作品別 `db_meta.json` 欠損時はチェックをスキップ（既存の欠損耐性方針に追従）。スキーマ (`$Def_DatabaseCatalog`) には宣言しない（`DB_Hidden` / `Works_Hidden` と同設計）。
- 初期適用: `Works_NumberTales/DataBases/db_meta.json` の `#DB_Primary` を**除く 19 DB / Ref エントリ**へ `AI_Optout: true` を付与済み（`DestinyFoxRecords` / `FLInvestigator78` / `NumberTales` の Semi/Self/Secondary / `Ref_Glossary` / `Ref_Reference` / `PastDivers` / `Proxies` / `ShouArRiders` / `SinisterChangingGirls` / `UnauthedLogica` / `UnibyteLive` 各 DB）。`Works_NumberTales/#DB_Primary` のみ既存の自由運用 DB として未付与のまま残す。
- ドキュメント整備: `docs/api-sw-spec.md` §5.5、`docs/ai-hints-usage.md` §7 表、`.github/copilot-instructions.md` の運用ルール、本 CHANGELOG に反映。
- 回帰確認: `tests/data.sanity.test.js` / `tests/sw.enrich.basic.test.js` / `tests/meta.catalog.schema.test.js` / `tests/sw.dbmeta.tolerance.test.js` は全件 pass を維持。

### `tools/patch-aihints.mjs` に特殊番号（string `Num`）レコード対応 + Agent セッション再現プレイブックを整備

- `parseRecordSpec()` を拡張し、`000` / `2-alt` / `10-alt` / `67-old` のような string `Num` トークンを `--records` で受け付けるようにした。純整数トークンは number / string 両形式を Set に追加して後方互換を維持。
- `gen-vision-tasks` / メインループの `typeof num !== 'number'` ガードを number / string 両許容へ緩和。humanoid 画像マッチ正規表現を `art_img([0-9A-Za-z\-]+?)-humanoid` に拡張し、string Num と同体画像の関連付けを可能にした。
- `Works_NumberTales/db_Primary.json` の #97 ・ #98 ・ #99 と、特殊番号レコード #000 ・ #2-alt ・ #10-alt へ `AIHints` を scaffold 生成→視覚解析適用→JSON 由来 TODO 補完まで適用した（vision-applied=6 / todos-filled=3）。詳細は `docs/ai-hints-usage.md` §9 「Agent セッション再現用プレイブック」を参照。
- **適用範囲の明示**: 今回の作業と検証は **`data/Works_NumberTales/DataBases/db_Primary.json` のみを対象に適用されている**。他作品・他 DB（`Secondary` / `SemiPrimary` / `SelfSecondary` / `Proxy` 等）へ転用する際は画像ディレクトリ構造・`Images.*_PNGPath` 規則・作品別 schema の差異を個別に検証の上、`--work` / `--db` / 画像パス解決ロジックを調整すること。
- 現状 `Works_NumberTales/DB_Primary` では参照画像がない以下 13 レコードは恒久的に AI タグ未付与のまま保持し、クエリ件数としてトラッキングする: `#38`, `#54`, `#59`, `#67-old`, `#79`, `#80`, `#82`, `#83`, `#90`, `#91`, `#95`, `#0`, `#00`。
- 回帰確認: `tests/data.sanity.test.js` / `tests/sw.enrich.basic.test.js` は全件 pass を維持。

### `tools/patch-aihints.mjs` に helper の named export と import gate を追加 + 残 TODO 一括補完

- `parseTailsUnit` / `buildTailDescription` / `extractExpressionHints` を named export 化し、外部スクリプトから再利用可能にした。既存挙動への影響なし。
- ファイル末尾の `main()` 呼び出しを `import.meta.url` で CLI 直接実行時のみ起動する import gate に変更し、helper を import した際の副作用（CLI が走り出すこと）を防止した。
- これらを利用して `.cache/fill-residual-todos.mjs`（一回限りスクリプト）で `Works_NumberTales/db_Primary.json` 内の JSON 由来 TODO を一括補完した。対象 TODO: `common.expression_tendency[*]`（`extractExpressionHints` 由来）/ `common.age_appearance` / `forms.*.ai_tags[*]`（age / ear / tail）/ `forms.*.natural_language_description`（既存 `ai_tags` から 1 文生成）/ `common.silhouette_features[*]`（`buildTailDescription` 由来）。
- 26 records, 70 fills 適用後、`Works_NumberTales/db_Primary.json` 内の `AIHints.*` 配下の `TODO:` プレースホルダはゼロになった。
- 書き戻し時は元ファイルの主要 EOL（CRLF/LF）を検出して統一し、混在による差分爆発を防ぐ実装。
- 回帰確認: `tests/data.sanity.test.js` / `tests/sw.enrich.basic.test.js` は全件 pass を維持。

### `tools/patch-aihints.mjs` に視覚解析ワークフロー (`--gen-vision-tasks` / `--apply-vision-results`) を追加

- `patch-aihints.mjs` に 2 つのモードを追加し、視覚 TODO（`palette_priority` / `silhouette_features` の hair・eye / `forms.*.outfit_features` / `forms.*.ai_tags` の hair・eye・outfit）を Agent 画像解析と組み合わせて埋める半自動ワークフローを構築した。
  - `--gen-vision-tasks`: 視覚 TODO が残るレコードを走査し、各レコードの concept / corefolder / humanoid 画像 URL・ローカルパス・既存 ai_tags をまとめた `.cache/vision-tasks.json` を生成する（Agent 解析用マニフェスト）。
  - `--apply-vision-results`: `.cache/vision-results.json`（Agent が画像解析結果を構造化した JSON）を読み込み、`applyVisionResultsToAihints()` で TODO を置換する。欠落フィールドは「変更しない」扱いで TODO を保持し、部分適用に対応する。
- `PatchResult.status` に `vision-applied` / `vision-unchanged` / `vision-no-result` を追加し、サマリ表示で件数を可視化した。
- `genVisionTasksToFile()` に `aihints.forms` が `null` のケースに対する null ガードを追加。
- 適用範囲: `Works_NumberTales` 一次創作 DB の #41-#65 のうち解析が確定した 23 レコードへ palette・silhouette・corefolder outfit を補完した。残レコード（#66-#69 など）は次セッション以降に追加解析する。
- 回帰確認: `tests/data.sanity.test.js` / `tests/sw.enrich.basic.test.js` は全件 pass を維持。

### `$Def_AI*` スキーマを作品別 `$VersDef` へ移動 + `--fix-refs` フラグ追加

- `data/db_type.json` のグローバル `$VarsDef` から `$Def_AIColorPalette` / `$Def_AIReferenceImages` / `$Def_AIHintsCommon` / `$Def_AIFormVariant` / `$Def_AIHintsForms` / `$Def_AIHints` の 6 定義を削除した。
- 上記 6 定義を `data/Works_NumberTales/DataBases/db_type.json` の `$VersDef` へ移動した。AI 形態構造は作品ごとに異なるため、作品固有のスコープへ寄せる設計変更。グローバル `$DefType` 内の `AIHints` フィールド宣言（`"$type": "$Def_AIHints|#Null"`, `"$display": { "auto": false }`）は保持。
- `$Def_AIReferenceImages` に `concept` / `corefolder` / `humanoid` / `corefolder_arts` フィールドを追加し、concept-first 参照構造に対応した。
- `tools/patch-aihints.mjs` に `--fix-refs` フラグを追加。既存 AIHints の `reference_images` のみを `resolveImageInfo()` で再構築し、`identity_tags` / `ai_tags` / `natural_language_description` 等のタグ・テキスト類は保持する。AIHints が存在しないレコードは `skipped-no-aihints` としてスキップする。
- 上記に伴い `resolveImageInfo()` を拡張。全 corefolder 画像を `corefolderImages[]` に収集し先頭を `corefolderUrl` に設定。`arts/corefolders/` 系を `corefolderArtImages[]`、`arts/humanoids/` 系を `humanoidImages[]` に分類して返す。
- `buildFormReferenceImages()` を新規追加。`concept` 画像が存在する場合は `main = conceptUrl`、形態固有画像は `formKey`（`corefolder` / `humanoid`）スロットへ格納する concept-first 構造。
- `fixRefsInRecord()` を新規追加。レコードの AIHints をディープコピーして各 `reference_images` のみ差し替える。
- 回帰確認: `tests/data.sanity.test.js` / `tests/sw.enrich.basic.test.js` は全件 pass を維持。

### `tools/patch-aihints.mjs` に `--suggest` フラグを追加 + Agent プロンプトファイル新規作成

- `patch-aihints.mjs` に `--suggest` フラグを追加。`TailsUnit` / `GenderType` / `Character` / `Summary` などの既存フィールドから機械的に導出できる値を自動入力する半自動モード。視覚情報が必要な項目（`palette_priority` / 髪色・目色）は `TODO:` / `[TRANSLATE → ...]` 形式のプレースホルダで残す。
- 上記に伴い `buildScaffold()` の `palette_priority` バグ（配列 `[...]` 形式）をオブジェクト `{primary, secondary, accent}` 形式に修正し、`$Def_AIColorPalette` schema との整合を確保した。
- `--suggest` を支える補助関数 8 つを追加: `parseTailsUnit` / `buildTailDescription` / `extractExpressionHints` / `buildNlDescriptionHint` / `buildNegativeVisuals` / `buildSuggestedCorefolderForm` / `buildSuggestedHumanoidForm` / `buildSuggestedScaffold`。
- `.github/prompts/aihints-fill.prompt.md` を新規作成。Copilot Agent モードで `AIHints` の残 TODO を既存フィールドの変換・翻訳によって対話的に補完するワークフロープロンプト（Step 0-5 構成、フィールド対応ルールテーブル・変換早見表付き）。
- 回帰確認: `tests/data.sanity.test.js` は 3/3 pass を維持。

### `*_DBLink` suffix セクションレンダラー実装・`ThisMasters` リンク対応

- `lib/section-renders/dblink.js` を新規実装し、`*_DBLink` suffix フィールドを「キャラクターリンク参照」セクションとして描画する `dbLinkSection` renderer を追加した。
  - `$display.sectionWrapper` の指定は不要。`*_DBLink` suffix を自動検出して `CharacterSectionRendererRegistry` に登録する suffix-based dispatch。
  - `$Def_DBLinkRef` 形式（`{ _Work, _DB, {IndexKey: Value} }`）に基づき非同期でキャラクター名をハイドレーション。同DB・クロスDB・クロスワーク参照に対応。ネストインデックス（例: FLInvestigator78 の `Card: { Stoat, StoatNum }`）は subset match で解決。
  - `isPrivate: true` への参照はクライアント側フィルタで非表示にし、全タグ非表示の場合はセクションごと隠す。
- `lib/section-wrapper-common.js` の `structuredObjectSection.match` に `*_DBLink` suffix 除外を追加した。単一オブジェクト形式（`$Def_DBLinkRef|#Null`）の `*_DBLink` フィールドが `structuredObjectSection` に横取りされる問題を修正。
- `lib/section-renders/thisMasters.js` の `hydrateThisMastersLink` を `$Def_DBLinkRef` 形式へ刷新した。
  - 旧フォーマット: `{worksTitle, dbName, _Search: [{hashTag, key}]}` → 新フォーマット: `{_Work, _DB, {IndexKey: Value}}`
  - スカラーインデックス（`Drc: "E"` など）・ネストオブジェクト（`Card: {Stoat, StoatNum}` など）どちらも解決。
  - `about` テキストが空のエントリでリンクが付与されないバグを修正した（`!aboutText` 早期 return がリンク処理を飛ばす問題）。
- `data/Works_NumberTales/DataBases/db_Primary.json`（18件）と `db_SemiPrimary.json`（3件）の `ThisMasters._DBLink` を新フォーマットへ一括移行した。
  - `EnrichmentProcessor` が使うレコードルートの `_DBLink`（マージ用、`db_SelfSecondary.json` 等）は旧フォーマットのまま維持。

### `pkg/` クライアントライブラリ群を新規追加

- サブモジュールとして別リポジトリに導入するための独立クライアントパッケージ群 `pkg/` を新規実装した。
- 含まれるパッケージ: Node.js ESM ライブラリ / Python モジュール / C# クライアント / Cloudflare Workers API / MCP サーバー。
- **コンストラクタ引数の省略対応**: `repoRoot`（リポジトリルートパス）の引数を省略可能にし、サブモジュール配置時は `new CreationsDBClient()` のみで動作するようにした。
  - Node.js: `import.meta.url` から 2 階層上を自動解決
  - Python: `__file__` から 4 階層上を自動解決
  - C#: `FindRepoRoot()` がアセンブリ位置から `data/db_meta.json` を目印に上方探索
- 既存の `lib/` / `pages/` / `api/` / `svc/` への変更はなし（非破壊）。
- 詳細設計: `docs/pkg-client-libraries.md`

### `Works_Hidden` による作品単位の完全非公開フラグを追加

- `data/db_meta.json` の `CreationWorks.#Works_<WorkName>` に `"Works_Hidden": true` を置くことで、その作品全体をAPIから完全に非公開にできる仕様を追加した。
- 適用エンドポイント: `GET .../works` 一覧、`GET .../index`、`GET .../bootstrap` から該当作品を除外。`GET .../works/{work}` / `.../works/{work}/db` / `.../works/{work}/db/{dbName}` / `search?works=...` は 404 `"Work not found"` を返す。
- グローバルメタ (`data/db_meta.json`) 欠損時はチェックをスキップし、既存の耐性設計を維持する。
- `DB_Hidden`（DB単位）と同様の設計で、`isPrivate`（レコード単位）との段階的非公開を構成する。

### `DB_Hidden` による DB 単位の完全非公開フラグを追加

- `db_meta.json` の `Databases.#DB_<DbName>` に `"DB_Hidden": true` を置くことで、そのDBをAPIから完全に非公開にできる仕様を追加した。
- `lib/sw-common.js` の `listWorkDBs()` を修正し、`DB_Hidden: true` のエントリをDBリスト (`works/{work}/db`) から除外するようにした。
- `lib/sw-common.js` の `handleDbEndpoint()` を修正し、直接URL (`works/{work}/db/{dbName}`) へのアクセスも `DB_Hidden: true` の場合は 404 を返すようにした。メタ欠損時はチェックをスキップし、既存の耐性設計を維持する。
- 初期適用として `Works_NumberTales/DataBases/db_meta.json` の `#DB_UnprocessedSecondary` に `"DB_Hidden": true` を設定した。

### `AIHints` を二層構造（common / forms）へ移行

- `data/db_type.json` の `$Def_AIHints` を、フラットな構造から `common`（姿勢共通の不変属性）と `forms.<form>`（形態別の差分）の二層構造へ刷新した。新規 schema として `$Def_AIHintsCommon` / `$Def_AIHintsForms` / `$Def_AIFormVariant` を追加。
- `forms` の既定子要素は `corefolder`（装備姿）と `humanoid`（人型通常姿）。画像が存在しない形態については `forms.<form>` ごと省略可能とする。
- `docs/ai-hints-usage.md` を二層構造前提に全面改訂（用語統制、`ai_tags` 合成順、URL 規約、付与対象判定、環境別の使い方を整理）。
- `data/Works_NumberTales/DataBases/db_Primary.json` の #1〜#37 と #39〜#40 を二層構造へ変換（#38 は `notProceeded` のため対象外）。`#1` `#7` `#12` `#15` `#17` `#20` `#23` `#24` `#25` `#27` `#37` `#39` は corefolder と humanoid の両形態を、`#28` は corefolder の `reference_images` を `null` とし、その他は corefolder のみを記載。
- #26 以降の旧フォーマット（`identity_tags` / `natural_language_description` / `prompt_export` / `negative_prompt_export` / `reference_images` 未整備、`palette_priority` が記述文字列）レコードについては、既存値からの合成と hex 推定により二層構造へアップグレードした。
- 他作品および NumberTales の #41 以降は、既存 `AIHints` ブロックが存在せず新規生成が必要となるため、本セッションでは対応せず、後日 User 監修のもとで自動パッチ適用により段階的に付与する方針とした（創作内容の自動生成を避ける運用ルールに従う）。
- 上記の自動パッチ用ツール `tools/patch-aihints.mjs` を新規追加。`Images.corefolder_PNGPath` / `Images.arts_PNGPath` から実在画像のみを採用して二層構造の **scaffold（TODO プレースホルダ入り）** を挿入する dry-run 既定の CLI。創作面（タグ本体・自然文・台詞）は生成せず `TODO: ...` 文字列で残し、User 監修での書き起こしを前提にする。既存 AIHints はデフォルトでスキップ（`--force` で上書き）。
- `$Def_AIReferenceImages` に `concept` / `concept_variants[]` / `catalog` / `design_sheet` を追加し、`$Def_AIHintsCommon` に `reference_images` 項目を新設。これにより `Images.concept_PNGName` / `Images.conceptAlt_PNGName` / `Images.catalog_PNGName` / `Images.designAlt_PNGName` のような「1 枚に全形態が描かれた素体イラスト」を、形態非依存の共通リソースとして `common.reference_images` に置けるようにした。
- `tools/patch-aihints.mjs` も上記 schema 拡張に追従し、common の各画像も実在検証して `common.reference_images.main`（= concept と同 URL）/ `concept` / `concept_variants` / `catalog` / `design_sheet` を埋めるよう更新。dry-run（NumberTales/Primary）では #41-#60 範囲で `patched=18 / skipped-no-image=2 (#54 #59)` を確認した（#51 は concept のみ存在のため新たに patched 対象に昇格）。
- 回帰確認: `tests/data.sanity.test.js` は 3/3 pass を維持。

### 創作作品ガイドラインを言語別ファイルへ集約

- 一次/二次創作ガイドラインの本文と「二次創作 OK/NG リスト」を、リポジトリ直下の `guideline.md`（日本語版・正本）および `guideline.en.md`（英語版）の 2 ファイルへ集約した。
- 既存の文面は一言一句変更せずに移植し、OK/NG リストはこれまで PNG 画像で配布していた表を Markdown 表として書き起こした（既存の `SecondaryWorksPermissionList_*.png` ファイル自体はリポジトリに残置）。
- `README.md` の冒頭ガイドライン章はリンクのみに簡略化し、`docs/guidelines.en.md`（paraphrased な英訳メモ）は重複回避のため削除した。
- 併せて `CONTRIBUTING.md` / `.github/copilot-instructions.md` / `docs/README.md` を、ガイドラインの正本が `guideline.md` / `guideline.en.md` であることを示す表記に更新した。

### `subFields` の非文字列型 standalone section を折りたたみ UI 化

- `pages/characters.js` は `data/db_meta.json` の `CreationWorks.*.$DetailLayout.subFields` により standalone 描画された top-level subField のうち、文字列表示型ではない section を `details/summary` ベースの折りたたみ UI で包むようにした。
- 折りたたみ対象の standalone section は初期状態を展開済みではなく閉じた状態とし、必要なときだけユーザーが開く挙動へ調整した。
- 判定は field 名ハードコードではなく、primitive / `#String` / `#Summary` / `#Dialogue` を text-like と見なし、それ以外の object / list / relation / stats 系を折りたたみ対象にする方針へ寄せた。
- `Relation` / `RelationToPrimary` は `renderRelations()` に `wrapInSection: false` オプションを追加し、既存の relation tag-grid 本体を保ったまま standalone subField 側の共通シェルへ包めるようにした。
- `pages/characters.sass` には `.section--collapsible` と `summary` の最小スタイルを追加し、見出しのトグル affordance を明示した。あわせて `pages/characters.html` の asset version を更新した。
- 回帰確認として `tests/pages.characters.ui-output.test.js` に `data-subfield-key` ベースの assertion を追加し、ConversationPattern / AbilityStats / NumerospecStats / Relation は折りたたみ UI、NumerospecAbout は通常 section のまま描画されることを確認した。

### `Relation` の特殊描画を `section-wrapper-common.js` へ移設

- `pages/characters.js` 末尾に残っていた `renderRelations()` の個別組み立て本体を `lib/section-wrapper-common.js` の built-in `relationSection` renderer へ移し、relation label 解決・comment 整形・index link 組み立て・standalone wrapper 連携を subscript 側で扱うようにした。
- `pages/characters.js` の `renderRelations()` は、DOM/format/navigation の共通 helper をまとめて renderer へ渡す bridge に縮小した。
- `CharacterSectionRendererRegistry` には `renderNamedSectionRenderer()` を追加し、non-subField からも built-in section renderer を明示的に再利用できるようにした。
- 回帰確認として `tests/section-wrapper-common.test.js` に built-in relation renderer の最小ケースを追加し、`tests/pages.characters.ui-output.test.js` の Relation / RelationToPrimary 系ケースで表示互換を確認した。

### `subFields` 用 section renderer registry を `lib/section-wrapper-common.js` へ分離

- `lib/wrapper-common.js` は値 summary の wrapper registry に責務を限定し、`subFields` の standalone section 描画ディスパッチは新設した `lib/section-wrapper-common.js` へ分離した。
- `pages/characters.js` は `CharacterSectionRendererRegistry` を先に試し、`$display.sectionWrapper` で宣言された `structuredObjectSection` / `relationSection` / `statsSection` を通して `subFields` を描画するようにした。
- global / work typedef には `ConversationPattern`、`AbilityStats`、各作品の `*specStats`、`Relation` / `RelationToPrimary` へ `$display.sectionWrapper` を追加し、renderer 選択を meta/schema 駆動へ寄せた。
- 回帰確認として `tests/section-wrapper-common.test.js` を追加し、built-in section renderer 登録と helper dispatch の最小ケースを検証できるようにした。
- 続けて `pages/characters.js` は `subFields` に列挙された top-level key を basic/profile/relation の既定ルートより優先して扱うようにし、JSON 側で宣言した順序どおりに standalone section を並べるようにした。
- 続けて `pages/characters.js` は spec 系の leaf 値に `hideText` が指定された場合も raw 文字列で短絡せず、元の typedef が持つ表示書式に従って整形するようにした。`#String_JP` / `#ListLink` / `$EnumDef` などの書式を持つ項目では `data/db_type.json` の `#List_hideText` を参照して `hideText_JP` / `hideText_EN` も解決できるようにした。
- 追加で `hideText` だけを持つ wrapper object でも親 schema 配下の leaf typedef を推定できるようにし、`SafetyLevel` のような spec 項目も `hideText` 時に別ブロックへ崩さず通常の tag/grid 書式のまま表示するようにした。
- 追加で `alphaLabel` / `codeLabel` は `EnumLink` / `ListLink` の説明文を JP 単独ではなく JP/EN pack から組み立てるようにし、`A（強力 / Powerful）` のような和英併記表示へ統一した。

### NumberTales の `ConversationPattern` を subField 独立セクション化

- `data/db_meta.json` の `CreationWorks.#Works_NumberTales.$DetailLayout.subFields` に従い、`pages/characters.js` が top-level 項目を standalone subField section として描画できるようにした。
- これにより `ConversationPattern` は従来の「プロフィール/テキスト」内の専用ブロックではなく、`Relation` と同様に独立したセクション見出し付きで表示されるようになった。
- 既存の `Relation` / `RelationToPrimary` の個別描画は維持しつつ、meta に列挙された subField の順序を優先してレンダリングするよう整理した。
- 回帰確認として `tests/pages.characters.ui-output.test.js` に NumberTales の `ConversationPattern` が standalone section として描画されることを確認するケースを追加した。

### `subFields` による `Stats` 系 standalone 描画を他作品へ拡張

- `pages/characters.js` は `data/db_meta.json` の `CreationWorks.*.$DetailLayout.subFields` に列挙された `AbilityStats` と各作品の `*specStats` を、従来の共通 `スペック/能力` セクションに固定せず standalone section として描画できるようにした。
- promoted された `*specStats` 配下の子項目は、typedef 上の `$display.section` が `profile` / `spec` に分かれていても親 subField section 内へまとめて表示し、別セクションへの重複表示を防ぐようにした。
- これにより NumberTales / FLInvestigator78 / ShouArRiders / PastDivers など、meta 側で `subFields` に stats を宣言した作品が同じ描画ルートで表示されるようになった。
- 回帰確認として `tests/pages.characters.ui-output.test.js` に NumberTales の `能力値` と `“カバラの加護”(数秘的加護)の特性`、PastDivers の `時空遷移能力の特性` が standalone section として描画されるケースを追加した。

### Day / StoryEra の特殊整形を shared wrapper registry の受け口へ分離開始

- `lib/wrapper-common.js` を追加し、UI / Service Worker 共有で使える value wrapper registry を新設した。
- 最初の built-in wrapper として `daySummary` と `storyEraSummary` を登録し、`$display.role` を使った Day / StoryEra の summary 整形を shared 層へ切り出せる土台を用意した。
- `pages/characters.js` は object 値の整形時に registry を先に試し、未一致または空文字時のみ従来の Day / StoryEra fallback を使うようにしたため、初回導入時点では既存挙動を維持する。
- `api/sw.js` / `pages/sw.js` / `svc/sw.js` も `lib/wrapper-common.js` を読み込むようにし、今後 SW / enrich 側から同じ wrapper registry を利用できる shared 層を揃えた。
- 回帰確認として `tests/wrapper-common.test.js` を追加し、built-in wrapper 登録と Day / StoryEra summary の最小整形を単体で検証できるようにした。
- 続けて `StoryEra` は `$MetaType.$Def_StoryEraCatalog.$display.wrapper = storyEraSummary` を宣言し、characters 側の local formatter 実装を削除して shared registry 経由へ本格移行した。
- 続けて `Day` と `Era` も `$display.wrapper` 主体へ寄せ、`$Def_Day -> daySummary`, `$Def_StoryEra -> eraSummary`, `$Def_StoryEraCatalog -> storyEraSummary` という shared な割り当てを明示した。
- `lib/data-common.js` は enrich 結果に `_enrichment.wrapperSummaries` を追加し、top-level の wrapper 対象項目の summary を SW/UI から再利用できるようにした。
- `lib/sw-common.js` の DB カタログ応答は `StoryEraSummary` も返すようになり、works/{work}/db 系 API でも shared wrapper による summary を利用できるようになった。さらにこの summary 生成は `StoryEra` の個別ハードコードではなく、`$Def_DatabaseCatalog` の wrapper 対象項目から自動導出する方式へ寄せた。

### `StoryEra` 用の最小 meta schema を追加

- `data/db_type.json` のトップレベル `$MetaType` に `$Def_StoryEra` を追加し、`EraGen` / `YearInEra` / `byRealYear` / `about_JP` / `about_EN` を持つ単点年代の宣言を導入した。
- あわせて `$Def_StoryEraCatalog` を `FromEra[]` / `ToEra[]` / `InEra[]` + `about_JP` / `about_EN` を持つ構造へ拡張し、既存の作品別 `db_meta.json` で使っている StoryEra 実データ形状を global schema に追従させた。
- `tests/meta.catalog.schema.test.js` を更新し、新しい schema 宣言の存在と `Works_NumberTales` の StoryEra 実データが `FromEra` / `ToEra` / `InEra` を持つことを確認するケースを追加した。
- `docs/schema-meta-processing.md` と `docs/api-sw-spec.md` も、新設した `$Def_StoryEra` と拡張後の `$Def_StoryEraCatalog` の説明へ同期した。
- 追加で `pages/characters.js` の `StoryEra` summary 表示は `about_JP` / `about_EN` を優先しつつ、未指定時は `InEra` または `FromEra` / `ToEra` から自動整形できるようにし、`tests/pages.characters.ui-output.test.js` に回帰テストを追加して 14 件成功を確認した。
- 続けて `$display.role` を `$Def_StoryEraCatalog` / `$Def_StoryEra` / `$Def_Day` へ導入し、`pages/characters.js` 側も role 優先で summary を組み立てるようにした。Day は実データの `Day` ラッパーが残るため、現段階では role 解釈と既存 shape 互換の併用としている。

### `RelationToPrimary` を Primary DB 詳細へ遷移できるリンク表示へ調整

- `pages/characters.js` の関係表示で、`RelationToPrimary` は現在選択中 DB ではなく `Primary` DB の index 直リンクを生成するようにした。
- 同一 DB 内の `Relation` は従来どおり現在のレコード群から即時詳細表示しつつ、`RelationToPrimary` は現在 state に一次創作レコードが載っていない場合でも `work/db/idx/idxKey` を保ったまま `Primary` 側へ遷移できるようにした。
- 回帰確認として `tests/pages.characters.ui-output.test.js` に `RelationToPrimary` のリンク先が `db=Primary` になることを確認するケースを追加し、13 件成功を確認した。

### 画像ディレクトリ命名を `Images/DB_*` / `Images/Ref_*` へ移行

- `pages/characters.js` と `lib/data-common.js` の画像パス解決を更新し、通常 DB は `Images/DB_<DbName>/...`、References 系 DB は `Images/Ref_<RefName>/...`、作品共通画像は `Images/General/` を既定で解決するようにした。
- これに合わせて、各作品の `data/Works_*/Images/` 配下に残っていた `Primary` / `Secondary` / `Proxy` などの旧サブフォルダ名を `DB_Primary` / `DB_Secondary` / `DB_Proxy` などへ移行し、`Works_NumberTales` には `Ref_Glossary` / `Ref_Reference` を追加した。
- 回帰確認として `tests/pages.characters.ui-output.test.js` に References 画像パスの検証を追加し、`tests/data.sanity.test.js` に `Images` 直下の命名規則チェックを追加した。
- 追加で、References 画像は shared `data/References/db_type.json` だけでなく作品別 `References/db_type.json` も UI 側で合流して解釈し、`Images.*` 配下の field 名から folder hint を導出して `concept-figure` のようなサブフォルダを hardcode なしで解決できるようにした。
- あわせて `README.md`、`pages/README.md`、`docs/db-update-guidelines.md`、`docs/api-sw-spec.md`、`docs/schema-meta-processing.md`、`docs/readme.en.md`、`docs/viewer-guide.md`、`.github/copilot-instructions.md` を新規則へ同期した。

### References レイヤーの DB をキャラシート UI で表示可能にした

- `pages/characters.js` で、現在選択中 DB の catalog entry を参照し、`DB_Layer: References` の場合は shared `data/References/db_type.json` を追加で読み込んで work typedef へマージするようにした。
- これにより、`Title` / `Term` / `BodyBlocks` / `RelatedCreations` など、通常キャラクター DB とは異なる資料系フィールドでも、キャラシート詳細で label / section / 表示整形を shared references typedef に従って解釈できるようにした。
- 一覧・詳細の見出し fallback も `Name` / `FormalName` だけでなく `Title` / `Term` を使えるようにし、References レコードでもタイトル未設定扱いにならないようにした。
- 追加で、一覧検索を `Title` / `Term` 系も対象に広げ、`RelatedTerms` を Glossary DB の絞り込みリンク、`RelatedCreations` を対象 work/db への遷移リンクとして「関連情報」セクションに表示するようにした。
- 回帰確認として `tests/pages.characters.ui-output.test.js` に References 表示・一覧 fallback・関連リンクのケースを追加し、8 件成功、および `tests/pages.characters.syntax.test.js` の成功を確認した。

### References typedef を shared `data/References/db_type.json` へ集約

- References 用の共通 typedef は global `data/db_type.json` ではなく、shared layer の `data/References/db_type.json` を正本として扱う構成へ揃えた。
- `data/Works_NumberTales/References/db_type.json` は作品固有 typedef を持たない空オブジェクトへ縮退し、資料系フィールド宣言は shared references layer から供給する前提へ整理した。
- `tests/data.shape.test.js` を `data/References/db_type.json` 前提へ更新し、`tests/data.shape.test.js` の 3 件成功を確認した。

### References typedef の `RelatedWorks` を object 配列化

- `data/Works_NumberTales/References/db_type.json` では、資料系の関連先フィールドを `RelatedWorks` から `RelatedCreations` へ改名し、object 配列 typedef として各要素が `RelatedWorks` と `RelatedDB` を持てるようにした。
- これにより、資料系 DB でも `_DBLink` に近い粒度で「どの作品に紐づく関連か」「その作品内のどの DB まで紐づくか」を 1 要素ごとに表現できるようにした。
- 新構造の代表キーは `RelatedCreations[]` とし、その子要素に `RelatedWorks` / `RelatedDB` を持たせる形へ整理した。
- 回帰確認として `tests/data.shape.test.js` を更新し、`tests/data.shape.test.js` の 3 件成功を確認した。

### NumberTales の資料系 DB を `References/ref_*.json` へ統合

- `data/Works_NumberTales/DataBases/db_meta.json` と `data/Works_NumberTales/References/db_meta.json` の資料系 catalog key を `#DB_Glossary` / `#DB_Reference` から `#Ref_Glossary` / `#Ref_Reference` へ変更した。
- `data/Works_NumberTales/References/` へ glossary / reference の実データを統合し、`ref_Glossary.json` と `ref_Reference.json` に改名した。
- `lib/sw-common.js` は `#Ref_` prefix を資料系 catalog key として扱い、`References/ref_*.json` を `DB_File` なしで既定解決できるようにした。
- 回帰確認として `tests/sw.db-layer-routing.test.js`、`tests/data.sanity.test.js`、`tests/sw.work-meta-info.test.js` を実行し、通過を確認した。

### NumberTales に Glossaries / References の空テンプレートを追加

- `data/Works_NumberTales/DataBases/db_meta.json` に `#DB_Glossary` と `#DB_Reference` を追加し、それぞれ `DB_Layer: Glossaries` / `References` を宣言した。
- `data/Works_NumberTales/Glossaries/` と `data/Works_NumberTales/References/` に `db_meta.json`, `db_type.json`, 空の `db_Glossary.json` / `db_Reference.json` を追加し、User 手入力前提の最小テンプレートを配置した。
- これにより、既存の works/{work}/db 導線から NumberTales の新規レイヤー DB を段階的に増やせる土台を実ファイルとして用意した。

### `Databases.#DB_*` に `DB_Layer` を追加し、非 `DataBases/` レイヤーの受け皿を実装

- `data/db_type.json` の `$MetaType.$Def_DatabaseCatalog` に `DB_Layer` を追加し、作品別 `db_meta.json` から DB 実体の配置レイヤーを宣言できるようにした。
- `lib/sw-common.js` の `DataFetcher.readDB()` / `listWorkDBs()` は `Databases.#DB_<DbName>.DB_Layer` を参照して、`Glossaries/` や `References/` のような非 `DataBases/` レイヤー配下の `db_<DbName>.json` を読めるようにした。
- DB 一覧カタログでも `DB_Layer` を返すようにし、UI/API 側が各 DB の配置レイヤーを参照できるようにした。
- 回帰確認として `tests/sw.db-layer-routing.test.js` を追加し、layer-aware な DB 読み込みと一覧応答を検証した。

### 最小の `isPrivate` 公開制御を追加

- `lib/sw-common.js` の `db` / `search` エンドポイントで `isPrivate: true` のレコードを除外し、公開 API 応答へ含めないようにした。
- `lib/data-common.js` でも typedef 駆動検索と `_DBLink` 参照先探索から private レコードを除外し、enrich 経路での露出を抑えた。
- `pages/characters.js` では一覧再描画時に public レコードだけを扱い、private レコードが直接渡された場合も詳細画面に本文を描かず「非公開」表示で止めるようにした。
- 回帰確認として `tests/sw.dbmeta.tolerance.test.js` と `tests/pages.characters.ui-output.test.js` を更新し、通過を確認した。

### `_Secondaries` 要素用の `$MetaType` を追加し、二次創作情報 UI の hardcode を削減

- `data/db_type.json` のトップレベル `$MetaType` に `$Def_SecondaryMeta` を追加し、`sec_Category` / `sec_DesignedBy` など `_Secondaries[]` 要素で使う補助フィールドのラベルと型を宣言できるようにした。
- `pages/characters.js` の「二次創作情報」セクションは、この `$Def_SecondaryMeta` を参照して描画項目を決めるように変更し、sec 系フィールド配列のハードコードを外した。
- 回帰確認として `tests/meta.catalog.schema.test.js` と `tests/pages.characters.ui-output.test.js` を更新対象に含める前提を整えた。

### `_Secondaries` の series 一致から `sec_Category` / `sec_DesignedBy` も補完

- `lib/sw-common.js` と `pages/characters.js` で、`Databases.#DB_*._Secondaries[]` のうち `sec_SeriesTitle` などで一致した定義を保持し、その `_Commons` だけでなく `sec_Category` / `sec_DesignedBy` も空欄時にレコードへ補完するようにした。
- これにより、`db_Secondary.json` 側で `sec_SeriesTitle` のみを持つレコードでも、meta 側のシリーズ定義から二次創作分類と制作・考案者を UI/API で一貫して扱えるようにした。
- 回帰確認として `tests/commons.secondaries.test.js` と `tests/pages.characters.ui-output.test.js` を更新し、通過を確認した。

### `Class` を作品別 `dict_Class` 辞書参照へ移行

- `data/Works_NumberTales/DataBases/db_SelfSecondary.json`、`db_SemiPrimary.json`、`db_UnprocessedSecondary.json`、`data/Works_UnauthedLogica/DataBases/db_PrimaryMobs.json`、`data/Works_ShouArRiders/DataBases/db_Primary.json`、`data/Works_PastDivers/DataBases/db_meta.json` の `Class` / `Class_EN` を、作品別 `Dictionaries/dict_Class.json` を正とした `Class` 配列へ変換した。
- `data/Works_PastDivers/DataBases/db_meta.json` の隠し値 `{ hideText: "？？？" }` / `{ hideText_EN: "????" }` も、辞書プレースホルダ `"？？？"` を使う配列形式へ揃えた。
- `data/db_type.json` ではトップレベル `Class` を `#DictIndex[]` + `$dict: "Class"` へ変更し、旧 `Class_EN` のトップレベル宣言を削除した。
- `pages/characters.js` では一覧 chip と `_DBLink` 参照結果の Class 表示を `formatValueForDisplay()` 経由へ寄せ、配列化された辞書キーからラベル解決するようにした。
- 回帰確認として、対象 6 ファイルから `Class_EN` が消えていることを確認し、関連テストを実行して検証した。

### `Belonging` の参照先辞書を `Faction` へ改名し、`$dict` ベースで表示解決するよう統一

- `data/db_type.json` でトップレベル `Belonging` の `$dict` を `Faction` へ変更し、表示フィールド名と辞書名を分離した。
- `data/Dictionaries/db_meta.json` では辞書カタログを `#Dict_Faction` / `keyField: Faction` へ改名し、実体ファイルも `dict_Belonging.json` から `dict_Faction.json` へ変更した。
- `pages/characters.js` の辞書表示解決は、`#DictIndex` 系フィールドについて `fieldKey` 名ではなく typedef の `$dict` を優先して `#Dict_*` / `#List_*` を参照するようにした。
- これにより、record 側のフィールド名が `Belonging` のままでも、辞書項目側は `Faction` / `Faction_EN` を代表キーとして保持できるようにした。
- 回帰確認として `tests/data.shape.test.js`、`tests/sw.deftype.merge.test.js`、`tests/sw.enrich.basic.test.js`、`tests/pages.characters.syntax.test.js` を実行し、通過を確認した。

### `data/Dictionaries/` と作品別 `Dictionaries/` を追加し、`Area` / `Belonging` 辞書本体を分離

- グローバル辞書用に `data/Dictionaries/` を追加し、`db_meta.json` の辞書カタログと `dict_Area.json` / `dict_Belonging.json` の実体ファイルへ `Area` / `Belonging` 辞書を分離した。
- 作品別にも `data/Works_*/Dictionaries/` を追加し、作品固有辞書を今後増やせる受け皿として `db_meta.json` / `db_type.json` の空プレースホルダを用意した。
- `lib/sw-common.js` の `readGlobalMeta()` / `readWorkMeta()` は `Dictionaries/` 側のカタログと各 `dict_*.json` を runtime で読み込み、`General.$VarsDef` へ `#Dict_*` と後方互換の `#List_*` の両方を合流して返すようにした。
- `pages/characters.js` の direct fetch fallback も `data/Dictionaries/` を読むようにし、Service Worker を経由できない環境でも `FactionsBaseArea` を含む辞書表示が崩れないようにした。
- `data/db_meta.json` からは `#List_Area` / `#List_Belonging` の実体配列を削除し、静的実体は辞書 DB 側を正とする構成へ切り替えた。
- 辞書カタログでは JSON ファイル名を個別指定せず、`#Dict_*` から `dict_{DictName}.json` を推論する方針へ変更した。
- 回帰確認として `tests/sw.deftype.merge.test.js`、`tests/sw.enrich.basic.test.js`、`tests/pages.characters.syntax.test.js`、`tests/data.shape.test.js`、`tests/enrich.dblink.jump.merge.test.js` を実行し、通過を確認した。

### `Area` / `Belonging` を `#DictIndex` 化し、`FactionsBaseArea` 補助展開を廃止

- `data/db_type.json` で `Area` を `#DictIndex`、`Belonging` を `#DictIndex[]` として宣言し、いずれも `$dict` で辞書名を持てるようにした。
- これにより `BaseArea` は `$Def_BaseArea` という object typedef 名へ役割を限定し、トップレベル実フィールドは `FactionsBaseArea` に統一した。
- `data/db_meta.json` の `#List_Belonging` でも、所属辞書の補助情報キーを `BaseArea` から `FactionsBaseArea` へ改名した。
- `lib/data-common.js` では、`#List_Belonging` から top-level `FactionsBaseArea` を自動補助展開する処理を削除し、所属辞書の拠点情報は辞書項目側の情報としてのみ保持するようにした。
- `pages/characters.js` は `#DictIndex` を `#ListIndex` と同系統の辞書参照型として表示解決できるようにし、将来 `#Dict_*` へ辞書定義を分離する準備を入れた。
- 回帰防止として `tests/data.shape.test.js` と `tests/enrich.dblink.jump.merge.test.js` を更新し、対象テストと `tests/pages.characters.syntax.test.js` の通過を確認した。

### basic セクションの既定表示を `basicFields` / typedef 指定のみに限定

- `pages/characters.js` で、`$DetailLayout.basicFields` 未指定時に使っていた固定 fallback 配列を廃止した。
- これにより、basic セクションへ出る項目は、作品別 `db_meta.json($DetailLayout.basicFields)` に列挙されたものと、`db_type.json($DefType).$display.section = basic` を持つものだけになった。
- `Belonging` / `BirthDay` / `AnivDay` / `BaseArea` / `Area` など schema 側で basic 指定がある項目は従来どおり表示されるが、未指定作品での `FormalName` / `ModelName` / `ModelNumber` などの自動 fallback 表示は行わないようにした。
- `pages/characters.html` の `asset-version` を更新し、ブラウザが新しい `characters.js` を取得しやすくした。

### `Belonging` 辞書内の `BaseArea` を enrich で `BaseArea` として補助展開

- `lib/data-common.js` で `#List_Belonging` の各項目に含まれる `BaseArea` を逆引きできる index を構築し、`Belonging` だけを持つレコードでも enrich 時に `BaseArea` を補助展開できるようにした。
- `BaseArea` が未設定で、所属から一意に活動拠点を導ける場合のみ top-level `BaseArea` に反映し、複数候補がある場合は `_enrichment.derivedBaseAreas` に保持するようにした。
- `data/db_type.json` / 作品別 `db_type.json` / `db_meta.json` に残っていた `$TypeDef` を `$DefType` へ統一し、live data 上の旧キー依存を解消した。
- `data/db_type.json` の `$Def_BaseArea` を `$DefType` ベースへ正規化し、`about` / `about_EN` を含む宣言へ拡張した。`FactionsBaseArea` はこの object typedef を使い、top-level `Area` は `#ListIndex` の独立宣言として分離した。
- `pages/characters.js` では `$Def_BaseArea` の表示整形を `Area + about` 対応へ寄せ、`Area` の補助ハードコードを削減した。
- 回帰防止として `tests/enrich.dblink.jump.merge.test.js` に `Belonging -> BaseArea -> FactionsBaseArea` の補助展開テストを追加し、通過を確認した。
- 追加で `tests/data.sanity.test.js` に「`/data` 配下で `$TypeDef` を使わない」検証を追加し、通過を確認した。

### `Day` / `StoryEra` の表示を typedef 駆動へ寄せ、basic 補助行ハードコードを削減

- `data/db_type.json` の `BirthDay` / `AnivDay` に `$display.section: basic` を追加し、キャラシートが schema に従って基本情報へ載せられるようにした。
- `pages/characters.js` の表示整形で、`$Def_Day` / `$Def_Day[]` を `DayAbout` 含みで generic に整形し、`AnivDay` 配列は改行ベースで表示するようにした。
- `pages/characters.js` で `StoryEra` の概要表示を共通 formatter 経由へ寄せ、DB 概要パネルの年代メモも `about_JP/about_EN/about` ベースの typedef 的な扱いへ揃えた。
- `pages/characters.js` では `Belonging` / `BirthDay` / `AnivDay` の basic 補助行ハードコードを減らし、schema と `$DetailLayout.basicFields` 側の責務を優先するようにした。
- 回帰確認として `tests/pages.characters.syntax.test.js` を実行し、通過を確認した。

### `db_type.json` / `db_meta.json` の宣言面と内部処理ドキュメントを補強

- `docs/schema-meta-processing.md` を追加し、`$DefType` / `$VarsDef` / `$IndexDef` / `$MetaType` と `CreationWorks` / `Databases` / `_Commons` / `_Secondaries` の責務、および SW/enrich/UI での合流順を整理した。
- `docs/db-update-guidelines.md` に、作品/DB カタログ schema、DB 表示名、`$VarsDef` 合流方針への補足を追加した。
- `docs/README.md`、`docs/api-sw-spec.md`、`docs/implementation-playbook.md` から新しい技術メモへ辿れるようにした。

### セッション完了状態に合わせて指示書と進捗ログを同期

- `.github/copilot-instructions.md` に、`docs/schema-meta-processing.md` の参照方針、`$MetaType` / `DB_Label` の運用、`$VarsDef` の実行時合流前提を追記した。
- `_work_in_progress/2026-03-31_remaining-task.md` に、希望タスク 1〜3 の完了状況を追記した。
- `_work_in_progress/2026-04-21_progress_multi-index-display.md`、`_work_in_progress/2026-04-22_progress_creationwork-meta-api-ui.md`、`_work_in_progress/2026-04-22_progress_schema-meta-docs.md` の未完了タスク欄を完了状態へ更新した。

### `db_meta.json` の創作タイトル情報を API/UI で参照可能に拡張

- `lib/sw-common.js` の `works` / `works/{work}` / `works/{work}/db` / `bootstrap` 応答へ、`CreationWorks` の `Title` / `Title_EN` / `Works_Summary` / `OldTitles` と、作品別 `Databases` の `DB_Summary` / `StoryEra` を正規化して含めるようにした。
- `pages/characters.html` / `pages/characters.js` / `pages/characters.sass` に、選択中の作品情報と DB情報を表示する概要パネルを追加し、作品概要・旧題・年代メモ・DB概要を閲覧できるようにした。
- 回帰確認として `tests/sw.work-meta-info.test.js` と `tests/pages.characters.syntax.test.js` を実行し、通過を確認した。

### DB 表示名とカタログ用 schema 宣言を追加

- 作品別 `data/Works_*/DataBases/db_meta.json` の各 `Databases.#DB_*` に `DB_Label` / `DB_Label_EN` を追加し、DB セレクトや概要表示で人間向けラベルを使えるようにした。
- `lib/sw-common.js` の DB カタログ整形で `DB_Label` / `DB_Label_EN` を返し、旧メタには既定ラベルを補完するようにした。
- `pages/characters.js` と `pages/characters.html` で DB キー直表示をやめ、表示名優先で選択肢と概要ヘッダを描画するようにした。
- `data/db_type.json` に `$MetaType` を追加し、CreationWorks / OldTitles / DatabaseCatalog / StoryEra の補助 schema 宣言を持たせた。
- 回帰確認として `tests/sw.work-meta-info.test.js`、`tests/pages.characters.syntax.test.js`、`tests/meta.catalog.schema.test.js` を実行し、通過を確認した。

### object 形式 `#Index` の複数要素表示と `$display.index` 制御を追加

- `pages/characters.js` で object 形式の `#Index` を複数要素として収集できるようにし、一覧 chip / 詳細 pill / `#Index` 値整形 / `idx` `idxKey` 一致判定を同じ helper 群へ統一した。
- 既定値として、一覧 chip と canonical な直リンクは主要サブ要素を優先しつつ、詳細ヘッダと `#Index` 値表示では非空の全サブ要素を表示するようにした。
- 各サブ要素の `"$display": { "index": { list, detail, value, link, priority, order } }` により、作品別 typedef 側で表示対象と優先順位を宣言的に調整できるようにした。
- 運用ルールを `docs/db-update-guidelines.md`、`docs/implementation-playbook.md`、`.github/copilot-instructions.md` へ同期した。

### `_Secondaries` の default fallback 優先順位を明確化

- `lib/sw-common.js` と `pages/characters.js` で、`Databases.#DB_<DbName>._Secondaries[]` のうち全 `sec_**` 条件が `null` / 空の定義をデフォルト fallback として扱い、条件付き定義が一致した場合はそちらを優先するように整理した。
- これにより、`_Secondaries` 配列の並び順に依存せず、`sec_Category` / `sec_DesignedBy` / `sec_SeriesTitle` を持つ具体定義が fallback 定義より優先されるようにした。
- `data/Works_NumberTales/DataBases/db_SelfSecondary.json` では、一部レコードの `sec_DesignedBy` typo を正規キーへ揃え、`ナンバーテールズ化企画` 向け `_Commons` に一致するよう修正した。
- 回帰確認として `tests/commons.secondaries.test.js`、`tests/sw.enrich.basic.test.js`、`tests/sw.dbmeta.tolerance.test.js` を実行し、通過を確認した。

### 実装運用プレイブックと Copilot 指示書を更新

- `docs/implementation-playbook.md` を追加し、UI / API / SW / data / docs の各レイヤーで「まずどこを正にするか」「どのファイルを先に確認するか」「変更後にどの docs を同期するか」を整理した。
- `.github/copilot-instructions.md` に、2026-04 セッションで確定した運用ルールとして、List 系詳細の multiline 表示、bilingual multiline の 2 列表示、basic 補助行の重複抑制、cross-work `_DBLink` 制約、`db_meta.json` 欠損耐性、docs 同期方針を追記した。
- `docs/README.md` から新しい実装運用プレイブックへ辿れるようにした。

### API / SW 周辺の技術仕様ドキュメントと注釈を補強

- `docs/api-sw-spec.md` を追加し、`/api/v1` / `/pages/v1` / `/svc/v1` の役割差、`db_type.json` / `db_meta.json` / 予約語の責務分担、`_enrichment` の出力仕様、`db_meta.json` 欠損時ポリシーを整理した。
- `docs/README.md` と `docs/viewer-guide.md` から新しい API/SW 技術メモへ辿れるようにした。
- `lib/sw-common.js` に、bootstrap / DB取得 / search / varsdef の設計意図が分かる注釈を追加した。
- `lib/data-common.js` に、work context の辞書合成、cross-work `_DBLink` の schema 制約、`_enrichment` / `displaySections` の位置づけが分かる注釈を追加した。

### `_DBLink` の別作品参照で schema 未宣言項目を抑止

- `lib/data-common.js` の `_DBLink` 穴埋めマージで、別作品から参照する場合は対象作品の `db_type.json($DefType)` とグローバル `data/db_type.json($DefType)` に宣言されたトップレベル項目だけを取り込むようにした。
- これにより、`Works_UnauthedLogica` から `Works_NumberTales` を `_DBLink` 参照した際に、UnauthedLogica 側で宣言していない `Relations` などのトップレベル項目が不要に混入する経路を遮断した。
- 回帰防止として `tests/enrich.dblink.jump.merge.test.js` に「別作品 + schema 未宣言キーはマージしない」テストを追加した。

### `#ListIndex[]` / `#ListLink[]` の詳細表示を要素ごと改行

- `pages/characters.js` の表示整形で、typedef 上の `#ListIndex[]` / `#ListLink[]` は配列要素を `, ` 連結せず改行連結するようにした。
- `kvTable()` 側でも改行文字列を `white-space: pre-wrap` で表示するようにし、`Belonging` のような複数所属が 1 要素 1 行で読めるようにした。
- 詳細ビューの basic 補助テーブルでは、`Belonging` / `Area` / `BirthDay` / `AnivDay` が `db_meta.json($DetailLayout.basicFields)` ですでに表示されている場合に重複追加しないようにした。
- `##String_JP` / `##String_EN` の名称系フィールドで、和英のどちらかに改行が含まれる場合は詳細テーブル内で JP/EN を左右 2 列に分けて表示するようにした。

### データ schema の typo・命名修正

- 共有 schema と作品別データで、relation label の typo `secletRelation` を `secretRelation` へ統一した。
- 共有 schema / NumberTales / PastDivers の relation 応答キー `ComeBacked` を `Reply` へ改名した。
- 共有 schema と NumberTales 系データの関連メモ項目 `RelationAbouts` を `RelationNotes` へ改名した。
- 共有 schema と複数作品データの能力値キー `Communicating` を `Communication` へ統一した。
- 共有 schema と複数作品データの弱点項目 `Weakpoint` を `Weakness` へ改名した。
- 作品識別子 `DestinyFoxsRecords` を `DestinyFoxRecords` へ更新した。
- 回帰確認として `tests/data.sanity.test.js` / `tests/data.shape.test.js` / `tests/sw.deftype.merge.test.js` / `tests/sw.enrich.basic.test.js` を実行し、通過を確認した。

### Decave enum 辞書の API/UI 合成対応

- `lib/sw-common.js` の `v1/deftype/global` で、`db_meta.json` に加えて `data/db_type.json($VarsDef)` も `General.$VarsDef` へ合流して返すようにした。
- `lib/sw-common.js` の `v1/works/{work}/meta` でも、作品別 `db_type.json($VarsDef)` を `meta.General.$VarsDef` に含めるようにした。
- `pages/characters.js` の `fetchGlobalDefType()` で、API 応答が古い/不完全な場合でも `db_type.json` 側の `$EnumDef_*` を補完し、`Decave` の表示解決を維持するようにした。
- 回帰防止として `tests/sw.deftype.merge.test.js` を追加した。

### キャラシートの wrapper/spec 表示修正

- `pages/characters.js` で、`$EnumDef_*` / `#ListIndex` / `#ListLink` / `#Index` の wrapper object を汎用 object 展開より優先して整形するよう変更した。
- これにより、`Works_UnauthedLogica` の `ExistingRarity` が `Rarity: SSR` のような内部キー表示へ崩れる問題を修正した。
- `pages/characters.js` で `specStats` 内の `SpecType` 候補推定を補強し、`Works_FLInvestigator78` で `EffectStats` を誤って能力種別扱いしにくいよう調整した。
- `pages/characters.html` の `asset-version` を更新し、ブラウザ側で新しい `characters.js` を確実に取得できるようにした。
- `pages/characters.js` で `specStats` コンテナ自体を能力値グリッド推定から除外し、`Works_FLInvestigator78` の `ArcanumspecStats` が `能力種別: [object Object]` / `効果詳細: 普通, ...` として誤描画される経路を遮断した。
- `pages/characters.js` で `specStats` 配下の未処理フィールドを `$display.section` に従って spec/profile セクションへ合流するよう変更し、`Works_PastDivers` の `ChronoizedPurity` と `ChronoizedAbout` が表示されるようにした。
- `lib/data-common.js` の enrich 処理で `#ListLink_*` を varsdef から逆引きし、`EffectText` / `SafetyLevelText` などの wrapper object に `Rank` と補助ラベルを再帰補完するよう変更した。
- これにより、作品ごとの差分ではなく SW 側の共通正規化で「スペック/能力」の表示書式を揃えやすくした。
- 回帰防止として `tests/enrich.dblink.jump.merge.test.js` に `#ListLink` 補完テストを追加した。
- `pages/characters.js` の API fetch を `cache: 'no-store'` に変更し、ブラウザが古い enrich 応答を再利用して表示差分が反映されない状況を避けるようにした。
- `pages/characters.html` の `asset-version` を `2026.04.06.5` へ更新し、最新の `characters.js` を取得しやすくした。
- `pages/characters.js` の spec/effect 判定で使う「単一葉オブジェクト」判定を緩和し、SW enrich によって `Rank` や `*_EN` が補完された `#ListLink` wrapper でも `EffectStats` / `SafetyLevel` を表示対象として維持するよう修正した。
- `pages/characters.js` で `SpecLevel` のような rank 系 spec 項目を `SafetyLevel` と同じタグ群へ寄せ、`運命線探偵78` の「安全レベル」と「能力レベル」で表示レイアウトが分かれる問題を解消した。
- `pages/characters.js` で `BirthDay` を `AnivDay` と同じ basic 補助行として扱うよう修正し、`誕生日` が「その他の項目」へ落ちる不具合を解消した。
- `pages/characters.js` の詳細表示を typedef / meta 駆動へ寄せ、未定義のトップレベル項目を自動的に「その他の項目」へ流すフォールバック、および `_DBLink` / `_DBLinkResolved` の表示を停止した。

### API テスト UI のエンドポイント検証を強化

- `api/api.js` で、API テスト UI の入力値をそのまま `fetch()` しないよう変更した。
- カスタム入力およびボタン経由のパスは、同一オリジンかつ `'/api/v1/*'` に解決される場合のみ実行するよう制限した。
- `javascript:` などの不正スキーム、外部オリジン URL、許可外パスは UI 上で拒否し、エラーログ表示へ切り替えるようにした。
- 回帰防止として `tests/api.endpoint-guard.test.js` を追加した。

## 2025.08.21〜2025.08.30

### DB大規模拡張・データ構造整備 / APIテストページ整備

- 複数作品（NumberTales / FLInvestigator78 / ShouArRiders / SinisterChangingGirls / Proxies / DestinyFoxRecords 等）の DB 更新と、`db_meta.json` などメタ情報の整理を実施。
- `api/` 側のテストページ・スクリプトの整備を進め、疑似 API の動作確認導線を改善。

#### 影響範囲（代表）

- `api/api.js`, `api/index.html`
- `data/db_meta.json`
- `data/Works_*/DataBases/*.json`

## 2025.10.25〜2025.10.30

### キャラシート機能（pages）実装・安定化 / テスト導入

- `pages/characters.*` を中心に、キャラシート表示ページの実装と段階的な動作検証（試運転）を実施。
- `pages/sw.js` を含む Service Worker 連携の整備と bugfix を反復し、GitHub Pages 環境での動作安定性を向上。
- Vitest による基本テスト（データ整合・構造・SW エンドポイント）を追加。
- GitHub Pages 向けの運用整備として、`.nojekyll` の追加や GitHub Actions ワークフロー追加を実施。

#### 影響範囲（代表）

- `pages/characters.html`, `pages/characters.js`, `pages/characters.sass`, `pages/characters.css`
- `pages/sw.js`, `api/sw.js`, `svc/sw.js`
- `tests/data.sanity.test.js`, `tests/data.shape.test.js`, `tests/sw.enrich.basic.test.js`
- `.github/workflows/jekyll-gh-pages.yml`, `.nojekyll`

## 2025.11.23

### 共通ライブラリアーキテクチャの実装

#### 実装された変更内容

1. **SharedLibrary アーキテクチャの導入**
2. **StandardEndpointHandlers クラスの実装**
   - Service Worker 間で重複していた標準エンドポイント処理を統合

- UI: 詳細ビューの表示制御を拡張し、`data/db_meta.json` の `CreationWorks.<work>.$DetailLayout`（`headerPills`/`basicFields`/`suppressKeys`）に追従できるようにした。
- UI: `data/db_type.json` の `"$display"` に `auto:false` を追加し、自動表示から除外できるようにした（別名/統合表示向け）。
- Data: `data/db_type.json` に `ModelName`/`Class`/`Class_EN` のトップレベル定義を追加し、`CodeName`/`SPCodeName_EN`/`Class_EN` へ `auto:false` と `aliasOf` を付与した。
  - スコープ対応機能（API、Pages、SVC）
  - エンリッチメント制御（Pages スコープでのみ有効）
  - 約 300 行以上の重複コード削除を実現

3. **EnrichmentProcessor.enrichRecords()メソッドの追加**
   - キャラクターデータの充実化処理機能
   - 画像情報の自動抽出と処理
   - 検索可能テキストのインデックス化
   - エラーハンドリング機能付き

4. **Service Worker 統合とマルチスコープ対応**
   - api/sw.js: 標準 API エンドポイント（エンリッチメントなし）
   - pages/sw.js: キャラクターページ特化（エンリッチメント付き）
   - svc/sw.js: 広告ブロッカー回避用（エンリッチメントなし）

#### 技術的効果

- **保守性向上**: 共通ライブラリによる一元管理
- **コード削減**: 300 行以上の重複コード削除
- **機能統一**: 全スコープで統一された API 動作
- **エラー修正**: enrichRecords メソッド不存在エラーの解決
- **テスト通過**: 全 4 つのテストケースが成功

## 2025.11.26〜2025.12.27

### DB更新（コンテンツ追加・調整）

- DB進捗更新（例: ナンバーテールズ / 運命線探偵 / 獣爾騎兵）を継続。

#### 影響範囲（代表）

- `data/Works_NumberTales/DataBases/db_Primary.json`
- `data/Works_ShouArRiders/DataBases/db_Primary.json`

## 2026.01.24〜2026.01.27

### DB整備・README更新

- 複数作品の DB 情報追加と、`db_meta.json` / `db_type.json` 周辺の整備・軽微な bugfix を実施。
- `README.md` の更新（複数コミット）を実施。

#### 影響範囲（代表）

- `data/Works_*/DataBases/*.json`, `data/db_meta.json`, `data/db_type.json`
- `README.md`

## 2026.02.03

### 呼称フィールド正規化（後処理）と半自動チェックの追加

- 呼称フィールド（callings）正規化のための半自動チェック・後処理手順を整理。
- 正規化支援スクリプト `tools/normalize-callings.mjs` を追加。
- 作業ログを `_work_in_progress/2026-02-03_callings-normalize.md` に記録。

#### 影響範囲（代表）

- `tools/normalize-callings.mjs`
- `data/Works_*/DataBases/*.json`
- `_work_in_progress/2026-02-03_callings-normalize.md`

## 2026.02.18

### typedef 駆動エンリッチ強化 / キャラシート不足フィールドの改善

- `db_type.json($DefType)` を参照した typedef 駆動のエンリッチ・表示追従を強化。
- キャラシート側の不足フィールドや表示追従を改善し、挙動を作業ログに整理。

#### 影響範囲（代表）

- `lib/data-common.js`, `lib/sw-common.js`
- `pages/characters.js`, `pages/sw.js`
- `_work_in_progress/2026-02-18_characters-missing-fields.md`
- `_work_in_progress/2026-02-18_sw-typedef-driven-enrichment.md`

## 2026.02.20

## 2026.03.06

### 会話パターン情報追加のためのスキーマ拡張（typedef）

- `data/db_type.json($DefType)` に `ConversationPattern` を追加し、会話パターン（口調/話題傾向/頻度等）を格納できるようにした。
- `ConversationPattern` 配下の `DialogueExamples` を `#Dialogue[]|#Dialogue_withAbout[]|#Null` として整理し、台詞系テキストであることを typedef 上で明示した。
- 値（コンテンツ）は User 手動入力を前提とし、Copilot による創作内容の自動生成を避ける運用を想定。
- `ConversationPattern` は当面 `searchable:false` とし、表示は可能だが検索インデックスへは含めない方針を明示した。
- `#Dialogue[]|#Dialogue_withAbout[]|#Null` の運用確認として、ネストした array union 型の enrich 正規化と、`ConversationPattern` の構造化表示に対応した。
- `data/Works_NumberTales/DataBases/db_type.json` の `Relation.*.Comments` を `#Dialogue` 化し、関係欄コメントも台詞系として schema-driven に整形できるようにした。

### pages/characters.js の構文エラー修正

- `pages/characters.js` 先頭に関数内コード断片が混入し、ブラウザで `Illegal return statement` が発生してキャラシートが表示不能になる不具合を修正した。
- あわせて `tests/pages.characters.syntax.test.js` を追加し、`node --check` による構文スモークテストで同種の破損を検知できるようにした。

### `#Dialogue` 表示統一と nullable 型の整理

- `#Dialogue` 型は `Relation.Comments` の本文と同じ共通ノードで描画するようにし、会話例と関係コメントの表示書式を統一した。
- `Hobby` / `SpetialSkill` / `Favor` / `Unlike` / `Strength` / `Weakpoint` を `#String|#Summary|#Null` に統一した。
- `ConversationPattern` の `TalkingTone` / `TopicPreference` / `TalkFrequency` / `PreferredTopics` / `AvoidedTopics` / `ConversationNotes` も `#String|#Summary|#Null` に統一した。

### `ConversationPattern` の詳細表示レイアウト調整

- `ConversationPattern` は表形式ではなく、項目ごとの「見出し枠 + 本文」で表示するように変更した。
- `DialogueExamples` は `Relation` セクションに近い `kv-grid` の複数枠表示へ寄せ、各台詞例を独立した枠として表示するようにした。

### Object 型フィールド処理の強化（その1〜3）

#### 変更内容

1. **キャラシート表示の Object 値フォーマット強化**
   - `pages/characters.js` で、Object 型値が `[object Object]` にならないよう表示整形を強化
   - `_Jump` / `_DBLink` / `_Search` などの参照系オブジェクトを人間が読める形に整形
   - `Weight_kg` / `Height_cm` など単位付きの基本項目でも、`{ value, about_* }[]` / `{ hideText }` を含めて表示可能に
   - `_Commons` 適用時に `#List_*` 等のメタ定義がレコードへ混入しないよう、`#`/`_` 始まりキーを除外

2. **検索（EnrichmentProcessor.searchRecords）の Object 値比較を強化**
   - Object/配列/ラッパー（`{ value, about_* }` / `{ hideText }` 等）の揺れを吸収し、検索一致判定の耐性を向上

3. **参照マージ出力（\_DBLink / \_Jump）の実装**
   - `lib/data-common.js` の `EnrichmentProcessor.enrichRecords()` に、参照先DBの解決→同名フィールド穴埋め→`_Jump` 実値置換を追加
   - `_Search` は **1件一致のみ採用**（曖昧一致・複数一致はスキップ）
   - `hideText` は意図的マスクとして尊重（参照先値で上書きしない）
   - 画像系フィールドは **別DB（別JSON）から参照しない**（同一JSON参照の場合のみマージ許可）

4. **テスト追加**
   - `tests/enrich.dblink.jump.merge.test.js` を追加し、`_DBLink/_Jump` マージ挙動を回帰防止

5. **進捗ログ追加**
   - `_work_in_progress/2026-02-20_dblink-jump-merge.md` に実装方針・影響範囲・検証結果を記録

#### 影響範囲

- `pages/characters.js`
- `lib/data-common.js`
- `tests/enrich.dblink.jump.merge.test.js`
- `_work_in_progress/2026-02-20_dblink-jump-merge.md`

### typedef 表示メタデータ（`$display`）の試験導入

- `db_type.json($DefType)` に後方互換な表示メタ情報 `"$display"` を追加（宣言のみ・既存挙動は維持）。
- まず `unit`（例: `Height_cm`/`Weight_kg`）と、UI分類用の `section`、管理主体/タグ領域を表す `tagSpace`（`creation`/`creatorProgress`/`system`/`internal` 案）を導入。
- グローバルだけでなく、作品別 `data/Works_*/DataBases/db_type.json` にも `Images` や enum/list 系フィールドへ `section/tagSpace` を追記し、スキーマ駆動表示への移行準備を開始。
- クライアント（`pages/characters.js`）で `"$display.unit"` を参照し、身長/体重などの単位付き表示を typedef 駆動へ移行（cm/kg のハードコードを撤去）。
- クライアント（`pages/characters.js`）で `"$display.section"` を参照し、未表示のトップレベル項目を `basic/profile/spec/other` へ自動振り分けして表示するよう対応。
- 設計メモを `_work_in_progress/2026-02-20_schema-driven-display-format.md` に整理。

## 2026.02.21

### キャラシート: db_meta.json（$VarsDef）ネスト定義の参照強化

- `pages/characters.js` の `#ListIndex` 表示解決で、作品別 `db_meta.json` にある `$Def_*` 配下の `#List_*`（例: `$Def_ArcanumspecStats.$Def_SpecType.#List_Material`）も参照して表示名を解決できるようにした。
- `DualizePattern` のように `#List_<Field>` 内の実値キーが `Pattern` になるケースも、値一致による柔軟な逆引きで表示名へ解決するよう改善。

### キャラシート: object子要素の分解表示 / Relation表示の宣言駆動化

- UI（`pages/characters.js`）: typedef 上で子フィールドが定義されている object 値（例: `For79or80thDealerCalling` / `SpecType.ActionType`）を、子ラベル付きで展開して表示するようにし、`[object Object]` 表示を回避。
- UI（`pages/characters.js`）: `Relation.Related[].RelationLabel` を `db_meta.json($VarsDef.#List_RelationLabel)` でJP化して表示するようにした。
- Data（NumberTales）: `data/Works_NumberTales/DataBases/db_type.json` の `$VarsDef.$Def_Relations.$TypeDef` を `data/Works_NumberTales/DataBases/db_meta.json(General.$VarsDef.$Def_Relations.$TypeDef)` へ移動し、`db_type.json` からは `$VarsDef` を削除。
- Data（ShouArRiders）: `BeastspecName` / `BeastspecName_EN` に `$display.section:"profile"` を追加し、「プロフィール/テキスト」へ自動分類されるようにした。
- UI（`pages/characters.js`）: `resolveVarsDefLabel()` が `Databases.*._Commons`（例: ShouArRiders の `#List_Beast`）も探索して `#ListIndex` の表示名解決に利用できるようにした。
- UI（`pages/characters.js`）: `#ListIndex_withAbout[]`（例: `RaceType`）の `{ <Field>: code, about(_JP|EN) }` を「表示名（about）」として整形できるようにした。

#### 影響範囲（代表）

- `pages/characters.js`
- `db_type.json($DefType)` の `$alt`（代替フィールド参照）を UI と enrich 出力が解釈し、該当キーが無い場合に代替キーを参照できるようにした。

### EnumDef/EnumLink 表示のフィールド単位制御（Rank/Rarity）

- UI（`pages/characters.js`）で、typedef 由来の `$type` に含まれる `$EnumDef_*` / `$EnumLink` を汎用的に解釈し、Rank/Rarity などの定義型を共通ロジックで表示整形できるようにした。
- UI（`pages/characters.js`）の表示整形（`formatValueForDisplay()`）へ `fieldKey` を伝播し、作品別 `db_meta.json` の `$EnumLink_${Field}`（例: `$EnumLink_ExistingRarity`）から表示名を解決できるようにした。
- `$EnumLink` が存在する場合の既定表示は「alphaLabel（コード＋ラベル）優先」（仮設定）としつつ、`db_type.json($DefType)` の `$display` に `rankFormat` / `rarityFormat` / `enumFormat` を指定することでフィールド単位に表記を切り替えられるようにした。
- `$EnumLink_*` 定義が `db_meta.json` の `$VarsDef` 内でネストしているケース（例: `$Def_AbilityStats.$EnumLink_AbilityText`）を想定し、UI 側でネスト探索して解決できるようにした。
- `db_type.json($DefType)` の `$display.enumLinkKey` により、参照する `$EnumLink_*` をフィールド単位に指定できるようにした（例: `AbilityStats` → `AbilityText`、`SpecLevel` → `SpecLevelText`）。
- `#ListLink_*` が typedef で宣言されている「文字列ラッパー」（例: `{ EffectText: '絶大' }` / `{ SafetyLevelText: '安全' }`）について、`db_meta.json` の `#ListLink_*` 定義から逆引きして `Rank` を取り出せる場合は `alphaLabel`（例: `S（絶大）`）として表示できるようにした。
- `db_type.json($DefType).$display` に `listLinkShowEnum`（boolean）/ `listLinkEnumName`（string）を追加し、#ListLink の enum 併記可否・参照する enum キーを JSON 側で制御できるようにした（JS 側のハードコード削減）。
- Data: `data/db_type.json` の `AbilityStats` に `$display.rankFormat` を追記（例示）。
- Data: `data/Works_UnauthedLogica/DataBases/db_type.json` の `ExistingRarity` に `$display.rarityFormat` を追記（例示）。

#### 影響範囲（代表）

- `data/db_type.json`
- `data/Works_FLInvestigator78/DataBases/db_type.json`
- `data/Works_NumberTales/DataBases/db_type.json`
- `data/Works_ShouArRiders/DataBases/db_type.json`

### EnumDef/#ListIndex: JP/EN 併記と表示制御（langMode）

- UI（`pages/characters.js`）: `$EnumDef(|$EnumDef_withAbout)` および `#ListIndex(|#ListIndex_withAbout)` の表示で、辞書（`db_meta.json`）から JP/EN を取得し `JP / EN` 形式で併記できるようにした。
- UI（`pages/characters.js`）: 作品別メタで `#List_*` が `General.$VarsDef` 以外（例: `General.$Def_Relations.#List_RelationLabel`）に定義されている場合も探索して解決できるようにし、RelationLabel がコード（英語）だけになる問題を回避。
- UI（`pages/characters.js`）: typedef の `$display.langMode`（任意）で、JP/EN の表示切替・併記抑制ができるようにした（例: `'jp' | 'en' | 'enJp' | 'raw'`）。
- UI（`pages/characters.js`）: グローバル定義辞書の取得失敗時に「空オブジェクトをキャッシュして固定化」しないようにし、Service Worker が制御状態になった後に再試行で復旧できるようにした。
- UI（`pages/characters.js`）: グローバル辞書/typedef キャッシュが期待形でない場合は自動的に破棄して再フェッチする自己復旧を追加（古いキャッシュ等で辞書解決できずコード表示に戻るケースの緩和）。
- UI（`pages/characters.js`）: `fetchGlobalDefType()` の API 応答が期待形でない場合に、`/data/db_meta.json` を `cache:'no-store'` で直 fetch する最終フォールバックを追加（GenderType 等がコード表示に戻るケースの最終救済）。
- UI（`pages/characters.js`）: `fetchGlobalDefType()` の妥当性判定を強化し、`General.$VarsDef.$EnumDef_GenderType` を含まない不完全な辞書（誤レスポンス等）を有効キャッシュしないよう修正（「性別だけ FemaleNeutral が残る」根本原因の可能性に対応）。
- UI（`pages/characters.js`）: Service Worker の controller 待ちで「タイムアウトでも成功扱い」になっていたため未制御のまま `/pages/v1/works` を叩いて 404 になる問題を修正（制御されるまで待機し、失敗は初期化エラーとして扱う）。
- UI（`pages/characters.js`）: controller が付与されないケースの救済として、SW ready 後に `clients.claim()` を先に依頼し、短い待機→再試行の段階的待機に変更（SW/キャッシュリセット直後の初期化が 15s 固定で遅くなる問題を緩和）。
- UI（`pages/characters.js`）: `schemaType` 推定が `#String` 等になってしまう経路でも、`fieldKey` があれば `db_meta.json($VarsDef)` を最後に参照して Enum/List の表示名解決を試すよう改善（GenderType が英語コードのまま残るケースの緩和）。
- UI（`pages/characters.js`）: `fieldKey` が `GenderType_JP` のような言語サフィックス付きで伝播した場合でも、VarsDef 参照用のキーをベース名（`GenderType`）へ正規化して Enum/List の表示名解決ができるよう修正（kv-table の性別が `FemaleNeutral` のまま残るケースの根治）。
- UI（`pages/characters.js`）: `$display` 抽出拡張に伴う `ReferenceError`（`traverseTmp` 未定義）で初期描画が落ちる不具合を修正。
- UI（`pages/characters.js`）: `#List_Belonging` のように「ベースキーがJP文字列で \*\_JP が無い」辞書定義でも、JP/EN 併記が EN-only にならないようフォールバックを改善。
- `data/Works_SinisterChangingGirls/DataBases/db_type.json`
- `data/Works_Proxies/DataBases/db_type.json`
- `data/Works_DestinyFoxRecords/DataBases/db_type.json`
- `data/Works_UnauthedLogica/DataBases/db_type.json`
- `_work_in_progress/2026-02-20_schema-driven-display-format.md`

### Secondary DB（二次創作DB）の表示追従（isForSecondary / RelationToPrimary）

- UI（`pages/characters.js`）: `db_type.json($DefType)` のトップレベル項目抽出で `isForSecondary` を DB 文脈（Primary/Secondary）に応じてフィルタし、Secondary 専用フィールドが Primary 側に出ないよう制御を追加。
- UI（`pages/characters.js`）: `RelationToPrimary` を「関係」系セクションとして描画し、Secondary レコードで「原作との関係」を表示できるようにした。

## 2026.02.21

### 2言語対応フィールド（_\_JP / _\_EN）の同義解釈

- UI（`pages/characters.js`）: 詳細ビューの基本情報テーブルとスキーマ駆動の自動表示で、`*_JP`/`*_EN` を同義フィールドとして1行に統合し、重複表示を抑止。
- UI（`pages/characters.js`）: リスト側の簡易検索（`matchFilter`）に `Name_JP`/`FormalName_JP` などの互換キーも追加。
- SW（`lib/data-common.js`）: `EnrichmentProcessor.searchRecords()` が、クエリ hashTag の `base`/`*_JP`/`*_EN` を相互にエイリアス扱いして一致判定できるように拡張。
- Test: `tests/bilingual-fields.test.js` を追加。

### `_Commons` 既定値の適用強化（空値も未設定扱い）

- SW（`lib/sw-common.js`）: `CommonsProcessor.applyCommonsToRecords()` の既定値適用で、`undefined` だけでなく `null` / `''` / `[]` / `{}` も未設定扱いにして `_Commons` を適用するよう拡張。
- `{ hideText: '...' }` は意図的マスクとして扱い、空値として上書きしない。
- これにより、作品別 `db_meta.json` の `_Commons` で指定した初期値が、後段の `_DBLink` 参照で穴埋めされる値より優先される。

### キャラシート: JP/EN 併記・辞書表示・空表示抑止の追補

- UI（`pages/characters.js`）: スキーマ上に base キーしか無い場合でも、実データに `*_JP` / `*_EN` があれば 1 行に統合して表示するよう拡張。
- UI（`pages/characters.js`）: base キーが表示済みの場合は `*_JP` / `*_EN` を二重表示しないよう抑止。
- UI（`pages/characters.js`）: 空配列/空オブジェクト等を「表示不要」とみなす判定を強化し、空の能力種別が余分に出るケースを抑制。
- UI（`pages/characters.js`）: `_DBLink` 解決結果のチップ（`RaceType`/`GenderType`）を typedef/meta 駆動の整形へ統一。
- SW（`lib/sw-common.js`）: `v1/deftype/global` が誤って `db_type.json` を返していたため、`db_meta.json`（`General.$VarsDef` の定義辞書）を返すよう修正。これにより `GenderType` / `RelationLabel` 等の和文化が安定して動作する。
- UI（`pages/characters.js`）: `fetchGlobalDefType()` がラッパー形式（例: `{ meta: ... }`）のレスポンスを受け取った場合でも辞書本体を復元できるようにし、`GenderType` などが英語コード表示にフォールバックするケースを緩和。
- UI（`pages/characters.js`）: 詳細ビューの基本情報テーブルで、値整形に `metaForLookup`（work+global 統合メタ）を使うよう統一し、グローバル辞書（`$EnumDef_GenderType`）を確実に参照できるようにした。
- UI（`pages/characters.js`）: `#ListIndex` の表示名解決で「値一致を確認せずに先頭要素のラベルを返してしまう」不具合を修正。これにより `Belonging` 等が“常に同一値”になる問題を解消。
- UI（`pages/characters.js`）: typedef が `$EnumDef(|$EnumDef_withAbout)` / `#ListIndex[]` のフィールドについて、辞書定義に応じて「JP/EN 併記（例: `日本語 / English`）」で表示できるようにした（例: `GenderType`, `Belonging`, `RelationLabel`）。
- Data（NumberTales）: `Relation.Related` / `Relation.Commented` / `ComeBacked` の typedef を `$Def_Relations[]` に揃え、実データ（配列）と現行 UI ロジックに合わせて堅牢化。

### GenderType 辞書表示の堅牢化 / `Valiable` 統合

- UI（`pages/characters.js`）: `resolveVarsDefLabelPack()` で `$EnumDef_*` の辞書解決を「キー直引き（例: `#FemaleNeutral`）」優先にし、スキャン依存による取りこぼしを低減。
- UI（`pages/characters.js`）: `GenderType` の typo コード `Valiable` を `Variable` として正規化し、辞書に無くても表示が崩れないよう後方互換を追加。
- Data（`data/db_meta.json`）: `$EnumDef_GenderType` から `#Valiable` を削除し、`#Variable` に統合。
- UI（`pages/characters.js`）: typedef から `GenderType` の `schemaType` が取得できない経路でも、`$EnumDef` として辞書解決を試すフォールバックを追加（英語コード表示の取りこぼし対策）。
- UI（`pages/characters.js`）: デバッグON時に、詳細ビューDOM内に `GenderType` の生コードが残っている箇所を自動検出してコンソールへ出力（表示経路特定用）。

## 2026.03.04

### セキュリティアラート対応（CodeQL 指摘の修正）

- SW（`lib/sw-common.js`, `pages/sw.js`）: `works` / `db` パラメータを英数字+`_` のみ許可し、不正な入力は 400（Bad Request）として扱うように修正（パス注入/パストラバーサル対策）。
- SW（`lib/sw-common.js`）: `works/db` の不正入力や DB 不存在を 500 で落とさず、400/404 で返すようハンドリングを改善。
- UI（`pages/characters.js`, `pages/characters_final.js`）: `innerHTML` による動的文字列描画を廃止し、`textContent` と DOM 構築で表示（DOM XSS 対策）。
- UI共通（`lib/frontend-common.js`）: `DOMUtils.createElement()` で `innerHTML` を直接セットしないよう変更。

### トップページ導線（GitHub Pages / README）改善

- GitHub Pages: ルートに `index.html` を追加し、UI / API / ガイドラインへの入口を明確化。
- README（`README.md`）: トップ導線をデプロイ先 URL（`database.numbertales-radiann.net`）中心に整理。
- README（`README.md`）: 折りたたみ（`<details>`）内の Markdown 互換性向上のため `markdown="1"` を付与。

### `#Index` 型の段階導入（API 側: search/enrich）

- SW 共通（`lib/data-common.js`）: `EnrichmentProcessor.searchRecords()` が `hashTag:'#Index'` を解釈し、作品 typedef（`data/Works_*/DataBases/db_type.json.$IndexDef`）に基づいて実フィールドへ展開できるようにした。
  - スカラー（例: `key: 1`）だけでなく、ネスト index（例: `key: { Stoat: 'Major', Num: 0 }`）も AND 条件として展開して検索できる。
- 回帰修正（`lib/data-common.js`）: index 子要素が `#Number|#String` のような union の場合は数値比較を抑止し、`'0'` が `'000'` 等に誤一致して複数ヒットになるケースを回避。
- 回帰修正（`lib/data-common.js`）: 検索クエリで `key:null` を明示した場合は `val:null` を一致扱いにし、`#String|#Null` のような Null 許容サブキー（ネスト index）を含む検索が成立するようにした。
- 仕様整理（Breaking）（`lib/data-common.js`, `pages/characters.js`）: `$Index` 互換を削除し、`#Index` に統一。
- UI（`pages/characters.js`）: 一覧・詳細の `#Index` 表示（チップ/ピル/テーブル値）を直リンク（`idx/idxKey`）としてリンク化。
- Test（`tests/enrich.dblink.jump.merge.test.js`）: `#Index` 検索（スカラー/ネスト）の回帰テストを追加。
- Data（作品別 typedef）: 作品ごとの index ルートキー（例: `Num` / `Card` / `BeastType` / `Drc` / `Unit` / `Generation` / `Model`）を、各 `data/Works_*/DataBases/db_type.json($DefType)` に `"$type":"#Index"` として明示。
- Data（Breaking）: 作品ごとの index 定義（表示名/ネスト構造）は `data/Works_*/DataBases/db_type.json.$IndexDef` に集約し、`data/db_meta.json(CreationWorks.*.$DefType_Index / $Def_Index)` から削除。

### Enum/List 表示名解決の堅牢化（一覧の GenderType 回帰対策）

- UI（`pages/characters.js`）: `resolveVarsDefLabelPack()` が `#FemaleNeutral` のような「#付きコード」を受け取っても辞書（`$EnumDef_*` / `#List_*`）から JP/EN 表示名を解決できるようにし、一覧で英語コード表示へ退避する回帰を緩和。
- UI（`pages/characters.js`）: デバッグON時に、一覧の GenderType が生コードに退避した場合のみ最小ログを出力し、辞書欠損/値形式の切り分けを容易化。
- UI（`pages/characters.js`）: 一覧の GenderType チップ表示では `$display.langMode` を適用せず、既定の JP/EN 併記を優先（意図しない `langMode:'en'` 混入で英語コードのみになる回帰の暫定回避）。
- UI（`pages/characters.js`）: `schemaType:'$EnumDef|$EnumDef_withAbout'` を `$EnumDef_withAbout` の文字列一致で誤って enum 名扱いしないよう修正し、EnumDef の辞書解決がスキップされて raw（英語コード）に退避する問題を修正。

### フェーズ2: DB 種別多様化への耐性（メタ欠損フォールバック）

- SW 共通（`lib/sw-common.js`, `pages/sw.js`）: 作品別 `db_meta.json` の欠損/取得失敗時に、DB取得/検索/エンリッチが 500 で落ちないようにし、`_Commons` 適用のみスキップして継続。
- SW 共通（`lib/sw-common.js`）: メタが欠損している場合の DB 列挙フォールバック候補に `PrimaryDealer` / `PrimaryMobs` / `UnprocessedSecondary` を追加。
- SW 共通（`lib/sw-common.js`）: `db_meta.json.Databases.#DB_*._Secondaries[]` の `sec_Category` / `sec_DesignedBy` / `sec_SeriesTitle` による `_Commons` 分岐適用を調整。
  - `sec_SeriesTitle` が未指定の定義では、`sec_Category` 等の指定がある場合はレコード側でも必須一致として扱い、誤適用を防止。
- Test（`tests/sw.dbmeta.tolerance.test.js`）: `readWorkMeta()` 失敗時の耐性に関する回帰テストを追加。
- Test（`tests/commons.secondaries.test.js`）: `sec_Category` による `_Secondaries` 分岐（primary未指定時の必須一致）の回帰テストを追加。

### 開発支援（テスト/ドキュメント）

- Test（`tests/docs.lin
