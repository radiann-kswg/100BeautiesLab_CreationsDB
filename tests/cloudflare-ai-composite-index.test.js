/**
 * [cloudflare-ai-composite-index.test.js] - AI API のネスト型 $IndexDef（複合インデックス）
 *
 * @description
 *   D1 の `idx_value`（`scripts/migrate-common.mjs` の `buildIdxValue()`）と、AI 画像許可表の `records`・
 *   AIHints の移行・`/api/ai/.../aihints/:idx` の単件取得が、同じ複合トークン（`LogicSeries:74x,Num:181`）で
 *   レコードを区別することを確かめる。分類（`LogicSeries`）だけで照合すると、同じ分類の別レコードの許可を
 *   取り違えるため。D1 / R2 はメモリ上の偽物で置き換える。
 */
import { afterAll, describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import worker from '../pkg/cloudflare/worker.js';
import { filterAIResponse, aiRecordIndex, AI_IMAGE_POLICY_KEY } from '../pkg/cloudflare/ai-image-policy.js';
import { buildAIImagePolicy } from '../pkg/cloudflare/scripts/build-ai-image-policy.mjs';
import { resolveIdxSpec, buildIdxValue } from '../pkg/cloudflare/scripts/migrate-common.mjs';

const logicDef = {
  hashTag: 'Logic',
  $type: [
    { hashTag: 'LogicSeries', $type: '#IndexListKey|#Null' },
    { hashTag: 'Num', $type: '#Number|#String|#Null' },
    { hashTag: 'Num_Badge', $type: '#String', $slot: '#Index' },
  ],
};
const logicSpec = resolveIdxSpec(logicDef);
const asEntry = (spec) => ({ indexKey: spec.idxKey, subKeys: spec.subKeys });

describe('aiRecordIndex は migrate の buildIdxValue と同じ値を作る', () => {
  const nested = [
    { Logic: { LogicSeries: '74x', Num: 181, Num_Badge: '74x181' } },
    { Logic: { LogicSeries: '74x', Num: null } },
    { Logic: { LogicSeries: '74x', Num: [181] } },
    { Logic: { LogicSeries: '74x', Num: [{ value: 181, about_JP: 'x' }] } },
    { Logic: { LogicSeries: '74x', Num: [1, 2] } },
    { Logic: { LogicSeries: '74x', Num: { about_JP: 'x' } } },
    { Logic: { LogicSeries: 'a,b:c%', Num: 1 } },
    { Logic: { LogicSeries: '', Num: '' } },
    { Logic: null },
    {},
  ];
  it.each(nested.map((record) => [JSON.stringify(record), record]))('ネスト型 %s', (_name, record) => {
    const expected = buildIdxValue(record, logicSpec);
    expect(aiRecordIndex(record, asEntry(logicSpec))).toBe(expected === '' ? null : expected);
  });

  const flatSpec = resolveIdxSpec({ hashTag: 'Num', $type: '#Number' });
  it.each([[{ Num: 57 }], [{ Num: 0 }], [{ Num: [57] }], [{ Num: 'a:b' }], [{}]])('フラット型 %j', (record) => {
    const expected = buildIdxValue(record, flatSpec);
    expect(aiRecordIndex(record, asEntry(flatSpec))).toBe(expected === '' ? null : expected);
  });

  it('許可表の定義が無ければ null', () => {
    expect(aiRecordIndex({ Num: 1 }, undefined)).toBeNull();
  });
});

const cache = fileURLToPath(new URL('../.cache/', import.meta.url));
mkdirSync(cache, { recursive: true });
const root = mkdtempSync(join(cache, 'ai-composite-test-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));
const json = (file, value) => {
  const path = join(root, file);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(value));
};
const image = (db, value) => {
  const path = join(root, `data/Works_Mecha/Images/DB_${db}/concept/${value}.png`);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, 'fixture');
};

const W = '#Works_Mecha';
const globalMeta = { CreationWorks: { [W]: {} }, General: { $VarsDef: { $EnumDef_Progress: { '#Progress_Released': { Progress: 'released', AI_Unready: false } } } } };
const workMeta = { Databases: { '#DB_Primary': { AI_Optout: false }, '#DB_PrimaryMobs': { AI_Optout: false } } };
const workType = {
  $IndexDef: { hashTag: 'Num', $type: '#Number' },
  $IndexDef_PrimaryMobs: logicDef,
  $DefType: [{ hashTag: 'Images', $type: [{ hashTag: 'concept_PNGName', $type: '#PNGFileName' }] }],
};
const alice = { Logic: { LogicSeries: '74x', Num: 181, Num_Badge: '74x181' }, Images: { concept_PNGName: 'alice' } };
const rucca = { Logic: { LogicSeries: '74x', Num: 182, Num_Badge: '74x182' }, AI_Optout: true, Images: { concept_PNGName: 'rucca' } };
const flatOne = { Num: 1, Images: { concept_PNGName: 'one' } };
image('PrimaryMobs', 'alice');
image('PrimaryMobs', 'rucca');
image('Primary', 'one');
json('data/db_meta.json', globalMeta);
json('data/db_type.json', {});
json('data/Works_Mecha/DataBases/db_meta.json', workMeta);
json('data/Works_Mecha/DataBases/db_type.json', workType);
json('data/Works_Mecha/DataBases/db_PrimaryMobs.json', [alice, rucca]);
json('data/Works_Mecha/DataBases/db_Primary.json', [flatOne]);
const policy = buildAIImagePolicy(root);
const ctx = { workKey: W, dbName: 'PrimaryMobs' };
// 許可表の照合だけを見るため、AI_Optout を持たない本体で 182 を試す
const ruccaBody = { Logic: { ...rucca.Logic }, Images: { ...rucca.Images } };

describe('AI 画像許可表: ネスト型 DB は複合トークンで許可を記録する', () => {
  it('records に子キーと複合トークンが載る', () => {
    expect(policy.records[`${W}/PrimaryMobs`]).toEqual({
      indexKey: 'Logic', subKeys: ['LogicSeries', 'Num'], allowed: ['LogicSeries:74x,Num:181'],
    });
    expect(policy.records[`${W}/Primary`]).toEqual({ indexKey: 'Num', subKeys: null, allowed: ['1'] });
  });
  it('同じ分類の別レコードの拒否に巻き込まれず、許可されたレコードだけを返す', () => {
    expect(filterAIResponse(alice, policy, ctx).Images).toEqual({ concept_PNGName: 'alice' });
    expect(filterAIResponse(ruccaBody, policy, ctx)).toBeUndefined();
    expect(filterAIResponse({ Logic: { LogicSeries: '74x', Num: 999 } }, policy, ctx)).toBeUndefined();
    expect(filterAIResponse({ Logic: { LogicSeries: '74x' } }, policy, ctx)).toBeUndefined();
  });
  it('AIHints の行は idx_value（複合トークン）で照合し、分類だけの値は許可しない', () => {
    const hints = { common: { tags: ['mecha'] } };
    const ok = filterAIResponse({ idx_value: 'LogicSeries:74x,Num:181', forms: [], data: hints }, policy, { ...ctx, hints: true });
    expect(ok.data.common.tags).toEqual(['mecha']);
    expect(filterAIResponse({ idx_value: '74x', forms: [], data: hints }, policy, { ...ctx, hints: true })).toBeUndefined();
    expect(filterAIResponse({ idx_value: 'LogicSeries:74x,Num:182', forms: [], data: hints }, policy, { ...ctx, hints: true })).toBeUndefined();
  });
  it('子キーの無い旧形式の表は、従来どおりドット記法で引く（同期前の Worker 更新に備える）', () => {
    const legacy = structuredClone(policy);
    legacy.records[`${W}/PrimaryMobs`] = { indexKey: 'Logic.LogicSeries', allowed: ['74x'] };
    expect(filterAIResponse(alice, legacy, ctx).Images).toEqual({ concept_PNGName: 'alice' });
  });
  it.each([['x'], [[]], [['']], [[1]]])('子キーの形が崩れた表 %j は無効として画像を返さない', (subKeys) => {
    const broken = structuredClone(policy);
    broken.records[`${W}/PrimaryMobs`].subKeys = subKeys;
    expect(filterAIResponse(alice, broken, ctx).Images).toEqual({});
  });
});

/** AI API の単件取得に必要な D1 / R2 だけを持つ偽物（SQL は Worker が投げる形だけを解釈する） */
function makeEnv({ records = [], aihints = [] } = {}) {
  const r2 = {
    [AI_IMAGE_POLICY_KEY]: policy,
    'data/db_meta.json': globalMeta,
    'data/Works_Mecha/DataBases/db_meta.json': workMeta,
    'data/Works_Mecha/DataBases/db_type.json': workType,
  };
  const run = (sql, args) => {
    if (sql.startsWith('SELECT is_hidden')) return [{ is_hidden: 0 }];
    const table = sql.includes('FROM aihints') ? aihints : sql.includes('FROM records') ? records : [];
    const [work, db, ...rest] = args;
    let hit = table.filter((r) => r.work_key === work && r.db_name === db && !r.is_private);
    if (sql.includes('idx_key = ? AND idx_value = ?')) hit = hit.filter((r) => r.idx_key === rest[0] && r.idx_value === rest[1]);
    else if (sql.includes('idx_value = ?')) hit = hit.filter((r) => r.idx_value === rest[0]);
    else if (sql.includes('idx_key = ?')) hit = hit.filter((r) => r.idx_key === rest[0]);
    if (sql.includes("instr(idx_value, ':')")) hit = hit.filter((r) => r.idx_value.includes(':'));
    return hit;
  };
  return {
    DB: { prepare: (sql) => ({ bind: (...args) => ({ first: async () => run(sql, args)[0] ?? null, all: async () => ({ results: run(sql, args) }) }) }) },
    BUCKET: {
      head: async (key) => (key in r2 ? {} : null),
      get: async (key) => (key in r2 ? { json: async () => structuredClone(r2[key]) } : null),
    },
  };
}
const row = (db, idxKey, idxValue, data) => ({ work_key: W, db_name: db, idx_key: idxKey, idx_value: idxValue, is_private: 0, data_json: JSON.stringify(data) });
const hint = (db, idxValue) => ({ work_key: W, db_name: db, idx_value: idxValue, forms: '', data_json: JSON.stringify({ common: { tags: [idxValue] } }) });
const env = makeEnv({
  records: [
    row('PrimaryMobs', 'Logic', 'LogicSeries:74x,Num:181', alice),
    row('PrimaryMobs', 'Logic', 'LogicSeries:74x,Num:182', ruccaBody),
  ],
  aihints: [
    hint('PrimaryMobs', 'LogicSeries:74x,Num:181'),
    hint('PrimaryMobs', 'LogicSeries:74x,Num:182'),
    hint('PrimaryMobs', 'LogicSeries:74y,Num:181'),
    hint('Primary', '1'),
  ],
});
const ai = (path) => worker.fetch(new Request(`https://example.invalid/api/ai/Mecha/${path}`), env, {});

describe('Worker: AI API の単件取得も複合トークンで引く', () => {
  it('records: 分類と番号で 1 件に決まり、許可表の照合も同じトークンで通る', async () => {
    const res = await ai('PrimaryMobs/records/LogicSeries:74x,Num:181');
    expect(res.status).toBe(200);
    expect((await res.json()).Images).toEqual({ concept_PNGName: 'alice' });
    expect((await ai('PrimaryMobs/records/LogicSeries:74x,Num:182')).status).toBe(404);
  });
  it('aihints: 完全一致・部分一致で 1 件に決まる', async () => {
    const full = await ai('PrimaryMobs/aihints/LogicSeries:74x,Num:181');
    expect(full.status).toBe(200);
    expect((await full.json()).idx_value).toBe('LogicSeries:74x,Num:181');
    const partial = await ai('PrimaryMobs/aihints/LogicSeries:74x,Num:181?form=normal');
    expect(partial.status).toBe(200);
  });
  it('aihints: 複数一致は 409、許可されていない・一致しない行は 404', async () => {
    expect((await ai('PrimaryMobs/aihints/Num:181')).status).toBe(409);
    expect((await ai('PrimaryMobs/aihints/LogicSeries:74x,Num:182')).status).toBe(404);
    expect((await ai('PrimaryMobs/aihints/LogicSeries:74y,Num:181')).status).toBe(404);
    expect((await ai('PrimaryMobs/aihints/LogicSeries:74z')).status).toBe(404);
  });
  it('aihints: フラット型の DB は完全一致だけで引き、部分一致はしない', async () => {
    expect((await ai('Primary/aihints/1')).status).toBe(200);
    expect((await ai('Primary/aihints/Num:1')).status).toBe(404);
  });
});
