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

/** 5-8 波浪袖：袖山不變，多條切線從袖口放射展開，不抽褶，袖口自然垂出波浪 */
function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const s = computeSleeveGeometry(params);
  const Ls = s.capHeight + 10; // 袖幅線下 10 cm 的短袖（設計值）
  const NCUT = 6;
  const THETA = 6; // 每條切線打開角度（參考值）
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
  const ratio = hem.length / s.sleeveWidth;
  const seamB = Math.hypot(CB.x - s.backUnderarm.x, CB.y - s.backUnderarm.y);
  const seamF = Math.hypot(CF.x - s.frontUnderarm.x, CF.y - s.frontUnderarm.y);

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
      { label: '袖長（短袖）', formula: '袖幅線下 10 cm（設計值）', value: `${fmt(Ls)} cm` },
      { label: '切線', formula: '袖山到袖口，平均分開', value: `${NCUT} 條` },
      { label: '每條打開', formula: '參考角度', value: `${THETA}°（袖口約 ${fmt(perCut)} cm）` },
      { label: '新袖口弧線', formula: '量新弧線', value: `${fmt(hem.length)} cm` },
      { label: '袖口倍率', formula: '新袖口 ÷ 原袖口', value: `約 ${fmt(ratio)} 倍` },
      { label: '袖山弧線', formula: '不變', value: `${fmt(s.capLength)} cm` },
    ],
    base: sleeveUnderlay(s, Ls + 3),
    steps: [
      {
        id: 'step-1-idea',
        stepNumber: 1,
        title: '波浪袖和澎袖有什麼不同',
        formula: '波浪袖 = 袖口展開變寬，但不抽褶',
        action: `淡淡的線是袖原型。波浪袖和袖口澎袖一樣，袖山 ${fmt(s.capLength)} cm 不改、袖口展開。不同的是：波浪袖不抽褶，展開的布讓它自然垂下來，在袖口形成一個一個的波浪。`,
        why: '抽褶是把多的布縮起來；波浪袖是讓多的布垂出去。布垂下來的時候，會自己折出一道一道波浪，所以展開量越大，波浪越多。',
        proTip: '波浪袖要用軟、垂的布，像雪紡、縐布。硬挺的布料垂不出波浪，會變成一片喇叭形。',
        shapes: [
          path('s1-cuff', L(wB, wF), 'structure', { accent: 'amber', strokeWidth: 1.5, transient: true, duration: 1.2 }),
          text('s1-t', pt(0, Ls + 2.2 * k), '袖口要放射展開', { accent: 'amber', anchor: 'middle', delay: 0.8 }),
        ],
      },
      {
        id: 'step-2-length',
        stepNumber: 2,
        title: '決定袖長：畫成短袖',
        formula: `袖長 = 袖山高 + 10 = ${fmt(Ls)} cm`,
        action: `從袖幅線往下量 10 cm，畫一條水平線當袖口。袖山點到袖口是 ${fmt(s.capHeight)} + 10 = ${fmt(Ls)} cm。10 cm 是常用的參考值。再從腋下點垂直往下，畫到袖口線。`,
        why: '波浪袖展開之後，袖口會比原來寬很多。袖子太長，波浪會蓋住手，也容易沾到東西。短袖到肘上是最常見的長度。',
        proTip: '袖長可以依喜好改。袖子越長、展開量越大，波浪越有份量，用布也越多。',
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
        title: '畫 6 條切線，平均分開',
        formula: `袖幅平分成 ${NCUT + 1} 份，畫 ${NCUT} 條垂直線`,
        action: `把袖幅 ${fmt(s.sleeveWidth)} cm 平分成 7 份，每份約 ${fmt(s.sleeveWidth / 7)} cm。從袖山曲線往下畫 6 條垂直線到袖口線。中間那一片會是不動的。`,
        why: '波浪袖的切線要比澎袖多。切線越多，袖口弧線越圓順；切線太少，袖口會變成一個一個的角。',
        proTip: '等分展開法的重點是「每一份一樣大、每次打開的角度一樣」。這樣袖口的波浪才會左右對稱、大小一致。',
        shapes: [
          path('s3-cuff', L(wB, wF), 'construction', { dashArray: DASH, duration: 0.6 }),
          ...cutLinesD(plan).map((d, i) => path(`s3-cut-${i}`, d, 'construction', { accent: 'indigo', dashArray: DASH, delay: 0.4 + i * 0.35, duration: 0.5 })),
        ],
      },
      {
        id: 'step-4-hinge',
        stepNumber: 4,
        title: '沿切線剪開，袖山端不剪斷',
        formula: '袖山端留一點點相連，當作轉動的軸',
        action: '沿著 6 條切線從袖口往上剪，剪到袖山曲線前 0.2 cm 停下。袖山曲線上的這一點是軸心，每一片繞著它轉。',
        why: '軸心在袖山，袖山弧線長度不變，所以袖子還是能縫上原本的袖襱。',
        proTip: '紙片轉動時，用手指壓住軸心的位置，其他地方自然會張開，不用硬拉。',
        shapes: [
          ...plan.strips.slice(1).map((st, i) => point(`s4-hinge-${i}`, st.topL, '', { accent: 'amber', delay: i * 0.2 })),
          text('s4-t', pt(0, -1.8 * k), '軸心在袖山', { accent: 'amber', anchor: 'middle', delay: 1.0 }),
        ],
      },
      {
        id: 'step-5-spread',
        stepNumber: 5,
        title: '放射展開：每條切線打開同樣的角度',
        formula: `每條切線打開約 ${THETA}°，袖口約 ${fmt(perCut)} cm`,
        action: `中間那一片不動，往兩邊，每一片繞著袖山的軸心轉，每條切線打開約 ${THETA}°。看動畫：每條切線在袖口張開約 ${fmt(perCut)} cm，6 條共增加 ${fmt(botGap)} cm。`,
        why: '每次打開同樣的角度，袖子就會像扇子一樣散開，波浪才會均勻。角度越大，袖口越寬，波浪也越深。',
        proTip: `角度可以改：每條 3° 是輕輕的小波浪，每條 10° 就是很大的喇叭形。${THETA}° 是常用的中間值。`,
        shapes: [
          ...spreadShapes(plan, 's5'),
          text('s5-t', pt(0, Ls + 5.5 * k), `每條切線打開約 ${THETA}°`, { accent: 'amber', anchor: 'middle', delay: 4.2 }),
        ],
      },
      {
        id: 'step-6-hem',
        stepNumber: 6,
        title: '把袖口畫成圓順的弧線',
        formula: '袖口線要和每一片的布紋線垂直',
        action: `展開後的袖口像鋸齒。把每片袖口的中間點，用圓順的曲線連起來，兩端接到最外側的袖口角。弧線長 ${fmt(hem.length)} cm，是原袖口 ${fmt(s.sleeveWidth)} cm 的 ${fmt(ratio)} 倍。`,
        why: '袖子垂下來時，每一片的布紋都是往下的。袖口和布紋垂直，下襬才會平順；有折角的地方，布會往下拉出尖角，很不好看。',
        proTip: '弧線畫完後，用手沿著線摸一遍。如果有凹凸，用曲線板重新修順。',
        shapes: [
          path('s6-hem', hem.d, 'structure', { accent: 'indigo', strokeWidth: 1.3, duration: 2.0 }),
          ...botMids.map((p, i) => point(`s6-m-${i}`, p, '', { accent: 'amber', delay: 0.3 + i * 0.15 })),
        ],
      },
      {
        id: 'step-7-seam',
        stepNumber: 7,
        title: '畫袖下線，袖山照原樣描',
        formula: '袖下線：原腋下點 → 新袖口兩端',
        action: '袖山弧線不改，沿著原來的線描一次。從原來的前、後腋下點，用直線連到新袖口弧線的兩端，就是前、後袖下線。',
        why: '腋下點不動，袖子才能對上袖襱。只有袖口變寬，所以袖下線往外斜。',
        proTip: '袖下線連好後，兩條要一樣長。長度差太多，表示展開時某幾片的角度不一樣。',
        shapes: [
          path('s7-cap', origCap, 'structure', { accent: 'indigo', duration: 1.6 }),
          path('s7-seam-b', L(s.backUnderarm, CB), 'structure', { accent: 'indigo', delay: 1.4, duration: 1.0 }),
          path('s7-seam-f', L(s.frontUnderarm, CF), 'structure', { accent: 'indigo', delay: 2.0, duration: 1.0 }),
        ],
      },
      {
        id: 'step-8-balance',
        stepNumber: 8,
        title: '檢查下襬長度是否平衡',
        formula: '前、後袖下線一樣長；袖口弧線高低差不要太大',
        action: `量一量：後袖下線 ${fmt(seamB)} cm，前袖下線 ${fmt(seamF)} cm，兩條要差不多長（差 0.5 cm 以內）。袖口弧線中間比兩端低 ${fmt(sag)} cm。如果高低差太大，波浪會在中間垂得很長、兩邊卻往上翹，要把袖口兩端往下補一點，讓弧線更平。`,
        why: '袖子放下來時，中間和兩側看起來的長度要差不多。兩側短太多，袖口兩端會往上翹，波浪就不是往下垂，而是往外翻。前後袖下線不一樣長，縫起來袖口會歪一邊。',
        proTip: '高低差沒有固定的標準，要看布料。越軟的布，垂下來時兩邊越容易被拉長，可以少補一點；越挺的布，要補多一點。',
        shapes: [
          dim('s8-sag', pt(CF.x + 2, ends), pt(CF.x + 2, lowest), `${fmt(sag)}`, { orientation: 'vertical', offset: { dx: 1.3 * k, dy: 0 }, accent: 'amber', delay: 0.2 }),
          dim('s8-sb', s.backUnderarm, CB, `${fmt(seamB)}`, { orientation: 'aligned', offset: { dx: -1.6 * k, dy: 0 }, accent: 'indigo', delay: 0.8 }),
          dim('s8-sf', s.frontUnderarm, CF, `${fmt(seamF)}`, { orientation: 'aligned', offset: { dx: 1.6 * k, dy: 0 }, accent: 'indigo', delay: 1.2 }),
        ],
      },
      {
        id: 'step-9-marks',
        stepNumber: 9,
        title: '加合印、袖山點和布紋線',
        formula: '前合印 1 個，後合印 2 個',
        action: `袖山和原型一樣：從腋下點沿袖山弧線量 ${fmt(flat)} cm，前面剪 1 個合印，後面剪 2 個。袖山最高點剪一個口。最後在袖中心線畫布紋線，上下各一個箭頭。`,
        why: '袖山沒改，合印也一樣，袖子縫上去要有一點吃縫量。布紋線順著袖中心線，波浪袖才會左右對稱地垂下。',
        proTip: '波浪袖的袖口展開很多，裁布時容易歪。布紋線一定要照著袖中心線畫，並對齊布的直紋。',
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
        title: '完成：波浪袖',
        formula: `袖長 ${fmt(Ls)} cm，袖口 ${fmt(hem.length)} cm`,
        action: `用粗線描出完成的外框：袖山弧線 ${fmt(s.capLength)} cm（不變），袖長 ${fmt(Ls)} cm，袖口弧線 ${fmt(hem.length)} cm。標上「袖片」、前、後、合印和布紋線。袖口可以用捲邊縫或滾邊處理。`,
        why: '袖口是一條長長的弧線，用捲邊縫最能保持輕盈。滾邊雖然比較挺，但容易讓波浪變硬。',
        proTip: '先用薄布做樣衣，看看波浪的深度。不夠就加大角度，太多就減小。',
        shapes: [
          path('s10-outline', outline, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 3.0 }),
          text('s10-label', pt(-4, Ls * 0.62), '袖片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 2.6 }),
          text('s10-front', pt(s.frontHalfWidth * 0.7, Ls * 0.62), '前', { anchor: 'middle', accent: 'slate', delay: 2.8 }),
          text('s10-back', pt(-s.backHalfWidth * 0.7, Ls * 0.62), '後', { anchor: 'middle', accent: 'slate', delay: 2.8 }),
          ...notchTick('s10-nb', cap, flat, 1, 0.9, 2, 2.4),
          ...notchTick('s10-nf', cap, capLen - flat, 1, 0.9, 1, 2.4),
          ...grainLine('s10-grain', 0, 4, Ls - 3, k, 2.6),
        ],
      },
    ],
  };
}

const lesson: LessonModule = { id: '5-8', paramKeys: ['B', 'BL', 'W', 'SL'], build };
export default lesson;
