import type { LessonModule, PatternDraft } from '../types/pattern';
import { DASH, L, dim, fmt, path, point, polygon, pt, text, type Pt } from './kit';
import { computeSleeveGeometry } from './_sleeveGeometry';
import { FILL_AMBER, FILL_PIECE, capPolyline, grainLine, notchMark, polyLength, polyPath, sleeveUnderlay, yAtX } from './_unit5b';

/**
 * 5-13 兩片袖（西裝袖）：大袖（外袖）＋ 小袖（內袖）。
 * 做法：袖原型沿「折山線」把兩側折向中心，把接縫位置往腋下方向移，
 * 再把袖口收窄、往前偏，做出手肘自然的彎度。
 */
function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const s = computeSleeveGeometry(params);
  const SL = s.sleeveLength;
  const B = s.backHalfWidth;
  const F = s.frontHalfWidth;
  const W = s.sleeveWidth;
  const capH = s.capHeight;
  const elbowY = s.elbowY;

  // 設計值（常用參考值）
  const offF = 2.5; // 前側接縫從折山線往腋下移的量
  const offB = 2; // 後側
  const cuffRatio = 0.75; // 袖口寬 = 袖幅 × 3/4
  const forward = 1.5; // 袖口往前偏

  const f = F / 2; // 前折山線
  const b = B / 2; // 後折山線（取正值，位置在 −b）
  const xsf = f + offF;
  const xsb = -(b + offB);
  const poly = capPolyline(s, 24);
  const yc = (x: number) => yAtX(poly, x);

  const slice = (x0: number, x1: number): Pt[] => [pt(x0, yc(x0)), ...poly.filter((p) => p.x > x0 + 1e-6 && p.x < x1 - 1e-6), pt(x1, yc(x1))];
  const bend = (x0: number, y: number): Pt => {
    const t = Math.min(1, Math.max(0, (y - elbowY) / (SL - elbowY)));
    return pt(x0 + t * (forward + cuffRatio * x0 - x0), y);
  };

  // 大袖
  const outerCap = slice(xsb, xsf);
  const oBackCuff = bend(xsb, SL);
  const oFrontCuff = bend(xsf, SL);
  const outerD = `${polyPath([pt(xsb, elbowY), oBackCuff, oFrontCuff, pt(xsf, elbowY), ...[...outerCap].reverse()])} Z`;

  // 小袖：前後兩條外側條子沿折山線翻向中心
  const reflF = (x: number) => 2 * f - x;
  const reflB = (x: number) => -2 * b - x;
  const frontRef = slice(xsf, F).map((p) => pt(reflF(p.x), p.y)); // 接縫 → 腋下
  const backRef = slice(-B, xsb).map((p) => pt(reflB(p.x), p.y)); // 腋下 → 接縫
  const innerCap = [...[...backRef].reverse(), ...[...frontRef].reverse().slice(1)]; // 後縫 → 腋下 → 前縫
  const ixb = reflB(xsb); // 內袖後側接縫 x
  const ixf = reflF(xsf); // 內袖前側接縫 x
  const iBackCuff = bend(ixb, SL);
  const iFrontCuff = bend(ixf, SL);
  const innerDx = F + 17;
  const sh = (p: Pt): Pt => pt(p.x + innerDx, p.y);
  const innerD = `${polyPath([pt(ixb, elbowY), iBackCuff, iFrontCuff, pt(ixf, elbowY), ...[...innerCap].reverse()].map(sh))} Z`;
  const innerUpper = polygon(...[...innerCap, pt(ixf, elbowY), pt(ixb, elbowY)].map(sh));

  const outerCapLen = polyLength(outerCap);
  const innerCapLen = polyLength(frontRef) + polyLength(backRef);
  const cuffOuter = oFrontCuff.x - oBackCuff.x;
  const cuffInner = iFrontCuff.x - iBackCuff.x;
  const cuffTotal = cuffRatio * W;
  const frontNotchY = (x: number) => pt(x, yc(x));

  const minX = -B - 9;
  const maxX = ixf + innerDx + 10;
  const minY = -6;
  const maxY = SL + 9;
  const k = (maxX - minX) / 63;

  const shadeFront = polygon(pt(xsf, yc(xsf)), ...poly.filter((p) => p.x > xsf), pt(F, SL), pt(xsf, SL));
  const shadeBack = polygon(pt(-B, SL), pt(-B, capH), ...poly.filter((p) => p.x > -B && p.x < xsb), pt(xsb, yc(xsb)), pt(xsb, SL));

  return {
    viewBox: { minX, minY, width: maxX - minX, height: maxY - minY },
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '前折山線', formula: '前袖幅 ÷ 2', value: `${fmt(f)} cm（離中心線）` },
      { label: '後折山線', formula: '後袖幅 ÷ 2', value: `${fmt(b)} cm（離中心線）` },
      { label: '接縫往腋下移', formula: '前 2.5／後 2（參考值）', value: `${fmt(offF)} ／ ${fmt(offB)} cm` },
      { label: '袖口總寬', formula: '袖幅 × 3/4', value: `${fmt(cuffTotal)} cm` },
      { label: '大袖袖山弧線', formula: '量大袖袖山', value: `${fmt(outerCapLen)} cm` },
      { label: '小袖袖山弧線', formula: '量小袖袖山', value: `${fmt(innerCapLen)} cm` },
    ],
    base: sleeveUnderlay(s, (p) => p),
    steps: [
      // === 1 ===
      {
        id: 'step-1-idea',
        stepNumber: 1,
        title: '兩片袖是怎麼來的',
        formula: '一片袖 → 大袖（外袖）＋ 小袖（內袖）',
        action: `淡淡的線是袖原型，已經有袖肘線（離袖山點 ${fmt(elbowY)} cm）。西裝袖用兩片：大袖包住手臂外側，小袖在手臂內側。接縫不在腋下，而是移到手臂的前後側面，並且袖子微微往前彎。這一課的參考值：接縫往腋下移前 ${fmt(offF)} cm、後 ${fmt(offB)} cm，袖口寬取袖幅的 3/4，袖口往前偏 ${fmt(forward)} cm。`,
        why: '人的手臂自然垂下時，手肘是往前彎的。把接縫移到側面、袖口往前偏，布就順著手臂的彎度走，不會在手肘前面或後面拉出皺紋。這是西裝和大衣合身又好活動的原因。',
        proTip: '兩片袖的袖山高和吃勢可以比一片袖稍大一點，外套有內搭時需要多一點空間。這一課先沿用袖原型的袖山，專心練習分片的方法。',
        shapes: [
          path('s1-el', L(s.backElbow, s.frontElbow), 'construction', { accent: 'amber', dashArray: DASH, duration: 0.8 }),
          text('s1-el-t', pt(F + 1 * k, elbowY + 0.5), 'EL 袖肘線', { accent: 'amber', anchor: 'start', delay: 0.6 }),
        ],
      },
      // === 2 ===
      {
        id: 'step-2-fold',
        stepNumber: 2,
        title: '畫折山線：前、後袖幅各取一半',
        formula: '折山線 ＝ 中心線到腋下的一半',
        action: `前袖幅是 ${fmt(F)} cm，取一半 ${fmt(f)} cm，在中心線右邊畫一條垂直線，這是前折山線。後袖幅 ${fmt(B)} cm，取一半 ${fmt(b)} cm，在左邊畫垂直線，這是後折山線。兩條線都從袖山曲線畫到袖口線。`,
        why: '把袖子往兩邊折，折的位置就是折山線。折山線把袖子分成「手臂外側」和「手臂內側」兩個部分，大袖和小袖就是從這裡來的。',
        proTip: '前、後折山線不在同一個距離，因為前袖幅比後袖幅小。分開量，不要左右對稱畫。',
        shapes: [
          path('s2-front', L(pt(f, yc(f)), pt(f, SL)), 'construction', { accent: 'indigo', dashArray: DASH, duration: 1.0 }),
          path('s2-back', L(pt(-b, yc(-b)), pt(-b, SL)), 'construction', { accent: 'indigo', dashArray: DASH, delay: 0.8, duration: 1.0 }),
          dim('s2-dim-f', pt(0, SL + 1.6 * k), pt(f, SL + 1.6 * k), `${fmt(f)}`, { orientation: 'horizontal', offset: { dx: 0, dy: 1.3 * k }, accent: 'amber', delay: 1.6 }),
          dim('s2-dim-b', pt(-b, SL + 1.6 * k), pt(0, SL + 1.6 * k), `${fmt(b)}`, { orientation: 'horizontal', offset: { dx: 0, dy: 1.3 * k }, accent: 'amber', delay: 1.8 }),
          text('s2-t-f', pt(f + 0.6, SL - 3), '前折山線', { accent: 'slate', anchor: 'start', delay: 2.0 }),
          text('s2-t-b', pt(-b - 0.6, SL - 3), '後折山線', { accent: 'slate', anchor: 'end', delay: 2.0 }),
        ],
      },
      // === 3 ===
      {
        id: 'step-3-fold',
        stepNumber: 3,
        title: '想像把兩側往中心折',
        formula: '折山線外側 ＝ 手臂內側（之後變小袖）',
        action: '塗色的兩條，是折山線外側靠腋下的部分。想像沿著折山線，把這兩條往中心折過去。折過去的兩條，就是手臂內側的布，它們會合起來變成小袖。中間沒有折的部分，是手臂外側，會變成大袖。',
        why: '袖子是一個筒。從側面看，筒的外面是手臂外側，筒的底下是手臂內側。折山線就是把筒「外面」和「底下」分開的位置。',
        proTip: '拿一張紙捲成筒，壓扁，比一比折山線在哪裡，會很容易理解。',
        shapes: [
          path('s3-shade-f', shadeFront, 'dart', { transient: true, accent: 'amber', fill: FILL_AMBER, duration: 1.0 }),
          path('s3-shade-b', shadeBack, 'dart', { transient: true, accent: 'amber', fill: FILL_AMBER, delay: 0.8, duration: 1.0 }),
          text('s3-outer', pt(0, SL * 0.45), '大袖（外側）', { accent: 'indigo', anchor: 'middle', weight: 'semibold', delay: 1.6 }),
          text('s3-inner-f', pt(F - 0.6, SL * 0.7), '內側', { accent: 'amber', anchor: 'end', delay: 1.8 }),
          text('s3-inner-b', pt(-B + 0.6, SL * 0.7), '內側', { accent: 'amber', anchor: 'start', delay: 1.8 }),
        ],
      },
      // === 4 ===
      {
        id: 'step-4-seam',
        stepNumber: 4,
        title: '把接縫往腋下移',
        formula: `前：折山線 ＋ ${fmt(offF)}；後：折山線 ＋ ${fmt(offB)}`,
        action: `接縫不直接放在折山線上，要再往腋下方向移：前側移 ${fmt(offF)} cm，後側移 ${fmt(offB)} cm，各畫一條垂直線，這是接縫線。前接縫離中心線 ${fmt(xsf)} cm，後接縫離中心線 ${fmt(-xsb)} cm。`,
        why: '大袖負責包住手臂外側，面積要大；小袖在內側，面積小。把接縫往腋下移，大袖變寬、小袖變窄，從正面看接縫比較不明顯，袖子線條也比較俐落。',
        proTip: '前 2.5 cm、後 2 cm 是常用的參考值。接縫移得越多，大袖越寬，小袖越窄，貼身的程度也越高。',
        shapes: [
          path('s4-front', L(pt(xsf, yc(xsf)), pt(xsf, elbowY)), 'structure', { accent: 'indigo', duration: 1.0 }),
          path('s4-back', L(pt(xsb, yc(xsb)), pt(xsb, elbowY)), 'structure', { accent: 'indigo', delay: 0.8, duration: 1.0 }),
          dim('s4-dim-f', pt(f, elbowY + 2 * k), pt(xsf, elbowY + 2 * k), `${fmt(offF)}`, { orientation: 'horizontal', offset: { dx: 0, dy: 1.3 * k }, accent: 'amber', delay: 1.6 }),
          dim('s4-dim-b', pt(xsb, elbowY + 2 * k), pt(-b, elbowY + 2 * k), `${fmt(offB)}`, { orientation: 'horizontal', offset: { dx: 0, dy: 1.3 * k }, accent: 'amber', delay: 1.8 }),
        ],
      },
      // === 5 ===
      {
        id: 'step-5-outer',
        stepNumber: 5,
        title: '描出大袖',
        formula: '大袖 ＝ 兩條接縫線之間的袖山曲線',
        action: `大袖的上緣，是兩條接縫線之間那一段袖山曲線，長 ${fmt(outerCapLen)} cm，包含袖山點。兩側是前、後接縫線。先畫到袖肘線，袖肘以下等一下再畫。`,
        why: '大袖有袖山點，是袖子最主要的一片。它負責袖子外側的形狀，所以袖山頂的吃勢大部分都放在大袖上。',
        proTip: '接縫線和袖山曲線交會的點要做合印。這兩個合印在縫合小袖時當作對位點，缺一個，袖子就會歪。',
        shapes: [
          path('s5-cap', polyPath(outerCap), 'structure', { accent: 'indigo', strokeWidth: 1.3, duration: 1.8 }),
          path('s5-fill', polygon(...outerCap, pt(xsf, elbowY), pt(xsb, elbowY)), 'dart', { transient: true, accent: 'indigo', fill: FILL_PIECE, delay: 1.0, duration: 0.8 }),
          point('s5-nf', frontNotchY(xsf), '', { accent: 'amber', delay: 1.6 }),
          point('s5-nb', frontNotchY(xsb), '', { accent: 'amber', delay: 1.8 }),
          text('s5-t', pt(0, SL * 0.35), '大袖', { accent: 'indigo', anchor: 'middle', size: 'lg', weight: 'semibold', delay: 2.0 }),
        ],
      },
      // === 6 ===
      {
        id: 'step-6-inner',
        stepNumber: 6,
        title: '把折過去的兩條拼成小袖',
        formula: '以折山線為軸，左右翻面',
        action: `把前側的條子以前折山線為軸翻過去，後側的條子以後折山線為軸翻過去，兩個腋下點正好翻到中心線上，合成一片，這就是小袖。小袖的袖山曲線像一個 U 字，U 的底部就是腋下，兩邊接縫分別是 ${fmt(-ixb)} cm（後）和 ${fmt(ixf)} cm（前），離中心線。我們把它移到右邊來看。`,
        why: '袖子被折山線折起來之後，前、後兩條內側的布合在一起，成為手臂下面的一片。因為接縫往腋下移過，這一片比較窄。它的袖山曲線是 U 形，剛好貼著腋下的凹處。',
        proTip: '小袖翻面後，前後左右的方向要檢查：前側仍然在右邊、後側在左邊。標示「前」「後」可以避免縫反。',
        shapes: [
          path('s6-inner', polyPath([pt(ixb, elbowY), ...innerCap, pt(ixf, elbowY)].map(sh)), 'structure', {
            accent: 'indigo',
            strokeWidth: 1.2,
            duration: 2.2,
            motion: { kind: 'translate', fromDx: -innerDx, fromDy: 0 },
          }),
          path('s6-inner-fill', innerUpper, 'dart', { transient: true, accent: 'indigo', fill: FILL_PIECE, delay: 0.2, duration: 2.0, motion: { kind: 'translate', fromDx: -innerDx, fromDy: 0 } }),
          text('s6-t', sh(pt((ixb + ixf) / 2, SL * 0.35)), '小袖', { accent: 'indigo', anchor: 'middle', size: 'lg', weight: 'semibold', delay: 2.4 }),
          text('s6-front', sh(pt(ixf - 1.6, capH + 5)), '前', { accent: 'slate', anchor: 'middle', delay: 2.6 }),
          text('s6-back', sh(pt(ixb + 1.6, capH + 5)), '後', { accent: 'slate', anchor: 'middle', delay: 2.6 }),
        ],
      },
      // === 7 ===
      {
        id: 'step-7-cuff',
        stepNumber: 7,
        title: '收窄袖口，往前偏，做出手肘的彎度',
        formula: `袖口總寬 ＝ 袖幅 × 3/4 ＝ ${fmt(cuffTotal)} cm；袖口往前偏 ${fmt(forward)} cm`,
        action: `袖肘線以上，接縫線保持垂直。袖肘線以下，每一條接縫線的下端往中心線靠近，縮到原來的 3/4，再整體往前偏 ${fmt(forward)} cm，然後從袖肘點畫直線連到袖口。大袖袖口寬 ${fmt(cuffOuter)} cm，小袖袖口寬 ${fmt(cuffInner)} cm，合計 ${fmt(cuffOuter + cuffInner)} cm。`,
        why: '袖肘以上，手臂比較粗，所以袖子保持寬度。袖肘以下手臂越來越細，袖子也跟著變細。袖口往前偏，是因為手臂自然下垂時，前臂會微微往前。',
        proTip: '大袖和小袖的袖肘位置要一模一樣。兩片的袖肘線不一致，縫起來袖子會扭轉。',
        shapes: [
          path('s7-o-back', L(pt(xsb, elbowY), oBackCuff), 'structure', { accent: 'indigo', duration: 1.0 }),
          path('s7-o-front', L(pt(xsf, elbowY), oFrontCuff), 'structure', { accent: 'indigo', delay: 0.8, duration: 1.0 }),
          path('s7-o-hem', L(oBackCuff, oFrontCuff), 'structure', { accent: 'indigo', delay: 1.6, duration: 0.8 }),
          path('s7-i-back', L(sh(pt(ixb, elbowY)), sh(iBackCuff)), 'structure', { accent: 'amber', delay: 2.0, duration: 1.0 }),
          path('s7-i-front', L(sh(pt(ixf, elbowY)), sh(iFrontCuff)), 'structure', { accent: 'amber', delay: 2.8, duration: 1.0 }),
          path('s7-i-hem', L(sh(iBackCuff), sh(iFrontCuff)), 'structure', { accent: 'amber', delay: 3.6, duration: 0.8 }),
          dim('s7-dim-o', oBackCuff, oFrontCuff, `${fmt(cuffOuter)}`, { orientation: 'horizontal', offset: { dx: 0, dy: 1.6 * k }, accent: 'amber', delay: 4.0 }),
          dim('s7-dim-i', sh(iBackCuff), sh(iFrontCuff), `${fmt(cuffInner)}`, { orientation: 'horizontal', offset: { dx: 0, dy: 1.6 * k }, accent: 'amber', delay: 4.2 }),
        ],
      },
      // === 8 ===
      {
        id: 'step-8-ease',
        stepNumber: 8,
        title: '檢查袖山弧線和吃勢',
        formula: '大袖袖山 ＋ 小袖袖山 ＝ 袖原型袖山',
        action: `量大袖袖山弧線是 ${fmt(outerCapLen)} cm，小袖袖山弧線是 ${fmt(innerCapLen)} cm，兩片合計 ${fmt(outerCapLen + innerCapLen)} cm，和袖原型的 ${fmt(s.capLength)} cm 一樣。身片 AH 是 ${fmt(s.totalAH)} cm，吃勢共 ${fmt(s.ease)} cm（後 ${fmt(s.backEase)}、前 ${fmt(s.frontEase)}，後比前多）。`,
        why: '只是把袖子分成兩片，袖山曲線的總長不會變，所以吃勢也不變。吃勢比較多的是後側，因為後背的肩胛骨凸起來，需要多一點空間。',
        proTip: '吃勢集中放在大袖袖山頂的地方，小袖靠近腋下的那一段不吃縫，要和袖襱等長縫合。西裝袖要熨出立體感，吃勢要縫得均勻。',
        shapes: [
          path('s8-outer', polyPath(outerCap), 'structure', { accent: 'indigo', strokeWidth: 1.6, duration: 1.2 }),
          path('s8-inner', polyPath(innerCap.map(sh)), 'structure', { accent: 'amber', strokeWidth: 1.6, delay: 1.0, duration: 1.2 }),
          text('s8-o-t', pt(0, -3 * k), `大袖 ${fmt(outerCapLen)} cm`, { accent: 'indigo', anchor: 'middle', weight: 'semibold', delay: 1.0 }),
          text('s8-i-t', sh(pt((ixb + ixf) / 2, capH - 2.4 * k)), `小袖 ${fmt(innerCapLen)} cm`, { accent: 'amber', anchor: 'middle', weight: 'semibold', delay: 2.0 }),
        ],
      },
      // === 9 ===
      {
        id: 'step-9-marks',
        stepNumber: 9,
        title: '標上合印和布紋線',
        formula: '袖山頂、前後接縫、袖肘各一個記號',
        action: `大袖和小袖，在前接縫、後接縫和袖山曲線交會的點，要做同樣的合印，縫合時對在一起。大袖袖山頂也做一個記號，對身片的肩線。兩片在袖肘線的位置各做一個記號。布紋線：大袖畫在袖中心線，小袖畫在它的中央。`,
        why: '兩片袖縫起來有曲線也有彎度，沒有記號很容易縫錯位置。袖肘記號特別重要，它保證兩片的手肘位置是一樣高的。',
        proTip: '合印用剪刀在縫份剪一個很小的牙口（約 0.3 cm 深），不要剪過縫線。',
        shapes: [
          notchMark('s9-nf-o', frontNotchY(xsf), pt(0.7, -1), { delay: 0.2 }),
          notchMark('s9-nb-o', frontNotchY(xsb), pt(-0.7, -1), { delay: 0.4 }),
          notchMark('s9-top-o', pt(0, 0), pt(0, -1), { delay: 0.6 }),
          notchMark('s9-ef-o', pt(xsf, elbowY), pt(1, 0), { delay: 0.8 }),
          notchMark('s9-eb-o', pt(xsb, elbowY), pt(-1, 0), { delay: 0.8 }),
          notchMark('s9-nf-i', sh(pt(ixf, yc(xsf))), pt(0.7, -1), { delay: 1.0 }),
          notchMark('s9-nb-i', sh(pt(ixb, yc(xsb))), pt(-0.7, -1), { delay: 1.0 }),
          notchMark('s9-ef-i', sh(pt(ixf, elbowY)), pt(1, 0), { delay: 1.2 }),
          notchMark('s9-eb-i', sh(pt(ixb, elbowY)), pt(-1, 0), { delay: 1.2 }),
          grainLine('s9-grain-o', pt(0, 3), pt(0, SL - 3), { delay: 1.4 }),
          grainLine('s9-grain-i', sh(pt((ixb + ixf) / 2, capH + 3)), sh(pt((ixb + ixf) / 2, SL - 3)), { delay: 1.6 }),
        ],
      },
      // === 10 ===
      {
        id: 'step-10-finish',
        stepNumber: 10,
        title: '完成：大袖和小袖',
        formula: '大袖 2 片、小袖 2 片（左右各一組）',
        action: `把兩片描粗，標上「大袖」「小袖」、前、後、合印和布紋線。大袖袖山弧線 ${fmt(outerCapLen)} cm，小袖 ${fmt(innerCapLen)} cm，袖口合計 ${fmt(cuffOuter + cuffInner)} cm，袖長 ${fmt(SL)} cm。`,
        why: '兩片袖比一片袖多一條接縫，卻讓袖子可以有彎度，也比較容易修改。需要放大或縮小時，可以調整兩條接縫，不用動袖山。',
        proTip: '做之前先用坯布試做，穿上手臂，彎一彎手肘。如果手肘後面起皺，是袖肘的彎度不夠，可以把袖口往前偏的量加大。',
        shapes: [
          path('s10-outer', outerD, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.6 }),
          path('s10-inner', innerD, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 1.6, duration: 2.6 }),
          text('s10-o-label', pt(-1.2 * k, SL * 0.34), '大袖 × 2', { anchor: 'end', size: 'lg', accent: 'slate', weight: 'semibold', delay: 3.0 }),
          text('s10-i-label', sh(pt((ixb + ixf) / 2 - 0.8 * k, SL * 0.34)), '小袖 × 2', { anchor: 'end', accent: 'slate', weight: 'semibold', delay: 3.0 }),
          text('s10-o-front', pt((xsf + 0) / 2 + 2, SL * 0.75), '前', { anchor: 'middle', accent: 'slate', delay: 3.2 }),
          text('s10-o-back', pt(xsb / 2 - 2, SL * 0.75), '後', { anchor: 'middle', accent: 'slate', delay: 3.2 }),
        ],
      },
    ],
  };
}

const lesson: LessonModule = {
  id: '5-13',
  paramKeys: ['B', 'BL', 'W', 'SL'],
  build,
};

export default lesson;
