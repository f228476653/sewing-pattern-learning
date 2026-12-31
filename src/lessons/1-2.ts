import type { LessonModule, PatternDraft } from '../types/pattern';
import type { Pt } from './kit';
import { DASH, L, path, point, pt, smooth, text } from './kit';
import {
  BODY,
  FIG_LEFT,
  FIG_RIGHT,
  FIG_VIEWBOX,
  SIDE,
  bodyFigure,
  hLine,
  makeStep,
  sequence,
  sideFigure,
} from './_unit1';

/** 箭頭：從 a 指向 b */
function arrow(a: Pt, b: Pt, head = 1.3): string {
  const ang = Math.atan2(b.y - a.y, b.x - a.x);
  const h1 = pt(b.x - head * Math.cos(ang - 0.5), b.y - head * Math.sin(ang - 0.5));
  const h2 = pt(b.x - head * Math.cos(ang + 0.5), b.y - head * Math.sin(ang + 0.5));
  return `${L(a, b)} ${L(h1, b, h2)}`;
}

/** 水平橢圓（身體橫切面或軟尺圈）。 */
const ellipse = (cx: number, cy: number, rx: number, ry: number): string =>
  `M ${cx - rx} ${cy} A ${rx} ${ry} 0 1 1 ${cx + rx} ${cy} A ${rx} ${ry} 0 1 1 ${cx - rx} ${cy}`;

/**
 * 1-2 量身要點：站姿、穿著、基準帶、軟尺水平、鬆緊、呼吸、讀數
 * 左邊正面、右邊側面。
 */
function build(): PatternDraft {
  const F = FIG_LEFT;
  const K = FIG_RIGHT;
  const bandW = BODY.waistHalf + 1.2;

  const plumbX = K + SIDE.plumbX;
  const eyeY = 9;

  // 胸罩示意（貼身內衣）：兩個罩杯與下圍
  const cup = (s: 1 | -1) =>
    smooth([
      pt(F + s * (BODY.bpX - 5.5), BODY.blY - 3),
      pt(F + s * (BODY.bpX - 4.8), BODY.blY + 2.6),
      pt(F + s * BODY.bpX, BODY.blY + 4.4),
      pt(F + s * (BODY.bpX + 4.8), BODY.blY + 2.6),
      pt(F + s * (BODY.bpX + 5.5), BODY.blY - 3),
    ]);

  // 右邊三個軟尺鬆緊的橫切面示意
  const sectionX = 54;
  const section = (id: string, cy: number, label: string, tapeRx: number, tapeRy: number, dashed: boolean, mark: string, delay: number) => [
    path(`${id}-body`, ellipse(sectionX, cy, 7, 5), 'structure', { accent: 'indigo', duration: 0.8, delay, transient: true }),
    path(`${id}-tape`, ellipse(sectionX, cy, tapeRx, tapeRy), 'structure', {
      accent: 'amber',
      strokeWidth: 1.2,
      dashArray: dashed ? DASH : undefined,
      duration: 1,
      delay: delay + 0.6,
      transient: true,
    }),
    text(`${id}-label`, pt(sectionX, cy - 9), label, { anchor: 'middle', accent: 'slate', weight: 'bold', delay: delay + 1 }),
    text(`${id}-mark`, pt(sectionX, cy + 11.5), mark, { anchor: 'middle', accent: 'amber', weight: 'bold', delay: delay + 1.2 }),
  ];

  return {
    viewBox: FIG_VIEWBOX,
    unitLabel: '人體示意圖（不是實際比例）',
    summaryMetrics: [
      { label: '站姿', formula: '站直、平視、雙手自然下垂', value: '放鬆' },
      { label: '穿著', formula: '貼身內衣或緊身衣', value: '量淨尺寸' },
      { label: '軟尺', formula: '水平、貼身、不拉緊', value: '前後同高' },
    ],
    base: [...bodyFigure('front', F, 'f'), ...sideFigure(K, 's')],
    steps: [
      makeStep(
        1,
        'posture',
        '站姿：站直、平視',
        '耳朵、肩膀、髖部排成一條鉛直線',
        '請被量的人自然站直，雙腳併攏，眼睛平視前方，雙手自然垂在身體兩側。從側面看，耳朵、肩膀、髖部大致排在一條垂直線上，圖上的虛線就是這條線。',
        '人站得歪，肩膀和背的位置就會改變，量出來的背長、肩寬都會不準。要用平常最自然的站姿，不是刻意挺胸或縮肚子。',
        '量之前叫對方原地走兩步再站定，身體比較放鬆。不要請對方照鏡子站，因為會不自覺地調整姿勢。',
        sequence([
          path('s1-plumb', L(pt(plumbX, 2), pt(plumbX, BODY.hemY)), 'construction', { accent: 'amber', dashArray: DASH, duration: 1.8, transient: true }),
          point('s1-ear', pt(plumbX + 0.6, 11.5), '耳', { labelOffset: { dx: -9.4, dy: 0.8 }, anchor: 'end', accent: 'indigo', delay: 0.8 }),
          point('s1-shoulder', pt(plumbX, BODY.spY), '肩', { labelOffset: { dx: -6, dy: 1.6 }, anchor: 'end', accent: 'indigo', delay: 1.2 }),
          point('s1-hip', pt(plumbX, BODY.hlY), '髖', { labelOffset: { dx: -10.5, dy: 0.8 }, anchor: 'end', accent: 'indigo', delay: 1.6 }),
          path('s1-gaze', arrow(pt(plumbX + 9, eyeY), pt(plumbX + 22, eyeY)), 'structure', { accent: 'amber', duration: 0.8, delay: 2, transient: true }),
          text('s1-gaze-name', pt(plumbX + 10, eyeY - 2), '平視', { anchor: 'start', accent: 'amber', weight: 'bold', delay: 2.4 }),
        ], 0, 0.3),
      ),
      makeStep(
        2,
        'clothes',
        '穿貼身的衣服',
        '量的是身體的「淨尺寸」，不是衣服的尺寸',
        '請被量的人穿貼身內衣，或是薄的緊身衣。圖上的線，是內衣罩杯和下圍的位置。厚外套、毛衣、塑身衣、有鋼圈的硬挺內衣都不要穿。',
        '原型要的是身體本身的尺寸，鬆份之後會另外加。如果量的時候穿了厚衣服，尺寸會偏大，做出來的衣服就太鬆。',
        '內衣的款式會改變胸型。量身請穿「平常會配這件衣服」的那種內衣。頭髮長的人先把頭髮往上綁，才量得到後頸。',
        sequence([
          path('s2-cup-r', cup(1), 'structure', { accent: 'indigo', strokeWidth: 1.1, duration: 1 }),
          path('s2-cup-l', cup(-1), 'structure', { accent: 'indigo', strokeWidth: 1.1, duration: 1 }),
          path('s2-band', hLine(BODY.blY + 5.6, F - 14.4, F + 14.4), 'structure', { accent: 'indigo', strokeWidth: 1.1, duration: 1 }),
          text('s2-name', pt(F, BODY.blY + 9.4), '貼身內衣', { anchor: 'middle', accent: 'indigo', weight: 'bold', delay: 1.2 }),
        ], 0, 0.5),
      ),
      makeStep(
        3,
        'belt',
        '腰部綁基準帶',
        '基準帶：腰最細處，水平，不勒緊',
        '用一條細帶子在腰最細的地方水平綁一圈，前面和側面看都要是水平的。這條帶子不是為了束腰，只是做一個看得見的記號，所以綁到不會滑掉就好。',
        '腰圍線是原型最重要的水平線之一。有了帶子，每一次量背長、量腰圍、量臀長，都從同一條線出發，不會每次抓得不一樣。',
        '帶子不要太寬，細一點的比較好。如果用鬆緊帶，不要拉得太緊，否則會陷進肉裡，量到的位置會往上或往下偏。',
        sequence([
          path('s3-belt-f', hLine(BODY.wlY, F - bandW, F + bandW), 'structure', { accent: 'indigo', strokeWidth: 1.6, duration: 1.2 }),
          path('s3-belt-s', hLine(BODY.wlY, K - 6.6, K + 7.2), 'structure', { accent: 'indigo', strokeWidth: 1.6, duration: 1.2 }),
          text('s3-name', pt(F + 15, BODY.wlY - 1.6), '基準帶', { anchor: 'start', accent: 'indigo', weight: 'bold', delay: 1.4 }),
        ], 0, 0.6),
      ),
      makeStep(
        4,
        'level',
        '軟尺要保持水平',
        '軟尺在身體前後同高，整圈水平',
        '量圍度時，軟尺繞一圈要完全水平。看右邊的側面圖：實線是對的，軟尺前後一樣高；虛線是錯的，背後掉下去了，量出來會偏小。',
        '軟尺斜著繞，路徑比水平繞更長，數字會偏大；背後掉下去，又常常貼不到身體，數字不穩定。只有水平，每次量才會得到同樣的結果。',
        '量背的時候最容易掉。量的人站在被量者側面，往前後看，眼睛和軟尺同高最容易檢查。',
        sequence([
          path('s4-ok', hLine(BODY.blY, K - 8.8, K + 13), 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 1.2, transient: true }),
          text('s4-ok-name', pt(K + 13.6, BODY.blY + 1.2), '○ 水平', { anchor: 'start', accent: 'indigo', weight: 'bold', delay: 1.2 }),
          path('s4-bad', L(pt(K + 13, BODY.blY + 0.6), pt(K - 8.8, BODY.blY + 7)), 'structure', { accent: 'amber', strokeWidth: 1.2, dashArray: DASH, duration: 1.2, delay: 1.6, transient: true }),
          text('s4-bad-name', pt(K + 6.5, BODY.blY + 11), '✕ 背後掉了', { anchor: 'start', accent: 'amber', weight: 'bold', delay: 2.6 }),
        ], 0, 0.3),
      ),
      makeStep(
        5,
        'tight',
        '軟尺的鬆緊',
        '貼著身體，不鬆、不勒',
        '軟尺要輕輕貼著身體。右邊是身體的橫切面：中間的圓是身體，外面一圈是軟尺。太鬆，軟尺會離開身體；太緊，軟尺會勒進肉裡。只有「剛好貼住」是對的。',
        '量出來要是身體本來的大小。軟尺勒得太緊，數字偏小，衣服會緊；太鬆，數字偏大，衣服就鬆垮。',
        '一個簡單的判斷：軟尺不會自己滑下來，但用手指能輕輕在尺和身體之間滑動，就是剛好。每次都用同樣的力道。',
        sequence([
          ...section('s5-a', 20, '太鬆', 9.8, 7.6, true, '✕', 0),
          ...section('s5-b', 50, '剛好', 7.6, 5.6, false, '○', 1.6),
          ...section('s5-c', 80, '太緊', 5.4, 3.6, true, '✕', 3.2),
        ], 0, 0),
      ),
      makeStep(
        6,
        'breath',
        '正常呼吸時讀數',
        '不憋氣、不縮腹，吐氣後自然讀數',
        '量的時候請對方正常呼吸，不要憋氣，也不要刻意吸氣挺胸。看到軟尺的數字穩定，就唸出來。圖上的箭頭是吸氣時胸圍會稍微變大，我們要的是自然狀態，不是這個。',
        '呼吸會讓胸圍和腹圍改變一點點。大家都用「自然呼吸」的狀態來量，數字才有一致的標準。',
        '如果對方會緊張，先聊兩句，等他放鬆再量。讀數字時眼睛要和尺的數字同高，不要斜著看，斜看會讀錯。',
        sequence([
          path('s6-line', hLine(BODY.blY, F - BODY.bustHalf - 0.8, F + BODY.bustHalf + 0.8), 'structure', { accent: 'indigo', strokeWidth: 1.3, duration: 0.8 }),
          path('s6-arrow-r', arrow(pt(F + BODY.bustHalf - 1, BODY.blY - 3.5), pt(F + BODY.bustHalf + 2.6, BODY.blY - 3.5)), 'structure', { accent: 'amber', duration: 0.6, transient: true }),
          path('s6-arrow-l', arrow(pt(F - BODY.bustHalf + 1, BODY.blY - 3.5), pt(F - BODY.bustHalf - 2.6, BODY.blY - 3.5)), 'structure', { accent: 'amber', duration: 0.6, transient: true }),
          text('s6-name', pt(F, BODY.blY + 9), '吸氣時會變大', { anchor: 'middle', accent: 'amber', weight: 'bold', delay: 1.6 }),
        ], 0, 0.7),
      ),
      makeStep(
        7,
        'read',
        '讀數與記錄',
        '前面中央對齊，從 0 端讀起，量兩次',
        '量圍度時，軟尺的兩端在身體前面中央交會，把 0 那一端壓在下面，看另一端交疊處的數字。圖上圓點就是交會處。量完立刻寫下來，再量一次，兩次差在 0.5 cm 以內才算數。',
        '尺寸是之後所有計算的根據。一個數字讀錯，整張原型都會歪。重量一次，可以很快發現讀錯、尺滑掉這些小失誤。',
        '請第二個人幫忙記錄，量的人專心看尺。如果兩次差很多，不要取平均，找出原因再重量。',
        sequence([
          path('s7-line', hLine(BODY.blY, F - BODY.bustHalf - 0.8, F + BODY.bustHalf + 0.8), 'structure', { accent: 'indigo', strokeWidth: 1.3, duration: 0.8 }),
          point('s7-join', pt(F, BODY.blY), '尺的兩端交會', { labelOffset: { dx: 0, dy: -2.2 }, anchor: 'middle', accent: 'amber', delay: 1 }),
          text('s7-twice', pt(F, BODY.blY + 12), '量兩次，差 0.5 cm 以內', { anchor: 'middle', accent: 'amber', weight: 'bold', delay: 1.6 }),
        ], 0, 0.5),
      ),
    ],
  };
}

const lesson: LessonModule = { id: '1-2', build };
export default lesson;
