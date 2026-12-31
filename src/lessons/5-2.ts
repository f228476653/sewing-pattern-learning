import type { LessonModule, PatternDraft, PatternShape } from '../types/pattern';
import {
  DASH,
  L,
  add,
  computeBodiceGeometry,
  continuePath,
  reverseSegs,
  dim,
  dist,
  fmt,
  lerp,
  mul,
  path,
  point,
  pt,
  segsToPath,
  sloperUnderlay,
  smooth,
  sub,
  text,
  unit,
  type Pt,
} from './kit';
import { grainLine, polyLength, sampleSegs } from './_unit5a';

/** 5-2 無袖型：腋下抬高、肩點內縮、重畫袖襱、做貼邊 */
function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const g = computeBodiceGeometry(params);
  const WL = params.BL;
  const RAISE = 1.5; // 腋下抬高（參考值 1～2）
  const SHIN = 1.5; // 肩點內縮（參考值 1～2.5）
  const FIT = 0.7; // 前袖襱內收（參考值 0.5～1）
  const FACING = 3.5; // 貼邊寬（參考值 3～4）

  // 褶口那一小段：把下段的起點拉到上段的終點，往腋下點逐漸放掉（示意胸褶已轉走）
  function bridgeLower(): Pt[] {
    const lo = sampleSegs(g.frontArmholeLower, 12);
    const delta = sub(g.bustDartUpper, g.G);
    return lo.map((p, i) => add(p, mul(delta, 1 - i / (lo.length - 1)))).slice(1);
  }
  // 舊袖襱（取樣點）
  const backOld = sampleSegs(g.backArmhole, 12);
  const frontOld = [...sampleSegs(g.frontArmholeUpper, 12), ...bridgeLower()];

  // 新端點
  const backU: Pt = add(g.sidePoint, pt(0, -RAISE));
  const frontU: Pt = add(g.sidePoint, pt(0, -RAISE));
  const backDir = unit(sub(g.backSP, g.backSNP));
  const frontDir = unit(sub(g.frontSP, g.frontSNP));
  const backSP2 = add(g.backSP, mul(backDir, -SHIN));
  const frontSP2 = add(g.frontSP, mul(frontDir, -SHIN));

  function warp(old: Pt[], sp2: Pt, u2: Pt, inward: Pt): Pt[] {
    const total = polyLength(old);
    const dSP = sub(sp2, old[0]);
    const dU = sub(u2, old[old.length - 1]);
    let acc = 0;
    return old.map((p, i) => {
      if (i > 0) acc += dist(p, old[i - 1]);
      const t = acc / total;
      const bump = Math.sin(Math.PI * t);
      return add(add(p, lerp(dSP, dU, t)), mul(inward, bump));
    });
  }
  const backNew = warp(backOld, backSP2, backU, pt(0, 0));
  const frontNew = warp(frontOld, frontSP2, frontU, pt(FIT, 0));
  const backNewD = smooth(backNew);
  const frontNewD = smooth(frontNew);
  const backLenOld = polyLength(backOld);
  const frontLenOld = polyLength(frontOld);
  const backLenNew = polyLength(backNew);
  const frontLenNew = polyLength(frontNew);

  // 貼邊：往身體內側偏移
  function offsetLine(pts: Pt[], centroid: Pt, w: number): Pt[] {
    return pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(pts.length - 1, i + 1)];
      const tan = unit(sub(b, a));
      let n = pt(-tan.y, tan.x);
      const ref = Math.abs(tan.y) > Math.abs(tan.x) ? pt(centroid.x - p.x, 0) : pt(0, 1);
      if (n.x * ref.x + n.y * ref.y < 0) n = mul(n, -1);
      return add(p, mul(n, w));
    });
  }
  const backCentroid = pt(g.sideX * 0.5, g.bustLineY + 8);
  const frontCentroid = pt((g.sideX + g.bodyWidth) / 2, g.bustLineY + 8);
  const backFacing = offsetLine(backNew, backCentroid, FACING);
  const frontFacing = offsetLine(frontNew, frontCentroid, FACING);
  const backFacingD = smooth(backFacing);
  const frontFacingD = smooth(frontFacing);

  const minX = -5;
  const minY = g.frontTopY - 5;
  const vb = { minX, minY, width: g.bodyWidth + 16 - minX + 5, height: WL - minY + 6 };
  const k = vb.width / 63;

  const backShoulder2 = L(g.backSNP, backSP2);
  const frontShoulder2 = L(g.frontSNP, frontSP2);
  const backOutline = `${segsToPath(g.backNeckCurve)} L ${backSP2.x.toFixed(2)} ${backSP2.y.toFixed(2)} ${smooth(backNew).replace(/^M [\d.-]+ [\d.-]+ /, '')} L ${g.sideX.toFixed(2)} ${WL} L 0 ${WL} L 0 0 Z`;
  const frontOutline = `${L(g.frontSNP, frontSP2)} ${smooth(frontNew).replace(/^M [\d.-]+ [\d.-]+ /, '')} L ${g.sideX.toFixed(2)} ${WL} L ${g.bodyWidth.toFixed(2)} ${WL} L ${g.bodyWidth.toFixed(2)} ${g.FNP.y.toFixed(2)} ${continuePath(reverseSegs(g.frontNeckCurve))}`;

  const highlight: PatternShape[] = [
    path('s1-back', segsToPath(g.backArmhole), 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true, duration: 1.0 }),
    path('s1-front-up', segsToPath(g.frontArmholeUpper), 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true, delay: 0.8, duration: 0.7 }),
    path('s1-front-lo', segsToPath(g.frontArmholeLower), 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true, delay: 1.4, duration: 0.7 }),
  ];

  return {
    viewBox: vb,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '腋下抬高', formula: '參考值 1～2 cm', value: `${fmt(RAISE)} cm` },
      { label: '肩點內縮', formula: '參考值 1～2.5 cm', value: `${fmt(SHIN)} cm` },
      { label: '前袖襱內收', formula: '參考值 0.5～1 cm', value: `${fmt(FIT)} cm` },
      { label: '貼邊寬', formula: '參考值 3～4 cm', value: `${fmt(FACING)} cm` },
      { label: '新袖襱長（後／前）', formula: '量新弧線', value: `${fmt(backLenNew)}／${fmt(frontLenNew)} cm` },
    ],
    base: sloperUnderlay(g, { part: 'both', labels: false }),
    steps: [
      {
        id: 'step-1-look',
        stepNumber: 1,
        title: '無袖要改哪裡',
        formula: '改三處：腋下抬高、肩點內縮、袖襱重畫',
        action: `淡淡的線是身片原型。原型的袖襱是設計給「縫上袖子」用的，袖襱底很低，肩點也比較寬。無袖款式沒有袖子，所以要把袖襱改小：腋下往上抬 ${fmt(RAISE)} cm，肩點往領口方向內縮 ${fmt(SHIN)} cm，再重畫一條新的袖襱線。`,
        why: '沒有袖子遮住，袖襱就是露在外面的邊緣。袖襱太低，抬手時會露出內衣；肩點太寬，肩帶會往手臂滑。所以無袖的袖襱要比有袖的小一點、貼身一點。',
        proTip: '這三個量都是常用的參考值，要看款式調整。胸圍較大的人，腋下可以少抬一點，避免擠到副乳。',
        shapes: highlight,
      },
      {
        id: 'step-2-dart',
        stepNumber: 2,
        title: '前片：袖襱上的胸褶怎麼辦',
        formula: `胸褶 ${fmt(g.bustDartAngle)}° 在袖襱上，袖襱被分成上下兩段`,
        action: `看前片：胸褶 ${fmt(g.bustDartAngle)}° 開在袖襱上，把袖襱分成上、下兩段。實際做衣服時，要先照 3-2 的旋轉法，把這個褶子轉到脇邊或腰線，袖襱才會變成完整的一條線。這一課專心練袖襱的畫法，所以先把褶口那一小段直接當作連在一起來畫。`,
        why: '無袖的袖襱邊緣露在外面，一定要是一條順順的曲線，不能有缺口。所以褶子必須先移走。胸部的立體量不會因為搬家而消失，只是換到不顯眼的地方。',
        proTip: '褶子轉走之後，袖襱的形狀會稍微改變，請重新量一次前袖襱長。畫法和這一課完全一樣，只是數字會有一點點不同。',
        shapes: [
          path('s2-dart', L(g.G, g.BP, g.bustDartUpper), 'dart', { transient: true, accent: 'amber', fill: 'rgba(217, 119, 6, 0.16)', duration: 1.2 }),
          point('s2-bp', g.BP, 'BP', { labelOffset: { dx: 0.7 * k, dy: -0.6 * k }, anchor: 'start' }),
        ],
      },
      {
        id: 'step-3-raise',
        stepNumber: 3,
        title: '腋下往上抬',
        formula: `新腋下點 = 原腋下點往上 ${fmt(RAISE)} cm`,
        action: `在前、後片的脇邊線上，從腋下點各往上量 ${fmt(RAISE)} cm，做記號，這就是新的腋下點。胸圍線還是原來的位置，不用動。`,
        why: '腋下抬高以後，袖襱底離手臂更近，抬手時布不會被拉扯，也不會露出內衣的側邊。抬太多，手臂會被卡住，所以只抬 1～2 cm。',
        proTip: `${fmt(RAISE)} cm 是常用的值。如果是貼身的背心，可以抬 2 cm；寬鬆的款式，抬 1 cm 就夠。`,
        shapes: [
          point('s3-ub', backU, '新腋下點', { accent: 'amber', labelOffset: { dx: -0.6 * k, dy: -0.9 * k }, anchor: 'end' }),
          dim('s3-db', g.sidePoint, backU, `${fmt(RAISE)}`, { orientation: 'vertical', offset: { dx: -1.3 * k, dy: 0 }, accent: 'amber', delay: 0.4 }),
          point('s3-uf', frontU, '新腋下點', { accent: 'amber', labelOffset: { dx: 0.6 * k, dy: -0.9 * k }, anchor: 'start', delay: 0.6 }),
          dim('s3-df', g.sidePoint, frontU, `${fmt(RAISE)}`, { orientation: 'vertical', offset: { dx: 1.3 * k, dy: 0 }, accent: 'amber', delay: 1.0 }),
        ],
      },
      {
        id: 'step-4-shoulder',
        stepNumber: 4,
        title: '肩點往領口內縮',
        formula: `新肩點 = 原肩點沿肩線往 SNP 內縮 ${fmt(SHIN)} cm`,
        action: `沿著前、後肩線，從肩點 SP 往領口 (SNP) 的方向量 ${fmt(SHIN)} cm，做記號。這是新的肩點，肩線變短了。肩線的角度不要改，只是變短。`,
        why: '肩點內縮，肩帶才會落在肩膀上，不會往手臂滑。內縮太多，肩帶會變得太細、露出內衣肩帶；太少，袖襱邊緣會碰到手臂。',
        proTip: `前後內縮的量要一樣，這樣肩線縫合時長度才對得上。後肩原本比前肩長一點（因為有後肩褶），內縮之後這個差還是在。`,
        shapes: [
          path('s4-b', backShoulder2, 'structure', { accent: 'indigo', strokeWidth: 1.3, duration: 0.8 }),
          point('s4-bsp', backSP2, "SP′", { accent: 'amber', labelOffset: { dx: 0.5 * k, dy: -0.8 * k }, anchor: 'start', delay: 0.6 }),
          path('s4-f', frontShoulder2, 'structure', { accent: 'indigo', strokeWidth: 1.3, delay: 0.8, duration: 0.8 }),
          point('s4-fsp', frontSP2, "SP′", { accent: 'amber', labelOffset: { dx: -0.5 * k, dy: -0.8 * k }, anchor: 'end', delay: 1.4 }),
          text('s4-t', pt(g.sideX, g.backSP.y - 3.2 * k), `內縮 ${fmt(SHIN)}`, { accent: 'amber', anchor: 'middle', delay: 1.6 }),
        ],
      },
      {
        id: 'step-5-back',
        stepNumber: 5,
        title: '畫後片新袖襱',
        formula: '新肩點 → 原袖襱形狀 → 新腋下點',
        action: `從新肩點開始，沿著原來袖襱的形狀往下畫，最後接到新腋下點。腋下點的地方線要是水平的。新的後袖襱長 ${fmt(backLenNew)} cm，原來是 ${fmt(backLenOld)} cm。`,
        why: '兩個端點都往內、往上移了，袖襱形狀跟著縮小，但曲線的彎法還是要像原來的：上面貼著肩胛骨，下面圓圓地兜住腋下。',
        proTip: '先用細線輕輕畫一遍，確認腋下點的地方沒有尖角。袖襱底一定要畫圓、畫順，因為無袖的袖襱邊緣會直接露在外面。',
        shapes: [path('s5-back', backNewD, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.0 })],
      },
      {
        id: 'step-6-front',
        stepNumber: 6,
        title: '畫前片新袖襱，再內收 0.7',
        formula: `新肩點 → 新腋下點；中段往內收 ${fmt(FIT)} cm`,
        action: `前片也一樣，從新肩點畫到新腋下點。不同的是，袖襱中間（約在胸圍高度附近）再往身體內側收 ${fmt(FIT)} cm，讓袖襱貼著胸部。新的前袖襱長 ${fmt(frontLenNew)} cm，原來是 ${fmt(frontLenOld)} cm。`,
        why: '前片的袖襱邊緣，在胸部外側很容易浮起來、離開身體，露出內衣。往內收一點點，邊緣就會貼住胸口，這就是防走光的小調整。',
        proTip: `內收量 ${fmt(FIT)} cm 是常用的參考值，範圍大約 0.5～1 cm。胸部越豐滿，浮起越明顯，收的量可以多一點。後片不用收。`,
        shapes: [path('s6-front', frontNewD, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.0 })],
      },
      {
        id: 'step-7-facing',
        stepNumber: 7,
        title: '畫袖襱貼邊',
        formula: `貼邊寬 = ${fmt(FACING)} cm（往身體內側）`,
        action: `沿著新袖襱，往身體裡面量 ${fmt(FACING)} cm 做記號，連成一條和袖襱平行的弧線。兩條線中間就是貼邊。貼邊的上下兩端，用直線接回肩線和脇邊。`,
        why: '無袖的袖襱邊緣沒有袖子可以包住，要用貼邊把毛邊藏在裡面。貼邊反折到內側，袖襱邊就乾淨、有型，也不容易拉長變形。',
        proTip: `貼邊寬 3～4 cm 都可以，${fmt(FACING)} cm 是常用值。貼邊也可以改成滾邊：這時袖襱線就是完成線，不用畫貼邊，只要減掉滾邊的寬度。`,
        shapes: [
          path('s7-bf', backFacingD, 'construction', { accent: 'amber', dashArray: DASH, duration: 1.6 }),
          path('s7-be1', L(backSP2, backFacing[0]), 'construction', { accent: 'amber', dashArray: DASH, delay: 1.0, duration: 0.4 }),
          path('s7-be2', L(backU, backFacing[backFacing.length - 1]), 'construction', { accent: 'amber', dashArray: DASH, delay: 1.2, duration: 0.4 }),
          path('s7-fe1', L(frontSP2, frontFacing[0]), 'construction', { accent: 'amber', dashArray: DASH, delay: 2.4, duration: 0.4 }),
          path('s7-fe2', L(frontU, frontFacing[frontFacing.length - 1]), 'construction', { accent: 'amber', dashArray: DASH, delay: 2.6, duration: 0.4 }),
          path('s7-ff', frontFacingD, 'construction', { accent: 'amber', dashArray: DASH, delay: 1.2, duration: 1.6 }),
          text('s7-t-b', pt(g.sideX * 0.62, g.backSP.y + 6.5 * k), `貼邊 ${fmt(FACING)}`, { accent: 'amber', anchor: 'middle', weight: 'semibold', delay: 1.4 }),
          text('s7-t-f', pt(g.sideX + (g.bodyWidth - g.sideX) * 0.5, g.frontSP.y + 8 * k), `貼邊 ${fmt(FACING)}`, { accent: 'amber', anchor: 'middle', weight: 'semibold', delay: 2.4 }),
        ],
      },
      {
        id: 'step-8-check',
        stepNumber: 8,
        title: '檢查：脇邊與肩線長度',
        formula: '前後脇邊線等長、前後肩線縫合後順接',
        action: `新袖襱畫好後做兩個檢查。第一，前後片的脇邊要縫在一起，所以從新腋下點量到腰線，前後要一樣長。第二，肩線縫合後，前後袖襱要連成一條順順的曲線，不能在肩點出現尖角。袖襱長變化：後 ${fmt(backLenOld)} → ${fmt(backLenNew)} cm，前 ${fmt(frontLenOld)} → ${fmt(frontLenNew)} cm。`,
        why: '兩片縫在一起，長度不同就會有一邊要硬拉。袖襱是一整圈，只要肩點、脇邊任何一處有尖角，穿起來邊緣就會翹起來。',
        proTip: '把前後片的肩線靠在一起，看袖襱的線是不是順著接過去。如果有折角，用曲線板在肩點附近微調，不要改動腋下點。',
        shapes: [
          dim('s8-dim', backU, pt(g.sideX, WL), `${fmt(WL - backU.y)}`, { orientation: 'vertical', offset: { dx: -1.4 * k, dy: 0 }, accent: 'amber', delay: 0.3 }),
        ],
      },
      {
        id: 'step-9-finish',
        stepNumber: 9,
        title: '完成：無袖的前、後片',
        formula: '新袖襱 + 新肩線 + 貼邊線',
        action: '用粗線把完成的前、後片外框描一次：領圍、新肩線、新袖襱、脇邊、腰線和中心線。標上「後片」「前片」和布紋線。貼邊的線留著，之後單獨描出來剪成貼邊的紙型。',
        why: '把完成線描清楚，後面剪紙型、加縫份才不會搞錯哪一條是新的。布紋線都平行於中心線，前後片才會垂得正。',
        proTip: '貼邊紙型要另外描一份，在袖襱線和貼邊內側線之外各加縫份。貼邊的布紋方向和衣片一致。',
        shapes: [
          path('s9-back', backOutline, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.4 }),
          path('s9-front', frontOutline, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 1.6, duration: 2.4 }),
          text('s9-lb', pt(g.sideX * 0.5, g.bustLineY + 9 * k), '後片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 3.4 }),
          text('s9-lf', pt(g.sideX + (g.bodyWidth - g.sideX) * 0.5, g.bustLineY + 9 * k), '前片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 3.6 }),
          ...grainLine('s9-gb', 2.5, g.bustLineY + 2, WL - 3, k, 3.4),
          ...grainLine('s9-gf', g.bodyWidth - 3, g.bustLineY + 2, WL - 3, k, 3.6),
        ],
      },
    ],
  };
}

const lesson: LessonModule = { id: '5-2', paramKeys: ['B', 'BL', 'W'], build };
export default lesson;
