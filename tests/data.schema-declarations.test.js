/**
 * [data.schema-declarations.test.js] - 作品の実データ（typedef・メタ）の宣言が、共通処理の想定どおりに働くかの検査
 *
 * 処理そのもののテスト（`graph.badge` / `sw.deftype.slot` / `section-renders.vrmViewer`）は作品に依存しない。
 * ここにはナンバーテールズ・アンオースドロジカの実データがあることを前提にした検査だけを置き、
 * 下流（JsonCharacterDB-Framework 等）が同期マニフェストでこのファイルだけを除外できるようにする。
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { buildBadgeBody } from '../lib/graph/graph-badge.js';
import { resolveIndexDef } from '../lib/graph/graph-model.js';

// data-common.js はブラウザ/SW向けにグローバル公開する設計だが、Node でも評価可能
import '../lib/data-common.js';

const { TypeDefUtils } = globalThis;
const load = (rel) => JSON.parse(readFileSync(new URL(`../data/${rel}`, import.meta.url), 'utf-8'));
const loadTypeDef = (work) => load(`Works_${work}/DataBases/db_type.json`);
const layoutOf = (work) => load('db_meta.json').CreationWorks[`#Works_${work}`].$DetailLayout;

describe('実データの宣言', () => {
	it('アンオースドロジカの Mobs 系は Logic を共有し、Primary 系は Model を使う', () => {
		const type = loadTypeDef('UnauthedLogica');
		const logic = type['$IndexDef_Mobs*'];
		expect(logic.hashTag).toBe('Logic');
		expect(logic.$type.map(field => field.hashTag)).toEqual(['LogicSeries', 'Num']);
		for (const db of ['Mobs7274', 'Mobs72TS', 'Mobs755', 'Mobs72IUS']) {
			expect(resolveIndexDef(type, db)).toBe(logic);
		}
		expect(resolveIndexDef(type, 'Primary').hashTag).toBe('Model');
		expect(resolveIndexDef(type, 'PrimaryHuman').hashTag).toBe('Model');
	});

	it('アンオースドロジカの番号バッジは、番号が系統で始まるときだけ系統を省く', () => {
		const def = resolveIndexDef(loadTypeDef('UnauthedLogica'), 'Mobs7274');
		expect(buildBadgeBody({ LogicSeries: '40', Num: 4001 }, def)).toBe('4001');
		expect(buildBadgeBody({ LogicSeries: '40', Num: '40106' }, def)).toBe('40106');
		expect(buildBadgeBody({ LogicSeries: '45', Num: '4511' }, def)).toBe('4511');
		expect(buildBadgeBody({ LogicSeries: '74x', Num: '181' }, def)).toBe('74x181');
		expect(buildBadgeBody({ LogicSeries: 'K155', Num: 'ID1' }, def)).toBe('K155ID1');
		expect(buildBadgeBody({ LogicSeries: '40' }, def)).toBe('40');
	});

	it.each([
		['NumberTales', ['VRMs']],
		['UnauthedLogica', ['VRMs', 'MP4s']]
	])('%s の VRMs / MP4s は Images 系の直後に並ぶ', (work, expected) => {
		const merged = TypeDefUtils.mergeDefTypes(load('db_type.json'), loadTypeDef(work), { detailLayout: layoutOf(work) })
			.map((entry) => entry.hashTag);
		expect(merged.slice(merged.indexOf('Images_Credits') + 1, merged.indexOf('AI_Optout'))).toEqual(expected);
	});

	it('アンオースドロジカの通常姿・武装姿の VRMPath は AI 生成の正式版（進捗欄は別）として宣言され、vrmViewerSection で表示される', () => {
		const vrms = loadTypeDef('UnauthedLogica').$DefType.find((f) => f.hashTag === 'VRMs');
		expect(vrms.$display.sectionWrapper).toBe('vrmViewerSection');
		for (const [name, isWIP] of [['normalBody_VRMPath', false], ['armoredBody_VRMPath', false], ['normalBodyWip_VRMPath', true], ['armoredBodyWip_VRMPath', true]]) {
			const field = vrms.$type.find((f) => f.hashTag === name);
			expect(field).toMatchObject({ $type: '#VRMFilePath[]', AI_Optout: isWIP ? null : false, isAIGeneration: true, isWIP });
		}
		expect(layoutOf('UnauthedLogica').subFields).toContain('VRMs');
	});
});
