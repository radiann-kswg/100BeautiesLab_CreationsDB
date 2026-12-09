# ローカライズ校正 判断台帳（localize-proofread ledger）

> **役割**: `localize-proofread` が出した指摘のうち、User が判断すべきもの（`fix` / `suggest`）を 1 行 1 件で持ち越す Git 管理の台帳。
> レポート本体（`.cache/localize/proofread-report.md`）は Git 管轄外で再生成されるため、**判断の履歴はここだけに残る**。
> 恒常運用（DB・創作構想の更新とセット）の手順は `.agents/skills/localize-proofread/SKILL.md` の「恒常運用」節。
>
> - **判断** 列: `保留`（未判断）/ `採用`（反映する）/ `見送り`（直さない。理由を備考へ）/ `反映済`（コミット ID を備考へ）
> - 同じ場所・同じ趣旨の指摘は再実行時に**新しい行を足さず**、この行を更新する（`note` は台帳に載せない。再実行で再提示される）
> - 反映は `localize-en-draft` の挿入規則（`field_EN` は JP キー直後・`hideText` 尊重）で行い、`npm test` を通す

## 実行履歴

| 日付 | 対象 | 入力 | 結果 | 実行者 |
|---|---|---|---|---|
| 2026-10-07 | 全 `trans_*.json`（295 行・B/C）+ `References/ref_Region8.json` / `ref_Faction.json`（A/D）| DeepL eval 25 件（Works_NumberTales）| fix 15 / suggest 32 / note 41 | Claude Code（扇一春）/ `multi-localized` |
| 2026-12-09 | 共通 References の fix 13行と初回 Origin 8名称の差分 | 78d6f9a6・DeepL 未使用 | 11件反映、2行は既に修正済み。後続候補は[進捗ログ](#持ち越した他言語校正) | Codex（扇一春）/ sub3・multi-localized |
| 2026-12-09 | 獣爾騎兵 `trans_Ability` の差分と `db_Primary` の能力名15組 | 54c6aa17・DeepL 未使用 | 未登録の8件を現行の対訳で追加。既存の綴り違いは G-03 と G-32 を参照 | Codex（扇一春）/ sub3・multi-localized |
| 2026-12-09 | 夜月機関の長文、獣爾騎兵の能力名と山月病、シンフォニー.X／XVI の資料名 | 54c6aa17・DeepL 未使用 | S-02 / R-38、G-03、G-32、G-15、S-01 / R-42 を反映 | Codex（扇一春）/ sub3・multi-localized |

| 2026-12-09 | 陣営・クラス・獣爾騎兵の命名由来、およびアンオースドロジカの現地文字表記 | aaef3f7b・DeepL 未使用 | 承認済みの由来9欄・キリル文字4欄を登録。由来確認待ちは[進捗ログ](#持ち越した他言語校正) | Codex（扇一春）/ sub3・multi-localized |

## fix の判断と反映

| ID | 場所 | レーン | 要旨 | 判断 | 備考 |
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

## 判断待ち（suggest）

| ID | 場所 | レーン | 要旨 | 判断 | 備考 |
|---|---|---|---|---|---|
| G-02 | SCG trans_Items / db_Primary.json | B | 汎用論理集積素子の英名を `general-purpose IS component` に統一 | 反映済 | User 確認済み。辞書と本文は `1f6d1989` で対応済み |
| G-03 | ShauEr trans_Ability / db_Primary.json の子機分身 | B | 辞書・キャラDBとも `Child-Cloning` | 反映済 | User 確認済み・sub3 作業ツリー |
| G-11 | trans_ServiceInfra R-デイトル | C | `R-detre` と `Origin`（fr / `raison d'être`）を採用 | 反映済 | User 確認済み。`3e871068` で由来登録済み |
| G-15 | ShauEr trans_Phenomenon 山月病 | C | 英名は `Shanyu Disease`、命名元は `Origin`（zh / `Shānyuè`） | 反映済 | User 確認済み・sub3 作業ツリー |
| G-31 / S-03 | Works_Summary_EN ほか | B | 概要などの長文では略称 `100 Beauties Lab.`、陣営名としては `HundredBeauties Laboratory` | 見送り | User 確認済み。作品概要を正式名に変える案は見送り |
| G-32 | ShauEr trans_Ability / db_Primary.json | B | 辞書・キャラDBとも `One's-Concentration`、`Dash-Jumping`、`Softize-Body/Touch-Grounding` | 反映済 | User 確認済み・sub3 作業ツリー |
| G-33 | UAL `db_PrimaryMobs.json` アリス（`UAL-74x181`） | C | `Arith` の作中銘板 `Ариф` を誤記として記録し、`Name_RU` に `Арит` を登録 | 反映済 | 作者コミット `13ede3b5` で正式表記と概要の注記を反映。原作画像の修正は作者対応 |
| S-01 / R-42 | ref_Faction.json シンフォニー.X / XVI Term_EN | B | 陣営辞書の `Symphony.X(Zehn)` / `Symphony.XVI(Sechzehn)` に統一 | 反映済 | 既存の `Origin` と照合済み・sub3 作業ツリー |
| S-02 / R-38 | 夜月機関の辞書・資料見出しと概要・経歴 | B | 正式名は `Yadzuki Organization`、長文の略称は `Yadzuki Org.` に統一 | 反映済 | 長文33箇所と英訳ルールを更新・sub3 作業ツリー |
| S-04 | data/Localization/db_type.json | — | `Term_JPReading` / `isSecondary` の宣言追加（実データにあり typedef に無い） | 保留 | スキーマ |
| E-01 | NT db_Primary Num 2 Summary_EN | A | "1(Unitta)" → '1(Unitta)'（§3-6 引用符）、"99ers" の揺れ | 保留 | |
| E-02 | NT db_Primary Num 6 Summary_EN | A | "9(Nina)" → '9(Nina)'、symmetrical → contrasting（対称的＝対照的） | 保留 | |
| E-03 | NT db_Primary Num 6 Summary_EN | D | Uni-Digits の括弧説明を削って 1 文に | 保留 | |
| R-02 / R-12 / R-18 | ref_Region8.json 全体 | D | `'#REGION.8'` 引用符・`'WDP.VIII'` 冠詞/引用符・Internic.Kingdom の冠詞をファイル内で統一 | 保留 | 表記ゆれ 3 件まとめ |
| R-05 / R-07 / R-10 / R-11 / R-15 / R-17 / R-25 / R-31 / R-35 / R-45 | ref_Region8 / ref_Faction 各 BodyBlocks・Summary | D | 直訳調・冗長・1 文過多の書き直し（文芸校正案はレポート本体） | 保留 | 10 件まとめ |
| R-14 / R-19 | ref_Region8.json 海陸国 / 英州諸国 BodyBlocks | A | JP/EN のブロック数を 1:1 に揃える | 保留 | |
| R-20 | ref_Region8.json 黒薔薇国 / 神皇国 Summary_EN | D | 末尾コロン構造が主題を誤読させる → 関係節に | 保留 | |
| R-24 / R-26 / R-27 / R-29 / R-32 / R-34 | ref_Region8.json 各 BodyBlocks | A | 圧縮・強調落ち・伝聞/推量落ち・訳抜け（主力エリアの） | 保留 | 6 件まとめ |

## 持ち越した他言語校正

次回は `develop` の現行行を開き、命名に使った語と作中の別表記を照合する。根拠がそろっているシンフォニー.XI／XII と愛嬌 黒／白から、レーン C の登録候補を起こせる。判断が必要な行は、根拠と確認事項を添えてこの台帳に記録する。 [校正手順](../.agents/skills/localize-proofread/SKILL.md)・[入力規則 §9](../docs/localization-en-rules.md)・[調査時の記録](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/blob/f3573dec51d4b5a84198450b1605bc7f8e6690e3/_work_in_progress/2026-10-07_progress_multi-localized.md#登録を持ち越した他言語校正)

| 対象 | 次に確認すること | 現行の参照先 |
|---|---|---|
| 黒薔薇国の陣営・クラス | XI の `Elf`、XII の `Zwölf` を陣営辞書で照合し、XV の `Fünfzehn` と XIII／XIV の作中読みは設計ノートから登録先を確認する。課名の `Bewußtsein`・`Enigma`・`Symphonia`、複合名 `SchwarzeRoseland`・`Lamill.NuXV` は命名に使った範囲を作者と確認する。 | [陣営](../data/Dictionaries/dict_Faction.json#L195)・[クラス X](../data/Dictionaries/Class/dict_SymphonyX.json)・[クラス XVI](../data/Dictionaries/Class/dict_SymphonyXVI.json)・[設計ノート](../data/References/_DesignNotes/schwarzeRoseland.md#L33)・[人名](../data/Localization/trans_PersonName.json#L80) |
| 神皇国の陣営・クラス | キャレ型開発部とキャレ型クラスの `Carré` を照合し、課名への由来併記と `SaintPapis` の命名素材を作者に確認する。`Gascogne` と `avant-garde` の該当3行は登録済み。 | [地域資料](../data/References/ref_Region8.json#L147)・[陣営](../data/Dictionaries/dict_Faction.json#L249)・[キャレ型開発部](../data/Dictionaries/Class/dict_RaisondetreCompany.json#L9)・[キャレ型クラス](../data/Works_NumberTales/Dictionaries/dict_Class.json#L183) |
| 南英州諸国 | `South Internations`／`Internazioni del Sud` の作中対訳を確認する。アローナ港に登録済みの `Roma` と `Atena` を工業名 `Athrɶna Industries` にも付けるか、設計ノートと作者判断を照合する。ギリシャ語表記が確定した場合は既存の `el` を使う。 | [設計ノート](../data/References/_DesignNotes/internazioniDelSud.md#L4)・[港](../data/References/ref_Region8.json#L194)・[工業](../data/Dictionaries/dict_Faction.json#L269) |
| 紅雪連邦の現地文字 | 対外機関名に使う `Mikhail` の作中原綴りを作者資料で確認する。社名・アリス／ルッカ／ニッキーの個体名と型番は #127 で登録済み。アリスの原作銘板の修正は G-33 を参照。 | [陣営](../data/Dictionaries/dict_Faction.json#L350)・[人名](../data/Localization/trans_PersonName.json#L38)・[機体DB](../data/Works_UnauthedLogica/DataBases/db_PrimaryMobs.json#L295)・[作中銘板](../data/Works_UnauthedLogica/Images/DB_PrimaryMobs/comics/cmc_UAL_01-002.png) |
| 雄志結国・英皇国ほか | `United.Heroic.Nation`、`Internic.Kingdom`、`Teapot-Berry Computing`、`IK.Royal Society`、`Stardusts Foundation`、`Stardusts Technology`、`WhiteHexagram`、`Kaleidoscope Cult`、`LustrousTechnica Instrument` で実際に採用した英語の語を、地域・陣営ごとに確認する。 | [地域資料](../data/References/ref_Region8.json)・[陣営](../data/Dictionaries/dict_Faction.json) |
| ピンインの用語・クラス | 界座 `JièZuò` と東龍卦 `Dōng-lóng-guà` の表記・命名根拠を確認し、由来に記録する原綴りを提案する。山月病 `Shānyuè` は G-15 で登録済み。 | [界座](../data/Dictionaries/dict_Faction.json#L153)・[東龍卦](../data/Works_NumberTales/Dictionaries/dict_Class.json#L314)・[山月病](../data/Works_ShauErRiders/Localization/trans_Phenomenon.json#L3) |
| 運命線探偵78 | 作者確認済みの `Noirs`／`Blancs` を愛嬌 黒／白の正式名由来の候補にする。コートカード由来の `Ogier.Cavalier`／`Daus.Le.Danois`、`La-Hire.Cavalier`／`Anger'lina.Rage.Gascony`、`Athena`／`Minerva.Parthenon` を照合する。`Lancelot.Cavalier`／`Macnimue.von.Sea` の湖の乙女との関連、および `Blanche.Burn`、`Cinqlair`／`Squad.Blans`、`Catrec.Unbattle` の由来は作者確認へ回す。 | [名前メモ](../data/Works_FLInvestigator78/minors.md)・[アルカナ](../data/Works_FLInvestigator78/DataBases/db_Primary.json)・[ディーラー](../data/Works_FLInvestigator78/DataBases/db_MinorsDealer.json)・[未整理ディーラー](../data/Works_FLInvestigator78/DataBases/db_UnprocessedDealer.json) |
| NumberTales のクラス | ポリポテンザーレンは `potente Zahlen` と `quadratvolle Zahlen` の用例まで、マルチアドレセンスは説明訳と `adolescence` の用例まで調査済み。実際の命名素材は作者の当時のメモで確認する。 | [クラス辞書](../data/Works_NumberTales/Dictionaries/dict_Class.json#L190)・[構想メモ](../data/Works_NumberTales/highNumbers%2Clot.md)・[文献の記録](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/blob/f3573dec51d4b5a84198450b1605bc7f8e6690e3/_work_in_progress/2026-10-07_progress_multi-localized.md#ポリポテンザーレンとマルチアドレセンスの原文調査) |
| 獣爾騎兵の人名・地域名 | ピンインの正式名5件は由来登録済み。次回は大小文字・空白、南里ハッケンの出身 `九連国`／`九蓮国`、本文の `LóngZhōu's.Republic`／地域辞書の `LóngTiān's.Republic` を作者と照合し、表記揺れを B レーンで扱う。 | [作品DB](../data/Works_ShauErRiders/DataBases/db_Primary.json)・[人名対訳](../data/Works_ShauErRiders/Localization/trans_PersonName.json)・[地域辞書](../data/Dictionaries/dict_Area.json) |

## 申し送り（対象外・JP 側）

- ref_Faction レゾンデイトルカンパニー Summary_JP の「聖職業課」は dict_RaisondetreCompany の「聖職課」と不一致（JP 表記ゆれ。`docs/jp-notation-rules.md` 側）。
- 公式サイト shouar-riders.com は旧綴り（DB は Shau'er / ShauErRiders）。
- `#List_OriginLang` は de / zh / la / fr / en / it / ru / el に対応。`Mikhail` の原綴りは確認待ち。
