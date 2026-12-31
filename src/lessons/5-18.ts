import type { LessonModule, PatternDraft } from '../types/pattern';
import { DASH, L, dim, dist, fmt, path, point, polygon, pt, rotateAround, text, type Pt } from './kit';
import {
  CUFF_HALF,
  baseShapes,
  dolmanOutline,
  flapPolyT,
  makeCtx,
  makeFlap,
  numberSteps,
  rad,
  solveFrontFlap,
  stag,
  underarmAngle,
  type SideInfo,
} from './_unit5c';

/**
 * 5-18 連袖的結構變化：用「加大角度」「腋下襠片」「肩褶」三種方法，處理連袖的皺紋。
 * 底圖是 5-17 的基本連袖（後袖角度 25°）。
 */
const A0 = 25; // 基本連袖的後袖角度
const A1 = 32; // 變化後的後袖角度（參考值）
const DROP = 2; // 腋下點下降量
const G = 7; // 襠片邊長（參考值 6～8 cm）
const ALLOW = 8; // 肩點轉折角在這個度數以內，修圓就好（參考值）
const DART_LEN = 10; // 肩褶長度（參考值）

function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const c = makeCtx(params, { alphaMin: 10, alphaMax: 34, hw: 13, extraBottom: 14, dartDrop: 11 });
  const { g, SL, back: B, front: F, k } = c;
  const kk = (n: number) => n * k;
  const Qb = c.sideAt('back', DROP);
  const Qf = c.sideAt('front', DROP);
  const sideVecF: Pt = pt(0, 1); // 前片脇褶縫起來後，脇邊線是垂直的
  const fb0 = makeFlap(B, SL, A0, CUFF_HALF, Qb);
  const ff0 = solveFrontFlap(fb0, F, SL, CUFF_HALF, Qf);
  const fb1 = makeFlap(B, SL, A1, CUFF_HALF, Qb);
  const ff1 = solveFrontFlap(fb1, F, SL, CUFF_HALF, Qf);
  const phi0b = underarmAngle(fb0);
  const phi1b = underarmAngle(fb1);
  const phi0f = underarmAngle(ff0, sideVecF);
  const phi1f = underarmAngle(ff1, sideVecF);

  // 襠片的記號：R 在袖下線上，S 在脇邊線上，離 Q 各 G cm
  const unitTo = (a: Pt, b: Pt): Pt => {
    const l = dist(a, b) || 1;
    return pt((b.x - a.x) / l, (b.y - a.y) / l);
  };
  const Rb = pt(Qb.x + unitTo(Qb, fb1.C).x * G, Qb.y + unitTo(Qb, fb1.C).y * G);
  const Sb = pt(Qb.x, Qb.y + G);
  const Rf = pt(Qf.x + unitTo(Qf, ff1.C).x * G, Qf.y + unitTo(Qf, ff1.C).y * G);
  const Sf = c.sideAt('front', DROP + G);
  const phiAvg = (phi1b + phi1f) / 2;

  // 肩褶：把肩點的轉折角超過 ALLOW 的部分收掉
  const turnB = A1 - B.shoulderDeg;
  const turnF = ff1.alpha - F.shoulderDeg;
  const exB = Math.max(0, turnB - ALLOW);
  const exF = Math.max(0, turnF - ALLOW);
  const dartOf = (s: SideInfo, O: Pt, toward: Pt, ex: number) => {
    const u = unitTo(O, toward);
    const V = pt(O.x + u.x * DART_LEN, O.y + u.y * DART_LEN);
    const back = unitTo(V, O);
    const e1 = rotateAround(pt(V.x + back.x * (DART_LEN + 1.5), V.y + back.y * (DART_LEN + 1.5)), V, ex / 2);
    const e2 = rotateAround(pt(V.x + back.x * (DART_LEN + 1.5), V.y + back.y * (DART_LEN + 1.5)), V, -ex / 2);
    return { V, e1, e2, width: dist(e1, e2), s };
  };
  const dB = dartOf(B, fb1.O, B.U, exB);
  const dF = dartOf(F, ff1.O, F.U, exF);

  const lineT = (s: SideInfo, ...pts: Pt[]) => L(...pts.map((p) => s.T(p)));
  const vb = c.viewBox;
  const gx = vb.minX + 10;
  const gy = vb.minY + vb.height - 10;
  const gPhi = rad(phiAvg);
  const gv = [
    pt(gx, gy),
    pt(gx + G, gy),
    pt(gx + G + G * Math.cos(gPhi), gy + G * Math.sin(gPhi)),
    pt(gx + G * Math.cos(gPhi), gy + G * Math.sin(gPhi)),
  ];
  const names = {
    bb: B.T(pt(g.backWidth / 2 + 1, g.bustLineY + 9)),
    bf: F.T(pt(g.sideX + (g.bodyWidth - g.sideX) / 2 - 1, g.bustLineY + 15)),
  };
  const startDeg = A0;

  const steps = numberSteps([
    {
      id: 'step-1-problem',
      title: '基本連袖會有什麼問題',
      formula: `基本連袖（5-17）：後袖 ${A0}°、腋下點降 ${DROP} cm`,
      action: `先把 5-17 畫好的基本連袖淡淡地擺在底圖上：後袖角度 ${A0}°、前袖角度 ${fmt(ff0.alpha)}°。穿上以後，手放下來時，袖子上面的布從肩點斜斜往腋下堆，出現「斜皺」；腋下也會堆出一團布。這一課用三種方法來改善。`,
      why: '連袖的肩膀和袖子是同一片布，袖子斜著往下，肩線又是另一個斜度，兩者之間有一個轉折角。手臂放下時，多出來的布沒有地方去，就變成從肩點斜著拉到腋下的皺紋。',
      proTip: '這些方法不一定要全部用，看款式選一種到兩種：想要簡潔的線條就調角度；要貼身又要活動方便就加襠片；肩上很平整就加肩褶。',
      shapes: stag([
        path('s1-b', dolmanOutline(B, fb0), 'structure', { accent: 'indigo', duration: 2, transient: true }),
        path('s1-f', dolmanOutline(F, ff0), 'structure', { accent: 'indigo', duration: 2, delay: 0.6, transient: true }),
        path('s1-w1', lineT(B, fb0.loc(4, 1), fb0.loc(14, 9)), 'construction', { accent: 'amber', dashArray: DASH, transient: true }),
        path('s1-w2', lineT(B, fb0.loc(4, 3), fb0.loc(13, 12)), 'construction', { accent: 'amber', dashArray: DASH, transient: true }),
        text('s1-wt', B.T(fb0.loc(16, 11)), '斜皺', { anchor: 'start', accent: 'amber', weight: 'semibold' }),
        path('s1-f1', lineT(F, ff0.loc(4, 1), ff0.loc(14, 9)), 'construction', { accent: 'amber', dashArray: DASH, transient: true }),
        path('s1-f2', lineT(F, ff0.loc(4, 3), ff0.loc(13, 12)), 'construction', { accent: 'amber', dashArray: DASH, transient: true }),
        text('s1-ft', F.T(ff0.loc(16, 11)), '斜皺', { anchor: 'end', accent: 'amber', weight: 'semibold' }),
      ], 0.35),
    },
    {
      id: 'step-2-angle-back',
      title: '方法一：加大袖角度（後片）',
      formula: `後袖角度 ${A0}° → ${A1}°`,
      action: `以 SP′ 為圓心，把袖子往下多轉 ${A1 - A0}°，後袖角度從 ${A0}° 變成 ${A1}°。袖長、袖口半寬、腋下點 Q 都不變，只是袖口上角 C0 和下角 C 隨著轉下去。腋下夾角（袖下線和脇邊線的夾角）從 ${fmt(phi0b, 0)}° 縮小到 ${fmt(phi1b, 0)}°。`,
      why: '角度加大，袖子更靠近身體，肩點的轉折角變小，腋下的夾角也變小，兩個地方的多餘布量都變少，皺紋就減少。代價是手臂抬起來的空間變小。',
      proTip: `${A1}° 是參考值。轉得越多越貼身，也越接近一般的合身袖；超過 35° 以後手臂會很難往上抬，就失去連袖的意義了。`,
      shapes: [
        path('s2-flap', flapPolyT(fb1), 'dart', {
          transient: true,
          accent: 'indigo',
          fill: 'rgba(79, 70, 229, 0.12)',
          duration: 2,
          motion: { kind: 'rotate', cx: B.T(fb1.O).x, cy: B.T(fb1.O).y, fromDeg: -(A1 - startDeg) },
        }),
        path('s2-axis', lineT(B, fb1.O, fb1.C0), 'structure', { accent: 'indigo', delay: 2.2, duration: 0.8 }),
        path('s2-cuff', lineT(B, fb1.C0, fb1.C), 'structure', { accent: 'indigo', delay: 2.8, duration: 0.6 }),
        path('s2-under', lineT(B, fb1.C, Qb), 'structure', { accent: 'indigo', delay: 3.3, duration: 1 }),
        text('s2-a', B.T(pt(fb1.loc(SL * 0.6, 0).x + 1, fb1.loc(SL * 0.6, 0).y + 0.5)), `${A1}°`, { anchor: 'start', accent: 'amber', weight: 'semibold', delay: 3 }),
      ],
    },
    {
      id: 'step-3-angle-front',
      title: '方法一：前片也調整，前後袖下線等長',
      formula: '前袖下線長 = 後袖下線長',
      action: `前片也一樣：袖口半寬 ${CUFF_HALF} cm、袖長 ${fmt(SL)} cm、Q 往下降 ${DROP} cm。把前袖角度調成約 ${fmt(ff1.alpha)}°，前袖下線和後袖下線就一樣長，都是 ${fmt(fb1.ulen)} cm。前片腋下夾角從 ${fmt(phi0f, 0)}° 縮小到 ${fmt(phi1f, 0)}°。`,
      why: '改了角度以後，袖下線的長度也跟著變了，所以前後要重新檢查一次等長。不然縫起來袖子會歪。',
      proTip: '前袖角度會自動比後袖小，這和 5-17 一樣。如果前後角度差超過 10°，通常是哪裡量錯了，回頭檢查。',
      shapes: stag([
        path('s3-axis', lineT(F, ff1.O, ff1.C0), 'structure', { accent: 'indigo', duration: 1 }),
        path('s3-cuff', lineT(F, ff1.C0, ff1.C), 'structure', { accent: 'indigo', duration: 0.6 }),
        path('s3-under', lineT(F, ff1.C, Qf), 'structure', { accent: 'indigo', duration: 1 }),
        dim('s3-b-under', B.T(fb1.C), B.T(Qb), `${fmt(fb1.ulen)}`, { orientation: 'aligned', offset: { dx: 0, dy: kk(1.8) }, accent: 'amber' }),
        dim('s3-f-under', F.T(ff1.C), F.T(Qf), `${fmt(ff1.ulen)}`, { orientation: 'aligned', offset: { dx: 0, dy: kk(1.8) }, accent: 'amber' }),
        text('s3-alpha', F.T(pt(ff1.O.x - 16, ff1.O.y + 8)), `前袖角度 ${fmt(ff1.alpha)}°`, { anchor: 'middle', accent: 'amber', weight: 'semibold' }),
      ], 0.6),
    },
    {
      id: 'step-4-gusset-back',
      title: '方法二：腋下加襠片（後片的剪開記號）',
      formula: `從 Q 沿袖下線、沿脇邊線各量 ${G} cm，得到 R 和 S`,
      action: `襠片是縫在腋下的一小塊布，讓腋下多出活動的空間。後片先做剪開記號：從 Q 沿袖下線往袖口量 ${G} cm 得到 R，從 Q 沿脇邊線往下量 ${G} cm 得到 S，用虛線把 R、Q、S 連起來。這兩段（共 ${G * 2} cm）縫的時候不縫合，留給襠片。`,
      why: '腋下是手臂活動最多的地方，也是前後片縫線交會的地方，布最緊。在這裡嵌進一塊菱形的布，多出來的布能讓手臂舉起來，而且不用靠加大袖子，外觀還是很貼身。',
      proTip: `襠片邊長 ${G} cm 是參考值，一般 6～8 cm。邊長越大活動越方便，但腋下會越鬆。`,
      shapes: stag([
        point('s4-r', B.T(Rb), 'R', { labelOffset: { dx: 0.5, dy: 0.9 }, anchor: 'start', accent: 'amber' }),
        point('s4-s', B.T(Sb), 'S', { labelOffset: { dx: -0.7, dy: 0.7 }, anchor: 'end', accent: 'amber' }),
        path('s4-rqs', lineT(B, Rb, Qb, Sb), 'structure', { accent: 'amber', duration: 1, strokeWidth: 1.2 }),
        dim('s4-qr', B.T(Qb), B.T(Rb), `${G}`, { orientation: 'aligned', offset: { dx: 0, dy: -kk(1.4) }, accent: 'amber' }),
        dim('s4-qs', B.T(Qb), B.T(Sb), `${G}`, { orientation: 'vertical', offset: { dx: -kk(1.4), dy: 0 }, accent: 'amber' }),
      ], 0.5),
    },
    {
      id: 'step-5-gusset-front',
      title: '方法二：前片記號，畫出襠片',
      formula: `襠片 = 邊長 ${G} cm 的菱形，夾角 ≈ 腋下夾角`,
      action: `前片也一樣，從 Q 沿袖下線、沿脇邊線各量 ${G} cm 得到 R、S。（為了讓襠片記號不碰到脇褶，這一課把前片脇褶放在腋下往下 11 cm。）襠片是一個菱形：邊長 ${G} cm，夾角取前後腋下夾角的平均 ${fmt(phiAvg, 0)}°，畫在圖的左下角。縫的時候，後片的 R–Q–S 縫在菱形的兩條邊，前片的 R–Q–S 縫在另外兩條邊。`,
      why: '菱形的四條邊剛好對應前後片各兩段剪開的邊（共 ' + `${G * 4}` + ' cm）。夾角和腋下夾角一樣，縫進去才會平順，不會被拉歪。',
      proTip: `檢查：襠片四條邊都是 ${G} cm，前後片剪開的邊也都是 ${G} cm，長度完全一樣。不一樣的只有夾角：後片 ${fmt(phi1b, 0)}°、前片 ${fmt(phi1f, 0)}°（前片照脇褶縫起來後垂直的脇邊線量），菱形取平均 ${fmt(phiAvg, 0)}°，兩邊各差 ${fmt(Math.abs(phi1b - phi1f) / 2, 0)}° 左右，靠斜布紋的彈性吃掉。`,
      shapes: stag([
        point('s5-r', F.T(Rf), 'R', { labelOffset: { dx: -0.5, dy: 0.9 }, anchor: 'end', accent: 'amber' }),
        point('s5-s', F.T(Sf), 'S', { labelOffset: { dx: 0.7, dy: 0.7 }, anchor: 'start', accent: 'amber' }),
        path('s5-rqs', lineT(F, Rf, Qf, Sf), 'structure', { accent: 'amber', duration: 1, strokeWidth: 1.2 }),
        path('s5-gusset', polygon(...gv), 'dart', { accent: 'amber', fill: 'rgba(217, 119, 6, 0.16)', duration: 1.2 }),
        text('s5-gt', pt(gx + G * 2 + 3, gy + G * 0.5), `襠片 ${G} × ${G} cm、夾角 ${fmt(phiAvg, 0)}°`, { anchor: 'start', size: 'sm', accent: 'slate', weight: 'semibold' }),
      ], 0.6),
    },
    {
      id: 'step-6-dart',
      title: '方法三：肩褶，收掉肩點的轉折',
      formula: `肩褶角度 = 轉折角 − ${ALLOW}°；褶寬 = 2 × ${DART_LEN} × sin(角度 ÷ 2)`,
      action: `肩點 SP′ 的轉折角（袖上緣和肩線的夾角）：後片 ${fmt(turnB)}°、前片 ${fmt(turnF)}°。轉折角在 ${ALLOW}° 以內，把角修圓就好；超過的部分用肩褶收掉：後片要收 ${fmt(exB)}°、${exF > 0 ? `前片要收 ${fmt(exF)}°` : '前片不用收'}。褶尖往腋下方向離 SP′ ${DART_LEN} cm，後片褶口寬約 ${fmt(dB.width)} cm${dF.width > 0.6 ? `、前片約 ${fmt(dF.width)} cm` : ''}。`,
      why: '轉折角就是肩點上多出來的布，把它用一個小三角形的褶子收起來，肩線和袖上緣就會連成順順的線，肩點不會鼓起來，斜皺也跟著少了很多。',
      proTip: `${ALLOW}° 是參考值。褶子車好後倒向袖子下方。如果算出來褶寬超過 2.5 cm，建議不要全收，改用加大角度配合，不然肩上會變得很凸。`,
      shapes: stag([
        path('s6-b', polygon(B.T(dB.V), B.T(dB.e1), B.T(dB.e2)), 'dart', { accent: 'amber', fill: 'rgba(217, 119, 6, 0.2)', duration: 1 }),
        text('s6-bt', B.T(pt(dB.V.x + 1, dB.V.y + 2)), `褶口 ${fmt(dB.width)} cm`, { anchor: 'start', size: 'sm', accent: 'amber', weight: 'semibold' }),
        ...(dF.width > 0.6
          ? [
              path('s6-f', polygon(F.T(dF.V), F.T(dF.e1), F.T(dF.e2)), 'dart', { accent: 'amber', fill: 'rgba(217, 119, 6, 0.2)', duration: 1 }),
              text('s6-ft', F.T(pt(dF.V.x - 1, dF.V.y + 2)), `褶口 ${fmt(dF.width)} cm`, { anchor: 'end', size: 'sm', accent: 'amber', weight: 'semibold' }),
            ]
          : [text('s6-fn', F.T(pt(ff1.O.x - 3, ff1.O.y + 6)), `前片轉折角 ${fmt(turnF)}°，不用褶`, { anchor: 'end', size: 'sm', accent: 'slate', weight: 'semibold' })]),
      ], 0.6),
    },
    {
      id: 'step-7-fabric',
      title: '依布料的垂墜度選角度',
      formula: '軟布：角度可小；挺布：角度加大',
      action: `同一個款式，布料不同，角度也要調整。從 SP′ 畫兩條參考線：${A1 - 6}° 給比較軟、垂墜好的布，${A1 + 6}° 給比較挺、不容易垂的布。垂墜好的布，皺紋會自然往下流，看起來是柔軟的皺褶；挺的布，皺紋會硬硬地立著，所以要用比較大的角度讓袖子貼近身體。`,
      why: '布料越軟，重量會自己把多餘的布拉順，斜皺比較不明顯；布料越挺，皺紋會固定在那裡不會散開，非常明顯。所以挺的布要靠角度和襠片事先把多餘的量收掉。',
      proTip: '這是一般性的經驗法則，不是公式。正式做衣服前，最好先用一小塊坯布（打版用的便宜白布）做一次試穿，看看皺紋的狀況再調整角度。',
      shapes: stag([
        path('s7-soft', lineT(B, fb1.O, makeFlap(B, SL, A1 - 6, CUFF_HALF, Qb).loc(SL * 0.55, 0)), 'construction', { accent: 'indigo', dashArray: DASH }),
        text('s7-soft-t', B.T(makeFlap(B, SL, A1 - 6, CUFF_HALF, Qb).loc(SL * 0.55 + 1, 0)), `軟布 ${A1 - 6}°`, { anchor: 'start', size: 'sm', accent: 'indigo', weight: 'semibold' }),
        path('s7-stiff', lineT(B, fb1.O, makeFlap(B, SL, A1 + 6, CUFF_HALF, Qb).loc(SL * 0.55, 0)), 'construction', { accent: 'amber', dashArray: DASH }),
        text('s7-stiff-t', B.T(makeFlap(B, SL, A1 + 6, CUFF_HALF, Qb).loc(SL * 0.55 + 1, 0)), `挺布 ${A1 + 6}°`, { anchor: 'start', size: 'sm', accent: 'amber', weight: 'semibold' }),
      ], 0.6),
    },
    {
      id: 'step-8-finish',
      title: '完成：變化連袖的前後片與襠片',
      formula: '前後片（連袖 + 肩褶）＋ 腋下襠片',
      action: '把外框描一次：前後片是角度加大後的連袖，SP′ 和 Q 兩個轉角修成圓角；R、S 是襠片的剪開記號；肩褶畫在肩點旁。襠片是左下角的菱形，另外剪一片。',
      why: '三種方法可以單獨用，也可以組合起來：角度 + 襠片是最常見的組合，肩褶則用在布料比較挺、肩線要特別平整的款式。',
      proTip: '襠片的布紋線沿著菱形的短對角線方向，也就是斜布紋（45°），這樣襠片才有彈性，手臂舉起來才會跟著伸展。',
      shapes: [
        path('s8-back', dolmanOutline(B, fb1), 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 3 }),
        path('s8-front', dolmanOutline(F, ff1), 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 3, delay: 1 }),
        path('s8-gusset', polygon(...gv), 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 1, delay: 2.5 }),
        text('s8-n1', names.bb, '後身片（連袖）', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 3.5 }),
        text('s8-n2', names.bf, '前身片（連袖）', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 4 }),
        text('s8-n3', pt(gx + G * 2 + 3, gy + G * 0.5), '腋下襠片（側片）', { anchor: 'start', size: 'lg', accent: 'slate', weight: 'semibold', delay: 4.5 }),
      ],
    },
  ]);

  return {
    viewBox: c.viewBox,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '後袖角度 ／ 前袖角度', formula: `${A0}° → ${A1}°（後）；前：讓袖下線等長`, value: `${fmt(A1, 0)}° ／ ${fmt(ff1.alpha)}°` },
      { label: '腋下夾角（後）', formula: '袖下線與脇邊線的夾角', value: `${fmt(phi0b, 0)}° → ${fmt(phi1b, 0)}°` },
      { label: '襠片', formula: '邊長（參考值 6～8 cm）', value: `${G} cm 菱形` },
      { label: '肩褶褶口（後／前）', formula: `轉折角超過 ${ALLOW}° 的部分`, value: `${fmt(dB.width)} ／ ${fmt(dF.width)} cm` },
    ],
    base: baseShapes(c),
    steps,
  };
}

const lesson: LessonModule = { id: '5-18', paramKeys: ['B', 'BL', 'W', 'SL'], build };
export default lesson;
