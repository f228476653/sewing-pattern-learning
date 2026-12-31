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
  reverseSegs,
  segsLength,
  segsToPath,
  smoothSegs,
  text,
  type Pt,
} from './kit';
import { computeSleeveGeometry } from './_sleeveGeometry';
import {
  FILL_PIECE,
  capCurveThrough,
  capPolyline,
  fanChain,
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
 * 5-10 燈籠袖：袖身（繞袖山轉開展開，袖口下垂）＋袖口布，兩片。
 */
function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const s = computeSleeveGeometry(params);
  const SL = s.sleeveLength;
  const B = s.backHalfWidth;
  const F = s.frontHalfWidth;
  const W = B + F;
  const capH = s.capHeight;

  // 設計值（常用參考值）
  const gap = 4; // 每條剪開線在袖口張開的量
  const blouse = 4; // 袖口中央下垂量（袖口布會把它吃進去）
  const raise = 1.5; // 袖山稍微抬高
  const cuffLen = 24; // 袖口布完成長度（手腕＋手能通過）
  const cuffOverlap = 2; // 釦子重疊
  const cuffWidth = 5; // 袖口布完成寬度

  const poly = capPolyline(s);
  const edges = [0, 1, 2, 3, 4, 5].map((i) => -B + (W * i) / 5);
  const pivots: Pt[] = [1, 2, 3, 4].map((i) => pt(edges[i], yAtX(poly, edges[i])));
  const thetas = pivots.map((p) => (Math.atan2(gap, SL - p.y) * 180) / Math.PI);
  const fan = fanChain(pivots, thetas, 2);
  const strips = [0, 1, 2, 3, 4].map((i) => stripPolygon(poly, edges[i], edges[i + 1], SL));
  const moved = strips.map((st, i) => st.map(fan[i].T));

  const pieceOf = (x: number) => {
    for (let i = 0; i < 4; i += 1) if (x < edges[i + 1] - 1e-9) return i;
    return 4;
  };
  const keys: Pt[] = [s.backUnderarm, s.backKnee, s.backBulge, s.capTop, s.frontBulge, s.frontKnee, s.frontUnderarm];
  const wRaise = [0, 0.3, 0.8, 1, 0.8, 0.3, 0];
  const spreadKeys = keys.map((p) => {
    return fan[pieceOf(p.x)].T(p);
  });
  const newKeys = spreadKeys.map((p, i) => pt(p.x, p.y - raise * wRaise[i]));
  const newCap = capCurveThrough(newKeys);
  const newCapPoly = sampleSegs(newCap, 16);
  const newCapLen = segsLength(newCap);
  const ease = newCapLen - s.totalAH;

  // 袖口：各片袖口角往下畫成順順的曲線，中央再下垂 blouse
  const hemCorners: Pt[] = [moved[0][0]];
  for (let j = 0; j < 4; j += 1) {
    const a = fan[j].T(pt(edges[j + 1], SL));
    const b = fan[j + 1].T(pt(edges[j + 1], SL));
    hemCorners.push(pt((a.x + b.x) / 2, (a.y + b.y) / 2));
  }
  hemCorners.push(fan[4].T(pt(edges[5], SL)));
  const hx0 = hemCorners[0].x;
  const hx1 = hemCorners[hemCorners.length - 1].x;
  const hemPts = hemCorners.map((p) => {
    const t = (2 * (p.x - hx0)) / (hx1 - hx0) - 1;
    return pt(p.x, p.y + blouse * (1 - t * t));
  });
  const hemSegs = smoothSegs(hemPts);
  const hemLen = segsLength(hemSegs);
  const hemL = hemPts[0];
  const hemR = hemPts[hemPts.length - 1];
  const bu = newKeys[0];
  const fu = newKeys[6];
  const ratio = hemLen / cuffLen;

  const outline = `${L(hemL, bu)} ${continuePath(newCap)} ${lineTo(hemR)} ${continuePath(reverseSegs(hemSegs))} Z`;

  // 畫布
  const allX = [...moved.flat().map((p) => p.x), ...hemPts.map((p) => p.x)];
  const minX = Math.min(...allX, -B) - 8;
  const maxX = Math.max(...allX, F) + 12;
  const minY = -raise - 8;
  const bandTop = SL + blouse + 6;
  const maxY = bandTop + cuffWidth * 2 + 7;
  const k = (maxX - minX) / 63;

  const bandW = cuffLen + cuffOverlap;
  const bandX0 = -bandW / 2;
  const band = polygon(pt(bandX0, bandTop), pt(bandX0 + bandW, bandTop), pt(bandX0 + bandW, bandTop + cuffWidth * 2), pt(bandX0, bandTop + cuffWidth * 2));
  const gFront = pointAtArc([...newCapPoly].reverse(), s.frontNotchLength);

  const pieceShapes = (prefix: string, withMotion: boolean): PatternShape[] =>
    moved.map((m, i) =>
      path(`${prefix}-${i}`, polygon(...m), 'dart', {
        transient: true,
        accent: 'indigo',
        fill: FILL_PIECE,
        duration: withMotion ? 2.2 : 0.6,
        delay: withMotion ? 0.1 * Math.abs(i - 2) : i * 0.2,
        motion:
          withMotion && fan[i].deg !== 0
            ? { kind: 'rotate', cx: fan[i].center.x, cy: fan[i].center.y, fromDeg: -fan[i].deg }
            : undefined,
      }),
    );

  return {
    viewBox: { minX, minY, width: maxX - minX, height: maxY - minY },
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '剪開線', formula: '袖幅五等分', value: '4 條' },
      { label: '每條袖口張開', formula: '設計值', value: `${fmt(gap)} cm` },
      { label: '袖口中央下垂', formula: '設計值', value: `${fmt(blouse)} cm` },
      { label: '展開後袖口弧線', formula: '量曲線', value: `${fmt(hemLen)} cm` },
      { label: '袖口布長', formula: '手腕＋手能通過', value: `${cuffLen} ＋ ${cuffOverlap} cm` },
      { label: '袖山吃勢', formula: '新袖山弧線 − AH', value: `${fmt(ease)} cm` },
    ],
    base: sleeveUnderlay(s, (p) => p),
    steps: [
      // === 1 ===
      {
        id: 'step-1-idea',
        stepNumber: 1,
        title: '燈籠袖分成兩片來做',
        formula: '袖身（展開）＋ 袖口布（收束）',
        action: `燈籠袖的袖子上段合身，到下段慢慢鼓起來，最後被袖口布收住，像一個燈籠。紙型分成兩片：袖身和袖口布。袖身用袖原型展開，袖口布是一條長方形。這一課的參考值：每條剪開線在袖口張開 ${fmt(gap)} cm，袖口中央下垂 ${fmt(blouse)} cm，袖口布完成長度 ${cuffLen} cm。`,
        why: '袖口要鼓得起來，一定要比手臂多很多布。多出來的布從袖口展開，再被袖口布一圈收起來，鼓起來的部分就是「燈籠」。袖山只動一點點，所以肩膀的地方還是貼身的。',
        proTip: '想讓鼓的位置在袖子中段，可以改用「上下剪接」：在袖肘附近橫向剪開，只展開下半段，上半段保持原型。',
        shapes: [
          path('s1-line', L(pt(-B - 2, SL), pt(F + 2, SL)), 'construction', { accent: 'indigo', dashArray: DASH, duration: 0.8 }),
          text('s1-t1', pt(0, SL + 3.2 * k), '袖口要展開、再收進袖口布', { accent: 'amber', anchor: 'middle', weight: 'semibold', delay: 0.6 }),
          text('s1-t2', pt(0, capH * 0.45), '袖山只動一點點', { accent: 'slate', anchor: 'middle', delay: 1.0 }),
        ],
      },
      // === 2 ===
      {
        id: 'step-2-slash',
        stepNumber: 2,
        title: '袖幅五等分，畫四條剪開線',
        formula: '袖幅 ÷ 5，從袖口垂直畫到袖山曲線',
        action: `把整個袖幅 ${fmt(W)} cm 分成 5 等分，每一等分 ${fmt(W / 5)} cm。從袖口線往上，垂直畫 4 條剪開線，一直畫到袖山曲線。中間那一片（含袖中心線）不動，其他片繞著各自剪開線上端的點轉開。`,
        why: '用「轉開」而不是「平移」，袖山曲線上的點幾乎不會分開，肩頭還是貼合的。只有袖口這一端會被撐開，這正是燈籠袖要的形狀。',
        proTip: '剪開線上端的點要落在袖山曲線上。這個點是轉動的中心，剪的時候不要剪斷，留一點點相連。',
        shapes: [
          ...pivots.map((p, i) =>
            path(`s2-cut-${i}`, L(p, pt(p.x, SL)), 'construction', { accent: 'indigo', dashArray: DASH, delay: i * 0.5, duration: 0.8 }),
          ),
          ...pivots.map((p, i) => point(`s2-pv-${i}`, p, '', { accent: 'amber', delay: 0.5 + i * 0.5 })),
          text('s2-fixed', pt((edges[2] + edges[3]) / 2, SL - 3), '不動', { accent: 'slate', anchor: 'middle', delay: 2.4 }),
        ],
      },
      // === 3 ===
      {
        id: 'step-3-fan',
        stepNumber: 3,
        title: '繞袖山上的點轉開',
        formula: `每條剪開線袖口張開 ${fmt(gap)} cm`,
        action: `中間那片不動。右邊的片依序繞各自上端的點，往右轉開，左邊的片往左轉開。每條剪開線在袖口張開 ${fmt(gap)} cm，大約轉 ${fmt(thetas[0])}°。四條線共張開 ${fmt(gap * 4)} cm。`,
        why: '袖口越往外，布量越多。轉開的角度由「張開量 ÷ 剪開線長度」決定，剪開線越長，同樣的張開量需要轉的角度越小。',
        proTip: '用錐子壓住轉動中心，一片一片轉，轉完用膠帶固定再轉下一片。不要一次全轉，位置容易跑掉。',
        shapes: [...pieceShapes('s3-p', true)],
      },
      // === 4 ===
      {
        id: 'step-4-check',
        stepNumber: 4,
        title: '量袖口的張開量',
        formula: '袖口寬 ＝ 袖幅 ＋ 張開量',
        action: `轉完之後，量相鄰兩片袖口角之間的空隙，每一處都是 ${fmt(gap)} cm。袖口整體比原來寬 ${fmt(gap * 4)} cm。袖山曲線也跟著動了一點，等一下重新畫順。`,
        why: '空隙大小一樣，布量才會均勻分在整個袖口。如果某一處空隙特別大，抽褶後那裡就會鼓得特別厲害。',
        proTip: '空隙用尺量袖口線的位置，不是量上面。紙片轉開後上端還是相連的。',
        shapes: [
          ...pieceShapes('s4-p', false),
          ...[0, 1, 2, 3].map((j) => {
            const a = fan[j].T(pt(edges[j + 1], SL));
            const b = fan[j + 1].T(pt(edges[j + 1], SL));
            return dim(`s4-g${j}`, a, b, `${fmt(gap)}`, { orientation: 'horizontal', offset: { dx: 0, dy: 1.6 * k }, accent: 'amber', delay: 0.4 + j * 0.2 });
          }),
        ],
      },
      // === 5 ===
      {
        id: 'step-5-cap',
        stepNumber: 5,
        title: '重畫袖山曲線，稍微抬高',
        formula: `袖山點 ＋ ${fmt(raise)} cm`,
        action: `袖山點往上抬 ${fmt(raise)} cm。其他導引點跟著轉開後的位置，再往上抬一點點，腋下點不動。用順的曲線連起來。新的袖山弧線是 ${fmt(newCapLen)} cm，身片 AH 是 ${fmt(s.totalAH)} cm，吃勢 ${fmt(ease)} cm。`,
        why: '燈籠袖的袖山只要稍微抬高，肩頭就有一點點立體感。抬太多就變成泡泡袖了。吃勢控制在和袖原型差不多，肩線才會乾淨。',
        proTip: '吃勢超過 4 cm 的話，袖山會出現小皺褶，要把抬高量減少，或把吃勢分攤到縫份。',
        shapes: [
          path('s5-cap', segsToPath(newCap), 'structure', { accent: 'indigo', strokeWidth: 1.2, duration: 2.0 }),
          point('s5-top', newKeys[3], '新袖山點', { accent: 'amber', labelOffset: { dx: 1.0 * k, dy: -0.8 * k }, anchor: 'start', delay: 1.6 }),
          dim('s5-dim', pt(-4.5 * k, 0), pt(-4.5 * k, -raise), `${fmt(raise)}`, { orientation: 'vertical', offset: { dx: -1.1 * k, dy: 0 }, accent: 'amber', delay: 1.8 }),
        ],
      },
      // === 6 ===
      {
        id: 'step-6-hem',
        stepNumber: 6,
        title: '畫袖下線和下垂的袖口線',
        formula: `袖口中央下垂 ${fmt(blouse)} cm`,
        action: `從兩個腋下點，順著最外面那片的邊畫袖下線到袖口。袖口線不要畫成直線：把各片袖口的角連成一條往下垂的弧線，中央比兩邊低 ${fmt(blouse)} cm。展開後的袖口弧線長 ${fmt(hemLen)} cm。`,
        why: '袖口被袖口布收住後，多出來的布會垂下來蓋住袖口布。如果不多留這個下垂量，袖子一抬手，袖口就被往上拉，露出手臂。',
        proTip: '下垂量 3～5 cm 是常用的參考值。布料越軟，垂得越多，可以少給一點；布料越挺，可以多給一點。',
        shapes: [
          path('s6-back', L(bu, hemL), 'structure', { accent: 'indigo', duration: 0.9 }),
          path('s6-front', L(fu, hemR), 'structure', { accent: 'indigo', delay: 0.8, duration: 0.9 }),
          path('s6-hem', segsToPath(hemSegs), 'structure', { accent: 'indigo', delay: 1.6, duration: 1.8 }),
          dim('s6-drop', pt(0, SL), pt(0, SL + blouse), `${fmt(blouse)}`, { orientation: 'vertical', offset: { dx: 1.2 * k, dy: 0 }, accent: 'amber', delay: 3.0 }),
        ],
      },
      // === 7 ===
      {
        id: 'step-7-cuff',
        stepNumber: 7,
        title: '畫袖口布',
        formula: `長 ${cuffLen} ＋ ${cuffOverlap}（釦子重疊）；寬 ${cuffWidth} × 2`,
        action: `袖口布是一個長方形。長度是 ${cuffLen} cm 加釦子重疊的 ${cuffOverlap} cm，共 ${bandW} cm。寬度是完成寬度 ${cuffWidth} cm 的兩倍，也就是 ${cuffWidth * 2} cm，對折後就是 ${cuffWidth} cm 寬的袖口。袖口弧線 ${fmt(hemLen)} cm 要抽褶縮成 ${cuffLen} cm，大約是 ${fmt(ratio, 2)} 倍。`,
        why: `袖口布要夠大，手才穿得進去。${cuffLen} cm 約是手掌最寬處的周長再加一點點鬆份。袖口布是直紋的長方形，不會因為抽褶而變形，是袖口穩定的關鍵。`,
        proTip: '這些尺寸是常用的參考值。實際可以量自己的手掌圍（四指併攏、拇指收起來的周長），加 2～3 cm 當袖口布的完成長度。縫份要另外加。',
        shapes: [
          path('s7-band', band, 'structure', { accent: 'indigo', fill: FILL_PIECE, strokeWidth: 1.2, duration: 1.6 }),
          path('s7-fold', L(pt(bandX0, bandTop + cuffWidth), pt(bandX0 + bandW, bandTop + cuffWidth)), 'construction', { accent: 'indigo', dashArray: DASH, delay: 1.2, duration: 0.8 }),
          text('s7-fold-t', pt(bandX0 + bandW + 1 * k, bandTop + cuffWidth + 0.4), '折線', { accent: 'slate', anchor: 'start', delay: 1.8 }),
          dim('s7-len', pt(bandX0, bandTop - 1.2 * k), pt(bandX0 + bandW, bandTop - 1.2 * k), `${bandW}`, { orientation: 'horizontal', offset: { dx: 0, dy: -1.2 * k }, accent: 'amber', delay: 1.8 }),
          dim('s7-w', pt(bandX0 - 1.5 * k, bandTop), pt(bandX0 - 1.5 * k, bandTop + cuffWidth * 2), `${cuffWidth * 2}`, { orientation: 'vertical', offset: { dx: -1.2 * k, dy: 0 }, accent: 'amber', delay: 2.0 }),
        ],
      },
      // === 8 ===
      {
        id: 'step-8-marks',
        stepNumber: 8,
        title: '標出合印、抽褶範圍和布紋線',
        formula: '袖口全部抽褶；袖山只有小吃勢',
        action: `從前腋下點沿袖山曲線量 ${fmt(s.frontNotchLength)} cm，做前合印。這一段不吃縫。袖口整條弧線都要抽褶，縮成 ${cuffLen} cm。布紋線畫在袖中心線，從袖山往下。袖口布的布紋線和長邊平行。`,
        why: '合印讓袖子和袖襱對得準。袖口的褶要均勻分配，所以在袖口弧線上用大針距車兩道縮縫線，再縮成袖口布的長度。',
        proTip: '抽褶前，先把袖口弧線和袖口布各自分成 4 等分做記號，縮的時候兩邊記號對記號，褶子才會均勻。',
        shapes: [
          point('s8-notch', gFront, '前合印', { accent: 'amber', labelOffset: { dx: 0.9 * k, dy: -0.6 * k }, anchor: 'start', delay: 0.2 }),
          path('s8-hem-hi', segsToPath(hemSegs), 'structure', { accent: 'amber', strokeWidth: 1.6, delay: 0.6, duration: 1.4 }),
          text('s8-gather', pt(0, SL + blouse + 3.2 * k), '袖口抽褶', { accent: 'amber', anchor: 'middle', delay: 1.6 }),
          grainLine('s8-grain', pt(0, 2.5), pt(0, SL - 3), { delay: 1.2 }),
          text('s8-grain-t', pt(1 * k, SL * 0.55), '布紋線', { accent: 'amber', anchor: 'start', delay: 1.8 }),
        ],
      },
      // === 9 ===
      {
        id: 'step-9-finish',
        stepNumber: 9,
        title: '完成：袖身和袖口布',
        formula: '袖身 2 片、袖口布 2 片',
        action: `描粗外框，就完成燈籠袖的兩片紙型。袖身標上「前」「後」、布紋線、前合印，袖口註明抽褶。袖口布標上長度 ${bandW} cm、寬度 ${cuffWidth * 2} cm 和布紋線。`,
        why: '燈籠袖是靠「展開量」和「袖口布」一起做出來的。少了袖口布，展開的袖子只會垂下來，變成一般的寬袖。',
        proTip: '做之前先用坯布試做。燈籠的大小很看個人喜好，可以在步驟 3 把每條剪開線的張開量改成 3 或 5 cm 比較看看。',
        shapes: [
          path('s9-outline', outline, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 3.0 }),
          path('s9-band', band, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 2.6, duration: 1.0 }),
          grainLine('s9-grain', pt(0, 2.5), pt(0, SL - 3), { delay: 2.8 }),
          grainLine('s9-band-grain', pt(bandX0 + 2, bandTop + 2.2), pt(bandX0 + bandW - 2, bandTop + 2.2), { delay: 3.0 }),
          text('s9-label', pt(-1.5 * k, SL * 0.4), '袖身 × 2', { anchor: 'end', size: 'lg', accent: 'slate', weight: 'semibold', delay: 3.0 }),
          text('s9-band-label', pt(0, bandTop + cuffWidth + 3 * k), '袖口布 × 2', { anchor: 'middle', accent: 'slate', weight: 'semibold', delay: 3.2 }),
          text('s9-front', pt(F / 2 + 4 * k, SL * 0.7), '前', { anchor: 'middle', accent: 'slate', delay: 3.0 }),
          text('s9-back', pt(-B / 2 - 4 * k, SL * 0.7), '後', { anchor: 'middle', accent: 'slate', delay: 3.0 }),
          notchMark('s9-notch-tick', gFront, pt(0.5, -1), { delay: 3.1 }),
        ],
      },
    ],
  };
}

const lesson: LessonModule = {
  id: '5-10',
  paramKeys: ['B', 'BL', 'W', 'SL'],
  build,
};

export default lesson;
