/**
 * AIHints の参照画像から AI 生成物を外すテスト
 *
 * @description AI で生成した画像（フィールドの `isAIGeneration: true` かレコードの `Images_AIGeneration`）は、
 *   公式のデザイン参照に使わない（`docs/schema-meta-processing.md`）。`resolveImageInfo()` が
 *   印の付いた画像を代表・参照の候補から外し、印の無い画像は従来どおり返すことを確かめる。
 *   実データの NumberTales #1 を複製して印だけを足すので、原本は変えない。
 */

import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { resolveImageInfo } from '../tools/patch-aihints.mjs';

const records = JSON.parse(fs.readFileSync(new URL('../data/Works_NumberTales/DataBases/db_Primary.json', import.meta.url), 'utf8'));
const original = records.find((record) => record.Num === 1);

describe('resolveImageInfo の AI 生成物の除外', () => {
    it('印の無い画像は従来どおり参照に入る', () => {
        const info = resolveImageInfo(original, 'NumberTales', 'Primary');
        expect(info.common.concept).toMatch(/\/concept\/cnsp_imgNTS-1\.png$/);
        expect(info.corefolderImages.map((image) => image.label)).toEqual(['emstk_corefolderNTS-1-1', 'emstk_corefolderNTS-1-2']);
    });

    it.each(['Images_AIGeneration', 'Images_WIP'])('%s の印が付いた素材を外し、残りの画像を代表にする', (mark) => {
        const marked = structuredClone(original);
      marked[mark] = {
            concept_PNGName: [original.Images.concept_PNGName],
            corefolder_PNGPath: [original.Images.corefolder_PNGPath[0]],
        };
        const info = resolveImageInfo(marked, 'NumberTales', 'Primary');
        expect(info.common.concept).toBeNull();
        expect(info.corefolderImages.map((image) => image.label)).toEqual(['emstk_corefolderNTS-1-2']);
        expect(info.corefolderUrl).toMatch(/emstk_corefolderNTS-1-2\.png$/);
        // 原本のレコードは書き換えない
      expect(original[mark]).toBeUndefined();
    });

    it('宣言の無いフィールド名への印では外さない（印の書き間違いで参照を落とさない）', () => {
        const marked = structuredClone(original);
        marked.Images_AIGeneration = { conceptTypo_PNGName: [original.Images.concept_PNGName] };
        expect(resolveImageInfo(marked, 'NumberTales', 'Primary').common.concept).toMatch(/cnsp_imgNTS-1\.png$/);
    });
});
