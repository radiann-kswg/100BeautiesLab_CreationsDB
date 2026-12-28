# 2026-12-26 CharacterVRMs の develop を反映（武装10機と動画23本）

`100BeautiesLab-CharacterVRMs` の `develop`（`09f4553`、PR 7 のマージ後）に合わせた。コミットはしていない。

## 入れたもの（すべて `data/Works_UnauthedLogica/`）

- `VRMs/DB_PrimaryMobs/armedBodyWip/`：武装姿 10機の VRM と同名の PNG。差し替えは 7274IS00・06・07・14・124、755IU-ID1。新規は 7274IS89・189、755IU-LE2・LR1。
- `MP4s/DB_PrimaryMobs/armedMotionWip/<ID>/<ID>-coremode-bay.mp4`：13本。上の10機と、動画が無かった 7274IS381・382、755IU-LR3。
- `MP4s/DB_PrimaryMobs/transformWip/<ID>/<ID>-transform.mp4`：10本。7274IS89・124・189・381・382、755IU-ID1・LD1・LE2・LR1・LR3。
- `DataBases/db_PrimaryMobs.json`：`armedBodyWip_VRMPath` を4機、`MP4s` を10機に足した。ほかの欄は変えていない。

通常姿27機と、残りの武装姿は `develop` と同じ内容だったので触っていない。7274IS82・93・225・280 は、コアを約35 cm に戻す見直しの前なので、動画を作っていない。

## 作り方

- 動画は `develop` の VRM に入っている動作（武装は `CoreTray`、通常は `CoreDeploy`）を Blender で 1080px・24fps・204コマに描画した。コアが後ろへ出る機体は後ろ側から撮っている。
- PNG は同じ VRM の立ち姿の描画。

## 軽量化

- `node tools/compress-media.mjs --write`：VRM 10件 162.7 MB → 83.2 MB、動画 23本 45.6 MB → 30.2 MB。検査はすべて合格（法線 0.38 度以下、ウェイト 0、SSIM 0.991 以上）。変更前は `.cache/compress-media/20261226110156/`。
- PNG 10枚は QuickPNG の tinize で 6.08 MB → 3.22 MB。寸法は 1080×1080 のまま。外部サービス（iLoveAPI）へは送っていない。
- 公開対象の合計は 741.6 MB（相談の目安 850 MB、上限 1000 MB）。
- `npm test` は 1805件すべて合格。

## まだ確かめていないこと

- 実際のページでの表示（ビューアでの VRM と動画の再生）。

## 2026-12-27 追記：武装 82・93・225・280（コア約35 cm 版）

- 出どころ：CharacterVRMs の PR 10（`develop` 70a6cb9）。82・225 は Codex、93・280 は Claude。
- 入れたもの：`armedBodyWip` の VRM と PNG 各4、`armedMotionWip` の `*-coremode-bay.mp4` 各4。`db_PrimaryMobs.json` は 82・225 に `armedBodyWip_VRMPath`、4機に `armedMotionWip_MP4Path` を足しただけ。
- 軽量化：VRM 131.2 → 53.5 MB（法線 0.39 度以下、ウェイト 0）、MP4 5.67 → 2.73 MB（SSIM 0.992 以上）。PNG は QuickPNG（外部送信なし）で 2.63 → 1.38 MB、1080×1080 のまま。控えは `.cache/compress-media/20261227005249/`。
- 公開対象の合計 786.9 MB。`npm test` 合格。
- 未確認：実際のページでの表示。コミットはしていない。

## 2026-12-27 追記：武装 755IU-LD1（Codex 版を作者が採用）

- 出どころ：CharacterVRMs の PR 11（`develop` 34582a8）。VRM の SHA-256 先頭 11d3772e7bcb。
- 入れたもの：`armedBodyWip/755IU-LD1/` の VRM と PNG、`armedMotionWip/755IU-LD1/755IU-LD1-coremode-bay.mp4`。JSON は LD1 に `armedBodyWip_VRMPath` と `armedMotionWip_MP4Path` を足しただけ。
- 軽量化は `compress-media --write` と QuickPNG（外部送信なし）。`npm test` 合格。
- 片付け：`armedBodyWip/` 直下に 12-26 に誤って置いた PNG 3枚（ID1・LE2・LR1、フォルダー内と同じ内容、未追跡）を消した。
- 未確認：実際のページでの表示。単砲・二丁の変形動画は DB に入れていない。コミットはしていない。
