# DB 名の接頭辞による Index 定義の共有（2026-12-30）

本体ローカル main / `develop`。比較元は `61456f4d`。アンオースドロジカで Mobs 系 DB を増やすときに、同じ Index とバッジの定義を複製せずに済むようにした。

## 変更範囲

- [作品別 typedef](../data/Works_UnauthedLogica/DataBases/db_type.json) の 4 定義が等しいことを確認し、`$IndexDef_Mobs*` に集約した。個別レコードとカタログは変更していない。
- `lib/data-common.js`、`lib/graph/graph-model.js`、`pages/characters.js`、`pages/relations.js` で完全一致 → 末尾 `*` の最長前方一致 → 作品既定の順に選ぶ。仕様は [§3.5.1](../docs/schema-meta-processing.md#35-indexdef) に記載した。
- `pkg/cloudflare/worker.js` と `scripts/migrate.mjs` は同じ関数で DB 固有定義を選ぶ。Node.js（MCP を含む）・Python・C# のクライアントと各 README、[API](../docs/api-sw-spec.md)・[クライアント仕様](../docs/pkg-client-libraries.md)、CHANGELOG、AGENTS と生成物を更新した。
- `tests/` の per-DB、Cloudflare、スキーマ、Node.js、キャラシート URL・UI の計 6 ファイルで動作を検証した。

## 検証結果

- Mobs7274・Mobs72TS・Mobs755・Mobs72IUS の 89 件は Logic、Primary・PrimaryHuman の 101 件は Model。全 190 件の D1 索引値とバッジ本体が変更前と一致した。
- `npm test` は既定並列で時間超過 2 件・経路描画の速度超過 1 件。`npm test -- --maxWorkers=3` は閾値を変えず 101 ファイル 1,873 件成功。指示書同期・キー順（33 ファイル 1,547 件）・差分の空白検査も成功。
- Python と C#（.NET 10 / System.Text.Json）で 6 DB と未登録の Mobs 接頭辞を検査。Cloudflare 移行は `--dry-run` で確認した。
- ローカル Edge、SW 制御下で各 3 回再訪した中央値。括弧内は SW 発リクエスト数の中央値。CPU 計測は別の 1 回で、Index 解決の関数に当たったサンプルは各ページ 0〜5 回だった。

| ページ | 変更前 | 変更後 |
| --- | ---: | ---: |
| NumberTales/Primary 初期化 | 698.8 ms（103） | 711.7 ms（103） |
| NTS 相関図の描画完了まで（aria-busy 解除） | 1,141 ms（16） | 1,055 ms（16） |
| UAL-74x141 の複合直リンク初期化 | 399.8 ms（56） | 464.3 ms（56） |

## 残作業

相関図の描画完了は変更前後とも 1 秒の目標を超えた。キャラシートは双方 1 秒未満で、直リンクでは同じ機体を表示した。公開環境への反映は未実施。下流でワイルドカードを採用する場合は先に読み取り側を更新する。
