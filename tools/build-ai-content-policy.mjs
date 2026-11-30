/**
 * build-ai-content-policy.mjs - ガイドラインの違反行為・OK/NG リストを機械可読化
 * @description
 *   `guideline.md`（正本）と `guideline.en.md` から、二次創作の「違反行為（①〜⑤）」と
 *   「OK/NG リスト」を `data/ai_content_policy.json` へ書き出す。下流（CreationsAI など
 *   AI 向けの利用側）が、内容面の禁止・要許可を機械的に読めるようにするのが目的。
 *
 *   設計原則:
 *   - **値を解釈しない**。段階は表の語の先頭一致だけで決め、元の表記（`Raw`）も残す。
 *     AI 向けの線引きを変えたいときは `LEVELS` の `AI_Content` だけを直す
 *   - **日英で食い違えば厳しい側**。段階が食い違うセルは `STRICTNESS` で厳しい側を採り、差異として報告する
 *   - **未知の表記は落とす**。表に新しい語が増えたら黙って null にせず例外にする
 *   - **既定は dry-run**。`--write` を明示するまで書き込まない
 *
 *   このファイルが表すのは内容面の制限だけで、AI 利用そのものの可否（`AI_Optout` 系）とは別軸。
 *
 * @author 100BeautiesLab.
 * @version 1.0.0
 * @dependencies node:fs, node:path, node:url
 *
 * @example
 *   node tools/build-ai-content-policy.mjs           # dry-run（要約と日英差異のみ）
 *   node tools/build-ai-content-policy.mjs --write   # data/ai_content_policy.json を書き出す
 *   （再生成忘れの検出は tests/ai-content-policy.sync.test.js が行う）
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** 生成物（リポジトリ相対） */
export const OUT = 'data/ai_content_policy.json';

/**
 * 表の 4 段階。`JP` / `EN` は guideline の表記そのまま（セルの先頭一致で判定する）。
 * `AI_Content` は AI による生成・利用での扱い（User 合意: NG は禁止、許可が必要は要許可）
 */
const LEVELS = {
	OK: { JP: 'OK', EN: 'OK', AI_Content: 'notRestricted' },
	Tolerated: { JP: '黙認', EN: 'Tacit Accepts', AI_Content: 'notRestricted' },
	PermitRequired: { JP: '許可が必要', EN: 'Required Permit', AI_Content: 'permitRequired' },
	NG: { JP: 'NG', EN: 'PROHIBITED', AI_Content: 'prohibited' },
};

/**
 * 段階の厳しさ（緩い → 厳しい）。日英で食い違うセルは後ろの側を採る（User 合意: 安全側に統一）。
 * null（注釈だけで条件が決まるセル）は、利用側が判断できなければ許可として扱わないので黙認より厳しい側に置く
 */
const STRICTNESS = ['OK', 'Tolerated', null, 'PermitRequired', 'NG'];

/** 違反行為の見出し（太字部分）を拾う行パターン */
const VIOLATION = { JP: /^- [①-⑳]\*\*(.+?)\*\*/, EN: /^- \(\d+\) \*\*(.+?)\*\*/ };

/**
 * ガイドライン 1 ファイルから、表・違反行為・注釈を取り出す
 * @param {string} rel - リポジトリ相対パス
 * @param {'JP'|'EN'} lang - 言語
 * @returns {{updated: string|null, head: string[], rows: string[][], violations: string[], notes: Map<string,string>}}
 */
function parseGuideline(rel, lang) {
	const lines = fs.readFileSync(path.join(repoRoot, rel), 'utf8').replace(/\r\n/g, '\n').split('\n');
	// 区切り行（| --- |）を除いた表の行。guideline に表は OK/NG リストの 1 つだけ
	const table = lines
		.filter((l) => l.startsWith('|') && !/^\|\s*-/.test(l))
		.map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));
	const pick = (re) => lines.map((l) => l.match(re)).filter(Boolean);
	return {
		updated: lines[0].match(/Updated on ([\d.]+)/)?.[1] ?? null,
		head: table[0].slice(1),
		rows: table.slice(1),
		violations: pick(VIOLATION[lang]).map((m) => m[1]),
		notes: new Map(pick(/^- (※\d+'?): (.+)$/).map((m) => [m[1], m[2]])),
	};
}

/**
 * セルの表記から段階コードを決める
 * @param {string} raw - セルの表記（例: `NG（※5）`）
 * @param {'JP'|'EN'} lang - 言語
 * @returns {string|null} `LEVELS` のキー。注釈参照だけのセル（例: `※9`）は null
 * @throws {Error} どの段階にも注釈参照にも当たらない表記
 */
function levelOf(raw, lang) {
	const hit = Object.keys(LEVELS).find((code) => raw.startsWith(LEVELS[code][lang]));
	if (hit) return hit;
	if (/^※\d+'?$/.test(raw)) return null;
	throw new Error(`guideline の表に未知の表記があります: "${raw}"（${lang}）`);
}

/**
 * 作品カタログの各作品を、表の列（シリーズのグループ）へ割り当てる
 * @description 列見出しが作品の `Title_JP` を含めばその列。どの列にも無い作品は「その他」列へ送る
 *   （見出しが「その他（… ほか）」と明示しているため）。
 * @param {string[]} head - 日本語版の列見出し
 * @returns {Record<string, number>} 作品キー（`#Works_*`）→ 列 index
 * @throws {Error} 1 作品が複数列に当たる / 「その他」列が無い
 */
function mapWorksToGroups(head) {
	const works = JSON.parse(fs.readFileSync(path.join(repoRoot, 'data/db_meta.json'), 'utf8')).CreationWorks;
	const others = head.findIndex((h) => h.startsWith('その他'));
	if (others < 0) throw new Error('guideline の表に「その他」列が見つかりません');
	// 非公開作品（Works_Hidden）は載せない。未掲載の作品は利用側でも「その他」列として扱える
	const visible = Object.entries(works).filter(([, work]) => work.Works_Hidden !== true);
	return Object.fromEntries(
		visible.map(([key, work]) => {
			// Title_JP は改行区切りで複数タイトルを持つことがある（運命線狐の記録 / フィジカル9）
			const titles = String(work.Title_JP ?? '').split('\n').filter(Boolean);
			const hits = head.flatMap((h, i) => (titles.some((t) => h.includes(t)) ? [i] : []));
			if (hits.length > 1) throw new Error(`${key} が複数の列に当たります: ${hits.join(', ')}`);
			return [key, hits[0] ?? others];
		})
	);
}

/**
 * ガイドラインから宣言オブジェクトを組み立てる
 * @returns {{policy: object, langDiffs: string[]}} `langDiffs` は日英で段階が食い違うセルの説明
 * @throws {Error} 日英で行数・列数・違反行為の数が合わない / 未知の表記
 */
export function buildAiContentPolicy() {
	const jp = parseGuideline('guideline.md', 'JP');
	const en = parseGuideline('guideline.en.md', 'EN');
	const shape = (g) => [g.head.length, g.rows.length, g.violations.length, g.notes.size].join('/');
	if (shape(jp) !== shape(en) || !jp.violations.length || !jp.rows.length) {
		throw new Error(`guideline の日英で構造が合いません（列/行/違反行為/注釈: JP ${shape(jp)} / EN ${shape(en)}）`);
	}

	const langDiffs = [];
	const Items = jp.rows.map((row, r) => {
		const cells = row.slice(1).map((raw, c) => {
			const rawEN = en.rows[r][c + 1];
			const [level, levelEN] = [levelOf(raw, 'JP'), levelOf(rawEN, 'EN')];
			if (level === levelEN) return { level, raw };
			// 日英で食い違うセルは厳しい側を採る。表記（Raw）も採った側のものにそろえる
			const useEN = STRICTNESS.indexOf(levelEN) > STRICTNESS.indexOf(level);
			langDiffs.push(`${row[0]} × ${jp.head[c]}: JP "${raw}" / EN "${rawEN}" → ${useEN ? 'EN' : 'JP'} を採用`);
			return useEN ? { level: levelEN, raw: rawEN } : { level, raw };
		});
		return {
			Label_JP: row[0],
			Label_EN: en.rows[r][0],
			Levels: cells.map((cell) => cell.level),
			Raw: cells.map((cell) => cell.raw),
		};
	});

	const works = mapWorksToGroups(jp.head);
	const policy = {
		$comment:
			'tools/build-ai-content-policy.mjs が guideline.md（正本）/ guideline.en.md から生成する。手で編集しない（npm run content-policy:write）。' +
			' 内容面の制限だけを表し、AI 利用そのものの可否（AI_Optout 系）とは別軸。' +
			' Violations は全作品共通の禁止。Items[].Levels は Groups と同じ並びで、作品の列は Works で引く。' +
			' Levels が null のセルは注釈だけで段階の記載が無いもの（Raw の ※ を Notes で引く）。' +
			' 日英で段階が食い違うセルは厳しい側を採り、Raw も採った側の表記にしている。',
		Source: { JP: 'guideline.md', EN: 'guideline.en.md', Updated: jp.updated },
		Levels: LEVELS,
		Violations: jp.violations.map((text, i) => ({ No: i + 1, Text_JP: text, Text_EN: en.violations[i] })),
		Groups: jp.head.map((label, i) => ({ Label_JP: label, Label_EN: en.head[i] })),
		Items,
		Notes: [...jp.notes].map(([ref, text]) => ({ Ref: ref, Text_JP: text, Text_EN: en.notes.get(ref) ?? null })),
		Works: works,
	};
	return { policy, langDiffs };
}

/**
 * 宣言オブジェクトを JSON 文字列にする（表の 1 行 = 1 行。guideline の表と見比べやすくするため）
 * @param {object} policy - `buildAiContentPolicy().policy`
 * @returns {string} LF 終端の JSON
 */
function serialize(policy) {
	const body = Object.entries(policy).map(([key, value]) => {
		const text = Array.isArray(value)
			? `[\n${value.map((row) => `    ${JSON.stringify(row)}`).join(',\n')}\n  ]`
			: JSON.stringify(value, null, 2).replace(/\n/g, '\n  ');
		return `  ${JSON.stringify(key)}: ${text}`;
	});
	return `{\n${body.join(',\n')}\n}\n`;
}

/**
 * コミット済みの生成物が、いまの guideline から作った内容と一致するか
 * @description 整形の違いで誤検知しないよう、パースした内容どうしで比べる。
 * @param {object} policy - 期待する内容
 * @returns {boolean} 一致すれば true
 */
export function isUpToDate(policy) {
	const file = path.join(repoRoot, OUT);
	return fs.existsSync(file) && JSON.stringify(JSON.parse(fs.readFileSync(file, 'utf8'))) === JSON.stringify(policy);
}

// CLI として実行されたときだけ動かす（テストからの import では何もしない）
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	const { policy, langDiffs } = buildAiContentPolicy();
	const count = (code) => policy.Items.flatMap((item) => item.Levels).filter((level) => level === code).length;
	console.log(
		`違反行為 ${policy.Violations.length} 件 / 項目 ${policy.Items.length} × 列 ${policy.Groups.length}` +
			`（${[...Object.keys(LEVELS), null].map((code) => `${code ?? '注釈のみ'} ${count(code)}`).join(' / ')}）`
	);
	for (const diff of langDiffs) console.warn(`[日英差異] ${diff}`);

	if (process.argv.includes('--write')) {
		fs.writeFileSync(path.join(repoRoot, OUT), serialize(policy), 'utf8');
		console.log(`${OUT} を書き出しました`);
	} else {
		console.log(isUpToDate(policy) ? `${OUT} は最新です` : `${OUT} は guideline と一致しません（--write で再生成）`);
	}
}
