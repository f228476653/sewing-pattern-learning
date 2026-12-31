import type { LessonModule, PatternDraft, PatternShape } from '../types/pattern';
import {
  DASH,
  DEFAULTS,
  L,
  computeBodiceGeometry,
  continuePath,
  smoothSegs,
  path,
  polygon,
  pt,
  rightAngle,
  smooth,
  text,
} from './kit';
import { makeStep, sequence } from './_unit1';

/** 圓（用兩段圓弧） */
const circle = (cx: number, cy: number, r: number): string =>
  `M ${cx - r} ${cy} A ${r} ${r} 0 1 1 ${cx + r} ${cy} A ${r} ${r} 0 1 1 ${cx - r} ${cy}`;

/**
 * 1-1 打版製圖工具：用簡單的線條圖認識每一樣工具
 * 畫布是一張打版紙，每一步把一樣工具放上去示範。
 */
function build(): PatternDraft {
  const g = computeBodiceGeometry({ B: DEFAULTS.B, BL: DEFAULTS.BL, W: DEFAULTS.W });
  const paperW = 64;
  const paperH = 52;

  /* 步驟 1：打版紙 */
  const gridV = Array.from({ length: 5 }, (_, i) => `M ${10 * (i + 1)} 0 L ${10 * (i + 1)} ${paperH}`).join(' ');
  const gridH = Array.from({ length: 4 }, (_, i) => `M 0 ${10 * (i + 1)} L ${paperW} ${10 * (i + 1)}`).join(' ');
  const slopW = g.bodyWidth;
  const slopH = g.params.BL - g.frontTopY;

  /* 步驟 2：方格尺 */
  const rulerTicks = Array.from({ length: 51 }, (_, i) => {
    const len = i % 10 === 0 ? 2.4 : i % 5 === 0 ? 1.7 : 1;
    return `M ${6 + i} 22 L ${6 + i} ${22 + len}`;
  }).join(' ');

  /* 步驟 4：曲線尺（示意：一條圓順的弧邊，尺身在弧的外側） */
  const curveEdge = [pt(12, 44), pt(15, 31), pt(23, 20), pt(36, 14), pt(52, 12)];
  const curveBody = [pt(52, 22), pt(40, 24), pt(31, 29), pt(26, 36), pt(24, 46)];
  const curveRulerD = `${smooth(curveEdge)} L 52 22 ${continuePath(smoothSegs(curveBody))} L 12 44 Z`;

  /* 步驟 5：量角器 */
  const O = pt(22, 18);
  const R = 14;
  const onCircle = (deg: number, r: number) =>
    pt(O.x + r * Math.cos((deg * Math.PI) / 180), O.y + r * Math.sin((deg * Math.PI) / 180));
  const protractorTicks = Array.from({ length: 19 }, (_, i) => {
    const a = onCircle(i * 10, i % 3 === 0 ? R - 2 : R - 1.2);
    const b = onCircle(i * 10, R);
    return `M ${a.x.toFixed(2)} ${a.y.toFixed(2)} L ${b.x.toFixed(2)} ${b.y.toFixed(2)}`;
  }).join(' ');

  /* 步驟 6：滾輪 */
  const wheelC = pt(30, 37);
  const teeth = Array.from({ length: 16 }, (_, i) => {
    const ang = (i * 22.5 * Math.PI) / 180;
    return `M ${(wheelC.x + 3.2 * Math.cos(ang)).toFixed(2)} ${(wheelC.y + 3.2 * Math.sin(ang)).toFixed(2)} L ${(wheelC.x + 4.4 * Math.cos(ang)).toFixed(2)} ${(wheelC.y + 4.4 * Math.sin(ang)).toFixed(2)}`;
  }).join(' ');

  /* 步驟 7：軟尺、鉛筆、剪刀 */
  const tapeTop = [pt(6, 14), pt(14, 11), pt(22, 14), pt(30, 17), pt(38, 14), pt(46, 11), pt(54, 14)];
  const tapeBottom = tapeTop.map((p) => pt(p.x, p.y + 3));
  const tapeTicks = tapeTop.map((p) => `M ${p.x} ${p.y} L ${p.x} ${p.y + 1.6}`).join(' ');

  const base: PatternShape[] = [path('base-paper', polygon(pt(0, 0), pt(paperW, 0), pt(paperW, paperH), pt(0, paperH)), 'structure')];

  return {
    viewBox: { minX: -4, minY: -4, width: 96, height: 62 },
    unitLabel: '1 格 = 5 cm（示意圖）',
    summaryMetrics: [
      { label: '直角與直線', formula: '方格尺', value: '畫直線、量長度' },
      { label: '曲線', formula: '曲線尺', value: '袖襱、領圍、臀線' },
      { label: '角度', formula: '量角器', value: '肩斜 18°／22°' },
      { label: '複製', formula: '滾輪', value: '壓點轉印紙型' },
    ],
    base,
    steps: [
      makeStep(
        1,
        'paper',
        '打版紙',
        '紙要比原型大一圈',
        `打版用的紙有方格紙、白報紙、牛皮紙。紙上要有格子，才好畫直角和平行線。一片成人原型大約寬 ${Math.round(slopW)} cm、高 ${Math.round(slopH)} cm，所以要準備比這更大的紙，例如 60 cm 見方左右。`,
        '紙太小，畫到一半會超出邊界，只好重新接紙。紙太薄、太軟，用滾輪壓的時候也容易破。打版紙是要反覆描、反覆剪的，要選比較挺的。',
        '新手可以先用有格線的方格紙，格線可以幫你檢查有沒有畫歪。正式的紙型最後會描到比較厚的紙上存起來。',
        sequence([
          path('s1-grid-v', gridV, 'construction', { duration: 1, dashArray: DASH, transient: true }),
          path('s1-grid-h', gridH, 'construction', { duration: 1, dashArray: DASH, transient: true }),
          path('s1-size', polygon(pt(7, 4), pt(7 + slopW, 4), pt(7 + slopW, 4 + slopH), pt(7, 4 + slopH)), 'structure', { accent: 'amber', dashArray: DASH, duration: 1.2, transient: true }),
          text('s1-size-name', pt(11, 49), '一片原型的大小', { accent: 'amber', weight: 'bold', delay: 0 }),
        ], 0, 0.8),
      ),
      makeStep(
        2,
        'ruler',
        '方格尺（直尺）',
        '貼著尺邊畫線，用格線量長度',
        '方格尺是透明的尺，上面有刻度，也有細細的格子。它是打版最常用的尺，常見長度是 50 cm 或 60 cm。把尺的邊貼好，鉛筆沿著尺邊畫，就是一條直線。圖上是 0 到 50 cm 的刻度。',
        '用透明的尺，才看得到下面的線和點，不會畫歪。刻度可以直接量長度，格線可以幫你保持平行。',
        '畫線時，筆要貼著尺的邊，筆尖不要傾斜。眼睛要從正上方看刻度，從旁邊看會讀錯。',
        sequence([
          path('s2-ruler', polygon(pt(6, 22), pt(56, 22), pt(56, 28), pt(6, 28)), 'structure', { accent: 'indigo', duration: 1, transient: true }),
          path('s2-ticks', rulerTicks, 'structure', { accent: 'indigo', strokeWidth: 0.5, duration: 1.6, transient: true }),
          ...[0, 10, 20, 30, 40, 50].map((n, i) =>
            text(`s2-n${n}`, pt(6 + n + (n === 0 ? 1.2 : n === 50 ? -1.2 : 0), 27.4), String(n), { anchor: 'middle', accent: 'indigo', delay: 1.6 + i * 0.1 }),
          ),
          path('s2-line', L(pt(6, 20.6), pt(56, 20.6)), 'structure', { accent: 'amber', strokeWidth: 1.2, duration: 1.2, delay: 2.4, transient: true }),
          text('s2-name', pt(6, 18), '貼著尺邊畫線', { accent: 'amber', weight: 'bold', delay: 3 }),
        ], 0, 0),
      ),
      makeStep(
        3,
        'square',
        '直角定位法',
        '方格尺的角對準紙角，畫出兩條垂直線',
        '原型從一個直角開始。把方格尺的直角放在紙上，內側的兩個邊，剛好是互相垂直的。沿著內側，向上畫出後中心線 CB，向右畫出腰圍線 WL。再用直角記號標出這個 90°。',
        '人體的中心線和腰圍線本來就是垂直的，所以製圖一開始就要畫準。直角一歪，之後每一個點都跟著歪。',
        '畫完先用方格尺的另一個角再靠一次，兩條線都貼得緊，才是真正的直角。直角記號小小的一個方框，之後的課都會用。',
        sequence([
          path('s3-square', 'M 2 46 L 54 46 L 54 40 L 8 40 L 8 6 L 2 6 Z', 'structure', {
            accent: 'indigo',
            duration: 1.2,
            transient: true,
            fill: 'rgba(79, 70, 229, 0.1)',
            motion: { kind: 'translate', fromDx: -12, fromDy: 8 },
          }),
          path('s3-cb', L(pt(8, 40), pt(8, 6)), 'structure', { accent: 'indigo', strokeWidth: 1.2, duration: 1.2, transient: true }),
          path('s3-wl', L(pt(8, 40), pt(54, 40)), 'structure', { accent: 'indigo', strokeWidth: 1.2, duration: 1.2, transient: true }),
          path('s3-right', rightAngle(8, 40, 1, -1, 3), 'dimension', { accent: 'amber', isSymbol: true, duration: 0.6, transient: true }),
          text('s3-cb-name', pt(10.5, 12), 'CB 後中心線', { accent: 'indigo', weight: 'bold' }),
          text('s3-wl-name', pt(30, 38.4), 'WL 腰圍線', { accent: 'indigo', weight: 'bold' }),
          text('s3-90', pt(12.5, 36), '90°', { accent: 'amber', weight: 'bold' }),
        ], 0, 0.9),
      ),
      makeStep(
        4,
        'curve',
        '曲線尺（雲尺）',
        '尺的邊貼合曲線，一次描出',
        '袖襱、領圍、臀圍這些弧線，可以用曲線尺來畫。曲線尺的邊有各種弧度，叫雲尺。先在圖上點好幾個點，再轉動尺，找一段弧度剛好通過這些點的邊，沿著邊描出來。圖上畫的是前袖襱。',
        '直尺畫不出弧線，徒手畫容易抖。曲線尺的邊是固定的圓順弧度，畫出來的線順，左右兩片也畫得一樣。',
        '曲線尺不是一次畫完全部，要分段畫。換下一段時，尺的邊要和前一段的線接得順，不能有折角。不用曲線尺，徒手畫也可以，只要點對、線順。',
        sequence([
          path('s4-ruler', curveRulerD, 'structure', { accent: 'indigo', duration: 1.6, transient: true, fill: 'rgba(79, 70, 229, 0.1)' }),
          path('s4-curve', smooth(curveEdge), 'structure', { accent: 'amber', strokeWidth: 1.4, duration: 1.8, transient: true }),
          text('s4-name', pt(44, 36), '袖襱尺', { accent: 'indigo', weight: 'bold' }),
          text('s4-name2', pt(44, 40.5), '領圍尺', { accent: 'indigo', weight: 'bold' }),
          text('s4-name3', pt(44, 45), '臀曲線尺', { accent: 'indigo', weight: 'bold' }),
        ], 0, 1.2),
      ),
      makeStep(
        5,
        'protractor',
        '量角器',
        '前肩 22°、後肩 18°；胸褶角度 (B/4 − 2.5)°',
        '量角器是半圓形的尺，用來量角度。新文化式原型有幾個地方是用角度來畫的：前肩線向下傾斜 22°，後肩線向下傾斜 18°。圖上用量角器，從水平線往下量出這兩條線。胸褶的角度也用它量。',
        '肩膀不是水平的，是斜下去的。用角度來畫，可以直接表現出肩膀的傾斜度，不用另外算複雜的數字。',
        '量角器的中心點要對準角的頂點，0° 的線要對準水平線。很多人會把 0° 對錯邊，讀成 158° 而不是 22°，記得先想一想「這個角應該大還是小」。',
        sequence([
          path('s5-base', L(pt(4, 18), pt(60, 18)), 'construction', { dashArray: DASH, duration: 0.8, transient: true }),
          path('s5-body', `M ${O.x - R} ${O.y} A ${R} ${R} 0 0 0 ${O.x + R} ${O.y} Z`, 'structure', { accent: 'indigo', duration: 1.2, transient: true, fill: 'rgba(79, 70, 229, 0.08)' }),
          path('s5-ticks', protractorTicks, 'structure', { accent: 'indigo', strokeWidth: 0.5, duration: 1.2, transient: true }),
          path('s5-front', L(O, onCircle(22, 26)), 'structure', { accent: 'indigo', strokeWidth: 1.3, duration: 1, transient: true }),
          text('s5-front-name', pt(46, 32), '前肩 22°', { accent: 'indigo', weight: 'bold' }),
          path('s5-back', L(O, onCircle(18, 26)), 'structure', { accent: 'amber', strokeWidth: 1.3, duration: 1, delay: 3, transient: true }),
          text('s5-back-name', pt(46, 22.5), '後肩 18°', { accent: 'amber', weight: 'bold' }),
          text('s5-dart', pt(4, 48), '胸褶角度 = (B/4 − 2.5)°', { accent: 'slate', weight: 'bold' }),
        ], 0, 1.3),
      ),
      makeStep(
        6,
        'wheel',
        '滾輪（點線器）',
        '壓過線，在下面的紙留下點',
        '滾輪是一個有小尖齒的輪子。把原型放在新紙上面，用滾輪沿著線壓過去，輪子的尖齒會在下面那張紙上留下一排小點。拿開上面那張，把點連成線，就複製好一片了。',
        '改款時，原型要保留不能剪。所以要把原型複製到新紙上再改。滾輪不用重畫，點的位置也準，是最常用的複製方法。',
        '壓的時候下面墊一塊軟墊或舊的切割墊，點才會清楚。尖齒很尖，不用的時候要蓋起來，也不要拿來玩。',
        sequence([
          path('s6-line', L(pt(6, 41.2), pt(56, 41.2)), 'structure', { accent: 'indigo', strokeWidth: 1.1, duration: 1, transient: true }),
          path('s6-handle', polygon(pt(27, 14), pt(33, 14), pt(33, 29), pt(27, 29)), 'structure', { accent: 'indigo', transient: true, duration: 0.8 }),
          path('s6-fork', L(pt(28, 29), pt(28.5, wheelC.y), pt(31.5, wheelC.y), pt(32, 29)), 'structure', { accent: 'indigo', transient: true, duration: 0.6 }),
          path('s6-wheel', circle(wheelC.x, wheelC.y, 3.2), 'structure', { accent: 'indigo', transient: true, duration: 0.8 }),
          path('s6-teeth', teeth, 'structure', { accent: 'indigo', strokeWidth: 0.6, transient: true, duration: 0.8 }),
          path('s6-dots', L(pt(6, 46.4), pt(30, 46.4)), 'structure', { accent: 'amber', strokeWidth: 1.6, dashArray: '0.25 1', duration: 1.8, delay: 2.4, transient: true }),
          text('s6-top', pt(34, 39.5), '紙型的線', { accent: 'indigo', weight: 'bold', delay: 0.4 }),
          text('s6-bottom', pt(34, 49), '下面紙上的點', { accent: 'amber', weight: 'bold', delay: 3 }),
        ], 0, 0.4),
      ),
      makeStep(
        7,
        'small',
        '軟尺、鉛筆、剪刀',
        '軟尺量曲線；鉛筆要削尖；剪刀剪紙',
        '軟尺是軟的，可以彎，用來量身體的圍度，也可以立起來量紙型上的弧線長度，例如袖襱的長度。鉛筆用 HB 到 2B，要常削尖。紙用的剪刀和剪布的剪刀要分開。另外還有壓紙的紙鎮、打記號的錐子，這些也很常用。',
        '工具各有用途：量彎的東西要用軟尺，畫線要用尖的鉛筆，線才細。剪布的剪刀如果拿去剪紙，會變鈍，剪布就會拉扯布紋。',
        '筆芯越軟，線越粗越黑，也越容易擦髒紙。畫輔助線用 HB 或 B，完成線可以用 2B 或再描一次。',
        sequence([
          path('s7-tape-top', smooth(tapeTop), 'structure', { accent: 'indigo', strokeWidth: 1.1, duration: 1.2, transient: true }),
          path('s7-tape-bottom', smooth(tapeBottom), 'structure', { accent: 'indigo', strokeWidth: 1.1, duration: 1.2, transient: true }),
          path('s7-tape-ticks', tapeTicks, 'structure', { accent: 'indigo', strokeWidth: 0.5, duration: 0.8, transient: true }),
          text('s7-tape-name', pt(52, 22), '軟尺', { accent: 'indigo', weight: 'bold' }),
          path('s7-pencil', 'M 2 34 L 8 32 L 40 32 L 40 36 L 8 36 Z', 'structure', { accent: 'amber', strokeWidth: 1.1, duration: 1.2, transient: true }),
          path('s7-lead', L(pt(2, 34), pt(4.4, 33.2), pt(4.4, 34.8), pt(2, 34)), 'structure', { accent: 'amber', strokeWidth: 0.8, duration: 0.5, transient: true }),
          text('s7-pencil-name', pt(8, 30.4), '鉛筆 HB～2B', { accent: 'amber', weight: 'bold' }),
          path('s7-blade1', L(pt(48, 48), pt(62, 43)), 'structure', { accent: 'indigo', strokeWidth: 1.1, duration: 0.8, transient: true }),
          path('s7-blade2', L(pt(48, 43), pt(62, 48)), 'structure', { accent: 'indigo', strokeWidth: 1.1, duration: 0.8, transient: true }),
          path('s7-grip1', circle(45.4, 42.6, 2.4), 'structure', { accent: 'indigo', strokeWidth: 1.1, duration: 0.6, transient: true }),
          path('s7-grip2', circle(45.4, 48.6, 2.4), 'structure', { accent: 'indigo', strokeWidth: 1.1, duration: 0.6, transient: true }),
          text('s7-scissors-name', pt(54, 39), '剪刀', { accent: 'indigo', weight: 'bold' }),
        ], 0, 0.6),
      ),
      makeStep(
        8,
        'check',
        '準備清單與用線習慣',
        '輔助線輕、完成線重',
        '開始製圖前，把這七樣工具放在手邊：打版紙、方格尺、曲線尺、量角器、滾輪、軟尺、鉛筆與剪刀。畫的時候，輔助線畫得細、淡；最後確定的完成線描得粗、深，這樣一眼就分得出來。',
        '製圖的線很多，如果全都一樣粗，你自己都會看不懂。先輕輕畫輔助線，錯了可以擦掉；確定了再描粗，圖才乾淨。',
        '圖上的虛線是輔助線的意思，實線是完成線。下一堂課會告訴你，其他製圖符號怎麼看。',
        sequence([
          ...['1 打版紙', '2 方格尺', '3 曲線尺', '4 量角器', '5 滾輪', '6 軟尺', '7 鉛筆、剪刀'].map((t, i) =>
            text(`s8-item${i}`, pt(6, 8 + i * 4.4), t, { accent: 'slate', weight: 'bold' }),
          ),
          path('s8-thin', L(pt(6, 42), pt(34, 42)), 'construction', { accent: 'indigo', dashArray: DASH, duration: 1 }),
          text('s8-thin-name', pt(37, 43.2), '輔助線（細）', { accent: 'indigo', weight: 'bold' }),
          path('s8-bold', L(pt(6, 48), pt(34, 48)), 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 1 }),
          text('s8-bold-name', pt(37, 49.2), '完成線（粗）', { accent: 'indigo', weight: 'bold' }),
        ], 0, 0.45),
      ),
    ],
  };
}

const lesson: LessonModule = { id: '1-1', build };
export default lesson;
