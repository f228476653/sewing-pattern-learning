/**
 * 單元六（下）共用工具：領子課程（6-9 ～ 6-15）
 * - fitViewBox：依所有圖形自動算畫布
 * - seq：讓一步裡的圖形一條一條依序出現
 * - tailoredFrame / buildTailored：6-10 ～ 6-13 翻領類（直接畫在前衣身上）共用的幾何與步驟
 */
import type { LessonModule, PatternDraft, PatternShape, PatternStep, BodyParams } from '../types/pattern';
import {
  DASH,
  DASH_FINE,
  L,
  add,
  computeBodiceGeometry,
  dim,
  dist,
  fmt,
  hermite,
  lerp,
  lineIntersect,
  mul,
  path,
  point,
  polygon,
  pt,
  rotateAround,
  segsLength,
  segsToPath,
  continuePath,
  smooth,
  smoothSegs,
  reverseSegs,
  type CubicSeg,
  sloperUnderlay,
  sub,
  text,
  unit,
  type BodiceGeometry,
  type Pt,
} from './kit';

/* ---------- 畫布與動畫 ---------- */

/** 取出圖形用到的座標（圓弧指令不逐點） */
function coordsOf(shape: PatternShape): Pt[] {
  switch (shape.kind) {
    case 'point':
    case 'text':
      return [{ x: shape.x, y: shape.y }];
    case 'dimension':
      return [
        { x: shape.x1, y: shape.y1 },
        { x: shape.x2, y: shape.y2 },
      ];
    case 'path': {
      const nums = (shape.d.match(/-?\d*\.?\d+/g) ?? []).map(Number);
      const out: Pt[] = [];
      for (let i = 0; i + 1 < nums.length; i += 2) out.push({ x: nums[i], y: nums[i + 1] });
      return out;
    }
  }
}

/** 依所有圖形算出剛好包住的畫布（四周留 pad） */
export function fitViewBox(
  shapes: PatternShape[],
  pad = { left: 4, right: 4, top: 4, bottom: 4 },
  minRange?: { minX?: number; maxX?: number; minY?: number; maxY?: number },
) {
  let x0 = minRange?.minX ?? Infinity;
  let x1 = minRange?.maxX ?? -Infinity;
  let y0 = minRange?.minY ?? Infinity;
  let y1 = minRange?.maxY ?? -Infinity;
  shapes.forEach((s) =>
    coordsOf(s).forEach((c) => {
      x0 = Math.min(x0, c.x);
      x1 = Math.max(x1, c.x);
      y0 = Math.min(y0, c.y);
      y1 = Math.max(y1, c.y);
    }),
  );
  return { minX: x0 - pad.left, minY: y0 - pad.top, width: x1 - x0 + pad.left + pad.right, height: y1 - y0 + pad.top + pad.bottom };
}

/** 讓一步裡的圖形依序出現：線畫 dur 秒，每個圖形間隔 gap 秒（已自訂 delay 的不動） */
export function seq(shapes: PatternShape[], gap = 0.55, dur = 0.8): PatternShape[] {
  let t = 0;
  return shapes.map((s) => {
    if (s.delay !== undefined) return s;
    const out = { ...s, delay: t } as PatternShape;
    if (s.kind === 'path' && s.duration === undefined) (out as typeof s).duration = dur;
    t += s.kind === 'path' ? gap : gap * 0.5;
    return out;
  });
}

export const FILL_INDIGO = 'rgba(79, 70, 229, 0.12)';
export const FILL_AMBER = 'rgba(217, 119, 6, 0.16)';

/* ---------- 向量小工具 ---------- */

const dot = (a: Pt, b: Pt): number => a.x * b.x + a.y * b.y;
const rad = (d: number): number => (d * Math.PI) / 180;
/** 方向：以水平向右為 0°，往上為正（數學習慣），y 向下的畫面座標 */
export const dirUp = (deg: number): Pt => pt(Math.cos(rad(deg)), -Math.sin(rad(deg)));
/** 鏡射到直線 a-b 的另一側 */
export function mirrorOverLine(p: Pt, a: Pt, b: Pt): Pt {
  const d = unit(sub(b, a));
  const v = sub(p, a);
  const along = dot(v, d);
  const foot = add(a, mul(d, along));
  return sub(mul(foot, 2), p);
}

/* ========================================================================
 * 翻領類（6-10 ～ 6-13）：直接畫在前衣身上
 * ====================================================================== */

export interface TailoredCfg {
  style: 'open' | 'rect' | 'notch' | 'peak';
  /** 前打合い（持出）cm，單排釦 2、雙排釦 7 左右 */
  overlap: number;
  /** 翻折止點在胸圍線下幾 cm（負值＝在胸圍線上方） */
  breakBelowBust: number;
  /** 衿腰（前領立高度）cm */
  stand: number;
  /** 翻領寬（自翻折線垂直量）cm */
  lapelW: number;
  /** 串口線（gorge line）從 SNP 往前下降的角度（度） */
  gorgeDeg: number;
  /** 串口線越過翻折線後延伸的長度 cm（到缺口點 N） */
  gorgeLen: number;
  /** 翻領上緣自缺口點往外上揚的角度（度，0＝水平） */
  topDeg: number;
  /** 領片前端自缺口點往上的角度（度，90＝垂直向上） */
  collarEndDeg: number;
  /** 領尖長度（缺口到領尖）cm */
  collarTipLen: number;
  /** 倒し量 cm */
  layBack: number;
  /** 後領腰（後中心的領座高）cm */
  backStand: number;
  /** 後領面寬（領座以外的翻出部分）cm */
  backFall: number;
  /** 翻領外緣向外微鼓的量 cm */
  lapelBulge: number;
  /** 貼邊寬 cm */
  facingW: number;
}

export interface TailoredFrame {
  g: BodiceGeometry;
  cfg: TailoredCfg;
  TW: number;
  WL: number;
  frontX: number;
  K: Pt;
  T: Pt;
  r: Pt;
  nOut: Pt;
  B: Pt;
  rollTop: Pt;
  Y: Pt;
  N: Pt;
  Pl: Pt; // 翻領尖（攤開位置）
  Ct: Pt; // 領尖
  Nb: Pt;
  Plb: Pt; // 鏡射到衣身上的位置
  bn: number;
  E: Pt;
  F: Pt;
  Fs: Pt;
  Fo: Pt;
  dF: Pt;
  lapelEdge: string;
  lapelSegs: CubicSeg[];
  lapelEdgeBody: string;
  seam: string;
  outerEdge: string;
  outerSegs: CubicSeg[];
  seamSeg: CubicSeg;
  seamLen: number;
  gorgeToNotch: number;
  facing: { S: Pt; mid: Pt; bottom: Pt; d: string };
  sd: (p: Pt) => number;
}

export function tailoredFrame(params: BodyParams, cfg: TailoredCfg): TailoredFrame {
  const g = computeBodiceGeometry(params);
  const TW = g.bodyWidth;
  const WL = params.BL;
  const frontX = TW + cfg.overlap;
  const K = pt(frontX, g.bustLineY + cfg.breakBelowBust);
  const SNP = g.frontSNP;
  const u = unit(sub(SNP, g.frontSP));
  const T = add(SNP, mul(u, cfg.stand));
  const r = unit(sub(T, K));
  const nOut = pt(-r.y, r.x);
  const sd = (p: Pt) => dot(sub(p, K), nOut);
  const B = SNP;
  const gd = pt(Math.cos(rad(cfg.gorgeDeg)), Math.sin(rad(cfg.gorgeDeg)));
  const Y = lineIntersect(B, add(B, gd), K, T) ?? T;
  const N = add(Y, mul(gd, cfg.gorgeLen));
  const topDir = dirUp(cfg.topDeg);
  const sTop = (cfg.lapelW - sd(N)) / dot(topDir, nOut);
  const Pl = add(N, mul(topDir, sTop));
  const Ct = add(N, mul(dirUp(cfg.collarEndDeg), cfg.collarTipLen));
  const Nb = mirrorOverLine(N, K, T);
  const Plb = mirrorOverLine(Pl, K, T);

  // 翻領外緣：K → 微鼓 → 翻領尖
  const midL = lerp(K, Pl, 0.5);
  const bulge = add(midL, mul(nOut, cfg.lapelBulge));
  const lapelSegs = smoothSegs([K, bulge, Pl]);
  const lapelEdge = segsToPath(lapelSegs);
  const midB = lerp(K, Plb, 0.5);
  const lapelEdgeBody = smooth([K, sub(midB, mul(nOut, cfg.lapelBulge)), Plb]);

  // 後領
  const bn = segsLength(g.backNeckCurve);
  const E = add(B, mul(r, bn));
  const phi = (Math.asin(Math.min(0.9, cfg.layBack / bn)) * 180) / Math.PI;
  const c1 = rotateAround(E, B, phi);
  const c2 = rotateAround(E, B, -phi);
  const F = sd(c1) < sd(c2) ? c1 : c2;
  const dF = unit(sub(F, B));
  const cdir = pt(-dF.y, dF.x);
  const Fs = add(F, mul(cdir, cfg.backStand));
  const Fo = add(F, mul(cdir, cfg.backStand + cfg.backFall));
  const seamSeg = hermite(B, r, F, dF, 0.36);
  const seam = segsToPath([seamSeg]);
  const seamLen = segsLength([seamSeg]);
  const mOut = lerp(Fo, Ct, 0.5);
  const outerSeg1 = hermite(Fo, mul(dF, -1), Ct, unit(sub(Ct, add(mOut, mul(dF, 0)))), 0.34);
  const outerEdge = segsToPath([outerSeg1]);
  const outerSegs = [outerSeg1];

  // 貼邊（內緣）：肩線上離 SNP 3.5 cm → 微彎 → 離前端 facingW
  const S = add(SNP, mul(unit(sub(g.frontSP, SNP)), 3.5));
  const bottom = pt(frontX - cfg.facingW, WL);
  const faceMid = pt(frontX - cfg.facingW - 0.3, K.y);
  const facingD = smooth([S, pt(lerp(S, faceMid, 0.5).x + 0.5, lerp(S, faceMid, 0.5).y), faceMid, bottom]);

  return {
    g,
    cfg,
    TW,
    WL,
    frontX,
    K,
    T,
    r,
    nOut,
    B,
    rollTop: add(T, mul(r, bn + 1)),
    Y,
    N,
    Pl,
    Ct,
    Nb,
    Plb,
    bn,
    E,
    F,
    Fs,
    Fo,
    dF,
    lapelEdge,
    lapelSegs,
    lapelEdgeBody,
    seam,
    outerEdge,
    outerSegs,
    seamSeg,
    seamLen,
    gorgeToNotch: dist(B, N),
    facing: { S, mid: faceMid, bottom, d: facingD },
    sd,
  };
}

export type StepKey =
  | 'overlap'
  | 'breakpt'
  | 'roll'
  | 'gorge'
  | 'lapelBody'
  | 'mirror'
  | 'backline'
  | 'backcollar'
  | 'notch'
  | 'finish';

export type Copy = Record<StepKey, Pick<PatternStep, 'title' | 'formula' | 'action' | 'why' | 'proTip'>>;

export interface ExtraStep {
  after: StepKey;
  build: (f: TailoredFrame) => Omit<PatternStep, 'stepNumber'>;
}

export interface TailoredLessonOpts {
  cfg: TailoredCfg;
  copy: (f: TailoredFrame) => Copy;
  /** 完成圖上的名稱 */
  finishLabel: string;
  extra?: ExtraStep[];
  /** 額外的最後一步圖形（例如釦位）會用到時可放這裡 */
  summary: (f: TailoredFrame) => PatternDraft['summaryMetrics'];
  /** 是否畫貼邊 */
  facing?: boolean;
}

/** 前片外框：SP → SNP → N → 翻領尖 → K → 前端線 → 腰圍線 */
function frontPieceOutline(f: TailoredFrame): string {
  const { g, B, N, Pl, K, frontX, WL } = f;
  return `${L(g.frontSP, B, N, Pl)} ${continuePath(reverseSegs(f.lapelSegs))} ${L(K, pt(frontX, WL), pt(g.sideX, WL)).replace(/^M [\d.-]+ [\d.-]+ /, '')}`;
}
/** 領片外框：B → N → 領尖 → 外緣 → 後中心 → 領圍線 */
function collarOutline(f: TailoredFrame): string {
  const { B, N, Ct, Fo, F } = f;
  return `${L(B, N, Ct)} ${continuePath(reverseSegs(f.outerSegs))} ${L(Fo, F).replace(/^M [\d.-]+ [\d.-]+ /, '')} ${continuePath(reverseSegs([f.seamSeg]))}`;
}

export function buildTailored(params: BodyParams, opts: TailoredLessonOpts): PatternDraft {
  const f = tailoredFrame(params, opts.cfg);
  const { g, cfg, TW, WL, K, T, nOut, B, Y, N, Pl, Ct, Nb, Plb, E, F, Fs, Fo, frontX } = f;
  const copy = opts.copy(f);
  const SNP = g.frontSNP;
  const lbl = (dx: number, dy: number, anchor: 'start' | 'middle' | 'end' = 'middle') => ({ labelOffset: { dx, dy }, anchor });

  const stepShapes: Record<StepKey, PatternShape[]> = {
    overlap: seq([
      path('ov-cf', L(pt(TW, g.FNP.y - 3), pt(TW, WL)), 'construction', { dashArray: DASH, accent: 'indigo' }),
      path('ov-edge', L(pt(frontX, K.y - 6), pt(frontX, WL)), 'structure', { accent: 'amber' }),
      dim('ov-dim', pt(TW, WL - 4), pt(frontX, WL - 4), `${fmt(cfg.overlap)}`, { accent: 'amber', offset: { dx: 0, dy: -0.9 } }),
      text('ov-t1', pt(TW - 0.6, WL + 2.2), '前中心', { anchor: 'end', accent: 'indigo', weight: 'semibold' }),
      text('ov-t2', pt(frontX + 0.6, WL + 2.2), '前端線', { anchor: 'start', accent: 'amber', weight: 'semibold' }),
    ]),
    breakpt: seq([
      path('bp-line', L(pt(g.sidePoint.x - 1, K.y), K), 'construction', { dashArray: DASH, accent: 'indigo' }),
      path('bp-bust', L(pt(g.sidePoint.x - 1, g.bustLineY), pt(frontX + 2, g.bustLineY)), 'construction', { dashArray: DASH_FINE }),
      point('bp-k', K, 'K', { ...lbl(0.7, 0.3, 'start'), accent: 'amber' }),
      text('bp-name', pt(K.x + 0.9, K.y + 1.9), '翻折止點', { anchor: 'start', accent: 'amber', weight: 'semibold' }),
      dim('bp-dim', pt(frontX + 1.6, g.bustLineY), pt(frontX + 1.6, K.y), `${fmt(Math.abs(cfg.breakBelowBust))}`, { orientation: 'vertical', accent: 'amber', offset: { dx: 1.0, dy: 0 } }),
    ]),
    roll: seq([
      path('rl-shoulder-ext', L(SNP, T), 'construction', { dashArray: DASH_FINE, accent: 'indigo' }),
      point('rl-t', T, 'T', { ...lbl(-0.4, -0.5, 'end'), accent: 'amber' }),
      dim('rl-stand', SNP, T, `${fmt(cfg.stand)}`, { accent: 'amber', offset: { dx: 0, dy: 0.9 } }),
      path('rl-line', L(K, T), 'construction', { dashArray: DASH, accent: 'amber', strokeWidth: 1.2 }),
      path('rl-ext', L(T, f.rollTop), 'construction', { dashArray: DASH_FINE, accent: 'amber' }),
      text('rl-name', pt(lerp(K, T, 0.5).x - 0.8, lerp(K, T, 0.5).y), '翻折線', { anchor: 'end', accent: 'amber', weight: 'semibold' }),
    ]),
    gorge: seq([
      path('gg-line', L(B, Y), 'construction', { dashArray: DASH, accent: 'indigo' }),
      point('gg-y', Y, '', { accent: 'amber' }),
      path('gg-out', L(Y, N), 'structure', { accent: 'indigo' }),
      point('gg-n', N, 'N', { ...lbl(0.5, 1.3, 'start'), accent: 'amber' }),
      text('gg-name', pt(lerp(B, Y, 0.5).x - 0.6, lerp(B, Y, 0.5).y + 2.4), '串口線', { anchor: 'end', accent: 'indigo', weight: 'semibold' }),
    ]),
    lapelBody: seq([
      path('lb-edge', f.lapelEdgeBody, 'construction', { accent: 'indigo', dashArray: DASH }),
      path('lb-top', L(Plb, Nb), 'construction', { accent: 'indigo', dashArray: DASH }),
      point('lb-p', Plb, "P′", { ...lbl(-0.6, -0.5, 'end'), accent: 'amber' }),
      path('lb-fill', `${f.lapelEdgeBody} ${L(Plb, Nb, Y, K).replace(/^M [\d.-]+ [\d.-]+ /, '')} Z`, 'dart', { transient: true, fill: FILL_INDIGO, accent: 'indigo', duration: 1.2, delay: 0.6 }),
      dim('lb-w', lerp(K, T, 0.8), mirrorOverLine(add(lerp(K, T, 0.8), mul(nOut, cfg.lapelW)), K, T), `${fmt(cfg.lapelW)}`, { accent: 'amber', delay: 1.4, offset: { dx: 0, dy: -0.8 } }),
    ]),
    mirror: seq([
      path('mr-link1', L(Plb, Pl), 'construction', { dashArray: DASH_FINE, accent: 'amber' }),
      path('mr-link2', L(Nb, N), 'construction', { dashArray: DASH_FINE, accent: 'amber' }),
      path('mr-lapel-fill', `${f.lapelEdge} ${L(Pl, N, Y, K).replace(/^M [\d.-]+ [\d.-]+ /, '')} Z`, 'dart', { transient: true, fill: FILL_AMBER, accent: 'amber', duration: 1.4}),
      path('mr-edge', f.lapelEdge, 'structure', { accent: 'indigo', delay: 0.6 }),
      path('mr-top', L(N, Pl), 'structure', { accent: 'indigo', delay: 1.2 }),
      point('mr-p', Pl, 'P', { ...lbl(0.6, -0.5, 'start'), accent: 'amber', delay: 1.6 }),
    ]),
    backline: seq([
      path('bl-par', L(B, E), 'construction', { dashArray: DASH, accent: 'indigo' }),
      point('bl-e', E, 'E', { ...lbl(0.4, 0.9, 'start'), accent: 'amber' }),
      path('bl-tilt', L(B, F), 'construction', { dashArray: DASH, accent: 'amber' }),
      point('bl-f', F, 'F', { ...lbl(-0.6, -0.4, 'end'), accent: 'amber' }),
      dim('bl-lb', E, F, `${fmt(cfg.layBack)}`, { accent: 'amber', offset: { dx: -0.2, dy: -1.0 } }),
      text('bl-len', pt(B.x - 3.0, B.y - 3.0), `BE = BF = ${fmt(f.bn)}`, { anchor: 'end', accent: 'indigo', weight: 'semibold' }),
    ]),
    backcollar: seq([
      path('bc-seam', f.seam, 'structure', { accent: 'indigo' }),
      path('bc-cb', L(F, Fo), 'structure', { accent: 'indigo' }),
      point('bc-fs', Fs, '', { accent: 'amber' }),
      dim('bc-stand', F, Fs, `${fmt(cfg.backStand)}`, { accent: 'amber', offset: { dx: -0.4, dy: -1.1 } }),
      dim('bc-fall', Fs, Fo, `${fmt(cfg.backFall)}`, { accent: 'amber', offset: { dx: -0.4, dy: -1.1 } }),
      path('bc-fold', L(T, Fs), 'construction', { dashArray: DASH, accent: 'amber' }),
      text('bc-t', pt(F.x - 0.8, F.y - 1.6), '後中心', { anchor: 'end', accent: 'indigo', weight: 'semibold' }),
    ]),
    notch: seq([
      path('nt-end', L(N, Ct), 'structure', { accent: 'indigo' }),
      point('nt-ct', Ct, '領尖', { ...lbl(0.6, -0.4, 'start'), accent: 'amber' }),
      path('nt-outer', f.outerEdge, 'structure', { accent: 'indigo' }),
      path('nt-top', L(N, Pl), 'structure', { accent: 'amber', strokeWidth: 1.2 }),
      text('nt-name', pt(N.x + 0.8, N.y + 2.4), '缺口', { anchor: 'start', accent: 'amber', weight: 'semibold' }),
    ]),
    finish: seq([
      path('fin-front', frontPieceOutline(f), 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.4 }),
      path('fin-collar', collarOutline(f), 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.4, delay: 1.6 }),
      ...(opts.facing === false
        ? []
        : [path('fin-facing', f.facing.d, 'construction', { accent: 'amber', dashArray: DASH, delay: 3.4, duration: 1.2 })]),
      text('fin-l1', pt(lerp(g.sidePoint, pt(TW, WL), 0.5).x - 1, (g.bustLineY + WL) / 2 + 5), `前片（${opts.finishLabel}）`, { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 3.0 }),
      text('fin-l2', pt(lerp(F, Ct, 0.5).x - 1, lerp(F, Ct, 0.5).y - 0.6), '領片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 3.0 }),
      ...(opts.facing === false
        ? []
        : [text('fin-l3', pt(f.facing.mid.x + 1, f.facing.mid.y + 6), '貼邊', { anchor: 'start', accent: 'amber', weight: 'semibold', delay: 4.2 })]),
    ], 0.45),
  };

  const order: StepKey[] = ['overlap', 'breakpt', 'roll', 'gorge', 'lapelBody', 'mirror', 'backline', 'backcollar', 'notch', 'finish'];
  const steps: PatternStep[] = [];
  const push = (id: string, c: Copy[StepKey] | Omit<PatternStep, 'stepNumber'>, shapes?: PatternShape[]) => {
    const base = c as Omit<PatternStep, 'stepNumber'>;
    steps.push({ id, stepNumber: steps.length + 1, title: c.title, formula: c.formula, action: c.action, why: c.why, proTip: c.proTip, shapes: shapes ?? base.shapes });
  };
  order.forEach((key) => {
    push(`step-${key}`, copy[key], stepShapes[key]);
    (opts.extra ?? []).filter((e) => e.after === key).forEach((e, i) => {
      const built = e.build(f);
      push(`step-${key}-extra-${i}`, built, built.shapes);
    });
  });

  const base = sloperUnderlay(g, { part: 'front', prefix: 'base' });
  const all: PatternShape[] = [...base, ...steps.flatMap((s) => s.shapes)];
  const viewBox = fitViewBox(all, { left: 3, right: 5, top: 4, bottom: 4 }, { minX: g.sideX - 1, maxY: WL + 3 });

  return {
    viewBox,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: opts.summary(f),
    base,
    steps,
  };
}

/** 通用的步驟文字；各課用 { ...defaultCopy(f), key: {...} } 覆寫自己特別的步驟 */
export function defaultCopy(f: TailoredFrame): Copy {
  const { cfg } = f;
  return {
    overlap: {
      title: '決定前打合い',
      formula: `打合い（持出）= ${fmt(cfg.overlap)} cm`,
      action: `從前中心線向外（向右）量 ${fmt(cfg.overlap)} cm，畫一條和前中心平行的線，這就是前端線。釦子會釘在前中心線上，釦眼開在前端線這一側。`,
      why: '穿上衣服後，左右兩片前身要疊在一起才扣得住，疊起來的寬度就是打合い（也叫持出）。釦子越大、釦數越多，疊的寬度越大。',
      proTip: '單排釦常用 1.7～2.5 cm，雙排釦常用 7 cm 左右，這裡的數字是常用的參考值，換了釦子大小就要跟著調整。',
    },
    breakpt: {
      title: '決定翻折止點',
      formula: '翻折止點 K：前端線上的一點',
      action: `在前端線上，從胸圍線${cfg.breakBelowBust >= 0 ? '往下' : '往上'}量 ${fmt(Math.abs(cfg.breakBelowBust))} cm，做記號 K。K 就是領子開始往外翻的最低點。`,
      why: 'K 的位置決定領口開多深。K 越低，翻領越長、領口越深；K 越高，領口越淺。這是款式的設計值，沒有唯一答案。',
      proTip: 'K 的高度常常和第一顆釦子對齊，所以先想好釦位再決定 K，領子會比較好看。',
    },
    roll: {
      title: '畫翻折線',
      formula: `T = 肩線延長 ${fmt(cfg.stand)} cm；翻折線 = K～T`,
      action: `沿著前肩線，從頸側點 SNP 向領圍方向延長 ${fmt(cfg.stand)} cm，得到 T。這 ${fmt(cfg.stand)} cm 就是領座（衿腰）的高度。把 K 和 T 用直線連起來，再往上延長，這條線就是翻折線。`,
      why: '領子是沿著翻折線折過去的。翻折線從 T 開始，表示領子在脖子旁邊會立起一段高度，再折下來。沒有這段立度，領子會貼在肩上，後頸會被拉緊。',
      proTip: '領座高度是設計值，常用 2～3 cm：領座越高，領子越立。翻折線一定要用尺畫成直線。',
    },
    gorge: {
      title: '畫串口線',
      formula: `串口線：從 SNP 往前下降 ${fmt(cfg.gorgeDeg)}°`,
      action: `從 SNP 往前、往下畫一條斜線，下降角度約 ${fmt(cfg.gorgeDeg)}°，和翻折線相交於一點。再往外延長 ${fmt(cfg.gorgeLen)} cm，終點記為 N（缺口點）。`,
      why: '串口線（gorge line）是領子和前身接縫的那條線。它的角度決定領口的「高低」：線越往下斜，領口越低；越平，領口越高。',
      proTip: '角度是設計值。常用 15～30°：太斜領片會拉扯，太平領口會太高、領片容易翹起。',
    },
    lapelBody: {
      title: '在衣身上畫翻領的形狀',
      formula: `翻領寬 = ${fmt(cfg.lapelW)} cm（垂直翻折線量）`,
      action: `翻領要折過去蓋在胸前，所以先畫在衣身這一邊：從翻折線往衣身內垂直量 ${fmt(cfg.lapelW)} cm 找 P′（翻領尖），從 K 連到 P′ 畫翻領外緣，再連回缺口點 N 的鏡像位置。`,
      why: '翻領折過去之後，真的會蓋在衣身上。先畫在衣身上，就可以直接看到穿起來的樣子，寬度、角度都比較好判斷。',
      proTip: '用鉛筆輕輕畫，確定好看再描粗。翻領外緣可以畫成微微鼓出的弧線，比硬直線自然。',
    },
    mirror: {
      title: '沿翻折線翻到另一側',
      formula: '鏡射：把翻領形狀對翻折線左右翻過去',
      action: '把剛剛畫的翻領形狀，沿著翻折線翻到另一側（向外）：每個點到翻折線的距離不變，只是換到對面。翻過去之後，K、N 和 P（翻領尖）圍出來的形狀，就是翻領真正要剪的外形。',
      why: '紙型是平的，領子折起來才蓋在衣身上。所以紙型上的翻領要畫在翻折線的另一邊（鏡像）。折回來的時候，兩邊剛好重合。',
      proTip: '用透明描圖紙最容易：折一條翻折線，把形狀描到另一邊，攤開就是對稱的。',
    },
    backline: {
      title: '後領：平行線與倒し量',
      formula: `BE = 後領圍長 ${fmt(f.bn)} cm；倒し ${fmt(cfg.layBack)} cm`,
      action: `用皮尺量原型後領圍的長度，約 ${fmt(f.bn)} cm。從 SNP 畫一條和翻折線平行的線，長度就是 ${fmt(f.bn)} cm，終點 E。再以 SNP 為圓心，把 E 往外轉，讓 E 移動 ${fmt(cfg.layBack)} cm 變成 F。BF 的長度還是 ${fmt(f.bn)} cm。`,
      why: '領子要接在後領圍上。如果領座線直直往上，領子會像一個直立的圈，緊貼脖子。轉開一個角度（倒し），領子才會往外倒下來，貼合頸部的弧度。',
      proTip: `倒し量常用 2.5～3 cm：量少，領子立得高、貼脖子；量多，領子倒得低、領外圈變長。這是參考值，實際要看布料厚度與設計調整。`,
    },
    backcollar: {
      title: '後領中心與領寬',
      formula: `領座 ${fmt(cfg.backStand)} cm ＋ 領面 ${fmt(cfg.backFall)} cm`,
      action: `把 B 到 F 畫成圓順的曲線，這就是領子的領圍線。從 F 垂直領圍線畫後中心線：先量 ${fmt(cfg.backStand)} cm（領座），再往外量 ${fmt(cfg.backFall)} cm（翻出來的領面），共 ${fmt(cfg.backStand + cfg.backFall)} cm。領座那一點和 T 連成虛線，就是領片上的翻折線。`,
      why: '領座是立在脖子旁邊的部分，領面是翻出來給人看到的部分。領面一定要比領座寬，翻下來才能蓋住領圍的縫份。',
      proTip: '領座和領面的數字常用 2.5～3 cm 加 3.5～4.5 cm，這是常用的參考值。領面比領座多出的量越多，領子越服貼。',
    },
    notch: {
      title: '畫領尖與缺口',
      formula: `領尖 = 缺口 N 往上 ${fmt(cfg.collarTipLen)} cm`,
      action: `從缺口點 N 往上畫領子的前端線，長度 ${fmt(cfg.collarTipLen)} cm，得到領尖。再把領尖和後領外緣用圓順的曲線連起來。翻領上緣和領子前端線在 N 點夾出缺口。`,
      why: '缺口就是領子和翻領之間的那個 V 形。它的角度和大小是款式的臉：缺口大，領子看起來比較尖、比較有精神；缺口小，領子比較溫和。',
      proTip: '缺口的角度和長度都可以改，這些是設計值。畫好後先用紙剪出來放到衣身上看看，再微調。',
    },
    finish: {
      title: '完成：前片和領片外形',
      formula: '前片（含翻領）＋ 領片 ＋ 貼邊',
      action: '把前片外框（肩線、串口線、翻領、前端線）和領片外框描成粗線。虛線是貼邊的內緣，貼邊從肩線上離 SNP 約 3.5 cm 開始，往下接到下襬，寬度約 7～8 cm。',
      why: '貼邊是衣服前端、領口內側加的一片布，讓翻領折過來之後裡面也有乾淨的布面，同時讓前端挺立。',
      proTip: '做好後一定要用領片的領圍線去量衣身的領圍線（串口線加後領圍），長度相同才會服貼。差太多就微調領圍線的曲度。',
    },
  };
}

export function makeLesson(id: string, build: LessonModule['build'], paramKeys: LessonModule['paramKeys'] = ['B', 'BL', 'W']): LessonModule {
  return { id, paramKeys, build };
}

export { segsLength, polygon, dim, text };
