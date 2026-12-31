/**
 * 單元五（款式袖：5-9 ～ 5-15）共用工具。
 * 袖子座標：袖中心線 x = 0、袖山點 (0, 0)，後側是負 x，前側是正 x。
 */
import type { PatternShape } from '../types/pattern';
import {
  L,
  add,
  continuePath,
  dist,
  hermite,
  mul,
  path,
  pt,
  reverseSegs,
  rotateAround,
  sub,
  unit,
  type BodiceGeometry,
  type CubicSeg,
  type Pt,
} from './kit';
import type { SleeveGeometry } from './_sleeveGeometry';

export type Tf = (p: Pt) => Pt;

export const FILL_PIECE = 'rgba(79, 70, 229, 0.12)';
export const FILL_AMBER = 'rgba(217, 119, 6, 0.16)';

/* ---------- 路徑小工具 ---------- */

/** 接續直線（不含 M） */
export const lineTo = (...pts: Pt[]): string => pts.map((p) => `L ${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' ');
/** 折線路徑 */
export const polyPath = (pts: Pt[], close = false): string => `${L(...pts)}${close ? ' Z' : ''}`;
export const polyLength = (pts: Pt[]): number => {
  let t = 0;
  for (let i = 1; i < pts.length; i += 1) t += dist(pts[i - 1], pts[i]);
  return t;
};
export const mapPts = (pts: Pt[], f: Tf): Pt[] => pts.map(f);
export const shiftPt = (p: Pt, dx: number, dy: number): Pt => pt(p.x + dx, p.y + dy);

/** 把貝茲曲線取樣成折線（每段 n 點，含起點） */
export function sampleSegs(segs: CubicSeg[], n = 14): Pt[] {
  const out: Pt[] = [segs[0].p0];
  for (const s of segs) {
    for (let i = 1; i <= n; i += 1) {
      const t = i / n;
      const m = 1 - t;
      out.push(
        pt(
          m ** 3 * s.p0.x + 3 * m * m * t * s.c1.x + 3 * m * t * t * s.c2.x + t ** 3 * s.p1.x,
          m ** 3 * s.p0.y + 3 * m * m * t * s.c1.y + 3 * m * t * t * s.c2.y + t ** 3 * s.p1.y,
        ),
      );
    }
  }
  return out;
}

/** 折線上從起點量 d cm 的位置 */
export function pointAtArc(poly: Pt[], d: number): Pt {
  let acc = 0;
  for (let i = 1; i < poly.length; i += 1) {
    const seg = dist(poly[i - 1], poly[i]);
    if (acc + seg >= d) {
      const k = seg === 0 ? 0 : (d - acc) / seg;
      return pt(poly[i - 1].x + (poly[i].x - poly[i - 1].x) * k, poly[i - 1].y + (poly[i].y - poly[i - 1].y) * k);
    }
    acc += seg;
  }
  return poly[poly.length - 1];
}

/** 一串點之間畫順的曲線：兩端水平、中間用相鄰點連線當切線（由左往右） */
export function capCurveThrough(pts: Pt[]): CubicSeg[] {
  const tans = pts.map((_, i) => (i === 0 || i === pts.length - 1 ? pt(1, 0) : unit(sub(pts[i + 1], pts[i - 1]))));
  return pts.slice(0, -1).map((p, i) => hermite(p, tans[i], pts[i + 1], tans[i + 1], 0.36));
}

/* ---------- 袖山折線與剪開的片 ---------- */

/** 整條袖山曲線取樣：後腋下點 → 袖山點 → 前腋下點（袖座標） */
export function capPolyline(s: SleeveGeometry, n = 14): Pt[] {
  const back = sampleSegs(reverseSegs(s.backCap), n);
  const front = sampleSegs(s.frontCap, n);
  return [...back, ...front.slice(1)];
}

/** 袖山折線在 x 的高度（y） */
export function yAtX(poly: Pt[], x: number): number {
  if (x <= poly[0].x) return poly[0].y;
  for (let i = 1; i < poly.length; i += 1) {
    if (x <= poly[i].x) {
      const dx = poly[i].x - poly[i - 1].x;
      const k = dx === 0 ? 0 : (x - poly[i - 1].x) / dx;
      return poly[i - 1].y + (poly[i].y - poly[i - 1].y) * k;
    }
  }
  return poly[poly.length - 1].y;
}

/** 袖子上 x0～x1 之間、袖口線 yBottom 以上的一條（上緣是袖山曲線） */
export function stripPolygon(poly: Pt[], x0: number, x1: number, yBottom: number): Pt[] {
  const mid = poly.filter((p) => p.x > x0 + 1e-6 && p.x < x1 - 1e-6);
  return [pt(x0, yBottom), pt(x0, yAtX(poly, x0)), ...mid, pt(x1, yAtX(poly, x1)), pt(x1, yBottom)];
}

/** 袖原型的外框路徑（後袖口 → 後腋下 → 袖山 → 前腋下 → 前袖口 → 封口） */
export function sleeveOutlineD(s: SleeveGeometry, S: Tf): string {
  const sh = (segs: CubicSeg[]) =>
    segs.map((g) => ({ p0: S(g.p0), c1: S(g.c1), c2: S(g.c2), p1: S(g.p1) }));
  return `${L(S(s.backWrist), S(s.backUnderarm))} ${continuePath(reverseSegs(sh(s.backCap)))} ${continuePath(sh(s.frontCap))} ${lineTo(S(s.frontWrist), S(s.backWrist))} Z`;
}

/** 底圖：淡淡的袖原型（外框、中心線、袖肘線） */
export function sleeveUnderlay(s: SleeveGeometry, S: Tf, prefix = 'sl'): PatternShape[] {
  return [
    path(`${prefix}-outline`, sleeveOutlineD(s, S), 'structure'),
    path(`${prefix}-center`, L(S(s.capTop), S(s.wristCenter)), 'construction', { dashArray: '0.7 0.5' }),
    path(`${prefix}-elbow`, L(S(s.backElbow), S(s.frontElbow)), 'construction', { dashArray: '0.7 0.5' }),
  ];
}

/* ---------- 扇形展開（繞袖山上的點轉開） ---------- */

export interface FanPiece {
  T: Tf;
  /** 這片相對原位轉了幾度（rotateAround 的正負號） */
  deg: number;
  /** 整體等於繞這個點轉 deg 度（用來做 motion） */
  center: Pt;
}

/**
 * 依序繞切線上端的點轉開。pivots[j] 是第 j 條切線（在第 j 片與第 j+1 片之間）的上端點，
 * thetas[j] 是這條切線要張開的角度（度，正值）。fixed 是不動的那一片。
 */
export function fanChain(pivots: Pt[], thetas: number[], fixed: number): FanPiece[] {
  const n = pivots.length + 1;
  const Ts: Tf[] = new Array(n);
  const degs: number[] = new Array(n).fill(0);
  Ts[fixed] = (p) => p;
  for (let k = fixed + 1; k < n; k += 1) {
    const prev = Ts[k - 1];
    const P = pivots[k - 1];
    const th = thetas[k - 1];
    Ts[k] = (p) => prev(rotateAround(p, P, -th));
    degs[k] = degs[k - 1] - th;
  }
  for (let k = fixed - 1; k >= 0; k -= 1) {
    const next = Ts[k + 1];
    const P = pivots[k];
    const th = thetas[k];
    Ts[k] = (p) => next(rotateAround(p, P, th));
    degs[k] = degs[k + 1] + th;
  }
  return Ts.map((T, k) => {
    const deg = degs[k];
    if (Math.abs(deg) < 1e-9) return { T, deg: 0, center: pt(0, 0) };
    const t = T(pt(0, 0));
    const a = (deg * Math.PI) / 180;
    const c = Math.cos(a);
    const sn = Math.sin(a);
    const det = (1 - c) ** 2 + sn ** 2;
    return { T, deg, center: pt(((1 - c) * t.x - sn * t.y) / det, (sn * t.x + (1 - c) * t.y) / det) };
  });
}

/* ---------- 記號：布紋線、合印 ---------- */

/** 布紋線：一條線、兩端箭頭 */
export function grainLine(id: string, a: Pt, b: Pt, opts: { delay?: number; duration?: number } = {}): PatternShape {
  const u = unit(sub(b, a));
  const head = (tip: Pt, dir: Pt): string => {
    const back = mul(dir, -1.4);
    const n = pt(-dir.y, dir.x);
    const h1 = add(add(tip, back), mul(n, 0.55));
    const h2 = sub(add(tip, back), mul(n, 0.55));
    return `M ${h1.x.toFixed(2)} ${h1.y.toFixed(2)} L ${tip.x.toFixed(2)} ${tip.y.toFixed(2)} L ${h2.x.toFixed(2)} ${h2.y.toFixed(2)}`;
  };
  return path(id, `${L(a, b)} ${head(b, u)} ${head(a, mul(u, -1))}`, 'structure', {
    accent: 'amber',
    strokeWidth: 0.9,
    delay: opts.delay,
    duration: opts.duration ?? 0.8,
  });
}

/** 合印（對位記號）：從邊上的點往外畫一小段短線 */
export function notchMark(id: string, p: Pt, outward: Pt, opts: { delay?: number; len?: number } = {}): PatternShape {
  const u = unit(outward);
  const q = add(p, mul(u, opts.len ?? 0.9));
  return path(id, L(p, q), 'structure', { accent: 'amber', strokeWidth: 1.3, delay: opts.delay, duration: 0.3 });
}

/* ---------- 連身袖（5-14、5-15） ---------- */

export interface KimonoOpts {
  /** 袖線與水平線的夾角（度） */
  alpha: number;
  /** 單片袖口寬（前或後各一片） */
  cuff: number;
  /** 腋下點在胸圍線下方幾 cm（負數 = 在上方） */
  drop: number;
  /** 腋下圓角的長度（兩邊各取這麼長），0 = 不圓 */
  corner: number;
  /** 袖線從 SP 量起的長度；沒給就用 SL */
  topLen?: number;
}

export interface KimonoPiece {
  side: 'back' | 'front';
  /** 袖線方向（單位向量，往袖口） */
  d: Pt;
  /** 往下的法線（單位向量，從袖線指向袖下） */
  n: Pt;
  SNP: Pt;
  SP: Pt;
  /** 肩線方向（單位向量，往 SP） */
  w: Pt;
  C1: Pt;
  C2: Pt;
  /** 腋下點（脇邊線上） */
  Pu: Pt;
  topLen: number;
  /** 袖下線長（C2 到 Pu） */
  underLen: number;
  /** 圓角起點（袖下線上）與終點（脇邊線上） */
  cornerA: Pt;
  cornerB: Pt;
  /** 腋下點的外側缺口角（袖下線往袖口方向與脇邊往下之間的角度，度） */
  wedgeDeg: number;
}

function kimonoBuild(g: BodiceGeometry, side: 'back' | 'front', o: KimonoOpts, topLen: number): KimonoPiece {
  const a = (o.alpha * Math.PI) / 180;
  const sx = side === 'back' ? 1 : -1;
  const d = pt(sx * Math.cos(a), Math.sin(a));
  const n = pt(-sx * Math.sin(a), Math.cos(a));
  const SP = side === 'back' ? g.backSP : g.frontSP;
  const SNP = side === 'back' ? g.backSNP : g.frontSNP;
  const w = unit(sub(SP, SNP));
  const C1 = add(SP, mul(d, topLen));
  const C2 = add(C1, mul(n, o.cuff));
  const Pu = pt(g.sideX, g.bustLineY + o.drop);
  const u = unit(sub(Pu, C2));
  const underLen = dist(C2, Pu);
  const cornerA = o.corner > 0 ? sub(Pu, mul(u, o.corner)) : Pu;
  const cornerB = o.corner > 0 ? pt(Pu.x, Pu.y + o.corner) : Pu;
  const toCuff = mul(u, -1);
  const wedgeDeg = (Math.acos(Math.max(-1, Math.min(1, toCuff.y))) * 180) / Math.PI;
  return { side, d, n, SNP, SP, w, C1, C2, Pu, topLen, underLen, cornerA, cornerB, wedgeDeg };
}

/**
 * 算出連身袖的後片與前片。後片的袖線從 SP 量 topLen（預設 SL）；
 * 前片的袖線長度會微調，讓前後袖下線一樣長。
 */
export function kimonoPair(g: BodiceGeometry, SL: number, o: KimonoOpts): { back: KimonoPiece; front: KimonoPiece } {
  const back = kimonoBuild(g, 'back', o, o.topLen ?? SL);
  let lo = SL - 15;
  let hi = SL + 15;
  for (let i = 0; i < 40; i += 1) {
    const mid = (lo + hi) / 2;
    if (kimonoBuild(g, 'front', o, mid).underLen < back.underLen) lo = mid;
    else hi = mid;
  }
  const front = kimonoBuild(g, 'front', o, (lo + hi) / 2);
  return { back, front };
}

/** 連身袖一片的完成外框（身片座標，之後用 tf 平移） */
export function kimonoOutlineD(g: BodiceGeometry, k: KimonoPiece, tf: Tf, round = 3, closeEnd = true): string {
  const WL = g.params.BL;
  const neck = k.side === 'back' ? g.backNeckCurve : g.frontNeckCurve;
  const mv = (segs: CubicSeg[]) => segs.map((s) => ({ p0: tf(s.p0), c1: tf(s.c1), c2: tf(s.c2), p1: tf(s.p1) }));
  // 領圍曲線要從中心線端畫到 SNP
  const segs = dist(neck[0].p0, k.SNP) < dist(neck[neck.length - 1].p1, k.SNP) ? reverseSegs(neck) : neck;
  const m = mv(segs);
  const inP = sub(k.SP, mul(k.w, round));
  const outP = add(k.SP, mul(k.d, round));
  const q = (c: Pt, p: Pt) => `Q ${tf(c).x.toFixed(2)} ${tf(c).y.toFixed(2)} ${tf(p).x.toFixed(2)} ${tf(p).y.toFixed(2)}`;
  const start = `M ${m[0].p0.x.toFixed(2)} ${m[0].p0.y.toFixed(2)}`;
  const side = pt(g.sideX, WL);
  const centerBottom = k.side === 'back' ? pt(0, WL) : pt(g.bodyWidth, WL);
  const corner =
    k.cornerA === k.Pu
      ? lineTo(tf(k.Pu))
      : `${lineTo(tf(k.cornerA))} ${q(k.Pu, k.cornerB)}`;
  return `${start} ${continuePath(m)} ${lineTo(tf(inP))} ${q(k.SP, outP)} ${lineTo(tf(k.C1), tf(k.C2))} ${corner} ${lineTo(tf(side), tf(centerBottom))}${closeEnd ? ' Z' : ''}`;
}
