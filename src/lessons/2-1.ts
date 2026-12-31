import type { LessonModule, PatternDraft, PatternShape } from '../types/pattern';
import {
  DASH,
  DEFAULTS,
  L,
  computeBodiceGeometry,
  continuePath,
  dim,
  fmt,
  path,
  point,
  polygon,
  pt,
  reverseSegs,
  segsToPath,
  sloperUnderlay,
  text,
} from './kit';
import type { Pt } from './kit';
import { makeStep, sequence } from './_unit1';

const ellipse = (cx: number, cy: number, rx: number, ry: number): string =>
  `M ${cx - rx} ${cy} A ${rx} ${ry} 0 1 1 ${cx + rx} ${cy} A ${rx} ${ry} 0 1 1 ${cx - rx} ${cy}`;

function arrow(a: Pt, b: Pt, head = 1.2): string {
  const ang = Math.atan2(b.y - a.y, b.x - a.x);
  const h1 = pt(b.x - head * Math.cos(ang - 0.5), b.y - head * Math.sin(ang - 0.5));
  const h2 = pt(b.x - head * Math.cos(ang + 0.5), b.y - head * Math.sin(ang + 0.5));
  return `${L(a, b)} ${L(h1, b, h2)}`;
}

/**
 * 2-1 關於新文化式原型：原型是什麼、為什麼要有鬆份、角度與褶子、從原型到成衣
 */
function build(): PatternDraft {
  const g = computeBodiceGeometry({ B: DEFAULTS.B, BL: DEFAULTS.BL, W: DEFAULTS.W });
  const B = DEFAULTS.B;
  const WL = g.params.BL;
  const TW = g.bodyWidth;
  const sx = g.sideX;
  const PX = 73; // 右側小圖的中心 x
  const PY = 22; // 右側小圖的中心 y

  // 後身片與前身片的完成線外框
  const backOutline = `${segsToPath(g.backNeckCurve)} ${L(g.backSNP, g.backSP).replace(/^M/, 'L')} ${continuePath(g.backArmhole)} ${L(pt(sx, WL), pt(0, WL)).replace(/^M/, 'L')} Z`;
  const frontOutline = `${L(g.frontSNP, g.frontSP)} ${continuePath(g.frontArmholeUpper)} ${L(g.bustDartUpper, g.BP, g.G).replace(/^M/, 'L')} ${continuePath(g.frontArmholeLower)} ${L(pt(sx, WL), pt(TW, WL), g.FNP).replace(/^M/, 'L')} ${continuePath(reverseSegs(g.frontNeckCurve))} Z`;

  // 人體橫切面（真實比例：胸圍約 82 cm 的橢圓）與原型（外加 12 cm 圓周 = 往外約 1.9 cm）
  const bodyA = 15.6;
  const bodyB = 10.6;
  const gap = 12 / (2 * Math.PI);

  const waistDartShapes: PatternShape[] = Object.values(g.waistDarts).map((d, i) => {
    const top = pt(d.x, d.topY);
    const d2 =
      d.key === 'f'
        ? polygon(top, pt(d.x, WL), pt(d.x + d.width, WL))
        : polygon(pt(d.x - d.width / 2, WL), top, pt(d.x + d.width / 2, WL));
    return path(`s7-wd-${d.key}`, d2, 'dart', {
      accent: 'amber',
      fill: 'rgba(217, 119, 6, 0.2)',
      duration: 0.7,
      delay: 0.4 + i * 0.2,
      transient: true,
    });
  });

  return {
    viewBox: { minX: -8, minY: -10, width: 102, height: 66 },
    unitLabel: '1 格 = 5 cm',
    summaryMetrics: [
      { label: '胸圍鬆份', formula: '(B/2 + 6) × 2 − B', value: '12 cm' },
      { label: '胸褶角度', formula: 'B/4 − 2.5', value: `${fmt(g.bustDartAngle)}°（B=${B}）` },
      { label: '腰褶', formula: '身寬 − (W/2 + 3)', value: `${fmt(g.waistDartTotal)} cm（W=${DEFAULTS.W}）` },
    ],
    base: sloperUnderlay(g, { part: 'both', labels: false, bustLine: true }),
    steps: [
      makeStep(
        1,
        'what',
        '原型是什麼',
        '原型 = 貼合身體的基本版型（sloper）',
        '原型是一件上衣最基本的樣子：只有身體的形狀，沒有款式。左邊是後身片，右邊是前身片，在脇邊相接。日本文化服裝學院在 2000 年發表現在這一版新文化式，是根據近年女性體型的資料重新修訂的。這個網站教的就是這一版。',
        '做各式各樣的衣服，不用每次從頭開始。先畫出一件合身的基本款，也就是原型，之後的領子、袖子、褶子，都是從它改出來的。',
        '原型本身不是拿來穿的衣服，它是「做衣服的工具」，就像食譜裡的基本麵糰。這個網站只教成人女子用的上衣原型。',
        sequence([
          path('s1-back', backOutline, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2 }),
          path('s1-front', frontOutline, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.2, delay: 1.2 }),
          text('s1-back-name', pt(11.5, 29), '後身片', { anchor: 'middle', size: 'md', accent: 'indigo', weight: 'bold', delay: 3.2 }),
          text('s1-front-name', pt(36, 29), '前身片', { anchor: 'middle', size: 'md', accent: 'indigo', weight: 'bold', delay: 3.6 }),
        ], 0, 0),
      ),
      makeStep(
        2,
        'skin',
        '像貼身的第二層皮膚',
        '原型的胸圍 = 身體胸圍 + 12 cm',
        `右邊是胸部的橫切面。小橢圓是身體，外面的大橢圓是原型。原型不是緊貼著皮膚，而是整圈比身體多一點空間。圓周多 12 cm，往外只差約 ${fmt(gap)} cm。看起來是貼身，其實可以呼吸、動作。`,
        '一個圈多 12 cm，每個方向只多出不到 2 cm。這一點空間，讓人穿起來是「貼合」而不是「緊繃」。這個差距，就是原型的鬆份。',
        '「圓周差 = 半徑差 × 2π」，不管圓還是橢圓都成立。所以不用算複雜的數，只要知道每多 6.28 cm 的圓周，往外是 1 cm。',
        sequence([
          path('s2-body', ellipse(PX, PY, bodyA, bodyB), 'structure', { accent: 'indigo', strokeWidth: 1.3, duration: 1.4, transient: true }),
          path('s2-sloper', ellipse(PX, PY, bodyA + gap, bodyB + gap), 'structure', { accent: 'amber', strokeWidth: 1.3, duration: 1.6, transient: true }),
          text('s2-body-name', pt(PX, PY + 1), '身體', { anchor: 'middle', accent: 'indigo', weight: 'bold', delay: 1.4 }),
          text('s2-sloper-name', pt(PX, PY - 14.6), '原型（多 12 cm）', { anchor: 'middle', accent: 'amber', weight: 'bold', delay: 2.6 }),
          text('s2-gap', pt(PX, PY + 20), `往外約 ${fmt(gap)} cm`, { anchor: 'middle', accent: 'amber', weight: 'bold', delay: 3.2 }),
        ], 0, 0),
      ),
      makeStep(
        3,
        'ease-num',
        '12 cm 鬆份在哪裡',
        '半身寬 = B/2 + 6；全圍 = B + 12',
        `看左邊的原型：從後中心到前中心，是半個身體的寬度，等於 B/2 + 6。以 B = ${B} 來說，是 ${B}/2 + 6 = ${fmt(TW)} cm。左右兩半加起來，就是 B + 12，也就是比身體胸圍多 12 cm。`,
        '公式裡那個「+ 6」，就是半身要多留的鬆份，左右各 6 cm，合起來 12 cm。有了它，胸圍才不會剛好等於身體尺寸，緊到不能動。',
        '這個 12 cm 是新文化式成人女子原型的設定值。做款式時，要貼身一點就減少，要寬鬆一點就增加，這部分是設計。',
        sequence([
          path('s3-bl', L(pt(0, g.bustLineY), pt(TW, g.bustLineY)), 'structure', { accent: 'amber', strokeWidth: 1.4, duration: 1.6, transient: true }),
          dim('s3-dim', pt(0, g.bustLineY + 3.4), pt(TW, g.bustLineY + 3.4), `B/2 + 6 = ${fmt(TW)}`, { offset: { dx: 0, dy: 2.2 }, accent: 'amber', delay: 1.4, showTicks: true }),
        ], 0, 0),
      ),
      makeStep(
        4,
        'why-ease',
        '為什麼需要鬆份',
        '鬆份 = 呼吸 + 動作 + 活動的空間',
        '人不是站著不動的模型。吸氣時胸圍會變大，手往前伸時背會變寬，坐下時腹部和臀部會變大。右邊的箭頭，標出身體在這些情況下會往外長的方向。原型留下的 12 cm，就是為了這些動作。',
        '沒有鬆份的衣服，只有在站著不動時合身。一伸手就繃緊，一坐下就勒住。有鬆份，才是「穿得住」的衣服。',
        '12 cm 的量是針對「合身的基本款」設計的。像針織布這類會伸縮的布，鬆份可以少一點，梭織硬挺的布就要多留一點。',
        sequence([
          path('s4-body', ellipse(PX, PY, bodyA, bodyB), 'structure', { accent: 'indigo', strokeWidth: 1.3, duration: 1, transient: true }),
          path('s4-a-l', arrow(pt(PX - bodyA + 1, PY), pt(PX - bodyA - 4.5, PY)), 'structure', { accent: 'amber', strokeWidth: 1.2, duration: 0.8, transient: true }),
          path('s4-a-r', arrow(pt(PX + bodyA - 1, PY), pt(PX + bodyA + 4.5, PY)), 'structure', { accent: 'amber', strokeWidth: 1.2, duration: 0.8, transient: true }),
          path('s4-a-t', arrow(pt(PX, PY - bodyB + 1), pt(PX, PY - bodyB - 4.5)), 'structure', { accent: 'amber', strokeWidth: 1.2, duration: 0.8, transient: true }),
          path('s4-a-b', arrow(pt(PX, PY + bodyB - 1), pt(PX, PY + bodyB + 4.5)), 'structure', { accent: 'amber', strokeWidth: 1.2, duration: 0.8, transient: true }),
          text('s4-breath', pt(PX, PY + 1), '呼吸', { anchor: 'middle', accent: 'indigo', weight: 'bold', delay: 1 }),
          text('s4-back', pt(PX, PY - bodyB - 6.2), '背：手往前伸會變寬', { anchor: 'middle', accent: 'amber', weight: 'bold', delay: 2 }),
          text('s4-front', pt(PX, PY + bodyB + 9), '前：吸氣、坐下會變大', { anchor: 'middle', accent: 'amber', weight: 'bold', delay: 2.6 }),
        ], 0, 0),
      ),
      makeStep(
        5,
        'angle',
        '角度加公式，不是單純比例',
        '袖襱深 = B/12 + 13.7；前肩 22°、後肩 18°',
        `新文化式的算法有兩個特色。第一，常用「比例加一個固定數字」，例如袖襱深 = B/12 + 13.7，以 B = ${B} 是 ${fmt(B / 12 + 13.7)} cm。第二，肩線和胸褶用角度來畫：前肩 22°、後肩 18°、胸褶 B/4 − 2.5 度。圖上標出袖襱深。`,
        '人體各部位不會剛好跟著胸圍等比例變大。比如脖子和肩膀的大小，變化就比胸圍小得多。所以公式裡有一個固定數字，再加一點比例。用角度畫肩線和胸褶，比用長度更容易照著畫，也更準。',
        '這些係數是教科書裡整理好的，不需要自己推導。重點是知道「公式有固定值，也有比例」，之後照著算就對了。',
        sequence([
          path('s5-top', L(pt(-3.6, 0), pt(1.2, 0)), 'construction', { accent: 'amber', dashArray: DASH, duration: 0.6, transient: true }),
          dim('s5-depth', pt(-3, 0), pt(-3, g.bustLineY), `${fmt(B / 12 + 13.7)}`, { orientation: 'vertical', offset: { dx: -2, dy: 0 }, accent: 'amber', delay: 0.5, showTicks: true }),
          text('s5-front-deg', pt(35, -6.6), '前肩 22°', { anchor: 'middle', accent: 'indigo', weight: 'bold', delay: 1.2 }),
          text('s5-back-deg', pt(13.5, -5.6), '後肩 18°', { anchor: 'middle', accent: 'indigo', weight: 'bold', delay: 1.6 }),
          text('s5-f1', pt(54, 4), '比例 + 固定值', { anchor: 'start', accent: 'amber', weight: 'bold', delay: 2 }),
          text('s5-f2', pt(54, 9), 'B/12 + 13.7', { anchor: 'start', accent: 'slate', weight: 'bold', delay: 2.2 }),
          text('s5-f3', pt(54, 16), '用角度畫', { anchor: 'start', accent: 'amber', weight: 'bold', delay: 2.6 }),
          text('s5-f4', pt(54, 21), '胸褶 B/4 − 2.5', { anchor: 'start', accent: 'slate', weight: 'bold', delay: 2.8 }),
        ], 0, 0),
      ),
      makeStep(
        6,
        'bust-dart',
        'BP 與胸褶',
        `胸褶角度 = B/4 − 2.5 = ${fmt(g.bustDartAngle)}°`,
        `胸部是凸出來的，平面的布要靠褶子才能包住。胸褶的尖端在 BP，打開的角度是 B/4 − 2.5，以 B = ${B} 來說是 ${fmt(g.bustDartAngle)}°。胸圍愈大，胸愈高，需要收的量也愈多，所以角度會跟著變大。`,
        '用角度表示褶子的大小，胸圍變化時，褶子的形狀也跟著調整，不用另外查表。胸褶把胸前多出來的布收掉，衣服才不會在胸前拖出斜皺紋。',
        '原型的胸褶開在袖襱，是為了製圖方便。做衣服時，常常要把它轉到脇邊或別的地方，這叫褶子轉移，在第三單元會學。',
        sequence([
          path('s6-dart', L(g.G, g.BP, g.bustDartUpper), 'dart', { accent: 'amber', fill: 'rgba(217, 119, 6, 0.2)', duration: 1.2, transient: true }),
          point('s6-bp', g.BP, 'BP', { labelOffset: { dx: 0.8, dy: -0.8 }, anchor: 'start', accent: 'amber', delay: 0.4 }),
          text('s6-angle', pt(33.5, 13), `${fmt(g.bustDartAngle)}°`, { anchor: 'middle', accent: 'amber', weight: 'bold', delay: 1.2 }),
        ], 0, 0),
      ),
      makeStep(
        7,
        'waist-darts',
        '6 道腰褶',
        `總腰褶量 = 身寬 − (W/2 + 3) = ${fmt(g.waistDartTotal)} cm`,
        `腰比胸細，兩者的差，要用褶子收掉。原型的腰褶共有六道，前片兩道、脇邊一道、後片三道，圖上橘色三角形。總量是 ${fmt(TW)} − (${DEFAULTS.W}/2 + 3) = ${fmt(g.waistDartTotal)} cm，再按比例分給六道。`,
        '把腰褶分成六道，每一道都不大，衣服才會平順地貼著身體曲線。只用一兩道大褶子，會讓腰部出現尖角，不好看也不好穿。',
        '每一道腰褶的位置和比例，在第二單元的原型製圖會一道一道教。現在只要知道：六道腰褶 + 胸褶，把平面的布變成立體的包覆。',
        sequence([
          ...waistDartShapes,
          text('s7-name', pt(TW / 2, WL + 3.4), `腰褶共 6 道，合計 ${fmt(g.waistDartTotal)} cm`, { anchor: 'middle', accent: 'amber', weight: 'bold', delay: 1.8 }),
        ], 0, 0),
      ),
      makeStep(
        8,
        'garment',
        '從原型到衣服',
        '原型 → 加鬆份、改領口、改長度 → 款式紙型',
        '做衣服時，先拿出原型，再依款式修改。圖上的橘色虛線，是把原型改成一件寬鬆襯衫的例子：下襬加長 12 cm、肩線放寬、袖襱挖深。原型本身保留不動，每一個新款式，都是在複製出來的紙上畫。',
        '原型是「合身的基本款」。要有各種款式，不用每次重新量、重新畫，只要在原型上改。一個尺寸準確的原型，可以做出很多件衣服。',
        '圖上的數字是舉例，不是固定值。「加多長、放多寬」是款式的設計，會因為款式不同而不同。往後的課會一個一個教。',
        sequence([
          path('s8-hem', L(pt(0, WL), pt(0, WL + 12), pt(TW, WL + 12), pt(TW, WL)), 'construction', { accent: 'amber', dashArray: DASH, duration: 1.6 }),
          path('s8-side', L(pt(sx, WL), pt(sx, WL + 12)), 'construction', { accent: 'amber', dashArray: DASH, duration: 0.8, delay: 1.4 }),
          path('s8-sh-b', L(g.backSP, pt(g.backSP.x + 1.6, g.backSP.y + 0.8)), 'structure', { accent: 'amber', strokeWidth: 1.4, duration: 0.6, delay: 1.8 }),
          path('s8-sh-f', L(g.frontSP, pt(g.frontSP.x - 1.6, g.frontSP.y + 0.8)), 'structure', { accent: 'amber', strokeWidth: 1.4, duration: 0.6, delay: 2.2 }),
          path('s8-ah', arrow(pt(sx, g.bustLineY - 2), pt(sx, g.bustLineY + 2.4)), 'structure', { accent: 'amber', strokeWidth: 1.2, duration: 0.6, delay: 2.6 }),
          text('s8-hem-name', pt(TW / 2, WL + 15.4), '下襬加長 12 cm', { anchor: 'middle', accent: 'amber', weight: 'bold', delay: 1.6 }),
          text('s8-sh-name', pt(24.8, -3.2), '肩放寬、袖襱挖深', { anchor: 'middle', accent: 'amber', weight: 'bold', delay: 3 }),
        ], 0, 0),
      ),
    ],
  };
}

const lesson: LessonModule = { id: '2-1', build };
export default lesson;
