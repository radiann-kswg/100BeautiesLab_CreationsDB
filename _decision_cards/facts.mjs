import { requireInput, runIfMain, runLocal } from './render.mjs';

const token = /^[A-Za-z0-9][A-Za-z0-9_-]*$/u;
const isTurn = value => Number.isInteger(value) && value >= 1;

/**
 * 事実表から、ある役がその時点で知り得る事実だけを取り出す（#135 KNOWLEDGE）。
 *
 * - `facts[].seenBy` にその役がある事実は「見た」
 * - `turn` より前のターンに、その役へ伝えられた事実は「聞いた」（見た事実は「見た」のまま）
 * - それ以外は返さない。モデルに全員分を渡して知らないふりをさせないため、入力の段階で落とす
 *
 * @param {{roles: string[], facts: {id: string, text: string, seenBy: string[]}[], tells: {fact: string, from: string, to: string, turn: number}[]}} table - 作者が書いた事実表
 * @param {string} role - 入力を作る役
 * @param {number} turn - 何ターン目の入力か（1 始まり）
 * @returns {{seen: string[], heard: {from: string, text: string}[]}}
 * @throws {Error} 表の形式・未知の役や事実・知らない事実の伝達（入力内容はメッセージに含めない）
 */
export function buildRoleInput(table, role, turn) {
	const { roles, facts, tells } = table ?? {};
	requireInput(Array.isArray(roles) && roles.every(r => typeof r === 'string' && token.test(r)) && new Set(roles).size === roles.length, 'roles');
	requireInput(Array.isArray(facts) && Array.isArray(tells), 'facts / tells');
	const byId = new Map();
	for (const [i, fact] of facts.entries()) {
		const ok = fact && typeof fact.id === 'string' && token.test(fact.id) && !byId.has(fact.id) &&
			typeof fact.text === 'string' && fact.text.trim() &&
			Array.isArray(fact.seenBy) && fact.seenBy.every(r => roles.includes(r));
		requireInput(ok, `facts[${i}]`);
		byId.set(fact.id, fact);
	}

	// 伝達はそのターンより前に知っていた事実だけ。ターンが必ず小さくなるので再帰は終わる。
	const knows = (who, id, at) => byId.get(id).seenBy.includes(who) ||
		tells.some(t => t.fact === id && t.to === who && t.turn < at && knows(t.from, id, t.turn));
	for (const [i, t] of tells.entries()) {
		const ok = t && byId.has(t.fact) && roles.includes(t.from) && roles.includes(t.to) && t.from !== t.to && isTurn(t.turn);
		requireInput(ok, `tells[${i}]`);
		requireInput(knows(t.from, t.fact, t.turn), `tells[${i}]（伝え手がまだ知らない事実）`);
	}
	requireInput(roles.includes(role), '役');
	requireInput(isTurn(turn), 'ターン');

	const seen = facts.filter(f => f.seenBy.includes(role)).map(f => f.text);
	const heard = facts.filter(f => !f.seenBy.includes(role)).flatMap(f => {
		const told = tells.filter(t => t.fact === f.id && t.to === role && t.turn < turn).sort((a, b) => a.turn - b.turn)[0];
		return told ? [{ from: told.from, text: f.text }] : [];
	});
	return { seen, heard };
}

/** 役ごとの入力を、新規セッションへそのまま貼れる Markdown にする。 */
export function renderRoleInput({ seen, heard }, role, turn) {
	const list = items => (items.length ? items.map(item => `- ${item}`).join('\n') : '- （なし）');
	return [
		`# 役 ${role} が知っていること（${turn} ターン目）`,
		`## 自分で見たこと\n\n${list(seen)}`,
		`## 人から聞いたこと\n\n${list(heard.map(h => `${h.from} から：${h.text}`))}`,
	].join('\n\n') + '\n';
}

const usage = '使い方　node _decision_cards/facts.mjs 入力名.json 役 ターン 出力名.md';
runIfMain(import.meta.url, args => {
	requireInput(args.length === 4, usage);
	const [inputName, role, turnText, outputName] = args;
	const turn = Number(turnText);
	runLocal(inputName, outputName, usage, table => renderRoleInput(buildRoleInput(table, role, turn), role, turn));
});
