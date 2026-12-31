/**
 * [cloudflare-composite-index.test.js] - ネスト型 $IndexDef の D1 複合インデックス
 *
 * @description
 *   migrate（`resolveIdxSpec()` / `buildIdxValue()`）が組む `idx_key` / `idx_value` と、
 *   Worker の単件取得（`/records/<複合トークン>` と `?idxKey=<root>.<子>`）が一致すること、
 *   実データのネスト型 DB で `idx_value` が重複しないことを確かめる。D1 はメモリ上の偽物で置き換える。
 */
import { describe, it, expect } from 'vitest';
import { join } from 'node:path';
import { existsSync } from 'node:fs';
import worker, { parseCompositeIdxToken, resolveDbIndexOverride } from '../pkg/cloudflare/worker.js';
import {
  resolveIdxSpec,
  buildIdxValue,
  readJson,
  readWorkBaseFile,
  resolveWorkDirForMigrate,
  resolveDbBasePath,
  stripDbPrefix,
  capitalize,
  CONVENTIONAL_FILES,
} from '../pkg/cloudflare/scripts/migrate-common.mjs';

const logicDef = {
  hashTag: 'Logic',
  $type: [
    { hashTag: 'LogicSeries', $type: '#IndexListKey|#Null' },
    { hashTag: 'Num', $type: '#Number|#String|#Null' },
    { hashTag: 'Num_Badge', $type: '#String', $slot: '#Index' },
  ],
};

describe('resolveIdxSpec / buildIdxValue', () => {
  it('ネスト型は idx_key をルート名にし、$slot の子を除いた子を並べる', () => {
    expect(resolveIdxSpec(logicDef)).toEqual({ idxKey: 'Logic', subKeys: ['LogicSeries', 'Num'] });
  });
  it('フラット型・未定義は従来どおり', () => {
    expect(resolveIdxSpec({ hashTag: 'Num', $type: '#Number' })).toEqual({ idxKey: 'Num', subKeys: null });
    expect(resolveIdxSpec(undefined)).toEqual({ idxKey: 'Num', subKeys: null });
    expect(buildIdxValue({ Num: 57 }, { idxKey: 'Num', subKeys: null })).toBe('57');
    expect(buildIdxValue({}, { idxKey: 'Num', subKeys: null })).toBe('');
  });
  it('複合トークンは宣言順・空の子を省く', () => {
    const spec = resolveIdxSpec(logicDef);
    expect(buildIdxValue({ Logic: { LogicSeries: '74x', Num: 181, Num_Badge: '74x181' } }, spec)).toBe('LogicSeries:74x,Num:181');
    expect(buildIdxValue({ Logic: { LogicSeries: '74x', Num: null } }, spec)).toBe('LogicSeries:74x');
  });
  it('値の区切り文字はパーセント表記にして止めない（Worker で戻せる）', () => {
    const v = buildIdxValue({ Logic: { LogicSeries: 'a,b:c%', Num: 1 } }, resolveIdxSpec(logicDef));
    expect(v).toBe('LogicSeries:a%2Cb%3Ac%25,Num:1');
    expect(parseCompositeIdxToken(v)).toEqual({ LogicSeries: 'a,b:c%', Num: '1' });
  });
  it('配列・{ value } の子はスカラーにし、識別に使えない子は省く', () => {
    const spec = resolveIdxSpec(logicDef);
    expect(buildIdxValue({ Logic: { LogicSeries: '74x', Num: [181] } }, spec)).toBe('LogicSeries:74x,Num:181');
    expect(buildIdxValue({ Logic: { LogicSeries: '74x', Num: [{ value: 181, about_JP: 'x' }] } }, spec)).toBe('LogicSeries:74x,Num:181');
    expect(buildIdxValue({ Logic: { LogicSeries: '74x', Num: [1, 2] } }, spec)).toBe('LogicSeries:74x');
    expect(buildIdxValue({ Logic: { LogicSeries: '74x', Num: { about_JP: 'x' } } }, spec)).toBe('LogicSeries:74x');
  });
});

describe('実データ: ネスト型 DB の idx_value は一意', () => {
  const DATA = join(process.cwd(), 'data');
  const cw = readJson(join(DATA, 'db_meta.json')).CreationWorks;
  const cases = [];
  for (const wk of Object.keys(cw)) {
    const wd = resolveWorkDirForMigrate(wk, cw);
    const meta = readWorkBaseFile(DATA, wd, 'db_meta.json') ?? {};
    const type = readWorkBaseFile(DATA, wd, 'db_type.json') ?? {};
    for (const [dk, di] of Object.entries(meta.Databases ?? {})) {
      if (di?.DB_Hidden) continue;
      const n = capitalize(stripDbPrefix(dk));
      const def = resolveDbIndexOverride(type, n) ?? type.$IndexDef;
      if (!Array.isArray(def?.$type)) continue;
      const base = resolveDbBasePath(DATA, wd, (di?.DB_Layer || 'DataBases').trim());
      const pfx = dk.startsWith('#Ref_') ? 'ref_' : 'db_';
      const file = [(di?.DB_File || '').trim(), CONVENTIONAL_FILES[n], `${pfx}${n}.json`, `db_${n}.json`]
        .filter(Boolean).map((f) => join(base, f)).find((p) => existsSync(p));
      if (file) cases.push([`${wk}/${n}`, readJson(file), resolveIdxSpec(def)]);
    }
  }
  it('対象の DB がある', () => expect(cases.length).toBeGreaterThan(5));
  it.each(cases)('%s', (_name, records, spec) => {
    const values = records.map((r) => buildIdxValue(r, spec));
    expect(values.every((v) => v.includes(':'))).toBe(true);
    expect(new Set(values).size).toBe(values.length);
  });
});

/**
 * 公開行をすべて許可した AI 画像許可表（`addon-ai-tag` の `/api/ai` は表が無いと 503、表に無い行は 404）。
 *
 * @description 本ファイルが確かめるのは D1 の索引の引き方で、AI 許可の判定ではない。許可表は
 *   フィクスチャ全行で一意な `Name` を旧形式（`subKeys` 無し）の `indexKey` にして、公開行を全部許可する。
 *   `develop` の `/api/v1` はこの表を読まないので、同じフィクスチャで両方のブランチが通る。
 * @param {object[]} rows - 偽の D1 の records 行
 * @returns {object} `policy/ai-image-policy.json` の中身
 */
function allowAllPolicy(rows) {
  const records = {};
  for (const r of rows) {
    const entry = (records[`${r.work_key}/${r.db_name}`] ??= { indexKey: 'Name', subKeys: null, allowed: [] });
    if (!r.is_private) entry.allowed.push(JSON.parse(r.data_json).Name);
  }
  return { version: 1, complete: true, paths: [], references: [], blockedValues: [], records, costumes: {} };
}

/** records テーブルだけを持つ偽の D1（SQL は Worker が投げる形だけを解釈する） */
function makeEnv(rows, extraR2 = {}) {
  const r2 = { 'policy/ai-image-policy.json': allowAllPolicy(rows), ...extraR2 };
  const run = (sql, args) => {
    if (sql.startsWith('SELECT is_hidden')) return [{ is_hidden: 0 }];
    if (!sql.includes('FROM records')) return [];
    const [work, db, ...rest] = args;
    let hit = rows.filter((r) => r.work_key === work && r.db_name === db && !r.is_private);
    if (sql.includes('idx_value = ?')) hit = hit.filter((r) => r.idx_key === rest[0] && r.idx_value === rest[1]);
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

const W = '#Works_UnauthedLogica';
const mob = (series, num) => ({
  work_key: W, db_name: 'PrimaryMobs', idx_key: 'Logic', idx_value: `LogicSeries:${series},Num:${num}`, is_private: 0,
  data_json: JSON.stringify({ Logic: { LogicSeries: series, Num: num }, Name: `${series}-${num}` }),
});
const env = makeEnv([
  mob('74x', '181'), mob('74x', '182'), mob('74y', '181'),
  // 子の一部が空のレコード（idx_value に Num が無い）と、同じ分類で Num を持つレコード
  { ...mob('74z', '5'), idx_value: 'LogicSeries:74z', data_json: JSON.stringify({ Logic: { LogicSeries: '74z' }, Name: '74z-none' }) },
  mob('74z', '5'),
  // 子の値に `:` を含むもの（トークンではパーセント表記）
  { ...mob('74q', 'x:y'), idx_value: 'LogicSeries:74q,Num:x%3Ay' },
  // フラット型の文字列インデックスで値に `:` を含むもの
  { work_key: W, db_name: 'PrimaryMobs', idx_key: 'Unit', idx_value: 'a:b:c', is_private: 0, data_json: JSON.stringify({ Unit: 'a:b:c', Name: 'flat' }) },
]);
/**
 * この worker が受け付ける API プレフィックス（`develop` は `/api/v1`、`addon-ai-tag` は `/api/ai` だけを
 * ルーティングする）。ハードコードすると一方向マージのたびに片方のブランチで落ちるため、実際に叩いて決める。
 */
const API = await (async () => {
  for (const prefix of ['/api/v1', '/api/ai']) {
    const res = await worker.fetch(new Request(`https://example.invalid${prefix}/works`), makeEnv([]), {});
    if (res.status !== 404) return prefix;
  }
  throw new Error('worker が既知の API プレフィックス（/api/v1 · /api/ai）を受け付けません');
})();
const get = (path) => worker.fetch(new Request(`https://example.invalid${API}/UnauthedLogica/PrimaryMobs/records/${path}`), env, {});

describe('Worker: 複合インデックスで単件取得', () => {
  it('parseCompositeIdxToken', () => {
    expect(parseCompositeIdxToken('LogicSeries:74x,Num:181')).toEqual({ LogicSeries: '74x', Num: '181' });
    expect(parseCompositeIdxToken('74x')).toBeNull();
    expect(parseCompositeIdxToken('a:b:c')).toBeNull();
    expect(parseCompositeIdxToken('Bad-Key:1')).toBeNull();
    expect(parseCompositeIdxToken('LogicSeries:74x,Num:181,Num:182')).toBeNull();
  });
  it('分類と番号で 1 件に決まる', async () => {
    const res = await get('LogicSeries:74x,Num:182');
    expect(res.status).toBe(200);
    expect((await res.json()).Name).toBe('74x-182');
  });
  it('子 1 つで一意なら引ける・複数一致は 409・不一致は 404', async () => {
    expect((await (await get('LogicSeries:74y')).json()).Name).toBe('74y-181');
    expect((await get('LogicSeries:74x')).status).toBe(409);
    expect((await get('Num:181')).status).toBe(409);
    expect((await get('LogicSeries:99z')).status).toBe(404);
  });
  it('?idxKey=<root>.<子> は部分一致で引き直す', async () => {
    expect((await get('182?idxKey=Logic.Num')).status).toBe(200);
    expect((await get('181?idxKey=Logic.Num')).status).toBe(409);
    expect((await get('181?idxKey=Other.Num')).status).toBe(404);
  });
  it('形式の崩れたトークン・同じ子の重複指定は 400', async () => {
    expect((await get('LogicSeries:74x,:1')).status).toBe(400);
    expect((await get('LogicSeries:74x,Num:181,Num:182')).status).toBe(400);
  });
  it('`__proto__` を子キーにしても条件が消えず、重複指定は 400', async () => {
    expect(Object.keys(parseCompositeIdxToken('__proto__:a'))).toEqual(['__proto__']);
    expect((await get('LogicSeries:74y,__proto__:a,__proto__:b')).status).toBe(400);
    expect((await get('LogicSeries:74y,__proto__:a')).status).toBe(404);
  });
  it('子の一部が空のレコードが完全一致しても、候補が複数なら 409', async () => {
    expect((await get('LogicSeries:74z?idxKey=Logic')).status).toBe(409);
    expect((await (await get('LogicSeries:74z,Num:5')).json()).Name).toBe('74z-5');
  });
  it('?idxKey=<root>.<子> の値は `:` を含んでも子の値として扱う', async () => {
    const res = await get('x%3Ay?idxKey=Logic.Num');
    expect(res.status).toBe(200);
    expect((await res.json()).Name).toBe('74q-x:y');
    expect((await get('LogicSeries:74x?idxKey=Logic.Num')).status).toBe(404);
  });
  it('フラット型の値が `:` を含んでも完全一致で引ける', async () => {
    const res = await get('a%3Ab%3Ac?idxKey=Unit');
    expect(res.status).toBe(200);
    expect((await res.json()).Name).toBe('flat');
  });
});

describe('Worker: db_type.json の $IndexDef で索引の形を決める', () => {
  const T = 'data/Works_UnauthedLogica/DataBases/db_type.json';
  const flat = (v) => ({
    work_key: W, db_name: 'Flat', idx_key: 'Unit', idx_value: v, is_private: 0,
    data_json: JSON.stringify({ Unit: v, Name: `flat-${v}` }),
  });
  const legacy = (rec, isPrivate = 0) => ({
    work_key: W, db_name: 'Legacy', idx_key: 'Logic.LogicSeries', idx_value: rec.Logic.LogicSeries, is_private: isPrivate,
    data_json: JSON.stringify(rec),
  });
  const typed = makeEnv(
    [
      mob('74x', '181'), mob('74y', '181'),
      flat('a:b'), flat('a:b,c:d'),
      // 旧形式（子 1 つの idx_key）で入れ替わった D1。非公開の行は is_private = 1
      legacy({ Logic: { LogicSeries: '74x', Num: 1 }, Name: 'L1' }),
      legacy({ Logic: { LogicSeries: '74x', Num: [2] }, Name: 'L2' }),
      legacy({ Logic: { LogicSeries: '74x', Num: 3 }, Name: 'L3' }, 1),
    ],
    {
      [T]: { $IndexDef: { hashTag: 'Num', $type: '#Number' }, '$IndexDef_Primary*': logicDef, $IndexDef_Legacy: logicDef, $IndexDef_Flat: { hashTag: 'Unit', $type: '#String' } },
    },
  );
  const tget = (db, path) => worker.fetch(new Request(`https://example.invalid${API}/UnauthedLogica/${db}/records/${path}`), typed, {});

  it('フラット型は `:` を含む値も完全一致だけで引く（部分一致・409 にしない）', async () => {
    const res = await tget('Flat', 'a%3Ab?idxKey=Unit');
    expect(res.status).toBe(200);
    expect((await res.json()).Name).toBe('flat-a:b');
    expect((await tget('Flat', 'c%3Ad?idxKey=Unit')).status).toBe(404);
  });
  it('ネスト型でルート以外の idxKey を明示したら主インデックスで当てない', async () => {
    expect((await tget('PrimaryMobs', 'LogicSeries:74y?idxKey=Other')).status).toBe(404);
    expect((await tget('PrimaryMobs', 'LogicSeries:74y?idxKey=Logic')).status).toBe(200);
    expect((await tget('PrimaryMobs', 'LogicSeries:74y')).status).toBe(200);
  });
  it('D1 に複合行が無い（旧形式）ときは D1 の公開行の本体から引く（非公開の行は返さない）', async () => {
    const res = await tget('Legacy', 'LogicSeries:74x,Num:2');
    expect(res.status).toBe(200);
    expect((await res.json()).Name).toBe('L2');
    expect((await tget('Legacy', 'LogicSeries:74x')).status).toBe(409);
    expect((await tget('Legacy', 'LogicSeries:74x,Num:3')).status).toBe(404);
    expect((await (await tget('Legacy', '1?idxKey=Logic.Num')).json()).Name).toBe('L1');
  });
});
