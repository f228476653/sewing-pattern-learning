import type { LessonModule, PatternDraft } from '../types/pattern';
import { DASH, DASH_FINE, L, dim, dist, fmt, path, point, polygon, pt, segsLength, segsToPath, smoothSegs, text, type Pt } from './kit';
import {
  CUFF_HALF,
  LIFT,
  baseShapes,
  bowedCut,
  curveLength,
  flapPolyT,
  label,
  makeCtx,
  makeCut,
  makeFlap,
  neckParts,
  neckPoint,
  numberSteps,
  pointAtArc,
  shiftD,
  solveFrontFlap,
  stag,
  type SideInfo,
} from './_unit5c';

/**
 * 5-20 拉克蘭袖：用斜線把身片和袖子分開，袖子帶著肩膀一起剪。
 * 袖子的做法：把袖子轉到肩點上（和 5-17 一樣），再沿著拉克蘭線切開。
 */
const ALPHA = 24; // 後袖角度（參考值 20～30°）
const NECK_FRAC = 1 / 3; // 拉克蘭線在領圍上的位置：離 SNP 1/3 領圍長
const BOW = 0.8; // 拉克蘭線往身體內側微彎的量

function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const c = makeCtx(params, { alphaMin: 10, alphaMax: 30, hw: 13 });
  const { g, SL, back: B, front: F, k } = c;
  const kk = (n: number) => n * k;
  const fb = makeFlap(B, SL, ALPHA, CUFF_HALF, B.U);
  const ff = solveFrontFlap(fb, F, SL, CUFF_HALF, F.U);

  // 拉克蘭線的兩端
  const notchLen = segsLength(g.frontArmholeLower); // 身片前袖襱下段長，前後共用
  const nb = neckPoint(B, NECK_FRAC);
  const nf = neckPoint(F, NECK_FRAC);
  const armB = curveLength(B.arm);
  const Ab = pointAtArc(B.arm, armB - notchLen);
  const Af = pointAtArc(F.arm, segsLength(g.frontArmholeUpper));
  const mk = (s: SideInfo, flap: typeof fb, N: { pt: Pt; sN: number; total: number }, A: Pt) => {
    const np = neckParts(s, N.sN, N.total);
    return makeCut(s, flap, {
      A,
      cutPts: bowedCut(s, N.pt, A, BOW),
      cutCurve: true,
      sleeveHead: [{ pts: np.n2s, curve: true }],
      bodyHead: [{ pts: [s.waistCenter, s.neckEnd] }, { pts: np.e2n, curve: true }],
    });
  };
  const cb = mk(B, fb, nb, Ab);
  const cf = mk(F, ff, nf, Af);

  const crvT = (s: SideInfo, pts: Pt[]) => segsToPath(s.Ts(smoothSegs(pts)));
  const lineT = (s: SideInfo, ...pts: Pt[]) => L(...pts.map((p) => s.T(p)));

  // 一片式袖：把前片翻過來靠到後片的袖中心線上，看肩線會張開多少
  const fl = ff.toLoc(F.SNP);
  const SNPm = fb.loc(fl.u, -fl.v); // 前肩頸點翻到後片座標
  const wedgeW = dist(B.SNP, SNPm);
  const wedgeDeg = ALPHA - B.shoulderDeg + (ff.alpha - F.shoulderDeg);
  const legB = dist(fb.O, B.SNP);
  const legF = dist(ff.O, F.SNP);

  const startDeg = 75;
  const sNeckLen = nb.total;
  const bodyNames = {
    b: B.T(pt(g.backWidth / 2 + 1, g.bustLineY + 9)),
    f: F.T(pt(g.sideX + (g.bodyWidth - g.sideX) / 2 + 2, g.bustLineY + 14)),
  };
  const sleeveNameB = B.T(fb.loc(SL * 0.5, 8));
  const sleeveNameF = F.T(ff.loc(SL * 0.5, 8));

  const steps = numberSteps([
    {
      id: 'step-1-idea',
      title: '拉克蘭袖是什麼樣子',
      formula: '拉克蘭線：從領圍斜切到袖襱底',
      action: '拉克蘭袖沒有一般的袖襱接縫。它用一條斜線，從領圍旁邊一路切到腋下，把肩膀整塊分給袖子。所以袖子是連著肩膀一起剪的。先把前後片原型擺好，前片的胸褶已經轉到脇邊。',
      why: '拉克蘭袖的接縫從脖子斜到腋下，手臂往前後、往上抬的時候，布不會被肩膀的接縫卡住，所以運動服和大衣很常用。而且這條斜線本身就是設計，可以畫得很直，也可以畫得很彎。',
      proTip: '拉克蘭袖有兩種：一片式（袖子前後連在一起，肩上有一個肩褶）和兩片式（袖子在袖中心線分成前後兩片）。這一課兩種都會講到。',
      shapes: stag([
        label('s1-back', bodyNames.b, '後片', 'indigo', 'middle', 'lg'),
        label('s1-front', bodyNames.f, '前片', 'indigo', 'middle', 'lg'),
        path('s1-dart', polygon(F.T(c.PRot), F.T(c.tip), F.T(c.P)), 'dart', {
          accent: 'amber',
          fill: 'rgba(217, 119, 6, 0.18)',
          duration: 1,
        }),
        label('s1-dart-label', F.T(pt(g.sideX - 1, c.P.y + 4)), '脇褶（胸褶轉來的）', 'amber', 'end'),
      ]),
    },
    {
      id: 'step-2-lift',
      title: '把肩點抬高 1 cm',
      formula: `肩線以 SNP 為中心往上轉，SP 抬高 ${LIFT} cm`,
      action: `和連袖一樣，先以 SNP 為中心把肩線往上轉，讓肩點抬高 ${LIFT} cm，肩線長度不變。抬高後的肩點叫 SP′。後肩線斜度變成約 ${fmt(B.shoulderDeg)}°，前肩線約 ${fmt(F.shoulderDeg)}°。`,
      why: '拉克蘭袖的肩頭沒有接縫撐著，手臂的重量會直接把肩點往下拉。先抬高一點，穿起來肩線才不會垂下來，也比較不會在肩頭拉出斜皺。',
      proTip: `抬高 ${LIFT} cm 是常用的參考值。薄軟的布可以不抬或少抬，厚重的布多抬一點。`,
      shapes: stag([
        path('s2-b-line', lineT(B, B.SNP, B.SPl), 'structure', { accent: 'indigo', duration: 1 }),
        point('s2-b-sp', B.T(B.SPl), "SP′", { labelOffset: { dx: 0.8, dy: -1.8 }, anchor: 'start', accent: 'amber' }),
        dim('s2-b-dim', B.T(pt(B.SPl.x, B.SP.y)), B.T(B.SPl), `${LIFT}`, { orientation: 'vertical', offset: { dx: kk(1.4), dy: 0 }, accent: 'amber' }),
        path('s2-f-line', lineT(F, F.SNP, F.SPl), 'structure', { accent: 'indigo', duration: 1 }),
        point('s2-f-sp', F.T(F.SPl), "SP′", { labelOffset: { dx: -0.8, dy: -1.8 }, anchor: 'end', accent: 'amber' }),
        dim('s2-f-dim', F.T(pt(F.SPl.x, F.SP.y)), F.T(F.SPl), `${LIFT}`, { orientation: 'vertical', offset: { dx: -kk(1.4), dy: 0 }, accent: 'amber' }),
      ], 0.5),
    },
    {
      id: 'step-3-angle',
      title: '決定袖子的角度',
      formula: '袖中心線 = SP′ 往外下方，與水平線夾 α',
      action: `從 SP′ 畫一條水平線，再往外下方畫袖中心線，角度 α 取 ${ALPHA}°（後片）。袖中心線和肩線之間的夾角，就是袖子轉到肩上之後會多出來的角度：後片肩線斜 ${fmt(B.shoulderDeg)}°，所以相差 ${fmt(ALPHA - B.shoulderDeg)}°。`,
      why: '拉克蘭袖的袖子是從肩膀斜著往下的。角度越大，袖子越貼身體、腋下越乾淨，但肩上要收掉的量也越多；角度小，袖子比較平、手臂好抬，肩上就比較平整。',
      proTip: '常用的參考角度是 20～30°。選定後前後片可以不一樣：後面會用「前後袖下線等長」來算出前片的角度。',
      shapes: stag([
        path('s3-h', lineT(B, B.SPl, pt(B.SPl.x + SL * 0.62, B.SPl.y)), 'construction', { dashArray: DASH_FINE }),
        path('s3-axis', lineT(B, fb.O, fb.loc(SL * 0.6, 0)), 'structure', { accent: 'indigo', duration: 1 }),
        text('s3-alpha', B.T(pt(fb.loc(SL * 0.6, 0).x + 1.2, fb.loc(SL * 0.6, 0).y + 0.8)), `α = ${ALPHA}°`, {
          anchor: 'start',
          accent: 'amber',
          weight: 'semibold',
        }),
      ], 0.5),
    },
    {
      id: 'step-4-ends',
      title: '找出拉克蘭線的兩端',
      formula: '領圍端 N：離 SNP 1/3 領圍長；袖襱端 A：離腋下一個前袖襱下段長',
      action: `在領圍上，從 SNP 往中心線量領圍長的 1/3 做記號 N（後片約 ${fmt(nb.sN)} cm，前片約 ${fmt(nf.sN)} cm）。在袖襱上，從腋下點沿著袖襱往上量 ${fmt(notchLen)} cm（就是前片袖襱下段的長度）做記號 A。前後片都這樣做，A 就會在合印的位置。`,
      why: '拉克蘭線的起點靠近肩頸點，袖子才會把整個肩膀包起來；終點停在袖襱下段的曲線上，斜線才能順順地接到腋下。前後 A 點離腋下一樣遠，兩片縫起來合印才會對得上。',
      proTip: '領圍端 N 離 SNP 越近，領口越好看但袖子肩上的布越少；離得越遠，領口邊緣會越接近脖子。1/3 是常用的位置，不同書的取法略有不同，可依款式調整。',
      shapes: stag([
        point('s4-bn', B.T(nb.pt), 'N', { labelOffset: { dx: -0.6, dy: -0.9 }, anchor: 'end', accent: 'amber' }),
        point('s4-ba', B.T(Ab), 'A', { labelOffset: { dx: -0.8, dy: 0.5 }, anchor: 'end', accent: 'amber' }),
        point('s4-fn', F.T(nf.pt), 'N', { labelOffset: { dx: 0.6, dy: -0.9 }, anchor: 'start', accent: 'amber' }),
        point('s4-fa', F.T(Af), 'A', { labelOffset: { dx: 0.8, dy: 0.5 }, anchor: 'start', accent: 'amber' }),
        text('s4-note', B.T(pt(1, -8)), `領圍長 ${fmt(sNeckLen)} cm，N 離 SNP ${fmt(nb.sN)} cm`, { anchor: 'start', size: 'sm', accent: 'slate' }),
      ], 0.5),
    },
    {
      id: 'step-5-line',
      title: '畫拉克蘭線',
      formula: 'N → 往身體內微彎 0.8 cm → A',
      action: `把 N 和 A 用一條順順的弧線連起來：先連直線，在中點往身體裡面推 ${BOW} cm，再畫圓順。拉克蘭線的長度：後片 ${fmt(cb.cutLen)} cm，前片 ${fmt(cf.cutLen)} cm。弧線到 A 的地方要順順地接上原本的袖襱，不能有折角。`,
      why: '拉克蘭線是袖子和身片相接的縫，往身體內側微微彎進去，穿起來肩膀的線條才會圓。如果畫成硬直線，肩膀會顯得平平的、有點像衣架。',
      proTip: `彎的量 ${BOW} cm 是參考值。想要肩膀看起來比較寬，就彎少一點；想要比較圓潤，就彎多一點。`,
      shapes: stag([
        path('s5-b', crvT(B, bowedCut(B, nb.pt, Ab, BOW)), 'structure', { accent: 'indigo', duration: 1.2 }),
        dim('s5-b-dim', B.T(nb.pt), B.T(Ab), `${fmt(cb.cutLen)}`, { orientation: 'aligned', offset: { dx: kk(1.8), dy: -kk(1.2) }, accent: 'amber' }),
        path('s5-f', crvT(F, bowedCut(F, nf.pt, Af, BOW)), 'structure', { accent: 'indigo', duration: 1.2 }),
        dim('s5-f-dim', F.T(nf.pt), F.T(Af), `${fmt(cf.cutLen)}`, { orientation: 'aligned', offset: { dx: -kk(1.8), dy: -kk(1.2) }, accent: 'amber' }),
      ], 0.8),
    },
    {
      id: 'step-6-back-sleeve',
      title: '後片：把袖子轉到肩點上',
      formula: `袖上緣 = 肩線延長；袖口半寬 ${CUFF_HALF} cm；袖長 ${fmt(SL)} cm`,
      action: `想像袖子垂在身邊，袖山點對準 SP′，再以 SP′ 為圓心把它往外轉到 ${ALPHA}°。袖上緣從 SP′ 往外量袖長 ${fmt(SL)} cm 到 C0，再垂直往下量 ${CUFF_HALF} cm 到 C（袖口半寬）。最後把 C 連到腋下點 U，這是袖下線，長 ${fmt(fb.ulen)} cm。`,
      why: '拉克蘭袖的袖子，其實就是把連袖的袖子轉在肩點上，再用拉克蘭線切開。袖長要從肩點量起，袖子才會有正確的長度。',
      proTip: '塗色的那一塊是袖子轉上去之後蓋住身片的地方。拉克蘭線外側的部分，會一起歸給袖子。',
      shapes: [
        path('s6-flap', flapPolyT(fb), 'dart', {
          transient: true,
          accent: 'indigo',
          fill: 'rgba(79, 70, 229, 0.12)',
          duration: 2,
          motion: { kind: 'rotate', cx: B.T(fb.O).x, cy: B.T(fb.O).y, fromDeg: startDeg - ALPHA },
        }),
        path('s6-axis', lineT(B, fb.O, fb.C0), 'structure', { accent: 'indigo', delay: 2.2, duration: 0.8 }),
        path('s6-cuff', lineT(B, fb.C0, fb.C), 'structure', { accent: 'indigo', delay: 2.8, duration: 0.6 }),
        path('s6-under', lineT(B, fb.C, B.U), 'structure', { accent: 'indigo', delay: 3.3, duration: 1 }),
        point('s6-c0', B.T(fb.C0), 'C0', { labelOffset: { dx: 0.5, dy: -0.9 }, anchor: 'start', accent: 'amber', delay: 2.8 }),
        point('s6-c', B.T(fb.C), 'C', { labelOffset: { dx: 0.5, dy: 0.9 }, anchor: 'start', accent: 'amber', delay: 3.3 }),
        dim('s6-under-dim', B.T(fb.C), B.T(B.U), `${fmt(fb.ulen)}`, { orientation: 'aligned', offset: { dx: 0, dy: kk(1.8) }, accent: 'amber', delay: 4 }),
      ],
    },
    {
      id: 'step-7-front-sleeve',
      title: '前片：袖子轉到肩點上，求前袖角度',
      formula: '前袖下線長 = 後袖下線長',
      action: `前片也一樣：袖長 ${fmt(SL)} cm、袖口半寬 ${CUFF_HALF} cm，C 連到腋下點 U。前片的肩點離脇邊比較遠，腋下點也因為胸褶轉移而比較高，所以角度要比後片小一點，前袖下線才會和後袖下線一樣長。算出來前袖角度約 ${fmt(ff.alpha)}°，袖下線 ${fmt(ff.ulen)} cm。`,
      why: '一片式拉克蘭袖的袖下線前後是縫在一起的，必須一樣長。角度不同是為了讓長度相等，不是畫錯。「前後袖下線等長」是畫連在身片上的袖子最重要的檢查。',
      proTip: '調法：先用同一個角度畫出前袖，量兩條袖下線，前面較短就把前袖角度減一點、再量一次，直到兩條一樣長。',
      shapes: stag([
        path('s7-axis', lineT(F, ff.O, ff.C0), 'structure', { accent: 'indigo', duration: 1 }),
        path('s7-cuff', lineT(F, ff.C0, ff.C), 'structure', { accent: 'indigo', duration: 0.6 }),
        path('s7-under', lineT(F, ff.C, F.U), 'structure', { accent: 'indigo', duration: 1 }),
        point('s7-c0', F.T(ff.C0), 'C0', { labelOffset: { dx: -0.5, dy: -0.9 }, anchor: 'end', accent: 'amber' }),
        point('s7-c', F.T(ff.C), 'C', { labelOffset: { dx: -0.5, dy: 0.9 }, anchor: 'end', accent: 'amber' }),
        dim('s7-under-dim', F.T(ff.C), F.T(F.U), `${fmt(ff.ulen)}`, { orientation: 'aligned', offset: { dx: 0, dy: kk(1.8) }, accent: 'amber' }),
        text('s7-alpha', F.T(pt(ff.O.x - 16, ff.O.y + 8)), `前袖角度 ${fmt(ff.alpha)}°`, { anchor: 'middle', accent: 'amber', weight: 'semibold' }),
      ], 0.6),
    },
    {
      id: 'step-8-flip',
      title: '袖襱下段翻過來，做成袖子的袖襱',
      formula: '袖片的袖襱下段 = 身片袖襱下段（A 到 U）翻面',
      action: `身片 A 到 U 這一段袖襱，要和袖子縫在一起。把這段弧線以 A、U 兩點的連線為軸翻到另一邊，就是袖子的袖襱。前後片都這樣畫。兩邊是同一條線翻面，所以一樣長：後片 ${fmt(cb.armLowLen)} cm，前片 ${fmt(cf.armLowLen)} cm。`,
      why: '兩片布要縫在一起，一邊凸、另一邊就要凹，形狀剛好相反，長度一樣。把曲線翻面，就能保證長度完全相等，不用再靠吃勢去湊。',
      proTip: '袖襱和袖下線接在腋下 U 的地方要順順地，不要有尖角。畫完可以用軟尺沿著曲線量，確認兩邊一樣長。',
      shapes: stag([
        path('s8-b', segsToPath(B.Ts(smoothSegs(cb.armLowMir))), 'structure', { accent: 'indigo', duration: 1.2 }),
        dim('s8-b-dim', B.T(Ab), B.T(B.U), `${fmt(cb.armLowLen)}`, { orientation: 'aligned', offset: { dx: kk(2.4), dy: 0 }, accent: 'amber' }),
        path('s8-f', segsToPath(F.Ts(smoothSegs(cf.armLowMir))), 'structure', { accent: 'indigo', duration: 1.2 }),
        dim('s8-f-dim', F.T(Af), F.T(F.U), `${fmt(cf.armLowLen)}`, { orientation: 'aligned', offset: { dx: -kk(2.4), dy: 0 }, accent: 'amber' }),
      ], 0.9),
    },
    {
      id: 'step-9-dart',
      title: '一片式：肩上的肩褶',
      formula: `肩褶角度 = (α後 − 後肩斜度) + (α前 − 前肩斜度) ≈ ${fmt(wedgeDeg)}°`,
      action: `一片式的袖子要把前袖和後袖沿袖中心線接起來。接起來之後，前後兩條肩線會在肩點張開成一個三角形，寬度（在領圍端）約 ${fmt(wedgeW)} cm。這個三角形就是袖子上的肩褶，要車起來。肩褶的兩條邊：後 ${fmt(legB)} cm、前 ${fmt(legF)} cm，差的 ${fmt(legB - legF)} cm 是後肩的吃勢。`,
      why: '身體的肩膀是斜的，但袖中心線往外下方延伸，兩者不在同一個角度。把袖子攤平以後，肩上就多出一個三角形的空隙。車起來，袖子才會貼著肩膀。肩褶的大小就是兩個角度的差。',
      proTip: `後肩線本來就比前肩線長 ${fmt(g.shoulderDartWidth)} cm（原型的後肩褶量），所以縫肩褶時後面那一邊要縮縫一點，不能把前面拉長去配。肩褶車好之後倒向袖子後面。如果不想有肩褶，就改成兩片式。`,
      shapes: stag([
        path('s9-leg-b', lineT(B, fb.O, B.SNP), 'dart', { accent: 'amber', duration: 0.9 }),
        path('s9-leg-f', lineT(B, fb.O, SNPm), 'dart', { accent: 'amber', duration: 0.9, dashArray: DASH }),
        path('s9-wedge', polygon(B.T(fb.O), B.T(B.SNP), B.T(SNPm)), 'dart', { accent: 'amber', fill: 'rgba(217, 119, 6, 0.2)', duration: 0.6 }),
        text('s9-w', B.T(pt(SNPm.x + 1.5, SNPm.y - 1)), `肩褶 ${fmt(wedgeW)} cm`, { anchor: 'start', accent: 'amber', weight: 'semibold' }),
        text('s9-note', B.T(pt(SNPm.x + 1.5, SNPm.y + 1.6)), '（虛線＝翻過來的前肩線）', { anchor: 'start', size: 'sm', accent: 'slate' }),
      ], 0.7),
    },
    {
      id: 'step-10-check',
      title: '兩片式與縫合長度檢查',
      formula: '兩片式：不做肩褶，在袖中心線分成前、後兩片',
      action: `兩片式就是把袖子沿袖中心線剪成前袖片和後袖片，肩褶不見了，換成一條接縫（肩線的延長）。要縫在一起的邊，兩邊長度如下：拉克蘭線 後 ${fmt(cb.cutLen)} cm、前 ${fmt(cf.cutLen)} cm；袖襱下段 後 ${fmt(cb.armLowLen)} cm、前 ${fmt(cf.armLowLen)} cm；袖下線前後都是 ${fmt(fb.ulen)} cm。每一組身片和袖片都一樣長，不用吃勢。`,
      why: '拉克蘭袖沒有袖山，所以沒有吃勢，兩邊要「剛好一樣長」。只有後肩線那 ' + fmt(g.shoulderDartWidth) + ' cm 的吃勢是有意留的，其他地方不能有長度差。',
      proTip: '兩片式的袖中心線接縫，和一片式的肩褶是同一個道理：把肩線的角度差藏在一條縫裡。兩片式比較好剪裁，也比較容易修改。',
      shapes: stag([
        dim('s10-b-cut', B.T(nb.pt), B.T(Ab), `${fmt(cb.cutLen)}`, { orientation: 'aligned', offset: { dx: kk(1.8), dy: -kk(1.2) }, accent: 'amber' }),
        dim('s10-b-arm', B.T(Ab), B.T(B.U), `${fmt(cb.armLowLen)}`, { orientation: 'aligned', offset: { dx: kk(2.4), dy: 0 }, accent: 'amber' }),
        dim('s10-b-under', B.T(fb.C), B.T(B.U), `${fmt(fb.ulen)}`, { orientation: 'aligned', offset: { dx: 0, dy: kk(1.8) }, accent: 'amber' }),
        dim('s10-f-cut', F.T(nf.pt), F.T(Af), `${fmt(cf.cutLen)}`, { orientation: 'aligned', offset: { dx: -kk(1.8), dy: -kk(1.2) }, accent: 'amber' }),
        dim('s10-f-arm', F.T(Af), F.T(F.U), `${fmt(cf.armLowLen)}`, { orientation: 'aligned', offset: { dx: -kk(2.4), dy: 0 }, accent: 'amber' }),
        dim('s10-f-under', F.T(ff.C), F.T(F.U), `${fmt(ff.ulen)}`, { orientation: 'aligned', offset: { dx: 0, dy: kk(1.8) }, accent: 'amber' }),
      ], 0.35),
    },
    {
      id: 'step-11-finish',
      title: '完成：拉克蘭袖的四片',
      formula: '後身片、前身片、後袖片、前袖片（兩片式）',
      action: '把四片外框描一次：身片的袖襱換成拉克蘭線加袖襱下段；袖片包含肩膀、袖上緣、袖口、袖下線、翻過來的袖襱和拉克蘭線。袖片上緣是肩線的延長，前後兩片沿這條線縫起來；如果做一片式，就把前後袖片沿這條線接起來，肩上留肩褶。',
      why: '身片和袖片的外框都是同一條拉克蘭線和同一段袖襱切出來的，所以縫合長度一定相等。外框畫完再檢查一次轉角，領圍端和腋下端都要順。',
      proTip: '每一片都要標布紋線與合印：袖片的布紋線放在袖中心線上。A 點、腋下點要打剪口當合印，縫的時候才不會前後弄反。',
      shapes: [
        path('s11-body-b', shiftD(cb.bodyD, B.dx, B.dy), 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.4 }),
        path('s11-sleeve-b', shiftD(cb.sleeveD, B.dx, B.dy), 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.4, delay: 1 }),
        path('s11-body-f', shiftD(cf.bodyD, F.dx, F.dy), 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.4, delay: 2 }),
        path('s11-sleeve-f', shiftD(cf.sleeveD, F.dx, F.dy), 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.4, delay: 3 }),
        text('s11-n1', bodyNames.b, '後身片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 3.8 }),
        text('s11-n2', sleeveNameB, '後袖片（拉克蘭）', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 4.2 }),
        text('s11-n3', bodyNames.f, '前身片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 4.6 }),
        text('s11-n4', sleeveNameF, '前袖片（拉克蘭）', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 5 }),
      ],
    },
  ]);

  return {
    viewBox: c.viewBox,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '後袖角度 ／ 前袖角度', formula: '後：設計值；前：讓袖下線等長', value: `${fmt(ALPHA, 0)}° ／ ${fmt(ff.alpha)}°` },
      { label: '拉克蘭線長（後／前）', formula: 'N 到 A', value: `${fmt(cb.cutLen)} ／ ${fmt(cf.cutLen)} cm` },
      { label: '袖襱下段長（後／前）', formula: 'A 到 U，袖片與身片相同', value: `${fmt(cb.armLowLen)} ／ ${fmt(cf.armLowLen)} cm` },
      { label: '一片式肩褶（領圍端）', formula: '前後肩線接起來後的張開量', value: `${fmt(wedgeW)} cm` },
    ],
    base: baseShapes(c),
    steps,
  };
}

const lesson: LessonModule = { id: '5-20', paramKeys: ['B', 'BL', 'W', 'SL'], build };
export default lesson;
