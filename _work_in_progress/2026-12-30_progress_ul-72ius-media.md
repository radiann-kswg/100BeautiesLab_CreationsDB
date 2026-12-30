# 72IUSオートマトン4機のVRM・動画・画像の収録（2026-12-30）

作業場所は User の Windows の作業コピー、ブランチは `develop`。**未コミット**（コミットは User が行う）。撮影とメカ図は Codex、配置・軽量化・JSON は Claude。

- 対象は 72IUS8214・8216・6264・62256。User が 2026-12-30 19:31 JST に了承した版（WIP-IUS350-r02）。
- 計46点：VRM 8、サムネイル 8、メカ図 16、動画 14。動画は変形・コアの出し入れ・武装の動作で、6264 と 62256 は操舵（`-steering`）も入れた。操舵は専用の欄が無いので `transform_MP4Path` に置いた。
- `db_Mobs72IUS.json` は `Images.mecha_PNGPath`・`VRMs`・`MP4s` の欄だけを足した。`Progress`・`AI_Optout` やほかの項目は変えていない。
- 出典：`100BeautiesLab-CharacterVRMs` の `5091d19c`。46点の圧縮前の SHA-256 は、同リポジトリの Codex 側作業コピー `.cache/db-media/72IUS-r02.json` と照合した。
- 軽量化：218.6 MB → 59.0 MB（VRM・動画のみ）。法線 0.38 度以下、ウェイト誤差 0、動画の SSIM 0.992 以上。
- 表示の確認：手元のサーバーでキャラシートのページを4機とも開き、画像・動画の読み込みと、3Dビューアの球・立ち姿・武装姿・出し入れの途中を見た。
- `npm test`：1,873 件すべて合格。
