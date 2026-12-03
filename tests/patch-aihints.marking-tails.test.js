/**
 * tools/patch-aihints.mjs の構造由来ビルダーが、尻尾の分岐内訳と「番号の印字なし」を出すことのテスト
 *
 * @description
 *   生成記録の振り返り（2026-12-03）で見つかった 2 点を固定する。
 *     - `--resync-structural` / `--apply-appearancedetail` の経路では尻尾が "branching fox 8 tails" だけになり、
 *       上下の房の分け方（Branches）が AIHints に出ていなかった。
 *     - corefolder の番号位置が未宣言のとき NLD に `TODO: marking placement` が残る。作者が「この形態では
 *       番号が描かれていない」と確認した場合に、それを宣言して TODO を消す手段が無かった。
 */

import { describe, it, expect } from 'vitest';

import {
    buildAihintsFromAppearanceDetail,
    buildCorefolderMarkingClause,
    isNoNumberMarkingPhrase,
    resyncStructuralAihints,
    computeStructuralSourceHash,
    loadMergedVarsDef,
} from '../tools/patch-aihints.mjs';

const varsDef = loadMergedVarsDef('NumberTales');

const HAIR = {
    Formation: null,
    BodyPart: ['#BodyPart_Hair'],
    DesignElement: '#Element_Motif',
    Attrs: [{ AttrLabel: '#DesignAttr_Overview', value_JP: '茶色の長髪', value_EN: 'long brown hair' }],
};

const NO_MARK_COREFOLDER = {
    Formation: 'corefolder',
    BodyPart: null,
    Laterality: null,
    DesignElement: '#Element_NumberMark',
    Attrs: [
        {
            AttrLabel: '#DesignAttr_Overview',
            value_JP: 'この形態では番号の印字なし',
            value_EN: 'no number marking on the body in this form',
        },
    ],
};

const HUMANOID_MARK = {
    Formation: 'humanoid',
    BodyPart: ['#BodyPart_Shoulder'],
    Laterality: '#Lat_Left',
    DesignElement: '#Element_NumberMark',
    Attrs: [{ AttrLabel: '#DesignAttr_Position', value_JP: '左肩', value_EN: 'left shoulder' }],
};

function makeRecord(overrides = {}) {
    return {
        Num: 58,
        Height_cm: 149,
        TailsUnit: [
            {
                TailShapeType: '#TailShapeType_FoxBranched',
                Count: 8,
                Branches: [
                    { Laterality: '#Lat_Upper', TailCount: 5, ClusterCount: 2 },
                    { Laterality: '#Lat_Lower', TailCount: 3, ClusterCount: 1 },
                ],
            },
        ],
        AppearanceDetail: [HUMANOID_MARK, HAIR, NO_MARK_COREFOLDER],
        ...overrides,
    };
}

describe('尻尾の分岐内訳', () => {
    it('Branches に本数と房数があれば silhouette_features に内訳を足す', () => {
        const { aihints } = buildAihintsFromAppearanceDetail(makeRecord(), varsDef);
        const sf = aihints.common.silhouette_features;
        expect(sf).toContain('branching fox 8 tails');
        expect(sf).toContain(
            'exactly 8 tails total: Upper: 5 tails in 2 clusters, Lower: 3 tails in 1 cluster, no more no less',
        );
        // 尾の基本記述の直後に置く
        expect(sf.indexOf('branching fox 8 tails') + 1).toBe(sf.findIndex(s => s.startsWith('exactly 8')));
    });

    it('分岐の無い尻尾には内訳を足さない', () => {
        const record = makeRecord({ TailsUnit: [{ TailShapeType: '#TailShapeType_Fox', Count: 4 }] });
        const { aihints } = buildAihintsFromAppearanceDetail(record, varsDef);
        expect(aihints.common.silhouette_features.some(s => /^exactly /.test(s))).toBe(false);
    });
});

describe('番号の印字なし', () => {
    it('「印字なし」の宣言を判定する', () => {
        expect(isNoNumberMarkingPhrase('no number marking on the body in this form')).toBe(true);
        expect(isNoNumberMarkingPhrase('left shoulder, red')).toBe(false);
    });

    it('位置の宣言・印字なし・未宣言で NLD の句を分ける', () => {
        expect(buildCorefolderMarkingClause(1, ['left chest, red'])).toBe("with the number '1' marking (left chest, red)");
        expect(buildCorefolderMarkingClause(58, ['no number marking on the body in this form'])).toBe(
            'with no number identifier printed on the body',
        );
        expect(buildCorefolderMarkingClause(58, [])).toContain('TODO: marking placement');
    });

    it('corefolder の NLD から TODO が消える', () => {
        const { aihints } = buildAihintsFromAppearanceDetail(makeRecord(), varsDef);
        const nld = aihints.forms.corefolder.natural_language_description;
        expect(nld).toContain('with no number identifier printed on the body');
        expect(nld).not.toContain('TODO');
    });

    it('再同期は NLD の番号 TODO だけを差し替え、手で書いた部分は残す', () => {
        const record = makeRecord();
        const aihints = {
            common: { identity_tags: [], silhouette_features: [] },
            forms: {
                corefolder: {
                    ai_tags: ['corefolder form'],
                    natural_language_description:
                        "Corefolder form: a spherical cushion-like body in HUMAN WORDING, with the number '58' TODO: marking placement for #58.",
                },
            },
        };
        const { aihints: out } = resyncStructuralAihints(aihints, record, varsDef);
        expect(out.forms.corefolder.natural_language_description).toBe(
            'Corefolder form: a spherical cushion-like body in HUMAN WORDING, with no number identifier printed on the body.',
        );
    });

    it('番号が未宣言なら NLD の TODO を残す（推測で埋めない）', () => {
        const record = makeRecord({ AppearanceDetail: [HAIR, { ...HAIR, Formation: 'corefolder' }] });
        const nld = "Corefolder form: a spherical cushion-like body in X, with the number '58' TODO: marking placement for #58.";
        const { aihints: out } = resyncStructuralAihints(
            { common: {}, forms: { corefolder: { natural_language_description: nld } } }, record, varsDef,
        );
        expect(out.forms.corefolder.natural_language_description).toBe(nld);
    });
});

describe('--force-resync', () => {
    it('ハッシュが同じでも force なら作り直し、出力が同じなら書き換えない', () => {
        const record = makeRecord();
        const first = resyncStructuralAihints({ common: {}, forms: {} }, record, varsDef, { today: '2026-01-01' }).aihints;
        expect(first._meta.structuralSourceHash).toBe(computeStructuralSourceHash(record));

        // 通常の再同期はハッシュ一致でスキップする
        expect(resyncStructuralAihints(first, record, varsDef).skipped).toBe(true);

        // force でも出力が変わらなければ changed: false（日付だけの差分を作らない）
        const forced = resyncStructuralAihints(first, record, varsDef, { force: true, today: '2026-02-02' });
        expect(forced.skipped).toBe(false);
        expect(forced.changed).toBe(false);

        // ビルダー変更を模して内訳を消しておくと、force で戻る
        const stale = JSON.parse(JSON.stringify(first));
        stale.common.silhouette_features = stale.common.silhouette_features.filter(s => !s.startsWith('exactly'));
        stale._meta.structuralEntries['common.silhouette_features'] =
            stale._meta.structuralEntries['common.silhouette_features'].filter(s => !s.startsWith('exactly'));
        expect(resyncStructuralAihints(stale, record, varsDef).skipped).toBe(true);
        const fixed = resyncStructuralAihints(stale, record, varsDef, { force: true });
        expect(fixed.changed).toBe(true);
        expect(fixed.aihints.common.silhouette_features.some(s => s.startsWith('exactly 8 tails total:'))).toBe(true);
    });
});
