import type { LessonModule, PatternDraft, PatternShape } from '../types/pattern';
import {
  DASH,
  L,
  computeBodiceGeometry,
  dim,
  fmt,
  hermite,
  path,
  point,
  polygon,
  pt,
  segsToPath,
  text,
  translatePt,
  unit,
  type Pt,
} from './kit';
import { numberSteps, sampleSegs, sequence, viewBoxFrom } from './_unit6a';

/**
 * 6-2 無領型領圍線：圓領、U 領、V 領、方領、船型領
 */
type Kind = 'round' | 'u' | 'v' | 'square' | 'boat';
interface Spec {
  kind: Kind;
  name: string;
  /** 沿肩線往肩端開寬（前後相同） */
  w: number;
  /** 前領圍再往下降（相對於原型前領深） */
  df: number;
  /** 後領圍再往下降 */
  db: number;
  tension: number;
}
const SPECS: Record<Kind, Spec> = {
  round: { kind: 'round', name: '圓領', w: 1, df: 2, db: 0.5, tension: 0.45 },
  u: { kind: 'u', name: 'U 領', w: 2.5, df: 6, db: 1, tension: 0.85 },
  v: { kind: 'v', name: 'V 領', w: 1.5, df: 11, db: 1, tension: 0.45 },
  square: { kind: 'square', name: '方領', w: 3, df: 7, db: 1, tension: 0.45 },
  boat: { kind: 'boat', name: '船型領', w: 6, df: 2.5, db: 1.5, tension: 0.55 },
};

function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const g = computeBodiceGeometry(params);
  // 前片平移到後片旁邊：前肩端在後肩端右邊 3 cm
  const dx = g.backSP.x + 3 - g.frontSP.x;
  const sh = (p: Pt): Pt => translatePt(p, dx, 0);
  const fSNP = sh(g.frontSNP);
  const fSP = sh(g.frontSP);
  const FNP = sh(g.FNP);
  const bSNP = g.backSNP;
  const uF = unit({ x: fSP.x - fSNP.x, y: fSP.y - fSNP.y });
  const uB = unit({ x: g.backSP.x - bSNP.x, y: g.backSP.y - bSNP.y });
  const pF = pt(uF.y, -uF.x);
  const pB = pt(uB.y, -uB.x);
  const BP = sh(g.BP);
  const yBottom = g.bustLineY + 3;
  const CFx = FNP.x;

  interface Variant {
    spec: Spec;
    front: string;
    back: string;
    fS: Pt;
    fN: Pt;
    bS: Pt;
    bA: Pt;
    frontPts: Pt[];
  }
  const variant = (spec: Spec): Variant => {
    const fS = pt(fSNP.x + uF.x * spec.w, fSNP.y + uF.y * spec.w);
    const bS = pt(bSNP.x + uB.x * spec.w, bSNP.y + uB.y * spec.w);
    const fN = pt(FNP.x, FNP.y + spec.df);
    const bA = pt(0, spec.db);
    let front: string;
    let back: string;
    let frontPts: Pt[];
    if (spec.kind === 'v') {
      front = L(fS, fN);
      frontPts = [fS, fN];
      back = segsToPath([hermite(bA, pt(1, 0), bS, pt(pB.x, pB.y), spec.tension)]);
    } else if (spec.kind === 'square') {
      const cx = fS.x + 0.0;
      const corner = pt(cx, fN.y);
      front = L(fS, corner, fN);
      frontPts = [fS, corner, fN];
      const bc = pt(bS.x, bA.y);
      back = L(bA, bc, bS);
    } else {
      const fs = hermite(fS, pF, fN, pt(1, 0), spec.tension);
      front = segsToPath([fs]);
      frontPts = sampleSegs([fs], 16).pts;
      back = segsToPath([hermite(bA, pt(1, 0), bS, pt(pB.x, pB.y), spec.tension)]);
    }
    return { spec, front, back, fS, fN, bS, bA, frontPts };
  };

  const origFront = segsToPath(
    g.frontNeckCurve.map((s) => ({
      p0: sh(s.p0),
      c1: sh(s.c1),
      c2: sh(s.c2),
      p1: sh(s.p1),
    })),
  );
  const origBack = segsToPath(g.backNeckCurve);

  const variants = (Object.keys(SPECS) as Kind[]).map((k) => variant(SPECS[k]));
  const V = Object.fromEntries(variants.map((v) => [v.spec.kind, v])) as Record<Kind, Variant>;

  const pts: Pt[] = [
    pt(-5, -9),
    pt(CFx + 11, yBottom + 1),
    ...variants.flatMap((v) => [v.fS, v.fN, v.bS, v.bA]),
  ];
  const viewBox = viewBoxFrom(pts, 1);

  const shapesFor = (p: string, v: Variant, opts: { transient?: boolean; delay?: number } = {}): PatternShape[] => {
    const base = { accent: 'indigo' as const, transient: opts.transient };
    return [
      path(`${p}-back`, v.back, 'structure', { ...base, strokeWidth: 1.3, delay: opts.delay ?? 0, duration: 1.2 }),
      path(`${p}-front`, v.front, 'structure', { ...base, strokeWidth: 1.3, delay: (opts.delay ?? 0) + 1.0, duration: 1.4 }),
      point(`${p}-fs`, v.fS, '', { accent: 'amber', delay: (opts.delay ?? 0) + 2.2 }),
      point(`${p}-bs`, v.bS, '', { accent: 'amber', delay: (opts.delay ?? 0) + 0.2 }),
    ];
  };

  const variantStep = (
    id: string,
    v: Variant,
    title: string,
    formula: string,
    action: string,
    why: string,
    proTip: string,
    tag: string,
  ): Omit<import('../types/pattern').PatternStep, 'stepNumber'> => ({
    id,
    title,
    formula,
    action,
    why,
    proTip,
    shapes: [
      ...shapesFor(tag, v, { transient: true }),
      dim(`${tag}-df`, pt(CFx + 1.4, FNP.y), pt(CFx + 1.4, v.fN.y), `${fmt(v.spec.df)}`, {
        orientation: 'vertical',
        accent: 'amber',
        offset: { dx: 1.3, dy: 0 },
        delay: 2.6,
      }),
      text(`${tag}-w`, pt(v.fS.x - 2.2, v.fS.y - 1.2), `開 ${fmt(v.spec.w)}`, { anchor: 'end', accent: 'amber', weight: 'semibold', delay: 2.4 }),
      text(`${tag}-name`, pt(CFx - 12, FNP.y + v.spec.df + 3.5), v.spec.name, { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 3.0 }),
    ],
  });

  // 防外開小褶：船型領中段，往 BP 方向
  const boat = V.boat;
  const midIdx = Math.floor(boat.frontPts.length / 2);
  const dm = boat.frontPts[midIdx];
  const dirBP = unit({ x: BP.x - dm.x, y: BP.y - dm.y });
  const dTip = pt(dm.x + dirBP.x * 8, dm.y + dirBP.y * 8);
  const nrm = pt(-dirBP.y, dirBP.x);
  const dartW = 0.8;
  const dLeg1 = pt(dm.x + nrm.x * dartW * 0.5, dm.y + nrm.y * dartW * 0.5);
  const dLeg2 = pt(dm.x - nrm.x * dartW * 0.5, dm.y - nrm.y * dartW * 0.5);

  const steps = numberSteps([
    {
      id: 'step-1-sloper',
      title: '先看原型的領圍',
      formula: `前領寬 ◎ = B/24 + 3.4 = ${fmt(g.frontNeckWidth)}；前領深 = ◎ + 0.5 = ${fmt(g.frontNeckDepth)}`,
      action: `原型的領圍比較小：前領寬 ${fmt(g.frontNeckWidth)} cm，前領深 ${fmt(g.frontNeckDepth)} cm，後領寬 ${fmt(g.backNeckWidth)} cm，後領深只有 ${fmt(g.backNeckRise)} cm。左邊是後片，右邊是前片。這一課要把它變大、變深，做出各種無領的領口。`,
      why: '原型的領圍是貼著脖子的最小尺寸，剛好讓頭穿得過去。沒有領子的衣服，領口形狀就是設計重點，所以要先認識原型領圍，再依它去改。',
      proTip: '「無領型」就是衣服只有領口、沒有領子。領口改大以後，肩線會變短，記得檢查肩線的長度夠不夠，不要把領口開到肩端。',
      shapes: sequence(
        [
          path('s1-back', origBack, 'structure', { accent: 'indigo', strokeWidth: 1.3, duration: 1.0 }),
          path('s1-front', origFront, 'structure', { accent: 'indigo', strokeWidth: 1.3, duration: 1.2 }),
          point('s1-snp-b', bSNP, 'SNP', { labelOffset: { dx: 0, dy: -1.0 }, delay: 0.3 }),
          point('s1-snp-f', fSNP, 'SNP', { labelOffset: { dx: 0, dy: -1.0 }, delay: 1.2 }),
          point('s1-a', g.A, '後中心', { labelOffset: { dx: -0.4, dy: -1.0 }, anchor: 'end', delay: 0.1 }),
          point('s1-fnp', FNP, '前中心', { labelOffset: { dx: 0.5, dy: -1.0 }, delay: 1.8 }),
        ],
        0,
        0.8,
      ),
    },
    {
      id: 'step-2-rule1',
      title: '原則一：往肩端開寬，前後一樣',
      formula: '新 SNP = 原 SNP 沿肩線往 SP 移動 w（前後 w 相同）',
      action: '要把領口開大，先決定要開多寬 w。從原本的 SNP，沿著肩線往肩端（SP）的方向量 w，後片和前片都量一樣的 w，標出新的 SNP。例如這裡先用 w = 2 cm 示範。',
      why: '前後肩線是縫在一起的。前後各開的寬度不一樣，縫起來領口會一邊高一邊低，肩線也對不齊。所以前後開領寬一定要相同。',
      proTip: '往肩端開寬時，一定是沿著肩線量，不是水平量。不然新的 SNP 會離開肩線，肩線形狀就變了。',
      shapes: sequence(
        [
          path('s2-orig-b', origBack, 'structure', { transient: false, accent: 'indigo', duration: 0.1 }),
          point('s2-bs', pt(bSNP.x + uB.x * 2, bSNP.y + uB.y * 2), "SNP'", { labelOffset: { dx: 0.4, dy: 1.8 }, accent: 'amber' }),
          point('s2-fs', pt(fSNP.x + uF.x * 2, fSNP.y + uF.y * 2), "SNP'", { labelOffset: { dx: -0.4, dy: 1.8 }, accent: 'amber', anchor: 'end' }),
          text('s2-tb', pt(bSNP.x + 4.2, bSNP.y + 3.2), '沿肩線 2', { anchor: 'start', accent: 'amber', weight: 'semibold' }),
          text('s2-tf', pt(fSNP.x - 4.2, fSNP.y + 3.2), '沿肩線 2', { anchor: 'end', accent: 'amber', weight: 'semibold' }),
        ],
        0.1,
        0.8,
      ),
    },
    {
      id: 'step-3-rule2',
      title: '原則二：前領口開得比後領口深',
      formula: '前領深可以大幅加深；後領深只加一點點',
      action: '把前中心往下降，後中心也往下降，但前面降得多，後面降得少。後中心最多降 0.5～1.5 cm。前中心可以降 2 cm 到 10 cm 以上，看領型而定。',
      why: '脖子的前面有喉嚨，往下有胸口的空間，領口開深沒問題。脖子的後面是脊椎和背部，領口開太深，衣服會往後滑，又容易露出內衣肩帶。',
      proTip: '後領深降太多，穿起來領口會往後掉；降太少，前面低、後面高，衣服會被拉向後。常用的平衡是：前面降多少，後面降 1/4 到 1/5。',
      shapes: sequence(
        [
          dim('s3-f', pt(CFx + 1.4, FNP.y), pt(CFx + 1.4, FNP.y + 6), '前：降 6', { orientation: 'vertical', accent: 'amber', offset: { dx: 1.3, dy: 0 } }),
          dim('s3-b', pt(-1.4, 0), pt(-1.4, 1), '後：降 1', { orientation: 'vertical', accent: 'amber', offset: { dx: -1.3, dy: 0 } }),
        ],
        0.1,
        1.0,
      ),
    },
    variantStep(
      'step-4-round',
      V.round,
      '圓領：開寬 1，前降 2，後降 0.5',
      `圓領：w = ${SPECS.round.w}、前降 ${SPECS.round.df}、後降 ${SPECS.round.db}（參考值）`,
      `沿肩線開寬 ${SPECS.round.w} cm，前中心往下 ${SPECS.round.df} cm，後中心往下 ${SPECS.round.db} cm。前後都用圓順的曲線連到新的 SNP，後中心和前中心的線要水平出發。`,
      '圓領是最小的改動，領口只比原型大一點，貼著脖子根部，適合 T 恤和貼身的上衣。曲線接近圓形，所以穿起來不會有緊繃感。',
      '圓領的開寬量最好小於 1.5 cm，再大一點就不像圓領，會變成「寬圓領」。每改一次，都要用軟尺量領圍，確認頭穿得過去（頭圍約 54～58 cm，領圍至少要比頭圍大 2 cm 以上，彈性布料例外）。',
      's4',
    ),
    variantStep(
      'step-5-u',
      V.u,
      'U 領：開寬 2.5，前降 6，後降 1',
      `U 領：w = ${SPECS.u.w}、前降 ${SPECS.u.df}、後降 ${SPECS.u.db}（參考值）`,
      `開寬 ${SPECS.u.w} cm，前中心往下 ${SPECS.u.df} cm，後中心往下 ${SPECS.u.db} cm。前領口的曲線底部要畫得平一點，兩側接近垂直，才會像字母 U。`,
      'U 領比圓領深，露出頸部和上胸，視覺上有拉長頸部的效果。底部畫平，是為了讓領口看起來圓潤、不會尖。',
      '曲線底部越平，U 的形狀越明顯。如果畫成尖的，就變成 V 領了。畫完用軟尺量前領圍長，記得比原型的前領圍長一點。',
      's5',
    ),
    variantStep(
      'step-6-v',
      V.v,
      'V 領：開寬 1.5，前降 11，後降 1',
      `V 領：w = ${SPECS.v.w}、前降 ${SPECS.v.df}、後降 ${SPECS.v.db}（參考值）`,
      `開寬 ${SPECS.v.w} cm，前中心往下 ${SPECS.v.df} cm，後中心往下 ${SPECS.v.db} cm。前領口從新的 SNP 用直線連到前中心的新領底點，形成一個 V；後領口還是畫成圓順的曲線。`,
      'V 領的前領口是直線，直線的邊容易在穿著時被拉長，所以通常會多做一道處理（例如貼邊或滾邊）。後領口用圓弧，是因為後面是圓形的脖子根，直線反而不貼。',
      'V 領越深，領口越容易外開、張開來。深 V 領記得做防外開處理（後面的步驟會說明），或把領口的直線稍微內縮 0.3～0.5 cm。',
      's6',
    ),
    variantStep(
      'step-7-square',
      V.square,
      '方領：開寬 3，前降 7，後降 1',
      `方領：w = ${SPECS.square.w}、前降 ${SPECS.square.df}、後降 ${SPECS.square.db}（參考值）`,
      `開寬 ${SPECS.square.w} cm，前中心往下 ${SPECS.square.df} cm，後中心往下 ${SPECS.square.db} cm。前領口：從新 SNP 垂直往下到領深的高度，再水平畫到前中心，兩個轉角要是直角。後領口也是同樣的畫法，但只降 ${SPECS.square.db} cm。`,
      '方領的特色就是四四方方的直角。直角的轉角在車縫時容易起皺，所以通常要加貼邊，並在轉角處打剪口。',
      '直角的轉角剪口不要剪過縫線。最好把角稍微修成很小的圓角（半徑 0.3 cm 左右），縫起來比較平整。',
      's7',
    ),
    variantStep(
      'step-8-boat',
      V.boat,
      '船型領：開寬 6，前降 2.5，後降 1.5',
      `船型領：w = ${SPECS.boat.w}、前降 ${SPECS.boat.df}、後降 ${SPECS.boat.db}（參考值）`,
      `開寬 ${SPECS.boat.w} cm（開得很寬），前中心往下 ${SPECS.boat.df} cm，後中心往下 ${SPECS.boat.db} cm。前後的領口都畫成淺而寬的曲線，從肩線上的新 SNP 平順地連到中心。`,
      '船型領的特色是領口又寬又淺，露出鎖骨。前後都開得淺，這樣衣服才不會往下掉，不會露出肩帶。開寬量大，肩線會變很短，穿起來肩膀的支撐點只剩一小段。',
      `開寬 ${SPECS.boat.w} cm 後肩線剩下不到一半。領口開寬的最大值，不要超過肩線長度的一半，不然衣服會從肩膀滑下來。你的前肩線長 ${fmt(g.frontShoulderLength)} cm，要留 ${fmt(g.frontShoulderLength - SPECS.boat.w)} cm。`,
      's8',
    ),
    {
      id: 'step-9-gape',
      title: '大開領：防止領口外開',
      formula: '領口中段做 0.5～1 cm 的小褶，褶尖朝 BP',
      action: `大開領（像船型領、深 U 領、深 V 領）穿起來領口容易鬆開、離開身體。在前領口的中間，朝 BP 的方向畫一條線，長約 8 cm，把領口沿這條線剪開，折掉 ${dartW} cm 的小褶。折完後領口變短一點，就會服貼身體。`,
      why: '領口開得大，邊緣是斜向的布紋，穿起來會被拉長，也沒有脖子撐住它，會自然往外翻。把領口收短一點點，邊緣就會貼住身體。這個小褶，其實是把胸褶的一小部分放在領口。',
      proTip: '褶量是參考值，0.5～1 cm 常用。布料越薄、越軟，越容易外開，褶可以多一點。也可以不剪褶，改用「領口內縮」的方式：領口用滾邊時，把滾邊條拉短一點車上去，效果相似。',
      shapes: sequence(
        [
          path('s9-neck', boat.front, 'structure', { transient: true, accent: 'indigo', strokeWidth: 1.3, duration: 0.8 }),
          path('s9-line', L(dm, dTip), 'construction', { transient: true, accent: 'amber', dashArray: DASH, duration: 0.8 }),
          path('s9-dart', polygon(dLeg1, dTip, dLeg2), 'dart', { transient: true, accent: 'amber', fill: 'rgba(217, 119, 6, 0.2)', duration: 1.0 }),
          point('s9-bp', BP, 'BP', { labelOffset: { dx: 0.7, dy: -0.6 }, anchor: 'start', delay: 0.2 }),
          text('s9-t', pt(dm.x - 1.2, dm.y + 3.5), `小褶 ${dartW}`, { anchor: 'end', accent: 'amber', weight: 'semibold', delay: 1.6 }),
        ],
        0,
        0.7,
      ),
    },
    {
      id: 'step-10-compare',
      title: '完成：五種領口比一比',
      formula: '圓領 < 船型領 < U 領 < 方領 < V 領（由淺到深）',
      action: '把五種領口疊在一起比較。圓領最貼脖子，船型領最寬最淺，U 領和方領比較深，V 領最深。每一種都是改兩個數字：開寬 w 和前降量。',
      why: '無領型的設計，說穿了就是「前後開多寬」加上「前面降多深」。記住這兩個數字，加上後領只降一點點的原則，就能畫出任何領口。',
      proTip: '所有數值都是常用的參考值，依你設計的款式調整。改完領口，一定要量前後領圍長，之後做貼邊、滾邊或接領子，都要用到這個長度。',
      shapes: sequence(
        [
          ...(['round', 'boat', 'u', 'square', 'v'] as Kind[]).flatMap((k) => {
            const v = V[k];
            return [
              path(`s10-${k}`, v.front, 'structure', { accent: k === 'v' || k === 'square' ? 'amber' : 'indigo', strokeWidth: 1.4, duration: 1.0 }),
              text(`s10-n-${k}`, pt(v.fN.x + 1.0, v.fN.y + ({ round: -0.9, boat: 0.9, u: -0.5, square: 0.7, v: 0 } as Record<Kind, number>)[k]), v.spec.name, { anchor: 'start', accent: 'slate', weight: 'semibold', delay: 0.8 }),
            ];
          }),
        ],
        0,
        0.9,
      ),
    },
  ]);

  return {
    viewBox,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '前領寬 / 前領深（原型）', formula: '◎ = B/24 + 3.4；◎ + 0.5', value: `${fmt(g.frontNeckWidth)} / ${fmt(g.frontNeckDepth)} cm` },
      { label: '後領寬（原型）', formula: '◎ + 0.2', value: `${fmt(g.backNeckWidth)} cm` },
      { label: '前肩線長', formula: '開寬後會變短', value: `${fmt(g.frontShoulderLength)} cm` },
      { label: '開寬原則', formula: '前後相同', value: 'w（沿肩線）' },
    ],
    base: [
      path('b-back-neck', origBack, 'structure'),
      path('b-back-sh', L(bSNP, g.backSP), 'structure'),
      path('b-back-cb', L(g.A, pt(0, yBottom)), 'structure'),
      path('b-front-neck', origFront, 'structure'),
      path('b-front-sh', L(fSNP, fSP), 'structure'),
      path('b-front-cf', L(FNP, pt(CFx, yBottom)), 'structure'),
      path('b-bl-b', L(pt(0, g.bustLineY), pt(g.backSP.x + 1, g.bustLineY)), 'construction', { dashArray: DASH }),
    ],
    steps,
  };
}

const lesson: LessonModule = { id: '6-2', paramKeys: ['B', 'BL', 'W'], build };
export default lesson;
