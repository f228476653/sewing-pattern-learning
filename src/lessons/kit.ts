/**
 * 課程製作工具箱：所有課程檔共用的小工具。
 * 寫新課時只從這裡（以及 ../types/pattern）import，不要自己重寫一份。
 */
import type {
  BodyParams,
  PatternDimensionLabel,
  PatternPathShape,
  PatternPointMarker,
  PatternShape,
  PatternTextAnnotation,
} from '../types/pattern';
import {
  computeBodiceGeometry,
  hermite,
  segsLength,
  segsToPath,
  type BodiceGeometry,
  type CubicSeg,
  type Pt,
} from './_bodiceGeometry';

export { computeBodiceGeometry, hermite, segsLength, segsToPath };
export type { BodiceGeometry, CubicSeg, Pt };

/* ---------- 預設尺寸 ---------- */

/** 教科書示範尺寸 */
export const DEFAULTS = { B: 83, BL: 38, W: 64, SL: 52, H: 91 } as const;

/** 補齊沒填的尺寸 */
export function withDefaults(params: BodyParams): Required<BodyParams> {
  return {
    B: params.B,
    BL: params.BL,
    W: params.W,
    SL: params.SL ?? DEFAULTS.SL,
    H: params.H ?? DEFAULTS.H,
  };
}

/* ---------- 數字與向量 ---------- */

export const fmt = (n: number, digits = 1): string => n.toFixed(digits);
const f2 = (n: number): string => n.toFixed(2);

export const pt = (x: number, y: number): Pt => ({ x, y });
export const add = (a: Pt, b: Pt): Pt => ({ x: a.x + b.x, y: a.y + b.y });
export const sub = (a: Pt, b: Pt): Pt => ({ x: a.x - b.x, y: a.y - b.y });
export const mul = (a: Pt, k: number): Pt => ({ x: a.x * k, y: a.y * k });
export const dist = (a: Pt, b: Pt): number => Math.hypot(a.x - b.x, a.y - b.y);
export const unit = (a: Pt): Pt => {
  const l = Math.hypot(a.x, a.y) || 1;
  return { x: a.x / l, y: a.y / l };
};
/** a 到 b 之間，t=0 在 a、t=1 在 b */
export const lerp = (a: Pt, b: Pt, t: number): Pt => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
});
export const mid = (a: Pt, b: Pt): Pt => lerp(a, b, 0.5);
export const degToRad = (d: number): number => (d * Math.PI) / 180;
/** 以 origin 為圓心旋轉；螢幕座標（y 向下），正角度 = 順時針 */
export const rotateAround = (p: Pt, origin: Pt, angleDeg: number): Pt => {
  const a = degToRad(angleDeg);
  const v = sub(p, origin);
  return {
    x: origin.x + v.x * Math.cos(a) - v.y * Math.sin(a),
    y: origin.y + v.x * Math.sin(a) + v.y * Math.cos(a),
  };
};
/** 從 origin 看，a 轉到 b 的角度（度，正 = 順時針） */
export const angleBetween = (origin: Pt, a: Pt, b: Pt): number => {
  const a1 = Math.atan2(a.y - origin.y, a.x - origin.x);
  const a2 = Math.atan2(b.y - origin.y, b.x - origin.x);
  let d = ((a2 - a1) * 180) / Math.PI;
  while (d > 180) d -= 360;
  while (d < -180) d += 360;
  return d;
};
/** 兩條直線（p1-p2 與 p3-p4）的交點；平行時回傳 null */
export const lineIntersect = (p1: Pt, p2: Pt, p3: Pt, p4: Pt): Pt | null => {
  const d = (p1.x - p2.x) * (p3.y - p4.y) - (p1.y - p2.y) * (p3.x - p4.x);
  if (Math.abs(d) < 1e-9) return null;
  const a = p1.x * p2.y - p1.y * p2.x;
  const b = p3.x * p4.y - p3.y * p4.x;
  return {
    x: (a * (p3.x - p4.x) - (p1.x - p2.x) * b) / d,
    y: (a * (p3.y - p4.y) - (p1.y - p2.y) * b) / d,
  };
};
export const translatePt = (p: Pt, dx: number, dy: number): Pt => ({ x: p.x + dx, y: p.y + dy });
/** 左右鏡射（對 x = axisX） */
export const mirrorX = (p: Pt, axisX: number): Pt => ({ x: 2 * axisX - p.x, y: p.y });

/* ---------- 路徑 ---------- */

/** 折線：L(a, b, c) → "M a L b L c" */
export const L = (...pts: Pt[]): string =>
  pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${f2(p.x)} ${f2(p.y)}`).join(' ');
/** 封閉多邊形 */
export const polygon = (...pts: Pt[]): string => `${L(...pts)} Z`;
/** 圓弧（圓心、半徑、起訖角度；度，0° 向右，正 = 順時針） */
export const arc = (c: Pt, r: number, fromDeg: number, toDeg: number): string => {
  const p0 = pt(c.x + r * Math.cos(degToRad(fromDeg)), c.y + r * Math.sin(degToRad(fromDeg)));
  const p1 = pt(c.x + r * Math.cos(degToRad(toDeg)), c.y + r * Math.sin(degToRad(toDeg)));
  const large = Math.abs(toDeg - fromDeg) > 180 ? 1 : 0;
  const sweep = toDeg > fromDeg ? 1 : 0;
  return `M ${f2(p0.x)} ${f2(p0.y)} A ${f2(r)} ${f2(r)} 0 ${large} ${sweep} ${f2(p1.x)} ${f2(p1.y)}`;
};
/** 通過一串點的平滑曲線（Catmull-Rom），適合領圍、袖襱、下襬等弧線 */
export const smooth = (pts: Pt[], tension = 0.5): string => segsToPath(smoothSegs(pts, tension));
export const smoothSegs = (pts: Pt[], tension = 0.5): CubicSeg[] => {
  const segs: CubicSeg[] = [];
  for (let i = 0; i < pts.length - 1; i += 1) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    segs.push({
      p0: p1,
      c1: add(p1, mul(sub(p2, p0), tension / 3)),
      c2: sub(p2, mul(sub(p3, p1), tension / 3)),
      p1: p2,
    });
  }
  return segs;
};
/** 直角記號（L 型小角）。dirX、dirY 為 ±1，代表記號朝哪個象限 */
export function rightAngle(cx: number, cy: number, dirX: number, dirY: number, size = 0.9): string {
  return L(
    { x: cx + dirX * size, y: cy },
    { x: cx + dirX * size, y: cy + dirY * size },
    { x: cx, y: cy + dirY * size },
  );
}
/** 把多段貝茲曲線整體平移 */
export const shiftSegs = (segs: CubicSeg[], dx: number, dy: number): CubicSeg[] =>
  segs.map((s) => ({
    p0: translatePt(s.p0, dx, dy),
    c1: translatePt(s.c1, dx, dy),
    c2: translatePt(s.c2, dx, dy),
    p1: translatePt(s.p1, dx, dy),
  }));
/** 把多段貝茲曲線以 origin 為圓心旋轉 */
export const rotateSegs = (segs: CubicSeg[], origin: Pt, angleDeg: number): CubicSeg[] =>
  segs.map((s) => ({
    p0: rotateAround(s.p0, origin, angleDeg),
    c1: rotateAround(s.c1, origin, angleDeg),
    c2: rotateAround(s.c2, origin, angleDeg),
    p1: rotateAround(s.p1, origin, angleDeg),
  }));
/** 把多段貝茲曲線反向（終點變起點） */
export const reverseSegs = (segs: CubicSeg[]): CubicSeg[] =>
  [...segs].reverse().map((s) => ({ p0: s.p1, c1: s.c2, c2: s.c1, p1: s.p0 }));
/** 接續一段曲線到既有路徑後面（不重複 M） */
export const continuePath = (segs: CubicSeg[]): string =>
  segs
    .map(
      (s) =>
        `C ${f2(s.c1.x)} ${f2(s.c1.y)}, ${f2(s.c2.x)} ${f2(s.c2.y)}, ${f2(s.p1.x)} ${f2(s.p1.y)}`,
    )
    .join(' ');

/* ---------- 圖形建構 ---------- */

export const DASH = '0.7 0.5';
export const DASH_FINE = '0.35 0.35';

type PathOpts = Partial<Omit<PatternPathShape, 'kind' | 'id' | 'd' | 'role'>>;
/**
 * 線。role：
 *  - 'construction' 輔助線（虛線、畫完變淡）
 *  - 'structure'    版型的完成線（實線）
 *  - 'dart'         褶子（可加 fill）
 *  - 'dimension'    記號（直角記號等，搭配 isSymbol: true）
 */
export const path = (
  id: string,
  d: string,
  role: PatternPathShape['role'],
  opts: PathOpts = {},
): PatternPathShape => ({ kind: 'path', id, d, role, ...opts });

type PointOpts = Partial<Omit<PatternPointMarker, 'kind' | 'id' | 'x' | 'y' | 'label'>>;
/** 點與點名。label 給空字串就只畫點 */
export const point = (id: string, p: Pt, label: string, opts: PointOpts = {}): PatternPointMarker => ({
  kind: 'point',
  id,
  x: p.x,
  y: p.y,
  label,
  ...opts,
});

type DimOpts = Partial<Omit<PatternDimensionLabel, 'kind' | 'id' | 'x1' | 'y1' | 'x2' | 'y2' | 'text'>>;
/** 尺寸標註線。預設只在當前步驟顯示；orientation: 'vertical' 時文字會轉 90° */
export const dim = (id: string, p1: Pt, p2: Pt, label: string, opts: DimOpts = {}): PatternDimensionLabel => ({
  kind: 'dimension',
  id,
  x1: p1.x,
  y1: p1.y,
  x2: p2.x,
  y2: p2.y,
  text: label,
  ...opts,
});

type TextOpts = Partial<Omit<PatternTextAnnotation, 'kind' | 'id' | 'x' | 'y' | 'text'>>;
/** 文字。預設只在當前步驟顯示；要一直留著就加 persist: true */
export const text = (id: string, p: Pt, content: string, opts: TextOpts = {}): PatternTextAnnotation => ({
  kind: 'text',
  id,
  x: p.x,
  y: p.y,
  text: content,
  ...opts,
});

/* ---------- 原型底圖 ---------- */

export interface SloperUnderlayOptions {
  /** id 前綴，避免和課程自己的圖形撞名（預設 'base'） */
  prefix?: string;
  /** 只要前片或後片（預設兩片都畫） */
  part?: 'both' | 'front' | 'back';
  /** 整體平移 */
  dx?: number;
  dy?: number;
  /** 是否畫出胸褶與後肩褶（預設 true） */
  darts?: boolean;
  /** 是否畫出腰褶 a~f（預設 false） */
  waistDarts?: boolean;
  /** 是否標出 BP、SNP、SP 等點名（預設 true） */
  labels?: boolean;
  /** 是否畫胸圍線（預設 true） */
  bustLine?: boolean;
}

/**
 * 把畫好的成人女子原型變成一組「底圖」圖形，放進 PatternDraft.base。
 * 單元三之後的課都是從原型開始改，所以先淡淡地把原型畫在底下。
 * 回傳的圖形 role 都是 'structure' 或 'construction'，畫布會用淡灰色顯示。
 */
export function sloperUnderlay(g: BodiceGeometry, options: SloperUnderlayOptions = {}): PatternShape[] {
  const {
    prefix = 'base',
    part = 'both',
    dx = 0,
    dy = 0,
    darts = true,
    waistDarts = false,
    labels = true,
    bustLine = true,
  } = options;
  const m = (p: Pt): Pt => translatePt(p, dx, dy);
  const ms = (segs: CubicSeg[]): string => segsToPath(shiftSegs(segs, dx, dy));
  const WL = g.params.BL;
  const shapes: PatternShape[] = [];
  const id = (name: string) => `${prefix}-${name}`;
  const wantBack = part !== 'front';
  const wantFront = part !== 'back';

  if (wantBack) {
    shapes.push(
      path(id('back-neck'), ms(g.backNeckCurve), 'structure'),
      path(id('back-shoulder'), L(m(g.backSNP), m(g.backSP)), 'structure'),
      path(id('back-armhole'), ms(g.backArmhole), 'structure'),
      path(id('back-side'), L(m(g.sidePoint), m(pt(g.sideX, WL))), 'structure'),
      path(id('back-waist'), L(m(pt(0, WL)), m(pt(g.sideX, WL))), 'structure'),
      path(id('back-cb'), L(m(g.A), m(pt(0, WL))), 'structure'),
    );
    if (bustLine) {
      shapes.push(path(id('back-bl'), L(m(pt(0, g.bustLineY)), m(g.sidePoint)), 'construction', { dashArray: DASH }));
    }
    if (darts) {
      shapes.push(
        path(id('back-shoulder-dart'), L(m(g.shoulderDartLeg1), m(g.E), m(g.shoulderDartLeg2)), 'dart'),
      );
    }
    if (labels) {
      shapes.push(point(id('pt-back-snp'), m(g.backSNP), 'SNP', { labelOffset: { dx: -0.3, dy: -0.8 } }));
      shapes.push(point(id('pt-back-sp'), m(g.backSP), 'SP', { labelOffset: { dx: 0.6, dy: -0.5 }, anchor: 'start' }));
    }
  }
  if (wantFront) {
    shapes.push(
      path(id('front-neck'), ms(g.frontNeckCurve), 'structure'),
      path(id('front-shoulder'), L(m(g.frontSNP), m(g.frontSP)), 'structure'),
      path(id('front-armhole-upper'), ms(g.frontArmholeUpper), 'structure'),
      path(id('front-armhole-lower'), ms(g.frontArmholeLower), 'structure'),
      path(id('front-side'), L(m(g.sidePoint), m(pt(g.sideX, WL))), 'structure'),
      path(id('front-waist'), L(m(pt(g.sideX, WL)), m(pt(g.bodyWidth, WL))), 'structure'),
      path(id('front-cf'), L(m(g.FNP), m(pt(g.bodyWidth, WL))), 'structure'),
    );
    if (bustLine) {
      shapes.push(
        path(id('front-bl'), L(m(g.sidePoint), m(pt(g.bodyWidth, g.bustLineY))), 'construction', { dashArray: DASH }),
      );
    }
    if (darts) {
      shapes.push(path(id('front-bust-dart'), L(m(g.G), m(g.BP), m(g.bustDartUpper)), 'dart'));
    }
    if (labels) {
      shapes.push(point(id('pt-bp'), m(g.BP), 'BP', { labelOffset: { dx: 0.7, dy: -0.6 }, anchor: 'start' }));
      shapes.push(point(id('pt-front-snp'), m(g.frontSNP), 'SNP', { labelOffset: { dx: -0.4, dy: -0.8 }, anchor: 'end' }));
      shapes.push(point(id('pt-front-sp'), m(g.frontSP), 'SP', { labelOffset: { dx: -0.6, dy: -0.5 }, anchor: 'end' }));
    }
  }
  if (waistDarts) {
    (Object.values(g.waistDarts) as BodiceGeometry['waistDarts'][keyof BodiceGeometry['waistDarts']][]).forEach((d) => {
      const isBack = d.x < g.sideX || d.key === 'c';
      const isFront = d.x > g.sideX || d.key === 'c';
      if ((isBack && wantBack) || (isFront && wantFront)) {
        const top = m(pt(d.x, d.topY));
        const d2 = d.key === 'f'
          ? L(top, m(pt(d.width, WL)))
          : L(m(pt(d.x - d.width / 2, WL)), top, m(pt(d.x + d.width / 2, WL)));
        shapes.push(path(id(`waist-dart-${d.key}`), d2, 'dart'));
      }
    });
  }
  return shapes;
}

/** 依原型算出剛好容納它的畫布範圍（可再加邊距） */
export function sloperViewBox(g: BodiceGeometry, pad = { left: 5, right: 9, top: 4, bottom: 5 }) {
  const minY = Math.min(g.frontTopY, g.backSNP.y) - pad.top;
  return {
    minX: -pad.left,
    minY,
    width: g.bodyWidth + pad.left + pad.right,
    height: g.params.BL - minY + pad.bottom,
  };
}
