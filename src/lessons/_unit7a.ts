/**
 * 單元七（前半）共用：整件衣服的製圖小工具。
 * - makeGarment：由原型推出前後衣身（後片在原位，前片往右平移），回傳各邊的折線
 * - makeSleeve：依「新的袖襱」算出袖子（袖山高、袖幅、袖山曲線、吃勢）
 * - 折線小工具（切割、取長度）、釦子、裁片名稱、尺寸標註
 */
import type { BodyParams, PatternShape } from '../types/pattern';
import {
  L,
  add,
  arc,
  computeBodiceGeometry,
  dim,
  dist,
  hermite,
  mul,
  path,
  point,
  pt,
  reverseSegs,
  segsLength,
  sloperUnderlay,
  sub,
  text,
  unit,
  withDefaults,
  type CubicSeg,
  type Pt,
} from './kit';
import { computeBody, sampleSegs, type Body, type BodyOpts } from './_unit4a';
import { computeSleeveGeometry, sleeveStar } from './_sleeveGeometry';
import type { BodiceGeometry } from './kit';

export {
  numberSteps,
  sequence,
  viewBoxFrom,
  polyPath,
  shiftPts,
  polyLength,
  pointAtLength,
  grainArrow,
  notchMark,
  roundPolygon,
  makeBand,
  bandOutline,
  neckInfo,
  flatLayout,
} from './_unit6a';
export { computeBody };

export const FILL_I = 'rgba(79, 70, 229, 0.10)';
export const FILL_A = 'rgba(217, 119, 6, 0.16)';
export const FILL_S = 'rgba(100, 116, 139, 0.10)';

/* ---------- 折線小工具 ---------- */

export const lastPt = (p: Pt[]): Pt => p[p.length - 1];
export const shiftP = (p: Pt[], dx: number, dy: number): Pt[] => p.map((q) => pt(q.x + dx, q.y + dy));
export const rev = (p: Pt[]): Pt[] => [...p].reverse();
export const len = (p: Pt[]): number => p.slice(1).reduce((s, q, i) => s + dist(p[i], q), 0);
/** 接起幾條折線（接點重複的只留一個） */
export function join(...ps: Pt[][]): Pt[] {
  const out: Pt[] = [];
  ps.forEach((p) => {
    p.forEach((q, i) => {
      if (out.length > 0 && i === 0 && dist(out[out.length - 1], q) < 1e-6) return;
      out.push(q);
    });
  });
  return out;
}
/** 折線（y 大致由小到大或由大到小）與水平線 y 的交點，回傳交點與它前一個點的索引 */
export function crossY(p: Pt[], y: number): { pt: Pt; idx: number } | null {
  for (let i = 0; i + 1 < p.length; i += 1) {
    const a = p[i];
    const b = p[i + 1];
    if ((a.y - y) * (b.y - y) <= 0 && a.y !== b.y) {
      const t = (y - a.y) / (b.y - a.y);
      return { pt: pt(a.x + (b.x - a.x) * t, y), idx: i };
    }
  }
  return null;
}
/** 在水平線 y 處把折線切成兩段（交點兩段都有） */
export function splitAtY(p: Pt[], y: number): [Pt[], Pt[]] {
  const c = crossY(p, y);
  if (!c) return [p, [p[p.length - 1]]];
  return [[...p.slice(0, c.idx + 1), c.pt], [c.pt, ...p.slice(c.idx + 1)]];
}
/** 折線與垂直線 x 的交點 */
export function crossX(p: Pt[], x: number): { pt: Pt; idx: number } | null {
  for (let i = 0; i + 1 < p.length; i += 1) {
    const a = p[i];
    const b = p[i + 1];
    if ((a.x - x) * (b.x - x) <= 0 && a.x !== b.x) {
      const t = (x - a.x) / (b.x - a.x);
      return { pt: pt(x, a.y + (b.y - a.y) * t), idx: i };
    }
  }
  return null;
}
export function splitAtX(p: Pt[], x: number): [Pt[], Pt[]] {
  const c = crossX(p, x);
  if (!c) return [p, [p[p.length - 1]]];
  return [[...p.slice(0, c.idx + 1), c.pt], [c.pt, ...p.slice(c.idx + 1)]];
}
/** 折線上離起點 s 處的點 */
export function atLen(p: Pt[], s: number): Pt {
  let acc = 0;
  for (let i = 1; i < p.length; i += 1) {
    const d = dist(p[i - 1], p[i]);
    if (acc + d >= s) {
      const t = d > 0 ? (s - acc) / d : 0;
      return pt(p[i - 1].x + (p[i].x - p[i - 1].x) * t, p[i - 1].y + (p[i].y - p[i - 1].y) * t);
    }
    acc += d;
  }
  return p[p.length - 1];
}
/** 折線取前 s 公分 */
export function headLen(p: Pt[], s: number): Pt[] {
  const out: Pt[] = [p[0]];
  let acc = 0;
  for (let i = 1; i < p.length; i += 1) {
    const d = dist(p[i - 1], p[i]);
    if (acc + d >= s) {
      out.push(atLen(p, s));
      return out;
    }
    acc += d;
    out.push(p[i]);
  }
  return out;
}
/** 圓順的曲線（由幾個通過點平滑連起來），回傳取樣折線 */
export function smoothPoly(pts: Pt[], per = 10): Pt[] {
  const segs: CubicSeg[] = [];
  for (let i = 0; i < pts.length - 1; i += 1) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    segs.push({
      p0: p1,
      c1: add(p1, mul(sub(p2, p0), 1 / 6)),
      c2: sub(p2, mul(sub(p3, p1), 1 / 6)),
      p1: p2,
    });
  }
  return sampleSegs(segs, per);
}
/** 下襬弧線：從中心端（rise = 0）到脇邊端往上翹 rise，取樣折線 */
export function hemCurve(from: Pt, to: Pt, rise: number, n = 12): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= n; i += 1) {
    const t = i / n;
    out.push(pt(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t - rise * t ** 2.2));
  }
  return out;
}

/* ---------- 圖形小工具 ---------- */

type PathOpts = Parameters<typeof path>[3];
export const poly = (id: string, p: Pt[], opts: PathOpts = {}, role: 'structure' | 'construction' | 'dart' = 'structure') =>
  path(id, L(...p), role, role === 'construction' ? { dashArray: '0.7 0.5', ...opts } : opts);
export const closed = (id: string, p: Pt[], opts: PathOpts = {}, role: 'structure' | 'construction' | 'dart' = 'structure') =>
  path(id, `${L(...p)} Z`, role, opts);
/** 一排小圓釦 */
export function buttonsAt(id: string, ps: Pt[], r = 0.55, delay = 0, gap = 0.25): PatternShape[] {
  return ps.map((c, i) =>
    path(id + '-' + i, `${arc(c, r, 0, 180)} ${arc(c, r, 180, 360)}`, 'structure', {
      accent: 'amber',
      strokeWidth: 1.1,
      delay: delay + i * gap,
      duration: 0.4,
    }),
  );
}
/** 裁片名稱（放在最後一步，常駐） */
export function pieceLabel(id: string, p: Pt, name: string, k: number, sub2?: string, delay = 0): PatternShape[] {
  const out: PatternShape[] = [
    text(id, p, name, { anchor: 'middle', size: 'md', accent: 'slate', weight: 'semibold', delay, persist: true }),
  ];
  if (sub2) out.push(text(`${id}-s`, pt(p.x, p.y + 1.9 * k), sub2, { anchor: 'middle', size: 'sm', accent: 'slate', delay, persist: true }));
  return out;
}
/** 水平尺寸標註（標註線在 y，文字往下偏 off） */
export function dimH(id: string, x1: number, x2: number, y: number, label: string, k: number, opts: Partial<Parameters<typeof dim>[4]> = {}) {
  return dim(id, pt(x1, y), pt(x2, y), label, { offset: { dx: 0, dy: 1.3 * k }, accent: 'amber', ...opts });
}
/** 垂直尺寸標註（標註線在 x，文字往 side 方向偏） */
export function dimV(id: string, x: number, y1: number, y2: number, label: string, k: number, side: -1 | 1 = -1, opts: Partial<Parameters<typeof dim>[4]> = {}) {
  return dim(id, pt(x, y1), pt(x, y2), label, { orientation: 'vertical', offset: { dx: 1.3 * k * side, dy: 0 }, accent: 'amber', ...opts });
}
/** 圓點標記（不帶文字） */
export const dot = (id: string, p: Pt, label = '', opts: Partial<Parameters<typeof point>[3]> = {}) =>
  point(id, p, label, { accent: 'amber', ...opts });

/* ---------- 衣身 ---------- */

export interface Garment {
  g: BodiceGeometry;
  b: Body;
  p: Required<BodyParams>;
  WL: number;
  /** 前片平移量 */
  dxF: number;
  back: {
    neck: Pt[]; // 後中心頸點 A → 後 SNP
    shoulder: Pt[]; // 後 SNP → 後 SP
    arm: Pt[]; // 後 SP → 腋下點
    U: Pt;
  };
  front: {
    neck: Pt[]; // 前 SNP → 前頸點 FNP（已平移）
    shoulder: Pt[]; // 前 SNP → 前 SP（已平移）
    arm: Pt[]; // 前 SP → 腋下點（已平移）
    U: Pt;
    cfX: number; // 前中心線的 x（已平移）
    fnp: Pt;
  };
  /** 底圖：淡淡的原型（後片 + 前片） */
  base: PatternShape[];
}

export function makeGarment(params: BodyParams, o: BodyOpts): Garment {
  const p = withDefaults(params);
  const g = computeBodiceGeometry(params);
  const b = computeBody(g, o);
  const sh = b.sh;
  const backNeck = sampleSegs(g.backNeckCurve, 10);
  const frontNeck = sampleSegs(b.shS(g.frontNeckCurve), 10);
  const base = [
    ...sloperUnderlay(g, { part: 'back', prefix: 'bb' }),
    ...sloperUnderlay(g, { part: 'front', prefix: 'bf', dx: b.dxF }),
  ];
  return {
    g,
    b,
    p,
    WL: b.WL,
    dxF: b.dxF,
    back: {
      neck: backNeck,
      shoulder: [g.backSNP, b.spB],
      arm: sampleSegs(b.armB, 10),
      U: b.UB,
    },
    front: {
      neck: frontNeck,
      shoulder: [sh(g.frontSNP), sh(b.spF)],
      arm: sampleSegs(b.shS(b.armF), 10),
      U: sh(b.UF),
      cfX: sh(pt(g.bodyWidth, 0)).x,
      fnp: sh(g.FNP),
    },
    base,
  };
}

/* ---------- 袖子 ---------- */

export interface SleeveOpts {
  /** 袖子的長度（袖山點到袖口，不含袖口布） */
  len: number;
  /** 袖山高再加高多少（微澎袖用） */
  capLift?: number;
  /** 袖幅兩側再各加寬的斜線長度（微澎袖用） */
  extra?: number;
  /** 袖口總寬（不給就和袖幅一樣寬，等於直筒） */
  cuffW?: number;
  /** 袖山高再縮短多少（較寬鬆的袖子用） */
  capCut?: number;
}
export interface Sleeve {
  len: number;
  capH: number;
  fHalf: number;
  bHalf: number;
  /** 袖山點 → 腋下點（前、後） */
  capF: Pt[];
  capB: Pt[];
  segsF: CubicSeg[];
  segsB: CubicSeg[];
  lenF: number;
  lenB: number;
  ahF: number;
  ahB: number;
  /** 袖山曲線長 − AH */
  ease: number;
  capTop: Pt;
  UF: Pt;
  UB: Pt;
  wristF: Pt;
  wristB: Pt;
  gY: number;
  /** 袖子外框（後袖口 → 後腋下 → 袖山 → 前腋下 → 前袖口），可平移 */
  outline: (ox: number, oy: number) => Pt[];
}

/**
 * 新袖襱長（AH）= 原型的 AH + 「袖襱底下降、脇邊加鬆份」多出來的長度。
 * （4a 的前片袖襱在胸褶關起來後會被拉長，直接量曲線會比原型長 4 cm 以上，不拿來算袖子，見 docs/review/unit-7a.md）
 */
export function ahOf(b: Body): { ahF: number; ahB: number } {
  const b0 = computeBody(b.g, { ...b.o, drop: 0, eB: 0, eF: 0, ext: 0, dxF: 0 });
  return {
    ahF: b.g.frontArmholeLength + (b.armLenF - b0.armLenF),
    ahB: b.g.backArmholeLength + (b.armLenB - b0.armLenB),
  };
}

export function makeSleeve(params: BodyParams, b: Body, o: SleeveOpts): Sleeve {
  const g = b.g;
  const sg = computeSleeveGeometry(params);
  const capH = ((sg.shoulderMidToBust + b.o.drop) * 5) / 6 + (o.capLift ?? 0) - (o.capCut ?? 0);
  const { ahF, ahB } = ahOf(b);
  const extra = o.extra ?? 0;
  const star = sleeveStar(params.B);
  const slantF = ahF + extra;
  const slantB = ahB + 1 + star + extra;
  const fHalf = Math.sqrt(Math.max(1, slantF ** 2 - capH ** 2));
  const bHalf = Math.sqrt(Math.max(1, slantB ** 2 - capH ** 2));
  const capTop = pt(0, 0);
  const UF = pt(fHalf, capH);
  const UB = pt(-bHalf, capH);
  const gY = Math.max(capH * 0.4, g.gLineY - (b.UB.y - capH));
  const dirF = unit(UF);
  const dirB = unit(UB);
  const on = (d: Pt, s: number): Pt => pt(d.x * s, d.y * s);
  const quarterF = on(dirF, ahF / 4);
  const quarterB = on(dirB, ahB / 4);
  const bulgeF = pt(quarterF.x + dirF.y * 1.85, quarterF.y - dirF.x * 1.85);
  const bulgeB = pt(quarterB.x - dirB.y * 1.95, quarterB.y + dirB.x * 1.95);
  const kneeF = on(dirF, gY / dirF.y - 1);
  const kneeB = on(dirB, gY / dirB.y + 1);
  const tF = unit(sub(UF, bulgeF));
  const tB = unit(sub(UB, bulgeB));
  const segsF: CubicSeg[] = [
    hermite(capTop, pt(1, 0), bulgeF, dirF, 0.4),
    hermite(bulgeF, dirF, kneeF, tF, 0.36),
    hermite(kneeF, tF, UF, pt(1, 0), 0.36),
  ];
  const segsB: CubicSeg[] = [
    hermite(capTop, pt(-1, 0), bulgeB, dirB, 0.4),
    hermite(bulgeB, dirB, kneeB, tB, 0.36),
    hermite(kneeB, tB, UB, pt(-1, 0), 0.36),
  ];
  const lenF = segsLength(segsF);
  const lenB = segsLength(segsB);
  const cuffW = o.cuffW ?? fHalf + bHalf;
  const wf = (cuffW * fHalf) / (fHalf + bHalf);
  const wristF = pt(wf, o.len);
  const wristB = pt(-(cuffW - wf), o.len);
  const capF = sampleSegs(segsF, 10);
  const capB = sampleSegs(segsB, 10);
  return {
    len: o.len,
    capH,
    fHalf,
    bHalf,
    capF,
    capB,
    segsF,
    segsB,
    lenF,
    lenB,
    ahF,
    ahB,
    ease: lenF + lenB - ahF - ahB,
    capTop,
    UF,
    UB,
    wristF,
    wristB,
    gY,
    outline: (ox, oy) =>
      shiftP([wristB, UB, ...rev(capB).slice(1), ...capF.slice(1), UF, wristF], ox, oy),
  };
}
export { reverseSegs };

/** 袖子上離袖山點 s 公分（沿曲線）的點。side：前（+1）或後（−1） */
export function capAt(sl: Sleeve, side: 1 | -1, s: number): Pt {
  return atLen(side === 1 ? sl.capF : sl.capB, s);
}

/* ---------- 計算上衣長度的小工具 ---------- */

/** 腰圍線往下 n cm 的 y */
export const belowWL = (gm: Garment, n: number): number => gm.WL + n;

/* ---------- 兩片袖：把袖下縫移到前後兩側 ---------- */

export interface TwoPieceSleeve {
  /** 大袖外框（袖座標） */
  big: Pt[];
  /** 小袖外框（袖座標；前、後兩條布條在袖下接起來） */
  small: Pt[];
  /** 前、後袖縫線（袖山曲線上的點 → 袖口） */
  seamF: Pt[];
  seamB: Pt[];
  /** 前、後布條（接起來之前），用來做「移動」動畫 */
  stripB: Pt[];
  stripF: Pt[];
  /** 前布條接到後布條旁邊所需的轉角（度）與平移 */
  rotDeg: number;
  shift: Pt;
  /** 袖縫線的長度（大袖與小袖相同） */
  seamLenF: number;
  seamLenB: number;
}

/**
 * 由一片袖（袖下線從腋下斜向袖口）切成大袖、小袖。
 * atF、atB：袖幅線上，縫線離前、後腋下點往內多少；atWrist：袖口處，縫線離袖口邊緣多少。
 */
export function twoPieceSleeve(sl: Sleeve, atF: number, atB: number, atWrist: number): TwoPieceSleeve {
  const xf = sl.fHalf - atF;
  const xb = -(sl.bHalf - atB);
  const cb = crossX(sl.capB, xb);
  const cf = crossX(sl.capF, xf);
  const pB = cb ? cb.pt : sl.capB[Math.floor(sl.capB.length / 2)];
  const pF = cf ? cf.pt : sl.capF[Math.floor(sl.capF.length / 2)];
  const iB = cb ? cb.idx : 0;
  const iF = cf ? cf.idx : 0;
  const capBtoTop = [pB, ...sl.capB.slice(0, iB + 1).reverse()]; // 縫線上端 → 袖山點
  const capFfromTop = [...sl.capF.slice(0, iF + 1), pF];
  const capBdown = [pB, ...sl.capB.slice(iB + 1)]; // 縫線上端 → 後腋下點
  const capFdown = [pF, ...sl.capF.slice(iF + 1)]; // 縫線上端 → 前腋下點
  const wB = pt(sl.wristB.x + atWrist, sl.len);
  const wF = pt(sl.wristF.x - atWrist, sl.len);
  const big = [...capBtoTop, ...capFfromTop.slice(1), wF, wB];
  const stripB = [...capBdown, sl.wristB, wB];
  const stripF = [...capFdown, sl.wristF, wF];
  // 前布條轉到後布條的袖下線方向，再平移接到後腋下點
  const ang = (a: Pt, c: Pt): number => Math.atan2(c.y - a.y, c.x - a.x);
  const rotDeg = ((ang(sl.UB, sl.wristB) - ang(sl.UF, sl.wristF)) * 180) / Math.PI;
  const rotF = (q: Pt): Pt => {
    const r = rotateAroundPt(q, sl.UF, rotDeg);
    return pt(r.x + (sl.UB.x - sl.UF.x), r.y + (sl.UB.y - sl.UF.y));
  };
  const stripFj = stripF.map(rotF);
  const small = [...stripFj.slice(0, capFdown.length), ...rev(capBdown).slice(1), wB, sl.wristB, stripFj[capFdown.length + 0] ?? wF, stripFj[stripFj.length - 1]];
  return {
    big,
    small,
    seamF: [pF, wF],
    seamB: [pB, wB],
    stripB,
    stripF,
    rotDeg,
    shift: pt(sl.UB.x - sl.UF.x, sl.UB.y - sl.UF.y),
    seamLenF: dist(pF, wF),
    seamLenB: dist(pB, wB),
  };
}
const rotateAroundPt = (p: Pt, o: Pt, deg: number): Pt => {
  const a = (deg * Math.PI) / 180;
  const v = sub(p, o);
  return pt(o.x + v.x * Math.cos(a) - v.y * Math.sin(a), o.y + v.x * Math.sin(a) + v.y * Math.cos(a));
};
