import type { LessonModule, PatternDraft, PatternShape } from '../types/pattern';
import { L, fmt, path, point, pt, rotateAround, smooth, text, type Pt } from './kit';
import { computeSleeveGeometry } from './_unit5a';

/**
 * 5-1 袖型結構分類（觀念課）：用簡單的款式示意圖，說明接袖、連袖、拉克蘭袖
 * 三大類的差別，以及袖山高、袖幅、手臂活動量三者的關係。
 */
type Kind = 'setin' | 'kimono' | 'raglan';

const TOP = 6;
const SC = 0.72; // 款式示意圖縮小倍率
const CXS = [10.5, 31.5, 52.5];
const NAMES = ['接袖', '連袖', '拉克蘭袖'];

/** 款式示意圖用的點（左半邊，右半邊用鏡射）。dx 往左、dy 往下，單位是示意用的 cm */
function garmentPts(cx: number, kind: Kind) {
  const P = (dx: number, dy: number): Pt => pt(cx - dx * SC, TOP + dy * SC);
  const m = (p: Pt): Pt => pt(2 * cx - p.x, p.y);
  const neck = P(2.3, 0);
  const U = P(5.2, 9.5);
  const H = P(5.2, 21);
  if (kind === 'kimono') {
    const CO = P(14, 4.5);
    const CI = P(14, 8.3);
    return { m, neck, U, H, SP: CO, CO, CI, P };
  }
  return { m, neck, U, H, SP: P(6.8, 1.4), CO: P(11.5, 14.5), CI: P(8.2, 15.6), P };
}

/** 一件款式示意圖（只有輪廓，細線） */
function garment(id: string, cx: number, kind: Kind): PatternShape[] {
  const { m, neck, U, H, SP, CO, CI } = garmentPts(cx, kind);
  const nl = neck;
  const nr = m(neck);
  const left = `${L(nl, SP, CO, CI, U, H)}`;
  const right = `${L(m(nl), m(SP), m(CO), m(CI), m(U), m(H))}`;
  return [
    path(`${id}-l`, left, 'structure', { duration: 1.0 }),
    path(`${id}-r`, right, 'structure', { duration: 1.0 }),
    path(`${id}-hem`, L(H, m(H)), 'structure', { duration: 0.6, delay: 0.8 }),
    path(`${id}-neck`, `M ${nl.x.toFixed(2)} ${nl.y.toFixed(2)} Q ${cx.toFixed(2)} ${(TOP + 2.6 * SC).toFixed(2)} ${nr.x.toFixed(2)} ${nr.y.toFixed(2)}`, 'structure', { duration: 0.6, delay: 0.6 }),
  ];
}

/** 縫線（強調用） */
function seamOf(kind: Kind, cx: number, side: 'l' | 'r' = 'l'): string {
  const { m, neck, U, SP, P } = garmentPts(cx, kind);
  const f = side === 'l' ? (p: Pt) => p : m;
  if (kind === 'setin') {
    const c = P(7.4, 6.5);
    const a = f(SP);
    const cc = f(c);
    const u = f(U);
    return `M ${a.x.toFixed(2)} ${a.y.toFixed(2)} Q ${cc.x.toFixed(2)} ${cc.y.toFixed(2)} ${u.x.toFixed(2)} ${u.y.toFixed(2)}`;
  }
  if (kind === 'raglan') return L(f(neck), f(U));
  return L(f(neck), f(SP));
}

function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const s = computeSleeveGeometry(params);
  const g = s.bodice;
  const capH = s.capHeight;
  const fs = s.frontSlantLength;
  const bs = s.backSlantLength;
  const D = 3;
  const half = (h: number) => ({ f: Math.sqrt(fs * fs - h * h), b: Math.sqrt(bs * bs - h * h) });
  const variants = [
    { name: '高袖山', h: capH + D },
    { name: '標準', h: capH },
    { name: '低袖山', h: capH - D },
  ].map((v) => ({ ...v, ...half(v.h), w: half(v.h).f + half(v.h).b }));
  const slopeB = (Math.atan2(g.backSP.y - g.backSNP.y, g.backSP.x - g.backSNP.x) * 180) / Math.PI;
  const slopeF = (Math.atan2(g.frontSP.y - g.frontSNP.y, Math.abs(g.frontSP.x - g.frontSNP.x)) * 180) / Math.PI;
  const slope = Math.abs((Math.abs(slopeB) + Math.abs(slopeF)) / 2);

  const labels = (prefix: string, delay = 0): PatternShape[] =>
    NAMES.map((n, i) => text(`${prefix}-n${i}`, pt(CXS[i], TOP + 21 * SC + 2.6), n, { anchor: 'middle', accent: 'slate', weight: 'semibold', delay, persist: prefix === 's1' }));

  // 袖山示意圖（縮小 0.5 倍）
  const CAPSC = 0.5;
  const BASE_Y = 41;
  const capShapes: PatternShape[] = [];
  variants.forEach((v, i) => {
    const cx = CXS[i];
    const P = (x: number, y: number): Pt => pt(cx + x * CAPSC, BASE_Y - (v.h - y) * CAPSC);
    const curve = smooth([P(-v.b, v.h), P(-v.b * 0.55, v.h * 0.42), P(0, 0), P(v.f * 0.55, v.h * 0.42), P(v.f, v.h)]);
    capShapes.push(
      path(`s5-cap-${i}`, curve, 'structure', { accent: i === 1 ? 'indigo' : 'amber', transient: true, strokeWidth: 1.2, delay: i * 0.5, duration: 1.0 }),
      path(`s5-w-${i}`, L(P(-v.b, v.h), P(v.f, v.h)), 'construction', { accent: i === 1 ? 'indigo' : 'amber', transient: true, delay: i * 0.5 + 0.6, duration: 0.5 }),
      path(`s5-sb-${i}`, L(P(-v.b, v.h), P(-v.b, v.h + 8)), 'structure', { accent: i === 1 ? 'indigo' : 'amber', transient: true, delay: i * 0.5 + 0.8, duration: 0.4 }),
      path(`s5-sf-${i}`, L(P(v.f, v.h), P(v.f, v.h + 8)), 'structure', { accent: i === 1 ? 'indigo' : 'amber', transient: true, delay: i * 0.5 + 0.8, duration: 0.4 }),
      text(`s5-t-${i}`, pt(cx, BASE_Y - v.h * CAPSC - 1.4), v.name, { anchor: 'middle', accent: i === 1 ? 'indigo' : 'amber', weight: 'semibold', delay: i * 0.5 + 1.0 }),
      text(`s5-v-${i}`, pt(cx, BASE_Y + 5.4), `袖山高 ${fmt(v.h)}`, { anchor: 'middle', accent: 'slate', delay: i * 0.5 + 1.2 }),
      text(`s5-u-${i}`, pt(cx, BASE_Y + 7.2), `袖幅 ${fmt(v.w)}`, { anchor: 'middle', accent: 'slate', delay: i * 0.5 + 1.4 }),
    );
  });

  // 手臂活動示意
  const SH = pt(22, 32);
  const armShapes: PatternShape[] = [
    path('s6-torso', L(pt(22, 30), pt(22, 46)), 'structure', { transient: true, duration: 0.6 }),
    ...[0, 45, 90].map((a, i) => {
      const end = rotateAround(pt(SH.x, SH.y + 13), SH, -a);
      return path(`s6-arm-${i}`, L(SH, end), 'structure', { accent: i === 0 ? 'indigo' : 'amber', transient: true, strokeWidth: 1.8, delay: 0.4 + i * 0.6, duration: 0.7 });
    }),
    text('s6-a0', pt(SH.x + 1.2, 46), '放下', { anchor: 'start', accent: 'indigo', delay: 0.6 }),
    text('s6-a45', pt(SH.x + 10.5, 40.5), '舉 45°', { anchor: 'start', accent: 'amber', delay: 1.2 }),
    text('s6-a90', pt(SH.x + 14, 31), '舉 90°', { anchor: 'start', accent: 'amber', delay: 1.8 }),
    text('s6-c1', pt(40, 36), '舉得越高，腋下要的布越多', { anchor: 'start', accent: 'slate', delay: 2.2 }),
    text('s6-c2', pt(40, 39), '袖幅寬、袖山低：舉手輕鬆', { anchor: 'start', accent: 'slate', delay: 2.6 }),
    text('s6-c3', pt(40, 42), '袖幅窄、袖山高：外型平整', { anchor: 'start', accent: 'slate', delay: 3.0 }),
  ];

  // 肩線斜度示意
  const N = pt(8, 34);
  const ang = (deg: number, len: number) => pt(N.x + len * Math.cos((deg * Math.PI) / 180), N.y + len * Math.sin((deg * Math.PI) / 180));
  const shoulderShapes: PatternShape[] = [
    path('s7-h', L(N, pt(N.x + 30, N.y)), 'construction', { transient: true, duration: 0.6 }),
    path('s7-a', L(N, ang(slope, 10)), 'structure', { accent: 'indigo', transient: true, strokeWidth: 1.5, delay: 0.5, duration: 0.8 }),
    path('s7-b', L(N, ang(slope / 2.2, 28)), 'structure', { accent: 'amber', transient: true, strokeWidth: 1.5, delay: 1.2, duration: 0.8 }),
    path('s7-c', L(N, ang(slope * 1.7, 28)), 'structure', { accent: 'amber', transient: true, strokeWidth: 1.5, delay: 1.9, duration: 0.8 }),
    point('s7-n', N, '', { accent: 'slate' }),
    text('s7-ta', pt(N.x + 11, N.y + 4.2), `接袖：肩線約 ${fmt(slope, 0)}°`, { anchor: 'start', accent: 'indigo', delay: 0.9 }),
    text('s7-tb', pt(N.x + 29, N.y + 1.5), '連袖，角度小', { anchor: 'start', accent: 'amber', delay: 1.6 }),
    text('s7-tc', pt(N.x + 29, N.y + 13.5), '連袖，角度大', { anchor: 'start', accent: 'amber', delay: 2.3 }),
  ];

  const row = (id: string, y: number, label: string, desc: string, d: number): PatternShape[] => [
    text(`${id}-a`, pt(3, y), label, { anchor: 'start', accent: 'indigo', weight: 'semibold', delay: d }),
    text(`${id}-b`, pt(14, y), desc, { anchor: 'start', accent: 'slate', delay: d + 0.2 }),
  ];

  return {
    viewBox: { minX: 0, minY: 0, width: 63, height: 51 },
    unitLabel: '示意圖，不是實際比例',
    summaryMetrics: [
      { label: '標準袖山高', formula: '肩點中點到胸圍線 × 5/6', value: `${fmt(capH)} cm` },
      { label: '標準袖幅', formula: '前後斜線在袖幅線上的寬度', value: `${fmt(s.sleeveWidth)} cm` },
      { label: `袖山升高 ${D} cm`, formula: '斜線長不變', value: `袖幅 ${fmt(variants[0].w)} cm` },
      { label: `袖山降低 ${D} cm`, formula: '斜線長不變', value: `袖幅 ${fmt(variants[2].w)} cm` },
      { label: '原型肩線斜度', formula: '前後肩線平均', value: `約 ${fmt(slope, 0)}°` },
    ],
    steps: [
      {
        id: 'step-1-three',
        stepNumber: 1,
        title: '袖子分成三大類',
        formula: '接袖、連袖、拉克蘭袖',
        action: '袖子的做法，依照「袖子和身片怎麼連在一起」分成三大類。第一類是接袖：袖子是獨立的一片，縫在身片的袖襱上。第二類是連袖：袖子和身片連在同一塊布上。第三類是拉克蘭袖：用一條從領口斜到腋下的縫線，把袖子和身片分開。',
        why: '先分清楚這三類，後面學各種袖子時，才知道它在哪一類，要從哪個原型開始改。接袖最常見，大部分的襯衫、洋裝、外套都是接袖。',
        proTip: '一件衣服可以混合不同的做法，例如接袖加上澎袖的設計。但最底層的分類，只看袖子和身片是不是分開的兩片。',
        shapes: [
          ...garment('s1-g0', CXS[0], 'setin'),
          ...garment('s1-g1', CXS[1], 'kimono'),
          ...garment('s1-g2', CXS[2], 'raglan'),
          ...labels('s1'),
        ],
      },
      {
        id: 'step-2-setin',
        stepNumber: 2,
        title: '接袖：袖子和身片分開做',
        formula: '袖山弧線 ≈ 袖襱長 AH（多一點點吃勢）',
        action: `圖中橘色的線，是袖襱線，也是接袖的縫線。袖子獨立一片，上面是圓圓的袖山，縫上身片的袖襱。袖山弧線要比袖襱長一點點。以原型來說，袖襱長 ${fmt(s.totalAH)} cm，袖山弧線 ${fmt(s.capLength)} cm。`,
        why: '接袖的袖子獨立裁剪，可以做出合身又好看的肩膀和袖子形狀，也很容易做各種變化。缺點是縫的工序多，要把袖山和袖襱對準。',
        proTip: '「袖襱」是身片上留給袖子的洞，「袖山」是袖子上對應的曲線。兩條線一個凹、一個凸，才能縫在一起。',
        shapes: [
          path('s2-seam-l', seamOf('setin', CXS[0], 'l'), 'structure', { accent: 'amber', transient: true, strokeWidth: 2, duration: 1.0 }),
          path('s2-seam-r', seamOf('setin', CXS[0], 'r'), 'structure', { accent: 'amber', transient: true, strokeWidth: 2, delay: 0.6, duration: 1.0 }),
          text('s2-t', pt(CXS[0], 28), '袖襱線＝縫線', { anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 1.2 }),
          text('s2-t2', pt(CXS[0], 30.6), '袖山弧線縫在袖襱上', { anchor: 'middle', accent: 'slate', delay: 1.6 }),
        ],
      },
      {
        id: 'step-3-dolman',
        stepNumber: 3,
        title: '連袖：袖子和身片連在一起',
        formula: '肩線 → 袖線，連成一條',
        action: '圖中橘色的線，是連袖的肩線。它從領口一路延伸到袖口，中間沒有縫線，袖子和身片是同一塊布。和服袖、蝙蝠袖都屬於連袖。腋下會有一個轉角，這個地方最容易出現皺褶。',
        why: '連袖沒有袖襱縫線，穿起來舒服、手臂活動的範圍大，做法也很簡單。缺點是手臂放下時，腋下的布會堆起來，看起來比較鬆垮。',
        proTip: '連袖的肩線斜度、腋下的轉角大小，會決定袖子的形狀和活動量。這些細節在 5-14 以後再詳細學。',
        shapes: [
          path('s3-seam-l', seamOf('kimono', CXS[1], 'l'), 'structure', { accent: 'amber', transient: true, strokeWidth: 2, duration: 1.0 }),
          path('s3-seam-r', seamOf('kimono', CXS[1], 'r'), 'structure', { accent: 'amber', transient: true, strokeWidth: 2, delay: 0.6, duration: 1.0 }),
          text('s3-t', pt(CXS[1], 28), '肩線連到袖口', { anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 1.2 }),
          text('s3-t2', pt(CXS[1], 30.6), '沒有袖襱縫線', { anchor: 'middle', accent: 'slate', delay: 1.6 }),
        ],
      },
      {
        id: 'step-4-raglan',
        stepNumber: 4,
        title: '拉克蘭袖：從領口斜到腋下',
        formula: '縫線：領口 → 腋下',
        action: '圖中橘色的線，是拉克蘭袖的縫線。它從領口出發，斜斜地接到腋下。縫線以上是袖子（連著肩膀的一部分），縫線以下是身片。拉克蘭袖是介於接袖和連袖之間的做法，袖子是獨立的，但包含了肩膀。',
        why: '拉克蘭袖沒有肩線，肩膀整個被袖子包住，所以手臂活動很自由，又不會像連袖腋下那麼鬆。運動衫、大衣常用。',
        proTip: '拉克蘭袖的版型比較複雜，要先把身片和袖子的肩部一起規劃好，這在 5-20 才會學到。',
        shapes: [
          path('s4-seam-l', seamOf('raglan', CXS[2], 'l'), 'structure', { accent: 'amber', transient: true, strokeWidth: 2, duration: 1.0 }),
          path('s4-seam-r', seamOf('raglan', CXS[2], 'r'), 'structure', { accent: 'amber', transient: true, strokeWidth: 2, delay: 0.6, duration: 1.0 }),
          text('s4-t', pt(CXS[2], 28), '縫線斜到腋下', { anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 1.2 }),
          text('s4-t2', pt(CXS[2], 30.6), '袖子包住肩膀', { anchor: 'middle', accent: 'slate', delay: 1.6 }),
        ],
      },
      {
        id: 'step-5-cap',
        stepNumber: 5,
        title: '接袖的關鍵：袖山高和袖幅',
        formula: '袖襱長不變時：袖山越高，袖幅越窄',
        action: `接袖有兩個關鍵的尺寸：袖山高和袖幅。袖襱的長度固定時，袖山高 ${fmt(variants[0].h)} cm，袖幅是 ${fmt(variants[0].w)} cm；袖山高 ${fmt(capH)} cm，袖幅是 ${fmt(s.sleeveWidth)} cm；袖山高 ${fmt(variants[2].h)} cm，袖幅變成 ${fmt(variants[2].w)} cm。看圖，袖山越高，袖子越窄、越像一座尖尖的山。`,
        why: '兩個尺寸有固定的關係：袖山曲線的長度要配合袖襱，所以高了就一定窄，寬了就一定矮。想改袖子的外型，就是在這兩個數字之間取捨。',
        proTip: '圖是縮小的示意，數字是依你輸入的尺寸算出來的。標準袖山高是新文化式原型的值，低袖山和高袖山只是用來比較的例子。',
        shapes: capShapes,
      },
      {
        id: 'step-6-move',
        stepNumber: 6,
        title: '袖山高、袖幅和手臂活動量',
        formula: '外型好看 ⇄ 活動方便',
        action: '手臂放下的時候，袖子靠在身體旁邊，不需要多的布。手臂舉起來，腋下的布就會被拉緊。袖山高、袖幅窄的袖子，外型平整好看，但手臂舉高會被拉住。袖山低、袖幅寬的袖子，手臂可以舉得比較高，但放下時腋下會有皺褶。',
        why: '這是接袖最基本的取捨。西裝要好看，所以用高袖山；運動服和工作服要好活動，所以用低袖山。兩種都沒有對錯，要看衣服的用途。',
        proTip: '新文化式原型的袖山高，是兩者之間的平衡。如果你不確定要用哪一種，先用原型，穿過之後再依感覺調整。',
        shapes: armShapes,
      },
      {
        id: 'step-7-shoulder',
        stepNumber: 7,
        title: '袖型和肩線斜度的連動',
        formula: '肩線斜度 ⇄ 袖子形狀',
        action: `接袖的肩線，是從領口往下斜到肩點，原型前後肩線平均大約 ${fmt(slope, 0)}°。連袖是把肩線直接延伸成袖線，角度可以改變。袖線角度小，袖子往外平伸，活動量大，但腋下皺褶多。袖線角度大，袖子往下垂，貼身，但手臂舉高會被拉住。`,
        why: '肩線的斜度，就是袖子「起步」的方向。方向越平，袖子越像翅膀展開；方向越斜，袖子越貼著身體垂下。袖型的選擇，其實就是決定這個起步的角度。',
        proTip: '這張圖是示意，只表達「角度大小」的方向，並不是標準角度。連袖實際的角度，要依款式和布料決定。',
        shapes: shoulderShapes,
      },
      {
        id: 'step-8-compare',
        stepNumber: 8,
        title: '三大類比較',
        formula: '接袖：最常見；連袖：最自由；拉克蘭：兩者之間',
        action: '用一張表整理三類袖子。接袖：袖子獨立，外型最挺，變化最多。連袖：袖子和身片相連，最舒服，腋下容易皺。拉克蘭袖：袖子包住肩膀，活動自由，外型比連袖整齊。',
        why: '把三種袖子放在一起比較，下一次看到新的袖型，就能先判斷它大概屬於哪一類，知道該從哪裡下手。',
        proTip: '請把這張表當成「方向」而不是「規則」。實際的袖子可以因為布料和設計，有很多不同的結果。',
        shapes: [
          ...row('s8-r1', 33, '接袖', '外型挺、變化最多，工序較多', 0),
          ...row('s8-r2', 38, '連袖', '最好活動，腋下容易有皺褶', 0.6),
          ...row('s8-r3', 43, '拉克蘭袖', '包住肩膀，活動好，外型整齊', 1.2),
        ],
      },
      {
        id: 'step-9-next',
        stepNumber: 9,
        title: '接下來怎麼學',
        formula: '先學接袖，再學連袖和拉克蘭',
        action: '這個單元會先從無袖開始，再學標準的一片接袖，然後用切開展開的方法，改成蓋袖、澎袖、波浪袖等各種款式。接著是兩片袖、連袖和拉克蘭袖。每一種袖子都是從這三大類出發的。',
        why: '接袖是所有袖子的基礎。先把標準接袖的袖山高、袖幅、吃勢弄清楚，後面的變化只是在它上面加減，就不會覺得困難。',
        proTip: '遇到不確定的袖型，先回來問自己兩件事：袖子是不是獨立的一片？袖山高、袖幅大概是多少？答案出來，就知道該怎麼畫了。',
        shapes: [
          text('s9-a', pt(3, 33), '① 無袖（5-2）', { anchor: 'start', accent: 'slate', delay: 0 }),
          text('s9-b', pt(3, 36.5), '② 標準接袖（5-3、5-4）', { anchor: 'start', accent: 'slate', delay: 0.4 }),
          text('s9-c', pt(3, 40), '③ 蓋袖、澎袖、波浪袖（5-5～5-8）', { anchor: 'start', accent: 'slate', delay: 0.8 }),
          text('s9-d', pt(3, 43.5), '④ 連袖、拉克蘭袖（5-14 以後）', { anchor: 'start', accent: 'slate', delay: 1.2 }),
        ],
      },
    ],
  };
}

const lesson: LessonModule = { id: '5-1', paramKeys: ['B', 'BL', 'W', 'SL'], build };
export default lesson;
