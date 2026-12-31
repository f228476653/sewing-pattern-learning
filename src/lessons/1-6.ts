import type { LessonModule, PatternDraft, PatternShape } from '../types/pattern';
import { DASH, L, path, polygon, pt, rightAngle, smooth, text } from './kit';
import type { Pt } from './kit';
import { makeStep, sequence } from './_unit1';

/** 箭頭：從 a 指向 b */
function arrow(a: Pt, b: Pt, head = 1.2): string {
  const ang = Math.atan2(b.y - a.y, b.x - a.x);
  const h1 = pt(b.x - head * Math.cos(ang - 0.5), b.y - head * Math.sin(ang - 0.5));
  const h2 = pt(b.x - head * Math.cos(ang + 0.5), b.y - head * Math.sin(ang + 0.5));
  return `${L(a, b)} ${L(h1, b, h2)}`;
}

const CELL_W = 29;
const CELL_H = 19;
/** 第 n 格（0 起算）的左上角：3 欄 × 4 列 */
const cellOrigin = (n: number): Pt => pt((n % 3) * 31 + 1, Math.floor(n / 3) * 21 + 1);

/**
 * 1-6 製圖符號：一格一個符號，畫出來再標名稱，慢慢湊成一張符號表。
 */
function build(): PatternDraft {
  const cellBoxes: PatternShape[] = Array.from({ length: 11 }, (_, n) => {
    const o = cellOrigin(n);
    return path(`base-cell-${n}`, polygon(pt(o.x, o.y), pt(o.x + CELL_W, o.y), pt(o.x + CELL_W, o.y + CELL_H), pt(o.x, o.y + CELL_H)), 'construction', {
      dashArray: '0.3 0.3',
    });
  });

  const label = (id: string, n: number, content: string, delay: number): PatternShape => {
    const o = cellOrigin(n);
    return text(id, pt(o.x + CELL_W / 2, o.y + CELL_H - 1.6), content, {
      anchor: 'middle',
      accent: 'slate',
      weight: 'bold',
      persist: true,
      delay,
    });
  };

  const o = (n: number) => cellOrigin(n);

  // 各符號的路徑
  const c0 = o(0);
  const c1 = o(1);
  const c2 = o(2);
  const c3 = o(3);
  const c4 = o(4);
  const c5 = o(5);
  const c6 = o(6);
  const c7 = o(7);
  const c8 = o(8);
  const c9 = o(9);
  const c10 = o(10);

  const divTicks = [0, 1, 2, 3].map((i) => {
    const x = c4.x + 3 + (i * 23) / 3;
    return `${L(pt(x, c4.y + 6.4), pt(x, c4.y + 9.6))}`;
  }).join(' ');
  const eqMarks = [0, 1, 2].map((i) => {
    const x = c4.x + 3 + (23 / 3) * (i + 0.5);
    return L(pt(x - 0.5, c4.y + 12.6), pt(x + 0.5, c4.y + 11));
  }).join(' ');

  const waveAmp = 1.6;
  const wave = smooth(
    Array.from({ length: 9 }, (_, i) => pt(c10.x + 3 + (i * 23) / 8, c10.y + 8 + (i % 2 === 0 ? -waveAmp : waveAmp))),
  );

  const dartTri = polygon(pt(c8.x + 9, c8.y + 13), pt(c8.x + 14, c8.y + 2.5), pt(c8.x + 19, c8.y + 13));

  return {
    viewBox: { minX: -2, minY: -2, width: 96, height: 87 },
    unitLabel: '符號示意圖（不是實際比例）',
    summaryMetrics: [
      { label: '線型', formula: '完成線、輔助線、剪開線', value: '粗、細、斷線' },
      { label: '記號', formula: '直角、等長、等分、合印', value: '對位與檢查' },
      { label: '布料', formula: '布紋線、摺雙、褶子、吃勢、抽褶', value: '裁剪與縫製' },
    ],
    base: cellBoxes,
    steps: [
      makeStep(
        1,
        'finish',
        '完成線',
        '粗實線 = 最後確定的邊',
        '第一個符號是完成線。畫成又粗又黑的實線，代表這片紙型最後確定的外形，縫好之後衣服就是這個邊。每一課的最後一步，我們都會把完成線描粗。',
        '製圖時畫了很多線，只有一部分是最後要的。完成線畫得最粗，一眼就看得出這片紙型的形狀。',
        '完成線是淨尺寸的邊，不含縫份。要裁布時，才在它外面另外加縫份。',
        sequence([
          path('s1-line', L(pt(c0.x + 3, c0.y + 8), pt(c0.x + 26, c0.y + 8)), 'structure', { accent: 'amber', strokeWidth: 1.6, duration: 1.2 }),
          label('s1-name', 0, '完成線（粗實線）', 1.2),
        ], 0, 0),
      ),
      makeStep(
        2,
        'guide',
        '輔助線',
        '細線（本站用虛線）= 找位置用的線',
        '第二個符號是輔助線，畫成細細的線。它用來找點的位置，例如先畫一條水平線，再量長度找到一個點。教科書用細實線，本站的動畫用虛線來表示，這樣更容易分辨。',
        '輔助線是「打草稿」的線。它幫你定位，但不是紙型的一部分。畫得細，之後才不會和完成線混在一起。',
        '輔助線不要用力畫，也不要擦掉。留著它，之後檢查時可以回頭看，哪個點是怎麼來的。',
        sequence([
          path('s2-line', L(pt(c1.x + 3, c1.y + 8), pt(c1.x + 26, c1.y + 8)), 'construction', { accent: 'amber', dashArray: DASH, duration: 1.2 }),
          label('s2-name', 1, '輔助線（細虛線）', 1.2),
        ], 0, 0),
      ),
      makeStep(
        3,
        'cut',
        '剪開線',
        '粗虛線 = 要剪開的線',
        '第三個符號是剪開線，圖上畫成粗的長虛線。看到它，就是要把紙型沿著這條線剪開，再移動、打開或接起來。款式變化的課會常常用到。',
        '改款時，有時候要把原型剪開，展開一個量，或旋轉一個角度。剪開線告訴你剪哪裡，不要自己亂剪。',
        '剪開線的畫法各家書不同。有些書用點線、有些用一長一短的線，看圖上的說明最準。剪之前先在要剪的地方做記號，免得剪錯。',
        sequence([
          path('s3-line', L(pt(c2.x + 3, c2.y + 8), pt(c2.x + 26, c2.y + 8)), 'construction', { accent: 'amber', strokeWidth: 1.3, dashArray: '1.6 0.8', duration: 1.2 }),
          label('s3-name', 2, '剪開線（長虛線）', 1.2),
        ], 0, 0),
      ),
      makeStep(
        4,
        'right',
        '直角記號',
        '小方框 = 這兩條線互相垂直',
        '兩條線相交，在轉角畫一個小方框，就是直角記號，表示這是 90°。圖上的小方框，是在告訴你：畫這個角時，要用方格尺對準，畫準。',
        '原型上很多線都是互相垂直的，例如後中心線和腰圍線。直角記號提醒你這裡不能歪，歪了整張圖都跟著歪。',
        '有的書不畫橫線和直線相交處的直角記號，因為一看就知道。畫在歪斜的線上，才一定要標。',
        sequence([
          path('s4-v', L(pt(c3.x + 6, c3.y + 12), pt(c3.x + 6, c3.y + 3)), 'structure', { accent: 'indigo', strokeWidth: 1.2, duration: 0.8 }),
          path('s4-h', L(pt(c3.x + 6, c3.y + 12), pt(c3.x + 22, c3.y + 12)), 'structure', { accent: 'indigo', strokeWidth: 1.2, duration: 0.8 }),
          path('s4-sym', rightAngle(c3.x + 6, c3.y + 12, 1, -1, 2.6), 'dimension', { accent: 'amber', isSymbol: true, strokeWidth: 1.2, duration: 0.6 }),
          label('s4-name', 3, '直角記號', 1.6),
        ], 0, 0.8),
      ),
      makeStep(
        5,
        'equal',
        '等長與等分',
        '相同的小記號 = 一樣長；分成相等的幾段 = 等分',
        '一條線被平均分成幾段，叫等分，在每一段上標一樣的小斜線，就表示這幾段一樣長。圖上的線被分成三等分，每一段都有一條小斜線。兩條不同的線，如果標上相同的記號，也表示它們長度一樣。',
        '製圖時常常要「取一半」或「分三等分」。把記號畫出來，就不用重量，看圖就知道這幾段是一樣長的，也可以用來檢查有沒有畫錯。',
        '記號要「相同才算相同」。一條線畫一條斜線，另一條線畫兩條斜線，是表示這兩條線不一樣長，不要混在一起。',
        sequence([
          path('s5-line', L(pt(c4.x + 3, c4.y + 8), pt(c4.x + 26, c4.y + 8)), 'structure', { accent: 'indigo', strokeWidth: 1.2, duration: 1 }),
          path('s5-div', divTicks, 'structure', { accent: 'amber', strokeWidth: 1, duration: 0.8 }),
          path('s5-eq', eqMarks, 'structure', { accent: 'amber', strokeWidth: 1.1, duration: 0.8 }),
          label('s5-name', 4, '等長、等分記號', 2),
        ], 0, 0.9),
      ),
      makeStep(
        6,
        'grain',
        '布紋線',
        '兩端有箭頭的長線 = 這個方向對準布的直紋',
        '布紋線是一條長長的直線，兩端有箭頭，畫在紙型的中間。它的意思是：裁布時，這條線要和布邊平行，也就是對準布的直紋。上一課講過，直紋是最不容易伸縮的方向。',
        '布紋放歪，穿起來衣服會扭，下襬會斜。每一片紙型都要畫布紋線，才不會裁錯方向。',
        '有些教材的布紋線只有一端有箭頭，意思一樣。看到箭頭，就知道這是要對準直紋，不是別的意思。',
        sequence([
          path('s6-line', `${arrow(pt(c5.x + 14.5, c5.y + 8), pt(c5.x + 14.5, c5.y + 2))} ${arrow(pt(c5.x + 14.5, c5.y + 8), pt(c5.x + 14.5, c5.y + 14))}`, 'structure', { accent: 'indigo', strokeWidth: 1.2, duration: 1.2 }),
          label('s6-name', 5, '布紋線', 1.2),
        ], 0, 0),
      ),
      makeStep(
        7,
        'fold',
        '摺雙（對折邊）',
        '帶箭頭的 コ 字線 = 這邊放在布的折邊上',
        '摺雙，日文叫「わ」，是一條畫在紙型邊旁的線，兩端像是彎進來的箭頭。意思是：這一邊要貼著布的折邊，剪下來攤開，就是左右對稱的一整片。前中心和後中心常常是摺雙。',
        '衣服是左右對稱的，只畫半邊，布對折剪一次，就得到完整的兩半。這樣省紙、也不會左右不一樣。',
        '摺雙的邊不能剪開，也不能加縫份。要特別注意的是：布對折時，折線要和直紋平行。',
        sequence([
          path('s7-edge', L(pt(c6.x + 6, c6.y + 2), pt(c6.x + 6, c6.y + 14)), 'structure', { accent: 'indigo', strokeWidth: 1.6, duration: 1 }),
          path(
            's7-sym',
            `${L(pt(c6.x + 7.2, c6.y + 3), pt(c6.x + 12, c6.y + 3), pt(c6.x + 12, c6.y + 13), pt(c6.x + 7.2, c6.y + 13))} ${L(pt(c6.x + 8.4, c6.y + 2.2), pt(c6.x + 7.2, c6.y + 3), pt(c6.x + 8.4, c6.y + 3.8))} ${L(pt(c6.x + 8.4, c6.y + 12.2), pt(c6.x + 7.2, c6.y + 13), pt(c6.x + 8.4, c6.y + 13.8))}`,
            'structure',
            { accent: 'amber', strokeWidth: 1.2, duration: 1.2 },
          ),
          label('s7-name', 6, '摺雙（對折邊）', 1.4),
        ], 0, 1),
      ),
      makeStep(
        8,
        'notch',
        '合印（剪口）',
        '邊上的小短線 = 縫的時候要對在一起的位置',
        '合印也叫剪口。在紙型的邊上畫一小段垂直短線，裁布時在這裡剪一個小缺口。兩片要縫在一起時，把缺口對在一起，位置就不會偏。圖上的邊有一個單剪口和一個雙剪口。',
        '長邊縫在一起，很容易一邊多一邊少。有剪口當對位的記號，每一段都能對準，吃勢也能分得均勻。',
        '常見的習慣是前片剪一個口，後片剪兩個口，這樣前後片不會搞混。剪口只要剪 0.3 到 0.5 cm 深，不能剪到完成線。',
        sequence([
          path('s8-edge', L(pt(c7.x + 3, c7.y + 10), pt(c7.x + 26, c7.y + 10)), 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 1 }),
          path('s8-n1', L(pt(c7.x + 9, c7.y + 10), pt(c7.x + 9, c7.y + 6.6)), 'structure', { accent: 'amber', strokeWidth: 1.4, duration: 0.5 }),
          path('s8-n2', `${L(pt(c7.x + 18, c7.y + 10), pt(c7.x + 18, c7.y + 6.6))} ${L(pt(c7.x + 20, c7.y + 10), pt(c7.x + 20, c7.y + 6.6))}`, 'structure', { accent: 'amber', strokeWidth: 1.4, duration: 0.5 }),
          label('s8-name', 7, '合印（剪口）', 1.8),
        ], 0, 1),
      ),
      makeStep(
        9,
        'dart',
        '褶子與倒向',
        '尖形 = 褶子；尖端 = 褶尖；斜線或箭頭 = 倒向',
        '褶子畫成一個尖尖的三角形，下面開口，尖端那一頭叫褶尖。製圖時，要把兩條褶線折在一起縫好。旁邊的小箭頭告訴你縫好之後，褶子要倒向哪一邊。',
        '褶子是把平面的布收成立體的方法。褶尖指向身體凸出的地方，下面開口大的那頭放在邊上。',
        '橫向的褶子一般倒向下，縱向的褶子倒向中心。這個規則在後面轉移褶子時還會用到。',
        sequence([
          path('s9-dart', dartTri, 'dart', { accent: 'amber', fill: 'rgba(217, 119, 6, 0.2)', duration: 1.2 }),
          path('s9-dir', arrow(pt(c8.x + 20.6, c8.y + 9), pt(c8.x + 25.6, c8.y + 9)), 'structure', { accent: 'indigo', strokeWidth: 1.1, duration: 0.8 }),
          text('s9-tip', pt(c8.x + 14, c8.y + 1.2), '褶尖', { anchor: 'middle', accent: 'amber', weight: 'bold', delay: 1.4 }),
          label('s9-name', 8, '褶子與倒向', 1.6),
        ], 0, 1),
      ),
      makeStep(
        10,
        'ease-gather',
        '吃勢與抽褶',
        '向內的箭頭 = 吃勢；波浪線 = 抽褶',
        '最後兩個符號都和「把布縮短」有關。吃勢畫成一條線，兩邊有向內的箭頭，表示這一段要均勻縮進去，縫好後表面是平的。抽褶畫成波浪線，表示這一段要抽出細細的皺褶。',
        '吃勢和抽褶都是把比較長的邊縫到比較短的邊上。吃勢只縮一點點，平整看不出來，常用在袖山。抽褶縮很多，會有明顯的褶襇，用在裙子腰身、袖口。',
        '這兩個符號不同書的畫法不一樣，這裡用的是最常見的畫法。你拿到別本書，先找它的符號表。',
        sequence([
          path('s10-line', L(pt(c9.x + 3, c9.y + 8), pt(c9.x + 26, c9.y + 8)), 'structure', { accent: 'indigo', strokeWidth: 1.2, duration: 0.8 }),
          path(
            's10-arrows',
            [8, 14.5, 21]
              .map((dx) => `${arrow(pt(c9.x + dx, c9.y + 3), pt(c9.x + dx, c9.y + 7))} ${arrow(pt(c9.x + dx, c9.y + 13), pt(c9.x + dx, c9.y + 9))}`)
              .join(' '),
            'structure',
            { accent: 'amber', strokeWidth: 1, duration: 1.2 },
          ),
          label('s10-name', 9, '吃勢（向內箭頭）', 2),
          path('s10-wave', wave, 'structure', { accent: 'amber', strokeWidth: 1.2, duration: 1.4, delay: 2.4 }),
          label('s10-name2', 10, '抽褶（波浪線）', 3.6),
        ], 0, 0),
      ),
    ],
  };
}

const lesson: LessonModule = { id: '1-6', build };
export default lesson;
