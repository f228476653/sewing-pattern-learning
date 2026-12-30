import type { BodyParams, PatternDraft, PatternShape } from '../types/pattern';

const fmt = (n: number, digits = 1): string => n.toFixed(digits);
const degToRad = (deg: number): number => (deg * Math.PI) / 180;

/**
 * 繪製標準直角符號（L 型小角）
 */
function rightAnglePath(
  cx: number,
  cy: number,
  dirX: number,
  dirY: number,
  size = 0.85,
): string {
  const p1x = cx + dirX * size;
  const p1y = cy;
  const p2x = cx + dirX * size;
  const p2y = cy + dirY * size;
  const p3x = cx;
  const p3y = cy + dirY * size;
  return `M ${fmt(p1x, 2)} ${fmt(p1y, 2)} L ${fmt(p2x, 2)} ${fmt(p2y, 2)} L ${fmt(p3x, 2)} ${fmt(p3y, 2)}`;
}

/**
 * 嚴格採用日本「新文化式（第 8 代／2000 年改版）成人女子用上衣原型」官方公式
 * 所有座標單位皆為公分（cm），由 (B, BL, W) 即時推導：
 *   - 後中心線 CB：x = 0
 *   - 前中心線 CF：x = B/2 + 6
 *   - 後上平線（BNP 基準）：y = 0
 *   - 腰圍線 WL：y = BL
 *   - 胸圍線 BL_line：y = B/12 + 13.7
 *   - 前上平線：y = BL_line - (B/5 + 8.3)
 */
export function buildNewBunkaBodice(params: BodyParams): PatternDraft {
  const B = params.B;
  const BL = params.BL;
  const W = params.W;

  // === 核心尺寸計算 ===
  const totalW = B / 2 + 6; // 原型總寬（整圈胸圍含 12cm 鬆份）
  const ahDepthBack = B / 12 + 13.7; // 後片袖窿深（BNP 至胸圍線）
  const frontHeight = B / 5 + 8.3; // 前上平線高度（胸圍線向上）
  const yFrontTop = ahDepthBack - frontHeight; // 相對於 BNP (y=0) 的前上平線座標

  const backW = B / 8 + 7.4; // 後背寬（自 CB 向右）
  const frontW = B / 8 + 6.2; // 前胸寬（自 CF 向左）
  const xFrontW = totalW - frontW; // 胸寬線 x 座標
  const armscyeW = totalW - backW - frontW; // 夾寬（袖襱寬度）
  const xSide = (backW + xFrontW) / 2; // 脇邊線（夾寬中點）

  // 前後領圍
  const frontNeckW = B / 24 + 3.4; // 前領寬
  const frontNeckD = frontNeckW + 0.5; // 前領深
  const backNeckW = frontNeckW + 0.2; // 後領寬
  const backNeckD = backNeckW / 3; // 後領高（向上）

  const bnp = { x: 0, y: 0 };
  const backSNP = { x: backNeckW, y: -backNeckD };
  const frontSNP = { x: totalW - frontNeckW, y: yFrontTop };
  const fnp = { x: totalW, y: yFrontTop + frontNeckD };
  const neckRiseDiff = -frontSNP.y - -backSNP.y; // 前 SNP 比後 SNP 高出的平衡量

  // 前後肩線角度與肩褶
  const frontShoulderAngle = 22; // 度
  const backShoulderAngle = 18; // 度
  const backShoulderDartW = Math.max(0.4, B / 32 - 0.8);

  // 前肩線：自 frontSNP 向下 22°，通過胸寬線後再延伸 1.8 cm
  const cos22 = Math.cos(degToRad(frontShoulderAngle));
  const sin22 = Math.sin(degToRad(frontShoulderAngle));
  const frontShoulderToWidthLine = (frontSNP.x - xFrontW) / cos22;
  const frontShoulderLen = frontShoulderToWidthLine + 1.8;
  const frontSP = {
    x: frontSNP.x - frontShoulderLen * cos22,
    y: frontSNP.y + frontShoulderLen * sin22,
  };

  // 後肩線：自 backSNP 向下 18°，長度 = 前肩長 + 後肩褶寬
  const cos18 = Math.cos(degToRad(backShoulderAngle));
  const sin18 = Math.sin(degToRad(backShoulderAngle));
  const backShoulderLen = frontShoulderLen + backShoulderDartW;
  const backSP = {
    x: backSNP.x + backShoulderLen * cos18,
    y: backSNP.y + backShoulderLen * sin18,
  };

  // 後肩褶幾何（置於後肩線中點，長 8.0cm，略朝肩胛骨中央傾斜）
  const bsdMid = {
    x: (backSNP.x + backSP.x) / 2,
    y: (backSNP.y + backSP.y) / 2,
  };
  const bsdHalf = backShoulderDartW / 2;
  const bsdLegA = {
    x: bsdMid.x - bsdHalf * cos18,
    y: bsdMid.y - bsdHalf * sin18,
  };
  const bsdLegB = {
    x: bsdMid.x + bsdHalf * cos18,
    y: bsdMid.y + bsdHalf * sin18,
  };
  const bsdLen = 8.0;
  // 向左下方傾斜約 12° 指向肩胛骨最隆起處
  const bsdApex = {
    x: bsdMid.x - bsdLen * Math.sin(degToRad(26)),
    y: bsdMid.y + bsdLen * Math.cos(degToRad(26)),
  };

  // BP（胸高點）與袖襱胸褶
  // 新文化式：前胸寬中點向 CF 側偏移 0.7 cm
  const bpOffsetFromCF = frontW / 2 - 0.7;
  const bp = {
    x: totalW - bpOffsetFromCF,
    y: ahDepthBack,
  };
  const chestDartDeg = Math.max(8, B / 4 - 2.5);
  const chestDartWidthFormula = Math.max(1.2, B / 12 - 3.2);

  // 胸褶置於前袖襱中段（胸寬線上），開口寬度依新文化式公式 B/12 - 3.2
  // 並限制在袖襱垂直高 42% 以內，確保 B=72~112 各種尺寸皆維持平滑比例不越界
  const dartCenterY = frontSP.y + (ahDepthBack - frontSP.y) * 0.56;
  const actualDartW = Math.min(
    chestDartWidthFormula,
    (ahDepthBack - frontSP.y) * 0.42,
  );
  const dartTopEnd = { x: xFrontW, y: dartCenterY - actualDartW / 2 };
  const dartBottomEnd = { x: xFrontW, y: dartCenterY + actualDartW / 2 };

  // 前後領窩貝茲曲線（後領中心保持水平切線！）
  const backNeckPath = [
    `M ${fmt(bnp.x, 2)} ${fmt(bnp.y, 2)}`,
    `C ${fmt(bnp.x + backNeckW * 0.48, 2)} ${fmt(bnp.y, 2)},`,
    `${fmt(backSNP.x - backNeckW * 0.14, 2)} ${fmt(backSNP.y + backNeckD * 0.55, 2)},`,
    `${fmt(backSNP.x, 2)} ${fmt(backSNP.y, 2)}`,
  ].join(' ');

  // 前領窩貝茲曲線（FNP 處保持水平切線，避免前領出現尖角）
  const frontNeckPath = [
    `M ${fmt(fnp.x, 2)} ${fmt(fnp.y, 2)}`,
    `C ${fmt(fnp.x - frontNeckW * 0.46, 2)} ${fmt(fnp.y, 2)},`,
    `${fmt(frontSNP.x + frontNeckW * 0.08, 2)} ${fmt(frontSNP.y + frontNeckD * 0.62, 2)},`,
    `${fmt(frontSNP.x, 2)} ${fmt(frontSNP.y, 2)}`,
  ].join(' ');

  // 後袖襱弧線（自 backSP 經背寬切線區，以水平切線匯入腋下點 xSide, ahDepthBack）
  const backArmholePath = [
    `M ${fmt(backSP.x, 2)} ${fmt(backSP.y, 2)}`,
    `C ${fmt(backSP.x - 1.1, 2)} ${fmt(backSP.y + (ahDepthBack - backSP.y) * 0.25, 2)},`,
    `${fmt(backW - 0.15, 2)} ${fmt(ahDepthBack - (ahDepthBack - backSP.y) * 0.42, 2)},`,
    `${fmt(backW + 0.1, 2)} ${fmt(ahDepthBack - (ahDepthBack - backSP.y) * 0.24, 2)}`,
    `C ${fmt(backW + 0.45, 2)} ${fmt(ahDepthBack - 1.2, 2)},`,
    `${fmt(xSide - armscyeW * 0.28, 2)} ${fmt(ahDepthBack, 2)},`,
    `${fmt(xSide, 2)} ${fmt(ahDepthBack, 2)}`,
  ].join(' ');

  // 前袖襱弧線（上下兩段銜接胸褶，於腋下點保持水平切線）
  const frontArmholeUpper = [
    `M ${fmt(frontSP.x, 2)} ${fmt(frontSP.y, 2)}`,
    `C ${fmt(frontSP.x + 0.85, 2)} ${fmt(frontSP.y + (dartTopEnd.y - frontSP.y) * 0.42, 2)},`,
    `${fmt(xFrontW - 0.1, 2)} ${fmt(dartTopEnd.y - (dartTopEnd.y - frontSP.y) * 0.35, 2)},`,
    `${fmt(dartTopEnd.x, 2)} ${fmt(dartTopEnd.y, 2)}`,
  ].join(' ');

  const frontArmholeLower = [
    `M ${fmt(dartBottomEnd.x, 2)} ${fmt(dartBottomEnd.y, 2)}`,
    `C ${fmt(xFrontW - 0.35, 2)} ${fmt(dartBottomEnd.y + (ahDepthBack - dartBottomEnd.y) * 0.48, 2)},`,
    `${fmt(xSide + armscyeW * 0.28, 2)} ${fmt(ahDepthBack, 2)},`,
    `${fmt(xSide, 2)} ${fmt(ahDepthBack, 2)}`,
  ].join(' ');

  // === 新文化式 6 道腰褶分配（a~f） ===
  // 總腰褶量 = (B/2 + 6) - (W/2 + 3)
  const rawTotalDart = totalW - (W / 2 + 3);
  const totalWaistDart = Math.max(0, rawTotalDart);

  const dartShares = {
    a: totalWaistDart * 0.14, // 前主腰褶（BP 正下方）
    b: totalWaistDart * 0.15, // 前側腰褶
    c: totalWaistDart * 0.11, // 脇邊收腰（前後各分一半）
    d: totalWaistDart * 0.35, // 後主腰褶
    e: totalWaistDart * 0.18, // 後側腰褶
    f: totalWaistDart * 0.07, // 後中心微收褶
  };

  // 腰褶 x 座標配置
  const xDartF = 0; // 後中心收褶（f = 7%）
  const xDartE = backW * 0.44; // 後背內側（e = 18%）
  const xDartD = backW + armscyeW * 0.08; // 後側主褶（d = 35%）
  const xDartC = xSide; // 脇邊（c = 11%）
  const xDartB = xFrontW - armscyeW * 0.08; // 前側副褶（b = 15%）
  const xDartA = bp.x; // BP 下方主褶（a = 14%）

  // 構建腰褶路徑 helper
  const makeFishDart = (xCenter: number, topY: number, width: number, bottomY: number): string => {
    const hw = width / 2;
    return `M ${fmt(xCenter, 2)} ${fmt(topY, 2)} L ${fmt(xCenter - hw, 2)} ${fmt(bottomY, 2)} L ${fmt(xCenter + hw, 2)} ${fmt(bottomY, 2)} Z`;
  };

  const waistDartShapes: PatternShape[] = [
    // 後中心微收褶 f
    {
      kind: 'path',
      id: 'waist-dart-f',
      d: `M ${fmt(xDartF, 2)} ${fmt(ahDepthBack + 2, 2)} L ${fmt(xDartF + dartShares.f, 2)} ${fmt(BL, 2)}`,
      role: 'dart',
      accent: 'indigo',
      delay: 0.05,
      duration: 0.45,
    },
    // 後內側腰褶 e
    {
      kind: 'path',
      id: 'waist-dart-e',
      d: makeFishDart(xDartE, ahDepthBack + 2.5, dartShares.e, BL),
      role: 'dart',
      accent: 'indigo',
      delay: 0.14,
      duration: 0.5,
      fill: 'rgba(79, 70, 229, 0.08)',
    },
    // 後主腰褶 d（佔比最大 35%）
    {
      kind: 'path',
      id: 'waist-dart-d',
      d: makeFishDart(xDartD, ahDepthBack + 1.5, dartShares.d, BL),
      role: 'dart',
      accent: 'amber',
      delay: 0.24,
      duration: 0.55,
      fill: 'rgba(245, 158, 11, 0.12)',
    },
    // 脇邊收腰 c（11%，左右均分）
    {
      kind: 'path',
      id: 'waist-dart-c-back',
      d: `M ${fmt(xDartC, 2)} ${fmt(ahDepthBack, 2)} L ${fmt(xDartC - dartShares.c / 2, 2)} ${fmt(BL, 2)}`,
      role: 'dart',
      accent: 'indigo',
      delay: 0.34,
      duration: 0.45,
    },
    {
      kind: 'path',
      id: 'waist-dart-c-front',
      d: `M ${fmt(xDartC, 2)} ${fmt(ahDepthBack, 2)} L ${fmt(xDartC + dartShares.c / 2, 2)} ${fmt(BL, 2)}`,
      role: 'dart',
      accent: 'indigo',
      delay: 0.38,
      duration: 0.45,
    },
    // 前側腰褶 b
    {
      kind: 'path',
      id: 'waist-dart-b',
      d: makeFishDart(xDartB, ahDepthBack + 2.5, dartShares.b, BL),
      role: 'dart',
      accent: 'indigo',
      delay: 0.48,
      duration: 0.5,
      fill: 'rgba(79, 70, 229, 0.08)',
    },
    // 前主腰褶 a（自 BP 下方 2.5 cm 開始）
    {
      kind: 'path',
      id: 'waist-dart-a',
      d: makeFishDart(xDartA, bp.y + 2.5, dartShares.a, BL),
      role: 'dart',
      accent: 'amber',
      delay: 0.58,
      duration: 0.55,
      fill: 'rgba(245, 158, 11, 0.12)',
    },
    // 褶量標籤
    { kind: 'text', id: 'lbl-dart-f', x: dartShares.f + 0.3, y: BL + 1.9, text: `f:${fmt(dartShares.f)}`, size: 'sm', anchor: 'start', accent: 'slate', delay: 0.65 },
    { kind: 'text', id: 'lbl-dart-e', x: xDartE, y: BL + 1.9, text: `e:${fmt(dartShares.e)}`, size: 'sm', anchor: 'middle', accent: 'indigo', delay: 0.7 },
    { kind: 'text', id: 'lbl-dart-d', x: xDartD, y: BL + 1.9, text: `d:${fmt(dartShares.d)}`, size: 'sm', anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 0.75 },
    { kind: 'text', id: 'lbl-dart-c', x: xDartC, y: BL + 1.9, text: `c:${fmt(dartShares.c)}`, size: 'sm', anchor: 'middle', accent: 'indigo', delay: 0.8 },
    { kind: 'text', id: 'lbl-dart-b', x: xDartB, y: BL + 1.9, text: `b:${fmt(dartShares.b)}`, size: 'sm', anchor: 'middle', accent: 'indigo', delay: 0.85 },
    { kind: 'text', id: 'lbl-dart-a', x: xDartA, y: BL + 1.9, text: `a:${fmt(dartShares.a)}`, size: 'sm', anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 0.9 },
  ];

  // === 畫布 ViewBox（留出充足標註邊距） ===
  const minX = -6.5;
  const minY = Math.min(yFrontTop, -backNeckD) - 5.5;
  const width = totalW + 13.5;
  const height = BL - minY + 7.5;

  return {
    viewBox: { minX, minY, width, height },
    unitLabel: '新文化式 第 8 代（1 格 = 1 cm / 粗格 = 5 cm）',
    summaryMetrics: [
      { label: '原型總寬', formula: 'B/2 + 6', value: `${fmt(totalW)} cm` },
      { label: '後袖窿深', formula: 'B/12 + 13.7', value: `${fmt(ahDepthBack)} cm` },
      { label: '前上平線', formula: 'B/5 + 8.3', value: `${fmt(frontHeight)} cm` },
      { label: '背寬 / 胸寬', formula: 'B/8+7.4 / B/8+6.2', value: `${fmt(backW)} / ${fmt(frontW)}` },
      { label: '肩褶 / 胸褶角', formula: 'B/32-0.8 / B/4-2.5', value: `${fmt(backShoulderDartW)}cm / ${fmt(chestDartDeg)}°` },
      { label: '總腰褶量', formula: '(B/2+6)-(W/2+3)', value: `${fmt(totalWaistDart)} cm` },
    ],
    steps: [
      // === 步驟 1 ===
      {
        id: 'step-1-cb-baseline',
        stepNumber: 1,
        title: '繪製後中心線 (CB) 與上基準線',
        formula: 'CB 長度 = BL（背長）',
        action: `自原點 BNP (0, 0) 垂直向下畫出後中心線 CB，長度為背長 ${fmt(BL)} cm；並自 BNP 向右水平引出上基準線（垂直角 90°）。`,
        why: '在平面打版中，人體脊椎的後中心線（CB）是最穩定的垂直基準軸，與地面垂直的直角關係決定整件衣服的重心是否歪斜。若未先建立精準直角，後續肩線、胸圍線與腰線都會產生累積角度誤差，成衣穿起來會出現左右扭轉。',
        proTip: '實際打版紙上，請用方格尺靠齊紙邊先畫垂直 CB 線，再畫出水平上基準線，並習慣在交點標上直角符號（∟）提醒自己已完成校正。',
        shapes: [
          {
            kind: 'path',
            id: 'cb-line',
            d: `M 0 0 L 0 ${fmt(BL, 2)}`,
            role: 'structure',
            accent: 'indigo',
            duration: 0.7,
          },
          {
            kind: 'path',
            id: 'top-baseline',
            d: `M 0 0 L ${fmt(totalW, 2)} 0`,
            role: 'construction',
            dashArray: '0.8 0.55',
            accent: 'indigo',
            delay: 0.35,
            duration: 0.7,
          },
          {
            kind: 'path',
            id: 'bnp-right-angle',
            d: rightAnglePath(0, 0, 1, 1, 1.1),
            role: 'dimension',
            isSymbol: true,
            accent: 'amber',
            delay: 0.85,
          },
          {
            kind: 'point',
            id: 'pt-bnp',
            x: 0,
            y: 0,
            label: 'BNP',
            labelOffset: { dx: -0.9, dy: -0.4 },
            anchor: 'end',
            accent: 'amber',
            delay: 0.15,
          },
          {
            kind: 'dimension',
            id: 'dim-bl',
            x1: -2.4,
            y1: 0,
            x2: -2.4,
            y2: BL,
            text: `BL = ${fmt(BL)} cm`,
            orientation: 'vertical',
            offset: { dx: -1.1, dy: 0 },
            accent: 'indigo',
            delay: 0.65,
          },
        ],
      },

      // === 步驟 2 ===
      {
        id: 'step-2-bust-waist',
        stepNumber: 2,
        title: '定位胸圍線 (BL 線) 與腰圍線 (WL)',
        formula: '後袖窿深 = B/12 + 13.7；腰圍線 = BL',
        action: `自 BNP 向下量取 ${fmt(B)}/12 + 13.7 = ${fmt(ahDepthBack)} cm 畫出水平胸圍線；再於背長 ${fmt(BL)} cm 處向右引出水平腰圍線 (WL)。`,
        why: '新文化式（第 8 代）捨棄舊版單純比例，改用「固定值 + 胸圍微調係數」（B/12 + 13.7）來定位胸圍線。因為人體從第七頸椎到腋下深度的變化幅度小於胸圍成長速度，加入 13.7 cm 固定常數後，不論偏瘦或豐滿體型，袖襱都不會過淺卡腋下或過深顯得拖沓。',
        proTip: '請特別區分：本教材中的「BL (背長)」是量身數據，「胸圍線」則是自 BNP 向下 B/12 + 13.7 的水平參考線，切勿直接取 BL/2 代替（那是舊式簡易估算，會導致大胸圍者袖襱過深）。',
        shapes: [
          {
            kind: 'path',
            id: 'bust-line',
            d: `M 0 ${fmt(ahDepthBack, 2)} L ${fmt(totalW, 2)} ${fmt(ahDepthBack, 2)}`,
            role: 'construction',
            dashArray: '0.9 0.55',
            accent: 'indigo',
            duration: 0.75,
          },
          {
            kind: 'path',
            id: 'waist-line',
            d: `M 0 ${fmt(BL, 2)} L ${fmt(totalW, 2)} ${fmt(BL, 2)}`,
            role: 'structure',
            accent: 'indigo',
            delay: 0.3,
            duration: 0.75,
          },
          {
            kind: 'path',
            id: 'wl-right-angle',
            d: rightAnglePath(0, BL, 1, -1, 1.0),
            role: 'dimension',
            isSymbol: true,
            accent: 'amber',
            delay: 0.7,
          },
          {
            kind: 'dimension',
            id: 'dim-ah-depth',
            x1: -1.1,
            y1: 0,
            x2: -1.1,
            y2: ahDepthBack,
            text: `${fmt(ahDepthBack)}`,
            orientation: 'vertical',
            offset: { dx: -0.9, dy: 0 },
            accent: 'amber',
            delay: 0.55,
          },
          {
            kind: 'text',
            id: 'lbl-bust-line',
            x: totalW + 0.7,
            y: ahDepthBack + 0.35,
            text: '胸圍線',
            size: 'sm',
            anchor: 'start',
            accent: 'indigo',
            delay: 0.75,
          },
          {
            kind: 'text',
            id: 'lbl-waist-line',
            x: totalW + 0.7,
            y: BL + 0.35,
            text: '腰圍線 (WL)',
            size: 'sm',
            anchor: 'start',
            accent: 'indigo',
            delay: 0.85,
          },
        ],
      },

      // === 步驟 3 ===
      {
        id: 'step-3-width-division',
        stepNumber: 3,
        title: '設定原型總寬與前後片分割線',
        formula: '總寬 = B/2 + 6；背寬 = B/8 + 7.4；胸寬 = B/8 + 6.2',
        action: `自 CB 向右量取 ${fmt(totalW)} cm 畫出前中心線 (CF)；再分別標出背寬線（距 CB ${fmt(backW)} cm）、胸寬線（距 CF ${fmt(frontW)} cm），兩線間夾寬 ${fmt(armscyeW)} cm 取中點（距 CB ${fmt(xSide)} cm）作為脇邊線（側縫線）。`,
        why: '新文化式將半身寬度設為 B/2 + 6 cm（整圈胸圍鬆份 12 cm），看起來較寬鬆，但其實部分寬度會被後續的肩褶、胸褶與腰褶收納，最終實際穿著鬆份約 8～10 cm。背寬 (B/8+7.4) 比胸寬 (B/8+6.2) 寬 1.2 cm，正是為了預留肩胛骨厚度與手臂向前擺動的活動餘量。',
        proTip: '脇邊線位在背寬線與胸寬線的「正中點」，這使得後片底寬通常比前片多 0.6 cm，符合側面觀察人體重心偏前、背部弧長略大的真實比例。',
        shapes: [
          {
            kind: 'path',
            id: 'cf-line',
            d: `M ${fmt(totalW, 2)} ${fmt(yFrontTop, 2)} L ${fmt(totalW, 2)} ${fmt(BL, 2)}`,
            role: 'structure',
            accent: 'indigo',
            duration: 0.65,
          },
          {
            kind: 'path',
            id: 'back-width-line',
            d: `M ${fmt(backW, 2)} ${fmt(backSNP.y - 0.5, 2)} L ${fmt(backW, 2)} ${fmt(ahDepthBack, 2)}`,
            role: 'construction',
            dashArray: '0.65 0.45',
            accent: 'indigo',
            delay: 0.25,
            duration: 0.5,
          },
          {
            kind: 'path',
            id: 'front-width-line',
            d: `M ${fmt(xFrontW, 2)} ${fmt(yFrontTop, 2)} L ${fmt(xFrontW, 2)} ${fmt(ahDepthBack, 2)}`,
            role: 'construction',
            dashArray: '0.65 0.45',
            accent: 'indigo',
            delay: 0.35,
            duration: 0.5,
          },
          {
            kind: 'path',
            id: 'side-seam-line',
            d: `M ${fmt(xSide, 2)} ${fmt(ahDepthBack, 2)} L ${fmt(xSide, 2)} ${fmt(BL, 2)}`,
            role: 'structure',
            accent: 'amber',
            delay: 0.55,
            duration: 0.55,
          },
          {
            kind: 'dimension',
            id: 'dim-total-w',
            x1: 0,
            y1: BL + 3.4,
            x2: totalW,
            y2: BL + 3.4,
            text: `總寬 B/2 + 6 = ${fmt(totalW)} cm`,
            orientation: 'horizontal',
            offset: { dx: 0, dy: 1.15 },
            accent: 'indigo',
            delay: 0.7,
          },
          {
            kind: 'dimension',
            id: 'dim-back-w',
            x1: 0,
            y1: ahDepthBack + 1.4,
            x2: backW,
            y2: ahDepthBack + 1.4,
            text: `背寬 ${fmt(backW)}`,
            orientation: 'horizontal',
            offset: { dx: 0, dy: 0.9 },
            accent: 'amber',
            delay: 0.75,
          },
          {
            kind: 'dimension',
            id: 'dim-front-w',
            x1: xFrontW,
            y1: ahDepthBack + 1.4,
            x2: totalW,
            y2: ahDepthBack + 1.4,
            text: `胸寬 ${fmt(frontW)}`,
            orientation: 'horizontal',
            offset: { dx: 0, dy: 0.9 },
            accent: 'amber',
            delay: 0.8,
          },
          {
            kind: 'text',
            id: 'lbl-cf',
            x: totalW,
            y: yFrontTop - 1.1,
            text: 'CF',
            size: 'sm',
            anchor: 'middle',
            accent: 'slate',
            weight: 'semibold',
            delay: 0.6,
          },
          {
            kind: 'text',
            id: 'lbl-side',
            x: xSide,
            y: ahDepthBack - 0.8,
            text: '脇邊線',
            size: 'sm',
            anchor: 'middle',
            accent: 'amber',
            delay: 0.85,
          },
        ],
      },

      // === 步驟 4 ===
      {
        id: 'step-4-back-neck',
        stepNumber: 4,
        title: '繪製後領窩（水平切線原理）',
        formula: '後領寬 = (B/24 + 3.4) + 0.2；後領高 = 後領寬 / 3',
        action: `自 BNP 向右量取後領寬 ${fmt(backNeckW)} cm，再垂直向上升起 ${fmt(backNeckD)} cm 定出後側頸點 (後 SNP)；以平滑貝茲曲線連結 BNP 與後 SNP。`,
        why: '左右兩片後衣片沿著 CB 對稱拼接，因此曲線在 BNP 處的切線必須嚴格維持「水平（90° 垂直於 CB）」。如果不維持水平切線而向下凹陷，左右展開後頸後會出現不自然的 V 字尖角；反之若過陡，穿起來會卡壓第七頸椎。',
        proTip: '手繪後領窩時，先在 BNP 向右留出約 1.5～2 cm 幾乎水平的直線段，再開始順勢向上揚起接往後 SNP，領圈會最服貼圓潤。',
        shapes: [
          {
            kind: 'path',
            id: 'back-neck-box',
            d: `M ${fmt(backNeckW, 2)} 0 L ${fmt(backNeckW, 2)} ${fmt(-backNeckD, 2)} L 0 ${fmt(-backNeckD, 2)}`,
            role: 'construction',
            dashArray: '0.5 0.4',
            accent: 'indigo',
            duration: 0.45,
          },
          {
            kind: 'path',
            id: 'back-neck-tangent',
            d: `M 0 0 L ${fmt(backNeckW * 0.34, 2)} 0`,
            role: 'dimension',
            accent: 'amber',
            strokeWidth: 1.4,
            delay: 0.3,
            duration: 0.35,
          },
          {
            kind: 'path',
            id: 'back-neck-curve',
            d: backNeckPath,
            role: 'structure',
            accent: 'indigo',
            delay: 0.4,
            duration: 0.75,
          },
          {
            kind: 'point',
            id: 'pt-back-snp',
            x: backSNP.x,
            y: backSNP.y,
            label: `後 SNP`,
            labelOffset: { dx: 0.3, dy: -0.7 },
            anchor: 'start',
            accent: 'amber',
            delay: 0.8,
          },
          {
            kind: 'dimension',
            id: 'dim-back-neck-w',
            x1: 0,
            y1: -backNeckD - 1.4,
            x2: backNeckW,
            y2: -backNeckD - 1.4,
            text: `${fmt(backNeckW)} cm`,
            orientation: 'horizontal',
            offset: { dx: 0, dy: -0.7 },
            accent: 'indigo',
            delay: 0.85,
          },
        ],
      },

      // === 步驟 5 ===
      {
        id: 'step-5-back-shoulder',
        stepNumber: 5,
        title: '繪製後肩斜線與後肩褶（肩胛骨立體量）',
        formula: '後肩角 = 18°；後肩褶寬 = B/32 - 0.8',
        action: `自後 SNP 與水平線呈 18° 向下延伸後肩線，總長度為前肩長 (${fmt(frontShoulderLen)} cm) 加上後肩褶寬 (${fmt(backShoulderDartW)} cm) = ${fmt(backShoulderLen)} cm，並在肩線中點配置長 8.0 cm 的後肩褶。`,
        why: '成人後背上部有明顯隆起的肩胛骨，若把後肩線剪成完全平直且與前肩等長，成衣肩縫會被肩胛骨撐緊，導致後頸領口翹起或在腋下產生橫向拉扯皺褶。新文化式特意在後肩多留 B/32 - 0.8 cm 並收成肩褶，讓平面布料能貼合肩胛弧度，縫合後後肩長仍精準等於前肩長！',
        proTip: '後肩褶的褶尖須朝向肩胛骨最突出處（微偏向後中），縫合後若做休閒襯衫或寬鬆款式，亦可將這道肩褶轉移到後育克（肩襠）剪接線中隱藏。',
        shapes: [
          {
            kind: 'path',
            id: 'back-snp-horiz',
            d: `M ${fmt(backSNP.x, 2)} ${fmt(backSNP.y, 2)} L ${fmt(backSNP.x + 8.5, 2)} ${fmt(backSNP.y, 2)}`,
            role: 'construction',
            dashArray: '0.5 0.4',
            accent: 'indigo',
            duration: 0.35,
          },
          {
            kind: 'path',
            id: 'back-shoulder-line',
            d: `M ${fmt(backSNP.x, 2)} ${fmt(backSNP.y, 2)} L ${fmt(backSP.x, 2)} ${fmt(backSP.y, 2)}`,
            role: 'structure',
            accent: 'indigo',
            delay: 0.25,
            duration: 0.7,
          },
          {
            kind: 'path',
            id: 'back-shoulder-dart',
            d: `M ${fmt(bsdLegA.x, 2)} ${fmt(bsdLegA.y, 2)} L ${fmt(bsdApex.x, 2)} ${fmt(bsdApex.y, 2)} L ${fmt(bsdLegB.x, 2)} ${fmt(bsdLegB.y, 2)} Z`,
            role: 'dart',
            accent: 'amber',
            delay: 0.65,
            duration: 0.65,
            fill: 'rgba(245, 158, 11, 0.14)',
          },
          {
            kind: 'point',
            id: 'pt-back-sp',
            x: backSP.x,
            y: backSP.y,
            label: `後 SP`,
            labelOffset: { dx: 0.6, dy: -0.4 },
            anchor: 'start',
            accent: 'amber',
            delay: 0.8,
          },
          {
            kind: 'text',
            id: 'lbl-back-angle',
            x: backSNP.x + 5.6,
            y: backSNP.y + 1.0,
            text: `18°`,
            size: 'sm',
            anchor: 'start',
            accent: 'amber',
            weight: 'semibold',
            delay: 0.6,
          },
          {
            kind: 'text',
            id: 'lbl-bsd-width',
            x: bsdMid.x + 0.2,
            y: bsdMid.y - 1.0,
            text: `肩褶 ${fmt(backShoulderDartW)} cm`,
            size: 'sm',
            anchor: 'middle',
            accent: 'amber',
            delay: 0.9,
          },
        ],
      },

      // === 步驟 6 ===
      {
        id: 'step-6-front-neck',
        stepNumber: 6,
        title: '繪製前領窩與前頸點升降差 (SNP/FNP)',
        formula: '前上平線 = B/5 + 8.3；前領寬 = B/24 + 3.4；前領深 = 前領寬 + 0.5',
        action: `自胸圍線沿 CF 向上量取 ${fmt(frontHeight)} cm 畫前上平線；向左量取前領寬 ${fmt(frontNeckW)} cm 得前 SNP（比後 SNP 高出 ${fmt(neckRiseDiff)} cm），向下量取前領深 ${fmt(frontNeckD)} cm 得 FNP，連接平滑前領弧。`,
        why: '為什麼前 SNP 必須比後 SNP 高出約 ' + `${fmt(neckRiseDiff)} cm` + '？因為人體側面呈現胸部向前隆起，布料從肩膀垂落到腰圍時，前片必須先「翻越胸部弧頂」。若前後片上平線一樣高，成衣穿上後前領口會往後滑落卡住喉嚨、前下襬則會嚴重向上翹起（業界俗稱「前片短、飛下襬」）。',
        proTip: '繪製前領弧線時，同樣要在 FNP（前中心）處保留約 1.5 cm 的水平切線，展開後前領圈才不會變成心形尖角。',
        shapes: [
          {
            kind: 'path',
            id: 'front-top-baseline',
            d: `M ${fmt(xFrontW - 2.2, 2)} ${fmt(yFrontTop, 2)} L ${fmt(totalW, 2)} ${fmt(yFrontTop, 2)}`,
            role: 'construction',
            dashArray: '0.7 0.45',
            accent: 'indigo',
            duration: 0.5,
          },
          {
            kind: 'path',
            id: 'front-neck-box',
            d: `M ${fmt(frontSNP.x, 2)} ${fmt(yFrontTop, 2)} L ${fmt(frontSNP.x, 2)} ${fmt(fnp.y, 2)} L ${fmt(totalW, 2)} ${fmt(fnp.y, 2)}`,
            role: 'construction',
            dashArray: '0.5 0.4',
            accent: 'indigo',
            delay: 0.25,
            duration: 0.5,
          },
          {
            kind: 'path',
            id: 'front-neck-curve',
            d: frontNeckPath,
            role: 'structure',
            accent: 'indigo',
            delay: 0.45,
            duration: 0.75,
          },
          {
            kind: 'point',
            id: 'pt-front-snp',
            x: frontSNP.x,
            y: frontSNP.y,
            label: '前 SNP',
            labelOffset: { dx: -0.5, dy: -0.7 },
            anchor: 'end',
            accent: 'amber',
            delay: 0.7,
          },
          {
            kind: 'point',
            id: 'pt-fnp',
            x: fnp.x,
            y: fnp.y,
            label: 'FNP',
            labelOffset: { dx: 0.7, dy: 0.35 },
            anchor: 'start',
            accent: 'amber',
            delay: 0.75,
          },
          {
            kind: 'dimension',
            id: 'dim-front-height',
            x1: totalW + 2.2,
            y1: yFrontTop,
            x2: totalW + 2.2,
            y2: ahDepthBack,
            text: `${fmt(frontHeight)}`,
            orientation: 'vertical',
            offset: { dx: 1.0, dy: 0 },
            accent: 'amber',
            delay: 0.85,
          },
          {
            kind: 'dimension',
            id: 'dim-front-neck-w',
            x1: frontSNP.x,
            y1: yFrontTop - 1.5,
            x2: totalW,
            y2: yFrontTop - 1.5,
            text: `${fmt(frontNeckW)}`,
            orientation: 'horizontal',
            offset: { dx: 0, dy: -0.7 },
            accent: 'indigo',
            delay: 0.85,
          },
        ],
      },

      // === 步驟 7 ===
      {
        id: 'step-7-front-shoulder-bust-dart',
        stepNumber: 7,
        title: '繪製前肩線、BP 定位與胸褶',
        formula: '前肩角 = 22°；BP = 胸寬中點向 CF 移 0.7；胸褶角 = (B/4 - 2.5)°',
        action: `自前 SNP 向下 22° 畫前肩線，通過胸寬線後再延伸 1.8 cm（總長 ${fmt(frontShoulderLen)} cm）；於胸圍線距 CF ${fmt(bpOffsetFromCF)} cm 定出 BP 點，再向袖襱開出夾角 ${fmt(chestDartDeg)}°（對照參考寬 B/12-3.2 = ${fmt(chestDartWidthFormula)} cm）的胸褶。`,
        why: `這正是新文化式的靈魂所在！平面布料沒有任何延展弧度，無法自然包覆立體圓錐狀的胸部。透過以 BP 為圓心在袖襱切開一道 ${fmt(chestDartDeg)}° 的楔形胸褶並將兩邊縫合，布料會自動在 BP 隆起立體空間，消除袖襱前側難看的斜向抓皺與腋下空洞。`,
        proTip: `此處繪出的是「原型胸褶」（視覺開口約 ${fmt(actualDartW)} cm），進入單元三後，你可隨時以 BP 為軸心將這個角度無損轉移至脇邊、領口、肩線或公主線！`,
        shapes: [
          {
            kind: 'path',
            id: 'front-shoulder-line',
            d: `M ${fmt(frontSNP.x, 2)} ${fmt(frontSNP.y, 2)} L ${fmt(frontSP.x, 2)} ${fmt(frontSP.y, 2)}`,
            role: 'structure',
            accent: 'indigo',
            duration: 0.6,
          },
          {
            kind: 'path',
            id: 'chest-dart-area',
            d: `M ${fmt(bp.x, 2)} ${fmt(bp.y, 2)} L ${fmt(dartTopEnd.x, 2)} ${fmt(dartTopEnd.y, 2)} L ${fmt(dartBottomEnd.x, 2)} ${fmt(dartBottomEnd.y, 2)} Z`,
            role: 'dart',
            accent: 'amber',
            delay: 0.35,
            duration: 0.75,
            fill: 'rgba(245, 158, 11, 0.16)',
          },
          {
            kind: 'point',
            id: 'pt-front-sp',
            x: frontSP.x,
            y: frontSP.y,
            label: '前 SP',
            labelOffset: { dx: -0.6, dy: -0.5 },
            anchor: 'end',
            accent: 'amber',
            delay: 0.5,
          },
          {
            kind: 'point',
            id: 'pt-bp',
            x: bp.x,
            y: bp.y,
            label: 'BP',
            labelOffset: { dx: 0.6, dy: -0.55 },
            anchor: 'start',
            accent: 'amber',
            delay: 0.6,
          },
          {
            kind: 'text',
            id: 'lbl-front-angle',
            x: frontSNP.x - 4.8,
            y: frontSNP.y + 0.9,
            text: '22°',
            size: 'sm',
            anchor: 'end',
            accent: 'amber',
            weight: 'semibold',
            delay: 0.55,
          },
          {
            kind: 'text',
            id: 'lbl-chest-dart-deg',
            x: (bp.x + xFrontW) / 2 + 0.3,
            y: (bp.y + dartTopEnd.y) / 2 - 0.8,
            text: `寬 ${fmt(actualDartW)} cm`,
            size: 'sm',
            anchor: 'middle',
            accent: 'amber',
            weight: 'semibold',
            delay: 0.9,
          },
        ],
      },

      // === 步驟 8 ===
      {
        id: 'step-8-armhole',
        stepNumber: 8,
        title: '連接前後袖襱弧線 (Armhole Curve)',
        formula: '三次貝茲曲線平滑銜接（脇邊底端水平切線）',
        action: `使用曲線尺由後 SP 沿背寬線切線方向平滑向下落入脇邊底點 (${fmt(xSide)}, ${fmt(ahDepthBack)})；前片同樣由前 SP 經胸褶上下端點平滑連接至脇邊底點。`,
        why: '腋下點是前、後衣片縫合在一起的位置，兩條袖襱弧線在這裡的切線角度必須共同保持「水平」，展開時才會合成一條圓滑的 U 型曲線。若腋下出現向下尖角，縫製時不但容易起皺，穿著舉手時也會卡痛腋窩。',
        proTip: '使用曲線尺描繪時，請先將前胸褶暫時折合（閉省）再修順跨過褶口的前袖襱線段，如此確保未來車縫完胸褶後，袖襱圈長依然平滑流暢無斷階。',
        shapes: [
          {
            kind: 'path',
            id: 'back-armhole',
            d: backArmholePath,
            role: 'structure',
            accent: 'indigo',
            strokeWidth: 1.35,
            duration: 0.9,
          },
          {
            kind: 'path',
            id: 'front-armhole-upper',
            d: frontArmholeUpper,
            role: 'structure',
            accent: 'indigo',
            strokeWidth: 1.35,
            delay: 0.35,
            duration: 0.55,
          },
          {
            kind: 'path',
            id: 'front-armhole-lower',
            d: frontArmholeLower,
            role: 'structure',
            accent: 'indigo',
            strokeWidth: 1.35,
            delay: 0.72,
            duration: 0.5,
          },
          {
            kind: 'point',
            id: 'pt-underarm',
            x: xSide,
            y: ahDepthBack,
            label: '腋下點',
            labelOffset: { dx: 0, dy: 1.2 },
            anchor: 'middle',
            accent: 'amber',
            delay: 0.95,
          },
          {
            kind: 'path',
            id: 'underarm-tangent',
            d: `M ${fmt(xSide - 2.1, 2)} ${fmt(ahDepthBack, 2)} L ${fmt(xSide + 2.1, 2)} ${fmt(ahDepthBack, 2)}`,
            role: 'dimension',
            accent: 'amber',
            strokeWidth: 1.3,
            delay: 1.0,
            duration: 0.35,
          },
        ],
      },

      // === 步驟 9（連動 W 腰圍參數） ===
      {
        id: 'step-9-waist-darts',
        stepNumber: 9,
        title: '配置新文化式 6 道腰褶 (a～f 分配)',
        formula: '總腰褶量 = (B/2 + 6) - (W/2 + 3)',
        action: `代入當前胸圍 B=${fmt(B)}、腰圍 W=${fmt(W)}，總腰褶量為 ${fmt(totalWaistDart)} cm；依新文化式標準比例分配至 a(14%)=${fmt(dartShares.a)}、b(15%)=${fmt(dartShares.b)}、c(11%)=${fmt(dartShares.c)}、d(35%)=${fmt(dartShares.d)}、e(18%)=${fmt(dartShares.e)}、f(7%)=${fmt(dartShares.f)} cm。`,
        why: '舊式做法常只把差額塞進側縫與兩個大腰褶，容易造成腰側凸起或布料拉扯。新文化式將收腰量分散到前後共 6 個部位（尤其是後側 d 佔 35% 貼合腰窩凹陷），成品能如第二層皮膚般立體包覆現代女性身形。調整左側「腰圍 W」滑桿，可直接觀察褶口寬窄即時變化！',
        proTip: '當設計寬鬆直筒襯衫或外套時，可省略部分或全部腰褶；但繪製合身洋裝、背心與西裝時，這 6 道分配比例是最穩健的起點。',
        shapes: waistDartShapes,
      },
    ],
  };
}
