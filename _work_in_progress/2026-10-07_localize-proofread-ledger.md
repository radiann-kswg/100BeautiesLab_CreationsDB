# ローカライズ校正 判断台帳（localize-proofread ledger）

## 現在地

- **着手候補**はシンフォニー.XI／XII と愛嬌 黒／白の命名由来。 [持ち越した他言語校正](#持ち越した他言語校正)
- **判断待ち**は、命名素材の作者確認と[本文・スキーマの校正案](#本文スキーマの判断待ち)。アリスの漫画銘板は[作者の作業待ち](#作者の作業待ち)。
- **完了**した由来登録・詳細表示・英訳修正は[反映済み](#反映済み)、採用を見送った案は[見送り](#見送り)を参照。

## 持ち越した他言語校正

レーン C では現行の辞書・作中資料を照合し、候補の命名素材と現地文字の根拠を記録する。 [校正手順](../.agents/skills/localize-proofread/SKILL.md)・[入力規則 §9](../docs/localization-en-rules.md)・[調査時の記録](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/blob/f3573dec51d4b5a84198450b1605bc7f8e6690e3/_work_in_progress/2026-10-07_progress_multi-localized.md#登録を持ち越した他言語校正)

### 先に照合できる候補

| 対象 | 次の作業 | 根拠 |
|---|---|---|
| シンフォニー.XI／XII | 現行の `Elf`／`Zwölf` を陣営辞書で照合し、由来欄への登録候補を起こす。 | [陣営辞書](../data/Dictionaries/dict_Faction.json#L215) |
| 運命線探偵78の愛嬌 黒／白 | 作者確認済みの `Noirs`／`Blancs` を正式名由来の登録候補にする。 | [名前メモ](../data/Works_FLInvestigator78/minors.md)・[未整理ディーラー](../data/Works_FLInvestigator78/DataBases/db_UnprocessedDealer.json) |

### 根拠の追加や採否の確認が必要な候補

| 対象 | 次に確認すること | 現行の参照先 |
|---|---|---|
| 黒薔薇国の陣営・クラス | XV の `Fünfzehn` と XIII／XIV の作中読みは設計ノートから登録先を確認する。課名の `Bewußtsein`・`Enigma`・`Symphonia`、複合名 `SchwarzeRoseland`・`Lamill.NuXV` は命名に使った範囲を作者と確認する。 | [陣営](../data/Dictionaries/dict_Faction.json#L195)・[クラス X](../data/Dictionaries/Class/dict_SymphonyX.json)・[クラス XVI](../data/Dictionaries/Class/dict_SymphonyXVI.json)・[設計ノート](../data/References/_DesignNotes/schwarzeRoseland.md#L33)・[人名](../data/Localization/trans_PersonName.json#L80) |
| 神皇国の陣営・クラス | キャレ型開発部とキャレ型クラスの `Carré` を照合し、課名への由来併記と `SaintPapis` の命名素材を作者に確認する。 | [地域資料](../data/References/ref_Region8.json#L147)・[陣営](../data/Dictionaries/dict_Faction.json#L249)・[キャレ型開発部](../data/Dictionaries/Class/dict_RaisondetreCompany.json#L9)・[キャレ型クラス](../data/Works_NumberTales/Dictionaries/dict_Class.json#L183) |
| 南英州諸国 | `South Internations`／`Internazioni del Sud` の作中対訳を確認する。港の由来 `Roma` と `Atena` を工業名 `Athrɶna Industries` にも付けるか、設計ノートと作者判断を照合する。ギリシャ語表記が確定した場合は既存の `el` を使う。 | [設計ノート](../data/References/_DesignNotes/internazioniDelSud.md#L4)・[港](../data/References/ref_Region8.json#L194)・[工業](../data/Dictionaries/dict_Faction.json#L269) |
| 紅雪連邦の現地文字 | 対外機関名に使う `Mikhail` の作中原綴りを作者資料で確認する。 | [陣営](../data/Dictionaries/dict_Faction.json#L350)・[人名](../data/Localization/trans_PersonName.json#L38)・[機体DB](../data/Works_UnauthedLogica/DataBases/db_PrimaryMobs.json#L295)・[作中銘板](../data/Works_UnauthedLogica/Images/DB_PrimaryMobs/comics/cmc_UAL_01-002.png) |
| 雄志結国・英皇国ほか | `United.Heroic.Nation`、`Internic.Kingdom`、`Teapot-Berry Computing`、`IK.Royal Society`、`Stardusts Foundation`、`Stardusts Technology`、`WhiteHexagram`、`Kaleidoscope Cult`、`LustrousTechnica Instrument` で実際に採用した英語の語を、地域・陣営ごとに確認する。 | [地域資料](../data/References/ref_Region8.json)・[陣営](../data/Dictionaries/dict_Faction.json) |
| ピンインの用語・クラス | 界座 `JièZuò` と東龍卦 `Dōng-lóng-guà` の表記・命名根拠を確認し、由来に記録する原綴りを提案する。 | [界座](../data/Dictionaries/dict_Faction.json#L153)・[東龍卦](../data/Works_NumberTales/Dictionaries/dict_Class.json#L314)・[山月病](../data/Works_ShauErRiders/Localization/trans_Phenomenon.json#L3) |
| 運命線探偵78 | コートカード由来の `Ogier.Cavalier`／`Daus.Le.Danois`、`La-Hire.Cavalier`／`Anger'lina.Rage.Gascony`、`Athena`／`Minerva.Parthenon` を照合する。`Lancelot.Cavalier`／`Macnimue.von.Sea` の湖の乙女との関連、および `Blanche.Burn`、`Cinqlair`／`Squad.Blans`、`Catrec.Unbattle` の由来は作者確認へ回す。 | [名前メモ](../data/Works_FLInvestigator78/minors.md)・[アルカナ](../data/Works_FLInvestigator78/DataBases/db_Primary.json)・[ディーラー](../data/Works_FLInvestigator78/DataBases/db_MinorsDealer.json)・[未整理ディーラー](../data/Works_FLInvestigator78/DataBases/db_UnprocessedDealer.json) |
| NumberTales のクラス | ポリポテンザーレンは `potente Zahlen` と `quadratvolle Zahlen` の用例まで、マルチアドレセンスは説明訳と `adolescence` の用例まで調査済み。実際の命名素材は作者の当時のメモで確認する。 | [クラス辞書](../data/Works_NumberTales/Dictionaries/dict_Class.json#L190)・[構想メモ](../data/Works_NumberTales/highNumbers%2Clot.md)・[文献の記録](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/blob/f3573dec51d4b5a84198450b1605bc7f8e6690e3/_work_in_progress/2026-10-07_progress_multi-localized.md#ポリポテンザーレンとマルチアドレセンスの原文調査) |
| 獣爾騎兵の人名・地域名 | 大小文字・空白、南里ハッケンの出身 `九連国`／`九蓮国`、本文の `LóngZhōu's.Republic`／地域辞書の `LóngTiān's.Republic` を作者と照合し、表記揺れを B レーンで扱う。 | [作品DB](../data/Works_ShauErRiders/DataBases/db_Primary.json)・[人名対訳](../data/Works_ShauErRiders/Localization/trans_PersonName.json)・[地域辞書](../data/Dictionaries/dict_Area.json) |

### 作者の作業待ち

- アリス（`UAL-74x181`）の漫画銘板 `Ариф` の修正。DB の `Name_RU` は `Арит` で、概要の誤記注記も反映済み（G-33）。 [作中銘板](../data/Works_UnauthedLogica/Images/DB_PrimaryMobs/comics/cmc_UAL_01-002.png)

## 本文・スキーマの判断待ち

| ID | 場所 | レーン | 校正・仕様案 | 判断 | 次の確認 |
|---|---|---|---|---|---|
| S-04 | data/Localization/db_type.json | — | `Term_JPReading` / `isSecondary` の宣言追加（実データにあり typedef に無い） | 保留 | 現行 typedef と利用箇所を照合し、2 キーを宣言する必要があるか確認 |
| E-01 | NT db_Primary Num 2 Summary_EN | A | "1(Unitta)" → '1(Unitta)'（§3-6 引用符）、"99ers" の揺れ | 保留 | Num 2 の現行概要を引用・用語の規則と照合 |
| E-02 | NT db_Primary Num 6 Summary_EN | A | "9(Nina)" → '9(Nina)'、symmetrical → contrasting（対称的＝対照的） | 保留 | Num 6 の現行概要で和文の対比と引用を確認 |
| E-03 | NT db_Primary Num 6 Summary_EN | D | Uni-Digits の括弧説明を削って 1 文に | 保留 | 括弧説明を外した案を現行文と比べて採否を判断 |
| R-02 / R-12 / R-18 | ref_Region8.json 全体 | D | `'#REGION.8'` 引用符・`'WDP.VIII'` 冠詞/引用符・Internic.Kingdom の冠詞をファイル内で統一 | 保留 | 現行の冠詞と引用符の揺れを確認（3 件） |
| R-05 / R-07 / R-10 / R-11 / R-15 / R-17 / R-25 / R-31 / R-35 / R-45 | ref_Region8 / ref_Faction 各 BodyBlocks・Summary | D | 直訳調・冗長・1 文過多の書き直し（文芸校正案はレポート本体） | 保留 | レポートの文芸校正案を現行本文と照合（10 件） |
| R-14 / R-19 | ref_Region8.json 海陸国 / 英州諸国 BodyBlocks | A | JP/EN のブロック数を 1:1 に揃える | 保留 | 日英で段落が対応するか確認（2 件） |
| R-20 | ref_Region8.json 黒薔薇国 / 神皇国 Summary_EN | D | 末尾コロン構造が主題を誤読させる → 関係節に | 保留 | 原文の修飾関係と英訳案を比較 |
| R-24 / R-26 / R-27 / R-29 / R-32 / R-34 | ref_Region8.json 各 BodyBlocks | A | 圧縮・強調落ち・伝聞/推量落ち・訳抜け（主力エリアの） | 保留 | 対訳で省略と伝聞のニュアンスを再確認（6 件） |

## 反映済み

- [PR #126](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/pull/126)（`3a81241a`）で由来のスキーマ・表示と初回 8 名称（9 レコード）を登録。共通資料の英訳修正は下表。
- [PR #127](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/pull/127)（`f3573dec`）で陣営・クラス・キャラ名の由来表示と、キリル文字・ギリシャ文字の補助欄を追加。ガスコニール重工の `Gascogne`、学芸学会・広告部の `avant-garde`、獣爾騎兵5人の正式名とリウロンの活動名、紅雪連邦の社名と機体の現地文字表記を登録。
- 由来言語の辞書は `de` / `zh` / `la` / `fr` / `en` / `it` / `ru` / `el` に対応済み。

| ID | 場所 | レーン | 反映内容 | 判断 | 反映先・根拠 |
|---|---|---|---|---|---|
| G-01 / R-47 / R-48 | ref_Faction.json シンフォニー.XVI Summary_EN | B | 'Diversified Society' → 'the Diversification Society'、'Assignable Society' → 'the Demotable Society'（trans_Society 準拠） | 反映済 | 30fc39d3 で対応済み |
| R-03 | ref_Region8.json 九蓮国 BodyBlocks[1]_EN | A | `#REGION's` → `'#REGION.8''s`（界番号欠落） | 反映済 | 3e871068（of '#REGION.8'） |
| R-04 | ref_Region8.json 九蓮国 BodyBlocks[1]_EN | A | 「その創作活動ともいえる国柄から」訳抜け・二重の伝聞構造の復元（文芸校正案あり） | 反映済 | 3e871068 |
| R-08 | ref_Region8.json 龍天国 BodyBlocks[0]_EN | A | "eastern part '#REGION.8'" → "eastern part of '#REGION.8'" | 反映済 | 3e871068 |
| R-09 | ref_Region8.json 龍天国 BodyBlocks[1]_EN | A | 「近年」訳抜け → "in recent years, …" | 反映済 | 3e871068 |
| R-16 | ref_Region8.json 海陸国 BodyBlocks[2]_EN | A | 「こと運命線探偵」訳抜け → "…, a.k.a. the FateLine Investigators" | 反映済 | 3e871068 |
| R-21 | ref_Region8.json 黒薔薇国 BodyBlocks[1]_EN | A | 先頭の半角スペース削除 | 反映済 | 3e871068 |
| R-23 | ref_Region8.json 黒薔薇国 BodyBlocks[3]_EN | A | 'WCP.IV' → 'WDC.IV'（データ全体で WCP はこの 1 件） | 反映済 | 3e871068 |
| R-36 | ref_Region8.json 暁美諸国 BodyBlocks[1]_EN | A | 恩恵を受ける主語が入れ替わっている（九蓮国が主語）。"contents" → content。伝聞「だとか」 | 反映済 | 3e871068 |
| R-37 | ref_Region8.json 暁美諸国 BodyBlocks[2]_EN | A | WDE.VII / WDE.VI → WDCE.VII / WDCE.VI（創世期コード） | 反映済 | 044653f2 で対応済み |
| R-40 | ref_Faction.json レゾンデイトルカンパニー Summary_EN | A | "for world destruction"（目的が逆転）→ "in response to world destruction" | 反映済 | 3e871068 |
| R-43 | ref_Faction.json シンフォニー.X Summary_EN | A | 閉じ引用符だけ残った `the Symphony.XVI(Sechzehn)'.` → `'Symphony.XVI(Sechzehn)'.` | 反映済 | 3e871068 |
| R-44 | ref_Faction.json シンフォニー.X Summary_EN | A | 「冷戦的対立関係にある分化機関」が訳抜け（設計ノートの東西冷戦モチーフ） | 反映済 | 3e871068 |
| G-02 | SCG trans_Items / db_Primary.json | B | 汎用論理集積素子の英名を `general-purpose IS component` に統一 | 反映済 | User 確認済み。辞書と本文は `1f6d1989` で対応済み |
| G-03 | ShauEr trans_Ability / db_Primary.json の子機分身 | B | 辞書・キャラDBとも `Child-Cloning` | 反映済 | 作者確認済み。`aaef3f7b` で辞書とキャラ DB に反映 |
| G-11 | trans_ServiceInfra R-デイトル | C | `R-detre` と `Origin`（fr / `raison d'être`）を採用 | 反映済 | User 確認済み。`3e871068` で由来登録済み |
| G-15 | ShauEr trans_Phenomenon 山月病 | C | 英名は `Shanyu Disease`、命名元は `Origin`（zh / `Shānyuè`） | 反映済 | 作者確認済み。`aaef3f7b` で辞書へ登録 |
| G-32 | ShauEr trans_Ability / db_Primary.json | B | 辞書・キャラDBとも `One's-Concentration`、`Dash-Jumping`、`Softize-Body/Touch-Grounding` | 反映済 | 作者確認済み。`aaef3f7b` で能力名を統一 |
| G-33 | UAL `db_PrimaryMobs.json` アリス（`UAL-74x181`） | C | `Arith` の作中銘板 `Ариф` を誤記として記録し、`Name_RU` に `Арит` を登録 | 反映済 | 作者コミット `13ede3b5`。画像は[作者の作業待ち](#作者の作業待ち) |
| S-01 / R-42 | ref_Faction.json シンフォニー.X / XVI Term_EN | B | 陣営辞書の `Symphony.X(Zehn)` / `Symphony.XVI(Sechzehn)` に統一 | 反映済 | `aaef3f7b`。陣営辞書と既存 `Origin` を照合 |
| S-02 / R-38 | 夜月機関の辞書・資料見出しと概要・経歴 | B | 正式名は `Yadzuki Organization`、長文の略称は `Yadzuki Org.` に統一 | 反映済 | `aaef3f7b`。長文33箇所と英訳ルールに反映 |
| W-NTS-01 | NT db_Primary 42 CP.TalkingTone_EN | A | 和文の語尾・記号の表記ゆれ。バイナ側（JP 原文の表記を引用符で残す）に 42 を寄せる（'~' → '～'、'maji' 'ukeru' 'yabai' → 'マジ' 'ウケる' 'ヤバい'） | 反映済 | User 判断。2026-12-14 に反映（バイナ側は現行維持） |
| W-NTS-04 | NT db_Primary 2-alt CP.TalkingTone_JP/_EN | D | 「敬語は使わず」を「基本的に敬語は使わず」に緩め、「改まったお願いをするときは、軽く敬語で話すことがある」を追記（EN: 'generally avoids polite forms' ＋ 追記文） | 反映済 | User 指示。2026-12-14 に反映 |
| W-NTS-02 | NT db_Primary 2-alt DialogueExamples[3].value_EN | A/D | "Lucky '22(Twin-twina)'..." → "'22(Twin-twina)' is so lucky..."（通称に読まれる） | 反映済 | User 採用。2026-12-14 に反映 |
| W-NTS-03 | NT db_Primary 2-alt Relation[2].Comments_EN | A/D | "I'll leave the rest to you...!" → "Please take care of the rest...!"（敬語の丁寧さを残す） | 反映済 | User 採用。2026-12-14 に反映 |
| W-NTS-05 | NT db_Primary 72 CP.TalkingTone_EN | A | 自称を Nafta から辞書・一人称と同じ Sevtwína に統一 | 反映済 | 2026-12-30 作者指定。sub2 作業ツリー |
| W-NTS-06 | NT db_Primary 72 DialogueExamples[0].about_EN | A | 初対面と契約時を区別し、契約時の自己紹介に統一 | 反映済 | 2026-12-30 作者指定。sub2 作業ツリー |
| W-NTS-07 | NT db_Primary 72 DialogueExamples[1].value_EN | A/D | 英文を二重引用符で囲み、依頼の確認と調査開始を短い報告に分ける | 反映済 | 2026-12-30 作者指定。sub2 作業ツリー |

## 見送り

| ID | 場所 | レーン | 採用しなかった案 | 判断 | 決定内容 |
|---|---|---|---|---|---|
| G-31 / S-03 | Works_Summary_EN ほか | B | 作品概要の `100 Beauties Lab.` を正式名に変更する | 見送り | 作者確認済み。概要などの長文では略称、陣営辞書では `HundredBeauties Laboratory` を使う。 |

## 別の作業で確認する表記

- レゾンデイトルカンパニーの共通資料「聖職業課」とクラス辞書「聖職課」の JP 表記差。 [日本語表記の規則](../docs/jp-notation-rules.md)
- 公式サイトの旧綴り `shouar-riders.com` と DB の `Shau'er` / `ShauErRiders`。公開サイト側の表記を見直す際に照合する。

## 実行履歴

| 日付 | 対象 | 入力 | 結果 | 実行者 |
|---|---|---|---|---|
| 2026-10-07 | 全 `trans_*.json`（295 行・B/C）+ `References/ref_Region8.json` / `ref_Faction.json`（A/D）| DeepL eval 25 件（Works_NumberTales）| fix 15 / suggest 32 / note 41 | Claude Code（扇一春）/ `multi-localized` |
| 2026-12-09 | 共通 References の fix 13行と初回 Origin 8名称の差分 | 78d6f9a6・DeepL 未使用 | 11件反映、2行は既に修正済み。後続候補は[持ち越し候補](#持ち越した他言語校正) | Codex（扇一春）/ sub3・multi-localized |
| 2026-12-09 | 獣爾騎兵 `trans_Ability` の差分と `db_Primary` の能力名15組 | 54c6aa17・DeepL 未使用 | 未登録の8件を現行の対訳で追加。既存の綴り違いは G-03 と G-32 を参照 | Codex（扇一春）/ sub3・multi-localized |
| 2026-12-09 | 夜月機関の長文、獣爾騎兵の能力名と山月病、シンフォニー.X／XVI の資料名 | 54c6aa17・DeepL 未使用 | S-02 / R-38、G-03、G-32、G-15、S-01 / R-42 を反映 | Codex（扇一春）/ sub3・multi-localized |
| 2026-12-09 | 陣営・クラス・獣爾騎兵の命名由来、およびアンオースドロジカの現地文字表記 | aaef3f7b・DeepL 未使用 | 承認済みの由来9欄・キリル文字4欄を登録。由来確認待ちは[持ち越し候補](#持ち越した他言語校正) | Codex（扇一春）/ sub3・multi-localized |
| 2026-12-09 | NTS-22 の光輪属性3件（A） | PR #129 の日英差分、設定画・コアフォルダ公式画 | fix 0 / suggest 0。大小・配色・前後の対応を照合 | 扇一春 / codex/fix-numbertales-fruit-tread |
| 2026-12-09 | NTS-22 の光輪属性3件の改訂（A） | 作者の構成説明（2円2線）、コアフォルダ公式画1〜3の GPT 観察 | fix 1（関係代名詞の係り先を明確化）/ suggest 0。太陽・月・惑星軌道・衛星軌道の位置と色を照合 | 扇一春 / codex/fix-numbertales-fruit-tread |
| 2026-12-10 | NTS-22 の光輪属性の再改訂（Overview・Color・Shape） | 作者の回答（円と軌道を太陽・月ごとに分ける、橙と金の二重円、満月・月食で月、日食で太陽が変化） | fix 0 / suggest 0。日英の対応と既存の Position との整合を照合 | 扇一春 / codex/fix-numbertales-fruit-tread |
| 2026-12-13 | SCG-WSW の外見と配色の追加分44組（A） | 5e4781c1・設定画と作者の形態指定・DeepL 未使用 | fix 0 / suggest 0。釈放前後と豹変前後の対応、本人基準の左右、色の適用部位を照合 | Codex（扇一春）/ main・develop |
| 2026-12-14 | NTS-2B バイナの ConversationPattern 6組・台詞例4件・Relation コメント5件の英訳（A/D） | c3ed2325・DeepL 未使用 | fix 0 / suggest 4（W-NTS-01〜04）。固有名詞・代名詞・引用符は辞書と規則に適合 | 扇一春 / sub2・develop |
| 2026-12-20 | 全10メタのフィールド別定義54件（B/C、2作品の関係ラベルを含む） | 8af8a5cc・DeepL 未使用 | fix 0 / suggest 0。格納位置をそろえて照合し、JP 365項目・EN 487項目に文言の差分なし | Codex（扇一春）/ main・develop |
| 2026-12-30 | NTS-72 ナフタの ConversationPattern 6組・台詞例4件（A/D） | 40e5534f と作者入力分・DeepL 未使用 | 空欄4件を英訳。fix 3（W-NTS-05〜07）を日英の推敲と併せて反映。台詞の追加なし | 扇一春 / sub2・develop |

## 台帳の更新

- `localize-proofread` の `fix` / `suggest` は、同じ対象・趣旨の行を更新する。判断は `保留` → `採用` → `反映済`、または `見送り`。反映先のコミットや見送った理由を残す。
- 校正の根拠を `.cache/localize/proofread-report.md` に出力する。反映は `localize-en-draft` の挿入規則（`field_EN` は JP キー直後・`hideText` 尊重）に従い、`npm test` で確認する。 [恒常運用](../.agents/skills/localize-proofread/SKILL.md)
