/**
 * patch-aihints.mjs
 *
 * AIHints（二層構造 common / forms）の **scaffold（雛形）** を、
 * 対象 DB の各レコードへ後付けで挿入する自動パッチツール。
 *
 * 目的:
 * - `AIHints` が未付与のレコードに対し、`db_type.json($Def_AIHints)` の二層構造に沿った
 *   骨組みを差し込み、User が編集すれば即運用に乗せられる状態を用意する。
 *
 * 設計原則（重要 / copilot-instructions.md 準拠）:
 * - **創作内容の自動生成はしない。** タグ・台詞・キャラ性の文章などは生成せず、
 *   `TODO: ...` プレースホルダ文字列として挿入する。User が手動で書き起こすこと。
 *   `--suggest` 指定時は、TailsUnit / GenderType / Character 等の**既存フィールドの変換・翻訳**
 *   だけを行い、視覚情報が必要な項目は TODO または翻訳ヒスト形式で残す（創作生成ではない）。
 * - 既存フォーマット（インデント / キー順 / コメント無し JSON）を破壊しないよう、
 *   JSON.parse/stringify ではなく **テキスト挿入** で実装する。
 * - 画像 URL は `Images.corefolder_PNGPath` / `Images.arts_PNGPath` から組み立て、
 *   実ファイルが無い場合は `reference_images: null` を採用。
 * - 既に `AIHints` を持つレコードはデフォルトでスキップ（`--force` で上書き再生成可）。
 *
 * CLI 使い方:
 *   node tools/patch-aihints.mjs --work NumberTales --db Primary --records 41-60
 *   node tools/patch-aihints.mjs --work NumberTales --db Primary --records 41,42,47 --apply
 *   node tools/patch-aihints.mjs --work NumberTales --db Primary --all --apply
 *
 * 既定は dry-run。書き込みには `--apply` が必須。
 * `--force` で既存 AIHints を上書き（要注意）。
 * `--suggest` で既存フィールドから候補値を半自動導出（詳細は printHelpAndExit 参照）。
 *
 * 想定 DB:
 * - `data/Works_<work>/DataBases/db_<db>.json`
 * - 形態キーと索引キーは作品の `db_type.json`（`$VersDef.$Def_AIHintsForms` / `$IndexDef`）から解決する。
 *   `corefolder` を宣言する作品（NumberTales）は上記の TODO 雛形を使い、宣言しない作品
 *   （獣爾騎兵 / 豹変系女子）は雛形を経由せず構造ソースから直接組み立てる（buildSeedAihints）。
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
// 索引キーの解決は D1 投入（migrate-aihints.mjs）と同じ関数を使い、ログ・--records と idx_value を揃える
import { resolveIdxKey } from '../pkg/cloudflare/scripts/migrate-common.mjs';
import {
    collectEnrichLinkFields, collectDeclaredTopLevelKeys, enrichRecordFromLinks,
} from './build-roleplay-prompts.mjs';
import { isAIGeneratedAsset, parseDbCrossLinkPath } from '../pkg/ai-image-policy.mjs';

// ────────────────────────────────────────────────────────────────────────────
// 定数 / パス解決
// ────────────────────────────────────────────────────────────────────────────

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');

/** 公開 URL の baseオリジン（CNAME） */
const PUBLIC_ORIGIN = 'https://database.numbertales-radiann.net';

/**
 * JSON を読む。欠損・不正は null（メタ欠損時にチェックをスキップする既存の耐性設計に合わせる）。
 * @param {string} p
 * @returns {any|null}
 */
const readJsonOrNull = (p) => {
    try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; }
};

/**
 * カタログ直下の DB エントリを優先し、旧データの入れ子も解決する。
 * @param {any} node
 * @param {string} key  `#DB_<DbName>`
 * @returns {any|null}
 */
function findDbEntry(node, key) {
    if (!node || typeof node !== 'object') return null;
    if (node[key]) return node[key];
    for (const v of Object.values(node)) {
        const hit = findDbEntry(v, key);
        if (hit) return hit;
    }
    return null;
}

// ────────────────────────────────────────────────────────────────────────────
// 作品別スキーマの解決（索引キー / 形態キー）
// ────────────────────────────────────────────────────────────────────────────

/**
 * 作品別 typedef（`data/Works_<work>/DataBases/db_type.json`）を読む。
 * @param {string} work
 * @returns {Record<string, any>} 欠損・不正時は {}
 */
function loadWorkType(work) {
    return readJsonOrNull(path.join(REPO_ROOT, 'data', `Works_${work}`, 'DataBases', 'db_type.json')) ?? {};
}

/** loadImageFields() の結果。CLI 1 回の実行中は不変なので作品ごとに 1 度だけ読む。 */
const imageFieldsCache = new Map();

/**
 * 作品の画像フィールド定義（グローバル `data/db_type.json` と作品 `db_type.json` の `Images.$type` を合流したもの）を返す。
 * AI 生成物の印（`isAIGeneration` / `Images_AIGeneration`）の判定に使う。
 * @param {string} work
 * @returns {object[]}
 */
function loadImageFields(work) {
    if (!imageFieldsCache.has(work)) {
        const fieldsOf = (type) => (type?.$DefType ?? [])
            .filter((entry) => entry?.hashTag === 'Images')
            .flatMap((entry) => (Array.isArray(entry.$type) ? entry.$type : []));
        imageFieldsCache.set(work, [
            ...fieldsOf(readJsonOrNull(path.join(REPO_ROOT, 'data', 'db_type.json'))),
            ...fieldsOf(loadWorkType(work)),
        ]);
    }
    return imageFieldsCache.get(work);
}

/**
 * レコードの索引値を引くドットパス（例: `Num` / `BeastType.Beast` / `Drc`）を返す。
 * 索引が `Num` でない作品（獣爾騎兵・豹変系女子など）を `record.Num` 決め打ちで素通りさせないため。
 * @param {string} work
 * @param {string} db
 * @returns {string}
 */
export function resolveRecordKeyPath(work, db) {
    const type = loadWorkType(work);
    return resolveIdxKey(type[`$IndexDef_${db}`] ?? type.$IndexDef);
}

/**
 * 作品が宣言する AIHints の形態キーを宣言順で返す（`$VersDef.$Def_AIHintsForms`）。先頭が既定形態。
 * 形態構造は作品ごとに違うため、ツールへ作品名の分岐を持たずスキーマから解決する。
 * @param {string} work
 * @returns {string[]} 未宣言なら []
 */
export function loadAiFormKeys(work) {
    const defs = loadWorkType(work).$VersDef?.$Def_AIHintsForms?.$DefType;
    return Array.isArray(defs) ? defs.map((d) => d?.hashTag).filter((k) => typeof k === 'string') : [];
}

// ────────────────────────────────────────────────────────────────────────────
// CLI 引数のパース
// ────────────────────────────────────────────────────────────────────────────

/**
 * @typedef {Object} CliOptions
 * @property {string} work        作品名（例: "NumberTales"）
 * @property {string} db          DB 種別（例: "Primary"）
 * @property {Set<number>|null} records 対象 Num の集合（null は全レコード）
 * @property {boolean} apply      true なら実書き込み（既定は dry-run）
 * @property {boolean} force      true なら既存 AIHints を上書き
 * @property {boolean} suggest    true なら既存フィールドから候補値を導出して埋める（半自動モード）
 * @property {boolean} fixRefs    true なら既存 AIHints の reference_images だけを再構築（タグは保持）
 * @property {boolean} fillTodos   true なら JSON から導出できる TODO 項目を補完（色・視覚系は対象外）
 * @property {boolean} upgradeSchema  true なら既存 AIHints に不足している新スキーマフィールド（silhouette_notes / immutable_constraints / negative_keywords / work_common / alt_modes）を追加する。既存タグ・テキスト類は一切変更しない
 * @property {boolean} migrateSilhouetteStructure  true なら既存 `silhouette_notes: #String[]` を `{ body_description, attached_items }` 構造へ機械分類で移行する
 * @property {boolean} rewriteCorefolderNld  true なら corefolder.natural_language_description を球体本体テンプレで再生成する（humanoid 衣装語を排除）
 * @property {boolean} forceRewriteNld  true なら既に確定済みのテンプレ風 NLD も上書き対象にする
 * @property {boolean} genVisionTasks  true なら視覚 TODO のあるレコードの画像リストを .cache/vision-tasks.json に出力して終了
 * @property {boolean} forceDestructive  true なら人が書いた内容があっても --force の全面上書きを許可する
 * @property {boolean} resyncStructural  true なら構造由来の部分だけを再同期する（人の手仕上げは残す）
 * @property {boolean} applyColorPalette  true なら DB の ColorPalette から palette_priority を機械導出する
 * @property {boolean} forcePalette  true なら既存の palette_priority 確定値も上書きする
 * @property {boolean} applyVisionResults  true なら .cache/vision-results.json の解析結果を AIHints の視覚 TODO に適用
 * @property {Map<number,Object>|null} visionResultsMap  applyVisionResults 時に main() が注入する Map<num, VisionResult>
 * @property {boolean} applyAppearanceDetail  true なら `AppearanceDetail`（構造化フィールド）を正として AIHints の AI タグ系を再構築する。
 *   詳細は buildAihintsFromAppearanceDetail 参照
 * @property {boolean} forceAiOptout  true なら db_meta.json の `AI_Optout: true` ガードをバイパスする（緊急時のみ）
 * @property {boolean} includeAiUnready  true なら `$EnumDef_Progress` で `AI_Unready` と宣言された
 *   進捗段階（未着手・仮公開・制作中・更新停止・二次創作向け等）のレコードも scaffold の対象に含める。
 *   既定 false = 未成熟な段階はスキップ（docs/ai-hints-usage.md §7）。
 *   `forceAiOptout`（権利上の可否のバイパス）とは**別軸**のフラグである点に注意
 * @property {Array<any>|null} secondaryDefs  `db_meta.json` の `_Secondaries` 配列そのもの。main() が注入し、
 *   レコード単位の解決は findSecondaryDef() が行う（AI_Optout と _Commons を 1 回の解決から取るため）
 * @property {any|null} dbCommons  `db_meta.json` の DB レベル `_Commons`。main() が注入
 * @property {boolean} verbose    詳細ログ
 */

/** @returns {CliOptions} */
function parseArgs(argv) {
    const opts = {
        work: 'NumberTales',
        db: 'Primary',
        records: null,
        apply: false,
        force: false,
        suggest: false,
        fixRefs: false,
        fillTodos: false,
        upgradeSchema: false,
        migrateSilhouetteStructure: false,
        rewriteCorefolderNld: false,
        forceRewriteNld: false,
        genVisionTasks: false,
        forceDestructive: false,
        resyncStructural: false,
        applyColorPalette: false,
        forcePalette: false,
        applyVisionResults: false,
        visionResultsMap: null,
        applyAppearanceDetail: false,
        forceAiOptout: false,
        includeAiUnready: false,
        verbose: false,
    };
    for (let i = 0; i < argv.length; i++) {
        const a = argv[i];
        switch (a) {
            case '--work': opts.work = argv[++i]; break;
            case '--db': opts.db = argv[++i]; break;
            case '--records': opts.records = parseRecordSpec(argv[++i]); break;
            case '--all': opts.records = null; break;
            case '--apply': opts.apply = true; break;
            case '--dry-run': opts.apply = false; break;
            case '--force': opts.force = true; break;
            case '--suggest': opts.suggest = true; break;
            case '--fix-refs': opts.fixRefs = true; break;
            case '--fill-todos': opts.fillTodos = true; break;
            case '--upgrade-schema': opts.upgradeSchema = true; break;
            case '--migrate-silhouette-structure': opts.migrateSilhouetteStructure = true; break;
            case '--rewrite-corefolder-nld': opts.rewriteCorefolderNld = true; break;
            case '--force-rewrite-nld': opts.forceRewriteNld = true; break;
            case '--apply-appearancedetail': opts.applyAppearanceDetail = true; break;
            case '--gen-vision-tasks': opts.genVisionTasks = true; break;
            case '--force-destructive': opts.forceDestructive = true; break;
            case '--resync-structural': opts.resyncStructural = true; break;
            case '--force-resync': opts.resyncStructural = true; opts.forceResync = true; break;
            case '--apply-colorpalette': opts.applyColorPalette = true; break;
            case '--force-palette': opts.forcePalette = true; break;
            case '--apply-vision-results': opts.applyVisionResults = true; break;
            case '--force-ai-optout': opts.forceAiOptout = true; break;
            case '--include-ai-unready': opts.includeAiUnready = true; break;
            case '--verbose': case '-v': opts.verbose = true; break;
            case '--help': case '-h': printHelpAndExit(); break;
            default:
                if (a.startsWith('--')) {
                    console.error(`Unknown option: ${a}`);
                    process.exit(2);
                }
        }
    }
    return opts;
}

/**
 * "41-60" / "41,42,47" / "41-45,50,55-58" 形式を Set に展開。
 *
 * 範囲でも純整数でもないトークンは文字列 Num（"2-alt" / "777.Jackpot-mp" / "%" / "∞" 等）として
 * そのまま通す。許可文字を列挙すると DB 側の採番語彙（`compareNums` の JSDoc 参照）を取りこぼす。
 * 兄弟ツール `tools/patch-colorpalette.mjs` の同名関数と同じ方針。
 *
 * @param {string} spec
 * @returns {Set<any>}
 */
function parseRecordSpec(spec) {
    const set = new Set();
    for (const chunk of spec.split(',').map(s => s.trim()).filter(Boolean)) {
        const m = chunk.match(/^(\d+)\s*-\s*(\d+)$/);
        if (m) {
            const a = Number(m[1]), b = Number(m[2]);
            for (let n = Math.min(a, b); n <= Math.max(a, b); n++) set.add(n);
        } else if (/^\d+$/.test(chunk)) {
            // 純粋な整数トークン: 数値・文字列の両キーを許容（特殊番号 "000" 等で両形が混在する DB に備える）
            set.add(Number(chunk));
            set.add(chunk);
        } else {
            // 特殊番号トークン（例: "000", "2-alt", "67-old", "777.Jackpot-mp"）: 文字列のままセットに追加
            set.add(chunk);
        }
    }
    return set;
}

/**
 * Num の比較子。
 * Num は number / string が混在しうる（SemiPrimary: 121-sq, "3x11", "%", "∞" /
 * SelfSecondary: "101-mp", "777.Jackpot-mp" / Primary: "000", "2-alt", "67-old"）。
 * 素の `a - b` では string 同士・混在で NaN となりソートが成立しないため、
 * 数値同士は数値順、数値と非数値は数値を先、非数値同士は文字列順に落とす。
 * ★ number 同士では `a - b` と符号が一致するため、既存の全数値 Num な DB の出力順は変わらない。
 * @param {number|string} a
 * @param {number|string} b
 * @returns {number}
 */
export function compareNums(a, b) {
    const toNum = (v) => (typeof v === 'number' ? v : (/^\d+$/.test(String(v)) ? Number(v) : null));
    const na = toNum(a);
    const nb = toNum(b);
    if (na !== null && nb !== null) return na - nb;
    if (na !== null) return -1;
    if (nb !== null) return 1;
    return String(a).localeCompare(String(b));
}

function printHelpAndExit() {
    console.log(`Usage: node tools/patch-aihints.mjs [options]

Options:
  --work <name>       作品名（既定: NumberTales）
                      形態キーは作品の db_type.json（$VersDef.$Def_AIHintsForms）から引く。corefolder を
                      宣言しない作品（ShauErRiders / SinisterChangingGirls）は TODO 雛形を使わず、
                      AppearanceDetail / ColorPalette / 参照画像から直接組み立てる（--suggest は無関係）。
                      AppearanceDetail が無いレコードは skipped-no-source（$enrich: true の *_DBLink から補えた場合は生成）
  --db <name>         DB 名（既定: Primary。例: Secondary, SemiPrimary）
  --records <spec>    対象の索引値（例: 41-60, 41,42,47, 41-45,50）
                      索引は作品の $IndexDef で決まる（NumberTales: Num / ShauErRiders: BeastType.Beast
                      → Mouse,Rabbit / SinisterChangingGirls: Drc → NE,E）
                      特殊番号トークン（"000" / "2-alt" / "10-alt" / "67-old" 等の string Num）も指定可
                      （純整数は number / string 両形式で内部マッチするため後方互換あり）
  --all               全レコード対象
  --apply             実書き込み（指定しない場合は dry-run）
  --force             既存 AIHints がある場合も上書き
                      ※ 人が書いた内容が残っているレコードは安全のためブロックされる
                        （構造だけ最新化したいなら --resync-structural を使う）
  --force-destructive --force のブロックを解除し、人が書いた内容ごと上書きする（要注意）
  --suggest           TailsUnit / GenderType / Character 等から候補値を自動導出して埋める（半自動）
                      視覚情報が必要な項目（palette / 髪・目など）は TODO / 翻訳ヒント形式で残す
  --fix-refs          既存 AIHints の reference_images だけを再構築する（タグ・テキストは保持）
                      corefolder の旧パス修正や concept-first への移行に使用
  --fill-todos        既存 AIHints の JSON 由来 TODO 項目を補完する（タグ・視覚系は対象外）
                      補完対象: identity_tags(Class), immutable_traits(number marking),
                      age_appearance(ConceptAge), expression_tendency(Character)
                      補完対象外: palette_priority / 髪・目・衣装 など視覚情報が必要なもの
  --upgrade-schema    既存 AIHints に不足している新スキーマフィールドを追加する
                      追加フィールド: work_common, alt_modes (top-level), および各 form に
                      silhouette_notes / immutable_constraints / negative_keywords を付与
                      corefolder 側には User 要望の structural default を投入し、
                      humanoid 側は TODO プレースホルダのみ
                      既存タグ・テキスト類・reference_images は一切変更しない
                      ※ 2026-06-09 以降、silhouette_notes は { body_description, attached_items } object 形式で生成する
  --migrate-silhouette-structure  既存の flat array 形式 silhouette_notes を
                      { body_description: [...], attached_items: [...] } object 形式へ機械分類で移行する
                      humanoid 衣装語（coat / dress / shoes 等）は attached_items 側へ分類
                      レビュー 2026-06-09 対応専用モード。冪等
  --rewrite-corefolder-nld  forms.corefolder.natural_language_description を球体本体テンプレで再生成する
                      テンプレ: "Corefolder form: a spherical cushion-like body in {base color},
                                with the number '{N}' {marking placement}; {key accessory if any}."
                      {base color} は silhouette_notes.body_description から、
                      {marking placement} は common.immutable_traits の number marking 行から抽出する
                      抽出失敗時は "TODO:" マーカーを残してログに警告を出す
                      既存値が "[TRANSLATE" / "A corefolder form character featuring" / "Corefolder form: ...wears..." 形式の場合は無条件で再生成
                      既に球体本体テンプレ形式の場合はスキップ（--force-rewrite-nld で上書き可）
  --force-rewrite-nld  既に球体本体テンプレ形式の corefolder NLD も上書き再生成する
  --apply-appearancedetail  レコードの AppearanceDetail（構造化フィールド）を **正** として AIHints の AI タグ系を再構築する
                      Formation（null=共通 / corefolder / humanoid）と DesignElement（Motif / CostumeItem / Expression /
                      Ear / BodyType / Halo / Emblem / Tag / NumberMark）で機械的に分類し、Attrs（vdict_* / value_* / about_*）
                      から英語フレーズを合成する。TailsUnit / Height_cm / ConceptAge は引き続き構造的正源として優先
                      DesignElement=NumberMark → immutable_traits（common は Formation=null のみ、corefolder NLD へも反映）
                      DesignElement=Expression → common.expression_tendency
                      AppearanceDetail が無い/全空のレコードは AI タグ系を空配列にクリアして fallback
                      value_EN が欠落し value_JP のみ使えた場合は [JA] ... 付きで出力し警告ログに記録（要手動翻訳）
                      palette_priority は画像由来のため本モードでは再構築せず既存値を据え置く
  --resync-structural   構造由来の部分だけを最新化する（provenance / find-exact-and-replace）
                      AIHints._meta にツールが挿入した文字列を記録し、次回はそれだけを差し替える
                      人が書いた／人が編集したタグには一切触れない
                      構造ソース（TailsUnit / AppearanceDetail / ColorPalette / GenderType /
                      ConceptAge / Height_cm / Num）が変わっていなければ no-op
                      --force で全面上書きする --apply-appearancedetail の安全版
                      corefolder を宣言しない作品（ShauErRiders / SinisterChangingGirls）は全配列が
                      構造ソース由来のため、人が書いた内容が無ければ丸ごと作り直す（resync-rebuilt）。
                      人が書いた内容があるレコードは従来どおり構造由来の配列だけを更新する
  --force-resync        --resync-structural をハッシュ一致でも実行する（ビルダーの出力仕様を変えたときの一括追従用）
                      出力が前回と変わらないレコードは書き換えない
  --apply-colorpalette  DB の ColorPalette（設定画のカラーチップ由来の構造化フィールド）から
                      common.palette_priority を機械導出する。画像の目視は不要
                      Role=Primary/Secondary/Accent → primary/secondary/accent へ対応付け
                      既存の確定値は保護する（--force-palette で上書き）
  --force-palette     --apply-colorpalette 時、既存の palette_priority 確定値も上書きする
  --gen-vision-tasks  視覚 TODO のあるレコードの画像パスリストを .cache/vision-tasks.json に出力して終了
                      Agent の view_image 画像解析セッションの入力として使用する
                      palette_priority は null / 空 / TODO: のいずれも「未入力」として検出する
  --apply-vision-results  .cache/vision-results.json に書かれた Agent 解析結果を
                      AIHints の視覚 TODO（palette / hair / eye / outfit）に適用する
                      未入力スロットのみを埋め、確定済みの値は上書きしない
                      vision-results.json の形式は VisionResult typedef を参照
  --force-ai-optout   公開 DB の 'AI_Optout: true' ガードをバイパスする（緊急時のみ）
                      未指定時は AI_Optout: true の DB への書き込みを exit 2 で拒否する
                      DB_Hidden: true の DB は常に exit 2 で拒否する
  --include-ai-unready
                      $EnumDef_Progress で 'AI_Unready' と宣言された進捗段階のレコードも scaffold 対象に含める
                      （既定は付与不要としてスキップ。--force-ai-optout〈権利〉とは別軸の判定）
  -v, --verbose       詳細ログ
  -h, --help          このヘルプを表示
`);
    process.exit(0);
}

// ────────────────────────────────────────────────────────────────────────────
// JSON テキスト走査ユーティリティ（バランス括弧でレコード範囲を取る）
// ────────────────────────────────────────────────────────────────────────────

/**
 * 配列要素である各レコードオブジェクトの `{` / `}` 位置を返す。
 * 文字列リテラル内の括弧は無視する。
 * @param {string} text
 * @returns {Array<{ openIdx: number, closeIdx: number }>}
 */
function locateTopLevelRecords(text) {
    const records = [];
    // ルートは配列前提（`[` で始まる）。要素レベル（depth=1）の `{...}` を集める。
    let i = 0;
    // 先頭の `[` を探す
    while (i < text.length && text[i] !== '[') i++;
    if (i >= text.length) throw new Error('Root array `[` not found.');
    i++; // skip `[`

    while (i < text.length) {
        // skip whitespace / commas
        while (i < text.length && /[\s,]/.test(text[i])) i++;
        if (i >= text.length || text[i] === ']') break;
        if (text[i] !== '{') {
            // 想定外（コメントや他要素）。次の文字へ。
            i++;
            continue;
        }
        const openIdx = i;
        const closeIdx = findMatchingBrace(text, openIdx);
        records.push({ openIdx, closeIdx });
        i = closeIdx + 1;
    }
    return records;
}

/**
 * `text[openIdx] === '{'` に対応する `}` のインデックスを返す。
 * 文字列リテラル内は無視。エスケープ `\\` / `\"` を考慮。
 * @param {string} text
 * @param {number} openIdx
 * @returns {number}
 */
function findMatchingBrace(text, openIdx) {
    if (text[openIdx] !== '{') throw new Error(`Expected '{' at ${openIdx}`);
    let depth = 0;
    let inStr = false;
    for (let i = openIdx; i < text.length; i++) {
        const ch = text[i];
        if (inStr) {
            if (ch === '\\') { i++; continue; }
            if (ch === '"') inStr = false;
            continue;
        }
        if (ch === '"') { inStr = true; continue; }
        if (ch === '{') depth++;
        else if (ch === '}') {
            depth--;
            if (depth === 0) return i;
        }
    }
    throw new Error(`Unmatched '{' at ${openIdx}`);
}

// ────────────────────────────────────────────────────────────────────────────
// 画像情報の抽出
// ────────────────────────────────────────────────────────────────────────────

/**
 * @typedef {Object} ImageInfo
 * @property {string|null} corefolderUrl  corefolder のメイン画像 URL（実在チェック済み）
 * @property {Array<{url: string, label: string}>} corefolderImages  全 corefolder 画像群（corefolder_PNGPath 全件）
 * @property {Array<{url: string, label: string}>} corefolderArtImages  corefolder アート画像群（arts_PNGPath の corefolders/ 系）
 * @property {Array<{url: string, label: string}>} humanoidImages  humanoid 画像群
 * @property {CommonRefs} common  common.reference_images 向けの形態共通リソース
 */

/**
 * @typedef {Object} CommonRefs
 * @property {string|null} concept           メインコンセプト画像 URL
 * @property {string|null} main              concept が無いときの代表参照 URL（年賀絵原画の先頭）
 * @property {string[]} concept_variants     コンセプトバリアント URL 集（conceptAlt）
 * @property {string|null} catalog           設定画像 URL（catalog/chr-dsgn_catalog<N>）
 * @property {string|null} design_sheet      デザインシート URL（designAlt）
 */

/**
 * 画像参照を「作品/DB/フォルダ/相対パス（拡張子なし）」の照合キーへ正規化する。
 *
 * @description 同じ絵を別 DB から `_DBCrossLinkPath` で指す参照と、その DB 自身の参照が
 *   同じキーになるようにする。フォルダ規則は `lib/data-common.js` の
 *   `buildCrossLinkImageAbsolutePath()`（folderHint を一度だけ挟む）に合わせている。
 * @param {string} work    作品名（`Works_` 接頭辞なし）
 * @param {string} db      DB 名（`DB_` 接頭辞なし）
 * @param {string} folder  画像サブフォルダ（`arts` / `corefolder` 等。フィールド名の `_PNG*` より前）
 * @param {string} rel     レコードの画像パス生値
 * @returns {string}
 */
export function imageRefKey(work, db, folder, rel) {
    let r = String(rel).replace(/\\/g, '/').replace(/^\/+/, '').replace(/\.png$/i, '');
    if (folder && r.toLowerCase().startsWith(`${folder.toLowerCase()}/`)) r = r.slice(folder.length + 1);
    return `${work}/${db}/${folder}/${r}`;
}

/**
 * `AI_Optout: true` のキャラが 1 人でも写っている画像のキー集合を、全作品・全 DB 横断で集める。
 *
 * @description 合同絵は登場キャラ全員のレコードの `Images.*` に（別 DB からは `_DBCrossLinkPath` で）
 *   載る。opt-out は**権利上の可否**なので OR で効かせ、opt-in 側のキャラの AIHints からも外す。
 *   DB の `DB_Hidden`・`AI_Optout` と
 *   カテゴリ単位（`findSecondaryDef()`）の OR。メタ欠損の作品・DB は既存ゲートと同じくスキップ。
 * @param {string} [dataRoot]  `data/` ディレクトリ（テスト用に差し替え可）
 * @returns {Set<string>} imageRefKey() 形式のキー集合
 */
export function collectOptoutImageKeys(dataRoot = path.join(REPO_ROOT, 'data')) {
    const readJson = readJsonOrNull;
    const folderOf = (field) => String(field).match(/^([A-Za-z0-9-]+)_PNG/)?.[1] ?? '';

    const keys = new Set();
    for (const workDir of fs.readdirSync(dataRoot).filter((d) => d.startsWith('Works_'))) {
        const dbDir = path.join(dataRoot, workDir, 'DataBases');
        const databases = readJson(path.join(dbDir, 'db_meta.json'))?.Databases;
        if (!databases) continue;
        const work = workDir.slice('Works_'.length);
        for (const file of fs.readdirSync(dbDir)) {
            const db = file.match(/^db_(.+)\.json$/)?.[1];
            const entry = db ? findDbEntry(databases, `#DB_${db}`) : null;
            if (!entry) continue;
            const records = readJson(path.join(dbDir, file));
            if (!Array.isArray(records)) continue;
            const secDefs = entry._Secondaries ?? entry.Secondaries ?? null;
            const dbDenied = entry.DB_Hidden === true || entry.AI_Optout === true;
            for (const rec of records) {
                if (!dbDenied && findSecondaryDef(rec, secDefs)?.AI_Optout !== true) continue;
                for (const [field, value] of Object.entries(rec?.Images ?? {})) {
                    for (const v of [].concat(value)) {
                        if (v?._DBCrossLinkPath) {
                            // `_IsoPath` の配列と、`_Work` だけで同じ作品の DB を指す書き方も読む（parseDbCrossLinkPath）
                            const x = parseDbCrossLinkPath(v._DBCrossLinkPath);
                            if (!x) continue;
                            const w = x.work?.replace(/^#?Works_/, '') || work;
                            for (const rel of x.isoPaths) keys.add(imageRefKey(w, x.db, folderOf(x.field || field), rel));
                        } else if (typeof v === 'string' && v) {
                            keys.add(imageRefKey(work, db, folderOf(field), v));
                        }
                    }
                }
            }
        }
    }
    return keys;
}

/** collectOptoutImageKeys() の結果。CLI 1 回の実行中は不変なので初回だけ走査する。 */
let optoutImageKeys = null;

/**
 * レコードオブジェクトから画像 URL を割り出す。
 *
 * `AI_Optout` のキャラが同席する画像（collectOptoutImageKeys()）は返さない。
 * `--force-ai-optout` でも外さない（バイパスは対象 DB 自身の可否に限る。同席キャラの権利は別）。
 * AI 生成物の印（フィールドの `isAIGeneration: true` かレコードの `Images_AIGeneration`）が付いた画像も返さない。
 * AI 生成物は公式のデザイン参照に使わないため（権利軸の `AI_Optout` とは別の判定）。
 * @param {any} record  パース済みレコード
 * @param {string} work
 * @param {string} db
 * @returns {ImageInfo}
 */
export function resolveImageInfo(record, work, db) {
    const out = {
        corefolderUrl: null,
        corefolderImages: [],
        corefolderArtImages: [],
        humanoidImages: [],
        common: { concept: null, main: null, concept_variants: [], catalog: null, design_sheet: null },
    };
    const imgs = record && record.Images;
    if (!imgs || typeof imgs !== 'object') return out;

    const num = record.Num;
    const dbFolder = `DB_${db}`;
    const imagesRoot = path.join(REPO_ROOT, 'data', `Works_${work}`, 'Images', dbFolder);
    optoutImageKeys ??= collectOptoutImageKeys();
    const isOptout = (folder, rel) => optoutImageKeys.has(imageRefKey(work, db, folder, rel));
    const imageFields = loadImageFields(work);
    const isGenerated = (field, raw) => isAIGeneratedAsset(record, imageFields, field, raw);
    /** 配列の値から、AI 生成物を除いた先頭を返す（年賀絵・デザイン表の代表を選ぶとき）。 */
    const firstMade = (field, values) => values.find((raw) => !isGenerated(field, raw));

    /**
     * サブディレクトリ下の実ファイルを検証して公開 URL を返すヘルパー。
     * @param {string} subdir  imagesRoot 以下の相対パス（フォルダ名）
     * @param {string} baseName  拡張子なしのファイル名
     * @returns {string|null}
     */
    const urlIfExists = (subdir, baseName) => {
        if (isOptout(subdir, baseName)) return null;
        const fname = baseName.endsWith('.png') ? baseName : `${baseName}.png`;
        const abs = path.join(imagesRoot, subdir, fname);
        if (!fs.existsSync(abs)) return null;
        return `${PUBLIC_ORIGIN}/data/Works_${work}/Images/${dbFolder}/${subdir}/${fname}`;
    };

    // ── corefolder: 全 corefolder_PNGPath を収集し先頭を corefolderUrl に ──
    const corePaths = Array.isArray(imgs.corefolder_PNGPath) ? imgs.corefolder_PNGPath : [];
    for (let k = 0; k < corePaths.length; k++) {
        if (isGenerated('corefolder_PNGPath', corePaths[k])) continue;
        const rel = String(corePaths[k]);
        const url = urlIfExists('corefolder', rel);
        if (!url) continue;
        const baseName = path.basename(rel, '.png');
        const label = `cf${k + 1}`;
        out.corefolderImages.push({ url, label: baseName || label });
    }
    if (out.corefolderImages.length > 0) {
        out.corefolderUrl = out.corefolderImages[0].url;
    }

    // ── arts_PNGPath: humanoids/ → humanoidImages、corefolders/ → corefolderArtImages ───
    const artsPaths = Array.isArray(imgs.arts_PNGPath) ? imgs.arts_PNGPath : [];
    for (const raw of artsPaths) {
        if (isGenerated('arts_PNGPath', raw)) continue;
        const rel = String(raw);
        if (isOptout('arts', rel)) continue;
        if (rel.startsWith('humanoids/')) {
            // humanoid art: Num 一致チェック
            const m = rel.match(/art_img([0-9A-Za-z\-]+?)-humanoid([A-Za-z0-9]*)$/);
            if (!m) continue;
            // num が string の特殊番号でも一致できるよう、文字列比較ベースで判定する。
            // 数値 num の場合は数値同士でも比較して後方互換を維持。
            const matchKey = m[1];
            const numStr = String(num);
            const matchNum = Number(matchKey);
            const numNum = typeof num === 'number' ? num : Number(num);
            const isMatch = matchKey === numStr
                || (Number.isFinite(matchNum) && Number.isFinite(numNum) && matchNum === numNum);
            if (!isMatch) continue;
            const fname = `${path.basename(rel)}.png`;
            const subdir = path.dirname(rel);
            const abs = path.join(imagesRoot, 'arts', subdir, fname);
            if (!fs.existsSync(abs)) continue;
            const url = `${PUBLIC_ORIGIN}/data/Works_${work}/Images/${dbFolder}/arts/${subdir}/${fname}`;
            const label = m[2] || 'main';
            out.humanoidImages.push({ url, label });
        } else if (rel.startsWith('corefolders/')) {
            // corefolder art: キャラ番号を含むパスのみ採用
            const fname = `${path.basename(rel)}.png`;
            const subdir = path.dirname(rel);
            const abs = path.join(imagesRoot, 'arts', subdir, fname);
            if (!fs.existsSync(abs)) continue;
            // Num 一致チェック（パス内に数字があれば）
            const numInPath = path.basename(rel).match(/img(\d+)/);
            if (numInPath && Number(numInPath[1]) !== num) continue;
            const url = `${PUBLIC_ORIGIN}/data/Works_${work}/Images/${dbFolder}/arts/${subdir}/${fname}`;
            out.corefolderArtImages.push({ url, label: path.basename(rel) });
        }
        // それ以外のパス（sphericateDay 等のイベント画像・複数キャラ共有 art）はスキップ
    }

    // ── common: 形態共通リソース（1枚に全形態が描かれる素体画像）──────
    // concept (単一 PNG 名)
    if (typeof imgs.concept_PNGName === 'string' && imgs.concept_PNGName && !isGenerated('concept_PNGName', imgs.concept_PNGName)) {
        out.common.concept = urlIfExists('concept', imgs.concept_PNGName);
    }
    // shortcut: 設定原画が無いレコードの代表参照は年賀絵原画（newYear_PNGPath）の先頭に固定
    //   （獣爾騎兵向け・2026-11-19 User 判断）。別のフィールドを代表参照にしたい作品が出たら typedef 宣言へ寄せる。
    //   AI 生成物は代表に選ばず、その次の年賀絵を使う。
    const newYear = Array.isArray(imgs.newYear_PNGPath) ? firstMade('newYear_PNGPath', imgs.newYear_PNGPath) : undefined;
    if (!out.common.concept && newYear !== undefined) {
        out.common.main = urlIfExists('newYear', String(newYear));
    }
    // conceptAlt (複数 PNG 名) → concept_variants[]
    const conceptAlt = Array.isArray(imgs.conceptAlt_PNGName) ? imgs.conceptAlt_PNGName : [];
    for (const name of conceptAlt) {
        if (typeof name !== 'string' || !name || isGenerated('conceptAlt_PNGName', name)) continue;
        const url = urlIfExists('conceptAlt', name);
        if (url) out.common.concept_variants.push(url);
    }
    // catalog (chr-dsgn_catalog<N>)
    if (typeof imgs.catalog_PNGName === 'string' && imgs.catalog_PNGName && !isGenerated('catalog_PNGName', imgs.catalog_PNGName)) {
        out.common.catalog = urlIfExists('catalog', imgs.catalog_PNGName);
    }
    // designAlt (単一 / 複数どちらも許容。複数なら AI 生成物を除いた先頭を design_sheet に採用)
    const designAltRaw = imgs.designAlt_PNGName;
    if (typeof designAltRaw === 'string' && designAltRaw) {
        if (!isGenerated('designAlt_PNGName', designAltRaw)) out.common.design_sheet = urlIfExists('designAlt', designAltRaw);
    } else if (Array.isArray(designAltRaw) && designAltRaw.length > 0) {
        const first = firstMade('designAlt_PNGName', designAltRaw);
        if (first !== undefined) out.common.design_sheet = urlIfExists('designAlt', String(first));
    }

    return out;
}

// ────────────────────────────────────────────────────────────────────────────
// 作品共通リソース（work_common.reference_images）の解決
// ────────────────────────────────────────────────────────────────────────────

/**
 * 作品の `Images/Ref_Vocabulary/concept-figure/` / `Images/Ref_Reference/concept-figure/`
 * 配下から、コアフォルダ / ヒューマノイド形態の共通設計図画像を収集する。
 *
 * ファイル名の規約（NumberTales 想定）:
 * - `cnsp-fg_NTsCoreFolder.png` / `cnsp-fg_NTsCoreFolder*.png` → corefolder_reference
 * - `cnsp-fg_NTsHumanoid.png`   / `cnsp-fg_NTsHumanoid*.png`   → humanoid_reference
 *
 * 他作品で同等の参照画像を運用する場合は、上記命名規約に合わせるか、
 * 本関数のフィルタ条件を作品別に拡張すること。
 *
 * @param {string} work  作品名（例: "NumberTales"）
 * @returns {{ corefolder_reference: string[], humanoid_reference: string[] }}
 */
function resolveWorkCommonRefs(work) {
    /** @type {{ corefolder_reference: string[], humanoid_reference: string[] }} */
    const out = { corefolder_reference: [], humanoid_reference: [] };

    /**
     * スキャン対象ディレクトリ（作品 Images からの相対パス）。
     *
     * `Ref_*` は資料系 DB の catalog key に対応するフォルダ名。NumberTales の語彙 DB は
     * `#Ref_Glossary` → `#Ref_Vocabulary` へ改名済みで、旧名のフォルダはリポジトリに
     * 1 つも残っていない（2026-09-07 に追従。それまで `work_common.reference_images` は
     * 改名前の URL を指したまま 184 件が 404 になっていた）。
     */
    const scanDirs = [
        'Ref_Vocabulary/concept-figure',
        'Ref_Reference/concept-figure',
    ];

    const imagesRoot = path.join(REPO_ROOT, 'data', `Works_${work}`, 'Images');

    for (const dirRel of scanDirs) {
        const absDir = path.join(imagesRoot, dirRel);
        if (!fs.existsSync(absDir)) continue;
        let entries;
        try {
            entries = fs.readdirSync(absDir);
        } catch {
            continue;
        }
        for (const fname of entries) {
            if (!fname.toLowerCase().endsWith('.png')) continue;
            const url = `${PUBLIC_ORIGIN}/data/Works_${work}/Images/${dirRel}/${fname}`;
            // CoreFolder / Humanoid をファイル名で識別
            if (/corefolder/i.test(fname)) {
                if (!out.corefolder_reference.includes(url)) out.corefolder_reference.push(url);
            } else if (/humanoid/i.test(fname)) {
                if (!out.humanoid_reference.includes(url)) out.humanoid_reference.push(url);
            }
        }
    }

    return out;
}

/**
 * `work_common` ブロックを組み立てる。参照画像が一つも見つからなければ `null` を返す。
 *
 * @param {string} work
 * @returns {{ reference_images: { corefolder_reference?: string[], humanoid_reference?: string[] } }|null}
 */
function buildWorkCommonBlock(work) {
    const refs = resolveWorkCommonRefs(work);
    const hasAny = refs.corefolder_reference.length > 0 || refs.humanoid_reference.length > 0;
    if (!hasAny) return null;
    /** @type {Record<string, string[]>} */
    const refObj = {};
    if (refs.corefolder_reference.length > 0) refObj.corefolder_reference = refs.corefolder_reference;
    if (refs.humanoid_reference.length > 0) refObj.humanoid_reference = refs.humanoid_reference;
    return { reference_images: refObj };
}

// ────────────────────────────────────────────────────────────────────────────
// コアフォルダ形態の構造的デフォルト値（User 要望明記の不変制約・ブラックリスト・シルエット記述）
//
// 注意: ここで提供する文字列は **作品の標準的なコアフォルダ構造に対する structural default**
// であり、個別キャラの創作設定ではない。`silhouette_notes` のキャラ固有部分や
// `outfit_features`、`immutable_traits` の番号マーキング位置などは別途 TODO として残し、
// User が手動で記述する運用を前提とする。
// ────────────────────────────────────────────────────────────────────────────

/** コアフォルダ形態でキャラクター単位に再宣言する不変制約（描画してはならない要素） */
const COREFOLDER_DEFAULT_IMMUTABLE_CONSTRAINTS = [
    'do not render arms or hands',
    'do not render legs or feet',
    'do not dress in humanoid casual / fashion outfit',
];

/** コアフォルダ形態でキャラ別に明示するフラットなブラックリスト（画像生成 AI の混入対策） */
const COREFOLDER_DEFAULT_NEGATIVE_KEYWORDS = [
    'feet', 'legs', 'shoes', 'high heels',
    'arms', 'hands',
    'hoodie', 'blazer', 'fashion outfit',
    'bound by rope',
];

/** コアフォルダ形態の標準シルエット記述を object 形式で返すヘルパー。
 *
 * 2026-06-09 以降、`silhouette_notes` は flat array ではなく
 * `{ body_description: #String[], attached_items: #String[] }` の object 形式で表現される。
 * structural default は body_description 側にだけ投入し、attached_items はキャラ固有の
 * リボン / スカーフ / ハーネス / ハロー 等を User が追記するスロットとして空配列で生成する。
 *
 * @param {number|string} num    対象レコードの Num（TODO プレースホルダ生成用）
 * @param {'corefolder'|'humanoid'} formKey
 * @returns {{ body_description: string[], attached_items: string[] }}
 */
function buildDefaultSilhouetteNotes(num, formKey) {
    const isCorefolder = formKey === 'corefolder';
    if (isCorefolder) {
        return {
            body_description: [
                'spherical core body with the head as the only protruding part on top',
                `TODO: 1-2 lines of character-specific body description for #${num} (base color, surface markings, facial expression typical)`,
            ],
            attached_items: [
                `TODO: list character-specific attached items for #${num} (ribbon / collar / scarf / hairband / harness etc. - NO humanoid clothing words like coat / dress / pants / shoes)`,
            ],
        };
    }
    return {
        body_description: [
            `TODO: 1-2 lines describing the ${formKey} form body / silhouette for #${num}`,
        ],
        attached_items: [
            `TODO: list character-specific attached items / accessories for the ${formKey} form of #${num}`,
        ],
    };
}

/**
 * 既存の flat array 形式 silhouette_notes を
 * `{ body_description, attached_items }` object 形式へ機械分類するヘルパー。
 *
 * 分類ロジック（キーワードベース、例外ケースはトレース出力）:
 * - 以下のキーワードを含む entry は attached_items として分類:
 *   harness / ribbon / hairband / hair clip / hair pin / hairpiece / hair bundle
 *   / head ornament / scarf / collar / choker / halo / nimbus / shawl / cape
 *   / cloak / blindfold / wristband / cuffs / hood / charm / tag / pin / brooch
 *   / beads / necklace / earring / bow / bell / accessory / wrapped around / draped
 *   / container / case / enclosed / barrel-shaped / hazard / warning-stand
 *   / caution stripe / sleeping pose / curled up
 * - それ以外は body_description として分類。
 * - なお表情や expression typical の記述は顔面に関する body_description として扱う。
 *
 * @param {string[]} entries
 * @returns {{ body_description: string[], attached_items: string[] }}
 */
function migrateSilhouetteFlatArray(entries) {
    /** @type {{ body_description: string[], attached_items: string[] }} */
    const out = { body_description: [], attached_items: [] };
    if (!Array.isArray(entries)) return out;

    const ATTACHED_RE = /(harness|\bribbon\b|\bhairband\b|hair ?clip|hair ?pin|hairpiece|hair bundle|head ornament|\bscarf\b|\bcollar\b|\bchoker\b|\bhalo\b|nimbus|\bshawl\b|\bcape\b|\bcloak\b|\bblindfold\b|\bwristband\b|\bcuffs\b|\bhood\b|\bcharm\b|\bbrooch\b|\bbeads\b|necklace|earring|\bbow\b|\bbell\b|accessory|wrapped around|wrapped by|draped (?:over|under|across)|container|\bcase\b|enclosed in|barrel-shaped|hazard|warning-stand|caution stripe|caution\/hazard|sleeping pose|curled up|curled-up|chest tag|chest patch|trial \/ test version|under adjustment|cargo case)/i;

    for (const raw of entries) {
        if (typeof raw !== 'string' || raw.length === 0) continue;
        const stripped = raw.trim();
        if (!stripped) continue;
        // 構造デフォルト（球体本体の記述）は必ず body_description
        if (/^spherical core body /i.test(stripped) || /head as the only protruding/i.test(stripped)) {
            out.body_description.push(stripped);
            continue;
        }
        // TODO プレースホルダは表現により振り分け
        if (/^TODO:/i.test(stripped)) {
            if (ATTACHED_RE.test(stripped)) out.attached_items.push(stripped);
            else out.body_description.push(stripped);
            continue;
        }
        // attached_items キーワードを含む entry は attached_items へ
        if (ATTACHED_RE.test(stripped)) {
            out.attached_items.push(stripped);
        } else {
            out.body_description.push(stripped);
        }
    }

    // どちらも空にならないように、空の側に TODO を一列追加（スキーマは #String[] または #Null だが、
    // 空配列と null の使い分けにブレを作らないため attached_items が空の場合はそのまま空配列とする）。
    return out;
}

// ─────────────────────────────────────────────────────────────────────
// corefolder.natural_language_description テンプレ生成ヘルパー
//
// テンプレ: "Corefolder form: a spherical cushion-like body in {base color},
//          with the number '{N}' {marking placement}; {key accessory if any}."
//
// {base color} は silhouette_notes.body_description から、
// {marking placement} は common.immutable_traits の number marking 行から抽出する。
// humanoid 衣装語（coat / dress / hoodie / blazer / pants / shoes 等）は一切参照しない。
// ─────────────────────────────────────────────────────────────────────

/**
 * body_description 配列から base color を抽出するヘルパー。
 * 例: "vivid yellow base coloring with paler yellow tail tips" → "vivid yellow"
 *      "reddish-pink fox with peach gradient on the body" → "reddish-pink"
 *      "warm brown / chestnut base coloring with pink-tipped tails" → "warm brown / chestnut"
 *
 * @param {string[]|undefined} bodyDescriptions
 * @returns {string|null}
 */
function extractBaseColor(bodyDescriptions) {
    if (!Array.isArray(bodyDescriptions)) return null;
    for (const raw of bodyDescriptions) {
        if (typeof raw !== 'string' || /^TODO:/i.test(raw) || /^spherical core body /i.test(raw)) continue;
        const lower = raw.trim();
        // pattern 1: "X base coloring" / "X base color"
        let m = lower.match(/^([A-Za-z][A-Za-z\-\s\/]*?)\s+base\s+color(?:ing)?\b/i);
        if (m) return m[1].trim().replace(/\s+/g, ' ');
        // pattern 2: "X fox with ..."
        m = lower.match(/^([A-Za-z][A-Za-z\-\s\/]*?)\s+fox\s+with\b/i);
        if (m) return m[1].trim().replace(/\s+/g, ' ');
        // pattern 3: "X fox" 誮頭
        m = lower.match(/^([A-Za-z][A-Za-z\-\s\/]*?)\s+fox\b/i);
        if (m) return m[1].trim().replace(/\s+/g, ' ');
        // pattern 4: "X palette" / "X coloring"
        m = lower.match(/^([A-Za-z][A-Za-z\-\s\/]*?)\s+(palette|coloring)\b/i);
        if (m) return m[1].trim().replace(/\s+/g, ' ');
    }
    return null;
}

/**
 * common.immutable_traits から number marking 情報を抽出するヘルパー。
 * 返り値は `{ kind: 'normal'|'none', phrase: string }` または null。
 *
 * 抽出ルール:
 * - "no number marking is drawn ..." 型は kind='none' で固定句を返す
 * - "small/dark/green/colored ... number 'N' marking ..." → "number 'N' marking ..."
 * - "number identifier (is rendered as ...)" → "number identifier rendered as ..."
 * - "Roman-numeral 'X' marking ..." / "kanji '...' marking ..." → そのまま
 * - 中央の "is rendered" / "is printed" などは "rendered" / "printed" に短縮
 * - 末尾の "single fixed slot" / "only one slot" / "no separate ..." / "no Arabic-numeral ..." は除去
 *
 * @param {string[]|undefined} immutableTraits
 * @param {number|string} num
 * @returns {{ kind: 'normal'|'none', phrase: string } | null}
 */
function extractMarkingInfo(immutableTraits, num) {
    if (!Array.isArray(immutableTraits)) return null;
    const numEsc = String(num).replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');

    const trimTail = (s) => s
        .replace(/[,;]\s*single fixed slot\b.*$/i, '')
        .replace(/[,;]\s*only one slot\b.*$/i, '')
        .replace(/[,;]\s*no separate\b.*$/i, '')
        .replace(/[,;]\s*no Arabic-numeral\b.*$/i, '')
        .replace(/\s+$/, '')
        .trim();

    // 中央の "is rendered" → "rendered" 短縮（複数回該当を許容）
    const normalizeVerbs = (s) => s
        .replace(/\bis\s+(rendered|printed|drawn|written|marked|displayed|shown|formatted|inscribed|embroidered|split|placed|positioned|located|stamped|engraved|etched)\b/gi, '$1')
        .replace(/\bare\s+(rendered|printed|drawn|written|marked|displayed|shown|formatted|inscribed|embroidered|split|placed|positioned|located|stamped|engraved|etched)\b/gi, '$1');

    const SUBJECT_RE = /\b(number|marking|Roman[\- ]numeral|kanji|katakana|hiragana)\b/i;
    const numToken = new RegExp(`['"‘’]?#?${numEsc}['"‘’]?`);

    for (const t of immutableTraits) {
        if (typeof t !== 'string') continue;
        const trimmed = t.trim();
        // 'none' 系: マーキングなしを明示している
        if (/^no\s+(number\s+|Arabic[- ]numeral\s+|kanji\s+)?marking\s+(is\s+)?drawn\b/i.test(trimmed)
            || /^no\s+number\s+identifier\s+is\s+printed\b/i.test(trimmed)) {
            return { kind: 'none', phrase: 'no number identifier printed on the body' };
        }

        const sm = trimmed.match(SUBJECT_RE);
        if (!sm) continue;

        // この entry が対象 num の marking 記述か簡易判定
        const hasOurNumber = numToken.test(trimmed);
        const isGenericIdentifier = /\bnumber\s+identifier\b/i.test(trimmed);
        const isAlternateRendering = /\b(Roman[\- ]numeral|kanji|katakana|hiragana)\b/i.test(trimmed);
        const hasMarking = /\bmarking\b/i.test(trimmed);
        if (!hasOurNumber && !isGenericIdentifier && !isAlternateRendering && !hasMarking) continue;

        // subject keyword 位置から抽出して動詞短縮 → 末尾 trim
        let phrase = trimmed.slice(sm.index);
        phrase = normalizeVerbs(phrase);
        phrase = trimTail(phrase);
        return { kind: 'normal', phrase };
    }
    return null;
}

/**
 * attached_items 配列から代表アクセサリ句を抽出するヘルパー。
 * 先頭 1 件を採用し、";" で区切られていれば最初のクラストだけを返す。
 * TODO プレースホルダと "expression typical" 以降の表情記述は除去する。
 *
 * @param {string[]|undefined} attachedItems
 * @returns {string|null}
 */
function extractAccessoryPhrase(attachedItems) {
    if (!Array.isArray(attachedItems) || attachedItems.length === 0) return null;
    for (const raw of attachedItems) {
        if (typeof raw !== 'string' || /^TODO:/i.test(raw)) continue;
        const clauses = raw.split(/;/);
        let phrase = clauses[0].trim();
        // "...; consistently X expression typical" 型の末尾を除去
        phrase = phrase.replace(/,?\s*consistently\b[^,]*?expression typical\b.*$/i, '');
        phrase = phrase.replace(/,?\s*expression typical\b.*$/i, '');
        if (phrase) return phrase.trim();
    }
    return null;
}

/**
 * 上記ヘルパーを組み合わせて corefolder.natural_language_description をテンプレ付与する。
 * 抽出不可ケースでは TODO マーカーを残して警告をログに出す。
 *
 * @param {any} record  パース済みレコード
 * @param {{ warnings?: string[] }} [diag]  警告収集用
 * @returns {string|null}
 */
function buildCorefolderNldFromTemplate(record, diag) {
    const cf = record?.AIHints?.forms?.corefolder;
    if (!cf) return null;
    const num = record.Num;
    const sn = cf.silhouette_notes;
    // 新構造 (object) / 旧構造 (flat array) の両方を許容
    /** @type {string[]} */
    let body, attached;
    if (sn && !Array.isArray(sn) && typeof sn === 'object') {
        body = Array.isArray(sn.body_description) ? sn.body_description : [];
        attached = Array.isArray(sn.attached_items) ? sn.attached_items : [];
    } else if (Array.isArray(sn)) {
        const migrated = migrateSilhouetteFlatArray(sn);
        body = migrated.body_description;
        attached = migrated.attached_items;
    } else {
        body = [];
        attached = [];
    }

    // body_description で抽出できない場合は attached_items 側もフォールバックとして試みる
    // （migration で body 記述と accessory 記述が混じった entry が attached_items に入った場合の救済）
    const baseColor = extractBaseColor(body) ?? extractBaseColor(attached);
    const marking = extractMarkingInfo(record.AIHints?.common?.immutable_traits, num);
    const accessory = extractAccessoryPhrase(attached);
    const numStr = String(num);

    const colorPart = baseColor ?? `TODO: base color for #${numStr}`;
    let markingClause;
    if (!marking) {
        markingClause = `with the number '${numStr}' TODO: marking placement for #${numStr}`;
    } else if (marking.kind === 'none') {
        markingClause = `with ${marking.phrase}`;
    } else {
        markingClause = `with the ${marking.phrase}`;
    }
    const accessoryPart = accessory ? `; ${accessory}` : '';

    if (!baseColor && diag) {
        (diag.warnings ??= []).push(`#${numStr}: base color could not be extracted; left as TODO`);
    }
    if (!marking && diag) {
        (diag.warnings ??= []).push(`#${numStr}: number marking placement could not be extracted; left as TODO`);
    }

    return `Corefolder form: a spherical cushion-like body in ${colorPart}, ${markingClause}${accessoryPart}.`;
}

/**
 * 既存の corefolder NLD が「上書き対象」かどうかを判定する。
 *
 * 上書き対象 (true) の例:
 * - 空文字 / 未設定
 * - "[TRANSLATE COREFOLDER SECTION ..." プレースホルダ
 * - "A corefolder form character featuring..." 型のダミー生成記述
 * - "TODO:" 始まり
 * - humanoid 衣装語 (hoodie / blazer / coat / dress / pants / shoes 等) を含む
 * - "outfit" 等の humanoid 衣装一般語を含む
 * - 標準テンプレ "Corefolder form: a spherical cushion-like body in ..." に一致しない
 *
 * 据え置き (false) の例:
 * - 標準テンプレ形で humanoid 衣装語を含まないもの
 *
 * @param {string|undefined} existing
 * @returns {boolean}
 */
function shouldRewriteCorefolderNld(existing) {
    if (typeof existing !== 'string' || !existing.trim()) return true;
    const s = existing.trim();
    if (/^\[TRANSLATE/i.test(s)) return true;
    if (/^A corefolder form character featuring\b/i.test(s)) return true;
    if (/^TODO:/i.test(s)) return true;
    // humanoid 衣装語チェック（標準テンプレでも humanoid 衣装語が混入していれば上書き）
    // ※ "outfit" 単独は corefolder の costume variant 等で正当に出現し得るため対象外。
    //   具体的な衣服名（hoodie / blazer / coat / dress / pants / shoes 等）のみを対象とする。
    const humanoidGarmentRe = /\b(hoodie|blazer|coat|jacket|dress|bodysuit|pants|shorts|skirt|trousers|shoes|boots|socks|sneakers|loafers|stockings|leggings)\b/i;
    if (humanoidGarmentRe.test(s)) return true;
    // 標準テンプレ形か厳格チェック
    const isTemplate = /^Corefolder form:\s*a spherical cushion-like body in\b/i.test(s);
    if (isTemplate) return false;
    // 標準テンプレ形でない Corefolder form: ... は全て上書き対象
    return true;
}

// ─────────────────────────────────────────────────────────────────────

// ────────────────────────────────────────────────────────────────────────────
// scaffold 生成（**創作内容は生成しない**）
// ────────────────────────────────────────────────────────────────────────────

/**
 * GenderType から AI 用の人称タグを推定（構造的マッピング、創作生成ではない）。
 * @param {string|undefined} g
 * @returns {string}
 */
function genderTagOf(g) {
    if (!g || typeof g !== 'string') return 'TODO: 1girl|1boy|1other';
    if (/Female/i.test(g)) return '1girl';
    if (/Male/i.test(g)) return '1boy';
    return '1other';
}

/**
 * ConceptAge から age_appearance を粗く分類（構造的マッピング）。
 * @param {number|undefined} age
 * @returns {string}
 */
// ────────────────────────────────────────────────────────────────────────────
// クラス名 → 英語タグ マッピング（AI タグ用に調律済みのオーバーライド）
//
// ★ ここに無いクラスは Class 辞書（`#Dict_*` の `keyField: "Class"`）へ fallback する。
//   本 Map を辞書で置き換えてはいけない。両者はレジスタが異なり、
//   本 Map は AI プロンプト用タグ（小文字・`… class` 等）、辞書は固有名詞の表示名
//   （"Uni-Digits" 等）を持つ。29 件中 28 件で値が異なり、辞書優先にすると
//   既存 AIHints の identity_tags が総書き換えになる。
//   また `営業補助用個体` のように本 Map にしか無いクラスもあるため、辞書は superset ではない。
// ────────────────────────────────────────────────────────────────────────────

const CLASS_NAMES_EN = new Map([
    ['試験用個体',                    'test unit'],
    ['1桁番(ユニデジッツ)',            'uni-digits class'],
    ['1号機型',                       'type-1 unit'],
    ['10倍番(テンズデジッツ)',         'tens-digits class'],
    ['デシベルモデレーターズ',        'decibel moderators class'],
    ['マスターテールズ9',             'master tails nine class'],
    ['デュアルスリーズ',              'dual-threes class'],
    ['デュアルフォーズ',              'dual-fours class'],
    ['デュアルファイブズ',            'dual-fives class'],
    ['デュアルシックスズ',            'dual-sixes class'],
    ['デュアルセブンズ',              'dual-sevens class'],
    ['バーチャリティテールズ',        'virtuality tails class'],
    ['デュアルエイツ',                'dual-eights class'],
    ['9倍2桁番(ナインズデュアルズ)',   'nines-duals class'],
    ['デュアルキャリーズ',            'dual-carries class'],
    ['2号機型',                       'type-2 unit'],
    ['マスマティカコンストレイント',   'mathematica constraint class'],
    ['デュアルイレブンズ',            'dual-elevens class'],
    ['ワノマチ',                      'wa-no-machi class'],
    ['スクエアエリート',              'square elite class'],
    ['未完成個体',                    'unfinished unit'],
    ['開発システム用個体',            'development system unit'],
    ['調整個体',                      'adjustment unit'],
    ['退任個体',                      'retired unit'],
    ['10号機型',                      'type-10 unit'],
    ['営業補助用個体',                'business support unit'],
    ['開発者',                        'developer'],
    ['最高経営所長',                  'chief executive director'],
    ['最高技術所長',                  'chief technical director'],
]);

/** work 単位でグローバル + 作品ローカルの Class 辞書をマージしてキャッシュする */
const classDictCache = new Map();

/**
 * `data/Dictionaries/`（グローバル）と `data/Works_<work>/Dictionaries/`（作品ローカル）から
 * `keyField === 'Class'` の辞書を集め、Class → Class_EN の Map を返す。
 * 対象辞書は各 `db_meta.json` の `Dictionaries` 宣言から導出し、ファイル名はハードコードしない
 * （`dictFile` 未指定時は `#Dict_<Name>` → `dict_<Name>.json` を既定とする）。
 *
 * `scopeField`（`#Dict_Triples` の `isTriple: true` 等）はラベル引きには適用しない。
 * 全 7 辞書 88 対訳でユニーク Class 88 件・値の衝突 0 件を実測しており、
 * スコープを見なくても引ける名称が一意に定まるため。
 *
 * 辞書 / メタが欠損・破損していても例外を投げず空 Map を返す（作品別メタ欠損耐性と同じ思想）。
 * @param {string} work
 * @returns {Map<string,string>}
 */
export function loadMergedClassDictEN(work) {
    if (classDictCache.has(work)) return classDictCache.get(work);

    const readDir = (dir) => {
        const out = new Map();
        const metaPath = path.join(dir, 'db_meta.json');
        if (!fs.existsSync(metaPath)) return out;
        let meta;
        try {
            meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
        } catch {
            return out;
        }
        for (const [key, def] of Object.entries(meta?.Dictionaries ?? {})) {
            if (def?.keyField !== 'Class') continue;
            const file = def.dictFile ?? `dict_${key.replace(/^#Dict_/, '')}.json`;
            const p = path.join(dir, file);
            if (!fs.existsSync(p)) continue;
            try {
                const arr = JSON.parse(fs.readFileSync(p, 'utf8'));
                if (!Array.isArray(arr)) continue;
                for (const e of arr) {
                    if (e?.Class && e?.Class_EN) out.set(e.Class, e.Class_EN);
                }
            } catch {
                // 壊れた辞書 1 本で全体を落とさない
            }
        }
        return out;
    };

    // loadMergedVarsDef と同じ合流順（作品ローカルがグローバルを上書き）
    const merged = new Map([
        ...readDir(path.join(REPO_ROOT, 'data', 'Dictionaries')),
        ...readDir(path.join(REPO_ROOT, 'data', `Works_${work}`, 'Dictionaries')),
    ]);
    classDictCache.set(work, merged);
    return merged;
}

/** work 単位で AI_Unready な Progress 値の集合をキャッシュする */
const aiUnreadyCache = new Map();

/**
 * AIHints の新規付与を見送るべき Progress 値の集合を `$EnumDef_Progress` から解決する。
 *
 * 判定の**正はスキーマ側**（`data/db_meta.json` の `General.$VarsDef.$EnumDef_Progress`）であり、
 * 本ツールは語彙のハードコードを持たない。作品ローカルの拡張にも追従できるよう
 * `loadMergedVarsDef()`（グローバル + 作品ローカルの合流）経由で読む。
 *
 * 解決順:
 *   ① `AI_Unready` の明示（boolean）
 *   ② 未宣言なら `isForSecondary === true` へフォールバック
 *      （二次創作向けの進捗段階は AIHints の新規付与対象にしない。
 *        `AI_Unready` を明示しなくても拾えるようにするための保険）
 *
 * ★ `AI_Unready` は**権利上の可否を一切表さない**（それは `Databases.#DB_*` の `AI_Optout` の役割）。
 *   本フラグは「その進捗段階は AIHints を作るには未成熟」という充填状況の宣言であり、
 *   scaffold パスの soft skip にのみ効く。詳細は `docs/api-sw-spec.md` §5.5。
 *
 * @param {string} work
 * @returns {Set<string>} AI_Unready と判定された Progress 値の集合
 */
export function loadAiUnreadyProgressValues(work) {
    if (aiUnreadyCache.has(work)) return aiUnreadyCache.get(work);
    const enumDef = loadMergedVarsDef(work)?.$EnumDef_Progress ?? {};
    const out = new Set();
    for (const entry of Object.values(enumDef)) {
        if (!isObject(entry) || typeof entry.Progress !== 'string') continue;
        const unready = (typeof entry.AI_Unready === 'boolean')
            ? entry.AI_Unready
            : entry.isForSecondary === true;
        if (unready) out.add(entry.Progress);
    }
    aiUnreadyCache.set(work, out);
    return out;
}

/**
 * Class 配列を英語タグ配列に変換する。
 * 優先順: ① CLASS_NAMES_EN（AI タグ用に調律済みの正）
 *         ② Class 辞書の Class_EN（グローバル + 作品ローカル）
 *         ③ TODO プレースホルダ
 * ★ 日本語を素通しさせない。本ツールは創作内容を発明せず TODO を出す方針のため、
 *   未対訳は TODO として可視化する（旧実装は raw の日本語を identity_tags へ漏らしていた）。
 * @param {string[]|undefined} classArray
 * @param {string} work 作品名（Class 辞書の解決に使う）
 * @returns {string[]}
 */
function classTagsOf(classArray, work) {
    if (!Array.isArray(classArray) || classArray.length === 0) return [];
    const dict = loadMergedClassDictEN(work);
    return classArray
        .map(c => CLASS_NAMES_EN.get(c) ?? dict.get(c) ?? `TODO: English tag for Class "${c}"`)
        .filter(Boolean);
}

function ageBandOf(age) {
    if (typeof age !== 'number' || !Number.isFinite(age)) return 'TODO: e.g., teenager';
    if (age < 13) return 'child';
    if (age < 16) return 'early teenager';
    if (age < 20) return 'teenager';
    if (age < 30) return 'young adult';
    if (age < 50) return 'adult';
    return 'mature adult';
}

/**
 * Height_cm から英語の体格バンド文字列を返す（AppearanceDetail 駆動再構築での
 * silhouette_features / ai_tags の正源として使用する）。
 * @param {number|undefined|null} height
 * @returns {string|null}
 */
function heightBandOf(height) {
    if (typeof height !== 'number' || !Number.isFinite(height)) return null;
    if (height < 140) return `petite stature (about ${height}cm)`;
    if (height < 150) return `short stature (about ${height}cm)`;
    if (height < 160) return `average stature (about ${height}cm)`;
    if (height < 170) return `slightly tall stature (about ${height}cm)`;
    return `tall stature (about ${height}cm)`;
}

/**
 * 二層 AIHints scaffold を組み立てる。
 * - 創作面（identity_tags 本体、台詞、性格描写など）は **TODO 文字列** で残す。
 * - 構造面（form の有無、reference_images URL、age band、gender tag）は確定値を入れる。
 *
 * @param {any} record
 * @param {ImageInfo} imageInfo
 * @param {string} work       作品名（work_common 解決に使用）
 * @returns {any} AIHints オブジェクト
 */
function buildScaffold(record, imageInfo, work) {
    const num = record.Num;
    const genderTag = genderTagOf(record.GenderType);
    const ageBand = ageBandOf(record.ConceptAge);
    const conceptUrl = imageInfo.common.concept ?? null;
    const artUrls = imageInfo.corefolderArtImages.map(i => i.url);
    const tailHint = buildTailDescription(parseTailsUnit(record.TailsUnit, loadMergedVarsDef(work)));

    const common = {
        identity_tags: [
            `number '${num}' as her/his core identifier`,
            'TODO: add 3-5 more distinctive identity tags',
        ],
        silhouette_features: [
            `TODO: describe silhouette (refer to TailsUnit: ${tailHint})`,
        ],
        immutable_traits: [
            'digital construct (NumberTales unit)',
            'TODO: add immutable physical traits',
        ],
        expression_tendency: [
            'TODO: e.g., confident smirk / soft smile / neutral gaze',
        ],
        age_appearance: ageBand,
        palette_priority: {
            primary: 'TODO: #RRGGBB (primary color)',
            secondary: 'TODO: #RRGGBB (secondary color)',
            accent: 'TODO: #RRGGBB (accent color)',
        },
        natural_language_description: 'TODO: 1-sentence neutral summary of appearance and demeanor.',
        reference_images: buildCommonReferenceImages(imageInfo.common),
    };

    /** @type {Record<string, any>} */
    const forms = {};

    // corefolder form
    if (imageInfo.corefolderUrl !== null) {
        forms.corefolder = buildCorefolderForm(
            num, genderTag, ageBand, imageInfo.corefolderUrl, conceptUrl, artUrls.length ? artUrls : undefined,
        );
    } else {
        forms.corefolder = null;
    }

    // humanoid form
    if (imageInfo.humanoidImages.length > 0) {
        forms.humanoid = buildHumanoidForm(num, genderTag, ageBand, imageInfo.humanoidImages, conceptUrl);
    }

    // work_common: 作品共通の参照画像（コアフォルダ/ヒューマノイド設計図）
    const workCommon = buildWorkCommonBlock(work);

    return {
        common,
        work_common: workCommon,
        forms,
        // alt_modes: 将来予約（コアフォルダにヒューマノイド衣装を着せるモード等）
        alt_modes: null,
    };
}

/**
 * common.reference_images を組み立てる。
 * - どのスロットも見つからなければ `null` を返し、schema 上の #Null を採用する。
 * - スロット順: main(=concept) を主キーとし、`concept` 名も衰れず明示する。
 *
 * @param {CommonRefs} c
 * @returns {Record<string, any>|null}
 */
function buildCommonReferenceImages(c) {
    const hasAny = c.concept || c.main || c.concept_variants.length > 0 || c.catalog || c.design_sheet;
    if (!hasAny) return null;
    /** @type {Record<string, any>} */
    const ref = {};
    if (c.concept) {
        ref.main = c.concept;
        ref.concept = c.concept;
    } else if (c.main) {
        ref.main = c.main;
    }
    if (c.concept_variants.length > 0) ref.concept_variants = c.concept_variants;
    if (c.catalog) ref.catalog = c.catalog;
    if (c.design_sheet) ref.design_sheet = c.design_sheet;
    return ref;
}

/**
 * フォーム別の reference_images を組み立てる。
 * concept 画像がある場合はそれを主参照 (`main`) とし、
 * 形態固有画像は `formKey`（`"corefolder"` / `"humanoid"` 等）に格納する。
 * concept がない場合は `main = formSpecificUrl` として従来動作を維持する。
 *
 * @param {string|null} conceptUrl   concept 画像の URL（形態共通デザイン基準）
 * @param {string|null} formSpecificUrl   形態固有の代表画像 URL
 * @param {'corefolder'|'humanoid'} formKey   形態名キー
 * @param {string[]} [extraArts]   追加アート画像 URL 配列（corefolder_arts 等）
 * @returns {Record<string, any>|null}
 */
function buildFormReferenceImages(conceptUrl, formSpecificUrl, formKey, extraArts) {
    /** @type {Record<string, any>} */
    const ref = {};
    if (conceptUrl) {
        // concept が主参照。形態固有画像は名前付きスロットへ。
        ref.main = conceptUrl;
        if (formSpecificUrl) ref[formKey] = formSpecificUrl;
    } else if (formSpecificUrl) {
        // concept なし: 形態固有画像を main として使用（後方互換）
        ref.main = formSpecificUrl;
    } else {
        return null;
    }
    // 追加アート画像（corefolder_arts 等）
    if (extraArts && extraArts.length > 0) {
        ref.corefolder_arts = extraArts;
    }
    return ref;
}

/**
 * humanoid 形態の reference_images を組み立てる。
 * 先頭を代表画像として採用し、2 件目以降は `label`（重複時は連番付与）で
 * named slot として積む。`buildScaffold` / `buildSuggestedScaffold` の双方から使う。
 *
 * @param {Array<{url: string, label: string}>} images  humanoid 画像（1 件以上）
 * @param {string|null} conceptUrl  concept 画像 URL（形態共通デザイン基準）
 * @returns {Record<string, string>}
 */
function buildHumanoidReferenceImages(images, conceptUrl) {
    const firstUrl = images[0].url;
    /** @type {Record<string, string>} */
    const extraHumanoid = {};
    for (let k = 1; k < images.length; k++) {
        const { url, label } = images[k];
        let key = label || `variant${k}`;
        if (extraHumanoid[key] !== undefined) key = `${key}_${k}`;
        extraHumanoid[key] = url;
    }
    const refs = buildFormReferenceImages(conceptUrl, firstUrl, 'humanoid') ?? { main: firstUrl };
    // 2件目以降の humanoid 画像を named slot として追記
    for (const [k, v] of Object.entries(extraHumanoid)) refs[k] = v;
    return refs;
}

/**
 * @param {number} num
 * @param {string} genderTag
 * @param {string} ageBand
 * @param {string} url          corefolder 代表画像 URL
 * @param {string|null} conceptUrl  concept 画像 URL（形態共通デザイン基準）
 * @param {string[]} [artUrls]  corefolder アート画像 URL 群（arts/corefolders 系）
 */
function buildCorefolderForm(num, genderTag, ageBand, url, conceptUrl, artUrls) {
    return {
        form_tags: ['corefolder form'],
        outfit_features: [
            'TODO: outfit items (hoodie, harness, marking, etc.)',
        ],
        silhouette_notes: buildDefaultSilhouetteNotes(num, 'corefolder'),
        immutable_constraints: [...COREFOLDER_DEFAULT_IMMUTABLE_CONSTRAINTS],
        negative_keywords: [...COREFOLDER_DEFAULT_NEGATIVE_KEYWORDS],
        ai_tags: [
            'corefolder form',
            genderTag,
            ageBand,
            'TODO: add hair / eye / tail / outfit tags',
        ],
        negative_visuals: [
            'cat ears',
            `fewer or more than the canonical tail count for #${num}`,
            'humanoid casual outfit',
        ],
        natural_language_description: 'TODO: 1-sentence description of the corefolder form.',
        prompt_export: '',
        negative_prompt_export: '',
        reference_images: buildFormReferenceImages(conceptUrl, url, 'corefolder', artUrls),
    };
}

/**
 * @param {number} num
 * @param {string} genderTag
 * @param {string} ageBand
 * @param {Array<{url: string, label: string}>} images
 * @param {string|null} conceptUrl  concept 画像 URL（形態共通デザイン基準）
 */
function buildHumanoidForm(num, genderTag, ageBand, images, conceptUrl) {
    const refs = buildHumanoidReferenceImages(images, conceptUrl);
    return {
        form_tags: ['humanoid form'],
        outfit_features: [
            'TODO: humanoid outfit items',
        ],
        silhouette_notes: buildDefaultSilhouetteNotes(num, 'humanoid'),
        immutable_constraints: [
            `TODO: per-character immutable constraints for humanoid form of #${num}`,
        ],
        negative_keywords: [
            `TODO: per-character negative keywords for humanoid form of #${num}`,
        ],
        ai_tags: [
            'humanoid form',
            genderTag,
            ageBand,
            'TODO: add hair / eye / outfit tags',
        ],
        negative_visuals: [
            'corefolder hoodie',
            'safety harness',
            'cat ears',
        ],
        natural_language_description: 'TODO: 1-sentence description of the humanoid form.',
        prompt_export: '',
        negative_prompt_export: '',
        reference_images: refs,
    };
}

// ────────────────────────────────────────────────────────────────────────────
// --suggest モード: 既存フィールドからタグ候補を導出するヘルパー群
// ────────────────────────────────────────────────────────────────────────────

/**
 * `TailShapeType` の英語ラベルから、耳タグ等に使う簡易な種別語を機械的に導出する。
 * 創作内容の生成ではなく、既存ラベル文字列の整形（括弧除去・小文字化・"type" 接尾辞除去）のみ。
 * `normalizeMotifEntry`（重複検出用の括弧除去・小文字化ヘルパー）を再利用する。
 *
 * @param {string|null} shapeLabel  resolveEnumLabelEN 済みの $EnumDef_TailShapeType ラベル（例: "Fox (branched)"）
 * @returns {string|null}
 */
function deriveAnimalWordFromShapeLabel(shapeLabel) {
    if (!shapeLabel) return null;
    const stripped = normalizeMotifEntry(shapeLabel).replace(/-?\s*type\b/gi, '').trim();
    return stripped || null;
}

/**
 * `record.AppearanceDetail[]` から `#Element_Ear` エントリを探し、`vdict_EarShapeType` を
 * `$EnumDef_EarShapeType`（NumberTales work-local、develop ブランチで TailShapeType とは
 * 独立した軸として整備済み）で解決した英語ラベル（例: "Fox"）を返す。
 * 尻尾形状（TailShapeType）からの推測は行わない — 耳と尻尾は別軸であるため、
 * 実際の Ear エントリが無ければ素直に `null` を返し、呼び出し側は TODO フォールバックへ委ねる。
 * 複数 Ear エントリがある場合は先頭の解決成功分を採用する。
 * @param {any} record
 * @param {Record<string, any>} varsDef  loadMergedVarsDef() の返り値
 * @returns {string|null}
 */
export function resolveEarShapeLabel(record, varsDef) {
    const entries = Array.isArray(record?.AppearanceDetail) ? record.AppearanceDetail : [];
    for (const entry of entries) {
        if (entry?.DesignElement !== '#Element_Ear') continue;
        for (const attr of Array.isArray(entry.Attrs) ? entry.Attrs : []) {
            if (attr?.AttrLabel !== '#DesignAttr_Ear' || !attr.vdict_EarShapeType) continue;
            const label = resolveEnumLabelEN(varsDef, attr.vdict_EarShapeType, '$EnumDef_EarShapeType', 'EarShapeType');
            if (label) return label;
        }
    }
    return null;
}

/**
 * `TailsUnit`（構造化配列 `$Def_TailsUnit[]`）の先頭エントリから、
 * 形状・本数・分岐・方向を構造化して抽出する。創作内容の生成ではなく、
 * 既存の enum キー（`TailShapeType`/`Laterality`）を `$EnumDef_*` で解決するだけの変換処理。
 * 複数エントリを持つレコードでも `TailsUnit[0]`（主形状）のみを対象とする。
 *
 * @param {Array<any>|undefined} tailsUnit  record.TailsUnit（$Def_TailsUnit[]）
 * @param {Record<string, any>} varsDef     loadMergedVarsDef() の返り値
 * @returns {{
 *   shapeLabel: string,
 *   animalWord: string|null,
 *   count: number|null,
 *   segment: number|null,
 *   branches: Array<{ lateralityLabel: string|null, tailCount: number|null, clusterCount: number|null }>|null,
 *   direction: { fromLabel: string|null, toLabel: string|null }|null,
 *   branching: boolean,
 * } | null}
 */
export function parseTailsUnit(tailsUnit, varsDef) {
    if (!Array.isArray(tailsUnit) || tailsUnit.length === 0) return null;
    const entry = tailsUnit[0];
    if (!entry || typeof entry !== 'object') return null;

    const shapeLabel = resolveEnumLabelEN(varsDef, entry.TailShapeType, '$EnumDef_TailShapeType', 'TailShapeType');
    if (!shapeLabel) return null;

    const count = typeof entry.Count === 'number' ? entry.Count : null;
    const segment = typeof entry.Segment === 'number' ? entry.Segment : null;

    const branches = (Array.isArray(entry.Branches) && entry.Branches.length > 0)
        ? entry.Branches.filter(b => b && typeof b === 'object').map(b => ({
            lateralityLabel: b.Laterality
                ? (resolveEnumLabelEN(varsDef, b.Laterality, '$EnumDef_Laterality', 'Laterality') || null)
                : null,
            tailCount: typeof b.TailCount === 'number' ? b.TailCount : null,
            clusterCount: typeof b.ClusterCount === 'number' ? b.ClusterCount : null,
        }))
        : null;

    const direction = (entry.LayoutDirection && typeof entry.LayoutDirection === 'object')
        ? {
            fromLabel: entry.LayoutDirection.LayoutFrom
                ? (resolveEnumLabelEN(varsDef, entry.LayoutDirection.LayoutFrom, '$EnumDef_Laterality', 'Laterality') || null)
                : null,
            toLabel: entry.LayoutDirection.LayoutTo
                ? (resolveEnumLabelEN(varsDef, entry.LayoutDirection.LayoutTo, '$EnumDef_Laterality', 'Laterality') || null)
                : null,
        }
        : null;

    const branching = Array.isArray(branches) && branches.length > 1;
    const animalWord = deriveAnimalWordFromShapeLabel(shapeLabel);

    return { shapeLabel, animalWord, count, segment, branches, direction, branching };
}

/**
 * TailsUnit 解析結果から尾の英語説明文字列を生成する。
 * @param {ReturnType<typeof parseTailsUnit>} tu
 * @returns {string}
 */
export function buildTailDescription(tu) {
    if (!tu?.shapeLabel || tu.count == null) return 'TODO: tail description from TailsUnit';
    const parts = [];
    if (tu.branching) parts.push('branching');
    parts.push(tu.animalWord || tu.shapeLabel.toLowerCase());
    parts.push(tu.count === 1 ? 'single tail' : `${tu.count} tails`);
    return parts.join(' ');
}

/**
 * TailsUnit 解析結果から、画像生成 AI 向けの「尾本数の内訳」説明文字列を生成する。
 * `Branches`/`LayoutDirection` の実データがあれば TODO なしで具体的に組み立て、
 * 無ければ本数のみの簡潔な文に留める（`lib/section-renders/tailsUnit.js` の
 * `formatBranch`/`formatLayoutDirection` と同じ段の並び・方向の書き方を踏襲する。段ごとの本数は
 * UI の "N tails xM clusters" ではなく "N tails in M clusters" とし、段の合計本数だと分かるようにする）。
 *
 * @param {ReturnType<typeof parseTailsUnit>} tu
 * @returns {string|null}
 */
export function buildTailBundleDescription(tu) {
    if (!tu?.count) return null;
    const tailWord = tu.count === 1 ? 'tail' : 'tails';
    const branchTexts = (Array.isArray(tu.branches) ? tu.branches : [])
        .filter(b => b.tailCount != null && b.clusterCount != null)
        .map(b => {
            // TailCount はその段の合計本数（Count = Σ TailCount）。"3 tails x2 clusters" は
            // 「3本ずつ2束 = 6本」とも読めて生成 AI が本数を倍にするため、"in" で段の合計と分かる形にする。
            const tails = b.tailCount === 1 ? 'tail' : 'tails';
            const clusters = b.clusterCount === 1 ? 'cluster' : 'clusters';
            const pair = `${b.tailCount} ${tails} in ${b.clusterCount} ${clusters}`;
            return b.lateralityLabel ? `${b.lateralityLabel}: ${pair}` : pair;
        });

    if (branchTexts.length === 0) {
        return `exactly ${tu.count} ${tailWord} total, no more no less`;
    }

    const dir = (tu.direction?.fromLabel && tu.direction?.toLabel)
        ? `from ${tu.direction.fromLabel} to ${tu.direction.toLabel} — `
        : '';
    return `exactly ${tu.count} ${tailWord} total: ${dir}${branchTexts.join(', ')}, no more no less`;
}

/**
 * Character フィールドのテキストから表情傾向タグをキーワードマッピングで抽出する。
 * LLM 生成ではなく、既存設定テキストのキーワード変換。
 *
 * @param {string|undefined} characterText
 * @returns {string[]|null}  タグ候補配列（最大3件）。マッチなければ null。
 */
export function extractExpressionHints(characterText) {
    if (!characterText || typeof characterText !== 'string') return null;

    const MAP = [
        ['楽観', 'optimistic cheerful expression'],
        ['明るい', 'bright cheerful expression'],
        ['クール', 'cool detached expression'],
        ['無口', 'quiet expressionless'],
        ['活発', 'energetic lively expression'],
        ['元気', 'energetic cheerful expression'],
        ['内向', 'shy introverted expression'],
        ['おとなし', 'gentle quiet expression'],
        ['冷静', 'calm composed expression'],
        ['真面目', 'serious earnest expression'],
        ['自信', 'confident expression'],
        ['挑戦', 'daring confident expression'],
        ['頑固', 'stubborn determined expression'],
        ['優しい', 'warm gentle expression'],
        ['勢い', 'spirited energetic expression'],
        ['神秘', 'mysterious calm expression'],
        ['不思議', 'curious wondering expression'],
        ['鋭い', 'sharp focused expression'],
        ['賢い', 'intelligent composed expression'],
        ['天然', 'carefree airheaded expression'],
        ['無邪気', 'innocent carefree expression'],
        ['几帳面', 'precise attentive expression'],
        ['マイペース', 'easygoing relaxed expression'],
        ['陽気', 'cheerful energetic expression'],
        ['穏やか', 'calm peaceful expression'],
        ['不器用', 'earnest awkward expression'],
        ['ツン', 'tsundere defensive expression'],
    ];

    const found = [];
    for (const [jp, en] of MAP) {
        if (characterText.includes(jp)) found.push(en);
    }
    return found.length > 0 ? found.slice(0, 3) : null;
}

/**
 * Summary の先頭文から natural_language_description 用の翻訳ヒントを生成する。
 * 実際の英訳は Agent（Copilot）が行う想定で、日本語原文をヒント付きで埋め込む。
 *
 * @param {string|undefined} summary
 * @returns {string}
 */
function buildNlDescriptionHint(summary) {
    if (!summary || typeof summary !== 'string') {
        return 'TODO: 1-sentence neutral summary of appearance and demeanor.';
    }
    const first = summary.split(/\n|。/)[0].trim();
    if (first.length < 5) return 'TODO: 1-sentence neutral summary.';
    return `[TRANSLATE \u2192 1 English sentence]: ${first}`;
}

/**
 * TailsUnit 解析結果・形態種別・実際の耳形状（AppearanceDetail #Element_Ear 由来）から
 * negative_visuals の推定リストを生成する。
 *
 * @param {ReturnType<typeof parseTailsUnit>} tu
 * @param {'corefolder'|'humanoid'} formType
 * @param {string|null} [earAnimalWord]  resolveEarShapeLabel() の結果を小文字化したもの（例: "fox"）
 * @returns {string[]}
 */
function buildNegativeVisuals(tu, formType, earAnimalWord) {
    const negatives = [];
    // キャラクター自身の耳（AppearanceDetail #Element_Ear が正源）以外の耳タグを禁止
    if (earAnimalWord !== 'cat')    negatives.push('cat ears');
    if (earAnimalWord !== 'rabbit') negatives.push('rabbit ears');
    // 正規尾数と異なる本数の禁止
    if (tu?.count != null) {
        negatives.push(`fewer or more than ${tu.count} tail(s)`);
    }
    // 形態固有の服装制約
    // 注意: 'safety device harness' は 15(トウゴ)固有の設定。標準キャラのデフォルトには含めない
    if (formType === 'corefolder') {
        negatives.push('humanoid casual outfit');
    } else if (formType === 'humanoid') {
        negatives.push('corefolder hoodie');
    }
    return negatives;
}

/**
 * --suggest モード向け corefolder 形態 scaffold を生成する。
 * 確定可能な要素（動物耳・尾・gender・age）を埋め込み、
 * 確定タグだけを結合した prompt_export を先行生成する。
 *
 * @param {number} num
 * @param {string} genderTag
 * @param {string} ageBand
 * @param {ReturnType<typeof parseTailsUnit>} tu
 * @param {string} url                corefolder 代表画像 URL
 * @param {any} record
 * @param {string|null} conceptUrl    concept 画像 URL（形態共通デザイン基準。main に優先）
 * @param {string[]} [artUrls]        corefolder アート URL 群
 * @param {string|null} [earShapeLabel]  resolveEarShapeLabel() の結果（例: "Fox"）
 * @returns {any}
 */
function buildSuggestedCorefolderForm(num, genderTag, ageBand, tu, url, record, conceptUrl, artUrls, earShapeLabel) {
    const tailDesc = buildTailDescription(tu);
    const earAnimalWord = earShapeLabel ? earShapeLabel.toLowerCase() : null;
    const earTag = earAnimalWord ? `${earAnimalWord} ears` : 'TODO: ear type (no AppearanceDetail #Element_Ear entry found)';

    const aiTags = [
        'corefolder form',
        genderTag,
        ageBand,
        earTag,
        tailDesc,
        'TODO: hair color and style',
        'TODO: eye color',
        'TODO: corefolder outfit key terms',
    ];
    const negativeVisuals = buildNegativeVisuals(tu, 'corefolder', earAnimalWord);

    // 確定タグだけ prompt_export に先行生成（TODO は省く）
    const promptExport = joinConfirmedTags(aiTags);
    const negExport = joinConfirmedTags(negativeVisuals);

    // InStory からコアフォルダ形態の記述があれば翻訳ヒントとして提示
    const inStoryRaw = record.InStory;
    const inStoryHint = (typeof inStoryRaw === 'string' && inStoryRaw.length > 5)
        ? `[TRANSLATE COREFOLDER SECTION \u2192 1 sentence]: ${String(inStoryRaw).slice(0, 150)}`
        : 'TODO: 1-sentence description of the corefolder form.';

    return {
        form_tags: ['corefolder form'],
        outfit_features: [
            'TODO: corefolder outfit features (hoodie / harness / marking details)',
        ],
        silhouette_notes: buildDefaultSilhouetteNotes(num, 'corefolder'),
        immutable_constraints: [...COREFOLDER_DEFAULT_IMMUTABLE_CONSTRAINTS],
        negative_keywords: [...COREFOLDER_DEFAULT_NEGATIVE_KEYWORDS],
        ai_tags: aiTags,
        negative_visuals: negativeVisuals,
        natural_language_description: inStoryHint,
        prompt_export: promptExport,
        negative_prompt_export: negExport,
        reference_images: buildFormReferenceImages(conceptUrl, url, 'corefolder', artUrls?.length ? artUrls : undefined),
    };
}

/**
 * --suggest モード向け humanoid 形態 scaffold を生成する。
 *
 * @param {number} num
 * @param {string} genderTag
 * @param {string} ageBand
 * @param {ReturnType<typeof parseTailsUnit>} tu
 * @param {Array<{url: string, label: string}>} images
 * @param {any} record
 * @param {string|null} conceptUrl  concept 画像 URL（形態共通デザイン基準）
 * @param {string|null} [earShapeLabel]  resolveEarShapeLabel() の結果（例: "Fox"）
 * @returns {any}
 */
function buildSuggestedHumanoidForm(num, genderTag, ageBand, tu, images, record, conceptUrl, earShapeLabel) {
    const refs = buildHumanoidReferenceImages(images, conceptUrl);

    const tailDesc = buildTailDescription(tu);
    const earAnimalWord = earShapeLabel ? earShapeLabel.toLowerCase() : null;
    const earTag = earAnimalWord ? `${earAnimalWord} ears` : 'TODO: ear type (no AppearanceDetail #Element_Ear entry found)';

    const aiTags = [
        'humanoid form',
        genderTag,
        ageBand,
        earTag,
        tailDesc,
        'TODO: hair color and style',
        'TODO: eye color',
        'TODO: humanoid outfit key terms',
    ];
    const negativeVisuals = buildNegativeVisuals(tu, 'humanoid', earAnimalWord);

    const promptExport = joinConfirmedTags(aiTags);
    const negExport = joinConfirmedTags(negativeVisuals);

    return {
        form_tags: ['humanoid form'],
        outfit_features: [
            'TODO: humanoid outfit features',
        ],
        silhouette_notes: buildDefaultSilhouetteNotes(num, 'humanoid'),
        immutable_constraints: [
            `TODO: per-character immutable constraints for humanoid form of #${num}`,
        ],
        negative_keywords: [
            `TODO: per-character negative keywords for humanoid form of #${num}`,
        ],
        ai_tags: aiTags,
        negative_visuals: negativeVisuals,
        natural_language_description: 'TODO: 1-sentence description of the humanoid form.',
        prompt_export: promptExport,
        negative_prompt_export: negExport,
        reference_images: refs,
    };
}

/**
 * --suggest モード向けの二層 AIHints scaffold を組み立てる。
 * 基本 buildScaffold と異なり、既存フィールドから導出できる値を積極的に埋め込む。
 *
 * 自動導出できるフィールド:
 *  - TailsUnit    → 耳タグ / 尾タグ / immutable_traits / negative_visuals
 *  - GenderType   → 1girl / 1boy / 1other（genderTagOf と同じロジック）
 *  - ConceptAge   → age_appearance（ageBandOf と同じロジック）
 *  - Character    → expression_tendency キーワードマッピング
 *  - Summary      → natural_language_description 翻訳ヒント（Agent が英訳して完成）
 *  - Images.*     → reference_images URL（resolveImageInfo 済み）
 *
 * 残る TODO（palette_priority / 視覚系詳細 / InStory 翻訳）は
 * `.github/prompts/aihints-fill.prompt.md` の Agent セッションまたは手動で完成させる。
 *
 * @param {any} record
 * @param {ImageInfo} imageInfo
 * @param {string} work       作品名（work_common 解決に使用）
 * @returns {any} AIHints オブジェクト
 */
function buildSuggestedScaffold(record, imageInfo, work) {
    const num = record.Num;
    const genderTag = genderTagOf(record.GenderType);
    const ageBand = ageBandOf(record.ConceptAge);
    const varsDef = loadMergedVarsDef(work);
    const tu = parseTailsUnit(record.TailsUnit, varsDef);
    const conceptUrl = imageInfo.common.concept ?? null;
    const artUrls = imageInfo.corefolderArtImages.map(i => i.url);
    const exprHints = extractExpressionHints(record.Character);
    const tailDesc = buildTailDescription(tu);
    const earShapeLabel = resolveEarShapeLabel(record, varsDef);
    const earAnimalWord = earShapeLabel ? earShapeLabel.toLowerCase() : null;
    const earTag = earAnimalWord ? `${earAnimalWord} ears` : null;

    // identity_tags: Num + 動物種 + TODO（視覚的識別子は Agent / 手動で補完）
    const identityTags = [`number '${num}' as core identifier`];
    if (tu?.animalWord) identityTags.push(`${tu.animalWord}-type android unit`);
    identityTags.push('TODO: add 2-3 distinctive visual identity tags');

    // silhouette_features: 耳・尾は確定。髪/目は視覚情報が必要のため TODO。
    const silhouetteFeatures = [];
    if (earTag) silhouetteFeatures.push(earTag);
    silhouetteFeatures.push(tailDesc);
    silhouetteFeatures.push('TODO: hair color and length');
    silhouetteFeatures.push('TODO: eye color');
    // [D] 尾本数テンプレ：TailsUnit の Branches/LayoutDirection 実データから具体的に生成（TODO なし）
    const bundleDesc = buildTailBundleDescription(tu);
    if (bundleDesc) silhouetteFeatures.push(bundleDesc);

    // immutable_traits: 構造的に変わらない形質（動物耳・尾の種類/本数）
    const immutableTraits = ['digital construct (NumberTales unit)'];
    if (earTag) immutableTraits.push(`${earTag} (immutable)`);
    if (tu?.shapeLabel) {
        immutableTraits.push(`${buildTailDescription(tu)} (immutable count)`);
    }
    // [E] 番号ロゴの設置箱所を 1 スロットに固定（複数尾へのバラ擒き抑制）
    immutableTraits.push(
        `TODO: number '${num}' marking placement (single fixed slot, e.g., back center / collar tag / harness front)`,
    );

    // expression_tendency: Character フィールドのキーワードから候補を抽出
    const expressionTendency = exprHints
        ?? ['TODO: expression based on Character field'];

    // natural_language_description: Summary 先頭文を翻訳ヒントとして提示
    const naturalLanguageDescription = buildNlDescriptionHint(record.Summary);

    const common = {
        identity_tags: identityTags,
        silhouette_features: silhouetteFeatures,
        immutable_traits: immutableTraits,
        expression_tendency: expressionTendency,
        age_appearance: ageBand,
        palette_priority: {
            primary: 'TODO: #RRGGBB (primary color)',
            secondary: 'TODO: #RRGGBB (secondary color)',
            accent: 'TODO: #RRGGBB (accent color)',
        },
        natural_language_description: naturalLanguageDescription,
        reference_images: buildCommonReferenceImages(imageInfo.common),
    };

    /** @type {Record<string, any>} */
    const forms = {};

    if (imageInfo.corefolderUrl !== null) {
        forms.corefolder = buildSuggestedCorefolderForm(
            num, genderTag, ageBand, tu, imageInfo.corefolderUrl, record,
            conceptUrl, artUrls.length ? artUrls : undefined, earShapeLabel,
        );
    } else {
        forms.corefolder = null;
    }

    if (imageInfo.humanoidImages.length > 0) {
        forms.humanoid = buildSuggestedHumanoidForm(
            num, genderTag, ageBand, tu, imageInfo.humanoidImages, record, conceptUrl, earShapeLabel,
        );
    }

    // work_common: 作品共通の参照画像（コアフォルダ/ヒューマノイド設計図）
    const workCommon = buildWorkCommonBlock(work);

    return {
        common,
        work_common: workCommon,
        forms,
        // alt_modes: 将来予約（コアフォルダにヒューマノイド衣装を着せるモード等）
        alt_modes: null,
    };
}

// ────────────────────────────────────────────────────────────────────────────
// scaffold オブジェクト → 既存ファイル形式に揃えた整形済み JSON テキスト化
// ────────────────────────────────────────────────────────────────────────────

/**
 * AIHints オブジェクトを、レコード本文と同じインデント幅（4 スペース）に揃えた
 * 文字列に変換する。先頭/末尾の改行は含まない（呼び出し側で挿入位置を制御）。
 *
 * @param {any} aihints
 * @returns {string}
 */
function stringifyAihintsBlock(aihints) {
    // 標準の JSON.stringify を4スペースで適用し、各行を4スペース追加インデント。
    const json = JSON.stringify(aihints, null, 4);
    // 既存レコードは ASCII の `"key"` 形式 + UTF-8。JSON.stringify はそのまま準拠。
    return json
        .split('\n')
        .map((line, idx) => (idx === 0 ? line : '    ' + line))
        .join('\n');
}

// ────────────────────────────────────────────────────────────────────────────
// レコード単位のパッチ処理
// ────────────────────────────────────────────────────────────────────────────

/**
 * @typedef {Object} PatchResult
 * @property {number} num
 * @property {'patched'|'skipped-existing'|'skipped-no-image'|'skipped-progress'|'overwritten'|'refs-fixed'|'todos-filled'|'todos-unchanged'|'schema-upgraded'|'schema-unchanged'|'appearancedetail-applied'|'appearancedetail-unchanged'|'appearancedetail-cleared'|'appearancedetail-no-source'|'skipped-no-aihints'} status
 * @property {string} [note]
 */

/**
 * 既存の AIHints の JSON から導出できる TODO 項目のみを補完する（--fill-todos モード専用）。
 * 補完対象: identity_tags(Class), immutable_traits(number marking), age_appearance(ConceptAge),
 *           expression_tendency(Character)。
 * 補完対象外: palette_priority / silhouette_features 髪・目 / outfit_features / ai_tags 視覚系。
 * [TRANSLATE → ...] 形式の翻訳ヒントは変更しない。
 *
 * @param {string} text     ファイル全体テキスト
 * @param {number} openIdx  レコード `{` のインデックス
 * @param {number} closeIdx レコード `}` のインデックス
 * @param {any} record      パース済みレコードオブジェクト
 * @param {string} work     作品名（TailsUnit の $EnumDef_* 解決に使用）
 * @returns {{ text: string, changed: boolean }}
 */
function fillJsonTodosInRecord(text, openIdx, closeIdx, record, work) {
    const recText = text.slice(openIdx, closeIdx + 1);
    const rec = JSON.parse(recText);
    if (!rec.AIHints) throw new Error('fillJsonTodosInRecord: AIHints key not found');

    const aihints = JSON.parse(JSON.stringify(rec.AIHints));
    const num = rec.Num;
    let changed = false;

    // --- common.identity_tags: TODO → クラスタグ ---
    if (Array.isArray(aihints.common?.identity_tags)) {
        const classTags = classTagsOf(rec.Class, work);
        if (classTags.length > 0) {
            const expanded = [];
            for (const tag of aihints.common.identity_tags) {
                if (typeof tag === 'string' && tag.startsWith('TODO:')) {
                    // TODO スロットをクラスタグで展開（ただし重複は省く）
                    for (const ct of classTags) {
                        if (!expanded.includes(ct)) { expanded.push(ct); changed = true; }
                    }
                } else {
                    expanded.push(tag);
                }
            }
            aihints.common.identity_tags = expanded;
        }
    }

    // --- common.immutable_traits: number marking TODO → '#NN' marking ---
    if (Array.isArray(aihints.common?.immutable_traits)) {
        aihints.common.immutable_traits = aihints.common.immutable_traits.map(trait => {
            if (typeof trait === 'string' && trait.startsWith('TODO:') && /marking|number/i.test(trait)) {
                changed = true;
                return `'#${num}' number marking (immutable)`;
            }
            return trait;
        });
    }

    // --- common.age_appearance: TODO → ageBandOf ---
    if (typeof aihints.common?.age_appearance === 'string' && aihints.common.age_appearance.startsWith('TODO:')) {
        const band = ageBandOf(rec.ConceptAge);
        if (!band.startsWith('TODO:')) {
            aihints.common.age_appearance = band;
            changed = true;
        }
    }

    // --- common.expression_tendency: TODO → extractExpressionHints ---
    if (Array.isArray(aihints.common?.expression_tendency)) {
        const expanded = [];
        for (const e of aihints.common.expression_tendency) {
            if (typeof e === 'string' && e.startsWith('TODO:')) {
                const hints = extractExpressionHints(rec.Character);
                if (hints && hints.length > 0) {
                    expanded.push(...hints);
                    changed = true;
                } else {
                    expanded.push(e); // 変換できなければ保持
                }
            } else {
                expanded.push(e);
            }
        }
        aihints.common.expression_tendency = expanded;
    }

    // --- common.silhouette_features: TailsUnit から尻尾本数テンプレを追記 ---
    // 目的: 画像生成 AI が尻尾本数を取り違える問題への対策（User 要望 [D]）。
    // 既に "exactly N tail(s) total: ..." 形式のエントリが含まれていれば再追加しない。
    if (Array.isArray(aihints.common?.silhouette_features)) {
        const varsDef = loadMergedVarsDef(work);
        const tu = parseTailsUnit(rec.TailsUnit, varsDef);
        const bundleDesc = buildTailBundleDescription(tu);
        if (bundleDesc) {
            const templateRe = /^exactly\s+\d+\s+tails?\s+total[:,]/i;
            const alreadyHas = aihints.common.silhouette_features.some(
                f => typeof f === 'string' && templateRe.test(f),
            );
            if (!alreadyHas) {
                aihints.common.silhouette_features.push(bundleDesc);
                changed = true;
            }
        }
    }

    if (!changed) return { text, changed: false };
    const block = stringifyAihintsBlock(aihints);
    return { text: replaceAihintsInRecord(text, openIdx, closeIdx, block), changed: true };
}

/**
 * 既存 AIHints に対し、新しく追加されたスキーマフィールドを差分追加する（--upgrade-schema モード専用）。
 *
 * 差分追加対象（既存タグ・テキスト・reference_images は一切触らない）:
 *   - top-level: `work_common` / `alt_modes`
 *   - 各 form (`corefolder` / `humanoid`):
 *     - `silhouette_notes` / `immutable_constraints` / `negative_keywords`
 *
 * corefolder 側のみ User 要望明記の structural default を投入し、humanoid 側は TODO のみ。
 * 既に存在するフィールドは絶対に上書きしない（key in form チェックで判定）。
 *
 * 追加後はキーを正規順序に並び替えてから書き戻す:
 *   AIHints: common, work_common, forms, alt_modes
 *   form:    form_tags, outfit_features, silhouette_notes, immutable_constraints,
 *            negative_keywords, ai_tags, negative_visuals,
 *            natural_language_description, prompt_export, negative_prompt_export, reference_images
 *
 * @param {string} text         ファイル全体テキスト
 * @param {number} openIdx      レコード `{` のインデックス
 * @param {number} closeIdx     レコード `}` のインデックス
 * @param {any} record          パース済みレコードオブジェクト
 * @param {string} work         作品名（work_common 解決に使用）
 * @returns {{ text: string, changed: boolean }}
 */
function upgradeAihintsSchemaInRecord(text, openIdx, closeIdx, record, work) {
    if (!record.AIHints) return { text, changed: false };

    const aihints = JSON.parse(JSON.stringify(record.AIHints));
    const num = record.Num;
    let changed = false;

    // ── top-level: work_common ────────────────────────────────────
    if (!('work_common' in aihints)) {
        aihints.work_common = buildWorkCommonBlock(work);
        changed = true;
    }

    // ── top-level: alt_modes（予約・null）──────────────────────────
    if (!('alt_modes' in aihints)) {
        aihints.alt_modes = null;
        changed = true;
    }

    // ── 各 form に対して、3 つの新フィールドを差分追加 ───────────
    if (aihints.forms && typeof aihints.forms === 'object') {
        for (const [formKey, form] of Object.entries(aihints.forms)) {
            if (!form || typeof form !== 'object') continue;
            const isCorefolder = formKey === 'corefolder';

            if (!('silhouette_notes' in form)) {
                form.silhouette_notes = buildDefaultSilhouetteNotes(num, isCorefolder ? 'corefolder' : formKey);
                changed = true;
            }
            if (!('immutable_constraints' in form)) {
                form.immutable_constraints = isCorefolder
                    ? [...COREFOLDER_DEFAULT_IMMUTABLE_CONSTRAINTS]
                    : [`TODO: per-character immutable constraints for ${formKey} form of #${num}`];
                changed = true;
            }
            if (!('negative_keywords' in form)) {
                form.negative_keywords = isCorefolder
                    ? [...COREFOLDER_DEFAULT_NEGATIVE_KEYWORDS]
                    : [`TODO: per-character negative keywords for ${formKey} form of #${num}`];
                changed = true;
            }

            // form 内のキー順序を schema 宣言順に揃える（追加フィールドを outfit_features と ai_tags の間に配置）
            aihints.forms[formKey] = reorderObjectKeys(form, [
                'form_tags', 'outfit_features',
                'silhouette_notes', 'immutable_constraints', 'negative_keywords',
                'ai_tags', 'negative_visuals',
                'natural_language_description', 'prompt_export', 'negative_prompt_export',
                'reference_images',
            ]);
        }
    }

    if (!changed) return { text, changed: false };

    // top-level のキー順を common → work_common → forms → alt_modes に揃える
    const ordered = reorderObjectKeys(aihints, ['common', 'work_common', 'forms', 'alt_modes']);
    const block = stringifyAihintsBlock(ordered);
    return { text: replaceAihintsInRecord(text, openIdx, closeIdx, block), changed: true };
}

/**
 * オブジェクトのキーを指定された順序で並び替える。リストに含まれないキーは末尾に元の順序で残す。
 *
 * @param {Record<string, any>} obj
 * @param {string[]} orderedKeys
 * @returns {Record<string, any>}
 */
function reorderObjectKeys(obj, orderedKeys) {
    /** @type {Record<string, any>} */
    const out = {};
    for (const k of orderedKeys) {
        if (Object.prototype.hasOwnProperty.call(obj, k)) out[k] = obj[k];
    }
    for (const k of Object.keys(obj)) {
        if (!Object.prototype.hasOwnProperty.call(out, k)) out[k] = obj[k];
    }
    return out;
}

/**
 * 既存の AIHints の `reference_images` のみを再構築する（タグ・テキスト類は保持）。
 * --fix-refs モード専用。identity_tags / ai_tags / natural_language_description 等は
 * 一切変更しない。
 *
 * @param {string} text       ファイル全体テキスト
 * @param {number} openIdx    レコード `{` のインデックス
 * @param {number} closeIdx   レコード `}` のインデックス
 * @param {ImageInfo} imageInfo   resolveImageInfo() の返り値
 * @returns {string} 更新後テキスト
 */
function fixRefsInRecord(text, openIdx, closeIdx, imageInfo) {
    const recText = text.slice(openIdx, closeIdx + 1);
    /** @type {Record<string, any>} */
    const record = JSON.parse(recText);
    if (!record.AIHints) throw new Error('fixRefsInRecord: AIHints key not found in record');

    // 元の AIHints をディープコピーして参照画像のみ差し替える
    const aihints = JSON.parse(JSON.stringify(record.AIHints));
    const conceptUrl = imageInfo.common.concept;

    // --- common.reference_images を再構築 ---
    if (aihints.common) {
        aihints.common.reference_images = buildCommonReferenceImages(imageInfo.common);
    }

    // --- forms.corefolder.reference_images を再構築 ---
    if (aihints.forms?.corefolder) {
        const artUrls = imageInfo.corefolderArtImages.map(({ url }) => url);
        aihints.forms.corefolder.reference_images = buildFormReferenceImages(
            conceptUrl,
            imageInfo.corefolderUrl,
            'corefolder',
            artUrls.length > 0 ? artUrls : undefined,
        );
    }

    // --- forms.humanoid.reference_images を再構築 ---
    if (aihints.forms?.humanoid) {
        const firstHumanoidUrl = imageInfo.humanoidImages.length > 0
            ? imageInfo.humanoidImages[0].url
            : null;
        aihints.forms.humanoid.reference_images = buildFormReferenceImages(
            conceptUrl,
            firstHumanoidUrl,
            'humanoid',
        );
    }

    const block = stringifyAihintsBlock(aihints);
    return replaceAihintsInRecord(text, openIdx, closeIdx, block);
}

// ────────────────────────────────────────────────────────────────────────────
// 視覚解析ワークフロー（Agent 連動: gen-vision-tasks / apply-vision-results）
// ────────────────────────────────────────────────────────────────────────────

/**
 * @typedef {Object} VisionResult
 * Agent が view_image で画像を解析し、以下のフィールドを埋めた JSON オブジェクト。
 * .cache/vision-results.json の各要素として保存する。
 *
 * @property {number} num                    対象レコードの Num
 * @property {{ primary: string, secondary: string, accent: string }} [palette]
 *   palette_priority 用 HEX カラー。例: `{ primary: "#4a6fa5", ... }`
 * @property {string} [silhouetteHair]       silhouette_features 用 hair 記述（長め）
 * @property {string} [silhouetteEye]        silhouette_features 用 eye 記述（長め）
 * @property {string} [aiTagsHair]           forms.*.ai_tags 用 hair タグ（短め）
 * @property {string} [aiTagsEye]            forms.*.ai_tags 用 eye タグ（短め）
 * @property {string[]} [corefolderOutfit]   corefolder outfit_features + ai_tags outfit スロット
 * @property {string[]} [humanoidOutfit]     humanoid outfit_features + ai_tags outfit スロット
 * @property {string[]} [corefolderSilhouetteNotes]   forms.corefolder.silhouette_notes の TODO を置換
 * @property {string[]} [humanoidSilhouetteNotes]     forms.humanoid.silhouette_notes の TODO を置換
 * @property {string[]} [corefolderImmutableExtras]   forms.corefolder.immutable_constraints に追加するキャラ側不変制約
 * @property {string[]} [humanoidImmutableExtras]     forms.humanoid.immutable_constraints に追加するキャラ側不変制約
 * @property {string[]} [corefolderNegativeKeywords]  forms.corefolder.negative_keywords に追加するキャラ側NGキーワード
 * @property {string[]} [humanoidNegativeKeywords]    forms.humanoid.negative_keywords に追加するキャラ側NGキーワード
 * @property {string} [numberMarkingPlacement]        common.immutable_traits の "number 'N' marking placement: TODO" を置換する単一スロット記述
 */

/** 視覚 TODO プレースホルダの接頭辞パターン */
const VISUAL_TODO_PATTERN = /^TODO:/;

/**
 * TODO プレースホルダを除いたタグだけをカンマ区切りで結合する
 * （`prompt_export` / `negative_prompt_export` の生成規則）。
 *
 * scaffold 生成（`buildSuggested*Form`）・視覚解析の適用（`applyVisionResultsToAihints`）・
 * 再生成（`regenerateFormExports`）が同じ規則を必要とするため 1 本にまとめている。
 * 規則を変えるときはここだけを直せば全経路に効く。
 *
 * @param {unknown[]} tags
 * @returns {string}
 */
function joinConfirmedTags(tags) {
    return (Array.isArray(tags) ? tags : [])
        .filter(t => typeof t === 'string' && !VISUAL_TODO_PATTERN.test(t))
        .join(', ');
}

/**
 * 配列フィールド内の TODO プレースホルダを、視覚解析結果の値へ差し替える。
 * TODO 1 行が複数要素へ展開されうるため flatMap で置換する。
 *
 * `--apply-vision-results` の適用規則そのもので、outfit_features /
 * silhouette_notes / immutable_constraints など 8 箇所が同じ形を手書きしていた。
 * 規則を変えるときはここだけを直す。
 *
 * @param {any} target      対象オブジェクト（配列を持つ親）
 * @param {string} key      配列フィールド名
 * @param {unknown[]|null|undefined} replacement  差し替える値（空・未指定なら何もしない）
 * @returns {boolean} 置換が起きたか
 */
function replaceTodoEntries(target, key, replacement) {
    const arr = target?.[key];
    if (!Array.isArray(arr) || !replacement?.length) return false;
    let changed = false;
    target[key] = arr.flatMap(entry => {
        if (typeof entry === 'string' && VISUAL_TODO_PATTERN.test(entry)) {
            changed = true;
            return replacement;
        }
        return [entry];
    });
    return changed;
}

/**
 * 既存要素をそのまま残し、未収載の値だけを末尾へ追記する（重複は作らない）。
 *
 * corefolder 形態は `COREFOLDER_DEFAULT_IMMUTABLE_CONSTRAINTS` /
 * `COREFOLDER_DEFAULT_NEGATIVE_KEYWORDS` という**構造的デフォルト**を持つため、
 * TODO 置換（`replaceTodoEntries`）ではなくこちらで追記する。
 * humanoid 形態はデフォルトが TODO 1 行なので置換側を使う。この差は意図的。
 *
 * @param {any} target      対象オブジェクト
 * @param {string} key      配列フィールド名
 * @param {unknown[]|null|undefined} additions  追記する値
 * @returns {boolean} 追記が起きたか
 */
function appendUniqueEntries(target, key, additions) {
    const arr = target?.[key];
    if (!Array.isArray(arr) || !additions?.length) return false;
    const existing = new Set(arr);
    const fresh = additions.filter(v => !existing.has(v));
    if (fresh.length === 0) return false;
    arr.push(...fresh);
    return true;
}

/**
 * palette スロットが「未入力」かを判定する。
 * `null` / 空文字 / `TODO:` 接頭辞のいずれも未入力として扱う。
 *
 * `--apply-appearancedetail` は palette_priority を object ごと `null` に落とすため、
 * TODO 文字列だけを未入力とみなすと、null 化されたレコードは二度と視覚タスクに載らず
 * Agent の解析対象から永久に漏れる（= palette が埋まらないデッドロック）。
 *
 * @param {any} v
 * @returns {boolean} 未入力なら true
 */
export function isUnfilledPaletteSlot(v) {
    return v == null || v === '' || (typeof v === 'string' && VISUAL_TODO_PATTERN.test(v));
}

// ────────────────────────────────────────────────────────────────────────────
// 構造的再同期（provenance / --resync-structural）
//
// 背景:
//   `--apply-appearancedetail` はタグ配列を**丸ごと作り直す**ため、User が手で足した
//   タグも一緒に消える。一方 `--suggest --force` は AIHints 全体を TODO 雛形へ巻き戻す。
//   つまり「全部消す」か「TODO 文字列だけ拾う」かの二択しかなく、その隙間に
//   「構造は最新化したいが、人の手仕上げは残したい」という運用が落ちていた。
//
// 方針（2026-07-08 の設計提案どおり）:
//   AIHints に `_meta` を持たせ、**ツールが実際に挿入した文字列そのもの**を記録する。
//   再同期時は find-exact-and-replace で「記録に一致する文字列だけ」を差し替え、
//   記録に無い文字列（= 人が書いた／人が編集した）には一切触れない。
//   構造ソースのハッシュが変わっていなければ何もしない（no-op）。
// ────────────────────────────────────────────────────────────────────────────

/**
 * 構造的再同期の入力となるレコード側フィールド。
 * これらが変わったときだけ AIHints の構造由来部分を作り直す。
 */
const STRUCTURAL_SOURCE_FIELDS = [
    'Num', 'GenderType', 'ConceptAge', 'Height_cm',
    'TailsUnit', 'AppearanceDetail', 'ColorPalette',
];

/**
 * 再同期の対象とする「構造由来の配列」パス。
 * ここに無いフィールド（`outfit_features` / `silhouette_notes` /
 * `natural_language_description` など視覚・人手由来のもの）は一切触らない。
 */
const STRUCTURAL_COMMON_ARRAYS = [
    'identity_tags', 'silhouette_features', 'immutable_traits', 'expression_tendency',
];
const STRUCTURAL_FORM_ARRAYS = [
    'form_tags', 'ai_tags', 'immutable_constraints', 'negative_keywords',
];

/**
 * キー順に依存しない安定した JSON 文字列化（ハッシュ入力用）。
 * @param {any} value
 * @returns {string}
 */
function stableStringify(value) {
    if (value === null || typeof value !== 'object') return JSON.stringify(value ?? null);
    if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
    const keys = Object.keys(value).sort();
    return `{${keys.map(k => `${JSON.stringify(k)}:${stableStringify(value[k])}`).join(',')}}`;
}

/**
 * 構造ソース（`STRUCTURAL_SOURCE_FIELDS`）のハッシュを計算する。
 * 前回の再同期時と一致すれば「構造は変わっていない」と判断して no-op にできる。
 *
 * @param {any} record
 * @returns {string} `sha256:...` 形式
 */
export function computeStructuralSourceHash(record) {
    const source = {};
    for (const field of STRUCTURAL_SOURCE_FIELDS) {
        source[field] = record?.[field] ?? null;
    }
    const hash = crypto.createHash('sha256').update(stableStringify(source)).digest('hex');
    return `sha256:${hash}`;
}

/**
 * 決定論的ビルダーの出力から「構造由来であるべき値」の一覧を組み立てる。
 *
 * 配列は `_meta.structuralEntries` に記録するパス単位で、スカラーは丸ごと置換する値として返す。
 * `palette_priority` は `ColorPalette`（DB の構造化フィールド）から導出する。
 *
 * @param {any} record
 * @param {Record<string, any>} varsDef
 * @returns {{ arrays: Record<string, string[]>, scalars: Record<string, any>, hasSource: boolean, corefolderMarkingClause: string|null }}
 */
export function buildStructuralSnapshot(record, varsDef) {
    const built = buildAihintsFromAppearanceDetail(JSON.parse(JSON.stringify(record)), varsDef);
    /** @type {Record<string, string[]>} */
    const arrays = {};
    /** @type {Record<string, any>} */
    const scalars = {};

    const common = built.aihints?.common ?? {};
    for (const key of STRUCTURAL_COMMON_ARRAYS) {
        const value = common[key];
        if (Array.isArray(value) && value.length) arrays[`common.${key}`] = value.filter(v => typeof v === 'string');
    }
    if (typeof common.age_appearance === 'string' && common.age_appearance) {
        scalars['common.age_appearance'] = common.age_appearance;
    }

    const palette = derivePaletteFromColorPalette(record);
    if (palette) scalars['common.palette_priority'] = palette;

    for (const [formKey, form] of Object.entries(built.aihints?.forms ?? {})) {
        if (!form || typeof form !== 'object') continue;
        for (const key of STRUCTURAL_FORM_ARRAYS) {
            const value = form[key];
            if (Array.isArray(value) && value.length) {
                arrays[`forms.${formKey}.${key}`] = value.filter(v => typeof v === 'string');
            }
        }
    }

    return { arrays, scalars, hasSource: built.hasSource, corefolderMarkingClause: built.corefolderMarkingClause ?? null };
}

/**
 * AIHints の中に「人が書いた内容」が含まれているかを検出する。
 *
 * `--suggest --force` は AIHints を TODO 雛形へ全面上書きするため、User が手で仕上げた
 * 創作内容（衣装描写・自然文サマリ・独自タグなど）を破壊する。これが当初 User から
 * 相談された「ビルドすると巻き戻る」の震源である。provenance（`_meta`）が入ったことで、
 * **ツール由来の文字列と人由来の文字列を区別できる**ようになったため、破壊の前に検出して止める。
 *
 * 判定:
 *   - 決定論ビルダー（`buildAihintsFromAppearanceDetail`）が生成しうる文字列 → ツール由来
 *   - `_meta.structuralEntries` に記録された文字列 → ツール由来
 *   - `TODO:` プレースホルダ → 未入力（人の成果ではない）
 *   - **それ以外の非空文字列 → 人が書いたものとみなす**
 *
 * 導出値（`prompt_export` / `negative_prompt_export`）は `regenerateFormExports()` で
 * 常に作り直せるため検出対象から外す。
 *
 * @param {any} aihints
 * @param {any} record
 * @param {Record<string, any>} varsDef
 * @returns {string[]} 人が書いたとみなした内容のパス（空なら人の成果は無い）
 */
export function detectHumanAuthoredContent(aihints, record, varsDef) {
    if (!aihints || typeof aihints !== 'object') return [];

    /** 導出値。ソースから再生成できるので保護対象にしない */
    const DERIVED_KEYS = new Set(['prompt_export', 'negative_prompt_export']);

    let canonical = {};
    try {
        canonical = buildAihintsFromAppearanceDetail(JSON.parse(JSON.stringify(record)), varsDef).aihints ?? {};
    } catch {
        canonical = {};
    }

    // ツール由来と判定してよい文字列の集合（ビルダー出力 + provenance の記録）
    const toolStrings = new Set();
    const collect = (node) => {
        if (typeof node === 'string') { toolStrings.add(node); return; }
        if (Array.isArray(node)) { node.forEach(collect); return; }
        if (node && typeof node === 'object') Object.values(node).forEach(collect);
    };
    collect(canonical);
    for (const list of Object.values(aihints._meta?.structuralEntries ?? {})) {
        if (Array.isArray(list)) list.forEach(s => toolStrings.add(s));
    }

    const derivedPalette = derivePaletteFromColorPalette(record);
    const found = [];

    /** 文字列 1 件を判定する */
    const check = (value, path) => {
        if (typeof value !== 'string') return;
        const text = value.trim();
        if (!text || text.startsWith('TODO:') || text.startsWith('[TRANSLATE')) return;
        if (toolStrings.has(value)) return;
        found.push(path);
    };

    const walk = (node, path) => {
        if (node === null || node === undefined) return;
        if (typeof node === 'string') { check(node, path); return; }
        if (Array.isArray(node)) { node.forEach((v, i) => walk(v, `${path}[${i}]`)); return; }
        if (typeof node !== 'object') return;
        for (const [key, value] of Object.entries(node)) {
            if (DERIVED_KEYS.has(key)) continue;
            if (key === '_meta' || key === 'reference_images') continue; // 内部情報 / URL
            if (path === 'common' && key === 'palette_priority') {
                // ColorPalette から導出できる値なら人の成果ではない
                if (derivedPalette && JSON.stringify(value) === JSON.stringify(derivedPalette)) continue;
            }
            walk(value, path ? `${path}.${key}` : key);
        }
    };
    walk(aihints, '');

    return found;
}

/**
 * form の `prompt_export` / `negative_prompt_export` をソース配列から再計算する。
 *
 * この 2 つは **導出値** であり、それぞれ `ai_tags` / `negative_visuals` から TODO を除いて
 * `, ` で結合したものと定義されている（scaffold 生成時の実装と同じ規則）。
 * ところが再同期でタグだけを更新しても export は据え置かれていたため、
 * **タグは新しいのに export は古いまま**という不整合が発生していた
 * （実測: 身長を 146cm → 152cm に変えると `ai_tags` は "152cm" になるのに
 *  `prompt_export` は "146cm" のまま残る）。導出値である以上、常にソースから作り直す。
 *
 * @param {any} form  AIHints の forms.<name>（in-place で更新する）
 * @returns {boolean} 変更があれば true
 */
export function regenerateFormExports(form) {
    if (!form || typeof form !== 'object') return false;
    let changed = false;

    if ('prompt_export' in form) {
        const next = joinConfirmedTags(form.ai_tags);
        if (form.prompt_export !== next) { form.prompt_export = next; changed = true; }
    }
    if ('negative_prompt_export' in form) {
        const next = joinConfirmedTags(form.negative_visuals);
        if (form.negative_prompt_export !== next) { form.negative_prompt_export = next; changed = true; }
    }
    return changed;
}

/**
 * ドットパス（`forms.corefolder.ai_tags` 等）で AIHints 内の配列を読み書きするヘルパー。
 * @param {any} root
 * @param {string} path
 * @returns {{ parent: any, key: string }|null}
 */
function resolvePathParent(root, path) {
    const parts = path.split('.');
    const key = parts.pop();
    let node = root;
    for (const part of parts) {
        if (!node || typeof node !== 'object') return null;
        node = node[part];
    }
    if (!node || typeof node !== 'object') return null;
    return { parent: node, key };
}

/**
 * AIHints の構造由来部分だけを最新化する（find-exact-and-replace）。
 *
 * 各配列パスについて:
 *   1. `_meta.structuralEntries[path]` に記録された文字列（= 前回ツールが入れたもの）のうち、
 *      **今も配列に残っているもの**を取り除く。
 *   2. 新しい構造的事実を先頭へ挿入する。
 *   3. それ以外の文字列（人が書いた／人が編集した）は **そのまま残す**。
 *
 * `_meta` が無い初回は、「決定論ビルダーの出力と完全一致する文字列」をツール由来とみなして
 * ブートストラップする（べた一致するなら人の手が入っていないと判断できる）。
 *
 * @param {any} aihints  元の AIHints（変更しない）
 * @param {any} record
 * @param {Record<string, any>} varsDef
 * corefolder の NLD に、番号位置が未宣言だったときの `TODO: marking placement` が残っていて、
 * 今は AppearanceDetail に番号（または「印字なし」）の宣言がある場合は、その句だけを差し替える。
 * NLD の他の部分（人が手で直した文）には触れない。
 *
 * `force: true` は構造ソースのハッシュが前回と同じでも作り直す（ビルダーの出力仕様を変えたときの
 * 一括追従用。`--force-resync`）。出力が前回と変わらないレコードは書き換えない。
 *
 * @param {{ today?: string, force?: boolean }} [opts]  today: `_meta.lastStructuralResync` に記録する日付
 * @returns {{ aihints: any, changed: boolean, warnings: string[], skipped: boolean }}
 */
export function resyncStructuralAihints(aihints, record, varsDef, opts = {}) {
    const warnings = [];
    const a = JSON.parse(JSON.stringify(aihints ?? {}));
    const hash = computeStructuralSourceHash(record);

    const prevMeta = (a._meta && typeof a._meta === 'object') ? a._meta : null;
    if (!opts.force && prevMeta?.structuralSourceHash === hash) {
        return { aihints: a, changed: false, warnings, skipped: true }; // 構造ソースに変化なし
    }

    const snapshot = buildStructuralSnapshot(record, varsDef);
    if (!snapshot.hasSource) {
        warnings.push('構造ソース（AppearanceDetail 等）が無いため再同期をスキップしました');
        return { aihints: a, changed: false, warnings, skipped: true };
    }

    const recorded = (prevMeta?.structuralEntries && typeof prevMeta.structuralEntries === 'object')
        ? prevMeta.structuralEntries
        : null;

    /** @type {Record<string, string[]>} */
    const newEntries = {};
    let changed = false;

    // ── 配列パス: find-exact-and-replace
    const allPaths = new Set([...Object.keys(snapshot.arrays), ...Object.keys(recorded ?? {})]);
    for (const path of allPaths) {
        const target = resolvePathParent(a, path);
        if (!target) continue;

        const current = Array.isArray(target.parent[target.key]) ? target.parent[target.key] : [];
        const canonical = snapshot.arrays[path] ?? [];

        // 初回は「ビルダー出力と完全一致する文字列」をツール由来とみなす
        const prevStrings = recorded?.[path] ?? current.filter(s => canonical.includes(s));

        const missing = prevStrings.filter(s => !current.includes(s));
        if (missing.length) {
            warnings.push(`${path}: ツール由来の ${missing.length} 件が編集/削除されています（そのまま残します）`);
        }

        // 人の手が入っていないツール由来文字列だけを取り除き、人が書いた分は残す
        const humanKept = current.filter(s => !prevStrings.includes(s));
        const merged = [...canonical, ...humanKept.filter(s => !canonical.includes(s))];

        if (JSON.stringify(merged) !== JSON.stringify(current)) {
            target.parent[target.key] = merged;
            changed = true;
        }
        if (canonical.length) newEntries[path] = canonical;
    }

    // ── スカラー: 未入力スロットのみ埋める（確定値は保護する）
    for (const [path, value] of Object.entries(snapshot.scalars)) {
        const target = resolvePathParent(a, path);
        if (!target) continue;

        if (path === 'common.palette_priority') {
            const res = applyColorPaletteToAihints(a, value);
            if (res.changed) {
                a.common.palette_priority = res.aihints.common.palette_priority;
                changed = true;
            }
            continue;
        }
        if (isUnfilledPaletteSlot(target.parent[target.key]) && target.parent[target.key] !== value) {
            target.parent[target.key] = value;
            changed = true;
        }
    }

    // ── corefolder NLD の「番号位置 TODO」だけを宣言済みの句へ差し替える
    const corefolder = a.forms?.corefolder;
    const clause = snapshot.corefolderMarkingClause;
    if (corefolder && typeof corefolder.natural_language_description === 'string'
        && clause && !clause.includes('TODO:')) {
        const todoRe = /with the number '[^']*' TODO: marking placement for #[^;.,\s]+/;
        const nld = corefolder.natural_language_description;
        if (todoRe.test(nld)) {
            corefolder.natural_language_description = nld.replace(todoRe, clause);
            changed = true;
        }
    }

    // ── 導出値（prompt_export / negative_prompt_export）をソース配列から作り直す。
    // ai_tags を差し替えたのに export が古いままだと、生成 AI へ渡る文字列が実データと食い違う。
    for (const form of Object.values(a.forms ?? {})) {
        if (regenerateFormExports(form)) changed = true;
    }

    // force で回したとき、出力も provenance も前回と同じなら書き換えない（日付だけの差分を作らない）
    if (opts.force && !changed && prevMeta?.structuralSourceHash === hash
        && stableStringify(prevMeta?.structuralEntries ?? {}) === stableStringify(newEntries)) {
        return { aihints: a, changed: false, warnings, skipped: false };
    }

    // ── provenance を更新
    a._meta = {
        structuralSourceHash: hash,
        structuralEntries: newEntries,
        lastStructuralResync: opts.today ?? new Date().toISOString().slice(0, 10),
    };

    return { aihints: a, changed: true, warnings, skipped: false };
}

/**
 * レコードの `ColorPalette`（DB の構造化フィールド）から `common.palette_priority` を導出する。
 *
 * `ColorPalette` は作者が設定画に描き込んだカラーチップを読み取った**構造化データ**であり、
 * `Role`（`#ColorRole_Primary` / `Secondary` / `Accent` / `Sub`）と `Hex` を持つ。
 * これを使えば palette_priority は **画像を目視せずに DB から機械導出**できる。
 *
 * これにより palette_priority は `AppearanceDetail` 由来のタグ類と同じ「構造由来」の値になり、
 * 画像解析ワークフロー（`--gen-vision-tasks` → Agent の view_image → `--apply-vision-results`）に
 * 頼らずに再生成できる。同じ入力からは常に同じ値が出るため、再ビルドで揺れない。
 *
 * `Sub` は palette_priority の 3 スロット（primary/secondary/accent）に対応先が無いため使わない。
 *
 * @param {any} record  パース済みレコード（`ColorPalette` を含みうる）
 * @returns {{ primary: string, secondary: string, accent: string }|null} 導出できなければ null
 */
export function derivePaletteFromColorPalette(record) {
    const palette = record?.ColorPalette;
    if (!Array.isArray(palette) || !palette.length) return null;

    /** Role から HEX を引く（同じ Role が複数あれば最初のもの） */
    const pick = (role) => {
        const hit = palette.find(e => e?.Role === role && typeof e?.Hex === 'string' && /^#[0-9A-Fa-f]{6}$/.test(e.Hex));
        return hit ? hit.Hex : null;
    };

    const primary = pick('#ColorRole_Primary');
    const secondary = pick('#ColorRole_Secondary');
    const accent = pick('#ColorRole_Accent');
    if (!primary && !secondary && !accent) return null;

    return { primary, secondary, accent };
}

/**
 * AIHints オブジェクト内に視覚系 TODO がどのフィールドに残っているかを調べる。
 * `--gen-vision-tasks` が Agent 向けタスクマニフェストを組み立てる際の検出器。
 *
 * @param {any} aihints
 * @returns {string[]} フィールドパスの一覧
 */
export function detectVisualTodos(aihints) {
    const fields = [];
    const common = aihints.common;
    if (common && typeof common === 'object') {
        const pal = common.palette_priority;
        if (pal == null || typeof pal !== 'object') {
            // object ごと欠落／null 化されている場合は 3 スロットすべてを未入力として扱う
            fields.push(
                'common.palette_priority.primary',
                'common.palette_priority.secondary',
                'common.palette_priority.accent',
            );
        } else {
            if (isUnfilledPaletteSlot(pal.primary)) fields.push('common.palette_priority.primary');
            if (isUnfilledPaletteSlot(pal.secondary)) fields.push('common.palette_priority.secondary');
            if (isUnfilledPaletteSlot(pal.accent)) fields.push('common.palette_priority.accent');
        }
    }
    if (Array.isArray(aihints.common?.silhouette_features) &&
        aihints.common.silhouette_features.some(f => typeof f === 'string' && /TODO:.*hair/i.test(f)))
        fields.push('common.silhouette_features.hair');
    if (Array.isArray(aihints.common?.silhouette_features) &&
        aihints.common.silhouette_features.some(f => typeof f === 'string' && /TODO:.*eye/i.test(f)))
        fields.push('common.silhouette_features.eye');
    for (const [formKey, form] of Object.entries(aihints.forms ?? {})) {
        if (!form || typeof form !== 'object') continue;
        if (Array.isArray(form.outfit_features) &&
            form.outfit_features.some(f => typeof f === 'string' && VISUAL_TODO_PATTERN.test(f)))
            fields.push(`forms.${formKey}.outfit_features`);
        if (Array.isArray(form.ai_tags) &&
            form.ai_tags.some(t => typeof t === 'string' && VISUAL_TODO_PATTERN.test(t)))
            fields.push(`forms.${formKey}.ai_tags`);
        // 2026-06-08 追加: corefolder 強化フィールドの TODO 検出
        //  silhouette_notes は 2026-06-09 以降 { body_description, attached_items } object 形式
        //  なので、配列形式 (legacy) と object 形式の双方に対応する
        const snTodoCheck = (arr) => Array.isArray(arr) && arr.some(f => typeof f === 'string' && VISUAL_TODO_PATTERN.test(f));
        if (Array.isArray(form.silhouette_notes) && snTodoCheck(form.silhouette_notes)) {
            fields.push(`forms.${formKey}.silhouette_notes`);
        } else if (form.silhouette_notes && typeof form.silhouette_notes === 'object' && !Array.isArray(form.silhouette_notes)) {
            if (snTodoCheck(form.silhouette_notes.body_description))
                fields.push(`forms.${formKey}.silhouette_notes.body_description`);
            if (snTodoCheck(form.silhouette_notes.attached_items))
                fields.push(`forms.${formKey}.silhouette_notes.attached_items`);
        }
        if (Array.isArray(form.immutable_constraints) &&
            form.immutable_constraints.some(f => typeof f === 'string' && VISUAL_TODO_PATTERN.test(f)))
            fields.push(`forms.${formKey}.immutable_constraints`);
        if (Array.isArray(form.negative_keywords) &&
            form.negative_keywords.some(f => typeof f === 'string' && VISUAL_TODO_PATTERN.test(f)))
            fields.push(`forms.${formKey}.negative_keywords`);
    }
    // common.immutable_traits の number marking placement TODO も拾う
    if (Array.isArray(aihints.common?.immutable_traits) &&
        aihints.common.immutable_traits.some(t =>
            typeof t === 'string' && /TODO:\s*number\s+['‘"“]?\S+['’"”]?\s+marking\s+placement/i.test(t)))
        fields.push('common.immutable_traits.number_marking_placement');
    return fields;
}

/**
 * 視覚 TODO のあるレコードを走査し、Agent 向け画像解析タスクマニフェストを生成する。
 * `.cache/vision-tasks.json` に書き出して終了する（書き込み専用操作）。
 *
 * @param {any[]} db         DB 配列（パース済み）
 * @param {CliOptions} opts
 */
function genVisionTasksToFile(db, opts) {
    /**
     * 公開 URL → ローカル絶対パスに変換するヘルパー。
     * @param {string} url
     * @returns {string}
     */
    function urlToLocalPath(url) {
        // url = "https://database.numbertales-radiann.net/data/Works_.../..."
        const rel = url.slice(PUBLIC_ORIGIN.length + 1); // "/data/Works_..." の先頭 '/' を除去
        return path.join(REPO_ROOT, ...rel.split('/'));
    }

    const tasks = [];
    for (const record of db) {
        const num = record.Num;
        // num は通常 number だが、特殊番号レコード（例: "000", "2-alt"）は string も許容
        if (num === undefined || num === null || (typeof num !== 'number' && typeof num !== 'string')) continue;
        if (opts.records !== null && !opts.records.has(num)) continue;
        if (!record.AIHints) continue;

        const todoFields = detectVisualTodos(record.AIHints);
        if (todoFields.length === 0) continue;

        // 解析に使う画像を収集（concept 優先）
        const imageInfo = resolveImageInfo(record, opts.work, opts.db);
        const images = [];
        if (imageInfo.common.concept) {
            images.push({
                role: 'concept',
                url: imageInfo.common.concept,
                localPath: urlToLocalPath(imageInfo.common.concept),
            });
        }
        if (imageInfo.corefolderUrl) {
            images.push({
                role: 'corefolder',
                url: imageInfo.corefolderUrl,
                localPath: urlToLocalPath(imageInfo.corefolderUrl),
            });
        }
        if (imageInfo.humanoidImages.length > 0) {
            images.push({
                role: 'humanoid',
                url: imageInfo.humanoidImages[0].url,
                localPath: urlToLocalPath(imageInfo.humanoidImages[0].url),
            });
        }

        tasks.push({
            num,
            name: record.CharaName ?? `#${num}`,
            todoFields,
            images,
            // Agent 向けヒント: 既存の non-TODO ai_tags を参照に提示
            existingTags: (() => {
                const tags = [];
                for (const form of Object.values(record.AIHints.forms ?? {})) {
                    if (!form || typeof form !== 'object') continue;
                    if (Array.isArray(form.ai_tags)) {
                        tags.push(...form.ai_tags.filter(t => !VISUAL_TODO_PATTERN.test(t)));
                    }
                }
                return [...new Set(tags)];
            })(),
        });
    }

    tasks.sort((a, b) => compareNums(a.num, b.num));

    // .cache/ ディレクトリが無ければ作成
    const cacheDir = path.join(REPO_ROOT, '.cache');
    if (!fs.existsSync(cacheDir)) fs.mkdirSync(cacheDir, { recursive: true });

    const outPath = path.join(cacheDir, 'vision-tasks.json');
    fs.writeFileSync(outPath, JSON.stringify(tasks, null, 2), 'utf8');
    console.log(`Generated vision-tasks.json: ${path.relative(REPO_ROOT, outPath)}`);
    console.log(`  ${tasks.length} records with visual TODO items\n`);

    // タスク一覧を簡略表示
    for (const t of tasks) {
        const imgRoles = t.images.map(i => i.role).join(', ');
        console.log(`  #${t.num} ${t.name} [${imgRoles}] → ${t.todoFields.join(', ')}`);
    }

    console.log('\nNext step: open vision-tasks.json, analyze images with Agent view_image,');
    console.log('then write .cache/vision-results.json and run --apply-vision-results --apply');
}

/**
 * VisionResult の解析データを AIHints オブジェクトに適用し、視覚 TODO を埋める。
 * 変更がなかった場合は `changed: false` を返す。
 *
 * @param {any}          aihints  元の AIHints オブジェクト（変更しない）
 * @param {VisionResult} vr       Agent が埋めた VisionResult
 * @returns {{ aihints: any, changed: boolean }}
 */
/**
 * `ColorPalette` から導出した配色を AIHints の `common.palette_priority` へ適用する。
 *
 * 既存の確定値は**上書きしない**（未入力スロットのみ埋める）。これは
 * `applyVisionResultsToAihints()` と同じ規約で、User が手で仕上げた値を保護する。
 * `--force-palette` を使うと構造由来の値で全面的に上書きする。
 *
 * @param {any} aihints   元の AIHints（変更しない）
 * @param {{ primary: string|null, secondary: string|null, accent: string|null }} palette
 * @param {{ force?: boolean }} [opts]  force: true なら既存の確定値も上書きする
 * @returns {{ aihints: any, changed: boolean }}
 */
export function applyColorPaletteToAihints(aihints, palette, opts = {}) {
    const a = JSON.parse(JSON.stringify(aihints ?? {}));
    let changed = false;
    if (!a.common || typeof a.common !== 'object') return { aihints: a, changed };

    if (a.common.palette_priority == null || typeof a.common.palette_priority !== 'object') {
        a.common.palette_priority = { primary: null, secondary: null, accent: null };
    }
    const p = a.common.palette_priority;

    for (const slot of ['primary', 'secondary', 'accent']) {
        const value = palette[slot];
        if (!value) continue;
        if (!opts.force && !isUnfilledPaletteSlot(p[slot])) continue; // 既存の確定値は保護する
        if (p[slot] === value) continue;
        p[slot] = value;
        changed = true;
    }
    return { aihints: a, changed };
}

/**
 * form.silhouette_notes へ視覚解析結果を流し込む。
 * 2026-06-09 以降の object 形式 `{ body_description, attached_items }` と、
 * それ以前の legacy flat array の両方に対応する（corefolder / humanoid で共通）。
 *
 * @param {any} form  forms.corefolder / forms.humanoid
 * @param {string[]|undefined} bodyDescription  body_description 用の解析結果
 * @param {string[]|undefined} silhouetteNotes  body_description の代替 + legacy flat array 用
 * @param {string[]|undefined} attachedItems    attached_items 用の解析結果
 * @returns {boolean} 変更が起きたか
 */
function applyVisionToSilhouetteNotes(form, bodyDescription, silhouetteNotes, attachedItems) {
    const notes = form.silhouette_notes;
    if (notes && !Array.isArray(notes) && typeof notes === 'object') {
        // body_description は専用の解析結果を優先し、無ければ silhouette_notes 側で代替する
        const bodyVals = bodyDescription?.length ? bodyDescription : silhouetteNotes;
        let changed = replaceTodoEntries(notes, 'body_description', bodyVals);
        if (replaceTodoEntries(notes, 'attached_items', attachedItems)) changed = true;
        return changed;
    }
    // legacy: 旧型 flat array 互換
    return replaceTodoEntries(form, 'silhouette_notes', silhouetteNotes);
}

/**
 * form.ai_tags の hair / eye / outfit TODO スロットを置換し、`prompt_export` を再生成する。
 * corefolder / humanoid で outfit の解析結果キーだけが違うため、そこだけ引数で受ける。
 *
 * @param {any} form  forms.corefolder / forms.humanoid
 * @param {VisionResult} vr
 * @param {string[]|undefined} outfitTags  当該形態の outfit 解析結果
 * @returns {boolean} 変更が起きたか
 */
function applyVisionToAiTags(form, vr, outfitTags) {
    if (!Array.isArray(form.ai_tags)) return false;
    let changed = false;
    const hairTag = vr.aiTagsHair ?? vr.silhouetteHair;
    const eyeTag  = vr.aiTagsEye  ?? vr.silhouetteEye;
    form.ai_tags = form.ai_tags.flatMap(t => {
        if (typeof t !== 'string' || !VISUAL_TODO_PATTERN.test(t)) return [t];
        if (/hair/i.test(t) && hairTag)               { changed = true; return [hairTag]; }
        if (/eye/i.test(t)  && eyeTag)                { changed = true; return [eyeTag]; }
        if (/outfit/i.test(t) && outfitTags?.length)  { changed = true; return outfitTags; }
        return [t];
    });
    form.prompt_export = joinConfirmedTags(form.ai_tags);
    return changed;
}

export function applyVisionResultsToAihints(aihints, vr) {
    // deep copy してから編集する
    const a = JSON.parse(JSON.stringify(aihints));
    let changed = false;

    // ── palette_priority ────────────────────────────────────────────
    // palette_priority が `null`（--apply-appearancedetail に潰された状態）でも Agent の
    // 解析結果を受け入れられるよう、必要なら object を組み立て直してから書き込む。
    // 既に確定済みの HEX 値は上書きしない（未入力スロットだけを埋める）。
    if (vr.palette && a.common && typeof a.common === 'object') {
        const isUnfilled = (v) =>
            v == null || v === '' || (typeof v === 'string' && v.startsWith('TODO:'));
        if (a.common.palette_priority == null || typeof a.common.palette_priority !== 'object') {
            a.common.palette_priority = { primary: null, secondary: null, accent: null };
        }
        const p = a.common.palette_priority;
        if (vr.palette.primary && isUnfilled(p.primary)) {
            p.primary = vr.palette.primary; changed = true;
        }
        if (vr.palette.secondary && isUnfilled(p.secondary)) {
            p.secondary = vr.palette.secondary; changed = true;
        }
        if (vr.palette.accent && isUnfilled(p.accent)) {
            p.accent = vr.palette.accent; changed = true;
        }
    }

    // ── common.silhouette_features: hair / eye スロットを置換 ───────
    if (a.common?.silhouette_features) {
        a.common.silhouette_features = a.common.silhouette_features.flatMap(feat => {
            if (typeof feat !== 'string' || !VISUAL_TODO_PATTERN.test(feat)) return [feat];
            if (/hair/i.test(feat) && vr.silhouetteHair) { changed = true; return [vr.silhouetteHair]; }
            if (/eye/i.test(feat) && vr.silhouetteEye)  { changed = true; return [vr.silhouetteEye]; }
            return [feat]; // 未対応スロットはそのまま
        });
    }

    // ── common.immutable_traits: number 'N' marking placement TODO を置換 ────
    // numberMarkingPlacement は単一スロット描述（例: "back center only"）。
    // 必ず single fixed slot に限定する記述として User が手動で記入する。
    // 既存パターン:
    //   (a) "TODO: number 'N' marking placement (...)" ─ schema upgrade 由来の TODO
    //   (b) "'#N' number marking (immutable)"         ─ 旧 fill-todos 由来
    //   (c) "number 'N' marking ..."                  ─ より一般的な既存記述
    //   (d) "number 'N' as her core identifier" 等    ─ legacy schema-移行 前の素朴な記述
    // のいずれかに合致したら placement で置換する（最初の 1 件のみ。重複は作らない）。
    if (Array.isArray(a.common?.immutable_traits) && typeof vr.numberMarkingPlacement === 'string' && vr.numberMarkingPlacement) {
        const placement = vr.numberMarkingPlacement;
        const markingRe = new RegExp(
            "^TODO:\\s*number\\s+['‘\"“]?\\S+['’\"”]?\\s+marking\\s+placement" +
            "|" +
            "^['‘\"“]?#?\\d+\\S*['’\"”]?\\s+number\\s+marking" +
            "|" +
            "^number\\s+['‘\"“]?#?\\d+['’\"”]?\\s+marking" +
            "|" +
            "^number\\s+['‘\"“]?#?\\d+['’\"”]?\\s+\\S+",
            'i',
        );
        let replacedOnce = false;
        a.common.immutable_traits = a.common.immutable_traits.flatMap(trait => {
            if (typeof trait !== 'string') return [trait];
            if (!replacedOnce && markingRe.test(trait)) {
                replacedOnce = true;
                changed = true;
                return [placement];
            }
            return [trait];
        });
    }

    // ── forms.corefolder ──────────────────────────────────────────
    // immutable_constraints / negative_keywords だけは humanoid と扱いが違う。
    // corefolder は構造的デフォルト（COREFOLDER_DEFAULT_*）を持つため「末尾へ追記」し、
    // humanoid は TODO 1 行しか持たないため「置換」する。この差は意図的。
    if (a.forms?.corefolder) {
        const cf = a.forms.corefolder;

        if (replaceTodoEntries(cf, 'outfit_features', vr.corefolderOutfit)) changed = true;
        if (applyVisionToSilhouetteNotes(
            cf, vr.corefolderBodyDescription, vr.corefolderSilhouetteNotes, vr.corefolderAttachedItems,
        )) changed = true;
        if (appendUniqueEntries(cf, 'immutable_constraints', vr.corefolderImmutableExtras)) changed = true;
        if (appendUniqueEntries(cf, 'negative_keywords', vr.corefolderNegativeKeywords)) changed = true;
        if (applyVisionToAiTags(cf, vr, vr.corefolderOutfit)) changed = true;
    }

    // ── forms.humanoid ────────────────────────────────────────────
    if (a.forms?.humanoid) {
        const hu = a.forms.humanoid;

        if (replaceTodoEntries(hu, 'outfit_features', vr.humanoidOutfit)) changed = true;
        if (applyVisionToSilhouetteNotes(
            hu, vr.humanoidBodyDescription, vr.humanoidSilhouetteNotes, vr.humanoidAttachedItems,
        )) changed = true;
        if (replaceTodoEntries(hu, 'immutable_constraints', vr.humanoidImmutableExtras)) changed = true;
        if (replaceTodoEntries(hu, 'negative_keywords', vr.humanoidNegativeKeywords)) changed = true;
        if (applyVisionToAiTags(hu, vr, vr.humanoidOutfit)) changed = true;
    }

    return { aihints: a, changed };
}

// ─────────────────────────────────────────────────────────────────────────
// silhouette_notes 構造移行 (--migrate-silhouette-structure モード)
// ─────────────────────────────────────────────────────────────────────────

/**
 * 1レコード分の silhouette_notes を flat array → object 形式へ移行する。
 *
 * - 全 form（corefolder / humanoid / 他）を走査
 * - 既に object 形式の form はスキップ（冪等）
 * - flat array の form のみ migrateSilhouetteFlatArray() で機械分類して置換
 * - 変更があった場合はキー順を schema 宣言順に揃えて書き戻す
 *
 * @param {string} text
 * @param {number} openIdx
 * @param {number} closeIdx
 * @param {any} record
 * @returns {{ text: string, changed: boolean }}
 */
function migrateSilhouetteStructureInRecord(text, openIdx, closeIdx, record) {
    if (!record.AIHints?.forms) return { text, changed: false };
    const aihints = JSON.parse(JSON.stringify(record.AIHints));
    let changed = false;

    for (const [formKey, form] of Object.entries(aihints.forms ?? {})) {
        if (!form || typeof form !== 'object') continue;
        if (Array.isArray(form.silhouette_notes)) {
            form.silhouette_notes = migrateSilhouetteFlatArray(form.silhouette_notes);
            changed = true;
            // schema 宣言順を保持
            aihints.forms[formKey] = reorderObjectKeys(form, [
                'form_tags', 'outfit_features',
                'silhouette_notes', 'immutable_constraints', 'negative_keywords',
                'ai_tags', 'negative_visuals',
                'natural_language_description', 'prompt_export', 'negative_prompt_export',
                'reference_images',
            ]);
        }
    }

    if (!changed) return { text, changed: false };
    const block = stringifyAihintsBlock(aihints);
    return { text: replaceAihintsInRecord(text, openIdx, closeIdx, block), changed: true };
}

// ─────────────────────────────────────────────────────────────────────────
// corefolder NLD 再生成 (--rewrite-corefolder-nld モード)
// ─────────────────────────────────────────────────────────────────────────

/**
 * 1レコード分の forms.corefolder.natural_language_description を球体本体テンプレートで再生成する。
 *
 * - forceRewrite=false の場合、既に標準テンプレ形（"Corefolder form: a spherical cushion-like body in ..."）で
 *   humanoid 衣装語を含まないものはスキップ
 * - forceRewrite=true の場合、全レコードで再生成
 *
 * @param {string} text
 * @param {number} openIdx
 * @param {number} closeIdx
 * @param {any} record
 * @param {boolean} forceRewrite
 * @returns {{ text: string, changed: boolean, warnings: string[] }}
 */
function rewriteCorefolderNldInRecord(text, openIdx, closeIdx, record, forceRewrite) {
    /** @type {string[]} */
    const warnings = [];
    const cf = record.AIHints?.forms?.corefolder;
    if (!cf) return { text, changed: false, warnings };

    const existing = cf.natural_language_description;
    if (!forceRewrite && !shouldRewriteCorefolderNld(existing)) {
        return { text, changed: false, warnings };
    }

    const diag = { warnings: /** @type {string[]} */ ([]) };
    const newNld = buildCorefolderNldFromTemplate(record, diag);
    if (!newNld) {
        warnings.push(`#${record.Num}: could not build corefolder NLD (no AIHints.forms.corefolder)`);
        return { text, changed: false, warnings };
    }
    for (const w of diag.warnings) warnings.push(w);

    if (existing === newNld) return { text, changed: false, warnings };

    const aihints = JSON.parse(JSON.stringify(record.AIHints));
    aihints.forms.corefolder.natural_language_description = newNld;
    const block = stringifyAihintsBlock(aihints);
    return { text: replaceAihintsInRecord(text, openIdx, closeIdx, block), changed: true, warnings };
}

// ─────────────────────────────────────────────────────────────────────────
// テキストエントリ正規化ヘルパー（重複検出・diff 用。AppearanceDetail 駆動再構築でも使用）
// ─────────────────────────────────────────────────────────────────────────

/**
 * 自由文フレーズを正規化する（重複検出と diff 用）。
 * 小文字化 + 括弧内除去 + 連続空白圧縮。元文字列は別途保持する想定。
 *
 * @param {string|null|undefined} s
 * @returns {string}
 */
function normalizeMotifEntry(s) {
    return String(s ?? '')
        .toLowerCase()
        .replace(/\s*\([^)]*\)\s*/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

/**
 * 正源（AppearanceDetail 等）が無い／全空のレコードに対する fallback。既存 AIHints の
 * AI タグ系配列を空にクリアし、構造（reference_images / age_appearance / palette_priority）は保持する。
 *
 * @param {any} baseAihints
 * @returns {any}
 */
export function clearAihintsTagsForNoSource(baseAihints) {
    const out = JSON.parse(JSON.stringify(baseAihints ?? {}));
    if (out.common && typeof out.common === 'object') {
        out.common.identity_tags = [];
        out.common.silhouette_features = [];
        out.common.immutable_traits = null;
        out.common.expression_tendency = null;
        out.common.natural_language_description = null;
        // age_appearance / reference_images / palette_priority は据え置き。
        // palette_priority は画像由来であり AppearanceDetail 由来ではないため、
        // 本モードがクリアしてよい対象ではない（クリアすると視覚解析ワークフローで
        // 埋めた HEX 値が再ビルドのたびに失われる）。
    }
    if (out.forms && typeof out.forms === 'object') {
        for (const [formKey, form] of Object.entries(out.forms)) {
            if (!form || typeof form !== 'object') continue;
            const isCorefolder = formKey === 'corefolder';
            const ownFormTag = `${formKey} form`;
            form.form_tags = [ownFormTag];
            form.outfit_features = [];
            form.silhouette_notes = {
                body_description: isCorefolder
                    ? ['spherical core body with the head as the only protruding part on top']
                    : [],
                attached_items: [],
            };
            form.immutable_constraints = isCorefolder
                ? [...COREFOLDER_DEFAULT_IMMUTABLE_CONSTRAINTS]
                : null;
            form.negative_keywords = isCorefolder
                ? [...COREFOLDER_DEFAULT_NEGATIVE_KEYWORDS]
                : null;
            form.ai_tags = [ownFormTag];
            form.negative_visuals = [];
            form.natural_language_description = null;
            form.prompt_export = ownFormTag;
            form.negative_prompt_export = '';
            // reference_images は据え置き
            out.forms[formKey] = reorderObjectKeys(form, [
                'form_tags', 'outfit_features',
                'silhouette_notes', 'immutable_constraints', 'negative_keywords',
                'ai_tags', 'negative_visuals',
                'natural_language_description', 'prompt_export', 'negative_prompt_export',
                'reference_images',
            ]);
        }
    }
    return reorderObjectKeys(out, ['common', 'work_common', 'forms', 'alt_modes']);
}

// ─────────────────────────────────────────────────────────────────────────
// AppearanceDetail 駆動 AIHints 再構築 (--apply-appearancedetail モード)
//
// `AppearanceDetail`（`Formation` × `DesignElement` × `BodyPart[]` × `Laterality` ×
// `Attrs[]` の構造化フィールド）を **AI タグの正** として、AIHints の forms / common
// 配下の AI 関連配列を再生成する。旧 `IdentityMotif`（自由文）駆動モードは
// `IdentityMotif` フィールド自体が develop 側で 2026-07-11 に廃止されたため撤去済みで、
// 本モードが唯一の AI タグ再構築モードとなっている。
//
// 設計方針:
//  - AppearanceDetail は Formation を明示的に持つため、自由文のキーワード分類ではなく、
//    Formation=null（共通）/ Formation=<form>（形態固有）の**構造そのもの**で
//    共通部・形態別部を振り分ける。
//  - DesignElement → カテゴリ対応（ELEMENT_CATEGORY 参照）:
//      Motif / BodyType / Ear → body（silhouette_features / silhouette_notes.body_description）
//      Expression             → expression（common.expression_tendency）
//      CostumeItem            → outfit（outfit_features）
//      Halo / Emblem / Tag    → attached（silhouette_notes.attached_items）
//      NumberMark             → marking（immutable_traits。common へは Formation=null のみ反映）
//  - `#Element_TailsUnit`（AppearanceDetail の DesignElement 値）は既に削除済みのため
//    ELEMENT_CATEGORY には登場しない。尻尾情報は常に TailsUnit フィールドを正源として扱う。
//  - 尻尾本数・体格・年齢は TailsUnit / Height_cm / ConceptAge を構造的正源として優先する。
//  - Attrs（vdict_* / value_* / about_*）→ 英語フレーズの合成は
//    `lib/section-renders/appearanceDetail.js` の buildAttrRows と同じ解決規約に揃える。
//  - AppearanceDetail が無い／全空のレコードは AI タグ系を空配列にクリアする fallback
//    （`clearAihintsTagsForNoSource` を使用）。
// ─────────────────────────────────────────────────────────────────────────

/** DesignElement → 分類カテゴリのマッピング。未知の DesignElement は 'misc'（取りこぼし防止で outfit 側へ）。 */
const ELEMENT_CATEGORY = new Map([
    ['#Element_Motif', 'body'],
    ['#Element_BodyType', 'body'],
    ['#Element_Ear', 'body'],
    ['#Element_Wing', 'body'], // 翼は耳と同じ体の部位。未登録だと misc（衣装側）へ落ちていた
    ['#Element_Expression', 'expression'],
    ['#Element_CostumeItem', 'outfit'],
    ['#Element_Halo', 'attached'],
    ['#Element_Emblem', 'attached'],
    ['#Element_Tag', 'attached'],
    ['#Element_NumberMark', 'marking'],
]);

/** work 単位でグローバル + 作品ローカルの $VarsDef をマージしてキャッシュする */
const varsDefCache = new Map();

/**
 * `data/db_meta.json`（グローバル）と `data/Works_<work>/DataBases/db_meta.json`（作品ローカル）
 * の `General.$VarsDef` をマージして返す。ローカル定義がグローバルの同名 `$EnumDef_*` を
 * エントリ単位で上書きする（`lib/section-renders/appearanceDetail.js` の getMergedEnumDef と同じ方針）。
 * @param {string} work
 * @returns {Record<string, any>}
 */
export function loadMergedVarsDef(work) {
    if (varsDefCache.has(work)) return varsDefCache.get(work);
    const readVarsDef = (p) => {
        if (!fs.existsSync(p)) return {};
        try {
            const j = JSON.parse(fs.readFileSync(p, 'utf8'));
            return (j && j.General && j.General.$VarsDef) || {};
        } catch {
            return {};
        }
    };
    const globalVars = readVarsDef(path.join(REPO_ROOT, 'data', 'db_meta.json'));
    const localVars = readVarsDef(path.join(REPO_ROOT, 'data', `Works_${work}`, 'DataBases', 'db_meta.json'));
    const merged = { ...globalVars };
    for (const [k, v] of Object.entries(localVars)) {
        const g = merged[k];
        if (v && typeof v === 'object' && !Array.isArray(v) && g && typeof g === 'object' && !Array.isArray(g)) {
            merged[k] = { ...g, ...v };
        } else {
            merged[k] = v;
        }
    }
    varsDefCache.set(work, merged);
    return merged;
}

// ============================================================================
// `_Secondaries` 定義の解決と `_Commons` 継承
//
// `lib/sw-common.js` の CommonsProcessor（正）/ `pkg/nodejs/index.mjs:335` の
// findSecondaryCommons() の移植版。本ツールは ESM CLI で、`lib/` は Service Worker
// グローバル前提の classic script、`pkg/` は三言語パリティを保つ独立クライアント群の
// ため、いずれも直接 import できない。`loadMergedVarsDef` と同じく意図的な移植とし、
// 正（`lib/sw-common.js`）の仕様変更時は手動同期すること。
//
// ★ 本ツール版は `_Commons` ではなく **定義そのもの** を返す点だけが pkg 版と異なる。
//   AI_Optout と _Commons の両方を 1 回の解決から取り出す必要があるため。
// ============================================================================

/**
 * プレーンオブジェクト判定（配列・null を除く）
 * @param {any} v
 * @returns {boolean}
 */
function isObject(v) {
    return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

/**
 * ドット記法でオブジェクトから値を取得（例: "Card.Num"）
 * @param {any} obj
 * @param {string} p
 * @returns {any}
 */
function getByPath(obj, p) {
    return String(p).split('.').reduce((cur, k) => (cur == null ? undefined : cur[k]), obj);
}

/**
 * `_Commons` 適用時の空値判定。
 * undefined だけでなく null / 空文字 / 空配列 / 空オブジェクトも未設定扱いにする。
 * `{ hideText: '...' }` は意図的マスクなので空扱いしない（参照先値で上書きさせない）。
 * @param {any} v
 * @returns {boolean}
 */
function isEmptyForCommons(v) {
    if (v === null || typeof v === 'undefined') return true;
    if (v === '') return true;
    if (Array.isArray(v)) return v.length === 0;
    if (isObject(v)) {
        if (typeof v.hideText === 'string' && v.hideText) return false;
        return Object.keys(v).length === 0;
    }
    return false;
}

/** `_Secondaries` の条件軸。sec_SeriesTitle を主キー、他は追加条件として扱う。 */
const SECONDARY_CRITERIA = [
    { primary: true, defKeys: ['sec_SeriesTitle', 'SecondarySeriesTitle', 'SecondarySeriesTitle_EN'], recPaths: ['sec_SeriesTitle', 'SecondarySeriesTitle'] },
    { primary: false, defKeys: ['sec_Category', 'SecondaryCategory'], recPaths: ['sec_Category', 'SecondaryCategory'] },
    { primary: false, defKeys: ['sec_DesignedBy', 'SecondaryDesignedBy'], recPaths: ['sec_DesignedBy', 'SecondaryDesignedBy'] },
];

/**
 * レコードに適用すべき `_Secondaries` 定義を 1 件選ぶ。
 * `sec_**` を一切指定しない定義はデフォルト fallback、条件付き定義が一致すればそちらを優先する。
 * 主キー（sec_SeriesTitle）指定の定義では追加条件はレコード側に値がある場合のみ絞り込みに使い、
 * 主キー未指定の定義では追加条件が実質 primary となるため必須一致として扱う。
 * @param {any} rec 対象レコード
 * @param {Array<any>|null|undefined} secDefs `db_meta.json` の `_Secondaries` 配列
 * @returns {any|null} 選ばれた定義そのもの（`_Commons` / `AI_Optout` を含む）。該当なしは null
 */
export function findSecondaryDef(rec, secDefs) {
    if (!Array.isArray(secDefs) || !isObject(rec)) return null;

    const normStr = (v) => (v === null || typeof v === 'undefined') ? '' : String(v);
    // defVal が文字列 → recVal（配列可）に含まれれば一致 / defVal が配列 → 全要素が含まれれば一致
    const matchesCriteria = (defVal, recVal) => {
        const toArr = (v) => (Array.isArray(v) ? v : [v]).map(normStr).filter((s) => s !== '');
        const defArr = toArr(defVal);
        const recArr = toArr(recVal);
        if (defArr.length === 0) return true;
        if (recArr.length === 0) return false;
        return defArr.every((d) => recArr.some((r) => r === d));
    };
    const getFirst = (obj, keys) => {
        for (const k of keys) {
            if (k && Object.prototype.hasOwnProperty.call(obj, k)) return obj[k];
        }
        return undefined;
    };
    const getRec = (paths) => {
        for (const p of paths) {
            const v = getByPath(rec, p);
            if (v !== null && typeof v !== 'undefined') return v;
        }
        return undefined;
    };
    const isBlank = (v) => v === null || typeof v === 'undefined' || normStr(v).trim() === '';

    let defaultSecondaryDef = null;
    let bestSecondaryDef = null;
    let bestScore = -1;

    for (const def of secDefs) {
        if (!isObject(def) || !isObject(def._Commons)) continue;

        // sec_** を一つも指定しない定義はデフォルト fallback として退避
        const hasAnyCondition = SECONDARY_CRITERIA.some((c) => !isBlank(getFirst(def, c.defKeys)));
        if (!hasAnyCondition) {
            if (defaultSecondaryDef === null) defaultSecondaryDef = def;
            continue;
        }

        const primaryCriteria = SECONDARY_CRITERIA.find((x) => x.primary);
        const hasPrimaryCondition = !isBlank(getFirst(def, primaryCriteria.defKeys));

        let score = 0;
        let ok = true;

        for (const c of SECONDARY_CRITERIA) {
            const defVal = getFirst(def, c.defKeys);
            if (isBlank(defVal)) continue; // 条件なし（ワイルドカード）

            const recVal = getRec(c.recPaths);

            // 主キー（sec_SeriesTitle）は必須一致
            if (c.primary) {
                if (!matchesCriteria(defVal, recVal)) { ok = false; break; }
                score += 10;
                continue;
            }

            const recEmpty = isBlank(recVal);
            if (hasPrimaryCondition) {
                if (recEmpty) continue;
                if (!matchesCriteria(defVal, recVal)) { ok = false; break; }
                score += 1;
                continue;
            }
            if (recEmpty || !matchesCriteria(defVal, recVal)) { ok = false; break; }
            score += 1;
        }

        if (ok && score > bestScore) { bestScore = score; bestSecondaryDef = def; }
    }

    return bestSecondaryDef ?? defaultSecondaryDef;
}

/**
 * `_Commons` オブジェクトから当該レコードへ適用する既定値を組み立てる。
 * 単純 commons に加え、条件付き commons（`_ListLinkIf_<Field>`）も解決する。
 * @param {any} cmn `_Commons` オブジェクト
 * @param {any} rec 対象レコード
 * @returns {Record<string, any>}
 */
function buildDefaultsFromCommons(cmn, rec) {
    if (!isObject(cmn)) return {};
    const CONDITIONAL_PREFIX = '_ListLinkIf_';
    const out = {};

    // 1) 単純な commons
    for (const [k, v] of Object.entries(cmn)) {
        if (k.startsWith('_') || k.startsWith('#')) continue;
        out[k] = v;
    }

    /** レコード内を深さ優先で探索し、最初に見つかったキーの値を返す */
    const deepFindFirstByKey = (obj, key) => {
        if (!isObject(obj)) return undefined;
        if (Object.prototype.hasOwnProperty.call(obj, key)) return obj[key];
        for (const v of Object.values(obj)) {
            if (isObject(v)) {
                const found = deepFindFirstByKey(v, key);
                if (typeof found !== 'undefined') return found;
            }
        }
        return undefined;
    };

    // 2) 条件付き commons（`_ListLinkIf_<Field>`）
    for (const [k, arr] of Object.entries(cmn)) {
        if (!k.startsWith(CONDITIONAL_PREFIX) || !Array.isArray(arr)) continue;
        const field = k.substring(CONDITIONAL_PREFIX.length);
        let curVal = typeof rec[field] !== 'undefined' ? rec[field] : undefined;
        if (typeof curVal === 'undefined' && isObject(rec.Card) && typeof rec.Card[field] !== 'undefined') curVal = rec.Card[field];
        if (typeof curVal === 'undefined' && isObject(rec.SpecType) && typeof rec.SpecType[field] !== 'undefined') curVal = rec.SpecType[field];
        if (typeof curVal === 'undefined') curVal = deepFindFirstByKey(rec, field);
        if (curVal === null || typeof curVal === 'undefined') continue;

        const match = arr.find((it) => isObject(it)
            && Object.prototype.hasOwnProperty.call(it, field)
            && String(it[field]) === String(curVal));
        if (!match) continue;
        for (const [ik, iv] of Object.entries(match)) {
            if (ik === field || ik.startsWith('_') || ik.startsWith('#')) continue;
            out[ik] = iv;
        }
    }
    return out;
}

/**
 * 1 レコードへ `_Commons`（DB レベル）と `_Secondaries[]._Commons`（カテゴリ別）を非破壊適用する。
 * 空値のフィールドのみ埋め、既存値は上書きしない（`isEmptyForCommons` 準拠）。
 *
 * ★ 返り値は AIHints 生成の**入力**にのみ使うこと。DB への書き戻しは
 *   openIdx/closeIdx のテキスト操作で行うため、継承値が JSON へ実体化することはない
 *   （DB は `_Commons` で穴埋めする設計であり、実体化させてはいけない）。
 * @param {any} rec 対象レコード
 * @param {any} dbCommons DB レベルの `_Commons`
 * @param {any} secCommons `_Secondaries` から解決した `_Commons`
 * @returns {any} 継承適用後のレコード（浅いコピー）
 */
export function applyCommonsToRecord(rec, dbCommons, secCommons) {
    if (!isObject(rec)) return rec;
    if (!isObject(dbCommons) && !isObject(secCommons)) return rec;
    const defaults = {
        ...buildDefaultsFromCommons(dbCommons, rec),
        ...buildDefaultsFromCommons(secCommons, rec),
    };
    const out = { ...rec };
    for (const [k, v] of Object.entries(defaults)) {
        if (k.startsWith('#') || k.startsWith('_')) continue;
        if (isEmptyForCommons(out[k])) out[k] = v;
    }
    return out;
}

/**
 * `$EnumDef_<enumDefKey>` からハッシュキーの英語ラベルを解決する。
 * 解決できない場合は raw 値をそのまま返す（`resolveFromEnumDef` の英語専用版）。
 * @param {Record<string, any>} varsDef  loadMergedVarsDef() の返り値
 * @param {string} rawValue   '#TailShapeType_Fox' 等のハッシュキー
 * @param {string} enumDefKey '$EnumDef_TailShapeType' 等
 * @param {string} fieldBase  'TailShapeType' 等（JP/EN サフィックスのベース名）
 * @returns {string}
 */
function resolveEnumLabelEN(varsDef, rawValue, enumDefKey, fieldBase) {
    if (!rawValue) return '';
    const enumDef = varsDef ? varsDef[enumDefKey] : null;
    if (enumDef && typeof enumDef === 'object' && !Array.isArray(enumDef)) {
        const entry = Object.prototype.hasOwnProperty.call(enumDef, rawValue)
            ? enumDef[rawValue]
            : Object.values(enumDef).find((e) => e && e[fieldBase] === rawValue);
        if (entry && typeof entry === 'object') {
            return entry[`${fieldBase}_EN`] || entry[fieldBase] || entry[`${fieldBase}_JP`] || String(rawValue).trim();
        }
    }
    return String(rawValue).trim();
}

/**
 * `AppearanceDetail` エントリ 1 件の `Attrs[]` から英語フレーズを合成する。
 * `lib/section-renders/appearanceDetail.js` の buildAttrRows と同じ規約駆動フィールド
 * （vdict_* / value_Num_1+2 / value_Num / value_JP・EN / about_JP・EN）を読む。
 * value_EN が無く value_JP のみで代用した場合は `[JA] ...` を付けて警告ログへ積む
 * （創作内容の自動翻訳はしない。手動翻訳が必要なことを可視化するだけ）。
 *
 * @param {Array<Record<string, any>>|undefined} attrs
 * @param {Record<string, any>} varsDef
 * @param {string[]} warnings  警告メッセージの蓄積先
 * @param {number|string} num  ログ用のレコード番号
 * @returns {string|null}
 */
function buildAttrPhraseEN(attrs, varsDef, warnings, num) {
    if (!Array.isArray(attrs) || attrs.length === 0) return null;
    const rowPhrases = [];
    for (const attr of attrs) {
        if (!attr || typeof attr !== 'object') continue;
        const parts = [];
        let hasVdict = false;
        const numPairs = [];
        let numVal = null;
        let textJP = '', textEN = '';
        let aboutJP = '', aboutEN = '';
        for (const [k, v] of Object.entries(attr)) {
            if (k === 'AttrLabel' || v === null || v === undefined) continue;
            const sv = String(v).trim();
            if (!sv) continue;
            if (k.startsWith('vdict_')) {
                hasVdict = true;
                const label = resolveEnumLabelEN(varsDef, sv, `$EnumDef_${k.slice(6)}`, k.slice(6));
                parts.push(label || sv);
            } else if (/^value_Num_\d+$/.test(k)) {
                numPairs.push([k, v]);
            } else if (k === 'value_Num') {
                numVal = v;
            } else if (k === 'value_JP' && !textJP) {
                textJP = sv;
            } else if (k === 'value_EN' && !textEN) {
                textEN = sv;
            } else if (k === 'about_JP' && !aboutJP) {
                aboutJP = sv;
            } else if (k === 'about_EN' && !aboutEN) {
                aboutEN = sv;
            }
        }
        if (numPairs.length >= 2) {
            numPairs.sort((a, b) => a[0].localeCompare(b[0]));
            parts.push(`${numPairs[0][1]} x ${numPairs[1][1]}`);
        } else if (numPairs.length === 1) {
            parts.push(String(numPairs[0][1]));
        }
        if (numVal !== null) parts.push(String(numVal));

        if (!hasVdict && (textEN || textJP)) {
            if (textEN) {
                parts.push(textEN);
            } else {
                parts.push(`[JA] ${textJP}`);
                warnings.push(`#${num}: value_EN が未入力のため value_JP をそのまま使用 ("${textJP}") — 手動翻訳推奨`);
            }
        }
        if (aboutEN || aboutJP) {
            if (aboutEN) {
                parts.push(`(${aboutEN})`);
            } else {
                parts.push(`([JA] ${aboutJP})`);
                warnings.push(`#${num}: about_EN が未入力のため about_JP をそのまま使用 ("${aboutJP}") — 手動翻訳推奨`);
            }
        }
        if (parts.length) rowPhrases.push(parts.join(' '));
    }
    if (rowPhrases.length === 0) return null;
    return rowPhrases.join(', ');
}

/**
 * NumberMark の Overview が「この形態には番号の印字が無い」と宣言しているかを判定する。
 *
 * AppearanceDetail に「無い」専用の型は無いため、作者が確認した「印字なし」は
 * `DesignElement: "#Element_NumberMark"` の行に `#DesignAttr_Overview` の
 * `value_EN: "no number marking on the body in this form"`（`no number marking` で始まる英文）を
 * 置いて宣言する。行が無いことは「未確認」であり、「無い」とは扱わない。
 *
 * @param {string} phrase  buildAttrPhraseEN の出力
 * @returns {boolean}
 */
export function isNoNumberMarkingPhrase(phrase) {
    return typeof phrase === 'string' && /^no\s+number\s+(marking|identifier)\b/i.test(phrase.trim());
}

/**
 * corefolder NLD の番号句を組み立てる。
 *
 * - 位置の宣言がある → `with the number 'N' marking (...)`
 * - 「印字なし」だけが宣言されている → `with no number identifier printed on the body`
 *   （`--rewrite-corefolder-nld` の kind='none' と同じ文言）
 * - どちらも無い → `TODO: marking placement`（作者確認待ち。推測で埋めない）
 *
 * @param {number|string} num
 * @param {string[]} markingPhrases
 * @returns {string}
 */
export function buildCorefolderMarkingClause(num, markingPhrases) {
    const numStr = String(num);
    const placed = markingPhrases.filter((p) => !isNoNumberMarkingPhrase(p));
    if (placed.length > 0) return `with the number '${numStr}' marking (${placed.join('; ')})`;
    if (markingPhrases.length > 0) return 'with no number identifier printed on the body';
    return `with the number '${numStr}' TODO: marking placement for #${numStr}`;
}

/**
 * corefolder.natural_language_description を AppearanceDetail 由来の情報から直接組み立てる。
 * `--rewrite-corefolder-nld` モードの `buildCorefolderNldFromTemplate`（自由文からの正規表現抽出）とは異なり、
 * body_description / marking フレーズを機械的に連結するだけの素直な合成。抽出できない部分は
 * TODO を残す（存在しないデータを創作で埋めない）。
 *
 * @param {number|string} num
 * @param {{ body_description: string[], attached_items: string[] }} silhouetteNotes
 * @param {string[]} markingPhrases  corefolder 形態の NumberMark フレーズ群
 * @returns {string}
 */
function buildCorefolderNldFromAppearanceDetail(num, silhouetteNotes, markingPhrases) {
    const numStr = String(num);
    const bodyLines = (silhouetteNotes.body_description || [])
        .filter((s) => typeof s === 'string' && !/^spherical core body /i.test(s));
    const bodyPart = bodyLines.length > 0
        ? bodyLines.join('; ')
        : `TODO: base color / body description for #${numStr}`;
    const markingClause = buildCorefolderMarkingClause(num, markingPhrases);
    const accessoryPhrases = silhouetteNotes.attached_items || [];
    const accessoryPart = accessoryPhrases.length > 0 ? `; ${accessoryPhrases[0]}` : '';
    // tests/aihints.schema.test.js の「a spherical cushion-like body in ...」テンプレ検証と揃える
    // （`--rewrite-corefolder-nld` モードの buildCorefolderNldFromTemplate と同じ house style）。
    return `Corefolder form: a spherical cushion-like body in ${bodyPart}, ${markingClause}${accessoryPart}.`;
}

/**
 * `AppearanceDetail` を AIHints へ反映する際の AIHints オブジェクト全体を組み立てる。
 * 既存 AIHints は **reference_images / age_appearance / palette_priority / work_common / alt_modes**
 * のみ流用し、その他は AppearanceDetail と構造的正源（TailsUnit / Height_cm / ConceptAge）から再構築する。
 *
 * `palette_priority` は画像由来であり AppearanceDetail からは導出できないため、本モードの
 * 再構築対象に含めず既存値を据え置く（潰すと視覚解析ワークフローで埋めた HEX が失われる）。
 *
 * @param {any} record  パース済みレコード（AppearanceDetail と AIHints を含む）
 * @param {Record<string, any>} varsDef  loadMergedVarsDef() の返り値
 * @param {number|string} [label]  警告ログ用のレコード識別子（`Num` を持たない作品の索引値）
 * @returns {{ aihints: any, hasSource: boolean, formationsTouched: string[], warnings: string[], corefolderMarkingClause?: string|null }}
 */
export function buildAihintsFromAppearanceDetail(record, varsDef, label = record.Num) {
    const num = record.Num;
    const baseAihints = record.AIHints ?? {};
    const existingCommon = baseAihints.common ?? {};
    const existingForms = baseAihints.forms ?? {};
    /** @type {string[]} */
    const warnings = [];

    const source = Array.isArray(record.AppearanceDetail) ? record.AppearanceDetail : [];

    // ── 構造的正源（AppearanceDetail の記述より優先）──────────────
    const tailGroups = Array.isArray(record.TailsUnit) ? record.TailsUnit : [];
    const tails = tailGroups.map(group => buildTailDescription(parseTailsUnit([group], varsDef)));
    const tailDesc = tails.length && tails.every(desc => !desc.startsWith('TODO:')) ? tails.join(', ') : null;
    // 分岐の内訳（上下の房ごとの本数）。"branching fox 8 tails" だけでは画像生成 AI が
    // 房の分け方を取り違えるため、Branches に本数と房数があるグループだけ内訳を添える。
    const tailBundles = tailGroups
        .map(group => buildTailBundleDescription(parseTailsUnit([group], varsDef)))
        .filter(desc => typeof desc === 'string' && / total: /.test(desc));
    const statureDesc = heightBandOf(record.Height_cm);
    const ageBand = (typeof record.ConceptAge === 'number' && Number.isFinite(record.ConceptAge))
        ? ageBandOf(record.ConceptAge)
        : (('age_appearance' in existingCommon) ? existingCommon.age_appearance : null);

    // ── 各エントリを分類してフレーズ化 ────────────────────────────
    /** @type {Array<{ formation: string|null, category: string, phrase: string }>} */
    const classifiedEntries = [];
    for (const entry of source) {
        if (!entry || typeof entry !== 'object') continue;
        const category = ELEMENT_CATEGORY.get(entry.DesignElement) ?? 'misc';
        if (category === 'skip') continue;
        if (category === 'misc' && entry.DesignElement) {
            warnings.push(`#${label}: 未知の DesignElement "${entry.DesignElement}" を outfit_features 側へフォールバック分類`);
        }
        const phrase = buildAttrPhraseEN(entry.Attrs, varsDef, warnings, label);
        if (!phrase) continue;
        classifiedEntries.push({ formation: (typeof entry.Formation === 'string' ? entry.Formation : null), category, phrase });
    }

    if (classifiedEntries.length === 0) {
        return { aihints: baseAihints, hasSource: false, formationsTouched: [], warnings };
    }

    const sharedEntries = classifiedEntries.filter((e) => e.formation === null);
    /** @type {Map<string, Array<{ formation: string, category: string, phrase: string }>>} */
    const formSpecific = new Map();
    for (const e of classifiedEntries) {
        if (e.formation === null) continue;
        if (!formSpecific.has(e.formation)) formSpecific.set(e.formation, []);
        formSpecific.get(e.formation).push(e);
    }

    // formSpecific に無い（＝形態固有の言及が一件も無い）既存 formation にも、
    // Formation=null の共通エントリは適用されるべきなので、既存 AIHints.forms のキーと
    // 和集合を取る。formSpecific のキーだけを対象にすると、「共通エントリ＋一部の形態にだけ
    // 固有言及がある」レコードで、固有言及の無い方の形態が共通エントリ未適用のまま
    // 「言及されていない formation」としてクリアされてしまう（実データ #16 等で確認済みの不具合）。
    const formationsTouchedSet = new Set(formSpecific.keys());
    for (const k of Object.keys(existingForms)) formationsTouchedSet.add(k);
    let formationsTouched = [...formationsTouchedSet];

    const pushUnique = (arr, seen, s) => {
        const nk = normalizeMotifEntry(s);
        if (!nk || seen.has(nk)) return;
        seen.add(nk);
        arr.push(s);
    };

    /** @type {Record<string, any>} */
    const newForms = {};
    /** @type {Map<string, string[]>} corefolder NLD 用に marking フレーズを別途保持 */
    const markingPhrasesByForm = new Map();

    for (const formKey of formationsTouched) {
        const isCorefolder = formKey === 'corefolder';
        const existingForm = existingForms ? existingForms[formKey] : null;
        const ownEntries = formSpecific.get(formKey) ?? [];
        const allForForm = [...sharedEntries, ...ownEntries];

        const formTags = [`${formKey} form`];

        const outfitFeatures = [];
        const outfitSeen = new Set();
        const attachedItems = [];
        const attachedSeen = new Set();
        const bodyDescription = [];
        const bodySeen = new Set();
        const markingPhrases = [];

        for (const e of allForForm) {
            if (e.category === 'outfit' || e.category === 'misc') pushUnique(outfitFeatures, outfitSeen, e.phrase);
            else if (e.category === 'attached') pushUnique(attachedItems, attachedSeen, e.phrase);
            else if (e.category === 'body') pushUnique(bodyDescription, bodySeen, e.phrase);
            else if (e.category === 'marking') markingPhrases.push(e.phrase);
            // 'expression' は common.expression_tendency 側で扱うため per-form には積まない
        }
        markingPhrasesByForm.set(formKey, markingPhrases);

        const silhouetteNotes = { body_description: [], attached_items: attachedItems };
        if (isCorefolder) {
            silhouetteNotes.body_description.push(
                'spherical core body with the head as the only protruding part on top',
            );
        }
        silhouetteNotes.body_description.push(...bodyDescription);

        const aiTags = [];
        const aiTagSeen = new Set();
        pushUnique(aiTags, aiTagSeen, formTags[0]);
        if (tailDesc) pushUnique(aiTags, aiTagSeen, tailDesc);
        if (statureDesc) pushUnique(aiTags, aiTagSeen, statureDesc);
        if (ageBand && typeof ageBand === 'string' && !ageBand.startsWith('TODO')) pushUnique(aiTags, aiTagSeen, ageBand);
        for (const e of allForForm) pushUnique(aiTags, aiTagSeen, e.phrase);

        // negative_visuals: 他 formation 固有の outfit/attached フレーズ（body・marking は除外）
        const negativeVisuals = [];
        const negSeen = new Set();
        for (const [otherKey, otherEntries] of formSpecific.entries()) {
            if (otherKey === formKey) continue;
            for (const e of otherEntries) {
                if (e.category !== 'outfit' && e.category !== 'attached') continue;
                pushUnique(negativeVisuals, negSeen, e.phrase);
            }
        }

        const immutableConstraints = isCorefolder ? [...COREFOLDER_DEFAULT_IMMUTABLE_CONSTRAINTS] : null;
        const negativeKeywords = isCorefolder ? [...COREFOLDER_DEFAULT_NEGATIVE_KEYWORDS] : null;
        const promptExport = aiTags.join(', ');
        const negativePromptExport = negativeVisuals.join(', ');
        const referenceImages = (existingForm && typeof existingForm === 'object' && 'reference_images' in existingForm)
            ? existingForm.reference_images
            : null;

        // 既存 form のスキーマ外キーも保持したまま既知フィールドだけ上書きする。
        const formObj = {
            ...(existingForm && typeof existingForm === 'object' ? existingForm : {}),
            form_tags: formTags,
            outfit_features: outfitFeatures,
            silhouette_notes: silhouetteNotes,
            immutable_constraints: immutableConstraints,
            negative_keywords: negativeKeywords,
            ai_tags: aiTags,
            negative_visuals: negativeVisuals,
            natural_language_description: null, // corefolder は後段でテンプレ生成、他は null のまま
            prompt_export: promptExport,
            negative_prompt_export: negativePromptExport,
            reference_images: referenceImages,
        };
        newForms[formKey] = reorderObjectKeys(formObj, [
            'form_tags', 'outfit_features',
            'silhouette_notes', 'immutable_constraints', 'negative_keywords',
            'ai_tags', 'negative_visuals',
            'natural_language_description', 'prompt_export', 'negative_prompt_export',
            'reference_images',
        ]);
    }

    // 補足: formationsTouched は既存 AIHints.forms のキーを常に包含するよう組み立てて
    // あるため（上記）、「言及されていない既存 formation」は原理的に発生しない。

    // ── common の組み立て ──────────────────────────────────────────
    const identityTags = [];
    const idSeen = new Set();
    const silhouetteFeatures = [];
    const sfSeen = new Set();
    if (tailDesc) pushUnique(silhouetteFeatures, sfSeen, tailDesc);
    for (const bundle of tailBundles) pushUnique(silhouetteFeatures, sfSeen, bundle);
    if (statureDesc) pushUnique(silhouetteFeatures, sfSeen, statureDesc);
    const expressionTendency = [];
    const exSeen = new Set();
    const markingLinesShared = [];

    for (const e of sharedEntries) {
        if (e.category === 'body') {
            pushUnique(identityTags, idSeen, e.phrase);
            pushUnique(silhouetteFeatures, sfSeen, e.phrase);
        } else if (e.category === 'expression') {
            pushUnique(expressionTendency, exSeen, e.phrase);
        } else if (e.category === 'outfit' || e.category === 'attached' || e.category === 'misc') {
            pushUnique(identityTags, idSeen, e.phrase);
        } else if (e.category === 'marking') {
            markingLinesShared.push(e.phrase);
        }
    }

    // 共通特徴が少なければ構造化された尾を使う。5個を超えるときは素体を先に採る。
    if (identityTags.length < 3 && tailDesc) pushUnique(identityTags, idSeen, tailDesc);
    const bodyTags = identityTags.filter(tag => sfSeen.has(normalizeMotifEntry(tag)));
    const newCommon = {
        identity_tags: identityTags.length > 5 ? [...new Set([...bodyTags, ...identityTags])].slice(0, 5) : identityTags,
        silhouette_features: silhouetteFeatures,
        // `Num` を持たない作品の索引値（方角・干支など）は番号ではないため、番号扱いの接頭辞を付けない
        immutable_traits: markingLinesShared.length > 0
            ? markingLinesShared.map((p) => (num === undefined ? `marking: ${p}` : `number '${num}' marking: ${p}`))
            : null,
        expression_tendency: expressionTendency.length > 0 ? expressionTendency : null,
        age_appearance: (typeof ageBand === 'string' && ageBand) ? ageBand : null,
        // palette_priority は画像由来であり AppearanceDetail からは導出できない。
        // 本モードで null に潰すと、視覚解析ワークフロー（--gen-vision-tasks →
        // --apply-vision-results）で埋めた HEX 値が再ビルドのたびに失われるため、
        // age_appearance / reference_images と同様に既存値を据え置く。
        palette_priority: ('palette_priority' in existingCommon) ? existingCommon.palette_priority : null,
        natural_language_description: null,
        reference_images: ('reference_images' in existingCommon) ? existingCommon.reference_images : null,
    };
    const orderedCommon = reorderObjectKeys(newCommon, [
        'identity_tags', 'silhouette_features', 'immutable_traits',
        'expression_tendency', 'age_appearance', 'palette_priority',
        'natural_language_description', 'reference_images',
    ]);

    // baseAihints を先にスプレッドし、`concept_contains_forms` 等スキーマ外の既存トップレベル
    // キーを保持したまま common/work_common/forms/alt_modes だけを上書きする。
    const newAihints = {
        ...baseAihints,
        common: orderedCommon,
        work_common: ('work_common' in baseAihints) ? baseAihints.work_common : null,
        forms: newForms,
        alt_modes: ('alt_modes' in baseAihints) ? baseAihints.alt_modes : null,
    };

    // ── corefolder NLD を AppearanceDetail 由来の情報から直接組み立て ──
    const corefolderMarkingClause = newForms.corefolder
        ? buildCorefolderMarkingClause(num, markingPhrasesByForm.get('corefolder') ?? [])
        : null;
    if (newForms.corefolder) {
        const nld = buildCorefolderNldFromAppearanceDetail(
            num, newForms.corefolder.silhouette_notes, markingPhrasesByForm.get('corefolder') ?? [],
        );
        newForms.corefolder.natural_language_description = nld;
    }

    return {
        aihints: reorderObjectKeys(newAihints, ['common', 'work_common', 'forms', 'alt_modes']),
        hasSource: true,
        formationsTouched,
        warnings,
        corefolderMarkingClause,
    };
}

/**
 * 1レコード分の AIHints を AppearanceDetail 駆動で再構築する（--apply-appearancedetail モード）。
 *
 * @param {string} text
 * @param {number} openIdx
 * @param {number} closeIdx
 * @param {any} record
 * @param {Record<string, any>} varsDef
 * @param {number|string} [label]  警告ログ用のレコード識別子
 * @returns {{ text: string, changed: boolean, status: 'appearancedetail-applied'|'appearancedetail-unchanged'|'appearancedetail-cleared'|'appearancedetail-no-source'|'skipped-no-aihints', warnings: string[] }}
 */
function applyAppearanceDetailToAihintsInRecord(text, openIdx, closeIdx, record, varsDef, label) {
    if (!record.AIHints) {
        return { text, changed: false, status: 'skipped-no-aihints', warnings: [] };
    }

    const { aihints: newAihints, hasSource, warnings } = buildAihintsFromAppearanceDetail(record, varsDef, label);

    /** @type {any} */
    let finalAihints;
    /** @type {'appearancedetail-applied'|'appearancedetail-unchanged'|'appearancedetail-cleared'|'appearancedetail-no-source'} */
    let status;

    if (!hasSource) {
        finalAihints = clearAihintsTagsForNoSource(record.AIHints);
        status = 'appearancedetail-cleared';
    } else {
        finalAihints = newAihints;
        status = 'appearancedetail-applied';
    }

    const existingJson = JSON.stringify(record.AIHints);
    const newJson = JSON.stringify(finalAihints);
    if (existingJson === newJson) {
        return { text, changed: false, status: hasSource ? 'appearancedetail-unchanged' : 'appearancedetail-no-source', warnings };
    }

    const block = stringifyAihintsBlock(finalAihints);
    return {
        text: replaceAihintsInRecord(text, openIdx, closeIdx, block),
        changed: true,
        status,
        warnings,
    };
}

// ============================================================================
// corefolder を持たない作品向けの生成経路（構造ソース → AIHints / `*_DBLink` からの穴埋め）
// ============================================================================

/**
 * 構造ソース（AppearanceDetail / ColorPalette）と参照画像だけから AIHints を新規に組み立てる。
 *
 * @description
 *   ナンバーテールズ用の TODO 雛形（buildScaffold / buildSuggestedScaffold）は球体コアフォルダ等の
 *   作品固有文言を含むため、corefolder を宣言しない作品では使わず、決定論ビルダーの出力をそのまま採る。
 *   創作判断が要る枠（natural_language_description / immutable_constraints 等）は null のまま残る。
 *
 *   形態は、既定形態（formKeys[0]）を必ず作り、それ以外は固有の AppearanceDetail エントリがある場合か、
 *   既存の AIHints.forms に参照画像つきで置かれている場合だけ作る。後者は「参照画像だけ手で据えた形態」
 *   （例: 巳刻カミツの beasted = 束縛形態）を `--force` の再生成で失わないため。
 *   参照画像を持たない既存形態は残さない（固有エントリを消した形態が既定形態の複製として残るのを防ぐ）。
 *
 * @param {any} record  `_Commons` / `*_DBLink` 穴埋め適用後のレコード
 * @param {Record<string, any>|null} commonRefs  buildCommonReferenceImages() の返り値
 * @param {Record<string, any>} varsDef  loadMergedVarsDef() の返り値
 * @param {string[]} formKeys  loadAiFormKeys() の返り値（1 件以上）
 * @param {number|string} [label]  警告ログ用のレコード識別子
 * @returns {{ aihints: any|null, warnings: string[] }} AppearanceDetail が無ければ aihints は null
 */
export function buildSeedAihints(record, commonRefs, varsDef, formKeys, label) {
    // 作り直しても、ツールが組み立てないトップレベル項目（work_common / alt_modes / スキーマ外キー）は持ち越す
    const { common: _common, forms: prevForms, _meta, ...keptTopLevel } = record.AIHints ?? {};
    const keptForms = Object.entries(prevForms ?? {})
        .filter(([, form]) => form?.reference_images)
        .map(([key, form]) => [key, { reference_images: form.reference_images }]);
    const base = {
        ...keptTopLevel,
        // ビルダーが既存値を流用する項目（ConceptAge が無いときの age_appearance / 配色）を渡す。
        // どちらも「人が書いた内容」の検出には掛からないため、ここで渡さないと作り直しで黙って消える
        common: {
            age_appearance: _common?.age_appearance ?? null,
            palette_priority: _common?.palette_priority ?? null,
            reference_images: commonRefs,
        },
        forms: { [formKeys[0]]: null, ...Object.fromEntries(keptForms) },
    };
    const built = buildAihintsFromAppearanceDetail({ ...record, AIHints: base }, varsDef, label);
    if (!built.hasSource) return { aihints: null, warnings: built.warnings };
    built.aihints.forms = reorderObjectKeys(built.aihints.forms, formKeys);
    // 配色は ColorPalette が与えるスロットだけ導出値で差し替える（ColorPalette を直したら追従する）。
    // 対応する Role が無いスロットへ手で入れた値は残す（人が書いた内容の検出は配色を見ないため、ここで守る）。
    const palette = derivePaletteFromColorPalette(record);
    const seeded = palette
        ? applyColorPaletteToAihints(built.aihints, palette, { force: true }).aihints
        : built.aihints;
    // provenance（_meta）を最初から入れ、直後の --resync-structural を no-op にする
    const { aihints } = resyncStructuralAihints(seeded, { ...record, AIHints: seeded }, varsDef);
    return { aihints, warnings: built.warnings };
}

/** `*_DBLink` 経由で穴埋めしてよい構造ソース（TailsUnit は作品固有 typedef のため対象外） */
const LINK_FILL_FIELDS = ['AppearanceDetail', 'ColorPalette', 'GenderType', 'Height_cm'];

/**
 * `$enrich: true` の `*_DBLink`（同一存在への参照）から、各レコードの空の構造ソースを補う値を解決する。
 *
 * @description
 *   UI / SW の enrich と同じ見え方に揃えるため、解決規則は `tools/build-roleplay-prompts.mjs` の
 *   enrichRecordFromLinks()（先頭の解決済み参照のみ・空値だけ穴埋め・別作品は宣言済み項目のみ）に委ねる。
 *   そのうえで AIHints 固有の制約を 2 つ足す:
 *   - **権利**: 参照先が AI 不可（DB / カテゴリ単位の `AI_Optout`・非公開・Hidden・メタ未登録）なら
 *     何も持ち込まない。「解決はするが構造ソースを渡さない」形にして 2 番目以降の参照へ進ませない
 *     （UI の enrich が使うのと違う参照先を拾わないため）。
 *   - **範囲**: 対象作品の `$DetailLayout` に載る項目だけ（AGENTS.md「cross-work `_DBLink` 制約」）。
 *
 * @param {any[]} records  対象 DB の全レコード（生値）
 * @param {string} work
 * @param {string} db
 * @param {string} [dataRoot]  `data/` ディレクトリ（テスト用に差し替え可）
 * @returns {Promise<Array<Record<string, any>>>} records と同じ並びの「補う値」（無ければ {}）
 */
export async function resolveLinkFills(records, work, db, dataRoot = path.join(REPO_ROOT, 'data')) {
    const dbDir = (w) => path.join(dataRoot, `Works_${w}`, 'DataBases');
    const globalType = readJsonOrNull(path.join(dataRoot, 'db_type.json'));
    const workType = readJsonOrNull(path.join(dbDir(work), 'db_type.json'));
    const globalMeta = readJsonOrNull(path.join(dataRoot, 'db_meta.json'));
    const fields = collectEnrichLinkFields(globalType, workType);
    const layout = globalMeta?.CreationWorks?.[`#Works_${work}`]?.$DetailLayout ?? {};
    const listed = new Set([layout.headerPills, layout.basicFields, layout.subFields].flat());
    const fillable = LINK_FILL_FIELDS.filter((k) => listed.has(k));
    if (!fields.size || !fillable.length) return records.map(() => ({}));

    const withheld = Object.fromEntries(LINK_FILL_FIELDS.map((k) => [k, null]));
    const cache = new Map();
    const loadRecords = async (w, d) => {
        const key = `${w}/${d}`;
        if (!cache.has(key)) {
            const entry = findDbEntry(readJsonOrNull(path.join(dbDir(w), 'db_meta.json'))?.Databases, `#DB_${d}`);
            const dbDenied = !entry || entry.AI_Optout === true || entry.DB_Hidden === true
                || globalMeta?.CreationWorks?.[`#Works_${w}`]?.Works_Hidden === true;
            const secDefs = entry?._Secondaries ?? entry?.Secondaries ?? null;
            const recs = readJsonOrNull(path.join(dbDir(w), `db_${d}.json`));
            cache.set(key, (Array.isArray(recs) ? recs : []).map((r) => (
                dbDenied || r?.isPrivate === true || findSecondaryDef(r, secDefs)?.AI_Optout === true
                    ? { ...r, ...withheld }
                    : r
            )));
        }
        return cache.get(key);
    };
    const declaredKeys = collectDeclaredTopLevelKeys(globalType, workType);

    return Promise.all(records.map(async (rec) => {
        const enriched = await enrichRecordFromLinks(rec, { work, db, fields, loadRecords, declaredKeys });
        return Object.fromEntries(fillable
            .filter((k) => isEmptyForCommons(rec?.[k]) && !isEmptyForCommons(enriched?.[k]))
            .map((k) => [k, enriched[k]]));
    }));
}

/**
 * 1ファイル分のパッチ処理。テキスト編集と結果集計を返す。
 * @param {string} text
 * @param {CliOptions} opts
 * @returns {{ newText: string, results: PatchResult[] }}
 */
export function patchFileText(text, opts) {
    /** @type {PatchResult[]} */
    const results = [];
    const ranges = locateTopLevelRecords(text);

    // scaffold ゲート用。work 単位で決まるためループ外で 1 回だけ解決する。
    const aiUnreadyProgress = loadAiUnreadyProgressValues(opts.work);
    // 形態キーは作品の typedef から引く。corefolder を宣言する作品だけが TODO 雛形（NumberTales 流）を使う。
    const formKeys = loadAiFormKeys(opts.work);
    // corefolder を宣言しない作品の AIHints は、全配列が構造ソースから導出される（buildSeedAihints）。
    const seedPath = formKeys.length > 0 && !formKeys.includes('corefolder');

    // レコード末尾から先頭へ向かって差し込むことで、前方のインデックスを安定保持。
    for (let i = ranges.length - 1; i >= 0; i--) {
        const { openIdx, closeIdx } = ranges[i];
        const recText = text.slice(openIdx, closeIdx + 1);
        let record;
        try {
            record = JSON.parse(recText);
        } catch (e) {
            // 構造異常はスキップ（テスト data.sanity.test.js でカバー済みのはず）
            continue;
        }
        // 索引値。`Num` 以外を索引にする作品（`BeastType.Beast` / `Drc` 等）は resolveDbTarget() が解決したパスで引く
        const num = getByPath(record, opts.keyPath ?? 'Num');
        // num は通常 number だが、特殊番号レコード（例: "000", "2-alt"）は string も許容
        if (num === undefined || num === null || (typeof num !== 'number' && typeof num !== 'string')) continue;
        if (opts.records !== null && !opts.records.has(num)) continue;

        // このレコードに当たる _Secondaries 定義を 1 回だけ解決し、
        // AI_Optout（カテゴリ別 opt-out）と _Commons（継承）の両方をここから取る。
        const secDef = findSecondaryDef(record, opts.secondaryDefs);
        if (secDef?.AI_Optout === true) {
            const label = secDef.sec_SeriesTitle ?? secDef.sec_Category ?? '(default)';
            if (!opts.forceAiOptout) {
                results.push({ num, status: 'skipped-ai-optout', note: `_Secondaries: "${label}"` });
                continue;
            }
            if (opts.verbose) {
                console.warn(`[WARN] AI_Optout カテゴリを --force-ai-optout でバイパス: Num=${num}, _Secondaries="${label}"`);
            }
        }

        // _Commons 継承（DB レベル → カテゴリ別の順で空値のみ穴埋め）。
        // 継承値は以降の AIHints 生成の入力にだけ効き、DB へは書き戻らない。
        record = applyCommonsToRecord(record, opts.dbCommons, secDef?._Commons ?? null);

        // `$enrich: true` の `*_DBLink`（同一存在）が持つ構造ソースで、まだ空の項目だけ補う。
        // 値は main() が resolveLinkFills() で事前解決したもの。_Commons と同じく DB へは書き戻らない。
        for (const [key, value] of Object.entries(opts.linkFills?.[i] ?? {})) {
            if (isEmptyForCommons(record[key])) record = { ...record, [key]: value };
        }

        const hasAihints = Object.prototype.hasOwnProperty.call(record, 'AIHints');

        // --fix-refs モード: AIHints が既にあるレコードの reference_images のみ再構築。
        // タグ・テキスト類は一切変更しない。
        if (opts.fixRefs) {
            if (!hasAihints) {
                results.push({ num, status: 'skipped-no-aihints' });
                continue;
            }
            const imageInfo = resolveImageInfo(record, opts.work, opts.db);
            text = fixRefsInRecord(text, openIdx, closeIdx, imageInfo);
            results.push({ num, status: 'refs-fixed' });
            continue;
        }

        // --fill-todos モード: JSON から導出できる TODO 項目のみ補完。
        // palette / 髪・目・衣装など視覚系は変更しない。
        if (opts.fillTodos) {
            if (!hasAihints) {
                results.push({ num, status: 'skipped-no-aihints' });
                continue;
            }
            const { text: newText, changed } = fillJsonTodosInRecord(text, openIdx, closeIdx, record, opts.work);
            text = newText;
            results.push({ num, status: changed ? 'todos-filled' : 'todos-unchanged' });
            continue;
        }

        // --upgrade-schema モード: 既存 AIHints に欠落している新スキーマフィールドを差分追加。
        // 既存タグ・テキスト・reference_images は一切変更しない。
        if (opts.upgradeSchema) {
            if (!hasAihints) {
                results.push({ num, status: 'skipped-no-aihints' });
                continue;
            }
            const { text: newText, changed } = upgradeAihintsSchemaInRecord(
                text, openIdx, closeIdx, record, opts.work,
            );
            text = newText;
            results.push({ num, status: changed ? 'schema-upgraded' : 'schema-unchanged' });
            continue;
        }

        // --migrate-silhouette-structure モード: 既存 flat array 形式 silhouette_notes を
        // { body_description, attached_items } object 形式へ機械分類で移行する。
        // 2026-06-09 レビュー対応専用。冪等（既に object なら no-op）。
        if (opts.migrateSilhouetteStructure) {
            if (!hasAihints) {
                results.push({ num, status: 'skipped-no-aihints' });
                continue;
            }
            const { text: newText, changed } = migrateSilhouetteStructureInRecord(
                text, openIdx, closeIdx, record,
            );
            text = newText;
            results.push({ num, status: changed ? 'silhouette-migrated' : 'silhouette-unchanged' });
            continue;
        }

        // --rewrite-corefolder-nld モード: forms.corefolder.natural_language_description を
        // 球体本体テンプレートで再生成する。--force-rewrite-nld 指定時は既存テンプレ形も上書き。
        if (opts.rewriteCorefolderNld) {
            if (!hasAihints) {
                results.push({ num, status: 'skipped-no-aihints' });
                continue;
            }
            const { text: newText, changed, warnings } = rewriteCorefolderNldInRecord(
                text, openIdx, closeIdx, record, opts.forceRewriteNld,
            );
            text = newText;
            for (const w of warnings) {
                console.warn(`[rewrite-corefolder-nld] ${w}`);
            }
            results.push({ num, status: changed ? 'nld-rewritten' : 'nld-unchanged' });
            continue;
        }

        // --apply-appearancedetail モード: AppearanceDetail を AI タグの正として AIHints を再構築。
        // 既存 reference_images / age_appearance / work_common / alt_modes は据え置き。
        if (opts.applyAppearanceDetail) {
            if (!hasAihints) {
                results.push({ num, status: 'skipped-no-aihints' });
                continue;
            }
            const varsDef = loadMergedVarsDef(opts.work);
            const { text: newText, changed, status, warnings } = applyAppearanceDetailToAihintsInRecord(
                text, openIdx, closeIdx, record, varsDef, num,
            );
            text = newText;
            for (const w of warnings) console.warn(`[apply-appearancedetail] ${w}`);
            results.push({ num, status: changed ? status : (status === 'skipped-no-aihints' ? status : 'appearancedetail-unchanged') });
            continue;
        }

        // --resync-structural モード: 構造由来の部分だけを最新化する。
        // _meta にツールが挿入した文字列を記録しておき、次回はそれだけを差し替えるため、
        // 人が書いた／人が編集したタグは残る（--apply-appearancedetail の全面上書きとの違い）。
        if (opts.resyncStructural) {
            if (!hasAihints) {
                results.push({ num, status: 'skipped-no-aihints' });
                continue;
            }
            const varsDef = loadMergedVarsDef(opts.work);

            // seedPath の作品は、再同期が触らない配列（outfit_features / silhouette_notes / negative_visuals）も
            // 構造ソース由来。外見データを直したのに古い文言が残らないよう、構造ソースが変わっていて
            // 人が書いた内容が無ければ丸ごと作り直す。参照画像は据え置く（そちらは --fix-refs の守備範囲）。
            if (seedPath && record.AIHints?._meta?.structuralSourceHash !== computeStructuralSourceHash(record)) {
                const human = detectHumanAuthoredContent(record.AIHints, record, varsDef);
                if (human.length === 0) {
                    const seed = buildSeedAihints(
                        record, record.AIHints.common?.reference_images ?? null, varsDef, formKeys, num,
                    );
                    for (const w of seed.warnings) console.warn(`[resync-structural] ${w}`);
                    if (seed.aihints) {
                        text = replaceAihintsInRecord(text, openIdx, closeIdx, stringifyAihintsBlock(seed.aihints));
                        results.push({ num, status: 'resync-rebuilt' });
                        continue;
                    }
                } else {
                    console.warn(`[resync-structural] #${num} 人が書いた内容があるため作り直さず、構造由来の配列だけを更新します: ${human.slice(0, 3).join(', ')}${human.length > 3 ? ' ...' : ''}`);
                }
            }

            const { aihints: newAihints, changed, warnings, skipped } =
                resyncStructuralAihints(record.AIHints, record, varsDef, { force: !!opts.forceResync });
            for (const w of warnings) console.warn(`[resync-structural] #${num} ${w}`);
            if (skipped) {
                results.push({ num, status: 'resync-unchanged' });
                continue;
            }
            if (!changed) {
                results.push({ num, status: 'resync-unchanged' });
                continue;
            }
            const block = stringifyAihintsBlock(newAihints);
            text = replaceAihintsInRecord(text, openIdx, closeIdx, block);
            results.push({ num, status: 'resync-applied' });
            continue;
        }

        // --apply-colorpalette モード: DB の ColorPalette から palette_priority を機械導出する。
        // ColorPalette は設定画のカラーチップを読み取った構造化フィールドであり、
        // これを使えば画像を目視せずに palette を確定できる（= palette が構造由来になる）。
        if (opts.applyColorPalette) {
            if (!hasAihints) {
                results.push({ num, status: 'skipped-no-aihints' });
                continue;
            }
            const derived = derivePaletteFromColorPalette(record);
            if (!derived) {
                results.push({ num, status: 'palette-no-colorpalette' });
                continue;
            }
            const { aihints: newAihints, changed } = applyColorPaletteToAihints(
                record.AIHints, derived, { force: opts.forcePalette },
            );
            if (!changed) {
                results.push({ num, status: 'palette-unchanged' });
                continue;
            }
            const block = stringifyAihintsBlock(newAihints);
            text = replaceAihintsInRecord(text, openIdx, closeIdx, block);
            results.push({ num, status: 'palette-applied' });
            continue;
        }

        // --apply-vision-results モード: Agent の画像解析結果を AIHints の視覚 TODO に適用。
        // .cache/vision-results.json から読み込んだ Map を opts.visionResultsMap に期待する。
        if (opts.applyVisionResults) {
            if (!hasAihints) {
                results.push({ num, status: 'skipped-no-aihints' });
                continue;
            }
            const vRes = opts.visionResultsMap?.get(num);
            if (!vRes) {
                results.push({ num, status: 'vision-no-result' });
                continue;
            }
            const { aihints: newAihints, changed } = applyVisionResultsToAihints(record.AIHints, vRes);
            if (!changed) {
                results.push({ num, status: 'vision-unchanged' });
                continue;
            }
            const block = stringifyAihintsBlock(newAihints);
            text = replaceAihintsInRecord(text, openIdx, closeIdx, block);
            results.push({ num, status: 'vision-applied' });
            continue;
        }

        if (hasAihints && !opts.force) {
            results.push({ num, status: 'skipped-existing' });
            continue;
        }

        // --force による全面上書きは AIHints を TODO 雛形へ巻き戻すため、User が手で仕上げた
        // 創作内容を破壊する（当初相談された「ビルドすると巻き戻る」の震源）。provenance が
        // 入ったことでツール由来と人由来を区別できるようになったので、破壊の前に止める。
        // 構造だけ最新化したいなら --resync-structural を使う（人の手仕上げは残る）。
        if (hasAihints && opts.force && !opts.forceDestructive) {
            const humanContent = detectHumanAuthoredContent(
                record.AIHints, record, loadMergedVarsDef(opts.work),
            );
            if (humanContent.length) {
                results.push({
                    num,
                    status: 'blocked-human-content',
                    note: `人が書いた内容 ${humanContent.length} 件: ${humanContent.slice(0, 3).join(', ')}${humanContent.length > 3 ? ' ...' : ''}`,
                });
                continue;
            }
        }

        // 非公開レコードの外見を AI 向けに書き出さない。D1 投入（migrate-aihints.mjs）は isPrivate を
        // 見ないため、付与の入口で止める（非公開レコードを含む DB を対象にするのは豹変系女子からが初）。
        if (record.isPrivate === true) {
            results.push({ num, status: 'skipped-private' });
            continue;
        }

        const imageInfo = resolveImageInfo(record, opts.work, opts.db);
        const hasAnyImage = imageInfo.corefolderUrl !== null
            || imageInfo.humanoidImages.length > 0
            || imageInfo.common.concept !== null
            || imageInfo.common.main !== null
            || imageInfo.common.concept_variants.length > 0
            || imageInfo.common.catalog !== null
            || imageInfo.common.design_sheet !== null;
        if (!hasAnyImage) {
            results.push({ num, status: 'skipped-no-image', note: 'no corefolder / humanoid / common reference image found' });
            continue;
        }

        // docs/ai-hints-usage.md §7: 進捗段階が未成熟なレコードは AIHints 付与不要。
        // 「まだ AI へ流す段階ではない」意思表示は、これまで `_Secondaries.AI_Optout: true` が
        // 代理していた（#DB_SelfSecondary の catch-all）。AI_Optout を権利上の可否専用へ純化する
        // にあたり、その意味論をここで明示的に引き受ける。
        //
        // 判定対象は `$EnumDef_Progress` の `AI_Unready`（未宣言なら `isForSecondary`）で宣言される。
        // 語彙は本ツールに持たない（loadAiUnreadyProgressValues 参照）。
        //
        // ★ 必ず画像ゲートの「後段」に置くこと。前段に置くと、これまで skipped-no-image に
        //   落ちていたレコードが skipped-progress へ移り、集計が変わってしまう。
        // ★ 「付与不要」であって「付与不可」ではないため exit 2 にはしない（soft skip）。
        //   AI_Optout（付与不可 = 権利）とは別軸であり、フラグも分けている。
        // ★ 参照するのは `_Commons` 継承を適用した後の record であること（applyCommonsToRecord は上流）。
        //   Progress をレコードに明示せず `_Commons` の既定値へ委ねる DB（#DB_Secondary の 31 件など）が
        //   実在するため、生レコードだけを見ると取りこぼす。
        // ★ 既存 AIHints を持つレコードは前段の skipped-existing で先に落ちるため、本ゲートが
        //   既存の AIHints を壊すことはない（ただし --force 併用時はここに到達し、ゲートが効く）。
        if (aiUnreadyProgress.has(record.Progress) && !opts.includeAiUnready) {
            results.push({
                num,
                status: 'skipped-progress',
                note: `Progress=${record.Progress} は AI_Unready (docs/ai-hints-usage.md §7). --include-ai-unready で対象化`,
            });
            continue;
        }

        let scaffold;
        if (formKeys.includes('corefolder')) {
            scaffold = opts.suggest
                ? buildSuggestedScaffold(record, imageInfo, opts.work)
                : buildScaffold(record, imageInfo, opts.work);
        } else if (seedPath) {
            // corefolder を持たない作品は TODO 雛形を経由せず、構造ソースから直接組み立てる（--suggest の有無は無関係）
            const seed = buildSeedAihints(
                record, buildCommonReferenceImages(imageInfo.common), loadMergedVarsDef(opts.work), formKeys, num,
            );
            for (const w of seed.warnings) console.warn(`[seed] ${w}`);
            if (!seed.aihints) {
                results.push({ num, status: 'skipped-no-source', note: 'AppearanceDetail が無い（*_DBLink 穴埋め後も空）' });
                continue;
            }
            scaffold = seed.aihints;
        } else {
            // 形態構造が未宣言の作品へ NumberTales の雛形を流し込まない
            results.push({ num, status: 'skipped-no-typedef', note: `Works_${opts.work} の db_type.json に $VersDef.$Def_AIHintsForms が未宣言` });
            continue;
        }
        const block = stringifyAihintsBlock(scaffold);

        if (hasAihints && opts.force) {
            // 既存 AIHints を置換（テキスト範囲を特定して差し替え）
            text = replaceAihintsInRecord(text, openIdx, closeIdx, block);
            results.push({ num, status: 'overwritten' });
        } else {
            // レコードの最後のプロパティとして挿入
            text = appendAihintsToRecord(text, openIdx, closeIdx, block);
            results.push({ num, status: 'patched' });
        }
    }
    return { newText: text, results };
}

/**
 * レコード末尾（`}`）の直前に AIHints プロパティを挿入する。
 * 直前の最後のプロパティ行末に `,` を追加し、新規行で AIHints を書く。
 *
 * @param {string} text
 * @param {number} openIdx  レコード `{` のインデックス（参考）
 * @param {number} closeIdx レコード `}` のインデックス
 * @param {string} block    AIHints 値の JSON テキスト（先頭インデント無し、改行で複数行）
 * @returns {string}
 */
function appendAihintsToRecord(text, openIdx, closeIdx, block) {
    // closeIdx の前で、最後の非空白文字（最終プロパティの行末）を探す。
    let j = closeIdx - 1;
    while (j > openIdx && /\s/.test(text[j])) j--;
    // 最終プロパティ末尾文字（通常は `}` or `"` or `]` or 数字 or `null` の末尾）
    const beforeChar = text[j];
    // 末尾文字の直後にカンマを追加 → 改行 → 4スペース + `"AIHints": <block>` → 改行 → 既存の `}` までの空白
    // closeIdx 直前の空白は元の改行 + インデント。それを尊重して挿入する。
    const tail = text.slice(j + 1, closeIdx); // 通常 `\n  ` （レコード閉じ括弧の前のインデント）
    // 挿入後の構成: `<beforeChar>,\n    "AIHints": <block><tail>}`
    const insertion = `,\n    "AIHints": ${block}`;
    return text.slice(0, j + 1) + insertion + tail + text.slice(closeIdx);
}

/**
 * 既存の `"AIHints": { ... }` ブロックをまるごと差し替える（--force 用）。
 * @param {string} text
 * @param {number} openIdx
 * @param {number} closeIdx
 * @param {string} block
 */
function replaceAihintsInRecord(text, openIdx, closeIdx, block) {
    // レコード範囲内で `"AIHints"` キーを探す（文字列内一致だが、レコード内に他で出現しない前提で十分）。
    const recSlice = text.slice(openIdx, closeIdx + 1);
    const keyRel = recSlice.indexOf('"AIHints"');
    if (keyRel < 0) throw new Error(`AIHints key not found in record at ${openIdx}`);
    const keyAbs = openIdx + keyRel;
    // キー後の `:` を探す
    let p = keyAbs + '"AIHints"'.length;
    while (p < closeIdx && text[p] !== ':') p++;
    p++; // skip ':'
    while (p < closeIdx && /\s/.test(text[p])) p++;
    if (text[p] !== '{') throw new Error(`AIHints value is not an object at ${p}`);
    const valOpen = p;
    const valClose = findMatchingBrace(text, valOpen);
    return text.slice(0, valOpen) + block + text.slice(valClose + 1);
}

// ────────────────────────────────────────────────────────────────────────────
// エントリポイント
// ────────────────────────────────────────────────────────────────────────────

/**
 * 対象 DB のパスを解決し、db_meta.json 由来のゲート（AI_Optout）と
 * 継承情報（`_Secondaries` / `_Commons`）を `opts` へ注入する。
 *
 * ファイルを一切書き換えない前段で、DB 本体を読む前に済ませられる処理をまとめている。
 * メタ欠損・不正時はチェックをスキップして継続する
 * （既存の DB_Hidden / Works_Hidden と同じ耐性設計）。
 *
 * @param {CliOptions} opts  `secondaryDefs` / `dbCommons` を書き込む（副作用あり）
 * @returns {string} 対象 DB ファイルの絶対パス
 * @throws プロセス終了: DB 未検出は exit(1)、AI_Optout 拒否は exit(2)
 */
function resolveDbTarget(opts) {
    const dbPath = path.join(
        REPO_ROOT, 'data', `Works_${opts.work}`, 'DataBases', `db_${opts.db}.json`,
    );
    if (!fs.existsSync(dbPath)) {
        console.error(`DB file not found: ${dbPath}`);
        process.exit(1);
    }

    // db_meta.json は AI_Optout ガードと _Secondaries 注入の両方で使うため 1 回だけ読む
    const dbMetaPath = path.join(
        REPO_ROOT, 'data', `Works_${opts.work}`, 'DataBases', 'db_meta.json',
    );
    /** @type {any} 対象 DB のメタエントリ。欠損・不正時は null（＝全チェックをスキップ） */
    let dbEntry = null;
    if (fs.existsSync(dbMetaPath)) {
        try {
            const dbMeta = JSON.parse(fs.readFileSync(dbMetaPath, 'utf8'));
            dbEntry = findDbEntry(dbMeta?.Databases, `#DB_${opts.db}`)
                ?? dbMeta?.Databases?.[`#Ref_${opts.db}`]
                ?? null;
        } catch (e) {
            // db_meta.json が不正な場合は警告だけ出して継続（止めるほどではない）。
            // AI_Optout チェックと _Secondaries / _Commons 継承がともにスキップされる。
            console.warn(`[WARN] db_meta.json の読み込みに失敗 (AI_Optout チェックをスキップ): ${e.message}`);
        }
    }

    if (dbEntry?.DB_Hidden === true) {
        console.error(`[ABORT] 対象 DB は DB_Hidden: true が設定されています: ${path.relative(REPO_ROOT, dbPath)}`);
        process.exit(2);
    }

    // ---- 公開 DB の AI_Optout ガード ----
    // 対象 DB に `AI_Optout: true` がある場合は原則全モード
    // （suggest / fill-todos / fix-refs / gen-vision-tasks / apply-vision-results）を拒否する。
    // --force-ai-optout で明示的バイパス可能。
    if (dbEntry?.AI_Optout === true) {
        if (opts.forceAiOptout) {
            console.warn(`[WARN] AI_Optout: true の DB を --force-ai-optout でバイパスします: ${path.relative(REPO_ROOT, dbPath)}`);
        } else {
            console.error(`[ABORT] 対象 DB は AI_Optout: true が設定されています: ${path.relative(REPO_ROOT, dbPath)}`);
            console.error('  この DB への AI タグ生成・視覚解析適用・scaffold 作成は拒否されました。');
            console.error('  どうしても適用したい場合は --force-ai-optout を付与して再実行してください。');
            process.exit(2);
        }
    }

    // ---- _Secondaries 定義 / _Commons の注入 ----
    // 定義をここで潰さず生のまま opts へ載せ、「どの定義が当たるか」はレコード単位で
    // findSecondaryDef() が 1 回だけ解決する。1 回の解決から AI_Optout（カテゴリ別 opt-out）と
    // _Commons（継承）の両方を取り出せるため、両者が食い違うことがない。
    //
    // ★ 旧実装は sec_SeriesTitle のみをキーにした Map を先に構築していたため、
    //   sec_SeriesTitle が null の定義が複数ある DB（例: #DB_SelfSecondary は
    //   「リクエストナンバー(AI_Optout:false)」と catch-all(true) の 2 つが null）で、
    //   opt-in の定義まで既定 opt-out に巻き込んで弾いていた。
    opts.secondaryDefs = dbEntry?._Secondaries ?? dbEntry?.Secondaries ?? null;
    opts.dbCommons = dbEntry?._Commons ?? null;
    opts.keyPath = resolveRecordKeyPath(opts.work, opts.db);
    const optoutCount = (opts.secondaryDefs ?? []).filter((s) => s?.AI_Optout === true).length;
    if (optoutCount > 0) {
        console.log(`[INFO] _Secondaries: ${opts.secondaryDefs.length} 定義中 ${optoutCount} 件が AI_Optout: true（レコード単位で判定）`);
    }

    return dbPath;
}

async function main() {
    const opts = parseArgs(process.argv.slice(2));
    const dbPath = resolveDbTarget(opts);

    const original = fs.readFileSync(dbPath, 'utf8');

    // 念のため事前に JSON 全体パースして整合性を確認
    let allRecords;
    try {
        allRecords = JSON.parse(original);
    } catch (e) {
        console.error(`Source DB is not valid JSON: ${e.message}`);
        process.exit(1);
    }

    // `*_DBLink`（同一存在）からの構造ソース穴埋めを先に解決する（patchFileText は同期処理のため）
    opts.linkFills = Array.isArray(allRecords) ? await resolveLinkFills(allRecords, opts.work, opts.db) : [];

    // --gen-vision-tasks モード: 読み取り専用でタスクマニフェストを生成して終了。
    if (opts.genVisionTasks) {
        const db = JSON.parse(original);
        genVisionTasksToFile(db, opts);
        return;
    }

    // --apply-vision-results モード: vision-results.json を読み込んで Map に変換し opts に注入。
    if (opts.applyVisionResults) {
        const visionPath = path.join(REPO_ROOT, '.cache', 'vision-results.json');
        if (!fs.existsSync(visionPath)) {
            console.error(`vision-results.json not found: ${visionPath}`);
            console.error('Agent の画像解析セッションで .cache/vision-results.json を先に作成してください。');
            process.exit(1);
        }
        let raw;
        try {
            raw = JSON.parse(fs.readFileSync(visionPath, 'utf8'));
        } catch (e) {
            console.error(`vision-results.json の解析に失敗: ${e.message}`);
            process.exit(1);
        }
        opts.visionResultsMap = new Map(raw.map(r => [r.num, r]));
        console.log(`Loaded vision-results.json: ${opts.visionResultsMap.size} entries`);
    }

    const { newText, results } = patchFileText(original, opts);

    // 結果サマリ。ステータス名を事前に列挙しない（モードを追加するたびに追記が必要になり、
    // 漏れると集計から抜け落ちるため）。実際に発生したものだけを数える。
    /** @type {Record<string, number>} */
    const counts = {};
    for (const r of results) counts[r.status] = (counts[r.status] ?? 0) + 1;
    results.sort((a, b) => compareNums(a.num, b.num));

    console.log(`\n=== patch-aihints summary (${opts.apply ? 'APPLY' : 'dry-run'}${opts.suggest ? ' / suggest' : ''}) ===`);
    console.log(`  DB: ${path.relative(REPO_ROOT, dbPath)}`);
    // parseRecordSpec は純整数トークンを Number/String 両形で Set に入れる（内部マッチ用）。
    // 表示ではその重複を潰してから並べる。
    console.log(`  target: ${opts.records ? `[${[...new Set([...opts.records].map(String))].sort(compareNums).join(',')}]` : 'ALL'}`);
    // 実際に発生したステータスをそのまま集計して表示する。
    // 以前はモードごとにステータス名をハードコードした if/else の連鎖だったため、
    // 新しいモードを追加するたびに集計から漏れて「patched=0」しか出ない状態になっていた
    // （CI のログで何が起きたか読めない）。ここを汎用化しておけば次のモードでも壊れない。
    const tally = Object.entries(counts)
        .filter(([, count]) => count > 0)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([status, count]) => `${status}=${count}`);
    console.log(`  ${tally.length ? tally.join(', ') : '（対象なし）'}`);

    // --force が人の成果を守るためにブロックした場合、次に何をすべきかを明示する。
    // ここを黙って素通りさせると「なぜ上書きされないのか」が分からず、結局
    // --force-destructive を安易に足してしまう。
    if (counts['blocked-human-content']) {
        const blocked = results.filter(r => r.status === 'blocked-human-content');
        console.warn(`\n⚠ ${blocked.length} 件のレコードで、人が書いた内容を検出したため上書きを中止しました。`);
        for (const r of blocked.slice(0, 5)) {
            console.warn(`   #${r.num}: ${r.note}`);
        }
        if (blocked.length > 5) console.warn(`   ...ほか ${blocked.length - 5} 件`);
        console.warn('\n   構造（TailsUnit / AppearanceDetail / ColorPalette 等）だけを最新化したい場合は、');
        console.warn('   人の手仕上げを残したまま再同期できる --resync-structural を使ってください:');
        console.warn(`     node tools/patch-aihints.mjs --work ${opts.work} --db ${opts.db} --all --resync-structural --apply`);
        console.warn('\n   それでも人が書いた内容ごと作り直す場合のみ --force-destructive を付けてください。');
    }
    if (opts.verbose || !opts.apply) {
        for (const r of results) {
            const note = r.note ? `  // ${r.note}` : '';
            console.log(`    #${r.num}: ${r.status}${note}`);
        }
    }

    if (newText === original) {
        console.log('\nNo changes to write.');
        return;
    }

    // 書き込み後の JSON 妥当性を保証
    try {
        JSON.parse(newText);
    } catch (e) {
        console.error(`\nERROR: patched text is not valid JSON. Aborting without writing.\n  ${e.message}`);
        process.exit(1);
    }

    if (!opts.apply) {
        console.log('\n(dry-run) Use --apply to write changes.');
        return;
    }

    fs.writeFileSync(dbPath, newText, 'utf8');
    console.log(`\nWrote ${path.relative(REPO_ROOT, dbPath)}`);
}

// CLI として直接実行された場合のみ main() を起動する（import 時の副作用を防ぐ）。
// `node -e` 等では process.argv[1] が undefined になるため、先に実行パスを取り出して
// 空なら「CLI 実行ではない」と判定する（空のまま basename('') を渡すと endsWith('') が
// 常に true になり、import しただけで main() が走ってしまう）。
const invokedPath = process.argv[1] ?? '';
if (invokedPath
    && (import.meta.url === `file://${invokedPath.replace(/\\/g, '/')}`
        || import.meta.url.endsWith(path.basename(invokedPath)))) {
    await main();
}
