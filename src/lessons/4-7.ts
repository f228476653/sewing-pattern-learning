import type { LessonModule, PatternDraft } from '../types/pattern';
import { DASH, L, computeBodiceGeometry, dim, fmt, path, pt, sloperUnderlay, smooth, text } from './kit';
import type { Pt } from './kit';
import { bodyPaths, bodyViewBox, computeBody, type SideSpec } from './_unit4a';

/**
 * 4-7 輪廓線條變化：H、I、A、X 四種輪廓的脇邊線畫法，完成 A 字衣身。
 */
function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const g = computeBodiceGeometry(params);
  const o = { drop: 2, eB: 1, eF: 1, backClose: 0.5, frontClose: 2 / 3, ext: 0.5, spread: 3 };
  const b = computeBody(g, o);
  const sh = b.sh;
  const WL = b.WL;
  const LEN = 28; // 腰圍線下 28 cm（及臀再長 10 cm，輪廓差異才看得清楚）
  const hemY = WL + LEN;
  const yBL = g.bustLineY;
  const FL = 3; // A 字：每條脇邊在下襬外移
  const WIN = 2.5; // X 字：腰圍處內收
  const XOUT = 2; // X 字：下襬外移

  /** 往外 = 後片 x 變大、前片 x 變小 */
  type Kind = 'H' | 'I' | 'A' | 'X';
  const sides = (k: Kind): { sb: SideSpec; sf: SideSpec } => {
    const pts = (base: Pt, s: 1 | -1): Pt[] => {
      const at = (dx: number, y: number) => pt(base.x + s * dx, y);
      if (k === 'H') return [base, at(0, hemY)];
      if (k === 'I') return [base, at(-1, hemY)];
      if (k === 'A') return [base, at(FL, hemY)];
      return [base, at(-WIN, WL), at(XOUT, hemY)];
    };
    const smoothIt = k === 'X';
    return { sb: { pts: pts(b.UB, 1), smooth: smoothIt }, sf: { pts: pts(b.UF, -1), smooth: smoothIt } };
  };
  const kinds: Kind[] = ['H', 'I', 'A', 'X'];
  const lineOf = (k: Kind) => {
    const s = sides(k);
    const d = (sp: SideSpec, shift: (p: Pt) => Pt) => {
      const pts = sp.pts.map(shift);
      return sp.smooth ? smooth(pts) : L(...pts);
    };
    return { b: d(s.sb, (p) => p), f: d(s.sf, sh) };
  };
  /** 顯示到第 upto 種為止（只在這一步出現），最新的用橘色 */
  const show = (step: number, upto: number) =>
    kinds.slice(0, upto + 1).flatMap((k, i) => {
      const fresh = i === upto;
      const ln = lineOf(k);
      const hemPt = sides(k).sb.pts[sides(k).sb.pts.length - 1];
      return [
        path(`s${step}-${k}-b`, ln.b, 'construction', { transient: true, dashArray: DASH, accent: fresh ? 'amber' : 'indigo', delay: fresh ? 0.2 : 0, duration: fresh ? 1.2 : 0.4 }),
        path(`s${step}-${k}-f`, ln.f, 'construction', { transient: true, dashArray: DASH, accent: fresh ? 'amber' : 'indigo', delay: fresh ? 0.8 : 0, duration: fresh ? 1.2 : 0.4 }),
        ...(fresh ? [text(`s${step}-${k}-t`, pt(hemPt.x, hemY + 2), k, { anchor: 'middle', size: 'lg', accent: 'amber', weight: 'bold', delay: 1.4 })] : []),
      ];
    });

  const A = sides('A');
  const P = bodyPaths(b, A.sb, A.sf);
  const hemHalf = g.bodyWidth + o.eB + o.eF + 2 * FL;
  const vb = bodyViewBox(b, hemY);

  return {
    viewBox: vb,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: 'A 型：每條脇邊下襬外移', formula: '設計值（常用 2～4 cm）', value: `${fmt(FL)} cm` },
      { label: 'X 型：腰圍內收', formula: '設計值（常用 2～3 cm）', value: `${fmt(WIN)} cm` },
      { label: 'A 型下襬半圍', formula: 'B/2 + 6 + 兩邊鬆份 + 兩邊外移', value: `${fmt(hemHalf)} cm` },
      { label: '衣長', formula: '腰圍線下 28 cm', value: `${fmt(hemY)} cm` },
    ],
    base: [
      ...sloperUnderlay(g, { part: 'back', prefix: 'bb' }),
      ...sloperUnderlay(g, { part: 'front', prefix: 'bf', dx: b.dxF }),
    ],
    steps: [
      {
        id: 'step-1-upper',
        stepNumber: 1,
        title: '上半身先畫好',
        formula: '輪廓只看袖襱底以下的脇邊線',
        action: '先照 4-2 的方法畫好肩線和袖襱。這一課所有輪廓的上半身都一樣，差別只在袖襱底以下的脇邊線怎麼走。',
        why: '穿衣服時，肩膀固定在肩膀上，所以肩線、領圍、袖襱不能大改。能表現不同輪廓的是袖襱底以下，也就是衣服垂下來的部分。',
        proTip: '看衣服的輪廓時，先看「肩」和「下襬」兩個地方的寬度，再看腰有沒有收，就能判斷是哪一種輪廓。',
        shapes: [
          path('s1-sh-b', P.back.shoulder, 'structure', { accent: 'indigo', duration: 0.8 }),
          path('s1-arm-b', P.back.arm, 'structure', { accent: 'indigo', delay: 0.7, duration: 1.4 }),
          path('s1-sh-f', P.front.shoulder, 'structure', { accent: 'indigo', delay: 2.0, duration: 0.8 }),
          path('s1-arm-f', P.front.arm, 'structure', { accent: 'indigo', delay: 2.7, duration: 1.5 }),
        ],
      },
      {
        id: 'step-2-h',
        stepNumber: 2,
        title: 'H 型：脇邊垂直',
        formula: '脇邊線 = 從腋下點垂直往下',
        action: '從腋下點垂直往下畫到下襬線，前後片都是。上下一樣寬，像英文字母 H 的兩條直線，也像一個方盒子。',
        why: 'H 型把身體包在一個直直的盒子裡，腰、臀都沒有特別強調。它最好畫，也最不挑身材。',
        proTip: '想要看起來更輕盈，H 型的布料要選比較垂的；選太硬挺的布，整件會像個紙箱。',
        shapes: show(2, 0),
      },
      {
        id: 'step-3-i',
        stepNumber: 3,
        title: 'I 型：下襬略收',
        formula: '脇邊線 = 腋下點往下，下襬向內 1 cm',
        action: '從腋下點往下畫，到下襬時往內縮 1 cm。這樣衣服比 H 型更修長、更貼身。',
        why: 'I 型的輪廓像一條直立的細長線，視覺上顯高、顯瘦。下襬往內收一點，是為了讓線條由上到下有一點收窄的感覺。',
        proTip: '下襬收太多，走路、坐下時會被拉住。I 型的衣長如果長過臀部，記得做開衩（4-3）。',
        shapes: show(3, 1),
      },
      {
        id: 'step-4-a',
        stepNumber: 4,
        title: 'A 型：下襬放寬',
        formula: `脇邊線 = 腋下點往下，下襬外移 ${fmt(FL)} cm`,
        action: `從腋下點往下斜斜畫到下襬，下襬比腋下點外移 ${fmt(FL)} cm。前、後片都一樣，兩片合起來下襬共增加 ${fmt(FL * 4)} cm。前、後中心線保持垂直，不要動。`,
        why: 'A 型從肩膀到下襬逐漸變寬，像字母 A。重心落在下方，看起來穩重、可愛，也能遮住腰臀。中心線留在垂直，是因為中心線要對著布的直紋，布才會順順地垂下來。',
        proTip: `外移 ${fmt(FL)} cm 是參考值，想更蓬就加多一點。外移很多（超過 6 cm 以上）時，脇邊會偏斜得很多，下襬要另外修成弧線，不然縫合後兩邊的下襬會有尖角。`,
        shapes: show(4, 2),
      },
      {
        id: 'step-5-x',
        stepNumber: 5,
        title: 'X 型：腰收、下襬放',
        formula: `腰圍線處內收 ${fmt(WIN)} cm，下襬外移 ${fmt(XOUT)} cm`,
        action: `在腰圍線上，從脇邊線往內 ${fmt(WIN)} cm 做記號；下襬往外 ${fmt(XOUT)} cm 做記號。把腋下點、腰圍記號、下襬記號用一條圓順的曲線連起來。`,
        why: 'X 型胸和臀寬、腰細，像字母 X，是最強調女性曲線的輪廓。腰往內收，才能顯出腰線。收腰的詳細畫法（還要加腰褶）在下一課。',
        proTip: `這裡只是示範單靠脇邊內收的畫法，內收 ${fmt(WIN)} cm 是參考值。如果收太多，光靠脇邊會讓腰部的布不夠順，必須再加腰褶。`,
        shapes: show(5, 3),
      },
      {
        id: 'step-6-compare',
        stepNumber: 6,
        title: '四種輪廓比一比',
        formula: 'H：直；I：窄；A：下寬；X：腰細',
        action: '四條線一起看：H 最直、I 比 H 窄一點、A 往外斜、X 在腰的地方凹進去。它們的上半身完全一樣，只有脇邊線不同。',
        why: '輪廓的「重心」決定視覺比例：A 型重心在下，顯得上半身小巧；X 型重心在腰；I 型和 H 型沒有明顯重心，看起來比較中性。選輪廓就是在選要讓別人先看到哪裡。',
        proTip: '同一個人穿 A 型和 I 型，看起來的身高和腰臀比例會不一樣。做之前可以先拿類似款式的衣服比一比。',
        shapes: [
          ...kinds.flatMap((k, i) => {
            const ln = lineOf(k);
            return [
              path(`s6-${k}-b`, ln.b, 'construction', { transient: true, dashArray: DASH, accent: k === 'A' ? 'amber' : 'indigo', delay: i * 0.3, duration: 0.6 }),
              path(`s6-${k}-f`, ln.f, 'construction', { transient: true, dashArray: DASH, accent: k === 'A' ? 'amber' : 'indigo', delay: i * 0.3, duration: 0.6 }),
            ];
          }),
          text('s6-t', pt(g.sideX / 2, yBL + 8), 'H・I・A・X', { anchor: 'middle', accent: 'slate', weight: 'semibold', size: 'lg', delay: 1.4 }),
        ],
      },
      {
        id: 'step-7-pick',
        stepNumber: 7,
        title: '選 A 型來完成',
        formula: `下襬半圍 = ${fmt(g.bodyWidth + o.eB + o.eF)} + 4 × ${fmt(FL)} ÷ 2 = ${fmt(hemHalf)} cm`,
        action: `我們用 A 型來畫完成的衣身。標出下襬外移 ${fmt(FL)} cm 的位置。下襬的半圍是 ${fmt(hemHalf)} cm，全圍是 ${fmt(hemHalf * 2)} cm。`,
        why: '選 A 型是因為它最能看出「中心線垂直、脇邊斜」的畫法：布的直紋要對著中心線，斜的只有脇邊，所以做出來才不會歪。',
        proTip: '如果覺得 A 型的下襬寬度不夠，不要把中心線斜出去，應該把脇邊的外移量加大。',
        shapes: [
          dim('s7-flare-b', pt(b.UB.x, hemY + 1.6), pt(b.UB.x + FL, hemY + 1.6), fmt(FL), { offset: { dx: 0, dy: 1.3 }, accent: 'amber', delay: 0.2 }),
          dim('s7-flare-f', sh(pt(b.UF.x - FL, hemY + 1.6)), sh(pt(b.UF.x, hemY + 1.6)), fmt(FL), { offset: { dx: 0, dy: 1.3 }, accent: 'amber', delay: 0.6 }),
        ],
      },
      {
        id: 'step-8-draw',
        stepNumber: 8,
        title: '畫脇邊線、下襬和中心線',
        formula: '脇邊斜線 → 下襬水平 → 中心線垂直',
        action: `從腋下點用直線連到下襬外移的記號，畫成脇邊線。再畫水平的下襬線，連到後中心線和前中心線。`,
        why: '脇邊是斜的，所以下襬和脇邊線不是直角。這個角度在縫合時，前後片的下襬接成一條順順的線，不會有尖角。',
        proTip: '想檢查下襬有沒有尖角：把前後片的脇邊對在一起，看下襬線有沒有順順地接上。不順的話，把下襬靠近脇邊的地方輕輕修成弧線。',
        shapes: [
          path('s8-side-b', P.back.side, 'structure', { accent: 'indigo', duration: 1.2 }),
          path('s8-hem-b', P.back.hem, 'structure', { accent: 'indigo', delay: 1.1, duration: 1.0 }),
          path('s8-cb', P.back.cb, 'structure', { accent: 'indigo', delay: 2.0, duration: 1.2 }),
          path('s8-side-f', P.front.side, 'structure', { accent: 'indigo', delay: 3.0, duration: 1.2 }),
          path('s8-hem-f', P.front.hem, 'structure', { accent: 'indigo', delay: 4.1, duration: 1.0 }),
          path('s8-cf', P.front.cf, 'structure', { accent: 'indigo', delay: 5.0, duration: 1.2 }),
        ],
      },
      {
        id: 'step-9-finish',
        stepNumber: 9,
        title: '完成：A 型衣身',
        formula: '中心線垂直；脇邊斜出；下襬水平',
        action: '用粗線把後片、前片的外框描一遍。檢查：前後中心線垂直、兩片的脇邊長度一樣。想要其他輪廓，只要換掉脇邊線，其餘不變。',
        why: '同一組上半身可以變出四種輪廓，是版型的基本功。學會這個想法，之後設計款式，只要想「脇邊線怎麼走」就好。',
        proTip: '前後片脇邊斜的角度、長度都要相同，縫起來才不會有一邊多一邊少。',
        shapes: [
          path('s9-out-b', P.back.outline, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.4 }),
          path('s9-out-f', P.front.outline, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 2.2, duration: 2.4 }),
          text('s9-lb', pt(g.sideX / 2 + 1, yBL + 12), '後片（A 型）', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 4.4 }),
          text('s9-lf', sh(pt((g.sideX + g.bodyWidth) / 2, yBL + 12)), '前片（A 型）', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 4.6 }),
        ],
      },
    ],
  };
}

const lesson: LessonModule = {
  id: '4-7',
  paramKeys: ['B', 'BL', 'W'],
  build,
};

export default lesson;
