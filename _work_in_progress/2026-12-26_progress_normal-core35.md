# 2026-12-26 通常形態 82・93・225・280 をコア約35cm版へ差し替え

User の依頼で、`100BeautiesLab-CharacterVRMs` の新しい通常形態4機を入れた。コミットはしていない。

## 入れたもの（すべて `data/Works_UnauthedLogica/`）

- `VRMs/DB_PrimaryMobs/normalBodyWip/`：7274IS82・93・225・280 の VRM と同名の PNG を差し替え。コア球の幅が約28 cm から約35 cm になり、身長は DB の値のまま。
- `MP4s/DB_PrimaryMobs/transformWip/<ID>/<ID>-transform.mp4`：同じ4機の変形動画を新規で4本。
- `DataBases/db_PrimaryMobs.json`：4機に `MP4s.transformWip_MP4Path` を足した。ほかの欄は変えていない。

出典は `claude-training` `9d0355c` の `100BeautiesLab-CharacterNative/UnauthedLogica/WIP17-FitStudy/Normal-35/Models/`。

## 作り方と軽量化

- 動画は VRM に入っている動作 `CoreDeploy` を Blender で 1080px・24fps・204コマに描画。PNG は立ち姿の描画。
- VRM は `tools/compress-media.mjs` の変換と検査で 77.8 MB → 39.9 MB（法線の誤差 0.39 度以下、ウェイト 0）。
- 動画は同じツールの処理で 10.7 MB → 7.5 MB（SSIM 0.992 以上、コマ数は同じ）。圧縮済みなので二度掛けしない。
- PNG は QuickPNG の tinize で 2.7 MB → 1.5 MB（1080×1080 のまま、外部サービスへは送っていない）。
- `npm run media:plan` の残り 0 件、公開対象の合計 749.8 MB。`npm test` は 1805件すべて合格。

## 残っていること

- 93・280 の武装姿は、前の小さいコアの体のまま。
- 立ち姿で、280 の脚の中の7組と、225 の後輪の支柱まわりと下扉の3組が触れる。

## 2026-12-27 追記：通常形態27機の照合

- 通常形態27機すべてに VRM・PNG・MP4 があり、VRM は `claude-training` の現行版と三角形・骨の位置・動作の構成が一致した。
- まだ軽くしていなかった23機の通常形態 PNG を QuickPNG の tinize で圧縮した（1080×1080 のまま、外部サービスへは送っていない）。

## 2026-12-27 追記：82・93・225・280 の変形の動きを直した版へ差し替え

- 4機の VRM と `transformWip` の動画を、着地の跳ねと急な動きをならした版にした。形・立ち姿・コアの姿は同じなので PNG と JSON は変えていない。
- 出典は `claude-training` の `WIP17-FitStudy/Deploy-35/Models/`。VRM は 77.8 MB → 39.9 MB、動画は 11.9 MB → 8.4 MB に圧縮済み（SSIM 0.992 以上）。
- 途中の軽い接触は残っている。280 は Codex が接地の比較（Ground-5）を続けている。

## 2026-12-27 追記：通常9機を作り込みと直しの入った版へ差し替え

- 00・07・14・20・112：コアの底に球面に沿う受けと床に当たる帯、足裏に踏み面の桟を足し、変形の着地の沈みと急な動きをならした版。225 は形は同じで変形だけ直した版。出典は `claude-training` の `WIP17-FitStudy/Detail-6/Models/`。
- 82・93・280：形は同じ。変形の途中で一緒に動く部品どうしが最大 1.0〜2.2 mm ずれていた計算を直した版（`WIP17-FitStudy/Deploy-35/Models/`）。
- 差し替えたのは `normalBodyWip` の VRM 9本と `transformWip` の動画 9本。立ち姿の見た目は変わらないので PNG と JSON は変えていない。
- VRM は `tools/compress-media.mjs` の変換と検査で圧縮（法線の誤差 0.39 度以下、ウェイト 0）。動画は同じツールで圧縮（SSIM 0.992 以上、コマ数は同じ）。外部サービスへは送っていない。
- 残り：00・112 は着地後の浮きが 3.5〜3.8 mm。14 の窓と 20 の入力線は途中の数コマだけ最下部になる。武装姿は変えていないので、武装のコアの底には受けが無い。

## 2026-12-27 追記：通常9機の VRM を差し替え（コマの間のずれと床）

- 00・07・14・20・112・225・82・93・280 の `normalBodyWip` の VRM を、CharacterVRMs `claude-training` bbbb13b の採用版（圧縮済み）へ差し替えた。
- 直した点：一緒に動く部品のコマの間のずれ（0.2〜0.5mm → 0）、コマの間の床の沈み（最大 0.06mm → 0）。形・立ち姿・コアの姿は同じ。
- 変形動画・PNG・JSON は差し替えていない（動きの差は体の高さで最大 0.17mm で、画面では見分けられない）。
- Codex の独立検査（CharacterVRMs `WIP17-FitStudy/Normal-Detail5/Review9`）で9機とも合格。

## 2026-12-27 追記：通常6機を収納途中の交差を減らした版へ差し替え

- 00・07・14・20・112・225 の `normalBodyWip` の VRM と `transformWip` の動画を差し替えた。出典は CharacterVRMs `claude-training` の `WIP17-FitStudy/Clear-6/Models/`（develop へは PR 14 で収録）。形・立ち姿は同じなので PNG と JSON は変えていない。
- `tools/compress-media.mjs` の変換と検査で圧縮（VRM は法線の誤差 0.39 度以下・ウェイト 0、動画は SSIM 0.992 以上）。
- `armedBodyWip` 直下に残っていた重複 PNG 7枚（各機フォルダーの中と同じ中身・未追跡）を User の了承を得て削除した。
- 残り：途中の交差は減っただけで、まだ残っている。

## 2026-12-27 追記：通常6機を通り道をふくらませた版へ差し替え

- 00・07・14・20・112・225 の `normalBodyWip` の VRM と `transformWip` の動画を、User が見た目を確かめた版へもう一度差し替えた。出典は CharacterVRMs `claude-training` 7ae65896 の `WIP17-FitStudy/Clear-6/Bump/Models/`（develop へは PR 15）。変わったのは `CoreDeploy` の動きだけなので PNG と JSON は変えていない。
- 圧縮と検査は `tools/compress-media.mjs`（VRM は法線の誤差 0.39 度以下・ウェイト 0、動画は SSIM の下限 0.985 を通過）。
- 残り：扉の腕が側面外装を通り抜ける所は残っている。

## 2026-12-27 追記：通常7機を作り込みと交差を減らした版へ差し替え

- 05・06・82・89・93・189 と 755IU LR3 の `normalBodyWip` の VRM・PNG と `transformWip` の動画を差し替えた。出典は CharacterVRMs `claude-training` の `WIP17-FitStudy/Clear-16/Bump/Models/` と `Clear-755/Models/LR3/`（develop へは PR 17）。前回の6機と合わせて13機。
- 表面の画像（Detail16 の作り込み）が付いたので、PNG と動画は画像の色で描き直した。JSON は変えていない。
- 189・89 は座標だけをほかのメッシュと共有する部品があり、`tools/compress-media.mjs` が止まっていた。共有する属性を組ごとに複製するよう直し、テストを1件足した。検査の下限は変えていない。
- VRM は法線の誤差 0.39 度以下・ウェイト 0、動画は SSIM 0.992 以上、PNG は QuickPNG の tinize（RGB 各6bit）。公開対象の合計は 824.8 MB（相談の目安は 850 MB）。
- 残り：755IU の ID1・LD1・LE2・LR1 は、交差の計算の結果が出てから。途中の交差は減っただけで、まだ残っている。

## 2026-12-27 追記：755IU の残り4機を差し替え

- ID1・LD1・LE2・LR1 の `normalBodyWip` の VRM・PNG と `transformWip` の動画を差し替えた。出典は CharacterVRMs `claude-training` 7887a4d5 の `WIP17-FitStudy/Clear-755/Bump/Models/`（develop へは PR 18）。先の13機と合わせて17機。JSON は変えていない。
- VRM は法線の誤差 0.38 度以下・ウェイト 0、動画は SSIM 0.996 以上。公開対象の合計は 827.0 MB。
- 残り：途中の交差は 9〜11% 減っただけで、まだ残っている。
