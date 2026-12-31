import { describe, expect, it } from 'vitest';
import type { BodyParams, LessonModule, PatternShape } from '../types/pattern';
import { ALL_LESSONS } from '../data/curriculum';

/**
 * 所有課程共用的品質檢查。新增課程檔（src/lessons/<課號>.ts）後會自動被檢查。
 */
const modules = import.meta.glob<{ default: LessonModule }>('./[0-9]*-[0-9]*.ts', { eager: true });
const lessons = Object.entries(modules).map(([file, mod]) => ({
  file: file.replace(/^\.\//, '').replace(/\.ts$/, ''),
  lesson: mod.default,
}));

const SIZES: Array<Required<BodyParams>> = [
  { B: 83, BL: 38, W: 64, SL: 52, H: 91 },
  { B: 72, BL: 33, W: 54, SL: 44, H: 80 },
  { B: 112, BL: 45, W: 100, SL: 62, H: 120 },
  { B: 94, BL: 40, W: 76, SL: 54, H: 100 },
];

/** 取出一個圖形用到的所有座標 */
function coordsOf(shape: PatternShape): Array<{ x: number; y: number }> {
  switch (shape.kind) {
    case 'point':
    case 'text':
      return [{ x: shape.x, y: shape.y }];
    case 'dimension':
      return [
        { x: shape.x1, y: shape.y1 },
        { x: shape.x2, y: shape.y2 },
      ];
    case 'path': {
      if (/[Aa]/.test(shape.d)) return []; // 圓弧指令含旗標，不逐點檢查
      const nums = (shape.d.match(/-?\d*\.?\d+(?:e-?\d+)?/gi) ?? []).map(Number);
      const out: Array<{ x: number; y: number }> = [];
      for (let i = 0; i + 1 < nums.length; i += 2) out.push({ x: nums[i], y: nums[i + 1] });
      return out;
    }
  }
}

describe('課程目錄', () => {
  it('課號不重複', () => {
    const ids = ALL_LESSONS.map((entry) => entry.lesson.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe.each(lessons)('課程 $file', ({ file, lesson }) => {
  it('檔名、課號與目錄一致', () => {
    expect(lesson.id).toBe(file);
    expect(ALL_LESSONS.some((entry) => entry.lesson.id === lesson.id)).toBe(true);
  });

  it.each(SIZES)('B=$B 背長=$BL W=$W：資料完整、沒有壞掉的座標', (params) => {
    const draft = lesson.build(params);
    const { viewBox } = draft;
    expect(viewBox.width).toBeGreaterThan(10);
    expect(viewBox.height).toBeGreaterThan(10);
    expect(draft.steps.length).toBeGreaterThanOrEqual(4);
    expect(draft.steps.length).toBeLessThanOrEqual(20);

    const ids: string[] = [];
    const check = (shape: PatternShape, where: string) => {
      ids.push(shape.id);
      if (shape.kind === 'path') {
        expect(shape.d, `${where} ${shape.id}`).not.toMatch(/NaN|Infinity|undefined/);
        expect(shape.d.trim().length, `${where} ${shape.id}`).toBeGreaterThan(0);
      }
      for (const c of coordsOf(shape)) {
        expect(Number.isFinite(c.x) && Number.isFinite(c.y), `${where} ${shape.id}`).toBe(true);
        // 圖形要落在畫布內（留 1 cm 容許誤差），否則會被切掉
        expect(c.x, `${where} ${shape.id} x`).toBeGreaterThanOrEqual(viewBox.minX - 1);
        expect(c.x, `${where} ${shape.id} x`).toBeLessThanOrEqual(viewBox.minX + viewBox.width + 1);
        expect(c.y, `${where} ${shape.id} y`).toBeGreaterThanOrEqual(viewBox.minY - 1);
        expect(c.y, `${where} ${shape.id} y`).toBeLessThanOrEqual(viewBox.minY + viewBox.height + 1);
      }
    };

    (draft.base ?? []).forEach((shape) => check(shape, '底圖'));
    draft.steps.forEach((step, idx) => {
      expect(step.stepNumber).toBe(idx + 1);
      expect(step.title.trim().length).toBeGreaterThan(0);
      expect(step.formula.trim().length).toBeGreaterThan(0);
      expect(step.action.trim().length).toBeGreaterThanOrEqual(15);
      expect(step.why.trim().length).toBeGreaterThanOrEqual(30);
      expect(step.proTip.trim().length).toBeGreaterThanOrEqual(15);
      expect(step.shapes.length).toBeGreaterThan(0);
      step.shapes.forEach((shape) => check(shape, `步驟 ${step.stepNumber}`));
    });
    expect(new Set(ids).size, '圖形 id 不可重複').toBe(ids.length);

    const allText = draft.steps.map((s) => `${s.formula} ${s.action}`).join(' ');
    expect(allText, '不可混入舊文化式公式').not.toMatch(/B\/2\s*\+\s*5\b|B\/6\s*\+\s*7\b/);
  });
});
