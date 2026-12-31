import type { LessonModule, PatternDraft } from '../types/pattern';
import { DASH, computeBodiceGeometry, fmt, path, point, pt, sloperUnderlay, text } from './kit';
import { HIP_DEPTH, bodyPaths, bodyViewBox, computeBody, straightSides, underarmShapes } from './_unit4a';

/**
 * 4-5 袖襱尺寸變化：襯衫、夾克、大衣三種袖襱深，脇邊與肩點跟著連動。
 */
function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const g = computeBodiceGeometry(params);
  const common = { backClose: 0.5, frontClose: 2 / 3 };
  const lv = [
    { name: '襯衫', drop: 1.5, e: 1, ext: 0.5 },
    { name: '夾克', drop: 3, e: 1.5, ext: 1 },
    { name: '大衣', drop: 5, e: 2.5, ext: 1.5 },
  ];
  const dxF = 6 + 2 * lv[2].e; // 三個等級共用，前後片之間才不會互相擠到
  const bs = lv.map((l) => computeBody(g, { ...common, drop: l.drop, eB: l.e, eF: l.e, ext: l.ext, dxF }));
  const pick = 1;
  const b = bs[pick];
  const sh = b.sh;
  const WL = b.WL;
  const HL = WL + HIP_DEPTH;
  const yBL = g.bustLineY;
  const { sb, sf } = straightSides(b, HL);
  const P = bodyPaths(b, sb, sf);
  const PL = bs.map((bb) => bodyPaths(bb, straightSides(bb, HL).sb, straightSides(bb, HL).sf));
  /** 顯示到第 upto 級為止的袖襱（暫時圖形，只在這一步出現），最新的一級用橘色 */
  const showLevels = (step: number, upto: number) =>
    Array.from({ length: upto + 1 }, (_, i) => {
      const fresh = i === upto;
      const d = fresh ? 0.2 : 0;
      return [
        path(`s${step}-lv${i}-arm-b`, PL[i].back.arm, 'construction', { transient: true, dashArray: DASH, accent: fresh ? 'amber' : 'indigo', delay: d, duration: fresh ? 1.2 : 0.4 }),
        path(`s${step}-lv${i}-arm-f`, PL[i].front.arm, 'construction', { transient: true, dashArray: DASH, accent: fresh ? 'amber' : 'indigo', delay: d + (fresh ? 1.0 : 0), duration: fresh ? 1.2 : 0.4 }),
        text(`s${step}-lv${i}-t`, pt(bs[i].UB.x + 0.8, bs[i].UB.y + 0.4), lv[i].name, { anchor: 'start', accent: fresh ? 'amber' : 'slate', weight: 'semibold', delay: d + 0.3 }),
      ];
    }).flat();
  const levelText = (i: number) => `降 ${fmt(lv[i].drop)}、脇邊各加 ${fmt(lv[i].e)}、肩點加 ${fmt(lv[i].ext)}`;

  return {
    viewBox: bodyViewBox(b, HL),
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: lv.map((l) => ({
      label: `${l.name}：袖襱底下降`,
      formula: `脇邊各加 ${fmt(l.e)}、肩點加 ${fmt(l.ext)}（參考值）`,
      value: `${fmt(l.drop)} cm`,
    })),
    base: [
      ...sloperUnderlay(g, { part: 'back', prefix: 'bb' }),
      ...sloperUnderlay(g, { part: 'front', prefix: 'bf', dx: dxF }),
    ],
    steps: [
      {
        id: 'step-1-sloper',
        stepNumber: 1,
        title: '原型的袖襱底在胸圍線',
        formula: '原型袖襱底 = 胸圍線上的腋下點',
        action: '淡淡的線是原型。原型的袖襱底剛好在胸圍線上，袖襱很貼身。穿得越厚、款式越寬鬆，袖襱就要放得越大。這一課用三個等級來比較：襯衫、夾克、大衣。',
        why: '袖襱的大小決定手臂能抬多高、能動多少。薄的衣服貼著身體，袖襱小一點才不會有多餘的布堆在腋下；厚的外套裡面還要穿其他衣服，袖襱就要大。',
        proTip: '三個等級的數字都是常用的參考值，各家教材略有不同。重點是記住：越厚越大，而且脇邊和肩點要一起放。',
        shapes: [
          text('s1-ub', pt(g.sideX - 0.5, yBL + 2.2), '原型袖襱底', { accent: 'amber', weight: 'semibold', anchor: 'end', delay: 0.2 }),
          text('s1-uf', sh(pt(g.sideX + 0.5, yBL + 2.2)), '原型袖襱底', { accent: 'amber', weight: 'semibold', anchor: 'start', delay: 0.5 }),
        ],
      },
      {
        id: 'step-2-shirt',
        stepNumber: 2,
        title: '等級一：襯衫',
        formula: levelText(0),
        action: `薄布襯衫：袖襱底往下 ${fmt(lv[0].drop)} cm，脇邊各往外 ${fmt(lv[0].e)} cm，肩點往外 ${fmt(lv[0].ext)} cm，畫出虛線的袖襱。`,
        why: '襯衫貼近身體，只需要一點點空間。袖襱太大的話，手放下時腋下會堆一堆布。',
        proTip: '穿襯衫的人手臂常常往前伸（打字、拿東西），所以背寬那邊要有一些鬆份，這個鬆份是由肩點和脇邊的加寬來提供的。',
        shapes: showLevels(2, 0),
      },
      {
        id: 'step-3-jacket',
        stepNumber: 3,
        title: '等級二：夾克',
        formula: levelText(1),
        action: `夾克（裡面可能穿襯衫或薄毛衣）：袖襱底往下 ${fmt(lv[1].drop)} cm，脇邊各往外 ${fmt(lv[1].e)} cm，肩點往外 ${fmt(lv[1].ext)} cm。`,
        why: '外套裡面還有一層衣服，袖襱要多出一層衣服的厚度。降得多，手臂才不會被裡面的衣服擋住。',
        proTip: '有墊肩的夾克，肩點通常也會再往外一點，因為墊肩把肩線的位置撐高、撐寬了。',
        shapes: showLevels(3, 1),
      },
      {
        id: 'step-4-coat',
        stepNumber: 4,
        title: '等級三：大衣',
        formula: levelText(2),
        action: `大衣（裡面可能穿厚毛衣或夾克）：袖襱底往下 ${fmt(lv[2].drop)} cm，脇邊各往外 ${fmt(lv[2].e)} cm，肩點往外 ${fmt(lv[2].ext)} cm。袖襱變得又深又寬。`,
        why: '大衣要容納最多層的衣服，也要讓手臂能自由揮動，所以袖襱的深度和寬度都最大。',
        proTip: '袖襱降到 5 cm 以上時，袖子也要配合改成較寬的版型（單元五會教），否則手臂抬起來衣服會被緊緊拉住。',
        shapes: showLevels(4, 2),
      },
      {
        id: 'step-5-link',
        stepNumber: 5,
        title: '為什麼脇邊和肩點要一起加',
        formula: '袖襱降得越多，脇邊與肩點也跟著加越多',
        action: '對照三個等級的記號：袖襱底越低，腋下點離脇邊越遠。如果只往下降、不往外放，袖襱會變成又深又窄的形狀。',
        why: '袖襱降低的位置，剛好是身體比較寬的地方。往下降而不往外放，袖襱的上下距離長了，左右距離卻沒變，手臂一動就會被前後的布夾住。',
        proTip: '一個簡單的記法：每降 1 cm，脇邊大約多加 0.5 cm。這是常用的經驗法則，不是精確的規定。',
        shapes: [0, 1, 2].flatMap((i) => [
          path(`s5-arm-b-${i}`, PL[i].back.arm, 'construction', { transient: true, dashArray: DASH, accent: 'indigo', delay: i * 0.5, duration: 0.5 }),
          path(`s5-arm-f-${i}`, PL[i].front.arm, 'construction', { transient: true, dashArray: DASH, accent: 'indigo', delay: i * 0.5, duration: 0.5 }),
          path(`s5-side-b-${i}`, `M ${bs[i].UB.x.toFixed(2)} ${bs[i].UB.y.toFixed(2)} L ${bs[i].UB.x.toFixed(2)} ${(bs[i].UB.y + 7).toFixed(2)}`, 'construction', { transient: true, dashArray: DASH, accent: 'indigo', delay: i * 0.5, duration: 0.6 }),
          path(`s5-side-f-${i}`, `M ${bs[i].sh(bs[i].UF).x.toFixed(2)} ${bs[i].UF.y.toFixed(2)} L ${bs[i].sh(bs[i].UF).x.toFixed(2)} ${(bs[i].UF.y + 7).toFixed(2)}`, 'construction', { transient: true, dashArray: DASH, accent: 'indigo', delay: i * 0.5 + 0.2, duration: 0.6 }),
        ]),
      },
      {
        id: 'step-6-move',
        stepNumber: 6,
        title: '袖襱大小與活動',
        formula: '袖襱低而寬 → 手臂好抬；袖襱高而窄 → 合身好看',
        action: '袖襱越低、越寬，手臂往上舉時，衣服被帶起來的量越小，活動越方便，但手臂放下時腋下會有多一點布。袖襱越高、越窄，外觀越合身俐落，但手臂抬起時比較受限制。',
        why: '這是「好看」和「好動」的取捨。沒有一個尺寸適合所有衣服，要依款式決定。經常需要大動作的衣服（外套、工作服）選偏大；正式、合身的衣服選偏小。',
        proTip: '想知道自己的衣服是不是合適，穿上後手臂向前、向上各舉一次，如果衣服整件被拉起、或勒到腋下，就是袖襱太小或太高。',
        shapes: [
          text('s6-t1', pt(g.sideX / 2, yBL + 8), '低而寬：好動', { anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 0.2 }),
          text('s6-t2', pt(g.sideX / 2, yBL + 10.5), '高而窄：合身', { anchor: 'middle', accent: 'indigo', weight: 'semibold', delay: 0.6 }),
        ],
      },
      {
        id: 'step-7-pick',
        stepNumber: 7,
        title: '選夾克等級來完成',
        formula: levelText(1),
        action: `我們用夾克等級來畫完成的衣身：袖襱底往下 ${fmt(lv[1].drop)} cm，脇邊各加 ${fmt(lv[1].e)} cm，肩點各往外 ${fmt(lv[1].ext)} cm。標出新的肩點和腋下點。`,
        why: '選好一個等級，才能把線畫成一條。三個等級的畫法完全一樣，只是數字不同，所以學會一個，其他的換數字就行。',
        proTip: '實際做衣服時，不一定要照這三組數字。可以先用最接近的一組，做白胚試穿後再微調。',
        shapes: [
          ...underarmShapes(b, 's7', 0),
          point('s7-sp-b', b.spB, "SP'", { accent: 'amber', labelOffset: { dx: 0.6, dy: -1.8 }, anchor: 'start', delay: 1.4 }),
          point('s7-sp-f', sh(b.spF), "SP'", { accent: 'amber', labelOffset: { dx: -0.6, dy: -1.8 }, anchor: 'end', delay: 1.7 }),
        ],
      },
      {
        id: 'step-8-draw',
        stepNumber: 8,
        title: '畫肩線與袖襱線',
        formula: '肩線 → 袖襱 → 腋下點，一氣呵成',
        action: `用直線連好前、後肩線，再畫圓順的袖襱線到新的腋下點。量一下：後袖襱 ${fmt(b.armLenB)} cm、前袖襱 ${fmt(b.armLenF)} cm。`,
        why: '袖襱比原型大了很多，更要注意是不是圓順。有折角的袖襱，袖子縫上去會有一個地方特別緊。',
        proTip: '把三個等級的袖襱長度記下來比較，你會發現越深越長，單元五的袖子就要跟著改袖山高度與袖寬。',
        shapes: [
          path('s8-sh-b', P.back.shoulder, 'structure', { accent: 'indigo', duration: 0.9 }),
          path('s8-arm-b', P.back.arm, 'structure', { accent: 'indigo', delay: 0.8, duration: 1.5 }),
          path('s8-sh-f', P.front.shoulder, 'structure', { accent: 'indigo', delay: 2.2, duration: 0.9 }),
          path('s8-arm-f', P.front.arm, 'structure', { accent: 'indigo', delay: 3.0, duration: 1.6 }),
        ],
      },
      {
        id: 'step-9-finish',
        stepNumber: 9,
        title: '完成：夾克袖襱的衣身',
        formula: '脇邊垂直往下，下襬在臀圍線',
        action: `從新的腋下點垂直往下，畫到臀圍線（腰圍線下 ${HIP_DEPTH} cm），再畫下襬和前後中心線。把後片和前片的外框用粗線描一遍。`,
        why: '袖襱以下的畫法與直筒衣身相同。這一課只有袖襱、脇邊、肩點三個地方不同。',
        proTip: '想換成襯衫或大衣等級，只要把步驟七的三個數字換掉，其他畫法都一樣。',
        shapes: [
          path('s9-out-b', P.back.outline, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.4 }),
          path('s9-out-f', P.front.outline, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 2.2, duration: 2.4 }),
          text('s9-lb', pt(g.sideX / 2 + 1, yBL + 12), '後片（夾克）', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 4.4 }),
          text('s9-lf', sh(pt((g.sideX + g.bodyWidth) / 2, yBL + 12)), '前片（夾克）', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 4.6 }),
        ],
      },
    ],
  };
}

const lesson: LessonModule = {
  id: '4-5',
  paramKeys: ['B', 'BL', 'W'],
  build,
};

export default lesson;
