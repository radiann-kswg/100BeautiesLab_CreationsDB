# ID1 の砲台切り替えの動画を2本追加（2026-12-30）

作業場所は User の Windows の作業コピー、ブランチは `develop`。**未コミット**（コミットは User が行う）。

- `MP4s/DB_Mobs755/armoredMotion/755IU-ID1/` に追加した。どちらも10秒、1080×1080、24 fps。
  - `mv_armoredMotionUAL-K155ID1-turretNixieOrder.mp4`：ニキシー管の配置順（1.71 → 1.24 MB、SSIM 0.9935）
  - `mv_armoredMotionUAL-K155ID1-turretNumberOrder.mp4`：番号順（1.70 → 1.25 MB、SSIM 0.9934）
- 出典は `100BeautiesLab-CharacterVRMs` の `claude-training`、`WIP17-Units10/755IU/Armored/ID1/tank/`。軽量化は `tools/compress-media.mjs`。
- `db_Mobs755.json`：ID1 の `armoredMotion_MP4Path` に2件追加。
