import type { LessonModule, PatternDraft, PatternShape } from '../types/pattern';
import {
  DASH,
  DASH_FINE,
  L,
  angleBetween,
  continuePath,
  dim,
  fmt,
  lerp,
  path,
  point,
  pt,
  rotateAround,
  reverseSegs,
  rotateSegs,
  segsToPath,
  shiftSegs,
  sloperUnderlay,
  text,
  type Pt,
} from './kit';
import { computeSleeveGeometry } from './_sleeveGeometry';

/**
 * 2-5 新文化式袖原型：從身片的袖襱長度 (AH) 畫出袖山、袖幅、袖肘線與袖山曲線。
 * 身片擺在左邊，袖子擺在右邊，而且袖幅線剛好對齊身片的胸圍線，
 * 這樣「袖山高從身片量來」這件事一眼就看得出來。
 */
function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const s = computeSleeveGeometry(params);
  const g = s.bodice;
  const SL = s.sleeveLength;
  const B = params.B;

  // 袖子的擺放位置：袖幅線對齊胸圍線，袖中心線放在身片右邊
  const ox = g.bodyWidth + s.backHalfWidth + 7;
  const oy = g.bustLineY - s.capHeight;
  const S = (p: Pt): Pt => pt(p.x + ox, p.y + oy);
  const sSegs = (segs: Parameters<typeof shiftSegs>[0]) => shiftSegs(segs, ox, oy);

  const closeDeg = angleBetween(g.BP, g.frontSP, s.frontSPClosed);
  const sideX = g.sideX;
  const yBL = g.bustLineY;

  // 畫布
  const minX = -7;
  const maxX = ox + s.frontHalfWidth + 9;
  const minY = Math.min(g.frontTopY, g.backSNP.y) - 5;
  const maxY = Math.max(g.params.BL, oy + SL) + 6;
  const k = (maxX - minX) / 63; // 標註偏移的放大倍率

  const star = s.star;
  const slantBack = s.backSlantLength;
  const aMid = lerp(pt(sideX, s.shoulderMidY), pt(sideX, yBL), 5 / 6);

  const backCapUp = reverseSegs(sSegs(s.backCap)); // 後腋下點 → 袖山點
  const outlineSleeve = `${L(S(s.backWrist), S(s.backUnderarm))} ${continuePath(backCapUp)} ${continuePath(sSegs(s.frontCap))} ${L(S(s.frontUnderarm), S(s.frontWrist), S(s.backWrist)).replace(/^M [\d.-]+ [\d.-]+ /, '')}`;

  const tickShapes: PatternShape[] = [];
  for (let i = 0; i <= 6; i += 1) {
    const y = s.shoulderMidY + ((yBL - s.shoulderMidY) * i) / 6;
    tickShapes.push(
      path(`s4-tick-${i}`, L(pt(sideX - 0.7, y), pt(sideX + 0.7, y)), 'construction', {
        transient: true,
        accent: i === 5 ? 'amber' : 'indigo',
        delay: 0.3 + i * 0.12,
        duration: 0.2,
      }),
    );
  }

  return {
    viewBox: { minX, minY, width: maxX - minX, height: maxY - minY },
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '前 AH', formula: '身片前袖襱長（胸褶不含）', value: `${fmt(s.frontAH)} cm` },
      { label: '後 AH', formula: '身片後袖襱長', value: `${fmt(s.backAH)} cm` },
      { label: '袖山高', formula: '肩點中點到胸圍線 × 5/6', value: `${fmt(s.capHeight)} cm` },
      { label: '袖幅', formula: '前 AH 斜線 + (後 AH + 1 + ★) 斜線', value: `${fmt(s.sleeveWidth)} cm` },
      { label: '袖肘線', formula: 'SL/2 + 2.5', value: `${fmt(s.elbowY)} cm` },
      { label: '吃勢', formula: '袖山弧線 − AH', value: `${fmt(s.ease)} cm` },
    ],
    base: sloperUnderlay(g, { part: 'both', labels: false }),
    steps: [
      // === 1 ===
      {
        id: 'step-1-ah',
        stepNumber: 1,
        title: '先量身片的袖襱長 (AH)',
        formula: '前 AH ＋ 後 AH ＝ 身片袖襱總長',
        action: `袖子要縫在袖襱上，所以袖子的大小要從袖襱來。用軟尺立起來，沿著袖襱線量。後袖襱是 ${fmt(s.backAH)} cm，前袖襱是 ${fmt(s.frontAH)} cm，合計 ${fmt(s.totalAH)} cm。前袖襱不要把胸褶的開口算進去，只量到褶線兩端的線。`,
        why: 'AH 是 Armhole 的縮寫，就是袖襱的長度。袖山弧線必須比 AH 略長一點，袖子才縫得上去又有立體感。所以每一個袖子的數字，都是從這兩個 AH 長度算出來的。',
        proTip: '軟尺要立起來沿線量，不要平放，平放會量短。前、後 AH 要分開記，後面兩條斜線會分別用到。',
        shapes: [
          path('s1-back-ah', segsToPath(g.backArmhole), 'structure', { accent: 'indigo', strokeWidth: 1.3, duration: 1.2 }),
          path('s1-front-ah-up', segsToPath(g.frontArmholeUpper), 'structure', { accent: 'amber', strokeWidth: 1.3, delay: 1.0, duration: 0.8 }),
          path('s1-front-ah-low', segsToPath(g.frontArmholeLower), 'structure', { accent: 'amber', strokeWidth: 1.3, delay: 1.7, duration: 0.8 }),
          text('s1-back-lbl', pt(g.backWidth - 5.5 * k, g.gLineY + 2), `後 AH ${fmt(s.backAH)}`, { accent: 'indigo', weight: 'semibold', delay: 1.0 }),
          text('s1-front-lbl', pt(g.bodyWidth - 1.5 * k, yBL + 4 * k), `前 AH ${fmt(s.frontAH)}`, { accent: 'amber', weight: 'semibold', anchor: 'end', delay: 2.3 }),
        ],
      },

      // === 2 ===
      {
        id: 'step-2-close-dart',
        stepNumber: 2,
        title: '把前片的胸褶合起來',
        formula: '胸褶合起來，前肩點 SP 會往下移',
        action: `量袖山高要用「穿在身上的樣子」，所以先把前片的胸褶合起來。用 BP 當中心，把褶子上面那一片轉下來，轉 ${fmt(g.bustDartAngle)}°。前肩點 SP 會跟著降低，這個新位置叫 SP′。`,
        why: '胸褶在袖襱上是張開的，但穿起來時它是閉合的。如果不合起來，前肩點會比實際高，算出來的袖山就太高，袖子會往上頂。',
        proTip: '這一步只是為了量高度。不要真的剪開改版，上面那一片用描圖紙蓋住轉一下就好。',
        shapes: [
          path('s2-dart', L(g.G, g.BP, g.bustDartUpper), 'dart', { transient: true, accent: 'amber', duration: 0.8, fill: 'rgba(217, 119, 6, 0.16)' }),
          path(
            's2-upper',
            `${L(rotateAround(g.frontSNP, g.BP, closeDeg), rotateAround(g.frontSP, g.BP, closeDeg))} ${continuePath(rotateSegs(g.frontArmholeUpper, g.BP, closeDeg))}`,
            'structure',
            { accent: 'indigo', strokeWidth: 1.3, delay: 0.8, duration: 1.6, motion: { kind: 'rotate', cx: g.BP.x, cy: g.BP.y, fromDeg: -closeDeg } },
          ),
          point('s2-sp', s.frontSPClosed, 'SP′', { accent: 'amber', labelOffset: { dx: -0.8 * k, dy: 1.8 * k }, anchor: 'end', delay: 2.2 }),
          point('s2-bp', g.BP, 'BP', { labelOffset: { dx: 0.7 * k, dy: -0.6 * k }, anchor: 'start' }),
        ],
      },

      // === 3 ===
      {
        id: 'step-3-shoulder-mid',
        stepNumber: 3,
        title: '延長脇邊線，量出兩個肩點的高度',
        formula: '取前 SP′ 與後 SP 高度的中點',
        action: `把脇邊線往上延長。從後 SP 和前 SP′ 各畫一條水平線，連到這條延長線上。後 SP 比胸圍線高 ${fmt(yBL - s.backSP.y)} cm，前 SP′ 高 ${fmt(yBL - s.frontSPClosed.y)} cm。兩條水平線的正中間做一個記號，這就是肩點高度的中點。`,
        why: '前肩線比較斜、後肩線比較平，兩邊肩點的高度不一樣。袖子是一片，只能取一個平均的高度，所以用中點。',
        proTip: '延長線要和胸圍線垂直。用方格尺靠著脇邊線往上畫，才不會歪。',
        shapes: [
          path('s3-side-ext', L(pt(sideX, yBL), pt(sideX, s.shoulderMidY - 3)), 'construction', { accent: 'indigo', dashArray: DASH, duration: 1.0 }),
          path('s3-back-h', L(s.backSP, pt(sideX, s.backSP.y)), 'construction', { accent: 'indigo', dashArray: DASH, delay: 0.9, duration: 0.6 }),
          path('s3-front-h', L(s.frontSPClosed, pt(sideX, s.frontSPClosed.y)), 'construction', { accent: 'indigo', dashArray: DASH, delay: 1.4, duration: 0.6 }),
          point('s3-mid', pt(sideX, s.shoulderMidY), '中點', { accent: 'amber', labelOffset: { dx: 1.6 * k, dy: -0.4 * k }, anchor: 'start', delay: 2.0 }),
          text('s3-back-t', pt(s.backSP.x - 1.0 * k, s.backSP.y - 2.2 * k), '後 SP', { accent: 'slate', anchor: 'end', delay: 1.0 }),
        ],
      },

      // === 4 ===
      {
        id: 'step-4-cap-height',
        stepNumber: 4,
        title: '定出袖山高',
        formula: '袖山高 ＝ (中點到胸圍線) × 5/6',
        action: `從中點到胸圍線的距離是 ${fmt(s.shoulderMidToBust)} cm。把它平分成 6 等分，從胸圍線往上數 5 等分，做記號，這一點就是袖山點。袖山高 = ${fmt(s.shoulderMidToBust)} × 5/6 = ${fmt(s.capHeight)} cm。`,
        why: '袖山越高，袖子越貼手臂、手比較不好舉；袖山越低，袖子越寬鬆、好活動但腋下會有皺。5/6 是新文化式用來兼顧貼身與活動的比例。',
        proTip: '5/6 是基本袖的標準。款式袖（泡泡袖、寬袖）會依設計再加高或降低，這個數字之後的課會再調整。',
        shapes: [
          ...tickShapes,
          path('s4-span', L(pt(sideX, s.shoulderMidY), pt(sideX, yBL)), 'construction', { accent: 'indigo', dashArray: DASH_FINE, duration: 0.6 }),
          point('s4-cap', aMid, '袖山點', { accent: 'amber', labelOffset: { dx: 1.0 * k, dy: -0.7 * k }, anchor: 'start', delay: 1.3 }),
          dim('s4-dim', pt(sideX - 2.6 * k, aMid.y), pt(sideX - 2.6 * k, yBL), `袖山高 ${fmt(s.capHeight)}`, { orientation: 'vertical', offset: { dx: -1.2 * k, dy: 0 }, accent: 'amber', delay: 1.4 }),
        ],
      },

      // === 5 ===
      {
        id: 'step-5-setup',
        stepNumber: 5,
        title: '在旁邊畫袖中心線和袖幅線',
        formula: '袖山點與身片的袖山點等高；袖幅線 ＝ 胸圍線的高度',
        action: `在身片右邊畫袖子。從袖山點往右拉一條水平線，定出新的袖山點。從這一點垂直往下畫袖中心線，長度 ${fmt(SL)} cm（袖長 SL）。再往下 ${fmt(s.capHeight)} cm 的地方，畫一條水平線，這就是袖幅線，剛好和身片的胸圍線同高。`,
        why: '袖子的腋下，要對到身片的腋下。所以袖幅線和胸圍線一樣高，袖山點也和身片量出來的袖山點一樣高。',
        proTip: '袖中心線之後就是布紋線的位置，要畫得準、畫得直。袖幅線和中心線要成 90°。',
        shapes: [
          path('s5-link', L(aMid, S(s.capTop)), 'construction', { accent: 'indigo', dashArray: DASH, duration: 1.0 }),
          point('s5-top', S(s.capTop), '袖山點', { accent: 'amber', labelOffset: { dx: 0, dy: -1.0 * k }, delay: 0.9 }),
          path('s5-center', L(S(s.capTop), S(s.wristCenter)), 'construction', { accent: 'indigo', dashArray: DASH, delay: 1.0, duration: 1.2 }),
          path('s5-width-line', L(S(pt(-s.backHalfWidth - 2, s.capHeight)), S(pt(s.frontHalfWidth + 2, s.capHeight))), 'construction', { accent: 'indigo', dashArray: DASH, delay: 1.9, duration: 1.0 }),
          path('s5-bust-link', L(pt(sideX, yBL), S(pt(-s.backHalfWidth - 2, s.capHeight))), 'construction', { dashArray: DASH_FINE, delay: 1.9, duration: 0.8 }),
          text('s5-center-t', S(pt(0.6, SL * 0.72)), '袖中心線', { accent: 'slate', anchor: 'start', delay: 2.2, persist: true }),
          dim('s5-dim-h', S(pt(-s.backHalfWidth - 4.5, 0)), S(pt(-s.backHalfWidth - 4.5, s.capHeight)), `袖山高 ${fmt(s.capHeight)}`, { orientation: 'vertical', offset: { dx: -1.2 * k, dy: 0 }, accent: 'amber', delay: 2.4 }),
        ],
      },

      // === 6 ===
      {
        id: 'step-6-front-slant',
        stepNumber: 6,
        title: '畫前袖山斜線，定出前袖幅',
        formula: '袖山點到前袖幅線 ＝ 前 AH',
        action: `尺的 0 刻度放在袖山點，把尺轉向右下方，找到尺上 ${fmt(s.frontAH)} cm（前 AH）剛好碰到袖幅線的地方，做記號，這是前側的腋下點。連起來就是前袖山斜線。這一點離中心線 ${fmt(s.frontHalfWidth)} cm。`,
        why: '這條斜線的長度要等於前袖襱長，袖子的前半邊才接得上前袖襱。用「斜著量」來決定袖幅，袖山高和 AH 就一起決定了袖子的寬度。',
        proTip: '這裡不用計算，直接用尺量最準。尺的 0 一定要對在袖山點，不能對在尺的邊緣。',
        shapes: [
          path('s6-front-slant', L(S(s.capTop), S(s.frontUnderarm)), 'structure', { accent: 'indigo', duration: 1.3 }),
          point('s6-front-u', S(s.frontUnderarm), '前腋下點', { accent: 'amber', labelOffset: { dx: 0.6 * k, dy: 1.6 * k }, delay: 1.2 }),
          dim('s6-dim', S(s.capTop), S(s.frontUnderarm), `前 AH ${fmt(s.frontAH)}`, { orientation: 'aligned', offset: { dx: 3 * k, dy: -1.4 * k }, accent: 'amber', delay: 1.3 }),
        ],
      },

      // === 7 ===
      {
        id: 'step-7-back-slant',
        stepNumber: 7,
        title: '畫後袖山斜線，定出後袖幅',
        formula: '袖山點到後袖幅線 ＝ 後 AH + 1 + ★',
        action: `往左下方做同樣的事，這次長度是後 AH + 1 + ★ = ${fmt(s.backAH)} + 1 + ${fmt(star)} = ${fmt(slantBack)} cm。★ 是依胸圍加的小量：胸圍 ${fmt(B)} cm 的 ★ 是 ${fmt(star)} cm。碰到袖幅線的點是後側腋下點，離中心線 ${fmt(s.backHalfWidth)} cm。整個袖幅是 ${fmt(s.sleeveWidth)} cm。`,
        why: '後袖襱要加 1 cm，是因為後背要有手臂往前伸的活動量。胸圍大的人，袖子本身也比較厚，所以多加一點 ★（胸圍 85 以上才加）。',
        proTip: '★ 的量是各書略有不同的小修正：胸圍 84 cm 以下是 0，85～89 是 0.1，90～94 是 0.2，往上每 5 cm 加 0.1。',
        shapes: [
          path('s7-back-slant', L(S(s.capTop), S(s.backUnderarm)), 'structure', { accent: 'indigo', duration: 1.3 }),
          point('s7-back-u', S(s.backUnderarm), '後腋下點', { accent: 'amber', labelOffset: { dx: -0.6 * k, dy: 1.6 * k }, anchor: 'end', delay: 1.2 }),
          dim('s7-dim', S(s.capTop), S(s.backUnderarm), `後 AH+1+★ ${fmt(slantBack)}`, { orientation: 'aligned', offset: { dx: -3 * k, dy: -1.4 * k }, accent: 'amber', delay: 1.3 }),
          dim('s7-width', S(pt(s.backUnderarm.x, s.capHeight + 3)), S(pt(s.frontUnderarm.x, s.capHeight + 3)), `袖幅 ${fmt(s.sleeveWidth)}`, { orientation: 'horizontal', offset: { dx: 0, dy: 1.3 * k }, accent: 'indigo', delay: 1.9 }),
        ],
      },

      // === 8 ===
      {
        id: 'step-8-length',
        stepNumber: 8,
        title: '畫袖長、袖口線和袖下線',
        formula: '袖長 ＝ 量身尺寸 SL；袖口寬 ＝ 袖幅',
        action: `袖中心線的下端就是袖口，離袖山點 ${fmt(SL)} cm。在袖口畫一條水平線，兩端對齊前後腋下點。再從兩個腋下點往下垂直畫到袖口，這就是前、後袖下線。`,
        why: '原型的袖子先畫成筒狀，袖口寬等於袖幅，方便之後各種袖子拿來修改。真正的袖口會在款式課再縮小。',
        proTip: '袖長要從肩點量到手腕骨，手臂微彎量。袖子畫好之後，可以先用這個數字確認和量身尺寸一致。',
        shapes: [
          path('s8-wrist', L(S(s.backWrist), S(s.frontWrist)), 'structure', { accent: 'indigo', duration: 1.0 }),
          path('s8-under-f', L(S(s.frontUnderarm), S(s.frontWrist)), 'structure', { accent: 'indigo', delay: 0.8, duration: 1.0 }),
          path('s8-under-b', L(S(s.backUnderarm), S(s.backWrist)), 'structure', { accent: 'indigo', delay: 1.4, duration: 1.0 }),
          dim('s8-dim-sl', S(pt(s.frontHalfWidth + 3.5, 0)), S(pt(s.frontHalfWidth + 3.5, SL)), `袖長 SL ${fmt(SL)}`, { orientation: 'vertical', offset: { dx: 1.3 * k, dy: 0 }, accent: 'amber', delay: 2.0 }),
          text('s8-wrist-t', S(pt(0, SL + 1.8 * k)), '袖口線', { accent: 'slate', anchor: 'middle', delay: 2.0, persist: true }),
        ],
      },

      // === 9 ===
      {
        id: 'step-9-elbow',
        stepNumber: 9,
        title: '畫袖肘線',
        formula: '袖肘線 ＝ 袖長 / 2 + 2.5',
        action: `從袖山點往下量 ${fmt(SL)}/2 + 2.5 = ${fmt(s.elbowY)} cm，畫一條水平線，連到前後袖下線，這是袖肘線 (EL)。`,
        why: '手肘的位置比袖長的一半再低一點。袖子彎手肘時需要的布量，要用這條線對位，之後做袖褶、袖口修改都會用到它。',
        proTip: '加 2.5 cm 是因為袖長是從肩點算起，肩點比袖山點高。每個人手臂比例不同，量身時可以實際量肩點到手肘的長度來確認。',
        shapes: [
          path('s9-elbow', L(S(s.backElbow), S(s.frontElbow)), 'construction', { accent: 'indigo', dashArray: DASH, duration: 1.0 }),
          text('s9-elbow-t', S(pt(s.frontHalfWidth + 0.8, s.elbowY + 0.4)), 'EL 袖肘線', { accent: 'slate', anchor: 'start', delay: 0.9, persist: true }),
          dim('s9-dim', S(pt(-s.backHalfWidth - 3.5, 0)), S(pt(-s.backHalfWidth - 3.5, s.elbowY)), `${fmt(s.elbowY)}`, { orientation: 'vertical', offset: { dx: -1.1 * k, dy: 0 }, accent: 'amber', delay: 1.0 }),
        ],
      },

      // === 10 ===
      {
        id: 'step-10-guides',
        stepNumber: 10,
        title: '在斜線上找袖山曲線的導引點',
        formula: '斜線 1/4 處，垂直往外：前 1.8～1.9、後 1.9～2 cm',
        action: `在前斜線上，從袖山點量前 AH 的 1/4（${fmt(s.frontAH / 4)} cm）做記號，從這裡垂直於斜線向上量 ${fmt(1.85, 2)} cm（常用 1.8～1.9 cm）。後斜線同樣量後 AH 的 1/4（${fmt(s.backAH / 4)} cm），向上量 ${fmt(1.95, 2)} cm（常用 1.9～2 cm）。`,
        why: '袖山曲線要鼓出來，才能包住肩頭。後面的背肩胛骨比較突出，所以後側鼓得比前側多一點點。',
        proTip: '「垂直於斜線」不是「垂直往上」。用三角板的直角邊靠著斜線，才不會量歪。',
        shapes: [
          path('s10-f-perp', L(S(s.frontQuarter), S(s.frontBulge)), 'construction', { accent: 'indigo', duration: 0.8 }),
          point('s10-f-pt', S(s.frontBulge), '', { accent: 'amber', delay: 0.7 }),
          text('s10-f-t', S(pt(s.frontBulge.x + 0.5, s.frontBulge.y - 0.9)), '1.8～1.9', { accent: 'amber', anchor: 'start', delay: 0.8 }),
          path('s10-b-perp', L(S(s.backQuarter), S(s.backBulge)), 'construction', { accent: 'indigo', delay: 1.0, duration: 0.8 }),
          point('s10-b-pt', S(s.backBulge), '', { accent: 'amber', delay: 1.7 }),
          text('s10-b-t', S(pt(s.backBulge.x - 0.5, s.backBulge.y - 0.9)), '1.9～2', { accent: 'amber', anchor: 'end', delay: 1.8 }),
          text('s10-q-f', S(pt(s.frontQuarter.x + 0.6, s.frontQuarter.y + 1.4)), '前 AH/4', { accent: 'slate', anchor: 'start', delay: 0.4 }),
          text('s10-q-b', S(pt(s.backQuarter.x - 0.6, s.backQuarter.y + 1.4)), '後 AH/4', { accent: 'slate', anchor: 'end', delay: 1.1 }),
        ],
      },

      // === 11 ===
      {
        id: 'step-11-g-line',
        stepNumber: 11,
        title: '用 G 線找出前後的折點',
        formula: '前：斜線與 G 線交點往上 1 cm；後：往下 1 cm',
        action: `身片的 G 線離胸圍線 ${fmt(yBL - g.gLineY)} cm，把它搬到袖子上，畫在袖幅線上方 ${fmt(yBL - g.gLineY)} cm 的地方。G 線和前斜線的交點，沿斜線往袖山點方向 1 cm，做記號。G 線和後斜線的交點，沿斜線往腋下方向 1 cm，做記號。`,
        why: 'G 線是身片上袖襱最貼近背和胸的地方。袖子在這個高度要和袖襱對得上。前側的折點上移，會讓前腋下的曲線凹得更深，貼合手臂前面彎進去的形狀。',
        proTip: '這兩個折點是各家教材共通的畫法，但上下方向各書圖示略有不同，請照本站的方向畫，並用最後的吃勢數字檢查。',
        shapes: [
          path('s11-g', L(S(pt(-s.backHalfWidth - 1.5, s.gLineY)), S(pt(s.frontHalfWidth + 1.5, s.gLineY))), 'construction', { accent: 'indigo', dashArray: DASH, duration: 1.0 }),
          text('s11-g-t', S(pt(s.frontHalfWidth + 1.8, s.gLineY + 0.4)), 'G 線', { accent: 'slate', anchor: 'start', delay: 0.9 }),
          point('s11-f-cross', S(s.frontGCross), '', { accent: 'slate', delay: 1.0 }),
          point('s11-f-knee', S(s.frontKnee), '前折點', { accent: 'amber', labelOffset: { dx: 0.9 * k, dy: -0.4 * k }, anchor: 'start', delay: 1.5 }),
          point('s11-b-cross', S(s.backGCross), '', { accent: 'slate', delay: 1.0 }),
          point('s11-b-knee', S(s.backKnee), '後折點', { accent: 'amber', labelOffset: { dx: -0.9 * k, dy: 0.2 * k }, anchor: 'end', delay: 2.0 }),
        ],
      },

      // === 12 ===
      {
        id: 'step-12-curve',
        stepNumber: 12,
        title: '畫順袖山曲線',
        formula: '袖山點 → 外凸點 → 折點 → 腋下點',
        action: '從袖山點開始，先畫前側：通過前面的外凸點和折點，最後平順地連到前腋下點。再用同樣的方式畫後側。袖山點的地方線是水平的，到腋下點的地方也盡量保持水平。',
        why: '袖山曲線上半段鼓出去，下半段在腋下凹進來，像一個「S」形。這是為了配合袖襱的形狀：袖襱上面是弧形的肩頭，下面是腋下的凹口。',
        proTip: '用弧形尺或曲線板分段連接，不要一筆畫到底。每一段的接合處要順，不能有尖角。畫完用手摸看看有沒有凹凸不平。',
        shapes: [
          path('s12-front-cap', segsToPath(sSegs(s.frontCap)), 'structure', { accent: 'indigo', strokeWidth: 1.2, duration: 1.8 }),
          path('s12-back-cap', segsToPath(sSegs(s.backCap)), 'structure', { accent: 'indigo', strokeWidth: 1.2, delay: 1.7, duration: 1.8 }),
          text('s12-f-t', S(pt(3.5, -1.6 * k)), '前：腋下凹較深', { accent: 'slate', anchor: 'start', delay: 2.4 }),
          text('s12-b-t', S(pt(-3.5, -1.6 * k)), '後：鼓得較高', { accent: 'slate', anchor: 'end', delay: 3.0 }),
        ],
      },

      // === 13 ===
      {
        id: 'step-13-finish',
        stepNumber: 13,
        title: '檢查吃勢，完成袖原型',
        formula: '吃勢 ＝ 袖山弧線長 − AH',
        action: `量袖山弧線：前 ${fmt(s.frontCapLength)} cm、後 ${fmt(s.backCapLength)} cm，合計 ${fmt(s.capLength)} cm。身片 AH 是 ${fmt(s.totalAH)} cm，吃勢是 ${fmt(s.ease)} cm。從前腋下點沿曲線往上量 ${fmt(s.frontNotchLength)} cm（等於身片前袖襱下段）做前合印，這一段不吃縫。最後描粗外框，標上前、後。`,
        why: '袖山弧線比袖襱長一點點，縫的時候把多的布均勻縮進去，肩頭就會自然鼓起來，包住肩膀。吃勢大約是 AH 的 7～8%，太少袖子很平，太多會起皺。',
        proTip: `吃勢要看布料：厚、不容易縮的布少吃一點，薄、軟的布可以多一點。腋下附近的合印到腋下點這一段，不要縮，要等長縫合。`,
        shapes: [
          path('s13-outline', outlineSleeve, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.8 }),
          point('s13-notch', S(s.frontNotch), '前合印', { accent: 'amber', labelOffset: { dx: 1.0 * k, dy: 1.6 * k }, anchor: 'start', delay: 2.6 }),
          text('s13-label', S(pt(0, SL * 0.35)), '袖片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 3.0 }),
          text('s13-front', S(pt(s.frontHalfWidth / 2, SL * 0.35 + 3.5 * k)), '前', { anchor: 'middle', accent: 'slate', delay: 3.2 }),
          text('s13-back', S(pt(-s.backHalfWidth / 2, SL * 0.35 + 3.5 * k)), '後', { anchor: 'middle', accent: 'slate', delay: 3.2 }),
          text('s13-ease', S(pt(0, SL * 0.86)), `吃勢 ${fmt(s.ease)} cm`, { anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 3.3 }),
        ],
      },
    ],
  };
}

const lesson: LessonModule = {
  id: '2-5',
  paramKeys: ['B', 'BL', 'W', 'SL'],
  build,
};

export default lesson;
