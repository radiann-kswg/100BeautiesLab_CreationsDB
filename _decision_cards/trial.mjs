import { buildRoleInput, renderRoleInput } from './facts.mjs';
import { InputError, renderDecisionCards, requireInput, runIfMain, runLocal } from './render.mjs';
import { createTopicTrial } from './topics.mjs';

// 比較で変えてよい条件。頼み・候補・話題・事実表は、どの入力でも共通にする。
const conditions = ['cards', 'scene', 'register', 'knowledge'];
const isObject = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const isText = value => typeof value === 'string' && value.trim() !== '';
const bullets = items => items.map(item => `- ${item}`).join('\n');

/** 共通部分（base）に、1 条件だけの差分を重ねる。`base` は差分なしの入力を指す予約名。 */
function resolveConditions({ base, variants }, name) {
	requireInput(isObject(base) && Object.keys(base).every(key => conditions.includes(key)), 'base');
	requireInput(isObject(variants) && !Object.hasOwn(variants, 'base'), 'variants');
	for (const [i, variant] of Object.values(variants).entries()) {
		const keys = isObject(variant) ? Object.keys(variant) : [];
		requireInput(keys.length === 1 && conditions.includes(keys[0]), `variants の ${i + 1} 番目（変える条件は 1 つだけ）`);
		requireInput(JSON.stringify(variant[keys[0]]) !== JSON.stringify(base[keys[0]]), `variants の ${i + 1} 番目（base と同じ値）`);
	}
	requireInput(name === 'base' || Object.hasOwn(variants, name), '比較名');
	return name === 'base' ? base : { ...base, ...variants[name] };
}

/**
 * 新規セッションへそのまま貼れる、1 回分の試演入力を作る（#135 v0.1）。
 * 比較名・カードの `evidence`・その役が知らない事実は、モデルに渡さないため出力に含めない。
 *
 * @param {object} trial - 作者が書いた試演ファイル（形式は README.md）
 * @param {string} name - `base` または `variants` のキー
 * @returns {string} 貼り付け用の Markdown
 * @throws {InputError} 形式の誤り・2 条件以上の差分・知らない事実の混入（入力内容はメッセージに含めない）
 */
export function renderTrial(trial, name) {
	requireInput(isObject(trial), '入力の形式');
	const { version, values = [], cards = [], topics, request, choices, motions } = trial;
	const { cards: cardIds, scene, register, knowledge } = resolveConditions(trial, name);
	requireInput(isText(request), 'request');
	requireInput(Array.isArray(choices) && choices.length > 0 && choices.every(isText), 'choices');
	requireInput(isText(scene), 'scene');
	requireInput(isText(register), 'register');
	requireInput(Array.isArray(cards) && Array.isArray(cardIds), 'cards');
	const picked = cardIds.map(id => cards.find(card => card?.id === id));
	requireInput(picked.every(Boolean), 'cards（未定義のカード参照）');
	try {
		createTopicTrial(topics);
	} catch {
		throw new InputError('topics');
	}
	// 動作の許可リスト（#145）は話題と同じ形（重複のない id と label）なので、同じ検査を使う。
	try {
		if (motions !== undefined) createTopicTrial(motions);
	} catch {
		throw new InputError('motions');
	}

	const sections = [
		'# 試演\n\nこの場面の人物として、頼みや問いに一度だけ応じてください。決められないときは、確認や保留を選んでかまいません。',
		`## 口調\n\n${register}`,
		`## 場面\n\n${scene}`,
		`## 頼み・問い\n\n${request}`,
		`## 選べる行動\n\n${bullets(choices)}`,
	];
	if (motions) sections.push(`## 選べる動作\n\n${bullets(motions.map(m => `${m.id}（${m.label}）`))}`);
	if (picked.length) sections.push(renderDecisionCards({ version, values, cards: picked }, { forModel: true }).trim());
	let unknown = Array.isArray(trial.facts) ? trial.facts : [];
	if (knowledge !== undefined) {
		requireInput(isObject(knowledge), 'knowledge');
		const known = buildRoleInput(trial, knowledge.role, knowledge.turn);
		sections.push(renderRoleInput(known, knowledge.role, knowledge.turn).trim());
		const texts = [...known.seen, ...known.heard.map(h => h.text)];
		unknown = unknown.filter(fact => !texts.includes(fact.text));
	}
	sections.push([
		'## 答え方',
		'行動、発言、判断の理由を分けて短く書いてください。最後の行には、次の形の JSON を 1 行だけ書いてください。',
		motions ? '{"kind":"accept","topicId":"話題ID","motion":"動作ID"}' : '{"kind":"accept","topicId":"話題ID"}',
		bullets([
			'kind は、話題に応じるなら accept、保留するなら hold、先に確認するなら confirm',
			'話題を選ばない保留・確認では topicId を省く',
			`話題ID：${topics.map(t => `${t.id}（${t.label}）`).join('、')}`,
			...(motions ? ['motion は「選べる動作」から 1 つ。動かないときは省く'] : []),
		]),
	].join('\n\n'));

	const output = sections.join('\n\n') + '\n';
	// 場面や候補の自由記述に、役の知らない事実を書き込んでしまった場合も止める。
	// ponytail: 事実の本文と同じ文字列だけを見る。言い換えは検出できないので、貼る前に作者が読む。
	requireInput(unknown.every(fact => !output.includes(fact.text)), '役が知らない事実が入力に混ざっている');
	return output;
}

/**
 * 応答の動作 ID を、試演ファイルの許可リストと照合する（#145 v0）。省略は「無動作」として通す。
 * 動作は話題の状態に関わらないので、`applyTurn` とは別に呼ぶ。
 *
 * @param {object} trial - 試演ファイル（`motions` がなければ、どの動作も拒否する）
 * @param {{motion?: string}} turn - `parseTurnLine` の結果
 * @throws {Error} 許可リストにない動作
 */
export function checkMotion({ motions = [] }, { motion }) {
	if (motion !== undefined && !motions.some(m => m.id === motion)) throw new Error('未知の動作');
}

const usage ='使い方　node _decision_cards/trial.mjs 入力名.json 比較名 出力名.md（差分なしの比較名は base）';
runIfMain(import.meta.url, args => {
	requireInput(args.length === 3, usage);
	const [inputName, name, outputName] = args;
	runLocal(inputName, outputName, usage, trial => renderTrial(trial, name));
});
