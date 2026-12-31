import type { LessonModule, PatternDraft } from '../types/pattern';
import { DASH, L, dim, dist, fmt, lerp, path, point, polygon, pt, rotateAround, smoothSegs, segsToPath, text, type Pt } from './kit';
import {
  CUFF_HALF,
  LIFT,
  baseShapes,
  chain,
  curveLength,
  label,
  makeCtx,
  makeFlap,
  numberSteps,
  solveFrontFlap,
  stag,
  subCurvePts,
  type Flap,
  type SideInfo,
} from './_unit5c';

/**
 * 5-19 連身澎袖：在連袖（5-17）的袖子上做展開，讓袖口多出布量，再用袖口束帶收起來。
 * 展開用「扇形展開」：展開線從肩線上的一點（P0）放射到袖口，轉出來的角度就是袖口多出的量。
 */
const ALPHA = 20; // 後袖角度（參考值，澎袖用比較平的角度）
const DROP = 3; // 腋下點下降量（參考值）
const BAND = 4; // 袖口束帶完成寬度（參考值 3～5 cm）
const PUFF = 3; // 袖口下垂量（澎出來的布往下垂，參考值 2～4 cm）
const SPREAD = 4; // 每條展開線在袖口張開的量（參考值）
const RAISE = 2; // 肩線曲率加高（參考值）
const BAND_LEN = 22; // 袖口束帶長（手腕圍約 16 + 鬆份）
const PIVOT_U = 8; // 展開線的樞紐點離 SP′ 的距離（沿袖上緣）

interface Puff {
  f: Flap;
  P0: Pt;
  K1: Pt;
  K2: Pt;
  rot1: number; // 第二片（中間楔形）旋轉角
  rot0: number; // 第一片（上面楔形）旋轉角
  C0n: Pt;
  K1a: Pt;
  K1b: Pt;
  K2n: Pt;
  M: Pt;
  topPts: Pt[];
  topLen: number;
  cuffLen: number;
}

function puffOf(f: Flap): Puff {
  const sgn = f.side.sgn;
  const P0 = f.loc(PIVOT_U, 0);
  const K1 = f.loc(f.SL, f.hc / 3);
  const K2 = f.loc(f.SL, (2 * f.hc) / 3);
  const r1 = dist(P0, K1);
  const r2 = dist(P0, K2);
  const th1 = SPREAD / r2;
  const th0 = th1 + SPREAD / r1;
  const rot1 = -sgn * (th1 * 180) / Math.PI;
  const rot0 = -sgn * (th0 * 180) / Math.PI;
  const C0n = rotateAround(f.C0, P0, rot0);
  const K1a = rotateAround(K1, P0, rot0);
  const K1b = rotateAround(K1, P0, rot1);
  const K2n = rotateAround(K2, P0, rot1);
  // 肩線（袖上緣）曲率加高：弦的中點往袖外側（−n）推 RAISE
  const mid = lerp(f.O, C0n, 0.5);
  const M = pt(mid.x - f.n.x * RAISE, mid.y - f.n.y * RAISE);
  const topPts = [f.side.SNP, f.O, M, C0n];
  const topLen = curveLength(smoothSegs([f.O, M, C0n]));
  return {
    f,
    P0,
    K1,
    K2,
    rot1,
    rot0,
    C0n,
    K1a,
    K1b,
    K2n,
    M,
    topPts,
    topLen,
    cuffLen: dist(C0n, f.C),
  };
}

function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const c = makeCtx(params, { alphaMin: 10, alphaMax: 28, hw: 14, extraBottom: 14 });
  const { g, SL, back: B, front: F, k } = c;
  const kk = (n: number) => n * k;
  const SLc = SL - BAND + PUFF; // 袖身要畫到的長度
  const Qb = c.sideAt('back', DROP);
  const Qf = c.sideAt('front', DROP);
  const fb0 = makeFlap(B, SL, ALPHA, CUFF_HALF, Qb);
  const fb = makeFlap(B, SLc, ALPHA, CUFF_HALF, Qb);
  const ff = solveFrontFlap(fb, F, SLc, CUFF_HALF, Qf);
  const pb = puffOf(fb);
  const pf = puffOf(ff);
  const cuffTotal = pb.cuffLen + pf.cuffLen;
  const ratio = cuffTotal / BAND_LEN;
  const vb = c.viewBox;
  const bandTop = vb.minY + vb.height - 11;

  const lineT = (s: SideInfo, ...pts: Pt[]) => L(...pts.map((p) => s.T(p)));
  const wedge = (s: SideInfo, ...pts: Pt[]) => polygon(...pts.map((p) => s.T(p)));
  const rotPoly = (pts: Pt[], P0: Pt, a: number) => pts.map((p) => rotateAround(p, P0, a));

  const outlineOf = (s: SideInfo, p: Puff) => {
    const f = p.f;
    const total = curveLength(s.neckOut);
    return chain([
      { pts: [s.waistCenter, s.neckEnd].map(s.T) },
      { pts: subCurvePts(s.neckOut, total, 0, 12).map(s.T), curve: true },
      { pts: p.topPts.map(s.T), curve: true },
      { pts: [p.C0n, f.C, f.Q, ...s.sideDown].map(s.T), radii: [0, 0, 3] },
    ]);
  };
  const names = {
    bb: B.T(pt(g.backWidth / 2 + 1, g.bustLineY + 9)),
    bf: F.T(pt(g.sideX + (g.bodyWidth - g.sideX) / 2 - 1, g.bustLineY + 14)),
  };

  const flapLines = (s: SideInfo, f: Flap, id: string, accent: 'indigo' | 'amber' = 'indigo') => [
    path(`${id}-axis`, lineT(s, f.O, f.C0), 'construction', { accent, dashArray: DASH }),
    path(`${id}-cuff`, lineT(s, f.C0, f.C), 'construction', { accent, dashArray: DASH }),
    path(`${id}-under`, lineT(s, f.C, f.Q), 'construction', { accent, dashArray: DASH }),
  ];

  const steps = numberSteps([
    {
      id: 'step-1-base',
      title: '先畫基本連袖',
      formula: '同 5-17：肩點抬高 1 cm、袖角度 α、腋下點下降',
      action: `連身澎袖是從連袖變化來的。先照 5-17 的方法畫出基本連袖：肩點抬高 ${LIFT} cm，後袖角度 ${ALPHA}°（澎袖袖子比較平，所以角度取小一點），腋下點往下降 ${DROP} cm 得到 Q，袖口半寬 ${CUFF_HALF} cm。前片用同樣的做法，並把前袖角度調成約 ${fmt(ff.alpha)}°，讓前後袖下線一樣長。`,
      why: '澎袖的肩膀、腋下和一般連袖完全一樣，只有袖口那一帶要多加布量。所以先把基本連袖畫好，再用展開增加布量，這樣最不會出錯。',
      proTip: '腋下點降低 3 cm 比一般連袖（約 2 cm）多一點，因為袖子有布量，腋下也要多留一些空間。這些都是參考值。',
      shapes: stag([
        ...flapLines(B, fb0, 's1-b'),
        ...flapLines(F, makeFlap(F, SL, solveFrontFlap(fb0, F, SL, CUFF_HALF, Qf).alpha, CUFF_HALF, Qf), 's1-f'),
        label('s1-back', names.bb, '後片', 'indigo', 'middle', 'lg'),
        label('s1-front', names.bf, '前片', 'indigo', 'middle', 'lg'),
        point('s1-bq', B.T(Qb), 'Q', { labelOffset: { dx: -0.7, dy: 0.9 }, anchor: 'end', accent: 'amber' }),
        point('s1-fq', F.T(Qf), 'Q', { labelOffset: { dx: 0.7, dy: 0.9 }, anchor: 'start', accent: 'amber' }),
      ], 0.35),
    },
    {
      id: 'step-2-length',
      title: '決定袖身長度',
      formula: `袖身長 = 袖長 ${fmt(SL)} − 束帶寬 ${BAND} + 下垂量 ${PUFF}`,
      action: `袖口要接束帶，所以袖身不用畫到袖長那麼長：袖長 ${fmt(SL)} cm 減掉束帶寬 ${BAND} cm，再加上布量往下垂的 ${PUFF} cm，袖身畫到 ${fmt(SLc)} cm。從 SP′ 沿袖上緣量 ${fmt(SLc)} cm 得到 C0，垂直往下 ${CUFF_HALF} cm 得到 C。`,
      why: '袖口抓皺收進束帶以後，布會往下垂一些，所以袖身要多留一點長度（下垂量）；束帶本身也佔了一段袖長，所以要扣掉它。不這樣算，穿起來袖子會變長或變短。',
      proTip: `下垂量 ${PUFF} cm 和束帶寬 ${BAND} cm 都是參考值。布越軟、袖子越澎，下垂量越大，可以到 4～5 cm。`,
      shapes: stag([
        path('s2-b-axis', lineT(B, fb.O, fb.C0), 'structure', { accent: 'indigo', duration: 1 }),
        path('s2-b-cuff', lineT(B, fb.C0, fb.C), 'structure', { accent: 'indigo', duration: 0.6 }),
        path('s2-b-under', lineT(B, fb.C, fb.Q), 'structure', { accent: 'indigo', duration: 1 }),
        point('s2-b-c0', B.T(fb.C0), 'C0', { labelOffset: { dx: 0.5, dy: -0.9 }, anchor: 'start', accent: 'amber' }),
        dim('s2-b-sl', B.T(fb.O), B.T(fb.C0), `${fmt(SLc)}`, { orientation: 'aligned', offset: { dx: 0, dy: -kk(2.6) }, accent: 'amber' }),
        path('s2-f-axis', lineT(F, ff.O, ff.C0), 'structure', { accent: 'indigo', duration: 1 }),
        path('s2-f-cuff', lineT(F, ff.C0, ff.C), 'structure', { accent: 'indigo', duration: 0.6 }),
        path('s2-f-under', lineT(F, ff.C, ff.Q), 'structure', { accent: 'indigo', duration: 1 }),
        point('s2-f-c0', F.T(ff.C0), 'C0', { labelOffset: { dx: -0.5, dy: -0.9 }, anchor: 'end', accent: 'amber' }),
      ], 0.5),
    },
    {
      id: 'step-3-lines',
      title: '畫展開線',
      formula: '展開線：從肩線上的 P0 點放射到袖口，把袖口分成 3 等分',
      action: `在袖上緣上，離 SP′ ${PIVOT_U} cm 的地方做記號 P0。把袖口線（${CUFF_HALF} cm）分成 3 等分，各取一個分點 K1、K2。從 P0 畫兩條直線，分別連到 K1、K2。這兩條線把袖子切成三塊。`,
      why: '展開線都從 P0 出發，每一塊布就能以 P0 為圓心轉開。離 P0 越遠，轉出來的空隙越大，所以袖口張得最開，靠近肩膀幾乎不張開，肩膀還是貼著原來的形狀。',
      proTip: '展開線用兩條就夠，想要更澎就加到三條。P0 離 SP′ 太近，肩膀也會被拉開，所以要留 8 cm 左右，這是常用的參考值。',
      shapes: stag([
        point('s3-b-p0', B.T(pb.P0), 'P0', { labelOffset: { dx: 0.4, dy: -1 }, anchor: 'start', accent: 'amber' }),
        path('s3-b-l1', lineT(B, pb.P0, pb.K1), 'construction', { accent: 'indigo', dashArray: DASH }),
        path('s3-b-l2', lineT(B, pb.P0, pb.K2), 'construction', { accent: 'indigo', dashArray: DASH }),
        point('s3-b-k1', B.T(pb.K1), 'K1', { labelOffset: { dx: 0.5, dy: 0.9 }, anchor: 'start' }),
        point('s3-b-k2', B.T(pb.K2), 'K2', { labelOffset: { dx: 0.5, dy: 0.9 }, anchor: 'start' }),
        point('s3-f-p0', F.T(pf.P0), 'P0', { labelOffset: { dx: -0.4, dy: -1 }, anchor: 'end', accent: 'amber' }),
        path('s3-f-l1', lineT(F, pf.P0, pf.K1), 'construction', { accent: 'indigo', dashArray: DASH }),
        path('s3-f-l2', lineT(F, pf.P0, pf.K2), 'construction', { accent: 'indigo', dashArray: DASH }),
        point('s3-f-k1', F.T(pf.K1), 'K1', { labelOffset: { dx: -0.5, dy: 0.9 }, anchor: 'end' }),
        point('s3-f-k2', F.T(pf.K2), 'K2', { labelOffset: { dx: -0.5, dy: 0.9 }, anchor: 'end' }),
      ], 0.35),
    },
    {
      id: 'step-4-spread',
      title: '以 P0 為圓心，把袖子展開',
      formula: `每條展開線在袖口張開 ${SPREAD} cm`,
      action: `固定最靠近腋下的那一塊，把中間那塊以 P0 為圓心轉開，讓袖口張開 ${SPREAD} cm；再把最上面那塊多轉開 ${SPREAD} cm。兩條展開線共張開 ${SPREAD * 2} cm，袖口從原本的 ${CUFF_HALF} cm 變成 ${fmt(pb.cuffLen)} cm（後半邊）。`,
      why: '剪開再轉開，就是在不改變腋下和肩膀的前提下，只讓袖口多出布量。這些多出來的布之後會抓皺收進束帶，變成澎起來的袖子。固定靠腋下的那一塊，是因為腋下的長度要和身片脇邊縫合，不能變。',
      proTip: `展開的量 ${SPREAD} cm 是參考值：每多 1 cm 就多一點澎度，一般每條 3～5 cm。為了展開後袖上緣不要往上翹太多，最上面那塊轉開的角度不要超過 20°。`,
      shapes: [
        path('s4-b-w1', wedge(B, ...rotPoly([pb.P0, pb.K1, pb.K2], pb.P0, pb.rot1)), 'dart', {
          transient: true,
          accent: 'indigo',
          fill: 'rgba(79, 70, 229, 0.14)',
          duration: 2,
          motion: { kind: 'rotate', cx: B.T(pb.P0).x, cy: B.T(pb.P0).y, fromDeg: -pb.rot1 },
        }),
        path('s4-b-w0', wedge(B, ...rotPoly([pb.P0, fb.C0, pb.K1], pb.P0, pb.rot0)), 'dart', {
          transient: true,
          accent: 'amber',
          fill: 'rgba(217, 119, 6, 0.16)',
          duration: 2,
          delay: 0.5,
          motion: { kind: 'rotate', cx: B.T(pb.P0).x, cy: B.T(pb.P0).y, fromDeg: -pb.rot0 },
        }),
        path('s4-f-w1', wedge(F, ...rotPoly([pf.P0, pf.K1, pf.K2], pf.P0, pf.rot1)), 'dart', {
          transient: true,
          accent: 'indigo',
          fill: 'rgba(79, 70, 229, 0.14)',
          duration: 2,
          delay: 1,
          motion: { kind: 'rotate', cx: F.T(pf.P0).x, cy: F.T(pf.P0).y, fromDeg: -pf.rot1 },
        }),
        path('s4-f-w0', wedge(F, ...rotPoly([pf.P0, ff.C0, pf.K1], pf.P0, pf.rot0)), 'dart', {
          transient: true,
          accent: 'amber',
          fill: 'rgba(217, 119, 6, 0.16)',
          duration: 2,
          delay: 1.5,
          motion: { kind: 'rotate', cx: F.T(pf.P0).x, cy: F.T(pf.P0).y, fromDeg: -pf.rot0 },
        }),
        point('s4-b-c0', B.T(pb.C0n), "C0′", { labelOffset: { dx: 0.5, dy: -0.9 }, anchor: 'start', accent: 'amber', delay: 2.6 }),
        point('s4-f-c0', F.T(pf.C0n), "C0′", { labelOffset: { dx: -0.5, dy: -0.9 }, anchor: 'end', accent: 'amber', delay: 2.6 }),
      ],
    },
    {
      id: 'step-5-top',
      title: '肩線曲率加高，畫出袖上緣',
      formula: `袖上緣 = 肩線 → SP′ → 加高 ${RAISE} cm 的弧線 → C0′`,
      action: `展開後 C0′ 往上翹了。把 SP′ 到 C0′ 連成一條弧線，在弦的中點再往外推高 ${RAISE} cm，畫圓順。這樣肩膀到袖子就有一個圓圓的隆起。袖上緣長度（SP′ 到 C0′）約 ${fmt(pb.topLen)} cm，前片 ${fmt(pf.topLen)} cm。`,
      why: '袖子澎起來之後，肩膀上方也會跟著隆起。如果袖上緣還是直線，抓皺的布會往下掉、袖山看起來塌塌的。把線拱高一點，布才有地方撐起來，澎度也比較好看。',
      proTip: `加高 ${RAISE} cm 是參考值，一般 1～3 cm。拱得越高越像蝙蝠袖，但袖上緣和肩線的轉角要修圓，不能出現尖角。前後片的弧線要畫成一樣的形狀，不然縫起來會一邊長一邊短。`,
      shapes: stag([
        path('s5-b', segsToPath(B.Ts(smoothSegs(pb.topPts))), 'structure', { accent: 'indigo', duration: 1.4 }),
        point('s5-b-m', B.T(pb.M), '', { accent: 'amber' }),
        dim('s5-b-dim', B.T(lerp(fb.O, pb.C0n, 0.5)), B.T(pb.M), `${RAISE}`, { orientation: 'aligned', offset: { dx: kk(1.2), dy: -kk(1.2) }, accent: 'amber' }),
        path('s5-f', segsToPath(F.Ts(smoothSegs(pf.topPts))), 'structure', { accent: 'indigo', duration: 1.4 }),
        point('s5-f-m', F.T(pf.M), '', { accent: 'amber' }),
        dim('s5-f-dim', F.T(lerp(ff.O, pf.C0n, 0.5)), F.T(pf.M), `${RAISE}`, { orientation: 'aligned', offset: { dx: -kk(1.2), dy: -kk(1.2) }, accent: 'amber' }),
      ], 0.8),
    },
    {
      id: 'step-6-cuff',
      title: '袖口線與袖口束帶比例',
      formula: `袖口線 = C0′ 到 C；束帶長 ${BAND_LEN} cm`,
      action: `把 C0′ 連到 C，就是新的袖口線，後半邊 ${fmt(pb.cuffLen)} cm、前半邊 ${fmt(pf.cuffLen)} cm，整個袖口 ${fmt(cuffTotal)} cm。袖口束帶長 ${BAND_LEN} cm（手腕圍 16 cm 左右，再加鬆份），所以袖口要抓皺收成原來的 1/${fmt(ratio)}，也就是抓皺倍率約 ${fmt(ratio)} 倍。束帶寬 ${BAND} cm（完成），裁片寬 ${BAND * 2} cm 對折。`,
      why: '抓皺倍率就是袖口長度除以束帶長度。倍率越高越澎，但太高（超過 2.5 倍）布會堆在一起，做不整齊。一般用 1.5～2 倍，比較容易抓出平均的細褶。',
      proTip: '袖口束帶長度要比手腕圍大，不然手伸不出來：一般手腕圍加 4～6 cm。束帶可以做成扣子開口，或是鬆緊帶（長度要再算短一點）。',
      shapes: stag([
        path('s6-b-cuff', lineT(B, pb.C0n, fb.C), 'structure', { accent: 'indigo', duration: 0.8 }),
        dim('s6-b-dim', B.T(pb.C0n), B.T(fb.C), `${fmt(pb.cuffLen)}`, { orientation: 'aligned', offset: { dx: kk(1.8), dy: 0 }, accent: 'amber' }),
        path('s6-f-cuff', lineT(F, pf.C0n, ff.C), 'structure', { accent: 'indigo', duration: 0.8 }),
        dim('s6-f-dim', F.T(pf.C0n), F.T(ff.C), `${fmt(pf.cuffLen)}`, { orientation: 'aligned', offset: { dx: -kk(1.8), dy: 0 }, accent: 'amber' }),
        path('s6-band', polygon(pt(vb.minX + 6, bandTop), pt(vb.minX + 6 + BAND_LEN, bandTop), pt(vb.minX + 6 + BAND_LEN, bandTop + BAND * 2), pt(vb.minX + 6, bandTop + BAND * 2)), 'structure', {
          accent: 'indigo',
          duration: 1,
        }),
        text('s6-band-t', pt(vb.minX + 6 + BAND_LEN / 2, bandTop + BAND + 0.7), `袖口束帶 ${BAND_LEN} × ${BAND * 2}`, { anchor: 'middle', size: 'sm', accent: 'slate', weight: 'semibold' }),
      ], 0.7),
    },
    {
      id: 'step-7-check',
      title: '檢查縫合長度',
      formula: '袖上緣、袖下線：前後要一樣長',
      action: `檢查要縫在一起的邊：袖上緣（SP′ 到 C0′）後 ${fmt(pb.topLen)} cm、前 ${fmt(pf.topLen)} cm；袖下線（C 到 Q）前後都是 ${fmt(fb.ulen)} cm；脇邊線從 Q 到腰圍，前片把脇褶縫起來之後和後片一樣長。差太多就回頭調前袖角度。`,
      why: '連袖整片靠這幾條縫連起來，不像一般袖子有袖山可以吃勢補長度。袖上緣和袖下線只要差 1 cm，澎袖抓皺之後就會一邊多一邊少，看起來歪歪的。',
      proTip: `和 5-17 一樣，後肩線比前肩線長 ${fmt(g.shoulderDartWidth)} cm，縫袖上緣時後片縮縫這一段，不要把前片拉長。`,
      shapes: stag([
        dim('s7-b-top', B.T(fb.O), B.T(pb.C0n), `${fmt(pb.topLen)}`, { orientation: 'aligned', offset: { dx: 0, dy: -kk(3.6) }, accent: 'amber' }),
        dim('s7-b-under', B.T(fb.C), B.T(fb.Q), `${fmt(fb.ulen)}`, { orientation: 'aligned', offset: { dx: 0, dy: kk(1.8) }, accent: 'amber' }),
        dim('s7-f-top', F.T(ff.O), F.T(pf.C0n), `${fmt(pf.topLen)}`, { orientation: 'aligned', offset: { dx: 0, dy: -kk(3.6) }, accent: 'amber' }),
        dim('s7-f-under', F.T(ff.C), F.T(ff.Q), `${fmt(ff.ulen)}`, { orientation: 'aligned', offset: { dx: 0, dy: kk(1.8) }, accent: 'amber' }),
      ], 0.4),
    },
    {
      id: 'step-8-finish',
      title: '完成：連身澎袖的前後片與束帶',
      formula: '外框 = 領圍 → 肩線 → 袖上緣弧線 → 袖口 → 袖下線 → 脇邊',
      action: '把外框描一次：領圍、肩線、加高的袖上緣、袖口線、袖下線，再沿脇邊往下到腰圍；Q 點的轉角修成圓角。袖口束帶是長方形，另外剪兩片（或對折一片）。袖口線上標出抓皺的範圍。',
      why: '袖口抓皺的布量要平均分布。把袖口線兩端的 C0′ 和 C 打剪口，再在中間等距打幾個，縫的時候才能和束帶對齊，皺褶才會均勻。',
      proTip: '縫袖口時，先在袖口邊車兩道粗針目，拉線抓皺到束帶的長度，再用珠針固定、均勻分配皺褶，最後才縫合。',
      shapes: [
        path('s8-back', outlineOf(B, pb), 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 3 }),
        path('s8-front', outlineOf(F, pf), 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 3, delay: 1 }),
        path('s8-band', polygon(pt(vb.minX + 6, bandTop), pt(vb.minX + 6 + BAND_LEN, bandTop), pt(vb.minX + 6 + BAND_LEN, bandTop + BAND * 2), pt(vb.minX + 6, bandTop + BAND * 2)), 'structure', {
          accent: 'indigo',
          strokeWidth: 1.4,
          duration: 1,
          delay: 2.5,
        }),
        text('s8-n1', names.bb, '後身片（連身澎袖）', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 3.5 }),
        text('s8-n2', names.bf, '前身片（連身澎袖）', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 4 }),
        text('s8-n3', pt(vb.minX + 6 + BAND_LEN + 2, bandTop + BAND + 0.7), '袖口束帶', { anchor: 'start', size: 'lg', accent: 'slate', weight: 'semibold', delay: 4.5 }),
      ],
    },
  ]);

  return {
    viewBox: c.viewBox,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '袖身長', formula: '袖長 − 束帶寬 + 下垂量', value: `${fmt(SLc)} cm` },
      { label: '展開量', formula: `每條 ${SPREAD} cm × 2 條（半邊）`, value: `${SPREAD * 2} cm` },
      { label: '袖口全長 ／ 束帶長', formula: '前後半邊相加', value: `${fmt(cuffTotal)} ／ ${BAND_LEN} cm` },
      { label: '抓皺倍率', formula: '袖口長 ÷ 束帶長', value: `${fmt(ratio)} 倍` },
    ],
    base: baseShapes(c),
    steps,
  };
}

const lesson: LessonModule = { id: '5-19', paramKeys: ['B', 'BL', 'W', 'SL'], build };
export default lesson;
