import type { LessonModule, PatternDraft } from '../types/pattern';
import {
  DASH,
  L,
  continuePath,
  dim,
  fmt,
  path,
  point,
  pt,
  reverseSegs,
  segsToPath,
  shiftSegs,
  sloperUnderlay,
  text,
  type Pt,
} from './kit';
import { capPolyline, computeSleeveGeometry, grainLine, notchTick, polyLength, sampleSegs } from './_unit5a';

/**
 * 5-3 接袖的構成與製圖法：身片放左邊，袖子放右邊，袖幅線對齊胸圍線，
 * 講清楚袖山高、袖幅、吃勢和合印是怎麼和袖襱對應的。
 * （完整的逐步畫法在 2-5，這一課專心講「為什麼」。）
 */
function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const s = computeSleeveGeometry(params);
  const g = s.bodice;
  const SL = s.sleeveLength;
  const ox = g.bodyWidth + s.backHalfWidth + 7;
  const oy = g.bustLineY - s.capHeight;
  const S = (p: Pt): Pt => pt(p.x + ox, p.y + oy);
  const sSegs = (segs: Parameters<typeof shiftSegs>[0]) => shiftSegs(segs, ox, oy);
  const yBL = g.bustLineY;
  const sideX = g.sideX;

  const minX = -7;
  const maxX = ox + s.frontHalfWidth + 9;
  const minY = Math.min(g.frontTopY, g.backSNP.y) - 5;
  const maxY = Math.max(g.params.BL, oy + SL) + 6;
  const k = (maxX - minX) / 63;

  const cap = capPolyline(s).map(S);
  const capLen = polyLength(cap);
  const flat = s.frontNotchLength;
  const backAHpts = sampleSegs(g.backArmhole, 14);
  const backNotchArc = polyLength(backAHpts) - flat;
  const frontLowPts = sampleSegs(g.frontArmholeLower, 14);
  const easePct = (s.ease / s.totalAH) * 100;
  const backCapUp = reverseSegs(sSegs(s.backCap));
  const outlineSleeve = `${L(S(s.backWrist), S(s.backUnderarm))} ${continuePath(backCapUp)} ${continuePath(sSegs(s.frontCap))} ${L(S(s.frontUnderarm), S(s.frontWrist), S(s.backWrist)).replace(/^M [\d.-]+ [\d.-]+ /, '')}`;
  const easePts = cap.filter((_, i) => {
    const a = polyLength(cap.slice(0, i + 1));
    return a >= flat && a <= capLen - flat;
  });

  return {
    viewBox: { minX, minY, width: maxX - minX, height: maxY - minY },
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '袖山高', formula: '肩點中點到胸圍線 × 5/6', value: `${fmt(s.capHeight)} cm` },
      { label: '袖幅', formula: '前 AH + (後 AH + 1 + ★) 兩條斜線', value: `${fmt(s.sleeveWidth)} cm` },
      { label: '袖山弧線', formula: '前 + 後', value: `${fmt(s.capLength)} cm` },
      { label: '身片袖襱 AH', formula: '前 AH + 後 AH', value: `${fmt(s.totalAH)} cm` },
      { label: '吃勢', formula: '袖山弧線 − AH', value: `${fmt(s.ease)} cm（${fmt(easePct)}%）` },
      { label: '前／後吃勢', formula: '各自的曲線長 − 各自的 AH', value: `${fmt(s.frontEase)}／${fmt(s.backEase)} cm` },
    ],
    base: sloperUnderlay(g, { part: 'both', labels: false }),
    steps: [
      {
        id: 'step-1-ah',
        stepNumber: 1,
        title: '接袖的原則：袖子是為袖襱量身訂做的',
        formula: '袖子的所有尺寸，都從身片的袖襱長 AH 來',
        action: `接袖就是把一片袖子，縫到身片的袖襱上。身片後袖襱 ${fmt(s.backAH)} cm、前袖襱 ${fmt(s.frontAH)} cm，合計 AH = ${fmt(s.totalAH)} cm。袖子的袖山弧線，必須比這條袖襱長一點點，才縫得上去，也才有立體感。`,
        why: '袖襱是一個圈，袖山是圍著這個圈的曲線。圈有多大，袖山就要跟著多大。所以接袖的版型，永遠先量袖襱，再畫袖子。',
        proTip: '前袖襱要量「不含胸褶」的長度，後袖襱就量整條。量的時候軟尺立起來沿線量，平放會量短。',
        shapes: [
          path('s1-back', segsToPath(g.backArmhole), 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true, duration: 1.2 }),
          path('s1-front-up', segsToPath(g.frontArmholeUpper), 'structure', { accent: 'indigo', strokeWidth: 1.4, transient: true, delay: 1.0, duration: 0.8 }),
          path('s1-front-lo', segsToPath(g.frontArmholeLower), 'structure', { accent: 'indigo', strokeWidth: 1.4, transient: true, delay: 1.6, duration: 0.8 }),
          text('s1-tb', pt(g.backWidth - 5.5 * k, g.gLineY + 2), `後 AH ${fmt(s.backAH)}`, { accent: 'amber', weight: 'semibold', delay: 1.0 }),
          text('s1-tf', pt(g.bodyWidth - 1.5 * k, yBL + 4 * k), `前 AH ${fmt(s.frontAH)}`, { accent: 'indigo', weight: 'semibold', anchor: 'end', delay: 2.2 }),
        ],
      },
      {
        id: 'step-2-height',
        stepNumber: 2,
        title: '袖山高：從身片量來',
        formula: `袖山高 = (肩點中點到胸圍線) × 5/6 = ${fmt(s.capHeight)} cm`,
        action: `肩點中點到胸圍線是 ${fmt(s.shoulderMidToBust)} cm，取 5/6，就是袖山高 ${fmt(s.capHeight)} cm。把這個高度搬到袖子上：袖山點到袖幅線的距離，就是袖山高。袖幅線剛好對齊身片的胸圍線，你可以看到，袖山點和身片上的袖山位置一樣高。`,
        why: '袖山高是袖子「立起來」的高度，它必須配合肩膀的高度和袖襱的深度。從身片量來的數字，袖子才會和袖襱剛好對得上。',
        proTip: '袖山高越高，袖子越貼身，但手臂越不容易抬高；越低，活動越自由，腋下皺褶越多。這個關係，在 5-4 會再詳細比較。',
        shapes: [
          path('s2-side', L(pt(sideX, s.shoulderMidY), pt(sideX, yBL)), 'construction', { accent: 'indigo', dashArray: DASH, duration: 0.8 }),
          point('s2-a', s.bodiceCapTop, '', { accent: 'amber', delay: 0.6 }),
          path('s2-link', L(s.bodiceCapTop, S(s.capTop)), 'construction', { accent: 'amber', dashArray: DASH, delay: 0.9, duration: 1.0 }),
          path('s2-center', L(S(pt(0, -1.5)), S(pt(0, SL + 1.5))), 'construction', { accent: 'indigo', dashArray: DASH, delay: 1.2, duration: 0.8 }),
          path('s2-width', L(S(s.backUnderarm), S(s.frontUnderarm)), 'construction', { accent: 'indigo', dashArray: DASH, delay: 1.6, duration: 0.8 }),
          point('s2-top', S(s.capTop), '袖山點', { accent: 'amber', labelOffset: { dx: 0, dy: -1.0 * k }, delay: 1.6 }),
          dim('s2-dim', S(pt(s.frontHalfWidth + 3, 0)), S(pt(s.frontHalfWidth + 3, s.capHeight)), `袖山高 ${fmt(s.capHeight)}`, { orientation: 'vertical', offset: { dx: 1.3 * k, dy: 0 }, accent: 'amber', delay: 2.0 }),
        ],
      },
      {
        id: 'step-3-width',
        stepNumber: 3,
        title: '袖幅：由袖襱長決定',
        formula: '前斜線 = 前 AH；後斜線 = 後 AH + 1 + ★',
        action: `從袖山點往前斜量 ${fmt(s.frontSlantLength)} cm（前 AH），往後斜量 ${fmt(s.backSlantLength)} cm（後 AH + 1 + ★ ${fmt(s.star)}），碰到袖幅線的兩點，就是前、後腋下點。袖幅是 ${fmt(s.sleeveWidth)} cm。後面多的 1 cm，是為了後背的活動量。`,
        why: '斜線的長度等於袖襱的長度，袖幅就是這兩條斜線在袖幅線上「撐」開的寬度。袖山高固定，斜線越長，袖幅越寬。',
        proTip: '袖幅不是用手臂圍度量出來的，而是用袖襱算出來的。所以只要袖襱改了，袖幅也一定要重算，不能直接沿用。',
        shapes: [
          path('s3-f', L(S(s.capTop), S(s.frontUnderarm)), 'structure', { accent: 'indigo', duration: 1.0 }),
          path('s3-b', L(S(s.capTop), S(s.backUnderarm)), 'structure', { accent: 'amber', delay: 0.9, duration: 1.0 }),
          dim('s3-w', S(pt(s.backUnderarm.x, s.capHeight + 2.5)), S(pt(s.frontUnderarm.x, s.capHeight + 2.5)), `袖幅 ${fmt(s.sleeveWidth)}`, { orientation: 'horizontal', offset: { dx: 0, dy: 1.3 * k }, accent: 'indigo', delay: 1.8 }),
          text('s3-tf', S(pt(s.frontHalfWidth * 0.5 + 0.8 * k, s.capHeight * 0.4)), `前 ${fmt(s.frontSlantLength)}`, { accent: 'indigo', anchor: 'start', delay: 1.2 }),
          text('s3-tb', S(pt(-s.backHalfWidth * 0.5 - 0.8 * k, s.capHeight * 0.4)), `後 ${fmt(s.backSlantLength)}`, { accent: 'amber', anchor: 'end', delay: 1.8 }),
        ],
      },
      {
        id: 'step-4-curve',
        stepNumber: 4,
        title: '袖山曲線：鼓出去、凹進來',
        formula: '袖山點 → 外凸點 → 折點 → 腋下點',
        action: '在斜線 1/4 的地方往外鼓出 1.8～1.9 cm（前）、1.9～2 cm（後），再通過 G 線附近的折點，畫順曲線連到腋下點。曲線上面像肩頭一樣鼓起，下面在腋下凹進來，形成一個「S」形。',
        why: '袖襱的形狀就是上面圓、下面凹的 S 形，袖山曲線要和它一樣，縫起來才會服貼。',
        proTip: '詳細的畫法在 2-5。這一課請你記得：袖山曲線的形狀是為了配合袖襱，不是隨便畫的。',
        shapes: [
          path('s4-f', segsToPath(sSegs(s.frontCap)), 'structure', { accent: 'indigo', strokeWidth: 1.3, duration: 1.6 }),
          path('s4-b', segsToPath(sSegs(s.backCap)), 'structure', { accent: 'amber', strokeWidth: 1.3, delay: 1.4, duration: 1.6 }),
          point('s4-fb', S(s.frontBulge), '', { accent: 'indigo', delay: 1.0 }),
          point('s4-bb', S(s.backBulge), '', { accent: 'amber', delay: 2.0 }),
        ],
      },
      {
        id: 'step-5-ease',
        stepNumber: 5,
        title: '吃勢：袖山弧線比袖襱長一點',
        formula: `吃勢 = 袖山弧線 − AH = ${fmt(s.capLength)} − ${fmt(s.totalAH)} = ${fmt(s.ease)} cm`,
        action: `量袖山弧線：前 ${fmt(s.frontCapLength)} cm、後 ${fmt(s.backCapLength)} cm，合計 ${fmt(s.capLength)} cm。身片 AH 是 ${fmt(s.totalAH)} cm，多出 ${fmt(s.ease)} cm，這就是吃勢，約是 AH 的 ${fmt(easePct)}%。前面吃勢 ${fmt(s.frontEase)} cm，後面吃勢 ${fmt(s.backEase)} cm。`,
        why: '縫的時候，把袖山多出來的長度均勻地縮進去，袖山就會自然鼓起，包住肩膀。沒有吃勢，袖子很平，肩頭會拉出橫的皺褶；吃勢太多，袖山會起皺。',
        proTip: '吃勢的多少要看布料：厚、硬的布吃不進去，要少一點；薄、軟、有彈性的布可以多一點。原型的吃勢是標準值，改款式時要再依布料微調。',
        shapes: [
          path('s5-cap', `${L(...cap)}`, 'structure', { accent: 'amber', strokeWidth: 1.5, transient: true, duration: 1.6 }),
          text('s5-t', S(pt(0, s.capHeight * 0.55)), `吃勢 ${fmt(s.ease)} cm`, { accent: 'amber', anchor: 'middle', weight: 'semibold', delay: 1.4 }),
          text('s5-t2', S(pt(0, s.capHeight * 0.55 + 2.2 * k)), `約 AH 的 ${fmt(easePct)}%`, { accent: 'slate', anchor: 'middle', delay: 1.8 }),
        ],
      },
      {
        id: 'step-6-where',
        stepNumber: 6,
        title: '吃勢放在哪裡',
        formula: `腋下 ${fmt(flat)} cm 不吃縫，兩個合印之間吃縫`,
        action: `吃勢不是平均分給整條袖山。靠近腋下的一段（兩端各 ${fmt(flat)} cm）要和袖襱等長縫合，不吃縫。吃勢全部放在兩個合印之間，也就是肩膀上面的那一段。看圖上橘色的線，就是要吃縫的範圍。`,
        why: '腋下這一段貼近手臂內側，如果有吃勢，會堆出皺褶，手臂抬起來會緊。肩膀上方是圓弧，把多的長度縮在那裡，才會形成漂亮的袖山。',
        proTip: '縫的時候，先在吃縫範圍內，用最大針目車兩條線，拉線把布縮到袖襱的長度，再用熨斗在縮褶的地方輕輕壓，把皺褶燙平。',
        shapes: [
          path('s6-ease', `${L(...easePts)}`, 'structure', { accent: 'amber', strokeWidth: 2, duration: 1.8 }),
          text('s6-t1', S(pt(0, -1.6 * k)), '吃縫範圍', { accent: 'amber', anchor: 'middle', delay: 1.4 }),
          text('s6-t2', S(pt(s.frontHalfWidth + 0.5 * k, s.capHeight + 2.2 * k)), '平縫', { accent: 'slate', anchor: 'start', delay: 1.8 }),
          text('s6-t3', S(pt(-s.backHalfWidth - 0.5 * k, s.capHeight + 2.2 * k)), '平縫', { accent: 'slate', anchor: 'end', delay: 1.8 }),
        ],
      },
      {
        id: 'step-7-notch',
        stepNumber: 7,
        title: '合印：對準身片和袖子的位置',
        formula: '前合印 1 個、後合印 2 個、袖山點對肩線',
        action: `身片前袖襱上，從腋下點量到 G 點的位置做 1 個合印；袖子上，從前腋下點沿袖山曲線量同樣的 ${fmt(flat)} cm，也做 1 個合印。後面各做 2 個合印，位置離腋下點同樣是 ${fmt(flat)} cm。縫的時候，對準同樣的合印。`,
        why: '袖子是一整圈縫上去的，沒有合印，很容易縫著縫著就歪掉。前面 1 個、後面 2 個，是為了不用看袖子也分得出前後，不會把左右袖縫反。',
        proTip: '前合印的位置是由身片 G 點來的，一定要精準。剪口深度不要超過 0.3 cm，不然縫份會被剪破。',
        shapes: [
          ...notchTick('s7-bn-f', frontLowPts, 0, -1, 1.0, 1, 0),
          ...notchTick('s7-bn-b', backAHpts, backNotchArc, 1, 1.0, 2, 0.4),
          ...notchTick('s7-sn-b', cap, flat, 1, 1.0, 2, 0.8),
          ...notchTick('s7-sn-f', cap, capLen - flat, 1, 1.0, 1, 1.2),
          text('s7-t-f', S(pt(s.frontHalfWidth, s.capHeight + 2.4 * k)), '前合印 1 個', { accent: 'amber', anchor: 'end', delay: 1.4 }),
          text('s7-t-b', S(pt(-s.backHalfWidth, s.capHeight + 2.4 * k)), '後合印 2 個', { accent: 'amber', anchor: 'start', delay: 1.6 }),
        ],
      },
      {
        id: 'step-8-top',
        stepNumber: 8,
        title: '袖山點對準肩線',
        formula: '袖山點 ↔ 肩線的縫合處',
        action: '袖山點是袖子最高的地方，縫的時候要對準身片的肩線。先把袖山點和肩線的位置，用大頭針固定住，再依序固定兩邊的合印，最後才從合印往腋下的方向固定。',
        why: '先固定最重要的三個位置：肩線、前合印、後合印，剩下的長度才不會偏。袖山點如果歪到前面或後面，袖子就會往同一邊扭。',
        proTip: '如果穿起來袖子往前扭，通常是袖山點縫得太靠前。可以把袖山點微調往後 0.5～1 cm，再試穿。',
        shapes: [
          point('s8-sp', g.backSP, '', { accent: 'amber' }),
          point('s8-top', S(s.capTop), '袖山點', { accent: 'amber', labelOffset: { dx: 0, dy: -1.0 * k }, delay: 0.4 }),
          text('s8-sp-t', pt(g.backSP.x, g.backSP.y - 1.2 * k), '肩線', { accent: 'slate', anchor: 'middle', delay: 0.3 }),
        ],
      },
      {
        id: 'step-9-finish',
        stepNumber: 9,
        title: '完成：標準的一片接袖',
        formula: `袖山高 ${fmt(s.capHeight)}、袖幅 ${fmt(s.sleeveWidth)}、吃勢 ${fmt(s.ease)} cm`,
        action: `用粗線描出完成的袖子：袖山高 ${fmt(s.capHeight)} cm、袖幅 ${fmt(s.sleeveWidth)} cm、袖長 ${fmt(SL)} cm、吃勢 ${fmt(s.ease)} cm。標上「袖片」、前、後、合印和布紋線。這就是所有接袖款式的起點。`,
        why: '標準接袖有了，後面所有的接袖款式，都是在它的基礎上，改袖長、袖口寬、袖山高低，或做切開展開。所以這一片要先畫對。',
        proTip: '布紋線畫在袖中心線上，和袖中心線同方向，袖子垂下來才不會歪。完成後記得用這一課的檢查：袖山弧線 − AH = 吃勢，在 7～8% 左右。',
        shapes: [
          path('s9-outline', outlineSleeve, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.8 }),
          text('s9-label', S(pt(-6, SL * 0.5)), '袖片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 2.4 }),
          text('s9-front', S(pt(s.frontHalfWidth / 2, SL * 0.5)), '前', { anchor: 'middle', accent: 'slate', delay: 2.6 }),
          text('s9-back', S(pt(-s.backHalfWidth * 0.8, SL * 0.5)), '後', { anchor: 'middle', accent: 'slate', delay: 2.6 }),
          ...notchTick('s9-nb', cap, flat, 1, 0.9, 2, 2.2),
          ...notchTick('s9-nf', cap, capLen - flat, 1, 0.9, 1, 2.2),
          ...grainLine('s9-grain', S(pt(0, 0)).x, S(pt(0, s.capHeight + 4)).y, S(pt(0, SL - 3)).y, k, 2.4),
          text('s9-ease', S(pt(-6, SL * 0.8)), `吃勢 ${fmt(s.ease)} cm`, { anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 3.0 }),
        ],
      },
    ],
  };
}

const lesson: LessonModule = { id: '5-3', paramKeys: ['B', 'BL', 'W', 'SL'], build };
export default lesson;
