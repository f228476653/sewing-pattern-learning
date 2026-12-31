/**
 * 單元五（袖子）A 組共用工具：袖原型底圖、切開展開（slash-and-spread）、布紋線、合印記號。
 * 座標：袖座標（袖山點 (0,0)，後側負 x，前側正 x，y 向下），單位 cm。
 */
import type { PatternPathShape, PatternShape } from '../types/pattern';
import { computeSleeveGeometry, type SleeveGeometry } from './_sleeveGeometry';
import {
  L,
  add,
  continuePath,
  path,
  polygon,
  pt,
  reverseSegs,
  rotateAround,
  segsToPath,
  smoothSegs,
  sub,
  text,
  type CubicSeg,
  type Pt,
} from './kit';

export { computeSleeveGeometry };
export type { SleeveGeometry };

/* ---------- 取樣 ---------- */

/** 把一串貝茲曲線取樣成折線（每段 n 點） */
export function sampleSegs(segs: CubicSeg[], n = 24): Pt[] {
  const out: Pt[] = [segs[0].p0];
  for (const seg of segs) {
    for (let i = 1; i <= n; i += 1) {
      const t = i / n;
      const m = 1 - t;
      out.push({
        x: m ** 3 * seg.p0.x + 3 * m * m * t * seg.c1.x + 3 * m * t * t * seg.c2.x + t ** 3 * seg.p1.x,
        y: m ** 3 * seg.p0.y + 3 * m * m * t * seg.c1.y + 3 * m * t * t * seg.c2.y + t ** 3 * seg.p1.y,
      });
    }
  }
  return out;
}

export const polyLength = (pts: Pt[]): number => {
  let l = 0;
  for (let i = 1; i < pts.length; i += 1) l += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  return l;
};

/** 折線上從起點量 arc cm 的位置，以及該處的單位切線 */
export function pointAtArc(pts: Pt[], arc: number): { p: Pt; tan: Pt } {
  let acc = 0;
  for (let i = 1; i < pts.length; i += 1) {
    const d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    if (acc + d >= arc || i === pts.length - 1) {
      const k = d > 0 ? Math.min(1, Math.max(0, (arc - acc) / d)) : 0;
      return {
        p: { x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * k, y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * k },
        tan: { x: (pts[i].x - pts[i - 1].x) / (d || 1), y: (pts[i].y - pts[i - 1].y) / (d || 1) },
      };
    }
    acc += d;
  }
  return { p: pts[0], tan: { x: 1, y: 0 } };
}

/** 完整袖山曲線折線：後腋下點 → 袖山點 → 前腋下點 */
export function capPolyline(s: SleeveGeometry, n = 30): Pt[] {
  const back = sampleSegs(reverseSegs(s.backCap), n);
  const front = sampleSegs(s.frontCap, n);
  return [...back, ...front.slice(1)];
}

/** 袖山曲線在 x 位置的 y */
export function capYAt(cap: Pt[], x: number): number {
  if (x <= cap[0].x) return cap[0].y;
  for (let i = 1; i < cap.length; i += 1) {
    if (x <= cap[i].x) {
      const a = cap[i - 1];
      const b = cap[i];
      const k = (x - a.x) / (b.x - a.x || 1);
      return a.y + (b.y - a.y) * k;
    }
  }
  return cap[cap.length - 1].y;
}

/* ---------- 袖原型底圖與輪廓 ---------- */

/** 袖原型輪廓（路徑字串），可指定袖口 y（預設原袖長） */
export function sloperOutlineD(s: SleeveGeometry): string {
  return (
    `${L(s.backWrist, s.backUnderarm)} ${continuePath(reverseSegs(s.backCap))} ${continuePath(s.frontCap)} ` +
    `L ${s.frontWrist.x.toFixed(2)} ${s.frontWrist.y.toFixed(2)} L ${s.backWrist.x.toFixed(2)} ${s.backWrist.y.toFixed(2)} Z`
  );
}

/** 袖原型當底圖：輪廓、中心線、袖幅線、袖肘線（都淡淡的）。bottomY：只畫到這個高度（畫布裝不下整條袖子時用），袖口不封起來 */
export function sleeveUnderlay(s: SleeveGeometry, bottomY?: number): PatternShape[] {
  const full = bottomY === undefined || bottomY >= s.sleeveLength;
  const yb = full ? s.sleeveLength : bottomY;
  const open =
    `${L(pt(s.backUnderarm.x, yb), s.backUnderarm)} ${continuePath(reverseSegs(s.backCap))} ${continuePath(s.frontCap)} ` +
    `L ${s.frontUnderarm.x.toFixed(2)} ${yb.toFixed(2)}`;
  const shapes: PatternShape[] = [
    path('ul-outline', full ? sloperOutlineD(s) : open, 'structure'),
    path('ul-center', L(pt(0, -1.5), pt(0, yb + (full ? 1.5 : 0))), 'construction', { dashArray: '0.7 0.5' }),
    path('ul-width', L(s.backUnderarm, s.frontUnderarm), 'construction', { dashArray: '0.7 0.5' }),
  ];
  if (s.elbowY <= yb) shapes.push(path('ul-elbow', L(s.backElbow, s.frontElbow), 'construction', { dashArray: '0.7 0.5' }));
  return shapes;
}

/* ---------- 切開展開 ---------- */

export interface Strip {
  pts: Pt[];
  topL: Pt;
  topR: Pt;
  botL: Pt;
  botR: Pt;
  /** 袖山曲線上這一片的中間點（原位置） */
  topMid: Pt;
}

/** 以垂直切線把袖子分成 cuts.length + 1 片（袖口 y = bottomY） */
export function makeStrips(s: SleeveGeometry, cuts: number[], bottomY: number): Strip[] {
  const cap = capPolyline(s);
  const b = [-s.backHalfWidth, ...cuts, s.frontHalfWidth];
  const strips: Strip[] = [];
  for (let j = 0; j < b.length - 1; j += 1) {
    const x0 = b[j];
    const x1 = b[j + 1];
    const top: Pt[] = [pt(x0, capYAt(cap, x0))];
    cap.forEach((p) => {
      if (p.x > x0 + 1e-6 && p.x < x1 - 1e-6) top.push(p);
    });
    top.push(pt(x1, capYAt(cap, x1)));
    const mx = j === Math.floor((b.length - 1) / 2) ? 0 : (x0 + x1) / 2;
    strips.push({
      pts: [...top, pt(x1, bottomY), pt(x0, bottomY)],
      topL: top[0],
      topR: top[top.length - 1],
      botL: pt(x0, bottomY),
      botR: pt(x1, bottomY),
      topMid: pt(mx, capYAt(cap, mx)),
    });
  }
  return strips;
}

/** 剛體變換：把 from 放到 to，並轉 angle 度 */
export interface Tf {
  angle: number;
  from: Pt;
  to: Pt;
}
export const IDENTITY: Tf = { angle: 0, from: pt(0, 0), to: pt(0, 0) };
export const applyTf = (tf: Tf, p: Pt): Pt => add(tf.to, rotateAround(sub(p, tf.from), pt(0, 0), tf.angle));

/** 轉成 motion：圖形 d 是最後位置，從原位置轉過來 */
export function tfMotion(tf: Tf): PatternPathShape['motion'] {
  const a = (tf.angle * Math.PI) / 180;
  if (Math.abs(tf.angle) < 1e-6) {
    return { kind: 'translate', fromDx: tf.from.x - tf.to.x, fromDy: tf.from.y - tf.to.y };
  }
  const c = Math.cos(a);
  const sn = Math.sin(a);
  const bx = tf.to.x - (c * tf.from.x - sn * tf.from.y);
  const by = tf.to.y - (sn * tf.from.x + c * tf.from.y);
  const det = 2 - 2 * c;
  const cx = ((1 - c) * bx - sn * by) / det;
  const cy = (sn * bx + (1 - c) * by) / det;
  return { kind: 'rotate', cx, cy, fromDeg: -tf.angle };
}

export interface SpreadPlan {
  strips: Strip[];
  tfs: Tf[];
  mid: number;
  hinge: 'bottom' | 'top';
  theta: number;
  bottomY: number;
}

/**
 * 切開展開計畫。中間那一片不動；往外每一片以「靠近中間那條切線的鉸點」為圓心，
 * 累計多轉 theta 度。hinge = 'bottom'：鉸點在袖口，袖山端張開；'top'：鉸點在袖山，袖口端張開。
 */
export function planSpread(s: SleeveGeometry, nCuts: number, bottomY: number, hinge: 'bottom' | 'top', theta: number): SpreadPlan {
  const w = s.backHalfWidth + s.frontHalfWidth;
  const cuts = Array.from({ length: nCuts }, (_, i) => -s.backHalfWidth + (w * (i + 1)) / (nCuts + 1));
  const strips = makeStrips(s, cuts, bottomY);
  const mid = Math.floor(strips.length / 2);
  const tfs: Tf[] = strips.map(() => IDENTITY);
  const sign = hinge === 'bottom' ? 1 : -1;
  const innerL = (st: Strip) => (hinge === 'bottom' ? st.botL : st.topL);
  const innerR = (st: Strip) => (hinge === 'bottom' ? st.botR : st.topR);
  for (let j = mid + 1; j < strips.length; j += 1) {
    tfs[j] = { angle: sign * theta * (j - mid), from: innerL(strips[j]), to: applyTf(tfs[j - 1], innerR(strips[j - 1])) };
  }
  for (let j = mid - 1; j >= 0; j -= 1) {
    tfs[j] = { angle: -sign * theta * (mid - j), from: innerR(strips[j]), to: applyTf(tfs[j + 1], innerL(strips[j + 1])) };
  }
  return { strips, tfs, mid, hinge, theta, bottomY };
}

/** 一片展開後的多邊形座標 */
export const stripPts = (plan: SpreadPlan, j: number): Pt[] => plan.strips[j].pts.map((p) => applyTf(plan.tfs[j], p));

/** 切開線（原位置）的路徑 */
export function cutLinesD(plan: SpreadPlan): string[] {
  return plan.strips.slice(1).map((st) => L(st.topL, st.botL));
}

/** 所有展開後片子的座標（用來算畫布範圍） */
export const allSpreadPts = (plan: SpreadPlan): Pt[] => plan.strips.flatMap((_, j) => stripPts(plan, j));

/** 相鄰兩片在袖山（或袖口）端張開的距離總和 */
export function gapTotal(plan: SpreadPlan, side: 'top' | 'bottom'): number {
  let sum = 0;
  for (let j = 1; j < plan.strips.length; j += 1) {
    const a = applyTf(plan.tfs[j - 1], side === 'top' ? plan.strips[j - 1].topR : plan.strips[j - 1].botR);
    const b = applyTf(plan.tfs[j], side === 'top' ? plan.strips[j].topL : plan.strips[j].botL);
    sum += Math.hypot(a.x - b.x, a.y - b.y);
  }
  return sum;
}

/** 展開動畫：每一片一個暫時圖形，中間那片不動，其他依序轉開 */
export function spreadShapes(plan: SpreadPlan, prefix: string, fill = 'rgba(79, 70, 229, 0.12)'): PatternShape[] {
  const order = plan.strips
    .map((_, j) => j)
    .filter((j) => j !== plan.mid)
    .sort((a, b) => Math.abs(a - plan.mid) - Math.abs(b - plan.mid));
  const shapes: PatternShape[] = [
    path(`${prefix}-strip-${plan.mid}`, polygon(...stripPts(plan, plan.mid)), 'dart', {
      transient: true,
      accent: 'indigo',
      fill,
      duration: 0.6,
    }),
  ];
  order.forEach((j, i) => {
    shapes.push(
      path(`${prefix}-strip-${j}`, polygon(...stripPts(plan, j)), 'dart', {
        transient: true,
        accent: 'indigo',
        fill,
        delay: 0.6 + i * 0.5,
        duration: 1.4,
        motion: tfMotion(plan.tfs[j]),
      }),
    );
  });
  return shapes;
}

/* ---------- 記號 ---------- */

/** 布紋線：直線加上下兩個箭頭，旁邊寫「布紋線」 */
export function grainLine(id: string, x: number, y1: number, y2: number, k = 1, delay = 0): PatternShape[] {
  const a = 0.9 * k;
  return [
    path(`${id}-line`, L(pt(x, y1), pt(x, y2)), 'structure', { accent: 'amber', delay, duration: 0.8 }),
    path(`${id}-up`, L(pt(x - a * 0.45, y1 + a), pt(x, y1), pt(x + a * 0.45, y1 + a)), 'structure', { accent: 'amber', delay: delay + 0.5, duration: 0.3 }),
    path(`${id}-dn`, L(pt(x - a * 0.45, y2 - a), pt(x, y2), pt(x + a * 0.45, y2 - a)), 'structure', { accent: 'amber', delay: delay + 0.6, duration: 0.3 }),
    text(`${id}-t`, pt(x + 0.8 * k, (y1 + y2) / 2), '布紋線', { accent: 'amber', anchor: 'start', delay: delay + 0.8 }),
  ];
}

/** 合印（剪口）：在折線上 arc 處，往 side（+1 或 −1）那一側畫短線 */
export function notchTick(id: string, pts: Pt[], arc: number, side: 1 | -1, len = 0.9, count = 1, delay = 0): PatternShape[] {
  const { p, tan } = pointAtArc(pts, arc);
  const nrm = pt(-tan.y * side, tan.x * side);
  const out: PatternShape[] = [];
  for (let i = 0; i < count; i += 1) {
    const off = (i - (count - 1) / 2) * 0.7;
    const base = pt(p.x + tan.x * off, p.y + tan.y * off);
    out.push(path(`${id}-${i}`, L(base, pt(base.x + nrm.x * len, base.y + nrm.y * len)), 'structure', { accent: 'amber', delay, duration: 0.3, strokeWidth: 1.2 }));
  }
  return out;
}

/** 通過一串點的平滑路徑（折線取樣用來量長度） */
export function smoothCurve(points: Pt[]): { d: string; pts: Pt[]; segs: CubicSeg[]; length: number } {
  const segs = smoothSegs(points);
  const pts = sampleSegs(segs, 20);
  return { d: segsToPath(segs), pts, segs, length: polyLength(pts) };
}

/** 一組點的範圍，用來算畫布 */
export function boundsOf(points: Pt[], pad = 6) {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const minX = Math.min(...xs) - pad;
  const minY = Math.min(...ys) - pad;
  return { minX, minY, width: Math.max(...xs) + pad - minX, height: Math.max(...ys) + pad - minY };
}
