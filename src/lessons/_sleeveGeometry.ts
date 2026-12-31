import type { BodyParams } from '../types/pattern';
import {
  computeBodiceGeometry,
  hermite,
  segsLength,
  type BodiceGeometry,
  type CubicSeg,
  type Pt,
} from './_bodiceGeometry';
import { DEFAULTS } from './kit';

/**
 * 新文化式（第 8 代／2000 年改版）成人女子用「袖原型」—— 純幾何計算
 *
 * 座標系（單位 cm）：
 *   - 袖子中心線（布紋線）：x = 0
 *   - 袖山點（袖子最高點）：(0, 0)；y 向下為正
 *   - 後側（背面）在負 x，前側在正 x
 *   - 袖幅線（袖山高的位置）：y = capHeight；袖口線：y = sleeveLength
 *
 * 做法（出處見 docs/review/unit-2.md）：
 *   1. 把前身片的胸褶合起來，延長脇邊線向上；前後肩點（SP）在這條線上各有一個高度。
 *   2. 兩個肩點高度的中點到胸圍線的距離，取 5/6 = 袖山高。
 *   3. 袖山點往前袖幅線量「前 AH」，往後袖幅線量「後 AH + 1 + ★」，定出袖幅。
 *   4. 在袖山斜線上取 AH/4 處向外 1.8～1.9 cm（前）、1.9～2 cm（後），
 *      再取與 G 線交點上 1 cm（前）／下 1 cm（後）的折點，畫順袖山曲線。
 *   5. 袖長 = SL；袖肘線 = SL/2 + 2.5。
 */

/** 袖山曲線外凸量（cm），取來源「1.8～1.9」「1.9～2」的中間值 */
export const SLEEVE_FRONT_BULGE = 1.85;
export const SLEEVE_BACK_BULGE = 1.95;

/** 袖幅加算量 ★：B < 85 為 0；85～89 為 0.1；之後每 5 cm 加 0.1，最多 0.5 */
export function sleeveStar(B: number): number {
  if (B < 85) return 0;
  return Math.min(0.5, (Math.floor((B - 85) / 5) + 1) * 0.1);
}

export interface SleeveGeometry {
  /** 身片幾何（取得 AH 與肩點用） */
  bodice: BodiceGeometry;
  /** 袖長 SL（cm） */
  sleeveLength: number;

  /* ---------- 身片側（身片座標，用來解說「數字從哪裡來」） ---------- */
  /** 胸褶合起來後的前肩點 SP（身片座標；比原本的 SP 低） */
  frontSPClosed: Pt;
  /** 後肩點 SP（身片座標） */
  backSP: Pt;
  /** 前後肩點高度差的中點 y（身片座標，在脇邊線 x = sideX 上） */
  shoulderMidY: number;
  /** 肩點中點到胸圍線的距離（袖山高的 6/6） */
  shoulderMidToBust: number;
  /** 身片的袖山點位置（身片座標）：脇邊線上，胸圍線往上 capHeight */
  bodiceCapTop: Pt;

  /* ---------- 袖子（袖座標：袖山點 (0,0)、袖中心線 x = 0） ---------- */
  /** 前 AH（cm）：前袖襱長，胸褶不含 */
  frontAH: number;
  /** 後 AH（cm） */
  backAH: number;
  /** 袖幅加算量 ★ */
  star: number;
  /** 袖山高 = 肩點中點到胸圍線距離 × 5/6 */
  capHeight: number;
  /** 前袖斜線長 = 前 AH */
  frontSlantLength: number;
  /** 後袖斜線長 = 後 AH + 1 + ★ */
  backSlantLength: number;
  /** 前袖幅（中心線到前側腋下點的水平距離） */
  frontHalfWidth: number;
  /** 後袖幅（中心線到後側腋下點的水平距離） */
  backHalfWidth: number;
  /** 袖幅（整個袖子最寬處）= frontHalfWidth + backHalfWidth */
  sleeveWidth: number;

  /** 袖山點 (0, 0) */
  capTop: Pt;
  /** 前側腋下點（袖幅線右端） */
  frontUnderarm: Pt;
  /** 後側腋下點（袖幅線左端） */
  backUnderarm: Pt;
  /** 袖中心線下端（袖口中點） */
  wristCenter: Pt;

  /** G 線在袖子上的 y（身片的 G 線高度，換算到袖幅線上方） */
  gLineY: number;
  /** 前斜線與 G 線的交點 */
  frontGCross: Pt;
  /** 後斜線與 G 線的交點 */
  backGCross: Pt;
  /** 前斜線上 AH/4 處（量出外凸量的起點） */
  frontQuarter: Pt;
  /** 後斜線上 AH/4 處 */
  backQuarter: Pt;
  /** 前袖山曲線的外凸點（斜線上 AH/4 處往外 1.8～1.9） */
  frontBulge: Pt;
  /** 後袖山曲線的外凸點（往外 1.9～2） */
  backBulge: Pt;
  /** 前折點：前斜線上，G 線交點往上（靠袖山點）1 cm */
  frontKnee: Pt;
  /** 後折點：後斜線上，G 線交點往下（靠腋下）1 cm */
  backKnee: Pt;

  /** 前袖山曲線（袖山點 → 前腋下點） */
  frontCap: CubicSeg[];
  /** 後袖山曲線（袖山點 → 後腋下點） */
  backCap: CubicSeg[];
  /** 前袖山曲線長 */
  frontCapLength: number;
  /** 後袖山曲線長 */
  backCapLength: number;
  /** 袖山弧線總長 */
  capLength: number;
  /** 身片袖襱總長 AH = 前 AH + 後 AH */
  totalAH: number;
  /** 吃勢（縫縮量）= 袖山弧線總長 − AH */
  ease: number;
  /** 前吃勢、後吃勢（各自的曲線長 − 各自的 AH） */
  frontEase: number;
  backEase: number;
  /** 前袖合印：從前腋下點沿袖山曲線量「身片前袖襱下段（脇邊到 G）長」的位置 */
  frontNotch: Pt;
  /** 合印在前袖山曲線上離腋下點的弧長（= 身片前袖襱下段長） */
  frontNotchLength: number;

  /** 袖肘線 y = SL/2 + 2.5 */
  elbowY: number;
  /** 袖肘線右端（前側）、左端（後側） */
  frontElbow: Pt;
  backElbow: Pt;
  /** 袖口線右端（前側）、左端（後側）；袖下線是垂直線，袖口寬 = 袖幅 */
  frontWrist: Pt;
  backWrist: Pt;
}

const sub = (a: Pt, b: Pt): Pt => ({ x: a.x - b.x, y: a.y - b.y });
const unitOf = (a: Pt): Pt => {
  const l = Math.hypot(a.x, a.y) || 1;
  return { x: a.x / l, y: a.y / l };
};

/** 繞 origin 旋轉（螢幕座標，正 = 順時針） */
function rot(p: Pt, o: Pt, deg: number): Pt {
  const a = (deg * Math.PI) / 180;
  const v = sub(p, o);
  return {
    x: o.x + v.x * Math.cos(a) - v.y * Math.sin(a),
    y: o.y + v.x * Math.sin(a) + v.y * Math.cos(a),
  };
}

/** 在一串貝茲曲線上，從終點往回量 s cm 的位置 */
function pointAtLengthFromEnd(segs: CubicSeg[], s: number): Pt {
  const pts: Pt[] = [segs[0].p0];
  for (const seg of segs) {
    for (let i = 1; i <= 60; i += 1) {
      const t = i / 60;
      const m = 1 - t;
      pts.push({
        x: m ** 3 * seg.p0.x + 3 * m * m * t * seg.c1.x + 3 * m * t * t * seg.c2.x + t ** 3 * seg.p1.x,
        y: m ** 3 * seg.p0.y + 3 * m * m * t * seg.c1.y + 3 * m * t * t * seg.c2.y + t ** 3 * seg.p1.y,
      });
    }
  }
  let acc = 0;
  for (let i = pts.length - 1; i > 0; i -= 1) {
    const d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    if (acc + d >= s) {
      const k = (s - acc) / d;
      return {
        x: pts[i].x + (pts[i - 1].x - pts[i].x) * k,
        y: pts[i].y + (pts[i - 1].y - pts[i].y) * k,
      };
    }
    acc += d;
  }
  return pts[0];
}

export function computeSleeveGeometry(params: BodyParams): SleeveGeometry {
  const bodice = computeBodiceGeometry(params);
  const SL = params.SL ?? DEFAULTS.SL;
  const { B } = params;

  /* ---- 1. 胸褶合起來：上半片繞 BP 轉回下褶線，前肩點跟著下降 ---- */
  const closeDeg = (() => {
    const a1 = Math.atan2(bodice.bustDartUpper.y - bodice.BP.y, bodice.bustDartUpper.x - bodice.BP.x);
    const a2 = Math.atan2(bodice.G.y - bodice.BP.y, bodice.G.x - bodice.BP.x);
    let d = ((a2 - a1) * 180) / Math.PI;
    while (d > 180) d -= 360;
    while (d < -180) d += 360;
    return d;
  })();
  const frontSPClosed = rot(bodice.frontSP, bodice.BP, closeDeg);
  const backSP = bodice.backSP;

  /* ---- 2. 袖山高 = 肩點高度差中點到胸圍線距離的 5/6 ---- */
  const shoulderMidY = (frontSPClosed.y + backSP.y) / 2;
  const shoulderMidToBust = bodice.bustLineY - shoulderMidY;
  const capHeight = (shoulderMidToBust * 5) / 6;
  const bodiceCapTop: Pt = { x: bodice.sideX, y: bodice.bustLineY - capHeight };

  /* ---- 3. 袖幅 ---- */
  const frontAH = bodice.frontArmholeLength;
  const backAH = bodice.backArmholeLength;
  const star = sleeveStar(B);
  const frontSlantLength = frontAH;
  const backSlantLength = backAH + 1 + star;
  const frontHalfWidth = Math.sqrt(Math.max(0, frontSlantLength ** 2 - capHeight ** 2));
  const backHalfWidth = Math.sqrt(Math.max(0, backSlantLength ** 2 - capHeight ** 2));

  const capTop: Pt = { x: 0, y: 0 };
  const frontUnderarm: Pt = { x: frontHalfWidth, y: capHeight };
  const backUnderarm: Pt = { x: -backHalfWidth, y: capHeight };
  const wristCenter: Pt = { x: 0, y: SL };

  /* ---- 4. 袖山曲線導引點 ---- */
  const gLineY = capHeight - (bodice.bustLineY - bodice.gLineY);
  const frontDir = unitOf(frontUnderarm); // 前斜線方向（自袖山點）
  const backDir = unitOf(backUnderarm);
  const onSlant = (dir: Pt, s: number): Pt => ({ x: dir.x * s, y: dir.y * s });
  const frontGCross = onSlant(frontDir, gLineY / frontDir.y);
  const backGCross = onSlant(backDir, gLineY / backDir.y);

  const frontQuarter = onSlant(frontDir, frontAH / 4);
  const backQuarter = onSlant(backDir, backAH / 4);
  // 往外（袖山側）的法線：前側為 (dy, -dx)，後側為 (-dy, dx)
  const frontOut: Pt = { x: frontDir.y, y: -frontDir.x };
  const backOut: Pt = { x: -backDir.y, y: backDir.x };
  const frontBulge: Pt = {
    x: frontQuarter.x + frontOut.x * SLEEVE_FRONT_BULGE,
    y: frontQuarter.y + frontOut.y * SLEEVE_FRONT_BULGE,
  };
  const backBulge: Pt = {
    x: backQuarter.x + backOut.x * SLEEVE_BACK_BULGE,
    y: backQuarter.y + backOut.y * SLEEVE_BACK_BULGE,
  };
  const frontKnee = onSlant(frontDir, gLineY / frontDir.y - 1);
  const backKnee = onSlant(backDir, gLineY / backDir.y + 1);

  /* ---- 曲線：袖山點水平切線 → 外凸點 → 折點 → 腋下點（水平切線，與身片袖襱底部呼應） ---- */
  const frontCap: CubicSeg[] = [
    hermite(capTop, { x: 1, y: 0 }, frontBulge, frontDir, 0.4),
    hermite(frontBulge, frontDir, frontKnee, unitOf(sub(frontUnderarm, frontBulge)), 0.36),
    hermite(frontKnee, unitOf(sub(frontUnderarm, frontBulge)), frontUnderarm, { x: 1, y: 0 }, 0.36),
  ];
  const backCap: CubicSeg[] = [
    hermite(capTop, { x: -1, y: 0 }, backBulge, backDir, 0.4),
    hermite(backBulge, backDir, backKnee, unitOf(sub(backUnderarm, backBulge)), 0.36),
    hermite(backKnee, unitOf(sub(backUnderarm, backBulge)), backUnderarm, { x: -1, y: 0 }, 0.36),
  ];
  const frontCapLength = segsLength(frontCap);
  const backCapLength = segsLength(backCap);
  const capLength = frontCapLength + backCapLength;
  const totalAH = frontAH + backAH;

  // 前合印：從腋下點沿曲線往上量身片前袖襱下段（脇邊到 G）的長度
  const frontNotchLength = segsLength(bodice.frontArmholeLower);
  const frontNotch = pointAtLengthFromEnd(frontCap, frontNotchLength);

  /* ---- 5. 袖長、袖肘線 ---- */
  const elbowY = SL / 2 + 2.5;

  return {
    bodice,
    sleeveLength: SL,
    frontSPClosed,
    backSP,
    shoulderMidY,
    shoulderMidToBust,
    bodiceCapTop,
    frontAH,
    backAH,
    star,
    capHeight,
    frontSlantLength,
    backSlantLength,
    frontHalfWidth,
    backHalfWidth,
    sleeveWidth: frontHalfWidth + backHalfWidth,
    capTop,
    frontUnderarm,
    backUnderarm,
    wristCenter,
    gLineY,
    frontGCross,
    backGCross,
    frontQuarter,
    backQuarter,
    frontBulge,
    backBulge,
    frontKnee,
    backKnee,
    frontCap,
    backCap,
    frontCapLength,
    backCapLength,
    capLength,
    totalAH,
    ease: capLength - totalAH,
    frontEase: frontCapLength - frontAH,
    backEase: backCapLength - backAH,
    frontNotch,
    frontNotchLength,
    elbowY,
    frontElbow: { x: frontHalfWidth, y: elbowY },
    backElbow: { x: -backHalfWidth, y: elbowY },
    frontWrist: { x: frontHalfWidth, y: SL },
    backWrist: { x: -backHalfWidth, y: SL },
  };
}
