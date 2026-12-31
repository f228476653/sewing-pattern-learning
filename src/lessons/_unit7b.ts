/**
 * 單元七（後半）共用：7-9 ～ 7-16 外套類
 * - buildJacket：從原型推出外套的後片、前片（含公主線剪接、翻領、貼邊）
 * - jacketSleeve：依外套袖襱算出一片袖，再分成大袖、小袖（兩片袖）
 * - packPieces：把完成的裁片排在一起
 * 座標：後中心 x = 0，前片往右平移 dxF（和單元四相同）。全部單位 cm，y 向下。
 */
import type { BodyParams, PatternShape } from '../types/pattern';
import {
  L,
  add,
  angleBetween,
  computeBodiceGeometry,
  dist,
  hermite,
  lerp,
  mul,
  path,
  pt,
  rotateAround,
  segsLength,
  smoothSegs,
  sub,
  translatePt,
  unit,
  withDefaults,
  type BodiceGeometry,
  type CubicSeg,
  type Pt,
} from './kit';
import { HIP_DEPTH, computeBody, type Body } from './_unit4a';
import {
  fillet,
  joinPolys,
  notchAt,
  pathOf,
  polyLen,
  revPoly,
  rotPoly,
  sampleSegs,
  shiftPoly,
  type Poly,
} from './_unit4b';
import { sleeveStar } from './_sleeveGeometry';
import { tailoredFrame, type TailoredCfg, type TailoredFrame } from './_unit6b';

export type { Poly, Body, TailoredCfg, TailoredFrame, Pt };
export { fillet, joinPolys, notchAt, pathOf, polyLen, revPoly, rotPoly, sampleSegs, shiftPoly };

/* ---------- 小工具 ---------- */

const ss = (t: number): number => {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
};

/** 折線取一段（依 y 範圍）：y 由小到大，每 step cm 一個點 */
function sample(yFrom: number, yTo: number, x: (y: number) => number, step = 0.8): Poly {
  const out: Poly = [];
  for (let y = yFrom; y < yTo - 1e-6; y += step) out.push(pt(x(y), y));
  out.push(pt(x(yTo), yTo));
  return out;
}

/** 在折線上找第一個跨過 x = value 的位置（只看 y > yMin 的段） */
function crossAtX(p: Poly, value: number, yMin: number): { index: number; pt: Pt } | null {
  for (let i = 0; i < p.length - 1; i += 1) {
    const a = p[i];
    const c = p[i + 1];
    if (Math.max(a.y, c.y) < yMin) continue;
    if ((a.x - value) * (c.x - value) <= 0 && a.x !== c.x) {
      const t = (value - a.x) / (c.x - a.x);
      return { index: i, pt: lerp(a, c, t) };
    }
  }
  return null;
}

/** 折線的取樣：弧長 s 處的點 */
export function pointAtLen(p: Poly, s: number): Pt {
  let acc = 0;
  for (let i = 0; i < p.length - 1; i += 1) {
    const d = dist(p[i], p[i + 1]);
    if (acc + d >= s || i === p.length - 2) return lerp(p[i], p[i + 1], d === 0 ? 0 : Math.min(1, (s - acc) / d));
    acc += d;
  }
  return p[0];
}

/** 以折線畫線 */
export const line = (id: string, p: Poly, role: 'structure' | 'construction' | 'dart', opts: Parameters<typeof path>[3] = {}): PatternShape =>
  path(id, pathOf(p), role, opts);
export const closed = (id: string, p: Poly, role: 'structure' | 'construction' | 'dart', opts: Parameters<typeof path>[3] = {}): PatternShape =>
  path(id, pathOf(p, true), role, opts);

/* ---------- 外套設定與幾何 ---------- */

export interface JacketCfg {
  /** 袖襱底下降量 */
  drop: number;
  /** 後、前片脇邊各加的鬆份（單邊） */
  eB: number;
  eF: number;
  /** 肩點往外加寬（肩墊） */
  ext: number;
  backClose?: number;
  /** 衣長：腰圍線往下幾 cm */
  hemBelowWL: number;
  /** 是否收腰（false = 直筒） */
  shaped?: boolean;
  /** 完成腰圍 = W + waistEase；完成臀圍 = H + hipEase */
  waistEase?: number;
  hipEase?: number;
  /** 前打合い（前端線在前中心外幾 cm） */
  overlap: number;
  /** 翻領設定；不給就是無領的前端（拉鍊款） */
  lapel?: TailoredCfg;
  cornerR?: number;
  /** 有沒有公主線剪接（false = 前後片各一片） */
  panels?: boolean;
  shares?: Partial<{ cb: number; back: number; side: number; front: number }>;
  backSeamFrac?: number;
  facingW?: number;
  vent?: { height: number; lap: number };
  /** 前後片之間的空隙（預設 6 + 兩邊鬆份） */
  gap?: number;
}

export interface Piece {
  key: string;
  name: string;
  poly: Poly;
}

export interface Jacket {
  params: Required<BodyParams>;
  g: BodiceGeometry;
  b: Body;
  cfg: JacketCfg;
  f: TailoredFrame | null;
  WL: number;
  TW: number;
  hipY: number;
  hemY: number;
  dxF: number;
  frontX: number;
  /** 半身胸圍（脇邊到脇邊）、完成腰圍半身、完成臀圍半身 */
  BC: number;
  WCh: number;
  HHh: number;
  /** 腰圍處總收量（半身）、臀圍處（負 = 放大） */
  sW: number;
  sH: number;
  amount: { cb: number; back: number; side: number; front: number };
  /** 各縫線在腰圍處的收量 */
  s: (key: 'cb' | 'back' | 'side' | 'front', y: number) => number;
  xb: number;
  Pb: Pt;
  U: Pt;
  BP: Pt;
  Bp: Pt; // 前片 BP（已平移）
  /** 以下折線皆為完成座標（前片已平移 dxF） */
  backNeck: Poly;
  backArmUpper: Poly;
  backArmLower: Poly;
  backArm: Poly;
  cbEdge: Poly;
  backSeamL: Poly;
  backSeamR: Poly;
  backSide: Poly;
  frontArm: Poly;
  frontArmUpper: Poly;
  frontArmLower: Poly;
  frontSide: Poly;
  frontSeamC: Poly;
  frontSeamS: Poly;
  frontSeamUp: Poly; // U → BP
  frontSeamLow: Poly; // G → BP（側片的褶線）
  G: Pt;
  /** 前、後袖襱長（前不含褶口） */
  AHf: number;
  AHb: number;
  frontNeck: Poly;
  lapelEdge: Poly;
  facing: Poly;
  collar: Poly;
  frontEdge: Poly; // K → 前端下襬（含圓角）
  pieces: Piece[];
}

const SHARES = { cb: 0.16, back: 0.2, side: 0.2, front: 0.44 };

export function buildJacket(params: BodyParams, cfg: JacketCfg): Jacket {
  const p = withDefaults(params);
  const g = computeBodiceGeometry(params);
  const WL = params.BL;
  const TW = g.bodyWidth;
  const panels = cfg.panels !== false;
  const dxF = cfg.gap ?? 6 + cfg.eB + cfg.eF;
  const b = computeBody(g, {
    drop: cfg.drop,
    eB: cfg.eB,
    eF: cfg.eF,
    backClose: cfg.backClose ?? 2 / 3,
    frontClose: panels ? 0 : 2 / 3,
    ext: cfg.ext,
    dxF,
  });
  const hipY = WL + HIP_DEPTH;
  const hemY = WL + cfg.hemBelowWL;
  const shaped = cfg.shaped !== false;
  const BC = b.UB.x + (TW - b.UF.x);
  const WCh = (p.W + (cfg.waistEase ?? 12)) / 2;
  const HHh = (p.H + (cfg.hipEase ?? 10)) / 2;
  const sW = shaped ? Math.max(0, BC - WCh) : 0;
  const sH = shaped ? BC - HHh : 0;
  const sh = { ...SHARES, ...cfg.shares };
  const amount = { cb: sW * sh.cb, back: sW * sh.back, side: sW * sh.side, front: sW * sh.front };
  const hipAmt = { cb: sH * sh.cb, back: sH * sh.back, side: sH * sh.side, front: sH * sh.front };
  const yTops = { cb: g.bustLineY - 2, back: 0, side: b.UB.y, front: g.BP.y };
  const s = (key: 'cb' | 'back' | 'side' | 'front', y: number): number => {
    const top = yTops[key];
    if (y <= top) return 0;
    if (y <= WL) return amount[key] * ss((y - top) / (WL - top));
    if (y <= hipY) return amount[key] + (hipAmt[key] - amount[key]) * ss((y - WL) / (hipY - WL));
    return hipAmt[key];
  };

  // ---- 後片 ----
  const armB = sampleSegs([{ ...b.armB[0] }, ...b.armB.slice(1)], 14);
  const backNeck = sampleSegs(g.backNeckCurve, 10);
  const xb = g.backWidth + (cfg.backSeamFrac ?? 0.15) * (b.UB.x - g.backWidth);
  const cb = crossAtX(armB, xb, g.gLineY);
  const Pb = cb ? cb.pt : pt(xb, g.gLineY + 4);
  const iB = cb ? cb.index : 0;
  const backArmUpper = [...armB.slice(0, iB + 1), Pb];
  const backArmLower = [Pb, ...armB.slice(iB + 1)];
  yTops.back = Pb.y;
  const cbEdge = joinPolys([pt(0, 0)], sample(yTops.cb, hemY, (y) => s('cb', y)));
  const backSeamL = sample(Pb.y, hemY, (y) => xb - s('back', y) / 2);
  const backSeamR = sample(Pb.y, hemY, (y) => xb + s('back', y) / 2);
  const backSide = sample(b.UB.y, hemY, (y) => b.UB.x - s('side', y) / 2);

  // ---- 前片（先用前片自己的座標，最後再平移）----
  const rampF = (y: number, yFull: number, yZero: number): number => ss((y - yZero) / (yFull - yZero));
  const warpSegs = (segs: CubicSeg[], fn: (q: Pt) => Pt): CubicSeg[] =>
    segs.map((q) => ({ p0: fn(q.p0), c1: fn(q.c1), c2: fn(q.c2), p1: fn(q.p1) }));
  const extV = mul(unit(sub(g.frontSP, g.frontSNP)), cfg.ext);
  const dl = sub(b.UF, g.sidePoint);
  const upperW = warpSegs(g.frontArmholeUpper, (q) => add(q, mul(extV, rampF(q.y, g.frontSP.y, g.bustDartUpper.y))));
  const lowerW = warpSegs(g.frontArmholeLower, (q) => add(q, mul(dl, rampF(q.y, g.sidePoint.y, g.G.y))));
  const armF = panels ? joinPolys(sampleSegs(upperW, 14), sampleSegs(lowerW, 14)) : sampleSegs(b.armF, 14);
  const U = g.bustDartUpper;
  const Gp = g.G;
  const frontArmUpperL = panels ? sampleSegs(upperW, 14) : armF;
  const frontArmLowerL = panels ? sampleSegs(lowerW, 14) : [];
  const AHf = panels ? polyLen(frontArmUpperL) + polyLen(frontArmLowerL) : b.armLenF;
  const AHb = polyLen(armB);
  const BP = g.BP;
  const frontSideL = sample(b.UF.y, hemY, (y) => b.UF.x + s('side', y) / 2);
  const seamCL = sample(BP.y, hemY, (y) => BP.x + s('front', y) / 2);
  const seamSL = sample(BP.y, hemY, (y) => BP.x - s('front', y) / 2);

  const lapelCfg = cfg.lapel;
  const f = lapelCfg ? tailoredFrame(params, { ...lapelCfg, overlap: cfg.overlap }) : null;
  const frontX = TW + cfg.overlap;
  const R = cfg.cornerR ?? 4;
  const frontNeckL = sampleSegs(g.frontNeckCurve, 10); // SNP → FNP
  let lapelEdgeL: Poly = [];
  let frontEdgeL: Poly;
  let upperFront: Poly;
  const centerBottom = panels ? seamCL[seamCL.length - 1] : pt(b.UF.x + 0, hemY);
  if (f) {
    lapelEdgeL = revPoly(sampleSegs(f.lapelSegs, 10)); // Pl → K
    frontEdgeL = fillet([f.K, pt(frontX, hemY), centerBottom], R, 8);
    upperFront = joinPolys([b.spF, f.B, f.N, f.Pl], lapelEdgeL);
  } else {
    frontEdgeL = fillet([g.FNP, pt(frontX, hemY), centerBottom], R, 8);
    upperFront = joinPolys([b.spF, g.frontSNP], frontNeckL);
  }

  // 貼邊
  const fw = cfg.facingW ?? 7.5;
  let facingL: Poly = [];
  if (f) {
    const S = f.facing.S;
    const bottom = pt(frontX - fw, hemY);
    const mid = pt(frontX - fw - 0.3, f.K.y);
    const inner = sampleSegs(smoothSegs([S, lerp(S, mid, 0.5), mid, bottom]), 8);
    facingL = joinPolys([S, f.B, f.N, f.Pl], lapelEdgeL, fillet([f.K, pt(frontX, hemY), pt(frontX - fw, hemY)], R, 8), revPoly(inner));
  } else {
    const S = lerp(g.frontSNP, b.spF, 3.5 / dist(g.frontSNP, b.spF));
    const P1 = pt(frontX - fw, g.FNP.y + 5);
    const m1 = lerp(S, P1, 0.5);
    const inner = sampleSegs(smoothSegs([S, pt(m1.x, m1.y + 2.5), P1, pt(frontX - fw, hemY)]), 8);
    facingL = joinPolys(
      [S, g.frontSNP],
      frontNeckL,
      fillet([g.FNP, pt(frontX, hemY), pt(frontX - fw, hemY)], R, 8),
      revPoly(inner),
    );
  }

  // 領片
  let collarL: Poly = [];
  if (f) {
    collarL = joinPolys(
      [f.B, f.N, f.Ct],
      sampleSegs(f.outerSegs, 10).reverse(),
      [f.Fo, f.F],
      revPoly(sampleSegs([f.seamSeg], 10)),
    );
  }

  const sh2 = (q: Poly): Poly => shiftPoly(q, dxF, 0);
  const frontArmUpper = sh2(frontArmUpperL);
  const frontArmLower = sh2(frontArmLowerL);

  // ---- 裁片 ----
  const pieces: Piece[] = [];
  const hemLeftBack = backSeamL[backSeamL.length - 1];
  if (panels) {
    const vt = cfg.vent ? hemY - cfg.vent.height : hemY;
    const cbUpper = cbEdge.filter((q) => q.y <= vt);
    const cbVt = cbEdge.reduce((a, q) => (Math.abs(q.y - vt) < Math.abs(a.y - vt) ? q : a));
    const cbHem = cbEdge[cbEdge.length - 1];
    const ventPts: Poly = cfg.vent
      ? [pt(cbHem.x - cfg.vent.lap, hemY), pt(cbVt.x - cfg.vent.lap, vt), cbVt]
      : [];
    pieces.push({
      key: 'back',
      name: '後片',
      poly: joinPolys(backNeck, [b.spB], backArmUpper, backSeamL, ventPts, revPoly(cfg.vent ? cbUpper : cbEdge)),
    });
    pieces.push({
      key: 'backSide',
      name: '後脇片',
      poly: joinPolys(backArmLower, backSide, revPoly(backSeamR)),
    });
    pieces.push({
      key: 'front',
      name: '前片',
      poly: sh2(
        joinPolys(
          upperFront,
          frontEdgeL,
          revPoly(seamCL),
          revPoly(frontArmUpperL),
        ),
      ),
    });
    pieces.push({
      key: 'frontSide',
      name: '前脇片',
      poly: sh2(joinPolys(frontArmLowerL, frontSideL, revPoly(seamSL))),
    });
  } else {
    pieces.push({
      key: 'back',
      name: '後片',
      poly: joinPolys(backNeck, [b.spB], armB, backSide, [pt(0, hemY)], revPoly(cbEdge)),
    });
    pieces.push({
      key: 'front',
      name: '前片',
      poly: sh2(joinPolys(upperFront, frontEdgeL, [pt(b.UF.x, hemY)], revPoly(frontSideL), revPoly(armF))),
    });
  }
  void hemLeftBack;
  pieces.push({ key: 'facing', name: '貼邊', poly: sh2(facingL) });
  if (f) pieces.push({ key: 'collar', name: '領片', poly: sh2(collarL) });

  return {
    params: p,
    g,
    b,
    cfg,
    f,
    WL,
    TW,
    hipY,
    hemY,
    dxF,
    frontX,
    BC,
    WCh,
    HHh,
    sW,
    sH,
    amount,
    s,
    xb,
    Pb,
    U,
    BP,
    Bp: translatePt(BP, dxF, 0),
    backNeck,
    backArmUpper,
    backArmLower,
    backArm: armB,
    cbEdge,
    backSeamL,
    backSeamR,
    backSide,
    frontArm: sh2(armF),
    frontArmUpper,
    frontArmLower,
    frontSide: sh2(frontSideL),
    frontSeamC: sh2(seamCL),
    frontSeamS: sh2(seamSL),
    frontSeamUp: sh2([U, BP]),
    frontSeamLow: sh2([Gp, BP]),
    G: Gp,
    AHf,
    AHb,
    frontNeck: sh2(frontNeckL),
    lapelEdge: sh2(lapelEdgeL),
    facing: sh2(facingL),
    collar: sh2(collarL),
    frontEdge: sh2(frontEdgeL),
    pieces,
  };
}

/* ---------- 排版：把裁片排在一起 ---------- */

export interface Placed {
  piece: Piece;
  poly: Poly;
  dx: number;
  dy: number;
}

function bboxOf(p: Poly) {
  const xs = p.map((q) => q.x);
  const ys = p.map((q) => q.y);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
}

/** 依序排進寬 rowW 的區域，一列放不下就換下一列（左上角 x0, y0） */
export function packPieces(
  pieces: Piece[],
  x0: number,
  y0: number,
  rowW: number,
  gap = 4,
): { placed: Placed[]; maxX: number; maxY: number } {
  const placed: Placed[] = [];
  let x = x0;
  let y = y0;
  let rowH = 0;
  let maxX = x0;
  pieces.forEach((piece) => {
    const bb = bboxOf(piece.poly);
    const w = bb.maxX - bb.minX;
    const h = bb.maxY - bb.minY;
    if (x > x0 && x + w > x0 + rowW) {
      x = x0;
      y += rowH + gap;
      rowH = 0;
    }
    const dx = x - bb.minX;
    const dy = y - bb.minY;
    placed.push({ piece, poly: shiftPoly(piece.poly, dx, dy), dx, dy });
    x += w + gap;
    rowH = Math.max(rowH, h);
    maxX = Math.max(maxX, x - gap);
  });
  return { placed, maxX, maxY: y + rowH };
}

/** 一組排好的裁片 → 粗線外框 ＋ 名稱 */
export function placedShapes(placed: Placed[], idp: string, k = 1): PatternShape[] {
  const out: PatternShape[] = [];
  placed.forEach((pl, i) => {
    out.push(
      closed(`${idp}-o${i}`, pl.poly, 'structure', {
        accent: 'indigo',
        strokeWidth: 1.4,
        delay: i * 0.7,
        duration: 1.4,
      }),
    );
    const bb = bboxOf(pl.poly);
    const small = bb.maxX - bb.minX < 9 || bb.maxY - bb.minY < 9;
    out.push({
      kind: 'text',
      id: `${idp}-t${i}`,
      x: (bb.minX + bb.maxX) / 2,
      y: small ? bb.minY - 1.2 * k : (bb.minY + bb.maxY) / 2 + 0.5 * k,
      text: pl.piece.name,
      size: small ? 'md' : 'lg',
      anchor: 'middle',
      accent: 'slate',
      weight: 'semibold',
      delay: i * 0.7 + 1.2,
    });
  });
  return out;
}

/* ---------- 袖子 ---------- */

export interface JacketSleeve {
  SL: number;
  capH: number;
  frontAH: number;
  backAH: number;
  fw: number;
  bw: number;
  width: number;
  taper: number;
  cuffW: number;
  star: number;
  gLineY: number;
  capTop: Pt;
  F: Pt;
  Bk: Pt;
  frontCap: Poly;
  backCap: Poly;
  capLen: number;
  ease: number;
  easePct: number;
  elbowY: number;
  /** 一片袖外形（已收袖口） */
  outline: Poly;
  /** 前後切線 */
  PF: Pt;
  PB: Pt;
  seamF: Poly; // PF → 袖口
  seamB: Poly; // PB → 袖口
  Cf: Pt;
  Cb: Pt;
  corner: Pt;
  big: Poly;
  small: Poly;
  frontStrip: Poly;
  backStrip: Poly;
  /** 後側條轉到小袖位置的變換 */
  T: (q: Pt) => Pt;
  /** 小袖：把後側條往前側條轉的角度與軸心 */
  phi: number;
  /** 前合印、後合印（離腋下點的弧長） */
  notchFront: number;
  notchBack: number;
  frontQuarter: Pt;
}

export interface SleeveOpts {
  SL: number;
  /** 袖口寬（整圈）= 袖幅 − cuffCut */
  cuffCut: number;
  /** 前、後合印離腋下點的弧長 */
  notchFront: number;
  notchBack: number;
  /** 袖山高占（肩點中點到腋下線）的比例，預設 5/6 */
  capRatio?: number;
}

export function jacketSleeve(j: Jacket, o: SleeveOpts): JacketSleeve {
  const { g, b, cfg } = j;
  const B = j.params.B;
  const fSP = g.frontSP;
  // 袖山高：肩點中點到「新腋下線」距離的 5/6
  const shoulderMidY = (b.spF.y + b.spB.y) / 2;
  const toUnder = b.UB.y - shoulderMidY;
  const capH = toUnder * (o.capRatio ?? 5 / 6);
  void fSP;
  const frontAH = j.AHf;
  const backAH = j.AHb;
  const star = sleeveStar(B);
  const fw = Math.sqrt(Math.max(0, frontAH ** 2 - capH ** 2));
  const bw = Math.sqrt(Math.max(0, (backAH + 1 + star) ** 2 - capH ** 2));
  const width = fw + bw;
  const capTop = pt(0, 0);
  const F = pt(fw, capH);
  const Bk = pt(-bw, capH);
  const gLineY = capH - (g.bustLineY - g.gLineY + cfg.drop);
  const fDir = unit(F);
  const bDir = unit(Bk);
  const fOut = pt(fDir.y, -fDir.x);
  const bOut = pt(-bDir.y, bDir.x);
  const fQ = mul(fDir, frontAH / 4);
  const bQ = mul(bDir, backAH / 4);
  const fBulge = add(fQ, mul(fOut, 1.85));
  const bBulge = add(bQ, mul(bOut, 1.95));
  const fKnee = mul(fDir, gLineY / fDir.y - 1);
  const bKnee = mul(bDir, gLineY / bDir.y + 1);
  const fSeg2 = unit(sub(F, fBulge));
  const bSeg2 = unit(sub(Bk, bBulge));
  const frontCapS: CubicSeg[] = [
    hermite(capTop, pt(1, 0), fBulge, fDir, 0.4),
    hermite(fBulge, fDir, fKnee, fSeg2, 0.36),
    hermite(fKnee, fSeg2, F, pt(1, 0), 0.36),
  ];
  const backCapS: CubicSeg[] = [
    hermite(capTop, pt(-1, 0), bBulge, bDir, 0.4),
    hermite(bBulge, bDir, bKnee, bSeg2, 0.36),
    hermite(bKnee, bSeg2, Bk, pt(-1, 0), 0.36),
  ];
  const frontCap = sampleSegs(frontCapS, 12);
  const backCap = sampleSegs(backCapS, 12);
  const capLen = segsLength(frontCapS) + segsLength(backCapS);
  const ease = capLen - (frontAH + backAH);

  const SL = o.SL;
  const elbowY = SL / 2 + 2.5;
  const taper = o.cuffCut / 2;
  const cuffW = width - o.cuffCut;
  const FC = pt(fw - taper, SL);
  const BC = pt(-bw + taper, SL);
  const outline = joinPolys(frontCap, [FC, BC, Bk], revPoly(backCap));

  // 切線：前 fw/2、後 bw/2；袖口處由「小袖在袖口的寬」決定
  const smallCuff = cuffW * 0.38;
  const xsF = fw / 2;
  const xsB = -bw / 2;
  const PF = crossAtX(frontCap, xsF, 0)?.pt ?? pt(xsF, capH * 0.6);
  const PB = crossAtX(backCap, xsB, 0)?.pt ?? pt(xsB, capH * 0.6);
  const Cf = pt(FC.x - smallCuff * 0.45, SL);
  const Cb = pt(BC.x + smallCuff * 0.55, SL);
  const ef = lerp(pt(xsF, 0), pt(Cf.x, 0), (elbowY - PF.y) / (SL - PF.y));
  const eb = lerp(pt(xsB, 0), pt(Cb.x, 0), (elbowY - PB.y) / (SL - PB.y));
  const seamF: Poly = [PF, pt(ef.x, elbowY), Cf];
  const seamB: Poly = [PB, pt(eb.x, elbowY), Cb];

  // 大袖：後切線上端 → 袖山 → 前切線
  const iPF = crossAtX(frontCap, xsF, 0)?.index ?? 0;
  const iPB = crossAtX(backCap, xsB, 0)?.index ?? 0;
  const bigTop = joinPolys([PB], revPoly(backCap.slice(0, iPB + 1)), frontCap.slice(0, iPF + 1), [PF]);
  const big = joinPolys(bigTop, seamF.slice(1), [Cb], revPoly(seamB).slice(0, -1));

  // 小袖：前側條 ＋ 轉過來的後側條
  const L1 = SL - capH;
  const d1 = pt(-taper, L1);
  const d2 = pt(taper, L1);
  const phi = angleBetween(pt(0, 0), d2, d1);
  const T = (q: Pt): Pt => add(F, rotateAround(sub(q, Bk), pt(0, 0), phi));
  const topFront = joinPolys([PF], frontCap.slice(iPF + 1));
  const topBack = joinPolys(revPoly(backCap.slice(iPB + 1)), [PB]).map(T);
  const small = joinPolys(
    topFront,
    topBack,
    seamB.slice(1).map(T),
    [T(BC)],
    [Cf],
    revPoly(seamF).slice(1, -1),
  );
  const frontStrip = joinPolys([PF], frontCap.slice(iPF + 1), [FC], revPoly(seamF).slice(0, -1));
  const backStrip = joinPolys([PB], seamB.slice(1), [BC, Bk], revPoly(backCap.slice(iPB + 1)));

  return {
    SL,
    capH,
    frontAH,
    backAH,
    fw,
    bw,
    width,
    taper,
    cuffW,
    star,
    gLineY,
    capTop,
    F,
    Bk,
    frontCap,
    backCap,
    capLen,
    ease,
    easePct: (ease / (frontAH + backAH)) * 100,
    elbowY,
    outline,
    PF,
    PB,
    seamF,
    seamB,
    Cf,
    Cb,
    corner: FC,
    big,
    small,
    frontStrip,
    backStrip,
    T,
    phi,
    notchFront: o.notchFront,
    notchBack: o.notchBack,
    frontQuarter: fQ,
  };
}

/** 把座標平移 */
export const place = (p: Poly, dx: number, dy: number): Poly => shiftPoly(p, dx, dy);
export { rotateAround, add, sub, mul, lerp, unit, dist, angleBetween };
export { L };

/* ======================================================================
 * 各階段的圖形（文字由各課自己寫）。k = 畫布放大倍率，標註偏移量要乘上它。
 * ==================================================================== */
import { DASH, DASH_FINE, dim, fmt, point, text } from './kit';
import { FILL_AMBER, FILL_INDIGO, fitViewBox, seq } from './_unit6b';
import { underarmShapes } from './_unit4a';
export { DASH, DASH_FINE, FILL_AMBER, FILL_INDIGO, fitViewBox, seq, fmt, dim, text, point, path, pt };

const sx = (j: { dxF: number }, p: Pt): Pt => translatePt(p, j.dxF, 0);
const lbl = (dx: number, dy: number, anchor: 'start' | 'middle' | 'end' = 'middle') => ({ labelOffset: { dx, dy }, anchor });

/** 設計：腰圍線、下襬線、衣長 */
export function phaseDesign(j: Pick<Jacket, 'WL' | 'hemY' | 'frontX' | 'dxF'>, k: number): PatternShape[] {
  const { WL, hemY, frontX } = j;
  const xr = frontX + 2 + j.dxF;
  return seq([
    path('d-wl', L(pt(-1, WL), pt(xr, WL)), 'construction', { dashArray: DASH, accent: 'indigo' }),
    text('d-wl-t', pt(-1.5, WL - 0.8 * k), '腰圍線', { anchor: 'end', accent: 'indigo', weight: 'semibold' }),
    path('d-hem', L(pt(-1, hemY), pt(xr, hemY)), 'structure', { accent: 'amber', strokeWidth: 1.2 }),
    text('d-hem-t', pt(-1.5, hemY + 0.6 * k), '下襬線', { anchor: 'end', accent: 'amber', weight: 'semibold' }),
    dim('d-len', pt(-3.2 * k, 0), pt(-3.2 * k, hemY), `衣長 ${fmt(hemY)}`, { orientation: 'vertical', accent: 'amber', offset: { dx: -1.2 * k, dy: 0 } }),
  ], 0.5, 0.9);
}

/** 袖襱底下降＋脇邊放量＋新袖襱 */
export function phaseUnderarm(j: Jacket, k: number): PatternShape[] {
  const { b } = j;
  const shapes: PatternShape[] = [
    ...underarmShapes(b, 'ua', 0, 'both').map((s) => (s.kind === 'dimension' ? { ...s, offset: s.offset ? { dx: s.offset.dx * k * 0.6, dy: s.offset.dy * k * 0.6 } : s.offset } : s)),
    line('ua-arm-b', j.backArm, 'structure', { accent: 'indigo', delay: 1.0, duration: 1.4 }),
  ];
  if (j.cfg.panels !== false) {
    shapes.push(
      line('ua-arm-f1', j.frontArmUpper, 'structure', { accent: 'indigo', delay: 1.6, duration: 1.2 }),
      line('ua-arm-f2', j.frontArmLower, 'structure', { accent: 'indigo', delay: 2.2, duration: 1.2 }),
    );
  } else {
    shapes.push(line('ua-arm-f', j.frontArm, 'structure', { accent: 'indigo', delay: 1.6, duration: 1.6 }));
  }
  return shapes;
}

/** 肩線：肩點外加（肩墊）、後肩留吃勢 */
export function phaseShoulder(j: Jacket, k: number): PatternShape[] {
  const { g, b } = j;
  const spFs = sx(j, b.spF);
  const snpF = sx(j, g.frontSNP);
  return seq([
    line('sh-back', [g.backSNP, b.spB], 'structure', { accent: 'indigo' }),
    point('sh-sp-b', b.spB, 'SP′', { ...lbl(0.5, -0.5 * k, 'start'), accent: 'amber' }),
    line('sh-front', [snpF, spFs], 'structure', { accent: 'indigo' }),
    point('sh-sp-f', spFs, 'SP′', { ...lbl(-0.5, -0.5 * k, 'end'), accent: 'amber' }),
    dim('sh-d-b', g.backSNP, b.spB, fmt(dist(g.backSNP, b.spB)), { accent: 'amber', offset: { dx: 0, dy: -1.1 * k } }),
    dim('sh-d-f', snpF, spFs, fmt(dist(g.frontSNP, b.spF)), { accent: 'amber', offset: { dx: 0, dy: -1.1 * k } }),
  ], 0.5, 0.9);
}

/** 褶子：胸褶楔形、後肩褶 */
export function phaseDarts(j: Jacket, k: number): PatternShape[] {
  const { g, BP } = j;
  const G = sx(j, g.G);
  const Uu = sx(j, g.bustDartUpper);
  const Bp = sx(j, BP);
  return seq([
    path('dt-bust', L(G, Bp, Uu), 'dart', { accent: 'amber', fill: FILL_AMBER, duration: 1.2 }),
    text('dt-bust-t', pt(Bp.x - 6.5, Bp.y - 7.5 * 1), `胸褶 ${fmt(g.bustDartAngle)}°`, { anchor: 'middle', accent: 'amber', weight: 'semibold' }),
    path('dt-back', L(g.shoulderDartLeg1, g.E, g.shoulderDartLeg2), 'dart', { accent: 'amber', fill: FILL_AMBER, duration: 1.0 }),
    text('dt-back-t', pt(g.E.x, g.E.y + 2.2 * k), '後肩褶', { anchor: 'middle', accent: 'amber', weight: 'semibold' }),
  ], 0.7, 1.0);
}

/** 剪接線的位置（公稱位置，還沒收腰） */
export function phasePanels(j: Jacket, k: number): PatternShape[] {
  const { g, hemY, xb, Pb, BP } = j;
  const Bp = sx(j, BP);
  const G = sx(j, g.G);
  const Uu = sx(j, g.bustDartUpper);
  return seq([
    path('pn-back', L(Pb, pt(xb, hemY)), 'construction', { dashArray: DASH, accent: 'indigo', duration: 1.2 }),
    point('pn-pb', Pb, '', { accent: 'amber' }),
    text('pn-back-t', pt(xb + 0.4, hemY - 3), '後脇剪接線', { anchor: 'start', accent: 'indigo', weight: 'semibold' }),
    path('pn-f-up', L(Uu, Bp), 'structure', { accent: 'amber', duration: 1.0 }),
    path('pn-f-low', L(G, Bp), 'structure', { accent: 'amber', duration: 1.0 }),
    path('pn-f-down', L(Bp, pt(Bp.x, hemY)), 'construction', { dashArray: DASH, accent: 'indigo', duration: 1.2 }),
    text('pn-f-t', pt(Bp.x + 0.5, hemY - 3), '前剪接線', { anchor: 'start', accent: 'indigo', weight: 'semibold' }),
    point('pn-u', Uu, 'U', { ...lbl(0.4, -0.6 * k, 'start'), accent: 'amber' }),
    point('pn-g', G, 'G', { ...lbl(-0.5, 0.2 * k, 'end'), accent: 'amber' }),
  ], 0.6, 1.0);
}

/** 收腰後的各條縫線 */
export function phaseWaist(j: Jacket, k: number): PatternShape[] {
  const { WL } = j;
  const shapes: PatternShape[] = [
    line('wa-cb', j.cbEdge, 'structure', { accent: 'indigo', duration: 1.4 }),
    line('wa-bl', j.backSeamL, 'structure', { accent: 'indigo', duration: 1.4 }),
    line('wa-br', j.backSeamR, 'structure', { accent: 'indigo', duration: 1.4 }),
    line('wa-bs', j.backSide, 'structure', { accent: 'indigo', duration: 1.4 }),
    line('wa-fs', j.frontSide, 'structure', { accent: 'indigo', duration: 1.4 }),
    line('wa-fsl', joinPolys(j.frontSeamLow, j.frontSeamS), 'structure', { accent: 'indigo', duration: 1.4 }),
    line('wa-fc', joinPolys(j.frontSeamUp, j.frontSeamC), 'structure', { accent: 'indigo', duration: 1.4 }),
  ];
  const lab = (id: string, p: Pt, v: number, dx = 0, row = 0) =>
    text(id, pt(p.x + dx, WL + (2.2 + 2.0 * row) * k), `收 ${fmt(v)}`, { anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 2.4 });
  const at = (poly: Poly, y: number): Pt => poly.reduce((a, q) => (Math.abs(q.y - y) < Math.abs(a.y - y) ? q : a));
  shapes.push(
    lab('wa-t-cb', at(j.cbEdge, WL), j.amount.cb, 1.5),
    lab('wa-t-bk', at(j.backSeamL, WL), j.amount.back, 0),
    lab('wa-t-sd', at(j.backSide, WL), j.amount.side, 1, 1),
    lab('wa-t-fr', at(j.frontSeamC, WL), j.amount.front, 0),
  );
  return shapes;
}

/** 下襬線與前端圓角 */
export function phaseHem(j: Jacket): PatternShape[] {
  const { hemY } = j;
  const last = (p: Poly) => p[p.length - 1];
  const hems: PatternShape[] = [];
  if (j.cfg.panels !== false) {
    hems.push(
      line('hm-b1', [last(j.cbEdge), last(j.backSeamL)], 'structure', { accent: 'indigo', duration: 0.8 }),
      line('hm-b2', [last(j.backSeamR), last(j.backSide)], 'structure', { accent: 'indigo', delay: 0.5, duration: 0.8 }),
      line('hm-f1', [last(j.frontSide), last(j.frontSeamS)], 'structure', { accent: 'indigo', delay: 1.0, duration: 0.8 }),
      line('hm-f2', [last(j.frontSeamC), last(j.frontEdge)], 'structure', { accent: 'indigo', delay: 1.5, duration: 0.8 }),
    );
  } else {
    hems.push(
      line('hm-cb', joinPolys(j.cbEdge), 'structure', { accent: 'indigo', duration: 1.0 }),
      line('hm-bs', j.backSide, 'structure', { accent: 'indigo', delay: 0.4, duration: 1.0 }),
      line('hm-fs', j.frontSide, 'structure', { accent: 'indigo', delay: 0.8, duration: 1.0 }),
      line('hm-b1', [last(j.cbEdge), last(j.backSide)], 'structure', { accent: 'indigo', delay: 1.2, duration: 1.0 }),
    );
  }
  hems.push(line('hm-corner', j.frontEdge, 'structure', { accent: 'amber', delay: 2.0, duration: 1.2 }));
  void hemY;
  return hems;
}

/** 前端線、打合い、釦位 */
export function phaseFrontEdge(j: FrontHost, k: number, buttons: Pt[], colX?: number | number[]): PatternShape[] {
  const { g, TW, frontX, dxF, f } = j;
  const top = f ? f.K : g.FNP;
  const cfX = TW + dxF;
  const edgeX = frontX + dxF;
  const yDim = j.WL + 1.5;
  const shapes: PatternShape[] = [
    path('fe-cf', L(pt(cfX, g.FNP.y - 3), pt(cfX, j.hemY + 2)), 'construction', { dashArray: DASH, accent: 'indigo', duration: 1.0 }),
    text('fe-cf-t', pt(cfX - 0.6, j.hemY + 3.2 * k), '前中心', { anchor: 'end', accent: 'indigo', weight: 'semibold', delay: 0.6 }),
    line('fe-edge', [sx(j, top), pt(edgeX, j.hemY)], 'structure', { accent: 'amber', delay: 1.0, duration: 1.2 }),
    text('fe-edge-t', pt(edgeX + 0.6, j.hemY + 3.2 * k), '前端線', { anchor: 'start', accent: 'amber', weight: 'semibold', delay: 1.4 }),
    dim('fe-ov', pt(cfX, yDim), pt(edgeX, yDim), fmt(j.cfg.overlap), { accent: 'amber', offset: { dx: 0, dy: -1.0 * k }, delay: 1.6 }),
  ];
  if (colX !== undefined) {
    (Array.isArray(colX) ? colX : [colX]).forEach((cx, i) =>
      shapes.push(path(`fe-col${i}`, L(pt(cx + dxF, top.y - 1), pt(cx + dxF, j.hemY - 2)), 'construction', { dashArray: DASH_FINE, accent: 'indigo', delay: 2.0 })),
    );
  }
  buttons.forEach((p, i) => shapes.push(point(`fe-btn${i}`, p, '', { accent: 'amber', delay: 2.2 + i * 0.3 })));
  return shapes;
}

/** 前端的完成線（含圓角） */
export const frontEdgeOutline = (j: Jacket): Poly => j.frontEdge;

/** 袖子在畫布上的位置（袖山點）與小袖的位置 */
export function sleeveFrame(j: Jacket, s: JacketSleeve) {
  const SX = 24;
  const SY = j.hemY + 15;
  const sb = bboxOf(s.small);
  const smallDX = 44 - sb.minX;
  return { SX, SY, smallDX, smallDY: SY };
}

export const atSleeve = (p: Poly, SX: number, SY: number): Poly => shiftPoly(p, SX, SY);

/** 翻領：翻折線、串口線、翻領外形 */
export type LapelHost = Pick<Jacket, 'f' | 'dxF' | 'lapelEdge'>;
export type FrontHost = Pick<Jacket, 'g' | 'TW' | 'frontX' | 'dxF' | 'f' | 'WL' | 'hemY'> & { cfg: { overlap: number } };
export function phaseLapel(j: LapelHost, k: number): PatternShape[] {
  const f = j.f as TailoredFrame;
  const Fp = (q: Pt): Pt => sx(j, q);
  const mid = lerp(Fp(f.K), Fp(f.T), 0.5);
  return seq([
    path('lp-roll', L(Fp(f.K), Fp(f.rollTop)), 'construction', { dashArray: DASH, accent: 'amber', strokeWidth: 1.2 }),
    point('lp-k', Fp(f.K), 'K', { ...lbl(0.7, 0.3 * k, 'start'), accent: 'amber' }),
    point('lp-t', Fp(f.T), 'T', { ...lbl(0.3, -0.6 * k, 'start'), accent: 'amber' }),
    text('lp-roll-t', pt(mid.x - 0.9, mid.y), '翻折線', { anchor: 'end', accent: 'amber', weight: 'semibold' }),
    line('lp-gorge', [Fp(f.B), Fp(f.N)], 'structure', { accent: 'indigo' }),
    point('lp-n', Fp(f.N), 'N', { ...lbl(0.5, 1.3, 'start'), accent: 'amber' }),
    line('lp-top', [Fp(f.N), Fp(f.Pl)], 'structure', { accent: 'indigo' }),
    line('lp-edge', j.lapelEdge, 'structure', { accent: 'indigo', duration: 1.4 }),
    text('lp-name', pt(Fp(f.Pl).x + 0.8, Fp(f.Pl).y + 4.2 * k), '翻領', { anchor: 'start', accent: 'indigo', weight: 'semibold' }),
  ], 0.6, 1.0);
}

/** 領片：後領圍、領座、領面、領尖 */
export function phaseCollar(j: LapelHost, k: number): PatternShape[] {
  const f = j.f as TailoredFrame;
  const Fp = (q: Pt): Pt => sx(j, q);
  const { cfg } = f;
  return seq([
    line('cl-seam', sampleSegs([f.seamSeg], 10).map(Fp), 'structure', { accent: 'indigo' }),
    line('cl-cb', [Fp(f.F), Fp(f.Fo)], 'structure', { accent: 'indigo' }),
    point('cl-f', Fp(f.F), 'F', { ...lbl(-0.6, -0.4 * k, 'end'), accent: 'amber' }),
    dim('cl-stand', Fp(f.F), Fp(f.Fs), fmt(cfg.backStand), { accent: 'amber', offset: { dx: -0.4, dy: -1.0 * k } }),
    dim('cl-fall', Fp(f.Fs), Fp(f.Fo), fmt(cfg.backFall), { accent: 'amber', offset: { dx: -0.4, dy: -1.0 * k } }),
    line('cl-outer', sampleSegs(f.outerSegs, 10).map(Fp), 'structure', { accent: 'indigo', duration: 1.4 }),
    line('cl-end', [Fp(f.N), Fp(f.Ct)], 'structure', { accent: 'indigo' }),
    point('cl-ct', Fp(f.Ct), '領尖', { ...lbl(0.5, -0.4 * k, 'start'), accent: 'amber' }),
  ], 0.6, 1.0);
}

/** 兩片袖的畫法（一片袖外形、切線、小袖）。step 10、11、12 共用 */
export function phaseSleeveCap(j: Jacket, s: JacketSleeve, k: number): PatternShape[] {
  const { SX, SY } = sleeveFrame(j, s);
  const SS = (q: Pt): Pt => translatePt(q, SX, SY);
  return seq([
    path('sc-center', L(SS(pt(0, -1)), SS(pt(0, s.SL))), 'construction', { dashArray: DASH_FINE, accent: 'indigo' }),
    path('sc-line', L(SS(pt(-s.bw - 2, s.capH)), SS(pt(s.fw + 2, s.capH))), 'construction', { dashArray: DASH, accent: 'indigo' }),
    point('sc-top', SS(s.capTop), '袖山點', { ...lbl(0.6, -0.4 * k, 'start'), accent: 'amber' }),
    dim('sc-h', SS(pt(-s.bw - 3.5, 0)), SS(pt(-s.bw - 3.5, s.capH)), fmt(s.capH), { orientation: 'vertical', accent: 'amber', offset: { dx: -1.1 * k, dy: 0 } }),
    path('sc-sf', L(SS(s.capTop), SS(s.F)), 'construction', { dashArray: DASH, accent: 'indigo' }),
    path('sc-sb', L(SS(s.capTop), SS(s.Bk)), 'construction', { dashArray: DASH, accent: 'indigo' }),
    point('sc-f', SS(s.F), '前腋下', { ...lbl(0.5, 1.2 * k, 'start'), accent: 'amber' }),
    point('sc-b', SS(s.Bk), '後腋下', { ...lbl(-0.5, 1.2 * k, 'end'), accent: 'amber' }),
    text('sc-ft', SS(pt(s.fw * 0.55, s.capH * 0.35)), `前 AH ${fmt(s.frontAH)}`, { anchor: 'start', accent: 'indigo', weight: 'semibold' }),
    text('sc-bt', SS(pt(-s.bw * 0.55, s.capH * 0.35)), `後 AH+1+★ ${fmt(s.backAH + s.star + 1)}`, { anchor: 'end', accent: 'indigo', weight: 'semibold' }),
  ], 0.55, 0.9);
}

export function phaseSleeveCurve(j: Jacket, s: JacketSleeve, k: number): PatternShape[] {
  const { SX, SY } = sleeveFrame(j, s);
  const SS = (q: Pt): Pt => translatePt(q, SX, SY);
  const sp = (poly: Poly) => shiftPoly(poly, SX, SY);
  const BC = pt(-s.bw + s.taper, s.SL);
  const notches = [
    { id: 'f', poly: s.frontCap, len: s.notchFront },
    { id: 'b', poly: s.backCap, len: s.notchBack },
  ].map((n) => {
    const [a, c] = notchAt(revPoly(n.poly), n.len, pt(0, s.capH), 1.0);
    return path(`cv-notch-${n.id}`, L(SS(a), SS(c)), 'structure', { accent: 'amber', strokeWidth: 1.6, duration: 0.4 });
  });
  return seq([
    line('cv-front', sp(s.frontCap), 'structure', { accent: 'indigo', duration: 1.4 }),
    line('cv-back', sp(s.backCap), 'structure', { accent: 'indigo', duration: 1.4 }),
    path('sc-elbow', L(SS(pt(-s.bw, s.elbowY)), SS(pt(s.fw, s.elbowY))), 'construction', { dashArray: DASH_FINE, accent: 'indigo' }),
    text('sc-elbow-t', SS(pt(-s.bw - 1, s.elbowY - 0.5 * k)), '袖肘線', { anchor: 'end', accent: 'indigo', weight: 'semibold' }),
    line('cv-edge-f', [SS(s.F), SS(s.corner)], 'structure', { accent: 'indigo' }),
    line('cv-edge-b', [SS(s.Bk), SS(BC)], 'structure', { accent: 'indigo' }),
    line('cv-cuff', [SS(s.corner), SS(BC)], 'structure', { accent: 'indigo' }),
    dim('cv-sl', SS(pt(s.fw + 3.5, 0)), SS(pt(s.fw + 3.5, s.SL)), `袖長 ${fmt(s.SL)}`, { orientation: 'vertical', accent: 'amber', offset: { dx: 1.1 * k, dy: 0 } }),
    ...notches,
  ], 0.6, 1.0);
}

export function phaseSleeveSplit(j: Jacket, s: JacketSleeve): PatternShape[] {
  const { SX, SY, smallDX, smallDY } = sleeveFrame(j, s);
  const SS = (q: Pt): Pt => translatePt(q, SX, SY);
  const SM = (q: Pt): Pt => translatePt(q, smallDX, smallDY);
  const after = shiftPoly(s.backStrip.map(s.T), smallDX, smallDY);
  const frontStripS = shiftPoly(s.frontStrip, smallDX, smallDY);
  return seq([
    path('ts-cut-f', L(SS(s.seamF[0]), SS(s.seamF[1]), SS(s.seamF[2])), 'structure', { accent: 'amber', strokeWidth: 1.2, duration: 1.2 }),
    path('ts-cut-b', L(SS(s.seamB[0]), SS(s.seamB[1]), SS(s.seamB[2])), 'structure', { accent: 'amber', strokeWidth: 1.2, duration: 1.2 }),
    text('ts-big', SS(pt((s.PB.x + s.PF.x) / 2, s.elbowY + 5)), '大袖', { anchor: 'middle', size: 'lg', accent: 'indigo', weight: 'semibold' }),
    path('ts-fs', `${L(...frontStripS)} Z`, 'dart', { transient: true, fill: FILL_INDIGO, accent: 'indigo', duration: 1.0 }),
    path('ts-bs', `${L(...after)} Z`, 'dart', {
      transient: true,
      fill: FILL_AMBER,
      accent: 'amber',
      duration: 2.0,
      motion: { kind: 'rotate', cx: SM(s.F).x, cy: SM(s.F).y, fromDeg: -s.phi },
    }),
    closed('ts-small', shiftPoly(s.small, smallDX, smallDY), 'structure', { accent: 'indigo', delay: 2.2, duration: 1.8 }),
    text('ts-small-t', SM(pt(lerp(s.Cf, s.corner, 0.5).x - 2, s.elbowY + 5)), '小袖', { anchor: 'middle', size: 'lg', accent: 'indigo', weight: 'semibold', delay: 3.4 }),
  ], 0.8, 1.0);
}

/** 連帽：頭圍、往返長 → 帽身外形（座標與前衣身原型相同，未平移）。移植自 6-15 */
export function hoodGeometry(g: BodiceGeometry, headCirc = 56, headRound = 61, easeW = 2, easeH = 2) {
  const TW = g.bodyWidth;
  const SNP = g.frontSNP;
  const W = headCirc / 2 + easeW;
  const H = headRound / 2 + easeH;
  const yTop = SNP.y - H;
  const xBack = TW - W;
  const lf = segsLength(g.frontNeckCurve);
  const lb = segsLength(g.backNeckCurve);
  const neckLen = lf + lb;
  const bottomFor = (c: number) => {
    const end = pt(g.FNP.x - c * 0.99, g.FNP.y - c * 0.12);
    const m = pt((g.FNP.x + end.x) / 2, (g.FNP.y + end.y) / 2 + 1.1);
    return { end, segs: smoothSegs([g.FNP, m, end]) };
  };
  let cc = neckLen;
  for (let i = 0; i < 6; i += 1) cc *= neckLen / segsLength(bottomFor(cc).segs);
  const A2 = bottomFor(cc).end;
  const bottom = sampleSegs(bottomFor(cc).segs, 10);
  const Ft = pt(TW - 3.5, yTop + 4.5);
  const topP = pt(TW - 0.46 * W, yTop);
  const backP1 = pt(TW - 0.86 * W, yTop + 0.18 * H);
  const backP2 = pt(xBack, yTop + 0.55 * H);
  const backP3 = pt(xBack + 1.2, SNP.y - 3.5);
  const frontPts = [g.FNP, pt(TW + 0.6, SNP.y - 0.25 * H), pt(TW - 0.4, SNP.y - 0.62 * H), Ft];
  const seamPts = [Ft, topP, backP1, backP2, backP3, A2];
  const frontEdge = sampleSegs(smoothSegs(frontPts), 8);
  const crown = sampleSegs(smoothSegs(seamPts), 8);
  const outline = joinPolys(frontEdge, crown, revPoly(bottom));
  return { W, H, yTop, xBack, A2, neckLen, lf, lb, Ft, frontEdge, crown, bottom, outline, headCirc, headRound };
}

/* ======================================================================
 * 連袖（和服袖）外套：衣身與袖子連在一起（7-11、7-12）
 * ==================================================================== */
import { splitAtLen, curveBetween } from './_unit4b';

export interface KimonoCfg {
  drop: number;
  eB: number;
  eF: number;
  /** 袖線自水平往下的角度（度） */
  alpha: number;
  /** 肩點沿袖線到袖口的長度 */
  slLen: number;
  /** 袖口寬（前、後片各一片的寬） */
  cuffW: number;
  hemBelowWL: number;
  /** 脇邊從腋下到下襬往外展開的量（單邊；負 = 內收） */
  flare: number;
  overlap: number;
  lapel: TailoredCfg;
  armpitR: number;
  facingW: number;
  cornerR?: number;
  /** 袖下剪接片：剪接線起點離袖口的距離、下襬處離脇邊的寬度 */
  panel?: { fromCuff: number; hemWidth: number };
}

export interface Kimono {
  params: Required<BodyParams>;
  g: BodiceGeometry;
  b: Body;
  cfg: KimonoCfg;
  f: TailoredFrame;
  WL: number;
  TW: number;
  hemY: number;
  dxF: number;
  frontX: number;
  /** 是否有袖下片 */
  hasPanel: boolean;
  spB: Pt;
  spF: Pt;
  CuB: Pt;
  ClB: Pt;
  CuF: Pt;
  ClF: Pt;
  HB: Pt;
  HF: Pt;
  sideBottomB: Pt;
  sideBottomF: Pt;
  underB: Poly;
  underF: Poly;
  topB: Poly;
  topF: Poly;
  /** 前、後下緣（袖口～脇邊～下襬）的長度，兩者相等 */
  underLen: number;
  /** 上緣（肩～袖口）長度 */
  topLenB: number;
  topLenF: number;
  /** 後、前片的外形（前片已平移） */
  back: Poly;
  front: Poly;
  facing: Poly;
  collar: Poly;
  lapelEdge: Poly;
  frontEdge: Poly;
  /** 袖下片（有剪接時） */
  PsB: Pt;
  PsF: Pt;
  arcB: Poly;
  arcF: Poly;
  panelB: Poly;
  panelF: Poly;
  pieces: Piece[];
}

export function buildKimono(params: BodyParams, cfg: KimonoCfg): Kimono {
  const p = withDefaults(params);
  const g = computeBodiceGeometry(params);
  const WL = params.BL;
  const TW = g.bodyWidth;
  const b = computeBody(g, { drop: cfg.drop, eB: cfg.eB, eF: cfg.eF, backClose: 1, frontClose: 2 / 3, ext: 0 });
  const hemY = WL + cfg.hemBelowWL;
  const a = (cfg.alpha * Math.PI) / 180;
  const R = cfg.cornerR ?? 4;
  const hasPanel = !!cfg.panel;

  // ---- 後片 ----
  const spB = b.spB;
  const uB = pt(Math.cos(a), Math.sin(a));
  const vB = pt(-Math.sin(a), Math.cos(a));
  const CuB = add(spB, mul(uB, cfg.slLen));
  const ClB = add(CuB, mul(vB, cfg.cuffW));
  const HB = pt(b.UB.x, b.UB.y);
  const sideBottomB = pt(b.UB.x + cfg.flare, hemY);
  const underB = fillet([ClB, HB, sideBottomB], cfg.armpitR, 10);
  const topB = fillet([g.backSNP, spB, CuB], 6, 8);
  const backNeck = sampleSegs(g.backNeckCurve, 10);

  // ---- 前片（局部座標）----
  const spF = b.spF;
  const uF = pt(-Math.cos(a), Math.sin(a));
  const vF = pt(Math.sin(a), Math.cos(a));
  const CuF = add(spF, mul(uF, cfg.slLen));
  const ClF = add(CuF, mul(vF, cfg.cuffW));
  const sideBottomF = pt(b.UF.x - cfg.flare, hemY);
  const target = polyLen(underB);
  const lenAt = (hy: number): number => polyLen(fillet([ClF, pt(b.UF.x, hy), sideBottomF], cfg.armpitR, 10));
  let bestY = b.UF.y;
  let bestD = Infinity;
  for (let hy = b.UF.y - 10; hy <= b.UF.y + 8; hy += 0.02) {
    const d = Math.abs(lenAt(hy) - target);
    if (d < bestD) {
      bestD = d;
      bestY = hy;
    }
  }
  const HF = pt(b.UF.x, bestY);
  const underF = fillet([ClF, HF, sideBottomF], cfg.armpitR, 10);
  const topF = fillet([CuF, spF, g.frontSNP], 6, 8);

  const f = tailoredFrame(params, { ...cfg.lapel, overlap: cfg.overlap });
  const frontX = TW + cfg.overlap;
  const lapelEdgeL = revPoly(sampleSegs(f.lapelSegs, 10));
  const frontEdgeL = fillet([f.K, pt(frontX, hemY), sideBottomF], R, 8);
  const frontLocal = joinPolys(topF.slice(0, -1), [f.B, f.N, f.Pl], lapelEdgeL, frontEdgeL, revPoly(underF));
  // 前片的下襬在 sideBottomF 結束；frontEdgeL 最後一點就是 sideBottomF
  const fw = cfg.facingW;
  const S = f.facing.S;
  const faceMid = pt(frontX - fw - 0.3, f.K.y);
  const faceInner = sampleSegs(smoothSegs([S, lerp(S, faceMid, 0.5), faceMid, pt(frontX - fw, hemY)]), 8);
  const facingL = joinPolys([S, f.B, f.N, f.Pl], lapelEdgeL, fillet([f.K, pt(frontX, hemY), pt(frontX - fw, hemY)], R, 8), revPoly(faceInner));
  const collarL = joinPolys([f.B, f.N, f.Ct], sampleSegs(f.outerSegs, 10).reverse(), [f.Fo, f.F], revPoly(sampleSegs([f.seamSeg], 10)));

  // ---- 袖下片（7-12）----
  const dps = cfg.panel ? cfg.panel.fromCuff : 0;
  let PsB = ClB;
  let PsF = ClF;
  let arcB: Poly = [];
  let arcF: Poly = [];
  let panelB: Poly = [];
  let panelF: Poly = [];
  let backPoly: Poly;
  let frontPoly: Poly = frontLocal;
  if (cfg.panel) {
    const [bUp, bDown] = splitAtLen(underB, dps);
    const [fUp, fDown] = splitAtLen(underF, dps);
    PsB = bUp[bUp.length - 1];
    PsF = fUp[fUp.length - 1];
    const endB = pt(sideBottomB.x - cfg.panel.hemWidth, hemY);
    const endF = pt(sideBottomF.x + cfg.panel.hemWidth, hemY);
    const dirB = unit(add(unit(sub(endB, PsB)), pt(0, 0.3)));
    const dirF = unit(add(unit(sub(endF, PsF)), pt(0, 0.3)));
    arcB = curveBetween(PsB, dirB, endB, pt(0, 1), 0.4, 16);
    arcF = curveBetween(PsF, dirF, endF, pt(0, 1), 0.4, 16);
    panelB = joinPolys(bDown, [pt(endB.x, hemY)], revPoly(arcB));
    panelF = joinPolys(fDown, [pt(endF.x, hemY)], revPoly(arcF));
    backPoly = joinPolys(backNeck, topB, bUp, arcB, [pt(0, hemY)]);
    const frontUpper = joinPolys(topF.slice(0, -1), [f.B, f.N, f.Pl], lapelEdgeL, fillet([f.K, pt(frontX, hemY), endF], R, 8));
    frontPoly = joinPolys(frontUpper, revPoly(arcF), revPoly(fUp));
  } else {
    backPoly = joinPolys(backNeck, topB, underB, [pt(0, hemY)]);
  }

  // ---- 前後片位置：前片往右移，兩片不重疊 ----
  const maxXB = Math.max(...backPoly.map((q) => q.x), ...panelB.map((q) => q.x));
  const minXF = Math.min(...frontPoly.map((q) => q.x), ...panelF.map((q) => q.x));
  const dxF = maxXB - minXF + 10;
  const sh2 = (q: Poly): Poly => shiftPoly(q, dxF, 0);
  const pieces: Piece[] = [
    { key: 'back', name: '後片（連袖）', poly: backPoly },
    { key: 'front', name: '前片（連袖）', poly: sh2(frontPoly) },
  ];
  if (cfg.panel) {
    pieces.push({ key: 'panelB', name: '後袖下片', poly: panelB }, { key: 'panelF', name: '前袖下片', poly: sh2(panelF) });
  }
  pieces.push({ key: 'facing', name: '貼邊', poly: sh2(facingL) }, { key: 'collar', name: '領片', poly: sh2(collarL) });

  return {
    params: p, g, b, cfg, f, WL, TW, hemY, dxF, frontX, hasPanel,
    spB, spF: translatePt(spF, dxF, 0),
    CuB, ClB, CuF: translatePt(CuF, dxF, 0), ClF: translatePt(ClF, dxF, 0),
    HB, HF: translatePt(HF, dxF, 0),
    sideBottomB, sideBottomF: translatePt(sideBottomF, dxF, 0),
    underB, underF: sh2(underF), topB, topF: sh2(topF),
    underLen: target,
    topLenB: polyLen(topB),
    topLenF: polyLen(topF),
    back: backPoly, front: sh2(frontPoly), facing: sh2(facingL), collar: sh2(collarL),
    lapelEdge: sh2(lapelEdgeL), frontEdge: sh2(frontEdgeL),
    PsB, PsF: translatePt(PsF, dxF, 0), arcB, arcF: sh2(arcF), panelB, panelF: sh2(panelF),
    pieces,
  };
}
