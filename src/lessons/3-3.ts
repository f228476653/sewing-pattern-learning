import type { LessonModule, PatternDraft } from '../types/pattern';
import {
  DASH,
  L,
  computeBodiceGeometry,
  continuePath,
  dim,
  dist,
  fmt,
  lerp,
  path,
  point,
  pt,
  segsToPath,
  sloperUnderlay,
  text,
} from './kit';
import { backLoop, backShoulderDart, bezierPt, pointAlong, scaleOf, transferDart, transferFront } from './_unit3';

/**
 * 3-3 肩褶：前片胸褶轉到肩線；後片肩褶轉到領圍、或轉到育克剪接線。
 */
function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const g = computeBodiceGeometry(params);
  const { BP, G, sideX, bodyWidth: TW, bustLineY: yBL, bustDartUpper: U } = g;
  const WL = params.BL;
  const theta = g.bustDartAngle;

  /* ---------- 前片：胸褶 → 肩線中點 ---------- */
  const Psh = lerp(g.frontSNP, g.frontSP, 0.5);
  const fr = transferFront(g, Psh, { mode: 'upper' });
  const shoulderHalf = dist(g.frontSNP, Psh);

  /* ---------- 後片 ---------- */
  const bd = backShoulderDart(g);
  const { E, leg1, leg2 } = bd;
  const loop = backLoop(g, leg1, leg2);
  // 轉到領圍：後領圍弧線的中點
  const N = pointAlong(g.backNeckCurve, 0.5);
  const neck = transferDart(loop, E, N, { backoff: 0, mode: 'upper' });
  // 轉到育克線：通過 E 的水平線，與後袖襱的交點 Y
  const Y = (() => {
    let best = g.backArmhole[0].p0;
    let bestDy = Infinity;
    g.backArmhole.forEach((s) => {
      for (let k = 0; k <= 2000; k += 1) {
        const p = bezierPt(s, k / 2000);
        const dy = Math.abs(p.y - E.y);
        if (dy < bestDy) {
          bestDy = dy;
          best = p;
        }
      }
    });
    return best;
  })();
  const yoke = transferDart(loop, E, Y, { backoff: 0, mode: 'lower' });
  const CBy = pt(0, E.y);

  // 育克片（上）與後身片（下）的外框
  const yokeOutline = `${segsToPath(g.backNeckCurve)} ${L(g.backSNP, leg1).replace(/^M/, 'L')} ${continuePath(yoke.movingRot)} ${L(E, CBy).replace(/^M/, 'L')} Z`;
  const lowerSegs = yoke.fixed.slice(0, yoke.fixed.length - 3); // Y → 袖襱下段 → 脇邊 → 腰線，止於後中心腰點
  const lowerOutline = `${segsToPath(lowerSegs)} ${L(CBy, E, Y).replace(/^M/, 'L')} Z`;

  const minX = -6;
  const minY = Math.min(g.frontTopY, g.backSNP.y) - 5;
  const vb = { minX, minY, width: TW - minX + 9, height: WL - minY + 5 };
  const S = scaleOf(vb.width);

  const backShoulderAfter = dist(g.backSNP, leg1) + dist(leg2, g.backSP);

  const draft: PatternDraft = {
    viewBox: vb,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '前片胸褶角度', formula: 'B/4 − 2.5', value: `${fmt(theta)}°` },
      { label: '肩褶的褶口', formula: '角度不變、離 BP 較近', value: `${fmt(fr.width)} cm` },
      { label: '後肩褶寬', formula: 'B/32 − 0.8', value: `${fmt(g.shoulderDartWidth)} cm` },
      { label: '轉到後領圍的褶口', formula: '角度不變', value: `${fmt(neck.width)} cm` },
    ],
    base: sloperUnderlay(g, { part: 'both' }),
    steps: [
      {
        id: 'step-1-look',
        stepNumber: 1,
        title: '前片：先看要轉走的胸褶',
        formula: `胸褶角度 = (B/4 − 2.5)° = ${fmt(theta)}°`,
        action: `先做前片。原型的胸褶開在袖襱，褶尖在 BP，角度 ${fmt(theta)}°。這一課要把它搬到肩線上，變成肩褶。肩褶從肩線出發、指向 BP，常見在襯衫、洋裝的肩線中間。`,
        why: '袖襱是接袖子的地方，留著褶子會讓袖襱變厚、不好車。肩線上的褶子車好之後倒向領口，從前面看就是一條直直的細線，款式很簡潔。',
        proTip: '肩褶在布料上要倒向衣身中心的方向（往領口倒），這樣肩線才平。',
        shapes: [
          path('s1-dart', L(G, BP, U), 'dart', { transient: true, accent: 'amber', duration: 1.0, fill: 'rgba(217, 119, 6, 0.16)' }),
          text('s1-angle', pt(BP.x - 4.5 * S, BP.y - 4.8 * S), `${fmt(theta)}°`, {
            anchor: 'middle',
            accent: 'amber',
            weight: 'semibold',
            delay: 1.0,
          }),
        ],
      },
      {
        id: 'step-2-line',
        stepNumber: 2,
        title: '畫出新褶線：肩線中點到 BP',
        formula: '新褶線 = 前肩線中點 P → BP',
        action: `量出前肩線（SNP 到 SP）的長度 ${fmt(g.frontShoulderLength)} cm，取中點 P，離 SNP 是 ${fmt(shoulderHalf)} cm。用直線把 P 連到 BP。這條線就是肩褶的中心位置。`,
        why: '新褶線一定要通過 BP。選在肩線中點，是因為這裡離領口和袖襱都有一段距離，褶子不會碰到它們，也最常見。',
        proTip: '肩褶的位置可以依款式往領口或袖襱偏一點，只要不離轉角太近（至少 2 cm）就可以。這裡用中點是常用的參考位置。',
        shapes: [
          path('s2-line', L(Psh, BP), 'construction', { accent: 'indigo', dashArray: DASH, duration: 1.0 }),
          text('s2-p', pt(Psh.x, Psh.y - 0.9 * S), 'P', { anchor: 'middle', accent: 'indigo', weight: 'semibold', delay: 0.1 }),
          dim('s2-dim', g.frontSNP, Psh, `${fmt(shoulderHalf)}`, {
            orientation: 'aligned',
            offset: { dx: 0.8 * S, dy: -1.0 * S },
            accent: 'amber',
            delay: 0.6,
          }),
        ],
      },
      {
        id: 'step-3-piece',
        stepNumber: 3,
        title: '找出要轉動的那一片',
        formula: '轉動的範圍：新褶線 ～ 舊褶的上褶線',
        action: '看塗色的這一片：它夾在新褶線和舊褶的上褶線中間，包含一小段肩線（P 到 SP）和袖襱上半段。這一次要轉動的是上面這一片，下面的衣身都不動。',
        why: '褶子轉移時，轉動「舊褶和新褶線之間」的那一片。新褶在上方，所以轉動上方這一片比較省事：它比較小，轉起來也不會動到脇邊和腰線。',
        proTip: '轉上面這一片和轉下面那一大片，得到的版型形狀是一樣的，只差整體轉了一個角度。選小的那一片轉，比較不會畫歪。',
        shapes: [
          path('s3-piece', fr.pieceBefore, 'dart', {
            transient: true,
            accent: 'indigo',
            duration: 1.6,
            fill: 'rgba(79, 70, 229, 0.12)',
          }),
          point('s3-pivot', BP, '', { accent: 'amber', delay: 0.2 }),
          text('s3-pivot-label', pt(BP.x + 0.8, BP.y + 1.6), '圓心 BP', {
            anchor: 'start',
            accent: 'amber',
            weight: 'semibold',
            delay: 1.2,
          }),
        ],
      },
      {
        id: 'step-4-rotate',
        stepNumber: 4,
        title: '以 BP 為圓心，把舊褶關起來',
        formula: `轉動角度 = ${fmt(theta)}°（往下轉，G 對準上褶線端點）`,
        action: `壓住 BP，把這一片往下轉 ${fmt(theta)}°，直到袖襱上半段的尾端碰到 G 點，袖襱上的褶子就關起來了。肩線上的 P 點被帶到 P′，兩點之間張開一個缺口，寬約 ${fmt(fr.width)} cm，這就是肩褶。`,
        why: '關起多少角度，新褶就打開多少角度。肩褶口比脇褶口窄，是因為肩線上的 P 離 BP 比較近，同樣的角度張得比較小。',
        proTip: `轉動時圓心不能滑。轉完量一下袖襱：長度應該和原來一樣。這一步的肩褶口約 ${fmt(fr.width)} cm，比原本袖襱的 ${fmt(g.bustDartOpening)} cm 寬一些。`,
        shapes: [
          path('s4-piece', fr.pieceAfter, 'dart', {
            transient: true,
            accent: 'indigo',
            duration: 2.2,
            fill: 'rgba(79, 70, 229, 0.12)',
            motion: { kind: 'rotate', cx: BP.x, cy: BP.y, fromDeg: -fr.angle },
          }),
          text('s4-pr', pt(fr.Pr.x - 0.6 * S, fr.Pr.y + 1.4 * S), "P′", {
            anchor: 'end',
            accent: 'indigo',
            weight: 'semibold',
            delay: 2.6,
          }),
        ],
      },
      {
        id: 'step-5-dart',
        stepNumber: 5,
        title: '描出肩褶，檢查肩線長度',
        formula: '肩線長 = SNP–P 長 + P′–SP′ 長 = 原本肩線長',
        action: `把 P 到 BP、P′ 到 BP 兩條線描出來，中間就是新的肩褶。SNP 到 P 這一段不動，P′ 到新的 SP 這一段是轉過來的，兩段加起來還是 ${fmt(g.frontShoulderLength)} cm，和原來的前肩線一樣長。`,
        why: '前肩線要和後肩線縫在一起。轉動只是整片搬位置，長度不會改變，所以肩線長度不變，和後片可以對得上。',
        proTip: '轉完一定要量肩線。如果不是 ' + `${fmt(g.frontShoulderLength)} cm，多半是 P 點抄錯，或是轉動時圓心滑掉了。`,
        shapes: [
          path('s5-dart', fr.dartPath, 'dart', {
            transient: true,
            accent: 'amber',
            duration: 1.2,
            fill: 'rgba(217, 119, 6, 0.16)',
          }),
          dim('s5-width', fr.Pr, fr.P, `${fmt(fr.width)}`, {
            orientation: 'aligned',
            offset: { dx: 0, dy: -1.0 * S },
            accent: 'amber',
            delay: 1.2,
          }),
          text('s5-len', pt(g.frontSNP.x + 1.0 * S, g.frontSNP.y - 1.4 * S), `肩線 ${fmt(g.frontShoulderLength)} cm（不變）`, {
            anchor: 'middle',
            accent: 'indigo',
            weight: 'semibold',
            delay: 1.8,
          }),
        ],
      },
      {
        id: 'step-6-tip',
        stepNumber: 6,
        title: '褶尖後退，描出前片外框',
        formula: '實際褶尖 = 離 BP 3 cm（參考值）',
        action: `從 BP 沿著褶子的中心線往肩線方向量 3 cm，做新的褶尖記號，把兩條褶線改成連到這個褶尖。再把前片外框描一次：肩線有一個褶口，袖襱是一條連續的弧線。兩條褶線都一樣長，約 ${fmt(dist(fr.P, fr.tip))} cm。`,
        why: '褶尖直接車到 BP，胸部最高點會被車出一個尖角。後退一點，讓布在 BP 附近保持圓順。',
        proTip: '褶尖後退多少看胸型和布料，2～4 cm 都常見，這裡取 3 cm 當參考值。胸部比較豐滿、布料比較厚，可以多退一點。',
        shapes: [
          point('s6-tip', fr.tip, '褶尖', { labelOffset: { dx: 0.8, dy: 0.5 }, anchor: 'start', delay: 0.2 }),
          path('s6-outline', fr.outline, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 0.6, duration: 2.6 }),
          text('s6-label', pt((sideX + TW) / 2 + 2, (yBL + WL) / 2 + 4), '前片（肩褶）', {
            anchor: 'middle',
            size: 'lg',
            accent: 'slate',
            weight: 'semibold',
            delay: 3.0,
            persist: true,
          }),
        ],
      },
      {
        id: 'step-7-back-look',
        stepNumber: 7,
        title: '後片：認識後肩褶',
        formula: `後肩褶寬 = B/32 − 0.8 = ${fmt(g.shoulderDartWidth)} cm`,
        action: `接著看後片。原型的後肩線上有一個肩褶，褶尖是 E 點，褶寬 ${fmt(g.shoulderDartWidth)} cm，角度約 ${fmt(bd.angle)}°。它讓背部的布包住肩胛骨（肩膀後面凸出來的骨頭）。後肩線比前肩線長一個褶寬，把褶子車起來，兩邊就一樣長。`,
        why: '肩胛骨凸出，後肩線需要多一點長度來「蓋」住它。多出來的量用肩褶收掉，肩線接起來才會平順。和前片的胸褶是同一個道理，只是量比較小。',
        proTip: '後肩褶的位置和大小也可以轉移：轉到領圍、袖襱或育克線都可以，角度不變，方法和前片的胸褶完全一樣，只是圓心換成 E 點。',
        shapes: [
          path('s7-dart', L(leg1, E, leg2), 'dart', {
            transient: true,
            accent: 'amber',
            duration: 1.0,
            fill: 'rgba(217, 119, 6, 0.2)',
          }),
          text('s7-e', pt(E.x, E.y + 1.6 * S), 'E', { anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 0.5 }),
          text('s7-w', pt((leg1.x + leg2.x) / 2, leg1.y - 1.8 * S), `褶寬 ${fmt(bd.width)}`, {
            anchor: 'middle',
            accent: 'amber',
            weight: 'semibold',
            delay: 1.0,
          }),
        ],
      },
      {
        id: 'step-8-back-neck-line',
        stepNumber: 8,
        title: '後肩褶轉到領圍：畫新褶線',
        formula: '新褶線 = 後領圍中點 N → E',
        action: `如果想讓肩線整條平順，可以把肩褶轉到後領圍。在後領圍弧線的中間取 N 點，用直線連到 E。塗色的這一片是從 N 開始，經過後 SNP，到肩褶的第一條褶線，這一片很小。`,
        why: '轉到領圍之後，肩線上就沒有褶子，肩線是一條完整的直線。領圍上的褶子可以在領子或貼邊底下收掉，從外面看不出來。',
        proTip: '新褶線也要通過褶尖 E。領圍上的褶子要選在領子會蓋住的位置，或接在領口的剪接線上。',
        shapes: [
          path('s8-line', L(N, E), 'construction', { accent: 'indigo', dashArray: DASH, duration: 1.0 }),
          text('s8-n', pt(N.x, N.y - 0.9 * S), 'N', { anchor: 'middle', accent: 'indigo', weight: 'semibold', delay: 0.2 }),
          path('s8-piece', neck.pieceBefore, 'dart', {
            transient: true,
            accent: 'indigo',
            delay: 1.0,
            duration: 1.4,
            fill: 'rgba(79, 70, 229, 0.14)',
          }),
        ],
      },
      {
        id: 'step-9-back-neck',
        stepNumber: 9,
        title: '把肩褶關起來，領圍打開',
        formula: `轉動角度 = 後肩褶角度 ${fmt(bd.angle)}°，圓心 = E`,
        action: `壓住 E，把這一小片轉 ${fmt(bd.angle)}°，讓後 SNP 旁邊的第一條褶線和第二條褶線合在一起，肩褶關起來。N 點轉到 N′，領圍上張開一個缺口，寬約 ${fmt(neck.width)} cm。這時候後肩線是一條直線，長度 ${fmt(backShoulderAfter)} cm，和前肩線一樣長。`,
        why: '後肩線原本比前肩線長一個褶寬，褶子關起來之後兩邊一樣長，肩線才能對縫。褶量並沒有消失，只是跑到領圍去了。',
        proTip: `領圍上的褶子縫起來之後，後領圍會短一點，約少 ${fmt(neck.width)} cm。做領子或貼邊時，要用修改後的領圍長度。`,
        shapes: [
          path('s9-piece', neck.pieceAfter, 'dart', {
            transient: true,
            accent: 'indigo',
            duration: 1.8,
            fill: 'rgba(79, 70, 229, 0.14)',
            motion: { kind: 'rotate', cx: E.x, cy: E.y, fromDeg: -neck.angle },
          }),
          path('s9-dart', neck.dartPath, 'dart', {
            transient: true,
            accent: 'amber',
            delay: 2.0,
            duration: 1.0,
            fill: 'rgba(217, 119, 6, 0.2)',
          }),
          text('s9-np', pt(neck.Pr.x - 1.0 * S, neck.Pr.y - 0.9 * S), "N′", {
            anchor: 'end',
            accent: 'indigo',
            weight: 'semibold',
            delay: 2.2,
          }),
        ],
      },
      {
        id: 'step-10-yoke-line',
        stepNumber: 10,
        title: '另一種：轉到育克剪接線',
        formula: '育克線 = 通過 E 的水平線，從後中心到袖襱',
        action: `育克是襯衫背部上方橫向接縫的那一塊布。通過 E 點畫一條水平線，從後中心到後袖襱，交在袖襱的 Y 點。這條線就是育克的剪接線。先沿著 E 到 Y 這一段剪開，塗色的這一片包含肩線 SP 一側、袖襱上半段到 Y。`,
        why: '育克本來就要剪開，所以褶子不用另外車：褶量會直接變成剪接線上的形狀，背部不用留一條突兀的褶線。這是襯衫、外套背部最常見的做法。',
        proTip: '育克線通常取在肩胛骨高度，剛好穿過 E 的位置，所以可以直接用 E 當圓心。線太低的話，肩褶的量就沒辦法完全收進去。',
        shapes: [
          path('s10-line', L(CBy, E, Y), 'construction', { accent: 'indigo', dashArray: DASH, duration: 1.2 }),
          text('s10-y', pt(Y.x + 0.7 * S, Y.y + 0.5 * S), 'Y', { anchor: 'start', accent: 'indigo', weight: 'semibold', delay: 0.8 }),
          path('s10-piece', yoke.pieceBefore, 'dart', {
            transient: true,
            accent: 'indigo',
            delay: 1.2,
            duration: 1.4,
            fill: 'rgba(79, 70, 229, 0.14)',
          }),
        ],
      },
      {
        id: 'step-11-yoke',
        stepNumber: 11,
        title: '關上肩褶，育克線張開',
        formula: `轉動角度 = ${fmt(bd.angle)}°，圓心 = E；E–Y′ 長 = E–Y 長`,
        action: `壓住 E，把塗色這一片往領口方向轉 ${fmt(bd.angle)}°，肩褶關起來。袖襱那一端的 Y 點轉到 Y′，育克線與後身片之間張開一個缺口，寬約 ${fmt(yoke.width)} cm。育克的下緣 E 到 Y′ 和後身片的上緣 E 到 Y 一樣長，可以縫在一起。`,
        why: '兩條縫在一起的線，長度一樣就縫得起來。只是育克的下緣因為轉過了，會有一點點彎。縫合時把後身片多出來的這一小段量，用細褶或縮縫縫進去，背部就有一點立體感。',
        proTip: `縫合時，後身片的缺口量（約 ${fmt(yoke.width)} cm）可以做成兩三個小細褶，或平均縮縫在育克線上。量很小，不明顯。`,
        shapes: [
          path('s11-piece', yoke.pieceAfter, 'dart', {
            transient: true,
            accent: 'indigo',
            duration: 1.8,
            fill: 'rgba(79, 70, 229, 0.14)',
            motion: { kind: 'rotate', cx: E.x, cy: E.y, fromDeg: -yoke.angle },
          }),
          path('s11-gap', L(E, Y, yoke.Pr), 'dart', {
            transient: true,
            accent: 'amber',
            delay: 2.0,
            duration: 1.0,
            fill: 'rgba(217, 119, 6, 0.2)',
          }),
          text('s11-yp', pt(yoke.Pr.x + 0.8 * S, yoke.Pr.y - 0.9 * S), "Y′", {
            anchor: 'start',
            accent: 'indigo',
            weight: 'semibold',
            delay: 2.2,
          }),
        ],
      },
      {
        id: 'step-12-finish',
        stepNumber: 12,
        title: '完成：後育克與後身片',
        formula: '檢查：肩線 = 前肩線；E–Y′ = E–Y；袖襱長度不變',
        action: `描出完成的後片：上面是後育克，下面是後身片。育克的肩線是一條直線，長 ${fmt(backShoulderAfter)} cm，和前肩線一樣長。育克下緣和後身片上緣長度相同，要縫在一起。前片肩褶那一邊也已經完成，一起對照看看。`,
        why: '把褶子移到剪接線上，衣服少了一道褶，多了一條好看的設計線，貼合背部的功能完全保留。檢查三個長度：肩線、育克縫線、袖襱，都對了版型才算完成。',
        proTip: '肩褶關起來之後，肩線在褶口的位置會有一個很小的轉折，用直線順到 SP 修順就好，長度幾乎不變。想保留肩褶的話，就維持原型的肩褶。肩褶、領圍褶、育克沒有哪個比較對，依款式選擇。',
        shapes: [
          path('s12-yoke', yokeOutline, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.0 }),
          path('s12-lower', lowerOutline, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 1.8, duration: 2.0 }),
          text('s12-label-yoke', pt(3.8, 5.6), '後育克', {
            anchor: 'middle',
            size: 'lg',
            accent: 'slate',
            weight: 'semibold',
            delay: 3.4,
          }),
          text('s12-label-lower', pt(sideX * 0.45, (yBL + WL) / 2 + 3), '後身片', {
            anchor: 'middle',
            size: 'lg',
            accent: 'slate',
            weight: 'semibold',
            delay: 3.6,
          }),
        ],
      },
    ],
  };
  // 示意用的線只在自己的步驟顯示；只有完成的外框留著
  draft.steps.forEach((st) =>
    st.shapes.forEach((sh) => {
      if (sh.kind === 'path' && !/^s(6|12)-(outline|yoke|lower)$/.test(sh.id)) sh.transient = true;
    }),
  );
  return draft;
}

const lesson: LessonModule = {
  id: '3-3',
  paramKeys: ['B', 'BL', 'W'],
  build,
};

export default lesson;
