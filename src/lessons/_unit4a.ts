/**
 * 單元四（前半）共用：從成人女子原型推出「衣身」的幾何。
 * 後片放在原型原位（後中心 x = 0），前片往右平移 dxF，兩片之間留空隙，方便看脇邊。
 */
import type { PatternShape } from '../types/pattern';
import {
  angleBetween,
  dim,
  fmt,
  point,
  continuePath,
  dist,
  mid,
  L,
  pt,
  reverseSegs,
  rotateAround,
  rotateSegs,
  segsLength,
  segsToPath,
  shiftSegs,
  smooth,
  smoothSegs,
  sub,
  add,
  mul,
  unit,
  translatePt,
  type BodiceGeometry,
  type CubicSeg,
  type Pt,
} from './kit';

/** 腰圍線到臀圍線的距離（常用 18 cm；實際可依體型 18～20 cm） */
export const HIP_DEPTH = 18;

export interface BodyOpts {
  /** 袖襱底下降量 */
  drop: number;
  /** 後片脇邊往外加的鬆份（單邊） */
  eB: number;
  /** 前片脇邊往外加的鬆份（單邊） */
  eF: number;
  /** 後肩褶關起來的比例 0～1（沒關的部分留在肩線上做吃勢） */
  backClose: number;
  /** 胸褶關起來的比例 0～1（沒關的部分留在袖襱當鬆份） */
  frontClose: number;
  /** 肩點沿肩線往外加寬（負數 = 變窄） */
  ext: number;
  /** 下襬可能往外展開的量（單邊），只用來決定前後片之間要留多寬 */
  spread?: number;
  /** 直接指定前片平移量（要讓幾個版本疊在一起比較時用） */
  dxF?: number;
}

export interface Body {
  g: BodiceGeometry;
  WL: number;
  o: BodyOpts;
  dxF: number;
  /** 後肩褶完全關起來要轉的角度 */
  closeAngB: number;
  /** 胸褶實際要轉的角度（已乘比例） */
  closeDegF: number;
  spB: Pt;
  UB: Pt;
  armB: CubicSeg[];
  armLenB: number;
  spF: Pt;
  UF: Pt;
  armF: CubicSeg[];
  armLenF: number;
  /** 胸褶轉動後的 G 點、腋下點（轉動前的袖襱下段） */
  G2: Pt;
  side2: Pt;
  lowerRot: CubicSeg[];
  /** 後肩線比前肩線多出來的長度（吃勢） */
  shoulderEase: number;
  /** 胸褶留在袖襱的開口寬 */
  armholeGap: number;
  sh: (p: Pt) => Pt;
  shS: (s: CubicSeg[]) => CubicSeg[];
}

const ramp = (y: number, yFull: number, yZero: number): number => {
  const t = Math.min(1, Math.max(0, (y - yZero) / (yFull - yZero)));
  return t * t * (3 - 2 * t);
};
const warp = (segs: CubicSeg[], fn: (p: Pt) => Pt): CubicSeg[] =>
  segs.map((s) => ({ p0: fn(s.p0), c1: fn(s.c1), c2: fn(s.c2), p1: fn(s.p1) }));

/** 沿著曲線均勻取點（含起點與終點） */
export function sampleSegs(segs: CubicSeg[], per = 4): Pt[] {
  const out: Pt[] = [segs[0].p0];
  segs.forEach((s) => {
    for (let i = 1; i <= per; i += 1) {
      const t = i / per;
      const m = 1 - t;
      out.push(
        pt(
          m ** 3 * s.p0.x + 3 * m * m * t * s.c1.x + 3 * m * t * t * s.c2.x + t ** 3 * s.p1.x,
          m ** 3 * s.p0.y + 3 * m * m * t * s.c1.y + 3 * m * t * t * s.c2.y + t ** 3 * s.p1.y,
        ),
      );
    }
  });
  return out;
}

export function computeBody(g: BodiceGeometry, o: BodyOpts): Body {
  const WL = g.params.BL;
  const dxF = o.dxF ?? 6 + o.eB + o.eF + 2 * (o.spread ?? 0);
  const sh = (p: Pt): Pt => translatePt(p, dxF, 0);
  const shS = (s: CubicSeg[]): CubicSeg[] => shiftSegs(s, dxF, 0);

  // ---- 後片 ----
  const closeAngB = angleBetween(g.E, g.shoulderDartLeg2, g.shoulderDartLeg1);
  let spB = rotateAround(g.backSP, g.E, closeAngB * o.backClose);
  spB = add(spB, mul(unit(sub(spB, g.backSNP)), o.ext));
  const UB = pt(g.sideX + o.eB, g.bustLineY + o.drop);
  const d1 = sub(spB, g.backSP);
  const d2 = sub(UB, g.sidePoint);
  const armB = warp(g.backArmhole, (p) =>
    add(add(p, mul(d1, ramp(p.y, g.backSP.y, g.gLineY))), mul(d2, ramp(p.y, g.sidePoint.y, g.gLineY))),
  );

  // ---- 前片 ----
  const closeDegF = angleBetween(g.BP, g.G, g.bustDartUpper) * o.frontClose;
  const lowerRot = rotateSegs(g.frontArmholeLower, g.BP, closeDegF);
  const G2 = rotateAround(g.G, g.BP, closeDegF);
  const side2 = rotateAround(g.sidePoint, g.BP, closeDegF);
  const UF = pt(g.sideX - o.eF, g.bustLineY + o.drop);
  const extV = mul(unit(sub(g.frontSP, g.frontSNP)), o.ext);
  const spF = add(g.frontSP, extV);
  const upperW = warp(g.frontArmholeUpper, (p) => add(p, mul(extV, ramp(p.y, g.frontSP.y, g.bustDartUpper.y))));
  const dl = sub(UF, side2);
  const lowerW = warp(lowerRot, (p) => add(p, mul(dl, ramp(p.y, side2.y, G2.y))));
  const upPts = sampleSegs(upperW, 5);
  const loPts = sampleSegs(lowerW, 5);
  const gapLen = dist(upPts[upPts.length - 1], loPts[0]);
  const armPts =
    gapLen < 0.05
      ? [...upPts, ...loPts.slice(1)]
      : [...upPts.slice(0, -2), mid(upPts[upPts.length - 1], loPts[0]), ...loPts.slice(2)];
  const armF = smoothSegs(armPts, 0.5);

  return {
    g,
    WL,
    o,
    dxF,
    closeAngB,
    closeDegF,
    spB,
    UB,
    armB,
    armLenB: segsLength(armB),
    spF,
    UF,
    armF,
    armLenF: segsLength(armF),
    G2,
    side2,
    lowerRot,
    shoulderEase: dist(g.backSNP, spB) - dist(g.frontSNP, spF),
    armholeGap: dist(g.bustDartUpper, G2),
    sh,
    shS,
  };
}

/** 脇邊線的點（區域座標，第一點 = 袖襱底，最後一點 = 下襬角） */
export interface SideSpec {
  pts: Pt[];
  smooth?: boolean;
}

const sideD = (s: SideSpec, reverse = false): string => {
  const pts = reverse ? [...s.pts].reverse() : s.pts;
  return s.smooth && pts.length > 2 ? smooth(pts) : L(...pts);
};
const cont = (d: string): string => d.replace(/^M/, 'L');

export interface BodyPaths {
  back: { neck: string; shoulder: string; arm: string; side: string; hem: string; cb: string; outline: string; hemY: number };
  front: { neck: string; shoulder: string; arm: string; side: string; hem: string; cf: string; outline: string; hemY: number };
}

/** 把後片、前片各部位的路徑字串算好（前片已平移） */
export function bodyPaths(b: Body, sb: SideSpec, sf: SideSpec, cbPts?: Pt[]): BodyPaths {
  const { g } = b;
  const hemYB = sb.pts[sb.pts.length - 1].y;
  const hemYF = sf.pts[sf.pts.length - 1].y;
  const cornerB = sb.pts[sb.pts.length - 1];
  const cornerF = sf.pts[sf.pts.length - 1];
  const cfX = g.bodyWidth;
  const sfShift: SideSpec = { pts: sf.pts.map(b.sh), smooth: sf.smooth };
  const back = {
    neck: segsToPath(g.backNeckCurve),
    shoulder: L(g.backSNP, b.spB),
    arm: segsToPath(b.armB),
    side: sideD(sb),
    hem: L(cornerB, pt(0, hemYB)),
    cb: cbPts ? `${L(g.A, cbPts[0])} ${cont(smooth(cbPts))}` : L(g.A, pt(0, hemYB)),
    outline: '',
    hemY: hemYB,
  };
  back.outline = `${back.neck} L ${g.backSNP.x.toFixed(2)} ${g.backSNP.y.toFixed(2)} ${cont(L(b.spB))} ${continuePath(b.armB)} ${cont(sideD(sb))} ${cont(L(pt(0, hemYB)))} ${cbPts ? cont(smooth([...cbPts].reverse())) : ''} Z`;
  const front = {
    neck: segsToPath(b.shS(g.frontNeckCurve)),
    shoulder: L(b.sh(g.frontSNP), b.sh(b.spF)),
    arm: segsToPath(b.shS(b.armF)),
    side: sideD(sfShift),
    hem: L(b.sh(cornerF), b.sh(pt(cfX, hemYF))),
    cf: L(b.sh(g.FNP), b.sh(pt(cfX, hemYF))),
    outline: '',
    hemY: hemYF,
  };
  front.outline = `${front.neck} ${cont(L(b.sh(pt(cfX, hemYF))))} ${cont(L(b.sh(cornerF)))} ${cont(sideD(sfShift, true))} ${continuePath(reverseSegs(b.shS(b.armF)))} ${cont(L(b.sh(g.frontSNP)))} Z`;
  return { back, front };
}

/** 直筒的脇邊：從袖襱底垂直往下到下襬 */
export const straightSides = (b: Body, hemY: number): { sb: SideSpec; sf: SideSpec } => ({
  sb: { pts: [b.UB, pt(b.UB.x, hemY)] },
  sf: { pts: [b.UF, pt(b.UF.x, hemY)] },
});

/** 這一課畫布：包住前後片與一些空間 */
export function bodyViewBox(b: Body, hemY: number, extraBottom = 5) {
  const { g } = b;
  const minX = -4;
  const minY = Math.min(g.frontTopY, g.backSNP.y) - 5;
  return { minX, minY, width: g.bodyWidth + b.dxF + 9, height: hemY + extraBottom - minY };
}

/** 新腋下點與「下降、加鬆份」的尺寸標註（前後片） */
export function underarmShapes(
  b: Body,
  idp: string,
  delay = 0,
  which: 'both' | 'drop' | 'ease' = 'both',
): PatternShape[] {
  const { g, o } = b;
  const yBL = g.bustLineY;
  const out: PatternShape[] =
    which === 'drop'
      ? []
      : [
          point(`${idp}-ub`, b.UB, '', { accent: 'amber', delay }),
          point(`${idp}-uf`, b.sh(b.UF), '', { accent: 'amber', delay: delay + 0.3 }),
        ];
  if (o.drop > 0 && which !== 'ease') {
    out.push(
      dim(`${idp}-drop-b`, pt(b.UB.x - 1.6, yBL), pt(b.UB.x - 1.6, b.UB.y), fmt(o.drop), {
        orientation: 'vertical',
        offset: { dx: -1.3, dy: 0 },
        accent: 'amber',
        delay: delay + 0.2,
      }),
      dim(`${idp}-drop-f`, b.sh(pt(b.UF.x + 1.6, yBL)), b.sh(pt(b.UF.x + 1.6, b.UF.y)), fmt(o.drop), {
        orientation: 'vertical',
        offset: { dx: 1.3, dy: 0 },
        accent: 'amber',
        delay: delay + 0.5,
      }),
    );
  }
  if (o.eB > 0 && which !== 'drop') {
    out.push(
      dim(`${idp}-ease-b`, pt(g.sideX, b.UB.y + 1.8), pt(b.UB.x, b.UB.y + 1.8), fmt(o.eB), {
        offset: { dx: 0, dy: 1.2 },
        accent: 'amber',
        delay: delay + 0.8,
      }),
      dim(`${idp}-ease-f`, b.sh(pt(b.UF.x, b.UF.y + 1.8)), b.sh(pt(g.sideX, b.UF.y + 1.8)), fmt(o.eF), {
        offset: { dx: 0, dy: 1.2 },
        accent: 'amber',
        delay: delay + 1.0,
      }),
    );
  }
  return out;
}
