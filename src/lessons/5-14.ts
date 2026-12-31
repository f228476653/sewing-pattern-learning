import type { LessonModule, PatternDraft, PatternShape } from '../types/pattern';
import {
  DASH,
  L,
  arc,
  computeBodiceGeometry,
  dim,
  fmt,
  path,
  point,
  pt,
  sloperUnderlay,
  text,
  withDefaults,
  type Pt,
} from './kit';
import { grainLine, kimonoOutlineD, kimonoPair, notchMark, type KimonoPiece } from './_unit5b';

/**
 * 5-14 連身袖（和服袖）：袖子和身片連在一起裁。
 * 在原型的肩點 SP 以固定角度往下畫袖線，再畫袖口、袖下線和腋下圓角。
 * 後片放上面、前片放下面，兩片用同樣的方法畫。
 */
function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const g = computeBodiceGeometry(params);
  const P = withDefaults(params);
  const SL = P.SL;
  const WL = params.BL;

  // 設計值（常用參考值）
  const alpha = 25; // 袖線與水平線的夾角
  const cuff = 12; // 每一片的袖口寬（前後合計 24）
  const drop = 2; // 腋下點在胸圍線下方
  const corner = 4; // 腋下圓角：兩邊各取的長度

  const { back, front } = kimonoPair(g, SL, { alpha, cuff, drop, corner });
  const dyF = WL + 13;
  const tB = (p: Pt): Pt => p;
  const tF = (p: Pt): Pt => pt(p.x, p.y + dyF);
  const extra = front.topLen - back.topLen;
  const deg = (r: number) => (r * 180) / Math.PI;
  const shAngB = deg(Math.atan2(g.backSP.y - g.backSNP.y, g.backSP.x - g.backSNP.x));
  const shAngF = deg(Math.atan2(g.frontSP.y - g.frontSNP.y, g.frontSNP.x - g.frontSP.x));
  const totalB = Math.hypot(back.SP.x - back.SNP.x, back.SP.y - back.SNP.y) + back.topLen;
  const totalF = Math.hypot(front.SP.x - front.SNP.x, front.SP.y - front.SNP.y) + front.topLen;

  const minX = Math.min(front.C2.x, front.C1.x, 0) - 7;
  const maxX = Math.max(back.C1.x, back.C2.x, g.bodyWidth) + 8;
  const minY = Math.min(g.backSNP.y, g.frontSNP.y) - 6;
  const maxY = dyF + WL + 6;
  const k = (maxX - minX) / 63;

  const pieces: Array<{ kp: KimonoPiece; tf: (p: Pt) => Pt; id: string; name: string }> = [
    { kp: back, tf: tB, id: 'b', name: '後片' },
    { kp: front, tf: tF, id: 'f', name: '前片' },
  ];
  const sx = (kp: KimonoPiece) => (kp.side === 'back' ? 1 : -1);
  const each = (fn: (o: (typeof pieces)[number], i: number) => PatternShape[]): PatternShape[] =>
    pieces.flatMap((o, i) => fn(o, i));

  const lbl = (kp: KimonoPiece) => (kp.side === 'back' ? '後片' : '前片');
  const base: PatternShape[] = [
    ...sloperUnderlay(g, { part: 'back', prefix: 'bk', labels: false }),
    ...sloperUnderlay(g, { part: 'front', prefix: 'fr', labels: false, dy: dyF }),
  ];

  return {
    viewBox: { minX, minY, width: maxX - minX, height: maxY - minY },
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '袖線角度', formula: '與水平線的夾角（設計值）', value: `${fmt(alpha, 0)}°` },
      { label: '袖長', formula: '從 SP 沿袖線量 SL', value: `${fmt(SL)} cm` },
      { label: '袖口寬', formula: '每片（設計值）', value: `${fmt(cuff)} cm（前後合計 ${fmt(cuff * 2)}）` },
      { label: '腋下點', formula: '胸圍線下方（設計值）', value: `${fmt(drop)} cm` },
      { label: '腋下圓角', formula: '兩邊各取（設計值）', value: `${fmt(corner)} cm` },
      { label: '袖下線長', formula: '前後相等', value: `${fmt(back.underLen)} cm` },
    ],
    base,
    steps: [
      // === 1 ===
      {
        id: 'step-1-idea',
        stepNumber: 1,
        title: '連身袖和裝袖有什麼不同',
        formula: '袖子和身片連在一起裁，沒有袖襱線',
        action: `淡淡的線是原型的前後片。連身袖不單獨裁一片袖子，而是從肩點 SP 直接把袖子畫出去，和身片連成一片。這樣肩和袖之間沒有接縫。這一課的參考值：袖線和水平線的夾角 ${alpha}°、袖口每片 ${cuff} cm、腋下點在胸圍線下方 ${drop} cm。`,
        why: '連身袖的線條柔和，穿起來很輕鬆，是和服和寬鬆上衣常見的做法。但是手臂抬高時，腋下的布會被拉住，所以袖線的角度、腋下的位置都要事先設計好。',
        proTip: '角度越小（越接近水平），袖子越寬鬆，手越好抬，但手放下時腋下會有很多斜皺紋。角度越大，越合身，但手抬不高。',
        shapes: [
          ...each(({ kp, tf, id }) => [
            point(`s1-sp-${id}`, tf(kp.SP), 'SP', { accent: 'amber', labelOffset: { dx: 0, dy: -1.0 * k }, delay: 0.3 }),
          ]),
          text('s1-b', pt(10, -4.5 * k), '後片', { accent: 'slate', anchor: 'middle', weight: 'semibold', delay: 0.6 }),
          text('s1-f', pt(36, dyF - 6.8 * k), '前片', { accent: 'slate', anchor: 'middle', weight: 'semibold', delay: 0.9 }),
        ],
      },
      // === 2 ===
      {
        id: 'step-2-angle',
        stepNumber: 2,
        title: '從肩點 SP 定出袖線的角度',
        formula: `袖線與水平線夾 ${alpha}°，往下`,
        action: `從後片的 SP 畫一條水平線，再從水平線往下量 ${alpha}°，畫出袖線的方向。前片的 SP 也一樣：水平線往左，往下 ${alpha}°。`,
        why: `用「水平線往下幾度」來定袖的方向，最容易畫準。後肩線本來就斜 ${fmt(shAngB, 0)}°，前肩線斜 ${fmt(shAngF, 0)}°，袖線比肩線稍微斜一點，兩條線交會的地方再修圓。`,
        proTip: '常用的角度大約在 20°～30° 之間。比肩線更斜的話，手放下時肩頭比較不會堆布，但抬手會比較緊。',
        shapes: each(({ kp, tf, id }, i) => [
          path(`s2-h-${id}`, L(tf(kp.SP), tf(pt(kp.SP.x + sx(kp) * 12, kp.SP.y))), 'construction', { accent: 'indigo', dashArray: DASH, delay: i * 1.2, duration: 0.7 }),
          path(`s2-a-${id}`, L(tf(kp.SP), tf(pt(kp.SP.x + kp.d.x * 14, kp.SP.y + kp.d.y * 14))), 'construction', { accent: 'amber', dashArray: DASH, delay: i * 1.2 + 0.6, duration: 0.8 }),
          path(`s2-arc-${id}`, kp.side === 'back' ? arcAt(tf(kp.SP), 7, 0, alpha) : arcAt(tf(kp.SP), 7, 180 - alpha, 180), 'construction', { accent: 'amber', delay: i * 1.2 + 1.0, duration: 0.5 }),
          text(`s2-t-${id}`, tf(pt(kp.SP.x + sx(kp) * 10, kp.SP.y + 3.2 * k)), `${fmt(alpha, 0)}°`, { accent: 'amber', anchor: 'middle', weight: 'semibold', delay: i * 1.2 + 1.3 }),
        ]),
      },
      // === 3 ===
      {
        id: 'step-3-length',
        stepNumber: 3,
        title: '沿袖線量出袖長',
        formula: `袖長 ＝ SL ＝ ${fmt(SL)} cm（從 SP 量起）`,
        action: `後片從 SP 沿袖線量 ${fmt(SL)} cm，做記號 C1，這是袖口的上端。前片的 SP 離脇邊比較遠，所以前片要多量一點，量 ${fmt(front.topLen)} cm（多 ${fmt(extra)} cm），這樣前後袖下線才會一樣長。`,
        why: '前、後袖下要縫在一起，必須一樣長。前片的肩點比後片離脇邊遠，所以袖口要往外多放一點。這個差量是為了讓前後袖口對齊，不是改變袖長。',
        proTip: `袖長 SL 是肩點到手腕骨的長度。連身袖的袖線沒有吃勢，所以量多少就畫多少。這個差量要等袖下線畫好後再檢查（步驟 9）。`,
        shapes: each(({ kp, tf, id }, i) => [
          path(`s3-top-${id}`, L(tf(kp.SP), tf(kp.C1)), 'structure', { accent: 'indigo', duration: 1.4, delay: i * 1.2 }),
          point(`s3-c1-${id}`, tf(kp.C1), 'C1', { accent: 'amber', labelOffset: { dx: sx(kp) * 0.9 * k, dy: -0.8 * k }, anchor: kp.side === 'back' ? 'start' : 'end', delay: i * 1.2 + 1.2 }),
          dim(`s3-dim-${id}`, tf(kp.SP), tf(kp.C1), `${fmt(kp.topLen)}`, { orientation: 'aligned', offset: { dx: sx(kp) * 1.4 * k, dy: -2.6 * k }, accent: 'amber', delay: i * 1.2 + 1.3 }),
        ]),
      },
      // === 4 ===
      {
        id: 'step-4-shoulder',
        stepNumber: 4,
        title: '肩線和袖線的轉角修圓',
        formula: '肩線 → SP（修圓）→ 袖線',
        action: '肩線畫到離 SP 約 3 cm 的地方，開始轉彎，經過 SP，在袖線上離 SP 約 3 cm 的地方接上。用曲線尺把這個轉角畫圓順，不要有尖角。',
        why: '肩線和袖線的角度不一樣，直接接起來會有一個尖角。穿起來尖角那裡會凸出來。把角修圓，肩膀才有自然的曲線。',
        proTip: '修圓的長度大約 3 cm 就夠了。轉角如果很小（兩條線角度接近），可以修得更短一點。',
        shapes: each(({ kp, tf, id }, i) => {
          const inP = pt(kp.SP.x - kp.w.x * 3, kp.SP.y - kp.w.y * 3);
          const outP = pt(kp.SP.x + kp.d.x * 3, kp.SP.y + kp.d.y * 3);
          const q = `M ${tf(inP).x.toFixed(2)} ${tf(inP).y.toFixed(2)} Q ${tf(kp.SP).x.toFixed(2)} ${tf(kp.SP).y.toFixed(2)} ${tf(outP).x.toFixed(2)} ${tf(outP).y.toFixed(2)}`;
          return [
            path(`s4-shoulder-${id}`, L(tf(kp.SNP), tf(inP)), 'structure', { accent: 'indigo', duration: 0.8, delay: i * 1.5 }),
            path(`s4-round-${id}`, q, 'structure', { accent: 'amber', strokeWidth: 1.2, delay: i * 1.5 + 0.7, duration: 0.8 }),
            text(`s4-t-${id}`, tf(pt(kp.SP.x - sx(kp) * 1.5, kp.SP.y - 3.2 * k)), '修圓', { accent: 'amber', anchor: 'middle', delay: i * 1.5 + 1.3 }),
          ];
        }),
      },
      // === 5 ===
      {
        id: 'step-5-cuff',
        stepNumber: 5,
        title: '畫袖口線',
        formula: `袖口線 ⊥ 袖線，長 ${cuff} cm`,
        action: `從 C1 畫一條和袖線垂直的線，往下（往身體那一側）量 ${cuff} cm，做記號 C2，這就是袖口線。前、後兩片的袖口合起來是 ${cuff * 2} cm。`,
        why: '袖口線和袖線成直角，袖口才不會歪。前後各 12 cm，合起來 24 cm，是手掌能通過的大小。',
        proTip: `袖口寬是設計值。連身袖通常袖口比較寬（例如做七分袖或寬袖口），要加大時前後各加 1～2 cm。`,
        shapes: each(({ kp, tf, id }, i) => [
          path(`s5-cuff-${id}`, L(tf(kp.C1), tf(kp.C2)), 'structure', { accent: 'indigo', duration: 1.0, delay: i * 1.2 }),
          point(`s5-c2-${id}`, tf(kp.C2), 'C2', { accent: 'amber', labelOffset: { dx: sx(kp) * 0.9 * k, dy: 1.6 * k }, anchor: kp.side === 'back' ? 'start' : 'end', delay: i * 1.2 + 0.9 }),
          dim(`s5-dim-${id}`, tf(kp.C1), tf(kp.C2), `${cuff}`, { orientation: 'aligned', offset: { dx: sx(kp) * 2.2 * k, dy: 0.6 * k }, accent: 'amber', delay: i * 1.2 + 1.0 }),
        ]),
      },
      // === 6 ===
      {
        id: 'step-6-underarm',
        stepNumber: 6,
        title: '定出腋下點',
        formula: `腋下點 ＝ 脇邊線上，胸圍線往下 ${drop} cm`,
        action: `在脇邊線上，從胸圍線往下量 ${drop} cm，做記號 U。這是袖下線和脇邊線的交會點，也是整件衣服腋下最高的位置。`,
        why: '連身袖的腋下沒有袖襱，袖下線直接接到脇邊。腋下點往下降一點，手放下時腋下的布比較不緊，也讓腋下多一點活動空間。',
        proTip: `腋下點降得越多，手臂放下時越舒適，但手抬高時，整件衣服會被一起拉起來。${drop} cm 是常用的參考值。`,
        shapes: each(({ kp, tf, id }, i) => [
          point(`s6-u-${id}`, tf(kp.Pu), 'U', { accent: 'amber', labelOffset: { dx: sx(kp) * -0.9 * k, dy: 1.4 * k }, anchor: kp.side === 'back' ? 'end' : 'start', delay: i * 1.0 }),
          dim(`s6-dim-${id}`, tf(pt(g.sideX, g.bustLineY)), tf(kp.Pu), `${drop}`, { orientation: 'vertical', offset: { dx: sx(kp) * 1.2 * k, dy: 0 }, accent: 'amber', delay: i * 1.0 + 0.4 }),
        ]),
      },
      // === 7 ===
      {
        id: 'step-7-under',
        stepNumber: 7,
        title: '畫袖下線',
        formula: 'C2 → U（直線）',
        action: `用直線把袖口的 C2 連到腋下點 U，這就是袖下線。後片的袖下線長 ${fmt(back.underLen)} cm。前片也畫到 U，長 ${fmt(front.underLen)} cm。`,
        why: '袖下線是袖子下面的邊，要縫在一起。前後兩片這條線的長度必須一樣長，才能縫得順。',
        proTip: '如果前後長度差超過 0.3 cm，回頭檢查前片的袖長。差量是來自前後 SP 的位置不同，應該要很接近 0。',
        shapes: each(({ kp, tf, id }, i) => [
          path(`s7-under-${id}`, L(tf(kp.C2), tf(kp.Pu)), 'structure', { accent: 'indigo', duration: 1.4, delay: i * 1.3 }),
          dim(`s7-dim-${id}`, tf(kp.C2), tf(kp.Pu), `${fmt(kp.underLen)}`, { orientation: 'aligned', offset: { dx: sx(kp) * -0.6 * k, dy: 2.6 * k }, accent: 'amber', delay: i * 1.3 + 1.2 }),
        ]),
      },
      // === 8 ===
      {
        id: 'step-8-curve',
        stepNumber: 8,
        title: '腋下轉角畫成圓弧',
        formula: `U 前後各取 ${corner} cm，畫圓弧`,
        action: `從 U 沿袖下線往袖口方向量 ${corner} cm，再沿脇邊線往下量 ${corner} cm，把這兩點用圓順的曲線連起來，U 點當作曲線的導引。這個圓弧就是連身袖的腋下曲線。`,
        why: '袖下線和脇邊線之間的角度是尖的。如果不修圓，手臂一動，尖角那裡的布會被拉成一道線，穿起來會刺、會緊。圓弧讓布有緩衝，手臂抬起時張力均勻分散。',
        proTip: '圓角不能太小：兩邊各取不到 3 cm 的話，腋下很容易緊繃。取 4 cm 以上更舒服，但取太大，腋下會鬆垮下垂。',
        shapes: each(({ kp, tf, id }, i) => [
          path(
            `s8-curve-${id}`,
            `M ${tf(kp.cornerA).x.toFixed(2)} ${tf(kp.cornerA).y.toFixed(2)} Q ${tf(kp.Pu).x.toFixed(2)} ${tf(kp.Pu).y.toFixed(2)} ${tf(kp.cornerB).x.toFixed(2)} ${tf(kp.cornerB).y.toFixed(2)}`,
            'structure',
            { accent: 'amber', strokeWidth: 1.4, duration: 1.2, delay: i * 1.3 },
          ),
          point(`s8-a-${id}`, tf(kp.cornerA), '', { accent: 'amber', delay: i * 1.3 + 0.2 }),
          point(`s8-b-${id}`, tf(kp.cornerB), '', { accent: 'amber', delay: i * 1.3 + 0.3 }),
          text(`s8-t-${id}`, tf(pt(g.sideX + sx(kp) * 7, g.bustLineY + 8)), `圓弧 ${corner}`, { accent: 'amber', anchor: kp.side === 'back' ? 'start' : 'end', delay: i * 1.3 + 1.0 }),
        ]),
      },
      // === 9 ===
      {
        id: 'step-9-check',
        stepNumber: 9,
        title: '檢查前後袖下線一樣長',
        formula: '後袖下 ＝ 前袖下',
        action: `量一量：後片袖下線 ${fmt(back.underLen)} cm，前片袖下線 ${fmt(front.underLen)} cm，兩條一樣長。前片多量的 ${fmt(extra)} cm 袖長，就是為了讓這兩條線相等。同時也看一下後肩線、前肩線連到袖口的總長：後 ${fmt(totalB)} cm、前 ${fmt(totalF)} cm。`,
        why: `連身袖從領口沿著肩線一路縫到袖口，前、後的「肩線加袖線」總長要接近。這裡相差 ${fmt(Math.abs(totalF - totalB))} cm，是因為前片的肩點離脇邊比較遠。縫合時，把比較長的那一片均勻地縫縮，差的量就被吸收了。`,
        proTip: '如果前後袖線總長差很多（超過 3 cm），回頭檢查前片 SP 的位置有沒有畫對，或前片袖長多量的數字有沒有算錯。',
        shapes: each(({ kp, tf, id }, i) => [
          path(`s9-hi-${id}`, L(tf(kp.C2), tf(kp.Pu)), 'structure', { accent: 'amber', strokeWidth: 1.6, duration: 1.0, delay: i * 0.6 }),
          text(`s9-t-${id}`, tf(pt((kp.C2.x + kp.Pu.x) / 2, (kp.C2.y + kp.Pu.y) / 2 + 3.2 * k)), `${lbl(kp)}袖下 ${fmt(kp.underLen)}`, { accent: 'amber', anchor: 'middle', weight: 'semibold', delay: i * 0.6 + 0.8 }),
        ]),
      },
      // === 10 ===
      {
        id: 'step-10-finish',
        stepNumber: 10,
        title: '完成：連身袖的前片和後片',
        formula: '前片 1 片、後片 1 片（左右對稱）',
        action: `把前後兩片的外框描粗。外框是：領圍、肩線、袖線、袖口、袖下線、腋下圓弧、脇邊、下襬、中心線。原本的袖襱線不要了。標上「前片」「後片」、布紋線和腋下點 U 的合印。布紋線平行中心線。`,
        why: '連身袖的布紋跟著身片走，平行前後中心線。袖子是斜的，所以袖子部分有一點斜紋，會自然垂墜，但是不會像直紋那麼挺。',
        proTip: '連身袖的腋下沒有多餘的布，手抬太高時，會把整件衣服拉起來。要增加活動量，可以接著做下一課的袖下襠。',
        shapes: [
          ...each(({ kp, tf, id }, i) => [
            path(`s10-out-${id}`, kimonoOutlineD(g, kp, tf), 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 3.2, delay: i * 1.6 }),
            notchMark(`s10-notch-${id}`, tf(kp.Pu), pt(sx(kp) * -1, 0.4), { delay: i * 1.6 + 3.0 }),
          ]),
          grainLine('s10-grain-b', pt(10, 10), pt(10, 32), { delay: 3.0 }),
          grainLine('s10-grain-f', pt(38, 10 + dyF), pt(38, 32 + dyF), { delay: 3.2 }),
          text('s10-b', pt(16, 21), '後片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 3.2 }),
          text('s10-f', pt(32, 21 + dyF), '前片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 3.4 }),
          text('s10-u-b', pt(g.sideX - 1.4 * k, g.bustLineY + drop + 5), 'U 合印', { anchor: 'end', accent: 'amber', delay: 3.4 }),
        ],
      },
    ],
  };
}

/** 以 c 為圓心的圓弧（度數 0° 向右，順時針為正）；用 kit 的 arc */
function arcAt(c: Pt, r: number, fromDeg: number, toDeg: number): string {
  return arc(c, r, fromDeg, toDeg);
}

const lesson: LessonModule = {
  id: '5-14',
  paramKeys: ['B', 'BL', 'W', 'SL'],
  build,
};

export default lesson;
