import type { LessonModule, PatternDraft } from '../types/pattern';
import {
  DASH,
  L,
  add,
  continuePath,
  dim,
  dist,
  fmt,
  mid,
  mul,
  path,
  point,
  polygon,
  pt,
  segsToPath,
  sloperUnderlay,
  sub,
  text,
  unit,
} from './kit';
import { computeBodiceGeometry, lineSeg, scaleOf, transferFront } from './_unit3';

/**
 * 3-4 腰褶：把前片的胸褶轉到腰線，並和原型的腰褶 a 合併成一個褶子。
 */
function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const g = computeBodiceGeometry(params);
  const { BP, sideX, bodyWidth: TW } = g;
  const WL = params.BL;
  const theta = g.bustDartAngle;
  const dA = g.waistDarts.a;
  const dB = g.waistDarts.b;
  const dC = g.waistDarts.c;

  // 新褶線：BP 正下方到腰線（和腰褶 a 同一條線）
  const P = pt(BP.x, WL);
  const tr = transferFront(g, P, { mode: 'lower' });
  const BACKOFF = 2.5;

  // 合併：右邊多 a/2，左邊（沿轉過去的腰線）多 a/2
  const Q2 = pt(P.x + dA.width / 2, WL);
  const lastSeg = tr.movingRot[tr.movingRot.length - 1]; // 轉過去的腰線：脇邊下端′ → P′
  const edgeDir = unit(sub(lastSeg.p0, lastSeg.p1)); // 從 P′ 往脇邊的方向
  const Q1 = add(tr.Pr, mul(edgeDir, dA.width / 2));
  const M = mid(Q1, Q2);
  const nrm = (() => {
    const d = unit(sub(Q2, Q1));
    const n1 = pt(-d.y, d.x);
    return (BP.y - M.y) * n1.y > 0 ? n1 : pt(-n1.x, -n1.y); // 朝向 BP
  })();
  const T = add(M, mul(nrm, Math.max(1, dist(M, BP) - BACKOFF)));
  const merged = dist(Q1, Q2);
  const legLen = dist(T, Q2);

  // 合併後的前片外框
  const movingTrim = [...tr.movingRot.slice(0, -1), lineSeg(lastSeg.p0, Q1)];
  const fixedFromQ2 = [lineSeg(Q2, pt(TW, WL)), ...tr.fixed.slice(1)];
  const outline = `${segsToPath(fixedFromQ2)} ${continuePath(movingTrim)} ${L(T, Q2).replace(/^M/, 'L')} Z`;

  const tri = (d: { x: number; width: number; topY: number }) => polygon(pt(d.x - d.width / 2, WL), pt(d.x, d.topY), pt(d.x + d.width / 2, WL));
  const aTri = [pt(dA.x - dA.width / 2, WL), pt(dA.x, dA.topY), pt(dA.x + dA.width / 2, WL)];

  const minX = sideX - 11;
  const minY = g.frontTopY - 4;
  const vb = { minX, minY, width: TW - minX + 9, height: WL - minY + 6 };
  const S = scaleOf(vb.width);
  const tipDrop = T.y - BP.y;

  return {
    viewBox: vb,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '總腰褶量', formula: '(B/2+6) − (W/2+3)', value: `${fmt(g.waistDartTotal)} cm` },
      { label: '腰褶 a', formula: '總量 × 14%', value: `${fmt(dA.width)} cm` },
      { label: '胸褶轉到腰的褶口', formula: '角度不變、距離 BP 約腰長', value: `${fmt(tr.width)} cm` },
      { label: '合併後的腰褶', formula: '胸褶轉來的量 + a', value: `${fmt(merged)} cm` },
    ],
    base: sloperUnderlay(g, { part: 'front' }),
    steps: [
      {
        id: 'step-1-look',
        stepNumber: 1,
        title: '先看原型的腰褶',
        formula: `總腰褶量 = (B/2+6) − (W/2+3) = ${fmt(g.waistDartTotal)} cm`,
        action: `原型的腰圍比胸圍小很多，差的量要靠腰褶收掉。新文化式把總量 ${fmt(g.waistDartTotal)} cm 分給六個腰褶 a～f。前片有 a、b 和脇邊的 c。其中 a 就在 BP 的正下方，褶寬 ${fmt(dA.width)} cm（總量的 14%），褶尖在 BP 下方 2.5 cm。`,
        why: '腰比胸細，布如果直直往下，腰部會鬆垮。腰褶把多餘的布收進去，衣服才會貼合腰線。a 褶在 BP 正下方，剛好和胸褶轉到腰線的位置重疊，所以兩個可以合併。',
        proTip: '六個褶子的分配比例是 a 14%、b 15%、c 11%、d 35%、e 18%、f 7%。前片的 a、b 加上 c 的一半，就是前片腰線要收的量。',
        shapes: [
          path('s1-b', tri(dB), 'dart', { transient: true, dashArray: DASH, duration: 0.8 }),
          path('s1-c', tri(dC), 'dart', { transient: true, dashArray: DASH, delay: 0.3, duration: 0.8 }),
          path('s1-a', polygon(...aTri), 'dart', {
            transient: true,
            accent: 'amber',
            delay: 0.6,
            duration: 1.0,
            fill: 'rgba(217, 119, 6, 0.2)',
          }),
          text('s1-b-label', pt(dB.x, WL + 1.8 * S), `b ${fmt(dB.width)}`, { anchor: 'middle', accent: 'slate', delay: 0.8 }),
          text('s1-c-label', pt(dC.x, WL + 1.8 * S), `c ${fmt(dC.width)}`, { anchor: 'middle', accent: 'slate', delay: 1.0 }),
          text('s1-a-label', pt(BP.x + 1.0 * S, WL - 3 * S), `a 褶寬 ${fmt(dA.width)}`, {
            anchor: 'start',
            accent: 'amber',
            weight: 'semibold',
            delay: 0.8,
          }),
        ],
      },
      {
        id: 'step-2-line',
        stepNumber: 2,
        title: '畫出新褶線：BP 正下方',
        formula: '新褶線 = BP → 腰線，垂直向下',
        action: `從 BP 垂直往下畫一條線到腰線，交在 P 點。長度是 ${fmt(WL - BP.y)} cm。這條線就是新的腰褶中心位置，剛好和腰褶 a 在同一條直線上。`,
        why: '新褶線一定要通過 BP。BP 正下方是腰褶最自然的位置：胸部的立體量往下收，褶子的方向和身體的曲線一致，穿起來最順。',
        proTip: '如果款式需要，腰褶也可以稍微偏向前中心或脇邊，只要新褶線通過 BP 就可以。這裡先用最常用的垂直位置。',
        shapes: [
          path('s2-line', L(BP, P), 'construction', { accent: 'indigo', dashArray: DASH, duration: 1.0 }),
          text('s2-p', pt(P.x, P.y + 1.8 * S), 'P', { anchor: 'middle', accent: 'indigo', weight: 'semibold', delay: 0.8 }),
          dim('s2-dim', pt(BP.x + 2.2 * S, BP.y), pt(BP.x + 2.2 * S, WL), `${fmt(WL - BP.y)}`, {
            orientation: 'vertical',
            offset: { dx: 1.0 * S, dy: 0 },
            accent: 'amber',
            delay: 0.6,
          }),
        ],
      },
      {
        id: 'step-3-piece',
        stepNumber: 3,
        title: '找出要轉動的那一片',
        formula: '轉動的範圍：舊褶的下褶線 ～ 新褶線',
        action: '塗色的這一片是從舊褶的下褶線（G 點）開始，包含袖襱下半、脇邊、再到腰線上的 P 點。它在 BP 的左邊（脇邊那一側）。只有這一片會繞著 BP 轉動，BP 右邊的衣身不動。',
        why: '要關掉袖襱的褶子，就要把褶子下方的這一片往上轉。這一片比較大，因為新褶線在很遠的腰線上，包含了整個脇邊。',
        proTip: '這一片很大，用紙做的時候，要壓好 BP 再慢慢轉，才不會滑動。也可以改轉右邊的另一片，結果的形狀一樣，只是整體歪了一個角度。',
        shapes: [
          path('s3-piece', tr.pieceBefore, 'dart', {
            transient: true,
            accent: 'indigo',
            duration: 1.8,
            fill: 'rgba(79, 70, 229, 0.12)',
          }),
          point('s3-pivot', BP, '', { accent: 'amber', delay: 0.2 }),
          text('s3-pivot-label', pt(BP.x + 0.8 * S, BP.y - 0.2 * S), '圓心 BP', {
            anchor: 'start',
            accent: 'amber',
            weight: 'semibold',
            delay: 1.4,
          }),
        ],
      },
      {
        id: 'step-4-rotate',
        stepNumber: 4,
        title: '以 BP 為圓心，把舊褶關起來',
        formula: `轉動角度 = 胸褶角度 ${fmt(theta)}°`,
        action: `壓住 BP，把這一片往上轉 ${fmt(theta)}°，袖襱的褶子就關起來了。脇邊和腰線一起被轉上去，腰線上的 P 點跑到 P′，P 和 P′ 之間張開一個缺口，寬約 ${fmt(tr.width)} cm。`,
        why: '舊褶關掉多少角度，腰線上就打開多少角度。因為腰線離 BP 很遠（約 ' + `${fmt(WL - BP.y)} cm），所以同樣的角度張得比袖襱和脇邊都寬。`,
        proTip: `轉完的腰線和脇邊會歪一個角度，這是正常的：把褶子捏起來車好，腰線就會接成一條接近水平的線。袖襱長度不變，可以量量看。`,
        shapes: [
          path('s4-piece', tr.pieceAfter, 'dart', {
            transient: true,
            accent: 'indigo',
            duration: 2.4,
            fill: 'rgba(79, 70, 229, 0.12)',
            motion: { kind: 'rotate', cx: BP.x, cy: BP.y, fromDeg: -tr.angle },
          }),
          path('s4-dart', tr.dartPath, 'dart', {
            transient: true,
            accent: 'amber',
            delay: 2.6,
            duration: 1.0,
            fill: 'rgba(217, 119, 6, 0.18)',
          }),
          text('s4-pr', pt(tr.Pr.x - 0.6 * S, tr.Pr.y + 1.8 * S), "P′", {
            anchor: 'end',
            accent: 'indigo',
            weight: 'semibold',
            delay: 2.8,
          }),
        ],
      },
      {
        id: 'step-5-merge',
        stepNumber: 5,
        title: '和腰褶 a 合併成一個褶子',
        formula: `合併褶寬 = 轉來的 ${fmt(tr.width)} + a ${fmt(dA.width)} = ${fmt(merged)} cm`,
        action: `新褶和原型的腰褶 a 在同一條線上，可以合在一起。把 a 的褶寬 ${fmt(dA.width)} cm 平分，右邊加 ${fmt(dA.width / 2)} cm（到 Q2），左邊也加 ${fmt(dA.width / 2)} cm（沿轉過去的腰線到 Q1）。合併後的褶口寬 ${fmt(merged)} cm。`,
        why: '同一個位置畫兩個褶子沒有意義，兩個褶口的量加起來，就是這個位置總共要收的量。合併之後，只要車一個褶，比較簡單、也比較好看。',
        proTip: '合併的褶口寬度比較大時，要檢查褶子會不會太寬、太尖。太寬的褶子很難車平，布料容易起皺，必要時可以拆成兩個褶（3-5 會練習）。',
        shapes: [
          path('s5-a', polygon(...aTri), 'dart', {
            transient: true,
            accent: 'amber',
            dashArray: DASH,
            duration: 0.8,
          }),
          path('s5-edge', L(lastSeg.p0, lastSeg.p1), 'structure', { transient: true, accent: 'indigo', duration: 0.8 }),
          path('s5-gap', tr.dartPath, 'dart', {
            transient: true,
            accent: 'indigo',
            dashArray: DASH,
            delay: 0.2,
            duration: 0.8,
          }),
          point('s5-q1', Q1, '', { accent: 'amber', delay: 0.6 }),
          point('s5-q2', Q2, '', { accent: 'amber', delay: 0.6 }),
          text('s5-q1-label', pt(Q1.x - 0.5 * S, Q1.y + 1.8 * S), 'Q1', { anchor: 'end', accent: 'amber', weight: 'semibold', delay: 0.8 }),
          text('s5-q2-label', pt(Q2.x + 0.5 * S, Q2.y + 1.8 * S), 'Q2', { anchor: 'start', accent: 'amber', weight: 'semibold', delay: 0.8 }),
          dim('s5-total', Q1, Q2, `${fmt(merged)}`, {
            orientation: 'aligned',
            offset: { dx: 0, dy: 2.6 * S },
            accent: 'amber',
            delay: 1.2,
          }),
        ],
      },
      {
        id: 'step-6-tip',
        stepNumber: 6,
        title: '褶尖後退，畫出褶子的形狀',
        formula: `褶尖 T：離 BP 約 ${BACKOFF} cm，兩條褶線等長`,
        action: `從 Q1 和 Q2 連到同一個褶尖 T。T 在合併褶口中點的正上方，離 BP 約 ${BACKOFF} cm，也就是原型腰褶 a 褶尖的位置，在 BP 下方約 ${fmt(tipDrop)} cm。兩條褶線 T–Q1、T–Q2 一樣長，各是 ${fmt(legLen)} cm。`,
        why: '褶尖不直接車到 BP，胸部最高處才不會被車出尖角。兩條褶線一樣長，是因為縫的時候要把它們對齊車在一起，不一樣長就會多出一小截。',
        proTip: '腰褶是細長的三角形。褶口寬、褶長短的褶子會很凸，穿起來有點像「尖角」；想要溫和的曲線，褶尖可以再多退一點，或把褶子拆成兩個。',
        shapes: [
          point('s6-tip', T, 'T', { labelOffset: { dx: 0.8 * S, dy: -0.2 * S }, anchor: 'start', delay: 0.2 }),
          path('s6-dart', polygon(Q1, T, Q2), 'dart', {
            transient: true,
            accent: 'amber',
            delay: 0.6,
            duration: 1.2,
            fill: 'rgba(217, 119, 6, 0.2)',
          }),
          dim('s6-leg', Q2, T, `${fmt(legLen)}`, {
            orientation: 'aligned',
            offset: { dx: 1.5 * S, dy: 0 },
            accent: 'amber',
            delay: 1.6,
          }),
        ],
      },
      {
        id: 'step-7-finish',
        stepNumber: 7,
        title: '完成：腰褶的前片',
        formula: '檢查：褶線等長；袖襱圓順；褶子車好後腰線接順',
        action: `描出完成的前片外框：袖襱是一條連續的弧線，沒有褶子；腰線上只有一個合併好的腰褶。腰褶 b、脇邊的 c 這一課先不畫，留到之後依款式分配。圖上的腰線和脇邊是歪的，因為褶子還開著。`,
        why: '袖襱上沒有褶子，接袖子比較順。胸部的立體量全部收進腰褶，所以這件衣服的合身度和原型一樣，只是褶子換了位置。',
        proTip: '實際做的時候，把褶子捏起來、倒向前中心，腰線就會接成一條接近水平的線，這時再把腰線和脇邊修順，才不會留下尖角。',
        shapes: [
          path('s7-outline', outline, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 3.0 }),
          text('s7-label', pt((BP.x + TW) / 2 + 0.5, WL - 8 * S), '前片（腰褶）', {
            anchor: 'middle',
            size: 'md',
            accent: 'slate',
            weight: 'semibold',
            delay: 3.0,
          }),
        ],
      },
    ],
  };
}

const lesson: LessonModule = {
  id: '3-4',
  paramKeys: ['B', 'BL', 'W'],
  build,
};

export default lesson;
