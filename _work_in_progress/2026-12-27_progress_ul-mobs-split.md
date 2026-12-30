# アンオースドロジカ：DB_PrimaryMobs の3分割（分割は公開済み・改名は未コミット）

2026-12-27 に User が提案。`DB_PrimaryMobs`（48 件・8,832 行）を次の3つに分けた。

## 分割の状態（2026-12-27）

- 分割は `73d92937` で反映し、2026-12-28 に公開ページと実 API で確認した。
- 確認：48 件の値と順番が分割前と一致、399 ファイルの中身が分割前と一致、`npm test` 全 1,831 件合格、手元のページで 3 つの DB・漫画・VRM・動画・古いリンクを表示。
- `CHANGELOG.md` と `docs/api-sw-spec.md` への追記は、R2 の2回目（`b7d3e656`）のコミット後に入れた（2026-12-28）。
- **残り**：「別リポジトリ（develop に反映した後）」の作業。

## 追記：`DB_Mobs*` への改名（2026-12-28、User の依頼）

- `DB_PrimaryMobs7274`／`72TS`／`755` を `DB_Mobs7274`／`72TS`／`755` に改名した。以下の本文は分割時点の名前のまま残す。
- 古い直リンクは、分割前の `PrimaryMobs` と分割後の `PrimaryMobs7274` などの両方を読み替える。
- 下流（`addon-ai-tag`・CreationsAI・UnauthedLogica-GeneratorsAI・CharacterVRMs など）のパスは、最初から新しい名前に合わせる。

## 振り分け

`Logic.LogicSeries` で決まる。判断に迷うレコードは無い。

| 新しい DB | `LogicSeries` | 件数 | 画像・VRM・動画 |
| --- | --- | ---: | ---: |
| `DB_PrimaryMobs7274` | `74x` | 22 | 337 ファイル |
| `DB_PrimaryMobs72TS` | `40`（20 件）・`45`（1 件） | 21 | 0 |
| `DB_PrimaryMobs755` | `K155` | 5 | 62 ファイル |

- 755 の 5 件は `LogicAlt` に 7400 シリーズの互換番号（23・50・53・60・141）を持つが、本来の型番がキリルなので 755 に入れる。
- `K555`・`KM55` は辞書にだけあり、レコードは無い。今後足すときは 755 に入れる想定。
- 2つ以上の DB から参照される画像は無い（`attr_emblemUAL-LTI` と漫画3枚は 7274 だけが使う）。複製は要らない。

## 変更する場所

**このリポジトリ（必須）**

- `DataBases/db_PrimaryMobs.json`：3ファイルに分ける。レコードの中身と並び順は変えない。約 2,680 行が新しいファイルへ移る。
- `DataBases/db_meta.json`：`#DB_PrimaryMobs` を3つにする。`AI_Optout: null`・`StoryEra` と、所属以外の `_Commons` は今の値を引き継ぐ。所属は下の「所属の初期値」のとおり。
- `DataBases/db_type.json`：`$IndexDef_PrimaryMobs` を3つにする（中身は同じ）。
- `DataBases/db_PrimaryHuman.json`：漫画の `_DBCrossLinkPath` 1 か所を `PrimaryMobs7274` に直す。
- `Images`・`VRMs`・`MP4s` の `DB_PrimaryMobs/` 以下 399 ファイルを、新しい DB 名のフォルダへ移す（中身は変えない）。レコード内のパスは DB フォルダからの相対なので、書き換えない。
- 実データを読むテスト4本：`enrich.index-alias-dict`・`graph.badge`・`pages.characters.ui-output`・`pages.characters.url-params`。
- 文書の例（`docs/` の5ファイル）と `CHANGELOG.md`。

**変更しなくてよい**

- 表示・API・D1 のコード。DB の一覧は `db_meta.json` から読む。`PrimaryMobs` の直書きは、メタが無いときの予備の一覧・表示名とコメントだけ。
- D1 のテーブル定義。反映時に入れ直される。R2 のルートも作品単位なので同じ。

**別リポジトリ（develop に反映した後）**

- `addon-ai-tag`：マージする（User 担当）。専用テスト `cloudflare-ai-composite-index` に `PrimaryMobs` の名前があるので確かめる。
- CreationsAI：データは生成物なので再ビルドで変わる。スクリプトに DB 名の直書きは見つからなかった。
- UnauthedLogica-GeneratorsAI：`AGENTS.md` と `docs/` 5 ファイルのパス。
- CharacterVRMs：`WIP09`・`WIP10` の `verify_delivery.py` が JSON のパスを直書きしている。手順書のパスも直す。
- GeneratorsAI・ShapeChangerAI：説明文とテストの見本だけ。動作には影響しない見込み。
- JsonCharacterDB-Framework：説明文と予備の一覧だけ。変更不要。

## URL への影響

- 短縮リンク（`?b=UAL-…`）は、全 DB を順に探すので使える見込み。
- 今の直リンク（`?c=UnauthedLogica/PrimaryMobs/…`）は、DB が見つからないと作品の先頭の DB を開く。7274 を先頭に置けば 7400 系は開ける見込みだが、72TS・755 は開けない。古い `PrimaryMobs` のリンクで 3 つの DB を探す処理を小さく足し、テストで守る。
- API の `/api/v1/UnauthedLogica/PrimaryMobs/…` と、画像・VRM・動画の直接の URL は変わる。転送は付けない。

## 順番

1. 別スレッドの「VRM・動画を R2 へ移す」の 1 回目を User がコミット・push し、公開ページで確かめる。`CHANGELOG.md`・`docs/api-sw-spec.md` を両方が触るのと、VRM・動画 110 ファイルを動かすため。
2. 分割を 1 回の変更として入れる。`npm test` と、手元のページで 3 つの DB・漫画・VRM・動画・古いリンクを確かめる。分割の前後で 48 件の中身が同じことも照合する。
3. User がコミット・push する。R2 へは新しいパスで 110 ファイルが送り直され、古いパスは公開後に消える（同期スクリプトの既存の動き）。
4. `addon-ai-tag` へのマージ、CreationsAI の再ビルド、別リポジトリのパス修正。

## 変更量

JSON の行の移動が約 2,680 行（差分では追加と削除で約 5,400 行）、手で書く変更は 200 行ほどの見込み。

## User に決めてもらうこと

- [x] この計画で進めてよいか → 2026-12-27 承認。R2 の 1 回目で公開ページが問題なく表示され次第、始める
- [ ] 3つの DB の表示名と説明文。説明文は創作内容なので、72TS と 755 の分は User が書く。表示名の候補：
  - `一次創作(モブ種族・7274)` / `Primary(Mobs 7274)`
  - `一次創作(モブ種族・72TS)` / `Primary(Mobs 72TS)`
  - `一次創作(モブ種族・755)` / `Primary(Mobs 755)`
- [ ] 755 の 5 機の個別配色から、共通配色と同じ 9 行を外すか（下の「共通配色」）

## 共通配色を DB ごとに置く（2026-12-27 に User が追加で依頼）

- 今は `VarsDef/enum_CommonColor.json` の 1 つを作品全体で読む。15 色はすべて 7274（`74x`）用。
- 置き方：`$IndexDef_<DB名>` と同じ形で、`General.$VarsDef` に `$EnumDef_CommonColor_<DB名>` を宣言し、ファイルを DB ごとに分ける。`tools/extract-palette.mjs` の `readCommonColors()` は DB 名の付いた宣言を先に読み、無ければ従来の宣言を読む。他の作品は変わらない。
- 7274：今の 15 色をそのまま移す。
- 755：5 機すべてが同じ 9 行（通常姿 5・武装姿 4）を個別配色に持つので、その値から作る。色名は今の「主色」「副色」などに姿とシリーズ名を付けるだけにし、新しい名前は作らない。
- 72TS：配色のデータがまだ無いので置かない。色が決まったら足す。
- 人形兵ゼロイドと人間の DB は、7274 の 15 色が個別配色の候補から外れる今の副作用が無くなる。
- 755 の個別配色から 9 行を外すと、残るのは LR1・LR3・ID1 の固有の 1 色だけになり、LE2・LD1 は空になる。返事があるまで個別配色は残す。

## 所属の初期値（2026-12-27 に User が追加で依頼）

`_Commons.Belonging` を DB ごとに置く。名前は `dict_Faction.json` の登録名にそろえる（3 つとも登録済み）。

| DB | `Faction` |
| --- | --- |
| `DB_PrimaryMobs7274` | `ラストラステクニカ・インストゥルメント`（辞書の登録名も「-」から「・」へ改めた） |
| `DB_PrimaryMobs72TS` | `照梅テクノロジー` |
| `DB_PrimaryMobs755` | `ロジケスキーロマンティカ産業` |

72TS の 21 件と 755 の 5 件は、レコードにも同じ所属が書いてある。値は初期値と一致するので、分割では消さずに残す。
