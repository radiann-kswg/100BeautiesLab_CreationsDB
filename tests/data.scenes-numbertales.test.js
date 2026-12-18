/**
 * [data.scenes-numbertales.test.js] - 会話シーン（#51）のナンバーテールズ実データ前提の検査
 *
 * 場面の整合検査そのもの（`data.scenes.test.js`）は作品に依存しない。
 * ここにはナンバーテールズの実データがあることを前提にした検査だけを置き、
 * 下流（JsonCharacterDB-Framework 等）が同期マニフェストでこのファイルだけを除外できるようにする。
 */
import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');

describe('会話シーンの実データ（ナンバーテールズ・#51）', () => {
	it('ナンバーテールズに ref_Scene.json がある', () => {
		expect(existsSync(join(repoRoot, 'data', 'Works_NumberTales', 'References', 'ref_Scene.json'))).toBe(true);
	});
});
