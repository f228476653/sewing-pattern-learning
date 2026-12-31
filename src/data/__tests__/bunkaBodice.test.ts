import { describe, expect, it } from 'vitest';
import { computeBodiceGeometry, WAIST_DART_RATIO } from '../bunkaBodiceGeometry';
import { buildNewBunkaBodice } from '../bunkaBodice';
import { stepDrawSeconds } from '../../components/PatternCanvas';

/**
 * 參考尺寸：B = 83、W = 64、背長 = 38（新文化式教科書示範尺寸）。
 * 期望值取自公開的新文化式原型對照表。
 */
const ref = computeBodiceGeometry({ B: 83, BL: 38, W: 64 });
const last = <T,>(arr: T[]): T => arr[arr.length - 1];
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);

describe('新文化式成人女子原型：參考尺寸 B83 / W64 / 背長 38', () => {
  it('基礎框尺寸符合公式', () => {
    expect(ref.bodyWidth).toBeCloseTo(47.5, 2); // B/2 + 6
    expect(ref.bustLineY).toBeCloseTo(20.617, 3); // B/12 + 13.7
    expect(ref.backWidth).toBeCloseTo(17.775, 3); // B/8 + 7.4
    expect(ref.frontRise).toBeCloseTo(24.9, 2); // B/5 + 8.3
    expect(ref.chestWidth).toBeCloseTo(16.575, 3); // B/8 + 6.2
    expect(ref.b32).toBeCloseTo(2.594, 3); // B/32
  });

  it('領圍、肩褶、胸褶符合公式', () => {
    expect(ref.frontNeckWidth).toBeCloseTo(6.858, 3); // B/24 + 3.4
    expect(ref.frontNeckDepth).toBeCloseTo(7.358, 3); // ◎ + 0.5
    expect(ref.backNeckWidth).toBeCloseTo(7.058, 3); // ◎ + 0.2
    expect(ref.backNeckRise).toBeCloseTo(7.058 / 3, 3);
    expect(ref.shoulderDartWidth).toBeCloseTo(1.794, 3); // B/32 − 0.8
    expect(ref.bustDartAngle).toBeCloseTo(18.25, 2); // B/4 − 2.5
  });

  it('F 點在胸寬線的脇側 B/32，脇邊線是 C 與 F 的中點', () => {
    expect(ref.F.x).toBeCloseTo(ref.chestLineX - 83 / 32, 5);
    expect(ref.sideX).toBeCloseTo((ref.C.x + ref.F.x) / 2, 5);
    expect(ref.sideX).toBeGreaterThan(ref.C.x);
    expect(ref.sideX).toBeLessThan(ref.F.x);
  });

  it('BP 在胸寬中點的脇側 0.7 cm', () => {
    expect(ref.bodyWidth - ref.BP.x).toBeCloseTo(ref.chestWidth / 2 + 0.7, 5);
    expect(ref.BP.y).toBeCloseTo(ref.bustLineY, 5);
  });

  it('E 點與 G 線', () => {
    expect(ref.E).toEqual({ x: ref.backWidth / 2 + 1, y: 8 });
    expect(ref.gLineY).toBeCloseTo((8 + ref.bustLineY) / 2 + 0.5, 5);
    expect(ref.G).toEqual({ x: ref.F.x, y: ref.gLineY });
  });

  it('前肩 22°、後肩 18°，後肩長 = 前肩長 + 肩褶', () => {
    const frontAngle =
      (Math.atan2(ref.frontSP.y - ref.frontSNP.y, ref.frontSNP.x - ref.frontSP.x) * 180) / Math.PI;
    const backAngle =
      (Math.atan2(ref.backSP.y - ref.backSNP.y, ref.backSP.x - ref.backSNP.x) * 180) / Math.PI;
    expect(frontAngle).toBeCloseTo(22, 5);
    expect(backAngle).toBeCloseTo(18, 5);
    expect(dist(ref.frontSNP, ref.frontSP)).toBeCloseTo(ref.frontShoulderLength, 5);
    expect(ref.backShoulderLength - ref.shoulderDartWidth).toBeCloseTo(ref.frontShoulderLength, 5);
    // 前肩線超過胸寬線 1.8 cm
    expect((ref.chestLineX - ref.frontSP.x) / Math.cos((22 * Math.PI) / 180)).toBeCloseTo(1.8, 5);
  });

  it('後肩褶：褶尖在 E，開口在肩線上寬 B/32 − 0.8', () => {
    expect(ref.shoulderDartFoot.x).toBeCloseTo(ref.E.x, 5);
    expect(dist(ref.shoulderDartFoot, ref.shoulderDartLeg1)).toBeCloseTo(1.5, 5);
    expect(dist(ref.shoulderDartLeg1, ref.shoulderDartLeg2)).toBeCloseTo(ref.shoulderDartWidth, 5);
  });

  it('胸褶：兩條褶線等長，夾角 (B/4 − 2.5)°，上褶線在上方', () => {
    expect(dist(ref.BP, ref.bustDartUpper)).toBeCloseTo(dist(ref.BP, ref.G), 5);
    const a1 = Math.atan2(ref.G.y - ref.BP.y, ref.G.x - ref.BP.x);
    const a2 = Math.atan2(ref.bustDartUpper.y - ref.BP.y, ref.bustDartUpper.x - ref.BP.x);
    expect((Math.abs(a1 - a2) * 180) / Math.PI).toBeCloseTo(18.25, 5);
    expect(ref.bustDartUpper.y).toBeLessThan(ref.G.y);
  });

  it('袖襱導引點：▲ = (C~F)/6，後 ▲+0.8、前 ▲+0.5', () => {
    expect(ref.tri).toBeCloseTo((ref.F.x - ref.C.x) / 6, 5);
    expect(dist(ref.C, ref.backArmholeGuide)).toBeCloseTo(ref.tri + 0.8, 5);
    expect(dist(ref.F, ref.frontArmholeGuide)).toBeCloseTo(ref.tri + 0.5, 5);
  });

  it('袖襱曲線首尾相接，AH 落在合理範圍', () => {
    expect(ref.backArmhole[0].p0).toEqual(ref.backSP);
    expect(last(ref.backArmhole).p1).toEqual(ref.sidePoint);
    expect(ref.frontArmholeUpper[0].p0).toEqual(ref.frontSP);
    expect(last(ref.frontArmholeUpper).p1).toEqual(ref.bustDartUpper);
    expect(ref.frontArmholeLower[0].p0).toEqual(ref.G);
    expect(last(ref.frontArmholeLower).p1).toEqual(ref.sidePoint);
    const ah = ref.backArmholeLength + ref.frontArmholeLength;
    expect(ah).toBeGreaterThan(39);
    expect(ah).toBeLessThan(45);
    expect(ref.backArmholeLength).toBeGreaterThan(ref.frontArmholeLength);
  });

  it('腰褶：總量 12.5，比例 14/15/11/35/18/7', () => {
    expect(ref.waistDartTotal).toBeCloseTo(12.5, 5);
    const sum = Object.values(ref.waistDarts).reduce((acc, d) => acc + d.width, 0);
    expect(sum).toBeCloseTo(12.5, 5);
    expect(Object.values(WAIST_DART_RATIO).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10);
    expect(ref.waistDarts.d.width).toBeCloseTo(4.375, 3);
    expect(ref.waistDarts.a.width).toBeCloseTo(1.75, 3);
  });

  it('腰褶位置', () => {
    expect(ref.waistDarts.a.x).toBeCloseTo(ref.BP.x, 5);
    expect(ref.waistDarts.b.x).toBeCloseTo(ref.F.x + 1.5, 5);
    expect(ref.waistDarts.c.x).toBeCloseTo(ref.sideX, 5);
    expect(ref.waistDarts.d.x).toBeCloseTo(ref.backWidth - 1, 5);
    expect(ref.waistDarts.d.topY).toBeCloseTo(ref.gLineY, 5);
    expect(ref.waistDarts.e.x).toBeCloseTo(ref.E.x - 0.5, 5);
    expect(ref.waistDarts.e.topY).toBeCloseTo(ref.bustLineY - 2, 5);
    expect(ref.waistDarts.f.x).toBe(0);
  });
});

describe('各種尺寸都不會壞掉', () => {
  const sizes = [
    { B: 72, BL: 33, W: 54 },
    { B: 72, BL: 45, W: 100 },
    { B: 112, BL: 33, W: 54 },
    { B: 112, BL: 45, W: 100 },
    { B: 94, BL: 40, W: 76 },
  ];

  it.each(sizes)('B=$B 背長=$BL W=$W', (params) => {
    const g = computeBodiceGeometry(params);
    expect(g.waistDartTotal).toBeGreaterThanOrEqual(0);
    expect(g.C.x).toBeLessThan(g.sideX);
    expect(g.sideX).toBeLessThan(g.F.x);
    expect(g.F.x).toBeLessThan(g.chestLineX);
    expect(g.BP.x).toBeGreaterThan(g.chestLineX);
    expect(g.BP.x).toBeLessThan(g.bodyWidth);
    for (const dart of Object.values(g.waistDarts)) {
      expect(dart.topY).toBeLessThan(params.BL);
    }
    const draft = buildNewBunkaBodice(params);
    for (const step of draft.steps) {
      for (const shape of step.shapes) {
        if (shape.kind === 'path') expect(shape.d).not.toMatch(/NaN|Infinity/);
        else if (shape.kind === 'dimension') {
          expect([shape.x1, shape.y1, shape.x2, shape.y2].every(Number.isFinite)).toBe(true);
        } else expect(Number.isFinite(shape.x) && Number.isFinite(shape.y)).toBe(true);
      }
    }
  });
});

describe('教學步驟資料', () => {
  const draft = buildNewBunkaBodice({ B: 83, BL: 38, W: 64 });

  it('步驟編號連續、每一步都有完整解說', () => {
    draft.steps.forEach((step, idx) => {
      expect(step.stepNumber).toBe(idx + 1);
      for (const field of [step.title, step.formula, step.action, step.why, step.proTip]) {
        expect(field.trim().length).toBeGreaterThan(0);
      }
      expect(step.shapes.length).toBeGreaterThan(0);
      expect(stepDrawSeconds(step)).toBeGreaterThan(0);
    });
  });

  it('圖形 id 不重複', () => {
    const ids = draft.steps.flatMap((s) => s.shapes.map((shape) => shape.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('不含舊文化式公式', () => {
    const all = draft.steps.map((s) => `${s.formula} ${s.action}`).join(' ');
    expect(all).not.toMatch(/B\/2\s*\+\s*5|B\/6\s*\+\s*7/);
  });
});
