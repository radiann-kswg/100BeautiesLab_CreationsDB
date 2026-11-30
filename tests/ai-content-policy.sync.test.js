/**
 * ai-content-policy.sync.test.js - ガイドライン機械可読ミラーの同期テスト
 * @description
 *   `data/ai_content_policy.json` が、いまの `guideline.md` / `guideline.en.md` から
 *   生成した内容と一致していることを検証する。ガイドラインを直したあとの再生成忘れと、
 *   表の語彙・作品カタログの変化で宣言が崩れることを検出するのが目的。
 *
 *   落ちたら再生成する:
 *     npm run content-policy:write
 *
 * @author 100BeautiesLab.
 * @version 1.0.0
 * @dependencies vitest, ../tools/build-ai-content-policy.mjs
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildAiContentPolicy, isUpToDate, OUT } from '../tools/build-ai-content-policy.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// ガイドラインを持たない下流リポジトリへ同期されても落ちないよう、無ければ丸ごと飛ばす
describe.skipIf(!fs.existsSync(path.join(repoRoot, 'guideline.md')))('ガイドライン機械可読ミラーの同期', () => {
	it(`${OUT} は guideline から再生成しても差分ゼロ`, () => {
		const { policy } = buildAiContentPolicy();
		expect(isUpToDate(policy), `${OUT} が guideline と一致しません（npm run content-policy:write で再生成できます）`).toBe(true);
	});

	it('表の形がそろい、注釈参照がすべて Notes で引ける', () => {
		const { policy } = buildAiContentPolicy();
		const refs = new Set(policy.Notes.map((note) => note.Ref));
		for (const item of policy.Items) {
			expect(item.Levels, item.Label_JP).toHaveLength(policy.Groups.length);
			item.Raw.forEach((raw, i) => {
				const cited = raw.match(/※\d+'?/g) ?? [];
				// 段階が無いセルは、注釈を読まないと扱いが決まらない。参照が切れていたら利用側が判断できない
				if (item.Levels[i] === null) expect(cited.length, `${item.Label_JP}: "${raw}"`).toBeGreaterThan(0);
				for (const ref of cited) expect(refs.has(ref), `${item.Label_JP}: ${ref}`).toBe(true);
			});
		}
	});

	it('公開中の全作品がちょうど 1 つの列に属する', () => {
		const { policy } = buildAiContentPolicy();
		const works = JSON.parse(fs.readFileSync(path.join(repoRoot, 'data/db_meta.json'), 'utf8')).CreationWorks;
		const visible = Object.keys(works).filter((key) => works[key].Works_Hidden !== true);
		expect(Object.keys(policy.Works).sort()).toEqual(visible.sort());
		for (const group of Object.values(policy.Works)) expect(policy.Groups[group]).toBeDefined();
	});
});
