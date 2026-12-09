import { lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const token = /^[A-Za-z0-9][A-Za-z0-9_-]*$/u;
const fields = {
	context: '判断の前提',
	protect: '守りたい価値',
	tradeoff: '競合する価値',
	action: '取りやすい行動',
	switchWhen: '優先が変わる条件',
	evidence: '根拠',
};

class InputError extends Error {}

/** 入力内容やファイル名をログに含めず、修正する場所だけを示す。 */
function requireInput(condition, location) {
	if (!condition) throw new InputError(location);
}

function matchesObject(value, keys) {
	return value && typeof value === 'object' && !Array.isArray(value) &&
		Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
}

/** 作者が確認済みの判断カードだけを、入力順にローカル閲覧用 Markdown へ変換する。 */
export function renderDecisionCards(input) {
	requireInput(matchesObject(input, ['version', 'values', 'cards']), '入力の形式');
	const { version, values, cards } = input;
	requireInput(typeof version === 'string' && token.test(version), 'version');
	requireInput(Array.isArray(values), 'values');
	requireInput(Array.isArray(cards) && cards.length <= 3, 'cards（最大3件）');

	const labels = new Map();
	for (const [i, value] of values.entries()) {
		requireInput(matchesObject(value, ['id', 'label']), `values[${i}]`);
		const { id, label } = value;
		requireInput(typeof id === 'string' && token.test(id) && !labels.has(id), `values[${i}].id`);
		requireInput(typeof label === 'string' && label.trim(), `values[${i}].label`);
		labels.set(id, label);
	}

	const ids = new Set();
	const sections = [`# ペルソナ判断カード（版 ${version}）`];
	for (const [i, card] of cards.entries()) {
		const location = `cards[${i}]`;
		requireInput(matchesObject(card, ['id', 'status', ...Object.keys(fields)]), location);
		requireInput(typeof card.id === 'string' && token.test(card.id) && !ids.has(card.id), `${location}.id`);
		requireInput(card.status === 'confirmed', `${location}.status（作者確認済みのみ）`);
		ids.add(card.id);

		const lines = Object.entries(fields).map(([key, label]) => {
			const value = card[key];
			requireInput(typeof value === 'string', `${location}.${key}`);
			if (!value || (key !== 'protect' && key !== 'tradeoff')) return `${label}　${value}`;
			requireInput(labels.has(value), `${location}.${key}（未定義の価値参照）`);
			return `${label}　${labels.get(value)} (${value})`;
		});
		const body = lines.join('\n');
		// 記述中の Markdown や HTML をプレビューで実行させない。
		const fence = '~'.repeat(1 + Math.max(2, ...Array.from(body.matchAll(/~+/gu), match => match[0].length)));
		sections.push(`## ${card.id}\n\n${fence}\n${body}\n${fence}`);
	}
	return sections.join('\n\n') + '\n';
}

/** 実データにアクセスするのは引数を指定して CLI を直接起動した場合だけ。 */
function run(args) {
	requireInput(!process.env.CI, 'ローカル環境で実行');
	const [inputName, outputName] = args;
	requireInput(args.length === 2 && /^[\w-]+\.json$/u.test(inputName) && /^[\w-]+\.md$/u.test(outputName),
		'使い方　node _decision_cards/render.mjs 入力名.json 出力名.md');

	const root = realpathSync(fileURLToPath(new URL('..', import.meta.url)));
	const inputDir = join(root, '.private', 'decision-cards');
	const outputDir = join(root, '.cache', 'decision-cards');
	const inputPath = join(inputDir, inputName);
	requireInput(realpathSync(inputPath) === inputPath && lstatSync(inputPath).isFile(), '入力は .private/decision-cards の通常ファイル');
	const markdown = renderDecisionCards(JSON.parse(readFileSync(inputPath, 'utf8')));
	mkdirSync(outputDir, { recursive: true });
	requireInput(realpathSync(outputDir) === outputDir, '出力先は .cache/decision-cards');
	writeFileSync(join(outputDir, outputName), markdown, { flag: 'wx' });
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
	try {
		run(process.argv.slice(2));
	} catch (error) {
		console.error(error instanceof InputError ? error.message : '入力の読み込みまたは新規ファイルへの出力に失敗したよ。');
		process.exitCode = 1;
	}
}