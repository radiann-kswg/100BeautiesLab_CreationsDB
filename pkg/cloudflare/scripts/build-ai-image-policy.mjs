/** 全作品の画像許諾を同期時に確定し、AI API の request 内で全DB走査しないための許可表。 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, relative, dirname, resolve, posix } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { applyCommons, isPublicRecord } from '../worker.js';
import { readMetaSync } from '../../nodejs/vars-def.mjs';
import { findSecondaryDef } from '../../../tools/patch-aihints.mjs';
import { canonicalAIImagePath, createImagePermissionIndex, filterAIImageReferences, filterCostumeOptouts, isAIGeneratedAsset, parseDbCrossLinkPath, resolveAssetAIOptout, validateAssetOptouts } from '../../ai-image-policy.mjs';
import { AI_IMAGE_POLICY_KEY, imageReferenceKey } from '../ai-image-policy.js';
import { findJsonFiles, resolveIdxSpec, buildIdxValue, resolveDbBasePath, CONVENTIONAL_FILES, parseCommonArgs, WRANGLER_CMD, WRANGLER_BASE_ARGS, SPAWN_OPTS_BASE } from './migrate-common.mjs';

const markerPath = (repoRoot) => join(repoRoot, '.cache/migrate/ai-image-policy-sync.json');

/** localのprivate/scratch JSONは許可表にも同期指紋にも混ぜない。 */
const policyFiles = (repoRoot) => findJsonFiles(join(repoRoot, 'data')).filter((file) =>
  !relative(join(repoRoot, 'data'), file).split(/[\\/]/).some((segment) => segment.startsWith('.')));

/** JSON の内容を含む指紋。同じlocalのfull同期・AIHints同期が成功した場合だけ公開する。 */
export function aiPolicySourceHash(repoRoot) {
  const hash = createHash('sha256');
  for (const file of policyFiles(repoRoot).sort()) {
    hash.update(relative(repoRoot, file).replace(/\\/g, '/'));
    hash.update(readFileSync(file));
  }
  return hash.digest('hex');
}

/** 完了前のマーカーを消す。失敗した前回同期の許可表を後から有効化しない。 */
export function markAIImagePolicySync(repoRoot, phase, complete = false, { bucket = 'creationsdb-data', dbId = 'creationsdb-d1' } = {}) {
  const file = markerPath(repoRoot);
  const sourceHash = aiPolicySourceHash(repoRoot);
  let marker = { sourceHash, bucket, dbId, full: false, hints: false };
  let matched = false;
  if (existsSync(file)) {
    const previous = JSON.parse(readFileSync(file, 'utf8'));
    matched = previous.sourceHash === sourceHash && previous.bucket === bucket && previous.dbId === dbId;
    if (matched) marker = previous;
  }
  if (complete && !matched) throw new Error('同期中にソースまたは投入先が変わったため、AI画像許可表を有効化できません');
  if (phase === 'full' && !complete) marker.hints = false;
  marker[phase] = complete;
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(marker));
}

/**
 * `$EnumDef_Progress` から AI_Unready な Progress 値を集める。CreationsAI の `buildProgressUnreadySet` と同じ規則
 * （`AI_Unready` の boolean → 未宣言なら `isForSecondary === true`）。どちらでもない段階は許可側へ落とさず止める。
 */
function progressUnreadySet(globalMeta) {
  const enumDef = globalMeta.General?.$VarsDef?.$EnumDef_Progress;
  if (!enumDef || typeof enumDef !== 'object' || !Object.keys(enumDef).length) throw new Error('AI画像ポリシー: $EnumDef_Progress を読めません');
  const values = new Set();
  for (const [key, entry] of Object.entries(enumDef)) {
    if (!entry || typeof entry !== 'object') continue;
    const unready = typeof entry.AI_Unready === 'boolean' ? entry.AI_Unready : entry.isForSecondary === true || null;
    if (unready === null) throw new Error(`AI画像ポリシー: $EnumDef_Progress の ${key} に AI_Unready の宣言がありません`);
    if (unready && entry.Progress != null) values.add(entry.Progress);
  }
  return values;
}

/** 元データ全体から直接宣言された画像だけを allow に加え、共有画像の deny を合成する。 */
export function buildAIImagePolicy(repoRoot, { permittedReferencePaths } = {}) {
  const dataDir = join(repoRoot, 'data');
  const files = new Map(policyFiles(repoRoot).map((file) => {
    const key = relative(dataDir, file).replace(/\\/g, '/');
    return [key, key === 'db_meta.json' ? readMetaSync(file) : JSON.parse(readFileSync(file, 'utf8'))];
  }));
  const globalMeta = files.get('db_meta.json');
  if (!globalMeta?.CreationWorks || !files.has('db_type.json')) throw new Error('AI画像ポリシー: グローバルメタ/typedefがありません');
  const unreadyProgress = progressUnreadySet(globalMeta);
  const byDir = new Map(Object.entries(globalMeta.CreationWorks).map(([key, info]) => [info.Works_Dir || key.slice(1), { key, info }]));
  const workFile = (dir, file) => files.get(`${dir}/DataBases/${file}`) ?? files.get(`${dir}/${file}`);
  const imageRoots = [...byDir].map(([dir, work]) => `${posix.normalize(`data/${work.info.Works_ImagesDir || `${dir}/Images`}`)}/`);
  /** 資料/翻訳の明示カタログも合流する。権利の拒否を下位のfalseで解除しない。 */
  function workMetaFor(dir) {
    const base = workFile(dir, 'db_meta.json');
    const databases = { ...base?.Databases };
    for (const layer of ['References', 'Localization']) {
      for (const [key, entry] of Object.entries(files.get(`${dir}/${layer}/db_meta.json`)?.Databases ?? {})) {
        const previous = databases[key];
        databases[key] = { DB_Layer: layer, ...previous, ...entry };
        for (const flag of ['AI_Optout', 'DB_Hidden']) {
          if (previous?.[flag] !== undefined && previous[flag] !== false) databases[key][flag] = previous[flag];
        }
      }
    }
    return { ...base, Databases: databases };
  }
  const fieldsOf = (type, container) => type?.$DefType?.filter((entry) => entry?.hashTag === container).flatMap((entry) => Array.isArray(entry.$type) ? entry.$type : []) ?? [];
  const registeredFiles = new Map();
  for (const dir of byDir.keys()) {
    for (const [metaKey, dbEntry] of Object.entries(workMetaFor(dir).Databases)) {
      const db = metaKey.replace(/^#(?:DB|Ref|Loc)_/, '');
      const prefix = metaKey.startsWith('#Ref_') ? 'ref_' : metaKey.startsWith('#Loc_') ? 'trans_' : 'db_';
      const base = relative(dataDir, resolveDbBasePath(dataDir, dir, dbEntry.DB_Layer || 'DataBases')).replace(/\\/g, '/');
      const name = [dbEntry.DB_File, CONVENTIONAL_FILES[db], `${prefix}${db}.json`, `db_${db}.json`]
        .filter(Boolean).find((candidate) => Array.isArray(files.get(`${base}/${candidate}`)));
      if (name) registeredFiles.set(`${base}/${name}`, { db, dbEntry, metaKey });
    }
  }
  const contexts = new Map();
  const sources = [];
  const costumes = {};
  /** 辞書カタログのdictFileを正とし、サブフォルダへ分割した衣装辞書も読む。 */
  function costumeRowsFor(dir) {
    const dictionaryDir = `${dir}/Dictionaries/`;
    const definitions = Object.entries(files.get(`${dictionaryDir}db_meta.json`)?.Dictionaries ?? {})
      .filter(([key, entry]) => key === '#Dict_Costume' || entry?.keyField === 'Costume');
    if (!definitions.length) return files.get(`${dictionaryDir}dict_Costume.json`) ?? [];
    return definitions.flatMap(([key, entry]) => {
      const file = `${dictionaryDir}${entry.dictFile || `dict_${key.replace(/^#Dict_/, '')}.json`}`;
      if (posix.normalize(file) !== file || !Array.isArray(files.get(file))) throw new Error(`Costume辞書がありません: ${file}`);
      return files.get(file);
    });
  }
  for (const [file, rows] of files) {
    if (!Array.isArray(rows)) continue;
    const registered = registeredFiles.get(file);
    const db = registered?.db ?? file.match(/(?:^|\/)(?:db|ref|trans)_(.+)\.json$/)?.[1];
    if (!db) {
      if (rows.some((row) => row?.Images)) throw new Error(`画像DBのカタログ宣言がありません: ${file}`);
      continue;
    }
    const dir = file.split('/')[0];
    const work = byDir.get(dir);
    const workMeta = workMetaFor(dir);
    const workType = workFile(dir, 'db_type.json');
    const layerType = files.get(`${dirname(file).replace(/\\/g, '/')}/db_type.json`);
    const prefix = file.match(/(?:^|\/)(db|ref|trans)_/)?.[1];
    const metaKey = registered?.metaKey ?? `#${prefix === 'ref' ? 'Ref' : prefix === 'trans' ? 'Loc' : 'DB'}_${db}`;
    const types = [files.get('db_type.json'), workType, layerType];
    const source = {
      key: work?.key ?? '#' + dir, dir, db, work, metaKey, dbEntry: registered?.dbEntry ?? workMeta.Databases[metaKey], workMeta, rows,
      // D1 の idx_key / idx_value と同じ形（ネスト型は分類と番号を並べた複合トークン）で許可を記録する
      idxSpec: resolveIdxSpec(layerType?.[`$IndexDef_${db}`] ?? layerType?.$IndexDef ?? workType?.[`$IndexDef_${db}`] ?? workType?.$IndexDef),
      fields: types.flatMap((type) => fieldsOf(type, 'Images')),
      vrmFields: types.flatMap((type) => fieldsOf(type, 'VRMs')),
    };
    const costumeRows = costumeRowsFor(dir);
    if (!Array.isArray(costumeRows)) throw new Error(`Costume辞書が配列ではありません: ${dir}`);
    filterCostumeOptouts({}, costumeRows);
    costumes[source.key] = costumeRows.filter((row) => row.AI_Optout === true);
    sources.push(source);
    contexts.set(`${source.key}/${db}`, source);
  }
  const permission = createImagePermissionIndex();
  const vrmPermission = createImagePermissionIndex();
  const candidates = [];
  const vrmCandidates = [];
  const blockedValues = new Set();
  // AI 生成物の物理パス。権利（paths）とは別の軸で、AI API の `reference_images`（デザイン参照）からだけ外す
  const generated = new Set();
  const discouraged = new Set();
  const records = {};

  /** 型とカタログに従って文字列の画像値から物理画像パスを作る。未知origin・親参照は共有関数で拒否する。 */
  function imagePath(raw, context, field) {
    if (typeof raw !== 'string' || !raw) return null;
    const absolute = canonicalAIImagePath(raw.replace(/^\//, ''));
    if (absolute) return imageRoots.some((root) => absolute.startsWith(root)) ? absolute : null;
    if (/^(?:https?:|\/)/i.test(raw)) return null;
    const definition = context.fields.findLast((entry) => entry.hashTag === field);
    const folder = definition?.$subfolder || field.match(/^(.+?)_(?:PNG|JPG|JPEG|WEBP|SVG|GIF)(?:Name|Path)$/i)?.[1];
    if (!folder) return null;
    const rel = raw.toLowerCase().startsWith(`${folder.toLowerCase()}/`) ? raw.slice(folder.length + 1) : raw;
    const extension = /\.(?:png|jpe?g|webp|svg|gif)$/i.test(rel) ? '' : '.png';
    const prefix = context.metaKey.startsWith('#Ref_') || context.dbEntry?.DB_Layer === 'References' ? 'Ref_'
      : context.metaKey.startsWith('#Loc_') || context.dbEntry?.DB_Layer === 'Localization' ? 'Loc_' : 'DB_';
    // 既存JSONには別DBの画像へ戻る旧相対参照があるため、denyも物理パスへ揃える。
    const imageRoot = context.work?.info.Works_ImagesDir || `${context.dir}/Images`;
    const resolved = posix.normalize(`data/${imageRoot}/${prefix}${context.db}/${folder}/${rel}${extension}`);
    return imageRoots.some((root) => resolved.startsWith(root)) ? canonicalAIImagePath(resolved) : null;
  }

  /**
   * 画像値を物理パスの配列にする。`_DBCrossLinkPath` は共有の正規化（`_IsoPath` 配列・`_Work` だけの DB 指定）で読み、
   * 全要素を参照先 DB の文脈で解決する。解決できない要素は null のまま返し、呼出元で参照全体を不許可にする。
   */
  function imagePaths(raw, context, field) {
    if (!raw?._DBCrossLinkPath) return [imagePath(raw, context, field)];
    const link = parseDbCrossLinkPath(raw._DBCrossLinkPath);
    if (!link) return [null];
    const target = linkTarget(link, context);
    return link.isoPaths.map((iso) => (target ? imagePath(iso, target, link.field || field) : null));
  }

  /** `_DBCrossLinkPath` の参照先 DB の文脈。`_Work` が無ければ参照元と同じ作品。 */
  function linkTarget(link, context) {
    const work = link.work ? `#Works_${link.work.replace(/^#?Works_/, '')}` : context.key;
    return contexts.get(`${work}/${link.db}`);
  }

  for (const context of sources) {
    const { key, db, dbEntry, work, workMeta, idxSpec, fields, vrmFields } = context;
    const entry = records[`${key}/${db}`] ??= { indexKey: idxSpec.idxKey, subKeys: idxSpec.subKeys, allowed: [], denied: [] };
    const rows = applyCommons(context.rows, { ...workMeta, Databases: { ...workMeta.Databases, [`#DB_${db}`]: dbEntry } }, db);
    for (const record of rows) {
      validateAssetOptouts(record, fields);
      const secondary = findSecondaryDef(record, dbEntry?._Secondaries ?? dbEntry?.Secondaries);
      const flags = [work?.info.Works_Hidden, dbEntry?.DB_Hidden, record.AI_Optout];
      // 作品・DB・カテゴリの AI_Optout は三値（true 除外 / null 非推奨 / false 通常）。null は許可したうえで、画像を公式参照から外す
      const parentOptouts = [work?.info.AI_Optout, dbEntry?.AI_Optout, secondary?.AI_Optout];
      const rightsAllowed = Boolean(work && dbEntry) && isPublicRecord(record) && flags.every((flag) => flag === undefined || flag === false)
        && parentOptouts.every((flag) => flag === undefined || flag === null || flag === false);
      // 充填軸（Progress の AI_Unready）はレコードと自分の画像だけを外す。参照先への拒否は権利軸だけ伝える（CreationsAI と同じ）
      const allowed = rightsAllowed && !unreadyProgress.has(record.Progress);
      const parentDiscouraged = parentOptouts.includes(null);
      const index = buildIdxValue(record, idxSpec);
      if (index !== '') entry[allowed ? 'allowed' : 'denied'].push(index);
      if (!rightsAllowed) filterAIImageReferences(record.AIHints, (ref) => { permission.add(ref, false); return false; });
      for (const [field, value] of Object.entries(record.Images ?? {})) {
        for (const raw of Array.isArray(value) ? value : [value]) {
          const paths = imagePaths(raw, context, field);
          const resolved = paths.filter(Boolean);
          const options = { resolveTargetFields: (link) => linkTarget(link, context)?.fields };
          const optout = resolveAssetAIOptout(record, fields, field, raw, options);
          const permitted = allowed && optout !== true;
          // cross-link単独ではtarget側の許可を立証しない。権利の拒否はどちらからでも、全 `_IsoPath` へ効かせる。
          for (const path of resolved) {
            if (!raw?._DBCrossLinkPath) permission.add(path, permitted && existsSync(join(repoRoot, path)));
            else if (!rightsAllowed || optout === true) permission.add(path, false);
          }
          if (optout === null || parentDiscouraged) for (const path of resolved) discouraged.add(path);
          if (isAIGeneratedAsset(record, fields, field, raw, options)) {
            for (const path of resolved) generated.add(path);
          }
          if (resolved.length && resolved.length === paths.length) candidates.push({ paths: resolved, key: imageReferenceKey(key, db, field, raw), raw });
          else if (typeof raw === 'string') blockedValues.add(raw);
        }
      }
      if (record.VRMs) validateAssetOptouts(record, vrmFields, { container: 'VRMs' });
      for (const [field, value] of Object.entries(record.VRMs ?? {})) {
        const category = /^([A-Za-z0-9_-]+)_VRMPath$/.exec(field)?.[1];
        if (!category) continue;
        for (const raw of Array.isArray(value) ? value : [value]) {
          if (typeof raw !== 'string') continue;
          const relativeModel = raw.replace(/\.(vrm|png)$/i, '');
          if (!/^(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]+$/.test(relativeModel)) continue;
          const path = `data/${context.dir}/VRMs/DB_${db}/${category}/${relativeModel}.vrm`;
          const optout = resolveAssetAIOptout(record, vrmFields, field, raw, { container: 'VRMs' });
          vrmPermission.add(path, allowed && optout !== true && existsSync(join(repoRoot, path)));
          vrmCandidates.push({ path, key: imageReferenceKey(key, db, field, raw) });
        }
      }
    }
  }
  for (const entry of Object.values(records)) {
    entry.allowed = [...new Set(entry.allowed)].filter((index) => !entry.denied.includes(index));
    delete entry.denied;
  }
  const references = [];
  for (const candidate of candidates) {
    // 1 つの参照値は API でまとめて返るため、複数パスの cross-link は全パスが許可されたときだけ通す。
    if (candidate.paths.every((path) => permission.has(path))) {
      references.push(candidate.key);
      // 呼出元（Images_Appearance 生成）は 1 値 1 画像を前提にするので、複数パスの値は渡さない。
      if (candidate.paths.length === 1) permittedReferencePaths?.set(candidate.key, candidate.paths[0]);
    }
    else if (typeof candidate.raw === 'string') blockedValues.add(candidate.raw);
  }
  return {
    version: 1, complete: true, paths: permission.paths().sort(), references: [...new Set(references)], records, costumes,
    blockedValues: [...blockedValues], generatedPaths: [...generated].sort(), discouragedPaths: [...discouraged].sort(),
    vrmReferences: [...new Set(vrmCandidates.filter(({ path }) => vrmPermission.has(path)).map(({ key }) => key))],
  };
}

/** full同期とAIHints同期が同一ソースで完了したことを確認して公開用の表を返す。 */
export function finalizeAIImagePolicy(repoRoot, { bucket = 'creationsdb-data', dbId = 'creationsdb-d1' } = {}) {
  const marker = JSON.parse(readFileSync(markerPath(repoRoot), 'utf8'));
  if (marker.full !== true || marker.hints !== true || marker.sourceHash !== aiPolicySourceHash(repoRoot)
    || marker.bucket !== bucket || marker.dbId !== dbId) {
    throw new Error('AI画像許可表の公開には同一ソースでのfull同期とAIHints同期の完了が必要です');
  }
  const policy = buildAIImagePolicy(repoRoot);
  if (marker.sourceHash !== aiPolicySourceHash(repoRoot)) throw new Error('許可表の構築中にソースが変わりました');
  return policy;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { repoRoot, dryRun, getArg, dbId } = parseCommonArgs(process.argv.slice(2));
  const bucket = getArg('--bucket') ?? 'creationsdb-data';
  if (!/^[a-z0-9-]+$/.test(bucket)) throw new Error('Invalid R2 bucket name');
  const policy = dryRun ? buildAIImagePolicy(repoRoot) : finalizeAIImagePolicy(repoRoot, { bucket, dbId });
  const file = join(repoRoot, '.cache/migrate/ai-image-policy.json');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(policy));
  console.log(`[AI image policy] ${policy.paths.length} images / ${policy.references.length} references`);
  if (!dryRun) {
    execFileSync(WRANGLER_CMD, [...WRANGLER_BASE_ARGS, 'r2', 'object', 'put',
      `${bucket}/${AI_IMAGE_POLICY_KEY}`, '--file', relative(repoRoot, file).replace(/\\/g, '/'),
      '--content-type', 'application/json', '--remote'], { cwd: repoRoot, stdio: 'inherit', ...SPAWN_OPTS_BASE });
    // 公開済みマーカーを再利用して、後日の単独AIHints同期から古い表を有効化しない。
    markAIImagePolicySync(repoRoot, 'full');
  }
}
