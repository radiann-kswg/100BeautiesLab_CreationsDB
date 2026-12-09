# 進捗ログ: `multi-localized` — 命名の由来言語（Origin）と恒常ローカライズ校正 (2026-10-07)

- 環境: `main`（本体ローカル）/ ブランチ `multi-localized`（`develop` から分岐。`f12c1878` の `localize-proofread` Skill 追加の直後）
- 実行者: Claude Code（扇一春）

## 目的

1. `localize-proofread` が「言語サフィックスの新設はスコープ外」として先送りしていた**言語の拡張**を、このブランチで実装する。
2. 初回の校正候補（辞書全件 + References 本文パイロット）を生成し、採否を User に委ねる。
3. 以後 **DB・創作構想の更新とセットで校正を回す**ための運用（台帳・トリガー・対象の絞り方）を型にする。

## 方針の決定（User 確認済み）

- **言語拡張は `_DE` 等のサフィックス汎用化ではなく、辞書行・資料行に「由来言語の器」を足す**。
  調査（サブエージェント）で `_JP`/`_EN` の 2 言語前提が `lib/` `pages/` `tools/` `pkg/` `tests/` に広く固定されており（`/_(JP|EN)$/` のコピーが 8 箇所超、`{jp, en}` ラベルパック、UI トグル 2 値）、全層汎用化は 1,000 行級で、かつ第三言語で表示するコンテンツも無いため見送り。
- 由来言語の初期登録: **de / zh / la / fr**（実データで確認できた由来 + User 指定）。
- 初回範囲: 辞書 `trans_*.json` 全 295 行（レーン B/C）+ `References/ref_Region8.json` / `ref_Faction.json`（レーン A/D）。DeepL eval（25 件）も前段で実行。

## 変更点

### スキーマ（データは書き換えていない。宣言のみ）

- `data/db_meta.json` `General.$VarsDef`
  - `#List_OriginLang`（de / zh / la / fr。`#List_hideText` と同じ在来の list 辞書）
  - `$Def_TermOrigin`（`OriginLang`: `#ListIndex` + `$dict: "OriginLang"` / `OriginTerm` / `OriginReading_JP` / `OriginNote_JP` / `OriginNote_EN`。`$display.wrapper: "termOriginSummary"`, `arrayLayout: multiline`）
- `data/Localization/db_type.json` / `data/References/db_type.json`: `Origin`（`$Def_TermOrigin[]|#Null`, `$display.section: basic`）を追加。Localization は `$DetailLayout.basicFields` にも列挙。
- 既存レコードに `Origin` はまだ無い。記入候補はレポート §2（値は User 監修）。

### フレームワーク

- `lib/basic-renders/termOrigin.js`（新規）: `termOriginSummary` wrapper。`由来言語：原綴り（読み） — 補足` の 1 行整形。`def-object-common.js` の辞書解決・配列連結を使う（`OriginTerm` が言語非依存のため `formatDefObject` には委譲しない）。
- `pages/characters.js` / `pages/sw.js`: 上記を import / importScripts。
- `tests/pages.characters.ui-output.test.js`: References レイヤーで `Origin` が基本情報の 1 行「ドイツ語 / German：Zehn（ツェーン）」として出ることを確認するテストを 1 件追加。

### 運用

- `.agents/skills/localize-proofread/SKILL.md`: レーン C が `Origin` を読む／記入候補を出す。「恒常運用」節（トリガー・差分対象・台帳）を追加。`npm run agents:build` でミラー更新。
- `_work_in_progress/2026-10-07_localize-proofread-ledger.md`（新規・Git 管理）: fix / suggest の判断台帳。
- `AGENTS.md`: 「命名の由来言語（`Origin`）と恒常校正」の運用ルールを 1 項目追加。
- docs: `docs/localization-en-rules.md` §9、`docs/schema-meta-processing.md` §4.5、`docs/wrapper-summary-registry.md`。
- `CHANGELOG.md` に背景・影響範囲を記載。

## 校正結果（初回）

- レポート: `.cache/localize/proofread-report.md`（Git 管轄外）。fix 15 / suggest 32 / note 41。
- 判断待ちは台帳へ転記済み。主な fix: ref_Faction の辞書違反（Diversified/Assignable Society）、誤訳（"for world destruction"）、訳抜け（冷戦的対立関係・近年・こと運命線探偵）、コード揺れ（WCP.IV / WDE.VII）、引用符破損。
- レーン C（由来言語）: R-デイトル（fr *raison d'être*）、山月病（zh *Shānyuè* vs Shanyu）、ゼン→Bene（la）、ルネ→Lune（fr）など。`Origin` の記入候補 22 行をレポート §2 に列挙。

## 検証

- `vitest run tests/pages.characters.ui-output.test.js -t "Origin entries"`: pass
- `npm run agents:build` → `npm run agents:check`: 生成物は正典と一致（2 件更新・ズレ 0）
- `npm run data:order:check`: 0/1449 レコードを整列（宣言追加のみで既存レコードのキー順に影響なし）
- `npm test`: 76 ファイル / 1392 件 pass（新規テスト 1 件を含む）
- ブラウザ実地確認: 未実施（`Origin` を持つ実レコードがまだ無いため。初回記入後に `pages/characters.html` で References / Localization の詳細を目視する）

## 未完了タスク

- [x] 現行データに残った英語校正11件を反映。採否は[判断台帳](./2026-10-07_localize-proofread-ledger.md)を参照。
- [x] `Origin` の初回記入。8名称・9レコードに反映（龍天国は辞書と資料）。
- [x] `#List_OriginLang` に `en`・`it`・`ru` を追加。
- [x] 初回分を PR #126 で `develop` に取り込み。後続作業は 2026-12-09 追記を参照。

## 参考

- 前段コミット: `f12c1878` AGENTSスキル拡張(ローカライズ周り)
- 調査メモ: `_JP`/`_EN` のハードコード箇所一覧はサブエージェントの報告（セッション内）。中心は `lib/data-common.js` `TypeDefUtils.parseLangSuffix()` / `expandLangAliasCandidates()` / `detectBilingualWrapper()`。全層汎用化を再検討する場合はここから。

## 2026-12-09 追記 — sub3 での初回反映

- 作業場所は `sub3` の `multi-localized`。開始時の HEAD は `78d6f9a6`、共通機能は `3fc74a4a`、データ反映は `3e871068`。PR #126 の指摘に合わせて履歴を分割し、`asset-version` を `2026.12.09.1` に更新した。対象は共通 Localization、共通・NumberTales の References、由来言語辞書、関連ドキュメントと校正台帳。
- 初回登録はシンフォニー.X／XVI、R-デイトル／レゾンデイトルカンパニー、アローナ港、龍天国、キャレ型／キュビクザール型ハイナンバーズ。 `OriginTerm` には原綴りを保持する。アリス・ルッカのキリル文字は作者が確認した銘板表記として扱う。
- 英語校正は `ref_Region8.json` と `ref_Faction.json` に残っていた `fix` 11件を反映。既に修正済みの項目と保留中の `suggest` は[判断台帳](./2026-10-07_localize-proofread-ledger.md)で追える。
- 獣爾騎兵クラス名の `Shau'er Rider` は別作業として `main` で修正し、`origin/develop` の `3b9807c1` に入った。 `Shòu-ěr` は旧誤記として由来候補から除外した。

### 登録を持ち越した他言語校正

| 対象 | 確認できた根拠と残判断 |
| --- | --- |
| 黒薔薇国の陣営・クラス | XI の `Elf`（エルフ）、XII の `Zwölf`（ツヴェルフ）、XV の `Fünfzehn`（フュンズィン）。XIII・XIV は設計ノートに作中読み。ベヴストザイン課の `Bewußtsein`、エニグマ課の `Enigma`、シンフォニア課の `Symphonia` はクラス名の確認候補。黒薔薇国の `SchwarzeRoseland` とミル・ニュクスフ `Lamill.NuXV` は、複合名のどの部分に由来を付けるか要確認。 [陣営辞書](../data/Dictionaries/dict_Faction.json#L195)、[クラス辞書](../data/Dictionaries/Class/dict_SymphonyX.json)、[設計ノート](../data/References/_DesignNotes/schwarzeRoseland.md#L33)、[人名辞書](../data/Localization/trans_PersonName.json#L80) |
| 神皇国の陣営・クラス | ガスコニール重工 `Gascogneal` ← `Gascogne`（フランスの地名・建造計画艦）。アーヴァントガーデン学芸学会の `ArvantGarden` は `avant-garde` の字崩し。アヴァンギャルド広告部も `avant-garde` 由来。キャレ型開発部に `Carré` の使用例あり。神皇国 `SaintPapis` の命名素材は要確認。 [陣営辞書](../data/Dictionaries/dict_Faction.json#L249)、[クラス辞書](../data/Dictionaries/Class/dict_RaisondetreCompany.json#L9) |
| 南英州諸国の名称 | `South Internations` と `Internazioni del Sud` は設定上の対訳。アローナ工業 `Athrɶna Industries` とアローナ港は綴りを共有する。工業名自体にも港と同じ由来を付けるか、作品上の資料で確認する。ギリシャ語の原綴りが確定したときは `el` 追加を検討。 [設計ノート](../data/References/_DesignNotes/internazioniDelSud.md#L4)、[陣営辞書](../data/Dictionaries/dict_Faction.json#L269) |
| 紅雪連邦の原綴り | 漫画 01-001・002 の銘板に社名 `ЛогическийРомантика Промышленность` とロゴ `LogicheskiyRomantika Industry`。陣営辞書の英語表記 `Logicheskiy Romantika Industry` は意図的なラテン文字表記。アリスの `Ариф`・ルッカの `Лука` は銘板上の表記。ニッキーは型式 `7ИУ55ИД1` を確認し、個体名のキリル文字は未確認。『ミハイル』は辞書 `Mikhail` の原綴り確認待ち。 [漫画](../data/Works_UnauthedLogica/Images/DB_PrimaryMobs/comics/cmc_UAL_01-002.png)、[機体DB](../data/Works_UnauthedLogica/DataBases/db_PrimaryMobs.json#L295)、[陣営辞書](../data/Dictionaries/dict_Faction.json#L353) |
| 雄志結国・英皇国の英語由来 | `United.Heroic.Nation`、`Internic.Kingdom`、`Teapot-Berry Computing`、`IK.Royal Society`、`Stardusts Foundation`、`Stardusts Technology`、`WhiteHexagram`、`Kaleidoscope Cult`、`LustrousTechnica Instrument`。命名材料として採用した要素を確認してから個別に登録する。 [資料](../data/References/ref_Region8.json)、[陣営辞書](../data/Dictionaries/dict_Faction.json) |
| ピンインの用語・クラス | 界座は陣営辞書に `JièZuò`。東龍卦は NumberTales のクラス辞書に `Dōng-lóng-guà`、設計ノートに中国語圏のいわれ。山月病の `Shānyuè` は作者確認を経て用語辞書へ登録済み。 [陣営辞書](../data/Dictionaries/dict_Faction.json#L153)、[東龍卦](../data/Works_NumberTales/Dictionaries/dict_Class.json#L314)、[山月病の辞書行](../data/Works_ShauErRiders/Localization/trans_Phenomenon.json#L3) |
| 運命線探偵78の命名 | トランプのコートカードの人物描写が着想元。 `DB_Primary` のアルカナ16枚と `DB_MinorsDealer` の名前入り13件を照合。 `Ogier.Cavalier` と `Daus.Le.Danois`、`La-Hire.Cavalier` と `Anger'lina.Rage.Gascony`、`Athena` と `Minerva.Parthenon` が主な対応。 `Lancelot.Cavalier` と `Macnimue.von.Sea` の湖の乙女への連想は作者未確認。 `DB_UnprocessedDealer` の愛嬌 黒／白の `Noirs`／`Blancs` はフランス語由来と作者確認済み。 `Blanche.Burn`、`Cinqlair`／`Squad.Blans`、`Catrec.Unbattle` は由来候補。 [名前メモ](../data/Works_FLInvestigator78/minors.md)、[アルカナ](../data/Works_FLInvestigator78/DataBases/db_Primary.json#L546)、[ディーラー](../data/Works_FLInvestigator78/DataBases/db_MinorsDealer.json#L94) |

陣営・クラス・キャラDBへ直接登録する場合は、その行のスキーマと表示先を決める。 `Origin` に記入する値は、作中の表記・説明訳・命名時の原綴りを照合して採否を決める。

### ポリポテンザーレンとマルチアドレセンスの原文調査

- **ポリポテンザーレン**は現行のクラス辞書で `Polypotenzhalen`（追加コミット `b030645e`）。構想メモの「多冪数」の条件は、各素因数が少なくとも2乗で割り切れること。ドイツ語文献では `potente Zahlen` と `quadratvolle Zahlen` の用例を確認した。いずれが実際の命名素材だったかは、Git 履歴と構想メモから確定できなかった。 [クラス辞書](../data/Works_NumberTales/Dictionaries/dict_Class.json#L210)、[Ribenboim の目次 §9.1](https://www.morawa.at/annot/564C42696D677C7C393738333534303837393537327C7C504446.pdf?sq=3#page=8)、[Blomer の定義](https://home.mathematik.uni-freiburg.de/zahlentheorie/docs/bericht.pdf#page=9)
- **マルチアドレセンス**は現行のクラス辞書で `Multi-Adolescence`（追加コミット `d76bbc9a`）。構想メモでは11〜19の2数の積で、100の倍数を除く。 `produit de deux entiers compris entre 11 et 19, hors multiples de 100` はこの定義をフランス語にした説明訳。命名時に使った語句は Git 履歴に明記されていない。フランス語の `adolescence` は辞書で確認した。 [クラス辞書](../data/Works_NumberTales/Dictionaries/dict_Class.json#L190)、[構想メモ](../data/Works_NumberTales/highNumbers%2Clot.md#L15)、[Académie française](https://www.dictionnaire-academie.fr/article/A9A0573)

### 獣爾騎兵 — 出身別の英名確認

`DB_Primary` 全15件を `FromArea.Area` で確認し、指定4地域（九蓮国・四蓮島・雄志結国・英皇国）に該当する9件を除いた。6件のうち以下の5件にピンイン表記があり、正式名と活動名を分けて控えた。作品別の人名対訳辞書も照合した。

| キャラ | 出身 | ピンインを含む現行の英名 |
| --- | --- | --- |
| 子刻ハッカ | 龍天国（戸籍上） | 正式名 `Yì.Ěr jī` |
| 寅刻コーガ | 龍天国 | 正式名 `Yáo.Kuí` |
| 辰刻リウロン | 暁美諸国 | 正式名 `Liú.YuánHuà`、活動名 `Liú-lóng Dragotimes` |
| 巳刻カミツ | 龍天国 | 正式名 `huā.HuāLín` |
| 寅刻ネゝコ | 龍天国 | 正式名 `Yáo.LiànHuá` |

残る1件の南里ハッケンは、出身キーが `九連国`、英名が `Hachken Southmidog`／`Hidenaga Tokugawa`。地域辞書の `九蓮国` との表記差は校正候補として持ち越す。ピンインの大小文字・空白や、同作品本文の `LóngZhōu's.Republic` と共通辞書の `LóngTiān's.Republic` の差も、作者確認の対象。 [作品DB](../data/Works_ShauErRiders/DataBases/db_Primary.json)、[人名対訳](../data/Works_ShauErRiders/Localization/trans_PersonName.json)、[地域辞書](../data/Dictionaries/dict_Area.json)

### 反映後の検証

- `npm test -- --configLoader runner --no-cache` は94ファイル・1,721件が成功。 `agents:check` と `data:order:check` も成功。
- Edge でシンフォニー.X、アローナ港、キャレ型・キュビクザール型を日英両方で表示し、由来言語のラベル・原綴り・改行を確認した。Localization の2行は、実データをブラウザーの詳細レンダラーに渡して日英両方を確認した。

### PR #126 マージ後の追加対応

- PR #126 は `3a81241a` で `develop` に取り込み済み。追加対応の作業場所は `sub3` の `multi-localized`。確定した校正は[判断台帳](./2026-10-07_localize-proofread-ledger.md)で追う。
- 陣営・クラスの辞書行に `Origin` を、キャラの活動名・正式名には名前ごとの由来欄を追加する。由来欄には命名素材の語を保存し、詳細画面で対応する名前のそばに原綴りを添える。機械翻訳時の補足として使い、翻訳に揺れが出た場合は用語集との連携も検討する。
- 登録済みのキリル文字・ギリシャ文字表記は `_RU` / `_EL` の言語別フィールドで持つ。日英併記を含め、英名やラテン文字ベースの名前・型式が表示される箇所に添える。アリスの `Ариф`、ルッカの `Лука`、陣営辞書の `ЛогическийРомантика Промышленность` は作者が銘板表記を確認済み。ニッキーは既存の和英モデル名の2行目から `7ИУ55ИД1` を採録し、画面での表示を一度にする。個体名のキリル文字は未確認。
- 由来の初回登録は、ガスコニール重工 `Gascogne`、アーヴァントガーデン学芸学会とアヴァンギャルド広告部 `avant-garde`、辰刻リウロンの活動名 `Liú-lóng`、上表の獣爾騎兵5人の正式名。正式名は既存のピリオドを境に別々の `FormalNameOrigin` 要素へ入れ、`Ěr jī` の空白や `huā` の小文字を含めて原表記を採る。
- 概要などの長文では陣営の略称を使う。『ナンバーテールズ』の作品概要では `100 Beauties Lab.` を採用。夜月機関は長文33箇所と英訳ルールの略称を `Yadzuki Org.` に統一し、辞書・資料見出しでは正式名 `Yadzuki Organization` を使う。
- 獣爾騎兵の `db_Primary.json` に記載された能力名15組を照合し、未登録の8組を `Localization/trans_Ability.json` に追加した。子機分身・会心一中・跳躍・軟体/着地の英名をハイフン入りに統一し、15組が日英ともキャラDBと一致することを確認した。
- 山月病の命名元 `Shānyuè` を用語辞書の `Origin` に登録し、シンフォニー.X／XVI の資料英名を陣営辞書の `Symphony.X(Zehn)`／`Symphony.XVI(Sechzehn)` にそろえた。

#### 由来欄と現地文字表記の実装

- `sub3` の `multi-localized`（作業開始時 `aaef3f7b`）。`data/db_type.json` と `data/db_meta.json` で補助フィールドを宣言し、詳細画面と既存の辞書レンダラーから表示する。`Name`、`FormalName`、`ModelName` に加えて `ModelNumber_RU` / `ModelNumber_EL` に対応。型番とモデル名は和英共通で、他は画面に実際に表示された英名・ラテン文字に添える。詳細画面のアセットバージョンは `2026.12.09.2`。
- フランス語由来を [陣営辞書](../data/Dictionaries/dict_Faction.json) と [クラス辞書](../data/Dictionaries/Class/dict_RaisondetreCompany.json) に、ピンイン由来を [獣爾騎兵のキャラDB](../data/Works_ShauErRiders/DataBases/db_Primary.json) に登録した。アリス・ルッカの銘板名、ニッキーの型式、ロジケスキーロマンティカ産業の作中表記を登録した。ニッキーの `7ИУ55ИД1` は現行モデル名から採録した `ModelName_RU`。型番欄とギリシャ文字欄の表示はテスト値で検証した。
- 未確認の綴り・由来は「登録を持ち越した他言語校正」と判断台帳で追う。
- `npm test -- --configLoader runner --no-cache --maxWorkers 4` は94ファイル・1,725件成功。`agents:check`、`data:order:check` も成功。Edge で実レコードと型番のテスト値を日本語・英語・日英併記で確認した。SW 制御下の3回の測定は、キャラ一覧の初期化が439〜673 ms、相関図の描画準備が551〜921 ms。

#### ニッキーの型番追記とロシア語名の確認

- 現行DBのニッキー（`UAL-141`）は `ModelNumber_RU` に `АМ-ЛГ 7ИУ55ИД1` を持つ。回帰テストは実データの型番を使い、型番欄の元表記・キリル文字・ギリシャ文字の順を3モードで検証する。和英モデル名にも型式が含まれるため、画面全体での出現回数への依存を外した。全1,725件成功。
- `Nixee` → `Никси` は `nixie` と同じ /ˈnɪksi/ と読む場合に合う。`Looka` → `Лука` は /ˈluːkə/ と読む場合に合い、作中の銘板とも一致する。`Arith` → `Ариф` は作者確認済みの銘板表記。語末の `th` を /θ/ と読む場合、一般的な英露音写では `т` が対応する。 [Cambridge Dictionary の発音](https://dictionary.cambridge.org/us/pronunciation/english/nixie)、[Ермолович の音写表 §5.1](https://dispace.edu.nstu.ru/didesk/file/get/372094)

#### 追加対応の残作業

- アリスの `Ариф` は、作者が原作の誤記として持ち帰る。修正後の綴りは作者確認待ち。DBの掲載値は銘板に合わせておく。[判断台帳 G-33](./2026-10-07_localize-proofread-ledger.md)
- 追加対応とニッキーのテスト修正はローカルの `aaef3f7b` / `23a02a44` に反映済み。GitHub の `multi-localized` は PR #126 の `54c6aa17` を指している。追加分の push・PR・CI と `develop` への取り込みが残る。作業分担用の `multi-localized` は維持する。
- 開発の完了後も、多言語の命名元・採用表記の確認、校正台帳の保留項目（`S-04` の宣言、`E-*` や `R-*` の本文校正など）を引き継ぐ。次回の登録は、候補ごとに根拠がそろい次第判断する。
