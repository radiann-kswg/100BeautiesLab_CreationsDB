import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { expect, test } from 'vitest';
import { renderDecisionCards } from './render.mjs';

const fixture = JSON.parse(readFileSync(new URL('./synthetic.json', import.meta.url)));

test('カードの順と空欄を保ち、同じ入力を同じ Markdown にする', () => {
	const input = structuredClone(fixture);
	input.cards[0].evidence = '';
	const output = renderDecisionCards(input);
	expect(output).toBe(renderDecisionCards(input));
	expect(output).toMatch(/## A[\s\S]*## B/u);
	expect(output).toContain('根拠　\n');
	expect(renderDecisionCards({ ...input, cards: [] })).not.toContain('## ');
});

test('重複ID、未知の参照、作者未確認のカードを拒む', () => {
	const [a, b] = fixture.cards;
	expect(() => renderDecisionCards({ ...fixture, cards: [a, a] })).toThrow('cards[1].id');
	expect(() => renderDecisionCards({ ...fixture, values: [fixture.values[0], fixture.values[0]] })).toThrow('values[1].id');
	expect(() => renderDecisionCards({ ...fixture, cards: [{ ...a, protect: 'missing' }, b] })).toThrow('未定義');
	expect(() => renderDecisionCards({ ...fixture, cards: [{ ...a, status: 'draft' }] })).toThrow('作者確認済み');
});

test('明示実行だけで出力し、失敗時のログに本文を出さない', () => {
	mkdirSync('.cache', { recursive: true });
	const root = mkdtempSync(resolve('.cache/decision-card-test-'));
	try {
		const scriptDir = join(root, '_decision_cards');
		const inputDir = join(root, '.private', 'decision-cards');
		mkdirSync(scriptDir);
		mkdirSync(inputDir, { recursive: true });
		const script = join(scriptDir, 'render.mjs');
		copyFileSync(new URL('./render.mjs', import.meta.url), script);
		const input = join(inputDir, 'cards.json');
		const run = (args, CI = '') => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8', env: { ...process.env, CI } });
		writeFileSync(input, JSON.stringify(fixture));
		const args = ['cards.json', 'preview.md'];
		expect(run([], '').status).toBe(1);
		expect(run(args, 'true').status).toBe(1);
		expect(run(['../../cards.json', 'preview.md']).status).toBe(1);
		expect(run(args)).toMatchObject({ status: 0, stdout: '', stderr: '' });
		expect(readFileSync(join(root, '.cache', 'decision-cards', 'preview.md'), 'utf8')).toBe(renderDecisionCards(fixture));
		writeFileSync(input, 'broken fake private text');
		expect(run(['cards.json', 'next.md'])).toMatchObject({ status: 1, stdout: '', stderr: '入力の読み込みまたは新規ファイルへの出力に失敗したよ。\n' });
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});