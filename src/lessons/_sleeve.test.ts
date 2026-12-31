import { describe, expect, it } from 'vitest';
import { computeSleeveGeometry, sleeveStar } from './_sleeveGeometry';
import lesson from './2-5';

/**
 * 參考尺寸：B = 83、背長 38、W = 64、袖長 52（新文化式教科書示範尺寸）。
 * 袖山高、袖幅等由公式推出；吃勢範圍參考一般袖山弧線比袖襱長 7～8% 的說法。
 */
const ref = computeSleeveGeometry({ B: 83, BL: 38, W: 64, SL: 52 });
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);

describe('新文化式袖原型：參考尺寸 B83 / SL52', () => {
  it('袖山高 = 肩點高度差中點到胸圍線距離的 5/6', () => {
    expect(ref.capHeight).toBeCloseTo((ref.shoulderMidToBust * 5) / 6, 6);
    expect(ref.shoulderMidY).toBeCloseTo((ref.frontSPClosed.y + ref.backSP.y) / 2, 6);
    expect(ref.shoulderMidToBust).toBeCloseTo(ref.bodice.bustLineY - ref.shoulderMidY, 6);
    expect(ref.capHeight).toBeGreaterThan(13);
    expect(ref.capHeight).toBeLessThan(16);
  });

  it('胸褶合起來後前肩點降低，與原 SP 距 BP 相同', () => {
    expect(ref.frontSPClosed.y).toBeGreaterThan(ref.bodice.frontSP.y);
    expect(dist(ref.bodice.BP, ref.frontSPClosed)).toBeCloseTo(dist(ref.bodice.BP, ref.bodice.frontSP), 6);
  });

  it('前後斜線長：前 AH、後 AH + 1 + ★；腋下點在袖幅線上', () => {
    expect(ref.star).toBe(0);
    expect(dist(ref.capTop, ref.frontUnderarm)).toBeCloseTo(ref.frontAH, 6);
    expect(dist(ref.capTop, ref.backUnderarm)).toBeCloseTo(ref.backAH + 1, 6);
    expect(ref.frontUnderarm.y).toBeCloseTo(ref.capHeight, 6);
    expect(ref.backUnderarm.y).toBeCloseTo(ref.capHeight, 6);
    expect(ref.sleeveWidth).toBeCloseTo(ref.frontHalfWidth + ref.backHalfWidth, 6);
    expect(ref.sleeveWidth).toBeGreaterThan(30);
    expect(ref.sleeveWidth).toBeLessThan(34);
  });

  it('座標系：後側為負 x、前側為正 x，袖山點在原點', () => {
    expect(ref.capTop).toEqual({ x: 0, y: 0 });
    expect(ref.backUnderarm.x).toBeLessThan(0);
    expect(ref.frontUnderarm.x).toBeGreaterThan(0);
    expect(ref.wristCenter).toEqual({ x: 0, y: 52 });
  });

  it('袖肘線 = SL/2 + 2.5，袖口與袖幅同寬', () => {
    expect(ref.elbowY).toBeCloseTo(28.5, 6);
    expect(ref.frontWrist.y).toBe(52);
    expect(ref.frontWrist.x - ref.backWrist.x).toBeCloseTo(ref.sleeveWidth, 6);
  });

  it('導引點：AH/4、外凸量、G 線交點上下 1 cm', () => {
    expect(dist(ref.capTop, ref.frontQuarter)).toBeCloseTo(ref.frontAH / 4, 6);
    expect(dist(ref.capTop, ref.backQuarter)).toBeCloseTo(ref.backAH / 4, 6);
    expect(dist(ref.frontQuarter, ref.frontBulge)).toBeGreaterThanOrEqual(1.8);
    expect(dist(ref.frontQuarter, ref.frontBulge)).toBeLessThanOrEqual(1.9);
    expect(dist(ref.backQuarter, ref.backBulge)).toBeGreaterThanOrEqual(1.9);
    expect(dist(ref.backQuarter, ref.backBulge)).toBeLessThanOrEqual(2.0);
    expect(ref.frontGCross.y).toBeCloseTo(ref.gLineY, 6);
    expect(ref.backGCross.y).toBeCloseTo(ref.gLineY, 6);
    expect(dist(ref.frontGCross, ref.frontKnee)).toBeCloseTo(1, 6);
    expect(dist(ref.backGCross, ref.backKnee)).toBeCloseTo(1, 6);
    expect(ref.frontKnee.y).toBeLessThan(ref.frontGCross.y); // 前：往上
    expect(ref.backKnee.y).toBeGreaterThan(ref.backGCross.y); // 後：往下
  });

  it('袖山曲線首尾相接，後側比前側更高更飽滿', () => {
    expect(ref.frontCap[0].p0).toEqual(ref.capTop);
    expect(ref.frontCap[ref.frontCap.length - 1].p1).toEqual(ref.frontUnderarm);
    expect(ref.backCap[0].p0).toEqual(ref.capTop);
    expect(ref.backCap[ref.backCap.length - 1].p1).toEqual(ref.backUnderarm);
    expect(ref.backCapLength).toBeGreaterThan(ref.frontCapLength);
    // 曲線的最高點是袖山點
    for (const seg of [...ref.frontCap, ...ref.backCap]) {
      expect(seg.p1.y).toBeGreaterThanOrEqual(-1e-9);
    }
  });

  it('吃勢是正的、在合理範圍（約 AH 的 5～9%）', () => {
    expect(ref.ease).toBeGreaterThan(0);
    expect(ref.ease / ref.totalAH).toBeGreaterThan(0.05);
    expect(ref.ease / ref.totalAH).toBeLessThan(0.09);
    expect(ref.frontEase).toBeGreaterThan(0);
    expect(ref.backEase).toBeGreaterThan(ref.frontEase);
    expect(ref.ease).toBeCloseTo(ref.capLength - ref.totalAH, 8);
  });

  it('前合印在前袖山曲線上，離腋下點的距離約等於身片前袖襱下段長', () => {
    expect(ref.frontNotchLength).toBeCloseTo(8.76, 1);
    expect(ref.frontNotch.y).toBeLessThan(ref.capHeight);
    expect(ref.frontNotch.x).toBeGreaterThan(0);
    expect(dist(ref.frontNotch, ref.frontUnderarm)).toBeLessThan(ref.frontNotchLength);
  });
});

describe('★ 加算量', () => {
  it.each([
    [83, 0],
    [84.9, 0],
    [85, 0.1],
    [89, 0.1],
    [90, 0.2],
    [95, 0.3],
    [100, 0.4],
    [105, 0.5],
    [120, 0.5],
  ])('B=%f → %f', (B, star) => {
    expect(sleeveStar(B)).toBeCloseTo(star, 10);
  });
});

describe('各種尺寸都不會壞掉', () => {
  const sizes = [
    { B: 72, BL: 33, W: 54, SL: 44 },
    { B: 112, BL: 45, W: 100, SL: 62 },
    { B: 94, BL: 40, W: 76, SL: 54 },
    { B: 83, BL: 38, W: 64 },
  ];
  it.each(sizes)('B=$B SL=$SL', (params) => {
    const s = computeSleeveGeometry(params);
    expect(s.capHeight).toBeGreaterThan(10);
    expect(s.frontHalfWidth).toBeGreaterThan(5);
    expect(s.backHalfWidth).toBeGreaterThan(s.frontHalfWidth * 0.8);
    expect(s.ease).toBeGreaterThan(1);
    expect(s.ease / s.totalAH).toBeLessThan(0.12);
    expect(s.elbowY).toBeLessThan(s.sleeveLength);
    expect(Number.isFinite(s.frontNotch.x)).toBe(true);
    const draft = lesson.build(params);
    for (const step of draft.steps) {
      for (const shape of step.shapes) {
        if (shape.kind === 'path') expect(shape.d).not.toMatch(/NaN|Infinity/);
      }
    }
  });
});

describe('2-5 教學步驟', () => {
  const draft = lesson.build({ B: 83, BL: 38, W: 64, SL: 52 });
  it('8～14 步、每步解說完整、id 不重複', () => {
    expect(draft.steps.length).toBeGreaterThanOrEqual(8);
    expect(draft.steps.length).toBeLessThanOrEqual(14);
    draft.steps.forEach((step, i) => {
      expect(step.stepNumber).toBe(i + 1);
      for (const f of [step.title, step.formula, step.action, step.why, step.proTip]) {
        expect(f.trim().length).toBeGreaterThan(0);
      }
    });
    const ids = draft.steps.flatMap((s) => s.shapes.map((x) => x.id));
    expect(new Set(ids).size).toBe(ids.length);
  });
});
