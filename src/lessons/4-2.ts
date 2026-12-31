import type { LessonModule, PatternDraft } from '../types/pattern';
import {
  DASH_FINE,
  L,
  computeBodiceGeometry,
  continuePath,
  dim,
  fmt,
  path,
  point,
  pt,
  rotateAround,
  rotateSegs,
  segsToPath,
  sloperUnderlay,
  text,
  withDefaults,
} from './kit';
import { HIP_DEPTH, bodyPaths, bodyViewBox, computeBody, straightSides } from './_unit4a';

/**
 * 4-2 原型製圖法：直筒基本型
 * 從原型出發：後肩褶關一半、胸褶關 2/3，袖襱底降低、脇邊加鬆份，畫成直筒衣身。
 */
function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const p = withDefaults(params);
  const g = computeBodiceGeometry(params);
  const o = { drop: 1.5, eB: 1, eF: 1, backClose: 0.5, frontClose: 2 / 3, ext: 0 };
  const b = computeBody(g, o);
  const { BP, E, sideX, bustLineY: yBL } = g;
  const WL = b.WL;
  const HL = WL + HIP_DEPTH;
  const { sb, sf } = straightSides(b, HL);
  const P = bodyPaths(b, sb, sf);
  const vb = bodyViewBox(b, HL);
  const half = g.bodyWidth + o.eB + o.eF;
  const AMBER_FILL = 'rgba(217, 119, 6, 0.16)';
  const INDIGO_FILL = 'rgba(79, 70, 229, 0.12)';
  const sh = b.sh;

  // 後肩褶：關一半
  const angB = b.closeAngB * o.backClose;
  const backPieceAfter = `${L(E, rotateAround(g.shoulderDartLeg2, E, angB), b.spB)} ${continuePath(rotateSegs([g.backArmhole[0]], E, angB))} Z`;

  // 胸褶：關 2/3
  const pieceAfter = `${segsToPath(b.shS(b.lowerRot))} ${L(sh(b.side2), sh(BP)).replace(/^M/, 'L')} Z`;
  const dartDeg = g.bustDartAngle;

  const hemDiff = half + 0 - (p.H / 2 + 4);
  const labelB = pt(sideX / 2 + 1, yBL + 9);
  const labelF = sh(pt((sideX + g.bodyWidth) / 2, yBL + 9));

  return {
    viewBox: vb,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '袖襱底下降', formula: '常用 1～2 cm（參考值）', value: `${fmt(o.drop)} cm` },
      { label: '脇邊鬆份', formula: '前後片各加（參考值）', value: `${fmt(o.eB)} cm` },
      { label: '衣身半圍（胸圍處）', formula: 'B/2 + 6 + 兩邊鬆份', value: `${fmt(half)} cm` },
      { label: '下襬位置', formula: '腰圍線下 18 cm（臀圍線）', value: `${fmt(HL)} cm 處` },
    ],
    base: [
      ...sloperUnderlay(g, { part: 'back', prefix: 'bb' }),
      ...sloperUnderlay(g, { part: 'front', prefix: 'bf', dx: b.dxF }),
    ],
    steps: [
      {
        id: 'step-1-look',
        stepNumber: 1,
        title: '先看原型上的兩個褶子',
        formula: '後肩褶 B/32 − 0.8；胸褶 (B/4 − 2.5)°',
        action: `淡淡的線是原型。後片肩膀有一個後肩褶，寬 ${fmt(g.shoulderDartWidth)} cm。前片袖襱有一個胸褶，角度 ${fmt(dartDeg)}°。直筒衣身是寬鬆的，不需要把這兩個褶子車起來，所以要先把它們處理掉。`,
        why: '原型貼身，褶子用來把平面的布收成肩胛骨和胸部的形狀。寬鬆的衣服不貼著身體，不用把形狀收得那麼準，褶子的量就可以改成鬆份。',
        proTip: '直筒衣身（也叫盒型）是很多款式的基礎：襯衫、外套、連身裙的上半身都是從它變出來的。先學會這一件，後面都容易。',
        shapes: [
          path('s1-bd', L(g.shoulderDartLeg1, E, g.shoulderDartLeg2), 'dart', { accent: 'amber', duration: 0.9, fill: AMBER_FILL }),
          path('s1-fd', L(sh(g.G), sh(BP), sh(g.bustDartUpper)), 'dart', { accent: 'amber', delay: 0.8, duration: 0.9, fill: AMBER_FILL }),
          text('s1-bd-t', pt(E.x, E.y + 2.4), `${fmt(g.shoulderDartWidth)} cm`, { accent: 'amber', weight: 'semibold', anchor: 'middle', delay: 1.0 }),
          text('s1-fd-t', pt(sh(BP).x - 4, BP.y + 3), `${fmt(dartDeg)}°`, { accent: 'amber', weight: 'semibold', anchor: 'middle', delay: 1.6 }),
        ],
      },
      {
        id: 'step-2-back-dart',
        stepNumber: 2,
        title: '後肩褶關起一半',
        formula: '關閉比例 1/2，轉動中心 = 褶尖 E',
        action: `壓住褶尖 E，把肩褶外側這一片往內轉，關掉一半的褶量（約 ${fmt(Math.abs(angB))}°）。肩點 SP 會因此往領口方向移一點，變成 SP'。`,
        why: '另一半褶量先留著。因為後肩有肩胛骨凸出，後肩線要比前肩線長一點，這個長出來的量縫合時用「吃勢」縮進去，穿起來背部才有活動空間。',
        proTip: '「關一半、留一半」是常用的處理方式，各家教材比例不完全一樣（也有留 1/3 或全關的）。第一次練習照這一課的比例畫就好。',
        shapes: [
          path('s2-piece', backPieceAfter, 'dart', {
            transient: true,
            accent: 'indigo',
            duration: 2.0,
            fill: INDIGO_FILL,
            motion: { kind: 'rotate', cx: E.x, cy: E.y, fromDeg: -angB },
          }),
          point('s2-e', E, 'E', { accent: 'amber', labelOffset: { dx: -0.7, dy: 0.2 }, anchor: 'end', delay: 0.1 }),
          point('s2-sp', b.spB, "SP'", { labelOffset: { dx: 0.6, dy: -0.5 }, anchor: 'start', delay: 2.2 }),
        ],
      },
      {
        id: 'step-3-shoulder',
        stepNumber: 3,
        title: '重畫後肩線，記下吃勢',
        formula: `後肩吃勢 ≈ 肩褶量的一半 = ${fmt(b.shoulderEase)} cm`,
        action: `用直線把後 SNP 連到新的肩點 SP'，後肩線變成一條直線。它比前肩線長 ${fmt(b.shoulderEase)} cm，這個長出來的量在肩線上標記「吃勢」。`,
        why: '兩片肩線要縫在一起。後肩比前肩長一點，縫合時把後肩輕輕縮縫（吃進去）到跟前肩一樣長，肩膀就會順著肩胛骨微微隆起。',
        proTip: `吃勢只有約 ${fmt(b.shoulderEase)} cm，非常小，用手指推著布均勻縮縫就好，不要集中在一個地方，布料會起皺。`,
        shapes: [
          path('s3-shoulder', P.back.shoulder, 'structure', { accent: 'indigo', duration: 1.0 }),
          text('s3-ease', pt((g.backSNP.x + b.spB.x) / 2, g.backSNP.y - 2.4), `吃勢 ${fmt(b.shoulderEase)}`, {
            accent: 'amber',
            weight: 'semibold',
            anchor: 'middle',
            delay: 0.9,
          }),
        ],
      },
      {
        id: 'step-4-bust-dart',
        stepNumber: 4,
        title: '胸褶關 2/3',
        formula: `轉動角度 = ${fmt(dartDeg)}° × 2/3 = ${fmt(Math.abs(b.closeDegF))}°`,
        action: `壓住 BP，把胸褶下面這一片往上轉 ${fmt(Math.abs(b.closeDegF))}°，關掉三分之二的褶子。剩下三分之一留在袖襱上，開口寬約 ${fmt(b.armholeGap)} cm，當作袖襱的鬆份。`,
        why: '袖襱多一點鬆份，手臂往前伸時才不會被拉住。三分之二關起來，是因為直筒衣身不需要太多立體量；全部留著袖襱會太鬆，全部關掉又太緊。',
        proTip: '三分之二是常用的參考比例，不是固定規定。胸部比較大（B 90 cm 以上）時，關褶後袖襱線容易出現角度，要把它修圓順。',
        shapes: [
          path('s4-piece', pieceAfter, 'dart', {
            transient: true,
            accent: 'indigo',
            duration: 2.0,
            fill: INDIGO_FILL,
            motion: { kind: 'rotate', cx: sh(BP).x, cy: BP.y, fromDeg: -b.closeDegF },
          }),
          point('s4-bp', sh(BP), 'BP', { accent: 'amber', labelOffset: { dx: 0.7, dy: -0.6 }, anchor: 'start', delay: 0.1 }),
          text('s4-gap', sh(pt(g.bustDartUpper.x - 2.5, g.bustDartUpper.y - 1.6)), `留 ${fmt(b.armholeGap)} cm`, {
            accent: 'amber',
            weight: 'semibold',
            anchor: 'middle',
            delay: 2.2,
          }),
        ],
      },
      {
        id: 'step-5-underarm',
        stepNumber: 5,
        title: '降低袖襱底，脇邊加鬆份',
        formula: `袖襱底下降 ${fmt(o.drop)} cm；脇邊各加 ${fmt(o.eB)} cm`,
        action: `在胸圍線往下 ${fmt(o.drop)} cm 的地方，從原本的脇邊線往外 ${fmt(o.eB)} cm，做新的腋下點。前、後片都一樣。胸圍就從原型的 ${fmt(g.bodyWidth * 2)} cm 增加到 ${fmt(half * 2)} cm。`,
        why: '原型的袖襱是為了貼身設計的。衣服要加袖子、裡面還可能穿別的衣服，袖襱底就要降低、脇邊要放寬，手臂抬起來時衣服才不會被帶起來，也比較不勒。',
        proTip: `降低 ${fmt(o.drop)} cm、各加 ${fmt(o.eB)} cm 是襯衫類常用的參考值。外套、厚布料要加更多，下一課和後面的課會練習變化。`,
        shapes: [
          point('s5-ub', b.UB, '', { accent: 'amber', delay: 0.2 }),
          point('s5-uf', sh(b.UF), '', { accent: 'amber', delay: 0.5 }),
          dim('s5-drop-b', pt(b.UB.x + 1.6, yBL), pt(b.UB.x + 1.6, b.UB.y), fmt(o.drop), {
            orientation: 'vertical',
            offset: { dx: 1.3, dy: 0 },
            accent: 'amber',
            delay: 0.3,
          }),
          dim('s5-drop-f', sh(pt(b.UF.x - 1.6, yBL)), sh(pt(b.UF.x - 1.6, b.UF.y)), fmt(o.drop), {
            orientation: 'vertical',
            offset: { dx: -1.3, dy: 0 },
            accent: 'amber',
            delay: 0.6,
          }),
          dim('s5-ease-b', pt(sideX, b.UB.y + 1.8), pt(b.UB.x, b.UB.y + 1.8), fmt(o.eB), {
            offset: { dx: 0, dy: 1.2 },
            accent: 'amber',
            delay: 0.9,
          }),
          dim('s5-ease-f', sh(pt(b.UF.x, b.UF.y + 1.8)), sh(pt(sideX, b.UF.y + 1.8)), fmt(o.eF), {
            offset: { dx: 0, dy: 1.2 },
            accent: 'amber',
            delay: 1.1,
          }),
        ],
      },
      {
        id: 'step-6-armhole',
        stepNumber: 6,
        title: '畫順前後袖襱',
        formula: '袖襱 = 肩點 → 順著原型弧線 → 新腋下點',
        action: `後片：從 SP' 順著原型的袖襱弧線往下畫，到新的腋下點，底部保持水平。前片：從 SP 往下，經過袖襱上留下的小缺口，用圓順的線接到新的腋下點。量一下，後袖襱約 ${fmt(b.armLenB)} cm，前袖襱約 ${fmt(b.armLenF)} cm。`,
        why: '袖襱線要像一個圓順的 U 字，沒有折角。以後接袖子時，要拿這兩條線的長度去算袖山，所以現在就量好、記下來。',
        proTip: '把尺立起來沿著袖襱線量（尺要豎著，才量得到彎度）。兩邊都要量，前後長度不同是正常的。',
        shapes: [
          path('s6-arm-b', P.back.arm, 'structure', { accent: 'indigo', duration: 1.6 }),
          path('s6-arm-f', P.front.arm, 'structure', { accent: 'indigo', delay: 1.5, duration: 1.6 }),
        ],
      },
      {
        id: 'step-7-side',
        stepNumber: 7,
        title: '畫脇邊線',
        formula: '脇邊線 = 從新腋下點垂直往下',
        action: `從新的腋下點，用直角尺往下畫垂直線，一直畫到腰圍線再往下 ${HIP_DEPTH} cm 的臀圍線。前片、後片都這樣畫。`,
        why: '直筒衣身的重點就是兩邊垂直，不收腰也不外擴，穿起來是一個方正的盒子。垂直的線也最容易畫得準。',
        proTip: `這個位置同時是臀圍線。衣身半圍是 ${fmt(half)} cm，全圍 ${fmt(half * 2)} cm，臀圍 ${fmt(p.H)} cm 加 8 cm 鬆份是 ${fmt(p.H + 8)} cm，${hemDiff >= 0 ? '夠穿，不用另外加寬' : `還差 ${fmt(-hemDiff * 2)} cm，下一課會教怎麼補`}。`,
        shapes: [
          path('s7-side-b', P.back.side, 'structure', { accent: 'indigo', duration: 1.2 }),
          path('s7-side-f', P.front.side, 'structure', { accent: 'indigo', delay: 1.0, duration: 1.2 }),
          path('s7-wl-b', L(pt(0, WL), pt(b.UB.x, WL)), 'construction', { dashArray: DASH_FINE, delay: 0.5 }),
          path('s7-wl-f', L(sh(pt(b.UF.x, WL)), sh(pt(g.bodyWidth, WL))), 'construction', { dashArray: DASH_FINE, delay: 0.8 }),
          text('s7-wl-t', pt(-1.6, WL), '腰圍線', { anchor: 'end', accent: 'slate', delay: 1.4 }),
          text('s7-hl-t', pt(-1.6, HL), '臀圍線', { anchor: 'end', accent: 'slate', delay: 1.6 }),
        ],
      },
      {
        id: 'step-8-hem',
        stepNumber: 8,
        title: '畫下襬與前後中心線',
        formula: '下襬 = 臀圍線（水平）；中心線 = 垂直',
        action: `在臀圍線上畫水平的下襬線，把脇邊線和中心線連起來。後中心線從 A 點垂直往下，前中心線從前頸點 FNP 垂直往下，都要和下襬線成直角。`,
        why: '前、後中心線一定要垂直，因為中心線通常對著布的直紋（經紗方向）。斜了，衣服穿起來就會歪向一邊。',
        proTip: '下襬位置是設計值，這一課先用臀圍線，下一課（4-3）會練習不同的衣長。',
        shapes: [
          path('s8-hem-b', P.back.hem, 'structure', { accent: 'indigo', duration: 1.0 }),
          path('s8-cb', P.back.cb, 'structure', { accent: 'indigo', delay: 0.9, duration: 1.2 }),
          path('s8-hem-f', P.front.hem, 'structure', { accent: 'indigo', delay: 1.8, duration: 1.0 }),
          path('s8-cf', P.front.cf, 'structure', { accent: 'indigo', delay: 2.7, duration: 1.2 }),
        ],
      },
      {
        id: 'step-9-finish',
        stepNumber: 9,
        title: '完成：直筒基本型',
        formula: '檢查：袖襱圓順、兩邊垂直、前後肩長差 = 吃勢',
        action: `把完成的後片和前片外框用粗線描一遍。後片肩線 ${fmt(b.shoulderEase)} cm 的吃勢、前片袖襱 ${fmt(b.armholeGap)} cm 的鬆份都要保留。`,
        why: '粗線代表可以裁剪的最後形狀。先確認所有線都連在一起、沒有缺口，才不會裁下去才發現尺寸不對。',
        proTip: '這個直筒基本型之後會一直拿來改：加長、改袖襱、改胸圍、收腰、變輪廓。建議把它描在另一張紙上留存。',
        shapes: [
          path('s9-out-b', P.back.outline, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.4 }),
          path('s9-out-f', P.front.outline, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 2.2, duration: 2.4 }),
          text('s9-lb', labelB, '後片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 4.4 }),
          text('s9-lf', labelF, '前片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 4.6 }),
        ],
      },
    ],
  };
}


const lesson: LessonModule = {
  id: '4-2',
  paramKeys: ['B', 'BL', 'W', 'H'],
  build,
};

export default lesson;
