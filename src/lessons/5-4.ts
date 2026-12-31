import type { LessonModule, PatternDraft } from '../types/pattern';
import { DASH, L, continuePath, dim, fmt, path, point, pt, reverseSegs, text } from './kit';
import {
  boundsOf,
  capPolyline,
  computeSleeveGeometry,
  grainLine,
  notchTick,
  polyLength,
  sleeveUnderlay,
  smoothCurve,
} from './_unit5a';

/** 5-4 接袖版型的結構變化：袖山高低對袖幅的影響，再改成五分袖、縮窄袖口 */
function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const s = computeSleeveGeometry(params);
  const capH = s.capHeight;
  const fs = s.frontSlantLength;
  const bs = s.backSlantLength;
  const D = 2; // 示範的袖山升降量
  const widthAt = (h: number) => Math.sqrt(fs * fs - h * h) + Math.sqrt(bs * bs - h * h);
  const half = (h: number) => ({ f: Math.sqrt(fs * fs - h * h), b: Math.sqrt(bs * bs - h * h) });
  const wStd = s.sleeveWidth;
  const hLow = capH - D;
  const hHigh = capH + D;
  const wLow = widthAt(hLow);
  const wHigh = widthAt(hHigh);
  const perCm = (widthAt(capH - 1) - widthAt(capH + 1)) / 2;

  const Ls = s.elbowY; // 五分袖：到袖肘線
  const TAPER = 3; // 袖口每邊收進（參考值）
  const CB = pt(-s.backHalfWidth + TAPER, Ls);
  const CF = pt(s.frontHalfWidth - TAPER, Ls);
  const cuffW = CF.x - CB.x;
  const phi = Math.atan(TAPER / (Ls - capH));
  const drop = ((cuffW / 2) * Math.tan(phi / 2));
  const xm = (CB.x + CF.x) / 2;
  const hem = smoothCurve([CB, pt(xm, Ls + drop), CF]);
  const hemRev = smoothCurve([CF, pt(xm, Ls + drop), CB]);
  const seamLen = Math.hypot(TAPER, Ls - capH);
  const cap = capPolyline(s);
  const capLen = polyLength(cap);
  const flat = s.frontNotchLength;
    const outline = `${L(CB, s.backUnderarm)} ${continuePath(reverseSegs(s.backCap))} ${continuePath(s.frontCap)} ${L(s.frontUnderarm, CF).replace(/^M [\d.-]+ [\d.-]+ /, '')} ${continuePath(hemRev.segs)} Z`;

  const vb = boundsOf([...cap, ...hem.pts, pt(0, -3.5), pt(0, Ls + drop + 5), pt(-s.backHalfWidth - 8, 0), pt(s.frontHalfWidth + 9, 0)], 5);
  const k = Math.max(1, vb.width / 63);
  const hl = half(hLow);
  const hh = half(hHigh);

  return {
    viewBox: vb,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '袖山高（標準）', formula: '肩點中點到胸圍線 × 5/6', value: `${fmt(capH)} cm` },
      { label: '袖幅（標準）', formula: '前 AH 斜線 + 後 AH+1+★ 斜線', value: `${fmt(wStd)} cm` },
      { label: `袖山降低 ${D} cm`, formula: '斜線長不變', value: `袖幅 ${fmt(wLow)} cm` },
      { label: `袖山升高 ${D} cm`, formula: '斜線長不變', value: `袖幅 ${fmt(wHigh)} cm` },
      { label: '五分袖袖長', formula: 'SL/2 + 2.5（到袖肘線）', value: `${fmt(Ls)} cm` },
      { label: '新袖口寬', formula: '袖幅 − 每邊收進 3 cm × 2', value: `${fmt(cuffW)} cm` },
    ],
    base: sleeveUnderlay(s, Ls + 3),
    steps: [
      {
        id: 'step-1-look',
        stepNumber: 1,
        title: '先看袖原型的兩個尺寸',
        formula: '袖山高決定袖子「立」多高，袖幅決定袖子「寬」多少',
        action: `淡淡的線是袖原型。它有兩個關鍵尺寸：袖山高 ${fmt(capH)} cm（袖山點到袖幅線的高度），袖幅 ${fmt(wStd)} cm（袖幅線的寬度）。這一課先看這兩個數字怎麼互相影響，再把原型改成短一點、袖口窄一點的袖子。`,
        why: '袖山高和袖幅像蹺蹺板，一個變大，另一個就變小。懂了這個關係，你就可以依照款式，調整袖子的外型和手臂的活動量。',
        proTip: '做任何袖子變化前，先把原型描在另一張紙上，保留一份原本的。改壞了，才能回到起點。',
        shapes: [
          dim('s1-h', pt(-s.backHalfWidth - 3, 0), pt(-s.backHalfWidth - 3, capH), `袖山高 ${fmt(capH)}`, { orientation: 'vertical', offset: { dx: -1.4 * k, dy: 0 }, accent: 'amber' }),
          dim('s1-w', s.backUnderarm, s.frontUnderarm, `袖幅 ${fmt(wStd)}`, { orientation: 'horizontal', offset: { dx: 0, dy: -1.4 * k }, accent: 'indigo', delay: 0.6 }),
        ],
      },
      {
        id: 'step-2-slant',
        stepNumber: 2,
        title: '袖幅是怎麼來的：斜線長不變',
        formula: `前斜線 = 前 AH ${fmt(fs)}；後斜線 = 後 AH + 1 + ★ = ${fmt(bs)}`,
        action: `袖幅是用兩條斜線畫出來的：從袖山點往前斜 ${fmt(fs)} cm，往後斜 ${fmt(bs)} cm，碰到袖幅線的點就是腋下點。這兩個長度是由身片袖襱量來的，是固定的。所以袖山高一旦改變，袖幅線的位置不同，斜線碰到的地方也會跟著不同。`,
        why: '斜線的長度代表袖襱的長度，如果亂改，袖子就縫不上袖襱。所以要記得：斜線長不變，只改高度。改高度時，袖幅自然會變。',
        proTip: '這是直角三角形的道理：斜邊固定時，高越高，底邊越短。你不需要算，用圓規以袖山點為圓心、斜線長為半徑畫弧，就能找到新的腋下點。',
        shapes: [
          path('s2-f', L(s.capTop, s.frontUnderarm), 'structure', { accent: 'indigo', transient: true, duration: 1.0 }),
          path('s2-b', L(s.capTop, s.backUnderarm), 'structure', { accent: 'amber', transient: true, delay: 0.8, duration: 1.0 }),
          text('s2-tf', pt(s.frontHalfWidth * 0.55 + 0.8 * k, capH * 0.35), `前 ${fmt(fs)}`, { accent: 'indigo', anchor: 'start', delay: 1.0 }),
          text('s2-tb', pt(-s.backHalfWidth * 0.55 - 0.8 * k, capH * 0.35), `後 ${fmt(bs)}`, { accent: 'amber', anchor: 'end', delay: 1.6 }),
        ],
      },
      {
        id: 'step-3-low',
        stepNumber: 3,
        title: '低袖山：袖山降低，袖幅變寬',
        formula: `袖山高 ${fmt(capH)} − ${D} = ${fmt(hLow)} cm`,
        action: `把袖幅線往上移 ${D} cm，袖山高變成 ${fmt(hLow)} cm。斜線長不變，所以腋下點往兩邊跑：前 ${fmt(hl.f)} cm、後 ${fmt(hl.b)} cm，袖幅變成 ${fmt(wLow)} cm，比原來寬 ${fmt(wLow - wStd)} cm。`,
        why: '低袖山的袖子，上臂部分布比較多，手臂往旁邊舉的時候，袖子不容易被拉住，活動量大。缺點是手臂放下時，腋下會堆出皺褶。',
        proTip: '低袖山常用在運動服、工作服和寬鬆的外套。身片的袖襱要同時挖深一點，才能和這種袖子搭配，下一單元的寬袖會學到。',
        shapes: [
          path('s3-w', L(pt(-hl.b, hLow), pt(hl.f, hLow)), 'construction', { accent: 'indigo', dashArray: DASH, transient: true, duration: 0.8 }),
          path('s3-f', L(s.capTop, pt(hl.f, hLow)), 'structure', { accent: 'indigo', transient: true, delay: 0.6, duration: 0.8 }),
          path('s3-b', L(s.capTop, pt(-hl.b, hLow)), 'structure', { accent: 'indigo', transient: true, delay: 1.0, duration: 0.8 }),
          dim('s3-dim', pt(-hl.b, hLow), pt(hl.f, hLow), `${fmt(wLow)}`, { orientation: 'horizontal', offset: { dx: 0, dy: -1.3 * k }, accent: 'amber', delay: 1.6 }),
        ],
      },
      {
        id: 'step-4-high',
        stepNumber: 4,
        title: '高袖山：袖山升高，袖幅變窄',
        formula: `袖山高 ${fmt(capH)} + ${D} = ${fmt(hHigh)} cm`,
        action: `反過來，把袖幅線往下移 ${D} cm，袖山高變成 ${fmt(hHigh)} cm。斜線長不變，腋下點往中間靠：前 ${fmt(hh.f)} cm、後 ${fmt(hh.b)} cm，袖幅變成 ${fmt(wHigh)} cm，比原來窄 ${fmt(wStd - wHigh)} cm。`,
        why: '高袖山的袖子，手臂放下時很貼身，腋下很平整，外型漂亮。缺點是手臂往旁邊舉時，袖子會被拉住，活動量比較小。',
        proTip: '高袖山常用在西裝、合身的襯衫。因為手臂大多數時間是垂放的，外型比活動量更重要。需要抬手的款式，要靠身片的鬆份來補。',
        shapes: [
          path('s4-w', L(pt(-hh.b, hHigh), pt(hh.f, hHigh)), 'construction', { accent: 'amber', dashArray: DASH, transient: true, duration: 0.8 }),
          path('s4-f', L(s.capTop, pt(hh.f, hHigh)), 'structure', { accent: 'amber', transient: true, delay: 0.6, duration: 0.8 }),
          path('s4-b', L(s.capTop, pt(-hh.b, hHigh)), 'structure', { accent: 'amber', transient: true, delay: 1.0, duration: 0.8 }),
          dim('s4-dim', pt(-hh.b, hHigh), pt(hh.f, hHigh), `${fmt(wHigh)}`, { orientation: 'horizontal', offset: { dx: 0, dy: 1.3 * k }, accent: 'indigo', delay: 1.6 }),
        ],
      },
      {
        id: 'step-5-compare',
        stepNumber: 5,
        title: '比較：每升降 1 cm，袖幅差多少',
        formula: `袖山每升高 1 cm，袖幅約減少 ${fmt(perCm)} cm`,
        action: `把三種袖山放在一起比：低袖山袖幅 ${fmt(wLow)} cm、標準 ${fmt(wStd)} cm、高袖山 ${fmt(wHigh)} cm。以標準袖山附近來算，袖山每升高 1 cm，袖幅大約減少 ${fmt(perCm)} cm。新文化式的標準袖山高，是在活動量和外型之間取的平衡。`,
        why: '知道這個比例，你就可以自己決定要多少。例如想讓袖子再寬鬆 2 cm，就把袖山降低一點點。不需要重新畫，在原型上改就可以。',
        proTip: `改了袖山高以後，袖山曲線要重新畫，並且量一次袖山弧線，吃勢要維持在 AH 的 7～8% 左右（原型是 ${fmt(s.ease)} cm）。本課後面的袖子仍使用標準袖山，不改這個。`,
        shapes: [
          path('s5-std', L(s.backUnderarm, s.frontUnderarm), 'construction', { dashArray: DASH, transient: true, duration: 0.5 }),
          path('s5-low', L(pt(-hl.b, hLow), pt(hl.f, hLow)), 'construction', { accent: 'indigo', dashArray: DASH, transient: true, delay: 0.3, duration: 0.6 }),
          path('s5-high', L(pt(-hh.b, hHigh), pt(hh.f, hHigh)), 'construction', { accent: 'amber', dashArray: DASH, transient: true, delay: 0.6, duration: 0.6 }),
          text('s5-tl', pt(hl.f + 1 * k, hLow - 0.4), `低 ${fmt(wLow)}`, { accent: 'indigo', anchor: 'start', delay: 0.8 }),
          text('s5-ts', pt(s.frontHalfWidth + 1 * k, capH + 0.4), `標準 ${fmt(wStd)}`, { accent: 'slate', anchor: 'start', delay: 1.0 }),
          text('s5-th', pt(hh.f + 1 * k, hHigh + 1.6), `高 ${fmt(wHigh)}`, { accent: 'amber', anchor: 'start', delay: 1.2 }),
        ],
      },
      {
        id: 'step-6-length',
        stepNumber: 6,
        title: '縮短袖長：做成五分袖',
        formula: `袖長 = SL/2 + 2.5 = ${fmt(Ls)} cm`,
        action: `這一課改標準袖山的袖子。先決定袖長：畫到原型的袖肘線，袖長是 ${fmt(Ls)} cm。把袖肘線描成新的袖口線，下面多的部分就不要了。`,
        why: '袖長是最簡單的變化，只要改袖口線的位置。袖肘線是手肘的位置，畫在這裡的袖口，穿起來剛好在手肘附近，叫五分袖。',
        proTip: '想要七分袖、短袖，就把袖口線往上或往下移，方法都一樣。袖子越短，袖口可以越寬，因為手臂越靠近上臂越粗。',
        shapes: [
          path('s6-cuff', L(s.backElbow, s.frontElbow), 'structure', { accent: 'indigo', transient: true, duration: 1.0 }),
          dim('s6-dim', pt(s.frontHalfWidth + 3, 0), pt(s.frontHalfWidth + 3, Ls), `${fmt(Ls)}`, { orientation: 'vertical', offset: { dx: 1.3 * k, dy: 0 }, accent: 'amber', delay: 0.8 }),
        ],
      },
      {
        id: 'step-7-cuff',
        stepNumber: 7,
        title: '縮窄袖口：兩邊各收進 3 cm',
        formula: `新袖口寬 = ${fmt(wStd)} − 3 × 2 = ${fmt(cuffW)} cm`,
        action: `袖原型是筒狀，袖口和袖幅一樣寬。手臂越往下越細，所以要把袖口收窄。在袖口線上，從前、後兩端各往中間量 ${TAPER} cm，做記號。新的袖口寬是 ${fmt(cuffW)} cm。${TAPER} cm 是常用的參考值，要看手臂粗細和款式。`,
        why: '袖口太寬，袖子會晃來晃去，看起來不俐落。收窄之後，袖子貼近手臂，有線條感。但也不能收太窄，要讓拳頭、手肘能夠彎曲和穿過。',
        proTip: '袖口要大到能讓手穿過去，手肘也要能彎曲。收得太窄的袖子，要加開衩或拉鍊。這個尺寸每個人不一樣，記得量你自己的手臂和拳頭，再決定收進多少。',
        shapes: [
          point('s7-cb', CB, '', { accent: 'amber' }),
          point('s7-cf', CF, '', { accent: 'amber', delay: 0.4 }),
          dim('s7-dim', CB, CF, `${fmt(cuffW)}`, { orientation: 'horizontal', offset: { dx: 0, dy: 1.6 * k }, accent: 'amber', delay: 0.8 }),
        ],
      },
      {
        id: 'step-8-seam',
        stepNumber: 8,
        title: '畫袖下線',
        formula: '袖下線：腋下點 → 新袖口端點',
        action: `用直線，把後腋下點連到後袖口端點，前腋下點連到前袖口端點。兩條袖下線都長 ${fmt(seamLen)} cm。因為前後各收進一樣的量，所以前後袖下線一樣長，縫的時候才對得上。`,
        why: '袖下線是兩片袖布縫合的地方，前後長度不同，縫起來就會有一邊多出來。這也是為什麼前後都要收同樣的 3 cm。',
        proTip: '畫好後用尺量一次兩條袖下線，長度必須一樣。再把袖下線靠在一起，看看腋下點的地方有沒有折角。',
        shapes: [
          path('s8-b', L(s.backUnderarm, CB), 'structure', { accent: 'indigo', duration: 1.0 }),
          path('s8-f', L(s.frontUnderarm, CF), 'structure', { accent: 'indigo', delay: 0.8, duration: 1.0 }),
          text('s8-t', pt(s.frontHalfWidth + 1 * k, (capH + Ls) / 2), `${fmt(seamLen)}`, { accent: 'amber', anchor: 'start', delay: 1.6 }),
        ],
      },
      {
        id: 'step-9-hem',
        stepNumber: 9,
        title: '袖口線畫成微彎，兩端和袖下線垂直',
        formula: `袖口線中間往下約 ${fmt(drop)} cm`,
        action: `袖下線斜了，袖口線如果還是水平，袖子縫成筒之後，袖口在縫線的地方會有一個折角。把袖口線畫成微微彎的弧線，兩端和袖下線成直角，中間往下彎約 ${fmt(drop)} cm。`,
        why: '縮窄的袖子縫起來像一個圓錐。圓錐攤平，下緣是一條彎的弧線。如果硬畫成直線，縫好後袖口會一邊高一邊低，或在縫線處翹起來。',
        proTip: `${fmt(drop)} cm 是由收進量和袖長算出來的。收進越多、袖子越短，彎得越明顯。要檢查，把兩條袖下線靠在一起，看袖口線是不是順接成一條圓弧。`,
        shapes: [
          path('s9-hem', hem.d, 'structure', { accent: 'indigo', strokeWidth: 1.3, duration: 1.6 }),
          dim('s9-drop', pt(CF.x + 1.5, Ls), pt(CF.x + 1.5, Ls + drop), `${fmt(drop)}`, { orientation: 'vertical', offset: { dx: 1.2 * k, dy: 0 }, accent: 'amber', delay: 1.4 }),
        ],
      },
      {
        id: 'step-10-finish',
        stepNumber: 10,
        title: '完成：五分窄口袖',
        formula: `袖長 ${fmt(Ls)} cm，袖口 ${fmt(cuffW)} cm，袖山弧線 ${fmt(s.capLength)} cm`,
        action: `用粗線描出完成的外框：袖山弧線 ${fmt(s.capLength)} cm（不變）、袖下線、袖口弧線。標上「袖片」、前、後、合印和布紋線。合印從腋下點沿袖山弧線量 ${fmt(flat)} cm，前 1 個、後 2 個。`,
        why: '袖山和袖原型完全一樣，所以仍然可以縫在原本的袖襱上，吃勢也沒有改變。我們只改了袖口那一頭，是最安全、最常用的變化。',
        proTip: '改完版型，一定要先用薄布做一件樣衣，手臂彎起來看看袖肘、袖口緊不緊。覺得緊，就把袖口收進的量減小。',
        shapes: [
          path('s10-outline', outline, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 3.0 }),
          text('s10-label', pt(-4.5, Ls * 0.55), '袖片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 2.6 }),
          text('s10-front', pt(s.frontHalfWidth * 0.65, Ls * 0.55), '前', { anchor: 'middle', accent: 'slate', delay: 2.8 }),
          text('s10-back', pt(-s.backHalfWidth * 0.65, Ls * 0.55), '後', { anchor: 'middle', accent: 'slate', delay: 2.8 }),
          ...notchTick('s10-nb', cap, flat, 1, 0.9, 2, 2.4),
          ...notchTick('s10-nf', cap, capLen - flat, 1, 0.9, 1, 2.4),
          ...grainLine('s10-grain', 0, 4, Ls - 3, k, 2.6),
          path('s10-top', L(pt(0, 0), pt(0, 0.9)), 'structure', { accent: 'amber', strokeWidth: 1.2, delay: 2.6, duration: 0.3 }),
          text('s10-top-t', pt(0, -1.2 * k), '袖山點', { accent: 'slate', anchor: 'middle', delay: 2.8 }),
        ],
      },
    ],
  };
}

const lesson: LessonModule = { id: '5-4', paramKeys: ['B', 'BL', 'W', 'SL'], build };
export default lesson;
