/**
 * 單元五（C）共用：連袖、拉克蘭、肩章袖、肩襠袖等「袖子和身片連在一起」的製圖工具。
 *
 * 版面：後片放在上排（袖子向右伸出），前片放在下排（袖子向左伸出），
 * 這樣兩片都有足夠的空間讓袖子從肩點延伸出去。
 * 所有幾何都在「身片座標」下算，要畫的時候才用 side.T() 平移到畫布上的位置。
 */
import type { BodyParams, PatternShape, PatternStep } from '../types/pattern';
import {
  L,
  angleBetween,
  computeBodiceGeometry,
  continuePath,
  dist,
  hermite,
  lerp,
  path,
  point,
  pt,
  reverseSegs,
  rotateAround,
  rotateSegs,
  segsLength,
  segsToPath,
  shiftSegs,
  sloperUnderlay,
  smooth,
  smoothSegs,
  text,
  type BodiceGeometry,
  type CubicSeg,
  type Pt,
} from './kit';
import { sleeveStar } from './_sleeveGeometry';

export const f2 = (n: number): string => n.toFixed(2);
export const rad = (d: number): number => (d * Math.PI) / 180;
export const deg = (r: number): number => (r * 180) / Math.PI;
const sub = (a: Pt, b: Pt): Pt => ({ x: a.x - b.x, y: a.y - b.y });
const addp = (a: Pt, b: Pt): Pt => ({ x: a.x + b.x, y: a.y + b.y });
const mulp = (a: Pt, k: number): Pt => ({ x: a.x * k, y: a.y * k });
const dot = (a: Pt, b: Pt): number => a.x * b.x + a.y * b.y;
const unitp = (a: Pt): Pt => {
  const l = Math.hypot(a.x, a.y) || 1;
  return { x: a.x / l, y: a.y / l };
};

/** 設計值（常用參考值，會在課文裡說明是參考值） */
export const LIFT = 1; // 肩點抬高量
export const CUFF_HALF = 12; // 袖口半寬（袖口 24 cm）
export const DART_DROP = 5; // 前片脇褶位置：腋下點往下

/* ---------------- 曲線取樣 ---------------- */

export function densify(segs: CubicSeg[], per = 60): { pts: Pt[]; cum: number[] } {
  const pts: Pt[] = [segs[0].p0];
  for (const s of segs) {
    for (let i = 1; i <= per; i += 1) {
      const t = i / per;
      const m = 1 - t;
      pts.push({
        x: m ** 3 * s.p0.x + 3 * m * m * t * s.c1.x + 3 * m * t * t * s.c2.x + t ** 3 * s.p1.x,
        y: m ** 3 * s.p0.y + 3 * m * m * t * s.c1.y + 3 * m * t * t * s.c2.y + t ** 3 * s.p1.y,
      });
    }
  }
  const cum = [0];
  for (let i = 1; i < pts.length; i += 1) cum.push(cum[i - 1] + dist(pts[i], pts[i - 1]));
  return { pts, cum };
}

export function curveLength(segs: CubicSeg[]): number {
  const d = densify(segs);
  return d.cum[d.cum.length - 1];
}

/** 曲線上離起點 s cm 的點（s 超出範圍時取端點） */
export function pointAtArc(segs: CubicSeg[], s: number): Pt {
  const { pts, cum } = densify(segs);
  if (s <= 0) return pts[0];
  if (s >= cum[cum.length - 1]) return pts[pts.length - 1];
  for (let i = 1; i < pts.length; i += 1) {
    if (cum[i] >= s) {
      const k = (s - cum[i - 1]) / (cum[i] - cum[i - 1]);
      return lerp(pts[i - 1], pts[i], k);
    }
  }
  return pts[pts.length - 1];
}

/** 曲線上 s0～s1 之間等距取 n+1 個點 */
export function subCurvePts(segs: CubicSeg[], s0: number, s1: number, n = 14): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= n; i += 1) out.push(pointAtArc(segs, s0 + ((s1 - s0) * i) / n));
  return out;
}

/** 曲線上的點 p 離起點的弧長（取最近的取樣點） */
export function arcOf(segs: CubicSeg[], p: Pt): number {
  const { pts, cum } = densify(segs);
  let best = 0;
  let bd = Infinity;
  pts.forEach((q, i) => {
    const d = dist(p, q);
    if (d < bd) {
      bd = d;
      best = i;
    }
  });
  return cum[best];
}

/** 曲線與直線（過 p、方向 dir）的交點，回傳弧長最小的那個 */
export function curveLineHit(segs: CubicSeg[], p: Pt, dir: Pt): { pt: Pt; s: number } | null {
  const { pts, cum } = densify(segs);
  const nrm = { x: -dir.y, y: dir.x };
  const sd = pts.map((q) => dot(sub(q, p), nrm));
  for (let i = 1; i < pts.length; i += 1) {
    if (sd[i - 1] === 0 || sd[i - 1] * sd[i] < 0) {
      const k = Math.abs(sd[i - 1]) / (Math.abs(sd[i - 1]) + Math.abs(sd[i]) || 1);
      return { pt: lerp(pts[i - 1], pts[i], k), s: cum[i - 1] + (cum[i] - cum[i - 1]) * k };
    }
  }
  return null;
}

/** 以直線 a-b 為軸鏡射 */
export function reflectAcross(p: Pt, a: Pt, b: Pt): Pt {
  const d = unitp(sub(b, a));
  const v = sub(p, a);
  const proj = mulp(d, dot(v, d));
  const perp = sub(v, proj);
  return sub(addp(a, proj), perp);
}

/* ---------------- 折線加圓角 ---------------- */

/**
 * 折線路徑。radii[i] > 0 表示第 i 個轉角修成圓角。
 * cont = true：接在既有路徑後面（不寫開頭的 M）。
 */
export function polyPath(pts: Pt[], radii: number[] = [], cont = false): string {
  let d = cont ? '' : `M ${f2(pts[0].x)} ${f2(pts[0].y)}`;
  for (let i = 1; i < pts.length; i += 1) {
    const r = radii[i] ?? 0;
    if (r > 0 && i < pts.length - 1) {
      const a = unitp(sub(pts[i - 1], pts[i]));
      const b = unitp(sub(pts[i + 1], pts[i]));
      const ra = Math.min(r, dist(pts[i - 1], pts[i]) / 2);
      const rb = Math.min(r, dist(pts[i + 1], pts[i]) / 2);
      const p1 = addp(pts[i], mulp(a, ra));
      const p2 = addp(pts[i], mulp(b, rb));
      d += ` L ${f2(p1.x)} ${f2(p1.y)} Q ${f2(pts[i].x)} ${f2(pts[i].y)} ${f2(p2.x)} ${f2(p2.y)}`;
    } else {
      d += ` L ${f2(pts[i].x)} ${f2(pts[i].y)}`;
    }
  }
  return d.trim();
}

/** 圓角後的曲線長度（取樣估算）：用來比對縫合長度 */
export function pathLen(pts: Pt[]): number {
  let s = 0;
  for (let i = 1; i < pts.length; i += 1) s += dist(pts[i], pts[i - 1]);
  return s;
}

/* ---------------- 版面 ---------------- */

export type SideName = 'back' | 'front';

export interface SideInfo {
  name: SideName;
  /** 袖子往哪邊伸：後片 +1（向右），前片 −1（向左） */
  sgn: 1 | -1;
  dx: number;
  dy: number;
  SNP: Pt;
  SP: Pt;
  /** 抬高後的肩點 SP′ */
  SPl: Pt;
  /** 肩線長（抬高前後相同） */
  shoulderLen: number;
  /** 抬高後的肩線斜度（度，往袖口方向下降為正） */
  shoulderDeg: number;
  /** 領圍曲線：SNP → 中心線端（後：A，前：FNP） */
  neckOut: CubicSeg[];
  /** 袖襱：SP → 腋下點（前片已把胸褶轉到脇邊，所以是連續的曲線） */
  arm: CubicSeg[];
  /** 腋下點 */
  U: Pt;
  /** 從腋下點往下到腰圍脇邊的折線（後：1 點；前：含褶子的 4 點，不含 U） */
  sideDown: Pt[];
  /** 領圍在中心線上的端點（後：A，前：FNP） */
  neckEnd: Pt;
  /** 腰圍線在中心線上的點 */
  waistCenter: Pt;
  /** 腰圍線在脇邊的點 */
  waistSide: Pt;
  /** 把身片座標平移到畫布座標 */
  T: (p: Pt) => Pt;
  Ts: (segs: CubicSeg[]) => CubicSeg[];
}

export interface Ctx {
  g: BodiceGeometry;
  params: BodyParams;
  SL: number;
  WL: number;
  closeDeg: number;
  P: Pt;
  PRot: Pt;
  tip: Pt;
  back: SideInfo;
  front: SideInfo;
  viewBox: { minX: number; minY: number; width: number; height: number };
  /** 畫布寬 / 63（標註偏移量的放大倍率） */
  k: number;
  /** 脇邊線上「腋下點往下 s cm」的點（後片座標） */
  sideAt: (side: SideName, s: number) => Pt;
}

export interface CtxOptions {
  alphaMin: number;
  alphaMax: number;
  /** 袖子最寬的半幅（估範圍用） */
  hw?: number;
  /** 畫布下方多留的空間（放袖口束帶等） */
  extraBottom?: number;
  /** 前片脇褶離腋下點的距離（預設 5 cm） */
  dartDrop?: number;
}

export function makeCtx(params: BodyParams, o: CtxOptions): Ctx {
  const g = computeBodiceGeometry(params);
  const SL = params.SL ?? 52;
  const WL = params.BL;
  const hw = o.hw ?? 18;
  const closeDeg = angleBetween(g.BP, g.G, g.bustDartUpper);
  const P = pt(g.sideX, g.bustLineY + (o.dartDrop ?? DART_DROP));
  const PRot = rotateAround(P, g.BP, closeDeg);
  const dartMid = lerp(P, PRot, 0.5);
  const tip = lerp(g.BP, dartMid, 3 / dist(g.BP, dartMid));
  const lowerRot = rotateSegs(g.frontArmholeLower, g.BP, closeDeg);
  const sideRot = rotateAround(g.sidePoint, g.BP, closeDeg);

  // 版面
  const reachX = SL * Math.cos(rad(o.alphaMin)) + hw * Math.sin(rad(o.alphaMax)) + 3;
  const reachY = SL * Math.sin(rad(o.alphaMax)) + hw * Math.cos(rad(o.alphaMin)) + 3;
  const maxX = g.backSP.x + reachX + 5;
  const dxF = maxX - 4 - g.bodyWidth;
  const minX = Math.min(-6, g.frontSP.x + dxF - reachX - 5);
  const topY = Math.min(g.backSNP.y, g.frontTopY) - 7;
  const rowBBottom = Math.max(WL, g.backSP.y + reachY) + 4;
  const dyF = rowBBottom + 9 - g.frontTopY;
  const rowFBottom = dyF + Math.max(WL, g.frontSP.y + reachY) + 4;
  const maxY = rowFBottom + 3 + (o.extraBottom ?? 0);
  const viewBox = { minX, minY: topY, width: maxX - minX, height: maxY - topY };

  const mkT = (dx: number, dy: number) => ({
    T: (p: Pt): Pt => pt(p.x + dx, p.y + dy),
    Ts: (s: CubicSeg[]): CubicSeg[] => shiftSegs(s, dx, dy),
  });

  const lift = (SNP: Pt, SP: Pt, sgn: 1 | -1) => {
    const len = dist(SNP, SP);
    const drop = SP.y - SNP.y;
    const ang = Math.asin((drop - LIFT) / len);
    return {
      SPl: pt(SNP.x + sgn * len * Math.cos(ang), SNP.y + len * Math.sin(ang)),
      shoulderLen: len,
      shoulderDeg: deg(ang),
    };
  };
  const lb = lift(g.backSNP, g.backSP, 1);
  const lf = lift(g.frontSNP, g.frontSP, -1);

  const back: SideInfo = {
    name: 'back',
    sgn: 1,
    dx: 0,
    dy: 0,
    SNP: g.backSNP,
    SP: g.backSP,
    ...lb,
    neckOut: reverseSegs(g.backNeckCurve),
    arm: g.backArmhole,
    U: g.sidePoint,
    sideDown: [pt(g.sideX, WL)],
    neckEnd: g.A,
    waistCenter: pt(0, WL),
    waistSide: pt(g.sideX, WL),
    ...mkT(0, 0),
  };
  const front: SideInfo = {
    name: 'front',
    sgn: -1,
    dx: dxF,
    dy: dyF,
    SNP: g.frontSNP,
    SP: g.frontSP,
    ...lf,
    neckOut: g.frontNeckCurve,
    arm: [...g.frontArmholeUpper, ...lowerRot],
    U: sideRot,
    sideDown: [PRot, tip, P, pt(g.sideX, WL)],
    neckEnd: g.FNP,
    waistCenter: pt(g.bodyWidth, WL),
    waistSide: pt(g.sideX, WL),
    ...mkT(dxF, dyF),
  };
  return {
    g,
    params,
    SL,
    WL,
    closeDeg,
    P,
    PRot,
    tip,
    back,
    front,
    viewBox,
    k: viewBox.width / 63,
    sideAt: (side, s) =>
      side === 'back' ? pt(g.sideX, g.bustLineY + s) : rotateAround(pt(g.sideX, g.bustLineY + s), g.BP, closeDeg),
  };
}

/* ---------------- 底圖 ---------------- */

/** 後片用原型底圖；前片用「胸褶已轉到脇邊」的底圖 */
export function baseShapes(c: Ctx): PatternShape[] {
  const { g, front: F } = c;
  const out: PatternShape[] = [...sloperUnderlay(g, { part: 'back', prefix: 'bk', dx: 0, dy: 0 })];
  const T = F.T;
  out.push(
    path('bf-neck', segsToPath(F.Ts(g.frontNeckCurve)), 'structure'),
    path('bf-shoulder', L(T(g.frontSNP), T(g.frontSP)), 'structure'),
    path('bf-armhole', segsToPath(F.Ts(F.arm)), 'structure'),
    path('bf-side-up', L(T(F.U), T(c.PRot)), 'structure'),
    path('bf-dart', L(T(c.PRot), T(c.tip), T(c.P)), 'dart'),
    path('bf-side-low', L(T(c.P), T(F.waistSide)), 'structure'),
    path('bf-waist', L(T(F.waistSide), T(F.waistCenter)), 'structure'),
    path('bf-cf', L(T(g.FNP), T(F.waistCenter)), 'structure'),
    point('bf-snp', T(g.frontSNP), 'SNP', { labelOffset: { dx: -0.4, dy: -0.8 }, anchor: 'end' }),
    point('bf-sp', T(g.frontSP), 'SP', { labelOffset: { dx: -0.6, dy: -0.5 }, anchor: 'end' }),
    point('bf-bp', T(g.BP), 'BP', { labelOffset: { dx: 0.7, dy: -0.6 }, anchor: 'start' }),
  );
  return out;
}

/* ---------------- 袖片（連在身片上的那一片） ---------------- */

export interface Flap {
  side: SideInfo;
  alpha: number;
  d: Pt;
  n: Pt;
  /** 袖山點 = 抬高後的肩點 SP′ */
  O: Pt;
  SL: number;
  hc: number;
  C0: Pt;
  C: Pt;
  Q: Pt;
  /** 袖下線長（袖口角到 Q） */
  ulen: number;
  loc: (u: number, v: number) => Pt;
  toLoc: (p: Pt) => { u: number; v: number };
}

export function makeFlap(s: SideInfo, SL: number, alphaDeg: number, hc: number, Q: Pt): Flap {
  const a = rad(alphaDeg);
  const d = pt(s.sgn * Math.cos(a), Math.sin(a));
  const n = pt(-s.sgn * Math.sin(a), Math.cos(a));
  const O = s.SPl;
  const loc = (u: number, v: number): Pt => pt(O.x + u * d.x + v * n.x, O.y + u * d.y + v * n.y);
  const toLoc = (p: Pt) => ({ u: dot(sub(p, O), d), v: dot(sub(p, O), n) });
  const C0 = loc(SL, 0);
  const C = loc(SL, hc);
  return { side: s, alpha: alphaDeg, d, n, O, SL, hc, C0, C, Q, ulen: dist(C, Q), loc, toLoc };
}

/** 找前片袖角，使前袖下線和後袖下線一樣長 */
export function solveFrontFlap(back: Flap, front: SideInfo, SL: number, hc: number, Qf: Pt): Flap {
  const target = back.ulen;
  let best = back.alpha;
  let bd = Infinity;
  for (let a = 3; a <= 70; a += 0.05) {
    const f = makeFlap(front, SL, a, hc, Qf);
    const e = Math.abs(f.ulen - target);
    if (e < bd) {
      bd = e;
      best = a;
    }
  }
  return makeFlap(front, SL, best, hc, Qf);
}

/** 袖角度與腋下夾角：袖下線和脇邊線（垂直往下）的夾角 */
export function underarmAngle(f: Flap, sideVec: Pt = pt(0, 1)): number {
  const v = unitp(sub(f.C, f.Q));
  const w = unitp(sideVec);
  return deg(Math.acos(Math.max(-1, Math.min(1, dot(v, w)))));
}

/** 袖片多邊形（肩點、袖口上角、袖口下角、腋下點） */
export function flapPoly(f: Flap): string {
  return `M ${f2(f.O.x)} ${f2(f.O.y)} L ${f2(f.C0.x)} ${f2(f.C0.y)} L ${f2(f.C.x)} ${f2(f.C.y)} L ${f2(f.Q.x)} ${f2(f.Q.y)} Z`;
}

/** 把一組點搬到畫布座標 */
export const Tp = (s: SideInfo, pts: Pt[]): Pt[] => pts.map((p) => s.T(p));

/**
 * 連袖外框（一整片：身片加袖子）。從腰圍中心線出發，繞一圈。
 * extraTop：在肩點 SP′ 到袖口上角之間要用的點（預設直線）。
 * cuffPts：袖口線上要經過的點（預設 C0 → C）。
 */
export function dolmanOutline(
  s: SideInfo,
  f: Flap,
  opt: { top?: Pt[]; cuff?: Pt[]; under?: Pt[]; rShoulder?: number; rQ?: number } = {},
): string {
  const T = s.T;
  const top = opt.top ?? [f.O, f.C0];
  const cuff = opt.cuff ?? [f.C0, f.C];
  const under = opt.under ?? [f.C, f.Q];
  const chain = [s.SNP, ...top, ...cuff.slice(1), ...under.slice(1), ...s.sideDown];
  const radii: number[] = [];
  radii[1] = opt.rShoulder ?? 4;
  radii[1 + top.length - 1 + cuff.length - 1 + under.length - 1] = opt.rQ ?? 3;
  // 腰圍中心線 → 往上到領圍端 → 領圍到 SNP → 外框
  const head = `M ${f2(T(s.waistCenter).x)} ${f2(T(s.waistCenter).y)} L ${f2(T(s.neckEnd).x)} ${f2(T(s.neckEnd).y)} ${continuePath(reverseSegs(s.Ts(s.neckOut)))}`;
  const body = polyPath(chain.map(T), radii, true);
  return `${head} ${body} Z`;
}

/** 修圓用的小曲線（兩點之間用 smooth 平滑） */
export const curveThrough = (pts: Pt[]): string => smooth(pts);

/** 一組圖形依序出現（給每個沒有 delay 的圖形加上遞增的 delay） */
export function stag<T extends PatternShape>(shapes: T[], gap = 0.3, start = 0): T[] {
  return shapes.map((s, i) => ('delay' in s && s.delay !== undefined ? s : { ...s, delay: start + i * gap }));
}

/** 畫面上的文字小工具 */
export const label = (
  id: string,
  p: Pt,
  content: string,
  accent: 'indigo' | 'amber' | 'slate' = 'slate',
  anchor: 'start' | 'middle' | 'end' = 'middle',
  size: 'sm' | 'md' | 'lg' = 'md',
) => text(id, p, content, { accent, anchor, size, weight: 'semibold' });

/* ---------------- 平順的袖山曲線（落肩袖用） ---------------- */

export interface SetInSleeve {
  capHeight: number;
  frontHalf: number;
  backHalf: number;
  frontSlant: number;
  backSlant: number;
  frontCap: CubicSeg[];
  backCap: CubicSeg[];
  frontCapLen: number;
  backCapLen: number;
  ease: number;
  bulgeScale: number;
  star: number;
}


/**
 * 依新的袖襱長與袖山高畫出一般袖山曲線（和袖原型同一套做法）。
 * 外凸量用 bulgeScale 倍的原型值（1.85／1.95）；落肩袖的袖山比較平，所以比 1 小。
 */
export function buildSetInSleeve(
  B: number,
  frontAH: number,
  backAH: number,
  capHeight: number,
  gDrop: number,
  bulgeScale: number,
): SetInSleeve {
  const star = sleeveStar(B);
  const frontSlant = frontAH;
  const backSlant = backAH + 1 + star;
  const frontHalf = Math.sqrt(Math.max(0, frontSlant ** 2 - capHeight ** 2));
  const backHalf = Math.sqrt(Math.max(0, backSlant ** 2 - capHeight ** 2));
  const top = pt(0, 0);
  const fU = pt(frontHalf, capHeight);
  const bU = pt(-backHalf, capHeight);
  const fDir = unitp(fU);
  const bDir = unitp(bU);
  const gY = capHeight - gDrop;
  const mk = (dir: Pt, underarm: Pt, ah: number, bulge: number, sgn: 1 | -1) => {
    const quarter = mulp(dir, ah / 4);
    const out = sgn === 1 ? pt(dir.y, -dir.x) : pt(-dir.y, dir.x);
    const bp = addp(quarter, mulp(out, bulge));
    const knee = sgn === 1 ? mulp(dir, gY / dir.y - 1) : mulp(dir, gY / dir.y + 1);
    const tn = unitp(sub(underarm, bp));
    return [
      hermite(top, pt(sgn, 0), bp, dir, 0.4),
      hermite(bp, dir, knee, tn, 0.36),
      hermite(knee, tn, underarm, pt(sgn, 0), 0.36),
    ] as CubicSeg[];
  };
  const frontCap = mk(fDir, fU, frontAH, 1.85 * bulgeScale, 1);
  const backCap = mk(bDir, bU, backAH, 1.95 * bulgeScale, -1);
  const frontCapLen = segsLength(frontCap);
  const backCapLen = segsLength(backCap);
  return {
    capHeight,
    frontHalf,
    backHalf,
    frontSlant,
    backSlant,
    frontCap,
    backCap,
    frontCapLen,
    backCapLen,
    ease: frontCapLen + backCapLen - frontAH - backAH,
    bulgeScale,
    star,
  };
}

/** 求外凸量倍率，讓總吃勢約等於袖襱長的 pct（例如 0.05） */
export function fitSetInSleeve(
  B: number,
  frontAH: number,
  backAH: number,
  capHeight: number,
  gDrop: number,
  pct: number,
): SetInSleeve {
  const target = (frontAH + backAH) * pct;
  let lo = 0;
  let hi = 2.5;
  for (let i = 0; i < 40; i += 1) {
    const mid = (lo + hi) / 2;
    const e = buildSetInSleeve(B, frontAH, backAH, capHeight, gDrop, mid).ease;
    if (e < target) lo = mid;
    else hi = mid;
  }
  return buildSetInSleeve(B, frontAH, backAH, capHeight, gDrop, (lo + hi) / 2);
}



/* ---------------- 分割線（拉克蘭、肩章、育克共用） ---------------- */

export interface Part {
  pts: Pt[];
  /** true = 用平滑曲線通過這些點；false = 折線 */
  curve?: boolean;
  radii?: number[];
}

/** 把幾段連起來變成一條路徑；每段的第一點要等於前一段的最後一點 */
export function chain(parts: Part[], close = true): string {
  let d = `M ${f2(parts[0].pts[0].x)} ${f2(parts[0].pts[0].y)}`;
  for (const part of parts) {
    if (part.pts.length < 2) continue;
    d += part.curve ? ` ${continuePath(smoothSegs(part.pts))}` : ` ${polyPath(part.pts, part.radii ?? [], true)}`;
  }
  return close ? `${d} Z` : d;
}

export interface CutSet {
  /** 袖襱上的終點（分割線接到袖襱的位置）離袖襱起點（SP）的弧長 */
  sA: number;
  armTotal: number;
  A: Pt;
  cutPts: Pt[];
  armLowPts: Pt[];
  armLowMir: Pt[];
  cutLen: number;
  armLowLen: number;
  /** 袖片（連在袖子上的那一片）外框，身片座標 */
  sleeveD: string;
  /** 身片外框，身片座標 */
  bodyD: string;
}

/**
 * 沿著一條分割線（cutPts，從起點 N 到袖襱上的 A）把身片和袖片切開。
 * 袖片的袖襱下段 = 身片袖襱下段「以弦 A–U 為軸翻過來」，所以兩邊一樣長。
 */
export function makeCut(
  s: SideInfo,
  f: Flap,
  o: { A: Pt; cutPts: Pt[]; cutCurve?: boolean; sleeveHead: Part[]; bodyHead: Part[]; topRadii?: number[] },
): CutSet {
  const armTotal = curveLength(s.arm);
  const sA = arcOf(s.arm, o.A);
  const armLowPts = subCurvePts(s.arm, sA, armTotal, 18);
  armLowPts[0] = o.A;
  armLowPts[armLowPts.length - 1] = s.U;
  const armLowMir = armLowPts.map((p, i) => (i === 0 || i === armLowPts.length - 1 ? p : reflectAcross(p, o.A, s.U)));
  const cutPts = o.cutPts;
  const cutLen = o.cutCurve ? pathLen(densify(smoothSegs(cutPts)).pts) : pathLen(cutPts);
  const sleeveD = chain([
    ...o.sleeveHead,
    { pts: [s.SNP, f.O, f.C0, f.C, s.U], radii: o.topRadii },
    { pts: [...armLowMir].reverse(), curve: true },
    { pts: [...cutPts].reverse(), curve: o.cutCurve },
  ]);
  const bodyD = chain([
    ...o.bodyHead,
    { pts: cutPts, curve: o.cutCurve },
    { pts: armLowPts, curve: true },
    { pts: [s.U, ...s.sideDown] },
  ]);
  return {
    sA,
    armTotal,
    A: o.A,
    cutPts,
    armLowPts,
    armLowMir,
    cutLen,
    armLowLen: pathLen(densify(smoothSegs(armLowPts)).pts),
    sleeveD,
    bodyD,
  };
}

/** 領圍曲線上，從 SNP 往中心線量 frac（0～1）長度的點與弧長 */
export function neckPoint(s: SideInfo, frac: number): { pt: Pt; sN: number; total: number } {
  const total = curveLength(s.neckOut);
  const sN = total * frac;
  return { pt: pointAtArc(s.neckOut, sN), sN, total };
}

/** 領圍上：N → SNP 的點列、領圍端 → N 的點列 */
export function neckParts(s: SideInfo, sN: number, total: number): { n2s: Pt[]; e2n: Pt[] } {
  return {
    n2s: subCurvePts(s.neckOut, sN, 0, 8),
    e2n: subCurvePts(s.neckOut, total, sN, 10),
  };
}

/** 往身片內側微彎的分割線：N → 中點（往身體內偏 bow cm）→ A */
export function bowedCut(s: SideInfo, N: Pt, A: Pt, bow: number): Pt[] {
  const m = lerp(N, A, 0.5);
  const v = sub(A, N);
  let perp = unitp(pt(-v.y, v.x));
  if (perp.x * s.sgn > 0) perp = mulp(perp, -1);
  return [N, addp(m, mulp(perp, bow)), A];
}

/** 步驟編號：寫步驟時不用自己填 stepNumber */
export function numberSteps(steps: Array<Omit<PatternStep, 'stepNumber'>>): PatternStep[] {
  return steps.map((st, i) => ({ ...st, stepNumber: i + 1 }));
}

/** 角度弧線的度數（螢幕座標，從 +x 順時針） */
export const screenAngle = (from: Pt, to: Pt): number => deg(Math.atan2(to.y - from.y, to.x - from.x));

/** 把袖片多邊形搬到畫布座標 */
export const flapPolyT = (f: Flap): string =>
  flapPoly({ ...f, O: f.side.T(f.O), C0: f.side.T(f.C0), C: f.side.T(f.C), Q: f.side.T(f.Q) });

/** 把路徑字串（只含 M L Q C Z、絕對座標）整個平移 */
export function shiftD(d: string, dx: number, dy: number): string {
  let i = 0;
  return d.replace(/-?\d+(?:\.\d+)?/g, (m) => {
    const v = Number(m) + (i % 2 === 0 ? dx : dy);
    i += 1;
    return f2(v);
  });
}

/** 肩線方向（SNP → 抬高後的 SP′）的單位向量，以及往身體內側的法線 */
export function shoulderFrame(s: SideInfo): { dir: Pt; inward: Pt } {
  const dir = unitp(sub(s.SPl, s.SNP));
  return { dir, inward: pt(-s.sgn * dir.y, s.sgn * dir.x) };
}
