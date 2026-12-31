import { describe, expect, it } from 'vitest';
import { computeBodiceGeometry, dist, pt } from './kit';
import { backLoop, backShoulderDart, chainLength, frontLoop, locate, pointAlong, transferDart, transferFront, transferSplit } from './_unit3';

const SIZES = [
  { B: 83, BL: 38, W: 64 },
  { B: 72, BL: 33, W: 54 },
  { B: 112, BL: 45, W: 100 },
];

describe.each(SIZES)('單元三褶子轉移 B=$B', (params) => {
  const g = computeBodiceGeometry(params);
  const WL = params.BL;
  const targets = {
    side: pt(g.sideX, g.bustLineY + 5),
    shoulder: pointAlong([{ p0: g.frontSNP, c1: g.frontSNP, c2: g.frontSP, p1: g.frontSP }], 0.5),
    waist: pt(g.BP.x, WL),
    neck: pointAlong(g.frontNeckCurve, 0.5),
  };
  it.each(Object.entries(targets))('前片轉到 %s：褶線等長、外框長度不變', (_name, P) => {
    const tr = transferFront(g, P);
    // 兩條新褶線等長
    expect(dist(tr.pivot, tr.P)).toBeCloseTo(dist(tr.pivot, tr.Pr), 6);
    expect(dist(tr.tip, tr.P)).toBeCloseTo(dist(tr.tip, tr.Pr), 6);
    // 轉動前後那一片的長度相同
    expect(chainLength(tr.movingRot)).toBeCloseTo(chainLength(tr.moving), 2);
    // 舊褶關起來：外框總長 = 原外框長度（只多了褶線）
    const total = chainLength(frontLoop(g));
    expect(chainLength(tr.fixed) + chainLength(tr.movingRot)).toBeCloseTo(total, 1);
    // 舊褶確實關起來：下半起點(或上半終點)與另一邊重合
    const loop = frontLoop(g);
    if (tr.mode === 'lower') expect(dist(tr.rot(loop[0].p0), g.bustDartUpper)).toBeLessThan(1e-6);
    else expect(dist(tr.rot(loop[loop.length - 1].p1), g.G)).toBeLessThan(1e-6);
    expect(tr.outline).not.toMatch(/NaN/);
  });
  it('分一半轉走：舊褶留下一半', () => {
    const tr = transferFront(g, targets.side, { fraction: 0.5 });
    expect(tr.remain!.width).toBeGreaterThan(0.5);
    expect(dist(g.BP, tr.remain!.a)).toBeCloseTo(dist(g.BP, tr.remain!.b), 6);
  });
  it('後肩褶：兩條褶線等長、轉到領圍後肩線長度等於前肩線', () => {
    const { E, leg1, leg2 } = backShoulderDart(g);
    expect(dist(E, leg1)).toBeCloseTo(dist(E, leg2), 6);
    const loop = backLoop(g, leg1, leg2);
    const N = pointAlong(g.backNeckCurve, 0.5);
    const tr = transferDart(loop, E, N, { backoff: 2 });
    expect(locate(loop, N).d).toBeLessThan(0.01);
    expect(tr.mode).toBe('upper');
    expect(dist(tr.rot(loop[loop.length - 1].p1), leg2)).toBeLessThan(1e-6);
    const shoulderAfter = dist(g.backSNP, leg1) + dist(leg2, g.backSP);
    // 原型後肩線比前肩線長一個褶寬（約）
    expect(Math.abs(shoulderAfter - g.frontShoulderLength)).toBeLessThan(0.4);
  });
});

describe('拆成多個褶子', () => {
  const g = computeBodiceGeometry({ B: 83, BL: 38, W: 64 });
  it('角度加起來等於舊褶、袖襱接上、褶線等長', () => {
    const loop = frontLoop(g);
    const P1 = pt(g.sideX, g.bustLineY + 5);
    const P2 = pt(g.BP.x, 38);
    const sp = transferSplit(loop, g.BP, [P1, P2], [0.5, 0.5]);
    expect(dist(sp.pieces[0].rot(loop[0].p0), g.bustDartUpper)).toBeLessThan(1e-6);
    expect(sp.darts[0].angle + sp.darts[1].angle).toBeCloseTo(g.bustDartAngle, 6);
    sp.darts.forEach((d) => expect(dist(g.BP, d.X)).toBeCloseTo(dist(g.BP, d.Y), 6));
    expect(sp.outline).not.toMatch(/NaN/);
  });
});
