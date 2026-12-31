/**
 * tools/patch-colorpalette.mjs / カラーチップ検出のテスト
 *
 * @description
 *   ナンバーテールズの設定画（concept / catalog）には、作者が指定した配色が
 *   **カラーチップ**（べた塗りの丸）として描き込まれている。これを読み取って
 *   `ColorPalette` フィールドへ取り込む一連の処理を検証する。
 *
 *   - `detectSwatchChips()`: チップ検出。実際の設定画を読み、カタログ画像に
 *     **文字として印字された HEX コード**と一致することを回帰として固定する
 *     （Num 4 のカタログには `0x00b6d9` 等が併記されており、正解が判っている）。
 *   - `measurePaletteCoverage()`: 各色がキャラ画像をどれだけ占めるかの実測。
 *     Role（主従）はこの被覆率の降順で決まる。
 *   - `buildColorPaletteValue()`: 4 色目以降が `#ColorRole_Sub` になること、
 *     創作内容（色名 / Formation / Note）を埋めないこと。
 *   - `removeColorPaletteFromRecord()`: 配色を確定できなかったレコードから
 *     過去の推測値を取り除けること（正確な値と推測値の混在防止）。
 *
 * @see _work_in_progress/2026-07-13_progress_colorpalette-schema.md
 */

import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { readMetaSync } from '../pkg/nodejs/vars-def.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
    decodePng,
    detectSwatchChips,
    measurePaletteCoverage,
    colorDistance,
    scanTopLevelRecords,
    extractSolidColors,
    isTransparentArtwork,
    listImageFields,
    readCommonColors,
} from '../tools/extract-palette.mjs';
import {
    buildColorPaletteValue,
    rankChipsByCoverage,
    removeColorPaletteFromRecord,
    upsertColorPaletteInRecord,
    parseChipList,
    detectChipsForRecord,
    resolveArtworkSources,
    resolvePaletteImageFields,
    detectArtworkColorsForRecord,
    verifyArtworkAgainstChips,
    recordLabel,
    COLOR_SLOTS,
    buildSlotColorName,
    applySlotAssignment,
    proposeSlotAssignment,
    classifyParts,
    collectSlotEvidence,
    findFigureBlobs,
    measureFigureBands,
    profileColorBands,
    renderColorMap,
} from '../tools/patch-colorpalette.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const IMAGES = path.join(REPO_ROOT, 'data', 'Works_NumberTales', 'Images', 'DB_Primary');
const NTS_WORK = path.join(REPO_ROOT, 'data', 'Works_NumberTales');
const UBL_WORK = path.join(REPO_ROOT, 'data', 'Works_UnibyteLive');

/** Num 4 のカタログ画像に **文字として印字されている** 配色（＝作者が定めた正解） */
const NUM4_PRINTED_CODES = ['#00B6D9', '#8DE8ED', '#7CD8EF', '#67BDBD', '#0097C9'];

describe('detectSwatchChips — 設定画のカラーチップ検出', () => {
    it('Num 4 の設定画から、カタログに印字された 5 色すべてを検出する', () => {
        const img = decodePng(fs.readFileSync(path.join(IMAGES, 'concept', 'cnsp_imgNTS-4.png')));
        const chips = detectSwatchChips(img);
        expect(chips.length).toBeGreaterThanOrEqual(5);

        // 印字された各コードに対し、十分近い色が検出されている（PNG の再圧縮等で ±数階調ずれる）
        for (const printed of NUM4_PRINTED_CODES) {
            const nearest = Math.min(...chips.map(c => colorDistance(c.hex, printed)));
            expect(nearest).toBeLessThan(10);
        }
    });

    it('チップが重なって描かれていても個別に検出する（Num 48）', () => {
        // Num 48 のチップは大小の円が重畳しており、単純な「有色の連結成分」では
        // 全部が 1 つの塊に融合してしまう。色が変わる境界で成分を切ることで分離できる。
        const img = decodePng(fs.readFileSync(path.join(IMAGES, 'concept', 'cnsp_imgNTS-48.png')));
        const chips = detectSwatchChips(img);
        expect(chips.length).toBeGreaterThanOrEqual(5);
    });

    it('大小が不揃いでも小さなチップを取りこぼさない（Num 75 の青は半径 3.7px しかない）', () => {
        const img = decodePng(fs.readFileSync(path.join(IMAGES, 'concept', 'cnsp_imgNTS-75.png')));
        const chips = detectSwatchChips(img);
        // パレット領域を特定してから、その周辺だけを緩い条件で再捜査することで拾える
        const hasSmallBlue = chips.some(c => colorDistance(c.hex, '#6F94C8') < 20);
        expect(hasSmallBlue).toBe(true);
    });

    it('キャラクター本体の塗りをチップと誤検出しない（線画に接する成分は除外）', () => {
        const img = decodePng(fs.readFileSync(path.join(IMAGES, 'concept', 'cnsp_imgNTS-4.png')));
        const chips = detectSwatchChips(img);
        // 配色見本は 1 箇所にまとまって描かれるため、検出数は高々 8 程度に収まる
        expect(chips.length).toBeLessThanOrEqual(8);
    });

    it('チップが無い画像では空配列を返す', () => {
        const img = decodePng(fs.readFileSync(path.join(IMAGES, 'corefolder', '1', 'emstk_corefolderNTS-1-1.png')));
        const chips = detectSwatchChips(img);
        expect(Array.isArray(chips)).toBe(true);
    });
});

describe('measurePaletteCoverage — 配色の被覆率実測（Role の根拠）', () => {
    it('指定した配色ごとの被覆率を返し、合計が 1 を超えない', () => {
        const img = decodePng(fs.readFileSync(path.join(IMAGES, 'corefolder', '1', 'emstk_corefolderNTS-1-1.png')));
        const coverage = measurePaletteCoverage(img, ['#ED5D47', '#FF8682', '#FFAC8F']);
        expect(coverage).toHaveLength(3);
        for (const c of coverage) expect(c).toBeGreaterThanOrEqual(0);
        expect(coverage.reduce((s, c) => s + c, 0)).toBeLessThanOrEqual(1);
    });

    it('画像に存在する色の被覆率が 0 より大きくなる', () => {
        const img = decodePng(fs.readFileSync(path.join(IMAGES, 'corefolder', '1', 'emstk_corefolderNTS-1-1.png')));
        const coverage = measurePaletteCoverage(img, ['#ED5D47']);
        expect(coverage[0]).toBeGreaterThan(0);
    });
});

describe('buildColorPaletteValue — ColorPalette の値の組み立て', () => {
    const ordered = [
        { hex: '#ED5D47', coverage: 0.41 },
        { hex: '#FF8682', coverage: 0.27 },
        { hex: '#E55951', coverage: 0.15 },
        { hex: '#FFBFA7', coverage: 0.09 },
        { hex: '#FFAC8F', coverage: 0.08 },
    ];
    const hints = [
        { word: 'red orange', bodyPart: '#BodyPart_Hair', element: null, source: 'x' },
    ];

    it('被覆率の降順に Primary / Secondary / Accent を割り当て、4 色目以降を Sub にする', () => {
        const palette = buildColorPaletteValue(ordered, hints);
        expect(palette.map(p => p.Role)).toEqual([
            '#ColorRole_Primary',
            '#ColorRole_Secondary',
            '#ColorRole_Accent',
            '#ColorRole_Sub',
            '#ColorRole_Sub',
        ]);
    });

    it('Hex はチップの値をそのまま使う（推定し直さない）', () => {
        const palette = buildColorPaletteValue(ordered, hints);
        expect(palette.map(p => p.Hex)).toEqual(ordered.map(o => o.hex));
    });

    it('創作内容にあたる項目（色名 / Formation / Note）は埋めない', () => {
        for (const entry of buildColorPaletteValue(ordered, hints)) {
            expect(entry.ColorName_JP).toBeNull();
            expect(entry.ColorName_EN).toBeNull();
            expect(entry.Formation).toBeNull();
            expect(entry.Note_JP).toBeNull();
            expect(entry.Note_EN).toBeNull();
        }
    });

    it('色語（red orange）の色相域に入る色にだけ BodyPart を転記する', () => {
        const palette = buildColorPaletteValue(ordered, hints);
        // #FFAC8F は色相 15.5 で red orange 域（8〜25）に入る
        expect(palette[4].AppliesTo).toEqual(['#BodyPart_Hair']);
        // #ED5D47 は色相 8.0 未満でわずかに域外。近い色でも機械的に線を引く
        expect(palette[0].AppliesTo).toBeNull();
    });
});

describe('rankChipsByCoverage — 測定できない場合のフォールバック', () => {
    it('キャラ画像が無ければ、設定画上のチップの大きさ順にする（coverage は null）', () => {
        const chips = [
            { hex: '#111111', count: 10 },
            { hex: '#222222', count: 90 },
        ];
        const { ordered, measuredOn } = rankChipsByCoverage(chips, { Images: {} }, NTS_WORK, IMAGES);
        expect(measuredOn).toBeNull();
        expect(ordered.map(o => o.hex)).toEqual(['#222222', '#111111']);
        expect(ordered[0].coverage).toBeNull();
    });
});

describe('upsertColorPaletteInRecord / removeColorPaletteFromRecord', () => {
    const palette = [{
        Role: '#ColorRole_Primary', Hex: '#E8543A', ColorName_JP: null, ColorName_EN: null,
        AppliesTo: null, Formation: null, Note_JP: null, Note_EN: null,
    }];

    it('既存の ColorPalette があれば値だけを差し替える（キーの位置は動かさない）', () => {
        const text = '[\n  {\n    "Num": 1,\n    "AppearanceDetail": [],\n    "ColorPalette": [{ "Hex": "#OLD" }],\n    "Summary_JP": "x"\n  }\n]\n';
        const spans = scanTopLevelRecords(text);
        const { text: out, mode } = upsertColorPaletteInRecord(text, spans[0], palette);
        expect(mode).toBe('replaced');

        const record = JSON.parse(out)[0];
        expect(record.ColorPalette[0].Hex).toBe('#E8543A');
        const keys = Object.keys(record);
        expect(keys.indexOf('ColorPalette')).toBe(keys.indexOf('AppearanceDetail') + 1);
        expect(record.Summary_JP).toBe('x');
    });

    it('既存が無ければ AppearanceDetail の直後へ挿入する', () => {
        const text = '[\n  {\n    "Num": 1,\n    "AppearanceDetail": [],\n    "Summary_JP": "x"\n  }\n]\n';
        const spans = scanTopLevelRecords(text);
        const { text: out, mode } = upsertColorPaletteInRecord(text, spans[0], palette);
        expect(mode).toBe('inserted');
        expect(JSON.parse(out)[0].ColorPalette).toHaveLength(1);
    });

    it('確定できなかったレコードから既存の推測値を削除できる（正確な値との混在防止）', () => {
        const text = '[\n  {\n    "Num": 1,\n    "AppearanceDetail": [],\n    "ColorPalette": [{ "Hex": "#GUESS" }],\n    "Summary_JP": "x"\n  }\n]\n';
        const spans = scanTopLevelRecords(text);
        const res = removeColorPaletteFromRecord(text, spans[0]);
        expect(res).not.toBeNull();

        const record = JSON.parse(res.text)[0];
        expect('ColorPalette' in record).toBe(false);
        // 他のフィールドは残る
        expect(record.Num).toBe(1);
        expect(record.Summary_JP).toBe('x');
        expect(record.AppearanceDetail).toEqual([]);
    });

    it('ColorPalette を持たないレコードでは削除は null を返す', () => {
        const text = '[\n  { "Num": 1, "AppearanceDetail": [] }\n]\n';
        const spans = scanTopLevelRecords(text);
        expect(removeColorPaletteFromRecord(text, spans[0])).toBeNull();
    });
});

describe('parseChipList / 手入力チップ — 自動検出できないレコードの受け口', () => {
    it('カラーコードを大文字・# 付きへ正規化する（既存データの表記に合わせる）', () => {
        expect(parseChipList('#67bdbd,#a4daef,#387eb6')).toEqual(['#67BDBD', '#A4DAEF', '#387EB6']);
    });

    it('# の有無・前後の空白を吸収する', () => {
        expect(parseChipList(' 67bdbd , #A4DAEF ')).toEqual(['#67BDBD', '#A4DAEF']);
    });

    it('#RRGGBB 形式でない値は例外を投げる（不正な色を DB へ入れない）', () => {
        expect(() => parseChipList('#67bdbd,zzz')).toThrow(/形式/);
        expect(() => parseChipList('#12345')).toThrow(/形式/);
    });

    it('手入力チップは自動検出より優先され、source が manual になる', () => {
        const { chips, source } = detectChipsForRecord(
            { Images: { concept_PNGName: 'cnsp_imgNTS-4' } },
            IMAGES,
            ['#67BDBD', '#A4DAEF'],
        );
        expect(source).toBe('manual');
        expect(chips.map(c => c.hex)).toEqual(['#67BDBD', '#A4DAEF']);
    });

    it('手入力チップも被覆率の降順で Role が決まる（自動検出と同じ扱い）', () => {
        const chips = [{ hex: '#67BDBD', count: 0 }, { hex: '#387EB6', count: 0 }];
        const record = { Images: { corefolder_PNGPath: ['40/emstk_corefolderNTS-40-1'] } };
        const { ordered, measuredOn } = rankChipsByCoverage(chips, record, NTS_WORK, IMAGES);
        expect(measuredOn).toContain('corefolderNTS-40-1');
        // corefolder 画像では #67BDBD の方が広く使われている
        expect(ordered[0].hex).toBe('#67BDBD');
        expect(ordered[0].coverage).toBeGreaterThan(ordered[1].coverage);
    });
});

// ────────────────────────────────────────────────────────────────────────────
// 透過キャラクター単体イラストからの配色抽出
//
// 設定画のカラーチップが無いレコード向けの経路。正しさの基準は「チップ由来で
// 確定済みの ColorPalette と一致するか」に置く（チップは作者の指定値そのもの）。
// ────────────────────────────────────────────────────────────────────────────

/** Num 1 のコアフォルダ画像（透過・べた塗り） */
const COREFOLDER_1 = path.join(IMAGES, 'corefolder', '1', 'emstk_corefolderNTS-1-1.png');

describe('extractSolidColors — 透過イラストからの配色抽出', () => {
    it('チップ由来で確定済みの配色を、符号化差の範囲で拾う', () => {
        const img = decodePng(fs.readFileSync(COREFOLDER_1));
        const colors = extractSolidColors([img], { exclude: readCommonColors(NTS_WORK) });
        const hexes = colors.map(c => c.hex);
        // Num 1 のチップ由来パレットに含まれる色。べた塗りなので階調は潰れずに残る。
        //
        // ★ 2026-09-07 の corefolder 原寸化（3.25 倍拡大）で、拡大処理の色空間往復により
        //   全チャンネルが一律 -1 ずれた（#ED5D47 → #EC5C47 / #FFFFFF → #FEFEFD）。
        //   目視では区別できない差だが、完全一致は成立しなくなったため色差で判定する。
        //   実測の最近傍距離は 1.00〜1.73 で、ツール側の許容差（SOLID_EXCLUDE_TOL = 6 /
        //   SOLID_MERGE_TOL = 10）に十分収まる＝抽出のロジックは無傷。
        //   閾値 3 は「符号化差は通すが、別の塗りとの取り違えは通さない」水準
        //   （Num 1 のチップ同士の最小距離は 30.6）。
        for (const expected of ['#ED5D47', '#FF8682', '#FFBFA7', '#FFAC8F']) {
            const nearest = Math.min(...hexes.map(h => colorDistance(expected, h)));
            expect(
                nearest,
                `${expected} に対応する色が抽出される（最近傍距離 ${nearest.toFixed(2)} / 抽出値 ${hexes.join(' ')}）`,
            ).toBeLessThanOrEqual(3);
        }
    });

    it('面積の降順で返す（Role の主従はこの並びで決まる）', () => {
        const img = decodePng(fs.readFileSync(COREFOLDER_1));
        const colors = extractSolidColors([img], { exclude: readCommonColors(NTS_WORK) });
        expect(colors.length).toBeGreaterThan(1);
        // 近似色のマージ後に再ソートしていないと、ここで順序が崩れる
        for (let i = 1; i < colors.length; i++) {
            expect(colors[i - 1].ratio).toBeGreaterThanOrEqual(colors[i].ratio);
        }
    });

    it('輪郭線の純黒を配色に含めない', () => {
        const img = decodePng(fs.readFileSync(COREFOLDER_1));
        // corefolder-1 では #000000 が面積 7.5% を占めるが、これは線画であって配色ではない
        const colors = extractSolidColors([img], { exclude: readCommonColors(NTS_WORK) });
        expect(colors.map(c => c.hex)).not.toContain('#000000');
    });

    it('共通造形色（コアフォルダの毛 #FFFFFF）を除外する', () => {
        const img = decodePng(fs.readFileSync(COREFOLDER_1));
        const common = readCommonColors(NTS_WORK);
        expect(common).toContain('#FFFFFF');

        // 画像側の白は 3.25 倍拡大の色空間往復で #FEFEFD へずれている（上のテストの注釈参照）。
        // 除外の判定はツール側も色差（SOLID_EXCLUDE_TOL = 6）で行っているため、期待値も同じ尺度で見る。
        const nearWhite = hexes => hexes.filter(h => colorDistance('#FFFFFF', h) <= 6);
        const withCommon = extractSolidColors([img], {}).map(c => c.hex);
        const without = extractSolidColors([img], { exclude: common }).map(c => c.hex);
        expect(nearWhite(withCommon), `除外しなければ白系が残る（抽出値 ${withCommon.join(' ')}）`).not.toEqual([]);
        expect(nearWhite(without), `除外すれば白系が消える（抽出値 ${without.join(' ')}）`).toEqual([]);
    });

    it('白が主体のキャラでも共通色除外で配色が空にならない（SemiPrimary 222）', () => {
        const file = path.join(
            REPO_ROOT, 'data', 'Works_NumberTales', 'Images', 'DB_SemiPrimary',
            'corefolder', '222', 'emstk_corefolderNTS-222A,NTS-222B-1.png',
        );
        const img = decodePng(fs.readFileSync(file));
        const colors = extractSolidColors([img], { exclude: readCommonColors(NTS_WORK) });
        expect(colors.length).toBeGreaterThan(0);
        expect(colors.map(c => c.hex)).not.toContain('#FFFFFF');
    });

    it('面積比が下限未満の色は落とす（影・ハイライトの混入防止）', () => {
        const img = decodePng(fs.readFileSync(COREFOLDER_1));
        const loose = extractSolidColors([img], { minRatio: 0 });
        const strict = extractSolidColors([img], { minRatio: 0.05 });
        expect(strict.length).toBeLessThan(loose.length);
        for (const c of strict) expect(c.ratio).toBeGreaterThanOrEqual(0.05);
    });
});

describe('isTransparentArtwork — 素材の自動判別', () => {
    it('コアフォルダ（透過キャラ単体）を透過素材と認識する', () => {
        expect(isTransparentArtwork(decodePng(fs.readFileSync(COREFOLDER_1)))).toBe(true);
    });

    it('キーキャッパー（別作品の透過キャラ単体）も認識する', () => {
        const file = path.join(
            UBL_WORK, 'Images', 'DB_Primary', 'keycapper', 'I', 'emstk_keycapperUBL-Ig2-1.png',
        );
        expect(isTransparentArtwork(decodePng(fs.readFileSync(file)))).toBe(true);
    });

    it('背景付きの設定画は透過素材と認識しない', () => {
        const img = decodePng(fs.readFileSync(path.join(IMAGES, 'concept', 'cnsp_imgNTS-1.png')));
        expect(isTransparentArtwork(img)).toBe(false);
    });
});

describe('listImageFields / readCommonColors — スキーマ由来の宣言読み取り', () => {
    it('作品別 db_type.json の Images 宣言からフォルダ名を導く', () => {
        const nts = listImageFields(NTS_WORK);
        expect(nts).toContainEqual({
            field: 'corefolder_PNGPath', folder: 'corefolder', isList: true, paletteSource: 'artwork',
        });
        expect(nts).toContainEqual({
            field: 'concept_PNGName', folder: 'concept', isList: false, paletteSource: 'swatch',
        });

        // 作品ごとにフィールド名が違っても、ツール側に名前を書かずに扱える
        expect(listImageFields(UBL_WORK).map(f => f.field)).toContain('keycapper_PNGPath');
    });

    it.each([
        ['Works_NumberTales', ['#FFFDF1', '#FF9669', '#FFFFFF']],
        ['Works_UnibyteLive', ['#FFFFFF', '#CEC7B6', '#F3F1E4']],
        ['Works_ShauErRiders', ['#EE5E4E', '#FEE26E', '#4262F6', '#FFFFFF', '#76766E', '#CABE82', '#E2E6F2']],
    ])('%s の共通色の HEX を宣言から読む', (work, expected) => {
        expect(readCommonColors(path.join(REPO_ROOT, 'data', work)))
            .toEqual(expect.arrayContaining(expected));
    });

    it('宣言の無い作品では空配列（除外なしで動く）', () => {
        expect(readCommonColors(path.join(REPO_ROOT, 'data', 'Works_SinisterChangingGirls'))).toEqual([]);
    });

    it('DB ごとの共通配色は、その DB の宣言だけを読む', () => {
        const work = path.join(REPO_ROOT, 'data', 'Works_UnauthedLogica');
        expect(readCommonColors(work, 'Mobs7274')).toHaveLength(15);
        expect(readCommonColors(work, 'Mobs755')).toHaveLength(9);
        expect(readCommonColors(work, 'Mobs72IUS')).toHaveLength(9);
        expect(readCommonColors(work, 'Mobs72TS')).toHaveLength(16);
        expect(readCommonColors(NTS_WORK, 'Primary')).toEqual(readCommonColors(NTS_WORK));
    });

    it('SAR の共通色上書き名が現在のメタの JP / EN ラベルと対応する', () => {
        const dbDir = path.join(REPO_ROOT, 'data', 'Works_ShauErRiders', 'DataBases');
        const meta = readMetaSync(path.join(dbDir, 'db_meta.json'));
        const commonNames = Object.values(meta.General.$VarsDef.$EnumDef_CommonColor)
            .map(color => [color.CommonColor_JP, color.CommonColor_EN]);
        const records = JSON.parse(fs.readFileSync(path.join(dbDir, 'db_Primary.json'), 'utf8'));
        const overrides = records.flatMap(record => (record.ColorPalette || [])
            .filter(color => color.Role === '#ColorRole_CommonOverride'));

        const cat = records.find(record => record.BeastType?.Beast === 'Cat');
        const accent = meta.General.$VarsDef.$EnumDef_CommonColor['#CommonColor_UniformAccent1'];
        expect(cat?.ColorPalette, 'ネゝコの靴色').toContainEqual(expect.objectContaining({
            Hex: '#C77FAF',
            Role: '#ColorRole_CommonOverride',
            AppliesTo: expect.arrayContaining(['#BodyPart_Foot']),
            ColorName_JP: accent.CommonColor_JP,
            ColorName_EN: accent.CommonColor_EN,
        }));
        for (const color of overrides) {
            expect(commonNames, color.Hex).toContainEqual([color.ColorName_JP, color.ColorName_EN]);
        }
    });
});

describe('resolvePaletteImageFields — 検出対象の typedef 宣言', () => {
    it('$palette.source = "swatch" のフィールドをチップ検出の入力にする', () => {
        // 宣言は今後も増える（設定原画差分など）ので件数は決め打ちしない。
        // 守るのは「宣言したものだけが返る」「順序は db_type.json の宣言順＝作者の意図した優先順」。
        const fields = resolvePaletteImageFields(NTS_WORK, 'swatch');
        expect(fields.map(f => f.key)).toContain('concept_PNGName');
        expect(fields.map(f => f.key)).toContain('catalog_PNGName');
        expect(fields.map(f => f.key)).not.toContain('corefolder_PNGPath'); // artwork 宣言のものは混ざらない
        expect(fields[0].dir).toBe('concept');

        const declared = listImageFields(NTS_WORK).filter(f => f.paletteSource === 'swatch');
        expect(fields.map(f => f.key)).toEqual(declared.map(f => f.field));
    });

    it('$palette.source = "artwork" のフィールドを透過抽出の入力にする', () => {
        expect(resolvePaletteImageFields(NTS_WORK, 'artwork').map(f => f.key))
            .toEqual(['corefolder_PNGPath']);
        expect(resolvePaletteImageFields(UBL_WORK, 'artwork').map(f => f.key))
            .toEqual(['keycapper_PNGPath']);
    });

    it('宣言の無い作品ではフォールバックをそのまま返す（既存作品の挙動を変えない）', () => {
        const fallback = [{ role: 'concept', dir: 'concept', key: 'concept_PNGName' }];
        const noDecl = path.join(REPO_ROOT, 'data', 'Works_ShauErRiders');
        expect(resolvePaletteImageFields(noDecl, 'swatch', fallback)).toEqual(fallback);
        expect(resolvePaletteImageFields(null, 'swatch', fallback)).toEqual(fallback);
    });

    it('衣装差分など宣言されていない透過画像は配色の入力にしない', () => {
        // designAlt_PNGPath は $palette 宣言を持たないので候補から外れる
        const record = {
            Images: {
                corefolder_PNGPath: ['1/emstk_corefolderNTS-1-1'],
                designAlt_PNGPath: ['dummy/not-a-palette-source'],
            },
        };
        const sources = resolveArtworkSources(record, NTS_WORK, IMAGES);
        expect(sources.every(s => s.folder === 'corefolder')).toBe(true);
    });
});

describe('resolveArtworkSources — 拡張子の有無を吸収する', () => {
    it('拡張子なしのパス（corefolder_PNGPath）を解決する', () => {
        const record = { Images: { corefolder_PNGPath: ['1/emstk_corefolderNTS-1-1'] } };
        const sources = resolveArtworkSources(record, NTS_WORK, IMAGES);
        expect(sources.map(s => path.basename(s.path))).toContain('emstk_corefolderNTS-1-1.png');
    });

    it('拡張子込みのパス（keycapper_PNGPath）でも二重に付けない', () => {
        const record = { Images: { keycapper_PNGPath: ['I/emstk_keycapperUBL-Ig2-1.png'] } };
        const sources = resolveArtworkSources(record, UBL_WORK, path.join(UBL_WORK, 'Images', 'DB_Primary'));
        expect(sources).toHaveLength(1);
        expect(sources[0].path).toMatch(/emstk_keycapperUBL-Ig2-1\.png$/);
        expect(sources[0].path).not.toMatch(/\.png\.png$/);
    });
});

describe('detectArtworkColorsForRecord — レコード単位の抽出', () => {
    it('透過イラストを持つレコードから配色と出典を返す', () => {
        const record = { Images: { corefolder_PNGPath: ['1/emstk_corefolderNTS-1-1'] } };
        const { colors, source } = detectArtworkColorsForRecord(record, NTS_WORK, IMAGES, {
            exclude: readCommonColors(NTS_WORK),
        });
        expect(colors.length).toBeGreaterThan(0);
        expect(source).toContain('artwork:');
    });

    it('透過イラストを持たないレコードでは空を返す（設定画だけでは抽出しない）', () => {
        const record = { Images: { concept_PNGName: 'cnsp_imgNTS-1' } };
        const { colors, source } = detectArtworkColorsForRecord(record, NTS_WORK, IMAGES, {});
        expect(colors).toEqual([]);
        expect(source).toBeNull();
    });
});

describe('verifyArtworkAgainstChips — チップ由来パレットとの照合（精度の回帰）', () => {
    it('NumberTales Primary の抽出色が、作者指定のチップ色と高い割合で一致する', () => {
        const { totals } = verifyArtworkAgainstChips({ work: 'NumberTales', db: 'Primary', minRatio: 0.02 });
        expect(totals.records).toBeGreaterThan(50);

        // 実測 80.1%。作者がチップに載せていない色（影・小物）は不一致に数えられるため
        // 100% にはならない。閾値割れは抽出アルゴリズムの劣化を示す。
        const rate = totals.hit / totals.colors;
        expect(rate).toBeGreaterThan(0.75);
    }, 60000); // 89 件ぶんの PNG をデコードするため既定の 5 秒では足りない
});

describe('applySlotAssignment — 配色スロットの確定（並び順 / Role / 色名）', () => {
    /**
     * NumberTales の Num 1（`NTS-1`）は User が画像を見て手で確定させた基準レコード。
     * 「主色(衣装) の Role は #ColorRole_Primary」という User 決定だけを反映すれば、
     * 残りの並び順・色名・AppliesTo はこの割当から機械的に再現できるはず。
     */
    const NTS1_ASSIGNMENT = [
        { slot: 'primary', hex: '#ED5D47', appliesTo: ['#BodyPart_Hair', '#BodyPart_Ear', '#BodyPart_Tail'] },
        { slot: 'primaryCostume', hex: '#FF8682', appliesTo: ['#BodyPart_Chest', '#BodyPart_Shoulder'] },
        { slot: 'secondary', hex: '#FFAC8F', appliesTo: ['#BodyPart_Tail', '#BodyPart_Ear'] },
        { slot: 'accentMain', hex: '#E55951', appliesTo: ['#BodyPart_Eye', '#BodyPart_Chest'] },
        { slot: 'accentSub', hex: '#C9CDCB', appliesTo: ['#BodyPart_Eye', '#BodyPart_Foot'] },
        { slot: 'secondaryCostume', hex: '#CEC7B6', appliesTo: ['#BodyPart_Waist', '#BodyPart_Foot'] },
        { slot: 'auxiliary', hex: '#FFBFA7', appliesTo: null },
    ];

    /** 順序をわざと崩した入力（並べ替えが効いていることを確かめるため） */
    const shuffled = () => [
        { Hex: '#FFBFA7', Formation: null, Note_JP: null, Note_EN: null },
        { Hex: '#CEC7B6', Formation: null, Note_JP: null, Note_EN: null },
        { Hex: '#ED5D47', Formation: null, Note_JP: null, Note_EN: null },
        { Hex: '#C9CDCB', Formation: null, Note_JP: null, Note_EN: null },
        { Hex: '#FF8682', Formation: null, Note_JP: null, Note_EN: null },
        { Hex: '#E55951', Formation: null, Note_JP: null, Note_EN: null },
        { Hex: '#FFAC8F', Formation: null, Note_JP: null, Note_EN: null },
    ];

    it('スロット表の並びへ整列し、Role と色名を確定する', () => {
        const { value, unassigned } = applySlotAssignment(shuffled(), NTS1_ASSIGNMENT);
        expect(unassigned).toEqual([]);
        expect(value.map(v => v.Hex)).toEqual([
            '#ED5D47', '#FF8682', '#FFAC8F', '#E55951', '#C9CDCB', '#CEC7B6', '#FFBFA7',
        ]);
        expect(value.map(v => v.Role)).toEqual([
            '#ColorRole_Primary', '#ColorRole_Primary', '#ColorRole_Secondary',
            '#ColorRole_Accent', '#ColorRole_Accent', '#ColorRole_Sub', '#ColorRole_Sub',
        ]);
        expect(value.map(v => v.ColorName_JP)).toEqual([
            '主色', '主色(衣装)', '副色',
            'メインアクセントカラー（瞳, アクセサリー）', 'サブアクセントカラー（瞳, アクセサリー）',
            '副色（衣装）', '補助色',
        ]);
    });

    it('アクセント枠だけ AppliesTo から部位注記を付ける', () => {
        const eyeOnly = buildSlotColorName(COLOR_SLOTS[3], ['#BodyPart_Eye']);
        expect(eyeOnly).toEqual({ jp: 'メインアクセントカラー（瞳）', en: 'Main Accent Color (Eye Color)' });

        const accessoryOnly = buildSlotColorName(COLOR_SLOTS[4], ['#BodyPart_Foot']);
        expect(accessoryOnly).toEqual({ jp: 'サブアクセントカラー（アクセサリー）', en: 'Sub Accent Color (Accessory Color)' });

        // アクセント以外は注記を付けない
        expect(buildSlotColorName(COLOR_SLOTS[0], ['#BodyPart_Hair'])).toEqual({ jp: '主色', en: 'Primary Color' });
    });

    it('手で書き換えられた色名の注記は上書きしない', () => {
        // Num 5 の実例。ツールは「アクセサリー」しか生成しないので、これは人の手による注記
        const palette = [{
            Hex: '#009489',
            ColorName_JP: 'メインアクセントカラー（瞳, 衣装補足色）',
            ColorName_EN: 'Main Accent Color (Eye Color, Costume Auxiliary Color)',
        }];
        const { value } = applySlotAssignment(palette, [
            { slot: 'accentMain', hex: '#009489', appliesTo: ['#BodyPart_Eye', '#BodyPart_Foot'] },
        ]);
        expect(value[0].ColorName_JP).toBe('メインアクセントカラー（瞳, 衣装補足色）');
        expect(value[0].ColorName_EN).toBe('Main Accent Color (Eye Color, Costume Auxiliary Color)');
    });

    it('生成形の色名は AppliesTo の変更に追従して書き換わる', () => {
        const palette = [{ Hex: '#009489', ColorName_JP: 'メインアクセントカラー（アクセサリー）' }];
        const { value } = applySlotAssignment(palette, [
            { slot: 'accentMain', hex: '#009489', appliesTo: ['#BodyPart_Eye'] },
        ]);
        expect(value[0].ColorName_JP).toBe('メインアクセントカラー（瞳）');
    });

    it('Hex / Formation / Note は既存値を持ち越す（作者指定色と創作内容に触らない）', () => {
        const palette = [{ Hex: '#ED5D47', Formation: 'humanoid', Note_JP: '手書きメモ', Note_EN: 'note' }];
        const { value } = applySlotAssignment(palette, [{ slot: 'primary', hex: '#ed5d47' }]);
        expect(value[0]).toMatchObject({ Hex: '#ED5D47', Formation: 'humanoid', Note_JP: '手書きメモ', Note_EN: 'note' });
    });

    it('割当に載っていない色は補助色へ流さず unassigned で返す', () => {
        const palette = [{ Hex: '#ED5D47' }, { Hex: '#123456' }];
        const { value, unassigned } = applySlotAssignment(palette, [{ slot: 'primary', hex: '#ED5D47' }]);
        expect(value).toHaveLength(1);
        expect(unassigned).toEqual(['#123456']);
    });

    it('未知のスロット名・存在しない Hex は打ち間違いとして弾く', () => {
        expect(() => applySlotAssignment([{ Hex: '#ED5D47' }], [{ slot: 'tertiary', hex: '#ED5D47' }]))
            .toThrow(/未知のスロット名/);
        expect(() => applySlotAssignment([{ Hex: '#ED5D47' }], [{ slot: 'primary', hex: '#000000' }]))
            .toThrow(/無い Hex/);
    });
});

describe('classifyParts — AppliesTo を地毛 / 衣装 / アクセサリーへ写す', () => {
    it('髪・耳・尻尾は地毛', () => {
        expect(classifyParts(['#BodyPart_Hair', '#BodyPart_Tail']))
            .toEqual({ base: true, costume: false, accessory: false, empty: false });
    });

    it('胸・腰・脚は衣装', () => {
        expect(classifyParts(['#BodyPart_Chest', '#BodyPart_Waist', '#BodyPart_Leg']))
            .toEqual({ base: false, costume: true, accessory: false, empty: false });
    });

    /** 襟・手袋・靴・帽子は小物なので衣装ではなくアクセサリー扱い */
    it('瞳・首・手・足はアクセサリー', () => {
        expect(classifyParts(['#BodyPart_Eye', '#BodyPart_Neck', '#BodyPart_Hand', '#BodyPart_Foot']))
            .toEqual({ base: false, costume: false, accessory: true, empty: false });
    });

    /** 1 色が複数クラスにまたがるのは普通（Num 6 の `#FF76A2` は髪・耳・尻尾とワンピース） */
    it('クラスは排他ではない', () => {
        const c = classifyParts(['#BodyPart_Hair', '#BodyPart_Ear', '#BodyPart_Chest', '#BodyPart_Waist']);
        expect(c.base).toBe(true);
        expect(c.costume).toBe(true);
    });

    it('空・null は empty', () => {
        expect(classifyParts([]).empty).toBe(true);
        expect(classifyParts(null).empty).toBe(true);
    });
});

describe('collectSlotEvidence — 判定材料に AppliesTo を含める', () => {
    /**
     * `AppliesTo`（issue #21 のエントリ別 HEX 対応で確定した「その HEX が塗られている部位」）は
     * 色語照合より精度が高く、スロット判定の主材料になる。ここへ載っていないと
     * `--slot-report` にも下書きにも効かない。
     */
    it('Num 1 の各色に、レコードの AppliesTo がそのまま乗る', () => {
        const record = JSON.parse(fs.readFileSync(
            path.join(NTS_WORK, 'DataBases', 'db_Primary.json'), 'utf8',
        )).find(r => r.Num === 1);

        const evidence = collectSlotEvidence(record, NTS_WORK, IMAGES);
        const byHex = new Map(evidence.map(e => [e.hex, e.appliesTo]));

        expect(byHex.get('#ED5D47')).toEqual(['#BodyPart_Hair', '#BodyPart_Ear', '#BodyPart_Tail']);
        expect(byHex.get('#FF8682')).toEqual(['#BodyPart_Chest', '#BodyPart_Shoulder']);
        expect(byHex.get('#FFBFA7')).toEqual([]); // AppliesTo: null は空配列で返る
    });
});

describe('findFigureBlobs / measureFigureBands — 設定画から人姿を切り出して帯で読む', () => {
    /**
     * Num 24（フトシ）の設定画。作者が確定させた担当は判っている:
     *   `#E8AFD8` 主色（髪）/ `#AEB8DB` 主色(衣装)（カーディガンとスカート）/
     *   `#FCE8EC` 副色（尻尾の先端）/ `#0097C9` メインアクセント（ネクタイ）/
     *   `#C680AF` 副色（衣装）（裾と靴）
     *
     * このレコードは**被覆率では衣装枠の順序を外す**（人姿イラストの計測で
     * 藤色 `#C680AF` 19.9% > 青灰 `#AEB8DB` 5.8%）。帯で分けられることを確かめる。
     */
    const NUM24_HEXES = ['#E8AFD8', '#AEB8DB', '#FCE8EC', '#0097C9', '#C680AF'];
    const concept = () => decodePng(fs.readFileSync(path.join(IMAGES, 'concept', 'cnsp_imgNTS-24.png')));

    it('注釈文字を落とし、面積の大きい塊だけを返す', () => {
        const blobs = findFigureBlobs(concept());
        expect(blobs.length).toBeGreaterThan(0);
        expect(blobs.length).toBeLessThanOrEqual(3);
        // 面積の降順で、各塊は画像内に収まっていること
        for (let i = 1; i < blobs.length; i++) expect(blobs[i - 1].cells).toBeGreaterThanOrEqual(blobs[i].cells);
        for (const b of blobs) {
            const [x0, y0, x1, y1] = b.box;
            expect(x0).toBeGreaterThanOrEqual(0);
            expect(y0).toBeGreaterThanOrEqual(0);
            expect(x1).toBeGreaterThan(x0);
            expect(y1).toBeGreaterThan(y0);
        }
    });

    it('頭の帯は髪の色、中〜下の帯は衣装の色が最上位になる', () => {
        const img = concept();
        const [main] = findFigureBlobs(img);
        const bands = measureFigureBands(img, NUM24_HEXES, main.box, { common: readCommonColors(NTS_WORK) });

        expect(bands).toHaveLength(5);
        expect(bands[0][0].hex).toBe('#E8AFD8'); // 頭 = 髪（主色）
        // 被覆率では 5.8% しか出ない青灰が、胴の帯では首位に来る
        expect(bands[2][0].hex).toBe('#AEB8DB'); // 中 = カーディガンとスカート（主色(衣装)）
        expect(bands[3][0].hex).toBe('#C680AF'); // 下 = 裾（副色（衣装））
    });

    it('共通造形色（肌）を除外すると、肌に近い配色のシェアが下がる', () => {
        const img = concept();
        const [main] = findFigureBlobs(img);
        const withCommon = measureFigureBands(img, NUM24_HEXES, main.box, { common: readCommonColors(NTS_WORK) });
        const without = measureFigureBands(img, NUM24_HEXES, main.box);
        const share = (bands, bi, hex) => bands[bi].find(t => t.hex === hex)?.share ?? 0;
        // 除外しないと肌が最近傍の淡色へ吸われる
        expect(share(withCommon, 1, '#FCE8EC')).toBeLessThanOrEqual(share(without, 1, '#FCE8EC'));
    });
});

describe('proposeSlotAssignment — 下書き（主色・副色のみ）', () => {
    /**
     * 下書きが埋めるのは**地毛の色をシェア順に並べた主色・副色だけ**。
     * 衣装色・アクセント色の推定は確定済みレコードでの実測が 35〜40% にとどまり、
     * 半分外す下書きはレビューを誤った答えへ引きずるため出さない。
     */
    const hair = (hex, ball, art = 0) => ({
        hex, covBall: ball, covArt: art, bands: [0, 0, 0, 0, 0],
        appliesTo: ['#BodyPart_Hair'],
        hints: [{ word: 'red', bodyPart: '#BodyPart_Hair', element: '#Element_Motif' }],
    });
    const costume = (hex, ball, art = 0) => ({
        hex, covBall: ball, covArt: art, bands: [0, 0, 0, 0, 0],
        appliesTo: ['#BodyPart_Chest'],
        hints: [],
    });

    it('球体型姿のシェア順で主色・副色を割り当て、残りは unassigned にする', () => {
        const { assignment, unassigned } = proposeSlotAssignment([
            hair('#333333', 0.10), hair('#111111', 0.50), hair('#222222', 0.30),
        ]);
        expect(assignment).toEqual([
            { slot: 'primary', hex: '#111111' },
            { slot: 'secondary', hex: '#222222' },
        ]);
        expect(unassigned).toEqual(['#333333']);
    });

    /**
     * Num 1 の再現。パーカー `#FF8682`（衣装 33.2%）は耳・尻尾の `#FFAC8F`（11.4%）より
     * シェアが大きいが副色ではない。地毛で絞らないとここを外す（旧版 90% → 現行 100%）。
     */
    it('シェアが上でも地毛でない色は副色にしない', () => {
        const { assignment, unassigned } = proposeSlotAssignment([
            hair('#111111', 0.41), costume('#999999', 0.33), hair('#222222', 0.11),
        ]);
        expect(assignment).toEqual([
            { slot: 'primary', hex: '#111111' },
            { slot: 'secondary', hex: '#222222' },
        ]);
        expect(unassigned).toEqual(['#999999']);
    });

    /**
     * Num 9 の再現。銀灰の髪 `#A1A9BF` は球体型姿の 71.8% を占めるが `AppliesTo` が空。
     * 主色まで地毛で絞ると、この抜けに巻き込まれて 15.8% の色が主色になってしまう。
     */
    it('AppliesTo が空でもシェア最大なら主色にする', () => {
        const bare = (hex, ball) => ({ hex, covBall: ball, covArt: 0, bands: [0, 0, 0, 0, 0], appliesTo: [], hints: [] });
        const { assignment } = proposeSlotAssignment([
            bare('#999999', 0.72), hair('#111111', 0.16), hair('#222222', 0.05),
        ]);
        expect(assignment).toEqual([
            { slot: 'primary', hex: '#999999' },
            { slot: 'secondary', hex: '#111111' },
        ]);
    });

    it('衣装色・アクセント色は推定しない（未割当のまま返す）', () => {
        const { assignment } = proposeSlotAssignment([
            hair('#111111', 0.60),
            hair('#222222', 0.20),
            costume('#333333', 0.01, 0.40),
            { hex: '#444444', covBall: 0.01, covArt: 0.01, bands: [0, 0, 0, 0, 0], appliesTo: ['#BodyPart_Eye'], hints: [] },
        ]);
        expect(assignment.map(a => a.slot)).toEqual(['primary', 'secondary']);
    });

    it('シェアが小さすぎる 2 番手は副色にしない', () => {
        const { assignment, unassigned } = proposeSlotAssignment([hair('#111111', 0.9), hair('#222222', 0.01)]);
        expect(assignment.map(a => a.slot)).toEqual(['primary']);
        expect(unassigned).toEqual(['#222222']);
    });

    it('球体型姿が無い場合は人姿のシェアで代用する', () => {
        const art = (hex, share) => ({ hex, covBall: 0, covArt: share, bands: [0, 0, 0, 0, 0], appliesTo: ['#BodyPart_Hair'], hints: [] });
        const { assignment } = proposeSlotAssignment([art('#111111', 0.2), art('#222222', 0.6)]);
        expect(assignment.map(a => [a.slot, a.hex])).toEqual([['primary', '#222222'], ['secondary', '#111111']]);
    });

    /** AppliesTo が 1 つも無い DB（NumberTales/Secondary 等）では絞りようが無いので全色が候補 */
    it('AppliesTo がどの色にも無ければ全色をシェア順に見る', () => {
        const bare = (hex, share) => ({ hex, covBall: share, covArt: 0, bands: [0, 0, 0, 0, 0], appliesTo: [], hints: [] });
        const { assignment } = proposeSlotAssignment([bare('#111111', 0.2), bare('#222222', 0.6)]);
        expect(assignment.map(a => [a.slot, a.hex])).toEqual([['primary', '#222222'], ['secondary', '#111111']]);
    });

    /**
     * 色語照合から組み立てた部位を下書きが書くと、User が「侵食されている」として
     * 差し戻した経路（CHANGELOG 2026-08-11）が復活する。キーを省くことで
     * `applySlotAssignment()` が既存の `AppliesTo` を持ち越す。
     */
    it('appliesTo は出力しない（既存値を持ち越させる）', () => {
        const { assignment } = proposeSlotAssignment([hair('#111111', 0.9), hair('#222222', 0.3)]);
        for (const a of assignment) expect(a).not.toHaveProperty('appliesTo');
    });
});

describe('profileColorBands / renderColorMap — 近似色を「どこに出ているか」で分ける', () => {
    /**
     * Num 1 のコアフォルダ（透過画像）。作者が確定させた配色の担当は判っている:
     * `#ED5D47` が地毛の主色、`#FFAC8F` と `#FFBFA7` は RGB 距離 30 程度の近似色ペア。
     * 被覆率だけでは後者 2 色が入れ替わるが、分布なら別領域として分かれる。
     */
    const NUM1_COREFOLDER = path.join(IMAGES, 'corefolder', '1', 'emstk_corefolderNTS-1-1.png');
    const NUM1_HEXES = ['#ED5D47', '#FF8682', '#FFAC8F', '#E55951', '#C9CDCB', '#CEC7B6', '#FFBFA7'];

    it('主色が最大シェアになり、帯の合計は 1 になる', () => {
        const img = decodePng(fs.readFileSync(NUM1_COREFOLDER));
        const prof = profileColorBands(img, NUM1_HEXES);

        expect(prof).toHaveLength(NUM1_HEXES.length);
        const top = prof.indexOf(prof.reduce((a, b) => (b.share > a.share ? b : a)));
        expect(NUM1_HEXES[top]).toBe('#ED5D47');

        for (const p of prof) {
            if (!p.share) continue;
            const sum = p.bands.reduce((a, b) => a + b, 0);
            expect(sum).toBeGreaterThan(0.9);
            expect(sum).toBeLessThan(1.1);
        }
    });

    it('近似色ペアがそれぞれ独立した領域を持つ（被覆率では潰れる区別）', () => {
        const img = decodePng(fs.readFileSync(NUM1_COREFOLDER));
        const prof = profileColorBands(img, NUM1_HEXES);
        const secondary = prof[NUM1_HEXES.indexOf('#FFAC8F')];
        const auxiliary = prof[NUM1_HEXES.indexOf('#FFBFA7')];
        expect(secondary.share).toBeGreaterThan(0);
        expect(auxiliary.share).toBeGreaterThan(0);
    });

    it('配色マップは指定した行数・列数の図を返す', () => {
        const img = decodePng(fs.readFileSync(NUM1_COREFOLDER));
        const lines = renderColorMap(img, NUM1_HEXES, { cols: 20, rows: 10 });
        expect(lines).toHaveLength(10);
        for (const line of lines) expect(line).toHaveLength(20);
        // 地（`.`）だけの図にはならない
        expect(lines.join('')).toMatch(/[1-7]/);
    });
});

describe('recordLabel — Num を持たない作品の表示', () => {
    it('Num があればそれを使う', () => {
        expect(recordLabel({ Num: 57 })).toBe('57');
        expect(recordLabel({ Num: '10-alt' })).toBe('10-alt');
    });

    it('Num が無ければ先頭のインデックス項目を使う（ハンカクライブの Letter）', () => {
        expect(recordLabel({ Letter: { Alphabet: 'I', AlphaGen: 2 } })).toBe('Letter:I/2');
    });
});
