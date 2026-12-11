/**
 * [data.scenes.test.js] - 会話シーン（References `ref_Scene.json`, #51）のデータ整合
 *
 * - `SceneId` が空でなく、作品内で重複しない
 * - 登場人物（`Participants_DBLink`）が 2 人以上で、`_DB` を持ち、参照先 DB に 1 件だけ一致する
 * - 台詞の話し手（`Lines[].Speaker`）は登場人物のだれか
 *
 * いまは場面が 0 件でも通る。User が場面を入れたときの入力ミスをここで止める。
 * 照合規則は pages/characters.js の `findScenesForRecord()` と同じ（参照の非メタキーがすべて一致）。
 */
import { describe, it, expect } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const dataRoot = join(repoRoot, 'data');
const META_KEYS = new Set(['_DB', '_Work', 'label_JP', 'label_EN']);

const valueMatches = (recordValue, refValue) => {
	if (refValue && typeof refValue === 'object') {
		return !!recordValue && typeof recordValue === 'object'
			&& Object.keys(refValue).every((key) => valueMatches(recordValue[key], refValue[key]));
	}
	return recordValue !== undefined && recordValue !== null && String(recordValue) === String(refValue);
};

/** 参照の同一性キー（話し手と登場人物の突き合わせ用。ラベルは含めない） */
const refKey = (workDir, ref) => JSON.stringify([
	ref._Work ? `Works_${String(ref._Work).replace(/^#?Works_/, '')}` : workDir,
	ref._DB,
	Object.keys(ref).filter((key) => !META_KEYS.has(key)).sort().map((key) => [key, ref[key]])
]);

/** 1 作品ぶんの場面を検査し、問題の一覧を返す（`loadDb(workDir, db)` は参照先 DB のレコードか null） */
function checkScenes(workDir, scenes, loadDb) {
	const problems = [];
	if (!Array.isArray(scenes)) return [`${workDir}: ref_Scene.json が配列ではない`];
	const seen = new Set();
	for (const [i, scene] of scenes.entries()) {
		const id = String(scene?.SceneId ?? '').trim();
		const where = `${workDir} scenes[${i}] ${id || '(SceneId なし)'}`;
		if (!id) problems.push(`${where}: SceneId が空`);
		else if (seen.has(id)) problems.push(`${where}: SceneId が重複`);
		seen.add(id);

		const refs = Array.isArray(scene?.Participants_DBLink) ? scene.Participants_DBLink : [];
		if (refs.length < 2) problems.push(`${where}: 登場人物が 2 人未満`);
		const participantKeys = new Set();
		for (const ref of refs) {
			if (!ref?._DB) {
				problems.push(`${where}: 登場人物に _DB が無い`);
				continue;
			}
			const targetWork = ref._Work ? `Works_${String(ref._Work).replace(/^#?Works_/, '')}` : workDir;
			const records = loadDb(targetWork, ref._DB);
			const keys = Object.keys(ref).filter((key) => !META_KEYS.has(key));
			const hits = (records || []).filter((rec) => keys.length && keys.every((key) => valueMatches(rec?.[key], ref[key])));
			if (hits.length !== 1) problems.push(`${where}: 登場人物 ${JSON.stringify(ref)} の一致が ${hits.length} 件`);
			participantKeys.add(refKey(workDir, ref));
		}

		const lines = Array.isArray(scene?.Lines) ? scene.Lines : [];
		for (const [j, line] of lines.entries()) {
			const speaker = line?.Speaker;
			if (speaker && typeof speaker === 'object' && !participantKeys.has(refKey(workDir, speaker))) {
				problems.push(`${where}: Lines[${j}] の話し手が登場人物にいない`);
			}
		}
	}
	return problems;
}

const loadRealDb = (workDir, db) => {
	const file = join(dataRoot, workDir, 'DataBases', `db_${db}.json`);
	return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
};

describe('会話シーンのデータ整合（#51）', () => {
	const sceneFiles = readdirSync(dataRoot)
		.filter((dir) => dir.startsWith('Works_'))
		.map((dir) => ({ workDir: dir, file: join(dataRoot, dir, 'References', 'ref_Scene.json') }))
		.filter(({ file }) => existsSync(file));

	it('ナンバーテールズに ref_Scene.json がある', () => {
		expect(sceneFiles.map((f) => f.workDir)).toContain('Works_NumberTales');
	});

	it('実データの場面に問題が無い', () => {
		const problems = sceneFiles.flatMap(({ workDir, file }) =>
			checkScenes(workDir, JSON.parse(readFileSync(file, 'utf8')), loadRealDb));
		expect(problems).toEqual([]);
	});

	it('検査は架空の入力ミスを見つける', () => {
		const people = [{ Num: 'x1' }, { Num: 'x2' }];
		const loadDb = (_work, db) => (db === 'Primary' ? people : null);
		const a = { _DB: 'Primary', Num: 'x1' };
		const b = { _DB: 'Primary', Num: 'x2' };
		expect(checkScenes('Works_Test', [{ SceneId: 's1', Participants_DBLink: [a, b], Lines: [{ Speaker: { ...b, label_JP: 'B' } }] }], loadDb)).toEqual([]);
		const bad = checkScenes('Works_Test', [
			{ SceneId: 's1', Participants_DBLink: [a, b] },
			{ SceneId: 's1', Participants_DBLink: [a, { Num: 'x2' }], Lines: [{ Speaker: { _DB: 'Primary', Num: 'x3' } }] },
			{ SceneId: '', Participants_DBLink: [{ _DB: 'Primary', Num: 'nobody' }] }
		], loadDb);
		expect(bad.join('\n')).toMatch(/SceneId が重複/);
		expect(bad.join('\n')).toMatch(/_DB が無い/);
		expect(bad.join('\n')).toMatch(/話し手が登場人物にいない/);
		expect(bad.join('\n')).toMatch(/SceneId が空/);
		expect(bad.join('\n')).toMatch(/2 人未満/);
		expect(bad.join('\n')).toMatch(/一致が 0 件/);
	});
});
