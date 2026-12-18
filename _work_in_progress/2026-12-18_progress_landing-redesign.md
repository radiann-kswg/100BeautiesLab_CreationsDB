# トップページ（入口）デザイン新調 — 進捗

- 日付: 2026-12-18 / ブランチ: develop
- 依頼: Muse のデザインメモを参考に、RadianNs_WebSite・プロフィール README と合わせて入口ページを新調（計画は User 承認済み）

## やったこと

- `index.html`: 全画面ヒーロー + 01 ENTRANCE / 02 WORKS / 03 API の一枚ページ。右端の固定ナビ（1320px 以上のみ）、フッターにライセンス
- `pages/lab-theme.sass`: `.lab-home__*` を差し替え（配色トークンは既存の `--lab-*` のみ使用）
- `pages/lab-motion.js`: トップ専用の出現アニメと現在地表示を追加（他ページでは何もしない）
- 02 WORKS は公式サイトのある 3 作品のみ掲載

## 確認

- 1200px / 375px で表示を確認、横スクロールなし。タップ対象は 44px 以上
- dart-sass で構文チェックのみ実施（`lab-theme.css` は未更新）

## 残り

- VS Code で `pages/lab-theme.sass` → `pages/lab-theme.css` をコンパイルして commit
