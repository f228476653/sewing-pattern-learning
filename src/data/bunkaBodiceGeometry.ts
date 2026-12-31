import type { BodyParams } from '../types/pattern';

/**
 * 新文化式（第 8 代／2000 年改版）成人女子用上衣原型 —— 純幾何計算
 *
 * 座標系（單位 cm）：
 *   - 後中心線 CB：x = 0；前中心線 CF：x = B/2 + 6
 *   - A 點（BNP，後頸點）：(0, 0)；y 向下為正
 *   - 腰圍線 WL：y = 背長
 *
 * 這個檔案只負責「算出每一個點」，不含任何教學文字或畫面設定，
 * 方便用單元測試對照教科書的參考數值（B=83、W=64、背長=38）。
 */

export interface Pt {
  x: number;
  y: number;
}

export interface CubicSeg {
  p0: Pt;
  c1: Pt;
  c2: Pt;
  p1: Pt;
}

export type WaistDartKey = 'a' | 'b' | 'c' | 'd' | 'e' | 'f';

/** 腰褶分配比例（新文化式：a14 b15 c11 d35 e18 f7） */
export const WAIST_DART_RATIO: Record<WaistDartKey, number> = {
  a: 0.14,
  b: 0.15,
  c: 0.11,
  d: 0.35,
  e: 0.18,
  f: 0.07,
};

const deg = (d: number): number => (d * Math.PI) / 180;
const sub = (a: Pt, b: Pt): Pt => ({ x: a.x - b.x, y: a.y - b.y });
const add = (a: Pt, b: Pt): Pt => ({ x: a.x + b.x, y: a.y + b.y });
const mul = (a: Pt, k: number): Pt => ({ x: a.x * k, y: a.y * k });
const len = (a: Pt): number => Math.hypot(a.x, a.y);
const unit = (a: Pt): Pt => {
  const l = len(a) || 1;
  return { x: a.x / l, y: a.y / l };
};
/** 以 origin 為圓心旋轉（螢幕座標，正角度為順時針） */
const rotateAround = (p: Pt, origin: Pt, angleDeg: number): Pt => {
  const a = deg(angleDeg);
  const v = sub(p, origin);
  return {
    x: origin.x + v.x * Math.cos(a) - v.y * Math.sin(a),
    y: origin.y + v.x * Math.sin(a) + v.y * Math.cos(a),
  };
};
const rotateDir = (d: Pt, angleDeg: number): Pt => rotateAround(d, { x: 0, y: 0 }, angleDeg);

/**
 * 以起點／終點的切線方向產生一段三次貝茲曲線。
 * tension 為控制桿長度佔兩點距離的比例。
 */
export function hermite(p0: Pt, dir0: Pt, p1: Pt, dir1: Pt, tension = 0.36): CubicSeg {
  const d = len(sub(p1, p0));
  return {
    p0,
    c1: add(p0, mul(unit(dir0), d * tension)),
    c2: sub(p1, mul(unit(dir1), d * tension)),
    p1,
  };
}

const f2 = (n: number): string => n.toFixed(2);

/** 將多段貝茲曲線轉為 SVG path */
export function segsToPath(segs: CubicSeg[]): string {
  if (segs.length === 0) return '';
  const head = `M ${f2(segs[0].p0.x)} ${f2(segs[0].p0.y)}`;
  const body = segs
    .map(
      (s) =>
        `C ${f2(s.c1.x)} ${f2(s.c1.y)}, ${f2(s.c2.x)} ${f2(s.c2.y)}, ${f2(s.p1.x)} ${f2(s.p1.y)}`,
    )
    .join(' ');
  return `${head} ${body}`;
}

/** 以取樣方式估算曲線長度（cm） */
export function segsLength(segs: CubicSeg[], samples = 40): number {
  let total = 0;
  for (const s of segs) {
    let prev = s.p0;
    for (let i = 1; i <= samples; i += 1) {
      const t = i / samples;
      const mt = 1 - t;
      const p = {
        x: mt ** 3 * s.p0.x + 3 * mt * mt * t * s.c1.x + 3 * mt * t * t * s.c2.x + t ** 3 * s.p1.x,
        y: mt ** 3 * s.p0.y + 3 * mt * mt * t * s.c1.y + 3 * mt * t * t * s.c2.y + t ** 3 * s.p1.y,
      };
      total += len(sub(p, prev));
      prev = p;
    }
  }
  return total;
}

export interface WaistDart {
  key: WaistDartKey;
  /** 褶量（cm） */
  width: number;
  /** 褶中心線 x */
  x: number;
  /** 褶尖 y */
  topY: number;
}

export interface BodiceGeometry {
  params: BodyParams;
  /** 身寬 B/2 + 6 */
  bodyWidth: number;
  /** 胸圍線深 B/12 + 13.7（自 A 點向下） */
  bustLineY: number;
  /** 背寬 B/8 + 7.4 */
  backWidth: number;
  /** 前上平線高 B/5 + 8.3（自胸圍線向上） */
  frontRise: number;
  /** 前上平線 y（負值代表高於 A 點） */
  frontTopY: number;
  /** 胸寬 B/8 + 6.2 */
  chestWidth: number;
  /** 胸寬線 x */
  chestLineX: number;
  /** B/32 */
  b32: number;
  /** G 線高度 y */
  gLineY: number;
  /** 脇邊線 x（C 與 F 的中點） */
  sideX: number;
  /** ▲ = (C~F)/6 */
  tri: number;

  A: Pt; // 後頸點 BNP
  Bpt: Pt; // 前上平線與前中心交點
  C: Pt; // 背寬線與胸圍線交點
  D: Pt; // 8 cm 橫線與背寬線交點
  E: Pt; // 肩褶褶尖
  F: Pt; // 胸寬線向脇側 B/32
  G: Pt; // G 線與 F 垂直線交點
  BP: Pt;
  sidePoint: Pt; // 腋下點

  frontNeckWidth: number; // ◎ = B/24 + 3.4
  frontNeckDepth: number; // ◎ + 0.5
  backNeckWidth: number; // ◎ + 0.2
  backNeckRise: number; // (◎ + 0.2) / 3
  frontSNP: Pt;
  FNP: Pt;
  frontNeckGuide: Pt;
  backSNP: Pt;

  frontShoulderLength: number;
  backShoulderLength: number;
  frontSP: Pt;
  backSP: Pt;

  /** 後肩褶寬 B/32 - 0.8 */
  shoulderDartWidth: number;
  shoulderDartFoot: Pt; // E 垂直向上與後肩線交點
  shoulderDartLeg1: Pt;
  shoulderDartLeg2: Pt;

  /** 胸褶角度 (B/4 - 2.5)° */
  bustDartAngle: number;
  /** 胸褶上褶線端點（G 以 BP 為圓心向上轉） */
  bustDartUpper: Pt;
  /** 胸褶在袖襱上的開口寬 */
  bustDartOpening: number;

  backArmholeGuide: Pt; // C 點 45° 線上 ▲ + 0.8
  frontArmholeGuide: Pt; // F 點 45° 線上 ▲ + 0.5
  backNeckCurve: CubicSeg[];
  frontNeckCurve: CubicSeg[];
  backArmhole: CubicSeg[];
  frontArmholeUpper: CubicSeg[];
  frontArmholeLower: CubicSeg[];
  backArmholeLength: number;
  frontArmholeLength: number;

  /** 總腰褶量 = 身寬 - (W/2 + 3) */
  waistDartTotal: number;
  waistDarts: Record<WaistDartKey, WaistDart>;
}

export function computeBodiceGeometry(params: BodyParams): BodiceGeometry {
  const { B, BL: backLength, W } = params;

  // === 基礎框 ===
  const bodyWidth = B / 2 + 6;
  const bustLineY = B / 12 + 13.7;
  const backWidth = B / 8 + 7.4;
  const frontRise = B / 5 + 8.3;
  const frontTopY = bustLineY - frontRise;
  const chestWidth = B / 8 + 6.2;
  const chestLineX = bodyWidth - chestWidth;
  const b32 = B / 32;

  const A: Pt = { x: 0, y: 0 };
  const Bpt: Pt = { x: bodyWidth, y: frontTopY };
  const C: Pt = { x: backWidth, y: bustLineY };
  const D: Pt = { x: backWidth, y: 8 };
  // E：8 cm 橫線中點，向背寬線側移 1 cm
  const E: Pt = { x: backWidth / 2 + 1, y: 8 };
  // G 線：D~C 中點再向下 0.5 cm
  const gLineY = (D.y + C.y) / 2 + 0.5;
  // F：胸寬線向脇側 B/32
  const F: Pt = { x: chestLineX - b32, y: bustLineY };
  const G: Pt = { x: F.x, y: gLineY };
  // 脇邊線：C 與 F 的中點
  const sideX = (C.x + F.x) / 2;
  const sidePoint: Pt = { x: sideX, y: bustLineY };
  const tri = (F.x - C.x) / 6;
  // BP：胸寬中點向脇側 0.7 cm
  const BP: Pt = { x: bodyWidth - chestWidth / 2 - 0.7, y: bustLineY };

  // === 領圍 ===
  const frontNeckWidth = B / 24 + 3.4;
  const frontNeckDepth = frontNeckWidth + 0.5;
  const backNeckWidth = frontNeckWidth + 0.2;
  const backNeckRise = backNeckWidth / 3;

  const frontSNP: Pt = { x: bodyWidth - frontNeckWidth, y: frontTopY };
  const FNP: Pt = { x: bodyWidth, y: frontTopY + frontNeckDepth };
  // 前領圍導引點：領口方框對角線（內角 → B 點）三等分，取靠內角的等分點再向內角 0.5 cm
  const neckCorner: Pt = { x: frontSNP.x, y: FNP.y };
  const diag = sub(Bpt, neckCorner);
  const frontNeckGuide = sub(add(neckCorner, mul(diag, 1 / 3)), mul(unit(diag), 0.5));
  const backSNP: Pt = { x: backNeckWidth, y: -backNeckRise };

  // === 肩線 ===
  const frontDir: Pt = { x: -Math.cos(deg(22)), y: Math.sin(deg(22)) };
  const frontShoulderLength = (frontSNP.x - chestLineX) / Math.cos(deg(22)) + 1.8;
  const frontSP = add(frontSNP, mul(frontDir, frontShoulderLength));

  const shoulderDartWidth = B / 32 - 0.8;
  const backDir: Pt = { x: Math.cos(deg(18)), y: Math.sin(deg(18)) };
  const backShoulderLength = frontShoulderLength + shoulderDartWidth;
  const backSP = add(backSNP, mul(backDir, backShoulderLength));

  // === 後肩褶：E 垂直向上交肩線，向袖襱側 1.5 cm 為第一褶線，再取褶寬 ===
  const footT = (E.x - backSNP.x) / backDir.x;
  const shoulderDartFoot = add(backSNP, mul(backDir, footT));
  const shoulderDartLeg1 = add(backSNP, mul(backDir, footT + 1.5));
  const shoulderDartLeg2 = add(backSNP, mul(backDir, footT + 1.5 + shoulderDartWidth));

  // === 胸褶：下褶線 BP→G，以 BP 為圓心向上轉 (B/4 - 2.5)° 得上褶線 ===
  const bustDartAngle = B / 4 - 2.5;
  const candA = rotateAround(G, BP, bustDartAngle);
  const candB = rotateAround(G, BP, -bustDartAngle);
  const openSign = candA.y < candB.y ? 1 : -1; // 讓上褶線端點位置較高
  const bustDartUpper = openSign === 1 ? candA : candB;
  const bustDartOpening = len(sub(bustDartUpper, G));

  // === 袖襱導引點 ===
  const backArmholeGuide: Pt = {
    x: C.x + (tri + 0.8) * Math.SQRT1_2,
    y: C.y - (tri + 0.8) * Math.SQRT1_2,
  };
  const frontArmholeGuide: Pt = {
    x: F.x - (tri + 0.5) * Math.SQRT1_2,
    y: F.y - (tri + 0.5) * Math.SQRT1_2,
  };

  // === 曲線 ===
  // 後領圍：A 點保持水平切線，至後 SNP 與肩線垂直
  const backNeckCurve = [
    hermite(A, { x: 1, y: 0 }, backSNP, { x: backDir.y, y: -backDir.x }, 0.5),
  ];

  // 前領圍：前 SNP → 導引點 → FNP（FNP 保持水平切線）
  const guideTangent = unit({ x: -diag.y, y: diag.x }); // 與對角線垂直，向右下
  const frontNeckCurve = [
    hermite(frontSNP, { x: frontDir.y, y: -frontDir.x }, frontNeckGuide, guideTangent, 0.38),
    hermite(frontNeckGuide, guideTangent, FNP, { x: 1, y: 0 }, 0.38),
  ];

  // 後袖襱：後 SP（與肩線垂直）→ 貼背寬線（G 線高度）→ 導引點 → 腋下點（水平切線）
  const backTouch: Pt = { x: backWidth, y: gLineY };
  const diagDownRight = unit({ x: 1, y: 1 });
  const backArmhole = [
    hermite(backSP, { x: -backDir.y, y: backDir.x }, backTouch, { x: 0, y: 1 }, 0.4),
    hermite(backTouch, { x: 0, y: 1 }, backArmholeGuide, diagDownRight, 0.36),
    hermite(backArmholeGuide, diagDownRight, sidePoint, { x: 1, y: 0 }, 0.36),
  ];

  // 前袖襱上段：前 SP（與肩線垂直）→ 貼胸寬線 → 胸褶上褶線端點
  const frontTouch: Pt = {
    x: chestLineX,
    y: frontSP.y + (bustDartUpper.y - frontSP.y) * 0.6,
  };
  const upperEndDir = unit({ x: bustDartUpper.x - chestLineX - 0.4, y: 2.2 });
  const frontArmholeUpper = [
    hermite(frontSP, { x: frontDir.y, y: -frontDir.x }, frontTouch, { x: 0, y: 1 }, 0.4),
    hermite(frontTouch, { x: 0, y: 1 }, bustDartUpper, upperEndDir, 0.36),
  ];

  // 前袖襱下段：G（把上段尾端的方向依褶角轉回來，褶子合起來才順）→ 導引點 → 腋下點
  const lowerStartDir = rotateDir(upperEndDir, -openSign * bustDartAngle);
  const diagDownLeft = unit({ x: -1, y: 1 });
  const frontArmholeLower = [
    hermite(G, lowerStartDir, frontArmholeGuide, diagDownLeft, 0.36),
    hermite(frontArmholeGuide, diagDownLeft, sidePoint, { x: -1, y: 0 }, 0.36),
  ];

  // === 腰褶 ===
  const waistDartTotal = Math.max(0, bodyWidth - (W / 2 + 3));
  // b 褶尖：F 向前中心 1.5 cm 的垂直線與胸褶下褶線（BP–G）的交點
  const bX = F.x + 1.5;
  const bTopY = G.y + ((bX - G.x) / (BP.x - G.x)) * (BP.y - G.y);
  const dartPos: Record<WaistDartKey, { x: number; topY: number }> = {
    a: { x: BP.x, topY: BP.y + 2.5 },
    b: { x: bX, topY: bTopY },
    c: { x: sideX, topY: bustLineY },
    d: { x: backWidth - 1, topY: gLineY },
    e: { x: E.x - 0.5, topY: bustLineY - 2 },
    f: { x: 0, topY: E.y },
  };
  const waistDarts = Object.fromEntries(
    (Object.keys(WAIST_DART_RATIO) as WaistDartKey[]).map((key) => [
      key,
      {
        key,
        width: waistDartTotal * WAIST_DART_RATIO[key],
        x: dartPos[key].x,
        topY: Math.min(dartPos[key].topY, backLength - 1),
      },
    ]),
  ) as Record<WaistDartKey, WaistDart>;

  return {
    params,
    bodyWidth,
    bustLineY,
    backWidth,
    frontRise,
    frontTopY,
    chestWidth,
    chestLineX,
    b32,
    gLineY,
    sideX,
    tri,
    A,
    Bpt,
    C,
    D,
    E,
    F,
    G,
    BP,
    sidePoint,
    frontNeckWidth,
    frontNeckDepth,
    backNeckWidth,
    backNeckRise,
    frontSNP,
    FNP,
    frontNeckGuide,
    backSNP,
    frontShoulderLength,
    backShoulderLength,
    frontSP,
    backSP,
    shoulderDartWidth,
    shoulderDartFoot,
    shoulderDartLeg1,
    shoulderDartLeg2,
    bustDartAngle,
    bustDartUpper,
    bustDartOpening,
    backArmholeGuide,
    frontArmholeGuide,
    backNeckCurve,
    frontNeckCurve,
    backArmhole,
    frontArmholeUpper,
    frontArmholeLower,
    backArmholeLength: segsLength(backArmhole),
    frontArmholeLength: segsLength(frontArmholeUpper) + segsLength(frontArmholeLower),
    waistDartTotal,
    waistDarts,
  };
}
