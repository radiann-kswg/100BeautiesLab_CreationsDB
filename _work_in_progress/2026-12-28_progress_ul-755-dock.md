# 60 と 23・50・53 の武装合体を追加（2026-12-28）

作業場所は User の Windows の作業コピー、ブランチは `develop`。**未コミット**（コミットは User が行う）。出典は `100BeautiesLab-CharacterVRMs` の `WIP17-FitStudy/Dock-755-LD1/`（移動台が床に沈まない版。User が採用）。

- `VRMs/DB_PrimaryMobs755/armoredBody/755IU-{LE2,LR1,LR3}/vrm_armoredBodyUAL-K155LD1,UAL-K155{LE2,LR1,LR3}-dock`：`.vrm`（クリップ `Dock`）とサムネイルを追加。軽量化で 21.79 → 10.74 MB、21.50 → 10.60 MB、21.06 → 10.53 MB（法線 0.38 度、ウェイト誤差 0）。
- `MP4s/DB_PrimaryMobs755/armoredMotion/755IU-{LE2,LR1,LR3}/mv_armoredMotionUAL-K155LD1,UAL-K155{LE2,LR1,LR3}-dock.mp4`：追加。8.09 → 5.44 MB、8.45 → 5.70 MB、8.95 → 6.19 MB（SSIM 0.9925 以上）。
- `db_PrimaryMobs755.json`：LE2・LR1・LR3 の `armoredBody_VRMPath` と `armoredMotion_MP4Path` に各 1 件、LD1 には 3 件ずつ追加。ほかの値は変えていない。
- 確認：`npm test` 全 1,831 件合格。
- 手元のページ（LE2・LR1・LR3・LD1）で、合体の VRM（1 クリップ）と動画（17.9〜18.0 秒）が読み込まれることを確認。VRM は最初の表示が寄り気味で、スクロールで引くと全身が入る。
