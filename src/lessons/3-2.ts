import type { LessonModule, PatternDraft } from '../types/pattern';
import {
  DASH,
  DASH_FINE,
  L,
  angleBetween,
  computeBodiceGeometry,
  continuePath,
  dim,
  dist,
  fmt,
  lerp,
  path,
  point,
  polygon,
  pt,
  rotateAround,
  rotateSegs,
  segsToPath,
  sloperUnderlay,
  text,
} from './kit';

/**
 * 3-2 胸褶：把原型袖襱上的胸褶轉移到脇邊（旋轉法）
 */
function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const g = computeBodiceGeometry(params);
  const { BP, G, sidePoint, sideX, bodyWidth: TW, bustLineY: yBL } = g;
  const WL = params.BL;

  // 新褶的位置：脇邊線上，腋下點往下 5 cm
  const P = pt(sideX, yBL + 5);
  // 把 G 轉到上褶線端點所需的角度（= 關閉胸褶）
  const closeDeg = angleBetween(BP, G, g.bustDartUpper);
  const rot = (p: { x: number; y: number }) => rotateAround(p, BP, closeDeg);

  // 要轉動的那一片：G → 前袖襱下段 → 腋下點 → P → BP
  const pieceBefore = `${segsToPath(g.frontArmholeLower)} ${L(sidePoint, P, BP).replace(/^M/, 'L')} Z`;
  const lowerRot = rotateSegs(g.frontArmholeLower, BP, closeDeg);
  const sideRot = rot(sidePoint);
  const PRot = rot(P);
  const pieceAfter = `${segsToPath(lowerRot)} ${L(sideRot, PRot, BP).replace(/^M/, 'L')} Z`;

  // 新褶：BP–P（不動的下半）與 BP–P'（轉上來的上半）
  const dartWidth = dist(P, PRot);
  const dartMid = lerp(P, PRot, 0.5);
  // 褶尖從 BP 後退 3 cm
  const tip = lerp(BP, dartMid, 3 / dist(BP, dartMid));

  const minX = sideX - 7;
  const minY = g.frontTopY - 4;

  return {
    viewBox: { minX, minY, width: TW - minX + 9, height: WL - minY + 5 },
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '胸褶角度', formula: 'B/4 − 2.5', value: `${fmt(g.bustDartAngle)}°` },
      { label: '原本的褶口（袖襱）', formula: '量 G 到上褶線端點', value: `${fmt(g.bustDartOpening)} cm` },
      { label: '新的褶口（脇邊）', formula: '角度不變、褶線變長', value: `${fmt(dartWidth)} cm` },
      { label: '褶尖後退', formula: '離 BP', value: '3 cm' },
    ],
    base: sloperUnderlay(g, { part: 'front' }),
    steps: [
      {
        id: 'step-1-look',
        stepNumber: 1,
        title: '先看原型上的胸褶',
        formula: '胸褶角度 = (B/4 − 2.5)°',
        action: `原型的胸褶開在袖襱上，褶尖在 BP，角度是 ${fmt(g.bustDartAngle)}°。這一課要把它整個搬到脇邊去，衣服的立體感不變，只是褶子換位置。`,
        why: '胸褶的作用是把平面的布收成包住胸部的立體形狀。只要褶尖還是指向 BP、角度不變，褶子開在哪裡，收出來的立體量都一樣。這就是「褶子轉移」能成立的原因。',
        proTip: '原型把胸褶放在袖襱，只是為了製圖方便。真正做衣服時，袖襱上很少留褶子，因為那裡要接袖子，所以第一步幾乎都是先把它轉走。',
        shapes: [
          path('s1-dart', L(G, BP, g.bustDartUpper), 'dart', {
            accent: 'amber',
            duration: 1.0,
            fill: 'rgba(217, 119, 6, 0.16)',
          }),
          point('s1-bp', BP, 'BP', { labelOffset: { dx: 0.7, dy: -0.6 }, anchor: 'start', delay: 0.2 }),
          text('s1-angle', pt((BP.x + G.x) / 2 + 1.2, (BP.y + g.bustDartUpper.y) / 2 + 0.6), `${fmt(g.bustDartAngle)}°`, {
            anchor: 'middle',
            accent: 'amber',
            weight: 'semibold',
            delay: 1.0,
          }),
        ],
      },
      {
        id: 'step-2-new-line',
        stepNumber: 2,
        title: '畫出新褶的位置',
        formula: '新褶線：脇邊線上腋下點往下 5 cm → BP',
        action: `在脇邊線上，從腋下點往下量 5 cm 做記號 P，用直線連到 BP。這條線就是新褶子要打開的地方。`,
        why: '新褶線一定要通過 BP，因為 BP 是胸部最高的點，所有胸褶都以它為中心。往下 5 cm 是常用的位置：太高會碰到袖襱底，太低褶子會太斜、不好看。',
        proTip: '新褶線可以畫在任何一條邊上：脇邊、肩線、領圍、腰線、前中心都可以，方法完全一樣。這一課先練最常見的脇褶。',
        shapes: [
          path('s2-new-line', L(P, BP), 'construction', { accent: 'indigo', dashArray: DASH, duration: 1.0 }),
          point('s2-p', P, 'P', { labelOffset: { dx: -0.7, dy: 0.4 }, anchor: 'end', delay: 0.1 }),
          dim('s2-dim', pt(sideX - 1.6, yBL), pt(sideX - 1.6, P.y), '5', {
            orientation: 'vertical',
            offset: { dx: -1.0, dy: 0 },
            accent: 'amber',
            delay: 0.4,
          }),
        ],
      },
      {
        id: 'step-3-piece',
        stepNumber: 3,
        title: '找出要轉動的那一片',
        formula: '轉動的範圍：舊褶的下褶線 ～ 新褶線之間',
        action: '看圖上塗色的這一片：它夾在舊胸褶的下褶線和新褶線中間，包含袖襱底和脇邊最上面的一小段。等一下只有這一片會動，其他地方都不動。',
        why: '褶子轉移就像開關兩扇門：把舊褶關起來，新褶線那裡就會被撐開。會動的永遠是「舊褶和新褶線之間」的那一片，而且是繞著 BP 轉。',
        proTip: '用紙實際操作時，把原型描在另一張紙上，用錐子壓住 BP，只轉上面那張紙。這個方法叫「旋轉法」，不用剪紙。',
        shapes: [
          path('s3-piece', pieceBefore, 'dart', {
            transient: true,
            accent: 'indigo',
            duration: 1.6,
            fill: 'rgba(79, 70, 229, 0.12)',
          }),
          point('s3-pivot', BP, '', { accent: 'amber', delay: 0.2 }),
          text('s3-pivot-label', pt(BP.x + 0.8, BP.y + 1.6), '圓心 BP', {
            anchor: 'start',
            accent: 'amber',
            weight: 'semibold',
            delay: 1.2,
          }),
        ],
      },
      {
        id: 'step-4-rotate',
        stepNumber: 4,
        title: '以 BP 為圓心，把舊褶關起來',
        formula: `轉動角度 = 胸褶角度 ${fmt(g.bustDartAngle)}°`,
        action: `壓住 BP，把這一片往上轉 ${fmt(g.bustDartAngle)}°，直到 G 點碰到上褶線的端點，袖襱上的褶子就關起來了。同時脇邊的 P 點被帶上去，新褶線那裡張開一個缺口。`,
        why: '關掉多少角度，新的地方就打開多少角度，一度都不會少。所以胸部的立體量完全沒變。新褶口看起來比舊的寬，是因為脇邊離 BP 比較遠，同樣的角度張得比較開。',
        proTip: `轉完量一下新褶口：約 ${fmt(dartWidth)} cm，比原本袖襱上的 ${fmt(g.bustDartOpening)} cm 寬。記得比的是角度，不是寬度。`,
        shapes: [
          path('s4-piece', pieceAfter, 'dart', {
            transient: true,
            accent: 'indigo',
            duration: 2.2,
            fill: 'rgba(79, 70, 229, 0.12)',
            motion: { kind: 'rotate', cx: BP.x, cy: BP.y, fromDeg: -closeDeg },
          }),
          point('s4-p-rot', PRot, "P'", { labelOffset: { dx: -0.7, dy: -0.3 }, anchor: 'end', delay: 2.6 }),
        ],
      },
      {
        id: 'step-5-new-dart',
        stepNumber: 5,
        title: '描出新的脇褶',
        formula: '新褶 = BP–P 與 BP–P′ 之間',
        action: `把 BP 到 P、BP 到 P′ 兩條線描出來，中間就是新的脇褶，褶口寬約 ${fmt(dartWidth)} cm。袖襱現在是一條連續的弧線，沒有褶子了。`,
        why: '袖襱上沒有褶子，接袖子時就不會有多餘的厚度，弧線也比較順。脇褶藏在手臂下面，從正面幾乎看不到，所以是襯衫和洋裝最常用的位置。',
        proTip: '轉移之後袖襱的長度沒有變，因為我們只是把同一段弧線轉了個方向。如果量出來變長或變短，表示轉動時圓心沒壓好。',
        shapes: [
          path('s5-dart', L(P, BP, PRot), 'dart', {
            transient: true,
            accent: 'amber',
            duration: 1.2,
            fill: 'rgba(217, 119, 6, 0.16)',
          }),
          path('s5-armhole', `${segsToPath(g.frontArmholeUpper)} ${continuePath(lowerRot)}`, 'structure', {
            accent: 'indigo',
            delay: 1.0,
            duration: 1.4,
          }),
          dim('s5-width', pt(sideX - 1.6, PRot.y), pt(sideX - 1.6, P.y), `${fmt(dartWidth)}`, {
            orientation: 'vertical',
            offset: { dx: -1.0, dy: 0 },
            accent: 'amber',
            delay: 1.4,
          }),
        ],
      },
      {
        id: 'step-6-tip',
        stepNumber: 6,
        title: '褶尖後退 3 cm',
        formula: '實際褶尖 = 離 BP 3 cm',
        action: '真正車縫的褶子不能尖到 BP。從 BP 沿著褶子的中心線往回 3 cm 做記號，把兩條褶線改成連到這個新的褶尖。',
        why: '如果褶尖剛好車到 BP，胸部最高點會被車出一個尖角，穿起來很不自然。後退一點，讓布在 BP 周圍保持圓順。',
        proTip: '後退的距離看胸型和布料：一般 2～3 cm，胸部較豐滿或布料較厚時可以到 4 cm。腰褶的褶尖也是同樣的道理。',
        shapes: [
          path('s6-center', L(dartMid, BP), 'construction', { transient: true, accent: 'indigo', dashArray: DASH_FINE, duration: 0.7 }),
          point('s6-tip', tip, '褶尖', { labelOffset: { dx: 0, dy: -0.9 }, delay: 0.7 }),
          path('s6-dart', polygon(P, tip, PRot), 'dart', {
            accent: 'amber',
            delay: 1.0,
            duration: 1.2,
            fill: 'rgba(217, 119, 6, 0.2)',
          }),
        ],
      },
      {
        id: 'step-7-finish',
        stepNumber: 7,
        title: '完成：脇褶的前片',
        formula: '檢查：兩條褶線等長；袖襱圓順',
        action: `描出完成的前片外框。檢查兩條褶線一樣長（都是 ${fmt(dist(P, tip))} cm 左右），再把褶子折起來倒向下方，修順脇邊線。`,
        why: '兩條褶線之後要車在一起，不一樣長就會有一邊多出來。褶子折起來再修脇邊，是為了讓褶子車好之後，脇邊還是一條直線。',
        proTip: '橫向的褶子（脇褶、袖襱褶）車好後一律倒向下方，直向的褶子（腰褶、肩褶）倒向中心。修褶口時要照這個方向折。',
        shapes: [
          path(
            's7-outline',
            `${segsToPath(g.frontNeckCurve)} ${L(g.FNP, pt(TW, WL), pt(sideX, WL), P, tip, PRot, sideRot).replace(/^M/, 'L')}`,
            'structure',
            { accent: 'indigo', strokeWidth: 1.4, duration: 2.6 },
          ),
          path(
            's7-armhole',
            `${L(g.frontSNP, g.frontSP)} ${continuePath(g.frontArmholeUpper)} ${continuePath(lowerRot)}`,
            'structure',
            { accent: 'indigo', strokeWidth: 1.4, delay: 2.4, duration: 1.6 },
          ),
          text('s7-label', pt((sideX + TW) / 2 + 2, (yBL + WL) / 2 + 4), '前片（脇褶）', {
            anchor: 'middle',
            size: 'lg',
            accent: 'slate',
            weight: 'semibold',
            delay: 3.6,
          }),
        ],
      },
    ],
  };
}

const lesson: LessonModule = {
  id: '3-2',
  paramKeys: ['B', 'BL', 'W'],
  build,
};

export default lesson;
