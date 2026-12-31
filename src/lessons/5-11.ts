import type { LessonModule, PatternDraft, PatternShape } from '../types/pattern';
import {
  DASH,
  L,
  continuePath,
  dim,
  fmt,
  path,
  point,
  polygon,
  pt,
  segsLength,
  segsToPath,
  text,
  type Pt,
} from './kit';
import { computeSleeveGeometry } from './_sleeveGeometry';
import {
  FILL_PIECE,
  capCurveThrough,
  capPolyline,
  grainLine,
  lineTo,
  notchMark,
  pointAtArc,
  sampleSegs,
  sleeveUnderlay,
  stripPolygon,
  yAtX,
} from './_unit5b';

/**
 * 5-11 寬袖：袖山降低、袖幅加寬、直筒袖口。身片袖襱要同步加深。
 */
function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const s = computeSleeveGeometry(params);
  const g = s.bodice;
  const SL = s.sleeveLength;
  const B = s.backHalfWidth;
  const F = s.frontHalfWidth;
  const capH = s.capHeight;

  // 設計值（常用參考值）
  const drop = 3; // 袖山降低量，身片袖襱底同步加深同樣的量
  const gap = 3; // 每條剪開線展開量
  const ratio = (capH - drop) / capH;

  const poly = capPolyline(s);
  const cutsX = [-B / 2, 0, F / 2];
  const edges = [-B, ...cutsX, F];
  const shifts = [-1.5 * gap, -0.5 * gap, 0.5 * gap, 1.5 * gap];
  const strips = [0, 1, 2, 3].map((i) => stripPolygon(poly, edges[i], edges[i + 1], SL));
  const moved = strips.map((st, i) => st.map((p) => pt(p.x + shifts[i], p.y)));

  const keys: Pt[] = [s.backUnderarm, s.backKnee, s.backBulge, s.capTop, s.frontBulge, s.frontKnee, s.frontUnderarm];
  const pieceOf = (x: number) => (x < edges[1] ? 0 : x < edges[2] ? 1 : x < edges[3] ? 2 : 3);
  const newKeys: Pt[] = keys.map((p, i) => (i === 3 ? pt(0, 0) : pt(p.x + shifts[pieceOf(p.x)], p.y * ratio)));
  const newCap = capCurveThrough(newKeys);
  const newCapPoly = sampleSegs(newCap, 16);
  const newCapLen = segsLength(newCap);
  const bu = newKeys[0];
  const fu = newKeys[6];
  const hemL = pt(bu.x, SL);
  const hemR = pt(fu.x, SL);
  const newWidth = fu.x - bu.x;
  const underY = capH - drop;
  const outline = `${L(hemL, bu)} ${continuePath(newCap)} ${lineTo(hemR)} Z`;
  const notch = pointAtArc([...newCapPoly].reverse(), s.frontNotchLength);

  // 身片袖襱加深示意（小圖，放在右邊）
  const insetDx = 11;
  const insetDy = 4;
  const armPts: Pt[] = sampleSegs(g.backArmhole, 10);
  const yTop = armPts[0].y;
  const yBot = g.bustLineY;
  const deep = (p: Pt): Pt => {
    const w = Math.max(0, (p.y - yTop) / (yBot - yTop));
    return pt(p.x + insetDx, p.y + insetDy + drop * w * w);
  };
  const flat = (p: Pt): Pt => pt(p.x + insetDx, p.y + insetDy);

  const minX = bu.x - 9;
  const maxX = Math.max(fu.x + 6, g.sideX + insetDx + 8) + 4;
  const minY = -8;
  const maxY = SL + 7;
  const k = (maxX - minX) / 63;

  const pieceShapes = (prefix: string, withMotion: boolean): PatternShape[] =>
    moved.map((m, i) =>
      path(`${prefix}-${i}`, polygon(...m), 'dart', {
        transient: true,
        accent: 'indigo',
        fill: FILL_PIECE,
        duration: withMotion ? 2.0 : 0.6,
        delay: withMotion ? i * 0.15 : i * 0.2,
        motion: withMotion ? { kind: 'translate', fromDx: -shifts[i], fromDy: 0 } : undefined,
      }),
    );

  return {
    viewBox: { minX, minY, width: maxX - minX, height: maxY - minY },
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '袖山降低', formula: '設計值（袖襱同步加深）', value: `${fmt(drop)} cm` },
      { label: '新袖山高', formula: '原袖山高 − 降低量', value: `${fmt(underY)} cm` },
      { label: '每條剪開線展開', formula: '設計值', value: `${fmt(gap)} cm × 3 條` },
      { label: '新袖幅', formula: '原袖幅 + 展開量', value: `${fmt(newWidth)} cm` },
      { label: '新袖山弧線', formula: '量新的曲線', value: `${fmt(newCapLen)} cm` },
    ],
    base: sleeveUnderlay(s, (p) => p),
    steps: [
      // === 1 ===
      {
        id: 'step-1-idea',
        stepNumber: 1,
        title: '先看寬袖要改哪裡',
        formula: '袖山降低 ＋ 袖幅加寬 ＋ 直筒袖口',
        action: `寬袖的袖子比較寬鬆，手臂動起來很自在。要改三件事：把袖山高降低、把袖幅加寬、袖口畫成直筒。這一課的參考值：袖山降低 ${fmt(drop)} cm，每條剪開線展開 ${fmt(gap)} cm。`,
        why: '袖子變寬的時候，如果袖山還是原來的高度，腋下會堆出很多皺褶。把袖山降低，袖子上方比較平，穿起來才不會有「鼓一包」的感覺。',
        proTip: '這是「放鬆袖肥」的款式，肩線通常也會比較落肩。袖山降低得越多，越適合落肩的衣服。',
        shapes: [
          text('s1-t1', pt(0, capH * 0.5), '袖山降低', { accent: 'amber', anchor: 'middle', weight: 'semibold', delay: 0.3 }),
          text('s1-t2', pt(0, capH * 0.5 + 2.4 * k), '袖幅加寬', { accent: 'indigo', anchor: 'middle', weight: 'semibold', delay: 0.8 }),
          text('s1-t3', pt(0, SL - 3), '袖口直筒', { accent: 'slate', anchor: 'middle', delay: 1.3 }),
        ],
      },
      // === 2 ===
      {
        id: 'step-2-drop',
        stepNumber: 2,
        title: '降低袖山，身片袖襱同時加深',
        formula: `新袖山高 ＝ ${fmt(capH)} − ${fmt(drop)} ＝ ${fmt(underY)}`,
        action: `袖山點不動。袖幅線往上移 ${fmt(drop)} cm，畫在 ${fmt(underY)} cm 的位置，這就是新的袖幅線。右邊的小圖是身片：後袖襱的底部要往下挖 ${fmt(drop)} cm，前袖襱也一樣。袖子降低多少，袖襱就要挖深多少。`,
        why: '袖山降低表示袖子的腋下點變高。可是身片的腋下點沒動的話，袖子縫上去會對不起來。所以身片袖襱底要往下挖同樣的量，兩邊才會對齊。',
        proTip: '袖襱挖深後，身片的脇邊線也變短了。記得把脇邊線縫份、胸圍線的位置重新量過。',
        shapes: [
          path('s2-new-line', L(pt(-B - 3, underY), pt(F + 3, underY)), 'structure', { accent: 'indigo', duration: 1.0 }),
          dim('s2-dim', pt(-B - 4.5 * k, underY), pt(-B - 4.5 * k, capH), `${fmt(drop)}`, { orientation: 'vertical', offset: { dx: -1.1 * k, dy: 0 }, accent: 'amber', delay: 0.8 }),
          path('s2-arm-old', `M ${armPts.map((p) => `${flat(p).x.toFixed(2)} ${flat(p).y.toFixed(2)}`).join(' L ')}`, 'construction', { transient: true, accent: 'indigo', dashArray: DASH, delay: 1.0, duration: 0.8 }),
          path('s2-arm-new', `M ${armPts.map((p) => `${deep(p).x.toFixed(2)} ${deep(p).y.toFixed(2)}`).join(' L ')}`, 'structure', { transient: true, accent: 'amber', delay: 1.6, duration: 1.0 }),
          path('s2-arm-side', L(flat(pt(g.sideX, g.bustLineY)), deep(pt(g.sideX, g.bustLineY)), pt(g.sideX + insetDx, g.bustLineY + insetDy + drop + 4)), 'structure', { transient: true, accent: 'amber', delay: 2.4, duration: 0.6 }),
          text('s2-arm-t', pt(g.sideX + insetDx - 1, insetDy - 1.4 * k), '身片袖襱加深', { accent: 'amber', anchor: 'middle', delay: 2.6 }),
        ],
      },
      // === 3 ===
      {
        id: 'step-3-slash',
        stepNumber: 3,
        title: '畫三條剪開線',
        formula: '後袖幅 1/2、中心線、前袖幅 1/2',
        action: `在袖中心線的左右各取袖幅的一半：後側離中心線 ${fmt(B / 2)} cm，前側 ${fmt(F / 2)} cm。從袖口線往上垂直畫到袖山曲線。加上中心線，共 3 條剪開線，把袖子分成 4 片。`,
        why: '剪開線讓展開量平均分到整個袖幅。每條線展開一樣的量，袖子左右都一樣寬鬆，布紋也不會歪。',
        proTip: '剪開線和袖口線要成直角。剪開後每一片的邊都是直的，之後袖下線才會是直線。',
        shapes: cutsX.map((x, i) =>
          path(`s3-cut-${i}`, L(pt(x, yAtX(poly, x)), pt(x, SL)), 'construction', { accent: 'indigo', dashArray: DASH, delay: i * 0.6, duration: 1.0 }),
        ),
      },
      // === 4 ===
      {
        id: 'step-4-spread',
        stepNumber: 4,
        title: '剪開，平行展開',
        formula: `每條剪開線展開 ${fmt(gap)} cm`,
        action: `沿著剪開線剪開，把 4 片紙型平行分開，每兩片之間空 ${fmt(gap)} cm。三條線共展開 ${fmt(gap * 3)} cm，袖幅從 ${fmt(s.sleeveWidth)} cm 變成 ${fmt(newWidth)} cm。袖口線排成同一條水平線。`,
        why: '平行展開的時候，袖山和袖口一起變寬，袖下線仍是直的。這樣做出來的袖子是直筒的，手臂放下時線條很簡單。',
        proTip: '展開量可以依想要的寬鬆度改。想更寬就加大展開量，但要記得袖山也要再降低一點，不然腋下會有皺褶。',
        shapes: [
          ...pieceShapes('s4-p', true),
          ...[0, 1, 2].map((j) =>
            dim(`s4-g${j}`, pt(edges[j + 1] + shifts[j], SL + 1.8 * k), pt(edges[j + 1] + shifts[j + 1], SL + 1.8 * k), `${fmt(gap)}`, { orientation: 'horizontal', offset: { dx: 0, dy: 1.3 * k }, accent: 'amber', delay: 2.3 + j * 0.1 }),
          ),
        ],
      },
      // === 5 ===
      {
        id: 'step-5-cap',
        stepNumber: 5,
        title: '畫新的袖山曲線',
        formula: '袖山點 → 外凸點 → 折點 → 新腋下點',
        action: `袖山曲線上的導引點跟著所在的那片往兩邊移動，高度則照新的袖山高縮小（乘以 ${fmt(ratio, 2)}）。從後腋下點、袖山點到前腋下點，用順順的曲線連起來。袖山點和腋下點的地方，線是水平的。`,
        why: '袖山降低後，曲線會變得比較平緩。這樣縫到身片上，袖子外側才會自然垂下來，不會往上頂。',
        proTip: '新的曲線不要硬套舊曲線的形狀，要確認它在每一片的接縫處都沒有折角。',
        shapes: [
          ...newKeys.map((p, i) => point(`s5-k${i}`, p, '', { accent: i === 3 ? 'amber' : 'indigo', delay: i * 0.12 })),
          path('s5-cap', segsToPath(newCap), 'structure', { accent: 'indigo', strokeWidth: 1.2, delay: 1.0, duration: 2.0 }),
        ],
      },
      // === 6 ===
      {
        id: 'step-6-sides',
        stepNumber: 6,
        title: '畫袖下線和直筒袖口',
        formula: '袖口寬 ＝ 新袖幅',
        action: `從兩個新腋下點，垂直往下畫袖下線到袖口線。袖口寬等於袖幅，是 ${fmt(newWidth)} cm，畫成直筒。袖口線和袖下線成直角。`,
        why: '直筒袖口讓袖口也很寬鬆。手臂放下來，袖口自然垂著，不會勒手腕。這是寬袖最簡單的收法。',
        proTip: '想讓袖口小一點，可以把袖口兩邊各往內收 2～3 cm（變成錐形），或者加袖口布。這一課先畫成最基本的直筒。',
        shapes: [
          path('s6-back', L(bu, hemL), 'structure', { accent: 'indigo', duration: 1.0 }),
          path('s6-front', L(fu, hemR), 'structure', { accent: 'indigo', delay: 0.8, duration: 1.0 }),
          path('s6-hem', L(hemR, hemL), 'structure', { accent: 'indigo', delay: 1.6, duration: 1.0 }),
          dim('s6-w', pt(bu.x, SL + 2 * k), pt(fu.x, SL + 2 * k), `袖口 ${fmt(newWidth)}`, { orientation: 'horizontal', offset: { dx: 0, dy: 1.3 * k }, accent: 'amber', delay: 2.4 }),
        ],
      },
      // === 7 ===
      {
        id: 'step-7-check',
        stepNumber: 7,
        title: '量袖山弧線，對照身片袖襱',
        formula: '袖山弧線 ≈ 加深後的 AH ＋ 少許吃勢',
        action: `沿新的袖山曲線量一圈，得到 ${fmt(newCapLen)} cm。再把身片挖深後的袖襱用軟尺量一次。兩個數字相比，袖山弧線只能多一點點（寬袖的吃勢比一般袖少），多的量當吃勢縫縮進去。`,
        why: '袖山降低、袖幅變寬之後，曲線的長度一定會變。必須重新量，才知道縫上去會不會合。寬袖的袖山比較平，吃勢大了反而會起皺。',
        proTip: `用原型的袖襱長 ${fmt(s.totalAH)} cm 當參考：袖襱加深後會比它長，所以新的袖山弧線也應該比 ${fmt(s.totalAH)} cm 長。如果差太多，就調整袖山降低量或展開量。`,
        shapes: [
          path('s7-cap-hi', segsToPath(newCap), 'structure', { accent: 'amber', strokeWidth: 1.4, duration: 2.0 }),
          text('s7-len', pt(0, -3 * k), `袖山弧線 ${fmt(newCapLen)} cm`, { accent: 'amber', anchor: 'middle', weight: 'semibold', delay: 1.4 }),
        ],
      },
      // === 8 ===
      {
        id: 'step-8-marks',
        stepNumber: 8,
        title: '標上合印和布紋線',
        formula: '前合印：離前腋下點 = 身片前袖襱下段長',
        action: `從前腋下點沿袖山曲線量 ${fmt(s.frontNotchLength)} cm，做前合印。腋下點到合印之間不吃縫。後面以後腋下點對身片的脇邊。布紋線畫在袖中心線，從袖山往袖口。`,
        why: '合印是縫袖子時對位用的記號。袖子很寬的時候，沒有記號，很容易縫歪，整個袖子會往前或往後扭。',
        proTip: '寬袖的袖口很大，布紋要特別準。布紋歪了，袖口會一邊長一邊短。',
        shapes: [
          point('s8-notch', notch, '前合印', { accent: 'amber', labelOffset: { dx: 0.9 * k, dy: -0.6 * k }, anchor: 'start', delay: 0.2 }),
          grainLine('s8-grain', pt(0, 2.5), pt(0, SL - 3), { delay: 0.8 }),
          text('s8-grain-t', pt(1 * k, SL * 0.5), '布紋線', { accent: 'amber', anchor: 'start', delay: 1.4 }),
        ],
      },
      // === 9 ===
      {
        id: 'step-9-finish',
        stepNumber: 9,
        title: '完成：寬袖的袖片',
        formula: '袖片 2 片（左右各一）',
        action: `描粗外框，就完成寬袖的紙型。袖幅 ${fmt(newWidth)} cm、袖長 ${fmt(SL)} cm、袖山高 ${fmt(underY)} cm。標上「前」「後」、前合印和布紋線。`,
        why: '寬袖的紙型就是一個放大、降低袖山的直筒。簡單的結構，讓布料自然垂下來，所以布料的垂墜感會直接影響成品的樣子。',
        proTip: '寬袖適合有垂墜感的布，例如嫘縈、雙縐。很挺的布會讓袖子像一個硬筒，可以考慮縮小展開量。',
        shapes: [
          path('s9-outline', outline, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 3.0 }),
          notchMark('s9-notch-tick', notch, pt(0.5, -1), { delay: 2.8 }),
          grainLine('s9-grain', pt(0, 2.5), pt(0, SL - 3), { delay: 2.6 }),
          text('s9-label', pt(-1.5 * k, SL * 0.42), '袖片 × 2', { anchor: 'end', size: 'lg', accent: 'slate', weight: 'semibold', delay: 3.0 }),
          text('s9-front', pt(F / 2 + 1.5 * gap, SL * 0.7), '前', { anchor: 'middle', accent: 'slate', delay: 3.0 }),
          text('s9-back', pt(-B / 2 - 1.5 * gap, SL * 0.7), '後', { anchor: 'middle', accent: 'slate', delay: 3.0 }),
        ],
      },
    ],
  };
}

const lesson: LessonModule = {
  id: '5-11',
  paramKeys: ['B', 'BL', 'W', 'SL'],
  build,
};

export default lesson;
