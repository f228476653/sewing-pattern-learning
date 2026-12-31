import type { LessonModule, PatternDraft } from '../types/pattern';
import { DASH, L, dim, fmt, path, point, polygon, pt, rotateAround, text, type Pt } from './kit';
import {
  boundsOf,
  capPolyline,
  computeSleeveGeometry,
  grainLine,
  notchTick,
  pointAtArc,
  polyLength,
  sleeveUnderlay,
  smoothCurve,
  tfMotion,
  IDENTITY,
  type Tf,
} from './_unit5a';

/** 5-5 蓋袖：只取袖山上面一小片，沒有袖下線；袖口微調讓它不外翻 */
function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const s = computeSleeveGeometry(params);
  const capH = s.capHeight;
  const cap = capPolyline(s);
  const capLen = polyLength(cap);
  const flat = s.frontNotchLength;
  const Eb = pointAtArc(cap, flat).p; // 後袖口端（袖山曲線上）
  const Ef = pointAtArc(cap, capLen - flat).p; // 前袖口端
  const Lc = capH * 0.8; // 袖中心長（設計值）
  const hemPts: Pt[] = [Eb, pt(0, Lc), Ef];
  const hem = smoothCurve(hemPts);
  const TUCK = 1; // 袖口每邊往中心收 1 cm（參考值）
  const alpha = (Math.atan(TUCK / Lc) * 180) / Math.PI;

  // 兩半（以袖中心線分開）
  const capBack = cap.filter((p, i) => polyLength(cap.slice(0, i + 1)) >= flat && p.x <= 0);
  const capFront = cap.filter((p, i) => polyLength(cap.slice(0, i + 1)) <= capLen - flat && p.x >= 0);
  const hemBack = hem.pts.filter((p) => p.x <= 0);
  const hemFront = hem.pts.filter((p) => p.x >= 0);
  const backHalf = [...capBack, pt(0, Lc), ...[...hemBack].reverse().slice(1)];
  const frontHalf = [...capFront, ...[...hemFront].reverse()];
  const tfBack: Tf = { angle: -alpha, from: IDENTITY.from, to: IDENTITY.to };
  const tfFront: Tf = { angle: alpha, from: IDENTITY.from, to: IDENTITY.to };
  const rot = (p: Pt, a: number) => rotateAround(p, pt(0, 0), a);

  // 新的袖口端、新弧線
  const Eb2 = rot(Eb, -alpha);
  const Ef2 = rot(Ef, alpha);
  const thin = (arr: Pt[], n: number) => arr.filter((_, i) => i % n === 0 || i === arr.length - 1);
  const backTop = thin(capBack.map((p) => rot(p, -alpha)), 9).filter((p) => Math.hypot(p.x, p.y) > 3);
  const frontTop = thin(capFront.map((p) => rot(p, alpha)), 9).filter((p) => Math.hypot(p.x, p.y) > 3);
  const backPart = backTop.filter((p) => p.x <= -0.01 || p.y > 0.5);
  const frontPart = frontTop.filter((p) => p.x >= 0.01 || p.y > 0.5);
  const topCurve = smoothCurve([Eb2, ...backPart.slice(1), pt(0, 0), ...frontPart.slice(0, -1), Ef2]);
  const newHem = smoothCurve([Eb2, pt(0, Lc * Math.cos((alpha * Math.PI) / 180)), Ef2]);
  const hemWidthOld = Math.abs(Ef.x - Eb.x);
  const hemWidthNew = Math.abs(Ef2.x - Eb2.x);
  const newHemRev = smoothCurve([Ef2, pt(0, Lc * Math.cos((alpha * Math.PI) / 180)), Eb2]);
  const outlineD = `${topCurve.d} ${newHemRev.d.replace(/^M [\d.-]+ [\d.-]+ /, '')} Z`;

  const vb = boundsOf([...cap, ...hem.pts, ...backHalf.map((p) => rot(p, -alpha)), ...frontHalf.map((p) => rot(p, alpha)), pt(0, -3.5), pt(0, Lc + 5), pt(-s.backHalfWidth - 3, 0), pt(s.frontHalfWidth + 3, 0)], 5);
  const k = Math.max(1, vb.width / 63);
  const capNew = topCurve.length;
  const capOldPart = capLen - 2 * flat;
  const capTopY = 0;

  return {
    viewBox: vb,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '袖中心長', formula: '袖山高 × 0.8（設計值）', value: `${fmt(Lc)} cm` },
      { label: '袖口兩端', formula: '袖山曲線上離腋下點', value: `${fmt(flat)} cm` },
      { label: '袖口收進', formula: '每邊，參考值', value: `${fmt(TUCK)} cm` },
      { label: '袖口寬', formula: '收進前 → 收進後', value: `${fmt(hemWidthOld)} → ${fmt(hemWidthNew)} cm` },
      { label: '袖山弧線（兩端之間）', formula: '收進後', value: `${fmt(capNew)} cm` },
    ],
    base: sleeveUnderlay(s, capH + 2),
    steps: [
      {
        id: 'step-1-idea',
        stepNumber: 1,
        title: '蓋袖是什麼',
        formula: '蓋袖 = 袖原型最上面的一小片，沒有袖下線',
        action: '淡淡的線是袖原型。蓋袖只取最上面的一小片，剛好蓋住肩膀的圓頭，袖子下面是開著的，沒有袖下縫。它的袖山弧線和袖原型完全一樣，所以可以直接縫在原本的袖襱上。',
        why: '蓋袖不包住整條手臂，只遮住肩頭，所以很輕巧，手臂活動不會被限制。袖山弧線不改，袖子和袖襱的對應關係就不用重新算。',
        proTip: '蓋袖適合夏天的洋裝和上衣。因為沒有袖下線，穿起來腋下完全開放，要選擇不會露出內衣肩帶的內衣。',
        shapes: [
          path('s1-cap', `${L(...cap)}`, 'structure', { accent: 'amber', strokeWidth: 1.5, transient: true, duration: 1.6 }),
          text('s1-t', pt(s.frontHalfWidth + 0.5, 2), '袖山弧線不變', { accent: 'amber', anchor: 'end', delay: 1.0 }),
        ],
      },
      {
        id: 'step-2-ends',
        stepNumber: 2,
        title: '找出袖口的兩個端點',
        formula: `從腋下點沿袖山弧線量 ${fmt(flat)} cm`,
        action: `從前、後腋下點，沿著袖山弧線各往上量 ${fmt(flat)} cm（和身片前袖襱下段一樣長），做記號。這兩點就是蓋袖袖口的兩個端點。腋下到這兩點之間的袖山不要了。`,
        why: '袖襱最下面那一段（腋下）彎度最大，也最接近手臂內側。蓋袖不包到那裡，所以從合印的位置開始取，剛好是袖襱上開始貼著肩膀的地方。',
        proTip: `${fmt(flat)} cm 就是前合印的位置。端點取在合印上，之後縫的時候，合印可以直接用來對位。`,
        shapes: [
          point('s2-eb', Eb, '', { accent: 'amber' }),
          text('s2-tb', pt(Eb.x - 0.6 * k, Eb.y + 1.7 * k), '後端點', { accent: 'amber', anchor: 'end' }),
          point('s2-ef', Ef, '', { accent: 'amber', delay: 0.6 }),
          text('s2-tf', pt(Ef.x + 0.6 * k, Ef.y + 1.7 * k), '前端點', { accent: 'amber', anchor: 'start', delay: 0.6 }),
        ],
      },
      {
        id: 'step-3-length',
        stepNumber: 3,
        title: '決定袖中心長',
        formula: `袖中心長 = 袖山高 × 0.8 = ${fmt(Lc)} cm`,
        action: `袖山高是 ${fmt(capH)} cm。從袖山點沿袖中心線往下量 ${fmt(capH)} × 0.8 = ${fmt(Lc)} cm，做記號。這是蓋袖在袖子正中間的長度。0.8 是常用的參考值，想遮多一點就加長。`,
        why: '袖中心線是手臂正上方的位置，蓋袖在這裡最長，才能蓋住肩頭最突出的地方。往前後兩側越來越短，是因為手臂側面不需要遮。',
        proTip: '蓋袖要不要長一點，看想遮掉多少手臂。想遮得多，就加長中心長，但不要超過袖幅線，否則會變成短袖。',
        shapes: [
          dim('s3-dim', pt(0, 0), pt(0, Lc), `${fmt(Lc)}`, { orientation: 'vertical', offset: { dx: -1.4 * k, dy: 0 }, accent: 'amber' }),
          point('s3-c', pt(0, Lc), '', { accent: 'amber', delay: 0.5 }),
        ],
      },
      {
        id: 'step-4-hem',
        stepNumber: 4,
        title: '畫袖口弧線',
        formula: '後端點 → 袖中心長記號 → 前端點',
        action: '把後端點、袖中心的記號、前端點，用一條圓順的曲線連起來。曲線的形狀要和袖山弧線差不多，往下微微鼓出去。完成之後，這片袖子像一彎新月。',
        why: '袖口弧線和袖山弧線大致平行，袖子的寬度才會平均，穿起來才像「蓋」在肩膀上。如果袖口畫成直線，戴在圓圓的手臂上會往上翹。',
        proTip: '用曲線板分段連接，不要一筆畫到底。畫完用手摸一遍，有凹凸就重新修順。',
        shapes: [path('s4-hem', hem.d, 'structure', { accent: 'indigo', strokeWidth: 1.3, duration: 1.6 })],
      },
      {
        id: 'step-5-shape',
        stepNumber: 5,
        title: '看看蓋袖的外形',
        formula: '外形 = 袖山弧線 + 袖口弧線',
        action: `上面是袖山弧線，下面是袖口弧線，兩端接在袖山曲線上。袖口兩端之間的袖山弧線長 ${fmt(capOldPart)} cm，袖口寬是 ${fmt(hemWidthOld)} cm。這時候的蓋袖，袖口比較寬。`,
        why: '先看一次還沒微調的形狀。袖口越寬，袖口越容易往外翻開，不貼手臂。下一步就是要處理這個問題。',
        proTip: '把這個形狀先描在薄紙上，疊在人台肩膀上比一比，你就能看出袖口有沒有浮起來。',
        shapes: [path('s5-shape', polygon(...backHalf.slice(0, backHalf.length), ...[]), 'dart', { transient: true, accent: 'indigo', fill: 'rgba(79, 70, 229, 0.10)', duration: 0.8 }),
          path('s5-shape2', polygon(...frontHalf), 'dart', { transient: true, accent: 'indigo', fill: 'rgba(79, 70, 229, 0.10)', duration: 0.8 }),
          dim('s5-w', Eb, Ef, `${fmt(hemWidthOld)}`, { orientation: 'horizontal', offset: { dx: 0, dy: 1.6 * k }, accent: 'amber', delay: 0.6 }),
        ],
      },
      {
        id: 'step-6-cut',
        stepNumber: 6,
        title: '微調：把袖口收窄，防止外翻',
        formula: `沿袖中心線剪開，兩半各往中心轉，袖口每邊收進約 ${fmt(TUCK)} cm`,
        action: `沿袖中心線，從袖口剪到袖山點，不要剪斷。以袖山點為圓心，把後半片往右、前半片往左各轉 ${fmt(alpha)}°，讓袖口兩端各往中心靠 ${fmt(TUCK)} cm。兩半片在袖口中間會重疊。`,
        why: '蓋袖的袖口沒有袖下線拉住，布會往外翻開，離開手臂。把袖口收窄一點，袖口就能貼住手臂，不再往外翹。',
        proTip: `每邊收進 ${fmt(TUCK)} cm 是常用的參考值，大約範圍 0.5～1.5 cm。布料越軟，越不容易翻，收的量可以少一點。`,
        shapes: [
          path('s6-cut', L(pt(0, 0), pt(0, Lc)), 'construction', { transient: true, accent: 'indigo', dashArray: DASH, duration: 0.6 }),
          path('s6-back', polygon(...backHalf.map((p) => rot(p, -alpha))), 'dart', { transient: true, accent: 'indigo', fill: 'rgba(79, 70, 229, 0.12)', delay: 0.6, duration: 1.6, motion: tfMotion(tfBack) }),
          path('s6-front', polygon(...frontHalf.map((p) => rot(p, alpha))), 'dart', { transient: true, accent: 'amber', fill: 'rgba(217, 119, 6, 0.12)', delay: 0.6, duration: 1.6, motion: tfMotion(tfFront) }),
          point('s6-pivot', pt(0, 0), '', { accent: 'amber' }),
          text('s6-t', pt(0, -1.8 * k), `轉 ${fmt(alpha)}°`, { accent: 'amber', anchor: 'middle', delay: 2.0 }),
        ],
      },
      {
        id: 'step-7-redraw',
        stepNumber: 7,
        title: '重新畫順袖山和袖口',
        formula: '袖山點上的折角和袖口重疊處，都要畫順',
        action: `轉完之後，袖山點的地方有一個小折角，袖口中間也重疊了。把袖山弧線在袖山點附近重新畫圓順，袖口弧線也重畫成一條平順的曲線。袖口寬從 ${fmt(hemWidthOld)} cm 變成 ${fmt(hemWidthNew)} cm。`,
        why: '紙型上有折角，裁出來的布就有折角，縫上去肩膀會有一個尖尖的凸起。修順之後，蓋袖才會自然貼著肩頭。',
        proTip: `袖山弧線轉完會稍微變短，現在兩端之間量得 ${fmt(capNew)} cm。有疑慮時，量一量袖襱上對應的長度，蓋袖只需要少量吃縫。`,
        shapes: [
          path('s7-cap', topCurve.d, 'structure', { accent: 'indigo', strokeWidth: 1.3, duration: 1.6 }),
          path('s7-hem', newHem.d, 'structure', { accent: 'indigo', strokeWidth: 1.3, delay: 1.4, duration: 1.4 }),
        ],
      },
      {
        id: 'step-8-marks',
        stepNumber: 8,
        title: '加合印、袖山點和布紋線',
        formula: '前合印 1 個，後合印 2 個',
        action: '袖口兩端的位置剪出合印：前面剪 1 個，後面剪 2 個。袖山點剪一個口。最後在袖中心線上畫布紋線。',
        why: '合印讓你縫的時候分得出前後，袖山點對準肩線。布紋線順著袖中心線，袖子垂下來才不會歪。',
        proTip: '蓋袖很小一片，布紋線畫短一點沒關係，只要平行於袖中心線，並標出箭頭方向。',
        shapes: [
          ...notchTick('s8-nb', topCurve.pts, 0.5, 1, 0.8, 2, 0),
          ...notchTick('s8-nf', topCurve.pts, topCurve.length - 0.5, 1, 0.8, 1, 0.4),
          path('s8-top', L(pt(0, 0), pt(0, 0.9)), 'structure', { accent: 'amber', strokeWidth: 1.2, delay: 0.8, duration: 0.3 }),
          text('s8-top-t', pt(0, capTopY - 1.2 * k), '袖山點', { accent: 'slate', anchor: 'middle', delay: 1.0 }),
          ...grainLine('s8-grain', 0, 2.2, Lc - 1.6, 0.7 * k, 1.2),
        ],
      },
      {
        id: 'step-9-finish',
        stepNumber: 9,
        title: '完成：蓋袖',
        formula: `袖中心長 ${fmt(Lc)} cm，袖口寬 ${fmt(hemWidthNew)} cm`,
        action: `用粗線描出完成的外框：袖山弧線在上，袖口弧線在下，中心長 ${fmt(Lc)} cm，袖口寬 ${fmt(hemWidthNew)} cm。標上「袖片」、前、後、合印和布紋線。袖口可以做三折縫或貼邊，記得另外加縫份。`,
        why: '蓋袖只有一小片，沒有袖下線，做起來很快。只要袖山弧線和袖襱對得上，就可以直接縫。',
        proTip: '蓋袖的袖口是弧線，三折縫比較難處理。用薄布時，可以先用 0.5 cm 的細捲邊，或貼上一條斜布條。',
        shapes: [
          path('s9-outline', outlineD, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.4 }),
          text('s9-label', pt(0, Lc + 3 * k), '袖片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 2.0 }),
          text('s9-back', pt(-hemWidthNew * 0.32, Lc * 0.62), '後', { anchor: 'middle', accent: 'slate', delay: 2.2 }),
          text('s9-front', pt(hemWidthNew * 0.32, Lc * 0.62), '前', { anchor: 'middle', accent: 'slate', delay: 2.2 }),
          ...notchTick('s9-nb', topCurve.pts, 0.5, 1, 0.8, 2, 2.0),
          ...notchTick('s9-nf', topCurve.pts, topCurve.length - 0.5, 1, 0.8, 1, 2.0),
        ],
      },
    ],
  };
}

const lesson: LessonModule = { id: '5-5', paramKeys: ['B', 'BL', 'W', 'SL'], build };
export default lesson;
