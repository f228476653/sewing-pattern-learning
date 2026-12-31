import type { LessonModule, PatternDraft, PatternShape } from '../types/pattern';
import { DASH, L, computeBodiceGeometry, dist, fmt, path, pt, rotateAround, smoothSegs, text, type Pt } from './kit';
import {
  flatLayout,
  grainArrow,
  notchMark,
  numberSteps,
  offsetByTans,
  polyLength,
  polyPath,
  roundPolygon,
  sampleSegs,
  sequence,
  viewBoxFrom,
  type FlatLayout,
} from './_unit6a';

/**
 * 6-8 波浪領：平領的外緣切開展開
 */
const WIDTH = 5; // 領寬（參考值）
const SLASHES = 3; // 切 3 刀，分成 4 片
const SPREAD = 2; // 每一刀在外緣展開的量（參考值）

interface Wave {
  cuts: number[];
  segInner: Pt[][];
  segOuter: Pt[][];
  /** 每一片的動作：轉動中心與角度（度） */
  motions: Array<{ cx: number; cy: number; deg: number } | null>;
  move: Array<(p: Pt) => Pt>;
  newInner: Pt[];
  newOuterRaw: Pt[];
  outerSmooth: Pt[];
  outline: Pt[];
  outerLen: number;
  innerLen: number;
  /** 原本內緣的點 index → 新位置 */
  at: (i: number) => Pt;
}

function makeWave(lay: FlatLayout, w: number, k: number, spread: number): Wave {
  const P = lay.inner;
  const tans = [...lay.backTans, ...lay.frontTans.slice(1)];
  const O = offsetByTans(P, tans, w);
  const cum: number[] = [0];
  for (let i = 1; i < P.length; i += 1) cum.push(cum[i - 1] + dist(P[i - 1], P[i]));
  const total = cum[cum.length - 1];
  const cuts = [0];
  for (let j = 1; j <= k; j += 1) {
    const target = (total * j) / (k + 1);
    let best = 1;
    for (let i = 1; i < P.length - 1; i += 1) if (Math.abs(cum[i] - target) < Math.abs(cum[best] - target)) best = i;
    cuts.push(best);
  }
  cuts.push(P.length - 1);
  const psiDeg = ((spread / w) * 180) / Math.PI;

  const move: Array<(p: Pt) => Pt> = [(p) => p];
  const motions: Wave['motions'] = [null];
  for (let j = 1; j <= k; j += 1) {
    const h = P[cuts[j]];
    const a = -j * psiDeg;
    const prev = move[j - 1];
    const hPrev = prev(h);
    const t = { x: hPrev.x - h.x, y: hPrev.y - h.y };
    move.push((p) => {
      const r = rotateAround(p, h, a);
      return { x: r.x + t.x, y: r.y + t.y };
    });
    // 這個剛體運動等於繞某一點 c 轉 a 度：(I−R)(c−h) = t
    const rad = (a * Math.PI) / 180;
    const co = Math.cos(rad);
    const si = Math.sin(rad);
    const det = (1 - co) * (1 - co) + si * si;
    const cx = h.x + ((1 - co) * t.x - si * t.y) / det;
    const cy = h.y + (si * t.x + (1 - co) * t.y) / det;
    motions.push({ cx, cy, deg: a });
  }

  const segInner: Pt[][] = [];
  const segOuter: Pt[][] = [];
  for (let j = 0; j <= k; j += 1) {
    const idx: number[] = [];
    for (let i = cuts[j]; i <= cuts[j + 1]; i += 1) idx.push(i);
    segInner.push(idx.map((i) => move[j](P[i])));
    segOuter.push(idx.map((i) => move[j](O[i])));
  }
  const newInner: Pt[] = [];
  segInner.forEach((s, j) => newInner.push(...(j === 0 ? s : s.slice(1))));
  const newOuterRaw = segOuter.flat();
  // 外緣：每片兩端一定要留，中間隔一點取一點，再用平滑曲線連起來
  const sub: Pt[] = [];
  segOuter.forEach((s) =>
    s.forEach((p, i) => {
      if (i === 0 || i === s.length - 1 || i % 2 === 0) sub.push(p);
    }),
  );
  const outerSmooth = sampleSegs(smoothSegs(sub, 0.5), 5).pts;
  const poly = [...newInner, ...outerSmooth.slice().reverse()];
  const outline = roundPolygon(poly, [newInner.length], 2);
  const atIdx = (i: number): Pt => {
    let j = 0;
    while (j < k && i > cuts[j + 1]) j += 1;
    return move[j](P[i]);
  };
  return {
    cuts,
    segInner,
    segOuter,
    motions,
    move,
    newInner,
    newOuterRaw,
    outerSmooth,
    outline,
    outerLen: polyLength(outerSmooth),
    innerLen: polyLength(newInner),
    at: atIdx,
  };
}

function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const g = computeBodiceGeometry(params);
  const lay = flatLayout(g, 0, WIDTH);
  const P = lay.inner;
  const tans = [...lay.backTans, ...lay.frontTans.slice(1)];
  const O = offsetByTans(P, tans, WIDTH);
  const wv = makeWave(lay, WIDTH, SLASHES, SPREAD);
  const wl = makeWave(lay, WIDTH, SLASHES, 1);
  const wh = makeWave(lay, WIDTH, SLASHES, 3.5);
  const N = lay.innerLen;
  const flatOuter = polyLength(lay.outer);

  const viewBox = viewBoxFrom(
    [g.A, pt(0, 6), ...lay.polygon, ...wv.outline, ...wl.outline, ...wh.outline, lay.frontSP, lay.backSP, lay.cfStubEnd],
    4.5,
  );
  const snpIdx = lay.backPts.length - 1;
  const snpNew = wv.at(snpIdx);

  const cutLines = wv.cuts.slice(1, -1).map((ci, n) => ({ n, a: O[ci], b: pt(P[ci].x + (O[ci].x - P[ci].x) * 0.04, P[ci].y + (O[ci].y - P[ci].y) * 0.04), p: P[ci] }));
  const centroid = (pts: Pt[]): Pt => pts.reduce((acc, p) => pt(acc.x + p.x / pts.length, acc.y + p.y / pts.length), pt(0, 0));
  const circled = ['①', '②', '③', '④', '⑤'];

  const segPolys = (wave: Wave, p: string, opts: { moving: boolean; fill: boolean }): PatternShape[] =>
    wave.segInner.map((si, j) => {
      const d = polyPath([...si, ...wave.segOuter[j].slice().reverse()], true);
      const m = wave.motions[j];
      return path(`${p}-seg${j}`, d, 'dart', {
        transient: true,
        accent: 'indigo',
        fill: opts.fill ? (j % 2 === 0 ? 'rgba(79, 70, 229, 0.14)' : 'rgba(217, 119, 6, 0.16)') : undefined,
        duration: 1.6,
        ...(opts.moving && m ? { motion: { kind: 'rotate' as const, cx: m.cx, cy: m.cy, fromDeg: -m.deg } } : {}),
      });
    });

  const steps = numberSteps([
    {
      id: 'step-1-flat',
      title: '先畫出平領的領片',
      formula: '平領 = 領圍線 + 領寬',
      action: `照上一課的方法，把前後肩線在 SNP 合起來，畫出平領。這次肩端不重疊，領寬用 ${WIDTH} cm，領圍線長 ${fmt(N)} cm。這片平領的外緣長 ${fmt(flatOuter)} cm。`,
      why: '波浪領是從平領變出來的。平領的領圍線貼著脖子，外緣平平地攤在肩膀上。我們只要把外緣變長，領圍線不動，領子就會自然起波浪。',
      proTip: '做波浪領時，肩端不要重疊。因為重疊會讓外緣變短，和我們想要的方向相反。領寬也不用太寬，波浪領的布料量已經很多。',
      shapes: [path('s1-flat', polyPath(lay.polygon, true), 'structure', { accent: 'indigo', strokeWidth: 1.2, fill: 'rgba(79, 70, 229, 0.08)', duration: 2.4 })],
    },
    {
      id: 'step-2-slash',
      title: '從外緣往領圍線畫切線',
      formula: `切 ${SLASHES} 刀，把領圍線平分成 ${SLASHES + 1} 段`,
      action: `把領圍線平分成 ${SLASHES + 1} 段，在每一個分點，垂直於領圍線畫一條線，從外緣一直畫到離領圍線 2 mm 的地方，不要切斷。這 ${SLASHES} 條線就是切線。`,
      why: '切線要垂直於領圍線，展開時每一片才會繞著領圍線上的一點轉。留 2 mm 不切斷，是為了讓這一點當作「鉸鏈」，轉動時領圍線不會斷開，長度也不會改變。',
      proTip: `切線的數量是設計值：切越多刀，波浪越細緻、越圓順；切 ${SLASHES} 刀是練習用的參考值。實際畫時，切線不要太靠近 SNP 和前、後中心。`,
      shapes: sequence(
        cutLines.flatMap((c) => [
          path(`s2-cut-${c.n}`, L(c.a, c.b), 'construction', { accent: 'amber', dashArray: DASH, duration: 0.9 }),
        ]),
        0.2,
        1.0,
      ),
    },
    {
      id: 'step-3-pieces',
      title: '編號：分成 4 片',
      formula: '① ② ③ ④ 依序從後中心數到前中心',
      action: '現在領片被切線分成四片，從後中心開始編號：① ② ③ ④。①號片等一下不動，其他片會依序轉開。',
      why: '先編號，是為了不弄亂順序。展開時是一片接一片地轉：每一片都比前一片多轉一份，所以順序一亂，領圍線就接不起來。',
      proTip: '用紙實際操作時，把領片描在另一張紙上剪開，用膠帶或釘子把每一片的「鉸鏈」點固定在新紙上，一片一片轉。',
      shapes: sequence(
        [
          ...wv.segInner.map((si, j) =>
            path(`s3-seg${j}`, polyPath([...si.map((_, i) => P[wv.cuts[j] + i]), ...si.map((_, i) => O[wv.cuts[j] + i]).reverse()], true), 'dart', {
              transient: true,
              accent: 'indigo',
              fill: j % 2 === 0 ? 'rgba(79, 70, 229, 0.14)' : 'rgba(217, 119, 6, 0.16)',
              duration: 0.8,
            }),
          ),
          ...wv.segInner.map((_, j) => {
            const idxs = Array.from({ length: wv.cuts[j + 1] - wv.cuts[j] + 1 }, (_, i) => wv.cuts[j] + i);
            const c = centroid([...idxs.map((i) => P[i]), ...idxs.map((i) => O[i])]);
            return text(`s3-n${j}`, pt(c.x, c.y + 0.5), circled[j], { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold' });
          }),
        ],
        0.1,
        0.5,
      ),
    },
    {
      id: 'step-4-amount',
      title: '決定每一刀展開多少',
      formula: `每刀展開 ${SPREAD} cm（外緣量），共 ${SLASHES * SPREAD} cm`,
      action: `每一條切線，在外緣處打開 ${SPREAD} cm。三條線共打開 ${SLASHES * SPREAD} cm，外緣會從 ${fmt(flatOuter)} cm 變長。展開的量越大，波浪就越大。`,
      why: `領圍線不能變長，因為它要縫在衣身的領圍上。只有外緣變長，多出來的長度縫上去時沒地方放，就只好起皺、翻成波浪。這就是荷葉邊（波浪）的原理。`,
      proTip: '展開量是設計值：1 cm 左右是輕微起伏，2 cm 是明顯的波浪，3.5 cm 以上會很大、很蓬。第一次做建議從 1.5～2 cm 開始。',
      shapes: cutLines.length
        ? [
            path('s4-gap', L(cutLines[0].a, pt(cutLines[0].a.x + tans[wv.cuts[1]].x * SPREAD, cutLines[0].a.y + tans[wv.cuts[1]].y * SPREAD)), 'structure', {
              accent: 'amber',
              strokeWidth: 1.2,
              duration: 0.8,
            }),
            text('s4-gap-label', pt(cutLines[0].a.x + tans[wv.cuts[1]].x * SPREAD * 0.5 + 0.8, cutLines[0].a.y + tans[wv.cuts[1]].y * SPREAD * 0.5 - 0.6), `${SPREAD} cm`, {
              anchor: 'start',
              accent: 'amber',
              weight: 'semibold',
              delay: 0.8,
            }),
          ]
        : [],
    },
    {
      id: 'step-5-spread',
      title: '一片一片轉開',
      formula: `每片多轉 ${fmt(((SPREAD / WIDTH) * 180) / Math.PI)}°（= 展開量 ÷ 領寬）`,
      action: `①號片不動。壓住第一條切線領圍線上的鉸鏈點，把②③④片一起轉開，直到外緣打開 ${SPREAD} cm。接著壓住第二個鉸鏈點，把③④再轉一次，最後再轉④。每一片都比前一片多轉 ${fmt(((SPREAD / WIDTH) * 180) / Math.PI)}°。`,
      why: '每轉開一次，後面所有的片子都要跟著動，所以越往前中心，累積轉的角度越大。領圍線沿著鉸鏈接起來，長度不變，只是變得更彎。',
      proTip: '轉開的角度可以用「展開量 ÷ 領寬」估算（弧度）。領寬越寬，同樣的展開量角度越小。實作時只要量外緣打開的距離就好。',
      shapes: segPolys(wv, 's5', { moving: true, fill: true }),
    },
    {
      id: 'step-6-inner',
      title: '領圍線：長度不變，形狀變彎',
      formula: `領圍線 = ${fmt(N)} cm（和衣身領圍一樣）`,
      action: `把轉開後各片的領圍線描成一條順順的曲線，量一量，長度還是 ${fmt(wv.innerLen)} cm，和衣身領圍的 ${fmt(N)} cm 一樣。形狀比原來彎，因為每一片都多轉了一點。`,
      why: '領圍線一定要等於衣身領圍長，領子才能縫得上去。形狀變彎也沒關係：縫的時候，領圍線會被拉回貼著脖子的形狀，多出來的外緣長度就變成波浪。',
      proTip: '轉開後，領圍線在鉸鏈點會有小小的折角，用手畫順，但不要把長度修短或修長。修完要再量一次。',
      shapes: [
        path('s6-inner', polyPath(wv.newInner), 'structure', { accent: 'indigo', strokeWidth: 1.2, duration: 2.0 }),
        text('s6-len', pt(wv.at(Math.floor(P.length / 2)).x - 3.5, wv.at(Math.floor(P.length / 2)).y), `領圍線 ${fmt(wv.innerLen)}`, {
          anchor: 'end',
          accent: 'amber',
          weight: 'semibold',
          delay: 1.8,
        }),
      ],
    },
    {
      id: 'step-7-outer',
      title: '連出波浪領的外緣',
      formula: `外緣 ${fmt(flatOuter)} → ${fmt(wv.outerLen)} cm`,
      action: `把各片的外緣連成一條圓順的曲線，前端也修成圓角。現在外緣長 ${fmt(wv.outerLen)} cm，比原來的平領長了 ${fmt(wv.outerLen - flatOuter)} cm。`,
      why: '切線打開的缺口，要用圓順的曲線補起來，不能留下一格一格的折角，否則波浪會不好看。外緣變長多少，就是波浪的總量。',
      proTip: '外緣要順，先不要在乎每一片的邊角。可以把紙轉一個方向，從側面看線條是否流暢。',
      shapes: [
        path('s7-outer', polyPath(wv.outerSmooth), 'structure', { accent: 'indigo', strokeWidth: 1.2, duration: 2.4 }),
      ],
    },
    {
      id: 'step-8-compare',
      title: '比較：展開量和波浪大小',
      formula: '展開越多，外緣越長，波浪越大',
      action: `比較三種展開量。每刀展開 1 cm，外緣長 ${fmt(wl.outerLen)} cm，波浪很小。每刀展開 ${SPREAD} cm，外緣長 ${fmt(wv.outerLen)} cm。每刀展開 3.5 cm，外緣長 ${fmt(wh.outerLen)} cm，波浪很大，像荷葉邊。`,
      why: '領圍線都一樣長，外緣越長，每公分領圍要吸收的外緣長度就越多，布料就必須折出更多的波浪。',
      proTip: '布料也有影響：薄、軟的布（雪紡、細棉）波浪會很柔順；厚、挺的布波浪會比較硬，要少展開一點。',
      shapes: [
        path('s8-lo', polyPath(wl.outerSmooth), 'construction', { transient: true, dashArray: DASH, accent: 'amber', duration: 1.4 }),
        path('s8-hi', polyPath(wh.outerSmooth), 'construction', { transient: true, dashArray: DASH, accent: 'amber', delay: 1.4, duration: 1.4 }),
        path('s8-mid', polyPath(wv.outerSmooth), 'structure', { accent: 'indigo', delay: 2.8, duration: 1.0 }),
        text('s8-t1', pt(wl.outerSmooth[wl.outerSmooth.length - 1].x + 0.8, wl.outerSmooth[wl.outerSmooth.length - 1].y), '展開 1', { anchor: 'start', accent: 'amber', delay: 1.0 }),
        text('s8-t2', pt(wh.outerSmooth[wh.outerSmooth.length - 1].x - 0.8, wh.outerSmooth[wh.outerSmooth.length - 1].y - 1.2), '展開 3.5', { anchor: 'end', accent: 'amber', delay: 2.6 }),
      ],
    },
    {
      id: 'step-9-finish',
      title: '完成：波浪領的領片',
      formula: '標上後中心、布紋、肩剪口',
      action: `描出完成的領片外框。領圍線 ${fmt(wv.innerLen)} cm，外緣 ${fmt(wv.outerLen)} cm。標上後中心，布紋線平行後中心，並在 SNP 的位置做肩剪口。`,
      why: '領圍線的長度和衣身一樣，縫的時候剪口對齊肩線，波浪才會平均分配在左右。布紋和後中心平行，左右兩邊的波浪才會對稱。',
      proTip: '波浪領的外緣通常用捲邊或細邊處理，不要折縫份，因為彎度太大，折不平。如果要用斜布紋裁，波浪會更柔軟，但外緣會再伸長一點，要先試做。',
      shapes: [
        path('s9-outline', polyPath(wv.outline, true), 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.4 }),
        notchMark('s9-notch', snpNew, pt(-tans[snpIdx].y, tans[snpIdx].x), 1.0, 2.0),
        text('s9-cb', pt(-1.0, WIDTH / 2), '後中心', { anchor: 'end', accent: 'slate', weight: 'semibold', delay: 2.4 }),
        ...grainArrow('s9-grain', pt(1.4, 1.2), pt(1.4, WIDTH - 0.8), { delay: 2.6, label: '布紋' }),
        text('s9-name', pt(centroid(wv.outline).x + 2, WIDTH + 4.5), '波浪領', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 3.0 }),
      ],
    },
  ]);

  return {
    viewBox,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '領圍線長', formula: '後領圍 + 前領圍', value: `${fmt(N)} cm` },
      { label: '領寬（參考）', formula: '4～6 cm', value: `${WIDTH} cm` },
      { label: '每刀展開（參考）', formula: '1.5～2 cm', value: `${SPREAD} cm` },
      { label: '外緣長', formula: '展開後量外緣', value: `${fmt(wv.outerLen)} cm` },
    ],
    base: [
      path('b-back-neck', polyPath(lay.backPts), 'structure'),
      path('b-back-sh', L(g.backSNP, g.backSP), 'structure'),
      path('b-back-cb', L(g.A, pt(0, 6)), 'structure'),
      path('b-front-neck', polyPath(lay.frontPts), 'structure'),
      path('b-front-sh', L(g.backSNP, lay.frontSP), 'structure'),
    ],
    steps,
  };
}

const lesson: LessonModule = { id: '6-8', paramKeys: ['B', 'BL', 'W'], build };
export default lesson;
