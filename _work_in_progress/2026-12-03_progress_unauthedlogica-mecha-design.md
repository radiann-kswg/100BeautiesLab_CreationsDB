# 2026-12-03 アンオースドロジカのメカデザインラフ生成に向けた DB 整備

## 目的

- 7274IS181:アリス（`#DB_PrimaryMobs`）のメカデザインラフを GeneratorsAI の GPT / Gemini パイプラインで生成できるようにする。次の目標は 7274IS182:ルッカ。
- そのために CreationsDB 側で、AI 利用の許諾・画像参照の読み方・DB の分け方・AI 生成物の表示を整える。

## 作業場所

- クラウドのクローン、ブランチ `claude/project-thread-ckn86d`（PR #98・draft）。
- User の本体ローカルのコミット 9be8d120（「DB進捗仮追加(アンオースドロジカ)」）を merge 6a9df834 で取り込み済み。User の PC は PR のマージ後に `git pull` するだけでよい。

## 変更点

| コミット | 種別 | 内容 |
| --- | --- | --- |
| fb8ff674 | データ | `#DB_PrimaryMobs.AI_Optout` を `false` に（`#DB_Primary` は `true` のまま） |
| dd457654 | フレームワーク | `_DBCrossLinkPath` の `_IsoPath` 配列と `_Work` だけの DB 指定を読む（client / SW / pkg の 3 か所） |
| 6a9df834 | merge | User のデータ追加 9be8d120 |
| 1354b1d2 | データ | 人間のキャラクターを `#DB_PrimaryHuman` へ分ける |
| e7effc4c | データ | 種族辞書 `ref_Race.json` に「ポータブルヒューマノイド」「汎用オートマトン」「カスタムオートマトン」を足す |
| 1d60d0be | データ | 種族辞書 2 件を User の回答に合わせて直す |
| 188b0996 | データ | 種族辞書 3 件に小型化・軽量化の形態（コアフォルダ形態 / コアモード形態）を足す |
| 540feb29 | データ | オートマトン 2 件の形態を「直径35cm程度のコアモード形態」で統一する |
| e537ac55 | フレームワーク | AI 生成物の指定（`isAIGeneration` / `Images_AIGeneration` / `VRMs_AIGeneration`）と「AI生成」表示 |
| 6f176c57 | データ | ナンバーテールズの typedef に `VRMs_AIGeneration` を宣言 |

### `#DB_PrimaryHuman` への分割

- 対象: 零零（`Model.Num: "0"`）・零百（`"00"`）・六花雙葉（`"Q"` / バッジ `Q12`）の 3 件。`db_Primary.json` から `db_PrimaryHuman.json` へ、レコードの文面を変えずに移した（`db_Primary.json` は 98 件に）。
- カタログ `#DB_PrimaryHuman`: `AI_Optout: true`、ラベル「一次創作(人間)」/「Primary (Human)」、`StoryEra` は `#DB_Primary` と同じ、`_Commons` は `isMobs: false` と `Progress: "notProceeded"` だけ（`RaceType` は各レコードが持つため置かない）。`DB_Summary` / `DB_Summary_EN` は空。
- 画像: 六花雙葉の漫画 `cmc_UAL_01-003.png` / `-006.png` を `Images/DB_Primary/comics/` から `Images/DB_PrimaryHuman/comics/` へ移した。`#DB_PrimaryMobs` の漫画 3 ページを指す `_DBCrossLinkPath`（`_Work: "PrimaryMobs"`）は同じ作品の DB 名なので、そのまま解決する。
- 他作品からの参照: 豹変系女子 `db_Primary.json`（零零・六花雙葉）と `db_SemiPrimary.json`（零百）、スターダストVSカレイドスコープ `db_PrimaryKaleidoscope.json`（六花雙葉）の `_DB` を `PrimaryHuman` へ。
- テスト: `tests/enrich.dblink.jump.merge.test.js`（零零のテストを PrimaryHuman へ、実データの `_Jump` 残り検査を Primary / PrimaryHuman の両方へ）、`tests/enrich.index-alias-dict.test.js`（`notModel` の辞書補完を PrimaryHuman のテストへ分けた）、`tests/data.shape.test.js`（`Belonging` の検査対象へ追加）。

### 種族辞書（`data/References/ref_Race.json`）への追加

- User の依頼（2026-12-03）で 3 件を末尾に足した。説明文は User の 7274 オートマトンの説明投稿と、既存の記述（`#Works_UnauthedLogica` の `Works_Summary_JP`、`#DB_PrimaryMobs` / `#DB_Primary` の `DB_Summary`、`ai_content_policy.json` の ※4'、`ref_Faction.json` の百花繚乱研究所、`dict_RaceType.json` の `basis`）だけから組んだ。英訳は早見表の対訳（ANOTHER-REGIONs / AttackerZeroids / HundredBeauties Laboratory / Logicheskiy Romantika Industry 等）に合わせた。
- 「ポータブルヒューマノイド」と「カスタムオートマトン」の両方に、互いが『異空岐路存在(アナザーレギオン)』（パラレル存在）の関係にあることを書いた（User 指定）。
- 2 つの形態・ピン I/O・ロジック番号・2m 級の武装化は、User の回答（2026-12-03）に従い汎用オートマトン全体の特徴として書いた。アンオースドロジカでの登場（7274 オートマトン、ロジケスキーロマンティカ産業による武装化）は 2 段落目に分けた。
- 「カスタムオートマトン＝汎用オートマトンの後継改良存在」の読みは User 確認済み。User の指示で「ヒューマノイド開発の法規制により、業務用代替として製造されている」を足した。
- User の依頼（2026-12-03 20:15）で、ポータブルヒューマノイドに「体高35〜60cm程度の小型化もしくは軽量化のための形態があり、「ナンバーテールズ」には基底部(コア)を保護するための緩衝材を応用した「コアフォルダ形態」が存在する」を足した。オートマトン 2 件には同じ趣旨をアンオースドロジカでの呼び名「コアモード形態」で足した（ゼロイドのコアモード形態は UAL `db_Primary` の InStory で確認）。緩衝材の記述はナンバーテールズに限った。User の指示（同日 20:19）で、オートマトン 2 件は「小型化もしくは軽量化のための形態として、直径35cm程度のコアモード形態が存在する。」に統一した（35〜60cm の幅はポータブルヒューマノイドだけ）。

### AI 生成物の指定（`isAIGeneration`）

- User の選択（2026-12-03）「フィールド＋ファイル単位」で実装した。フィールド定義の `isAIGeneration: true` はそのフィールドのファイルすべて、レコードの `Images_AIGeneration` / `VRMs_AIGeneration` はファイル単位（`Images_AIOptout` と同じ形）。指定の無いファイルは AI 生成物として扱わない。`AI_Optout` とは別の軸。
- 表示: ギャラリー（「さらに表示」分を含む）・ポスター・3D アバターに「AI生成」バッジ、拡大表示と代替テキストに「（AI生成）」。一覧のサムネイルと部位図は対象外。
- CSS は `.cache/sass/build.sh`（dart-sass 1.108.2 + autoprefixer）で生成し、Live Sass Compiler の出力と同じ形になることを HEAD の css / map で確かめてから使った。
- 既存のファイルには指定を入れていない（どれが AI 生成物かは User に確認する）。

## 検証

- `npm test`: 88 ファイル・1598 件すべて成功（e537ac55 時点）。
- `npm run agents:check`: 生成物は正典と一致。
- `npm run data:order:check`: 整列が必要なレコード 0 件。

## 未完了・User 判断待ち

- `#DB_PrimaryHuman` の `DB_Summary` / `DB_Summary_EN` の入力と、ラベル「一次創作(人間)」の確認（User）。
- 種族辞書 3 件の文面の最終確認（User。形態の説明は 188b0996・540feb29 で反映済み）。
- どの既存画像・VRM が AI 生成物か（User）。決まったらレコードへ `Images_AIGeneration` / `VRMs_AIGeneration` を入れる。
- `main` 環境での表示確認（任意）。
- マージ後: R2 / D1 の再同期、`addon-ai-tag` への取り込み、CreationsAI の再ビルド。
- CreationsAI の追従: `scripts/build-dataset.js` の `resolveDbCrossLinkPath` を `parseDbCrossLinkPath` へ寄せる、`IMAGE_FIELDS` に `conceptWip` と `comics` を足す、AI 生成物を参照画像から外す。
- GeneratorsAI: UnauthedLogica のレコードを読む変更を draft PR にし、dry-run を見せて承認後にアリスを生成する。
