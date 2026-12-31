import type { PatternDraft, PatternShape } from '../types/pattern';
import {
  DASH,
  L,
  add,
  computeBodiceGeometry,
  dim,
  fmt,
  path,
  point,
  pt,
  continuePath,
  segsLength,
  segsToPath,
  shiftSegs,
  smooth,
  smoothSegs,
  reverseSegs,
  sloperUnderlay,
  text,
} from './kit';
import { FILL_INDIGO, fitViewBox, makeLesson, seq } from './_unit6b';

/**
 * 6-15 連帽（兩片式）：畫在前領圍上方。頭部尺寸用常用參考值。
 */
const HEAD_CIRC = 56; // 頭圍（參考值）
const HEAD_ROUND = 61; // 從 SNP 經頭頂到另一側 SNP 的往返長（參考值，約 60～62）
const EASE_W = 2; // 帽寬活動量
const EASE_H = 2; // 帽高活動量

function build(params: Parameters<ReturnType<typeof makeLesson>['build']>[0]): PatternDraft {
  const g = computeBodiceGeometry(params);
  const TW = g.bodyWidth;
  const WL = params.BL;
  const SNP = g.frontSNP;

  const W = HEAD_CIRC / 2 + EASE_W; // 帽寬
  const H = HEAD_ROUND / 2 + EASE_H; // 帽高（自 SNP 高度往上）
  const yTop = SNP.y - H;
  const xBack = TW - W;

  // 帽底：前領圍（FNP→SNP）＋ 後領圍（接在 SNP 後面）
  const backShift = shiftSegs(g.backNeckCurve, SNP.x - g.backSNP.x, SNP.y - g.backSNP.y);
  const A2act = pt(SNP.x - g.backNeckWidth, SNP.y + g.backNeckRise);
  const lf = segsLength(g.frontNeckCurve);
  const lb = segsLength(g.backNeckCurve);
  const neckLen = lf + lb;
  // 帽底：把前後領圍接成一條平順的線（長度 = 領圍長），朝後微微上揚
  const bottomFor = (c: number) => {
    const end = pt(g.FNP.x - c * 0.99, g.FNP.y - c * 0.12);
    const m = pt((g.FNP.x + end.x) / 2, (g.FNP.y + end.y) / 2 + 1.1);
    return { end, segs: smoothSegs([g.FNP, m, end]) };
  };
  let cc = neckLen;
  for (let i = 0; i < 6; i += 1) cc *= neckLen / segsLength(bottomFor(cc).segs);
  const A2 = bottomFor(cc).end;
  const bottomSegs = bottomFor(cc).segs;
  const bottomD = segsToPath(bottomSegs);
  const snpMark = pt(g.FNP.x - (g.FNP.x - A2.x) * (lf / neckLen) * 0.99, SNP.y + 0.8);
  const baseD = `${segsToPath(g.frontNeckCurve)}`;
  const backD = segsToPath(backShift);

  // 帽緣與帽頂
  const Ft = pt(TW - 3.5, yTop + 4.5);
  const topP = pt(TW - 0.46 * W, yTop);
  const backP1 = pt(TW - 0.86 * W, yTop + 0.18 * H);
  const backP2 = pt(xBack, yTop + 0.55 * H);
  const backP3 = pt(xBack + 1.2, SNP.y - 3.5);
  const frontEdgePts = [g.FNP, pt(TW + 0.6, SNP.y - 0.25 * H), pt(TW - 0.4, SNP.y - 0.62 * H), Ft];
  const seamPts = [Ft, topP, backP1, backP2, backP3, A2];
  const frontEdgeD = smooth(frontEdgePts);
  const seamD = smooth(seamPts);
  const full = `${smooth(frontEdgePts)} ${smooth(seamPts).replace(/^M [\d.-]+ [\d.-]+ /, '')} ${continuePath(reverseSegs(bottomSegs))} Z`;

  const base = sloperUnderlay(g, { part: 'front', prefix: 'base' });

  const steps: PatternDraft['steps'] = [
    {
      id: 'step-1-measure',
      stepNumber: 1,
      title: '準備頭部尺寸',
      formula: `頭圍 ${HEAD_CIRC} cm；往返長 ${HEAD_ROUND} cm（參考值）`,
      action: `連帽需要兩個頭部尺寸。頭圍：繞著額頭和後腦最突出的地方量一圈。往返長：從頸側點（SNP）出發，經過頭頂，量到另一邊的 SNP。這一課沒有真人尺寸，所以用常見的成人參考值：頭圍約 ${HEAD_CIRC} cm，往返長約 ${HEAD_ROUND} cm（一般在 60～62 cm）。`,
      why: '帽子要罩住整顆頭，所以版型的大小直接由頭的大小決定，不能像衣服那樣只用胸圍推算。每個人頭型不同，實際製作時請量自己（或穿的人）的尺寸。',
      proTip: '量頭圍時皮尺不要拉太緊，也不要把頭髮壓扁。如果要戴在髮型比較蓬的頭上，可以多留一點活動量。',
      shapes: seq([
        path('s1-front-neck', baseD, 'structure', { accent: 'indigo', strokeWidth: 1.3, transient: true }),
                text('s1-t1', pt(TW - W / 2, yTop + H * 0.35), `頭圍 ${HEAD_CIRC} cm`, { anchor: 'middle', accent: 'amber', weight: 'semibold', size: 'md' }),
        text('s1-t2', pt(TW - W / 2, yTop + H * 0.35 + 2.4), `往返長 ${HEAD_ROUND} cm`, { anchor: 'middle', accent: 'amber', weight: 'semibold', size: 'md' }),
      ]),
    },
    {
      id: 'step-2-neckline',
      stepNumber: 2,
      title: '量帽底要接的領圍',
      formula: `帽底 = 前領圍 ${fmt(lf)} ＋ 後領圍 ${fmt(lb)} = ${fmt(neckLen)} cm`,
      action: `帽子的底邊要縫在衣身領圍上。先量前領圍曲線，約 ${fmt(lf)} cm，再量後領圍曲線，約 ${fmt(lb)} cm。把後領圍接在 SNP 後面，連成一條長線，總長約 ${fmt(neckLen)} cm，這就是帽底的長度。`,
      why: '帽子是接在領圍上的，所以帽底長度必須等於領圍長度。領圍的曲線順著脖子一圈，把前後接起來，就能看到帽底要有的彎度。',
      proTip: '前領圍我們用原型的長度；如果前領圍已經改過（挖深或加寬），一定要改量新的領圍長度。',
      shapes: seq([
        path('s2-front', baseD, 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true }),
        path('s2-back', backD, 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true }),
        text('s2-a', add(A2act, pt(-0.4, 1.6)), 'A′', { anchor: 'end', accent: 'amber', weight: 'semibold' }),
        text('s2-t', pt(SNP.x - 2, SNP.y + 6.5), `帽底 ${fmt(neckLen)} cm`, { anchor: 'end', accent: 'amber', weight: 'semibold' }),
      ]),
    },
    {
      id: 'step-3-box',
      stepNumber: 3,
      title: '決定帽高與帽寬',
      formula: `帽寬 = 頭圍 ÷ 2 + ${EASE_W} = ${fmt(W)} cm；帽高 = 往返長 ÷ 2 + ${EASE_H} = ${fmt(H)} cm`,
      action: `帽寬是 ${HEAD_CIRC} ÷ 2 + ${EASE_W} = ${fmt(W)} cm，從前中心線向後量。帽高是 ${HEAD_ROUND} ÷ 2 + ${EASE_H} = ${fmt(H)} cm，從 SNP 的高度往上量。畫出一個方框，帽子的外形就在裡面。`,
      why: '頭圍的一半，大約就是頭從前到後的距離。往返長的一半，就是從脖子到頭頂的距離。再各加一點活動量，戴上去才不會緊，也有空間放頭髮。',
      proTip: `加的活動量是設計值，我們用 ${EASE_W} cm。想要帽子更寬鬆、可以拉到頭後面，就多加 1～2 cm；想要合頭，就少加。`,
      shapes: seq([
        path('s3-box', `M ${xBack.toFixed(2)} ${yTop.toFixed(2)} L ${TW.toFixed(2)} ${yTop.toFixed(2)} L ${TW.toFixed(2)} ${SNP.y.toFixed(2)} L ${xBack.toFixed(2)} ${SNP.y.toFixed(2)} Z`, 'construction', { accent: 'indigo', dashArray: DASH }),
        dim('s3-w', pt(xBack, yTop), pt(TW, yTop), `${fmt(W)}`, { accent: 'amber', offset: { dx: 0, dy: -1.2 } }),
        dim('s3-h', pt(TW + 2.5, yTop), pt(TW + 2.5, SNP.y), `${fmt(H)}`, { orientation: 'vertical', accent: 'amber', offset: { dx: 1.2, dy: 0 } }),
      ]),
    },
    {
      id: 'step-4-front',
      stepNumber: 4,
      title: '畫前緣線（臉部開口）',
      formula: '前緣線：FNP 往上，再順著額頭彎向帽頂',
      action: '從前領圍的起點 FNP 沿前中心線往上畫，到一半高度後慢慢往後彎，一直畫到帽頂前面的轉角。這條線是臉部開口的邊緣，要圓順、不要有折角。',
      why: '前緣線會貼在額頭和臉頰旁邊。曲線太直，帽子戴起來會頂到額頭；彎太多，帽子會遮住視線。',
      proTip: '前緣線常會再折邊車一道，或穿鬆緊帶、抽繩。要穿抽繩的話，記得預留縫份和穿繩通道。',
      shapes: seq([
        path('s4-front', frontEdgeD, 'structure', { accent: 'indigo', strokeWidth: 1.3, duration: 1.8 }),
        point('s4-ft', Ft, '', { accent: 'amber' }),
        text('s4-t', pt(TW + 1.2, SNP.y - 0.4 * H), '前緣線', { anchor: 'start', accent: 'amber', weight: 'semibold' }),
      ]),
    },
    {
      id: 'step-5-crown',
      stepNumber: 5,
      title: '畫帽頂圓弧（中心縫線）',
      formula: '圓弧：前緣轉角 → 帽頂最高點 → 後腦最凸處',
      action: '從前緣線的終點，沿著方框的頂端畫一條圓順的弧線，經過最高點，再往後彎到最後面的凸出處。這條弧線是左右兩片帽子縫在一起的中心縫線。',
      why: '帽頂要有圓弧，才包得住頭的圓形。方框的角是不能直接用的，頭是圓的，直角的帽子會在頭頂撐出尖角。',
      proTip: '最高點大約在前後寬度的中間。偏前會讓帽子往前塌，偏後會讓額頭那邊太空。畫好用手比一下帽頂的弧度是否像頭的形狀。',
      shapes: seq([
        path('s5-seam', smooth([Ft, topP, backP1, backP2]), 'structure', { accent: 'indigo', strokeWidth: 1.3, duration: 2.0 }),
        point('s5-top', topP, '', { accent: 'amber' }),
        text('s5-t', pt(topP.x, topP.y - 1.2), '最高點', { anchor: 'middle', accent: 'amber', weight: 'semibold' }),
      ]),
    },
    {
      id: 'step-6-back',
      stepNumber: 6,
      title: '畫後方弧線回到領圍',
      formula: '後方：後腦凸處 → 收回後領圍終點 A′',
      action: '從後腦最凸的地方，沿著脖子往下收，圓順地連回後領圍的終點 A′。這一段是後中心的邊，會和另一片的相同線縫在一起。',
      why: '後腦比脖子寬很多，所以帽子的後面要先往外鼓，再收回到領圍。收得太快，帽子會勒住後腦；收得太慢，帽子後面會空蕩蕩。',
      proTip: '這一段弧線的凸出量是設計值：想要帽子比較立體、能容納盤起的頭髮，就畫得更凸一點。',
      shapes: seq([
        path('s6-back', smooth([backP2, backP3, A2]), 'structure', { accent: 'indigo', strokeWidth: 1.3, duration: 1.6 }),
        point('s6-a', A2, '', { accent: 'amber' }),
      ]),
    },
    {
      id: 'step-7-check',
      stepNumber: 7,
      title: '檢查帽底長度',
      formula: `帽底長 = 領圍長 ${fmt(neckLen)} cm`,
      action: `用皮尺沿著帽底曲線量，應該和領圍長 ${fmt(neckLen)} cm 一樣。如果帽底比領圍短，就把 A′ 往後加長；比較長，就把 A′ 往前縮短，再把後方弧線跟著順一次。`,
      why: '帽底縫到衣身領圍上，兩邊長度差太多就會一邊皺、一邊鬆。這個長度是帽子穿起來服不服貼的關鍵。',
      proTip: '帽子縫上去後，後頸那裡容易被帽子往後拉，變成領圍往後掉。如果發現會往後拉，可以把後領圍多挖低一點或把帽底稍微縮短 0.5 cm。',
      shapes: seq([
        path('s7-base1', bottomD, 'structure', { accent: 'amber', strokeWidth: 1.4 }),
        text('s7-snp', add(snpMark, pt(0, 1.8)), 'SNP 記號', { anchor: 'middle', accent: 'amber', weight: 'semibold' }),
        text('s7-t', pt(A2.x + 3, A2.y + 4), `量到 ${fmt(neckLen)} cm`, { anchor: 'start', accent: 'amber', weight: 'semibold' }),
      ]),
    },
    {
      id: 'step-8-two-piece',
      stepNumber: 8,
      title: '兩片式與三片式',
      formula: '兩片式：左右各一片，沿中心縫線縫合',
      action: '這一課做的是兩片式帽子：左右各一片，沿著剛畫的中心縫線（帽頂加後方）縫起來。三片式則是在中間再加一條窄長的布條，從額頭經過頭頂連到後頸，帽子會更立體。',
      why: '兩片式縫線少、容易做，帽子比較扁平；三片式因為加了中間布條，帽頂更有弧度，更貼頭，但要多一條縫線，做起來比較費工。',
      proTip: '休閒運動服多用兩片式，比較省工；外套和斗篷想要挺立的帽型，常用三片式。這一課只示範兩片式。',
      shapes: seq([
        path('s8-seam', seamD, 'structure', { accent: 'amber', strokeWidth: 1.6, duration: 2.0 }),
        text('s8-t', pt(topP.x, topP.y - 1.2), '中心縫線（左右片縫合）', { anchor: 'middle', accent: 'amber', weight: 'semibold' }),
      ]),
    },
    {
      id: 'step-9-finish',
      stepNumber: 9,
      title: '完成：帽片（左右各一片）',
      formula: '帽片外框：前緣線 ＋ 中心縫線 ＋ 帽底',
      action: '把帽片的外框描成粗線：前緣線、帽頂與後方的中心縫線、帽底（領圍）。紙型標上「帽片」，布要裁兩片（左右相反）。',
      why: '前緣線不縫，是臉部開口；中心縫線縫在一起；帽底縫到衣身領圍上。三條邊各有不同用途，標清楚才不會縫錯。',
      proTip: '頭圍、往返長是這一課使用的參考值；實際製作前請量實際的頭型，並先用假縫布試戴，再修正帽高和帽寬。',
      shapes: ((): PatternShape[] =>
        seq([
          path('s9-hood', full, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 3.0, fill: FILL_INDIGO }),
          text('s9-l', pt(TW - W * 0.45, yTop + H * 0.5), '帽片（左右各一）', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 3.0 }),
        ], 0.5))(),
    },
  ];

  const all: PatternShape[] = [...base, ...steps.flatMap((s) => s.shapes)];
  void add; void L;
  return {
    viewBox: fitViewBox(all, { left: 4, right: 6, top: 4, bottom: 4 }, { minX: g.sideX - 1, maxY: WL + 3 }),
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '頭圍（參考值）', formula: '請改量實際頭型', value: `${HEAD_CIRC} cm` },
      { label: '往返長（參考值）', formula: 'SNP 過頭頂到另一側 SNP', value: `${HEAD_ROUND} cm` },
      { label: '帽寬', formula: '頭圍 ÷ 2 ＋ 活動量', value: `${fmt(W)} cm` },
      { label: '帽高', formula: '往返長 ÷ 2 ＋ 活動量', value: `${fmt(H)} cm` },
    ],
    base,
    steps,
  };
}

export default makeLesson('6-15', build, ['B', 'BL']);
