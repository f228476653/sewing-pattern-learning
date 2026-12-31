import type { LessonModule, PatternDraft } from '../types/pattern';
import { DASH, L, computeBodiceGeometry, dim, fmt, path, point, pt, sloperUnderlay, text, withDefaults } from './kit';
import { HIP_DEPTH, bodyPaths, bodyViewBox, computeBody } from './_unit4a';

/**
 * 4-3 衣長變化：短版、及臀、長版，臀圍鬆份檢查與脇邊開衩。
 */
function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const p = withDefaults(params);
  const g = computeBodiceGeometry(params);
  const base = { drop: 1.5, eB: 1, eF: 1, backClose: 0.5, frontClose: 2 / 3, ext: 0 };
  const half0 = g.bodyWidth + base.eB + base.eF;
  const hipEase = 8; // 臀圍總鬆份（參考值）
  const need = p.H / 2 + hipEase / 2; // 需要的半圍
  const deficit = Math.max(0, need - half0);
  const add = deficit / 4; // 四條脇邊線平分
  const b = computeBody(g, { ...base, spread: add });
  const sh = b.sh;
  const WL = b.WL;
  const HL = WL + HIP_DEPTH;
  const LONG = HL + 12;
  const SLIT = 12;
  const yBL = g.bustLineY;

  // 脇邊線：從袖襱底斜斜往下到臀圍線，臀圍線以下垂直
  const sidesFor = (hemY: number) => ({
    sb: { pts: [b.UB, pt(b.UB.x + add, HL), ...(hemY > HL ? [pt(b.UB.x + add, hemY)] : [])] },
    sf: { pts: [b.UF, pt(b.UF.x - add, HL), ...(hemY > HL ? [pt(b.UF.x - add, hemY)] : [])] },
  });
  const sidesLong = sidesFor(LONG);
  const PL = bodyPaths(b, sidesLong.sb, sidesLong.sf);
  const PU = bodyPaths(b, sidesFor(WL).sb, sidesFor(WL).sf); // 只用來取袖襱、肩線
  const vb = bodyViewBox(b, LONG);
  const slitB = L(pt(b.UB.x + add, LONG - SLIT), pt(b.UB.x + add, LONG));
  const slitF = L(sh(pt(b.UF.x - add, LONG - SLIT)), sh(pt(b.UF.x - add, LONG)));
  const lengthRows = [
    { y: WL, name: '短版', note: '到腰圍線' },
    { y: HL, name: '及臀', note: '到臀圍線' },
    { y: LONG, name: '長版', note: '臀圍線下 12 cm' },
  ];

  return {
    viewBox: vb,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '腰圍線到臀圍線', formula: '常用 18 cm（可依體型 18～20）', value: `${HIP_DEPTH} cm` },
      { label: '需要的衣身半圍', formula: 'H/2 + 4（臀圍鬆份 8 cm，參考值）', value: `${fmt(need)} cm` },
      { label: '基本型半圍', formula: 'B/2 + 6 + 2 × 1', value: `${fmt(half0)} cm` },
      { label: '每條脇邊要補', formula: '(需要 − 現有) ÷ 4', value: `${fmt(add)} cm` },
    ],
    base: [
      ...sloperUnderlay(g, { part: 'back', prefix: 'bb' }),
      ...sloperUnderlay(g, { part: 'front', prefix: 'bf', dx: b.dxF }),
    ],
    steps: [
      {
        id: 'step-1-body',
        stepNumber: 1,
        title: '從直筒基本型開始',
        formula: '基本型 = 4-2 的直筒衣身（到腰圍線為止）',
        action: `淡淡的線是原型。先照上一課（4-2）的方法，畫好直筒衣身的肩線、袖襱和脇邊，畫到腰圍線為止。這一課要做的事是：決定衣服要多長，再把腰圍線以下接長。`,
        why: '衣長只是在腰圍線下面往下延伸，上半身（肩、袖襱、胸圍）完全不變。所以任何衣長都可以先畫同一個基本型，再決定要接多長。',
        proTip: '想省時間，可以把 4-2 畫好的基本型描一份留著，每次要換衣長就拿來接長。',
        shapes: [
          path('s1-b-sh', `${PU.back.neck} ${PU.back.shoulder.replace(/^M/, 'L')}`, 'structure', { accent: 'indigo', duration: 0.9 }),
          path('s1-b-arm', PU.back.arm, 'structure', { accent: 'indigo', delay: 0.8, duration: 1.0 }),
          path('s1-b-side', L(b.UB, pt(b.UB.x, WL)), 'structure', { accent: 'indigo', delay: 1.6, duration: 0.8 }),
          path('s1-f-neck', PU.front.neck, 'structure', { accent: 'indigo', delay: 2.2, duration: 0.7 }),
          path('s1-f-sh', PU.front.shoulder, 'structure', { accent: 'indigo', delay: 2.8, duration: 0.7 }),
          path('s1-f-arm', PU.front.arm, 'structure', { accent: 'indigo', delay: 3.4, duration: 1.0 }),
          path('s1-f-side', L(sh(b.UF), sh(pt(b.UF.x, WL))), 'structure', { accent: 'indigo', delay: 4.3, duration: 0.8 }),
        ],
      },
      {
        id: 'step-2-hl',
        stepNumber: 2,
        title: '找出臀圍線',
        formula: `臀圍線 = 腰圍線下 ${HIP_DEPTH} cm`,
        action: `從腰圍線往下量 ${HIP_DEPTH} cm，畫一條水平線，這條就是臀圍線（HL）。前片、後片都畫。`,
        why: '臀部是下半身最寬的地方。衣服只要長過臀圍線，就要先確認這一條線上的寬度夠不夠，不然下襬會卡在臀部。',
        proTip: `腰圍線到臀圍線的距離，常用 18 cm，個子較高或臀部較低的人約 19～20 cm。最準的方法是請人幫你量，從腰圍量到臀部最突出的地方。`,
        shapes: [
          path('s2-hl-b', L(pt(0, HL), pt(b.UB.x + 2, HL)), 'construction', { accent: 'indigo', dashArray: DASH, duration: 1.0 }),
          path('s2-hl-f', L(sh(pt(b.UF.x - 2, HL)), sh(pt(g.bodyWidth, HL))), 'construction', { accent: 'indigo', dashArray: DASH, delay: 0.8, duration: 1.0 }),
          text('s2-hl-t', pt(1, HL - 0.9), '臀圍線 HL', { anchor: 'start', accent: 'slate', weight: 'semibold', delay: 1.6 }),
          dim('s2-hl-d', pt(-1.8, WL), pt(-1.8, HL), `${HIP_DEPTH}`, { orientation: 'vertical', offset: { dx: -1.2, dy: 0 }, accent: 'amber', delay: 1.2 }),
        ],
      },
      {
        id: 'step-3-lengths',
        stepNumber: 3,
        title: '決定衣長',
        formula: '短版 = 腰圍線；及臀 = 臀圍線；長版 = 臀圍線下 12 cm',
        action: `這一課示範三種衣長：短版到腰圍線（背長 ${fmt(WL)} cm）、及臀到臀圍線（${fmt(HL)} cm）、長版到臀圍線下 12 cm（${fmt(LONG)} cm）。我們選最長的長版來畫。`,
        why: '衣長會改變整件衣服的比例：短版顯腿長，長版遮臀部、比較有安定感。選好衣長，才知道後面要不要處理臀圍。',
        proTip: '衣長是設計值，這三個位置只是常用的參考。實際可以用「到大腿中間」「到膝蓋上」之類的說法，直接用皮尺量出來。',
        shapes: lengthRows.flatMap((r, i) => [
          path(`s3-hem-${i}`, L(pt(0, r.y), pt(b.UB.x + 2, r.y)), 'construction', { accent: i === 2 ? 'amber' : 'indigo', dashArray: DASH, delay: i * 0.6, duration: 0.8 }),
          text(`s3-t-${i}`, pt(b.UB.x - 0.5, r.y - 0.9), `${r.name}（${r.note}）`, { anchor: 'end', accent: i === 2 ? 'amber' : 'slate', weight: 'semibold', delay: i * 0.6 + 0.5 }),
        ]),
      },
      {
        id: 'step-4-check',
        stepNumber: 4,
        title: '檢查臀圍線的寬度',
        formula: `需要半圍 = H/2 + 4 = ${fmt(need)} cm；現有 = ${fmt(half0)} cm`,
        action: `衣身一圈的長度要比臀圍大。這裡用臀圍加 8 cm 鬆份來算：臀圍 ${fmt(p.H)} cm，需要的衣身半圍是 ${fmt(need)} cm。基本型的半圍是 ${fmt(half0)} cm。${deficit > 0 ? `還差 ${fmt(deficit)} cm，要補。` : '已經夠寬，不用補。'}`,
        why: '臀部要坐下、彎腰，衣服要有餘裕。如果衣身比臀圍還窄，下襬會被撐住，往上縮、起皺。',
        proTip: '8 cm 是常用的參考鬆份（坐下時需要）。布料有彈性時可以少一點，硬挺的布要多一點。',
        shapes: [
          dim('s4-w-b', pt(0, HL + 1.8), pt(b.UB.x, HL + 1.8), `${fmt(b.UB.x)}`, { offset: { dx: 0, dy: 1.3 }, accent: 'amber', delay: 0.2 }),
          dim('s4-w-f', sh(pt(b.UF.x, HL + 1.8)), sh(pt(g.bodyWidth, HL + 1.8)), `${fmt(g.bodyWidth - b.UF.x)}`, { offset: { dx: 0, dy: 1.3 }, accent: 'amber', delay: 0.6 }),
          text('s4-sum', pt((b.UB.x + sh(pt(b.UF.x, 0)).x) / 2, HL + 5.5), `半圍 ${fmt(half0)} ／ 需要 ${fmt(need)}`, { anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 1.0 }),
        ],
      },
      {
        id: 'step-5-side',
        stepNumber: 5,
        title: deficit > 0 ? '脇邊往外補寬' : '脇邊垂直往下',
        formula: deficit > 0 ? `每條脇邊在臀圍線外移 = ${fmt(deficit)} ÷ 4 = ${fmt(add)} cm` : '寬度夠，脇邊維持垂直',
        action: deficit > 0
          ? `在臀圍線上，從脇邊線往外量 ${fmt(add)} cm 做記號（前後片共四條脇邊，各補一樣的量）。從袖襱底斜斜連到這個記號，臀圍線以下再垂直往下畫。`
          : '寬度已經夠了。從袖襱底垂直往下畫脇邊線，一直畫到下襬位置。',
        why: '補寬度要補在脇邊，而且前後各一半，這樣脇邊線才會維持在身體的正側面。中心線不能動，因為中心線要對著布的直紋。',
        proTip: '外移的量如果超過 2 cm，斜線會變得太明顯。這時可以把衣長縮短，或把胸圍的鬆份也一起加大。',
        shapes: [
          path('s5-side-b', PL.back.side, 'structure', { accent: 'indigo', duration: 1.4 }),
          path('s5-side-f', PL.front.side, 'structure', { accent: 'indigo', delay: 1.2, duration: 1.4 }),
          ...(deficit > 0
            ? [
                point('s5-ph-b', pt(b.UB.x + add, HL), '', { accent: 'amber', delay: 0.2 }),
                point('s5-ph-f', sh(pt(b.UF.x - add, HL)), '', { accent: 'amber', delay: 0.5 }),
              ]
            : []),
        ],
      },
      {
        id: 'step-6-hem',
        stepNumber: 6,
        title: '畫下襬與前後中心線',
        formula: `下襬 = 腰圍線下 ${fmt(LONG - WL)} cm（水平）`,
        action: `在長版的位置（背長 ${fmt(WL)} cm 往下 ${fmt(LONG - WL)} cm）畫水平的下襬線。後中心線和前中心線都垂直往下延長到下襬線。`,
        why: '中心線不動，只是接長。接長的線一定要和原來的中心線在同一條垂直線上，不然腰圍線上會出現轉折。',
        proTip: '如果想做前短後長的下襬（圓弧下襬），先照這一步畫水平下襬，再另外修弧線，不要一開始就畫斜的。',
        shapes: [
          path('s6-cb', PL.back.cb, 'structure', { accent: 'indigo', duration: 1.2 }),
          path('s6-hem-b', PL.back.hem, 'structure', { accent: 'indigo', delay: 1.0, duration: 1.0 }),
          path('s6-cf', PL.front.cf, 'structure', { accent: 'indigo', delay: 2.0, duration: 1.2 }),
          path('s6-hem-f', PL.front.hem, 'structure', { accent: 'indigo', delay: 3.0, duration: 1.0 }),
        ],
      },
      {
        id: 'step-7-slit',
        stepNumber: 7,
        title: '脇邊開衩',
        formula: `開衩高度 = ${SLIT} cm（參考值）`,
        action: `長版衣身下襬比較緊，走路、坐下時會被拉住。從下襬往上 ${SLIT} cm，沿著脇邊線做記號，這一段不縫，留作開衩。前後片都做。`,
        why: '開衩讓下襬在坐、蹲、跨步時可以張開，不會被臀部和大腿撐住。開在脇邊最不明顯，也最好活動。',
        proTip: `開衩高度常用 10～15 cm。開衩的縫份要加 3 cm 左右，才有足夠的布折起來車縫。`,
        shapes: [
          path('s7-slit-b', slitB, 'dart', { accent: 'amber', strokeWidth: 1.2, duration: 1.0 }),
          path('s7-slit-f', slitF, 'dart', { accent: 'amber', strokeWidth: 1.2, delay: 0.9, duration: 1.0 }),
          text('s7-slit-t', pt(b.UB.x + add + 0.8, LONG - SLIT / 2), `開衩 ${SLIT}`, { anchor: 'start', accent: 'amber', weight: 'semibold', delay: 1.5 }),
        ],
      },
      {
        id: 'step-8-finish',
        stepNumber: 8,
        title: '完成：長版衣身',
        formula: `衣長 ${fmt(LONG)} cm；臀圍線半圍 ≥ ${fmt(need)} cm`,
        action: '把後片、前片的外框用粗線描一遍，標好開衩的位置。想做短版或及臀長度，只要把下襬線改到腰圍線或臀圍線，其他都不用變。',
        why: '確認外框一圈都連起來，裁剪時才不會漏掉哪一段。短版不需要補臀圍，及臀要做步驟四的檢查，長版再加上開衩。',
        proTip: `改衣長時一定要回頭檢查臀圍線寬度。短版（到腰圍線）不用檢查；${fmt(HL)} cm 以上才需要。`,
        shapes: [
          path('s8-out-b', PL.back.outline, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.4 }),
          path('s8-out-f', PL.front.outline, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 2.2, duration: 2.4 }),
          path('s8-slit-b', slitB, 'dart', { accent: 'amber', strokeWidth: 1.6, delay: 4.4, duration: 0.6 }),
          path('s8-slit-f', slitF, 'dart', { accent: 'amber', strokeWidth: 1.6, delay: 4.6, duration: 0.6 }),
          text('s8-lb', pt(g.sideX / 2 + 1, yBL + 12), '後片（長版）', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 4.4 }),
          text('s8-lf', sh(pt((g.sideX + g.bodyWidth) / 2, yBL + 12)), '前片（長版）', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 4.6 }),
        ],
      },
    ],
  };
}

const lesson: LessonModule = {
  id: '4-3',
  paramKeys: ['B', 'BL', 'W', 'H'],
  build,
};

export default lesson;
