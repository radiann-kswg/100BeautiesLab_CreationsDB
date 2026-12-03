# Issue #87・#88 の addon-ai-tag 取り込み確認

## 目的

sub3 で対応した NumberTales の外見修正と AIHints を、sub1 の `addon-ai-tag` に取り込む。

## 取り込み結果

- sub3 の外見修正は PR #89 の `7dca05f3`、AIHints の再同期は PR #90 の `82ad12db` まで確認した。
- PR #90 が `origin/addon-ai-tag` の `3aecf55f` にマージ済みだったため、sub1 の `addon-ai-tag` を `302a481c` から同コミットへファストフォワードした。検証中にマージされた自動再同期 PR #92 も取り込み、`a04f2c3a` でリモートと一致した。
- 変更ファイルは NumberTales の `db_Primary.json` と `db_SemiPrimary.json`。NTS-36・63・333 の `AppearanceDetail` は PR #89 と一致し、修正した特徴が人型とコアフォルダのタグ・プロンプトに含まれている。PR #92 のデータ変更は AIHints 内に留まることを照合した。

## 検証

- ロックファイル指定の Vitest 5.1.2 で 104 ファイル・1880 テスト成功、1件スキップ。
- `data:order:check`、`agents:check`、`roleplay:check`、`sync-numbertales-art.mjs --check` は差分ゼロ。3件の AIHints 構造的再同期も dry-run で差分ゼロ。
- GitHub Actions の AIHints 構造的再同期と Notify AI Dataset Repo は成功。

## 後続の反映

- PR #89 は `develop` の `d5cdca68` にマージ済み。
- Issue #87 は NTS-36・63 の左側の特徴が両ブランチに揃ったのを確認し、耳の高さの確認結果とともに報告して完了としてクローズした。 [完了コメント](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/87#issuecomment-7367921719)

[Issue #87](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/87) · [Issue #88](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/issues/88) · [PR #89](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/pull/89) · [PR #90](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/pull/90) · [PR #92](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/pull/92)
