import type { LessonModule, PatternDraft, PatternShape, PatternStep } from '../types/pattern';
import { DASH, DASH_FINE, L, computeBodiceGeometry, dim, fmt, path, pt, text } from './kit';
import type { Pt } from './kit';
import { HIP_DEPTH, bodyPaths, computeBody, type SideSpec } from './_unit4a';
import { crossX } from './_unit4b';
import { seq, closed } from './_unit7b';

/**
 * 7-16 版型設計變化：一個基底版型，只改幾個「旋鈕」就能變出很多款（觀念課，附比較圖）
 */
const GAP = 46; // 並排的前片之間的距離

function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const g = computeBodiceGeometry(params);
  const WL = params.BL;
  const TW = g.bodyWidth;
  const hipY = WL + HIP_DEPTH;
  const common = { drop: 2.5, eB: 1.25, eF: 1.25, backClose: 2 / 3, frontClose: 2 / 3, ext: 1 };
  const mk = (idx: number, hemBelow: number, kind: 'H' | 'A' | 'X' = 'H') => {
    const b = computeBody(g, { ...common, dxF: idx * GAP });
    const hemY = WL + hemBelow;
    const side = (base: Pt, s: 1 | -1): Pt[] => {
      const at = (dx: number, y: number) => pt(base.x + s * dx, y);
      if (kind === 'A') return [base, at(4, hemY)];
      if (kind === 'X') return [base, at(-3, WL), at(2.5, hemY)];
      return [base, at(0, hemY)];
    };
    const sf: SideSpec = { pts: side(b.UF, -1), smooth: kind === 'X' };
    const sb: SideSpec = { pts: side(b.UB, 1), smooth: kind === 'X' };
    const P = bodyPaths(b, sb, sf);
    return { b, hemY, outline: P.front.outline, sf };
  };
  const BASE = 22;
  const base = mk(0, BASE);
  const shoulderHit = crossX([g.frontSNP, g.frontSP], g.BP.x);
  const topV = shoulderHit ? shoulderHit.pt : pt(g.BP.x, g.frontSNP.y);
  const top = g.frontTopY - 4;
  const bottom = WL + 40;
  const xs = (i: number, x: number): number => x + i * GAP;
  const FRONT = (_idx: number, d: string, id: string, extra: Partial<Parameters<typeof path>[3]> = {}): PatternShape =>
    path(id, d, 'structure', { accent: 'indigo', duration: 1.6, ...extra });
  const steps: Array<Omit<PatternStep, 'stepNumber'>> = [];

  // 1 基底版型與旋鈕
  const knobs: Array<[string, Pt, Pt]> = [
    ['衣長', pt(xs(0, g.sideX - 3), base.hemY), pt(54, base.hemY + 6)],
    ['輪廓（脇邊線）', pt(base.b.UF.x + 0.5, (g.bustLineY + WL) / 2), pt(54, WL - 4)],
    ['剪接線', g.BP, pt(54, g.bustLineY + 2)],
    ['領型', pt(TW - 3, g.frontTopY + 3), pt(54, g.frontTopY + 4)],
    ['袖型', pt(g.frontSP.x + 3, g.frontSP.y + 5), pt(54, g.frontTopY + 14)],
  ];
  steps.push({
    id: 'step-1-base',
    title: '一個基底，五個「旋鈕」',
    formula: '款式 = 基底版型 + 衣長 + 輪廓 + 剪接線 + 領型 + 袖型',
    action: `這個單元畫了西裝、雙排釦外套、連袖外套、斗篷、連帽外套、高領外套，看起來都不一樣，但它們都是從同一件原型出發。把一件外套拆開來看，只有五個地方可以改：衣長、輪廓（脇邊線的形狀）、剪接線的位置、領型、袖型。圖上是基底版型的前片：袖襱降 2.5 cm、脇邊各加 1.25 cm、衣長到腰圍線下 ${BASE} cm。`,
    why: '只要先找出「哪些地方是可以改的旋鈕」，看到任何一件新款式，就能快速拆解成「基底 + 幾個變化」，不用每次都從頭想。原型負責合身，旋鈕負責造型。',
    proTip: '這五個旋鈕可以任意組合：例如「長版 + A 字 + 公主線 + 立領 + 連袖」就是一件新款。組合的數量是乘起來的，所以學會旋鈕，比背版型有效率得多。',
    shapes: [
      FRONT(0, base.outline, 's1-base', { strokeWidth: 1.3 }),
      ...knobs.flatMap(([name, from, to], i) => [
        path(`s1-l${i}`, L(from, pt(to.x - 1, to.y)), 'construction', { dashArray: DASH_FINE, accent: 'amber', delay: 0.6 + i * 0.4, duration: 0.6 }),
        text(`s1-t${i}`, to, name, { anchor: 'start', accent: 'amber', weight: 'semibold', delay: 0.8 + i * 0.4 }),
      ]),
    ],
  });

  // 2 長度
  const lens: Array<[number, string]> = [[8, '短版'], [BASE, '標準'], [44, '長版']];
  steps.push({
    id: 'step-2-length',
    title: '變化一：衣長',
    formula: `短版 腰圍線下 8 cm；標準 ${BASE} cm；長版 44 cm（參考值）`,
    action: `衣長是最簡單的旋鈕：脇邊線和前中心線往下延長或縮短，再畫新的下襬線就好。圖上用同一個基底，畫三條下襬線：短版在腰圍線下 8 cm（${fmt(WL + 8)} cm 處）、標準在 ${BASE} cm（${fmt(WL + BASE)} cm）、長版在 44 cm（${fmt(WL + 44)} cm，約到膝蓋上方）。衣長越長，下襬寬度越要注意：太窄走路會被絆住。`,
    why: '衣長改變的是比例：同一個輪廓，短版顯得俏皮、長版顯得優雅沉穩。但是長度加長之後，臀圍以下的寬度要夠，否則坐下或跨步會拉扯，長版常常搭配開衩或加大下襬。',
    proTip: '改長度時，腰圍線以上完全不動。只要把脇邊線沿著原本的方向延長，就不會破壞合身度。長度數字（8、22、44）都是示範用的參考值。',
    shapes: [
      FRONT(0, base.outline, 's2-base', { strokeWidth: 1.2 }),
      ...lens.flatMap(([d, name], i) => [
        path(`s2-h${i}`, L(pt(g.sideX - 6, WL + d), pt(TW + 6, WL + d)), 'structure', { accent: i === 1 ? 'indigo' : 'amber', delay: 0.4 + i * 0.6, duration: 1.0 }),
        text(`s2-t${i}`, pt(TW + 7, WL + d + 0.6), `${name}（+${d}）`, { anchor: 'start', accent: i === 1 ? 'indigo' : 'amber', weight: 'semibold', delay: 0.8 + i * 0.6 }),
      ]),
      path('s2-sidex', L(base.b.UF, pt(base.b.UF.x, WL + 44)), 'construction', { accent: 'indigo', dashArray: DASH, delay: 0.2, duration: 1.0 }),
      path('s2-cfx', L(pt(TW, WL), pt(TW, WL + 44)), 'construction', { accent: 'indigo', dashArray: DASH, delay: 0.2, duration: 1.0 }),
      dim('s2-dim', pt(g.sideX - 9, WL), pt(g.sideX - 9, WL + 44), '44', { orientation: 'vertical', accent: 'amber', offset: { dx: -2.5, dy: 0 }, delay: 1.8 }),
      path('s2-wl', L(pt(g.sideX - 6, WL), pt(TW + 6, WL)), 'construction', { dashArray: DASH, accent: 'indigo' }),
    ],
  });

  // 3 輪廓
  const vars: Array<['H' | 'A' | 'X', string, number]> = [['H', 'H 型（直筒）', 0], ['A', 'A 型（下襬外展）', 1], ['X', 'X 型（收腰、下襬外展）', 2]];
  const sil = vars.map(([kind, name, i]) => ({ ...mk(i, 28, kind), kind, name, i }));
  steps.push({
    id: 'step-3-silhouette',
    title: '變化二：輪廓',
    formula: 'H：脇邊垂直；A：下襬每側外移 4 cm；X：腰內收 3 cm、下襬外移 2.5 cm（示範值）',
    action: `輪廓只看脇邊線怎麼畫。圖上三件都是同一個基底（衣長加長到腰圍線下 28 cm 比較看得出差別）：H 型的脇邊線從腋下垂直往下；A 型從腋下往外斜，下襬每側多 4 cm；X 型在腰圍往內收 3 cm，再從腰圍往外放，下襬多 2.5 cm。後片也是同樣改法，前後脇邊線的長度要一樣。`,
    why: '輪廓決定衣服給人的整體印象：H 型輕鬆、A 型柔和遮腹、X 型強調腰身。因為只改脇邊線，所以胸圍以上的合身度不受影響，肩、領、袖都可以照原來的畫。',
    proTip: '改輪廓時，一定要同時看前、後兩片，前後脇邊線都要依同樣的方式改，否則縫起來脇邊會一邊長一邊短。A 型外展越多，下襬越蓬，要考慮布料垂墜感。',
    shapes: sil.flatMap((s) => [
      FRONT(s.i, s.outline, `s3-o${s.i}`, { strokeWidth: 1.3, delay: s.i * 0.8 }),
      path(`s3-w${s.i}`, L(pt(xs(s.i, g.sideX - 6), WL), pt(xs(s.i, TW + 4), WL)), 'construction', { dashArray: DASH_FINE, accent: 'indigo', delay: s.i * 0.8 }),
      text(`s3-t${s.i}`, pt(xs(s.i, (g.sideX + TW) / 2 + 1), s.hemY + 4), s.name, { anchor: 'middle', accent: 'amber', weight: 'semibold', delay: s.i * 0.8 + 1.4 }),
    ]),
  });

  // 4 剪接線
  const yokeY = g.bustLineY - 7;
  const seamIdea: Array<[string, string]> = [
    ['公主線（通過 BP）', L(pt(xs(0, g.bustDartUpper.x), g.bustDartUpper.y), pt(xs(0, g.BP.x), g.BP.y), pt(xs(0, g.BP.x), base.hemY))],
    ['橫向剪接（育克）', L(pt(xs(1, g.chestLineX - 1.5), yokeY), pt(xs(1, TW), yokeY))],
    ['縱向剪接（肩線出發）', L(pt(xs(2, topV.x), topV.y), pt(xs(2, g.BP.x), g.BP.y), pt(xs(2, g.BP.x), base.hemY))],
  ];
  steps.push({
    id: 'step-4-seams',
    title: '變化三：剪接線',
    formula: '剪接線經過 BP，胸褶就能藏進縫線',
    action: `剪接線就是把一片衣身用線分成兩片再縫起來。同一件基底，可以畫三種剪接：一、公主線，從袖襱的褶線端點經過 BP 垂直往下（7-9 西裝用的）；二、橫向剪接（育克），在胸圍線上 7 cm 畫一條橫線；三、縱向剪接，從肩線出發經過 BP 往下。只要線經過 BP，胸褶就能藏進縫線；不經過 BP 的線只是裝飾線，褶子還要另外處理。`,
    why: '剪接線一方面是造型，一方面是「看不見的褶子」：縫線轉彎的地方，布會被塑成立體。把褶子藏進縫線，衣服表面比較乾淨，也方便在縫線裡夾口袋、做配色。',
    proTip: '剪接線的位置、數量都是設計值，位置越靠近身體的轉折（胸、腰、背）越容易做出合身感。剪接越多，每一片就越容易修改，但也越花時間縫。',
    shapes: [
      ...[0, 1, 2].flatMap((i) => [
        FRONT(i, mk(i, BASE).outline, `s4-o${i}`, { strokeWidth: 1.2, delay: i * 0.5 }),
        path(`s4-s${i}`, seamIdea[i][1], 'structure', { accent: 'amber', strokeWidth: 1.4, delay: 0.8 + i * 0.7, duration: 1.2 }),
        text(`s4-t${i}`, pt(xs(i, (g.sideX + TW) / 2 + 1), base.hemY + 4), seamIdea[i][0], { anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 1.4 + i * 0.7 }),
      ]),
      text('s4-bp', pt(xs(0, g.BP.x) - 1.2, g.BP.y - 1), 'BP', { anchor: 'end', accent: 'indigo', weight: 'semibold', delay: 1.4 }),
    ],
  });

  // 5 領型與袖型的組合表
  const rows: Array<[string, string, string, string]> = [
    ['7-9 西裝', '缺口領', '兩片袖', '公主線'],
    ['7-10 雙排釦外套', '劍領', '兩片袖', '公主線＋後開衩'],
    ['7-11 連袖外套', '開領', '連袖', '無剪接（大衣）'],
    ['7-12 連袖剪接短外套', '開領', '連袖＋袖底片', '袖底弧形剪接'],
    ['7-14 連帽外套', '連帽', '一片袖', '無剪接（直筒）'],
    ['7-15 高領外套', '高立領', '一片袖', '公主線'],
  ];
  const cols = [0, 40, 62, 92];
  const header = ['款式', '領型', '袖型', '剪接線'];
  const tableShapes: PatternShape[] = [];
  header.forEach((h, c) => tableShapes.push(text(`s5-h${c}`, pt(cols[c], 4), h, { anchor: 'start', accent: 'amber', weight: 'semibold', size: 'md', delay: 0.2 })));
  tableShapes.push(path('s5-hl', L(pt(-1, 6), pt(128, 6)), 'structure', { accent: 'amber', duration: 0.8 }));
  rows.forEach((r, i) => {
    r.forEach((cell, c) => tableShapes.push(text(`s5-r${i}c${c}`, pt(cols[c], 12 + i * 8), cell, { anchor: 'start', accent: c === 0 ? 'indigo' : 'slate', weight: c === 0 ? 'semibold' : 'normal', delay: 0.6 + i * 0.4 })));
    tableShapes.push(path(`s5-l${i}`, L(pt(-1, 14.5 + i * 8), pt(128, 14.5 + i * 8)), 'construction', { dashArray: DASH_FINE, accent: 'indigo', delay: 0.6 + i * 0.4 }));
  });
  steps.push({
    id: 'step-5-combos',
    title: '變化四：領型與袖型的組合',
    formula: '款式 = 基底 + 領型 + 袖型 + 剪接線（+ 衣長、輪廓）',
    action: `把這個單元的六件外套放進表裡看：領型有缺口領、劍領、開領、帽子、高立領；袖型有兩片袖、一片袖、連袖；剪接線有公主線、袖底剪接、或完全沒有。你會發現沒有哪一件是全新的：都是這幾個選項換來換去。想設計新款式，就在表上選一個新組合，例如「缺口領 + 連袖 + 公主線」，再回到各課找對應的畫法。`,
    why: '領型和袖型彼此大多是獨立的：換領子不用動袖子，換袖子也不用動領子（只要領圍線和袖襱不變）。所以可以像積木一樣自由組合，每一塊的畫法在前面的單元都學過了。',
    proTip: '有些組合會互相影響：連袖款的肩線角度會影響領子的倒下方式；連帽款的領圍要先確定，才能算帽底長度。組合新款式時，先檢查這兩個地方。',
    shapes: tableShapes,
  });

  // 6 從靈感拆解
  const bx = (id: string, x: number, y: number, w: number, h: number, label: string, delay: number, accent: 'indigo' | 'amber' = 'indigo'): PatternShape[] => [
    closed(id, [pt(x, y), pt(x + w, y), pt(x + w, y + h), pt(x, y + h)], 'structure', { accent, duration: 0.8, delay }),
    text(`${id}-t`, pt(x + w / 2, y + h / 2 + 0.6), label, { anchor: 'middle', accent: 'slate', weight: 'semibold', delay: delay + 0.4 }),
  ];
  const arrow = (id: string, a: Pt, c: Pt, delay: number): PatternShape[] => {
    const d = Math.hypot(c.x - a.x, c.y - a.y) || 1;
    const ux = (c.x - a.x) / d;
    const uy = (c.y - a.y) / d;
    return [
      path(id, L(a, c), 'construction', { accent: 'indigo', delay, duration: 0.6 }),
      path(`${id}-h`, L(pt(c.x - ux * 1.4 + uy * 0.8, c.y - uy * 1.4 - ux * 0.8), c, pt(c.x - ux * 1.4 - uy * 0.8, c.y - uy * 1.4 + ux * 0.8)), 'construction', { accent: 'indigo', delay: delay + 0.4, duration: 0.3 }),
    ];
  };
  const flowY = 10;
  const flow: PatternShape[] = [
    ...bx('s6-a', 0, flowY, 24, 10, '1 看款式圖', 0.2, 'amber'),
    ...arrow('s6-ar1', pt(24, flowY + 5), pt(30, flowY + 5), 0.8),
    ...bx('s6-b', 30, flowY, 30, 10, '2 拆成旋鈕', 1.0),
    ...arrow('s6-ar2', pt(60, flowY + 5), pt(66, flowY + 5), 1.6),
    ...bx('s6-c', 66, flowY, 30, 10, '3 選基底原型', 1.8),
    ...arrow('s6-ar3', pt(96, flowY + 5), pt(102, flowY + 5), 2.4),
    ...bx('s6-d', 102, flowY, 26, 10, '4 逐項修改', 2.6),
    text('s6-n1', pt(12, flowY + 15), '輪廓、長度、領、袖、細節', { anchor: 'middle', accent: 'indigo', delay: 3.2 }),
    text('s6-n2', pt(45, flowY + 15), '每一項寫下數字', { anchor: 'middle', accent: 'indigo', delay: 3.4 }),
    text('s6-n3', pt(81, flowY + 15), '原型 + 放量', { anchor: 'middle', accent: 'indigo', delay: 3.6 }),
    text('s6-n4', pt(115, flowY + 15), '一次只改一項', { anchor: 'middle', accent: 'indigo', delay: 3.8 }),
    text('s6-q', pt(64, flowY + 28), '遇到沒看過的細節，先問：它是旋鈕裡的哪一個？', { anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 4.2 }),
  ];
  steps.push({
    id: 'step-6-decompose',
    title: '從靈感到版型：拆解複合式設計',
    formula: '款式圖 → 拆成旋鈕 → 選基底 → 逐項修改（一次只改一項）',
    action: `看到喜歡的衣服，照四個步驟來：一、看款式圖，把整體輪廓畫成簡單的線條圖；二、拆成旋鈕，寫下衣長、輪廓、剪接線、領型、袖型、細節各是什麼；三、選合適的基底（直接用原型，或拿相近的課程版型當基底）；四、一項一項改，每改一項就確認那一項的長度（例如肩線、袖襱、領圍）有沒有跟其他片對上。`,
    why: '複合式的款式（例如連帽 + 連袖 + 剪接）一次改太多容易亂，也很難找出哪一項出了問題。拆開來一次改一項，每改一項都能檢查，出錯也容易回頭修。',
    proTip: '把每一項的數字寫在紙上（衣長、袖角度、領高……），這份紀錄就是你的「設計規格」。下次想做類似的款式，只要改規格表，不用重畫。',
    shapes: flow,
  });

  // 7 胚衣試穿修正循環
  const cy = 14;
  const cycle: PatternShape[] = [
    ...bx('s7-a', 0, cy, 24, 10, '畫版型', 0.2),
    ...arrow('s7-ar1', pt(24, cy + 5), pt(28, cy + 5), 0.8),
    ...bx('s7-b', 28, cy, 24, 10, '縫胚衣', 1.0),
    ...arrow('s7-ar2', pt(52, cy + 5), pt(56, cy + 5), 1.6),
    ...bx('s7-c', 56, cy, 24, 10, '試穿', 1.8, 'amber'),
    ...arrow('s7-ar3', pt(80, cy + 5), pt(84, cy + 5), 2.4),
    ...bx('s7-d', 84, cy, 24, 10, '標記修正', 2.6),
    ...arrow('s7-ar4', pt(108, cy + 5), pt(112, cy + 5), 3.2),
    ...bx('s7-e', 112, cy, 20, 10, '改紙型', 3.4),
    path('s7-back', L(pt(122, cy + 10), pt(122, cy + 17), pt(12, cy + 17), pt(12, cy + 10)), 'construction', { accent: 'amber', dashArray: DASH, delay: 4.0, duration: 1.6 }),
    text('s7-back-t', pt(67, cy + 21), '回到第一步，直到合身（通常 1～3 輪）', { anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 5.0 }),
    text('s7-l1', pt(0, cy + 30), '胚衣：用便宜、厚薄和正式布料接近的素布（棉布、胚布）', { anchor: 'start', accent: 'indigo', delay: 5.4 }),
    text('s7-l2', pt(0, cy + 35), '試穿看：肩線有沒有歪、袖子有沒有扭、領子貼不貼、手舉起來緊不緊', { anchor: 'start', accent: 'indigo', delay: 5.8 }),
    text('s7-l3', pt(0, cy + 40), '用鉛筆在胚衣上畫線、用別針夾出修正量，拆開後描回紙型', { anchor: 'start', accent: 'indigo', delay: 6.2 }),
  ];
  steps.push({
    id: 'step-7-toile',
    title: '胚衣試穿與修正循環',
    formula: '畫版型 → 縫胚衣 → 試穿 → 標記修正 → 改紙型 → 再試穿',
    action: `版型畫好後，不要直接剪正式的布。先用素布做一件胚衣（toile，也叫試樣衣），穿起來檢查：肩線、袖子、領子、袖襱、衣長都要看。哪裡緊、哪裡皺、哪裡歪，就在胚衣上用鉛筆畫線或用別針夾出需要改的量，拆開之後把修正量描回紙型。再做一次、再試穿，一般一到三輪就會合身。`,
    why: '紙上畫得再準，人的身體還是有個別差異：肩膀的斜度、背的厚度、手臂的位置都不同。胚衣就是用小成本找出差異的方法，改完版型之後正式做出來的衣服才會好穿，不會浪費貴的布。',
    proTip: '胚衣用的布最好和正式布料的厚薄、挺度接近（用薄的布做大衣會看不出問題）。每次修改之後，記得在紙型上寫下日期和改了什麼，下次才知道這一版是從哪一版來的。',
    shapes: cycle,
  });

  // 8 接下來
  const next: Array<[string, string]> = [
    ['立體裁剪', '直接在人台上用布造型，再轉成平面版型。適合複雜的垂墜、荷葉。'],
    ['布料特性', '同一個版型，換布料（厚、薄、有彈性、會垂）放量與縫份都要改。'],
    ['身形修正', '溜肩、圓背、平胸、大腿粗等個別差異，是修正版型的功夫。'],
    ['縫製與整燙', '襯的種類、袖子上袖的吃勢縮縫、領子歸拔，會決定版型最後的效果。'],
    ['再練習一件', '選一件喜歡的衣服，照第 6 步拆解，自己畫、自己做胚衣試穿。'],
  ];
  steps.push({
    id: 'step-8-next',
    title: '接下來可以學什麼',
    formula: '版型只是第一步：下一步是造型、布料、身形、縫製',
    action: `你已經學完新文化式成人女子的原型、褶子轉移、衣身、袖子、領子，並把它們組合成六種外套。接下來可以往這幾個方向走：立體裁剪（在人台上做造型）、布料特性（怎麼依布料調整放量）、身形修正（針對不同體型調整原型）、縫製與整燙（讓版型實際成形的技巧），還有最重要的：選一件你喜歡的衣服，自己拆解、畫版、做胚衣試穿。`,
    why: '版型是衣服的設計圖，但衣服最後穿起來的樣子，還取決於布料、縫製和穿的人。多做、多試穿，是進步最快的方法。',
    proTip: '做的時候不要怕失敗：胚衣就是用來失敗的。每次都把修正的地方記下來，你的原型和版型會越來越符合自己的身體。',
    shapes: next.flatMap(([title, desc], i) => [
      text(`s8-h${i}`, pt(0, 8 + i * 13), `${i + 1}. ${title}`, { anchor: 'start', accent: 'amber', weight: 'semibold', delay: 0.4 + i * 0.5 }),
      text(`s8-d${i}`, pt(4, 12.5 + i * 13), desc, { anchor: 'start', accent: 'indigo', delay: 0.7 + i * 0.5 }),
    ]),
  });
  void seq;

  // 每一步是獨立的比較圖：圖形只在自己的步驟出現
  const stepsNum: PatternStep[] = steps.map((st, i) => ({
    ...st,
    stepNumber: i + 1,
    shapes: st.shapes.map((sh) => (sh.kind === 'path' ? { ...sh, transient: true } : sh)),
  }));
  void hipY;
  void top;
  void bottom;
  return {
    viewBox: { minX: -8, minY: g.frontTopY - 10, width: Math.max(146, TW + 2 * GAP + 22), height: Math.max(90, WL + 44 + 12 - (g.frontTopY - 10)) },
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '可以改的旋鈕', formula: '衣長、輪廓、剪接線、領型、袖型', value: '5 個' },
      { label: '基底衣長', formula: '背長 + 22', value: `${fmt(WL + BASE)} cm` },
      { label: '試穿修正', formula: '胚衣試穿', value: '1～3 輪' },
    ],
    steps: stepsNum,
  };
}

const lesson: LessonModule = { id: '7-16', paramKeys: ['B', 'BL', 'W'], build };
export default lesson;
