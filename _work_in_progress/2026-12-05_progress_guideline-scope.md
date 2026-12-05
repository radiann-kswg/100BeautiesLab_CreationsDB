# 二次創作ガイドラインの適用範囲と機械可読版（2026-12-05）

[CreationsDB #110](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/110) の要件定義と実装。作業環境は本体ローカルの `develop`。著者が日英のガイドライン本文を更新するときの候補をここに記録する。

生成ツールは、共通違反行為の前文と説明、表の項目の説明、セル・列・注釈本文からの参照を出力する。対象は `tools/build-ai-content-policy.mjs`、`tests/ai-content-policy.sync.test.js`、`data/ai_content_policy.json`、`docs/third-party-policy.md`、`CHANGELOG.md`。

## 日英の表と注釈の修正案

| 日本語の項目 | 英語の見出し案 | セル・注釈の修正案 |
| --- | --- | --- |
| 二次創作キャラの制作 | Creating New Fan Characters | 新規の二次創作キャラクターを作る項目。注釈※4・※4'は該当するセル・列見出しに置く。 |
| 衣装／髪型などの変更 | Changes to Outfits, Hairstyles, and Related Details | 項目説明を追加する。 |
| 性器・精液に関わる表現 | Content Involving Genitals or Semen | ※5に性器や性的分泌液に関わる描写全般の禁止を明記する。対象はナンバーテールズと、アンオースドロジカの人形兵ゼロイド・オートマトン。 |
| ギャグなど軽い傷物表現 | Damaging in Cartoon | 英語版のナンバーテールズ／アンオースドロジカ列を `OK (※5)` にそろえる。日本語版は `OK（※5）`。 |
| 思想／政治／宗教への関与 | Involvement in Ideology, Politics, or Religion | パストダイヴァー列の※8に沿い、作中に限られた社会描写は黙認、それ以外は許可が必要とする。 |
| 反社会的な表現運用 | Malicious Use of the Work | パストダイヴァー列を `許可が必要` / `Required Permit` と表記する。 |
| 特殊な恋愛に関わる表現 | Specific Gender Love | ※2は「運命線狐の記録／フィジカル9」のセルに適用する条件だと明記する。男性の同性愛に関わる表現には許可が必要で、それ以外は黙認。他列には各列の区分と注釈を適用する。 |

※6には、注釈が付いたセルに黙認を適用する範囲を明記する。共通違反行為に当たる描写・利用は、全作品で共通の禁止を優先する。※7はパストダイヴァーの該当セルで、バトルアクション作品としての表現から明らかに逸する場合に許可を求める。※9にある、採用した公式の姿・設定の登場タイトルを参照する考え方は全作品に適用する。

- ※2への追記　この条件は「運命線狐の記録／フィジカル9」のセルに適用します。 / This note applies to the Destiny Fox’s Records / Physical-9 cell.
- ※5の禁止範囲　性器や性的分泌液に関わる描写は厳禁です。アンオースドロジカでは人形兵ゼロイドとオートマトンに適用します。 / Content involving genitalia or sexual secretions is strictly prohibited. In UnauthedLogica, this applies to AttackerZeroids and Automatons.
- ※6への追記　注釈が付く項目で、共通違反行為に当たらない範囲のR18・R18Gを黙認します。 / R18 and R18G content covered by this note is tolerated within the limits of the common prohibitions.
- ※8の対象　作中に限られる社会描写は黙認します。それ以外で該当する描写・運用は許可が必要です。 / Social depictions confined to the fictional work are tolerated. Other depictions or uses covered by this item require permission.

## 本文の差し替え・追記案

### 作者表示と利用条件

- JP　一次創作作品のキャラクターを使った二次創作を公開するときは、原作者を明示してください。作者名に公式サイトへのリンクを添える方法があります。シリーズ別の二次創作タグは任意です。公式画像を転載するときは原則として許可が必要です。第三者のキャラクターや素材も使用する場合は、百花繚乱研究所と、その権利者の両方の利用条件を満たしてください。
- EN　When publishing a fan work featuring a character from a primary work, credit the original creator. For example, you can give the creator’s name and link to their official website. The series-specific fan-work tags are optional. Reposting an official image generally requires permission. If you also use a third party’s characters or assets, comply with the usage terms of both 100BeautiesLab. and the relevant rights holders.

### 共通違反行為

- JP 前文　次の行為は全作品共通で禁止します。作品別の区分や注釈で黙認される描写や利用にも、共通違反行為に該当する場合は共通の禁止を適用します。
- EN 前文　The following prohibitions apply to all titles. If a depiction or use meets one of these prohibitions, the prohibition takes precedence over any title-specific permission or note.
- JP ①　**R18G に過度に抵触する二次創作、および著しい恐怖を与える表現を含むホラー作品への起用**
  生理的恐怖を与えるほどの過剰なリョナ・ゴア表現、恐怖の強さから明確に年齢制限が必要な描写、異形・異変・怪奇現象などで著しい恐怖を与える描写、人間の悪意を強く想起させるサイコホラー的な非合法の恫喝を含みます。作品全体が全年齢向けの軽い怪談や短い驚かせ演出に収まる場合は、①の対象外です。
- EN ①　**Fan works with excessively graphic content (R18G), and use of characters in horror works containing severely frightening depictions**
  This includes excessively graphic injury or gore that causes visceral fear, frightening depictions that clearly warrant an age restriction, portrayals of distorted forms or uncanny or supernatural events that cause severe fear, and unlawful intimidation in psychological horror that vividly evokes human cruelty. Works whose horror consists of mild ghost stories or brief scares suitable for all ages fall outside this prohibition.
- JP ②への追記　穏当な失敗や軽いコメディは、それだけではこの禁止の対象外です。作品や原作者を貶める描写や注釈については、文脈と表現の程度を踏まえて判断します。
- EN ②への追記　Mild mishaps and light comedy alone fall outside this prohibition. Assess depictions or captions that disparage the work or its creator by their context and severity.
- JP ③・④の説明　有料配布コンテンツの無断転載・転売は共通違反行為③に該当します。第三者のキャラクターや素材を使う場合は、双方の利用条件を満たしてください。
- EN ③・④の説明　Unauthorized reposting or resale of paid content falls under violation (3). When using third-party characters or assets, meet the usage terms of both rights holders.
- JP ⑤への追記　公式に登場した衣装・形態を、そのデザインや設定どおりに描く場合は公式形態の選択として扱います。二次創作独自の変更を加える場合は変更内容に応じて判断します。
- EN ⑤への追記　Using an official outfit or form as it appears in its source counts as choosing an official design. Assess any changes introduced by the fan work based on what they alter.

### 正本の末尾に追加する項目説明

```markdown
## 表の項目の適用範囲

### うちよそ
百花繚乱研究所の公式キャラクターと別の作者のキャラクターとの共演を指します。同じ作者の別作品に属する公式キャラクターが共演する場合は、キャラクターごとに所属作品の区分を適用します。一つの描写が複数のキャラクターに及ぶ場合は、該当する全作品の条件を満たしてください。別の公式タイトルでの姿や設定を採用する場合は、その登場タイトルの区分を適用します。

### 二次創作キャラの制作
二次創作で新しいキャラクターを作る行為を扱います。作品別の対象は表の区分と注釈に従います。

### 衣装／髪型などの変更
その場で髪を結ぶ、小物を身につける程度の身支度は通常の描写として扱います。新しい髪型や衣装のデザインとして描く場合は、一場面でも作品別区分を適用します。公式の衣装・形態をそのデザインどおりに描く場合は、公式形態の選択として扱います。

### 状態変化／形状変化
箱や球など、別の形態になる描写です。元の顔や配色を引き継いでいても、全年齢向けの箱化で箱そのものの姿になる場合はこの項目で扱います。

### 変形
元のキャラクターデザインを基本に、体の一部や全体が伸縮したり形を変えたりする描写です。獣化・デフォルメ化・抽象化など、デザイン自体を変える意図を伴う変身には、それぞれの表現に対応する項目を使います。

### 暴力・攻撃的なもの
攻撃による傷害や流血を含みます。装備を身につけて立つだけの場面は、この項目の対象外です。転倒などの事故による傷や流血は、描写の程度に応じて軽い傷物表現・重度の傷物表現で扱います。作品別の例外は注釈に従います。

### 排泄表現
作中の行為と描写内容で判断します。洗面所で手を洗う場面は、この項目の対象外です。

### 思想／政治／宗教への関与
過剰な宣伝・勧誘・強制など、関与の仕方を基準に適用します。趣味の占いや背景の祭事は、この項目の対象外です。登場人物が作中で別の人物に入信を強く勧める場面には、作品別区分と注釈を適用します。

### 反社会的な表現運用
作品やその表現を、現実の嫌がらせや攻撃などに使う悪質な利用です。物語の中で反社会的な行為を描く場合は、描写の内容に応じた項目で判断します。

### その他印象を損なうもの
作品や原作者の印象を著しく損なうかどうかは、描写や注釈の文脈と程度で判断します。穏当な失敗や軽いコメディは通常の描写として扱います。

### 営業用途での運用
二次創作物を現実に販売したり、事業の広告に使ったりする場合に適用します。作中の店や売買は、描写の内容に応じて判断します。
```

### 英語版の末尾に追加する項目説明

```markdown
## Scope of Permissions List Items

### Cross over (うちよそ)
This covers appearances together by an official 100BeautiesLab. character and a character created by another creator. When official characters from different works by the same creator appear together, apply the permissions for each character’s source title. If a depiction concerns several characters, it must meet the terms for all applicable titles. When using a character’s official design or setting from another official title, apply that title’s permissions.

### Creating New Fan Characters
This covers creating a new character for a fan work. Follow the permissions and notes for the relevant title.

### Changes to Outfits, Hairstyles, and Related Details
Everyday actions such as tying up existing hair or putting on a small accessory count as ordinary depictions. A new hairstyle or outfit design falls under the title’s permissions even if it appears in just one scene. Depicting an official outfit or form as designed counts as choosing an official design.

### TS (State/Shape Change)
This covers becoming a distinct form, such as a box or sphere. An all-ages depiction of a character becoming a box falls here even if it retains the character’s face or colors.

### Transform
This covers stretching, compressing, or reshaping part or all of the body while retaining the original character design as its basis. Transformations intended to change the design itself, such as beastification, a stylized redesign, or abstraction, follow the relevant categories.

### Violence
This includes injury and bleeding caused by attacks. A character standing in equipment alone falls outside this item. Injury or bleeding from an accident such as a fall is assessed under mild or severe injury according to the depiction. Follow title-specific exceptions given in the notes.

### Excretion
Assess the action and what is depicted. Washing hands in a washroom falls outside this item.

### Involvement in Ideology, Politics, or Religion
Assess the nature and degree of involvement, including excessive promotion, recruitment, or coercion. Fortune-telling as a hobby and ceremonies shown in the background fall outside this item. If a character strongly urges another character to join a religion within the story, apply the title’s permissions and notes.

### Malicious Use of the Work
This covers malicious use of the work or its expression in real life, such as harassment or attacks. Assess portrayals of antisocial conduct within a story under the categories relevant to what is depicted.

### Any Damaging to Impression
Assess whether a depiction or caption seriously damages the reputation of the work or its creator based on its context and severity. Mild mishaps and light comedy count as ordinary depictions.

### Sales Operation
This applies when fan works are sold or used in business advertising in real life. Assess shops and transactions within a story based on what is depicted.
```

## 反映結果と引き継ぎ

- CreationsDB の本体ローカル `develop`（基点 `73981ef3`）で、今回に限る著者の許可を受けて両本文を更新した。JSONを再生成し、共通違反行為5件、表の11項目の日英説明、注釈の分類を収録した。日英の許可段階・注釈参照の差はゼロ。段階を変更したセルは合意済みのパストダイヴァーの「反社会的な表現運用」のみ。全1,710テスト成功。
- [CreationsAI #11](https://github.com/radiann-kswg/100BeautiesLab_CreationsAI/issues/11) は本体ローカルの `master` に差分を適用した。検証はリモート `master` の `a339f32` と上流ピン `c33246e6` を基に行った。変更は `README.md`、`scripts/build-dataset.js`、`scripts/lib/policy.js`、`scripts/lib/policy.test.js`。全47テストが成功し、旧版・ポリシーなし・今回のJSONで配布ビルドを確認した。今回の配布出力は検証スクリプトも通過した。
- 正式配布は上流の `addon-ai-tag` 反映と中流の公開ビルドを経て更新する。生成時の取り込みと判定は [GeneratorsAI #88](https://github.com/radiann-kswg/100BeautiesLab_GeneratorsAI/issues/88) と [ShapeChangerAI #62](https://github.com/radiann-kswg/100BeautiesLab_ShapeChangerAI/issues/62) で追跡する。
