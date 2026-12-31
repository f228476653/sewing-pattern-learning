import type { LessonModule, PatternDraft, PatternShape } from '../types/pattern';
import {
  DASH,
  L,
  computeBodiceGeometry,
  dim,
  dist,
  fmt,
  lerp,
  path,
  point,
  pt,
  rotateAround,
  sloperUnderlay,
  text,
  type Pt,
} from './kit';
import {
  AMBER_FILL,
  INDIGO_FILL,
  bboxCenter,
  crossX,
  frontModel,
  joinPolys,
  notchAt,
  pathOf,
  polyLen,
  revPoly,
  rotPoly,
  shiftPoly,
} from './_unit4b';

/**
 * 4-10 剪接線條變化：剪接線經過 BP，把胸褶藏進縫線裡
 */
function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const g = computeBodiceGeometry(params);
  const { BP, G, sideX, sidePoint, bodyWidth: TW, bustLineY: yBL } = g;
  const WL = params.BL;
  const fm = frontModel(g);
  const th = fm.closeDeg;
  const rot = (p: Pt): Pt => rotateAround(p, BP, th);

  // 斜向剪接線：脇邊上腋下往下 6 cm 的 Q，經過 BP，延伸到前中心線的 R
  const DROP = 6;
  const Q = pt(sideX, yBL + DROP);
  const R = pt(TW, Q.y + ((BP.y - Q.y) * (TW - Q.x)) / (BP.x - Q.x));
  const rise = BP.y - R.y; // R 比胸圍線高多少

  // 要轉動的那一片：下褶線 → 袖襱下段 → 腋下點 → Q → BP
  const lobeBefore = joinPolys([BP, G], fm.armLower, [sidePoint, Q]);
  const lobeAfter = rotPoly(lobeBefore, BP, th);
  const Qr = rot(Q);
  const sideRot = rot(sidePoint);
  const armLowerRot = rotPoly(fm.armLower, BP, th);

  // 兩片的外框
  const upper = joinPolys(
    fm.neck,
    [g.FNP, R, BP, Qr, sideRot],
    revPoly(armLowerRot),
    revPoly(fm.armUpper),
    revPoly(fm.shoulder),
  );
  const lower = [Q, BP, R, pt(TW, WL), pt(sideX, WL)];
  const SEP = 5; // 最後一步把兩片分開
  const lowerSep = shiftPoly(lower, 0, SEP);

  // 剪接線的長度
  const seamUp = [R, BP, Qr];
  const seamLow = [R, BP, Q];
  const lenUp = polyLen(seamUp);
  const lenLow = polyLen(seamLow);
  const lenRB = dist(R, BP);
  const lenBQ = dist(BP, Q);
  const notchS = [lenRB / 2, lenRB, lenRB + lenBQ / 2];
  const upperCtr = bboxCenter(upper);
  const lowerCtr = bboxCenter(lower);
  const notchShapes = (prefix: string, seam: Pt[], inward: Pt, dy: number, delay: number): PatternShape[] =>
    notchS.map((s, i) => {
      const [a, b] = notchAt(seam, s, inward, 1.0);
      return path(`${prefix}${i}`, L(pt(a.x, a.y + dy), pt(b.x, b.y + dy)), 'structure', {
        accent: 'amber',
        strokeWidth: 1.6,
        delay: delay + i * 0.25,
        duration: 0.3,
      });
    });

  const minX = sideX - 8;
  const minY = g.frontTopY - 4;
  const k = (TW - minX + 9) / 63;

  // 三種剪接線（只示意位置）
  const shoulderHit = crossX(fm.shoulder, BP.x);
  const topV = shoulderHit ? shoulderHit.pt : pt(BP.x, g.frontSNP.y);

  return {
    viewBox: { minX, minY, width: TW - minX + 9, height: WL + SEP - minY + 5 },
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '胸褶角度（要藏起來的量）', formula: 'B/4 − 2.5', value: `${fmt(th)}°` },
      { label: '剪接線起點 Q', formula: '腋下往下（設計值）', value: `${DROP} cm` },
      { label: '剪接線終點 R', formula: '前中心線上，比胸圍線高', value: `${fmt(rise)} cm` },
      { label: '剪接線長（前上片）', formula: 'R → BP → Q′', value: `${fmt(lenUp)} cm` },
      { label: '剪接線長（前下片）', formula: 'R → BP → Q', value: `${fmt(lenLow)} cm` },
    ],
    base: sloperUnderlay(g, { part: 'front' }),
    steps: [
      {
        id: 'step-1-what',
        stepNumber: 1,
        title: '剪接線是什麼',
        formula: '剪接線 = 把衣身分成兩片、再縫回去的線',
        action: `剪接線就是把一片衣身用線分開，變成兩片，再縫在一起。分開有兩個目的：做出款式上的線條，還有把褶子藏進這條縫裡。原型前片的胸褶是 ${fmt(th)}°，這一課就要把它藏進剪接線。`,
        why: '縫線本身可以當作褶子用：縫線轉彎的地方，兩片布會被塑成立體。所以只要設計得好，衣服表面看不到褶子，卻同樣能包住胸部。這是高級成衣常見的做法。',
        proTip: '看到衣服上有一條線經過胸前，多半就是這個道理：那條線同時是款式線，也是看不見的褶子。',
        shapes: [
          path('s1-dart', L(G, BP, g.bustDartUpper), 'dart', { accent: 'amber', duration: 1.0, fill: AMBER_FILL }),
          text('s1-angle', pt(BP.x - 8.4, BP.y - 7.6), `${fmt(th)}°`, {
            anchor: 'middle',
            accent: 'amber',
            weight: 'semibold',
            delay: 1.0,
          }),
        ],
      },
      {
        id: 'step-2-kinds',
        stepNumber: 2,
        title: '三種剪接線，都要經過 BP',
        formula: '剪接線經過褶尖（BP）→ 褶子可以完全被吸收',
        action: '圖上三條線都經過 BP：橫向的、縱向的、斜向的。胸褶的尖端就在 BP，所以只要剪接線穿過 BP，褶子就能整個藏進縫線。這一課用斜向的示範，另外兩種做法完全一樣。',
        why: '褶子是從袖襱一路收到 BP 為止。如果剪接線不經過 BP，褶尖就留在其中一片裡面，表面還是看得到一小段褶子。線穿過 BP，褶子就沒有地方可以躲了，會完全化在縫線裡。',
        proTip: '剪接線離 BP 越遠，能吸收的褶量越少。如果一定要避開 BP（例如款式需要），剩下的褶量要另外用小褶或抽褶處理。',
        shapes: [
          path('s2-h', L(pt(sideX, BP.y), pt(TW, BP.y)), 'construction', { accent: 'indigo', dashArray: DASH, duration: 0.9 }),
          path('s2-v', L(topV, pt(BP.x, WL)), 'construction', { accent: 'indigo', dashArray: DASH, delay: 0.8, duration: 0.9 }),
          path('s2-d', L(Q, R), 'construction', { accent: 'amber', dashArray: DASH, delay: 1.6, duration: 0.9 }),
          text('s2-th', pt(sideX + 3, BP.y - 1), '橫向', { anchor: 'middle', accent: 'indigo', weight: 'semibold', delay: 1.0 }),
          text('s2-tv', pt(BP.x + 2.2, WL - 3), '縱向', { anchor: 'middle', accent: 'indigo', weight: 'semibold', delay: 1.8 }),
          text('s2-td', pt(sideX + 4.5, Q.y + 3.2), '斜向（示範）', { anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 2.4 }),
        ],
      },
      {
        id: 'step-3-line',
        stepNumber: 3,
        title: '畫斜向剪接線',
        formula: `Q：脇邊上腋下往下 ${DROP} cm；連 Q 與 BP 並延長到前中心線`,
        action: `在脇邊線上，從腋下點往下 ${DROP} cm 做記號 Q。把 Q 和 BP 連成直線，再往前中心線延長，交在前中心線上的 R 點。R 大約比胸圍線高 ${fmt(rise)} cm。`,
        why: `Q 到 BP 到 R 是一條直線，通過 BP，所以褶子可以被吸收。${DROP} cm 是常用的參考值：太靠近腋下，轉動的那一片會太小；太低則斜度太平，款式看起來像橫線。`,
        proTip: 'Q 的高度可以依設計調整，斜度越大，款式感越強。畫好以後，用尺沿著線檢查是不是剛好穿過 BP。',
        shapes: [
          path('s3-line', L(Q, BP, R), 'construction', { accent: 'indigo', dashArray: DASH, duration: 1.2 }),
          point('s3-q', Q, 'Q', { labelOffset: { dx: -0.7, dy: 0.5 }, anchor: 'end', delay: 0.3 }),
          point('s3-r', R, 'R', { labelOffset: { dx: 0.7, dy: 0.2 }, anchor: 'start', delay: 1.0 }),
          dim('s3-dim', pt(sideX - 1.6, yBL), pt(sideX - 1.6, Q.y), `${DROP}`, {
            orientation: 'vertical',
            offset: { dx: -1.0 * k, dy: 0 },
            accent: 'amber',
            delay: 0.5,
          }),
        ],
      },
      {
        id: 'step-4-piece',
        stepNumber: 4,
        title: '找出要轉動的那一片',
        formula: '轉動範圍：下褶線 ～ 剪接線 Q–BP 之間',
        action: '剪接線把前片分成上下兩片。看塗色的這一片：它夾在胸褶下褶線和 Q–BP 這條線之間，包含袖襱下段和脇邊的一小段。等一下只轉它，用 BP 當圓心。',
        why: '要關掉褶子，必須讓下褶線轉到上褶線。這一片就是褶子的下面那塊布。轉它，褶子就合起來，缺口會出現在剪接線上。',
        proTip: '動手做時，把這一片沿著下褶線和剪接線剪下來，用錐子壓住 BP 轉動，缺口就會一目了然。',
        shapes: [
          path('s4-piece', pathOf(lobeBefore, true), 'dart', {
            transient: true,
            accent: 'indigo',
            duration: 1.6,
            fill: INDIGO_FILL,
          }),
          text('s4-pivot', pt(BP.x + 0.8, BP.y + 1.9), '圓心 BP', {
            anchor: 'start',
            accent: 'amber',
            weight: 'semibold',
            delay: 1.2,
          }),
        ],
      },
      {
        id: 'step-5-rotate',
        stepNumber: 5,
        title: '轉動，關起胸褶',
        formula: `轉動角度 = 胸褶角度 ${fmt(th)}°`,
        action: `以 BP 為圓心，把這一片順時針轉 ${fmt(th)}°，G 點碰到上褶線端點，袖襱上的褶子就合起來了。同時 Q 點被帶上去，變成 Q′，剪接線上多出一個 ${fmt(th)}° 的缺口。`,
        why: '關掉的角度會原封不動地跑到剪接線上。這個缺口不用填起來，它就是我們留給胸部的立體量：縫合時，這一側的布會被塑成包住胸部的形狀。',
        proTip: '袖襱轉完後要是一條連續的弧線。如果接縫處有明顯的轉折，表示圓心壓偏了。',
        shapes: [
          path('s5-piece', pathOf(lobeAfter, true), 'dart', {
            transient: true,
            accent: 'indigo',
            duration: 2.4,
            fill: INDIGO_FILL,
            motion: { kind: 'rotate', cx: BP.x, cy: BP.y, fromDeg: -th },
          }),
          path('s5-gap', L(BP, Q, Qr, BP), 'dart', {
            transient: true,
            accent: 'amber',
            delay: 2.6,
            duration: 0.9,
            fill: AMBER_FILL,
          }),
          point('s5-qr', Qr, "Q′", { labelOffset: { dx: -0.7, dy: -0.5 }, anchor: 'end', delay: 3.0 }),
        ],
      },
      {
        id: 'step-6-pieces',
        stepNumber: 6,
        title: '描出上下兩片的剪接線',
        formula: '前上片：R → BP → Q′；前下片：R → BP → Q',
        action: `前上片的剪接線是 R、BP、Q′ 三點連成的折線，在 BP 轉一個 ${fmt(th)}° 的彎。前下片的剪接線是 R、BP、Q，仍然是一條直線。兩條線就是要縫在一起的邊。`,
        why: '上片的邊有一個彎，下片的邊是直的。縫合時，彎的那一邊要被拉直去配直的那一邊，多出來的角度就變成包住胸部的立體量。所以褶子沒有消失，是藏進縫線裡。',
        proTip: '實際畫紙型時，BP 的轉角要修成圓順的弧線，不要留尖角，否則車好後 BP 附近會出現一個小小的突起。',
        shapes: [
          path('s6-up', pathOf(seamUp), 'structure', { accent: 'indigo', duration: 1.4 }),
          path('s6-low', pathOf(seamLow), 'structure', { accent: 'amber', delay: 1.3, duration: 1.2 }),
          text('s6-lu', pt(R.x - 8, R.y - 3.8), '前上片的邊（有彎）', { anchor: 'middle', accent: 'indigo', weight: 'semibold', delay: 1.8 }),
          text('s6-ll', pt(R.x - 6.5, R.y + 7), '前下片的邊（直線）', { anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 2.2 }),
        ],
      },
      {
        id: 'step-7-length',
        stepNumber: 7,
        title: '檢查兩條剪接線一樣長',
        formula: '前上片剪接線 = 前下片剪接線',
        action: `量一量：前上片的 R–BP–Q′ 是 ${fmt(lenUp)} cm，前下片的 R–BP–Q 是 ${fmt(lenLow)} cm，兩條一樣長。因為我們只是把同一段線轉了個角度，長度不會變。`,
        why: '縫合的兩條邊一定要一樣長，否則會有一邊多出來，車好後起皺或扭曲。這裡用旋轉法做出來的兩條邊，天生就一樣長，這就是為什麼要用旋轉，而不是自己重新畫一條線。',
        proTip: '如果你是自己重畫的剪接線，量出來差超過 0.3 cm 就要修。差一點點時，可以把長的那邊在縫合時稍微吃進去。',
        shapes: [
          dim('s7-d1', R, BP, `${fmt(lenRB)}`, { orientation: 'aligned', offset: { dx: 0.4 * k, dy: -1.6 * k }, accent: 'amber' }),
          dim('s7-d2', BP, Qr, `${fmt(lenBQ)}`, { orientation: 'aligned', offset: { dx: 0, dy: -1.8 * k }, accent: 'amber', delay: 0.5 }),
          dim('s7-d3', BP, Q, `${fmt(lenBQ)}`, { orientation: 'aligned', offset: { dx: 0, dy: 1.8 * k }, accent: 'amber', delay: 1.0 }),
          text('s7-eq', pt(sideX + 5, Q.y + 5.5), `上片 ${fmt(lenUp)} ＝ 下片 ${fmt(lenLow)}`, {
            anchor: 'middle',
            accent: 'amber',
            weight: 'semibold',
            delay: 1.6,
          }),
        ],
      },
      {
        id: 'step-8-notch',
        stepNumber: 8,
        title: '加上對合記號',
        formula: '記號位置：兩片從同一端量起，距離相同',
        action: `在兩片的剪接線上，從前中心線端 R 開始量，在同樣的距離做 3 個記號：離 R ${fmt(notchS[0])} cm、BP（${fmt(notchS[1])} cm）、離 R ${fmt(notchS[2])} cm。上下兩片的記號位置完全一樣。`,
        why: '縫合時，記號對記號，布就不會跑掉。這條縫有一個彎，沒有記號很容易縫歪或把一邊拉長。BP 一定要有記號，因為那是轉彎的地方，也是立體量最集中的地方。',
        proTip: '記號用 0.3 cm 的小剪口，或用粉筆做。剪口不要超過縫份的一半，否則縫份會裂開。',
        shapes: [...notchShapes('s8-nu', seamUp, upperCtr, 0, 0), ...notchShapes('s8-nl', seamLow, lowerCtr, 0, 0.8)],
      },
      {
        id: 'step-9-finish',
        stepNumber: 9,
        title: '完成：前上片、前下片',
        formula: '胸褶完全藏進剪接線；腰褶這一課先不處理',
        action: '把兩片分開描出外框。前上片沒有胸褶了，袖襱是一條連續的弧線；前下片是一個簡單的梯形。縫起來以後，這條斜線就是款式線，褶子則在裡面。',
        why: '這就是剪接線吸收褶子的完整做法：選一條經過 BP 的線，剪開，轉動，記下對合記號。其他方向的剪接線只是換了線的位置，步驟一模一樣。',
        proTip: '腰褶這一課沒有畫出來，是為了專心看胸褶。腰部的收腰量要怎麼和剪接線配合，會在後面的派內爾線和公主線再學。',
        shapes: [
          path('s9-up', pathOf(upper, true), 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.4 }),
          path('s9-low', pathOf(lowerSep, true), 'structure', {
            accent: 'indigo',
            strokeWidth: 1.4,
            delay: 0.6,
            duration: 2.0,
            motion: { kind: 'translate', fromDx: 0, fromDy: -SEP },
          }),
          ...notchShapes('s9-nu', seamUp, upperCtr, 0, 2.4),
          ...notchShapes('s9-nl', seamLow, lowerCtr, SEP, 2.4),
          text('s9-lu', pt(BP.x + 4.5, g.frontTopY + 13), '前上片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 3.0 }),
          text('s9-ll', pt(lerp(Q, R, 0.5).x, WL - 3 + SEP), '前下片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 3.2 }),
        ],
      },
    ],
  };
}

const lesson: LessonModule = { id: '4-10', paramKeys: ['B', 'BL'], build };
export default lesson;
