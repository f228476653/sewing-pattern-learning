import type { LessonModule, PatternDraft, PatternShape } from '../types/pattern';
import {
  DASH,
  L,
  computeBodiceGeometry,
  dim,
  fmt,
  path,
  point,
  pt,
  sloperUnderlay,
  text,
  translatePt,
  type Pt,
} from './kit';
import {
  AMBER_FILL,
  INDIGO_FILL,
  backModel,
  dartVee,
  frontModel,
  joinPolys,
  pathOf,
  revPoly,
  waistEdge,
  type WaistDartInfo,
} from './_unit4b';

/**
 * 4-11 切腰線：在腰部切開，上身和下片分開做，接縫長度要一樣
 */
function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const g = computeBodiceGeometry(params);
  const { sideX, sidePoint, bodyWidth: TW, bustLineY: yBL } = g;
  const WL = params.BL;
  const fm = frontModel(g);
  const bm = backModel(g);
  const FDX = 9; // 前片往右移，和後片分開
  const UP = 4; // 高腰：腰圍線上方（設計值）
  const LOW = 4; // 低腰：腰圍線下方（設計值）
  const YS = WL - UP;
  const YL = WL + LOW;
  const F = (p: Pt): Pt => translatePt(p, FDX, 0);
  const FP = (poly: Pt[]): Pt[] => poly.map(F);

  // 褶子在高腰線上的寬度：褶尖到腰圍線等比例縮小
  const at = (d: WaistDartInfo): WaistDartInfo => ({
    ...d,
    w: d.topY < YS ? (d.w * (YS - d.topY)) / (WL - d.topY) : 0,
  });
  const aS = at(fm.a);
  const bS = at(fm.b);
  const dS = at(bm.d);
  const eS = at(bm.e);
  const sideFrac = (YS - yBL) / (WL - yBL);
  const xsF = sideX + fm.halfC * sideFrac; // 前片脇邊在 YS 的位置
  const xsB = sideX - bm.halfC * sideFrac; // 後片脇邊在 YS 的位置
  const xcb = (bm.fWidth * (YS - bm.fTopY)) / (WL - bm.fTopY); // 後中心線在 YS 往前移的量

  // 上身片外框
  const seamFront = waistEdge(TW, xsF, [aS, bS], YS);
  const seamBack = waistEdge(xsB, xcb, [dS, eS], YS);
  const frontUpper = joinPolys(
    fm.neck,
    [g.FNP],
    seamFront,
    [sidePoint],
    revPoly(fm.armLower),
    [g.BP],
    revPoly(fm.armUpper),
    revPoly(fm.shoulder),
  );
  const backUpper = joinPolys(
    bm.neck,
    [g.shoulderDartLeg1, g.E, g.shoulderDartLeg2],
    bm.shoulder.slice(1),
    bm.armhole,
    seamBack.slice(0, 1),
    seamBack,
    [pt(0, g.E.y), g.A],
  );

  // 接縫長度（褶子縫起來以後）
  const lenF = TW - xsF - aS.w - bS.w;
  const lenB = xsB - xcb - dS.w - eS.w;

  // 下片：上緣長度 = 接縫長度（這裡畫成最簡單的長方形，只示範長度）
  const LH = 14; // 下片高度（設計值）
  const lowTop = WL + 7;
  const lowF = [pt(sideX + FDX, lowTop), pt(sideX + FDX + lenF, lowTop), pt(sideX + FDX + lenF, lowTop + LH), pt(sideX + FDX, lowTop + LH)];
  const lowB = [pt(xcb, lowTop), pt(xcb + lenB, lowTop), pt(xcb + lenB, lowTop + LH), pt(xcb, lowTop + LH)];

  const minX = -6;
  const minY = Math.min(g.frontTopY, g.backSNP.y) - 4;
  const width = TW + FDX + 9 - minX;
  const k = width / 63;
  const height = lowTop + LH + 4 - minY;

  const dartFills = (list: Array<[string, WaistDartInfo, number]>, y: number, dx: number, delay0: number): PatternShape[] =>
    list.flatMap(([id, d, i]) => [
      path(`${id}`, dartVee({ ...d, x: d.x + dx }, y), 'dart', {
        accent: 'amber',
        fill: AMBER_FILL,
        delay: delay0 + i * 0.3,
        duration: 0.5,
      }),
    ]);

  return {
    viewBox: { minX, minY, width, height },
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '高腰：腰圍線上方', formula: '設計值', value: `${UP} cm` },
      { label: '低腰：腰圍線下方', formula: '設計值', value: `${LOW} cm` },
      { label: '前片接縫長（褶子縫好後）', formula: '前片寬 − 褶寬', value: `${fmt(lenF)} cm` },
      { label: '後片接縫長（褶子縫好後）', formula: '後片寬 − 褶寬', value: `${fmt(lenB)} cm` },
      { label: '總接縫長（前後各半）', formula: '＝ 下片上緣長度', value: `${fmt(lenF + lenB)} cm` },
    ],
    base: [
      ...sloperUnderlay(g, { part: 'back', prefix: 'bb' }),
      ...sloperUnderlay(g, { part: 'front', prefix: 'bf', dx: FDX }),
    ],
    steps: [
      {
        id: 'step-1-look',
        stepNumber: 1,
        title: '先看原型的腰圍線和腰褶',
        formula: '原型的腰圍線 = 背長的位置',
        action: `原型在腰圍線（背長 ${fmt(WL)} cm）結束，腰褶都收在這條線上。我們把前後片分開擺，前片往右移 ${FDX} cm。這一課要在腰部把衣身切開，上面是上身，下面接另一片布。`,
        why: '腰是身體最細的地方，也是上下身最自然的分界。在這裡切開，可以讓上身貼合，下片自由變化成裙子、下襬或腰間的荷葉邊。',
        proTip: '洋裝、連身裙、腰部有接縫的上衣，都是從這個切腰線開始做的。',
        shapes: [
          path('s1-wl', L(pt(0, WL), F(pt(TW, WL))), 'construction', { accent: 'indigo', dashArray: DASH, duration: 1.2 }),
          ...dartFills(
            [
              ['s1-da', fm.a, 0],
              ['s1-db', fm.b, 1],
            ],
            WL,
            FDX,
            0.6,
          ),
          ...dartFills(
            [
              ['s1-dd', bm.d, 2],
              ['s1-de', bm.e, 3],
            ],
            WL,
            0,
            0.6,
          ),
          text('s1-t', pt(TW / 2 + FDX / 2, WL + 3.4), '腰圍線 WL', { anchor: 'middle', accent: 'indigo', weight: 'semibold', delay: 1.4 }),
        ],
      },
      {
        id: 'step-2-kinds',
        stepNumber: 2,
        title: '腰線可以高、可以低',
        formula: `高腰 = 腰圍線上 ${UP} cm；標準腰 = 腰圍線；低腰 = 腰圍線下 ${LOW} cm（設計值）`,
        action: `切腰線有三種常見的位置：高腰比腰圍線高 ${UP} cm 左右，標準腰就在腰圍線上，低腰比腰圍線低 ${LOW} cm 左右。這一課示範高腰，其他位置的做法也一樣。`,
        why: '高腰讓腿看起來比較長，低腰讓上身看起來比較長。不同的位置改變的是視覺比例，不是做法。這些高度是常用的參考值，實際要依你設計的款式決定。',
        proTip: '低腰的切線比腰圍線還低，上身要往下延長，褶子也要順著延長。對初學者來說，先從標準腰和高腰開始比較容易。',
        shapes: [
          path('s2-hi', L(pt(0, YS), F(pt(TW, YS))), 'construction', { accent: 'amber', dashArray: DASH, duration: 1.0 }),
          path('s2-lo', L(pt(0, YL), F(pt(TW, YL))), 'construction', { accent: 'indigo', dashArray: DASH, delay: 0.9, duration: 1.0 }),
          text('s2-t1', pt(TW + FDX + 1, YS - 0.4), '高腰', { anchor: 'start', accent: 'amber', weight: 'semibold', delay: 0.6 }),
          text('s2-t2', pt(TW + FDX + 1, WL + 0.5), '標準腰', { anchor: 'start', accent: 'slate', weight: 'semibold', delay: 1.0 }),
          text('s2-t3', pt(TW + FDX + 1, YL + 1.3), '低腰', { anchor: 'start', accent: 'indigo', weight: 'semibold', delay: 1.6 }),
        ],
      },
      {
        id: 'step-3-level',
        stepNumber: 3,
        title: '前後片畫在同一個高度',
        formula: `切腰線：前後片都在腰圍線上 ${UP} cm`,
        action: `從脇邊線量起，腰圍線往上 ${UP} cm，在前片和後片都做記號，畫一條水平的切腰線。前片和後片的切腰線在脇邊要在同一個高度。`,
        why: '前後片的脇邊要縫在一起，切腰線在脇邊如果高低不一樣，縫好後腰線會歪向一邊，下片也會一邊長一邊短。從腰圍線往上量同樣的距離，就能保證高度一樣。',
        proTip: `在兩片的脇邊都做上 ${UP} cm 的記號，再用直尺橫著對一次，確認兩個點在同一條水平線上。`,
        shapes: [
          path('s3-line-b', L(pt(xcb, YS), pt(xsB, YS)), 'structure', { accent: 'indigo', duration: 1.1 }),
          path('s3-line-f', L(F(pt(xsF, YS)), F(pt(TW, YS))), 'structure', { accent: 'indigo', delay: 1.0, duration: 1.1 }),
          dim('s3-dim-b', pt(sideX - 2.2, WL), pt(sideX - 2.2, YS), `${UP}`, {
            orientation: 'vertical',
            offset: { dx: -1.0 * k, dy: 0 },
            accent: 'amber',
            delay: 0.5,
          }),
          dim('s3-dim-f', F(pt(sideX + 2.2, WL)), F(pt(sideX + 2.2, YS)), `${UP}`, {
            orientation: 'vertical',
            offset: { dx: 1.0 * k, dy: 0 },
            accent: 'amber',
            delay: 1.4,
          }),
          point('s3-pb', pt(xsB, YS), '', { accent: 'amber', delay: 0.9 }),
          point('s3-pf', F(pt(xsF, YS)), '', { accent: 'amber', delay: 1.9 }),
        ],
      },
      {
        id: 'step-4-darts',
        stepNumber: 4,
        title: '褶子在切腰線處變短、變窄',
        formula: '切腰線處的褶寬 = 褶寬 × (切腰線到褶尖) ÷ (腰圍線到褶尖)',
        action: `腰褶是三角形，離褶尖越近越窄。切腰線比腰圍線高，所以褶子在這裡比較窄：前片 a 褶 ${fmt(aS.w)} cm、b 褶 ${fmt(bS.w)} cm；後片 d 褶 ${fmt(dS.w)} cm、e 褶 ${fmt(eS.w)} cm。褶尖不動，褶線改成連到切腰線。`,
        why: '褶子的兩條褶線是直線，從褶尖往下越開越寬。把褶子在較高的位置截斷，寬度當然變窄。如果硬把腰線上的褶寬畫到切腰線，上身會被收得太緊，穿不下。',
        proTip: '脇邊的腰褶（c）已經包含在脇邊線裡，所以脇邊在切腰線的位置會稍微往外一點點。依比例算出來就可以了，不用另外量。',
        shapes: [
          ...dartFills(
            [
              ['s4-da', aS, 0],
              ['s4-db', bS, 1],
            ],
            YS,
            FDX,
            0,
          ),
          ...dartFills(
            [
              ['s4-dd', dS, 2],
              ['s4-de', eS, 3],
            ],
            YS,
            0,
            0,
          ),
          text('s4-ta', F(pt(aS.x, WL + 1.8)), `${fmt(aS.w)}`, { anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 1.4 }),
          text('s4-tb', F(pt(bS.x, WL + 1.8)), `${fmt(bS.w)}`, { anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 1.6 }),
          text('s4-td', pt(dS.x, WL + 1.8), `${fmt(dS.w)}`, { anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 1.8 }),
          text('s4-te', pt(eS.x, WL + 1.8), `${fmt(eS.w)}`, { anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 2.0 }),
        ],
      },
      {
        id: 'step-5-upper',
        stepNumber: 5,
        title: '描出上身片',
        formula: '上身片 = 切腰線以上的部分',
        action: '沿著切腰線把衣身分成兩部分。切腰線以上的部分就是上身片：描出前上身片和後上身片的外框，褶子畫成 V 形接在切腰線上。切腰線以下的部分不再屬於上身，等一下用另一片布來取代。',
        why: '切開之後，上身片和下片是各自獨立的兩片布，可以用不同的布料、不同的縫份和不同的剪裁。所以每一片都要有完整的外框。',
        proTip: '切開的地方要加縫份。上身片的下緣和下片的上緣各留 1 cm，是最常見的做法。',
        shapes: [
          path('s5-fu', pathOf(FP(frontUpper), true), 'structure', { accent: 'indigo', duration: 2.0 }),
          path('s5-bu', pathOf(backUpper, true), 'structure', { accent: 'indigo', delay: 0.6, duration: 2.0 }),
          text('s5-lf', F(pt((g.BP.x + TW) / 2 - 0.8, yBL - 8.4)), '前上身片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 2.0 }),
          text('s5-lb', pt(8.4, yBL - 8.4), '後上身片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 2.2 }),
        ],
      },
      {
        id: 'step-6-length',
        stepNumber: 6,
        title: '算出接縫長度',
        formula: '接縫長 = 切腰線的寬度 − 褶寬的總和',
        action: `量上身片切腰線的長度，再扣掉褶子的寬。前片：${fmt(TW - xsF)} − ${fmt(aS.w + bS.w)} = ${fmt(lenF)} cm。後片：${fmt(xsB - xcb)} − ${fmt(dS.w + eS.w)} = ${fmt(lenB)} cm。這就是下片上緣要接的長度。`,
        why: '褶子車好以後，那一段布被收起來，切腰線實際縫合的長度會變短。下片要和它縫合，所以必須用「褶子縫好後」的長度，而不是展開時的長度。',
        proTip: '量長度時，尺要沿著切腰線量，遇到褶子 V 形時，直接跳過褶寬（也就是用切腰線兩端的距離去減褶寬）。',
        shapes: [
          dim('s6-df', F(pt(xsF, YS)), F(pt(TW, YS)), `${fmt(TW - xsF)}`, { offset: { dx: 0, dy: 2.8 * k }, accent: 'indigo' }),
          dim('s6-db', pt(xcb, YS), pt(xsB, YS), `${fmt(xsB - xcb)}`, { offset: { dx: 0, dy: 2.8 * k }, accent: 'indigo', delay: 0.5 }),
          text('s6-tf', F(pt((xsF + TW) / 2 + 0.5, YS + 6.2)), `縫好後 ${fmt(lenF)}`, { anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 1.2 }),
          text('s6-tb', pt((xcb + xsB) / 2, YS + 6.2), `縫好後 ${fmt(lenB)}`, { anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 1.6 }),
        ],
      },
      {
        id: 'step-7-lower',
        stepNumber: 7,
        title: '畫下片，上緣和接縫一樣長',
        formula: '下片上緣長 = 上身片接縫長',
        action: `下片可以是裙子或下襬。先畫一個長方形，上緣的長度就是剛才算的接縫長：前片 ${fmt(lenF)} cm、後片 ${fmt(lenB)} cm。下緣要多寬、多長，依款式決定，例如直筒、A 字襬（見 4-9）或抽褶。`,
        why: '兩片要縫在一起，最重要的是縫合的那一條邊一樣長，這條邊的形狀倒是不用一樣。只要上緣的長度對了，下片的其他部分怎麼設計，都不會影響和上身的接合。',
        proTip: '如果下片是抽褶的，上緣要比接縫長更長（例如 1.5 倍），縫合時再把多的量均勻抽縮掉。這和「長度一致」不衝突：抽褶後的長度才是接縫長。',
        shapes: [
          path('s7-lf', pathOf(lowF, true), 'structure', { accent: 'indigo', duration: 1.4, fill: INDIGO_FILL }),
          path('s7-lb', pathOf(lowB, true), 'structure', { accent: 'indigo', delay: 0.6, duration: 1.4, fill: INDIGO_FILL }),
          dim('s7-df', lowF[0], lowF[1], `${fmt(lenF)}`, { offset: { dx: 0, dy: -1.8 * k }, accent: 'amber', delay: 1.4 }),
          dim('s7-db', lowB[0], lowB[1], `${fmt(lenB)}`, { offset: { dx: 0, dy: -1.8 * k }, accent: 'amber', delay: 1.8 }),
        ],
      },
      {
        id: 'step-8-notch',
        stepNumber: 8,
        title: '加上對合記號',
        formula: '記號：脇邊、前中心、後中心、褶位',
        action: '在上身片的切腰線上做記號：前中心、脇邊、後中心，還有每一個褶子的中心。下片的上緣也在對應的位置做同樣的記號，縫的時候一對一對對起來。',
        why: '下片的上緣是一條沒有褶子的直線，上身片的切腰線有褶子。沒有記號，兩邊很容易對歪，縫好後一邊緊一邊鬆。記號就是用來分配布量的。',
        proTip: '下片上的褶位記號，是從上身片「縫好褶子之後」量過去的位置，不是展開時的位置。這一點最容易搞錯。',
        shapes: [
          ...([
            [F(pt(xsF, YS)), 'f0'],
            [F(pt(TW, YS)), 'f1'],
            [pt(xsB, YS), 'b0'],
            [pt(xcb, YS), 'b1'],
          ] as Array<[Pt, string]>).map(([p, id], i) =>
            path(`s8-n${id}`, L(p, pt(p.x, p.y - 1.1)), 'structure', { accent: 'amber', strokeWidth: 1.6, delay: i * 0.3, duration: 0.3 }),
          ),
          ...([
            [lowF[0], 'f0'],
            [lowF[1], 'f1'],
            [lowB[1], 'b0'],
            [lowB[0], 'b1'],
          ] as Array<[Pt, string]>).map(([p, id], i) =>
            path(`s8-m${id}`, L(p, pt(p.x, p.y + 1.1)), 'structure', { accent: 'amber', strokeWidth: 1.6, delay: 1.2 + i * 0.3, duration: 0.3 }),
          ),
          text('s8-t', pt(TW / 2 + FDX / 2, lowTop - 2.2), '兩邊的記號要一對一', { anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 2.6 }),
        ],
      },
      {
        id: 'step-9-finish',
        stepNumber: 9,
        title: '完成：上身片與下片',
        formula: '四片：前上身片、後上身片、前下片、後下片',
        action: '描出完成的四片外框。檢查：前後切腰線在脇邊同高；上身片接縫長（褶子縫好後）和下片上緣長度相同；兩邊都有記號。',
        why: '這三個檢查通過，縫好後腰線才會是水平的一圈，不會歪，也不會有一邊鬆一邊緊。',
        proTip: '高腰款上身片很短，穿起來的胸圍和腰圍位置也會改變，試穿時要特別確認褶尖到胸圍線的距離，太近會讓胸部看起來被壓住。',
        shapes: [
          path('s9-fu', pathOf(FP(frontUpper), true), 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.0 }),
          path('s9-bu', pathOf(backUpper, true), 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 0.3, duration: 2.0 }),
          path('s9-lf', pathOf(lowF, true), 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 0.6, duration: 1.6 }),
          path('s9-lb', pathOf(lowB, true), 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 0.9, duration: 1.6 }),
          text('s9-t1', F(pt((g.BP.x + TW) / 2 - 0.8, yBL - 8.4)), '前上身片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 2.4 }),
          text('s9-t2', pt(8.4, yBL - 8.4), '後上身片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 2.6 }),
          text('s9-t3', pt(sideX + FDX + lenF / 2, lowTop + LH / 2 + 0.5), '前下片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 2.8 }),
          text('s9-t4', pt(xcb + lenB / 2, lowTop + LH / 2 + 0.5), '後下片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 3.0 }),
        ],
      },
    ],
  };
}

const lesson: LessonModule = { id: '4-11', paramKeys: ['B', 'BL', 'W'], build };
export default lesson;
