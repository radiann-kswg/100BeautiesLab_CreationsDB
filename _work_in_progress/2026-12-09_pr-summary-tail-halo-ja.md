# 分節尾とヘイロー対応のドラフトPR 5件

2026-12-09 JST時点の日本語概要。元のPR本文にローカル統合の結果と検証状況を反映した。Codex側の5件はGitHub上でドラフトのまま。4組のマージコミットはローカルにあり、プッシュと統合差分のGitHub CIは未実施。CreationsAIは対応するClaude側PRが確認できなかったため、Codex側の先頭 `b45a877` をレビューした。

| Codex側 | Claude側 | ローカルのブランチと先頭 |
| --- | --- | --- |
| [CreationsDB #130](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/pull/130) | [#129](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/pull/129) | `codex/fix-numbertales-fruit-tread` `65b6e136` |
| [CreationsAI #15](https://github.com/radiann-kswg/100BeautiesLab_CreationsAI/pull/15) | 該当なし | レビュー対象 `b45a877` |
| [VisionReview #4](https://github.com/radiann-kswg/100BeautiesLab_VisionReview/pull/4) | [#3](https://github.com/radiann-kswg/100BeautiesLab_VisionReview/pull/3) | `codex/fix-measurement-issues` `f55c0b2` |
| [GeneratorsAI #105](https://github.com/radiann-kswg/100BeautiesLab_GeneratorsAI/pull/105) | [#104](https://github.com/radiann-kswg/100BeautiesLab_GeneratorsAI/pull/104) | `codex/fix-tail-interpretation-issues` `cf5efdb` |
| [ShapeChangerAI #80](https://github.com/radiann-kswg/100BeautiesLab_ShapeChangerAI/pull/80) | [#79](https://github.com/radiann-kswg/100BeautiesLab_ShapeChangerAI/pull/79) | `codex/fix-scorpion-tail-interpretation` `ffed6c7` |

## CreationsDB #130 — フジの首周りと背部のヘイローを記述

### 概要

フジ（NTS-22）の `AppearanceDetail` に、首周りの小さな淡色の月、背部側の大きな橙金色の太陽、前後に回る細い軌道を、位置・色・形状の日英属性として追記した。元のドラフトではフジとトレッドの尾図およびフジのヘイロー図も登録する予定だった。候補のPNG 3枚は既存画と一致し、尾図には複数形態が同じ画面に含まれていたため、マージ結果から候補ファイルと登録を外した。

### 検証

`npm test` は1,723件すべて通過し、`npm run data:order:check` も通過した。追記した英訳の差分校正は修正・提案とも0件。

### 取り込み時の確認

今回の差分を採用すると、上流から配布できるのはフジのヘイローの文章情報。フジとトレッドの尾の付け根・各節・末端、およびフジのヘイローの前後関係は、形態と視点を明示した公式部位図が揃い次第登録する。 [CreationsDB #128](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/128)

## CreationsAI #15 — 配布済みの部位図の解決を回帰テストで確認

### 概要

トレッド（NTS-3x11）とトリニティア（NTS-333）のヘイロー、およびトリニティアの尾図を、配布 `manifest` の宣言から同一作品・同一DBの `image-index` にある許可済みの実パスへ解決できるかをテストする。未宣言の別個体のヘイロー、AI利用対象外のレコード、形態別の衣装、公式参照の自動選定対象外も対照に含める。PRの差分は回帰テストに限られる。

### 検証

現行データで追加2件は通過した。複製データを使った確認では、学習用 `manifest` からトレッドとトリニティアのヘイロー宣言を外しても、通常用 `manifest` からNTS-666の形態別衣装宣言を外しても、テストは通過した。

### 取り込み時の確認

学習用 `manifest` から解決される各ヘイロー図の具体的なパスと、NTS-666のヒューマノイド／コアフォルダそれぞれの期待パスを直接検証できるようにする。これらの宣言が欠けたときに失敗することを確認する。 [CreationsAI #14](https://github.com/radiann-kswg/100BeautiesLab_CreationsAI/issues/14)

## VisionReview #4 — 分節尾・編み束・合同絵の尾の帰属を計測

### 概要

単体絵と合同絵の両方で、毛束に加えて分節尾と編み束の先端を観察する。合同絵は見える固有の先端を全体で一度ずつ数え、所属が判別できた先端を個体別に記録する。遮蔽されて先端が見えない部位と、見えても所属が分からない先端を区別する。既存の `measure()` と `joint_tail_counts()` を保ち、旧版・新版の単体／合同プロンプトを同じ画像・モデル呼び出し・前処理で比較できる。

### 検証

ユニットテスト10件が通過した。保存済みの合同絵の計測応答を再生すると、全体4本と個体別の1本・3本を合算していた旧ドラフトの8本から、全体4本、フジ1本、トレッド3本、帰属不明0本に修正された。目視ラベルと個体を画面上の位置で対応づけるため、番号の欠落や重複時も、個体別の不足と余分を別々に扱える。

### 取り込み時の確認

保存画像を同じ条件で新旧それぞれ実計測し、全体の本数、個体別の帰属、遮蔽を目視ラベルと照合する。今回の再生は既存の応答を使った結果。2つの下流が固定するVisionReviewのコミット更新は、この比較の後に判断する。 [VisionReview #2](https://github.com/radiann-kswg/100BeautiesLab_VisionReview/issues/2)

## GeneratorsAI #105 — コアフォルダの尾の構造と装飾を生成指示へ反映

### 概要

`[DB部位別仕様]` でサソリ型などが形状分類であることを明示し、個体ごとの本数・節・束ね方・末端と、利用可能な公式部位図を作画の基準にする。尾の構造は個体の記録に従い、曲げ方は場面に応じて扱う。コアフォルダのヘイローや髪飾りは形態に対応する構造化済みの装飾から組み立て、自由記述に適用する既存のヒューマノイド体型の抑制も維持する。

### 検証

PRが固定するCreationsAIとCreationsDBのデータを使用し、関連する33件がすべて通過した。分類名の注記、個体別の構造、コアフォルダに装備された装飾を確認した。

### 取り込み時の確認

トレッドのタイピング場面で、該当する形態と視点の参照が選ばれること、キーに触れる末端と尾の帰属が読み取れることを実画像で確認する。 [GeneratorsAI #103](https://github.com/radiann-kswg/100BeautiesLab_GeneratorsAI/issues/103)

## ShapeChangerAI #80 — 箱化でも尾とヘイローを生成・検査の両方で確認

### 概要

分節尾とヘイローを、清書時の保持条件とStage 4の検査項目に含める。既存の `Segment` と個体別注記を使い、ヘイロー図は本人・作品・DB・形態の宣言に一致する許可済み画像索引から選ぶ。尾図はその形態で宣言されている参照に絞る。フジの月・太陽・軌道の前後関係は、上流の個体別情報を使う。

### 検証

参照選定17件、パイプライン60件が通過した。許可済み索引にない画像、別DB、別形態の除外を確認した。Windowsでパイプラインを連続実行すると、テスト間で子プロセスに渡すGit設定の空値が失われるため、設定を渡し直す一時的なテスト用実行方法を使用した。

### 取り込み時の確認

フジとトレッドのモード0合同絵で、個体ごとの尾、フジの首周りと背部のヘイロー、両者の立方体の形状と手足の突出を別々に確認する。この統合での有料再生成は未実施。 [ShapeChangerAI #78](https://github.com/radiann-kswg/100BeautiesLab_ShapeChangerAI/issues/78)
