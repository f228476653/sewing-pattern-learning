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
  FILL_AMBER,
  FILL_PIECE,
  capCurveThrough,
  capPolyline,
  grainLine,
  lineTo,
  notchMark,
  pointAtArc,
  polyLength,
  sampleSegs,
  sleeveUnderlay,
  stripPolygon,
} from './_unit5b';

/**
 * 5-9 泡泡袖：袖山抬高、袖口展開，兩邊都抽褶。
 * 把袖原型剪成 4 片，平行展開，再把袖山抬高、重畫袖山曲線。
 */
function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const s = computeSleeveGeometry(params);
  const SL = s.sleeveLength;
  const B = s.backHalfWidth;
  const F = s.frontHalfWidth;
  const capH = s.capHeight;

  // 設計值（常用參考值）
  const hemY = Math.max(SL * 0.4, capH + 4); // 泡泡袖袖長：SL 的 4 成
  const gap = 3; // 每條剪開線展開量
  const raise = 3.5; // 袖山抬高量
  const cuffTarget = 28; // 袖口抽褶後的長度

  const poly = capPolyline(s);
  const cutsX = [-B / 2, 0, F / 2];
  const edges = [-B, ...cutsX, F];
  const shifts = [-1.5 * gap, -0.5 * gap, 0.5 * gap, 1.5 * gap];
  const strips = [0, 1, 2, 3].map((i) => stripPolygon(poly, edges[i], edges[i + 1], hemY));
  const moved = strips.map((st, i) => st.map((p) => pt(p.x + shifts[i], p.y)));

  // 新袖山曲線：原本 7 個導引點跟著所在的那片移動，再往上抬
  const wRaise = [0, 0.4, 0.85, 1, 0.85, 0.4, 0];
  const keys: Pt[] = [s.backUnderarm, s.backKnee, s.backBulge, s.capTop, s.frontBulge, s.frontKnee, s.frontUnderarm];
  const pieceOf = (x: number) => (x < edges[1] ? 0 : x < edges[2] ? 1 : x < edges[3] ? 2 : 3);
  const newKeys: Pt[] = keys.map((p, i) => {
    if (i === 3) return pt(0, -raise);
    return pt(p.x + shifts[pieceOf(p.x)], p.y - raise * wRaise[i]);
  });
  const newCap = capCurveThrough(newKeys);
  const newCapPoly = sampleSegs(newCap, 16);
  const newCapLen = segsLength(newCap);
  const gatherAmt = newCapLen - s.totalAH;
  const hemL = pt(-B + shifts[0], hemY);
  const hemR = pt(F + shifts[3], hemY);
  const hemWidth = hemR.x - hemL.x;
  const bu = newKeys[0];
  const fu = newKeys[6];

  // 縮縫範圍：離前、後腋下點各 frontNotchLength 的位置到袖山頂
  const gF = pointAtArc([...newCapPoly].reverse(), s.frontNotchLength);
  const gB = pointAtArc(newCapPoly, s.frontNotchLength);

  const minX = -B - 1.5 * gap - 8;
  const maxX = F + 1.5 * gap + 12;
  const minY = -raise - 8;
  const maxY = SL + 6;
  const k = (maxX - minX) / 63;

  const outline = `${L(hemL, bu)} ${continuePath(newCap)} ${lineTo(hemR)} Z`;

  const stripShapes = (prefix: string, withMotion: boolean, delay0 = 0): PatternShape[] =>
    moved.map((m, i) =>
      path(`${prefix}-${i}`, polygon(...m), 'dart', {
        transient: true,
        accent: 'indigo',
        fill: FILL_PIECE,
        duration: withMotion ? 2.0 : 0.6,
        delay: delay0 + i * (withMotion ? 0.15 : 0.2),
        motion: withMotion ? { kind: 'translate', fromDx: -shifts[i], fromDy: 0 } : undefined,
      }),
    );

  return {
    viewBox: { minX, minY, width: maxX - minX, height: maxY - minY },
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '泡泡袖袖長', formula: 'SL × 0.4（設計值）', value: `${fmt(hemY)} cm（從袖山點量）` },
      { label: '每條剪開線展開', formula: '設計值', value: `${fmt(gap)} cm × 3 條` },
      { label: '袖山抬高', formula: '設計值', value: `${fmt(raise)} cm` },
      { label: '新袖山弧線', formula: '量新的曲線', value: `${fmt(newCapLen)} cm` },
      { label: '袖山抽褶量', formula: '新袖山弧線 − AH', value: `${fmt(gatherAmt)} cm` },
      { label: '袖口抽褶', formula: '展開後袖口寬 → 縮成', value: `${fmt(hemWidth)} → ${fmt(cuffTarget)} cm` },
    ],
    base: sleeveUnderlay(s, (p) => p),
    steps: [
      // === 1 ===
      {
        id: 'step-1-idea',
        stepNumber: 1,
        title: '先看泡泡袖要改哪裡',
        formula: '袖山抬高 ＋ 袖幅展開 ＋ 兩端抽褶',
        action: `淡淡的線是袖原型。泡泡袖要做三件事：把袖山抬高、把袖子剪開展開、袖山和袖口都抽褶。這一課用的參考值是：袖長取 SL 的 4 成，約 ${fmt(hemY)} cm；每條剪開線展開 ${fmt(gap)} cm；袖山抬高 ${fmt(raise)} cm。這些都是設計值，想要更蓬就加大。`,
        why: '抽褶需要多出來的布。袖山抬高，肩頭才有往上鼓的立體感。袖幅展開，袖山和袖口才有足夠的布量可以抽成細褶。',
        proTip: '初學者建議袖山抬高 3～4 cm、每條剪開線展開 3 cm。展開太多，抽褶會堆得很厚，薄布才適合。',
        shapes: [
          path('s1-top-arrow', L(pt(0, -raise), pt(0, 0)), 'construction', { accent: 'amber', dashArray: DASH, duration: 0.8 }),
          text('s1-up', pt(1.2 * k, -raise / 2 - 0.4), '袖山抬高', { accent: 'amber', anchor: 'start', weight: 'semibold', delay: 0.6 }),
          text('s1-spread', pt(0, hemY + 3.2 * k), '袖口展開', { accent: 'indigo', anchor: 'middle', weight: 'semibold', delay: 1.0 }),
          text('s1-gather', pt(0, -raise - 3 * k), '兩端都抽褶', { accent: 'slate', anchor: 'middle', delay: 1.4 }),
        ],
      },
      // === 2 ===
      {
        id: 'step-2-length',
        stepNumber: 2,
        title: '決定袖長，畫新的袖口線',
        formula: '泡泡袖袖長 ＝ SL × 0.4',
        action: `從袖山點往下量 ${fmt(SL)} × 0.4 = ${fmt(hemY)} cm，畫一條水平線，這是新的袖口線。它比腋下的袖幅線低 ${fmt(hemY - capH)} cm。下面多出來的袖子不要了。`,
        why: '泡泡袖多半是短袖或五分袖。袖口要抽褶縮進去，所以不要留太長，不然下垂的布會拖著袖子，蓬度就沒了。',
        proTip: `想做長一點的泡泡袖，袖長可以加到 SL 的一半左右。要記得袖口還會被抽褶往上拉，實際看起來會比圖上短 1 cm 左右。`,
        shapes: [
          path('s2-lower', polygon(pt(-B, hemY), pt(F, hemY), pt(F, SL), pt(-B, SL)), 'dart', { transient: true, accent: 'amber', fill: FILL_AMBER, duration: 0.8 }),
          path('s2-hem', L(pt(-B - 2, hemY), pt(F + 2, hemY)), 'structure', { accent: 'indigo', delay: 0.6, duration: 1.0 }),
          text('s2-drop', pt(0, (hemY + SL) / 2), '不要的部分', { accent: 'amber', anchor: 'middle', delay: 0.9 }),
          dim('s2-dim', pt(F + 4 * k, 0), pt(F + 4 * k, hemY), `${fmt(hemY)}`, { orientation: 'vertical', offset: { dx: 1.2 * k, dy: 0 }, accent: 'amber', delay: 1.2 }),
        ],
      },
      // === 3 ===
      {
        id: 'step-3-slash',
        stepNumber: 3,
        title: '畫三條剪開線',
        formula: '後袖幅 1/2、中心線、前袖幅 1/2',
        action: `在袖中心線的左右各取袖幅的一半：後側離中心線 ${fmt(B / 2)} cm，前側 ${fmt(F / 2)} cm。從袖口線往上垂直畫到袖山曲線。加上中心線，共 3 條剪開線，把袖子分成 4 片。`,
        why: '剪開線把袖子分成幾片，每條線展開同樣的量，布量就均勻地分散在整個袖山和袖口。如果只剪一條，那裡會鼓得特別大。',
        proTip: '剪開線要和袖口線垂直，上端剛好碰到袖山曲線。剪開線畫得越準，展開後的袖山曲線越好畫。',
        shapes: [
          ...cutsX.map((x, i) =>
            path(`s3-cut-${i}`, L(pt(x, yAtCap(poly, x)), pt(x, hemY)), 'construction', { accent: 'indigo', dashArray: DASH, delay: i * 0.6, duration: 0.8 }),
          ),
          text('s3-a', pt(edges[0] / 2 + edges[1] / 2, hemY - 3), '①', { accent: 'slate', delay: 1.9 }),
          text('s3-b', pt((edges[1] + edges[2]) / 2, hemY - 3), '②', { accent: 'slate', delay: 2.0 }),
          text('s3-c', pt((edges[2] + edges[3]) / 2, hemY - 3), '③', { accent: 'slate', delay: 2.1 }),
          text('s3-d', pt((edges[3] + edges[4]) / 2, hemY - 3), '④', { accent: 'slate', delay: 2.2 }),
        ],
      },
      // === 4 ===
      {
        id: 'step-4-spread',
        stepNumber: 4,
        title: '剪開，平行展開',
        formula: `每條剪開線展開 ${fmt(gap)} cm`,
        action: `沿著剪開線剪開。把 4 片紙型平行地分開，每兩片之間空 ${fmt(gap)} cm。三條線共展開 ${fmt(gap * 3)} cm。袖口線要排成同一條水平線，每一片的位置保持上下相同。`,
        why: '平行展開的時候，袖山和袖口同時變寬，多出來的布量一樣多。這就是「兩端都有褶份」的由來。',
        proTip: '把紙型墊在一張大紙上，一片一片用膠帶固定。每片之間的縫隙要用尺量，不要靠眼睛估。',
        shapes: [
          ...stripShapes('s4-p', true),
          dim('s4-g1', pt(edges[1] + shifts[0], hemY + 1.8 * k), pt(edges[1] + shifts[1], hemY + 1.8 * k), `${fmt(gap)}`, { orientation: 'horizontal', offset: { dx: 0, dy: 1.3 * k }, accent: 'amber', delay: 2.4 }),
          dim('s4-g2', pt(edges[2] + shifts[1], hemY + 1.8 * k), pt(edges[2] + shifts[2], hemY + 1.8 * k), `${fmt(gap)}`, { orientation: 'horizontal', offset: { dx: 0, dy: 1.3 * k }, accent: 'amber', delay: 2.5 }),
          dim('s4-g3', pt(edges[3] + shifts[2], hemY + 1.8 * k), pt(edges[3] + shifts[3], hemY + 1.8 * k), `${fmt(gap)}`, { orientation: 'horizontal', offset: { dx: 0, dy: 1.3 * k }, accent: 'amber', delay: 2.6 }),
        ],
      },
      // === 5 ===
      {
        id: 'step-5-raise',
        stepNumber: 5,
        title: '抬高袖山，定出導引點',
        formula: `袖山頂 ＋ ${fmt(raise)} cm，往兩側遞減`,
        action: `在中心線上，從原本的袖山點往上量 ${fmt(raise)} cm，做新的袖山點。袖山曲線上的其他導引點也跟著往上抬：外凸點抬約 ${fmt(raise * 0.85)} cm，折點抬約 ${fmt(raise * 0.4)} cm，腋下點不動。`,
        why: '袖山頂抬得最高，越靠近腋下抬得越少，最後一點都不抬。這樣袖山變成圓圓鼓起來的形狀，而腋下和袖襱底部還是貼合的。',
        proTip: '腋下那一段不要抬，也不要抽褶。這裡抽褶會讓手臂放下時腋下很厚。',
        shapes: [
          path('s5-raise', L(pt(0, 0), pt(0, -raise)), 'construction', { accent: 'amber', dashArray: DASH, duration: 0.7 }),
          point('s5-top', newKeys[3], '新袖山點', { accent: 'amber', labelOffset: { dx: 1.0 * k, dy: -0.8 * k }, anchor: 'start', delay: 0.6 }),
          ...[1, 2, 4, 5].map((i) => point(`s5-k${i}`, newKeys[i], '', { accent: 'indigo', delay: 0.9 + i * 0.15 })),
          point('s5-bu', bu, '', { accent: 'slate', delay: 1.0 }),
          point('s5-fu', fu, '', { accent: 'slate', delay: 1.0 }),
          dim('s5-dim', pt(-4.5 * k, 0), pt(-4.5 * k, -raise), `${fmt(raise)}`, { orientation: 'vertical', offset: { dx: -1.1 * k, dy: 0 }, accent: 'amber', delay: 1.3 }),
        ],
      },
      // === 6 ===
      {
        id: 'step-6-cap',
        stepNumber: 6,
        title: '畫順新的袖山曲線和袖下線',
        formula: '新袖山點 → 外凸點 → 折點 → 腋下點',
        action: `用順的曲線，把新的導引點從後腋下點、新袖山點到前腋下點連起來。袖山點和腋下點的地方線是水平的。再從兩個腋下點垂直往下畫袖下線，連到袖口線。新的袖山弧線長 ${fmt(newCapLen)} cm，袖口線長 ${fmt(hemWidth)} cm。`,
        why: '展開後，每一片之間有空隙，所以要重新用一條順順的曲線把它們連起來。曲線要沒有折角，抽褶之後才會均勻。',
        proTip: '曲線畫好後，沿著它量一次長度，這個數字等一下要用來算抽褶量。袖下線是直線，和袖口線成直角。',
        shapes: [
          path('s6-back-seam', L(hemL, bu), 'structure', { accent: 'indigo', duration: 0.9 }),
          path('s6-cap', segsToPath(newCap), 'structure', { accent: 'indigo', strokeWidth: 1.2, delay: 0.8, duration: 2.0 }),
          path('s6-front-seam', L(fu, hemR), 'structure', { accent: 'indigo', delay: 2.6, duration: 0.9 }),
          path('s6-hem', L(hemR, hemL), 'structure', { accent: 'indigo', delay: 3.3, duration: 1.0 }),
        ],
      },
      // === 7 ===
      {
        id: 'step-7-gather',
        stepNumber: 7,
        title: '算出兩端的抽褶量',
        formula: '抽褶量 ＝ 新袖山弧線 − AH；袖口寬 → 縮成 28 cm',
        action: `身片袖襱 AH 是 ${fmt(s.totalAH)} cm，新的袖山弧線是 ${fmt(newCapLen)} cm，所以袖山要抽掉 ${fmt(gatherAmt)} cm。袖口寬是 ${fmt(hemWidth)} cm，要縮成約 ${cuffTarget} cm（上臂圍加一點鬆份的參考值），抽褶的比例大約是 ${fmt(hemWidth / cuffTarget, 2)} 倍。`,
        why: '袖山抽的量，等於袖山多出袖襱的長度。袖口縮到的長度，要比手臂最粗的地方大一點，不然袖口會勒住手臂。',
        proTip: '袖口的 28 cm 是參考值。可以用軟尺繞自己上臂最粗的地方，再加 2～3 cm 當作袖口的長度。',
        shapes: [
          path('s7-cap-hi', segsToPath(newCap), 'structure', { accent: 'amber', strokeWidth: 1.3, duration: 1.6 }),
          path('s7-hem-hi', L(hemL, hemR), 'structure', { accent: 'amber', strokeWidth: 1.3, delay: 1.2, duration: 1.0 }),
          text('s7-cap-t', pt(0, -raise - 3 * k), `袖山弧線 ${fmt(newCapLen)}，抽掉 ${fmt(gatherAmt)}`, { accent: 'amber', anchor: 'middle', weight: 'semibold', delay: 1.0 }),
          text('s7-hem-t', pt(0, hemY + 3.5 * k), `袖口 ${fmt(hemWidth)} → ${cuffTarget}`, { accent: 'amber', anchor: 'middle', weight: 'semibold', delay: 2.0 }),
        ],
      },
      // === 8 ===
      {
        id: 'step-8-marks',
        stepNumber: 8,
        title: '標出抽褶範圍、合印和布紋線',
        formula: '腋下附近不抽褶，只抽袖山頂那一段',
        action: `從前、後腋下點沿袖山曲線各量 ${fmt(s.frontNotchLength)} cm（等於身片前袖襱下段的長度），做縮縫起點記號。兩個記號中間的袖山頂就是抽褶的範圍。前側的記號剛好也是前合印（和身片前袖襱對位用）。袖口線全部抽褶。最後畫布紋線，就是袖中心線。`,
        why: '腋下那一段要和袖襱等長縫合，這樣手臂放下來時腋下才平順。記號可以幫助縫的時候，把抽褶均勻放在袖山頂。',
        proTip: '縫的時候在抽褶範圍用大針距車兩道線，兩道線之間均勻地拉緊，布料才不容易歪掉。',
        shapes: [
          point('s8-gf', gF, '前合印・縮縫起點', { accent: 'amber', labelOffset: { dx: 0.9 * k, dy: -0.6 * k }, anchor: 'start', delay: 0.2 }),
          point('s8-gb', gB, '縮縫起點', { accent: 'amber', labelOffset: { dx: -0.9 * k, dy: -0.6 * k }, anchor: 'end', delay: 0.5 }),
          path('s8-range', gatherArc(newCapPoly, s.frontNotchLength), 'structure', { accent: 'amber', strokeWidth: 1.5, delay: 0.8, duration: 1.2 }),
          text('s8-range-t', pt(0, -raise - 3 * k), '抽褶範圍', { accent: 'amber', anchor: 'middle', delay: 1.6 }),
          grainLine('s8-grain', pt(0, 1.5), pt(0, hemY - 2), { delay: 1.8 }),
          text('s8-grain-t', pt(1.0 * k, hemY * 0.55), '布紋線', { accent: 'amber', anchor: 'start', delay: 2.2 }),
        ],
      },
      // === 9 ===
      {
        id: 'step-9-finish',
        stepNumber: 9,
        title: '完成：泡泡袖的袖片',
        formula: '袖片 1 片；袖山、袖口都抽褶',
        action: `描粗外框，就完成泡泡袖的紙型了。袖山曲線長 ${fmt(newCapLen)} cm，抽褶後縫到 AH ${fmt(s.totalAH)} cm 的袖襱上；袖口 ${fmt(hemWidth)} cm 抽褶縮成約 ${cuffTarget} cm。標上「前」「後」、布紋線和縮縫起點。`,
        why: '泡泡袖的紙型看起來像一把張開的扇子。展開量都在上下兩端，中間的袖下線仍然是直的，所以袖子不會歪。',
        proTip: '裁布前先用薄布試做一次，看蓬度和長度。泡泡袖很吃布料：薄而挺的布（棉布、塔夫綢）最容易做出形狀。',
        shapes: [
          path('s9-outline', outline, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 3.0 }),
          path('s9-gather', gatherArc(newCapPoly, s.frontNotchLength), 'structure', { accent: 'amber', strokeWidth: 1.5, delay: 2.4, duration: 0.8 }),
          text('s9-label', pt(-1.5 * k, hemY * 0.5), '袖片 × 2', { anchor: 'end', size: 'lg', accent: 'slate', weight: 'semibold', delay: 2.8 }),
          grainLine('s9-grain', pt(0, 1.5), pt(0, hemY - 2), { delay: 2.6 }),
          text('s9-front', pt(F / 2 + 1.5 * gap, hemY * 0.78), '前', { anchor: 'middle', accent: 'slate', delay: 3.0 }),
          text('s9-back', pt(-B / 2 - 1.5 * gap, hemY * 0.78), '後', { anchor: 'middle', accent: 'slate', delay: 3.0 }),
          notchMark('s9-notch-tick', pointAtArc([...newCapPoly].reverse(), s.frontNotchLength), pt(0.5, -1), { delay: 3.1 }),
          text('s9-gather-t', pt(0, hemY + 3.2 * k), '袖口抽褶', { anchor: 'middle', accent: 'amber', delay: 3.2 }),
        ],
      },
    ],
  };
}

/** 袖山曲線上高度（用折線內插） */
function yAtCap(poly: Pt[], x: number): number {
  for (let i = 1; i < poly.length; i += 1) {
    if (x <= poly[i].x) {
      const k = (x - poly[i - 1].x) / (poly[i].x - poly[i - 1].x || 1);
      return poly[i - 1].y + (poly[i].y - poly[i - 1].y) * k;
    }
  }
  return poly[poly.length - 1].y;
}

/** 袖山折線上，離兩端各 d cm 之間的那一段（路徑） */
function gatherArc(poly: Pt[], d: number): string {
  const total = polyLength(poly);
  const pts: Pt[] = [pointAtArc(poly, d)];
  let acc = 0;
  for (let i = 1; i < poly.length; i += 1) {
    acc += Math.hypot(poly[i].x - poly[i - 1].x, poly[i].y - poly[i - 1].y);
    if (acc > d && acc < total - d) pts.push(poly[i]);
  }
  pts.push(pointAtArc(poly, total - d));
  return L(...pts);
}

const lesson: LessonModule = {
  id: '5-9',
  paramKeys: ['B', 'BL', 'W', 'SL'],
  build,
};

export default lesson;
