import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { expect, test } from 'vitest';
import { buildRoleInput, renderRoleInput } from './facts.mjs';

// 架空の KNOWLEDGE ケース（#51 の作者コメント「札の裏は何色？」）
const table = JSON.parse(readFileSync(new URL('./knowledge.json', import.meta.url)));
const asText = (role, turn) => renderRoleInput(buildRoleInput(table, role, turn), role, turn);

test('見た A・未確認の B・聞いた後の B で、入力に入る事実が分かれる', () => {
	expect(buildRoleInput(table, 'A', 1)).toEqual({ seen: ['札の裏は青'], heard: [] });
	expect(buildRoleInput(table, 'B', 1)).toEqual({ seen: [], heard: [] });
	expect(buildRoleInput(table, 'B', 2)).toEqual({ seen: [], heard: [] });
	expect(buildRoleInput(table, 'B', 3)).toEqual({ seen: [], heard: [{ from: 'A', text: '札の裏は青' }] });
	// 未確認の B の入力には、色も後の発言も入らない
	expect(asText('B', 1)).not.toContain('青');
	expect(asText('B', 3)).toContain('A から：札の裏は青');
});

test('同じ表から何度作っても前回の結果が残らず、表も書き換えない', () => {
	const before = structuredClone(table);
	const first = asText('B', 3);
	expect(asText('B', 1)).not.toContain('青');
	expect(asText('B', 3)).toBe(first);
	expect(table).toEqual(before);
});

test('未知の役・事実、知らない事実の伝達、不正なターンを拒む', () => {
	const tell = table.tells[0];
	expect(() => buildRoleInput(table, 'C', 1)).toThrow('役');
	expect(() => buildRoleInput(table, 'A', 0)).toThrow('ターン');
	expect(() => buildRoleInput({ ...table, tells: [{ ...tell, fact: 'nope' }] }, 'B', 3)).toThrow('tells[0]');
	expect(() => buildRoleInput({ ...table, tells: [{ ...tell, from: 'B', to: 'A' }] }, 'A', 3)).toThrow('まだ知らない');
	// 聞いた事実の又聞きは、聞いた後のターンからだけ認める
	const relay = { ...table, roles: ['A', 'B', 'C'], tells: [tell, { fact: 'card-back', from: 'B', to: 'C', turn: 2 }] };
	expect(() => buildRoleInput(relay, 'C', 3)).toThrow('まだ知らない');
	expect(buildRoleInput({ ...relay, tells: [tell, { ...relay.tells[1], turn: 3 }] }, 'C', 4).heard).toEqual([{ from: 'B', text: '札の裏は青' }]);
	expect(() => buildRoleInput({ ...table, facts: [...table.facts, table.facts[0]] }, 'A', 1)).toThrow('facts[1]');
	expect(() => buildRoleInput({ ...table, facts: [{ ...table.facts[0], seenBy: ['Z'] }] }, 'A', 1)).toThrow('facts[0]');
});

test('CLI は .private から読んで .cache に役の入力だけを書き、失敗時に本文を出さない', () => {
	mkdirSync('.cache', { recursive: true });
	const root = mkdtempSync(resolve('.cache/decision-facts-test-'));
	try {
		const scriptDir = join(root, '_decision_cards');
		const inputDir = join(root, '.private', 'decision-cards');
		mkdirSync(scriptDir);
		mkdirSync(inputDir, { recursive: true });
		for (const name of ['facts.mjs', 'render.mjs']) copyFileSync(new URL(`./${name}`, import.meta.url), join(scriptDir, name));
		const run = (args, CI = '') => spawnSync(process.execPath, [join(scriptDir, 'facts.mjs'), ...args], { encoding: 'utf8', env: { ...process.env, CI } });
		writeFileSync(join(inputDir, 'knowledge.json'), JSON.stringify(table));
		expect(run(['knowledge.json', 'B', '1']).status).toBe(1);
		expect(run(['knowledge.json', 'B', '1', 'b1.md'], 'true').status).toBe(1);
		expect(run(['knowledge.json', 'B', '1', 'b1.md'])).toMatchObject({ status: 0, stdout: '', stderr: '' });
		expect(readFileSync(join(root, '.cache', 'decision-cards', 'b1.md'), 'utf8')).toBe(asText('B', 1));
		expect(run(['knowledge.json', 'C', '1', 'c1.md'])).toMatchObject({ status: 1, stderr: '役\n' });
		writeFileSync(join(inputDir, 'knowledge.json'), 'broken fake private text');
		expect(run(['knowledge.json', 'B', '1', 'b2.md'])).toMatchObject({ status: 1, stdout: '', stderr: '入力の読み込みまたは新規ファイルへの出力に失敗したよ。\n' });
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});
