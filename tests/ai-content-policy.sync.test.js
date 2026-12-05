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

const sources = {
	JP: `## 違反行為について
共通の禁止事項。
- ①**見出し**

* [公式資料](https://example.test)
  軽微な設定差は黙認。

※なお 通報案内

| 項目 | ナンバーテールズ（※4′） | その他 |
| --- | --- | --- |
| 項目例 | OK（※4） | ※9 |

- ※4: 該当する条件（※4′を参照）。
- ※4′: 列の説明。 <!-- policy: guidance -->
- ※9: 作品別の条件。

## 表の項目の適用範囲
### 項目例
該当する場合を説明する。

- 比較例。
`,
	EN: `## Violations
Common prohibitions.
- (1) **Title**

* [Official reference](https://example.test)
  Minor deviations are tolerated.

※If you encounter a violation, contact the author.

| Item | NumberTales (※4') | Others |
| --- | --- | --- |
| Example item | OK (※4) | ※9 |

- ※4: Condition (see ※4').
- ※4': Group explanation. <!-- policy: guidance -->
- ※9: Title-specific condition.

## Scope of Permissions List Items
### Example item
Explain when it applies.

- Comparison example.
`,
};

// ガイドラインを持たない下流リポジトリへ同期されても落ちないよう、無ければ丸ごと飛ばす
describe.skipIf(!fs.existsSync(path.join(repoRoot, 'guideline.md')))('ガイドライン機械可読ミラーの同期', () => {
	it('日英の説明と、列・セル・注釈間の参照を元の位置で残す', () => {
		const { policy, langDiffs } = buildAiContentPolicy(sources);
		expect(langDiffs).toEqual([]);
		expect(policy.ViolationIntro).toEqual({ Text_JP: '共通の禁止事項。', Text_EN: 'Common prohibitions.' });
		expect(policy.Violations[0]).toEqual({
			No: 1,
			Text_JP: '見出し',
			Text_EN: 'Title',
			Detail_JP: '* [公式資料](https://example.test)\n  軽微な設定差は黙認。',
			Detail_EN: '* [Official reference](https://example.test)\n  Minor deviations are tolerated.',
		});
		expect(policy.Groups[0].NoteRefs).toEqual(["※4'"]);
		expect(policy.Notes[0].NoteRefs).toEqual(["※4'"]);
		expect(policy.Notes[1]).toMatchObject({ Kind: 'guidance', Text_JP: '列の説明。', Text_EN: 'Group explanation.' });
		expect(policy.Items[0]).toMatchObject({
			Levels: ['OK', null],
			Raw: ['OK（※4）', '※9'],
			Raw_JP: ['OK（※4）', '※9'],
			Raw_EN: ['OK (※4)', '※9'],
			NoteRefs: [['※4'], ['※9']],
			Detail_JP: '該当する場合を説明する。\n\n- 比較例。',
			Detail_EN: 'Explain when it applies.\n\n- Comparison example.',
		});
	});

	it('段階は厳しい側を採り、注釈の差は原文を残して報告する', () => {
		const EN = sources.EN.replace('OK (※4)', 'PROHIBITED');
		const { policy, langDiffs } = buildAiContentPolicy({ ...sources, EN });
		expect(policy.Items[0]).toMatchObject({ Levels: ['NG', null], Raw: ['PROHIBITED', '※9'], Raw_JP: ['OK（※4）', '※9'], NoteRefs: [[], ['※9']] });
		expect(langDiffs).toEqual([expect.stringContaining('JP [※4] / EN []'), expect.stringContaining('EN を採用')]);
	});

	it('日英で対にならない説明と未定義の注釈参照を検出する', () => {
		const EN = sources.EN.split('## Scope of Permissions List Items')[0];
		expect(() => buildAiContentPolicy({ ...sources, EN })).toThrow('日英の説明がそろっていません');
		expect(() => buildAiContentPolicy({ ...sources, EN: sources.EN.replace('OK (※4)', 'OK (※99)') })).toThrow('未定義の注釈 ※99');
		expect(() => buildAiContentPolicy({ ...sources, EN: sources.EN.replace('policy: guidance', 'policy: condition') })).toThrow('日英の注釈の分類が合いません');
	});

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
