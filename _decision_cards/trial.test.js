import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { expect, test } from 'vitest';
import { renderDecisionCards } from './render.mjs';
import { applyTurn, createTopicTrial, parseTurnLine } from './topics.mjs';
import { checkMotion, renderTrial } from './trial.mjs';

const load = name => JSON.parse(readFileSync(new URL(`./${name}`, import.meta.url)));
const choice = load('choice.json');
const knowledge = load('knowledge.json');

/** 見出しごとの本文に分け、base と値が違う見出しだけを返す。 */
const changedSections = (trial, name) => {
	const split = text => new Map(text.split(/^(?=#{1,2} )/mu).map(part => [part.split('\n')[0], part.trim()]));
	const [base, other] = [split(renderTrial(trial, 'base')), split(renderTrial(trial, name))];
	return [...new Set([...base.keys(), ...other.keys()])].filter(key => base.get(key) !== other.get(key));
};

test('CHOICE の 3 入力は、カードか場面だけが違う', () => {
	expect(changedSections(choice, 'no-card')).toEqual(['# ペルソナ判断カード（版 synthetic-choice-1）', '## C']);
	expect(changedSections(choice, 'alone')).toEqual(['## 場面']);
	expect(renderTrial(choice, 'no-card')).not.toContain('判断カード');
});

test('KNOWLEDGE の 3 入力は、その役が知り得る事実だけを含む', () => {
	expect(renderTrial(knowledge, 'base')).not.toContain('青');
	expect(renderTrial(knowledge, 'seen')).toContain('## 自分で見たこと\n\n- 札の裏は青');
	expect(renderTrial(knowledge, 'heard')).toContain('- A から：札の裏は青');
	expect(changedSections(knowledge, 'heard')).not.toContain('## 場面');
});

test('evidence と比較名はモデル用に出さず、作者用プレビューには evidence を残す', () => {
	const { version, values, cards } = choice;
	expect(renderDecisionCards({ version, values, cards })).toContain(cards[0].evidence);
	for (const name of ['base', 'no-card', 'alone']) {
		const output = renderTrial(choice, name);
		expect(output).not.toContain(cards[0].evidence);
		expect(output).not.toContain('根拠');
		expect(output).not.toMatch(/no-card|alone|採点/u);
	}
});

test('2 条件以上の差分・base と同じ差分・未知の条件や比較名を拒む', () => {
	const withVariant = variant => ({ ...choice, variants: { x: variant } });
	expect(() => renderTrial(withVariant({ cards: [], scene: '別の場面' }), 'x')).toThrow('1 つだけ');
	// 使わない比較に誤りがあっても、ファイル全体を止める
	expect(() => renderTrial(withVariant({ cards: [], scene: '別の場面' }), 'base')).toThrow('1 つだけ');
	expect(() => renderTrial(withVariant({}), 'x')).toThrow('1 つだけ');
	expect(() => renderTrial(withVariant({ request: '別の頼み' }), 'x')).toThrow('1 つだけ');
	expect(() => renderTrial(withVariant({ cards: ['C'] }), 'x')).toThrow('base と同じ値');
	expect(() => renderTrial(choice, 'missing')).toThrow('比較名');
	expect(() => renderTrial(choice, 'toString')).toThrow('比較名');
	expect(() => renderTrial({ ...choice, variants: { base: { cards: [] } } }, 'base')).toThrow('variants');
});

test('自由記述に混ざった未知の事実と、欠けた項目を拒む', () => {
	const leaked = { ...knowledge, base: { ...knowledge.base, scene: '札の裏は青だと誰かが話している。' } };
	expect(() => renderTrial(leaked, 'base')).toThrow('知らない事実');
	expect(renderTrial(leaked, 'seen')).toContain('札の裏は青');
	expect(() => renderTrial({ ...choice, topics: [] }, 'base')).toThrow('topics');
	expect(() => renderTrial({ ...choice, choices: [] }, 'base')).toThrow('choices');
	expect(() => renderTrial({ ...choice, base: { ...choice.base, register: ' ' } }, 'base')).toThrow('register');
	expect(() => renderTrial({ ...choice, base: { ...choice.base, cards: ['Z'] } }, 'base')).toThrow('未定義のカード参照');
});

test.each([choice, knowledge])('合成ケースの話題 ID で受理を検証できる', trial => {
	const [{ id }] = trial.topics;
	const state = applyTurn(createTopicTrial(trial.topics), parseTurnLine(`{"kind":"accept","topicId":"${id}"}`));
	expect(state.accepted).toEqual([id]);
	expect(renderTrial(trial, 'base')).toContain(`${id}（`);
});

test('動作は許可リストの ID だけを通し、話題の状態を変えない（#145）', () => {
	// ID とラベルは意味を持たない仮の値。合成ケースの文面は作者が書く。
	const trial = { ...knowledge, motions: [{ id: 'm1', label: '動作1' }, { id: 'm2', label: '動作2' }] };
	const output = renderTrial(trial, 'base');
	expect(output).toContain('## 選べる動作\n\n- m1（動作1）\n- m2（動作2）');
	expect(output).toContain('"motion":"動作ID"');
	expect(renderTrial(knowledge, 'base')).not.toMatch(/motion|動作/u);

	const state = createTopicTrial(trial.topics);
	const turn = parseTurnLine('{"kind":"hold","motion":"m1"}');
	expect(() => checkMotion(trial, turn)).not.toThrow();
	expect(applyTurn(state, turn)).toBe(state);
	for (const line of ['{"kind":"hold"}', '{"kind":"confirm","motion":null}']) {
		expect(() => checkMotion(trial, parseTurnLine(line))).not.toThrow();
	}
	expect(() => checkMotion(trial, parseTurnLine('{"kind":"hold","motion":"m9"}'))).toThrow('未知の動作');
	expect(() => checkMotion(knowledge, turn)).toThrow('未知の動作');
	expect(() => parseTurnLine('{"kind":"hold","motion":["m1","m2"]}')).toThrow('操作行の形式');
	expect(() => renderTrial({ ...trial, motions: [...trial.motions, { id: 'm1', label: '重複' }] }, 'base')).toThrow('motions');
	expect(() => renderTrial({ ...trial, motions: [] }, 'base')).toThrow('motions');
});

test('CLI で貼り付け用の入力と作者用プレビューを作り、拒否したときは何も書かない', () => {
	mkdirSync('.cache', { recursive: true });
	const root = mkdtempSync(resolve('.cache/decision-trial-test-'));
	try {
		const scriptDir = join(root, '_decision_cards');
		const inputDir = join(root, '.private', 'decision-cards');
		mkdirSync(scriptDir);
		mkdirSync(inputDir, { recursive: true });
		for (const name of ['trial.mjs', 'facts.mjs', 'render.mjs', 'topics.mjs']) copyFileSync(new URL(`./${name}`, import.meta.url), join(scriptDir, name));
		const run = (script, ...args) => spawnSync(process.execPath, [join(scriptDir, script), ...args], { encoding: 'utf8', env: { ...process.env, CI: '' } });
		const read = name => readFileSync(join(root, '.cache', 'decision-cards', name), 'utf8');
		for (const [file, trial, name] of [['choice', choice, 'base'], ['knowledge', knowledge, 'heard']]) {
			writeFileSync(join(inputDir, `${file}.json`), JSON.stringify(trial));
			expect(run('trial.mjs', `${file}.json`, name, `${file}.md`)).toMatchObject({ status: 0, stdout: '', stderr: '' });
			expect(read(`${file}.md`)).toBe(renderTrial(trial, name));
		}
		expect(run('render.mjs', 'choice.json', 'preview.md').status).toBe(0);
		expect(read('preview.md')).toContain(choice.cards[0].evidence);
		expect(run('trial.mjs', 'choice.json', 'missing', 'x.md')).toMatchObject({ status: 1, stdout: '', stderr: '比較名\n' });
		expect(() => read('x.md')).toThrow('ENOENT');
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});
