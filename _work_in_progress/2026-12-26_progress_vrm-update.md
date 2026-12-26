# 3D モデル（VRM）の更新と追加（2026-12-26）

作業場所は User の Windows の作業コピー、ブランチは `develop`。**未コミット**（コミットは User が行う）。モデルの出典は `100BeautiesLab-CharacterVRMs` の `claude-training` `b51ce3e`。

## 変えたもの

- ナンバーテールズのコアフォルダ 7 体（5・23・49・57・58・75・85）：`VRMs/DB_Primary/corefolderWip/` の `.vrm` とサムネイルを差し替え。6 番は同じ内容なので変更なし。
- アンオースドロジカの武装姿：登録済み 13 機を差し替え、93・124・280・381・382・755IU の LR3・ID1 を追加。
- アンオースドロジカの通常姿：182 を差し替え、82・89・93・124・189・225・280・381・382 と 755IU の 5 機を追加。
- `db_PrimaryMobs.json`：新しく置いた 14 機のレコードへ `VRMs` を追加。ほかの項目と `Progress` は変えていない。

「AI生成」「進捗」は、フィールド宣言（`corefolderWip_VRMPath` / `normalBodyWip_VRMPath` / `armedBodyWip_VRMPath` の `isAIGeneration` / `isWIP`）で付く。レコードごとの印は足していない。

## 残り

- 武装姿の 82・89・189・225・755IU の LE2・LR1・LD1 は作り直し中のため未追加。00・06・ID1 は現行版を置いたが、見直し案を検討中。
- 武装姿の動画（`armedMotionWip_MP4Path`）、WIP 画像（`mechaWip_PNGPath`）、`181-182-dock.glb` は前の形のまま。
- GitHub Pages の公開サイトは 1 GB が上限。今回の版で管理対象は約 973 MB。次にモデルを足す前に、置き場か容量の見直しが要る。
