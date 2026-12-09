# 2026-12-03 ナンバーテールズ「数秘についての語り」の Topic 自動投入

- 作業場所: `sub3`（`develop`。起点 `3e1ed14`）。ブランチ `claude/number-topic` のコミット `1421285` として PR #100 に出した（2026-12-03）。
- 依頼: User（2026-12-03）「`MotifTopic` の入力がまだだった。今の情報からわかる範囲でキャラクター DB に埋めて」。
  Cowork の NumberTales-GeneratorsAI プロジェクトから実施した。
- 関連タスク: 残タスク台帳の **T-25**（Issue #13 のモチーフ解説フィールド）。

## 目的

`NumerospecStats.MotifCommentaries`（数秘についての語り）は 2026-08-20 に器だけ作り、データは空のままだった。
番号から機械的に決まる `Topic`（辞書 `#List_MotifTopic` のコード）と `TopicValue` を先に入れ、
解説本文を User が書き足すだけの状態にする。

## User 確認済みの判断

1. **範囲**: CheatSheet-of_Numbers の分類から決まるものはすべて入れる（全員共通の 3 種も入れる）。
2. **反映先**: `sub3` の作業ツリーへ直接（`main` / `sub1` / `sub2` は別用途の予定）。
3. **ヘブライ数字の `TopicValue`**: ヘブライ数字の表記に、各文字の名前と字義を添える。字義は出典を決めて入れる。
4. 2026-08-20 の「レコードへの空の器の事前挿入は行わない」は、この依頼で上書きする。
5. 番号が数字だけでないレコードの意図（User が提示）: `3x11` はマスターナンバーとしての 33／`777.Jackpot` はスロットなどのジャックポットと「㐂」／`222A` は 2×111／`222B` は 2 が 3 つ／`216-cub` は 6³／`64-sxp` は 2⁶, 4³, 8²／`000` は有効数字 3 桁（千）／`0` は数字としての零／`00` は有効数字 2 桁（百）。
6. `000` / `00` は零を 3 桁・2 桁で書いた数としていわれを引く。成り立ちは「数字」（`PlainNumber`）に入れ、番号のいわれに通ずるものは `Meisu` にも足す。

## 変更点の要約

### データ（`data/Works_NumberTales/DataBases/`）

| DB | 対象レコード | 項目数 |
| --- | ---: | ---: |
| `db_Primary.json` | 102 | 431 |
| `db_SemiPrimary.json` | 14 | 63 |
| `db_PrimaryHuman.json` | 2 | 10 |
| **合計** | **118** | **504** |

- 対象は `NumerospecStats` を持つ全レコード。`db_Secondary.json` の 6 件は共同二次創作（DB 単位で AI オプトアウト）なので外した。
  `db_SelfSecondary` / `db_SemiPrimaryHuman` / `db_UnprocessedSecondary` は `NumerospecStats` を持たない。
- `Topic` の決め方: CheatSheet-of_Numbers（`bf412b0`、2026-12-01。`tools/generate_numbers.py` の `lore_flag_names()`）が
  その番号のページの『数秘・占術・文化のいわれ』に載せる種類を、`#List_MotifTopic` のコードへ 1:1 で置き換えた。
  並びは `#List_MotifTopic` の順（`Numerology` → `Angel` → `HebrewNumeral` → `Gematria` → `Kikkyo` → `Folklore` → `Gogen` → `Meisu` → `Goro` → `Fiction` → `PlainNumber`）。

| `Topic` | 件数 | 付く番号 | `TopicValue` |
| --- | ---: | --- | --- |
| `Numerology` | 118 | 全番号 | 数秘の還元値（11 / 22 / 33 で止める。0 は還元しないので `null`） |
| `Angel` | 118 | 全番号 | 番号 |
| `HebrewNumeral` | 115 | 1〜999 | ヘブライ数字の表記と各文字の名前・字義（例: `נ״ז（ヌン＝蛇/魚・ザイン＝武器）`） |
| `Gematria` | 9 | チートシートに著名な数価がある番号 | 番号 |
| `Kikkyo` | 18 | 項目がある番号 | 番号 |
| `Folklore` | 71 | 項目がある番号 | 番号 |
| `Gogen` | 9 | 項目がある番号 | 番号 |
| `Meisu` | 27 | 項目がある番号（＋ `777.Jackpot`） | 番号（`777.Jackpot` は `777（ジャックポット）`） |
| `Goro` | 7 | 項目がある番号 | 番号 |
| `Fiction` | 4 | 項目がある番号 | 番号 |
| `PlainNumber` | 8 | 番号が数字だけでないレコード（下記） | User が示した成り立ち |

- `LifePath` / `Soul` は番号だけでは決まらないので入れていない。
- 番号が数字だけでないレコード（User の意図に合わせた。2026-12-03 に一度 0 へまとめて入れたものを直した）:

| レコード | いわれを引く番号 | 足した・変えた項目 |
| --- | --- | --- |
| `3x11` | 33（マスターナンバー） | なし（数秘術の還元値 33 がそのまま当たる） |
| `777.Jackpot` | 777 | 番号のいわれ `777（ジャックポット）`・数字 `㐂`（ジャックポットは吉凶 777 にも元からある） |
| `222A` | 222 | 数字 `2×111` |
| `222B` | 222 | 数字 `2が3つ` |
| `216-cub` | 216 | 数字 `6³` |
| `64-sxp` | 64 | 数字 `2⁶, 4³, 8²`（2⁶ に通じる 64 ビットの番号のいわれは元からある） |
| `000`（Primary） | 0 | エンジェルナンバーを `000` と書く・数字 `000（千）` |
| `00`（PrimaryHuman） | 0 | エンジェルナンバーを `00` と書く・数字 `00（百）` |
| `0`（PrimaryHuman） | 0 | 数字 `0（零）` |
| `67-old` / `2-alt` / `10-alt` | 67 / 2 / 10 | なし |
- 本文（`value_JP` / `value_EN` / `about_JP` / `about_EN`）はすべて `null`。チートシートの本文は CC BY-SA 4.0 で
  本リポジトリ（CC BY-NC 4.0）と互換しないため転記していない（分類の有無と計算値だけを使った）。
- JSON は再シリアライズせず、各 `NumerospecStats` の末尾へテキストで差し込んだ（1 項目 1 行）。差し込み以外の値が変わっていないことを、読み直した JSON の比較で確かめた。

### ヘブライ文字の名前と字義

字義は en.wikipedia「[Phoenician alphabet](https://en.wikipedia.org/wiki/Phoenician_alphabet)」の文字表 Meaning 列（2026-12-03 参照）を和訳した。
別説が併記されている文字は「/」で並べ、「(?)」の印は外した。同じ文字が 2 回出る番号（例: 888 の `ת`）は 1 回だけ書く。
15 / 16 は神名を避ける慣習どおり `ט״ו` / `ט״ז`（チートシートの計算と同じ）。

| 文字 | 名前 | 字義 | 文字 | 名前 | 字義 |
| --- | --- | --- | --- | --- | --- |
| א | アレフ | 牛 | ל | ラメッド | 突き棒 |
| ב | ベート | 家 | מ | メム | 水 |
| ג | ギメル | 投げ棒/ラクダ | נ | ヌン | 蛇/魚 |
| ד | ダレット | 扉/魚 | ס | サメフ | 柱 |
| ה | ヘー | 窓 | ע | アイン | 目 |
| ו | ヴァヴ | 鉤 | פ | ペー | 口/隅 |
| ז | ザイン | 武器 | צ | ツァディ | パピルス/釣り針 |
| ח | ヘット | 中庭/壁 | ק | コフ | 猿/針 |
| ט | テット | 車輪 | ר | レーシュ | 頭 |
| י | ヨッド | 腕/手 | ש | シン | 歯/太陽 |
| כ | カフ | 掌 | ת | タヴ | 印 |

### ロールプレイプロンプト生成器のガード（`tools/roleplay/render.mjs` v1.2.0）

- 本文の無い項目を入れると、`roleplay:check` で 100 件のプロンプトに中身の無い「数秘についての語り」の見出しが足されることを確認した。
- `isBodylessDialogueItem()`（本文キーを持つが全部空の要素＝枠）と `isEmptyForBlock()`（配列は要素がすべて空か枠なら空）を追加し、
  `{{#each}}` は枠を反復せず、条件ブロックは枠しか無いリストを空とみなすようにした。本文キーを持たない object と `hideText` は従来どおり。
- キャラシート UI は本文の無い要素を元から出さない（`pages/characters.js` の `if (!cards.length) continue;`）ので変更なし。

## 影響範囲（編集したファイル）

- `data/Works_NumberTales/DataBases/db_Primary.json` / `db_SemiPrimary.json` / `db_PrimaryHuman.json`
- `tools/roleplay/render.mjs`
- `tests/roleplay-render.test.js`
- `docs/roleplay-prompt-generation.md`
- `CHANGELOG.md`
- `_work_in_progress/2026-07-25_remaining-task.md`（T-25 と索引）
- 本ログ

## 検証

同じ変更を `develop`（`3e1ed14`）の作業用クローン（Linux）に当てて実行した（`sub3` の `node_modules` は Windows 用のため触っていない）。

- `npx vitest run`: 88 ファイル・1564 件すべて通過（追加 5 件を含む。意図の反映後にも再実行）
- `npm run data:order:check`: 0/1467 件が要整列
- `node tools/build-roleplay-prompts.mjs --check`（全作品）: changed=0（ガードを入れる前は NumberTales の 100 件が changed）
- `npm run agents:check`: 生成物は正典と一致

## 実装完了と引き継ぎ

- **完了**。PR #100 は `ba27cc88` で `develop` と `addon-ai-tag` に反映済み。Topic 自動投入と空の本文枠を表示しないガードは検証済み。 [PR #100](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/pull/100)
- **継続**。解説本文・語彙の入力、キャラシートの目視・英訳、`TopicValue` のヘブライ数字の字義の英語表示、配布用プロンプトの確認は [残タスク T-25](./2026-07-25_remaining-task.md#t-25--モチーフ解説と接触反応db表示配布) へ。 [入力後のログ](./2026-12-04_progress_numbertales-angel-hebrew.md)
- **対応不要**。閉鎖した Bot 向け `LifePath` / `Soul` と接触反応の連携。 [Issue #13 の終了理由](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/13#issuecomment-6516802826)

## 参考リンク

- CheatSheet-of_Numbers: https://github.com/radiann-kswg/CheatSheet-of_Numbers （`tools/generate_numbers.py` / `tools/number_lore_v1.json`）
- Issue #13: https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/13
- Phoenician alphabet（字義の出典）: https://en.wikipedia.org/wiki/Phoenician_alphabet
