/** AI API の画像許諾境界と、同期途中の fail-closed をR2/D1モックで検証する。 */
import { afterAll, describe, expect, it, vi } from 'vitest';
import { mkdirSync, mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import worker from '../pkg/cloudflare/worker.js';
import { filterAIResponse, AI_IMAGE_POLICY_KEY } from '../pkg/cloudflare/ai-image-policy.js';
import { buildAIImagePolicy, aiPolicySourceHash, markAIImagePolicySync, finalizeAIImagePolicy } from '../pkg/cloudflare/scripts/build-ai-image-policy.mjs';

const cache = fileURLToPath(new URL('../.cache/', import.meta.url));
mkdirSync(cache, { recursive: true });
const root = mkdtempSync(join(cache, 'ai-policy-test-'));
const json = (file, value) => {
  const path = join(root, file);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(value));
};
const image = (work, folder, value) => {
  const path = `data/Works_${work}/Images/DB_Primary/${folder}/${value}.png`;
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), 'fixture');
  return path;
};
const ok = image('Alpha', 'concept', 'ok');
const shared = image('Alpha', 'arts', 'shared');
const blockedFile = image('Alpha', 'arts', 'blocked-file');
const blockedField = image('Alpha', 'cardDesign', 'card');
image('Alpha', 'unknown', 'mystery');
const hintOnly = image('Alpha', 'arts', 'hint-only');
const globalMeta = { CreationWorks: { '#Works_Alpha': {}, '#Works_Beta': {} }, General: { $VarsDef: { $EnumDef_Progress: {
  '#Progress_Released': { Progress: 'released', AI_Unready: false },
  '#Progress_Creating': { Progress: 'nowCreating', AI_Unready: true },
  '#Progress_Accepted': { Progress: 'accepted', isForSecondary: true },
} } } };
const meta = { Databases: { '#DB_Primary': { AI_Optout: false } } };
const definition = { $IndexDef: { hashTag: 'Num' }, $DefType: [{ hashTag: 'Images', $type: [
  { hashTag: 'concept_PNGName', $type: '#PNGFileName' },
  { hashTag: 'arts_PNGPath', $type: '#PNGFilePath[]' },
  { hashTag: 'cardDesign_PNGName', $type: '#PNGFileName', AI_Optout: false },
] }] };
const hints = {
  common: { tags: ['keep'], identity_tags: ['ordinary clothing', 'red uniform (idol outfit)'], reference_images: { main: ok, extra: [shared, blockedFile, blockedField, hintOnly] } },
  forms: { normal: { prompt_export: 'ordinary traits, red uniform (idol outfit)' } },
};
const record = { Num: 1, Images: { concept_PNGName: 'ok', arts_PNGPath: ['shared', 'blocked-file', 'hint-only'], cardDesign_PNGName: 'card', unknown_PNGName: 'mystery' }, Images_AIOptout: { arts_PNGPath: ['blocked-file'] }, AIHints: hints,
  AppearanceDetail: [{ Costume: 'usual', Attrs: [{ value_JP: '通常服' }] }, { Costume: 'idol', Attrs: [{ value_EN: 'red uniform (idol outfit)' }] }],
};
json('data/db_meta.json', globalMeta);
json('data/db_type.json', { $DefType: [{ hashTag: 'Images', $type: [{ hashTag: 'cardDesign_PNGName', AI_Optout: true }] }] });
json('data/Works_Alpha/DataBases/db_meta.json', meta);
json('data/Works_Alpha/DataBases/db_type.json', definition);
json('data/Works_Alpha/Dictionaries/dict_Costume.json', [{ Costume: 'usual' }, { Costume: 'idol', Costume_JP: 'アイドル衣装', Costume_EN: 'Idol Costume', AI_Optout: true }]);
json('data/Works_Alpha/DataBases/db_Primary.json', [record, { Num: 2, isPrivate: true, AIHints: { reference_images: { main: hintOnly } } }]);
json('data/Works_Beta/DataBases/db_meta.json', { Databases: { '#DB_Primary': { AI_Optout: true } } });
json('data/Works_Beta/DataBases/db_type.json', definition);
json('data/Works_Beta/DataBases/db_Primary.json', [{ Num: 3, AI_Optout: false, Images: { arts_PNGPath: [{ _DBCrossLinkPath: { _Work: 'Alpha', _DB: 'Primary', _Field: 'arts_PNGPath', _IsoPath: 'shared' } }] } }]);
const policy = buildAIImagePolicy(root);
afterAll(() => rmSync(root, { recursive: true, force: true }));

function env(currentPolicy = policy, row = record) {
  return {
    DB: { prepare: (sql) => ({ bind: () => ({
      first: async () => sql.includes('FROM records') ? { data_json: JSON.stringify(row) }
        : sql.includes('FROM aihints') ? { idx_value: '1', forms: '', data_json: JSON.stringify(hints) } : { is_hidden: 0 },
      all: async () => ({ results: sql.includes('FROM aihints') ? [{ idx_value: '1', forms: '', data_json: JSON.stringify(hints) }]
        : [{ db_name: 'Primary', data_json: JSON.stringify(row) }] }),
    }) }) },
    BUCKET: { get: vi.fn(async (key) => {
      const value = key === AI_IMAGE_POLICY_KEY ? currentPolicy : key === 'data/db_meta.json' ? globalMeta : meta;
      return value ? { json: async () => value } : null;
    }) },
  };
}

describe('AI API image policy', () => {
  it('フィールド・ファイル・上位DB・連名画像・非公開の参照をすべて拒否する', () => {
    expect(policy.paths).toEqual([ok]);
    const filtered = filterAIResponse(record, policy, { workKey: '#Works_Alpha', dbName: 'Primary' });
    expect(filtered.Images).toEqual({ concept_PNGName: 'ok', arts_PNGPath: [] });
    expect(filtered.Images_AIOptout).toBeUndefined();
    expect(filtered.AIHints.common.reference_images).toEqual({ main: ok, extra: [] });
    expect(filtered.AIHints.common.tags).toEqual(['keep']);
    expect(filtered.AppearanceDetail).toHaveLength(1);
    expect(filtered.AppearanceDetail[0].Costume).toBe('usual');
    expect(filtered.AIHints.common.identity_tags).toEqual(['ordinary clothing']);
    expect(filtered.AIHints.forms.normal.prompt_export).toBeNull();
    expect(record.Images.arts_PNGPath).toHaveLength(3);
  });

  it.each([null, { ...policy, version: 0 }, { ...policy, complete: false }])('不明/古い/更新途中の表では画像だけを除く', (unknown) => {
    const filtered = filterAIResponse(record, unknown, { workKey: '#Works_Alpha', dbName: 'Primary' });
    expect(filtered.Images).toEqual({});
    expect(filtered.AIHints.common.reference_images).toEqual({ extra: [] });
    expect(filtered.AIHints.common.tags).toEqual(['keep']);
  });

  it('メタ内の除外宣言・画像型の例・除外画像の生値も返さない', () => {
    const example = { Images_AIOptout: record.Images_AIOptout, example: 'blocked-file', $DefType: [{ hashTag: 'Images', example: record.Images }] };
    const filtered = filterAIResponse(example, policy, { metadata: true });
    expect(JSON.stringify(filtered)).not.toContain('blocked-file');
    expect(JSON.stringify(filtered)).not.toContain('cardDesign_PNGName');
    expect(filtered.$DefType[0].hashTag).toBe('Images');
  });

  it.each(['records', 'records/1', 'search?q=ok', 'aihints', 'aihints/1', 'aihints/1?form=normal'])('%s で同じ許可表を通す', async (route) => {
    const bindings = env();
    const response = await worker.fetch(new Request(`https://example.invalid/api/ai/Alpha/Primary/${route}`), bindings, {});
    expect(response.status).toBe(200);
    const body = JSON.stringify(await response.json());
    expect(body).not.toContain('blocked-file');
    expect(body).not.toContain('cardDesign_PNGName');
    expect(body).not.toContain(shared);
    expect(body).not.toContain('idol outfit');
    expect(body).toContain('keep');
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(bindings.BUCKET.get.mock.calls.filter(([key]) => key === AI_IMAGE_POLICY_KEY)).toHaveLength(1);
  });

  it('R2許可表欠損では本文を含むAI APIを503で閉じる', async () => {
    const response = await worker.fetch(new Request('https://example.invalid/api/ai/Alpha/search?q=ok'), env(null), {});
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: 'AI policy unavailable', status: 503 });
  });

  it('公開のAI除外レコードはAI一覧/検索から除き、AI単件取得を404にする', async () => {
    const excluded = { ...record, AI_Optout: true };
    for (const route of ['Primary/records', 'Primary/search?q=ok', 'search?q=ok']) {
      const response = await worker.fetch(new Request(`https://example.invalid/api/ai/Alpha/${route}`), env(policy, excluded), {});
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual([]);
    }
    const response = await worker.fetch(new Request('https://example.invalid/api/ai/Alpha/Primary/records/1'), env(policy, excluded), {});
    expect(response.status).toBe(404);
  });

  it('壊れたファイル除外指定をmigrationで拒否する', () => {
    json('data/Works_Alpha/DataBases/db_Unregistered.json', [{ Images: { concept_PNGName: 'ok' }, Images_AIOptout: { concept_PNGName: ['typo'] } }]);
    expect(() => buildAIImagePolicy(root)).toThrow('元画像にありません');
    rmSync(join(root, 'data/Works_Alpha/DataBases/db_Unregistered.json'));
  });

  it('旧相対参照のdenyを同じ物理画像へ合流する', () => {
    const initial = [record, { Num: 2, isPrivate: true, AIHints: { reference_images: { main: hintOnly } } }];
    json('data/Works_Alpha/DataBases/db_Primary.json', [...initial, { Num: 4, Images: { cardDesign_PNGName: '../../DB_Primary/concept/ok' } }]);
    expect(buildAIImagePolicy(root).paths).not.toContain(ok);
    json('data/Works_Alpha/DataBases/db_Primary.json', initial);
    json('data/Works_Beta/DataBases/db_Primary.json', [{ Num: 3, Images: { arts_PNGPath: [{ _DBCrossLinkPath: { _Work: 'Alpha', _DB: 'Primary', _Field: 'arts_PNGPath', _IsoPath: '../../DB_Primary/concept/ok' } }] } }]);
    expect(buildAIImagePolicy(root).paths).not.toContain(ok);
    json('data/Works_Beta/DataBases/db_Primary.json', [{ Num: 3, AI_Optout: false, Images: { arts_PNGPath: [{ _DBCrossLinkPath: { _Work: 'Alpha', _DB: 'Primary', _Field: 'arts_PNGPath', _IsoPath: 'shared' } }] } }]);
  });

  it('_IsoPath 配列と _Work だけの DB 指定でも、拒否側の参照から共有画像を外す', () => {
    const initial = [record, { Num: 2, isPrivate: true, AIHints: { reference_images: { main: hintOnly } } }];
    const beta = [{ Num: 3, AI_Optout: false, Images: { arts_PNGPath: [{ _DBCrossLinkPath: { _Work: 'Alpha', _DB: 'Primary', _Field: 'arts_PNGPath', _IsoPath: 'shared' } }] } }];
    try {
      // 拒否 DB の参照が、配列の 2 要素目で許可済みの画像を指す
      json('data/Works_Beta/DataBases/db_Primary.json', [{ Num: 3, Images: { arts_PNGPath: [{ _DBCrossLinkPath: { _Work: 'Alpha', _DB: 'Primary', _Field: 'concept_PNGName', _IsoPath: ['shared', 'ok'] } }] } }]);
      expect(buildAIImagePolicy(root).paths).not.toContain(ok);
      json('data/Works_Beta/DataBases/db_Primary.json', beta);
      // 同じ作品の非公開レコードが `_Work` だけで DB を指す
      json('data/Works_Alpha/DataBases/db_Primary.json', [...initial, { Num: 5, isPrivate: true, Images: { arts_PNGPath: [{ _DBCrossLinkPath: { _Work: 'Primary', _Field: 'concept_PNGName', _IsoPath: 'ok' } }] } }]);
      expect(buildAIImagePolicy(root).paths).not.toContain(ok);
    } finally {
      json('data/Works_Beta/DataBases/db_Primary.json', beta);
      json('data/Works_Alpha/DataBases/db_Primary.json', initial);
    }
    expect(buildAIImagePolicy(root).paths).toContain(ok);
  });

  it('複数パスの cross-link 参照は、全パスが許可されたときだけ API に通す', () => {
    const initial = [record, { Num: 2, isPrivate: true, AIHints: { reference_images: { main: hintOnly } } }];
    const single = { _DBCrossLinkPath: { _Work: 'Primary', _Field: 'concept_PNGName', _IsoPath: ['ok'] } };
    const mixed = { _DBCrossLinkPath: { _Work: 'Primary', _Field: 'concept_PNGName', _IsoPath: ['ok', 'blocked-file'] } };
    const references = new Map();
    let built;
    try {
      json('data/Works_Alpha/DataBases/db_Primary.json', [...initial, { Num: 6, Images: { arts_PNGPath: [single, mixed] } }]);
      built = buildAIImagePolicy(root, { permittedReferencePaths: references });
    } finally {
      json('data/Works_Alpha/DataBases/db_Primary.json', initial);
    }
    const keyOf = (raw) => JSON.stringify(['#Works_Alpha', 'Primary', 'arts_PNGPath', raw]);
    expect(built.references).toContain(keyOf(single));
    expect(built.references).not.toContain(keyOf(mixed));
    expect(references.get(keyOf(single))).toBe(ok);
  });

  it.each(['Images_AIGeneration', 'Images_WIP'])('%s の非推奨素材は配信し、公式参照から外す', (mark) => {
    const initial = [record, { Num: 2, isPrivate: true, AIHints: { reference_images: { main: hintOnly } } }];
    const marked = { ...record, [mark]: { concept_PNGName: ['ok'] } };
    let built;
    try {
      json('data/Works_Alpha/DataBases/db_Primary.json', [marked, initial[1]]);
      built = buildAIImagePolicy(root);
    } finally {
      json('data/Works_Alpha/DataBases/db_Primary.json', initial);
    }
    expect(built.discouragedPaths).toEqual([ok]);
    expect(built.paths).toEqual([ok]);
    const filtered = filterAIResponse(marked, built, { workKey: '#Works_Alpha', dbName: 'Primary' });
    expect(filtered.Images.concept_PNGName).toBe('ok');
    expect(filtered[mark]).toEqual({ concept_PNGName: ['ok'] });
    expect(filtered.AIHints.common.reference_images).toEqual({ extra: [] });
    // 印の無い元の表では従来どおり参照に残る
    expect(policy.generatedPaths).toEqual([]);
    expect(filterAIResponse(record, policy, { workKey: '#Works_Alpha', dbName: 'Primary' }).AIHints.common.reference_images.main).toBe(ok);
  });

  it('AI_Optout が null の画像と VRM を配信し、画像の公式参照と除外指定の VRM を外す', () => {
    const vrmEntry = { hashTag: 'draft_VRMPath', $type: '#VRMFilePath[]', AI_Optout: null };
    const advisoryDefinition = structuredClone(definition);
    advisoryDefinition.$DefType[0].$type[0].AI_Optout = null;
    advisoryDefinition.$DefType.push({ hashTag: 'VRMs', $type: [
      vrmEntry, { ...vrmEntry, hashTag: 'private_VRMPath', AI_Optout: true },
    ] });
    const marked = { ...record, VRMs: { draft_VRMPath: ['1/vrm'], private_VRMPath: ['1/vrm'] },
      VRMs_WIP: { draft_VRMPath: ['1/vrm'], private_VRMPath: ['1/vrm'] } };
    for (const folder of ['draft', 'private']) {
      const file = join(root, 'data/Works_Alpha/VRMs/DB_Primary', folder, '1/vrm.vrm');
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, 'fixture');
    }
    let built;
    const typeFile = 'data/Works_Alpha/DataBases/db_type.json';
    const recordsFile = 'data/Works_Alpha/DataBases/db_Primary.json';
    const initial = JSON.parse(readFileSync(join(root, recordsFile), 'utf8'));
    try {
      json(typeFile, advisoryDefinition);
      json(recordsFile, [marked, initial[1]]);
      built = buildAIImagePolicy(root);
    } finally {
      json(typeFile, definition);
      json(recordsFile, initial);
    }
    const filtered = filterAIResponse(marked, built, { workKey: '#Works_Alpha', dbName: 'Primary' });
    expect(filtered.Images.concept_PNGName).toBe('ok');
    expect(filtered.AIHints.common.reference_images).toEqual({ extra: [] });
    expect(filtered.VRMs).toEqual({ draft_VRMPath: ['1/vrm'], private_VRMPath: [] });
    expect(filtered.VRMs_WIP).toEqual({ draft_VRMPath: ['1/vrm'] });
  });

  it('AI 生成物の印は、返す Images に残った値だけを残して渡す', () => {
    const marked = { ...record, Images_AIGeneration: { concept_PNGName: ['ok'], arts_PNGPath: ['hint-only', 'shared', 'blocked-file'], cardDesign_PNGName: ['card'] } };
    const filtered = filterAIResponse(marked, policy, { workKey: '#Works_Alpha', dbName: 'Primary' });
    // 許可された画像の印は残り、除外された画像（共有画像・非公開レコードの参照・個別除外・フィールド除外）の印は値ごと消える
    expect(filtered.Images.arts_PNGPath).toEqual([]);
    expect(filtered.Images_AIGeneration).toEqual({ concept_PNGName: ['ok'] });
    expect(filterAIResponse({ ...record, Images_AIGeneration: null }, policy, { workKey: '#Works_Alpha', dbName: 'Primary' }).Images_AIGeneration).toBeNull();
    // 壊れた表では画像と一緒に印も残さない
    expect(filterAIResponse(marked, null, { workKey: '#Works_Alpha', dbName: 'Primary' }).Images_AIGeneration).toEqual({});
  });

  it('AI 生成物の表が無い旧形式は受け付け、壊れた表は不明な表として画像を除く', () => {
    const { generatedPaths: _omit, ...legacy } = policy;
    expect(filterAIResponse(record, legacy, { workKey: '#Works_Alpha', dbName: 'Primary' }).Images.concept_PNGName).toBe('ok');
    for (const broken of [{ ...policy, generatedPaths: ['../x.png'] }, { ...policy, generatedPaths: 'x' }]) {
      const filtered = filterAIResponse(record, broken, { workKey: '#Works_Alpha', dbName: 'Primary' });
      expect(filtered.Images).toEqual({});
      expect(filtered.AIHints.common.reference_images).toEqual({ extra: [] });
    }
  });

  it('dictFileで宣言したサブフォルダの衣装辞書も読む', () => {
    json('data/Works_Alpha/Dictionaries/db_meta.json', { Dictionaries: { '#Dict_Outfits': { keyField: 'Costume', dictFile: 'Costume/dict_Outfits.json' } } });
    json('data/Works_Alpha/Dictionaries/Costume/dict_Outfits.json', [{ Costume: 'private', AI_Optout: true }]);
    expect(buildAIImagePolicy(root).costumes['#Works_Alpha']).toEqual([{ Costume: 'private', AI_Optout: true }]);
    rmSync(join(root, 'data/Works_Alpha/Dictionaries/db_meta.json'));
    rmSync(join(root, 'data/Works_Alpha/Dictionaries/Costume/dict_Outfits.json'));
  });

  it('private/scratchの同名DBを許可表と指紋へ混ぜない', () => {
    const before = aiPolicySourceHash(root);
    json('data/Works_Alpha/.private/db_Primary.json', [{ Num: 1, AI_Optout: true, Images: { concept_PNGName: 'ok' } }]);
    expect(aiPolicySourceHash(root)).toBe(before);
    expect(buildAIImagePolicy(root).paths).toContain(ok);
  });

  it('DB_Fileで別名ファイルを宣言したDBも共有画像denyへ含める', () => {
    json('data/Works_Alpha/DataBases/db_meta.json', { Databases: { '#DB_Primary': { AI_Optout: false, DB_File: 'custom.json' } } });
    json('data/Works_Alpha/DataBases/custom.json', [record, { Num: 4, Images: { cardDesign_PNGName: '../../DB_Primary/concept/ok' } }]);
    expect(buildAIImagePolicy(root).paths).not.toContain(ok);
    json('data/Works_Alpha/DataBases/db_meta.json', meta);
    rmSync(join(root, 'data/Works_Alpha/DataBases/custom.json'));
  });

  it('明示許可の資料カタログとlayer typedefだけを許可し、画像ルートのoverrideを守る', () => {
    const declared = 'data/Works_Alpha/Images/Ref_Basics/concept-figure/body.png';
    const unknown = 'data/Works_Alpha/Images/Ref_Unregistered/concept-figure/unknown.png';
    for (const path of [declared, unknown, 'data/SharedImages/Ref_Basics/concept-figure/body.png']) {
      mkdirSync(dirname(join(root, path)), { recursive: true });
      writeFileSync(join(root, path), 'fixture');
    }
    json('data/Works_Alpha/References/db_meta.json', { Databases: { '#Ref_Basics': { AI_Optout: false, DB_Layer: 'References' } } });
    json('data/Works_Alpha/References/db_type.json', { $IndexDef: { hashTag: 'Ref' }, $DefType: [{ hashTag: 'Images', $type: [{ hashTag: 'concept-figure_PNGName', $type: '#PNGFileName[]' }] }] });
    json('data/Works_Alpha/References/ref_Basics.json', [{ Ref: 'body', Images: { 'concept-figure_PNGName': ['body'] } }]);
    json('data/Works_Alpha/References/ref_Unregistered.json', [{ Ref: 'unknown', Images: { 'concept-figure_PNGName': ['unknown'] } }]);
    const explicit = buildAIImagePolicy(root);
    expect(explicit.paths).toContain(declared);
    expect(explicit.paths).not.toContain(unknown);
    expect(explicit.records['#Works_Alpha/Basics'].allowed).toEqual(['body']);
    expect(explicit.records['#Works_Alpha/Unregistered'].allowed).toEqual([]);
    json('data/db_meta.json', { ...globalMeta, CreationWorks: { ...globalMeta.CreationWorks, '#Works_Alpha': { Works_ImagesDir: 'SharedImages' } } });
    const overridden = buildAIImagePolicy(root);
    expect(overridden.paths).toContain('data/SharedImages/Ref_Basics/concept-figure/body.png');
    expect(overridden.paths).not.toContain(declared);
    json('data/db_meta.json', globalMeta);
    for (const file of ['db_meta.json', 'db_type.json', 'ref_Basics.json', 'ref_Unregistered.json']) {
      rmSync(join(root, 'data/Works_Alpha/References', file));
    }
  });

  it.each(['false', 0])('DBの不正なAI_Optout宣言を許可しない: %j', (value) => {
    json('data/Works_Alpha/DataBases/db_meta.json', { Databases: { '#DB_Primary': { AI_Optout: value } } });
    const invalid = buildAIImagePolicy(root);
    expect(invalid.records['#Works_Alpha/Primary'].allowed).toEqual([]);
    expect(invalid.paths).not.toContain(ok);
    json('data/Works_Alpha/DataBases/db_meta.json', meta);
  });

  it.each([
    ['作品', () => json('data/db_meta.json', { ...globalMeta, CreationWorks: { ...globalMeta.CreationWorks, '#Works_Alpha': { AI_Optout: null } } })],
    ['DB', () => json('data/Works_Alpha/DataBases/db_meta.json', { Databases: { '#DB_Primary': { AI_Optout: null } } })],
    ['カテゴリ', () => json('data/Works_Alpha/DataBases/db_meta.json', { Databases: { '#DB_Primary': { AI_Optout: false, _Secondaries: [{ AI_Optout: null, _Commons: {} }] } } })],
  ])('%sの AI_Optout: null は非推奨として許可し、画像を公式参照から外す', (_, declare) => {
    try {
      declare();
      const advisory = buildAIImagePolicy(root);
      expect(advisory.records['#Works_Alpha/Primary'].allowed).toEqual(['1']);
      expect(advisory.paths).toContain(ok);
      expect(advisory.discouragedPaths).toContain(ok);
      const filtered = filterAIResponse(record, advisory, { workKey: '#Works_Alpha', dbName: 'Primary' });
      expect(filtered.Images.concept_PNGName).toBe('ok');
      expect(filtered.AIHints.common.reference_images.main).toBeUndefined();
    } finally {
      json('data/db_meta.json', globalMeta);
      json('data/Works_Alpha/DataBases/db_meta.json', meta);
    }
  });

  // CreationsAI の Progress ゲートと同じ基準。Progress の無いレコード（既定の fixture）は許可のまま
  it.each(['nowCreating', 'accepted'])('Progress: %s のレコードと自分の画像を AI 許可表から外す', (progress) => {
    const initial = [record, { Num: 2, isPrivate: true, AIHints: { reference_images: { main: hintOnly } } }];
    try {
      json('data/Works_Alpha/DataBases/db_Primary.json', [{ ...record, Progress: progress }, initial[1]]);
      const unready = buildAIImagePolicy(root);
      expect(unready.records['#Works_Alpha/Primary'].allowed).toEqual([]);
      expect(unready.paths).not.toContain(ok);
      json('data/Works_Alpha/DataBases/db_Primary.json', [{ ...record, Progress: 'released' }, initial[1]]);
      expect(buildAIImagePolicy(root).records['#Works_Alpha/Primary'].allowed).toEqual(['1']);
    } finally {
      json('data/Works_Alpha/DataBases/db_Primary.json', initial);
    }
  });

  it('進捗辞書の欠落時は許可表の作成を止め、分割後も元の許可判定を保つ', () => {
    const db = 'data/Works_Alpha/DataBases/db_Primary.json';
    const initial = JSON.parse(readFileSync(join(root, db), 'utf8'));
    const varsDefFile = 'enum_Progress.json';
    try {
      json(db, [{ ...record, Progress: 'nowCreating' }, { Num: 2, Progress: 'released' }]);
      json('data/db_meta.json', { ...globalMeta, General: { $VarsDef: { $EnumDef_Progress: { varsDefFile } } } });
      expect(() => buildAIImagePolicy(root)).toThrow(varsDefFile);
      json('data/VarsDef/' + varsDefFile, globalMeta.General.$VarsDef.$EnumDef_Progress);
      const split = buildAIImagePolicy(root);
      expect(split.records['#Works_Alpha/Primary'].allowed).toEqual(['2']);
      expect(split.paths).not.toContain(ok);
    } finally {
      json(db, initial);
      json('data/db_meta.json', globalMeta);
      rmSync(join(root, 'data/VarsDef', varsDefFile), { force: true });
    }
  });

  it('Progress の除外は参照先の画像へ伝えず、権利の拒否だけを伝える', () => {
    const betaMeta = { Databases: { '#DB_Primary': { AI_Optout: true } } };
    const beta = [{ Num: 3, AI_Optout: false, Images: { arts_PNGPath: [{ _DBCrossLinkPath: { _Work: 'Alpha', _DB: 'Primary', _Field: 'arts_PNGPath', _IsoPath: 'shared' } }] } }];
    try {
      json('data/Works_Beta/DataBases/db_meta.json', { Databases: { '#DB_Primary': { AI_Optout: false } } });
      json('data/Works_Beta/DataBases/db_Primary.json', [{ ...beta[0], Progress: 'nowCreating' }]);
      const built = buildAIImagePolicy(root);
      expect(built.records['#Works_Beta/Primary'].allowed).toEqual([]);
      expect(built.paths).toContain(shared);
    } finally {
      json('data/Works_Beta/DataBases/db_meta.json', betaMeta);
      json('data/Works_Beta/DataBases/db_Primary.json', beta);
    }
  });

  it('AI_Unready も isForSecondary: true も無い進捗段階があれば許可表を作らない', () => {
    try {
      json('data/db_meta.json', { ...globalMeta, General: { $VarsDef: { $EnumDef_Progress: { '#Progress_New': { Progress: 'new' } } } } });
      expect(() => buildAIImagePolicy(root)).toThrow('#Progress_New');
    } finally {
      json('data/db_meta.json', globalMeta);
    }
  });

  it('同じデータ・同じ投入先のfull/AIHints同期の成功後だけ公開する', () => {
    markAIImagePolicySync(root, 'hints');
    markAIImagePolicySync(root, 'hints', true);
    expect(() => finalizeAIImagePolicy(root)).toThrow('full同期');
    markAIImagePolicySync(root, 'full');
    markAIImagePolicySync(root, 'full', true);
    expect(() => finalizeAIImagePolicy(root)).toThrow('AIHints同期');
    markAIImagePolicySync(root, 'hints', true);
    expect(finalizeAIImagePolicy(root).paths).toEqual([ok]);
    expect(() => finalizeAIImagePolicy(root, { bucket: 'other-bucket' })).toThrow('同一ソース');
    json('data/change.json', {});
    expect(() => finalizeAIImagePolicy(root)).toThrow('同一ソース');
  });

  it('同期の開始後にJSONが変わると成功マーカーを書かない', () => {
    markAIImagePolicySync(root, 'full');
    json('data/race.json', {});
    expect(() => markAIImagePolicySync(root, 'full', true)).toThrow('同期中にソース');
    expect(() => finalizeAIImagePolicy(root)).toThrow('同一ソース');
  });

  it('実データの61アイドル衣装・D-Vines対象4人・未着手と仮公開のレコードをAI出力から除外する', () => {
    const repoRoot = fileURLToPath(new URL('../', import.meta.url));
    const actual = buildAIImagePolicy(repoRoot);
    const primary = JSON.parse(readFileSync(join(repoRoot, 'data/Works_NumberTales/DataBases/db_Primary.json'), 'utf8'));
    const rokuichi = primary.find((value) => String(value.Num) === '61');
    expect(rokuichi.AIHints).toBeTruthy();
    const filtered = filterAIResponse(rokuichi, actual, { workKey: '#Works_NumberTales', dbName: 'Primary' });
    expect(filtered.AppearanceDetail.some((entry) => entry.Costume === 'idol')).toBe(false);
    const output = JSON.stringify(filtered);
    for (const excluded of ['idol outfit', 'chr-dsgn-alt_wipNTS-61-idol', 'emstk_corefolderNTS-61-idol1', 'emstk_corefolderNTS-61-idol2']) {
      expect(output).not.toContain(excluded);
    }
    const allowed = actual.records['#Works_NumberTales/SemiPrimary'].allowed;
    for (const index of ['3/3', '7/7', '8/8', '22/22']) expect(allowed).not.toContain(index);
    // 266（notProceeded）・314（stillTentative）は Progress の AI_Unready で外れ、カテゴリの除外は他の公開レコードへ広がらない
    for (const index of ['266', '314']) expect(allowed).not.toContain(index);
    for (const index of ['111', '333']) expect(allowed).toContain(index);
  }, 60000); // 全作品の実データから許可表を作るため、PC が混んでいると既定の 5 秒では足りない
});
