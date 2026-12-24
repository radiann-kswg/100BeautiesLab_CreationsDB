import { expect, test } from 'vitest';
import { applyTurn, candidates, createTopicTrial, parseTurnLine, resetTrial } from './topics.mjs';

// 架空の 3 話題（実キャラ・実設定は使わない）
const topics = [
	{ id: 'lamp', label: 'ランプ' },
	{ id: 'wire', label: '配線' },
	{ id: 'card', label: '札' },
];
const orders = [
	['lamp', 'wire', 'card'], ['lamp', 'card', 'wire'], ['wire', 'lamp', 'card'],
	['wire', 'card', 'lamp'], ['card', 'lamp', 'wire'], ['card', 'wire', 'lamp'],
];
const ids = state => candidates(state).map(t => t.id);

test.each(orders)('順序 %s → %s → %s で候補が 3→2→1→0 と減り、受理順が残る', (...order) => {
	let state = createTopicTrial(topics);
	expect(ids(state)).toHaveLength(3);
	for (const [i, id] of order.entries()) {
		state = applyTurn(state, { kind: 'accept', topicId: id });
		expect(ids(state)).toHaveLength(2 - i);
		expect(ids(state)).not.toContain(id);
	}
	expect(state.accepted).toEqual(order);
});

test('選択済み・未知の ID を拒否し、状態は変わらない', () => {
	const state = applyTurn(createTopicTrial(topics), { kind: 'accept', topicId: 'lamp' });
	expect(() => applyTurn(state, { kind: 'accept', topicId: 'lamp' })).toThrow(/^選択済みの話題$/);
	expect(() => applyTurn(state, { kind: 'accept', topicId: 'nope' })).toThrow(/^未知の話題$/);
	expect(() => applyTurn(state, { kind: 'hold', topicId: 'nope' })).toThrow(/^未知の話題$/);
	expect(() => applyTurn(state, { kind: 'confirm', topicId: 'nope' })).toThrow(/^未知の話題$/);
	expect(() => applyTurn(state, { kind: 'accept' })).toThrow(/^未知の話題$/);
	expect(() => applyTurn(state, { kind: 'nope', topicId: 'wire' })).toThrow(/^未知の操作$/);
	expect(state.accepted).toEqual(['lamp']);
});

test('保留・確認は話題を消費しない', () => {
	const state = createTopicTrial(topics);
	expect(applyTurn(state, { kind: 'hold', topicId: 'wire' })).toBe(state);
	expect(applyTurn(state, { kind: 'confirm', topicId: 'wire' })).toBe(state);
	expect(ids(state)).toEqual(['lamp', 'wire', 'card']);
});

test.each(['hold', 'confirm'])('話題を指定しなくても %s は状態を変えない', (kind) => {
	const start = createTopicTrial(topics);
	expect(applyTurn(start, { kind })).toBe(start);
	const done = orders[0].reduce((state, topicId) => applyTurn(state, { kind: 'accept', topicId }), start);
	expect(applyTurn(done, { kind })).toBe(done);
});

test('リセットで同じ話題の最初に戻り、元の状態は書き換わらない', () => {
	const done = orders[0].reduce((s, id) => applyTurn(s, { kind: 'accept', topicId: id }), createTopicTrial(topics));
	const fresh = resetTrial(done);
	expect(ids(fresh)).toEqual(['lamp', 'wire', 'card']);
	expect(done.accepted).toEqual(orders[0]);
	expect(Object.isFrozen(fresh.accepted)).toBe(true);
});

test('話題の重複 ID・空のラベル・空の一覧を拒否する', () => {
	expect(() => createTopicTrial([])).toThrow('topics');
	expect(() => createTopicTrial([topics[0], topics[0]])).toThrow('topics[1]');
	expect(() => createTopicTrial([{ id: 'x', label: ' ' }])).toThrow('topics[0]');
});

test('応答の最後の行から操作と話題 ID だけを取り出し、applyTurn で検証できる', () => {
	const reply = '札はここでは見せられないから、あとで二人で見よう。\n{"kind":"hold","topicId":"card"}';
	const state = createTopicTrial(topics);
	expect(parseTurnLine(reply)).toEqual({ kind: 'hold', topicId: 'card' });
	expect(applyTurn(state, parseTurnLine(reply))).toBe(state);
	expect(parseTurnLine('{"kind":"confirm"}\r\n')).toEqual({ kind: 'confirm', topicId: undefined });
	expect(() => parseTurnLine('操作行のない返事')).toThrow('操作行がない');
	expect(() => parseTurnLine('["accept"]')).toThrow('操作行の形式');
	expect(() => parseTurnLine('{"kind":"accept","topicId":3}')).toThrow('操作行の形式');
	expect(() => applyTurn(state, parseTurnLine('{"kind":"accept","topicId":"nope"}'))).toThrow('未知の話題');
});

test('末尾のコードブロックと、保留・確認の topicId: null を受け入れる', () => {
	const fence = '```';
	expect(parseTurnLine(`いいよ\n${fence}json\n{"kind":"accept","topicId":"card"}\n${fence}\n`)).toEqual({ kind: 'accept', topicId: 'card' });
	expect(parseTurnLine(`${fence}\r\n{"kind":"hold"}\r\n${fence}`)).toEqual({ kind: 'hold', topicId: undefined });
	expect(parseTurnLine('{"kind":"hold","topicId":null}')).toEqual({ kind: 'hold', topicId: undefined });
	expect(parseTurnLine('{"kind":"confirm","topicId":null}')).toEqual({ kind: 'confirm', topicId: undefined });
	expect(() => parseTurnLine('{"kind":"accept","topicId":null}')).toThrow('操作行の形式');
	// 本文の途中にある操作行や、閉じただけのブロックは読まない
	expect(() => parseTurnLine('{"kind":"hold"}\nやっぱり見せるね。')).toThrow('操作行がない');
	expect(() => parseTurnLine(`${fence}json\n{"kind":"hold"}\n${fence}\nやっぱり見せるね。`)).toThrow('操作行がない');
	expect(() => parseTurnLine(`{"kind":"hold"}\n${fence}`)).toThrow('操作行がない');
});
