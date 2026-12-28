# 通常形態 11・30・280 を、扉まわりの交差を減らした版へ差し替え（2026-12-28）

作業場所は User の Windows の作業コピー、ブランチは `develop`。**未コミット**（コミットは User が行う）。出典は `100BeautiesLab-CharacterVRMs` の `WIP17-FitStudy/Normal-Detail5/ServiceLite/Models`。User が「今の版より弱くならないこと」を基準に採用を決めた。

- `VRMs/DB_PrimaryMobs7274/normalBody/` の 3 機：VRM とサムネイルを同名で差し替え。軽量化後は 9.79／10.52／20.62 MB（法線の誤差 0.39 度以下、ウェイト誤差 0）。骨・動き・メタ情報は前の版と同じ。
- `MP4s/DB_PrimaryMobs7274/transform/` の 3 本：撮り直して同名で差し替え。2.00／1.56／2.43 MB（SSIM 0.9937 以上）。
- `Images/DB_PrimaryMobs7274/mecha/` のメカ図：通常形態を写した図を撮り直した。見た目の変わらない図は、前と同じファイルのまま。
- JSON は変えていない。
