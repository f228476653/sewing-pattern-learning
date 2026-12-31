import type { LessonModule, PatternDraft } from '../types/pattern';
import {
  DASH,
  computeBodiceGeometry,
  dim,
  dist,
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
  backPanel,
  backShoulderDart,
  bbox,
  frontModel,
  frontPanel,
  pathOf,
  polyLen,
  shiftPoly,
} from './_unit4b';

/**
 * 4-14 派內爾線（panel line）：肩線經 BP 垂直貫穿到下襬的縱向剪接線
 */
function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const g = computeBodiceGeometry(params);
  const { BP, bodyWidth: TW, sideX } = g;
  const WL = params.BL;
  const fm = frontModel(g);
  const bm = backModel(g);
  const sd = backShoulderDart(g);
  const GAP = 2.5;

  // 前片：起點取肩線中點；腰褶 a、b 合併成剪接褶
  const sQ = polyLen(fm.shoulder) / 2;
  const wpF = fm.a.w + fm.b.w;
  const fp = frontPanel(g, fm, sQ, wpF, 3);
  const th = fp.th;
  const gapShoulder = dist(fp.Q, fp.Qr);
  // 後片：褶線就是剪接線的上半段；腰褶 d、e 合併
  const wpB = bm.d.w + bm.e.w;
  const bp = backPanel(g, bm, wpB, 3);

  // 前片整個往右移，讓四片分開後不重疊
  const backBox = bbox([bp.centerOutline, bp.sideOutline]);
  const frontBox = bbox([fp.centerOutline, fp.sideOutline, fp.sectorAfter]);
  const FDX = Math.ceil(backBox.maxX - frontBox.minX + 2 * GAP + 4);
  const F = (p: Pt): Pt => translatePt(p, FDX, 0);
  const FP = (poly: Pt[]): Pt[] => poly.map(F);

  const minX = -5;
  const minY = Math.min(g.backSNP.y, g.frontTopY) - 4;
  const width = TW + FDX + 9 - minX;
  const k = width / 63;

  const lenRef = (n: number): string => fmt(n, 1);

  return {
    viewBox: { minX, minY, width, height: WL - minY + 5 },
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '剪接線起點（前）', formula: '肩線中點（常用參考值）', value: `離 SNP ${fmt(sQ)} cm` },
      { label: '胸褶角度（轉到肩線）', formula: 'B/4 − 2.5', value: `${fmt(th)}°` },
      { label: '前剪接褶（腰 a + b）', formula: 'a + b', value: `${fmt(wpF)} cm` },
      { label: '後剪接褶（腰 d + e）', formula: 'd + e', value: `${fmt(wpB)} cm` },
      { label: '前剪接線長（中片／脇片）', formula: '差很小', value: `${lenRef(fp.lenC)} ／ ${lenRef(fp.lenS)} cm` },
      { label: '後剪接線長（中片／脇片）', formula: '差很小', value: `${lenRef(bp.lenC)} ／ ${lenRef(bp.lenS)} cm` },
    ],
    base: [
      ...sloperUnderlay(g, { part: 'back', prefix: 'bb' }),
      ...sloperUnderlay(g, { part: 'front', prefix: 'bf', dx: FDX }),
    ],
    steps: [
      {
        id: 'step-1-what',
        stepNumber: 1,
        title: '認識派內爾線',
        formula: '派內爾線 = 由肩線往下貫穿到下襬的縱向剪接線',
        action: '派內爾線（panel line，也叫縱向剪接線）把衣身從上到下切成幾片。這一課做四片：前片分成前中片和前脇片，後片分成後中片和後脇片。前面的線經過 BP，後面的線經過肩胛骨的褶尖。',
        why: '胸褶、肩褶和腰褶都是為了讓布貼合身體的曲線。剪接線如果剛好穿過這些褶子的尖端，褶子就能全部收進縫線裡，衣服表面看不到褶子，只看到一條好看的線條。',
        proTip: '派內爾線有兩種：從肩線出發的叫肩線派內爾，從袖襱出發的叫公主線（見 4-15）。這一課練的是肩線出發的版本。這一課的「下襬」就是原型的腰圍線，要往下延長的話，把剪接線順著延長即可。',
        shapes: [
          path('s1-f', pathOf([F(fp.Q), F(BP), F(pt(BP.x, WL))]), 'construction', { accent: 'indigo', dashArray: DASH, duration: 1.2 }),
          path('s1-b', pathOf([sd.mid, sd.E, pt(sd.E.x, WL)]), 'construction', { accent: 'indigo', dashArray: DASH, delay: 1.0, duration: 1.2 }),
          text('s1-tf', F(pt(BP.x + 5.2, WL - 3)), '前', { anchor: 'middle', accent: 'indigo', weight: 'semibold', delay: 1.4 }),
          text('s1-tb', pt(sd.E.x + 3.4, WL - 3), '後', { anchor: 'middle', accent: 'indigo', weight: 'semibold', delay: 2.0 }),
        ],
      },
      {
        id: 'step-2-front-line',
        stepNumber: 2,
        title: '前片：從肩線中點連到 BP',
        formula: 'Q：肩線中點（常用參考值）→ BP → 腰線',
        action: `量出前肩線的中點，離 SNP ${fmt(sQ)} cm，做記號 Q。把 Q 和 BP 用直線連起來，再從 BP 垂直往下畫到腰線。這就是前片的派內爾線。`,
        why: '剪接線一定要穿過 BP，因為胸褶的尖端就在 BP。BP 正上方的肩線位置離領圍太近，剪接線會貼著領口，不好看。所以常取肩線中點當起點，線會從肩線稍微斜向 BP。',
        proTip: 'Q 的位置可以依款式往領圍或袖襱移動一些，這是設計值。只要線還穿過 BP，胸褶就能被吸收。',
        shapes: [
          path('s2-line', pathOf([F(fp.Q), F(BP), F(pt(BP.x, WL))]), 'construction', { accent: 'indigo', dashArray: DASH, duration: 1.4 }),
          point('s2-q', F(fp.Q), 'Q', { labelOffset: { dx: 0.4 * k, dy: -0.9 * k }, delay: 0.2 }),
          dim('s2-dim', F(g.frontSNP), F(fp.Q), `${fmt(sQ)}`, { orientation: 'aligned', offset: { dx: 0, dy: -1.6 * k }, accent: 'amber', delay: 1.2 }),
        ],
      },
      {
        id: 'step-3-waist',
        stepNumber: 3,
        title: '前片：把腰褶併進剪接線',
        formula: `剪接褶 = 腰褶 a + b = ${fmt(fm.a.w)} + ${fmt(fm.b.w)} = ${fmt(wpF)} cm`,
        action: `原型前片的腰褶 a 是 ${fmt(fm.a.w)} cm，b 是 ${fmt(fm.b.w)} cm，加起來 ${fmt(wpF)} cm。把這個量平均分在剪接線的兩邊：在腰線上，從剪接線往左、右各量 ${fmt(wpF / 2)} cm，得到 Wl 和 Wr。BP 分別連到 Wl 和 Wr。`,
        why: '剪接線在腰部要分成兩條線，兩片各取一邊。這兩條線之間的寬度，就是腰部被收掉的量。把 a、b 的量併進來，腰部才會有原型一樣的收腰效果。',
        proTip: '把 b 褶併進剪接線，是常用的分配方式（設計值）。也有人把 b 的量留在脇邊，做成脇邊線的內縮，總收腰量一樣就好。',
        shapes: [
          path('s3-r', pathOf([F(BP), F(fp.Wr)]), 'construction', { accent: 'indigo', dashArray: DASH, duration: 0.9 }),
          path('s3-l', pathOf([F(BP), F(fp.Wl)]), 'construction', { accent: 'indigo', dashArray: DASH, delay: 0.8, duration: 0.9 }),
          point('s3-wl', F(fp.Wl), '', { accent: 'amber', delay: 1.4 }),
          point('s3-wr', F(fp.Wr), '', { accent: 'amber', delay: 1.6 }),
          text('s3-twl', F(pt(fp.Wl.x - 0.5, fp.Wl.y + 1.6 * k)), 'Wl', { anchor: 'end', accent: 'amber', weight: 'semibold', delay: 1.6 }),
          text('s3-twr', F(pt(fp.Wr.x + 0.5, fp.Wr.y + 1.6 * k)), 'Wr', { anchor: 'start', accent: 'amber', weight: 'semibold', delay: 1.8 }),
          dim('s3-dim', F(fp.Wl), F(fp.Wr), `${fmt(wpF)}`, { offset: { dx: 0, dy: 3.0 * k }, accent: 'amber', delay: 2.0 }),
        ],
      },
      {
        id: 'step-4-piece',
        stepNumber: 4,
        title: '前片：找出要轉動的那一片',
        formula: '範圍：Q–BP 線以左，到上褶線為止',
        action: '剪接線把前片分成兩邊。看塗色的這一片：它在剪接線左邊，上面是一段肩線和整個袖襱上段，下面到胸褶的上褶線為止。這一片要繞著 BP 轉。',
        why: '袖襱上的胸褶要關起來，上褶線就得轉向下褶線。這一片就是上褶線上面的那塊布，轉它，褶子就合起來，缺口會出現在剪接線的肩線端。',
        proTip: '這一片包含一段肩線，轉動後肩線會多一個轉折。後面會在剪接線上處理它。',
        shapes: [
          path('s4-piece', pathOf(FP(fp.sectorBefore), true), 'dart', { transient: true, accent: 'indigo', duration: 1.6, fill: INDIGO_FILL }),
          text('s4-pivot', F(pt(BP.x + 0.8, BP.y + 1.9)), '圓心 BP', { anchor: 'start', accent: 'amber', weight: 'semibold', delay: 1.2 }),
        ],
      },
      {
        id: 'step-5-rotate',
        stepNumber: 5,
        title: '前片：轉動，把胸褶轉到肩線',
        formula: `轉動角度 = 胸褶角度 ${fmt(th)}°（逆時針）`,
        action: `壓住 BP，把這一片逆時針轉 ${fmt(th)}°，袖襱上的胸褶就關起來了。Q 點被帶到 Qʹ，剪接線在肩線上張開一個缺口，寬約 ${fmt(gapShoulder)} cm。`,
        why: '胸褶的量沒有消失，只是從袖襱搬到了剪接線上。縫合時，前脇片的剪接線要去配前中片的剪接線，這個缺口就會被收起來，布就被塑成包住胸部的立體形狀。',
        proTip: '轉完袖襱要是連續的弧線。如果轉動時圓心 BP 沒壓好，袖襱會多出一個小台階。',
        shapes: [
          path('s5-piece', pathOf(FP(fp.sectorAfter), true), 'dart', {
            transient: true,
            accent: 'indigo',
            duration: 2.2,
            fill: INDIGO_FILL,
            motion: { kind: 'rotate', cx: F(BP).x, cy: F(BP).y, fromDeg: th },
          }),
          path('s5-gap', pathOf(FP([fp.Q, BP, fp.Qr]), true), 'dart', { transient: true, accent: 'amber', delay: 2.5, duration: 0.8, fill: AMBER_FILL }),
          point('s5-qr', F(fp.Qr), 'Qʹ', { labelOffset: { dx: -0.4, dy: -1.8 }, anchor: 'end', delay: 3.0 }),
        ],
      },
      {
        id: 'step-6-front-seam',
        stepNumber: 6,
        title: '前片：描出圓順的剪接線',
        formula: '前中片的邊 ≈ 前脇片的邊（差很小，吃勢處理）',
        action: `把剪接線描成圓順的曲線，BP 的轉角磨圓。前中片的剪接線是 Q → BP → Wr，前脇片的是 Qʹ → BP → Wl。量一下：前中片 ${lenRef(fp.lenC)} cm，前脇片 ${lenRef(fp.lenS)} cm，差 ${fmt(Math.abs(fp.lenC - fp.lenS), 1)} cm。`,
        why: '兩條邊要縫在一起，一定要等長。前脇片的線在 BP 有一個彎，前中片的線是直一點的，縫的時候直的去配彎的，彎出來的量就是胸部的立體量。BP 磨圓，是為了不要在胸前縫出一個尖角。',
        proTip: '磨圓的半徑約 3～5 cm，兩片要用同樣的半徑。轉彎磨圓之後，兩條邊會差一點點。差很小時（約 0.5 cm 內），縫合時把較長的一邊均勻吃進去就好；差太多就回頭檢查線有沒有畫歪。',
        shapes: [
          path('s6-c', pathOf(FP(fp.seamC)), 'structure', { accent: 'indigo', duration: 1.4 }),
          path('s6-s', pathOf(FP(fp.seamS)), 'structure', { accent: 'amber', delay: 1.2, duration: 1.4 }),
          text('s6-tc', F(pt(BP.x + 4.2, BP.y + 8)), `前中片 ${lenRef(fp.lenC)}`, { anchor: 'middle', accent: 'indigo', weight: 'semibold', delay: 2.2 }),
          text('s6-ts', F(pt(BP.x - 7.8, BP.y + 12)), `前脇片 ${lenRef(fp.lenS)}`, { anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 2.6 }),
        ],
      },
      {
        id: 'step-7-back-line',
        stepNumber: 7,
        title: '後片：把肩褶的兩條褶線當成剪接線',
        formula: `剪接線：褶線 → E → 腰線；剪接褶 = d + e = ${fmt(wpB)} cm`,
        action: `後片的剪接線穿過肩褶的褶尖 E，向下垂直到腰線。肩褶的兩條褶線就是剪接線的上半段，各長 ${fmt(sd.legLen)} cm。腰褶 d（${fmt(bm.d.w)} cm）和 e（${fmt(bm.e.w)} cm）併在一起共 ${fmt(wpB)} cm，在腰線上左右各量 ${fmt(wpB / 2)} cm。`,
        why: '後片的肩褶尖端 E 在肩胛骨的位置。剪接線通過它，肩褶就不用另外車，直接變成縫線的一部分。兩條褶線一樣長，兩片縫合時才會剛好對上。',
        proTip: '後片的 f 褶（後中心線）和脇邊的 c 褶不動，原樣留著。如果覺得後腰收得太緊，可以把 d 的一部分留在脇邊分配。',
        shapes: [
          path('s7-up', pathOf([sd.leg1, sd.E, sd.leg2]), 'dart', { accent: 'amber', duration: 1.0, fill: AMBER_FILL }),
          path('s7-l', pathOf([sd.E, bp.Wl]), 'construction', { accent: 'indigo', dashArray: DASH, delay: 0.8, duration: 0.9 }),
          path('s7-r', pathOf([sd.E, bp.Wr]), 'construction', { accent: 'indigo', dashArray: DASH, delay: 1.4, duration: 0.9 }),
          point('s7-e', sd.E, 'E', { labelOffset: { dx: -0.7, dy: 0.6 }, anchor: 'end', delay: 0.6 }),
          dim('s7-dim', bp.Wl, bp.Wr, `${fmt(wpB)}`, { offset: { dx: 0, dy: 2.4 * k }, accent: 'amber', delay: 2.0 }),
        ],
      },
      {
        id: 'step-8-back-seam',
        stepNumber: 8,
        title: '後片：描出圓順的剪接線',
        formula: '後中片的邊 ≈ 後脇片的邊（差很小，吃勢處理）',
        action: `把後片的剪接線描成圓順的曲線，E 的轉角磨圓。後中片的剪接線是褶線 → E → Wl，後脇片是褶線 → E → Wr。量一下：後中片 ${lenRef(bp.lenC)} cm，後脇片 ${lenRef(bp.lenS)} cm，差 ${fmt(Math.abs(bp.lenC - bp.lenS), 1)} cm。`,
        why: '後片的剪接線有一小段彎度，是為了順著肩胛骨的凸出。兩條邊的長度要幾乎一樣，縫起來才會平順，不會有一邊多出一塊布。',
        proTip: '肩線在剪接線的位置有一個缺口（原本的肩褶寬），縫合時它會被收進縫裡。肩線全長要再和前肩線比對一次。',
        shapes: [
          path('s8-c', pathOf(bp.seamC), 'structure', { accent: 'indigo', duration: 1.4 }),
          path('s8-s', pathOf(bp.seamS), 'structure', { accent: 'amber', delay: 1.2, duration: 1.4 }),
          text('s8-tc', pt(bp.Wl.x - 2.2, WL - 12), `後中片 ${lenRef(bp.lenC)}`, { anchor: 'middle', accent: 'indigo', weight: 'semibold', delay: 2.2 }),
          text('s8-ts', pt(bp.Wr.x + 5.2, WL - 8), `後脇片 ${lenRef(bp.lenS)}`, { anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 2.6 }),
        ],
      },
      {
        id: 'step-9-finish',
        stepNumber: 9,
        title: '完成：四片',
        formula: '前中片、前脇片、後中片、後脇片',
        action: '把四片分開描出外框。前脇片的袖襱已經沒有胸褶，後片的肩褶也消失了，腰部的收腰量都在剪接線裡。縫合時從剪接線的上下兩端對起，記得在 BP 和 E 做對合記號。',
        why: '四片比整片多了縫份，但每一片都小，容易調整合身度，也可以用不同的布料做出款式變化。這就是派內爾線在成衣上常見的原因。',
        proTip: '整理順序：先確認前後剪接線各自等長，再比對肩線和脇邊線的長度，最後才加縫份。縫份加在剪接線和外緣線上。',
        shapes: [
          path('s9-fc', pathOf(FP(fp.centerOutline), true), 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.0 }),
          path('s9-fs', pathOf(FP(shiftPoly(fp.sideOutline, -GAP, 0)), true), 'structure', {
            accent: 'indigo',
            strokeWidth: 1.4,
            delay: 0.4,
            duration: 2.0,
            motion: { kind: 'translate', fromDx: GAP, fromDy: 0 },
          }),
          path('s9-bc', pathOf(bp.centerOutline, true), 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 0.8, duration: 2.0 }),
          path('s9-bs', pathOf(shiftPoly(bp.sideOutline, GAP, 0), true), 'structure', {
            accent: 'indigo',
            strokeWidth: 1.4,
            delay: 1.2,
            duration: 2.0,
            motion: { kind: 'translate', fromDx: -GAP, fromDy: 0 },
          }),
          text('s9-t1', F(pt(BP.x + 5.2, BP.y + 6)), '前中片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 2.4 }),
          text('s9-t2', F(pt(sideX + 4 - GAP, BP.y + 12)), '前脇片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 2.6 }),
          text('s9-t3', pt(3.3, (g.E.y + WL) / 2 + 2), '後中片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 2.8 }),
          text('s9-t4', pt(sideX - 6 + GAP, WL - 6), '後脇片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 3.0 }),
        ],
      },
    ],
  };
}

const lesson: LessonModule = { id: '4-14', paramKeys: ['B', 'BL', 'W'], build };
export default lesson;
