import type { LessonModule, PatternDraft } from '../types/pattern';
import { DASH, computeBodiceGeometry, fmt, path, point, pt, segsToPath, sloperUnderlay, text } from './kit';
import { HIP_DEPTH, bodyPaths, bodyViewBox, computeBody, straightSides, underarmShapes } from './_unit4a';

/**
 * 4-4 上袖袖襱鬆份：有袖與無袖的袖襱差異、袖襱底下降、肩線加寬。
 */
function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const g = computeBodiceGeometry(params);
  const o = { drop: 2, eB: 1, eF: 1, backClose: 0.5, frontClose: 2 / 3, ext: 0.5 };
  const b = computeBody(g, o);
  // 無袖（比較用）：袖襱底不降、脇邊不加，肩線縮 1 cm
  const sl = computeBody(g, { drop: 0, eB: 0, eF: 0, backClose: 0.5, frontClose: 2 / 3, ext: -1, dxF: b.dxF });
  const sh = b.sh;
  const WL = b.WL;
  const HL = WL + HIP_DEPTH;
  const { sb, sf } = straightSides(b, HL);
  const P = bodyPaths(b, sb, sf);
  const PS = bodyPaths(sl, straightSides(sl, HL).sb, straightSides(sl, HL).sf);
  const AH = b.armLenB + b.armLenF;
  const AH0 = g.backArmholeLength + g.frontArmholeLength;
  const capEase = AH * 0.05;
  const yBL = g.bustLineY;

  return {
    viewBox: bodyViewBox(b, HL),
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '原型袖襱總長 AH', formula: '前 AH + 後 AH', value: `${fmt(AH0)} cm` },
      { label: '上袖衣身袖襱總長 AH', formula: '袖襱底下降 + 脇邊加寬 + 肩點加寬後', value: `${fmt(AH)} cm` },
      { label: '袖山吃勢（參考）', formula: 'AH × 約 5%', value: `${fmt(capEase)} cm` },
      { label: '肩點加寬', formula: '常用 0.5～1 cm', value: `${fmt(o.ext)} cm` },
    ],
    base: [
      ...sloperUnderlay(g, { part: 'back', prefix: 'bb' }),
      ...sloperUnderlay(g, { part: 'front', prefix: 'bf', dx: b.dxF }),
    ],
    steps: [
      {
        id: 'step-1-ah',
        stepNumber: 1,
        title: '先看原型的袖襱',
        formula: `原型 AH = 前 ${fmt(g.frontArmholeLength)} + 後 ${fmt(g.backArmholeLength)} = ${fmt(AH0)} cm`,
        action: `原型的袖襱是貼身的版本：前袖襱約 ${fmt(g.frontArmholeLength)} cm，後袖襱約 ${fmt(g.backArmholeLength)} cm，合起來叫 AH，等於 ${fmt(AH0)} cm。袖子的袖山長度就是依照 AH 來做的。`,
        why: '袖襱長度（AH）是衣身和袖子的接縫長度。衣身袖襱改了，袖子就要跟著改。所以改袖襱之前，先量好原本的長度當比較。',
        proTip: '量袖襱時，尺要立著沿著線量，只量到線的位置，不要含縫份。前後分開量、再相加。',
        shapes: [
          path('s1-ah-b', segsToPath(g.backArmhole), 'structure', { transient: true, accent: 'amber', strokeWidth: 1.2, duration: 1.4 }),
          path('s1-ah-f1', segsToPath(b.shS(g.frontArmholeUpper)), 'structure', { transient: true, accent: 'amber', strokeWidth: 1.2, delay: 1.3, duration: 0.9 }),
          path('s1-ah-f2', segsToPath(b.shS(g.frontArmholeLower)), 'structure', { transient: true, accent: 'amber', strokeWidth: 1.2, delay: 2.1, duration: 0.9 }),
        ],
      },
      {
        id: 'step-2-sleeveless',
        stepNumber: 2,
        title: '無袖和有袖，袖襱不一樣',
        formula: '無袖：袖襱底不降、肩縮 1 cm；有袖：袖襱底降、肩加寬',
        action: `虛線是無袖背心的袖襱：袖襱底留在原型的位置，肩點往領口縮 1 cm，這樣袖襱才不會鬆垮、露出內衣。這一課要畫的是有袖的衣服，袖襱要反過來，往下、往外放大。`,
        why: '無袖的袖襱直接露在外面，要貼著身體才好看。有袖的袖襱被袖子蓋住，而且袖子本身會佔掉一圈空間，所以衣身的袖襱要大一圈才不會卡住手臂。',
        proTip: '這是兩種完全不同的設計。同一張原型要做背心，就走「收」；要做有袖衣服，就走「放」。',
        shapes: [
          path('s2-sl-b', PS.back.arm, 'construction', { dashArray: DASH, accent: 'indigo', duration: 1.4 }),
          path('s2-sl-f', PS.front.arm, 'construction', { dashArray: DASH, accent: 'indigo', delay: 1.2, duration: 1.4 }),
          path('s2-sl-sh-b', PS.back.shoulder, 'construction', { dashArray: DASH, accent: 'indigo', delay: 0.2, duration: 0.8 }),
          path('s2-sl-sh-f', PS.front.shoulder, 'construction', { dashArray: DASH, accent: 'indigo', delay: 1.4, duration: 0.8 }),
          text('s2-sl-t', pt(g.sideX - 7, yBL + 6), '無袖的袖襱', { anchor: 'middle', accent: 'indigo', weight: 'semibold', delay: 2.4 }),
        ],
      },
      {
        id: 'step-3-drop',
        stepNumber: 3,
        title: '袖襱底往下降',
        formula: `新袖襱底 = 胸圍線下 ${fmt(o.drop)} cm`,
        action: `從胸圍線在脇邊線上往下 ${fmt(o.drop)} cm 做記號。前、後片都一樣。`,
        why: '袖子的袖下縫要接在袖襱底，袖襱底降低，手臂放下時衣服不會頂住腋下，抬手時也不會把整件衣服帶上去。',
        proTip: `${fmt(o.drop)} cm 是襯衫、洋裝這類有袖薄衣常用的參考值。厚外套要降更多，下一課會練習。`,
        shapes: underarmShapes(b, 's3', 0, 'drop'),
      },
      {
        id: 'step-4-ease',
        stepNumber: 4,
        title: '脇邊加鬆份',
        formula: `脇邊各加 ${fmt(o.eB)} cm`,
        action: `在新袖襱底的高度，從脇邊線往外 ${fmt(o.eB)} cm 做新的腋下點。前後片都加。`,
        why: '袖襱底降低之後，如果脇邊不放寬，袖襱會變得又深又窄，手臂擺動時卡在腋下。往外加一點，袖襱的形狀才寬鬆。',
        proTip: '降低袖襱底和加脇邊鬆份要一起做。只降不加，袖襱會變成細長的形狀，很不舒服。',
        shapes: underarmShapes(b, 's4', 0, 'ease'),
      },
      {
        id: 'step-5-shoulder',
        stepNumber: 5,
        title: '肩點加寬',
        formula: `肩點沿肩線往外 ${fmt(o.ext)} cm`,
        action: `沿著肩線，把前、後肩點各往外延長 ${fmt(o.ext)} cm，得到新的肩點。後肩線順便接成直線，維持後肩的吃勢。`,
        why: '有袖的衣服，袖子是接在肩點下面一點的位置。肩點稍微往外，袖子的位置才會剛好落在手臂的根部，肩膀看起來不會太窄。',
        proTip: '常用加 0.5～1 cm。加太多會有垮肩的感覺。前後要加一樣的量，不然肩線接起來長度不對。',
        shapes: [
          path('s5-sh-b', P.back.shoulder, 'structure', { accent: 'indigo', duration: 1.0 }),
          path('s5-sh-f', P.front.shoulder, 'structure', { accent: 'indigo', delay: 0.9, duration: 1.0 }),
          point('s5-sp-b', b.spB, "SP'", { accent: 'amber', labelOffset: { dx: 0.6, dy: -1.8 }, anchor: 'start', delay: 0.9 }),
          point('s5-sp-f', sh(b.spF), "SP'", { accent: 'amber', labelOffset: { dx: -0.6, dy: -1.8 }, anchor: 'end', delay: 1.8 }),
        ],
      },
      {
        id: 'step-6-armhole',
        stepNumber: 6,
        title: '畫新的袖襱線',
        formula: '袖襱 = 新肩點 → 貼背寬／胸寬線 → 新腋下點',
        action: `用一條圓順的線，從新的肩點連到新的腋下點。上半段順著原型的弧線，下半段慢慢轉向新的腋下點，腋下點的線要水平。`,
        why: '袖襱要圓順，沒有折角，袖子縫上去才會平整。上半段維持原型的弧度，是因為肩膀到手臂的形狀沒有改變。',
        proTip: '先用鉛筆輕輕畫，再擦、再修，不要一次畫死。畫好後把尺立起來量袖襱，下一步要用。',
        shapes: [
          path('s6-arm-b', P.back.arm, 'structure', { accent: 'indigo', duration: 1.6 }),
          path('s6-arm-f', P.front.arm, 'structure', { accent: 'indigo', delay: 1.5, duration: 1.6 }),
        ],
      },
      {
        id: 'step-7-measure',
        stepNumber: 7,
        title: '量新的袖襱長度',
        formula: `新 AH = 前 ${fmt(b.armLenF)} + 後 ${fmt(b.armLenB)} = ${fmt(AH)} cm`,
        action: `量新的袖襱：前袖襱約 ${fmt(b.armLenF)} cm，後袖襱約 ${fmt(b.armLenB)} cm，合計 ${fmt(AH)} cm，比原型的 ${fmt(AH0)} cm 長了 ${fmt(AH - AH0)} cm。這個長度要記下來，單元五畫袖子時，袖山要比它長一點，多出來的量就是「吃勢」。`,
        why: '袖山曲線比袖襱稍微長一點，縫合時把多的量均勻縮進去，袖山才會有立體的圓弧，包住肩膀。吃勢太少袖子會平，太多會起皺。',
        proTip: `袖山吃勢常見的參考值是袖襱總長的 4～5% 左右，這裡約 ${fmt(capEase)} cm。厚布料吃勢少一點，薄軟的布可以多一點。`,
        shapes: [
          path('s7-ah-b', P.back.arm, 'structure', { transient: true, accent: 'amber', strokeWidth: 1.2, duration: 1.2 }),
          path('s7-ah-f', P.front.arm, 'structure', { transient: true, accent: 'amber', strokeWidth: 1.2, delay: 1.0, duration: 1.2 }),
          text('s7-ah-t', pt(g.sideX / 2, yBL + 6), `AH = ${fmt(AH)} cm`, { anchor: 'middle', accent: 'amber', weight: 'semibold', size: 'lg', delay: 2.0 }),
        ],
      },
      {
        id: 'step-8-finish',
        stepNumber: 8,
        title: '完成：上袖衣身',
        formula: '脇邊垂直往下，下襬在臀圍線',
        action: `從新的腋下點垂直往下畫脇邊線，一直到臀圍線（腰圍線下 ${HIP_DEPTH} cm），再畫下襬和前後中心線。用粗線描出後片和前片的外框。`,
        why: '袖襱以下的畫法和直筒衣身相同，所以這一步和 4-2 一樣。重點在於袖襱：它已經是「上袖用」的大小了。',
        proTip: '前後袖襱長度、肩線長度（後肩要比前肩多出吃勢）都量一次再裁。這些尺寸錯了，袖子縫上去就會歪。',
        shapes: [
          path('s8-out-b', P.back.outline, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.4 }),
          path('s8-out-f', P.front.outline, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 2.2, duration: 2.4 }),
          text('s8-lb', pt(g.sideX / 2 + 1, yBL + 12), '後片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 4.4 }),
          text('s8-lf', sh(pt((g.sideX + g.bodyWidth) / 2, yBL + 12)), '前片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 4.6 }),
        ],
      },
    ],
  };
}

const lesson: LessonModule = {
  id: '4-4',
  paramKeys: ['B', 'BL', 'W'],
  build,
};

export default lesson;
