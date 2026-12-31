/**
 * 單元 4（後半）共用工具：把原型的曲線取樣成折線、切開、旋轉、組合成裁片外框。
 * 單元 4-9 ～ 4-15 都會用到。
 */
import {
  L,
  angleBetween,
  dist,
  lerp,
  pt,
  rotateAround,
  sub,
  add,
  mul,
  unit,
  translatePt,
  type BodiceGeometry,
  type CubicSeg,
  type Pt,
} from './kit';

export type Poly = Pt[];

export const AMBER_FILL = 'rgba(217, 119, 6, 0.16)';
export const INDIGO_FILL = 'rgba(79, 70, 229, 0.12)';
export const SLATE_FILL = 'rgba(100, 116, 139, 0.10)';

/** 貝茲曲線取樣成折線（每段 n 點） */
export function sampleSegs(segs: CubicSeg[], n = 14): Poly {
  const out: Poly = [];
  segs.forEach((s, si) => {
    for (let i = si === 0 ? 0 : 1; i <= n; i += 1) {
      const t = i / n;
      const m = 1 - t;
      out.push({
        x: m ** 3 * s.p0.x + 3 * m * m * t * s.c1.x + 3 * m * t * t * s.c2.x + t ** 3 * s.p1.x,
        y: m ** 3 * s.p0.y + 3 * m * m * t * s.c1.y + 3 * m * t * t * s.c2.y + t ** 3 * s.p1.y,
      });
    }
  });
  return out;
}

export const polyLen = (p: Poly): number => p.slice(1).reduce((s, q, i) => s + dist(p[i], q), 0);
export const revPoly = (p: Poly): Poly => [...p].reverse();
export const rotPoly = (p: Poly, origin: Pt, deg: number): Poly => p.map((q) => rotateAround(q, origin, deg));
export const shiftPoly = (p: Poly, dx: number, dy: number): Poly => p.map((q) => translatePt(q, dx, dy));
export const lastOf = (p: Poly): Pt => p[p.length - 1];

/** 接起多條折線，重複的接點只留一個 */
export function joinPolys(...ps: Poly[]): Poly {
  const out: Poly = [];
  ps.forEach((p) =>
    p.forEach((q) => {
      if (out.length === 0 || dist(out[out.length - 1], q) > 1e-6) out.push(q);
    }),
  );
  return out;
}

export const pathOf = (p: Poly, close = false): string => (close ? `${L(...p)} Z` : L(...p));

/** 在折線上取弧長 s 的位置，並在那裡切成兩段（兩段都含切點） */
export function splitAtLen(p: Poly, s: number): [Poly, Poly] {
  let acc = 0;
  for (let i = 0; i < p.length - 1; i += 1) {
    const d = dist(p[i], p[i + 1]);
    if (acc + d >= s - 1e-9) {
      const q = lerp(p[i], p[i + 1], d === 0 ? 0 : (s - acc) / d);
      return [[...p.slice(0, i + 1), q], [q, ...p.slice(i + 1)]];
    }
    acc += d;
  }
  return [p, [lastOf(p)]];
}

/** 折線與水平線 y 的第一個交點，回傳交點與它的弧長位置 */
export function crossY(p: Poly, y: number): { pt: Pt; s: number } | null {
  let acc = 0;
  for (let i = 0; i < p.length - 1; i += 1) {
    const a = p[i];
    const b = p[i + 1];
    const d = dist(a, b);
    if ((a.y - y) * (b.y - y) <= 0 && a.y !== b.y) {
      const t = (y - a.y) / (b.y - a.y);
      return { pt: lerp(a, b, t), s: acc + t * d };
    }
    acc += d;
  }
  return null;
}

/** 折線與垂直線 x 的第一個交點 */
export function crossX(p: Poly, x: number): { pt: Pt; s: number } | null {
  let acc = 0;
  for (let i = 0; i < p.length - 1; i += 1) {
    const a = p[i];
    const b = p[i + 1];
    const d = dist(a, b);
    if ((a.x - x) * (b.x - x) <= 0 && a.x !== b.x) {
      const t = (x - a.x) / (b.x - a.x);
      return { pt: lerp(a, b, t), s: acc + t * d };
    }
    acc += d;
  }
  return null;
}

/** 把折線的轉角磨圓（只用在點數很少的線，例如 3～4 點的剪接線） */
export function fillet(p: Poly, r: number, n = 8): Poly {
  if (p.length < 3) return p;
  const out: Poly = [p[0]];
  for (let i = 1; i < p.length - 1; i += 1) {
    const a = p[i - 1];
    const b = p[i];
    const c = p[i + 1];
    const t = Math.min(r, dist(a, b) * 0.6, dist(b, c) * 0.6);
    const p1 = add(b, mul(unit(sub(a, b)), t));
    const p2 = add(b, mul(unit(sub(c, b)), t));
    for (let k = 0; k <= n; k += 1) {
      const u = k / n;
      const m = 1 - u;
      out.push({
        x: m * m * p1.x + 2 * m * u * b.x + u * u * p2.x,
        y: m * m * p1.y + 2 * m * u * b.y + u * u * p2.y,
      });
    }
  }
  out.push(lastOf(p));
  return out;
}

/** 兩點之間的三次曲線（用切線方向控制），取樣成折線 */
export function curveBetween(p0: Pt, dir0: Pt, p1: Pt, dir1: Pt, tension = 0.36, n = 18): Poly {
  const d = dist(p0, p1);
  const c1 = add(p0, mul(unit(dir0), d * tension));
  const c2 = sub(p1, mul(unit(dir1), d * tension));
  const out: Poly = [];
  for (let i = 0; i <= n; i += 1) {
    const t = i / n;
    const m = 1 - t;
    out.push({
      x: m ** 3 * p0.x + 3 * m * m * t * c1.x + 3 * m * t * t * c2.x + t ** 3 * p1.x,
      y: m ** 3 * p0.y + 3 * m * m * t * c1.y + 3 * m * t * t * c2.y + t ** 3 * p1.y,
    });
  }
  return out;
}

/** 外框的包圍盒 */
export function bbox(polys: Poly[]): { minX: number; minY: number; maxX: number; maxY: number } {
  const all = polys.flat();
  return {
    minX: Math.min(...all.map((q) => q.x)),
    minY: Math.min(...all.map((q) => q.y)),
    maxX: Math.max(...all.map((q) => q.x)),
    maxY: Math.max(...all.map((q) => q.y)),
  };
}
export const bboxCenter = (p: Poly): Pt => {
  const b = bbox([p]);
  return pt((b.minX + b.maxX) / 2, (b.minY + b.maxY) / 2);
};

/** 由一堆折線算出畫布範圍（四周留邊） */
export function viewBoxOf(polys: Poly[], pad = { left: 5, right: 5, top: 5, bottom: 5 }) {
  const b = bbox(polys);
  return {
    minX: b.minX - pad.left,
    minY: b.minY - pad.top,
    width: b.maxX - b.minX + pad.left + pad.right,
    height: b.maxY - b.minY + pad.top + pad.bottom,
  };
}

/* ---------- 原型的各段線 ---------- */

export interface WaistDartInfo {
  x: number;
  w: number;
  topY: number;
}

export interface FrontModel {
  WL: number;
  /** 前領圍 SNP → FNP */
  neck: Poly;
  /** 肩線 SNP → SP */
  shoulder: Poly;
  /** 袖襱上段 SP → 上褶線端點 */
  armUpper: Poly;
  /** 袖襱下段 G → 腋下點 */
  armLower: Poly;
  /** 把胸褶關起來要轉的角度（正 = 順時針，把 G 轉到上褶線端點） */
  closeDeg: number;
  /** 脇腰褶 c 的一半：前片脇邊在腰線上往前中心側移進去的量 */
  halfC: number;
  /** 前片脇邊在腰線上的點 */
  sideWaist: Pt;
  /** 前腰褶 a、b */
  a: WaistDartInfo;
  b: WaistDartInfo;
}

export function frontModel(g: BodiceGeometry): FrontModel {
  const WL = g.params.BL;
  const wd = g.waistDarts;
  const halfC = wd.c.width / 2;
  return {
    WL,
    neck: sampleSegs(g.frontNeckCurve),
    shoulder: [g.frontSNP, g.frontSP],
    armUpper: sampleSegs(g.frontArmholeUpper),
    armLower: sampleSegs(g.frontArmholeLower),
    closeDeg: angleBetween(g.BP, g.G, g.bustDartUpper),
    halfC,
    sideWaist: pt(g.sideX + halfC, WL),
    a: { x: wd.a.x, w: wd.a.width, topY: wd.a.topY },
    b: { x: wd.b.x, w: wd.b.width, topY: wd.b.topY },
  };
}

export interface BackModel {
  WL: number;
  neck: Poly; // A → 後 SNP
  shoulder: Poly; // 後 SNP → 後 SP
  armhole: Poly; // 後 SP → 腋下點
  halfC: number;
  sideWaist: Pt;
  /** 後腰褶 d、e，以及後中心的 f（f 只往前側收） */
  d: WaistDartInfo;
  e: WaistDartInfo;
  fWidth: number;
  fTopY: number;
}

export function backModel(g: BodiceGeometry): BackModel {
  const WL = g.params.BL;
  const wd = g.waistDarts;
  const halfC = wd.c.width / 2;
  return {
    WL,
    neck: sampleSegs(g.backNeckCurve),
    shoulder: [g.backSNP, g.backSP],
    armhole: sampleSegs(g.backArmhole),
    halfC,
    sideWaist: pt(g.sideX - halfC, WL),
    d: { x: wd.d.x, w: wd.d.width, topY: wd.d.topY },
    e: { x: wd.e.x, w: wd.e.width, topY: wd.e.topY },
    fWidth: wd.f.width,
    fTopY: wd.f.topY,
  };
}

/** 腰線由 x0 走到 x1，途中遇到的褶子畫成 V 形 */
export function waistEdge(x0: number, x1: number, darts: WaistDartInfo[], WL: number): Poly {
  const dir = Math.sign(x1 - x0) || 1;
  const sorted = [...darts].sort((p, q) => dir * (p.x - q.x));
  const out: Poly = [pt(x0, WL)];
  sorted.forEach((d) => {
    const l = pt(d.x - d.w / 2, WL);
    const r = pt(d.x + d.w / 2, WL);
    out.push(dir > 0 ? l : r, pt(d.x, d.topY), dir > 0 ? r : l);
  });
  out.push(pt(x1, WL));
  return out;
}

export function dartVee(d: WaistDartInfo, WL: number): string {
  return L(pt(d.x - d.w / 2, WL), pt(d.x, d.topY), pt(d.x + d.w / 2, WL));
}

/** 後肩褶：兩條褶線取一樣長（教科書原型兩條線差約 0.5 cm，縫合前必須一樣長） */
export function backShoulderDart(g: BodiceGeometry) {
  const E = g.E;
  const mid = lerp(g.shoulderDartLeg1, g.shoulderDartLeg2, 0.5);
  const h = dist(E, mid);
  const u = unit(sub(mid, E));
  const nrm = pt(-u.y, u.x);
  const half = g.shoulderDartWidth / 2;
  const len = Math.hypot(h, half);
  const tipA = add(mid, mul(nrm, half));
  const tipB = add(mid, mul(nrm, -half));
  const leg1 = add(E, mul(unit(sub(tipB, E)), len));
  const leg2 = add(E, mul(unit(sub(tipA, E)), len));
  // 讓 leg1 一定是 x 較小（靠領圍）的那一條
  const [n1, n2] = leg1.x <= leg2.x ? [leg1, leg2] : [leg2, leg1];
  return { E, leg1: n1, leg2: n2, mid, legLen: len, angle: angleBetween(E, n2, n1) };
}

/** 折線上弧長 s 的位置與前進方向（單位向量） */
export function pointAndDirAt(p: Poly, s: number): { pt: Pt; dir: Pt } {
  let acc = 0;
  for (let i = 0; i < p.length - 1; i += 1) {
    const d = dist(p[i], p[i + 1]);
    if (acc + d >= s - 1e-9 || i === p.length - 2) {
      const t = d === 0 ? 0 : Math.min(1, Math.max(0, (s - acc) / d));
      return { pt: lerp(p[i], p[i + 1], t), dir: unit(sub(p[i + 1], p[i])) };
    }
    acc += d;
  }
  return { pt: p[0], dir: pt(1, 0) };
}

/** 對合記號（短橫線）：在折線弧長 s 處，朝 inward 那一側畫一小段 */
export function notchAt(p: Poly, s: number, inward: Pt, len = 0.9): [Pt, Pt] {
  const { pt: q, dir } = pointAndDirAt(p, s);
  let n = pt(-dir.y, dir.x);
  if ((inward.x - q.x) * n.x + (inward.y - q.y) * n.y < 0) n = pt(-n.x, -n.y);
  return [q, add(q, mul(n, len))];
}

/* ---------- 前片、後片的縱向剪接（派內爾線、公主線）---------- */

export interface FrontPanel {
  th: number;
  /** 剪接線在上緣（肩線或袖襱）的起點，與它轉動後的位置 */
  Q: Pt;
  Qr: Pt;
  Tc: Poly;
  Ts: Poly;
  TsRot: Poly;
  Wr: Pt;
  Wl: Pt;
  seamC: Poly;
  seamS: Poly;
  centerOutline: Poly;
  sideOutline: Poly;
  sectorBefore: Poly;
  sectorAfter: Poly;
  lenC: number;
  lenS: number;
}

/**
 * 前片縱向剪接：從上緣（肩線＋袖襱上段，自 SNP 起算弧長 sQ）的 Q 點，經過 BP，到腰線。
 * 胸褶用旋轉法轉到剪接線上；腰褶 a、b 合併成寬 wp 的剪接褶。
 */
export function frontPanel(g: BodiceGeometry, fm: FrontModel, sQ: number, wp: number, r = 4): FrontPanel {
  const { BP, bodyWidth: TW } = g;
  const th = fm.closeDeg;
  const T = joinPolys(fm.shoulder, fm.armUpper);
  const [Tc, Ts] = splitAtLen(T, sQ);
  const Q = lastOf(Tc);
  const rot = (p: Pt): Pt => rotateAround(p, BP, -th);
  const TsRot = Ts.map(rot);
  const Qr = rot(Q);
  const Wr = pt(BP.x + wp / 2, fm.WL);
  const Wl = pt(BP.x - wp / 2, fm.WL);
  const seamC = fillet([Q, BP, Wr], r);
  const seamS = fillet([Qr, BP, Wl], r);
  const centerOutline = joinPolys(fm.neck, [g.FNP, pt(TW, fm.WL), Wr], revPoly(seamC), revPoly(Tc));
  const sideOutline = joinPolys(TsRot, fm.armLower, [fm.sideWaist, Wl], revPoly(seamS));
  const sectorBefore = joinPolys([BP, Q], Ts);
  const sectorAfter = rotPoly(sectorBefore, BP, -th);
  return {
    th,
    Q,
    Qr,
    Tc,
    Ts,
    TsRot,
    Wr,
    Wl,
    seamC,
    seamS,
    centerOutline,
    sideOutline,
    sectorBefore,
    sectorAfter,
    lenC: polyLen(seamC),
    lenS: polyLen(seamS),
  };
}

export interface BackPanel {
  E: Pt;
  leg1: Pt;
  leg2: Pt;
  Wl: Pt;
  Wr: Pt;
  seamC: Poly;
  seamS: Poly;
  centerOutline: Poly;
  sideOutline: Poly;
  lenC: number;
  lenS: number;
  /** 後中心線在腰線的位置（f 褶往前側收） */
  cbWaist: Pt;
}

/**
 * 後片縱向剪接：從後肩褶（兩條褶線就是剪接線的上半段）經過 E，垂直往下到腰線；
 * 腰褶 d、e 合併成寬 wp 的剪接褶。
 */
export function backPanel(g: BodiceGeometry, bm: BackModel, wp: number, r = 4): BackPanel {
  const sd = backShoulderDart(g);
  const { E, leg1, leg2 } = sd;
  const Wl = pt(E.x - wp / 2, bm.WL);
  const Wr = pt(E.x + wp / 2, bm.WL);
  const seamC = fillet([leg1, E, Wl], r);
  const seamS = fillet([leg2, E, Wr], r);
  const cbWaist = pt(bm.fWidth, bm.WL);
  const centerOutline = joinPolys(
    bm.neck,
    [leg1],
    seamC.slice(1),
    [cbWaist, pt(0, E.y), g.A],
  );
  const sideOutline = joinPolys([leg2], [g.backSP], bm.armhole, [bm.sideWaist, Wr], revPoly(seamS));
  return { E, leg1, leg2, Wl, Wr, seamC, seamS, centerOutline, sideOutline, lenC: polyLen(seamC), lenS: polyLen(seamS), cbWaist };
}
