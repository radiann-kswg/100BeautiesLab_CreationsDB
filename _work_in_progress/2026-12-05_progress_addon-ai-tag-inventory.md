# `addon-ai-tag`: 現状確認・進捗ログ棚卸し・AI_Optout 三値化（案A）の取り込み手順（2026-12-05）

> **2026-12-09 確認**。三値化と Worker の `AI_Unready` 判定を含む `03da354a` で Worker デプロイ、R2/D1 同期、AIHints 投入、許可表公開が成功。継続事項は [AIHints 残課題台帳](./2026-07-14_progress_addon-ai-tag-log-inventory.md#2026-12-09-の再開点) を参照。 [Cloudflare の実行](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/actions/runs/48227777086)
>
> 2026-12-05 当時は `sub1`（`addon-ai-tag`）で実施し、push を待っていた。
> User の了承を得て、develop（`f061cc62`）の取り込みマージ（衝突 2 ファイルを両側残しで解消）、PR #106 のクローズ、ログ 3 件の退避と台帳更新、案A の addon 側実装を行った（下記「追記」）。push は CreationsAI の修正が入ってから。

## 1. 現状（2026-12-05 15時台 JST 実測）

| 項目 | 状態 |
| --- | --- |
| `sub1` | `addon-ai-tag` @ `6ca7f0c0`（Merge branch 'develop'）。作業ツリーはクリーン、`origin/addon-ai-tag` と一致 |
| `origin/develop` との差 | `git rev-list --left-right --count origin/develop...addon-ai-tag` = **0 / 360**。`origin/develop` の `a7e94590`（ガイドライン回り整備）まで取り込み済み |
| `main`（develop）の未 push | `df8c0327`（進捗ログ更新）と `d5df93ad`（**AI オプトアウト設定整備**。DB・カテゴリ・フィールドの `AI_Optout` を `null` 化）の 2 件。加えて案A の develop 側実装（`tools/patch-appearance-detail.mjs`・テスト 2 本）が未コミット |
| 未マージの PR | [#106 AIHints: 構造的再同期（自動生成）](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/pull/106)（12/04 作成、`addon-ai-tag` 向け）。**中身は整形だけ**（`db_Primary` / `db_PrimaryHuman` / `db_SemiPrimary` を JSON として比較すると、AIHints もそれ以外も差分 0）。develop 側で 1 行に詰めた `MotifCommentaries` を再同期ツールが展開し直している |

### CreationsAI へ流れる経路

1. `develop` の変更を `sub1`（または `main`）で `addon-ai-tag` へ一方向マージ → push
2. push を受けて `addon-ai-tag` で次の 3 つが動く
   - `cf-api-sync.yml`: Worker デプロイ → R2/D1 同期 → AIHints 投入（`migrate-aihints.mjs`）→ AI 許可表の公開（`build-ai-image-policy.mjs`）
   - `aihints-structural-resync.yml`: 構造ソースが変わっていれば自動 PR（#106 のような）
   - `notify-ai-dataset.yml`: CreationsAI へ通知
3. CreationsAI は `creations-db` サブモジュールで `addon-ai-tag` を追跡し、通知と毎朝 6:00 JST の `sync-dataset.yml` でデータセットを再生成

> `develop` だけを push すると `cf-api-sync.yml` の `migrate.mjs` が AI 許可表を無効化し、`addon-ai-tag` が再公開するまで AI 本文 API が 503 になる。**`develop` と `addon-ai-tag` は続けて push する**（12/04 の VRM 登録と同じ運用）。

## 2. 進捗ログの棚卸し（`addon-ai-tag` が絡むもの）

### 2-1. 済み（退避候補）

| ログ | 根拠 |
| --- | --- |
| `2026-12-03_progress_sub1-addon-issues-87-88.md` | PR #89/#90/#92 取り込み済み、Issue #87 クローズ済み。未完了なし |
| `2026-12-04_progress_corefolder-wip-vrms.md` | `c1c6e131` → `8acc4cf9` で両ブランチへ着地・push 済み。未完了なし |
| `2026-12-03_progress_issues-87-88-appearance.md` | 87/88 の外見修正は両ブランチ着地。Issue #88 は OPEN のまま（光輪の英語表記などの作者確認）なので、Issue 側で追う形にして退避可 |
| `2026-08-08_progress_aihints-refactor.md` | 残りは「実地実行が未検証」系だが、その後の `cf-api-sync` 本番 run（`--clean` 付き D1 投入・`migrate.mjs` 本体）が 11/20 以降すべて成功している（`2026-11-20_progress_appearance-policy-tools.md` の run 記録）。`--apply-vision-results` の実データ未検証だけを台帳へ移して退避可 |
| `2026-08-14_progress_aihints-resync-gate-test.md` | テスト修正は着地済み。残る「Num 64 の `palette_priority` が旧割り当て」と「本ログ未コミット」は要確認（下記 2-3） |

### 2-2. 未完（継続）

| ログ / 台帳項目 | 残り |
| --- | --- |
| 台帳 A1（`natural_language_description`） | 実測で **全 DB の `common.natural_language_description` が null**（NT Primary 93/93、SemiPrimary 11/12、SelfSecondary 5/7、獣爾騎兵 6/6、豹変系女子 11/11、PrimaryHuman 2/2）。創作判断が要る枠 |
| 台帳 A6（`migrate-aihints.mjs` のカテゴリ単位 opt-out） | 未実装のまま。SelfSecondary に AIHints が入ったため「latent」ではない。ただし Worker 側は AI 許可表（`build-ai-image-policy.mjs` がカテゴリ単位も判定）で落とすので、配信は止まっている。D1 に行が入る多層防御の穴として継続 |
| 台帳 A7 / A9 / A11（develop 所有ファイルの負債） | いずれも develop で未対応を確認（`extract-enum-lists-to-dictionaries.mjs` のシェバン残存、`tests/cloudflare-search-errors.test.js` に prefix 検出なし、`pkg/nodejs` の `_Secondaries` マッチャ別実装） |
| 台帳 A8（`CLASS_NAMES_EN`） | User 判断待ち（変化なし） |
| `2026-09-06_progress_aihints-seed-semiprimary-selfsecondary.md` | 視覚 TODO が SemiPrimary 19 件・SelfSecondary 19 件残る（当時 47 件）。`#444` の NLD 問題、CreationsAI Issue #1 への報告 |
| `2026-11-19_progress_aihints-shauer-sinister.md` | 巳刻カミツの束縛形態（User 入力）、創作判断枠、下流（GeneratorsAI / ShapeChangerAI の `forms` キー固定、CreationsAI manifest、下流の除外リスト） |
| `2026-11-24_progress_issue63-image-costume-map.md` | 44・66・85 のハロウィン画像の User 確認、衣装セレクタ未実装（Issue #63 OPEN）。PR とサブモジュール更新は着地済みか要確認 |
| `2026-11-30_progress_ai-content-policy.md` | 下流 2 リポジトリ（Framework / SecondaryWorksDB）の除外リスト判断 |

### 2-3. 古くなった記述・食い違い

1. **台帳の状態一覧が 2026-07-29 のまま**（`2026-07-14_progress_addon-ai-tag-log-inventory.md`）。
   - A2「`TODO: marking placement` 4 件」→ 実測 **0 件**。完了扱いにできる
   - A3「AIHints 92 件 / 未保持 13 件」→ 実測 NT Primary **93 / 103 件**（PrimaryHuman 分離で母数も変化）。他作品・他 DB にも AIHints が入った（SemiPrimary 12・SelfSecondary 7・PrimaryHuman 2・獣爾騎兵 6・豹変系女子 11）
   - A6 の「`#DB_Secondary` のみ・latent」→ SelfSecondary の D-Vines カテゴリもあり、実データ投入済み
2. **`README.md` の「本ブランチ固有の進捗ログ」表に載っていない addon 固有ログが 3 件**: `2026-08-14_progress_aihints-resync-gate-test.md` / `2026-11-24_progress_issue63-image-costume-map.md` / `2026-12-03_progress_sub1-addon-issues-87-88.md`
3. **共有ファイルの分岐**: `2026-07-25_remaining-task.md`（母艦）を addon 側で T-31 完了へ書き換えており、develop 側は「部分完了」のまま。README の方針（母艦に AIHints 固有項目を書かない）に反する形で分岐が残っている。develop 側にも同じ追記を入れるか、addon 側を develop にそろえる
4. **母艦 T-10 の実測値**が 07-29（0 / 116）のまま。現在は 0 / 360
5. `2026-08-14_progress_aihints-resync-gate-test.md` に「本ログ未コミット」とあるが、addon には既にコミットされている（記述が古い）
6. `2026-11-28_progress_numbertales-human-db-split.md`（develop 由来）の「addon-ai-tag へマージする際、4 レコードの AIHints が新 DB 名で引けるか確認」は、`.completed/2026-11-28_progress_addon-merge-human-db-split.md` で確認済み（PrimaryHuman に AIHints 2 件）。develop 側ログへ完了を返す

### 2-4. 整理案

1. 2-1 の 4〜5 件を `.completed/` へ退避し、README の退避履歴に追記（`.completed/` は Git 管轄外）
2. 台帳（`2026-07-14_...log-inventory.md`）の状態一覧を本日の実測へ更新（A2 クローズ、A3・A6 の数字と範囲を更新）。2-2 の各ログの残りを台帳へ集約するかは User 判断
3. README の addon 固有ログ表に 2-3 の 2. の 3 件を追加
4. 母艦の分岐（2-3 の 3.）は develop 側で T-31 を完了へ直すのが筋（main の担当）。addon 側では触らない
5. PR #106 は**マージせずクローズ**を推奨（意味の変化がなく、マージすると develop の書式と食い違い、次の取り込みマージで同じ差分が往復する）。再発防止として、再同期 workflow が「JSON として同一なら PR を作らない」ようにするのが根本対応（別タスク）

## 3. AI_Optout 三値化（案A）で `addon-ai-tag` 側に要る変更

main の計画（`develop` の `2026-12-05_progress_ai-optout-trit.md`、未 push）に、`sub1` で実コードを読んだ結果を足したもの。

### 3-1. 変更が要る箇所

| ファイル（addon 固有） | 現状 | 案A での変更 |
| --- | --- | --- |
| `pkg/cloudflare/scripts/build-ai-image-policy.mjs` L189 付近 | `flags.every(flag === undefined \|\| flag === false)`。作品・DB・カテゴリの `null` はレコードごと**不許可** | `Works_Hidden` / `DB_Hidden` / レコード `AI_Optout` は今までどおり厳格。作品・DB・カテゴリの `AI_Optout` は `true` だけ不許可にし、`null` ならそのレコードの画像を `discouraged` に入れる |
| `tests/cloudflare-ai-image-policy.test.js` L308 | `it.each([null, 'false', 0])('DBの不正なAI_Optout宣言を許可しない')` が DB の `null` を拒否と期待 | `null` を外し、「DB・カテゴリの `null` は許可＋`discouragedPaths` に載る」テストを足す（`'false'` / `0` の拒否は残す） |
| `tools/patch-aihints.mjs` の参照画像選定（L573 `skipDesignReference`） | フィールド単位の `resolveAssetAIOptout` だけを見る。DB・カテゴリの `null` は代表参照から外れない | DB・カテゴリが `null` のレコードの画像も代表参照に選ばない（Worker の `discouragedPaths` と判定をそろえる） |
| `docs/aihints-spec.md` §（migrate の手順・L217〜228）、`docs/ai-hints-usage.md` L208・L285 | 「`AI_Optout=true` をスキップ」「`#DB_UnprocessedSecondary` は `AI_Optout: true`」 | `null`（非推奨・利用可）の定義を追記。`#DB_UnprocessedSecondary` は `null` になるが `DB_Hidden: true` で引き続き対象外、と書き直す |

変更不要（`=== true` だけ拒否で案A と一致）: `migrate-aihints.mjs` L116、`patch-aihints.mjs` の DB・カテゴリガード（L520・L4164・L4224・L4641）、Worker `ai-image-policy.js` のレコード判定（L166）、`tools/sync-numbertales-art.mjs` L132。

### 3-2. 順序（壊さないための並び）

1. **CreationsAI を先に**（`master` へ PR）。今の `getImageRecordPolicy` は DB・カテゴリの `null` で例外停止する。`notify-ai-dataset.yml` は `addon-ai-tag` の push で即座に通知するので、毎朝 6:00 を待たずにビルドが止まる
2. **develop**（main 担当）: 案A の実装・docs・CHANGELOG・データ（`d5df93ad` を含む）を作業ブランチ → PR → User がマージ。**まだ push しない**
3. **sub1**: `git fetch` → `addon-ai-tag` に `origin/develop` を一方向マージ → 3-1 の変更を同じ作業で入れる（マージ直後は Worker の許可表が DB の `null` を拒否するので、変更を入れないと FLI 等は除外のまま＝安全側には倒れる）
4. `sub1` で `npm test -- --dir tests`・`npm run data:order:check`・`agents:check`、`patch-aihints.mjs --resync-structural` と `build-ai-image-policy.mjs` の dry-run で、新たに許可・非推奨になるレコードと画像の数を確認
5. User の承認を得て `develop` → `addon-ai-tag` の順に続けて push（`cf-api-sync` の Worker デプロイ・R2/D1 同期は外部書き込みなので承認が要る）
6. Actions（cf-api-sync / 構造再同期 / Notify）と CreationsAI の再ビルド成功、本番 `/api/ai/*` で FLI の非推奨画像が `reference_images` に出ないことを確認

### 3-3. User に確認したいこと（sub1 側）

- PR #106 をクローズしてよいか
- 2-4 の退避・台帳更新を `sub1` でコミットしてよいか（案A の取り込みマージと同じ回にまとめるか、先に別コミットにするか）
- `patch-aihints.mjs` の代表参照で、DB・カテゴリの `null` も外す（3-1 の 3 行目）方針でよいか

## 影響範囲（このログ作成時点）

- 本ファイルのみ（新規・未コミット）

## 追記: 実施内容（2026-12-05）

- develop（`f061cc62`。案A のデータ・`pkg/ai-image-policy.mjs`・docs を含む）を `addon-ai-tag` へマージ。衝突は `CHANGELOG.md` と `_work_in_progress/README.md` の 2 ファイルで、どちらも develop の 2026-12-05 分を上、addon 固有分を下にして両側を残した。
- PR #106 をマージせずクローズ。
- 2-1 のうち addon 固有の 3 件（`sub1-addon-issues-87-88` / `aihints-refactor` / `aihints-resync-gate-test`）を `.completed/` へ退避。develop 由来の `issues-87-88-appearance` / `corefolder-wip-vrms` は、取り込みマージで衝突しないよう develop 側で退避する（main の担当）。
- 台帳の状態一覧を更新（A2 クローズ、A12 `--apply-vision-results`・A13 Num 64 の配色・A14 整形だけの自動 PR を追加）。
- 案A の addon 側: `build-ai-image-policy.mjs` で作品・DB・カテゴリの `AI_Optout: null` を許可＋`discouragedPaths` に変更。`tests/cloudflare-ai-image-policy.test.js` と `tests/patch-aihints.gates.test.js`（`null` を許す型検査・未整理二次創作 DB は `DB_Hidden` で除外）を新仕様へ追従。`patch-aihints.mjs` は変えない（代表参照からの除外は配信時に Worker が `discouragedPaths` で行い、User の「有力候補から外れる形ならよい」に合う）。

## 追記: Worker の許可表に Progress（AI_Unready）判定を追加（2026-12-05）

- 背景: 案A の反映後、Worker の許可表は Progress を見ておらず、CreationsAI が外している進捗未成熟のレコードを AI API が返していた。User 判断で CreationsAI と同じ基準にそろえる（「Worker の許可範囲は今のまま」の方針は撤回）。
- 変更: `build-ai-image-policy.mjs` に `progressUnreadySet()`（CreationsAI の `buildProgressUnreadySet()` と同じ規則）を追加。`AI_Unready` な Progress のレコードを `records.allowed` から外し、自分の画像・VRM も許可しない。参照先の画像へは権利の拒否だけを伝える。
- 実データの差分: 外れるレコード 356 件（null DB の 152 件＝運命線探偵 54・UL Primary 98、既存の 204 件＝NT SelfSecondary 119・SemiPrimary 48 ほか）、新たに許可されるものは 0。画像 491 → 477（14 枚はすべて外れたレコード自身の画像で、公開中のレコードと共有する画像は無いことを確認）、参照 501 → 486。`sync-numbertales-art.mjs --check` は更新 0 件。
- 検証: `npx vitest run --dir tests` 2109 passed / 1 skipped。
- 当時の確認待ちだったコミット・push・Cloudflare 反映は、2026-12-09 に成功を確認。
