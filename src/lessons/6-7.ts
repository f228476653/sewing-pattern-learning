import type { LessonModule, PatternDraft, PatternShape } from '../types/pattern';
import { DASH, L, computeBodiceGeometry, dim, fmt, path, point, polygon, pt, text, translatePt } from './kit';
import {
  flatLayout,
  flatLayoutPoints,
  grainArrow,
  notchMark,
  numberSteps,
  offsetByTans,
  polyLength,
  polyPath,
  sampleSegs,
  sequence,
  viewBoxFrom,
} from './_unit6a';

/**
 * 6-7 平領：前後肩線在 SNP 合起來，在領圍線外面畫出領片
 */
const OVERLAP = 2; // 肩端重疊量（參考值）
const WIDTH = 6; // 領寬（參考值）

function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const g = computeBodiceGeometry(params);
  const lay = flatLayout(g, OVERLAP, WIDTH);
  const lo = flatLayout(g, 0.5, WIDTH);
  const hi = flatLayout(g, 4, WIDTH);
  const { snp } = lay;
  const N = lay.innerLen;
  const k = 1; // 畫布約 40 cm 寬，標註不需放大

  const allPts = [...flatLayoutPoints(lay, g), ...flatLayoutPoints(lo, g), ...flatLayoutPoints(hi, g)];
  const viewBox = viewBoxFrom(allPts, 4.5);

  const motion = { kind: 'rotate' as const, cx: snp.x, cy: snp.y, fromDeg: -lay.rotDeg };
  const f0 = sampleSegs(g.frontNeckCurve, 14).pts.map((p) => translatePt(p, lay.shift.x, lay.shift.y));
  const backNeckPath = polyPath(lay.backPts);
  const frontNeck0 = polyPath(f0);
  const frontNeck1 = polyPath(lay.frontPts);

  const frontShapes = (p: string, rotated: boolean, opts: { transient?: boolean; withMotion?: boolean; delay?: number }): PatternShape[] => {
    const neck = rotated ? frontNeck1 : frontNeck0;
    const sp = rotated ? lay.frontSP : lay.frontSP0;
    const fnp = rotated ? lay.frontFNP : lay.frontFNP0;
    const stub = rotated ? lay.cfStubEnd : lay.cfStubEnd0;
    const m = opts.withMotion ? { motion } : {};
    const base = { accent: 'indigo' as const, transient: opts.transient, ...m };
    return [
      path(`${p}-fneck`, neck, 'structure', { ...base, delay: opts.delay ?? 0, duration: 1.4 }),
      path(`${p}-fsh`, L(snp, sp), 'structure', { ...base, delay: opts.delay ?? 0, duration: 1.4 }),
      path(`${p}-fcf`, L(fnp, stub), 'construction', { ...base, dashArray: DASH, delay: opts.delay ?? 0, duration: 1.4 }),
    ];
  };

  const backOffRaw = offsetByTans(lay.backPts, lay.backTans, WIDTH);
  const frontOffRaw = offsetByTans(lay.frontPts, lay.frontTans, WIDTH);

  // 領圍線上的幾處「寬度記號」
  const tickIdx = [0, 6, 12, 18, 24, 30, 36].filter((i) => i < lay.inner.length - 1);
  const ticks: PatternShape[] = [];
  tickIdx.forEach((i, n) => {
    const all = [...lay.backTans, ...lay.frontTans.slice(1)];
    const t = all[i];
    const a = lay.inner[i];
    ticks.push(
      path(`s5-tick-${n}`, L(a, pt(a.x - t.y * WIDTH, a.y + t.x * WIDTH)), 'construction', {
        accent: 'indigo',
        dashArray: DASH,
        transient: true,
        duration: 0.5,
      }),
    );
  });

  const snpNormal = lay.backTans[lay.backTans.length - 1];
  const notchDir = pt(-snpNormal.y, snpNormal.x);

  const lenLo = polyLength(lo.outer);
  const lenMid = polyLength(lay.outer);
  const lenHi = polyLength(hi.outer);

  const steps = numberSteps([
    {
      id: 'step-1-start',
      title: '先把前後領圍的 SNP 疊在一起',
      formula: '平領 = 領圍線 + 往外的領寬',
      action: `平領是平貼在肩膀上的領子，彼得潘領就是這一種。先看衣身的領圍：後領圍長 ${fmt(polyLength(lay.backPts))} cm，前領圍長 ${fmt(polyLength(f0))} cm。把前片平移，讓前 SNP 蓋在後 SNP 上，兩個領圍就接成一條線。`,
      why: '衣服穿起來時，前肩線和後肩線是縫在一起的，SNP 就是領圍的轉角。領子要沿著整圈領圍縫上去，所以要先把前後領圍接起來，才看得到完整的領圍線。',
      proTip: 'SNP 是頸側點（Side Neck Point），肩線和領圍線相交的地方。這一課所有的轉動都以它為圓心。',
      shapes: sequence([
        ...frontShapes('s1', false, { transient: true }),
        point('s1-snp', snp, 'SNP', { labelOffset: { dx: -1.2, dy: -0.6 }, anchor: 'end', accent: 'amber' }),
        text('s1-back-label', pt(-1.5, lay.backSP.y + 3), '後片', { anchor: 'middle', accent: 'slate', weight: 'semibold' }),
        text('s1-front-label', pt(lay.frontSP0.x - 2, lay.cfStubEnd0.y + 2), '前片', { anchor: 'middle', accent: 'slate', weight: 'semibold' }),
      ], 0.2, 0.9),
    },
    {
      id: 'step-2-rotate',
      title: '前片繞 SNP 轉，讓肩線靠攏',
      formula: '以 SNP 為圓心，前片向後轉',
      action: `壓住 SNP，把前片往後片的方向轉，大約轉 ${fmt(Math.abs(lay.fullDeg - lay.backoffDeg))}°。前肩線慢慢靠近後肩線，領圍線也跟著變成一條圓順的弧線。`,
      why: '人的脖子是圓的，領圍是一整圈。把前後肩線靠攏，就是在紙上模擬「領圍繞脖子一圈」的樣子。靠得越近，領圍線越圓。',
      proTip: '這個步驟和 3-2 的褶子轉移一樣，是整片紙型繞著一點轉動。用紙操作時，用錐子壓住 SNP，只轉前片。',
      shapes: frontShapes('s2', true, { withMotion: true }),
    },
    {
      id: 'step-3-overlap',
      title: '肩端留 2 cm，不要完全合起來',
      formula: `肩端（SP）相距約 ${OVERLAP} cm，參考值 1～3 cm`,
      action: `不要把兩條肩線轉到完全重合。轉到前後肩端 SP 大約相距 ${fmt(lay.spGap)} cm 就停，兩片肩膀會有一小塊重疊。這個重疊量，大家習慣說「肩端重疊 2 cm」。`,
      why: '平領的外緣比領圍線長，如果肩線完全合起來，領子會完全攤平，領圍會浮起來，領子也容易翹。肩線留一點重疊，等於讓領外緣短一點，領子會微微立起來，服貼在脖子旁邊。',
      proTip: '重疊量是設計值：重疊越多，領子越立、越貼頸；重疊越少，領子越平、領外緣越長。不同書的說法是 1～3 cm，這裡先用 2 cm。',
      shapes: sequence([
        path('s3-wedge', polygon(snp, lay.backSP, lay.frontSP), 'dart', {
          transient: true,
          accent: 'amber',
          fill: 'rgba(217, 119, 6, 0.18)',
          duration: 1.0,
        }),
        point('s3-bsp', lay.backSP, '後 SP', { labelOffset: { dx: 0.6, dy: 0.9 }, anchor: 'start', accent: 'indigo' }),
        point('s3-fsp', lay.frontSP, '前 SP', { labelOffset: { dx: -0.6, dy: -0.7 }, anchor: 'end', accent: 'indigo' }),
        dim('s3-dim', lay.backSP, lay.frontSP, `${fmt(lay.spGap)}`, {
          accent: 'amber',
          offset: { dx: 1.8 * k, dy: 0.2 },
          persist: false,
        }),
      ], 0.2, 0.8),
    },
    {
      id: 'step-4-neckline',
      title: '連成一條領圍線',
      formula: `領圍線 = 後領圍 + 前領圍 = ${fmt(N)} cm`,
      action: `把後領圍和轉好的前領圍，描成一條連續的線，從後中心一直到前中心。量一量，長度是 ${fmt(N)} cm，和衣身領圍一樣。這條線就是領子要縫上衣身的那一邊。`,
      why: '轉動只改變前片的方向，沒有拉長或縮短領圍線，所以領圍線長度不變。領子縫上去時，領圍線一定要和衣身領圍一樣長。',
      proTip: '在 SNP 的地方，這條線會有一點點轉折，這是正常的。縫合時，這個轉折剛好對到肩線，所以 SNP 要做剪口記號。',
      shapes: [
        path('s4-neck', polyPath(lay.inner), 'structure', { accent: 'indigo', strokeWidth: 1.2, duration: 2.0 }),
        point('s4-cb', g.A, '後中心', { labelOffset: { dx: -0.6, dy: -0.9 }, anchor: 'end', delay: 0.2 }),
        point('s4-cf', lay.frontFNP, '前中心', { labelOffset: { dx: 0.6, dy: -0.9 }, delay: 1.8 }),
      ],
    },
    {
      id: 'step-5-width',
      title: '量出領寬 6 cm',
      formula: `領寬 ${WIDTH} cm（常用 5～7 cm）`,
      action: `從領圍線往外，每隔一小段就做一個記號：垂直於領圍線，向外量 ${WIDTH} cm。後中心那一點最好量：從 A 點垂直往下 ${WIDTH} cm。`,
      why: '領子在領圍線外面一圈要一樣寬，所以每一點都要垂直於領圍線去量，不能只往下量。這樣畫出來的領子才有均勻的寬度。',
      proTip: `領寬 ${WIDTH} cm 只是參考值。想要小巧的彼得潘領可以用 5 cm，想要大一點的可以用 7 cm。領寬越寬，後面要做的外緣就越長。`,
      shapes: sequence([
        ...ticks,
        dim('s5-w', g.A, pt(0, WIDTH), `${WIDTH}`, { orientation: 'vertical', accent: 'amber', offset: { dx: -1.4 * k, dy: 0 } }),
      ], 0, 0.35),
    },
    {
      id: 'step-6-outer',
      title: '連出領外緣',
      formula: '外緣 = 各記號點連成圓順的線',
      action: '把所有的外側記號連起來。在 SNP 附近，前後兩段外緣會互相交叉，把交叉的部分剪掉，只留到交點為止，再讓兩段連成一條圓順的線。',
      why: '因為肩端有重疊，前後兩段外緣在 SNP 外側會交疊。交疊的那一小塊就是「被吃掉的長度」，領外緣因此比沒重疊時短，領子才會立得起來。',
      proTip: '交叉點附近要手畫修順，不要留下尖角。檢查方法：用軟尺沿著外緣量，應該是一條平順的弧線。',
      shapes: [
        path('s6-raw-back', polyPath(backOffRaw), 'construction', { transient: true, dashArray: DASH, accent: 'indigo', duration: 1.0 }),
        path('s6-raw-front', polyPath(frontOffRaw), 'construction', { transient: true, dashArray: DASH, accent: 'indigo', delay: 0.8, duration: 1.0 }),
        path('s6-outer', polyPath(lay.outer), 'structure', { accent: 'indigo', strokeWidth: 1.2, delay: 1.8, duration: 2.0 }),
      ],
    },
    {
      id: 'step-7-front-end',
      title: '前端修成圓角',
      formula: '領嘴圓角半徑約 2.5 cm',
      action: '前中心那一端，外緣和前端的直線會形成一個角。用圓角把它修圓，半徑約 2.5 cm。後中心那一端保持直角，因為它是接在一起的。',
      why: '前面的領嘴是最顯眼的地方，圓角比較柔和，也比較不會翹起來。後中心通常連在一起（或對折裁），不需要修。',
      proTip: '圓角的大小看款式：想要可愛的圓領嘴可以大一點，想要簡潔就小一點。左右兩邊的圓角要用同一個形板描，才會對稱。',
      shapes: [
        path('s7-outline', polyPath(lay.polygon, true), 'structure', {
          accent: 'indigo',
          strokeWidth: 1.2,
          fill: 'rgba(79, 70, 229, 0.08)',
          duration: 2.4,
        }),
      ],
    },
    {
      id: 'step-8-compare',
      title: '重疊多寡，領子立不立',
      formula: '重疊越多，外緣越短，領子越立',
      action: `比較三種重疊量。重疊 0.5 cm，外緣長 ${fmt(lenLo)} cm，領子比較平；重疊 2 cm，外緣長 ${fmt(lenMid)} cm；重疊 4 cm，外緣長 ${fmt(lenHi)} cm，領子會明顯立起來。`,
      why: '領圍線長度都一樣，只有外緣的長度不同。外緣短，領子外面被「拉住」，就會往上翹起來貼脖子；外緣長，領子就能攤平在肩膀上。',
      proTip: '想要領子完全服貼、不要立起來，重疊就少一點（1 cm 左右）。想要像荷葉邊那樣的波浪，就是反過來：要把外緣加長，下一課會教。',
      shapes: [
        path('s8-lo', polyPath(lo.outer), 'construction', { transient: true, dashArray: DASH, accent: 'amber', duration: 1.4 }),
        path('s8-hi', polyPath(hi.outer), 'construction', { transient: true, dashArray: DASH, accent: 'amber', delay: 1.4, duration: 1.4 }),
        path('s8-mid', polyPath(lay.outer), 'structure', { accent: 'indigo', delay: 2.8, duration: 1.0 }),
        text('s8-t1', pt(lo.outer[lo.outer.length - 1].x + 0.8, lo.outer[lo.outer.length - 1].y - 0.6), '重疊 0.5', { anchor: 'start', accent: 'amber', delay: 1.0 }),
        text('s8-t2', pt(hi.outer[hi.outer.length - 1].x - 0.8, hi.outer[hi.outer.length - 1].y - 1.0), '重疊 4', { anchor: 'end', accent: 'amber', delay: 2.6 }),
      ],
    },
    {
      id: 'step-9-finish',
      title: '完成：平領的領片',
      formula: '標上後中心、布紋、肩剪口',
      action: `描出完成的領片外框，領圍線 ${fmt(N)} cm，領寬 ${WIDTH} cm。標上後中心線，布紋線平行後中心，並在 SNP 對應的領圍線上做一個剪口，縫合時對準衣身的肩線。`,
      why: '剪口是縫合時的對位記號：領子的 SNP 剪口要對到衣身的肩線，前後才不會歪。布紋和後中心平行，領子左右才會對稱、不會扭。',
      proTip: '這片領子要左右各一片（前中心分開）。實際裁布要加縫份，領外緣通常 0.7～1 cm，領圍線 1 cm。',
      shapes: [
        path('s9-outline', polyPath(lay.polygon, true), 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.2 }),
        notchMark('s9-notch', snp, notchDir, 1.0, 2.0),
        text('s9-notch-label', pt(snp.x + notchDir.x * 1.8 + 1.2, snp.y + notchDir.y * 1.8), '肩剪口', { anchor: 'start', accent: 'amber', weight: 'semibold', delay: 2.3 }),
        ...grainArrow('s9-grain', pt(1.4, 1.4), pt(1.4, WIDTH - 1.0), { delay: 2.6, label: '布紋' }),
        text('s9-name', pt((lay.inner[Math.floor(lay.inner.length * 0.45)].x + lay.outer[Math.floor(lay.outer.length * 0.45)].x) / 2, (lay.inner[Math.floor(lay.inner.length * 0.45)].y + lay.outer[Math.floor(lay.outer.length * 0.45)].y) / 2 + 0.5), '平領', {
          anchor: 'middle',
          size: 'lg',
          accent: 'slate',
          weight: 'semibold',
          delay: 3.0,
        }),
      ],
    },
  ]);

  return {
    viewBox,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '領圍線長', formula: '後領圍 + 前領圍', value: `${fmt(N)} cm` },
      { label: '肩端重疊（參考）', formula: 'SP 相距', value: `${OVERLAP} cm` },
      { label: '領寬（參考）', formula: '5～7 cm', value: `${WIDTH} cm` },
      { label: '領外緣長', formula: '量外緣', value: `${fmt(lenMid)} cm` },
    ],
    base: [
      path('b-back-neck', backNeckPath, 'structure'),
      path('b-back-sh', L(snp, g.backSP), 'structure'),
      path('b-back-cb', L(g.A, pt(0, 6)), 'structure'),
    ],
    steps,
  };
}

const lesson: LessonModule = { id: '6-7', paramKeys: ['B', 'BL', 'W'], build };
export default lesson;
