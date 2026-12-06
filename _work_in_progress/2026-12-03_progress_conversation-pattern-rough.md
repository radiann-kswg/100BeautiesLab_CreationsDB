# 2026-12-03 ConversationPattern ラフ入力（NumberTales）

- 作業場所: sub2 ローカル / `develop`（未コミット）

## 目的

「」付きの台詞（`Relation` の `Comments`、`DialogueExamples`）があるキャラについて、`ConversationPattern` の説明文 6 項目（JP/EN）を仮入力する。User が手直ししてから確定させる前提の下書き。

## 対象（User 確定）

- `ConversationPattern` が無く、「」付き `Comments` があってプロンプト未生成の NumberTales/Primary 38 体:
  16, 17, 18, 19, 21, 23, 28, 30, 34, 40, 43, 45, 46, 48, 51, 53, 55, 63, 64, 65, 66, 67, 68, 69, 71, 72, 73, 74, 75, 81, 84, 86, 88, 89, 92, 94, 98, 99
- プロンプト生成済みで空欄が残る 2 体: Primary 95（`TalkingTone` 以外の 5 項目）、SemiPrimary 100（`TalkFrequency` / `AvoidedTopics`）
- 対象外: DestinyFoxRecords/Proxy のラジアン(初代)扇小春（`AI_Optout` の DB。2026-12-02 の判断を継続）、CP が他 DB からの enrich 由来のレコード（錦野姉妹、FLInvestigator78/Primary 79・80）

## 方針

- 2026-07-10 の台詞先行方式に従い、既存フィールドだけを根拠にした（`Character` / `Hobby` / `SpecialSkill` / `Favor` / `Unlike` / `Strength` / `Weakness` / `Summary` / `InStory` / `NumerospecAbout` / 呼称 / `Relation` の `Comments` と他キャラからの返答）。
- User 提供の `data/Works_NumberTales/DataBases/.private/既存会話文.txt` は、16・23・45・63・64・65・66・68・73・89・98 の根拠として読んだだけ。`DialogueExamples` へ転記はしていない（User 判断）。
- `DialogueExamples` は新規作成していない。台詞本文も新たに作っていない。
- 根拠が無い項目は空欄のまま（キー自体を置いていない）。

## 変更点

- `data/Works_NumberTales/DataBases/db_Primary.json`: 38 体に `ConversationPattern` を新設、95 に 5 項目を追記
- `data/Works_NumberTales/DataBases/db_SemiPrimary.json`: 100 に 2 項目を追記
- HEAD 版の本文に文字列で差し込み、`npm run data:order:write` で位置を整列（JSON の往復と prettier の全体整形はしていない。HEAD の時点で prettier 未適用の箇所があるため）

## 追加反映（User 指示）

- EN では日本語の呼称を前に出さない（User 指示）。今回入れた 40 体の EN 49 項目を書き直した。一人称・二人称は日本語を出さずに性質だけ書き（例: a rough feminine first person）、主人の呼び方は `ForMasterCalling_EN` の英語表記にした。日本語の補足（例: `(迷い子さん)` `(如何様)`）も外した。続く User 指示で、語尾・台詞の日本語例示も EN から外した（2026-12-02 の「EN の語尾例示は日本語のまま」は、今回の 40 体では採らない）。意味のある短い台詞は英訳し（例: 'Mind your own business...'）、語尾だけの例は口調の説明に置き換えた。今回の 40 体の EN には日本語が残っていない。
- 既存の CP（15 など今回の対象外）の EN に残る日本語の呼称には手を付けていない。

## 検証

- `npm run data:order:check`: 整列対象 0
- `npm test`: 87 files / 1540 tests 成功。`tests/sync-roleplay-consumers.test.js` だけ読み込み時に SyntaxError（`tools/sync-roleplay-consumers.mjs` 先頭のシバン行が原因とみられる。今回のデータ変更とは無関係）
- `node tools/build-roleplay-prompts.mjs`（plan）: changed=41。プロンプトはまだ書き出していない（CP の手直し後に `npm run roleplay:write`）

## User 確認待ち

- 63: 既存会話文の一人称「私」と呼称欄の「僕」が食い違う。下書きの口調欄は呼称欄の「僕」で書いた。
- 34: 二人称が 2 行あり、名前（34(サトシ) / サンジ）のどちらと対応するかは書いていない。
- 55: `TalkFrequency` / `AvoidedTopics` が空欄（根拠なし。`Unlike` が hideText）。
- 64: `AvoidedTopics` が空欄（`Unlike` が hideText）。
- 28: 78(ナナハ) 宛ての Comment は読めない表記のため根拠に使っていない。
- 75: 一人称の追記内容は前回から保留のまま。下書きでは「私」だけを使った。
- 根拠が薄く 1 文にとどめた項目は主に `TalkFrequency` と `AvoidedTopics`（`Unlike` が 1 語だけのキャラ）。

## 残作業

1. User による手直し（自然な言い回し・設定とのずれの修正）
2. `npm run roleplay:write` で 38 体のプロンプト生成と 95・100 の更新
3. コミット

## 推敲（User 指示・同日）

- 作業場所: sub2 ローカル / `develop`。推敲前の下書きは `2f4b6b48`（会話パターン仮入力(ナンバーテールズ) その１）でコミット済み。推敲版は未コミット。
- 40 体の説明文を、既存の推敲済みキャラ（1・7・13・20・26・42・57・62・77・87）の書きぶりに合わせて書き直した。
  - 口調欄は雰囲気から書き出し、呼称は特徴的な場合（名前呼び・一人称の切り替えなど）だけ触れる。
  - やりがちな話題・避ける話題は文で書き、反応の仕方まで添える。
  - 補足は、Comment が支える範囲で（「N(名前)」のような）の形で相手を例示する。
- EN は推敲後の JP から訳し直した。日本語は入れていない。
- `DialogueExamples` は引き続き未作成・未変更。95・100 は今回追加した項目だけを推敲し、既存項目は触っていない。

### User 回答（grilling で 1 問ずつ確認）

- 63: 一人称は呼称欄の「僕」が正。口調欄に明記した（既存会話文の「私」には手を付けていない）。
- 34: 「サトシ」は通常の呼び名、「サンジ」は悪評としての呼び名。二人称は、商売・接客らしく丁寧に振る舞う場面で「旦那さん/奥さん」、素が出た砕けた場面で「アンタ」。口調欄に明記した。主人の呼び方 2 種の使い分けは書いていない。
- 68: 普段は「自分」、素が出やすい友好的な相手には「僕」。
- 45: いつも古風な口調で、他のナンバーテールズのような友好的な相手にはそれが少し和らぐ。
- 88: 基本は敬語。気を許した相手・場面では一人称「僕」の砕けた口調になる。
- 98: 主人には丁寧語が基本、他のナンバーテールズや身内には砕けた口調。気を許した相手には主人でも砕け、慌てると丁寧語で取り繕う。
- 75: 一人称は「私」だけでよい（2026-12-02 からの保留を解消）。
- 55 の会話頻度・避ける話題、64 の避ける話題: 空欄のまま。User が後で対応する。
- Comment 1 件や読み取りだけを根拠にした記述は残し、下に一覧を置く。

### 推測を含む記述の一覧（User の手直し用）

- 16: 懐いている相手として 6・26 を例示（Summary と Comment 2 件）
- 17: 89 を「同志」として例示（Comment 1 件）。EN で禁句を "flat-chested" / "femboy" と訳した
- 18: 「姉御肌」は資料に無い形容。9 への警戒を例示（Comment 1 件）
- 19: 「失礼な軽口を言いかけて途中で止める」（89 宛ての途切れた Comment 1 件）
- 21: 28 を「慌てて制止する相手」として例示（Comment 1 件と Summary）
- 23: 「男勝り」は資料に無い形容。2・3 を後始末の相手として例示（Summary）
- 28: 「自分から話しかけることは少なく」（素っ気ない Comments からの推測）。78 宛ての読めない Comment は未使用
- 30: 親しい相手を「お兄ちゃん／妹のような存在」と書いた（3・33 宛て Comment。名前は出していない）
- 34: 43 宛ての伏せ字 Comment は未使用
- 40: 魔人口調が崩れる相手として 22 を例示（22・50・67 宛て Comment）
- 43: 3・4 を例示（各 Comment 1 件）。「騒がしい相手は放っておく」（46 宛て 1 件）
- 46: 「驚いても前向きに受け止める」（49 宛て 1 件からの一般化）
- 48: 素が出ると一人称が「私」から「俺」に変わる（呼称欄 2 行が根拠）。75 を例示（Comment 1 件）
- 51: 15 を「自慢するきょうだい」として例示
- 53: きょうだいに避けられることへの不満（Unlike と 35 宛て Comment）
- 63: 「姉の話を好む」（Favor「姉」のみ）
- 64: Favor は「強気な大人」と控えめに書いた。慌てると丁寧語が崩れる（Comment 2 件）
- 65: 「えっと……」「……っと」（既存会話文のポケベルの台詞 1 件）
- 66: 6 を「姉様」と呼んで親しむ（Comment と Summary）。会話頻度は推測
- 67: 64・40 を「調子を狂わされる相手」として例示（Comment 各 1 件）
- 69: 素の口調「ややぶっきらぼうで砕けた」（Comments 数件）。「妹の話題は避けがち」（Unlike 1 語）
- 71: 「考え込む時は語尾が砕ける」（80・98 宛て Comment 2 件）
- 72: 「気遣ってくれる相手に労わりの言葉を添える」（2 宛て 1 件）
- 73: 避ける話題（針・ゴシップ）は Unlike のみ
- 74: 「神様を信じすぎる態度にやんわり苦言」（97 宛て）、「悪いお告げを見たくない」（11 宛て）、「相手を脅かすような言い方はしない」（口ぶりからの推測）
- 75: 25 への目標意識（Comment と Summary。やや断定寄り）
- 81: 「怪しげな相手には警戒を口にする」（10 宛て 1 件）、「う～ん…」（91 宛て 1 件）
- 84: 「ふとした場面で改まった物言いが混じる」（呼称欄の「※時々」のみ）
- 86: 「〜かな…」と控えめに結ぶ（80 宛て 1 件）。68 を例示
- 89: 避ける話題は「老けて思われがち」の 1 点。98 を「妹」として例示
- 92: 「姉に避けられている話題になると言葉が続かなくなる」（Summary と Comment 1 件）
- 94: 4 を「落ち着ける相手」として例示
- 95: 「横暴だと感じた相手には控えめに不満をこぼす」（59 宛て 1 件）
- 98: 19 を「姉に近寄る相手」として例示
- 99: 「口数は多くなく」（Comments が短いことからの推測）

### 検証（推敲後）

- `npm run data:order:check`: 整列対象 0
- `npm test`: 87 files / 1540 tests 成功。`tests/sync-roleplay-consumers.test.js` の読み込みエラーは変わらず（今回の変更とは無関係）
- `node tools/build-roleplay-prompts.mjs`（plan）: changed=41。プロンプトは未書き出し

## 性別不定の続柄の表記（User 指示・同日）

- 推敲版は `42a56b40`（会話パターン仮入力(ナンバーテールズ) その２）でコミット済み。以下は未コミット。
- 相手の性別が不定の続柄は、`弟[妹]` の角括弧併記をやめて `弟/妹` にする。EN は `sibling` と `ze/zir` を使う。
- `db_Primary.json` の 8 箇所を置換: 12・18・19・51 の `Comments`、29 の `Summary_JP`、53 の `Unlike_JP`、51 の `PreferredTopics_JP`、53 の `AvoidedTopics_JP`（後ろ 2 つは今回の CP）。
- EN 4 箇所を修正: 18（`Sis/Bro, you worry…` → `My younger sibling worries…`）、19（`He's/She's` → `Ze's`）、51・53 の CP（`older sibling`）。主人への呼びかけの `Bro/Sis`（8 ほか）は呼称なので変更していない。
- `npm run roleplay:write` で 12・18・19・51・53 のプロンプトを更新。
- ルールを `docs/jp-notation-rules.md` §3-2 と `docs/localization-en-rules.md` §1-1 に追記。
- 検証: `npm test` 87 files / 1540 tests 成功（`sync-roleplay-consumers.test.js` の読み込みエラーは変わらず）、`data:order:check` 整列対象 0。

## Summary / RelationNotes / InStory からの追記（User 指示・同日）

- `7f64e3cf`（その３）までコミット済み。以下は未コミット。
- 最初の根拠資料に `RelationNotes_JP` が入っていなかったため、`Summary_JP` / `Backgrounds_JP` / `InStory_JP` / `RelationNotes_JP` と現在の CP を突き合わせ直した。全文の書き直しではなく、未反映の話の追記とずれの修正だけ。
- 32 体・76 項目（JP/EN の対で 38 項目ぶん）を更新。変更なし: 17・40・46・48・53・65・86・100。
- 資料が「？」「…？」「らしい」で終わる話は、断定せず傾向や周囲の見方として書いた。
- `npm run roleplay:write` でプロンプトも更新。

### 追記した内容（出どころ）

- 16: 「幸せな貧乏」と称されている（InStory）
- 18: 「エースポジション」の呼び名（Summary）、19 を連れまわす（RelationNotes）。9 への警戒は「素振り」に弱めた
- 19: 89 への悪絡み（RelationNotes）
- 21: 姉 12 とすれ違い気味に見られている（RelationNotes）
- 23: 困ると 2・3 を頼る、放浪癖は 55 の影響とも言われる（RelationNotes）
- 28: 31 との数学徒としてのつながり、78 と競っている様子（RelationNotes）
- 30: 契約特典のぬいぐるみ作り（Summary）、「妹のような存在」を 33 と明記
- 34: 妹個体 43 に誘発される（RelationNotes）、アンチからの「サンジ(惨事)」（Summary）。EN は 'Troubleforcer' (a pun on 'disaster')
- 43: からかう相手の例に 34、ゲームやボイスチャットでのつながり（Summary）。「姉(兄)」を「姉/兄」に
- 45: 変革を起こそうとする相手を奮い立たせる（Summary）
- 51: 「奇跡の個体」の自負と、一部主人からの悪評（Summary / Backgrounds）
- 55: 「台風の目」は 11 のことだと思い込んでいる（RelationNotes）
- 63: 姉 36 まで甘やかす（Summary）
- 64: 46 に引かれ 42 に面白がられる、67 への「ある意味の」服従意識（RelationNotes。控えめな表現）
- 66: 信条（Summary）、6 と過ごす時間（Summary）
- 67: 一部からミーム扱い（Summary）。64・40 の文とは切り分けた
- 68: 「〜おばけ」は加護が強い個体が対象、ベリーショートで 5 に笑われる（RelationNotes）、掃除担当と見られている（InStory）
- 69: 妹 96 の記述を資料どおりに修正（Summary）
- 71: 愛嬌で可愛がられる、見た目に反する実績、カリスマ起業家の噂（Summary）
- 72: 「神」などの通称（Summary）、人間味への見解は様々（InStory）
- 73: 公式の配信活動（Summary / Backgrounds）、噂を鵜呑みにして姉 37 に止められる（Summary / InStory）
- 74: 変わり者と思われつつ神頼みで頼られる（Summary）
- 75: 楽観的すぎる相手の例に双子の片割 57（RelationNotes）。25 への目標意識は弱めた
- 81: 投資は「ひそかな趣味とも言われる」に書き直し（Summary）
- 84: 理論派で社会思想が強いと言われている（Summary）
- 88: ホログラムは 8 が調整（RelationNotes）
- 89: 退職・引退を控えた相手への寄り添い（Summary。「とりわけ親身に」は読み取り）
- 92: 姉を 29 と明記、コアフォルダの輪に加わりたい様子（Summary。「自分からは口にしない」は推測）
- 94: 同クラス（デュアルフォーズ）での交流に苦戦（RelationNotes）
- 95: 陰湿でストイックと言われる（Summary。「打ち解けるまで時間がかかる」は推測）、15 を「死神様」と慕う様子（RelationNotes）
- 98: 姉を 89 と明記、68 と行動することがある（Summary）
- 99: 11 に記憶の相談、10 に心当たりがある素振り（RelationNotes）

### 入れなかった話

- 100: RelationNotes の「10(ミツル) には少し慣れない様子」は、User 記入済みの補足欄に入る話なので未反映。
- 65: Backgrounds の不審者接触防止機能（らしい）。
- 43: `Favor_JP` の「姉(兄)」は User 記入の項目なので未変更（CP 側だけ「姉/兄」）。

### 検証

- `npm test`: 87 files / 1540 tests 成功（`sync-roleplay-consumers.test.js` の読み込みエラーは変わらず）、`data:order:check` 整列対象 0、今回の 40 体の EN に日本語なし。
