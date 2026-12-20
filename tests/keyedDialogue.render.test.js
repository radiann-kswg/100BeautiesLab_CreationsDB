/**
 * [keyedDialogue.render.test.js] - キー付き台詞リストの整形テスト
 *
 * - `lib/basic-renders/keyedDialogue.js` の `formatKeyedDialogueItem()` / `isKeyedDialogueListType()`
 * - 既存 `ConversationPattern.DialogueExamples`（キー無し）の出力が変わらないこと（回帰）
 * - `$Def_TouchReaction` / `$Def_MotifCommentary` のキー接頭辞が辞書ラベルで解決されること
 *
 * 実データの `db_meta.json` / `db_type.json` を読むので、`$dict` 名や `$display.role` の宣言が
 * 崩れた場合もここで落ちる。
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readMetaSync } from '../pkg/nodejs/vars-def.mjs';

import '../lib/wrapper-common.js';
import '../lib/basic-renders/type-common.js';
import '../lib/basic-renders/def-object-common.js';
import '../lib/basic-renders/keyedDialogue.js';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const load = (relPath) => JSON.parse(readFileSync(join(repoRoot, relPath), 'utf8'));

const globalMeta = readMetaSync(join(repoRoot, 'data/db_meta.json'));
const globalType = load('data/db_type.json');
const workMeta = readMetaSync(join(repoRoot, 'data/Works_NumberTales/DataBases/db_meta.json'));
const workType = load('data/Works_NumberTales/DataBases/db_type.json');

/** UI の `metaForLookup` 相当（グローバル + 作品の `$VarsDef` を浅く合成した形） */
const metaForLookup = {
	...globalMeta,
	...workMeta,
	General: {
		...globalMeta.General,
		...workMeta.General,
		$VarsDef: { ...globalMeta.General.$VarsDef, ...workMeta.General.$VarsDef }
	}
};

const K = globalThis.KeyedDialogueRenderer;

/** schema から実際の `$type` を引く（宣言と乖離したテストにならないように） */
const conversationPattern = globalType.$DefType.find((e) => e?.hashTag === 'ConversationPattern');
const childType = (hashTag) => conversationPattern.$type.find((e) => e?.hashTag === hashTag)?.$type;
const DIALOGUE_TYPE = childType('DialogueExamples');
const TOUCH_TYPE = childType('TouchReactions');
const MOTIF_TYPE = workType.$DefType
	.find((e) => e?.hashTag === 'NumerospecStats')?.$type
	.find((e) => e?.hashTag === 'MotifCommentaries')?.$type;

/**
 * `buildObjectChildBlocks` が組み立てる context を再現して 1 要素を整形する
 * @param {any} item
 * @param {string} schemaType
 * @param {string} pageLang
 * @returns {string}
 */
const format = (item, schemaType, pageLang = 'jp') => K.formatKeyedDialogueItem(item, {
	pageLang,
	schemaType,
	workMeta: metaForLookup,
	globalDefType: globalType,
	fallbackFormat: () => ''
});

describe('keyedDialogue: schema 宣言の前提', () => {
	it('ConversationPattern に DialogueExamples と TouchReactions が並んでいる', () => {
		expect(DIALOGUE_TYPE).toContain('#Dialogue');
		expect(TOUCH_TYPE).toBe('$Def_TouchReaction[]|#Null');
	});

	it('NumerospecStats に MotifCommentaries が宣言されている', () => {
		expect(MOTIF_TYPE).toBe('$Def_MotifCommentary[]|#Null');
	});

	it('台詞リスト型だけを整形対象と判定する', () => {
		const ctx = { workMeta: metaForLookup, globalDefType: globalType };
		expect(K.isKeyedDialogueListType(DIALOGUE_TYPE, ctx)).toBe(true);
		expect(K.isKeyedDialogueListType(TOUCH_TYPE, ctx)).toBe(true);
		expect(K.isKeyedDialogueListType(MOTIF_TYPE, ctx)).toBe(true);

		// 台詞ではない構造型・非配列の `#Dialogue` は対象外（既存表示を巻き込まない）
		expect(K.isKeyedDialogueListType('$Def_Faction[]', ctx)).toBe(false);
		expect(K.isKeyedDialogueListType('#Dialogue', ctx)).toBe(false);
		expect(K.isKeyedDialogueListType('#Summary[]|#Null', ctx)).toBe(false);
		expect(K.isKeyedDialogueListType(undefined, ctx)).toBe(false);
	});
});

describe('keyedDialogue: DialogueExamples（キー無し）の回帰', () => {
	it('生文字列はページ言語に合う方だけ残す', () => {
		expect(format('こんにちは', DIALOGUE_TYPE, 'jp')).toBe('こんにちは');
		expect(format('こんにちは', DIALOGUE_TYPE, 'en')).toBe('');
		expect(format('Hello', DIALOGUE_TYPE, 'en')).toBe('Hello');
		expect(format('Hello', DIALOGUE_TYPE, 'jp')).toBe('');
	});

	it('bilingual 要素は本文（補足）の形で出す', () => {
		const item = { value_JP: 'やあ', value_EN: 'Hi', about_JP: '初対面', about_EN: 'First meeting' };
		expect(format(item, DIALOGUE_TYPE, 'jp')).toBe('やあ（初対面）');
		expect(format(item, DIALOGUE_TYPE, 'en')).toBe('Hi (First meeting)');
	});

	it('移行途上の `{ value }` 形式は日本語文字の有無で振り分ける', () => {
		expect(format({ value: 'やあ' }, DIALOGUE_TYPE, 'jp')).toBe('やあ');
		expect(format({ value: 'やあ' }, DIALOGUE_TYPE, 'en')).toBe('');
		expect(format({ value: 'Hi' }, DIALOGUE_TYPE, 'en')).toBe('Hi');
	});

	it('英訳が無い要素は英語ページで出さない', () => {
		expect(format({ value_JP: 'やあ' }, DIALOGUE_TYPE, 'en')).toBe('');
	});

	it('hideText は整形せず呼び出し側の表示へ委ねる', () => {
		expect(format({ hideText: '非公開' }, DIALOGUE_TYPE, 'jp')).toBe('');
	});
});

describe('keyedDialogue: TouchReactions（$Def_TouchReaction）', () => {
	const item = {
		Action: 'pat',
		value_JP: 'ふや…、くすぐったいな。',
		value_EN: 'Nnh… that tickles.',
		about_JP: '照れている時',
		about_EN: 'When bashful'
	};

	it('行為コードを辞書ラベルへ解決して接頭辞にする', () => {
		expect(format(item, TOUCH_TYPE, 'jp')).toBe('なでる：ふや…、くすぐったいな。（照れている時）');
		expect(format(item, TOUCH_TYPE, 'en')).toBe('Pat: Nnh… that tickles. (When bashful)');
	});

	it('辞書に無いコードは生値のまま接頭辞にする', () => {
		expect(format({ ...item, Action: 'unknownAction' }, TOUCH_TYPE, 'jp'))
			.toBe('unknownAction：ふや…、くすぐったいな。（照れている時）');
	});

	it('キー項目が空なら接頭辞を付けない', () => {
		expect(format({ value_JP: 'ふや…' }, TOUCH_TYPE, 'jp')).toBe('ふや…');
	});

	// ページ言語の既定は 'mix'（和英併記）。本文は既存の DialogueExamples と同じく JP 優先で 1 本だけ出るため、
	// 接頭辞も JP へ寄せて 1 行の言語を揃える（辞書ラベル既定の `JP / EN` 併記はここでは使わない）
	it('mix（和英併記）では接頭辞を JP へ寄せて本文と言語を揃える', () => {
		const item = { Action: 'pat', value_JP: 'ふや…', value_EN: 'Nnh…' };
		const text = K.formatKeyedDialogueItem(item, {
			pageLang: 'mix',
			schemaType: TOUCH_TYPE,
			workMeta: metaForLookup,
			globalDefType: globalType,
			fallbackFormat: (it2) => it2.value_JP
		});
		expect(text).toBe('なでる：ふや…');
		expect(text).not.toContain('Pat');
	});
});

describe('keyedDialogue: MotifCommentaries（$Def_MotifCommentary）', () => {
	it('辞書ラベルと TopicValue を連結する（JP は詰め、EN は半角スペース）', () => {
		const item = {
			Topic: 'LifePath',
			TopicValue: 3,
			value_JP: '3は表現と喜びの数だよ。',
			value_EN: '3 is the number of expression and joy.'
		};
		expect(format(item, MOTIF_TYPE, 'jp')).toBe('ライフパス3：3は表現と喜びの数だよ。');
		expect(format(item, MOTIF_TYPE, 'en')).toBe('Life Path 3: 3 is the number of expression and joy.');
	});

	it('TopicValue が無ければラベルだけを接頭辞にする', () => {
		const item = { Topic: 'Angel', value_JP: 'エンジェルナンバーは合図だよ。' };
		expect(format(item, MOTIF_TYPE, 'jp')).toBe('エンジェルナンバー：エンジェルナンバーは合図だよ。');
	});

	it('本文が空なら接頭辞だけの行を作らない', () => {
		expect(format({ Topic: 'LifePath', TopicValue: 3 }, MOTIF_TYPE, 'jp')).toBe('');
	});
});

describe('keyedDialogue: 評価（TopicRank / role dialogueRank）', () => {
	it('$Def_MotifCommentary に評価の子要素が宣言されている', () => {
		const def = globalMeta.General.$VarsDef.$Def_MotifCommentary.$DefType;
		const rank = def.find((e) => e?.$display?.role === 'dialogueRank');
		expect(rank?.hashTag).toBe('TopicRank');
		expect(rank?.$type).toContain('$EnumDef_Rank');
	});

	it('本文が空でも評価があればキー［評価］の行を出す', () => {
		const item = { Topic: 'LifePath', TopicValue: 3, TopicRank: { Rank: 'S' } };
		expect(format(item, MOTIF_TYPE, 'jp')).toBe('ライフパス3［S］');
		expect(format(item, MOTIF_TYPE, 'en')).toBe('Life Path 3 [S]');
	});

	it('本文と補足があれば評価付きの見出しへ連結する', () => {
		const item = {
			Topic: 'LifePath',
			TopicValue: 3,
			TopicRank: { Rank: 'A' },
			value_JP: '本文',
			about_JP: '補足'
		};
		expect(format(item, MOTIF_TYPE, 'jp')).toBe('ライフパス3［A］：本文（補足）');
	});

	it('hideText でマスクした評価は辞書ラベルで出す', () => {
		const item = { Topic: 'LifePath', TopicValue: 3, TopicRank: { Rank: { hideText: '判定不能' } } };
		expect(format(item, MOTIF_TYPE, 'jp')).toBe('ライフパス3［判定不能］');
		expect(format(item, MOTIF_TYPE, 'en')).toBe('Life Path 3 [Unjudgeble]');
	});

	// 実画面の fallbackFormat は formatValueForDisplay 経由で同じ wrapper を呼び直し、見出しを返す
	it('mix（和英併記）で本文なしの評価は見出しを二重に付けない', () => {
		const item = { Topic: 'LifePath', TopicValue: 3, TopicRank: { Rank: 'S' } };
		const reentrant = (it2) => K.formatKeyedDialogueItem(it2, {
			pageLang: 'jp',
			schemaType: MOTIF_TYPE,
			workMeta: metaForLookup,
			globalDefType: globalType,
			fallbackFormat: () => ''
		});
		const text = K.formatKeyedDialogueItem(item, {
			pageLang: 'mix',
			schemaType: MOTIF_TYPE,
			workMeta: metaForLookup,
			globalDefType: globalType,
			fallbackFormat: reentrant
		});
		expect(text).toBe('ライフパス3［S］');
	});

	it('評価も本文も無ければ行を作らない', () => {
		expect(format({ Topic: 'LifePath', TopicValue: 3, TopicRank: null }, MOTIF_TYPE, 'jp')).toBe('');
	});
});

describe('keyedDialogue: 会話シーンの台詞（$Def_SceneLine, #51）', () => {
	const sceneType = load('data/Works_NumberTales/References/db_type.json');
	const LINES_TYPE = sceneType.$DefType.find((e) => e?.hashTag === 'Lines')?.$type;

	// 架空の話し手（公開 DB のキャラクターではない）
	const speakerA = { _DB: 'Primary', Num: 'test-a', label_JP: 'テストA', label_EN: 'Test A' };

	it('Lines は台詞リスト型として判定される', () => {
		expect(LINES_TYPE).toBe('$Def_SceneLine[]|#Null');
		expect(K.isKeyedDialogueListType(LINES_TYPE, { workMeta: metaForLookup, globalDefType: globalType })).toBe(true);
	});

	it('話し手のラベルをページ言語で接頭辞にする', () => {
		const item = { Speaker: speakerA, value_JP: 'こんにちは', value_EN: 'Hello' };
		expect(format(item, LINES_TYPE, 'jp')).toBe('テストA：こんにちは');
		expect(format(item, LINES_TYPE, 'en')).toBe('Test A: Hello');
	});

	it('ラベルが片方しか無ければもう一方を使い、無ければ参照キーの値を使う', () => {
		expect(format({ Speaker: { _DB: 'Primary', Num: 'test-a', label_JP: 'テストA' }, value_EN: 'Hi' }, LINES_TYPE, 'en')).toBe('テストA: Hi');
		expect(format({ Speaker: { _DB: 'Primary', Num: 'test-a' }, value_JP: 'やあ' }, LINES_TYPE, 'jp')).toBe('test-a：やあ');
	});

	it('話し手が無い台詞は接頭辞を付けない', () => {
		expect(format({ value_JP: '（静寂）' }, LINES_TYPE, 'jp')).toBe('（静寂）');
	});

	it('未訳の台詞も表示し、複合インデックスしかない話し手を識別する', () => {
		const speaker = { _DB: 'PrimaryDealer', Card: { Suit: 'Major', SuitNum: 0 } };
		expect(format({ Speaker: speaker, value_EN: 'fixture' }, LINES_TYPE, 'jp')).toBe('Major/0：fixture');
		expect(format({ Speaker: { _DB: 'Primary', Num: 8 }, value_JP: 'fixture' }, LINES_TYPE, 'jp')).toBe('8：fixture');
		expect(format({ Speaker: speakerA, value_JP: 'fixture' }, LINES_TYPE, 'en')).toBe('Test A: fixture');
	});
});
