import type {
  BodyParams,
  PatternDimensionLabel,
  PatternDraft,
  PatternPathShape,
  PatternPointMarker,
  PatternShape,
  PatternTextAnnotation,
} from '../types/pattern';
import {
  WAIST_DART_RATIO,
  computeBodiceGeometry,
  segsToPath,
  type Pt,
  type WaistDartKey,
} from './bunkaBodiceGeometry';

const fmt = (n: number, digits = 1): string => n.toFixed(digits);
const f2 = (n: number): string => n.toFixed(2);
const L = (...pts: Pt[]): string =>
  pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${f2(p.x)} ${f2(p.y)}`).join(' ');

/** 直角記號（L 型小角） */
function rightAngle(cx: number, cy: number, dirX: number, dirY: number, size = 0.9): string {
  return L(
    { x: cx + dirX * size, y: cy },
    { x: cx + dirX * size, y: cy + dirY * size },
    { x: cx, y: cy + dirY * size },
  );
}

type PathOpts = Partial<Omit<PatternPathShape, 'kind' | 'id' | 'd' | 'role'>>;
const path = (
  id: string,
  d: string,
  role: PatternPathShape['role'],
  opts: PathOpts = {},
): PatternPathShape => ({ kind: 'path', id, d, role, ...opts });

type PointOpts = Partial<Omit<PatternPointMarker, 'kind' | 'id' | 'x' | 'y' | 'label'>>;
const point = (id: string, p: Pt, label: string, opts: PointOpts = {}): PatternPointMarker => ({
  kind: 'point',
  id,
  x: p.x,
  y: p.y,
  label,
  ...opts,
});

type DimOpts = Partial<Omit<PatternDimensionLabel, 'kind' | 'id' | 'x1' | 'y1' | 'x2' | 'y2' | 'text'>>;
const dim = (id: string, p1: Pt, p2: Pt, text: string, opts: DimOpts = {}): PatternDimensionLabel => ({
  kind: 'dimension',
  id,
  x1: p1.x,
  y1: p1.y,
  x2: p2.x,
  y2: p2.y,
  text,
  ...opts,
});

type TextOpts = Partial<Omit<PatternTextAnnotation, 'kind' | 'id' | 'x' | 'y' | 'text'>>;
const text = (id: string, p: Pt, content: string, opts: TextOpts = {}): PatternTextAnnotation => ({
  kind: 'text',
  id,
  x: p.x,
  y: p.y,
  text: content,
  ...opts,
});

const DASH = '0.7 0.5';

/**
 * 新文化式（第 8 代）成人女子用上衣原型 —— 製圖教學步驟
 * 幾何計算全部在 bunkaBodiceGeometry.ts，這裡只負責「畫的順序」與「解說」。
 */
export function buildNewBunkaBodice(params: BodyParams): PatternDraft {
  const g = computeBodiceGeometry(params);
  const { B, BL: backLength, W } = params;
  const {
    bodyWidth: TW,
    bustLineY: yBL,
    backWidth,
    frontTopY: yTop,
    chestLineX,
    gLineY,
    sideX,
    A,
    Bpt,
    C,
    D,
    E,
    F,
    G,
    BP,
    sidePoint,
    frontSNP,
    FNP,
    backSNP,
    frontSP,
    backSP,
  } = g;
  const WLy = backLength;

  // === 腰褶 ===
  const dartKeys = Object.keys(WAIST_DART_RATIO) as WaistDartKey[];
  const dartOrder: WaistDartKey[] = ['f', 'e', 'd', 'c', 'b', 'a'];
  const waistDartShapes: PatternShape[] = [];
  dartOrder.forEach((key, i) => {
    const d = g.waistDarts[key];
    const main = key === 'd' || key === 'a';
    const delay = 0.1 + i * 0.32;
    const top = { x: d.x, y: d.topY };
    if (key === 'f') {
      // 後中心：只向前側收
      waistDartShapes.push(
        path('waist-dart-f', L(top, { x: d.width, y: WLy }), 'dart', {
          accent: 'indigo',
          delay,
          duration: 0.5,
        }),
      );
    } else {
      const hw = d.width / 2;
      waistDartShapes.push(
        path(
          `waist-dart-${key}`,
          `${L({ x: d.x - hw, y: WLy }, top, { x: d.x + hw, y: WLy })}`,
          'dart',
          {
            accent: main ? 'amber' : 'indigo',
            delay,
            duration: 0.55,
            fill: main ? 'rgba(217, 119, 6, 0.12)' : 'rgba(79, 70, 229, 0.08)',
          },
        ),
      );
    }
    waistDartShapes.push(
      text(
        `lbl-dart-${key}`,
        { x: key === 'f' ? d.width + 0.4 : d.x, y: WLy + 1.7 },
        `${key} ${fmt(d.width)}`,
        {
          anchor: key === 'f' ? 'start' : 'middle',
          accent: main ? 'amber' : 'indigo',
          weight: main ? 'semibold' : 'medium',
          delay: delay + 0.3,
          persist: true,
        },
      ),
    );
  });

  const dartList = dartKeys
    .map((k) => `${k}(${Math.round(WAIST_DART_RATIO[k] * 100)}%)＝${fmt(g.waistDarts[k].width)}`)
    .join('、');

  // === 畫布範圍 ===
  const minX = -7.5;
  const minY = Math.min(yTop, backSNP.y) - 4.5;
  const width = TW + 15.5;
  const height = WLy - minY + 6.5;

  const totalAH = g.backArmholeLength + g.frontArmholeLength;

  return {
    viewBox: { minX, minY, width, height },
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '身寬', formula: 'B/2 + 6', value: `${fmt(TW)} cm` },
      { label: '胸圍線深', formula: 'B/12 + 13.7', value: `${fmt(yBL)} cm` },
      { label: '背寬', formula: 'B/8 + 7.4', value: `${fmt(backWidth)} cm` },
      { label: '胸寬', formula: 'B/8 + 6.2', value: `${fmt(g.chestWidth)} cm` },
      { label: '前上平線高', formula: 'B/5 + 8.3', value: `${fmt(g.frontRise)} cm` },
      { label: '前領寬 ◎', formula: 'B/24 + 3.4', value: `${fmt(g.frontNeckWidth)} cm` },
      { label: '胸褶角度', formula: 'B/4 − 2.5', value: `${fmt(g.bustDartAngle)}°` },
      { label: '後肩褶', formula: 'B/32 − 0.8', value: `${fmt(g.shoulderDartWidth)} cm` },
      { label: '總腰褶量', formula: '身寬 − (W/2 + 3)', value: `${fmt(g.waistDartTotal)} cm` },
      { label: '袖襱長 AH（約）', formula: '後 AH + 前 AH', value: `${fmt(totalAH)} cm` },
    ],
    steps: [
      // === 1 ===
      {
        id: 'step-1-frame',
        stepNumber: 1,
        title: '畫後中心線、腰圍線，定出身寬',
        formula: '後中心線長 = 背長；身寬 = B/2 + 6',
        action: `從 A 點（後頸點 BNP）垂直向下畫後中心線，長度是背長 ${fmt(backLength)} cm。在下端畫一條水平的腰圍線 (WL)，長度是身寬 ${fmt(B)}/2 + 6 = ${fmt(TW)} cm，終點就是前中心線的位置。`,
        why: '原型畫的是「右半身」：左邊是後中心，右邊是前中心。身寬用 B/2 + 6，代表半身多留 6 cm、整圈多留 12 cm 的鬆份，這是手臂活動和呼吸需要的最少空間。先把這個直角框畫準，後面每一條線才不會歪。',
        proTip: '紙上作業時，先用方格尺確認後中心線和腰圍線是 90°，在轉角畫上直角記號再往下做。框歪 1°，到肩線就會差好幾公釐。',
        shapes: [
          path('cb-line', L(A, { x: 0, y: WLy }), 'structure', { accent: 'indigo', duration: 0.8 }),
          path('waist-line', L({ x: 0, y: WLy }, { x: TW, y: WLy }), 'structure', {
            accent: 'indigo',
            delay: 0.7,
            duration: 0.9,
          }),
          path('wl-right-angle', rightAngle(0, WLy, 1, -1), 'dimension', {
            isSymbol: true,
            accent: 'amber',
            delay: 1.5,
          }),
          point('pt-a', A, 'A', { labelOffset: { dx: -0.8, dy: -0.5 }, anchor: 'end', delay: 0.1 }),
          dim('dim-bl', { x: -3.2, y: 0 }, { x: -3.2, y: WLy }, `背長 ${fmt(backLength)}`, {
            orientation: 'vertical',
            offset: { dx: -1.0, dy: 0 },
            accent: 'indigo',
            delay: 0.8,
          }),
          dim('dim-total-w', { x: 0, y: WLy + 3.6 }, { x: TW, y: WLy + 3.6 }, `身寬 B/2 + 6 = ${fmt(TW)}`, {
            orientation: 'horizontal',
            offset: { dx: 0, dy: 1.1 },
            accent: 'indigo',
            delay: 1.5,
          }),
          text('lbl-wl', { x: TW + 0.7, y: WLy + 0.35 }, 'WL 腰圍線', {
            accent: 'slate',
            delay: 1.6,
            persist: true,
          }),
        ],
      },

      // === 2 ===
      {
        id: 'step-2-bust-line',
        stepNumber: 2,
        title: '畫胸圍線 (BL)',
        formula: '胸圍線深 = B/12 + 13.7',
        action: `從 A 點沿後中心線向下量 ${fmt(B)}/12 + 13.7 = ${fmt(yBL)} cm，畫一條水平線到前中心，這就是胸圍線 (BL)。`,
        why: '胸圍線的高度決定袖襱有多深。新文化式用「固定值 13.7 + 胸圍的 1/12」，因為人的腋下深度不會跟著胸圍等比例變大：胸圍多 12 cm，腋下只深 1 cm。這樣瘦的人袖襱不會太淺卡手，豐滿的人也不會太深。',
        proTip: '注意兩個容易混淆的 BL：量身時的「背長」和圖上的「胸圍線 (Bust Line)」。本站在畫面上把背長寫成中文，BL 只用來指胸圍線。',
        shapes: [
          path('bust-line', L({ x: 0, y: yBL }, { x: TW, y: yBL }), 'structure', {
            accent: 'indigo',
            duration: 0.9,
          }),
          dim('dim-bl-depth', { x: -1.4, y: 0 }, { x: -1.4, y: yBL }, `${fmt(yBL)}`, {
            orientation: 'vertical',
            offset: { dx: -1.0, dy: 0 },
            accent: 'amber',
            delay: 0.5,
          }),
          text('lbl-bust-line', { x: TW + 0.7, y: yBL + 0.35 }, 'BL 胸圍線', {
            accent: 'slate',
            delay: 0.8,
            persist: true,
          }),
        ],
      },

      // === 3 ===
      {
        id: 'step-3-back-width',
        stepNumber: 3,
        title: '畫背寬線，完成後片的框',
        formula: '背寬 = B/8 + 7.4',
        action: `在胸圍線上從後中心向右量 ${fmt(B)}/8 + 7.4 = ${fmt(backWidth)} cm 得 C 點。從 C 點垂直向上畫背寬線到 A 點的高度，再水平連回 A 點。`,
        why: '背寬線代表後背最寬處（兩邊腋後點之間的一半）。後袖襱要貼著這條線下來，所以它其實就是「手臂往前伸時，背部布料夠不夠」的界線。背寬比胸寬多 1.2 cm，是留給肩胛骨和手臂前伸的份量。',
        proTip: '這個長方形的上邊線之後會用來量後領寬，請畫成輕輕的輔助線，不要描太重。',
        shapes: [
          path('back-width-line', L(C, { x: backWidth, y: 0 }), 'construction', {
            accent: 'indigo',
            dashArray: DASH,
            duration: 0.8,
          }),
          path('back-top-line', L({ x: backWidth, y: 0 }, A), 'construction', {
            accent: 'indigo',
            dashArray: DASH,
            delay: 0.7,
            duration: 0.7,
          }),
          point('pt-c', C, 'C', { labelOffset: { dx: -0.6, dy: 1.3 }, anchor: 'end', delay: 0.2 }),
          dim('dim-back-w', { x: 0, y: yBL + 1.6 }, { x: backWidth, y: yBL + 1.6 }, `背寬 ${fmt(backWidth)}`, {
            orientation: 'horizontal',
            offset: { dx: 0, dy: 1.0 },
            accent: 'amber',
            delay: 0.4,
          }),
        ],
      },

      // === 4 ===
      {
        id: 'step-4-front-frame',
        stepNumber: 4,
        title: '畫前中心線、前上平線與胸寬線',
        formula: '前上平線高 = B/5 + 8.3；胸寬 = B/8 + 6.2',
        action: `前中心線從腰圍線向上畫，超過胸圍線後再量 ${fmt(B)}/5 + 8.3 = ${fmt(g.frontRise)} cm 得 B 點（比 A 點高 ${fmt(-yTop)} cm）。在胸圍線上從前中心向左量胸寬 ${fmt(g.chestWidth)} cm，垂直向上畫胸寬線，再水平連回 B 點。`,
        why: '前片的上平線比後片高，是因為布要「翻過胸部」才到得了腰。胸越大，要翻過去的路越長，所以公式裡有 B/5。如果前後一樣高，穿起來前下襬會翹、領口會往後跑。',
        proTip: '前片的框比後片高，這是正常的。很多初學者以為畫錯而把它拉平，結果做出來的衣服前襬吊起來。',
        shapes: [
          path('cf-line', L({ x: TW, y: WLy }, Bpt), 'structure', { accent: 'indigo', duration: 0.9 }),
          path('front-top-line', L(Bpt, { x: chestLineX, y: yTop }), 'construction', {
            accent: 'indigo',
            dashArray: DASH,
            delay: 0.8,
            duration: 0.7,
          }),
          path('chest-width-line', L({ x: chestLineX, y: yTop }, { x: chestLineX, y: yBL }), 'construction', {
            accent: 'indigo',
            dashArray: DASH,
            delay: 1.4,
            duration: 0.8,
          }),
          point('pt-b', Bpt, 'B', { labelOffset: { dx: 0.8, dy: -0.5 }, anchor: 'start', delay: 0.9 }),
          dim('dim-front-rise', { x: TW + 2.6, y: yTop }, { x: TW + 2.6, y: yBL }, `${fmt(g.frontRise)}`, {
            orientation: 'vertical',
            offset: { dx: 1.2, dy: 0 },
            accent: 'amber',
            delay: 1.0,
          }),
          dim('dim-chest-w', { x: chestLineX, y: yBL + 1.6 }, { x: TW, y: yBL + 1.6 }, `胸寬 ${fmt(g.chestWidth)}`, {
            orientation: 'horizontal',
            offset: { dx: 0, dy: 1.0 },
            accent: 'amber',
            delay: 1.6,
          }),
        ],
      },

      // === 5 ===
      {
        id: 'step-5-guides',
        stepNumber: 5,
        title: '定出 D、E 點與 G 線',
        formula: 'A 點下 8 cm 畫橫線；E = 橫線中點向背寬線移 1；G 線 = D~C 中點下 0.5',
        action: `從 A 點向下 8 cm 畫水平線碰到背寬線，交點是 D。把這條線對分，往背寬線方向移 1 cm 得 E 點（距後中心 ${fmt(E.x)} cm）。再把 D 到 C 對分、往下 0.5 cm（距 A 點 ${fmt(gLineY)} cm 高度）向前畫一條水平線，叫 G 線。`,
        why: 'E 點對準肩胛骨最凸的地方，等一下後肩褶的褶尖就指向它。G 線大約在腋下往上一點的高度，是身片和袖子互相對位的基準線，胸褶也是從這條線開出去的。',
        proTip: '這些都是「定位用」的輔助線，畫輕一點。真正會留在版上的只有領圍、肩線、袖襱、脇邊、腰線和褶子。',
        shapes: [
          path('line-8cm', L({ x: 0, y: 8 }, D), 'construction', {
            accent: 'indigo',
            dashArray: DASH,
            duration: 0.7,
          }),
          point('pt-d', D, 'D', { labelOffset: { dx: 0.7, dy: 1.4 }, anchor: 'start', delay: 0.6 }),
          point('pt-e', E, 'E', { labelOffset: { dx: -0.7, dy: 1.4 }, anchor: 'end', delay: 0.9 }),
          path('g-line', L({ x: backWidth, y: gLineY }, { x: chestLineX, y: gLineY }), 'construction', {
            accent: 'amber',
            dashArray: DASH,
            delay: 1.3,
            duration: 0.8,
          }),
          dim('dim-8', { x: -1.4, y: 0 }, { x: -1.4, y: 8 }, '8', {
            orientation: 'vertical',
            offset: { dx: -0.9, dy: 0 },
            accent: 'amber',
            delay: 0.3,
          }),
          text('lbl-g-line', { x: (backWidth + chestLineX) / 2, y: gLineY - 0.6 }, 'G 線', {
            anchor: 'middle',
            accent: 'amber',
            delay: 1.9,
            persist: true,
          }),
        ],
      },

      // === 6 ===
      {
        id: 'step-6-f-side',
        stepNumber: 6,
        title: '定出 F、G 點與脇邊線',
        formula: 'F = 胸寬線向脇側 B/32；脇邊線 = C 與 F 的中點',
        action: `在胸圍線上從胸寬線向左量 ${fmt(B)}/32 = ${fmt(g.b32)} cm 得 F 點，從 F 垂直向上碰到 G 線，交點是 G 點。把 C 到 F 對分（距後中心 ${fmt(sideX)} cm），垂直向下畫到腰圍線，就是脇邊線。`,
        why: '胸寬線到 F 這一小段 (B/32) 是留給胸褶的空間：胸越大，褶越大，需要的位置也越多。脇邊線取 C 和 F 的正中間，而不是背寬線和胸寬線的正中間，就是因為要先扣掉這一段。',
        proTip: '常見錯誤是直接取背寬線和胸寬線的中點當脇邊，這樣前袖襱底會太窄、胸褶沒地方放。一定要先定 F 點。',
        shapes: [
          point('pt-f', F, 'F', { labelOffset: { dx: 0.5, dy: 1.3 }, anchor: 'start', delay: 0.2 }),
          path('f-vertical', L(F, G), 'construction', {
            accent: 'indigo',
            dashArray: DASH,
            delay: 0.5,
            duration: 0.6,
          }),
          point('pt-g', G, 'G', { labelOffset: { dx: -0.6, dy: -0.5 }, anchor: 'end', delay: 1.0 }),
          path('side-seam', L(sidePoint, { x: sideX, y: WLy }), 'structure', {
            accent: 'amber',
            delay: 1.3,
            duration: 0.8,
          }),
          dim('dim-b32', { x: F.x, y: yBL - 1.2 }, { x: chestLineX, y: yBL - 1.2 }, `B/32 ${fmt(g.b32)}`, {
            orientation: 'horizontal',
            offset: { dx: 0, dy: -0.9 },
            accent: 'amber',
            delay: 0.3,
          }),
          text('lbl-side', { x: sideX + 0.5, y: (yBL + WLy) / 2 }, '脇邊線', {
            accent: 'amber',
            delay: 1.9,
            persist: true,
          }),
        ],
      },

      // === 7 ===
      {
        id: 'step-7-bp',
        stepNumber: 7,
        title: '定出 BP（胸高點）',
        formula: 'BP = 胸寬中點向脇側 0.7',
        action: `在胸圍線上把胸寬 ${fmt(g.chestWidth)} cm 對分，從中點往脇邊方向移 0.7 cm，就是 BP。它距前中心 ${fmt(TW - BP.x)} cm。`,
        why: 'BP 是胸部最高的點，之後所有胸褶、腰褶、公主線都以它為中心。左右兩個 BP 的距離（乳間寬）大約是胸寬的一半多一點，所以從中點再往外移 0.7 cm。',
        proTip: 'BP 是「褶子轉移」的圓心。進到單元三之後，你會一直以這個點為軸把褶子轉來轉去，位置畫錯，後面全部跟著錯。',
        shapes: [
          point('pt-bp', BP, 'BP', { labelOffset: { dx: 0.7, dy: -0.6 }, anchor: 'start', delay: 0.4 }),
          dim('dim-bp', { x: BP.x, y: yBL + 3.4 }, { x: TW, y: yBL + 3.4 }, `${fmt(TW - BP.x)}`, {
            orientation: 'horizontal',
            offset: { dx: 0, dy: 1.0 },
            accent: 'amber',
            delay: 0.7,
          }),
        ],
      },

      // === 8 ===
      {
        id: 'step-8-front-neck',
        stepNumber: 8,
        title: '畫前領圍',
        formula: '前領寬 ◎ = B/24 + 3.4；前領深 = ◎ + 0.5',
        action: `從 B 點向左量前領寬 ◎ = ${fmt(g.frontNeckWidth)} cm 得前 SNP（側頸點），向下量前領深 ${fmt(g.frontNeckDepth)} cm 得 FNP（前頸點），畫成長方形。把對角線分三等分，在靠近內角的等分點往內 0.5 cm 做記號，用曲線尺經過記號連接 SNP 與 FNP。`,
        why: '領圍其實是脖子根部的截面，前面低、後面高，所以前領深比領寬多 0.5 cm。對角線上的記號是為了控制弧度：太靠角落領口會變方，太靠外面會變成 V 領。',
        proTip: 'FNP 的地方弧線要有一小段是水平的。因為左右兩片在前中心對接，如果這裡是斜的，攤開來領口會出現尖角。',
        shapes: [
          path('front-neck-box', L(frontSNP, { x: frontSNP.x, y: FNP.y }, FNP), 'construction', {
            accent: 'indigo',
            dashArray: DASH,
            duration: 0.8,
          }),
          path('front-neck-diag', L({ x: frontSNP.x, y: FNP.y }, Bpt), 'construction', {
            accent: 'indigo',
            dashArray: '0.35 0.35',
            delay: 0.7,
            duration: 0.5,
          }),
          point('pt-front-neck-guide', g.frontNeckGuide, '', { delay: 1.2, accent: 'indigo' }),
          path('front-neck-curve', segsToPath(g.frontNeckCurve), 'structure', {
            accent: 'indigo',
            delay: 1.5,
            duration: 1.0,
          }),
          point('pt-front-snp', frontSNP, 'SNP', {
            labelOffset: { dx: -0.4, dy: -0.8 },
            anchor: 'end',
            delay: 0.3,
          }),
          point('pt-fnp', FNP, 'FNP', { labelOffset: { dx: 0.8, dy: 0.4 }, anchor: 'start', delay: 0.6 }),
          dim('dim-front-neck-w', { x: frontSNP.x, y: yTop - 1.6 }, { x: TW, y: yTop - 1.6 }, `◎ ${fmt(g.frontNeckWidth)}`, {
            orientation: 'horizontal',
            offset: { dx: 0, dy: -0.9 },
            accent: 'amber',
            delay: 0.4,
          }),
        ],
      },

      // === 9 ===
      {
        id: 'step-9-front-shoulder',
        stepNumber: 9,
        title: '畫前肩線',
        formula: '前肩斜度 = 22°；超過胸寬線 1.8 cm',
        action: `從前 SNP 以水平線為基準向下 22° 畫斜線，碰到胸寬線後再延長 1.8 cm，終點是前 SP（肩點）。前肩線長 ${fmt(g.frontShoulderLength)} cm。`,
        why: '人的肩膀本來就是斜的，平均大約 20° 上下。新文化式把前肩畫成 22°、後肩 18°，讓肩縫稍微往前偏，從正面看不到縫線，肩膀看起來也比較挺。',
        proTip: '沒有量角器時可以用比例代替：22° 約等於「橫向 8 cm、往下 3.2 cm」。',
        shapes: [
          path('front-snp-horiz', L(frontSNP, { x: frontSNP.x - 7, y: frontSNP.y }), 'construction', {
            accent: 'indigo',
            dashArray: '0.35 0.35',
            duration: 0.4,
          }),
          path('front-shoulder-line', L(frontSNP, frontSP), 'structure', {
            accent: 'indigo',
            delay: 0.4,
            duration: 0.9,
          }),
          point('pt-front-sp', frontSP, 'SP', { labelOffset: { dx: -0.6, dy: -0.5 }, anchor: 'end', delay: 1.2 }),
          text('lbl-front-angle', { x: frontSNP.x - 5.2, y: frontSNP.y + 1.3 }, '22°', {
            anchor: 'middle',
            accent: 'amber',
            weight: 'semibold',
            delay: 0.6,
          }),
          text('lbl-front-shoulder-len', { x: (frontSNP.x + frontSP.x) / 2 - 0.6, y: (frontSNP.y + frontSP.y) / 2 + 2.0 }, `肩長 ${fmt(g.frontShoulderLength)}`, {
            anchor: 'middle',
            accent: 'indigo',
            delay: 1.3,
          }),
        ],
      },

      // === 10 ===
      {
        id: 'step-10-back-neck-shoulder',
        stepNumber: 10,
        title: '畫後領圍與後肩線',
        formula: '後領寬 = ◎ + 0.2；後領高 = 後領寬 / 3；後肩斜度 = 18°；後肩長 = 前肩長 + (B/32 − 0.8)',
        action: `從 A 點向右量後領寬 ${fmt(g.backNeckWidth)} cm，再垂直向上量它的 1/3（${fmt(g.backNeckRise)} cm）得後 SNP，用曲線連回 A 點。從後 SNP 向下 18° 畫後肩線，長度是前肩長 ${fmt(g.frontShoulderLength)} + 肩褶 ${fmt(g.shoulderDartWidth)} = ${fmt(g.backShoulderLength)} cm，終點是後 SP。`,
        why: '後肩線故意比前肩線長，多出來的 B/32 − 0.8 就是等一下要收掉的肩褶。因為後背有肩胛骨凸出來，布需要一個小褶子才能服貼；褶子收掉以後，前後肩線就一樣長、可以縫在一起。',
        proTip: '後領圍在 A 點附近要有約 2 cm 是水平的，再慢慢往上彎。這樣左右兩片對接後，後領才是圓順的弧而不是尖角。',
        shapes: [
          path('back-neck-box', L({ x: g.backNeckWidth, y: 0 }, backSNP), 'construction', {
            accent: 'indigo',
            dashArray: '0.35 0.35',
            duration: 0.4,
          }),
          path('back-neck-curve', segsToPath(g.backNeckCurve), 'structure', {
            accent: 'indigo',
            delay: 0.4,
            duration: 0.8,
          }),
          point('pt-back-snp', backSNP, 'SNP', { labelOffset: { dx: -0.3, dy: -0.8 }, delay: 0.3 }),
          path('back-snp-horiz', L(backSNP, { x: backSNP.x + 7, y: backSNP.y }), 'construction', {
            accent: 'indigo',
            dashArray: '0.35 0.35',
            delay: 1.2,
            duration: 0.4,
          }),
          path('back-shoulder-line', L(backSNP, backSP), 'structure', {
            accent: 'indigo',
            delay: 1.5,
            duration: 0.9,
          }),
          point('pt-back-sp', backSP, 'SP', { labelOffset: { dx: 0.6, dy: -0.5 }, anchor: 'start', delay: 2.3 }),
          text('lbl-back-angle', { x: backSNP.x + 5.4, y: backSNP.y + 1.25 }, '18°', {
            anchor: 'middle',
            accent: 'amber',
            weight: 'semibold',
            delay: 1.7,
          }),
          dim('dim-back-neck-w', { x: 0, y: backSNP.y - 1.4 }, { x: g.backNeckWidth, y: backSNP.y - 1.4 }, `◎+0.2 = ${fmt(g.backNeckWidth)}`, {
            orientation: 'horizontal',
            offset: { dx: 0.6, dy: -0.9 },
            accent: 'amber',
            delay: 0.2,
          }),
        ],
      },

      // === 11 ===
      {
        id: 'step-11-shoulder-dart',
        stepNumber: 11,
        title: '畫後肩褶',
        formula: '褶寬 = B/32 − 0.8；褶尖 = E 點',
        action: `從 E 點垂直向上碰到後肩線，從交點沿肩線往袖襱方向 1.5 cm 是第一條褶線的位置，再量褶寬 ${fmt(g.shoulderDartWidth)} cm 是第二條。兩個點都連到 E 點。`,
        why: '這個褶子把平面的布「捏」出肩胛骨的弧度。沒有它，後肩會被肩胛骨頂住，後領口翹起來，或在腋下出現橫向的拉扯紋。',
        proTip: '做襯衫或寬鬆款時，這個肩褶通常不車出來，而是轉到後肩襠（育克）的剪接線裡，或改成肩線的縮縫（吃勢）。',
        shapes: [
          path('shoulder-dart-foot', L(E, g.shoulderDartFoot), 'construction', {
            accent: 'indigo',
            dashArray: '0.35 0.35',
            duration: 0.6,
          }),
          path(
            'shoulder-dart',
            L(g.shoulderDartLeg1, E, g.shoulderDartLeg2),
            'dart',
            { accent: 'amber', delay: 0.7, duration: 0.9, fill: 'rgba(217, 119, 6, 0.14)' },
          ),
          text('lbl-shoulder-dart', { x: g.shoulderDartLeg2.x + 0.4, y: g.shoulderDartLeg2.y - 0.8 }, `肩褶 ${fmt(g.shoulderDartWidth)}`, {
            anchor: 'start',
            accent: 'amber',
            delay: 1.4,
          }),
        ],
      },

      // === 12 ===
      {
        id: 'step-12-bust-dart',
        stepNumber: 12,
        title: '畫胸褶',
        formula: '胸褶角度 = (B/4 − 2.5)°',
        action: `連接 G 點和 BP，這是胸褶的下褶線。以 BP 為圓心、同樣的長度，往上轉 ${fmt(B)}/4 − 2.5 = ${fmt(g.bustDartAngle)}° 畫出上褶線。褶口在袖襱上張開約 ${fmt(g.bustDartOpening)} cm。`,
        why: '胸部是立體的圓錐，平的布蓋上去，在袖襱附近一定會多出一塊鬆鬆的布。胸褶就是把這塊多餘的布收掉。胸圍越大，圓錐越高，所以角度跟著 B 變大。',
        proTip: '褶子用「角度」而不是「寬度」來定，是因為之後轉移到脇邊、肩線或腰線時，褶線長度會變，但角度不變。這是褶子轉移的根本觀念。',
        shapes: [
          path('bust-dart-lower', L(BP, G), 'dart', { accent: 'amber', duration: 0.8 }),
          path('bust-dart', L(G, BP, g.bustDartUpper), 'dart', {
            accent: 'amber',
            delay: 0.8,
            duration: 0.9,
            fill: 'rgba(217, 119, 6, 0.16)',
          }),
          point('pt-bust-dart-upper', g.bustDartUpper, '', { delay: 1.5, accent: 'amber' }),
          text('lbl-bust-dart', { x: (BP.x + G.x) / 2 + 1.2, y: (BP.y + g.bustDartUpper.y) / 2 + 0.6 }, `${fmt(g.bustDartAngle)}°`, {
            anchor: 'middle',
            accent: 'amber',
            weight: 'semibold',
            delay: 1.6,
            persist: true,
          }),
        ],
      },

      // === 13 ===
      {
        id: 'step-13-armhole',
        stepNumber: 13,
        title: '畫前後袖襱',
        formula: '▲ = (C~F)/6；後導引點 = C 點 45° 線上 ▲ + 0.8；前導引點 = F 點 45° 線上 ▲ + 0.5',
        action: `把 C 到 F 分六等分，一等分是 ▲ = ${fmt(g.tri)} cm。從 C 點往右上 45° 量 ${fmt(g.tri + 0.8)} cm、從 F 點往左上 45° 量 ${fmt(g.tri + 0.5)} cm 做記號。後袖襱從後 SP 貼著背寬線下來，經過記號到腋下點；前袖襱從前 SP 貼著胸寬線到胸褶上端，再從 G 點經過記號到腋下點。`,
        why: '袖襱是手臂根部的截面，形狀像一顆歪歪的蛋：後面比較直、前面挖得比較深，因為手臂多半往前動。兩個 45° 的記號就是用來控制袖襱底部的圓度。',
        proTip: `畫完量一下：後袖襱約 ${fmt(g.backArmholeLength)} cm、前袖襱約 ${fmt(g.frontArmholeLength)} cm（不含胸褶開口）。這兩個數字加起來就是 AH，之後畫袖子一定會用到。`,
        shapes: [
          path('back-ah-guide', L(C, g.backArmholeGuide), 'construction', {
            accent: 'indigo',
            dashArray: '0.35 0.35',
            duration: 0.4,
          }),
          path('front-ah-guide', L(F, g.frontArmholeGuide), 'construction', {
            accent: 'indigo',
            dashArray: '0.35 0.35',
            delay: 0.3,
            duration: 0.4,
          }),
          point('pt-back-ah-guide', g.backArmholeGuide, '', { delay: 0.5, accent: 'indigo' }),
          point('pt-front-ah-guide', g.frontArmholeGuide, '', { delay: 0.7, accent: 'indigo' }),
          path('back-armhole', segsToPath(g.backArmhole), 'structure', {
            accent: 'indigo',
            delay: 0.9,
            duration: 1.3,
          }),
          path('front-armhole-upper', segsToPath(g.frontArmholeUpper), 'structure', {
            accent: 'indigo',
            delay: 2.2,
            duration: 0.9,
          }),
          path('front-armhole-lower', segsToPath(g.frontArmholeLower), 'structure', {
            accent: 'indigo',
            delay: 3.0,
            duration: 0.8,
          }),
          point('pt-underarm', sidePoint, '腋下點', {
            labelOffset: { dx: 0, dy: -1.0 },
            delay: 3.6,
          }),
        ],
      },

      // === 14 ===
      {
        id: 'step-14-waist-darts',
        stepNumber: 14,
        title: '分配 6 道腰褶 (a～f)',
        formula: '總腰褶量 = 身寬 − (W/2 + 3)；a14% b15% c11% d35% e18% f7%',
        action: `總腰褶量 = ${fmt(TW)} − (${fmt(W)}/2 + 3) = ${fmt(g.waistDartTotal)} cm。依比例分配：${dartList} cm。位置：a 在 BP 正下方（褶尖在 BP 下 2.5 cm）；b 在 F 點往前 1.5 cm；c 在脇邊線；d 在背寬線往後中心 1 cm（褶尖到 G 線）；e 在 E 點往後中心 0.5 cm（褶尖到胸圍線上 2 cm）；f 在後中心線。`,
        why: '胸圍和腰圍的差不是平均分布的：後腰凹得最深，所以後面的 d 佔最多 (35%)；肚子比較平，前面的 a 只有 14%。把收腰量分散到 6 個地方，布才會順著身體的起伏貼下去，而不是只在脇邊凹一個大彎。',
        proTip: '原型是「貼身的基準」，不是成品。實際做衣服很少 6 道全收：襯衫可能一道都不收，合身洋裝通常只收 a、d 和脇邊。拖動腰圍數值可以看到褶子即時變寬變窄。',
        shapes: waistDartShapes,
      },

      // === 15 ===
      {
        id: 'step-15-finish',
        stepNumber: 15,
        title: '描出完成線並檢查',
        formula: '檢查：前肩長 = 後肩長 − 肩褶；前後脇邊等長；AH = 前 AH + 後 AH',
        action: `用較粗的線把真正的外框描一次：領圍、肩線、袖襱、脇邊、腰圍線、前後中心線。檢查三件事：後肩長 ${fmt(g.backShoulderLength)} − 肩褶 ${fmt(g.shoulderDartWidth)} = 前肩長 ${fmt(g.frontShoulderLength)} cm；前後脇邊一樣長；記下 AH ≈ ${fmt(totalAH)} cm。`,
        why: '原型畫完不是結束，而是所有款式的起點。之後的褶子轉移、衣身變化、袖子和領子，全部從這張圖開始改。要縫在一起的兩條線（前後肩、前後脇邊）如果不等長，後面每一件衣服都會出問題。',
        proTip: '把原型描到厚紙上剪下來，標上 BP、G 線、腰圍線和各個褶子，之後每次打版直接描邊使用，不用重畫。',
        shapes: [
          path('final-back-neck', segsToPath(g.backNeckCurve), 'structure', {
            accent: 'indigo',
            strokeWidth: 1.5,
            duration: 0.5,
          }),
          path('final-back-shoulder', L(backSNP, backSP), 'structure', {
            accent: 'indigo',
            strokeWidth: 1.5,
            delay: 0.4,
            duration: 0.6,
          }),
          path('final-back-armhole', segsToPath(g.backArmhole), 'structure', {
            accent: 'indigo',
            strokeWidth: 1.5,
            delay: 0.9,
            duration: 0.9,
          }),
          path('final-side', L(sidePoint, { x: sideX, y: WLy }), 'structure', {
            accent: 'indigo',
            strokeWidth: 1.5,
            delay: 1.7,
            duration: 0.5,
          }),
          path('final-waist', L({ x: 0, y: WLy }, { x: TW, y: WLy }), 'structure', {
            accent: 'indigo',
            strokeWidth: 1.5,
            delay: 2.1,
            duration: 0.8,
          }),
          path('final-cb', L({ x: 0, y: WLy }, A), 'structure', {
            accent: 'indigo',
            strokeWidth: 1.5,
            delay: 2.8,
            duration: 0.6,
          }),
          path('final-cf', L({ x: TW, y: WLy }, FNP), 'structure', {
            accent: 'indigo',
            strokeWidth: 1.5,
            delay: 3.3,
            duration: 0.6,
          }),
          path('final-front-neck', segsToPath(g.frontNeckCurve), 'structure', {
            accent: 'indigo',
            strokeWidth: 1.5,
            delay: 3.8,
            duration: 0.6,
          }),
          path('final-front-shoulder', L(frontSNP, frontSP), 'structure', {
            accent: 'indigo',
            strokeWidth: 1.5,
            delay: 4.3,
            duration: 0.6,
          }),
          path('final-front-armhole-upper', segsToPath(g.frontArmholeUpper), 'structure', {
            accent: 'indigo',
            strokeWidth: 1.5,
            delay: 4.8,
            duration: 0.6,
          }),
          path('final-front-armhole-lower', segsToPath(g.frontArmholeLower), 'structure', {
            accent: 'indigo',
            strokeWidth: 1.5,
            delay: 5.3,
            duration: 0.6,
          }),
          text('lbl-back', { x: backWidth / 2, y: (yBL + WLy) / 2 + 3.2 }, '後片', {
            anchor: 'middle',
            size: 'lg',
            accent: 'slate',
            weight: 'semibold',
            delay: 5.6,
            persist: true,
          }),
          text('lbl-front', { x: (chestLineX + TW) / 2 + 2.4, y: (yBL + WLy) / 2 + 5.2 }, '前片', {
            anchor: 'middle',
            size: 'lg',
            accent: 'slate',
            weight: 'semibold',
            delay: 5.8,
            persist: true,
          }),
        ],
      },
    ],
  };
}
