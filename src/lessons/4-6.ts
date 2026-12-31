import type { LessonModule, PatternDraft } from '../types/pattern';
import { DASH, L, computeBodiceGeometry, dim, fmt, path, pt, segsToPath, sloperUnderlay, text, withDefaults } from './kit';
import { HIP_DEPTH, bodyPaths, bodyViewBox, computeBody, straightSides, underarmShapes } from './_unit4a';

/**
 * 4-6 胸圍尺寸變化：胸圍加放量平均分到四條脇邊線，BP 與領圍不動。
 */
function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const p = withDefaults(params);
  const g = computeBodiceGeometry(params);
  const common = { backClose: 0.5, frontClose: 2 / 3, ext: 0.5 };
  // 在原型的 12 cm 鬆份之上，再多加 4、8、12 cm（胸圍總放量 16、20、24 cm）
  const lv = [
    { add: 4, name: '多加 4', total: 16 },
    { add: 8, name: '多加 8', total: 20 },
    { add: 12, name: '多加 12', total: 24 },
  ].map((l) => ({ ...l, e: l.add / 4, drop: l.add / 4 + 0.5 }));
  const dxF = 6 + 2 * lv[2].e;
  const bs = lv.map((l) => computeBody(g, { ...common, drop: l.drop, eB: l.e, eF: l.e, dxF }));
  const pick = 1;
  const b = bs[pick];
  const sh = b.sh;
  const WL = b.WL;
  const HL = WL + HIP_DEPTH;
  const yBL = g.bustLineY;
  const { sb, sf } = straightSides(b, HL);
  const P = bodyPaths(b, sb, sf);
  const half = g.bodyWidth + 2 * lv[pick].e;
  const sideLines = (step: number, upto: number) =>
    Array.from({ length: upto + 1 }, (_, i) => {
      const fresh = i === upto;
      return [
        path(`s${step}-sb${i}`, L(pt(bs[i].UB.x, bs[i].UB.y), pt(bs[i].UB.x, HL)), 'construction', { transient: true, dashArray: DASH, accent: fresh ? 'amber' : 'indigo', delay: fresh ? 0.2 : 0, duration: fresh ? 1.0 : 0.4 }),
        path(`s${step}-sf${i}`, L(sh(bs[i].UF), sh(pt(bs[i].UF.x, HL))), 'construction', { transient: true, dashArray: DASH, accent: fresh ? 'amber' : 'indigo', delay: fresh ? 0.5 : 0, duration: fresh ? 1.0 : 0.4 }),
        text(`s${step}-t${i}`, pt(bs[2].UB.x + 0.7, HL - 1 - i * 2.2), `B+${lv[i].total}`, { anchor: 'start', accent: fresh ? 'amber' : 'slate', weight: 'semibold', delay: 0.6 }),
      ];
    }).flat();

  return {
    viewBox: bodyViewBox(b, HL),
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '原型的胸圍放量', formula: '身寬 B/2 + 6 的兩倍 − B', value: '12 cm' },
      { label: '每條脇邊加', formula: '多加的總量 ÷ 4', value: `${fmt(lv[pick].e)} cm（多加 8 時）` },
      { label: '完成胸圍', formula: 'B + 12 + 多加的量', value: `${fmt(p.B + 12 + 8)} cm` },
      { label: '袖襱底下降', formula: '配合放量加深（參考）', value: `${fmt(lv[pick].drop)} cm` },
    ],
    base: [
      ...sloperUnderlay(g, { part: 'back', prefix: 'bb' }),
      ...sloperUnderlay(g, { part: 'front', prefix: 'bf', dx: dxF }),
    ],
    steps: [
      {
        id: 'step-1-ease',
        stepNumber: 1,
        title: '原型本來就有 12 cm 鬆份',
        formula: '原型一圈 = (B/2 + 6) × 2 = B + 12',
        action: `原型的後片半寬 ${fmt(g.sideX)} cm、前片半寬 ${fmt(g.bodyWidth - g.sideX)} cm，合起來半圈是 ${fmt(g.bodyWidth)} cm，一整圈 ${fmt(g.bodyWidth * 2)} cm，比胸圍 ${fmt(p.B)} cm 多了 12 cm。這 12 cm 是讓人呼吸、活動的最低限度。`,
        why: '身體量出來的胸圍是「貼著身體的一圈」。人要呼吸、手臂要動，衣服不能剛好等於胸圍，所以原型一開始就加了 12 cm 的鬆份。',
        proTip: '往後所有加大胸圍的做法，都是在這 12 cm 之上「再加」。所以才說原型是「合身的基本」，不是最緊的。',
        shapes: [
          dim('s1-d-b', pt(0, yBL + 3), pt(g.sideX, yBL + 3), fmt(g.sideX), { offset: { dx: 0, dy: 1.3 }, accent: 'amber', delay: 0.2 }),
          dim('s1-d-f', sh(pt(g.sideX, yBL + 3)), sh(pt(g.bodyWidth, yBL + 3)), fmt(g.bodyWidth - g.sideX), { offset: { dx: 0, dy: 1.3 }, accent: 'amber', delay: 0.6 }),
        ],
      },
      {
        id: 'step-2-split',
        stepNumber: 2,
        title: '多加的量平分成四份',
        formula: '每條脇邊加 = 多加的總量 ÷ 4',
        action: '整件衣服有左、右兩條脇邊線，每一條都是前片和後片接起來的，所以多加的胸圍量要分成四份：左後、左前、右後、右前。紙型只畫半身，所以後片的脇邊加總量的四分之一，前片的脇邊也加四分之一。',
        why: '前後片各加一樣多，脇邊線才會維持在身體正側面。如果前面加多、後面加少，脇邊線會往後偏，衣服穿起來會歪。',
        proTip: '舉例：想多加 8 cm，每片的脇邊就加 8 ÷ 4 = 2 cm。要記得是除以 4，不是除以 2。',
        shapes: [
          text('s2-t-b', pt(g.sideX + 0.5, yBL + 7), '各加 ÷4', { anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 0.2 }),
          text('s2-t-f', sh(pt(g.sideX - 0.5, yBL + 7)), '各加 ÷4', { anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 0.5 }),
        ],
      },
      {
        id: 'step-3-l1',
        stepNumber: 3,
        title: '多加 4 cm：胸圍 + 16',
        formula: `每條脇邊 4 ÷ 4 = ${fmt(lv[0].e)} cm，袖襱底降 ${fmt(lv[0].drop)} cm`,
        action: `多加 4 cm：脇邊各往外 ${fmt(lv[0].e)} cm，袖襱底降 ${fmt(lv[0].drop)} cm。完成胸圍 = B + 16 = ${fmt(p.B + 16)} cm。這是稍微寬鬆的襯衫。`,
        why: '放得多，袖襱底也要跟著降一些，不然袖襱會變成淺而寬，手臂往上舉時衣服會被一起拉起來。',
        proTip: '袖襱降多少是設計值，這裡用「每條脇邊加的量 + 0.5 cm」當參考，不是固定規定。',
        shapes: sideLines(3, 0),
      },
      {
        id: 'step-4-l2',
        stepNumber: 4,
        title: '多加 8 cm：胸圍 + 20',
        formula: `每條脇邊 8 ÷ 4 = ${fmt(lv[1].e)} cm，袖襱底降 ${fmt(lv[1].drop)} cm`,
        action: `多加 8 cm：脇邊各往外 ${fmt(lv[1].e)} cm，袖襱底降 ${fmt(lv[1].drop)} cm。完成胸圍 = B + 20 = ${fmt(p.B + 20)} cm。這是夾克、寬鬆外套的大小。`,
        why: '外套裡面還要穿其他衣服，胸圍就要大一點，才能把裡面的衣服包起來又不會緊。',
        proTip: '胸圍加到 20 cm 以上，衣服的肩線會看起來偏窄，通常會同時把肩點再往外 0.5～1 cm。',
        shapes: sideLines(4, 1),
      },
      {
        id: 'step-5-l3',
        stepNumber: 5,
        title: '多加 12 cm：胸圍 + 24',
        formula: `每條脇邊 12 ÷ 4 = ${fmt(lv[2].e)} cm，袖襱底降 ${fmt(lv[2].drop)} cm`,
        action: `多加 12 cm：脇邊各往外 ${fmt(lv[2].e)} cm，袖襱底降 ${fmt(lv[2].drop)} cm。完成胸圍 = B + 24 = ${fmt(p.B + 24)} cm。這是大衣的大小。`,
        why: '大衣要能蓋住厚毛衣，所以做得最大。越大的衣服，袖襱要降得越深，袖子才能配合。',
        proTip: '放量很大時，可以把一部分放在背寬線和胸寬線（袖襱的垂直線），讓袖襱也跟著往外移。這是進階的做法，實務上看款式決定。',
        shapes: sideLines(5, 2),
      },
      {
        id: 'step-6-fixed',
        stepNumber: 6,
        title: '領圍和 BP 完全不動',
        formula: '改的是脇邊；領圍、肩線起點、BP 位置都不變',
        action: '看一下前片：領圍、肩線起點（SNP）、BP 都留在原來的位置，沒有跟著移動。只有脇邊和袖襱底在變。',
        why: 'BP（胸高點）和領圍是跟著身體決定的位置，不會因為衣服大小而改變。如果跟著放大而移動，穿起來胸型的位置就會對不上。',
        proTip: '放大胸圍後，如果還要加胸褶、腰褶，褶尖仍然要對著原本的 BP，不能跟著脇邊移到別的地方。',
        shapes: [
          path('s6-neck-b', segsToPath(g.backNeckCurve), 'structure', { transient: true, accent: 'amber', strokeWidth: 1.4, duration: 0.8 }),
          path('s6-neck-f', segsToPath(b.shS(g.frontNeckCurve)), 'structure', { transient: true, accent: 'amber', strokeWidth: 1.4, delay: 0.6, duration: 0.8 }),
          text('s6-bp', pt(sh(g.BP).x + 1, g.BP.y - 1.4), 'BP 不動', { anchor: 'start', accent: 'amber', weight: 'semibold', delay: 1.2 }),
          text('s6-neck', pt(sh(g.FNP).x - 5, g.FNP.y + 3), '領圍不動', { anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 1.6 }),
        ],
      },
      {
        id: 'step-7-pick',
        stepNumber: 7,
        title: '選「多加 8 cm」來完成',
        formula: `脇邊各加 ${fmt(lv[1].e)} cm；袖襱底降 ${fmt(lv[1].drop)} cm`,
        action: `我們選夾克的大小：在胸圍線下 ${fmt(lv[1].drop)} cm 的位置，從脇邊線往外 ${fmt(lv[1].e)} cm，做前後片的新腋下點。`,
        why: '選定一個大小後，才能畫成一條完整的線。三個大小的畫法一樣，只是數字不同。',
        proTip: '想要別的大小，把「多加的量」除以 4 當每條脇邊的加寬量，再配合降袖襱底，其他畫法都不變。',
        shapes: underarmShapes(b, 's7', 0),
      },
      {
        id: 'step-8-draw',
        stepNumber: 8,
        title: '畫袖襱、肩線和脇邊線',
        formula: '袖襱底水平 → 脇邊垂直往下到臀圍線',
        action: `用圓順的線畫出新的袖襱，再從腋下點垂直往下畫脇邊線，一直畫到臀圍線（腰圍線下 ${HIP_DEPTH} cm）。完成後的胸圍是 ${fmt(half * 2)} cm，臀圍線的圍度也是 ${fmt(half * 2)} cm，比臀圍 ${fmt(p.H)} cm 加 8 cm 還${half * 2 >= p.H + 8 ? '大，夠穿' : '小，需要在下襬再放寬一些'}。`,
        why: '胸圍加大了，脇邊垂直往下，臀圍線的寬度也就跟著變大。畫完要檢查臀圍夠不夠。',
        proTip: '衣身到臀圍線以下時，一定要檢查臀圍。如果不夠，回到 4-3 看怎麼在脇邊補。',
        shapes: [
          path('s8-sh-b', P.back.shoulder, 'structure', { accent: 'indigo', duration: 0.8 }),
          path('s8-arm-b', P.back.arm, 'structure', { accent: 'indigo', delay: 0.7, duration: 1.4 }),
          path('s8-side-b', P.back.side, 'structure', { accent: 'indigo', delay: 2.0, duration: 1.0 }),
          path('s8-sh-f', P.front.shoulder, 'structure', { accent: 'indigo', delay: 3.0, duration: 0.8 }),
          path('s8-arm-f', P.front.arm, 'structure', { accent: 'indigo', delay: 3.7, duration: 1.5 }),
          path('s8-side-f', P.front.side, 'structure', { accent: 'indigo', delay: 5.0, duration: 1.0 }),
        ],
      },
      {
        id: 'step-9-finish',
        stepNumber: 9,
        title: '完成：胸圍加大的衣身',
        formula: `完成胸圍 = B + 20 = ${fmt(p.B + 20)} cm`,
        action: '畫好下襬線（臀圍線）和前後中心線，用粗線描出後片和前片的外框。',
        why: '前後片的脇邊長度要一樣，縫合時才能對齊。畫完後可以量一下兩條脇邊的長度。',
        proTip: '想看看效果，可以把這張紙型和 4-2 的直筒基本型疊在一起，會看到只有袖襱底和脇邊變了。',
        shapes: [
          path('s9-out-b', P.back.outline, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.4 }),
          path('s9-out-f', P.front.outline, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 2.2, duration: 2.4 }),
          text('s9-lb', pt(g.sideX / 2 + 1, yBL + 12), '後片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 4.4 }),
          text('s9-lf', sh(pt((g.sideX + g.bodyWidth) / 2, yBL + 12)), '前片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 4.6 }),
        ],
      },
    ],
  };
}

const lesson: LessonModule = {
  id: '4-6',
  paramKeys: ['B', 'BL', 'W', 'H'],
  build,
};

export default lesson;
