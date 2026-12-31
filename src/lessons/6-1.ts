import type { LessonModule, PatternDraft, PatternShape } from '../types/pattern';
import { DASH, L, computeBodiceGeometry, fmt, path, point, pt, text, type Pt } from './kit';
import { makeBand, neckInfo, numberSteps, polyPath, sequence, shiftPts, viewBoxFrom } from './_unit6a';

/**
 * 6-1 領型結構分類（觀念課）：用側面剖面示意圖和簡單的領片圖來講
 */
type Family = 'none' | 'stand' | 'roll' | 'flat' | 'tailored' | 'hood';
const FAMILIES: Array<{ key: Family; name: string; col: number; row: number }> = [
  { key: 'none', name: '無領', col: 0, row: 0 },
  { key: 'stand', name: '立領', col: 1, row: 0 },
  { key: 'roll', name: '翻領', col: 2, row: 0 },
  { key: 'flat', name: '平領', col: 0, row: 1 },
  { key: 'tailored', name: '西裝領', col: 1, row: 1 },
  { key: 'hood', name: '帽領', col: 2, row: 1 },
];
const CELL_W = 20;
const CELL_H = 24;

/** 一格側面示意圖：脖子是兩條虛線，衣身是肩線，領子是粗線。示意圖，不依比例 */
function cell(f: (typeof FAMILIES)[number], prefix: string, delay: number): PatternShape[] {
  const ox = f.col * CELL_W;
  const oy = f.row * CELL_H;
  const P0 = pt(ox + 8, oy + 17);
  const Q = pt(ox + 13, oy + 17);
  const acc = { accent: 'indigo' as const, strokeWidth: 1.6 };
  const s: PatternShape[] = [
    path(`${prefix}-bb`, L(pt(ox + 2, oy + 19), P0), 'structure', { delay, duration: 0.5 }),
    path(`${prefix}-bf`, L(Q, pt(ox + 18, oy + 19)), 'structure', { delay, duration: 0.5 }),
    path(`${prefix}-n1`, L(P0, pt(ox + 8, oy + 8)), 'construction', { dashArray: DASH, delay, duration: 0.5 }),
    path(`${prefix}-n2`, L(Q, pt(ox + 13, oy + 8)), 'construction', { dashArray: DASH, delay, duration: 0.5 }),
  ];
  const d2 = delay + 0.5;
  switch (f.key) {
    case 'none':
      s.push(point(`${prefix}-p`, P0, '', { accent: 'amber', delay: d2 }), point(`${prefix}-q`, Q, '', { accent: 'amber', delay: d2 }));
      break;
    case 'stand':
      s.push(path(`${prefix}-c1`, L(P0, pt(ox + 8.3, oy + 12.5)), 'structure', { ...acc, delay: d2 }));
      s.push(path(`${prefix}-c2`, L(Q, pt(ox + 12.7, oy + 12.5)), 'structure', { ...acc, delay: d2 }));
      break;
    case 'roll': {
      const F = pt(ox + 8.4, oy + 13.5);
      s.push(path(`${prefix}-c1`, `${L(P0, F)} L ${(F.x - 2).toFixed(2)} ${(F.y + 3.46).toFixed(2)}`, 'structure', { ...acc, delay: d2 }));
      const F2 = pt(ox + 12.6, oy + 13.5);
      s.push(path(`${prefix}-c2`, `${L(Q, F2)} L ${(F2.x + 2).toFixed(2)} ${(F2.y + 3.46).toFixed(2)}`, 'structure', { ...acc, delay: d2 }));
      break;
    }
    case 'flat':
      s.push(path(`${prefix}-c1`, L(P0, pt(ox + 2, oy + 18.4)), 'structure', { ...acc, delay: d2 }));
      s.push(path(`${prefix}-c2`, L(Q, pt(ox + 18, oy + 18.4)), 'structure', { ...acc, delay: d2 }));
      break;
    case 'tailored': {
      const F = pt(ox + 8.4, oy + 13);
      s.push(path(`${prefix}-c1`, `${L(P0, F)} L ${(F.x - 2.5).toFixed(2)} ${(F.y + 4.33).toFixed(2)}`, 'structure', { ...acc, delay: d2 }));
      const F2 = pt(ox + 12.6, oy + 13);
      s.push(path(`${prefix}-c2`, `${L(Q, F2)} L ${(F2.x + 2.5).toFixed(2)} ${(F2.y + 4.33).toFixed(2)}`, 'structure', { ...acc, delay: d2 }));
      s.push(path(`${prefix}-lapel`, L(pt(ox + 13, oy + 17.3), pt(ox + 14.6, oy + 20.6)), 'construction', { accent: 'amber', dashArray: DASH, delay: d2 + 0.3 }));
      break;
    }
    case 'hood':
      s.push(
        path(
          `${prefix}-c1`,
          `M ${P0.x} ${P0.y} C ${P0.x - 6} ${P0.y - 3}, ${P0.x - 5} ${oy + 1.5}, ${ox + 10.5} ${oy + 1.5} C ${ox + 17} ${oy + 1.5}, ${Q.x + 4} ${P0.y - 5}, ${Q.x} ${Q.y}`,
          'structure',
          { ...acc, delay: d2, duration: 1.0 },
        ),
      );
      break;
  }
  s.push(text(`${prefix}-name`, pt(ox + 10, oy + 22.6), f.name, { anchor: 'middle', accent: 'slate', weight: 'semibold', persist: true, delay: d2 + 0.4 }));
  return s;
}

function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const g = computeBodiceGeometry(params);
  const info = neckInfo(g);
  const viewBox = viewBoxFrom([pt(-1, -1.5), pt(61, 76)], 0);
  const LY = 66; // 下方示意區的領圍線 y

  // 下方大剖面（放大）：領座 2.5、領面 3.5 的翻領
  const K = 2.6;
  const P0 = pt(26, LY);
  const Fp = pt(P0.x + 0.3 * K, P0.y - 2.5 * K);
  const dir = pt(-0.5, 0.866);
  const E1 = pt(Fp.x + dir.x * 3.5 * K, Fp.y + dir.y * 3.5 * K);
  const E0 = pt(Fp.x + dir.x * 2.5 * K, Fp.y + dir.y * 2.5 * K);
  const bigBody = (id: string): PatternShape[] => [
    path(`${id}-body`, L(pt(P0.x - 16, P0.y + 2.5), P0), 'structure', { transient: true, duration: 0.8 }),
    path(`${id}-neck`, L(P0, pt(P0.x + 1, P0.y - 16)), 'construction', { transient: true, dashArray: DASH, duration: 0.8 }),
  ];

  // 領片攤平圖：翻領型（領圍線往下彎）
  const flat = makeBand({ len: 16, rise: 2, hBack: 2.5, hFront: 2.5, centreOnCollarSide: false, collarUp: true });
  const flatOut = makeBand({ len: 16, rise: 2, hBack: 6, hFront: 6.5, centreOnCollarSide: false, collarUp: true });
  const FY = 62;
  const fx = 7;
  const mv = (pts: Pt[]) => shiftPts(pts, fx, FY);

  // 三條領圍線弧度
  const strip = (rise: number, centreOnCollarSide: boolean) =>
    makeBand({ len: 16, rise, hBack: 3, hFront: 3, centreOnCollarSide, collarUp: true });
  const stripUp = strip(3, true);
  const stripFlat = strip(0, true);
  const stripDown = strip(3, false);
  const sx = [2, 22, 40];
  const sy = 62;

  const steps = numberSteps([
    {
      id: 'step-1-neckline',
      title: '先認識「領圍線」',
      formula: '領圍線 = 領子和衣身相接的那一條線',
      action: '看左上角這張側面示意圖：兩條虛線是脖子，下面的斜線是肩膀，兩點之間就是衣身的領圍線。沒有領子的衣服，就只有這條領圍線。有領子的衣服，領子就縫在這條線上。',
      why: '所有領子都縫在領圍線上，所以領子的第一個尺寸，就是衣身領圍線的長度。領子的樣子怎麼變，領圍線的長度都不能變。',
      proTip: '這一課的圖是側面示意圖，不依比例，只是用簡單的線看清楚領子的形狀。真正畫版時，領圍線的長度要從衣身量。',
      shapes: cell(FAMILIES[0], 's1', 0),
    },
    {
      id: 'step-2-families',
      title: '領型分成六大類',
      formula: '無領、立領、翻領、平領、西裝領、帽領',
      action: '看領子站得多高、躺得多平，可以把領型分成六大類。無領：沒有領片。立領：直直站著貼脖子。翻領：先站起來，再往下翻。平領：平平躺在肩膀上。西裝領：翻領加上前面的翻駁頭。帽領：連到頭上的帽子。',
      why: '分類的目的，是讓你一眼知道「這種領子要用什麼方法畫」。立領、翻領、平領是三個最基本的幾何類別，其他的領子都是這三種的變化或組合。',
      proTip: '新文化式的領子製圖，基本上都是從這三類出發：先決定領子要站還是躺，再決定領的寬度和形狀。後面的課會一類一類畫。',
      shapes: FAMILIES.slice(1).flatMap((f, i) => cell(f, `s2-${f.key}`, i * 1.3)),
    },
    {
      id: 'step-3-parts',
      title: '領子各部位的名稱',
      formula: '領圍線、領座（領腰）、領折線、領面、領外緣',
      action: '看下面放大的翻領剖面。領子縫在衣身的線叫「領圍線」。從領圍線往上站起來的這一段叫「領座」，也叫「領腰」。領座轉彎往下折的那條線叫「領折線」（翻折線）。折下來的部分叫「領面」，最外面的邊叫「領外緣」。',
      why: '記住這五個名字，後面的課才聽得懂。領圍線決定領子怎麼接到衣身；領座決定領子站多高；領折線決定從哪裡折；領面和領外緣決定領子翻下來的樣子。',
      proTip: '不是每種領子都有五個部位。立領只有領座，沒有領折線和領面。平領沒有領座，整片都是領面。',
      shapes: sequence(
        [
          ...bigBody('s3'),
          path('s3-stand', L(P0, Fp), 'structure', { transient: true, accent: 'indigo', strokeWidth: 1.8, duration: 0.8 }),
          path('s3-fall', L(Fp, E1), 'structure', { transient: true, accent: 'indigo', strokeWidth: 1.8, duration: 0.8 }),
          text('s3-t1', pt(P0.x + 1.5, P0.y + 3.6), '領圍線（縫合線）', { anchor: 'start', accent: 'amber', weight: 'semibold' }),
          text('s3-t2', pt(P0.x + 3.5, (P0.y + Fp.y) / 2 + 0.5), '領座（領腰）', { anchor: 'start', accent: 'amber', weight: 'semibold' }),
          text('s3-t3', pt(Fp.x + 3.5, Fp.y - 1.0), '領折線', { anchor: 'start', accent: 'amber', weight: 'semibold' }),
          text('s3-t4', pt((Fp.x + E1.x) / 2 - 1.5, (Fp.y + E1.y) / 2 - 1.5), '領面', { anchor: 'end', accent: 'amber', weight: 'semibold' }),
          text('s3-t5', pt(E1.x - 1, E1.y + 2.6), '領外緣', { anchor: 'end', accent: 'amber', weight: 'semibold' }),
        ],
        0.2,
        0.9,
      ),
    },
    {
      id: 'step-4-flat',
      title: '領片攤平是什麼形狀',
      formula: '領圍線（下緣）< 領折線 < 領外緣',
      action: '把剛才的領子攤平，就是一片彎彎的長條布。最下面的弧線是領圍線，中間的虛線是領折線，最上面是領外緣。三條線一條比一條長，所以整片像一個扇形的一小段。',
      why: '領子翻下來以後，最外面的邊要繞過更大的圈圈，所以領外緣一定比領圍線長。攤平畫在紙上，就會看到這個長度差。',
      proTip: '畫領子的時候，最常用的做法是：先畫領圍線，再畫領折線，最後畫領外緣，由內往外畫，每一條都比前一條長一點。',
      shapes: sequence(
        [
          path('s4-seam', polyPath(mv(flat.seam)), 'structure', { transient: true, accent: 'indigo', strokeWidth: 1.4, duration: 1.2 }),
          path('s4-fold', polyPath(mv(flat.edge)), 'construction', { transient: true, accent: 'amber', dashArray: DASH, duration: 1.2 }),
          path('s4-outer', polyPath(mv(flatOut.edge)), 'structure', { transient: true, accent: 'indigo', strokeWidth: 1.4, duration: 1.2 }),
          path('s4-cb', L(mv(flat.seam)[0], mv(flatOut.edge)[0]), 'structure', { transient: true, accent: 'indigo', duration: 0.5 }),
          path('s4-cf', L(mv(flat.seam)[30], mv(flatOut.edge)[30]), 'structure', { transient: true, accent: 'indigo', duration: 0.5 }),
          text('s4-t1', pt(fx + 8, FY + 3.6), '領圍線（最短）', { anchor: 'middle', accent: 'amber', weight: 'semibold' }),
          text('s4-t2', pt(fx + 8, FY - 4.4), '領折線', { anchor: 'middle', accent: 'amber', weight: 'semibold' }),
          text('s4-t3', pt(fx + 8, FY - 9.5), '領外緣（最長）', { anchor: 'middle', accent: 'amber', weight: 'semibold' }),
          text('s4-t4', pt(fx - 1, FY - 3), '後中心', { anchor: 'end', accent: 'slate', weight: 'semibold' }),
          text('s4-t5', pt(fx + 17.5, FY - 3), '前端', { anchor: 'start', accent: 'slate', weight: 'semibold' }),
        ],
        0.1,
        0.8,
      ),
    },
    {
      id: 'step-5-curve',
      title: '領圍線的弧度，決定領子站或躺',
      formula: '往上彎 → 站；直線 → 直筒；往下彎 → 躺',
      action: '看下面三個領片，領圍線一樣長，但彎的方向不同。領圍線往上彎（左邊）：領子往內收，像一個窄窄的圓錐，緊貼脖子站著。領圍線是直線（中間）：直筒，站著，但離脖子遠。領圍線往下彎（右邊）：領子往外散開，攤平躺在肩膀上。',
      why: '領片的下緣和上緣長度差，決定領子的形狀。往上彎，上緣比下緣短，上面收進去，所以站；往下彎，上緣比下緣長，多出來的長度只好攤開，所以躺。這是整個領子單元最重要的一條規則。',
      proTip: '以後遇到任何領子，只要問自己：這個領圍線是往上彎、直的、還是往下彎？彎得越多，站或躺的程度就越明顯。',
      shapes: sequence(
        [
          path('s5-a1', polyPath(shiftPts(stripUp.seam, sx[0], sy)), 'structure', { transient: true, accent: 'indigo', strokeWidth: 1.4, duration: 0.8 }),
          path('s5-a2', polyPath(shiftPts(stripUp.edge, sx[0], sy)), 'structure', { transient: true, accent: 'indigo', strokeWidth: 1.4, duration: 0.8 }),
          text('s5-ta', pt(sx[0] + 8, sy + 3.8), '往上彎：站', { anchor: 'middle', accent: 'amber', weight: 'semibold' }),
          path('s5-b1', polyPath(shiftPts(stripFlat.seam, sx[1], sy)), 'structure', { transient: true, accent: 'indigo', strokeWidth: 1.4, duration: 0.8 }),
          path('s5-b2', polyPath(shiftPts(stripFlat.edge, sx[1], sy)), 'structure', { transient: true, accent: 'indigo', strokeWidth: 1.4, duration: 0.8 }),
          text('s5-tb', pt(sx[1] + 8, sy + 3.8), '直線：直筒', { anchor: 'middle', accent: 'amber', weight: 'semibold' }),
          path('s5-c1', polyPath(shiftPts(stripDown.seam, sx[2], sy)), 'structure', { transient: true, accent: 'indigo', strokeWidth: 1.4, duration: 0.8 }),
          path('s5-c2', polyPath(shiftPts(stripDown.edge, sx[2], sy)), 'structure', { transient: true, accent: 'indigo', strokeWidth: 1.4, duration: 0.8 }),
          text('s5-tc', pt(sx[2] + 8, sy + 5.5), '往下彎：躺', { anchor: 'middle', accent: 'amber', weight: 'semibold' }),
        ],
        0.1,
        0.9,
      ),
    },
    {
      id: 'step-6-diff',
      title: '領面要比領座大一點',
      formula: '領面 = 領座 + 0.5～1 cm（常用參考值）',
      action: '再看一次剖面。領座是 2.5，領面是 3.5，領面多出 1 cm。領面折下來，剛好蓋過領圍線的縫線。如果領面和領座一樣大（虛線），折下來剛好到縫線，縫線就會露出來。',
      why: '翻領穿在身上時，領圍線的縫線就在領子下面。領面多出一點，才能把縫線蓋住，領子翻起來也比較自然。領面外緣比領折線長，布料多出來的長度，就是「吃勢」，讓領面服貼在領座外面。',
      proTip: '「領面比領座大 0.5～1 cm」是常用的設計值，依布料厚度調整：布越厚，折線處越佔空間，差量要多一點。',
      shapes: sequence(
        [
          ...bigBody('s6'),
          path('s6-stand', L(P0, Fp), 'structure', { transient: true, accent: 'indigo', strokeWidth: 1.8, duration: 0.8 }),
          path('s6-fall', L(Fp, E1), 'structure', { transient: true, accent: 'indigo', strokeWidth: 1.8, duration: 0.8 }),
          path('s6-bad', L(Fp, E0), 'construction', { transient: true, accent: 'amber', dashArray: DASH, duration: 0.8 }),
          text('s6-t1', pt(E1.x - 1, E1.y + 2.6), '領面 3.5：蓋住縫線', { anchor: 'end', accent: 'indigo', weight: 'semibold' }),
          text('s6-t2', pt(E0.x - 1.5, E0.y - 0.8), '領面 2.5：縫線露出', { anchor: 'end', accent: 'amber', weight: 'semibold' }),
          text('s6-t3', pt(P0.x + 3.5, (P0.y + Fp.y) / 2 + 0.5), '領座 2.5', { anchor: 'start', accent: 'slate', weight: 'semibold' }),
        ],
        0.2,
        0.9,
      ),
    },
    {
      id: 'step-7-length',
      title: '領子的第一個尺寸：領圍長',
      formula: `領圍長 = 後領圍 + 前領圍 = ${fmt(info.back)} + ${fmt(info.front)} = ${fmt(info.total)} cm`,
      action: `不管哪一種領子，第一步都是從衣身量領圍：沿著領圍線，後領圍 ${fmt(info.back)} cm，前領圍 ${fmt(info.front)} cm，合計 ${fmt(info.total)} cm（半圈）。這是你的尺寸算出來的長度，領子的領圍線就要做成這個長度。`,
      why: '領子縫在領圍線上，兩條線不一樣長，縫起來就會一邊皺、一邊緊。所以領圍長是領子的基本尺寸，前面所有的設計（高度、寬度、弧度）都建立在它上面。',
      proTip: '領圍線改過（例如 6-2 的開大領口），要量改過以後的長度。軟尺立起來沿著線量，不要平躺量。',
      shapes: sequence(
        [
          path('s7-b', L(pt(4, 60), pt(4 + info.back, 60)), 'structure', { transient: true, accent: 'amber', strokeWidth: 1.6, duration: 0.8 }),
          path('s7-f', L(pt(4 + info.back, 60), pt(4 + info.total, 60)), 'structure', { transient: true, accent: 'indigo', strokeWidth: 1.6, duration: 0.8 }),
          text('s7-tb', pt(4 + info.back / 2, 57.6), `後 ${fmt(info.back)}`, { anchor: 'middle', accent: 'amber', weight: 'semibold' }),
          text('s7-tf', pt(4 + info.back + info.front / 2, 57.6), `前 ${fmt(info.front)}`, { anchor: 'middle', accent: 'indigo', weight: 'semibold' }),
          text('s7-tt', pt(4 + info.total / 2, 63.6), `領圍長 ${fmt(info.total)} cm`, { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold' }),
        ],
        0.1,
        0.9,
      ),
    },
    {
      id: 'step-8-summary',
      title: '完成：領型和常見款式',
      formula: '無領、立領、翻領、平領、西裝領、帽領',
      action: '總整理：無領是 T 恤、洋裝的領口。立領是旗袍和中式上衣。翻領是襯衫和開領衫。平領是彼得潘領的女孩襯衫。西裝領是外套。帽領是連帽衣。接下來的課，會依序教你怎麼畫。',
      why: '一件衣服的領型，決定了它給人的第一印象，也決定了領子要用哪種方法畫。分清楚領型，才能找到正確的畫法。',
      proTip: '想看懂一件衣服的領子是哪一類，就看它「站不站、翻不翻、平不平」，再對照今天的六類。',
      shapes: sequence(
        [
          text('s8-t0', pt(10, 25.4), 'T 恤、洋裝', { anchor: 'middle', accent: 'amber', weight: 'semibold' }),
          text('s8-t1', pt(30, 25.4), '旗袍、中式上衣', { anchor: 'middle', accent: 'amber', weight: 'semibold' }),
          text('s8-t2', pt(50, 25.4), '襯衫、開領衫', { anchor: 'middle', accent: 'amber', weight: 'semibold' }),
          text('s8-t3', pt(10, 49.4), '彼得潘領上衣', { anchor: 'middle', accent: 'amber', weight: 'semibold' }),
          text('s8-t4', pt(30, 49.4), '外套', { anchor: 'middle', accent: 'amber', weight: 'semibold' }),
          text('s8-t5', pt(50, 49.4), '連帽衣', { anchor: 'middle', accent: 'amber', weight: 'semibold' }),
        ],
        0,
        0.6,
      ),
    },
  ]);

  return {
    viewBox,
    unitLabel: '側面示意圖，不依比例',
    summaryMetrics: [
      { label: '後領圍長', formula: '沿衣身後領圍線量', value: `${fmt(info.back)} cm` },
      { label: '前領圍長', formula: '沿衣身前領圍線量', value: `${fmt(info.front)} cm` },
      { label: '領圍長（半圈）', formula: '後 + 前', value: `${fmt(info.total)} cm` },
      { label: '領面比領座大（參考）', formula: '0.5～1 cm', value: '1 cm' },
    ],
    steps,
  };
}

const lesson: LessonModule = { id: '6-1', paramKeys: ['B', 'BL', 'W'], build };
export default lesson;
