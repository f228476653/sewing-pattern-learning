import type { LessonModule, PatternDraft } from '../types/pattern';
import {
  DASH,
  L,
  continuePath,
  dim,
  fmt,
  path,
  point,
  pt,
  reverseSegs,
  segsToPath,
  text,
} from './kit';
import {
  allSpreadPts,
  applyTf,
  boundsOf,
  computeSleeveGeometry,
  cutLinesD,
  gapTotal,
  grainLine,
  notchTick,
  planSpread,
  pointAtArc,
  polyLength,
  smoothCurve,
  sleeveUnderlay,
  spreadShapes,
} from './_unit5a';

/** 5-6 袖山澎袖：袖口不變，袖山切開展開、抬高，再抽褶 */
function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const s = computeSleeveGeometry(params);
  const capH = s.capHeight;
  const Ls = capH + 5; // 短袖：袖幅線下 5 cm（設計值）
  const NCUT = 4;
  const THETA = 9; // 每條切線打開的角度（參考值）
  const LIFT = 3; // 袖山抬高量（參考值）
  const plan = planSpread(s, NCUT, Ls, 'bottom', THETA);
  const topGap = gapTotal(plan, 'top');
  const perCut = topGap / NCUT;

  const UB = applyTf(plan.tfs[0], plan.strips[0].topL);
  const UF = applyTf(plan.tfs[NCUT], plan.strips[NCUT].topR);
  const weights = [0.3, 0.7, 1, 0.7, 0.3];
  const capPts = [
    UB,
    ...plan.strips.map((st, j) => {
      const p = applyTf(plan.tfs[j], st.topMid);
      return pt(p.x, p.y - LIFT * weights[j]);
    }),
    UF,
  ];
  const newCap = smoothCurve(capPts);
  const flat = s.frontNotchLength; // 腋下平縫的長度（和身片袖襱下段一樣長）
  const gStart = pointAtArc(newCap.pts, flat).p;
  const gEnd = pointAtArc(newCap.pts, newCap.length - flat).p;
  const gatherLen = newCap.length - 2 * flat;
  const gatherRatio = gatherLen / (s.totalAH - 2 * flat);
  const wB = pt(-s.backHalfWidth, Ls);
  const wF = pt(s.frontHalfWidth, Ls);

  const vb = boundsOf([...allSpreadPts(plan), ...newCap.pts, pt(0, -LIFT - 5), pt(0, Ls + 5), pt(-s.backHalfWidth - 13, 0), pt(s.frontHalfWidth + 13, 0)], 5);
  const k = Math.max(1, vb.width / 63);

  const origCap = `${segsToPath(reverseSegs(s.backCap))} ${continuePath(s.frontCap)}`;
  const outline = `${L(wB, UB)} ${continuePath(newCap.segs)} ${L(UF, wF, wB).replace(/^M [\d.-]+ [\d.-]+ /, '')}`;
  const gatherD = L(...newCap.pts.filter((_, i) => {
    const arcs = newCap.pts.slice(0, i + 1);
    const a = polyLength(arcs);
    return a >= flat && a <= newCap.length - flat;
  }));

  return {
    viewBox: vb,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '袖長（短袖）', formula: '袖幅線下 5 cm（設計值）', value: `${fmt(Ls)} cm` },
      { label: '切線', formula: '袖山到袖口，平均分開', value: `${NCUT} 條` },
      { label: '每條打開', formula: '參考角度', value: `${THETA}°（約 ${fmt(perCut)} cm）` },
      { label: '袖山抬高', formula: '參考值', value: `${LIFT} cm` },
      { label: '新袖山弧長', formula: '量新弧線', value: `${fmt(newCap.length)} cm` },
      { label: '抽褶倍率', formula: '抽褶段 ÷ 原袖襱段', value: `約 ${fmt(gatherRatio)} 倍` },
    ],
    base: sleeveUnderlay(s, Ls + 3),
    steps: [
      {
        id: 'step-1-idea',
        stepNumber: 1,
        title: '先看袖原型的袖山',
        formula: '袖山澎袖 = 袖山變寬、變高，再抽褶；袖口不變',
        action: `淡淡的線是你在 2-5 畫好的袖原型。袖山弧線長 ${fmt(s.capLength)} cm，要縫的袖襱是 ${fmt(s.totalAH)} cm。袖山澎袖的做法，是把袖山這一段切開、拉寬、再抬高，讓它變長，縫的時候再抽褶縮回袖襱的長度。`,
        why: '抽褶的布量 = 多出來的長度。想讓袖山鼓起來，就要先在紙型上把袖山弄長。切開展開，就是在不改變袖口的情況下，把袖山變長的方法。',
        proTip: '這種袖子袖口依然合手臂，所以叫「保留袖口合身」。袖口要鬆的款式，請看下一課袖口澎袖。',
        shapes: [
          path('s1-cap', origCap, 'structure', { accent: 'amber', strokeWidth: 1.5, transient: true, duration: 1.6 }),
          text('s1-t', pt(s.frontHalfWidth + 1.5 * k, 1.5), '袖山弧線', { accent: 'amber', anchor: 'start', delay: 1.0 }),
        ],
      },
      {
        id: 'step-2-length',
        stepNumber: 2,
        title: '決定袖長：畫成短袖',
        formula: `袖長 = 袖山高 + 5 = ${fmt(Ls)} cm`,
        action: `澎袖最常做成短袖。從袖幅線往下量 5 cm，畫一條水平線，這就是新的袖口。袖山點到袖口的長度是 ${fmt(capH)} + 5 = ${fmt(Ls)} cm。袖幅線下 5 cm 是常用的參考值，想長一點短一點都可以。`,
        why: '袖子越短，袖山占整片袖子的比例越大，澎起來的樣子越明顯。如果袖子很長，澎度會往下垂，變成另一種袖型。',
        proTip: '袖長是設計值，不是固定公式。先決定好長度再展開，因為展開之後袖口的位置會被牽動，不好再改。',
        shapes: [
          path('s2-cuff', L(wB, wF), 'structure', { accent: 'indigo', transient: true, duration: 1.0 }),
          path('s2-seam-b', L(s.backUnderarm, wB), 'structure', { accent: 'indigo', transient: true, delay: 0.8, duration: 0.6 }),
          path('s2-seam-f', L(s.frontUnderarm, wF), 'structure', { accent: 'indigo', transient: true, delay: 1.2, duration: 0.6 }),
          dim('s2-dim', pt(s.frontHalfWidth + 3, 0), pt(s.frontHalfWidth + 3, Ls), `${fmt(Ls)}`, { orientation: 'vertical', offset: { dx: 1.3 * k, dy: 0 }, accent: 'amber', delay: 1.5 }),
        ],
      },
      {
        id: 'step-3-cuts',
        stepNumber: 3,
        title: '畫 4 條切線',
        formula: `把袖幅平分成 ${NCUT + 1} 份，畫 ${NCUT} 條垂直線`,
        action: `袖幅是 ${fmt(s.sleeveWidth)} cm，平分成 5 份，每份約 ${fmt(s.sleeveWidth / 5)} cm。從袖山曲線往下，畫 4 條垂直的切線，一直畫到袖口線。袖中心線附近的那一片，等一下不會動。`,
        why: '切線越多，展開後袖山越圓順，但紙型也越難操作。初學者用 4 條就夠了。切線要垂直於袖口，因為這樣每一片展開後，各自的布紋方向才不會歪。',
        proTip: '切線之間的距離要平均，這樣抽褶才會均勻。不要把切線畫在合印附近，那裡要保持平整。',
        shapes: [
          path('s3-cuff', L(wB, wF), 'construction', { dashArray: DASH, duration: 0.6 }),
          ...cutLinesD(plan).map((d, i) => path(`s3-cut-${i}`, d, 'construction', { accent: 'indigo', dashArray: DASH, delay: 0.5 + i * 0.5, duration: 0.6 })),
        ],
      },
      {
        id: 'step-4-hinge',
        stepNumber: 4,
        title: '沿切線剪開，袖口端不剪斷',
        formula: '袖口端留一點點相連，當作轉動的軸',
        action: '沿著 4 條切線，從袖山往下剪，剪到快到袖口線的地方停下來，留大約 0.2 cm 不剪斷。袖口那一點就是軸心，每一片會繞著它轉。',
        why: '軸心留在袖口，袖口寬度就不會改變。展開的量全部集中在袖山，這就是「袖山澎袖」和其他澎袖的差別。',
        proTip: '用紙實際操作時，不要真的剪斷。留一點連著，紙片才不會亂跑，也比較好對位。',
        shapes: [
          ...plan.strips.slice(1).map((st, i) => point(`s4-hinge-${i}`, st.botL, '', { accent: 'amber', delay: i * 0.3 })),
          text('s4-t', pt(plan.strips[1].botL.x, Ls + 2.2 * k), '軸心（袖口端）', { accent: 'amber', anchor: 'middle', delay: 1.0 }),
        ],
      },
      {
        id: 'step-5-spread',
        stepNumber: 5,
        title: '把袖山往兩邊打開',
        formula: `每條切線打開約 ${THETA}°，袖山端約 ${fmt(perCut)} cm`,
        action: `中間那一片不動。往兩邊，每一片都繞著袖口的軸心轉，每條切線打開約 ${THETA}°。看動畫：袖山這一端張開約 ${fmt(perCut)} cm，4 條加起來共 ${fmt(topGap)} cm。每片之間的空隙，要用紙墊在下面貼好。`,
        why: '打開的角度越大，袖山變得越長，抽褶越多、袖子越澎。因為每片繞袖口轉，越外側的片轉得越多，整片袖子自然呈現扇形。',
        proTip: `想要澎一點就把角度加大，輕輕澎就減小。常見做法是用碎布先抽褶試試看，再決定要打開多少。`,
        shapes: [
          ...spreadShapes(plan, 's5'),
          text('s5-t', pt(0, Ls + 3.2 * k), `每條切線打開約 ${THETA}°`, { accent: 'amber', anchor: 'middle', delay: 3.0 }),
        ],
      },
      {
        id: 'step-6-cap',
        stepNumber: 6,
        title: '抬高袖山，畫順新的袖山弧線',
        formula: `袖山點往上抬高 ${LIFT} cm`,
        action: `袖山點往上抬高 ${LIFT} cm，兩邊逐漸降到 0。把新的袖山點和每一片的上緣用圓順的曲線連起來，兩端接到新的腋下點。這條新弧線長 ${fmt(newCap.length)} cm，比原來的袖襱 ${fmt(s.totalAH)} cm 長很多。`,
        why: '只展開不抬高，袖山上緣會是平的，抽褶之後只會往兩邊攤開，不會往上蓬起來。抬高之後，布才有往上鼓的空間，形狀像個小球。',
        proTip: `抬高量 ${LIFT} cm 是參考值，常見範圍大約 2～4 cm。布料越軟，抬高越多越好看；布料硬挺，抬高太多會撐不起來。`,
        shapes: [
          path('s6-cap', newCap.d, 'structure', { accent: 'indigo', strokeWidth: 1.3, duration: 2.0 }),
          dim('s6-lift', pt(0, 0), pt(0, -LIFT), `${LIFT}`, { orientation: 'vertical', offset: { dx: 1.6 * k, dy: 0 }, accent: 'amber', delay: 1.6 }),
          point('s6-ua-b', UB, '新腋下點', { accent: 'amber', labelOffset: { dx: -0.6 * k, dy: 1.8 * k }, anchor: 'end', delay: 1.0 }),
          point('s6-ua-f', UF, '新腋下點', { accent: 'amber', labelOffset: { dx: 0.6 * k, dy: 1.8 * k }, anchor: 'start', delay: 1.0 }),
        ],
      },
      {
        id: 'step-7-seam',
        stepNumber: 7,
        title: '畫袖下線和袖口線',
        formula: '袖下線：新腋下點 → 原袖口兩端',
        action: '袖口的位置完全不動，還是原來那兩個點。從新的腋下點，用直線連到袖口的兩端，這就是前、後袖下線。最後把袖口線畫成水平直線。',
        why: '展開之後袖山變寬了，但袖口沒有變。所以袖子整體變成上寬下窄的梯形，這就是澎袖看起來鼓鼓的原因。',
        proTip: '前、後袖下線的長度要量一下，必須一樣長，縫合時才不會一邊多一邊少。',
        shapes: [
          path('s7-seam-b', L(UB, wB), 'structure', { accent: 'indigo', duration: 1.0 }),
          path('s7-seam-f', L(UF, wF), 'structure', { accent: 'indigo', delay: 0.8, duration: 1.0 }),
          path('s7-cuff', L(wB, wF), 'structure', { accent: 'indigo', delay: 1.6, duration: 1.0 }),
          text('s7-t', pt(0, Ls + 3.2 * k), `袖口 ${fmt(s.sleeveWidth)} cm（不變）`, { accent: 'slate', anchor: 'middle', delay: 2.0 }),
        ],
      },
      {
        id: 'step-8-gather',
        stepNumber: 8,
        title: '標出抽褶的起點和終點',
        formula: `腋下各留 ${fmt(flat)} cm 平縫，中間抽褶`,
        action: `從左右兩個新腋下點，沿著袖山弧線各量 ${fmt(flat)} cm（和身片前袖襱下段一樣長），做抽褶的起點和終點記號。這兩點中間的弧線長 ${fmt(gatherLen)} cm，要抽縮到和身片袖襱同樣的長度，要縮成原來的約 ${Math.round(100 / gatherRatio)}%。`,
        why: '腋下那一段要和身片等長縫合，不能抽褶，否則腋下會變厚、手臂抬不起來。抽褶只放在上半圈，也就是肩膀包住的地方。',
        proTip: '抽褶的兩端要各車一道粗針腳，兩條線一起拉。起點、終點的記號一定要剪出小剪口，抽褶時才知道停在哪裡。',
        shapes: [
          path('s8-gather', gatherD, 'structure', { accent: 'amber', strokeWidth: 1.8, duration: 1.6 }),
          point('s8-start', gStart, '起點', { accent: 'amber', labelOffset: { dx: -0.8 * k, dy: -0.9 * k }, anchor: 'end', delay: 1.0 }),
          point('s8-end', gEnd, '終點', { accent: 'amber', labelOffset: { dx: 0.8 * k, dy: -0.9 * k }, anchor: 'start', delay: 1.4 }),
          text('s8-t', pt(0, -LIFT - 2.8 * k), `抽褶 ${fmt(gatherLen)} cm`, { accent: 'amber', anchor: 'middle', weight: 'semibold', delay: 1.8 }),
        ],
      },
      {
        id: 'step-9-marks',
        stepNumber: 9,
        title: '加合印、袖山點和布紋線',
        formula: '前合印 1 個，後合印 2 個，袖山點 1 個',
        action: '在抽褶起點、終點的位置剪出合印：前面剪 1 個，後面剪 2 個。袖山最高點也剪一個口，縫的時候對準肩線。最後在袖中心線上畫布紋線，上下各畫一個箭頭。',
        why: '前後合印的數量不同，是為了讓你縫的時候不會把前後弄反。布紋線要和袖中心線平行，袖子才不會扭向一邊。',
        proTip: '澎袖的布要用有點挺度的布，才撐得起來。布紋線要順著原來的袖中心線，不要跟著展開後的片子歪掉。',
        shapes: [
          ...notchTick('s9-nb', newCap.pts, flat, 1, 0.9, 2, 0),
          ...notchTick('s9-nf', newCap.pts, newCap.length - flat, 1, 0.9, 1, 0.5),
          path('s9-top', L(pt(0, -LIFT), pt(0, -LIFT + 0.9)), 'structure', { accent: 'amber', strokeWidth: 1.2, delay: 1.0, duration: 0.3 }),
          text('s9-top-t', pt(0, -LIFT - 1.2 * k), '袖山點', { accent: 'slate', anchor: 'middle', delay: 1.2 }),
          ...grainLine('s9-grain', 0, 4, Ls - 2, k, 1.4),
        ],
      },
      {
        id: 'step-10-finish',
        stepNumber: 10,
        title: '完成：袖山澎袖',
        formula: `袖口 ${fmt(s.sleeveWidth)} cm，袖山弧線 ${fmt(newCap.length)} cm`,
        action: `用粗線描出完成的外框：袖口 ${fmt(s.sleeveWidth)} cm，袖長 ${fmt(Ls)} cm，袖山弧線 ${fmt(newCap.length)} cm。標上「袖片」、前、後、合印和布紋線。縫製時，把抽褶段抽縮到 ${fmt(s.totalAH - 2 * flat)} cm，再縫到袖襱上。`,
        why: '紙型上的袖山比袖襱長很多，是故意的。抽褶就是用這些多出來的長度做出澎度。',
        proTip: '紙型完成後，一定要用碎布先抽褶、別在人台上看看。如果太澎或不夠澎，回到展開角度和抬高量去調整。',
        shapes: [
          path('s10-outline', outline, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 3.0 }),
          text('s10-label', pt(-4.5, Ls * 0.55), '袖片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 2.6 }),
          text('s10-front', pt(s.frontHalfWidth * 0.7, Ls * 0.55 + 3 * k), '前', { anchor: 'middle', accent: 'slate', delay: 2.8 }),
          text('s10-back', pt(-s.backHalfWidth * 0.7, Ls * 0.55 + 3 * k), '後', { anchor: 'middle', accent: 'slate', delay: 2.8 }),
          ...notchTick('s10-nb', newCap.pts, flat, 1, 0.9, 2, 2.4),
          ...notchTick('s10-nf', newCap.pts, newCap.length - flat, 1, 0.9, 1, 2.4),
          ...grainLine('s10-grain', 0, 4, Ls - 2, k, 2.6),
        ],
      },
    ],
  };
}

const lesson: LessonModule = { id: '5-6', paramKeys: ['B', 'BL', 'W', 'SL'], build };
export default lesson;
