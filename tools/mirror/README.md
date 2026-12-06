# tools/mirror — 誕生日カレンダーの Drive ミラー

スマホ版の誕生日カレンダー（claude.ai のアーティファクト）が読む、Google ドライブ上の
`100beautieslab-creations-events.json` を更新するためのスクリプト群。外部依存なし・Node 18+。

```bash
node tools/build-calendar-ics.mjs                                   # ICS を生成（gitignore 対象）
node tools/mirror/convert-ics-to-events.mjs calendar/100beautieslab-creations.ics _events.json
node tools/mirror/drive-mirror-upload.mjs --check --folder <folderId>     # 疎通確認
node tools/mirror/drive-mirror-upload.mjs --file _events.json \
  --name 100beautieslab-creations-events.json --folder <folderId> --prune
```

- `convert-ics-to-events.mjs`: ICS → `{generatedAt, count, events[{month,day,cat,icon,name,label,work,db,note}]}`（minified）。BEGIN/END の件数不一致や `END:VCALENDAR` 欠落は `CORRUPT` で終了（終了コード 3）。
- `drive-mirror-upload.mjs`: サービスアカウント（JWT）で Drive の**既存ファイルの中身だけ**を差し替える。events が同一なら `ACTION skip`。差し替え後は再ダウンロードして SHA256 を照合する（`VERIFY OK`/`FAIL`）。`--prune` は同名の旧コピーをゴミ箱へ。新規作成はしない（サービスアカウントは保存容量を持たないため。対象名のファイルは Drive 側で1回作っておく）。
- 鍵は環境変数 `GDRIVE_SERVICE_ACCOUNT_KEY`（JSON 全文）か `GDRIVE_SERVICE_ACCOUNT_KEY_FILE`（鍵ファイルのパス）で渡す。**鍵をリポジトリ・ログ・チャットに置かない。**
- 本文を LLM が書き写して Drive へ送る経路は使わない（文字化けの実績あり）。必ずこのスクリプトで送る。
