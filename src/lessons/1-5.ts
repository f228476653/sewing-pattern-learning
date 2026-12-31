import type { LessonModule, PatternDraft, PatternShape } from '../types/pattern';
import {
  DASH,
  DEFAULTS,
  L,
  computeBodiceGeometry,
  continuePath,
  dim,
  path,
  point,
  polygon,
  pt,
  segsToPath,
  sloperUnderlay,
  text,
} from './kit';
import type { Pt } from './kit';
import { makeStep, sequence } from './_unit1';

const ellipse = (cx: number, cy: number, rx: number, ry: number): string =>
  `M ${cx - rx} ${cy} A ${rx} ${ry} 0 1 1 ${cx + rx} ${cy} A ${rx} ${ry} 0 1 1 ${cx - rx} ${cy}`;

/** 箭頭：從 a 指向 b */
function arrow(a: Pt, b: Pt, head = 1.2): string {
  const ang = Math.atan2(b.y - a.y, b.x - a.x);
  const h1 = pt(b.x - head * Math.cos(ang - 0.5), b.y - head * Math.sin(ang - 0.5));
  const h2 = pt(b.x - head * Math.cos(ang + 0.5), b.y - head * Math.sin(ang + 0.5));
  return `${L(a, b)} ${L(h1, b, h2)}`;
}

/**
 * 1-5 專業用詞：用原型說明部位名稱，右側用小圖說明縫份、鬆份、吃勢、布紋
 */
function build(): PatternDraft {
  const g = computeBodiceGeometry({ B: DEFAULTS.B, BL: DEFAULTS.BL, W: DEFAULTS.W });
  const WL = g.params.BL;
  const TW = g.bodyWidth;
  const sx = g.sideX;

  const frontAH = `${segsToPath(g.frontArmholeUpper)} ${continuePath(g.frontArmholeLower)}`;
  const accent = { accent: 'amber' as const, strokeWidth: 1.5, duration: 1.2 };

  // 腰褶（填色）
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
      delay: 1.6 + i * 0.15,
    });
  });

  // 右側小圖的座標
  const PX = 58;

  const tableRows: Array<[string, string, string]> = [
    ['領圍', 'neckline', '衿ぐり'],
    ['袖襱', 'armhole (AH)', '袖ぐり'],
    ['衣身', 'bodice', '身頃'],
    ['縫份', 'seam allowance', '縫い代'],
    ['鬆份', 'ease', 'ゆとり'],
    ['吃勢', 'ease-in', 'いせ'],
    ['褶子', 'dart', 'ダーツ'],
    ['布紋', 'grain', '地の目'],
  ];

  return {
    viewBox: { minX: -8, minY: -10, width: 102, height: 58 },
    unitLabel: '1 格 = 5 cm',
    summaryMetrics: [
      { label: '縫份', formula: '完成線外加', value: '常見約 1 cm' },
      { label: '鬆份', formula: '衣服 − 身體', value: '原型胸圍 +12 cm' },
      { label: '布紋', formula: '直紋、橫紋、斜紋', value: '直紋最不易伸' },
    ],
    base: sloperUnderlay(g, { part: 'both', labels: false, bustLine: false }),
    steps: [
      makeStep(
        1,
        'neck-shoulder',
        '領圍與肩線',
        '領圍 = 頸根的圍線；肩線 = 頸側點到肩點',
        '左邊是原型的後身片，右邊是前身片，兩片在脇邊相連。先認兩個名稱：圍著脖子根部的弧線叫領圍，從頸側點 SNP 連到肩點 SP 的斜線叫肩線。前面和後面各有一條。',
        '領圍決定衣服怎麼包住脖子，肩線決定衣服怎麼掛在肩上。這兩條線是整件上衣的「吊點」，衣服的重量靠它們撐住。',
        '日文和英文書常把領圍寫成「衿ぐり」或 neckline，肩線是 shoulder line。上課時老師講哪個，你都知道指同一條線。',
        sequence([
          path('s1-neck-b', segsToPath(g.backNeckCurve), 'structure', accent),
          path('s1-neck-f', segsToPath(g.frontNeckCurve), 'structure', { ...accent, delay: 1.2 }),
          text('s1-neck-name', pt(46.5, -7), '前領圍', { anchor: 'middle', accent: 'amber', weight: 'bold', delay: 2 }),
          text('s1-neck-name-b', pt(2.5, -4.6), '後領圍', { anchor: 'middle', accent: 'amber', weight: 'bold', delay: 2.2 }),
          path('s1-sh-b', L(g.backSNP, g.backSP), 'structure', { accent: 'indigo', strokeWidth: 1.5, duration: 1, delay: 2.4 }),
          path('s1-sh-f', L(g.frontSNP, g.frontSP), 'structure', { accent: 'indigo', strokeWidth: 1.5, duration: 1, delay: 3.2 }),
          text('s1-sh-name-b', pt(13, -5.4), '後肩線', { anchor: 'middle', accent: 'indigo', weight: 'bold', delay: 4 }),
          text('s1-sh-name-f', pt(34.5, -6), '前肩線', { anchor: 'middle', accent: 'indigo', weight: 'bold', delay: 4.2 }),
        ], 0, 0),
      ),
      makeStep(
        2,
        'ah-ss',
        '袖襱與脇邊',
        '袖襱 AH = 裝袖子的洞；脇邊 SS = 前後片縫合的邊',
        '看兩片中間那個像 V 字的開口，這個洞叫袖襱，縮寫 AH，是用來裝袖子的。圖上的橘色線就是前後片的袖襱線。身體側面的縱線叫脇邊，縮寫 SS，前後片從這裡縫在一起。',
        '袖襱的形狀要順著手臂根部，不然手臂抬起來會卡住。脇邊在身體的正側面，這樣前後片看起來才平均。',
        '「脇」是日文漢字，意思是腋下、身體側面。台灣的老師有人說「側縫」、「脇邊」，意思一樣。',
        sequence([
          path('s2-ah-b', segsToPath(g.backArmhole), 'structure', accent),
          path('s2-ah-f', frontAH, 'structure', { ...accent, delay: 1.2 }),
          text('s2-ah-name', pt(24.8, -3.4), '袖襱 AH', { anchor: 'middle', accent: 'amber', weight: 'bold', delay: 2.4 }),
          path('s2-ss', L(g.sidePoint, pt(sx, WL)), 'structure', { accent: 'indigo', strokeWidth: 1.5, duration: 1.2, delay: 2.6 }),
          text('s2-ss-name', pt(sx + 1.4, 31), '脇邊 SS', { anchor: 'start', accent: 'indigo', weight: 'bold', delay: 3.8 }),
        ], 0, 0),
      ),
      makeStep(
        3,
        'center-waist',
        '中心線、腰圍線、衣身',
        '後中心 CB、前中心 CF、腰圍線 WL',
        '最左邊的縱線是後中心，最右邊的縱線是前中心。下面的橫線是腰圍線 WL，也是這件上衣的下緣。整片上衣的布，叫做衣身：左半邊是後身片，右半邊是前身片。',
        '中心線是左右對稱的軸心。原型畫的是半邊，做衣服時，沿著中心線翻到另一邊，就是完整的左右兩半。',
        '「衣身」日文叫「身頃」，意思是衣服中間包住軀幹的部分，不包含袖子和領子。',
        sequence([
          path('s3-cb', L(g.A, pt(0, WL)), 'structure', { accent: 'indigo', strokeWidth: 1.5, duration: 1.2 }),
          text('s3-cb-name', pt(-0.8, 20), '後中心', { anchor: 'end', accent: 'indigo', weight: 'bold', delay: 1 }),
          path('s3-cf', L(g.FNP, pt(TW, WL)), 'structure', { accent: 'indigo', strokeWidth: 1.5, duration: 1.2, delay: 1.2 }),
          text('s3-cf-name', pt(TW + 1, 20), '前中心', { anchor: 'start', accent: 'indigo', weight: 'bold', delay: 2.2 }),
          path('s3-wl', L(pt(0, WL), pt(TW, WL)), 'structure', { accent: 'amber', strokeWidth: 1.5, duration: 1.4, delay: 2.4 }),
          text('s3-wl-name', pt(TW / 2, WL + 3.2), '腰圍線 WL', { anchor: 'middle', accent: 'amber', weight: 'bold', delay: 3.6 }),
          text('s3-back', pt(11.5, 29), '後身片', { anchor: 'middle', size: 'md', accent: 'slate', weight: 'bold', delay: 3.8 }),
          text('s3-front', pt(36, 29), '前身片', { anchor: 'middle', size: 'md', accent: 'slate', weight: 'bold', delay: 4 }),
        ], 0, 0),
      ),
      makeStep(
        4,
        'seam',
        '縫份',
        '裁剪線 = 完成線往外加縫份',
        '縫份是縫合時要留的布邊。圖上粗線是完成線，也就是縫好之後衣服的邊，虛線是往外多加一圈的裁剪線，這一圈就是縫份。常見是 1 cm 左右。原型是淨版，上面不含縫份，用來裁布時才要加。',
        '兩片布縫起來，針是車在完成線上，如果布剛好剪在完成線，邊緣就會綻開、脫線。多留一圈，才有布可以車、可以燙開。',
        '縫份的寬度要看部位，下襬常留得比較寬，領圍和袖襱要窄一點，修剪起來才不會鼓。每一片都要標註寬度，不能用想的。',
        sequence([
          path('s4-finish', polygon(pt(PX + 4, 2), pt(PX + 28, 2), pt(PX + 28, 28), pt(PX + 4, 28)), 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 1.4, transient: true }),
          path('s4-cut', polygon(pt(PX + 2, 0), pt(PX + 30, 0), pt(PX + 30, 30), pt(PX + 2, 30)), 'construction', { accent: 'amber', dashArray: DASH, duration: 1.4, transient: true }),
          dim('s4-dim', pt(PX + 28, 14), pt(PX + 30, 14), '縫份', { offset: { dx: 3, dy: -3.4 }, accent: 'amber', delay: 0 }),
          text('s4-finish-name', pt(PX + 16, 15), '完成線', { anchor: 'middle', accent: 'indigo', weight: 'bold', delay: 1.4 }),
          text('s4-cut-name', pt(PX + 16, 36), '虛線 = 裁剪線', { anchor: 'middle', accent: 'amber', weight: 'bold', delay: 2.2 }),
        ], 0, 0),
      ),
      makeStep(
        5,
        'ease',
        '鬆份',
        '鬆份 = 衣服尺寸 − 身體尺寸',
        `鬆份是衣服比身體多出來的量。圖上小橢圓是身體的橫切面，大橢圓是衣服。兩者差多少，就是鬆份。新文化式原型的胸圍，鬆份是 12 cm，也就是衣服胸圍 = 胸圍 + 12 cm，這個差距讓人可以呼吸、動作。`,
        '人體不是不動的雕像，會呼吸、抬手、坐下。沒有鬆份的衣服像第二層皮膚貼死，一動就繃住。鬆份給身體活動的空間。',
        '鬆份分成兩種：為了穿著舒適一定要有的，和為了款式好看另外加的。後者叫設計鬆份，之後做款式時再討論。',
        sequence([
          path('s5-body', ellipse(PX + 16, 16, 7, 5.5), 'structure', { accent: 'indigo', strokeWidth: 1.3, duration: 1.2, transient: true }),
          path('s5-garment', ellipse(PX + 16, 16, 11.5, 9.5), 'structure', { accent: 'amber', strokeWidth: 1.3, duration: 1.4, transient: true }),
          text('s5-body-name', pt(PX + 16, 16.8), '身體', { anchor: 'middle', accent: 'indigo', weight: 'bold', delay: 1.2 }),
          text('s5-garment-name', pt(PX + 16, 2.4), '衣服', { anchor: 'middle', accent: 'amber', weight: 'bold', delay: 2.4 }),
          text('s5-ease-name', pt(PX + 16, 33), '差的量 = 鬆份', { anchor: 'middle', accent: 'amber', weight: 'bold', delay: 3 }),
        ], 0, 0),
      ),
      makeStep(
        6,
        'easing',
        '吃勢與縮份',
        '吃勢 = 把較長的邊，車成和較短的邊一樣長',
        '吃勢，日文叫「いせ」，是把比較長的那一邊，用均勻的細針腳縮到和短邊一樣長，再縫合。圖上 20 cm 的長邊要縫到 16 cm 的短邊，兩端剪口對齊，中間的多餘量，平均吃進去。另一個詞縮份，在這裡是指布料縮水時要預留的量。',
        '袖山要比袖襱長一點，這樣袖子的上方才有立體的弧度，包得住肩頭。吃勢吃得平均，表面才不會有皺褶。',
        '「縮份」一詞各家說法不同，有人用來指縮縫的量。看教材的定義，遇到時問清楚是「縮水」還是「縮縫」。',
        sequence([
          path('s6-long', L(pt(PX + 2, 8), pt(PX + 28, 8)), 'structure', { accent: 'indigo', strokeWidth: 1.3, duration: 1.2, transient: true }),
          path('s6-short', L(pt(PX + 2, 24), pt(PX + 22, 24)), 'structure', { accent: 'indigo', strokeWidth: 1.3, duration: 1.2, transient: true }),
          path('s6-notch', `${L(pt(PX + 2, 6), pt(PX + 2, 10))} ${L(pt(PX + 28, 6), pt(PX + 28, 10))} ${L(pt(PX + 2, 22), pt(PX + 2, 26))} ${L(pt(PX + 22, 22), pt(PX + 22, 26))}`, 'structure', { accent: 'amber', strokeWidth: 1, duration: 0.8, transient: true }),
          text('s6-long-name', pt(PX + 15, 4.6), '較長邊 20 cm', { anchor: 'middle', accent: 'indigo', weight: 'bold', delay: 1.6 }),
          text('s6-short-name', pt(PX + 12, 29.6), '較短邊 16 cm', { anchor: 'middle', accent: 'indigo', weight: 'bold', delay: 2 }),
          path('s6-arrow', arrow(pt(PX + 15, 10), pt(PX + 12, 21.6)), 'structure', { accent: 'amber', strokeWidth: 1.1, duration: 1, delay: 2.4, transient: true }),
          text('s6-name', pt(PX + 20, 17), '吃進 4 cm', { anchor: 'start', accent: 'amber', weight: 'bold', delay: 3.2 }),
        ], 0, 0),
      ),
      makeStep(
        7,
        'dart',
        '褶子（省道）',
        '褶子 = 把多餘的布折起來縫掉的尖形',
        '褶子在日文叫「ダーツ」，在教科書上也叫省道。它是一個尖尖的形狀，把多出來的布折起來縫掉，讓平面的布變成立體。原型上有胸褶、肩褶，腰上有六道腰褶，圖上用橘色標出。',
        '人體有凹有凸，胸部凸、腰部凹，布是平的。多出來的布不處理，就會堆成皺紋。褶子就是把多餘的量收成一條線，讓衣服貼著身體走。',
        '褶子的尖端要對準身體凸出的點，例如胸褶的尖端對準 BP。褶線一定要車到尖端，不要在中途停。',
        sequence([
          path('s7-bust', L(g.G, g.BP, g.bustDartUpper), 'dart', { accent: 'amber', fill: 'rgba(217, 119, 6, 0.2)', duration: 1, transient: true }),
          point('s7-bp', g.BP, 'BP', { labelOffset: { dx: 0.8, dy: -0.8 }, anchor: 'start', accent: 'amber', delay: 0.4 }),
          text('s7-bust-name', pt(35.5, 15.5), '胸褶', { anchor: 'middle', accent: 'amber', weight: 'bold', delay: 1 }),
          path('s7-shoulder', L(g.shoulderDartLeg1, g.E, g.shoulderDartLeg2), 'dart', { accent: 'amber', fill: 'rgba(217, 119, 6, 0.2)', duration: 1, delay: 1.2, transient: true }),
          text('s7-shoulder-name', pt(14, -5.6), '肩褶', { anchor: 'middle', accent: 'amber', weight: 'bold', delay: 1.8 }),
          ...waistDartShapes.map((s) => ({ ...s, transient: true }) as PatternShape),
          text('s7-waist-name', pt(TW / 2, WL + 3.2), '腰褶（共 6 道）', { anchor: 'middle', accent: 'amber', weight: 'bold', delay: 3 }),
        ], 0, 0),
      ),
      makeStep(
        8,
        'grain',
        '布紋方向',
        '直紋（經）、橫紋（緯）、斜紋 45°',
        '布是用直的線和橫的線織成的。和布邊平行的方向叫直紋，也叫經向，最不容易伸縮。垂直的方向叫橫紋，也叫緯向，稍微有一點彈性。45° 斜角的方向叫斜紋，彈性最大，英文叫 bias。圖上的箭頭標出三個方向。',
        '衣服要掛得直、不扭曲，大部分的版型都放在直紋上。要貼身、垂墜柔軟的地方，才會刻意用斜紋，因為斜紋會自己貼合身體。',
        '紙型上一定要畫布紋線，上面寫箭頭。沒有畫布紋線的紙型，剪的時候就可能放歪，做出來的衣服會扭。',
        sequence([
          path('s8-cloth', polygon(pt(PX + 2, 0), pt(PX + 30, 0), pt(PX + 30, 36), pt(PX + 2, 36)), 'structure', { accent: 'indigo', strokeWidth: 1.2, duration: 1.2, transient: true }),
          path('s8-selvage-l', L(pt(PX + 4, 0), pt(PX + 4, 36)), 'construction', { accent: 'indigo', dashArray: DASH, duration: 0.8, transient: true }),
          path('s8-selvage-r', L(pt(PX + 28, 0), pt(PX + 28, 36)), 'construction', { accent: 'indigo', dashArray: DASH, duration: 0.8, delay: 0.3, transient: true }),
          path('s8-warp', arrow(pt(PX + 10, 30), pt(PX + 10, 6)), 'structure', { accent: 'indigo', strokeWidth: 1.3, duration: 1, delay: 1.2, transient: true }),
          text('s8-warp-name', pt(PX + 11.5, 18), '直紋', { anchor: 'start', accent: 'indigo', weight: 'bold', delay: 2 }),
          path('s8-weft', arrow(pt(PX + 6, 33), pt(PX + 26, 33)), 'structure', { accent: 'indigo', strokeWidth: 1.3, duration: 1, delay: 2.4, transient: true }),
          text('s8-weft-name', pt(PX + 16, 31.4), '橫紋', { anchor: 'middle', accent: 'indigo', weight: 'bold', delay: 3.2 }),
          path('s8-bias', arrow(pt(PX + 14, 26), pt(PX + 26, 14)), 'structure', { accent: 'amber', strokeWidth: 1.3, duration: 1, delay: 3.6, transient: true }),
          text('s8-bias-name', pt(PX + 26, 11), '斜紋', { anchor: 'end', accent: 'amber', weight: 'bold', delay: 4.4 }),
          text('s8-selvage-name', pt(PX + 16, -1.6), '布邊（兩邊的虛線）', { anchor: 'middle', accent: 'indigo', weight: 'bold', delay: 0.9 }),
        ], 0, 0),
      ),
      makeStep(
        9,
        'table',
        '中文、英文、日文對照',
        '常見詞：中文 ／ 英文 ／ 日文',
        '把剛才學的詞整理成一張小表：中文、英文、日文漢詞並排。之後看到不同的書，用不同的詞，你都知道是同一件事。',
        '台灣、日本、英語系國家的打版書，用的名字不太一樣，但指的是同樣的東西。學一次三種說法，查資料就不會卡住。',
        '日文漢字有些和中文不同，例如「脇」「衿」。看到不認識的字，先查它對應的中文，再用中文去記。',
        sequence(
          tableRows.flatMap(([zh, en, ja], i) => [
            text(`s9-zh${i}`, pt(PX - 3, 2 + i * 5), zh, { anchor: 'start', accent: 'indigo', weight: 'bold' }),
            text(`s9-en${i}`, pt(PX + 4.5, 2 + i * 5), en, { anchor: 'start', accent: 'slate', weight: 'bold' }),
            text(`s9-ja${i}`, pt(PX + 21, 2 + i * 5), ja, { anchor: 'start', accent: 'amber', weight: 'bold' }),
          ]),
          0,
          0.2,
        ),
      ),
    ],
  };
}

const lesson: LessonModule = { id: '1-5', build };
export default lesson;
