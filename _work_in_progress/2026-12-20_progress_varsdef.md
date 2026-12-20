# 2026-12-20　メタのフィールド別定義と辞書リンクの検証

## 目的と範囲

本体ローカルの `develop`、着手時点 `8af8a5cc`。各フィールドの定義を単独で編集できるようにし、参照解決に伴う取得と画面描画の負担を抑える。

- `data/db_meta.json`、7作品の `DataBases/db_meta.json`、`data/References/db_meta.json`、`data/Localization/db_meta.json` の各 `General.$VarsDef` を索引化。元の52定義に、作業中に作者が同じ箇所へ移した NumberTales と FLInvestigator78 の `$Def_Relations` を加えた。全体24、作品26、資料2、翻訳2の計54ファイル。各ルートの `VarsDef/` に `def_` 23本、`enum_` 24本、`dict_` 7本を配置。全 `db_type.json` は変更なし。
- `lib/sw-common.js` と `pages/sw.js` は必要なときだけ辞書を展開し、同じリクエスト内では取得中の処理と合成済みメタを共有する。行辞書を並行取得して宣言順に連結。共通レイヤーを別々に解決する SW 経路を追加。TTL と既存キャッシュ名は維持した。
- `pages/characters.js`、`pages/characters.html`、`pages/characters.sass` と生成物、`lib/basic-renders/type-common.js` の旧形式の説明を更新。Live Sass Compiler 6.1.5 同梱のコンパイラと Autoprefixer で CSS とマップを生成。CSS の差分は番号チップの色1行。
- `pkg/nodejs/`、`pkg/python/`、`pkg/csharp/`、`pkg/cloudflare/scripts/migrate.mjs`、`tools/extract-palette.mjs`、`tools/patch-appearance-*.mjs`、関連テストと各 README、`docs/`、`AGENTS.md` と生成物、`CHANGELOG.md` を更新。

## データ・参照の照合

- 2作品の関係定義の格納位置を合わせて、展開後の10メタを着手時点と比較。値、キー順、配列順が一致。辞書の参照漏れ・重複なし。差分校正は JP 365項目・EN 487項目に文言変更なし、fix 0 / suggest 0。[校正台帳](./2026-10-07_localize-proofread-ledger.md)
- 開発サーバーのメタ10本と参照先54本はローカルファイルと一致。ブラウザの SW 応答でも54定義を照合。3作品70件の関係ラベルを日英で確認。Node.js・Python・C#（System.Text.Json と Newtonsoft.Json）で共通翻訳レイヤーを除く取得対象52件が一致。非公開を含めた検査で作品数11、NumberTales の DB 数7、Primary の103件が一致。
- SW の `/pages/v1`・`/api/v1`・`/svc/v1` 各経路とブラウザの直接取得、共通資料・翻訳の同名カテゴリの分離、取得失敗、危険なパス、型の違い、インライン互換を確認。R2 の `--dry-run --r2-only` は270ファイル、メタ10本を展開。実投入はしていない。

- `npm.cmd test -- --maxWorkers=4 --silent --reporter=dot` は97ファイル・1,778件成功。先行実行では `sync-roleplay-consumers` の浅いクローン検査1件が5秒でタイムアウトしたため、タイムアウト値を変えずに並列数を下げた。`agents:check`、`roleplay:check`、`data:order:check`、`git diff --check` も成功。台詞例の件数の注意表示は残るが、生成結果に差分なし。

## 取得と描画の計測

分割直後と最適化後を、実データを使うローカルの SW テストで比較。取得数には HEAD を含む。`/works` は46回から1回、`/bootstrap?includeRecords=1&enrich=0` は245回から164回、同 API の辞書展開は64回から1回。時刻と関係定義の移動箇所をそろえ、6通りの応答が一致。1リクエストあたり20msの模擬遅延で `/meta` が659msから97msになった。実回線の速度とは異なる。

開発サーバー（ポート5500）とヘッドレス Edge で計測。キャラシートは初期化完了、相関図はキャンバスの準備完了まで。相関図はキャラシートと同じブラウザコンテキストで続けて開いた。

| 画面 | 初回 | 再訪3回の中央値 | 再訪時の VarsDef 取得 |
| --- | ---: | ---: | ---: |
| NumberTales / Primary | 725.9 ms | 351.5 ms | 0本 |
| 相関図 NTS | 786 ms | 497 ms | 0本 |

初回はファイル分割によってリクエスト数が増える。キャラシートの初回にデータ JSON を81回取得し、うち34本がフィールド別定義。分割前の別のローカルサーバーでは48回だった。再訪は両画面とも3回すべて1秒未満。

## 画面の負荷試験と修正

検査用画面は `.cache/varsdef-ui.html` にのみ配置。ローカルサーバーで `/.cache/varsdef-ui.html?data=worst` を開いて切り替える。公開用ファイルには検査データを含めない。通常103件、実データから長い名前・所属を選び画像や翻訳が欠けた例を混ぜた14件、空、単独、1,000件、番号重複、関係辞書欠損の状態を切り替えた。

| 対象 | データの出所と条件 | 確認方法 |
| --- | --- | --- |
| 名前・副題・画像 | Name、FormalName、Images。名称の文字数上限の指定なし | 片言語欠損、代替名、画像なし |
| 番号・チップ・グループ | Index、GenderType、Class、RaceType、Progress。件数上限の指定なし | 長い所属、重複、折り返し、件数 |
| 詳細とリンク | 関係ラベル・残存レア度。辞書は欠損し得る | 作品別解決、列挙値へのフォールバック |
| 検索・一覧・詳細の操作 | 公開データと画面内の複製に限定 | 検索、言語切替、Enter、タッチ、空状態、再読込 |

| Before | After | Why |
| --- | --- | --- |
| 残存レア度14件中4件で共通名を表示 | 14件すべて作品辞書の日英表示に一致 | `pages/characters.js` の `resolveEnumLinkLabelPack` で親フィールドのリンクを解決 |
| 番号の文字と背景のコントラスト比1.49 | 12.88 | `pages/characters.sass` の `.chip.accent` の文字色を `var(--bg)` に変更 |
| 1,000件で4,926ms、番号重複時5,419ms | 同条件で1,136ms、1,109ms | `getIndexIdentifierFromRecord` の単一キーで結果が変わらない全件走査を省略。複合キーの判定は維持 |

320px・1280px・2560px、700pxで文字200%、360pxのタッチエミュレーションを検査。横はみ出し、未展開のファイル名、オブジェクトの文字列化、画像の読み込みエラー、未捕捉例外は検出されなかった。実機でのタッチ操作と本番配信は未検証。

## 残作業と参照先

本件のローカル検証は完了。公開・下流同期は今回の対象外。生の JSON を読む外部利用者は参照を展開し、2作品の関係定義の移動先を参照する必要がある。[配置規則](../docs/schema-meta-processing.md#34-varsdef)／[API・SW](../docs/api-sw-spec.md)／[クライアント](../docs/pkg-client-libraries.md)／[変更履歴](../CHANGELOG.md)
