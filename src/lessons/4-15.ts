import type { LessonModule, PatternDraft, PatternShape } from '../types/pattern';
import {
  DASH,
  DASH_FINE,
  L,
  computeBodiceGeometry,
  dim,
  dist,
  fmt,
  path,
  point,
  pt,
  sloperUnderlay,
  text,
  type Pt,
} from './kit';
import {
  AMBER_FILL,
  INDIGO_FILL,
  bbox,
  bboxCenter,
  frontModel,
  frontPanel,
  notchAt,
  pathOf,
  pointAndDirAt,
  polyLen,
  shiftPoly,
} from './_unit4b';

/**
 * 4-15 公主線（princess line）：由袖襱經 BP 到下襬的縱向剪接線
 */
function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const g = computeBodiceGeometry(params);
  const { BP, bodyWidth: TW, sideX } = g;
  const WL = params.BL;
  const fm = frontModel(g);
  const GAP = 3;

  // 袖襱剪接點 Ap：取袖襱上段（肩點到上褶線端點）的中間（設計值）
  const armLen = polyLen(fm.armUpper);
  const sAp = armLen * 0.5;
  const shLen = polyLen(fm.shoulder);
  const wp = fm.a.w + fm.b.w;
  const fp = frontPanel(g, fm, shLen + sAp, wp, 4);
  const Ap = fp.Q;
  const Apr = fp.Qr;
  const th = fp.th;
  const gap = dist(Ap, Apr);

  // 剪接線和袖襱的夾角
  const { dir: armDir } = pointAndDirAt(fm.armUpper, sAp);
  const tUp = pt(-armDir.x, -armDir.y); // 沿袖襱往肩點的方向
  const seamDir = pt((BP.x - Ap.x) / dist(Ap, BP), (BP.y - Ap.y) / dist(Ap, BP));
  const angC = (Math.acos(Math.max(-1, Math.min(1, tUp.x * seamDir.x + tUp.y * seamDir.y))) * 180) / Math.PI;
  const angS = 180 - angC;

  const lenDiff = Math.abs(fp.lenC - fp.lenS);
  const longer = fp.lenC >= fp.lenS ? '前中片' : '前脇片';

  // 對合記號：兩片從 Ap 量起，距離相同
  const dAB = dist(Ap, BP);
  const dBW = dist(BP, fp.Wr);
  const notchS = [dAB * 0.5, dAB, dAB + dBW * 0.5];
  const ctrC = bboxCenter(fp.centerOutline);
  const ctrS = bboxCenter(fp.sideOutline);
  const notchShapes = (prefix: string, seam: Pt[], inward: Pt, dx: number, delay: number): PatternShape[] =>
    notchS.map((s, i) => {
      const [a, b] = notchAt(seam, s, inward, 1.0);
      return path(`${prefix}${i}`, L(pt(a.x + dx, a.y), pt(b.x + dx, b.y)), 'structure', {
        accent: 'amber',
        strokeWidth: 1.6,
        delay: delay + i * 0.25,
        duration: 0.3,
      });
    });

  const box = bbox([fp.centerOutline, shiftPoly(fp.sideOutline, -GAP, 0), fp.sectorAfter]);
  const minX = Math.min(box.minX - 4, sideX - 6);
  const minY = g.frontTopY - 4;
  const width = TW + 9 - minX;
  const k = width / 63;

  return {
    viewBox: { minX, minY, width, height: WL - minY + 5 },
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '袖襱剪接點 Ap', formula: '袖襱上段的中間（設計值）', value: `離肩點 ${fmt(sAp)} cm` },
      { label: '胸褶角度（轉到剪接線）', formula: 'B/4 − 2.5', value: `${fmt(th)}°` },
      { label: '剪接線缺口（袖襱端）', formula: '角度不變、離 BP 較遠', value: `${fmt(gap)} cm` },
      { label: '腰部剪接褶', formula: '腰褶 a + b', value: `${fmt(wp)} cm` },
      { label: '剪接線長（中片／脇片）', formula: '差很小', value: `${fmt(fp.lenC)} ／ ${fmt(fp.lenS)} cm` },
    ],
    base: sloperUnderlay(g, { part: 'front' }),
    steps: [
      {
        id: 'step-1-what',
        stepNumber: 1,
        title: '認識公主線',
        formula: '公主線 = 從袖襱出發，經過 BP，到下襬的縱向剪接線',
        action: '公主線是最有名的縱向剪接線：從袖襱出發，穿過 BP，往下一路到下襬。它和上一課的派內爾線很像，差別在起點：派內爾線從肩線出發，公主線從袖襱出發。',
        why: '公主線從袖襱開始，胸部的立體量和腰部的收腰量都集中在同一條線上，線條很長，最能做出曲線感。洋裝和合身外套特別常用。',
        proTip: '起點不同，味道就不同：袖襱公主線的剪接線離手臂比較近，看起來比較修長；肩線的則比較貼近前中心。',
        shapes: [
          path('s1-arm', pathOf(fm.armUpper), 'structure', { accent: 'amber', duration: 1.4 }),
          text('s1-t', pt(g.frontSP.x - 3.2, g.frontSP.y + 7), '袖襱上段', { anchor: 'end', accent: 'amber', weight: 'semibold', delay: 1.2 }),
        ],
      },
      {
        id: 'step-2-ap',
        stepNumber: 2,
        title: '選袖襱剪接點 Ap',
        formula: 'Ap：袖襱上段的中間（設計值）',
        action: `在袖襱上段（肩點到胸褶上褶線端點，長 ${fmt(armLen)} cm）取中間，離肩點 ${fmt(sAp)} cm，做記號 Ap。這就是剪接線在袖襱上的起點。`,
        why: 'Ap 太靠近肩點，剪接線會變得很長、很斜；太靠近胸褶，剪接線就太短，立體感不夠。取中間是常見的折衷位置，但它是設計值，可以依款式往上或往下調整。',
        proTip: '往上移 Ap，胸褶會轉到比較高的地方，缺口比較大；往下移則缺口小。一般不要低於胸褶的上褶線端點。',
        shapes: [
          point('s2-ap', Ap, 'Ap', { labelOffset: { dx: -0.7, dy: -0.4 }, anchor: 'end', delay: 0.6 }),
          dim('s2-dim', g.frontSP, Ap, `${fmt(sAp)}`, { orientation: 'aligned', offset: { dx: -1.6 * k, dy: 0 }, accent: 'amber', delay: 1.0 }),
        ],
      },
      {
        id: 'step-3-line',
        stepNumber: 3,
        title: '連線：Ap → BP → 腰線',
        formula: `剪接褶 = 腰褶 a + b = ${fmt(fm.a.w)} + ${fmt(fm.b.w)} = ${fmt(wp)} cm`,
        action: `把 Ap 和 BP 連起來，再從 BP 往下畫到腰線。腰線上以剪接線為中心，左右各量 ${fmt(wp / 2)} cm（a、b 兩個腰褶合起來共 ${fmt(wp)} cm），得到 Wl 和 Wr，BP 分別連到這兩點。`,
        why: '剪接線穿過 BP，胸褶才能被吸收；腰部的收腰量則由 Wl 到 Wr 的寬度決定。兩個腰褶併進來，腰部收腰的量就和原型一樣，不會多也不會少。',
        proTip: '腰褶併進剪接線是常用的分配方式（設計值）。如果想讓脇邊也收一點，可以把 b 褶的量留一部分在脇邊，總量一樣就好。',
        shapes: [
          path('s3-a', pathOf([Ap, BP]), 'construction', { accent: 'indigo', dashArray: DASH, duration: 1.0 }),
          path('s3-r', pathOf([BP, fp.Wr]), 'construction', { accent: 'indigo', dashArray: DASH, delay: 0.9, duration: 0.9 }),
          path('s3-l', pathOf([BP, fp.Wl]), 'construction', { accent: 'indigo', dashArray: DASH, delay: 1.5, duration: 0.9 }),
          point('s3-wl', fp.Wl, '', { accent: 'amber', delay: 2.0 }),
          point('s3-wr', fp.Wr, '', { accent: 'amber', delay: 2.2 }),
          text('s3-twl', pt(fp.Wl.x - 0.5, fp.Wl.y + 1.6 * k), 'Wl', { anchor: 'end', accent: 'amber', weight: 'semibold', delay: 2.2 }),
          text('s3-twr', pt(fp.Wr.x + 0.5, fp.Wr.y + 1.6 * k), 'Wr', { anchor: 'start', accent: 'amber', weight: 'semibold', delay: 2.4 }),
          dim('s3-dim', fp.Wl, fp.Wr, `${fmt(wp)}`, { offset: { dx: 0, dy: 3.0 * k }, accent: 'amber', delay: 2.6 }),
        ],
      },
      {
        id: 'step-4-angle',
        stepNumber: 4,
        title: '檢查剪接線與袖襱的夾角',
        formula: '前中片的角 + 前脇片的角 = 180°',
        action: `剪接線在 Ap 把袖襱分成兩邊。前中片這一角是 ${fmt(angC, 0)}°，前脇片那一角是 ${fmt(angS, 0)}°，加起來 180°。脇片的角比較尖，是袖襱公主線的特徵。`,
        why: '剪接線從袖襱斜向下通到 BP，所以前脇片在 Ap 會是一個尖角，前中片則是鈍角。尖角是袖襱公主線的特徵，不是畫錯。但是角越尖，縫份越難處理，所以選 Ap 的位置時要把它考慮進去。',
        proTip: '車到尖角時，縫份要斜剪掉一小角，翻出來才不會頂出一個凸點。如果覺得角太尖、不好縫，可以改用肩線出發的派內爾線（4-14），夾角會大得多。',
        shapes: [
          path('s4-tan', L(pt(Ap.x + tUp.x * 3.2, Ap.y + tUp.y * 3.2), pt(Ap.x - tUp.x * 3.2, Ap.y - tUp.y * 3.2)), 'construction', {
            transient: true,
            accent: 'amber',
            dashArray: DASH_FINE,
            duration: 0.8,
          }),
          text('s4-tc', pt(Ap.x + 3.8, Ap.y - 1.6), `前中片 ${fmt(angC, 0)}°`, { anchor: 'start', accent: 'indigo', weight: 'semibold', delay: 0.8 }),
          text('s4-ts', pt(Ap.x - 1.2, Ap.y + 4.8), `前脇片 ${fmt(angS, 0)}°`, { anchor: 'end', accent: 'amber', weight: 'semibold', delay: 1.2 }),
        ],
      },
      {
        id: 'step-5-piece',
        stepNumber: 5,
        title: '找出要轉動的那一片',
        formula: '範圍：Ap–BP 線以左，到上褶線為止',
        action: '看塗色的這一片：它夾在剪接線 Ap–BP 和胸褶的上褶線之間，是袖襱上段的下半截。把它繞著 BP 轉，胸褶就關起來。',
        why: '胸褶要關起來，上褶線得轉向下褶線。這一片剛好是上褶線上面、剪接線左邊的那塊布，轉它，缺口就會移到剪接線的袖襱端。',
        proTip: '這一片比派內爾線那一課小很多，因為 Ap 離胸褶近。轉動時用錐子壓住 BP 會比較穩。',
        shapes: [
          path('s5-piece', pathOf(fp.sectorBefore, true), 'dart', { transient: true, accent: 'indigo', duration: 1.5, fill: INDIGO_FILL }),
          text('s5-pivot', pt(BP.x + 0.8, BP.y + 1.9), '圓心 BP', { anchor: 'start', accent: 'amber', weight: 'semibold', delay: 1.2 }),
        ],
      },
      {
        id: 'step-6-rotate',
        stepNumber: 6,
        title: '逆時針轉動，關起胸褶',
        formula: `轉動角度 = 胸褶角度 ${fmt(th)}°`,
        action: `壓住 BP，把這一片逆時針轉 ${fmt(th)}°，袖襱上的胸褶就合起來了。Ap 被轉到 Apʹ，剪接線在袖襱端張開一個缺口，寬約 ${fmt(gap)} cm。`,
        why: '胸褶的量沒有消失，只是搬到了公主線的起點。縫合時，前脇片的 Ap–BP 要去配前中片的 Ap–BP，這個缺口就被收起來，布被塑成包住胸部的形狀。',
        proTip: '袖襱轉完要是連續的弧線。上段是前中片的，下段是前脇片的，縫好以後才會接成一條線。',
        shapes: [
          path('s6-piece', pathOf(fp.sectorAfter, true), 'dart', {
            transient: true,
            accent: 'indigo',
            duration: 2.2,
            fill: INDIGO_FILL,
            motion: { kind: 'rotate', cx: BP.x, cy: BP.y, fromDeg: th },
          }),
          path('s6-gap', pathOf([Ap, BP, Apr], true), 'dart', { transient: true, accent: 'amber', delay: 2.5, duration: 0.8, fill: AMBER_FILL }),
          point('s6-apr', Apr, 'Apʹ', { labelOffset: { dx: -0.7, dy: 0.6 }, anchor: 'end', delay: 3.0 }),
        ],
      },
      {
        id: 'step-7-curve',
        stepNumber: 7,
        title: '描出圓順的剪接線',
        formula: '曲線要通過 Ap、BP、Wr（中片）與 Apʹ、BP、Wl（脇片）',
        action: `把兩片的剪接線描成圓順的曲線，BP 的轉角磨圓，半徑約 4 cm。前中片的剪接線是 Ap → BP → Wr，前脇片的是 Apʹ → BP → Wl。`,
        why: '縫線通過胸部最高點，如果留著尖角，車好後 BP 會有一個明顯的凸點。磨圓之後，胸前的弧線順，衣服才好看。',
        proTip: '磨圓時，BP 這個點要讓曲線剛好通過（或非常靠近）。曲線偏離 BP 太多，胸褶吸收得就不準。',
        shapes: [
          path('s7-c', pathOf(fp.seamC), 'structure', { accent: 'indigo', duration: 1.4 }),
          path('s7-s', pathOf(fp.seamS), 'structure', { accent: 'amber', delay: 1.2, duration: 1.4 }),
        ],
      },
      {
        id: 'step-8-ease',
        stepNumber: 8,
        title: '量長短邊，做吃勢校正',
        formula: '兩條剪接線長度要接近；差一點用吃勢補',
        action:
          lenDiff < 0.05
            ? `量一量：前中片 ${fmt(fp.lenC)} cm，前脇片 ${fmt(fp.lenS)} cm，幾乎一樣長，不需要吃勢。`
            : `量一量：前中片 ${fmt(fp.lenC)} cm，前脇片 ${fmt(fp.lenS)} cm。${longer}比較長，多了 ${fmt(lenDiff, 2)} cm。縫合時把${longer}多出的 ${fmt(lenDiff, 2)} cm 均勻吃進去（稍微縮縫）。`,
        why: '剪接線在 BP 轉彎，轉彎外側的邊比內側的邊長一點。兩條邊磨圓後長度會有一點點差。差很小，用吃勢就能把多的量吃掉；差得多，才表示線畫歪了，要回頭修。',
        proTip: '吃勢的量大約 0.5 cm 內都算正常。吃勢要放在彎度最大的 BP 附近，而不是平均分散在整條邊上，才不會把直的地方縮皺。',
        shapes: [
          text('s8-c', pt(BP.x + 5.2, BP.y + 8.5), `前中片 ${fmt(fp.lenC)}`, { anchor: 'middle', accent: 'indigo', weight: 'semibold' }),
          text('s8-s', pt(BP.x - 7.8, BP.y + 12), `前脇片 ${fmt(fp.lenS)}`, { anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 0.5 }),
          text('s8-d', pt(BP.x - 1.5, BP.y + 17), lenDiff < 0.05 ? '不需要吃勢' : `吃勢 ${fmt(lenDiff, 2)}`, {
            anchor: 'middle',
            accent: 'amber',
            weight: 'semibold',
            delay: 1.0,
          }),
        ],
      },
      {
        id: 'step-9-finish',
        stepNumber: 9,
        title: '完成：前中片與前脇片',
        formula: '前中片、前脇片；記號：離 Ap 等距對齊',
        action: `把兩片分開描出外框，並在剪接線上，從 Ap 量起同樣的距離做 3 個記號：離 Ap ${fmt(notchS[0])} cm、${fmt(notchS[1])} cm（BP 附近）、${fmt(notchS[2])} cm。縫合時記號對記號。後片的公主線，做法和 4-14 後片的剪接線相同。`,
        why: '兩片剪接線的形狀不一樣（一邊有彎、一邊較直），沒有記號很容易縫歪。BP 附近的記號最重要，它保證胸部最高點落在正確的位置。',
        proTip: '公主線縫好之後，記得在 BP 附近把縫份剪牙口，才能順著弧線熨燙攤平。牙口不要剪到縫線。',
        shapes: [
          path('s9-c', pathOf(fp.centerOutline, true), 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.0 }),
          path('s9-s', pathOf(shiftPoly(fp.sideOutline, -GAP, 0), true), 'structure', {
            accent: 'indigo',
            strokeWidth: 1.4,
            delay: 0.4,
            duration: 2.0,
            motion: { kind: 'translate', fromDx: GAP, fromDy: 0 },
          }),
          ...notchShapes('s9-nc', fp.seamC, ctrC, 0, 2.2),
          ...notchShapes('s9-ns', fp.seamS, ctrS, -GAP, 2.2),
          text('s9-t1', pt(BP.x + 5.4, BP.y + 6), '前中片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 3.0 }),
          text('s9-t2', pt(sideX + 3.8 - GAP, BP.y + 12), '前脇片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 3.2 }),
        ],
      },
    ],
  };
}

const lesson: LessonModule = { id: '4-15', paramKeys: ['B', 'BL', 'W'], build };
export default lesson;
