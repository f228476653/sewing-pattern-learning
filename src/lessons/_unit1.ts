/**
 * 單元一（基礎知識）共用：人體示意圖（正面、背面、側面）與小工具。
 * 單位 cm，y 向下。人體約 158 cm 高的示意比例，畫到臀部下方 12 cm 為止。
 * 所有人體圖都放進 base（淡灰），課程步驟再用量身線和點疊上去。
 */
import type { PatternPathShape, PatternShape, PatternStep } from '../types/pattern';
import { L, continuePath, path, pt, smooth, smoothSegs, segsToPath, DASH, type CubicSeg, type Pt } from './kit';

/** 人體各條水平線與基準點的高度（cm，由頭頂往下算） */
export const BODY = {
  /** 頭頂 */
  topY: 0,
  /** 頸側點 SNP 的高度 */
  snpY: 24.5,
  /** 後頸點 BNP 的高度（第七頸椎，比 SNP 略低） */
  bnpY: 26.5,
  /** 前頸點 FNP 的高度（鎖骨中間的凹處） */
  fnpY: 29.5,
  /** 肩點 SP 的高度 */
  spY: 30,
  /** 胸圍線 BL（過 BP 的水平線），背長之下 20.6 cm 的位置 */
  blY: 47.1,
  /** 腰圍線 WL，後頸點往下一個背長 */
  wlY: 64.5,
  /** 臀圍線 HL，腰圍線下方約 18 cm */
  hlY: 82.5,
  /** 肘 EL 的高度 */
  elY: 62,
  /** 示意圖下緣 */
  hemY: 95,
  /** 頸側點 SNP 到中心線的距離 */
  snpX: 5.8,
  /** 肩點 SP 到中心線的距離 */
  spX: 19,
  /** 乳尖 BP 到中心線的距離（正面） */
  bpX: 8.8,
  /** 胸、腰、臀處的半寬（正面） */
  bustHalf: 14.8,
  waistHalf: 11,
  hipHalf: 16.6,
  /** 手腕的位置 */
  wristY: 80.5,
} as const;

/** 左右兩個人體圖的中心位置：左邊放正面，右邊放背面或側面 */
export const FIG_LEFT = -30;
export const FIG_RIGHT = 30;
/** 兩個人體並排時使用的畫布 */
export const FIG_VIEWBOX = { minX: -66, minY: -4, width: 132, height: 104 };

const mirror = (pts: Pt[]): Pt[] => pts.map((p) => pt(-p.x, p.y));
const shift = (pts: Pt[], dx: number): Pt[] => pts.map((p) => pt(p.x + dx, p.y));

/** 右半邊（x ≥ 0）從頸子到下緣的輪廓點：[外側(肩、手臂外緣)] [手臂內緣] [軀幹側邊] */
function rightHalf(): { outer: Pt[]; wristIn: Pt; inner: Pt[]; torso: Pt[] } {
  return {
    outer: [
      pt(5.2, 19.5),
      pt(BODY.snpX, BODY.snpY),
      pt(12.5, 27.4),
      pt(BODY.spX, BODY.spY),
      pt(22, 39),
      pt(24.3, 52),
      pt(26.3, 66),
      pt(27.8, BODY.wristY),
    ],
    wristIn: pt(23.2, BODY.wristY + 0.6),
    inner: [pt(23.2, BODY.wristY + 0.6), pt(21, 66), pt(19, 53), pt(16.4, 44.5), pt(14.9, 43)],
    torso: [
      pt(14.9, 43),
      pt(14.7, 51),
      pt(12.5, 58),
      pt(BODY.waistHalf, BODY.wlY),
      pt(12.6, 73),
      pt(BODY.hipHalf, BODY.hlY),
      pt(BODY.hipHalf - 0.2, BODY.hemY),
    ],
  };
}

const headPath = (cx: number, rx: number, ry: number): string =>
  `M ${cx - rx} ${ry} A ${rx} ${ry} 0 1 1 ${cx + rx} ${ry} A ${rx} ${ry} 0 1 1 ${cx - rx} ${ry}`;
// 頭的圓心 y = ry，所以頭頂剛好在 y = 0

/** 正面或背面的人體輪廓。dx 是整個人體往右平移的距離。 */
export function bodyFigure(view: 'front' | 'back', dx: number, prefix = 'fig'): PatternShape[] {
  const r = rightHalf();
  const half = (sign: 1 | -1): string => {
    const f = (pts: Pt[]) => shift(sign === 1 ? pts : mirror(pts), dx);
    const outer = smooth(f(r.outer));
    const wi = f([r.wristIn])[0];
    const inner = continuePath(smoothSegs(f(r.inner)));
    const torso = continuePath(smoothSegs(f(r.torso)));
    const hemEnd = pt(dx, BODY.hemY);
    return `${outer} L ${wi.x.toFixed(2)} ${wi.y.toFixed(2)} ${inner} ${torso} L ${hemEnd.x.toFixed(2)} ${hemEnd.y.toFixed(2)}`;
  };
  const shapes: PatternShape[] = [
    path(`${prefix}-head`, headPath(dx, 7.4, 10.4), 'structure'),
    path(`${prefix}-right`, half(1), 'structure'),
    path(`${prefix}-left`, half(-1), 'structure'),
  ];
  if (view === 'front') {
    const bp = BODY.bpX;
    for (const s of [1, -1]) {
      shapes.push(
        path(
          `${prefix}-bust-${s}`,
          smooth([pt(dx + s * (bp - 4.5), BODY.blY + 2.4), pt(dx + s * bp, BODY.blY + 3.6), pt(dx + s * (bp + 4.2), BODY.blY + 2.2)]),
          'structure',
          { strokeWidth: 0.6 },
        ),
      );
    }
  } else {
    // 背面：脊椎中線與肩胛骨的淡示意
    shapes.push(path(`${prefix}-spine`, L(pt(dx, BODY.bnpY), pt(dx, BODY.hemY)), 'construction', { dashArray: DASH }));
    for (const s of [1, -1]) {
      shapes.push(
        path(
          `${prefix}-blade-${s}`,
          smooth([pt(dx + s * 3, 36), pt(dx + s * 8, 38), pt(dx + s * 11, 44)]),
          'structure',
          { strokeWidth: 0.5 },
        ),
      );
    }
  }
  return shapes;
}

/** 側面人體（面向右）：頭、頸、背、胸、腰、臀，加一隻垂下的手臂。 */
export const SIDE = {
  /** 站姿的鉛垂線 x（過耳、肩、臀） */
  plumbX: 0,
  bnp: pt(-6.2, BODY.bnpY),
  snp: pt(-1.5, BODY.snpY),
  fnp: pt(4.8, BODY.fnpY),
  bp: pt(13, BODY.blY),
  sp: pt(-0.5, BODY.spY),
};

/** 側面輪廓的後側與前側點（已平移 dx），讓課程可以沿著輪廓畫線 */
export function sideProfiles(dx: number): { back: Pt[]; front: Pt[] } {
  return {
    back: shift(
      [
        pt(-4.5, 19.5),
        pt(-5.4, 25),
        SIDE.bnp,
        pt(-8.6, 34),
        pt(-8.8, 42),
        pt(-7.2, 53),
        pt(-5.8, BODY.wlY),
        pt(-8, 73),
        pt(-9.3, BODY.hlY),
        pt(-8.8, BODY.hemY),
      ],
      dx,
    ),
    front: shift(
      [
        pt(4.8, 19.5),
        pt(4.6, 25),
        SIDE.fnp,
        pt(8, 37),
        pt(12.4, 44),
        SIDE.bp,
        pt(11, 51.5),
        pt(7.5, 58),
        pt(6.2, BODY.wlY),
        pt(8.5, 73),
        pt(9.6, BODY.hlY),
        pt(9.2, BODY.hemY),
      ],
      dx,
    ),
  };
}

export function sideFigure(dx: number, prefix = 'side'): PatternShape[] {
  const { back, front } = sideProfiles(dx);
  const armFront = shift([pt(3.4, 31), pt(4, 50), pt(3.4, 68), pt(2.6, BODY.wristY)], dx);
  const armBack = shift([pt(-3.2, 31), pt(-3.8, 50), pt(-3.2, 68), pt(-2.4, BODY.wristY)], dx);
  return [
    path(`${prefix}-head`, headPath(dx + 0.5, 8.4, 10.4), 'structure'),
    path(`${prefix}-back`, smooth(back), 'structure'),
    path(`${prefix}-front`, smooth(front), 'structure'),
    path(`${prefix}-arm-f`, smooth(armFront), 'structure', { strokeWidth: 0.7 }),
    path(`${prefix}-arm-b`, smooth(armBack), 'structure', { strokeWidth: 0.7 }),
    path(`${prefix}-wrist`, L(pt(dx - 2.4, BODY.wristY), pt(dx + 2.6, BODY.wristY)), 'structure', { strokeWidth: 0.7 }),
  ];
}

/** 水平的一整條線（例如胸圍線、腰圍線），從 x1 畫到 x2 */
export const hLine = (y: number, x1: number, x2: number): string => L(pt(x1, y), pt(x2, y));

/** 讓一組圖形依序出現：每一個圖形依序加上 delay（秒） */
export function sequence<T extends PatternShape>(shapes: T[], start = 0, gap = 0.55): T[] {
  shapes.forEach((s, i) => {
    if (s.delay === undefined) s.delay = start + i * gap;
  });
  return shapes;
}

/** 少打幾個字：建立一個步驟 */
export function makeStep(
  n: number,
  slug: string,
  title: string,
  formula: string,
  action: string,
  why: string,
  proTip: string,
  shapes: PatternShape[],
): PatternStep {
  return { id: `step-${n}-${slug}`, stepNumber: n, title, formula, action, why, proTip, shapes };
}

/** 完成線／強調用：粗描一條路徑 */
export const bold = (id: string, d: string, extra: Partial<PatternPathShape> = {}): PatternPathShape =>
  path(id, d, 'structure', { accent: 'indigo', strokeWidth: 1.4, ...extra });

export { segsToPath };

/** 把貝茲曲線取樣成一串點（含起點與終點） */
export function sampleSegs(segs: CubicSeg[], perSeg = 8): Pt[] {
  const out: Pt[] = [];
  segs.forEach((s, si) => {
    for (let i = si === 0 ? 0 : 1; i <= perSeg; i += 1) {
      const t = i / perSeg;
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
