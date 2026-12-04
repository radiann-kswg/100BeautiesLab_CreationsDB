/** AI API 専用の画像出力フィルタ。通常のサイト・/api/v1 の表示には使わない。 */
import { canonicalAIImagePath, filterAIImageReferences, filterCostumeOptouts } from '../ai-image-policy.mjs';

export const AI_IMAGE_POLICY_KEY = 'policy/ai-image-policy.json';

/** migration で確定した参照キー。生値を含め、別フィールドの許可を流用しない。 */
export const imageReferenceKey = (work, db, field, value) => JSON.stringify([work, db, field, value]);

/** 許可表のパス一覧は、既知の形式の物理パスだけを受け付ける。 */
function validPathList(list) {
  return Array.isArray(list) && list.every((value) => typeof value === 'string' && canonicalAIImagePath(value) === value);
}

/** 壊れた表や旧形式を許可側へ倒さない。 */
function ready(policy) {
  return policy?.version === 1 && policy.complete === true
    && validPathList(policy.paths) && Array.isArray(policy.references)
    && policy.references.every((value) => typeof value === 'string')
    // 旧形式で追加項目が無ければ空の一覧を使う
    && (policy.generatedPaths === undefined || validPathList(policy.generatedPaths))
    && (policy.discouragedPaths === undefined || validPathList(policy.discouragedPaths))
    && (policy.vrmReferences === undefined || (Array.isArray(policy.vrmReferences)
      && policy.vrmReferences.every((value) => typeof value === 'string')))
    && policy.records && typeof policy.records === 'object' && !Array.isArray(policy.records)
    && policy.costumes && typeof policy.costumes === 'object' && !Array.isArray(policy.costumes)
    && Object.values(policy.costumes).every((rows) => Array.isArray(rows)
      && rows.every((row) => typeof row?.Costume === 'string' && row.AI_Optout === true))
    && Object.values(policy.records).every((entry) => typeof entry?.indexKey === 'string'
      && Array.isArray(entry.allowed) && entry.allowed.every((value) => typeof value === 'string')
      // 複合インデックスの子キーは後から足した項目。旧形式の表に無ければ従来のドット記法で引く
      && (entry.subKeys == null || (Array.isArray(entry.subKeys) && entry.subKeys.length > 0
        && entry.subKeys.every((key) => typeof key === 'string' && key !== ''))));
}

/**
 * 複合インデックスの子の値を文字列にする（`scripts/migrate-common.mjs` の `idxScalar()` と同じ規則）。
 * Worker に `node:` を使う移行スクリプトを取り込めないため、同じ規則をここにも置く（一致はテストで確かめる）。
 * @param {unknown} v
 * @returns {string|null} 識別に使えない値（空・複数要素の配列・`value` の無いオブジェクト）は null
 */
function idxScalar(v) {
  if (v == null || v === '') return null;
  if (Array.isArray(v)) return v.length === 1 ? idxScalar(v[0]) : null;
  if (typeof v === 'object') return 'value' in v ? idxScalar(v.value) : null;
  return String(v);
}

/**
 * レコード本体から許可表の照合に使うインデックスを作る。
 *
 * @description
 *   ネスト型 `$IndexDef` の DB（`subKeys` を持つ表）は、D1 の `idx_value` と同じ複合トークン
 *   （`LogicSeries:74x,Num:181`。`scripts/migrate-common.mjs` の `buildIdxValue()`）を組み立てる。
 *   子 1 つ（`Logic.LogicSeries` の `74x`）では同じ分類の別レコードと区別できず、許可を取り違えるため。
 *   `subKeys` の無い旧形式の表とフラット型は、従来どおり `indexKey` のドット記法で引く。
 * @param {object} value - レコード本体
 * @param {{indexKey: string, subKeys: string[]|null}|undefined} definition
 * @returns {string|null}
 */
export function aiRecordIndex(value, definition) {
  if (!definition) return null;
  if (!Array.isArray(definition.subKeys)) {
    const index = definition.indexKey.split('.').reduce((current, key) => current?.[key], value);
    return index == null ? null : String(index);
  }
  const root = value?.[definition.indexKey];
  const parts = [];
  for (const key of definition.subKeys) {
    const str = idxScalar(root?.[key]);
    if (str == null) continue;
    parts.push(`${key}:${str.replace(/[%,:]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)}`);
  }
  return parts.length ? parts.join(',') : null;
}

/**
 * 不明・未生成・更新途中の許可表は空とみなし、画像参照だけを非破壊で取り除く。
 * @param {unknown} data API の返却候補
 * @param {object|null} policy 全作品の共有画像 deny を合成済みの表
 * @param {{workKey?: string, dbName?: string, metadata?: boolean}} context
 * @returns {unknown} 許可された参照だけを含む返却値
 */
export function filterAIResponse(data, policy, { workKey, dbName, metadata = false, hints = false } = {}) {
  const valid = ready(policy);
  const paths = new Set(valid ? policy.paths : []);
  const references = new Set(valid ? policy.references : []);
  const vrmReferences = new Set(valid ? policy.vrmReferences ?? [] : []);
  const blocked = new Set(valid ? policy.blockedValues : []);
  const contexts = new Map(Object.entries(valid ? policy.records : {}).map(([key, entry]) => [key,
    { indexKey: entry.indexKey, subKeys: entry.subKeys ?? null, allowed: new Set(entry.allowed) },
  ]));
  const permitted = (value) => paths.has(canonicalAIImagePath(value));
  // 旧形式の AI 生成物の一覧も、公式デザイン参照の非推奨として扱う
  const discouraged = new Set(valid ? [...(policy.generatedPaths ?? []), ...(policy.discouragedPaths ?? [])] : []);
  const designReference = (value) => permitted(value) && !discouraged.has(canonicalAIImagePath(value));
  const costumeRows = valid ? policy.costumes[workKey] ?? [] : [];

  /** Images と VRMs は migration で確定した参照キーだけを残す。 */
  function filterAssets(child, allowed, db, keys) {
    const assets = {};
    if (allowed && child && typeof child === 'object' && !Array.isArray(child)) {
      for (const [field, raw] of Object.entries(child)) {
        const accepted = (entry) => keys.has(imageReferenceKey(workKey, db, field, entry));
        if (Array.isArray(raw)) assets[field] = raw.filter(accepted);
        else if (accepted(raw)) assets[field] = raw;
      }
    }
    return assets;
  }

  /**
   * AI 生成・進捗の印は、返すコンテナに残った値だけへ絞って渡す。
   */
  function filterMarks(marks, kept) {
    if (marks === null) return null;
    const output = {};
    if (!marks || typeof marks !== 'object' || Array.isArray(marks)) return output;
    for (const [field, values] of Object.entries(marks)) {
      if (!Array.isArray(values)) continue;
      const returned = Array.isArray(kept[field]) ? kept[field] : field in kept ? [kept[field]] : [];
      const listed = values.filter((entry) => typeof entry === 'string' && returned.includes(entry));
      if (listed.length) output[field] = listed;
    }
    return output;
  }

  /** meta の例や除外宣言に残るファイル名も、AI API では配信しない。 */
  function sanitize(value, allowed, db) {
    if (typeof value === 'string') {
      if (blocked.has(value)) return undefined;
      const path = canonicalAIImagePath(value);
      return path !== null && (!allowed || !permitted(value)) ? undefined : value;
    }
    if (Array.isArray(value)) return value.map((child) => sanitize(child, allowed, db)).filter((child) => child !== undefined);
    if (!value || typeof value !== 'object') return value;
    const output = {};
    for (const [key, child] of Object.entries(value)) {
      if (key === 'Images_AIOptout' || key === 'Images_Appearance' || key === '_DBCrossLinkPath') continue;
      if (metadata && (key === 'AppearanceDetail' || key === 'AIHints')) continue;
      if (key === 'Images' || key === 'VRMs') {
        output[key] = child === null ? null : filterAssets(child, allowed, db, key === 'Images' ? references : vrmReferences);
        continue;
      }
      const marks = /^(Images|VRMs)_(?:AIGeneration|WIP)$/.exec(key);
      if (marks) {
        const container = marks[1];
        output[key] = filterMarks(child, filterAssets(value[container], allowed, db, container === 'Images' ? references : vrmReferences));
        continue;
      }
      // Images 以外の画像型の例は、その参照の許諾根拠が確定していないため除く。
      if (/(?:_PNGName|_PNGPath|_VRMPath)$/.test(key) || key === 'DB_Image') continue;
      if (key === 'reference_images') {
        output[key] = filterAIImageReferences({ reference_images: child }, (ref) => allowed && designReference(ref)).reference_images;
        continue;
      }
      const filtered = sanitize(child, allowed, db);
      if (filtered !== undefined) output[key] = filtered;
    }
    return output;
  }

  function record(value, db) {
    const definition = contexts.get(`${workKey}/${db}`);
    // AIHints の行は D1 の idx_value（移行時に同じ規則で組み立て済み）、レコード本体は表の形に従って組み立てる
    const index = value?.idx_value ?? aiRecordIndex(value, definition);
    const allowed = !metadata && value?.AI_Optout !== true && value?.isPrivate !== true
      && index != null && index !== '' && definition?.allowed.has(String(index));
    if (!metadata && valid && !allowed) return undefined;
    const scoped = hints ? filterCostumeOptouts({ AIHints: value }, costumeRows).AIHints
      : filterCostumeOptouts(value, costumeRows);
    return sanitize(scoped, Boolean(allowed), db);
  }
  if (Array.isArray(data)) return data.map((value) => {
    if (value?.record && value?.db) {
      const filtered = record(value.record, value.db);
      return filtered === undefined ? undefined : { ...value, record: filtered };
    }
    return record(value, dbName);
  }).filter((value) => value !== undefined);
  return record(data, dbName);
}

/** 許諾の更新を遅延させないため、許可表は Cache API やモジュール変数へ保存しない。 */
export async function aiJsonResponse(data, env, context) {
  let policy = null;
  try { policy = await (await env.BUCKET.get(AI_IMAGE_POLICY_KEY))?.json(); }
  catch (error) { console.error('[AI image policy]', error?.message ?? error); }
  // 許可表が読めない間は衣装・レコードの権利も判定できないため、本文を含むAPIを閉じる。
  const unavailable = !context?.metadata && !ready(policy);
  const filtered = unavailable ? undefined : filterAIResponse(data, policy, context);
  const status = unavailable ? 503 : filtered === undefined ? 404 : 200;
  const body = status === 200 ? filtered : { error: unavailable ? 'AI policy unavailable' : 'Record not found', status };
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'no-store',
    },
  });
}
