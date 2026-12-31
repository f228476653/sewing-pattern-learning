import type { LessonModule, PatternDraft } from '../types/pattern';
import { DASH, L, continuePath, dim, fmt, path, point, pt, reverseSegs, segsToPath, text } from './kit';
import {
  allSpreadPts,
  applyTf,
  boundsOf,
  capPolyline,
  computeSleeveGeometry,
  cutLinesD,
  gapTotal,
  grainLine,
  notchTick,
  planSpread,
  polyLength,
  sleeveUnderlay,
  smoothCurve,
  spreadShapes,
} from './_unit5a';

/** 5-7 袖口澎袖：袖山不變，切線從袖口展開，袖口抽褶（或收進袖口布） */
function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const s = computeSleeveGeometry(params);
  const Ls = s.elbowY; // 肘長（設計值）
  const NCUT = 4;
  const THETA = 7; // 每條切線打開角度（參考值）
  const plan = planSpread(s, NCUT, Ls, 'top', THETA);
  const botGap = gapTotal(plan, 'bottom');
  const perCut = botGap / NCUT;

  const CB = applyTf(plan.tfs[0], plan.strips[0].botL);
  const CF = applyTf(plan.tfs[NCUT], plan.strips[NCUT].botR);
  const botMids = plan.strips.map((st, j) => applyTf(plan.tfs[j], pt((st.botL.x + st.botR.x) / 2, st.botL.y)));
  const hem = smoothCurve([CB, ...botMids, CF]);
  const lowest = Math.max(...hem.pts.map((p) => p.y));
  const ends = Math.min(CB.y, CF.y);
  const sag = lowest - ends;
  const cuffRatio = hem.length / s.sleeveWidth;

  const cap = capPolyline(s);
  const flat = s.frontNotchLength;
  const capLen = polyLength(cap);
  const origCap = `${segsToPath(reverseSegs(s.backCap))} ${continuePath(s.frontCap)}`;
  const outline = `${L(s.backUnderarm, CB)} ${continuePath(hem.segs)} ${L(CF, s.frontUnderarm).replace(/^M [\d.-]+ [\d.-]+ /, '')} ${continuePath(reverseSegs(s.frontCap))} ${continuePath(s.backCap)} Z`;

  const vb = boundsOf([...allSpreadPts(plan), ...hem.pts, pt(0, -3), pt(0, Ls + 6), pt(-s.backHalfWidth - 6, 0), pt(s.frontHalfWidth + 6, 0)], 5);
  const k = Math.max(1, vb.width / 63);
  const wB = pt(-s.backHalfWidth, Ls);
  const wF = pt(s.frontHalfWidth, Ls);

  return {
    viewBox: vb,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '袖長（肘長）', formula: 'SL/2 + 2.5（到袖肘線）', value: `${fmt(Ls)} cm` },
      { label: '切線', formula: '袖山到袖口，平均分開', value: `${NCUT} 條` },
      { label: '每條打開', formula: '參考角度', value: `${THETA}°（袖口約 ${fmt(perCut)} cm）` },
      { label: '新袖口弧線', formula: '量新弧線', value: `${fmt(hem.length)} cm` },
      { label: '袖口倍率', formula: '新袖口 ÷ 原袖口', value: `約 ${fmt(cuffRatio)} 倍` },
      { label: '袖山弧線', formula: '不變', value: `${fmt(s.capLength)} cm` },
    ],
    base: sleeveUnderlay(s, Ls + 3),
    steps: [
      {
        id: 'step-1-idea',
        stepNumber: 1,
        title: '袖山不動，澎度放在袖口',
        formula: '袖口澎袖 = 袖口變寬，袖山保持原樣',
        action: `淡淡的線是袖原型。這一課的袖子，袖山弧線 ${fmt(s.capLength)} cm 完全不改，直接縫到袖襱上，縫法和普通袖子一樣。要改的是袖口：把袖口展開變寬，再抽褶收進袖口布或鬆緊帶。`,
        why: '袖山沒有改，袖子和肩膀的關係就和原型一樣，穿起來很服貼，手臂活動也不受影響。澎度在袖口，會自然垂下來，形狀柔和。',
        proTip: '袖口澎袖常見在襯衫、洋裝的長袖和七分袖。用薄、軟、會垂的布料最好看。',
        shapes: [
          path('s1-cuff', L(wB, wF), 'structure', { accent: 'amber', strokeWidth: 1.5, transient: true, duration: 1.2 }),
          text('s1-t', pt(0, Ls + 2.2 * k), '袖口要展開', { accent: 'amber', anchor: 'middle', delay: 0.8 }),
        ],
      },
      {
        id: 'step-2-length',
        stepNumber: 2,
        title: '決定袖長：到袖肘線',
        formula: `袖長 = SL/2 + 2.5 = ${fmt(Ls)} cm`,
        action: `這次畫到袖肘線的長度，是肘長。袖肘線離袖山點 ${fmt(Ls)} cm。在袖肘線畫出新的袖口，兩邊用直線從腋下點垂直連下來。想做長袖或七分袖，只要把袖長改掉就可以，後面步驟都一樣。`,
        why: '袖口澎袖的袖口會往下垂，所以袖子要夠長，澎度才看得出來。太短的袖子，澎度只會堆在手臂上。',
        proTip: '袖長是設計值。如果要在袖口收緊，記得多加 2～3 cm 的長度，讓布可以垂下來，這叫「垂墜量」。',
        shapes: [
          path('s2-cuff', L(wB, wF), 'structure', { accent: 'indigo', transient: true, duration: 1.0 }),
          path('s2-seam-b', L(s.backUnderarm, wB), 'structure', { accent: 'indigo', transient: true, delay: 0.8, duration: 0.8 }),
          path('s2-seam-f', L(s.frontUnderarm, wF), 'structure', { accent: 'indigo', transient: true, delay: 1.2, duration: 0.8 }),
          dim('s2-dim', pt(s.frontHalfWidth + 3, 0), pt(s.frontHalfWidth + 3, Ls), `${fmt(Ls)}`, { orientation: 'vertical', offset: { dx: 1.3 * k, dy: 0 }, accent: 'amber', delay: 1.5 }),
        ],
      },
      {
        id: 'step-3-cuts',
        stepNumber: 3,
        title: '畫 4 條切線',
        formula: `袖幅平分成 ${NCUT + 1} 份，畫 ${NCUT} 條垂直線`,
        action: `把袖幅 ${fmt(s.sleeveWidth)} cm 平分成 5 份，每份約 ${fmt(s.sleeveWidth / 5)} cm。從袖山曲線往下畫 4 條垂直線，畫到袖口線。`,
        why: '切線平均分開，袖口展開後，每一片的寬度才會一樣，抽褶的皺褶大小也比較均勻。',
        proTip: '切線要和袖口線垂直，並且通過袖山曲線，不要畫在合印的位置上，以免合印被打亂。',
        shapes: [
          path('s3-cuff', L(wB, wF), 'construction', { dashArray: DASH, duration: 0.6 }),
          ...cutLinesD(plan).map((d, i) => path(`s3-cut-${i}`, d, 'construction', { accent: 'indigo', dashArray: DASH, delay: 0.5 + i * 0.5, duration: 0.6 })),
        ],
      },
      {
        id: 'step-4-hinge',
        stepNumber: 4,
        title: '沿切線剪開，袖山端不剪斷',
        formula: '袖山端留一點點相連，當作轉動的軸',
        action: '沿著 4 條切線從袖口往上剪，剪到袖山曲線前 0.2 cm 停下。袖山曲線上這一點就是軸心，每一片會繞著它轉動。',
        why: '軸心在袖山，袖山弧線的長度就不會改變，袖子和袖襱還是對得上。展開的量全部跑到袖口。',
        proTip: '和袖山澎袖相反：這裡軸心在上面，張開的在下面。只要記得「軸心那端不變」就不會搞錯。',
        shapes: [
          ...plan.strips.slice(1).map((st, i) => point(`s4-hinge-${i}`, st.topL, '', { accent: 'amber', delay: i * 0.3 })),
          text('s4-t', pt(0, -1.8 * k), '軸心在袖山', { accent: 'amber', anchor: 'middle', delay: 1.0 }),
        ],
      },
      {
        id: 'step-5-spread',
        stepNumber: 5,
        title: '把袖口往兩邊打開',
        formula: `每條切線打開約 ${THETA}°，袖口約 ${fmt(perCut)} cm`,
        action: `中間那一片不動。往兩邊，每一片繞著袖山的軸心轉，每條切線打開約 ${THETA}°。看動畫：每條切線在袖口張開約 ${fmt(perCut)} cm，4 條共增加 ${fmt(botGap)} cm。空隙處墊紙貼好。`,
        why: '袖口離軸心很遠，所以同樣的角度，在袖口張得特別大。越往外側的片，轉得越多，整片袖子變成扇形。',
        proTip: '想要袖口更澎，就把角度加大，或是增加切線。常見的做法是先用碎布在手臂上試抽褶，再決定。',
        shapes: [
          ...spreadShapes(plan, 's5'),
          text('s5-t', pt(0, Ls + 5.5 * k), `每條切線打開約 ${THETA}°`, { accent: 'amber', anchor: 'middle', delay: 3.0 }),
        ],
      },
      {
        id: 'step-6-hem',
        stepNumber: 6,
        title: '把袖口畫成圓順的弧線',
        formula: '袖口線要和每一片的布紋線垂直',
        action: `展開後，每一片的袖口都是斜的，連起來像鋸齒。把每片袖口的中間點用圓順的曲線連起來，兩端接到最外側的袖口角。畫好的弧線長 ${fmt(hem.length)} cm，中間比兩端低約 ${fmt(sag)} cm，這就是袖口的下垂量。`,
        why: '袖子垂下來的時候，布紋是垂直往下的。袖口線如果不和布紋垂直，抽褶後袖口會歪斜、一邊長一邊短。畫成弧線，兩邊翹起的地方自然會補平。',
        proTip: '弧線不要有折角。畫完用手摸一遍，如果有凹凸，用曲線板重新修順。',
        shapes: [
          path('s6-hem', hem.d, 'structure', { accent: 'indigo', strokeWidth: 1.3, duration: 2.0 }),
          ...botMids.map((p, i) => point(`s6-m-${i}`, p, '', { accent: 'amber', delay: 0.3 + i * 0.2 })),
          dim('s6-sag', pt(CF.x + 2, ends), pt(CF.x + 2, lowest), `${fmt(sag)}`, { orientation: 'vertical', offset: { dx: 1.3 * k, dy: 0 }, accent: 'amber', delay: 1.8 }),
        ],
      },
      {
        id: 'step-7-seam',
        stepNumber: 7,
        title: '畫袖下線，袖山照原樣描',
        formula: '袖下線：原腋下點 → 新袖口兩端',
        action: '袖山弧線不改，沿著原來的線描一次。從原來的前、後腋下點，用直線連到新袖口弧線的兩端，這就是前、後袖下線。兩條袖下線的長度要一樣，量一下。',
        why: '袖山的腋下點不動，袖子才能和原來的袖襱對得起來。只有袖口變寬，所以袖下線會往外斜。',
        proTip: '如果兩條袖下線長度差很多，通常是展開時某一片轉的角度不一樣，回頭檢查每片的角度。',
        shapes: [
          path('s7-cap', origCap, 'structure', { accent: 'indigo', duration: 1.6 }),
          path('s7-seam-b', L(s.backUnderarm, CB), 'structure', { accent: 'indigo', delay: 1.4, duration: 1.0 }),
          path('s7-seam-f', L(s.frontUnderarm, CF), 'structure', { accent: 'indigo', delay: 2.0, duration: 1.0 }),
        ],
      },
      {
        id: 'step-8-cuff',
        stepNumber: 8,
        title: '袖口怎麼收：抽褶接袖口布',
        formula: '袖口布長 = 手腕圍 + 鬆份（依款式決定）',
        action: `新袖口弧線有 ${fmt(hem.length)} cm，是原袖口 ${fmt(s.sleeveWidth)} cm 的 ${fmt(cuffRatio)} 倍。整圈袖口都要抽褶，縮到袖口布的長度。袖口布長度要自己量：手腕圍加上鬆份，要讓手能穿過去。`,
        why: '袖口抽褶的目的，是把多出來的布收進手腕。袖口布的長度如果太小，手穿不過去；太大，澎度就收不住。',
        proTip: '袖口布的鬆份各家做法不同，先用軟尺繞手腕試一試。如果袖口要開衩，可以讓袖口布小一點，用釦子扣。',
        shapes: [
          path('s8-hem', hem.d, 'structure', { accent: 'amber', strokeWidth: 1.8, duration: 1.6 }),
          text('s8-t', pt(0, lowest + 2.6 * k), `整圈抽褶 ${fmt(hem.length)} cm`, { accent: 'amber', anchor: 'middle', weight: 'semibold', delay: 1.4 }),
        ],
      },
      {
        id: 'step-9-marks',
        stepNumber: 9,
        title: '加合印、袖山點和布紋線',
        formula: '前合印 1 個，後合印 2 個',
        action: `袖山和原型一樣：從腋下點沿袖山弧線量 ${fmt(flat)} cm，前面剪 1 個合印，後面剪 2 個合印。袖山最高點剪一個口。最後在袖中心線畫布紋線，上下各一個箭頭。`,
        why: '袖山沒有改，所以合印和吃勢都和袖原型一樣，縫在袖襱上要有適量的吃縫。布紋線要平行於袖中心線，袖子垂下來才會正。',
        proTip: '袖口抽褶的袖子，布紋線一定要照中心線畫，不要跟著展開的扇形歪。歪了，袖口會一邊長一邊短。',
        shapes: [
          ...notchTick('s9-nb', cap, flat, 1, 0.9, 2, 0),
          ...notchTick('s9-nf', cap, capLen - flat, 1, 0.9, 1, 0.5),
          path('s9-top', L(pt(0, 0), pt(0, 0.9)), 'structure', { accent: 'amber', strokeWidth: 1.2, delay: 1.0, duration: 0.3 }),
          ...grainLine('s9-grain', 0, 4, Ls - 3, k, 1.2),
        ],
      },
      {
        id: 'step-10-finish',
        stepNumber: 10,
        title: '完成：袖口澎袖',
        formula: `袖長 ${fmt(Ls)} cm，新袖口 ${fmt(hem.length)} cm`,
        action: `用粗線描出完成的外框：袖山弧線 ${fmt(s.capLength)} cm（不變），袖長 ${fmt(Ls)} cm，袖口弧線 ${fmt(hem.length)} cm。標上「袖片」、前、後、合印和布紋線。`,
        why: '袖山和袖襱對得上，袖口又有足夠的布量，這樣的袖子穿起來既合身又有澎度。',
        proTip: '紙型完成後先用薄布做樣衣。袖口垂下來的量，只有真的穿上才看得出來，可以再微調袖長。',
        shapes: [
          path('s10-outline', outline, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 3.0 }),
          text('s10-label', pt(-5, Ls * 0.5), '袖片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 2.6 }),
          text('s10-front', pt(s.frontHalfWidth * 0.7, Ls * 0.5), '前', { anchor: 'middle', accent: 'slate', delay: 2.8 }),
          text('s10-back', pt(-s.backHalfWidth * 0.7, Ls * 0.5), '後', { anchor: 'middle', accent: 'slate', delay: 2.8 }),
          ...notchTick('s10-nb', cap, flat, 1, 0.9, 2, 2.4),
          ...notchTick('s10-nf', cap, capLen - flat, 1, 0.9, 1, 2.4),
          ...grainLine('s10-grain', 0, 4, Ls - 3, k, 2.6),
        ],
      },
    ],
  };
}

const lesson: LessonModule = { id: '5-7', paramKeys: ['B', 'BL', 'W', 'SL'], build };
export default lesson;
