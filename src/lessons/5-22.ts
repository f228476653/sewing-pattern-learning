import type { LessonModule, PatternDraft } from '../types/pattern';
import { DASH, L, arc, dim, fmt, path, point, pt, segsToPath, smoothSegs, text, type Pt } from './kit';
import {
  CUFF_HALF,
  LIFT,
  baseShapes,
  curveLength,
  curveLineHit,
  flapPolyT,
  label,
  makeCtx,
  makeCut,
  makeFlap,
  numberSteps,
  screenAngle,
  shiftD,
  solveFrontFlap,
  stag,
  subCurvePts,
  type SideInfo,
} from './_unit5c';

/**
 * 5-22 肩襠袖（育克袖）：袖子和肩膀上方的育克剪成一片，育克線橫過前後片。
 * 做法和拉克蘭袖一樣：袖子轉到肩點上，再沿著育克線切開。
 */
const ALPHA = 24; // 後袖角度（參考值）
const YOKE_DEPTH = 7; // 育克線在肩點下方的深度（參考值 6～8 cm）

function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const c = makeCtx(params, { alphaMin: 10, alphaMax: 30, hw: 13 });
  const { g, SL, back: B, front: F, k } = c;
  const kk = (n: number) => n * k;
  const fb = makeFlap(B, SL, ALPHA, CUFF_HALF, B.U);
  const ff = solveFrontFlap(fb, F, SL, CUFF_HALF, F.U);

  // 育克線：前後片在同一個高度（身體上同一條水平線）
  const yokeY = (g.backSP.y + g.frontSP.y) / 2 + YOKE_DEPTH;
  const yokeOf = (s: SideInfo) => {
    const start = pt(s.waistCenter.x, yokeY); // 中心線上的點 Y
    const hit = curveLineHit(s.arm, start, pt(-s.sgn, 0));
    const A = hit ? hit.pt : pt(s.U.x, yokeY);
    return { Y: start, A };
  };
  const yb = yokeOf(B);
  const yf = yokeOf(F);
  const mk = (s: SideInfo, flap: typeof fb, y: ReturnType<typeof yokeOf>) => {
    const total = curveLength(s.neckOut);
    return makeCut(s, flap, {
      A: y.A,
      cutPts: [y.Y, y.A],
      cutCurve: false,
      sleeveHead: [{ pts: [y.Y, s.neckEnd] }, { pts: subCurvePts(s.neckOut, total, 0, 10), curve: true }],
      bodyHead: [{ pts: [s.waistCenter, y.Y] }],
      topRadii: [0, 5],
    });
  };
  const cb = mk(B, fb, yb);
  const cf = mk(F, ff, yf);

  const lineT = (s: SideInfo, ...pts: Pt[]) => L(...pts.map((p) => s.T(p)));
  const mirT = (s: SideInfo, pts: Pt[]) => segsToPath(s.Ts(smoothSegs(pts)));
  const startDeg = 75;
  const turnB = ALPHA - B.shoulderDeg;
  const turnF = ff.alpha - F.shoulderDeg;
  const names = {
    bb: B.T(pt(g.backWidth / 2 + 1, g.bustLineY + 9)),
    bf: F.T(pt(g.sideX + (g.bodyWidth - g.sideX) / 2 + 2, g.bustLineY + 14)),
    sb: B.T(fb.loc(SL * 0.5, 8)),
    sf: F.T(ff.loc(SL * 0.5, 8)),
  };

  const steps = numberSteps([
    {
      id: 'step-1-idea',
      title: '肩襠袖（育克袖）是什麼樣子',
      formula: '育克 = 肩膀上方橫向剪接的那一塊布',
      action: '育克袖是把肩膀上方的一塊布（育克）和袖子連在一起剪成一片，育克下面再接身片。接縫是一條橫過前後胸背的水平線，不是拉克蘭的斜線。先把前後片原型擺好，前片的胸褶已經轉到脇邊。',
      why: '袖子連著肩膀上的育克，手臂往上抬的時候，布是從肩膀整塊被帶起來，不會卡在袖襱。而且育克線是橫的，很適合在線上加褶子、抓皺或是做裝飾。',
      proTip: '日本的書上叫「ヨークスリーブ」，意思就是袖子和育克相連。肩襠袖和拉克蘭袖的結構很像，差別只在分割線的走向。',
      shapes: stag([
        label('s1-back', names.bb, '後片', 'indigo', 'middle', 'lg'),
        label('s1-front', names.bf, '前片', 'indigo', 'middle', 'lg'),
      ]),
    },
    {
      id: 'step-2-lift',
      title: '把肩點抬高 1 cm',
      formula: `肩線以 SNP 為中心往上轉，SP 抬高 ${LIFT} cm`,
      action: `先把肩線以 SNP 為中心往上轉，讓肩點抬高 ${LIFT} cm，長度不變，得到 SP′。後肩線斜度約 ${fmt(B.shoulderDeg)}°，前肩線約 ${fmt(F.shoulderDeg)}°。`,
      why: '袖子連在肩膀上，手臂的重量會把肩點往下拉。事先抬高一點，肩線才不會下垂。',
      proTip: `${LIFT} cm 是常用的參考值，和連袖、拉克蘭袖相同。`,
      shapes: stag([
        path('s2-b-line', lineT(B, B.SNP, B.SPl), 'structure', { accent: 'indigo', duration: 1 }),
        point('s2-b-sp', B.T(B.SPl), "SP′", { labelOffset: { dx: 0.8, dy: -1.8 }, anchor: 'start', accent: 'amber' }),
        path('s2-f-line', lineT(F, F.SNP, F.SPl), 'structure', { accent: 'indigo', duration: 1 }),
        point('s2-f-sp', F.T(F.SPl), "SP′", { labelOffset: { dx: -0.8, dy: -1.8 }, anchor: 'end', accent: 'amber' }),
      ], 0.5),
    },
    {
      id: 'step-3-yoke',
      title: '畫育克線',
      formula: `育克線 = 水平線，在前後肩點平均高度下 ${YOKE_DEPTH} cm`,
      action: `先算前後肩點的平均高度，往下量 ${YOKE_DEPTH} cm，畫一條水平線，這就是育克線，離 A 點（後頸點）約 ${fmt(yb.Y.y)} cm。後片從後中心 Y 點畫到袖襱，交點 A；前片從前中心 Y 點畫到袖襱，交點 A。前後用同一個高度。`,
      why: '前後片的育克線要在身體上同一個高度，從側面看才會連成一條水平線。如果前高後低，衣服穿起來會往一邊歪。所以前後片用同一個 y 座標。',
      proTip: `育克深 ${YOKE_DEPTH} cm 是參考值，一般 6～8 cm：太淺像是領子延伸，太深會碰到胸圍線，衣服就失去育克的味道。`,
      shapes: stag([
        path('s3-b', lineT(B, yb.Y, yb.A), 'structure', { accent: 'indigo', duration: 1.2 }),
        point('s3-b-y', B.T(yb.Y), 'Y', { labelOffset: { dx: 0.8, dy: -0.8 }, anchor: 'start', accent: 'amber' }),
        point('s3-b-a', B.T(yb.A), 'A', { labelOffset: { dx: -0.8, dy: 0.5 }, anchor: 'end', accent: 'amber' }),
        dim('s3-b-dim', B.T(pt(-2.4, 0)), B.T(pt(-2.4, yokeY)), `${fmt(yb.Y.y)}`, { orientation: 'vertical', offset: { dx: -kk(1.2), dy: 0 }, accent: 'amber' }),
        path('s3-f', lineT(F, yf.Y, yf.A), 'structure', { accent: 'indigo', duration: 1.2 }),
        point('s3-f-y', F.T(yf.Y), 'Y', { labelOffset: { dx: -0.8, dy: -0.8 }, anchor: 'end', accent: 'amber' }),
        point('s3-f-a', F.T(yf.A), 'A', { labelOffset: { dx: 0.8, dy: 0.5 }, anchor: 'start', accent: 'amber' }),
        dim('s3-f-dim', F.T(pt(g.bodyWidth + 2.4, g.frontTopY)), F.T(pt(g.bodyWidth + 2.4, yokeY)), `${fmt(yokeY - g.frontTopY)}`, { orientation: 'vertical', offset: { dx: kk(1.2), dy: 0 }, accent: 'amber' }),
      ], 0.7),
    },
    {
      id: 'step-4-back-sleeve',
      title: '後片：袖頂往外延伸',
      formula: `袖上緣 = 肩線的延長；轉折角 = α − 肩線斜度`,
      action: `從 SP′ 把肩線往外延伸成袖上緣，延伸的角度（和水平線的夾角）取 ${ALPHA}°。肩線斜 ${fmt(B.shoulderDeg)}°，所以在肩點上轉折 ${fmt(turnB)}°，這個轉角之後要修圓。袖上緣長 ${fmt(SL)} cm 到 C0，垂直往下 ${CUFF_HALF} cm 到 C，再連到腋下點 U，袖下線長 ${fmt(fb.ulen)} cm。`,
      why: '肩襠袖的袖子等於是把育克往外延長。延伸的角度決定袖子下垂的樣子：角度比肩線斜度大太多，肩點會有一個明顯的折角；差不多，就是一條順順的線。',
      proTip: `轉折角最好在 10～12° 以內，修圓之後看不太出來。${ALPHA}° 是參考值。想要袖子更貼身就加大角度，轉折角變大，要記得把肩點修得更圓。`,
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
        path('s4-arc', arc(B.T(fb.O), 14, screenAngle(B.SNP, fb.O), ALPHA), 'dimension', { accent: 'amber', isSymbol: true, delay: 3.8 }),
        text('s4-turn', B.T(pt(fb.O.x + 15, fb.O.y + 3.5)), `轉折 ${fmt(turnB)}°`, { anchor: 'start', accent: 'amber', weight: 'semibold', delay: 4 }),
        point('s4-c0', B.T(fb.C0), 'C0', { labelOffset: { dx: 0.5, dy: -0.9 }, anchor: 'start', accent: 'amber', delay: 2.8 }),
        point('s4-c', B.T(fb.C), 'C', { labelOffset: { dx: 0.5, dy: 0.9 }, anchor: 'start', accent: 'amber', delay: 3.3 }),
      ],
    },
    {
      id: 'step-5-front-sleeve',
      title: '前片：袖頂延伸，求前袖角度',
      formula: '前袖下線長 = 後袖下線長',
      action: `前片一樣量袖長 ${fmt(SL)} cm、袖口半寬 ${CUFF_HALF} cm，C 連到腋下點 U。為了讓前袖下線和後袖下線一樣長（${fmt(ff.ulen)} cm），前袖角度調成約 ${fmt(ff.alpha)}°。前肩線斜 ${fmt(F.shoulderDeg)}°，轉折角只有 ${fmt(turnF)}°，幾乎是直接延伸。`,
      why: '前後袖下線要縫在一起，必須一樣長。前片的肩點離脇邊比較遠、腋下點又比較高，所以前袖角度要比後袖小一點才會等長。',
      proTip: '前片轉折角比後片小是正常的，因為前肩斜度本來就比較大（22°）。如果前片轉折角變成負的（袖子比肩線更平），要檢查前袖下線有沒有量對。',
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
      action: `育克線以下的袖襱（A 到腋下 U）要和袖子縫在一起。把這段弧線以 A、U 的連線為軸翻到另一邊，就是袖子的袖襱。後片長 ${fmt(cb.armLowLen)} cm，前片長 ${fmt(cf.armLowLen)} cm，兩邊是同一條線翻面，一樣長。`,
      why: '育克袖的袖子沒有一般的袖山，所以不用算吃勢，直接用身片的袖襱曲線翻面，長度就一定相等。',
      proTip: '育克線和袖襱交會的 A 點要打剪口，縫合時前後片的 A 點對準，育克線才不會歪掉。',
      shapes: stag([
        path('s6-b', mirT(B, cb.armLowMir), 'structure', { accent: 'indigo', duration: 1.2 }),
        dim('s6-b-dim', B.T(yb.A), B.T(B.U), `${fmt(cb.armLowLen)}`, { orientation: 'aligned', offset: { dx: kk(2.4), dy: 0 }, accent: 'amber' }),
        path('s6-f', mirT(F, cf.armLowMir), 'structure', { accent: 'indigo', duration: 1.2 }),
        dim('s6-f-dim', F.T(yf.A), F.T(F.U), `${fmt(cf.armLowLen)}`, { orientation: 'aligned', offset: { dx: -kk(2.4), dy: 0 }, accent: 'amber' }),
      ], 0.9),
    },
    {
      id: 'step-7-balance',
      title: '檢查前後育克線是否均衡',
      formula: '前後育克線同高；長度差 = 前後身寬差',
      action: `前後育克線在同一個高度（離 SP′ 約 ${YOKE_DEPTH} cm）。育克線的長度：後片 ${fmt(cb.cutLen)} cm，前片 ${fmt(cf.cutLen)} cm。因為前後片寬度不一樣，所以這兩條線本來就不會一樣長，要縫的是「育克片」和「同一片身片」的同一條線，各自對各自。`,
      why: '育克線切開以後，育克片和身片是各自成對縫合的：後育克縫後身片、前育克縫前身片。每一對都是同一條線，所以長度必然相等，不用互相比較。要比較的是前後育克線的高度，不能差太多。',
      proTip: '前育克線如果想做成 V 形或弧形，只要保持兩端（Y 點和 A 點）不變，中間怎麼畫都可以，但前後的 A 點高度要維持一致。',
      shapes: stag([
        dim('s7-b-cut', B.T(yb.Y), B.T(yb.A), `${fmt(cb.cutLen)}`, { orientation: 'aligned', offset: { dx: 0, dy: kk(1.8) }, accent: 'amber' }),
        dim('s7-f-cut', F.T(yf.Y), F.T(yf.A), `${fmt(cf.cutLen)}`, { orientation: 'aligned', offset: { dx: 0, dy: kk(1.8) }, accent: 'amber' }),
        path('s7-level-b', lineT(B, pt(-3, yokeY), pt(g.sideX + 3, yokeY)), 'construction', { accent: 'amber', dashArray: DASH }),
        path('s7-level-f', lineT(F, pt(g.sideX - 3, yokeY), pt(g.bodyWidth + 3, yokeY)), 'construction', { accent: 'amber', dashArray: DASH }),
      ], 0.5),
    },
    {
      id: 'step-8-check',
      title: '檢查縫合長度',
      formula: '育克線、袖襱下段、袖下線：兩邊一樣長',
      action: `要縫在一起的邊：育克線 後 ${fmt(cb.cutLen)} cm、前 ${fmt(cf.cutLen)} cm；袖襱下段 後 ${fmt(cb.armLowLen)} cm、前 ${fmt(cf.armLowLen)} cm；袖下線前後都是 ${fmt(fb.ulen)} cm。後肩線比前肩線長 ${fmt(g.backShoulderLength - g.frontShoulderLength)} cm，這是後肩的吃勢，縫袖上緣時後片縮縫。`,
      why: '身片和育克袖片是同一條線的兩邊，長度一樣。唯一要特別處理的是後肩：它比前肩長，多出來的量要縮縫，否則後肩會因為背部的弧度而繃緊。',
      proTip: '想讓育克更立體（肩膀有一點隆起），可以在育克線上加一點縮縫或褶份，把身片縮到育克的長度。這是設計變化，加的量一般只有 1～2 cm。',
      shapes: stag([
        dim('s8-b-arm', B.T(yb.A), B.T(B.U), `${fmt(cb.armLowLen)}`, { orientation: 'aligned', offset: { dx: kk(2.4), dy: 0 }, accent: 'amber' }),
        dim('s8-b-under', B.T(fb.C), B.T(B.U), `${fmt(fb.ulen)}`, { orientation: 'aligned', offset: { dx: 0, dy: kk(1.8) }, accent: 'amber' }),
        dim('s8-f-arm', F.T(yf.A), F.T(F.U), `${fmt(cf.armLowLen)}`, { orientation: 'aligned', offset: { dx: -kk(2.4), dy: 0 }, accent: 'amber' }),
        dim('s8-f-under', F.T(ff.C), F.T(F.U), `${fmt(ff.ulen)}`, { orientation: 'aligned', offset: { dx: 0, dy: kk(1.8) }, accent: 'amber' }),
      ], 0.4),
    },
    {
      id: 'step-9-finish',
      title: '完成：肩襠袖的四片',
      formula: '後身片、前身片、後育克袖片、前育克袖片',
      action: '把四片外框描一次：身片的上緣是育克線；育克袖片從中心線的領圍一直畫到肩膀、袖上緣、袖口、袖下線，再沿翻過來的袖襱回到 A，沿育克線回到中心線。肩點 SP′ 的轉角修成圓角。前後育克袖片沿袖上緣縫起來。',
      why: '育克袖片已經包含整個肩膀，所以肩線不用另外縫，而是變成袖上緣那條接縫。圓角讓肩膀看起來順，不會有突起的尖角。',
      proTip: '布紋線：育克袖片放在袖中心線的方向；身片放在中心線（直布紋）。育克線是橫的，如果用格子或條紋布，要特別注意前後對齊。',
      shapes: [
        path('s9-body-b', shiftD(cb.bodyD, B.dx, B.dy), 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.4 }),
        path('s9-sleeve-b', shiftD(cb.sleeveD, B.dx, B.dy), 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.4, delay: 1 }),
        path('s9-body-f', shiftD(cf.bodyD, F.dx, F.dy), 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.4, delay: 2 }),
        path('s9-sleeve-f', shiftD(cf.sleeveD, F.dx, F.dy), 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.4, delay: 3 }),
        text('s9-n1', names.bb, '後身片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 3.8 }),
        text('s9-n2', names.sb, '後育克袖片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 4.2 }),
        text('s9-n3', names.bf, '前身片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 4.6 }),
        text('s9-n4', names.sf, '前育克袖片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 5 }),
      ],
    },
  ]);

  return {
    viewBox: c.viewBox,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '育克深（肩點下）', formula: '參考值 6～8 cm', value: `${YOKE_DEPTH} cm` },
      { label: '後袖角度 ／ 前袖角度', formula: '後：設計值；前：讓袖下線等長', value: `${fmt(ALPHA, 0)}° ／ ${fmt(ff.alpha)}°` },
      { label: '肩點轉折角（後／前）', formula: 'α − 肩線斜度', value: `${fmt(turnB)}° ／ ${fmt(turnF)}°` },
      { label: '育克線長（後／前）', formula: 'Y 到 A', value: `${fmt(cb.cutLen)} ／ ${fmt(cf.cutLen)} cm` },
    ],
    base: baseShapes(c),
    steps,
  };
}

const lesson: LessonModule = { id: '5-22', paramKeys: ['B', 'BL', 'W', 'SL'], build };
export default lesson;
