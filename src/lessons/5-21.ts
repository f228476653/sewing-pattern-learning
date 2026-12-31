import type { LessonModule, PatternDraft } from '../types/pattern';
import { DASH_FINE, L, dim, dist, fmt, path, point, polygon, pt, segsToPath, smoothSegs, text, type Pt } from './kit';
import {
  CUFF_HALF,
  LIFT,
  baseShapes,
  curveLineHit,
  flapPolyT,
  label,
  makeCtx,
  makeCut,
  makeFlap,
  neckParts,
  numberSteps,
  pointAtArc,
  shiftD,
  shoulderFrame,
  solveFrontFlap,
  stag,
  curveLength,
  type SideInfo,
} from './_unit5c';

/**
 * 5-21 肩章袖：袖子一路延伸到領圍，在肩膀上形成一條肩章（肩帶）。
 * 做法和拉克蘭袖一樣：把袖子轉到肩點上，再沿著肩章的邊線把身片切開。
 */
const ALPHA = 24; // 後袖角度（參考值）
const STRAP = 4; // 肩章寬度（參考值 3～5 cm），肩線兩側各 STRAP/2

function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const c = makeCtx(params, { alphaMin: 10, alphaMax: 30, hw: 13 });
  const { g, SL, back: B, front: F, k } = c;
  const kk = (n: number) => n * k;
  const fb = makeFlap(B, SL, ALPHA, CUFF_HALF, B.U);
  const ff = solveFrontFlap(fb, F, SL, CUFF_HALF, F.U);

  const strapOf = (s: SideInfo) => {
    const { dir, inward } = shoulderFrame(s);
    const p0 = pt(s.SNP.x + (inward.x * STRAP) / 2, s.SNP.y + (inward.y * STRAP) / 2);
    const far = pt(p0.x + dir.x * 30, p0.y + dir.y * 30);
    const nHit = curveLineHit(s.neckOut, p0, dir);
    const aHit = curveLineHit(s.arm, p0, dir);
    const N = nHit ? nHit.pt : pointAtArc(s.neckOut, STRAP / 2);
    const sN = nHit ? nHit.s : STRAP / 2;
    const A = aHit ? aHit.pt : pointAtArc(s.arm, 3);
    return { p0, far, N, sN, A, dir, inward };
  };
  const sb = strapOf(B);
  const sf = strapOf(F);
  const mk = (s: SideInfo, flap: typeof fb, st: ReturnType<typeof strapOf>) => {
    const total = curveLength(s.neckOut);
    const np = neckParts(s, st.sN, total);
    return makeCut(s, flap, {
      A: st.A,
      cutPts: [st.N, st.A],
      cutCurve: false,
      sleeveHead: [{ pts: np.n2s, curve: true }],
      bodyHead: [{ pts: [s.waistCenter, s.neckEnd] }, { pts: np.e2n, curve: true }],
      topRadii: [0, 5],
    });
  };
  const cb = mk(B, fb, sb);
  const cf = mk(F, ff, sf);
  const lineT = (s: SideInfo, ...pts: Pt[]) => L(...pts.map((p) => s.T(p)));
  const strapPoly = (s: SideInfo, st: ReturnType<typeof strapOf>, f: typeof fb) =>
    polygon(s.T(st.N), s.T(s.SNP), s.T(f.O), s.T(st.A));
  const startDeg = 75;
  const names = {
    bb: B.T(pt(g.backWidth / 2 + 1, g.bustLineY + 9)),
    bf: F.T(pt(g.sideX + (g.bodyWidth - g.sideX) / 2 + 2, g.bustLineY + 14)),
    sb: B.T(fb.loc(SL * 0.5, 8)),
    sf: F.T(ff.loc(SL * 0.5, 8)),
  };
  const easeBack = g.shoulderDartWidth;

  const steps = numberSteps([
    {
      id: 'step-1-idea',
      title: '肩章袖是什麼樣子',
      formula: '肩章 = 袖子延伸到領圍的一條肩帶',
      action: `肩章袖的袖子一路延伸，越過肩膀接到領圍旁邊，在肩上形成一條「肩章」（寬 ${STRAP} cm 左右的肩帶）。肩線就藏在肩章的正中間。先把前後片原型擺好，前片的胸褶已經轉到脇邊。`,
      why: '肩章袖的肩膀沒有一般的袖襱接縫，而是用一條肩帶把袖子和領圍連起來。這個做法是從拉克蘭袖變化來的，差別只在於接縫線不是斜線，而是順著肩線的兩條平行線。',
      proTip: '肩章袖常用在風衣、大衣和工裝襯衫上，肩章還可以加釦子或布環。不加釦子時，肩章只是單純的剪接設計。',
      shapes: stag([
        label('s1-back', names.bb, '後片', 'indigo', 'middle', 'lg'),
        label('s1-front', names.bf, '前片', 'indigo', 'middle', 'lg'),
      ]),
    },
    {
      id: 'step-2-lift',
      title: '把肩點抬高 1 cm',
      formula: `肩線以 SNP 為中心往上轉，SP 抬高 ${LIFT} cm`,
      action: `和連袖、拉克蘭袖一樣，先把肩線以 SNP 為中心往上轉，讓肩點抬高 ${LIFT} cm，長度不變，得到 SP′。後肩線斜度約 ${fmt(B.shoulderDeg)}°，前肩線約 ${fmt(F.shoulderDeg)}°。`,
      why: '袖子連在肩膀上，手臂的重量會把肩點往下拉。事先抬高一點，肩線才會平順，肩章也不會往下塌。',
      proTip: `${LIFT} cm 是常用的參考值，可以依布料厚薄微調。`,
      shapes: stag([
        path('s2-b-line', lineT(B, B.SNP, B.SPl), 'structure', { accent: 'indigo', duration: 1 }),
        point('s2-b-sp', B.T(B.SPl), "SP′", { labelOffset: { dx: 0.8, dy: -1.8 }, anchor: 'start', accent: 'amber' }),
        path('s2-f-line', lineT(F, F.SNP, F.SPl), 'structure', { accent: 'indigo', duration: 1 }),
        point('s2-f-sp', F.T(F.SPl), "SP′", { labelOffset: { dx: -0.8, dy: -1.8 }, anchor: 'end', accent: 'amber' }),
      ], 0.5),
    },
    {
      id: 'step-3-strap',
      title: '畫肩章的兩條邊線',
      formula: `邊線 = 肩線往身片內側平移 ${STRAP / 2} cm（肩章寬 ${STRAP} cm 的一半）`,
      action: `肩章的中心是肩線，總寬 ${STRAP} cm。肩線上半邊的 ${STRAP / 2} cm 歸袖片，所以在後片，把肩線往身片裡面平移 ${STRAP / 2} cm，畫一條平行線，它和領圍的交點是 N，和袖襱的交點是 A。前片也這樣做。塗色的長條就是半邊肩章。`,
      why: `前後片各切下半條肩章（${STRAP / 2} cm），接起來剛好是完整的肩章寬度。邊線和肩線平行，肩章從領圍到肩點寬度才會一致，不會一頭寬一頭窄。`,
      proTip: `肩章寬度 ${STRAP} cm 是參考值，一般 3～5 cm。太窄看起來像線條、不明顯；太寬會讓肩膀顯得很平。領圍交點 N 離 SNP 約 ${fmt(sb.sN)} cm（後）、${fmt(sf.sN)} cm（前），不用另外量。`,
      shapes: stag([
        path('s3-b-fill', strapPoly(B, sb, fb), 'dart', { transient: true, accent: 'amber', fill: 'rgba(217, 119, 6, 0.2)', duration: 1 }),
        path('s3-b-edge', lineT(B, sb.N, sb.A), 'structure', { accent: 'indigo', duration: 1.2 }),
        point('s3-b-n', B.T(sb.N), 'N', { labelOffset: { dx: -0.6, dy: -0.9 }, anchor: 'end', accent: 'amber' }),
        point('s3-b-a', B.T(sb.A), 'A', { labelOffset: { dx: -0.8, dy: 0.5 }, anchor: 'end', accent: 'amber' }),
        path('s3-f-fill', strapPoly(F, sf, ff), 'dart', { transient: true, accent: 'amber', fill: 'rgba(217, 119, 6, 0.2)', duration: 1 }),
        path('s3-f-edge', lineT(F, sf.N, sf.A), 'structure', { accent: 'indigo', duration: 1.2 }),
        point('s3-f-n', F.T(sf.N), 'N', { labelOffset: { dx: 0.6, dy: -0.9 }, anchor: 'start', accent: 'amber' }),
        point('s3-f-a', F.T(sf.A), 'A', { labelOffset: { dx: 0.8, dy: 0.5 }, anchor: 'start', accent: 'amber' }),
      ], 0.7),
    },
    {
      id: 'step-4-back-sleeve',
      title: '後片：把袖子轉到肩點上',
      formula: `袖上緣 = 肩線延長；袖口半寬 ${CUFF_HALF} cm；袖長 ${fmt(SL)} cm`,
      action: `想像袖子垂在身邊，袖山點對準 SP′，再以 SP′ 為圓心把袖子往外轉到 ${ALPHA}°。從 SP′ 沿袖上緣量袖長 ${fmt(SL)} cm 到 C0，垂直往下量 ${CUFF_HALF} cm 到 C，再把 C 連到腋下點 U，袖下線長 ${fmt(fb.ulen)} cm。`,
      why: '肩章是袖子的一部分，所以袖子要先轉到肩點上，肩線才會變成袖上緣的延長。袖長從肩點量起，量法和一般袖子相同。',
      proTip: `${ALPHA}° 是參考值，比拉克蘭袖稍小一點也可以。袖子越平，肩章越像是水平的一條帶子；角度越大，肩線到袖子的轉折越明顯。`,
      shapes: [
        path('s4-flap', flapPolyT(fb), 'dart', {
          transient: true,
          accent: 'indigo',
          fill: 'rgba(79, 70, 229, 0.12)',
          duration: 2,
          motion: { kind: 'rotate', cx: B.T(fb.O).x, cy: B.T(fb.O).y, fromDeg: startDeg - ALPHA },
        }),
        path('s4-axis', lineT(B, fb.O, fb.C0), 'structure', { accent: 'indigo', delay: 2.2, duration: 0.8 }),
        path('s4-cuff', lineT(B, fb.C0, fb.C), 'structure', { accent: 'indigo', delay: 2.8, duration: 0.6 }),
        path('s4-under', lineT(B, fb.C, B.U), 'structure', { accent: 'indigo', delay: 3.3, duration: 1 }),
        point('s4-c0', B.T(fb.C0), 'C0', { labelOffset: { dx: 0.5, dy: -0.9 }, anchor: 'start', accent: 'amber', delay: 2.8 }),
        point('s4-c', B.T(fb.C), 'C', { labelOffset: { dx: 0.5, dy: 0.9 }, anchor: 'start', accent: 'amber', delay: 3.3 }),
        dim('s4-under-dim', B.T(fb.C), B.T(B.U), `${fmt(fb.ulen)}`, { orientation: 'aligned', offset: { dx: 0, dy: kk(1.8) }, accent: 'amber', delay: 4 }),
      ],
    },
    {
      id: 'step-5-front-sleeve',
      title: '前片：袖子轉到肩點上，求前袖角度',
      formula: '前袖下線長 = 後袖下線長',
      action: `前片一樣量袖長 ${fmt(SL)} cm、袖口半寬 ${CUFF_HALF} cm，C 連到腋下點 U。為了讓前袖下線和後袖下線一樣長（${fmt(ff.ulen)} cm），前袖角度要調成約 ${fmt(ff.alpha)}°，比後片小一些。`,
      why: '前後袖下線以後要縫在一起，一定要一樣長。前片的肩點離脇邊比較遠，腋下點又因為胸褶轉移而比較高，所以同一個角度畫出來會比後片短，要用角度去補。',
      proTip: '調法：先用同一個角度畫，量兩條袖下線，短的那邊把角度改小一點，再量一次，直到一樣長為止。',
      shapes: stag([
        path('s5-axis', lineT(F, ff.O, ff.C0), 'structure', { accent: 'indigo', duration: 1 }),
        path('s5-cuff', lineT(F, ff.C0, ff.C), 'structure', { accent: 'indigo', duration: 0.6 }),
        path('s5-under', lineT(F, ff.C, F.U), 'structure', { accent: 'indigo', duration: 1 }),
        point('s5-c0', F.T(ff.C0), 'C0', { labelOffset: { dx: -0.5, dy: -0.9 }, anchor: 'end', accent: 'amber' }),
        point('s5-c', F.T(ff.C), 'C', { labelOffset: { dx: -0.5, dy: 0.9 }, anchor: 'end', accent: 'amber' }),
        dim('s5-under-dim', F.T(ff.C), F.T(F.U), `${fmt(ff.ulen)}`, { orientation: 'aligned', offset: { dx: 0, dy: kk(1.8) }, accent: 'amber' }),
        text('s5-alpha', F.T(pt(ff.O.x - 16, ff.O.y + 8)), `前袖角度 ${fmt(ff.alpha)}°`, { anchor: 'middle', accent: 'amber', weight: 'semibold' }),
      ], 0.6),
    },
    {
      id: 'step-6-flip',
      title: '袖襱下段翻過來',
      formula: '袖片的袖襱 = 身片袖襱（A 到 U）翻面',
      action: `身片從 A 到腋下 U 這一段袖襱，要和袖子縫在一起。把這段弧線以 A、U 的連線為軸翻到另一邊，就是袖子的袖襱。後片長 ${fmt(cb.armLowLen)} cm，前片長 ${fmt(cf.armLowLen)} cm，袖片和身片是同一條線翻面，長度一樣，不需要吃勢。`,
      why: '肩章袖的袖子是連著肩章一起剪的，袖山不用另外畫。袖襱用身片的曲線翻面，就能保證兩邊長度相等、形狀剛好相反。',
      proTip: '一般袖子的袖山要比袖襱長一點，再縮縫（吃勢）。肩章袖這樣畫，袖襱就沒有吃勢，縫起來平平的，所以特別適合挺的布料。',
      shapes: stag([
        path('s6-b-mir', mirrorPath(B, cb.armLowMir), 'structure', { accent: 'indigo', duration: 1.2 }),
        dim('s6-b-dim', B.T(sb.A), B.T(B.U), `${fmt(cb.armLowLen)}`, { orientation: 'aligned', offset: { dx: kk(2.4), dy: 0 }, accent: 'amber' }),
        path('s6-f-mir', mirrorPath(F, cf.armLowMir), 'structure', { accent: 'indigo', duration: 1.2 }),
        dim('s6-f-dim', F.T(sf.A), F.T(F.U), `${fmt(cf.armLowLen)}`, { orientation: 'aligned', offset: { dx: -kk(2.4), dy: 0 }, accent: 'amber' }),
      ], 0.9),
    },
    {
      id: 'step-7-shoulder',
      title: '肩線與後肩的銜接',
      formula: `後肩線 = 前肩線 + ${fmt(easeBack)} cm（後肩吃勢）`,
      action: `前後袖片會在袖上緣接起來，肩線就在肩章中間。後肩線比前肩線長 ${fmt(g.backShoulderLength - g.frontShoulderLength)} cm（原型後肩褶的量），所以縫的時候後片這一邊要縮縫約 ${fmt(easeBack)} cm。肩點 SP′ 的轉角要修圓，前後都修成圓角（半徑約 5 cm），肩章才會順順地接到袖子。`,
      why: '後肩本來就比前肩長，因為肩胛骨會把布撐起來，這多出來的長度原本用肩褶收掉。肩章袖沒有肩褶，所以把這一小段長度縮進肩線裡，後肩才不會繃。',
      proTip: '修圓角時前後片要修得一樣圓，不然肩線縫起來會有高低差。縮縫（吃勢）的範圍放在靠近肩點的一半，不要全部集中在一點。',
      shapes: stag([
        dim('s7-b-sh', B.T(B.SNP), B.T(fb.O), `後肩 ${fmt(dist(B.SNP, fb.O))}`, { orientation: 'aligned', offset: { dx: 0, dy: -kk(2.2) }, accent: 'amber' }),
        dim('s7-f-sh', F.T(F.SNP), F.T(ff.O), `前肩 ${fmt(dist(F.SNP, ff.O))}`, { orientation: 'aligned', offset: { dx: 0, dy: -kk(2.2) }, accent: 'amber' }),
        text('s7-note', B.T(pt(0, -8.5)), `後肩 − 前肩 = ${fmt(dist(B.SNP, fb.O) - dist(F.SNP, ff.O))} cm（縮縫量）`, { anchor: 'start', size: 'sm', accent: 'slate' }),
        path('s7-b-ease', lineT(B, B.SNP, fb.O), 'construction', { accent: 'amber', dashArray: DASH_FINE }),
      ], 0.5),
    },
    {
      id: 'step-8-check',
      title: '檢查縫合長度',
      formula: '肩章邊線、袖襱下段、袖下線：兩邊一樣長',
      action: `要縫在一起的邊：肩章邊線 後 ${fmt(cb.cutLen)} cm、前 ${fmt(cf.cutLen)} cm；袖襱下段 後 ${fmt(cb.armLowLen)} cm、前 ${fmt(cf.armLowLen)} cm；袖下線前後都是 ${fmt(fb.ulen)} cm。身片和袖片是同一條線的兩邊，所以長度完全一樣。`,
      why: '肩章邊線是直線，兩邊一樣長很容易做到；袖襱靠翻面保證相等。唯一要特別處理的就是後肩那一小段縮縫。其他地方不能有長度差。',
      proTip: '縫肩章邊線時，在 N 點和 A 點都要打剪口當合印，縫的時候兩端對齊就不會歪。',
      shapes: stag([
        dim('s8-b-cut', B.T(sb.N), B.T(sb.A), `${fmt(cb.cutLen)}`, { orientation: 'aligned', offset: { dx: kk(1.8), dy: -kk(1.2) }, accent: 'amber' }),
        dim('s8-b-arm', B.T(sb.A), B.T(B.U), `${fmt(cb.armLowLen)}`, { orientation: 'aligned', offset: { dx: kk(2.4), dy: 0 }, accent: 'amber' }),
        dim('s8-f-cut', F.T(sf.N), F.T(sf.A), `${fmt(cf.cutLen)}`, { orientation: 'aligned', offset: { dx: -kk(1.8), dy: -kk(1.2) }, accent: 'amber' }),
        dim('s8-f-arm', F.T(sf.A), F.T(F.U), `${fmt(cf.armLowLen)}`, { orientation: 'aligned', offset: { dx: -kk(2.4), dy: 0 }, accent: 'amber' }),
      ], 0.4),
    },
    {
      id: 'step-9-finish',
      title: '完成：肩章袖的四片',
      formula: '後身片、前身片、後袖片（含半條肩章）、前袖片（含半條肩章）',
      action: '把四片外框描一次：身片的袖襱改成「肩章邊線＋袖襱下段」；袖片包含半條肩章、袖上緣、袖口、袖下線、翻過來的袖襱和肩章邊線。前後袖片沿袖上緣縫起來，肩章就在肩膀中間。',
      why: '身片和袖片都是沿著同一條肩章邊線切出來的，所以縫合長度一定相等。外框畫完再檢查一次轉角，N 點和腋下 U 都要順。',
      proTip: '標好布紋線（袖片放在袖中心線上）和合印（N、A 和腋下 U）。肩章如果要加釦子，釦位通常離肩點約 2～3 cm、靠近領圍那一端。',
      shapes: [
        path('s9-body-b', shiftD(cb.bodyD, B.dx, B.dy), 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.4 }),
        path('s9-sleeve-b', shiftD(cb.sleeveD, B.dx, B.dy), 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.4, delay: 1 }),
        path('s9-body-f', shiftD(cf.bodyD, F.dx, F.dy), 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.4, delay: 2 }),
        path('s9-sleeve-f', shiftD(cf.sleeveD, F.dx, F.dy), 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.4, delay: 3 }),
        text('s9-n1', names.bb, '後身片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 3.8 }),
        text('s9-n2', names.sb, '後袖片（含半條肩章）', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 4.2 }),
        text('s9-n3', names.bf, '前身片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 4.6 }),
        text('s9-n4', names.sf, '前袖片（含半條肩章）', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 5 }),
      ],
    },
  ]);

  return {
    viewBox: c.viewBox,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '肩章寬度', formula: '參考值 3～5 cm', value: `${STRAP} cm` },
      { label: '後袖角度 ／ 前袖角度', formula: '後：設計值；前：讓袖下線等長', value: `${fmt(ALPHA, 0)}° ／ ${fmt(ff.alpha)}°` },
      { label: '領圍切點 N 離 SNP（後／前）', formula: '肩章邊線與領圍的交點', value: `${fmt(sb.sN)} ／ ${fmt(sf.sN)} cm` },
      { label: '袖襱下段長（後／前）', formula: 'A 到 U，袖片與身片相同', value: `${fmt(cb.armLowLen)} ／ ${fmt(cf.armLowLen)} cm` },
    ],
    base: baseShapes(c),
    steps,
  };
}

function mirrorPath(s: SideInfo, pts: Pt[]): string {
  return segsToPath(s.Ts(smoothSegs(pts)));
}

const lesson: LessonModule = { id: '5-21', paramKeys: ['B', 'BL', 'W', 'SL'], build };
export default lesson;
