/**
 * 單元六（上）領型：共用函式
 * - 取樣曲線、偏移線、交點
 * - 「弧形領片」：領圍線與領上緣都是同心圓弧（環形的一段）
 * - 平領：把前後肩線在 SNP 合起來，算出領圍線與領外緣
 */
import type { PatternShape, PatternStep, PatternViewBox } from '../types/pattern';
import {
  L,
  angleBetween,
  dist,
  fmt,
  path,
  point,
  pt,
  rotateAround,
  segsLength,
  sub,
  text,
  translatePt,
  type BodiceGeometry,
  type CubicSeg,
  type Pt,
} from './kit';

/* ---------- 步驟小工具 ---------- */

export function numberSteps(steps: Array<Omit<PatternStep, 'stepNumber'>>): PatternStep[] {
  return steps.map((s, i) => ({ ...s, stepNumber: i + 1 }));
}

/** 沒指定 delay 的圖形，依序一條一條出現 */
export function sequence(shapes: PatternShape[], start = 0, gap = 0.7): PatternShape[] {
  return shapes.map((s, i) => ({ ...s, delay: s.delay ?? start + i * gap }) as PatternShape);
}

export const viewBoxFrom = (pts: Pt[], pad = 5): PatternViewBox => {
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const minX = Math.min(...xs) - pad;
  const minY = Math.min(...ys) - pad;
  return { minX, minY, width: Math.max(...xs) + pad - minX, height: Math.max(...ys) + pad - minY };
};

/* ---------- 曲線取樣 ---------- */

const cubicAt = (s: CubicSeg, t: number): Pt => {
  const m = 1 - t;
  return {
    x: m ** 3 * s.p0.x + 3 * m * m * t * s.c1.x + 3 * m * t * t * s.c2.x + t ** 3 * s.p1.x,
    y: m ** 3 * s.p0.y + 3 * m * m * t * s.c1.y + 3 * m * t * t * s.c2.y + t ** 3 * s.p1.y,
  };
};
const cubicTan = (s: CubicSeg, t: number): Pt => {
  const m = 1 - t;
  const d = {
    x: 3 * m * m * (s.c1.x - s.p0.x) + 6 * m * t * (s.c2.x - s.c1.x) + 3 * t * t * (s.p1.x - s.c2.x),
    y: 3 * m * m * (s.c1.y - s.p0.y) + 6 * m * t * (s.c2.y - s.c1.y) + 3 * t * t * (s.p1.y - s.c2.y),
  };
  const l = Math.hypot(d.x, d.y) || 1;
  return { x: d.x / l, y: d.y / l };
};

/** 把貝茲曲線取樣成點與單位切線（沿行進方向） */
export function sampleSegs(segs: CubicSeg[], per = 14): { pts: Pt[]; tans: Pt[] } {
  const pts: Pt[] = [];
  const tans: Pt[] = [];
  segs.forEach((s, si) => {
    for (let i = si === 0 ? 0 : 1; i <= per; i += 1) {
      pts.push(cubicAt(s, i / per));
      tans.push(cubicTan(s, i / per));
    }
  });
  return { pts, tans };
}

export const polyLength = (pts: Pt[]): number => {
  let t = 0;
  for (let i = 1; i < pts.length; i += 1) t += dist(pts[i - 1], pts[i]);
  return t;
};

/** 沿行進方向右手邊偏移 w（螢幕座標，向東走時右手邊是向下） */
export const offsetByTans = (pts: Pt[], tans: Pt[], w: number): Pt[] =>
  pts.map((p, i) => ({ x: p.x - tans[i].y * w, y: p.y + tans[i].x * w }));

export const shiftPts = (pts: Pt[], dx: number, dy: number): Pt[] => pts.map((p) => translatePt(p, dx, dy));

/** 折線上離起點 s 公分的點（回傳點與單位切線） */
export function pointAtLength(pts: Pt[], s: number): { p: Pt; tan: Pt; index: number } {
  let acc = 0;
  for (let i = 1; i < pts.length; i += 1) {
    const seg = dist(pts[i - 1], pts[i]);
    if (acc + seg >= s || i === pts.length - 1) {
      const t = seg > 0 ? Math.min(1, Math.max(0, (s - acc) / seg)) : 0;
      return {
        p: { x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * t, y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * t },
        tan: { x: (pts[i].x - pts[i - 1].x) / (seg || 1), y: (pts[i].y - pts[i - 1].y) / (seg || 1) },
        index: i - 1,
      };
    }
    acc += seg;
  }
  return { p: pts[0], tan: { x: 1, y: 0 }, index: 0 };
}

interface Inter {
  ia: number;
  ib: number;
  p: Pt;
}
/** 兩條折線的交點（取 a 線上最靠後的一個） */
export function polyIntersect(a: Pt[], b: Pt[]): Inter | null {
  let best: Inter | null = null;
  for (let i = 0; i + 1 < a.length; i += 1) {
    for (let j = 0; j + 1 < b.length; j += 1) {
      const r = { x: a[i + 1].x - a[i].x, y: a[i + 1].y - a[i].y };
      const s = { x: b[j + 1].x - b[j].x, y: b[j + 1].y - b[j].y };
      const den = r.x * s.y - r.y * s.x;
      if (Math.abs(den) < 1e-12) continue;
      const qp = { x: b[j].x - a[i].x, y: b[j].y - a[i].y };
      const t = (qp.x * s.y - qp.y * s.x) / den;
      const u = (qp.x * r.y - qp.y * r.x) / den;
      if (t >= -1e-9 && t <= 1 + 1e-9 && u >= -1e-9 && u <= 1 + 1e-9) {
        const p = { x: a[i].x + r.x * t, y: a[i].y + r.y * t };
        if (!best || i + t > best.ia) best = { ia: i + t, ib: j + u, p };
      }
    }
  }
  return best;
}

/** 把折線上的一個角改成圓角（二次貝茲取樣） */
export function roundCorner(prev: Pt, corner: Pt, next: Pt, r: number, k = 7): Pt[] {
  const a = sub(prev, corner);
  const b = sub(next, corner);
  const la = Math.hypot(a.x, a.y) || 1;
  const lb = Math.hypot(b.x, b.y) || 1;
  const rr = Math.min(r, la * 0.9, lb * 0.9);
  const s = { x: corner.x + (a.x / la) * rr, y: corner.y + (a.y / la) * rr };
  const e = { x: corner.x + (b.x / lb) * rr, y: corner.y + (b.y / lb) * rr };
  const out: Pt[] = [];
  for (let i = 0; i <= k; i += 1) {
    const t = i / k;
    const m = 1 - t;
    out.push({
      x: m * m * s.x + 2 * m * t * corner.x + t * t * e.x,
      y: m * m * s.y + 2 * m * t * corner.y + t * t * e.y,
    });
  }
  return out;
}

/** 對封閉多邊形的指定頂點做圓角（idx 為頂點編號清單，r 為半徑） */
export function roundPolygon(pts: Pt[], idxs: number[], r: number): Pt[] {
  const out: Pt[] = [];
  pts.forEach((p, i) => {
    if (idxs.includes(i)) {
      const prev = pts[(i - 1 + pts.length) % pts.length];
      const next = pts[(i + 1) % pts.length];
      out.push(...roundCorner(prev, p, next, r));
    } else out.push(p);
  });
  return out;
}

export const polyPath = (pts: Pt[], close = false): string => (close ? `${L(...pts)} Z` : L(...pts));

/* ---------- 領圍長度 ---------- */

export interface NeckInfo {
  /** 後領圍長 */
  back: number;
  /** 前領圍長 */
  front: number;
  /** 前後領圍長合計（領圍線的長度） */
  total: number;
}
export function neckInfo(g: BodiceGeometry): NeckInfo {
  const back = segsLength(g.backNeckCurve);
  const front = segsLength(g.frontNeckCurve);
  return { back, front, total: back + front };
}

/**
 * 第一步常用的圖：把後領圍、前領圍量出來。
 * 後領圍在原位，前領圍平移到右邊，兩條並排好比較。回傳要加入的圖形。
 */
export function neckMeasureShapes(g: BodiceGeometry, prefix: string, extraDx = 0): { shapes: PatternShape[]; frontShift: Pt; info: NeckInfo } {
  const info = neckInfo(g);
  const shift = pt(g.backNeckWidth + 7 - g.frontSNP.x + extraDx, g.backSNP.y - g.frontSNP.y);
  const fSeg = g.frontNeckCurve.map((s) => ({
    p0: translatePt(s.p0, shift.x, shift.y),
    c1: translatePt(s.c1, shift.x, shift.y),
    c2: translatePt(s.c2, shift.x, shift.y),
    p1: translatePt(s.p1, shift.x, shift.y),
  }));
  const fs = sampleSegs(fSeg, 14).pts;
  const bs = sampleSegs(g.backNeckCurve, 20).pts;
  const shapes: PatternShape[] = [
    path(`${prefix}-back`, polyPath(bs), 'structure', { accent: 'indigo', duration: 1.0 }),
    point(`${prefix}-pa`, g.A, '後中心', { labelOffset: { dx: 0, dy: -1.0 }, delay: 0.1 }),
    point(`${prefix}-psnp`, g.backSNP, 'SNP', { labelOffset: { dx: 0.4, dy: -1.0 }, delay: 0.9 }),
    text(`${prefix}-tb`, pt((g.A.x + g.backSNP.x) / 2, g.A.y + 2.8), `後領圍 ${fmt(info.back)}`, {
      anchor: 'middle',
      accent: 'amber',
      weight: 'semibold',
      delay: 1.2,
    }),
    path(`${prefix}-front`, polyPath(fs), 'structure', { accent: 'indigo', delay: 1.6, duration: 1.2 }),
    point(`${prefix}-fsnp`, fSeg[0].p0, 'SNP', { labelOffset: { dx: -0.2, dy: -1.0 }, delay: 1.7 }),
    point(`${prefix}-fnp`, fSeg[fSeg.length - 1].p1, '前中心', { labelOffset: { dx: 0.4, dy: -1.0 }, delay: 2.6 }),
    text(`${prefix}-tf`, pt(fSeg[0].p0.x + 4.6, fSeg[fSeg.length - 1].p1.y + 2.6), `前領圍 ${fmt(info.front)}`, {
      anchor: 'middle',
      accent: 'amber',
      weight: 'semibold',
      delay: 2.8,
    }),
  ];
  return { shapes, frontShift: shift, info };
}

/* ---------- 弧形領片 ---------- */

export interface BandOpts {
  /** 領圍線（縫合線）弧長 */
  len: number;
  /** 領圍線兩端的高低差（前端比後中心高或低多少，正數） */
  rise: number;
  /** 後中心的領寬（從領圍線量到另一邊） */
  hBack: number;
  /** 前端的領寬 */
  hFront: number;
  /** true：弧心在領片這一側（領圍線往前端翹起，像立領的台）；false：弧心在領圍線的另一側（前端下垂，像平領、領面） */
  centreOnCollarSide: boolean;
  /** 領片是在領圍線的上方（true）還是下方（false） */
  collarUp: boolean;
  /** 取樣點數 */
  n?: number;
}
export interface Band {
  phi: number;
  R: number;
  len: number;
  seam: Pt[];
  edge: Pt[];
  seamLen: number;
  edgeLen: number;
  /** 領圍線上離後中心 s 公分的點 */
  seamAt: (s: number) => Pt;
  /** 領圍線上離後中心 s 公分處，往領片外側 h 公分的點（h 不給就用該處領寬） */
  edgeAt: (s: number, h?: number) => Pt;
  /** 領圍線在 s 處往前走的單位方向 */
  tanAt: (s: number) => Pt;
  widthAt: (s: number) => number;
}

/** 由「兩端高低差」解出圓心角：len·(1−cosφ)/φ = rise */
export function solvePhi(len: number, rise: number): number {
  if (rise < 1e-6) return 1e-4;
  let lo = 1e-4;
  let hi = 3;
  for (let i = 0; i < 60; i += 1) {
    const mid = (lo + hi) / 2;
    const r = (len * (1 - Math.cos(mid))) / mid;
    if (r < rise) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

export function makeBand(o: BandOpts): Band {
  const phi = solvePhi(o.len, o.rise);
  const R = o.len / phi;
  const d = o.centreOnCollarSide === o.collarUp ? 1 : -1; // d=+1：弧心在上方
  const n = o.n ?? 30;
  const width = (a: number) => o.hBack + ((o.hFront - o.hBack) * a) / phi;
  const at = (a: number, h: number | null): Pt => {
    const hh = h ?? width(a);
    // 領片在弧心這一側：半徑變小；在另一側：半徑變大
    const inside = o.centreOnCollarSide;
    const rho = inside ? R - hh : R + hh;
    return { x: rho * Math.sin(a), y: -d * R + d * rho * Math.cos(a) };
  };
  const seam: Pt[] = [];
  const edge: Pt[] = [];
  for (let i = 0; i <= n; i += 1) {
    const a = (phi * i) / n;
    seam.push({ x: R * Math.sin(a), y: -d * R + d * R * Math.cos(a) });
    edge.push(at(a, null));
  }
  return {
    phi,
    R,
    len: o.len,
    seam,
    edge,
    seamLen: polyLength(seam),
    edgeLen: polyLength(edge),
    seamAt: (s) => at((s / o.len) * phi, 0),
    edgeAt: (s, h) => at((s / o.len) * phi, h ?? null),
    tanAt: (s) => {
      const a = (s / o.len) * phi;
      const v = { x: Math.cos(a), y: -d * Math.sin(a) };
      return v;
    },
    widthAt: (s) => width((s / o.len) * phi),
  };
}

/** 領片外框（封閉多邊形頂點）：領圍線 → 前端 → 領上緣倒著回來 */
export function bandOutline(b: Band, opts: { dx?: number; dy?: number; tipSkew?: number; roundFront?: number } = {}): Pt[] {
  const { dx = 0, dy = 0, tipSkew = 0, roundFront = 0 } = opts;
  const seam = b.seam.slice();
  let edge = b.edge.slice();
  const pts: Pt[] = [...seam];
  if (tipSkew) {
    const t = b.tanAt(b.len);
    const e = edge[edge.length - 1];
    const tip = { x: e.x + t.x * tipSkew, y: e.y + t.y * tipSkew };
    edge = [...edge.slice(0, -1), tip];
  }
  pts.push(...edge.slice().reverse());
  let out = pts;
  if (roundFront > 0) {
    const iSeamEnd = seam.length - 1;
    const iEdgeEnd = seam.length;
    out = roundPolygon(pts, tipSkew ? [iSeamEnd] : [iSeamEnd, iEdgeEnd], roundFront);
  }
  return shiftPts(out, dx, dy);
}

/** 領片圓弧的曲率對照：給定高低差，回傳領上緣（或外緣）長度與傾斜角 */
export function leanAngleDeg(seamLen: number, edgeLen: number, width: number): number {
  // 全圈領圍 = 2 × 半圈；半徑差 = 長度差 ×2 /(2π) = 長度差 / π
  return (Math.atan(Math.abs(seamLen - edgeLen) / Math.PI / width) * 180) / Math.PI;
}

/* ---------- 平領：前後肩線在 SNP 合起來 ---------- */

export interface FlatLayout {
  snp: Pt;
  /** 前片繞 SNP 轉動的角度（度，負 = 逆時針），由原位（SNP 重疊、肩線朝兩邊）轉到現在 */
  rotDeg: number;
  /** 完全合起來（肩線重疊成同一條）所需角度 */
  fullDeg: number;
  /** 少轉的角度（= 肩線重疊量造成） */
  backoffDeg: number;
  backPts: Pt[];
  backTans: Pt[];
  frontPts: Pt[];
  frontTans: Pt[];
  /** 前片平移（讓前 SNP 對到後 SNP） */
  shift: Pt;
  backSP: Pt;
  frontSP: Pt;
  frontSP0: Pt;
  /** 前中心下端的點與方向（前中心線） */
  frontFNP: Pt;
  cfDir: Pt;
  cfStubEnd: Pt;
  cfStubEnd0: Pt;
  frontFNP0: Pt;
  /** 領外緣（已在 SNP 附近剪掉交疊的部分） */
  outer: Pt[];
  outerBackEnd: number;
  /** 領圍線（內緣）全部的點，後中心 → 前中心 */
  inner: Pt[];
  innerLen: number;
  /** 領片外框（封閉） */
  polygon: Pt[];
  spGap: number;
  width: number;
}

export function flatLayout(g: BodiceGeometry, overlap: number, width: number, roundR = 2.5): FlatLayout {
  const snp = g.backSNP;
  const shift = sub(g.backSNP, g.frontSNP);
  const frontSP0 = translatePt(g.frontSP, shift.x, shift.y);
  const fullDeg = angleBetween(snp, frontSP0, g.backSP);
  const backoffDeg = ((overlap / g.frontShoulderLength) * 180) / Math.PI;
  const rotDeg = fullDeg + backoffDeg;
  const rot = (p: Pt): Pt => rotateAround(translatePt(p, shift.x, shift.y), snp, rotDeg);
  const rotVec = (v: Pt): Pt => {
    const o = rotateAround({ x: v.x, y: v.y }, { x: 0, y: 0 }, rotDeg);
    return o;
  };
  const b = sampleSegs(g.backNeckCurve, 20);
  const f = sampleSegs(g.frontNeckCurve, 14);
  const frontPts = f.pts.map(rot);
  const frontTans = f.tans.map(rotVec);
  const backOff = offsetByTans(b.pts, b.tans, width);
  const frontOff = offsetByTans(frontPts, frontTans, width);
  const hit = polyIntersect(backOff, frontOff);
  let outer: Pt[];
  let outerBackEnd: number;
  if (hit) {
    const ia = Math.floor(hit.ia);
    const ib = Math.floor(hit.ib);
    outer = [...backOff.slice(0, ia + 1), hit.p, ...frontOff.slice(ib + 1)];
    outerBackEnd = ia + 1;
  } else {
    outer = [...backOff, ...frontOff.slice(1)];
    outerBackEnd = backOff.length - 1;
  }
  const inner = [...b.pts, ...frontPts.slice(1)];
  const cfDir = rotVec({ x: 0, y: 1 });
  const frontFNP = rot(g.FNP);
  const cfStubEnd = { x: frontFNP.x + cfDir.x * 6, y: frontFNP.y + cfDir.y * 6 };
  const frontFNP0 = translatePt(g.FNP, shift.x, shift.y);
  const cfStubEnd0 = { x: frontFNP0.x, y: frontFNP0.y + 6 };
  // 外框：內緣（後中心→前中心）、前端、外緣倒著回來
  const poly: Pt[] = [...inner, ...outer.slice().reverse()];
  const frontOuterEndIdx = inner.length; // 外緣最後一點（前端）在 poly 的位置
  const rounded = roundPolygon(poly, [frontOuterEndIdx], roundR);
  return {
    snp,
    rotDeg,
    fullDeg,
    backoffDeg,
    backPts: b.pts,
    backTans: b.tans,
    frontPts,
    frontTans,
    shift,
    backSP: g.backSP,
    frontSP: rot(g.frontSP),
    frontSP0,
    frontFNP,
    cfDir,
    cfStubEnd,
    cfStubEnd0,
    frontFNP0,
    outer,
    outerBackEnd,
    inner,
    innerLen: polyLength(inner),
    polygon: rounded,
    spGap: dist(rot(g.frontSP), g.backSP),
    width,
  };
}

/** 平領版面裡所有會用到的點（算畫布範圍用） */
export function flatLayoutPoints(l: FlatLayout, g: BodiceGeometry): Pt[] {
  return [
    g.A,
    pt(0, 6),
    l.backSP,
    l.frontSP,
    l.frontSP0,
    l.cfStubEnd,
    l.cfStubEnd0,
    l.frontFNP,
    ...l.polygon,
    ...l.inner,
  ];
}

/* ---------- 布紋線（兩端有箭頭的線） ---------- */

export function grainArrow(id: string, a: Pt, b: Pt, opts: { delay?: number; label?: string } = {}): PatternShape[] {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l = Math.hypot(dx, dy) || 1;
  const u = { x: dx / l, y: dy / l };
  const n = { x: -u.y, y: u.x };
  const h = 0.55;
  const head = (p: Pt, s: number): string =>
    L(
      { x: p.x - u.x * h * s + n.x * h * 0.45, y: p.y - u.y * h * s + n.y * h * 0.45 },
      p,
      { x: p.x - u.x * h * s - n.x * h * 0.45, y: p.y - u.y * h * s - n.y * h * 0.45 },
    );
  const out: PatternShape[] = [
    path(`${id}-line`, L(a, b), 'structure', { accent: 'amber', strokeWidth: 0.7, delay: opts.delay, duration: 0.8 }),
    path(`${id}-h1`, head(a, -1), 'structure', { accent: 'amber', strokeWidth: 0.7, delay: opts.delay },),
    path(`${id}-h2`, head(b, 1), 'structure', { accent: 'amber', strokeWidth: 0.7, delay: opts.delay }),
  ];
  if (opts.label) {
    out.push(
      text(`${id}-label`, pt((a.x + b.x) / 2 + 0.5, (a.y + b.y) / 2), opts.label, {
        anchor: 'start',
        accent: 'amber',
        weight: 'semibold',
        persist: true,
        delay: opts.delay,
      }),
    );
  }
  return out;
}

/** 剪口（刀口）記號：在 p 點，朝 dir 方向畫一小段 */
export function notchMark(id: string, p: Pt, dir: Pt, len = 0.8, delay?: number): PatternShape {
  return path(id, L(p, { x: p.x + dir.x * len, y: p.y + dir.y * len }), 'structure', {
    accent: 'amber',
    strokeWidth: 1.2,
    delay,
  });
}
