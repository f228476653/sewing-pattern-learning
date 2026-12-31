import type { LessonModule, PatternDraft } from '../types/pattern';
import { DASH, L, computeBodiceGeometry, fmt, path, pt, sloperUnderlay, text, withDefaults } from './kit';
import { HIP_DEPTH, bodyPaths, bodyViewBox, computeBody, straightSides, underarmShapes } from './_unit4a';

/**
 * 4-1 簡易製圖法：不處理褶子，直接在原型上描出直筒衣身。
 */
function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const p = withDefaults(params);
  const g = computeBodiceGeometry(params);
  const o = { drop: 2, eB: 1, eF: 1, backClose: 0, frontClose: 0, ext: 0 };
  const b = computeBody(g, o);
  const { sideX, bustLineY: yBL } = g;
  const WL = b.WL;
  const hemLen = HIP_DEPTH + 2; // 常用：臀圍線下 2 cm，較長的休閒上衣
  const hemY = WL + hemLen;
  const { sb, sf } = straightSides(b, hemY);
  const P = bodyPaths(b, sb, sf);
  const sh = b.sh;
  const half = g.bodyWidth + o.eB + o.eF;
  const gapShoulder = g.backShoulderLength - g.frontShoulderLength;

  return {
    viewBox: bodyViewBox(b, hemY),
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '袖襱底下降', formula: '常用 1.5～2.5 cm（參考值）', value: `${fmt(o.drop)} cm` },
      { label: '脇邊鬆份', formula: '前後片各加（參考值）', value: `${fmt(o.eB)} cm` },
      { label: '衣身全圍（胸圍處）', formula: 'B + 12 + 4 × 鬆份', value: `${fmt(half * 2)} cm` },
      { label: '衣長', formula: '背長 + 臀圍線下 2 cm', value: `${fmt(hemY)} cm` },
    ],
    base: [
      ...sloperUnderlay(g, { part: 'back', prefix: 'bb' }),
      ...sloperUnderlay(g, { part: 'front', prefix: 'bf', dx: b.dxF }),
    ],
    steps: [
      {
        id: 'step-1-idea',
        stepNumber: 1,
        title: '簡易製圖法的想法',
        formula: '簡易製圖 = 原型外框 + 降袖襱底 + 加脇邊鬆份',
        action: `淡淡的線是原型。簡易製圖法的做法是：褶子先不處理，直接沿著原型的肩線、領圍描下來，只改袖襱底和脇邊，再把下襬往下接長。這樣很快就能畫出一件直筒的衣服。`,
        why: '像棉質針織衫、寬鬆的運動衫這類有彈性的布，本身就能順著身體伸縮，不需要精準處理褶子。省掉處理褶子的步驟，畫起來快很多。',
        proTip: '這個方法適合彈性布和寬鬆款式。梭織布（沒有彈性的布）的襯衫、外套要用 4-2 的方法，把褶子好好處理，穿起來才合身。',
        shapes: [
          text('s1-t-b', pt(sideX / 2, yBL + 8), '後片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 0.3 }),
          text('s1-t-f', sh(pt((sideX + g.bodyWidth) / 2, yBL + 8)), '前片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 0.6 }),
        ],
      },
      {
        id: 'step-2-drop',
        stepNumber: 2,
        title: '袖襱底往下降',
        formula: `新袖襱底 = 胸圍線下 ${fmt(o.drop)} cm`,
        action: `在脇邊線上，從胸圍線往下 ${fmt(o.drop)} cm 做記號，畫一條水平的輔助線，這裡就是新的袖襱底高度。前片、後片都一樣。`,
        why: '袖襱底降低，手臂才有空間往上抬。如果袖襱底還停在原型的位置，衣服會緊貼腋下，一抬手就被拉起來。',
        proTip: '降 2 cm 是針織上衣常用的參考值。越寬鬆、布越厚，降得越多。',
        shapes: [
          path('s2-gl-b', L(pt(sideX - 4, yBL + o.drop), pt(sideX + 3, yBL + o.drop)), 'construction', { dashArray: DASH, accent: 'indigo', duration: 0.8 }),
          path('s2-gl-f', L(sh(pt(sideX - 3, yBL + o.drop)), sh(pt(sideX + 4, yBL + o.drop))), 'construction', { dashArray: DASH, accent: 'indigo', delay: 0.5, duration: 0.8 }),
          ...underarmShapes(b, 's2', 0.8, 'drop'),
        ],
      },
      {
        id: 'step-3-ease',
        stepNumber: 3,
        title: '脇邊往外加鬆份',
        formula: `胸圍 = B + 12（原型已有）+ 4 × ${fmt(o.eB)} cm`,
        action: `從原本的脇邊線往外各 ${fmt(o.eB)} cm，在新袖襱底高度做記號，就是新的腋下點。前、後片都加。這樣胸圍從原型的 ${fmt(g.bodyWidth * 2)} cm 變成 ${fmt(half * 2)} cm。`,
        why: '原型已經有 12 cm 的基本鬆份，剛好夠活動。想要寬鬆的感覺，就在脇邊再多加一些。前後片平均加，脇邊線才會留在身體正側面。',
        proTip: `每邊加 ${fmt(o.eB)} cm 是參考值。想更寬鬆就多加，但每一邊加的量前後要相同，不然脇邊會偏掉。`,
        shapes: underarmShapes(b, 's3', 0, 'ease'),
      },
      {
        id: 'step-4-shoulder',
        stepNumber: 4,
        title: '肩線直接用原型的',
        formula: '肩線 = 原型的肩線，不處理肩褶',
        action: `前肩線、後肩線都照原型描下來。後肩線比前肩線長 ${fmt(gapShoulder)} cm，這是原本後肩褶的寬度，現在不縫褶子，就當作後肩的鬆份。`,
        why: '彈性布可以把這 1 cm 多一點的差距自然撐開或吃掉，不需要另外處理。所以簡易製圖才可以省掉後肩褶。',
        proTip: '如果用的是不太有彈性的布，這個差距要縮縫成「吃勢」，或回去用 4-2 的方法把肩褶關起來。',
        shapes: [
          path('s4-sh-b', P.back.shoulder, 'structure', { accent: 'indigo', duration: 1.0 }),
          path('s4-sh-f', P.front.shoulder, 'structure', { accent: 'indigo', delay: 0.9, duration: 1.0 }),
        ],
      },
      {
        id: 'step-5-armhole-b',
        stepNumber: 5,
        title: '畫後袖襱',
        formula: '後袖襱 = SP → 貼背寬線 → 新腋下點',
        action: `從後肩點 SP 開始，順著原型的袖襱弧線往下，到接近背寬線的地方，再慢慢彎向新的腋下點。最後在腋下點的線要是水平的。量一下，後袖襱約 ${fmt(b.armLenB)} cm。`,
        why: '袖襱上半段不變，只有下半段隨著腋下點降低、外移。這樣袖襱形狀還是原型的好形狀，只是變深一些。',
        proTip: '線要一筆畫順，不要畫幾段接起來，不然袖襱會有稜角。可以用彎尺（袖襱尺）輔助。',
        shapes: [path('s5-arm-b', P.back.arm, 'structure', { accent: 'indigo', duration: 1.6 })],
      },
      {
        id: 'step-6-armhole-f',
        stepNumber: 6,
        title: '畫前袖襱（不關胸褶）',
        formula: '前袖襱 = SP → 胸褶位置跨過去 → 新腋下點',
        action: `前片的胸褶也不處理。從前肩點 SP 往下，順著原型的袖襱，到胸褶的地方直接用一條圓順的線連過去，再接到新的腋下點。量一下，前袖襱約 ${fmt(b.armLenF)} cm。`,
        why: '胸褶的量這樣會自然留在袖襱上，變成袖襱的鬆份。彈性布能把這些鬆份吸收，不用另外車褶子。',
        proTip: '胸部比較豐滿的人（B 90 cm 以上），省略胸褶會讓前身偏短、下襬往上翹，要改用 4-2 的方法。',
        shapes: [path('s6-arm-f', P.front.arm, 'structure', { accent: 'indigo', duration: 1.8 })],
      },
      {
        id: 'step-7-side-hem',
        stepNumber: 7,
        title: '畫脇邊線和下襬',
        formula: `衣長 = 背長 + ${hemLen} cm（及臀長度，參考值）`,
        action: `從新的腋下點往下畫垂直線，一直到腰圍線下 ${hemLen} cm 的地方。再畫水平的下襬線，連到後中心線和前中心線，兩條中心線都要垂直。`,
        why: '直筒衣身的兩側垂直、下襬水平，成品就是一個方正的盒子。中心線垂直，才會對著布的直紋。',
        proTip: `衣長是設計值，可以自己決定。這裡用腰圍線下 ${hemLen} cm，約到臀部附近。想改短或加長，下一課會練習。`,
        shapes: [
          path('s7-side-b', P.back.side, 'structure', { accent: 'indigo', duration: 1.2 }),
          path('s7-side-f', P.front.side, 'structure', { accent: 'indigo', delay: 1.0, duration: 1.2 }),
          path('s7-hem-b', P.back.hem, 'structure', { accent: 'indigo', delay: 2.0, duration: 0.9 }),
          path('s7-cb', P.back.cb, 'structure', { accent: 'indigo', delay: 2.8, duration: 1.2 }),
          path('s7-hem-f', P.front.hem, 'structure', { accent: 'indigo', delay: 3.8, duration: 0.9 }),
          path('s7-cf', P.front.cf, 'structure', { accent: 'indigo', delay: 4.6, duration: 1.2 }),
        ],
      },
      {
        id: 'step-8-finish',
        stepNumber: 8,
        title: '完成：簡易直筒衣身',
        formula: `檢查：臀圍 ${fmt(p.H)} cm 要小於衣身全圍 ${fmt(half * 2)} cm`,
        action: `把後片和前片的外框用粗線描一遍。檢查衣身全圍 ${fmt(half * 2)} cm 是否比臀圍 ${fmt(p.H)} cm 大：${half * 2 >= p.H + 8 ? '夠大，穿得進去也有餘裕' : '偏緊，可以在下襬加大一點，或把脇邊鬆份加多'}。`,
        why: '衣長到臀部以下時，臀部通常比胸部更寬。如果衣身全圍比臀圍還小，穿起來下襬會繃住。',
        proTip: '簡易製圖法適合快速試做。畫好先用便宜的布做一件試穿，確定寬度、衣長，再用正式的布裁剪。',
        shapes: [
          path('s8-out-b', P.back.outline, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.4 }),
          path('s8-out-f', P.front.outline, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 2.2, duration: 2.4 }),
          text('s8-lb', pt(sideX / 2 + 1, yBL + 9), '後片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 4.4 }),
          text('s8-lf', sh(pt((sideX + g.bodyWidth) / 2, yBL + 9)), '前片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 4.6 }),
        ],
      },
    ],
  };
}

const lesson: LessonModule = {
  id: '4-1',
  paramKeys: ['B', 'BL', 'W', 'H'],
  build,
};

export default lesson;
