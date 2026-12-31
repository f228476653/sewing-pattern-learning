/**
 * 單元三（褶子轉移）共用的幾何工具。
 *
 * 核心概念：衣片外框是一圈「線段」（loop），起點 a、終點 b 就是舊褶的兩條褶線端點，
 * 舊褶在 b → pivot → a 之間。要把褶子移到外框上的 P 點：
 *   - 『下半』模式：從 a 走到 P 的那一段繞 pivot 轉過去，把 a 轉到 b（舊褶關起來）。
 *   - 『上半』模式：從 P 走到 b 的那一段繞 pivot 轉過去，把 b 轉到 a。
 * 兩種做法得到的版型形狀一樣（只差一個整體旋轉），哪一種少動就用哪一種。
 */
import {
  L,
  add,
  angleBetween,
  computeBodiceGeometry,
  continuePath,
  dist,
  lerp,
  mid,
  mul,
  pt,
  reverseSegs,
  rotateAround,
  rotateSegs,
  segsToPath,
  sub,
  unit,
  type BodiceGeometry,
  type CubicSeg,
  type Pt,
} from './kit';

export { computeBodiceGeometry };

/* ---------- 線段與曲線 ---------- */

/** 直線也用貝茲線段表示，這樣整圈外框可以統一處理 */
export const lineSeg = (a: Pt, b: Pt): CubicSeg => ({ p0: a, c1: lerp(a, b, 1 / 3), c2: lerp(a, b, 2 / 3), p1: b });

export function bezierPt(s: CubicSeg, t: number): Pt {
  const m = 1 - t;
  return {
    x: m ** 3 * s.p0.x + 3 * m * m * t * s.c1.x + 3 * m * t * t * s.c2.x + t ** 3 * s.p1.x,
    y: m ** 3 * s.p0.y + 3 * m * m * t * s.c1.y + 3 * m * t * t * s.c2.y + t ** 3 * s.p1.y,
  };
}

/** de Casteljau 把一段貝茲曲線在 t 處切成兩段 */
export function splitSeg(s: CubicSeg, t: number): [CubicSeg, CubicSeg] {
  const a = lerp(s.p0, s.c1, t);
  const b = lerp(s.c1, s.c2, t);
  const c = lerp(s.c2, s.p1, t);
  const d = lerp(a, b, t);
  const e = lerp(b, c, t);
  const f = lerp(d, e, t);
  return [
    { p0: s.p0, c1: a, c2: d, p1: f },
    { p0: f, c1: e, c2: c, p1: s.p1 },
  ];
}

/** 在一串線段上找離 P 最近的位置（第幾段、段內 t、距離） */
export function locate(segs: CubicSeg[], P: Pt): { i: number; t: number; d: number } {
  let best = { i: 0, t: 0, d: Infinity };
  segs.forEach((s, i) => {
    const n = 400;
    for (let k = 0; k <= n; k += 1) {
      const d = dist(bezierPt(s, k / n), P);
      if (d < best.d) best = { i, t: k / n, d };
    }
    // 在最佳點附近再細修
    let lo = Math.max(0, best.t - 1 / n);
    let hi = Math.min(1, best.t + 1 / n);
    if (best.i === i) {
      for (let k = 0; k < 40; k += 1) {
        const m1 = lo + (hi - lo) / 3;
        const m2 = hi - (hi - lo) / 3;
        if (dist(bezierPt(s, m1), P) < dist(bezierPt(s, m2), P)) hi = m2;
        else lo = m1;
      }
      const t = (lo + hi) / 2;
      const d = dist(bezierPt(s, t), P);
      if (d <= best.d) best = { i, t, d };
    }
  });
  return best;
}

/** 在 P 處把一串線段切成「前半」與「後半」（P 取整條線上最近的點） */
export function splitChain(segs: CubicSeg[], P: Pt): { before: CubicSeg[]; after: CubicSeg[]; point: Pt } {
  const { i, t } = locate(segs, P);
  if (t < 1e-4) return { before: segs.slice(0, i), after: segs.slice(i), point: segs[i].p0 };
  if (t > 1 - 1e-4) return { before: segs.slice(0, i + 1), after: segs.slice(i + 1), point: segs[i].p1 };
  const [s1, s2] = splitSeg(segs[i], t);
  return { before: [...segs.slice(0, i), s1], after: [s2, ...segs.slice(i + 1)], point: s1.p1 };
}

/** 曲線上走了全長的 frac（0~1）處的點 */
export function pointAlong(segs: CubicSeg[], frac: number): Pt {
  const n = 200;
  const pts: Pt[] = [];
  segs.forEach((s) => {
    for (let k = 0; k < n; k += 1) pts.push(bezierPt(s, k / n));
  });
  pts.push(segs[segs.length - 1].p1);
  let total = 0;
  const acc = [0];
  for (let k = 1; k < pts.length; k += 1) {
    total += dist(pts[k], pts[k - 1]);
    acc.push(total);
  }
  const target = total * frac;
  for (let k = 1; k < pts.length; k += 1) {
    if (acc[k] >= target) {
      const u = (target - acc[k - 1]) / (acc[k] - acc[k - 1] || 1);
      return lerp(pts[k - 1], pts[k], u);
    }
  }
  return pts[pts.length - 1];
}

/** 一串線段的長度（cm） */
export const chainLength = (segs: CubicSeg[]): number => {
  let total = 0;
  segs.forEach((s) => {
    let prev = s.p0;
    for (let k = 1; k <= 60; k += 1) {
      const p = bezierPt(s, k / 60);
      total += dist(p, prev);
      prev = p;
    }
  });
  return total;
};

/** 褶尖：從 pivot 沿褶口中心線走 backoff 公分 */
export function tipOf(pivot: Pt, x: Pt, y: Pt, backoff: number): Pt {
  const m = mid(x, y);
  return lerp(pivot, m, Math.min(1, backoff / (dist(pivot, m) || 1)));
}

/* ---------- 前片、後片的外框 ---------- */

/** 前片外框一圈：G → 袖襱下段 → 脇邊 → 腰線 → 前中心 → 領圍 → 肩線 → 袖襱上段 → 上褶線端點 */
export function frontLoop(g: BodiceGeometry): CubicSeg[] {
  const WL = g.params.BL;
  return [
    ...g.frontArmholeLower,
    lineSeg(g.sidePoint, pt(g.sideX, WL)),
    lineSeg(pt(g.sideX, WL), pt(g.bodyWidth, WL)),
    lineSeg(pt(g.bodyWidth, WL), g.FNP),
    ...reverseSegs(g.frontNeckCurve),
    lineSeg(g.frontSNP, g.frontSP),
    ...g.frontArmholeUpper,
  ];
}

/**
 * 後肩褶。原型把兩條褶線端點直接點在肩線上，兩條褶線長度會差約 1 mm；
 * 縫的時候兩條褶線必須一樣長，所以這裡把第二條褶線端點沿著它自己的方向，
 * 調成和第一條等長（偏離肩線不到 1.5 mm，畫面上看不出來）。
 */
export function backShoulderDart(g: BodiceGeometry): { E: Pt; leg1: Pt; leg2: Pt; angle: number; width: number } {
  const { E, shoulderDartLeg1: leg1, shoulderDartLeg2 } = g;
  const leg2 = add(E, mul(unit(sub(shoulderDartLeg2, E)), dist(E, leg1)));
  return { E, leg1, leg2, angle: Math.abs(angleBetween(E, leg1, leg2)), width: dist(leg1, leg2) };
}

/** 後片外框一圈：褶線2 → 後 SP → 袖襱 → 脇邊 → 腰線 → 後中心 → 後領圍 → 後 SNP → 褶線1 */
export function backLoop(g: BodiceGeometry, leg1: Pt, leg2: Pt): CubicSeg[] {
  const WL = g.params.BL;
  return [
    lineSeg(leg2, g.backSP),
    ...g.backArmhole,
    lineSeg(g.sidePoint, pt(g.sideX, WL)),
    lineSeg(pt(g.sideX, WL), pt(0, WL)),
    lineSeg(pt(0, WL), g.A),
    ...g.backNeckCurve,
    lineSeg(g.backSNP, leg1),
  ];
}

/* ---------- 褶子轉移 ---------- */

export interface TransferOptions {
  /** 褶尖離 pivot 的距離（cm），預設 3 */
  backoff?: number;
  /** 這次轉走舊褶的幾分之幾（0~1），預設 1 = 全部轉走。小於 1 時舊褶位置會留下一部分 */
  fraction?: number;
  /** 強制用哪一半去轉；不填就選比較短的那一半 */
  mode?: 'lower' | 'upper';
}

export interface Transfer {
  mode: 'lower' | 'upper';
  /** 實際轉動的角度（度，螢幕座標正 = 順時針）。動畫的 fromDeg 要用 −angle */
  angle: number;
  /** 舊褶全部的角度（度，取絕對值） */
  fullAngle: number;
  pivot: Pt;
  /** 新褶線在外框上的位置（固定的那一側）與轉過去之後的位置 */
  P: Pt;
  Pr: Pt;
  /** 新褶的褶口寬（P 到 P′ 的直線距離） */
  width: number;
  tip: Pt;
  /** 舊褶還剩多少（fraction < 1 才有） */
  remain?: { a: Pt; b: Pt; tip: Pt; width: number };
  fixed: CubicSeg[];
  moving: CubicSeg[];
  movingRot: CubicSeg[];
  /** 轉動前、轉動後的那一片（填色用的封閉路徑） */
  pieceBefore: string;
  pieceAfter: string;
  /** 轉完之後完整的外框（含新褶，封閉路徑） */
  outline: string;
  /** 新褶的三角形 */
  dartPath: string;
  rot: (p: Pt) => Pt;
}

/**
 * 把舊褶（loop 起點 a ~ 終點 b，頂點在 pivot）轉移到外框上的 P 點。
 * P 會被貼到外框上離它最近的位置。
 */
export function transferDart(loop: CubicSeg[], pivot: Pt, P0: Pt, opts: TransferOptions = {}): Transfer {
  const { backoff = 3, fraction = 1 } = opts;
  const a = loop[0].p0;
  const b = loop[loop.length - 1].p1;
  const { before, after, point: P } = splitChain(loop, P0);
  const lowerLen = chainLength(before);
  const upperLen = chainLength(after);
  const mode = opts.mode ?? (lowerLen <= upperLen ? 'lower' : 'upper');
  const full = mode === 'lower' ? angleBetween(pivot, a, b) : angleBetween(pivot, b, a);
  const angle = full * fraction;
  const rot = (p: Pt) => rotateAround(p, pivot, angle);

  let fixed: CubicSeg[];
  let moving: CubicSeg[];
  let pieceBefore: string;
  if (mode === 'lower') {
    moving = before;
    fixed = after;
    pieceBefore = `${L(pivot, a)} ${continuePath(moving)} Z`;
  } else {
    moving = after;
    fixed = before;
    pieceBefore = `${L(pivot, P)} ${continuePath(moving)} Z`;
  }
  const movingRot = rotateSegs(moving, pivot, angle);
  const Pr = rot(P);
  const pieceAfter = (() => {
    if (mode === 'lower') return `${L(pivot, rot(a))} ${continuePath(movingRot)} Z`;
    return `${L(pivot, Pr)} ${continuePath(movingRot)} Z`;
  })();
  const tip = tipOf(pivot, P, Pr, backoff);

  let remain: Transfer['remain'];
  let outline: string;
  if (mode === 'lower') {
    // 固定的上半：P → … → b；舊褶剩下的部分 b → 褶尖 → a′；轉過去的下半 a′ → … → P′
    const a2 = rot(a);
    let d = segsToPath(fixed);
    if (fraction < 0.999) {
      const t0 = tipOf(pivot, b, a2, backoff);
      remain = { a: a2, b, tip: t0, width: dist(a2, b) };
      d += ` ${L(t0, a2).replace(/^M/, 'L')}`;
    }
    d += ` ${continuePath(movingRot)} ${L(tip, P).replace(/^M/, 'L')} Z`;
    outline = d;
  } else {
    // 固定的下半：a → … → P；新褶 P → 褶尖 → P′；轉過去的上半 P′ → … → b′；舊褶剩下的部分 b′ → 褶尖 → a
    const b2 = rot(b);
    let d = `${segsToPath(fixed)} ${L(tip, Pr).replace(/^M/, 'L')} ${continuePath(movingRot)}`;
    if (fraction < 0.999) {
      const t0 = tipOf(pivot, b2, a, backoff);
      remain = { a, b: b2, tip: t0, width: dist(a, b2) };
      d += ` ${L(t0, a).replace(/^M/, 'L')}`;
    }
    outline = `${d} Z`;
  }
  const dartPath = `${L(P, tip, Pr)} Z`;
  return {
    mode,
    angle,
    fullAngle: Math.abs(full),
    pivot,
    P,
    Pr,
    width: dist(P, Pr),
    tip,
    remain,
    fixed,
    moving,
    movingRot,
    pieceBefore,
    pieceAfter,
    outline,
    dartPath,
    rot,
  };
}

/** 前片的胸褶轉移（pivot = BP） */
export function transferFront(g: BodiceGeometry, P: Pt, opts: TransferOptions = {}): Transfer {
  return transferDart(frontLoop(g), g.BP, P, opts);
}

/** 讓標註、文字的偏移量跟著畫布寬度放大（畫布比 63 cm 寬時） */
export const scaleOf = (viewBoxWidth: number): number => Math.max(1, viewBoxWidth / 63);

/** 沿著 a→b 畫一條小波浪線（抽褶符號） */
export function wavyPath(a: Pt, b: Pt, waves = 6, amp = 0.35): string {
  const dir = unit(sub(b, a));
  const nrm = pt(-dir.y, dir.x);
  const len = dist(a, b);
  const pts: Pt[] = [];
  const n = waves * 4;
  for (let k = 0; k <= n; k += 1) {
    const u = k / n;
    const w = Math.sin(u * waves * 2 * Math.PI) * amp;
    pts.push(add(lerp(a, b, u), mul(nrm, w)));
  }
  void len;
  return L(...pts);
}

/* ---------- 一個褶子拆成好幾個 ---------- */

export interface Split {
  /** 舊褶全部的角度（度，取絕對值） */
  fullAngle: number;
  /** 每一片（最後一片不動）：轉動前、轉動後的線段、轉動角度、封閉填色路徑 */
  pieces: Array<{
    before: CubicSeg[];
    after: CubicSeg[];
    angle: number;
    pieceBefore: string;
    pieceAfter: string;
    rot: (p: Pt) => Pt;
  }>;
  /** 每個新褶：兩邊褶線端點、褶口寬、褶尖、角度 */
  darts: Array<{ X: Pt; Y: Pt; width: number; tip: Pt; angle: number; path: string }>;
  outline: string;
}

/**
 * 把舊褶拆成好幾個新褶。targets 依序是外框上的位置（從 a 走向 b 的順序），
 * weights 是各自分到舊褶的比例（加起來要等於 1）。
 * 第 k 片轉動的角度 = 全角度 × (1 − 前 k 個比例的總和)，最後一片不動。
 */
export function transferSplit(
  loop: CubicSeg[],
  pivot: Pt,
  targets: Pt[],
  weights: number[],
  backoffs: number | number[] = 3,
): Split {
  const a = loop[0].p0;
  const b = loop[loop.length - 1].p1;
  const full = angleBetween(pivot, a, b);
  const chains: CubicSeg[][] = [];
  let rest = loop;
  targets.forEach((t) => {
    const sp = splitChain(rest, t);
    chains.push(sp.before);
    rest = sp.after;
  });
  chains.push(rest);
  let cum = 0;
  const angles = chains.map((_, k) => {
    if (k > 0) cum += weights[k - 1];
    return full * (1 - cum);
  });
  const pieces = chains.map((chain, k) => {
    const angle = angles[k];
    const rot = (p: Pt) => rotateAround(p, pivot, angle);
    const after = rotateSegs(chain, pivot, angle);
    const start = chain[0].p0;
    return {
      before: chain,
      after,
      angle,
      pieceBefore: `${L(pivot, start)} ${continuePath(chain)} Z`,
      pieceAfter: `${L(pivot, rot(start))} ${continuePath(after)} Z`,
      rot,
    };
  });
  const darts = targets.map((_, j) => {
    const prev = pieces[j];
    const next = pieces[j + 1];
    const endPt = prev.before[prev.before.length - 1].p1;
    const X = prev.rot(endPt);
    const Y = next.rot(endPt);
    const bo = Array.isArray(backoffs) ? backoffs[j] : backoffs;
    const tip = tipOf(pivot, X, Y, bo);
    return { X, Y, width: dist(X, Y), tip, angle: Math.abs(weights[j] * full), path: `${L(X, tip, Y)} Z` };
  });
  let outline = segsToPath(pieces[0].after);
  darts.forEach((d, j) => {
    outline += ` ${L(d.tip, d.Y).replace(/^M/, 'L')} ${continuePath(pieces[j + 1].after)}`;
  });
  outline += ' Z';
  return { fullAngle: Math.abs(full), pieces, darts, outline };
}
