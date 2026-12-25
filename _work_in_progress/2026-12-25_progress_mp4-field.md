# キャラシートの動画（MP4）欄とループ指定（2026-12-25）

## 目的

7274オートマトンの変形シーケンスを、CreationsDB に動画で登録してキャラシートで再生できるようにする。

## したこと

- `MP4s.transformWip_MP4Path`（`#MP4FilePath[]`）を `Works_UnauthedLogica` に宣言し、`lib/section-renders/mp4Player.js` で表示する。
- ループの有無は `$display.$loop`（User 指定 2026-12-25）。変形シーケンスの欄は `true`。
- 折り返しの待機秒数は `$display.$loopWait`（User 依頼 2026-12-25）。変形シーケンスは立ち姿の静止と同じ 1.25 秒。
- 武装姿の動作（コアモード格納・合体など）用に `armedMotionWip_MP4Path`（`#MP4FilePath[]`、`$loop: false`）を追加した（User 依頼 2026-12-25）。
- 3Dモデルと動画を、画像ギャラリーと同じ左の欄に表示するようにした（`$display.placement: "images"`、User 依頼 2026-12-25）。

## 確かめたこと

- 05番機の比較動画を確認用サーバー上でだけ差し込み、Edge（幅 1280 / 390）で表示・再生・ループを確認した。動画が 404 のときは文言に切り替わる。
- 初期化時間は再訪で 281〜320 ms（予算 1000 ms 未満、ローカル配信）。

## 残り

- 13 機の変形シーケンスは登録済み（User 依頼 2026-12-25「個体別に書き出す」。登録済みの `normalBodyWip` の VRM から、`.cache/7274-transform/render.py` で GPU 描画）。181 は旧版の VRM からの動画なので、新版の VRM が入ったら描き直す。ほかの機体も VRM を差し替えたら描き直す。
- 武装姿の動作も登録済み（User 依頼 2026-12-25。`.cache/7274-transform/arm.py`）。登録済みの武装姿 VRM からの動画なので、新版の VRM が入ったら描き直す。
- `characters.css.map` は VS Code の Live Sass Compiler で再生成する。
