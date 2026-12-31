import type { LessonModule, PatternDraft } from '../types/pattern';
import { DASH, L, path, point, pt, smooth, text } from './kit';
import {
  BODY,
  FIG_LEFT,
  FIG_RIGHT,
  FIG_VIEWBOX,
  bodyFigure,
  hLine,
  makeStep,
  sequence,
} from './_unit1';

/**
 * 1-4 量身方法：胸圍、腰圍、臀圍、背長、肩寬、袖長
 * 左邊是正面，右邊是背面。量身線在人體上一條一條畫出來。
 */
function build(): PatternDraft {
  const F = FIG_LEFT;
  const K = FIG_RIGHT;
  const armReach = 27.5;

  /** 一條水平量身線＋引線＋代號（正面） */
  const ring = (id: string, y: number, half: number, label: string, delay = 0) => [
    path(`${id}-line`, hLine(y, F - half - 0.8, F + half + 0.8), 'structure', {
      accent: 'amber',
      strokeWidth: 1.3,
      duration: 1.4,
      delay,
    }),
    path(`${id}-lead`, hLine(y, F - half - 0.8, F - armReach - 1), 'construction', {
      dashArray: DASH,
      delay: delay + 1.2,
      duration: 0.6,
    }),
    text(`${id}-name`, pt(F - armReach - 1.6, y + 0.8), label, {
      anchor: 'end',
      accent: 'amber',
      weight: 'bold',
      persist: true,
      delay: delay + 1.5,
    }),
  ];

  const belt = (id: string, cx: number, delay: number) =>
    path(id, hLine(BODY.wlY, cx - BODY.waistHalf - 1.2, cx + BODY.waistHalf + 1.2), 'structure', {
      accent: 'indigo',
      strokeWidth: 1.6,
      duration: 1.2,
      delay,
    });

  const spineX = K;
  const shoulderLine = smooth([
    pt(K - BODY.spX, BODY.spY + 0.4),
    pt(K - 10, BODY.spY - 1.6),
    pt(K, BODY.bnpY + 0.5),
    pt(K + 10, BODY.spY - 1.6),
    pt(K + BODY.spX, BODY.spY + 0.4),
  ]);
  const sleeveLine = smooth([
    pt(K + BODY.spX, BODY.spY),
    pt(K + 22.2, 42),
    pt(K + 24.4, 56),
    pt(K + 25.6, 66),
    pt(K + 26, 74),
    pt(K + 25.6, BODY.wristY),
  ]);

  const tableLines = ['胸圍 B', '腰圍 W', '臀圍 H', '背長 BL', '肩寬', '袖長 SL'];

  return {
    viewBox: FIG_VIEWBOX,
    unitLabel: '人體示意圖（不是實際比例）',
    summaryMetrics: [
      { label: '圍度', formula: '胸圍、腰圍、臀圍', value: '水平繞一圈' },
      { label: '長度', formula: '背長、肩寬、袖長', value: '貼著身體量' },
      { label: '順序', formula: '圍度 → 背長 → 肩寬 → 袖長', value: '一次記下' },
    ],
    base: [...bodyFigure('front', F, 'f'), ...bodyFigure('back', K, 'b')],
    steps: [
      makeStep(
        1,
        'belt',
        '先綁腰圍基準帶',
        '基準帶 = 腰部最細處的水平帶子',
        '請被量的人用細帶子或鬆緊帶，在腰部最細的地方水平綁一圈，不要勒緊。前面和後面的帶子要在同一個高度。之後量腰圍、背長、臀圍的位置，都以這條帶子為準。',
        '人的腰不是一條看得見的線。先綁一條帶子，量的人每一次都有同樣的位置可以對。帶子水平，量出來的背長和腰圍才不會左右不一樣。',
        '腰最細處通常在肚臍上方一點。叫對方側身彎一下腰，帶子會自己滑到最自然的位置，再站直調整成水平。',
        sequence([belt('s1-belt-f', F, 0), belt('s1-belt-b', K, 0.8), text('s1-name', pt(F + 15, BODY.wlY - 1.6), '基準帶', { anchor: 'start', accent: 'indigo', weight: 'bold', delay: 1.4 })]),
      ),
      makeStep(
        2,
        'bust',
        '胸圍 B',
        '胸圍：軟尺通過 BP，水平繞身體一圈',
        '把軟尺放在胸部最高的地方，也就是乳尖 BP。軟尺從前面繞到背後，再回到前面。背後的軟尺要和前面一樣高，整圈保持水平。看尺上的數字，就是胸圍 B。',
        'B 是新文化式最重要的尺寸，原型的身寬、袖襱深都用它算出來。軟尺如果背後掉下來，量出來會偏小，衣服就會太緊。',
        '請對方雙手自然放下，不要抬手。量的人站在側面，一眼就能看出軟尺前後是不是同高。尺貼著身體，但不要把肉壓進去。',
        sequence([
          point('s2-bp-l', pt(F - BODY.bpX, BODY.blY), 'BP', { labelOffset: { dx: -0.6, dy: -1.2 }, anchor: 'end', accent: 'indigo' }),
          point('s2-bp-r', pt(F + BODY.bpX, BODY.blY), '', { accent: 'indigo' }),
          ...ring('s2', BODY.blY, BODY.bustHalf, 'B', 0.4),
        ], 0, 0.4),
      ),
      makeStep(
        3,
        'waist',
        '腰圍 W',
        '腰圍：自然最細處，水平繞一圈',
        '沿著剛才綁好的基準帶，把軟尺水平繞腰一圈。軟尺貼著身體就好，不要用力拉。看到的數字就是腰圍 W。',
        '腰圍用來決定原型的腰褶總量。腰圍量偏小，褶子收太多，衣服穿起來會勒；量偏大，腰身就會鬆垮。',
        '量腰圍時請對方正常呼吸，不要刻意縮小腹。如果軟尺一邊高一邊低，先把它調成水平再讀數字。',
        sequence(ring('s3', BODY.wlY, BODY.waistHalf, 'W', 0)),
      ),
      makeStep(
        4,
        'hip',
        '臀圍 H',
        '臀圍：臀部最突出處，水平繞一圈',
        '從側面看，找出臀部最突出的位置。大約在腰圍線下方 18 cm 左右，每個人不同。軟尺在這個高度水平繞一圈，前後要同高，數字就是臀圍 H。',
        '臀圍是做裙子和褲子的關鍵尺寸。軟尺沒有經過最突出的地方，量出來偏小，裙子就坐不下去，或走路時被繃住。',
        '請對方雙腳併攏站直。從側面看軟尺是否水平，是最容易漏掉的檢查。腰到臀的距離也可以順手量下來記著，之後做裙子會用到。',
        sequence(ring('s4', BODY.hlY, BODY.hipHalf, 'H', 0)),
      ),
      makeStep(
        5,
        'bl',
        '背長 BL',
        '背長：後頸點 BNP 沿脊椎往下量到腰圍線',
        '轉到背面。先找出後頸點 BNP：低頭時，脖子後面最突出的那塊骨頭，就是第七頸椎。從這個點開始，軟尺順著背中心往下，量到腰圍基準帶的下緣。這段長度就是背長 BL。',
        '背長決定衣服從領口到腰線的長度，也是原型唯一的垂直方向尺寸。背長不對，腰褶和腰圍線的位置就會跑掉。',
        '先請對方低頭，用手指摸出突出的骨頭做記號，再抬頭站直量。如果有駝背或挺胸，軟尺要順著背的曲線量，不是拉直線。',
        sequence([
          point('s5-bnp', pt(spineX, BODY.bnpY), 'BNP', { labelOffset: { dx: 1.4, dy: -1 }, anchor: 'start', accent: 'indigo' }),
          path('s5-line', L(pt(spineX, BODY.bnpY), pt(spineX, BODY.wlY)), 'structure', { accent: 'amber', strokeWidth: 1.3, duration: 1.6 }),
          text('s5-name', pt(spineX + 2.2, 47), 'BL', { anchor: 'start', accent: 'amber', weight: 'bold', persist: true, delay: 1.8 }),
        ], 0, 0.4),
      ),
      makeStep(
        6,
        'shoulder',
        '肩寬',
        '肩寬：左肩點 SP 到右肩點 SP，沿背部量',
        '還是看背面。先找到肩膀最外側的骨頭，也就是肩點 SP，左右各做一個記號。軟尺貼著背，從左 SP 經過後頸根部，量到右 SP。',
        '肩寬決定衣服的肩線要放在哪裡。肩線太長，袖子會掉到手臂上；太短，手臂會被勒住。',
        '肩點的位置很容易找錯。請對方手臂慢慢上下抬，肩膀最外側會出現一個凹洞，肩點就在凹洞稍上面一點。不同書對肩寬的量法略有差異，要照你用的教材。',
        sequence([
          point('s6-sp-l', pt(K - BODY.spX, BODY.spY), 'SP', { labelOffset: { dx: -0.8, dy: -1 }, anchor: 'end', accent: 'indigo' }),
          point('s6-sp-r', pt(K + BODY.spX, BODY.spY), 'SP', { labelOffset: { dx: 0.8, dy: -1 }, anchor: 'start', accent: 'indigo' }),
          path('s6-line', shoulderLine, 'structure', { accent: 'amber', strokeWidth: 1.3, duration: 1.6 }),
          text('s6-name', pt(K + 10.5, 22.5), '肩寬', { anchor: 'start', accent: 'amber', weight: 'bold', persist: true, delay: 1.8 }),
        ], 0, 0.4),
      ),
      makeStep(
        7,
        'sleeve',
        '袖長 SL',
        '袖長：肩點 SP 經過手肘，量到手腕骨',
        '請對方手臂自然下垂，手肘稍微彎一點點，手放在腰側。軟尺從肩點 SP 開始，順著手臂外側，經過手肘，量到手腕突出的那塊骨頭。數字就是袖長 SL。',
        '手臂在日常動作中大多是微彎的，所以量袖長時手肘要稍微彎。如果手臂完全打直來量，做出來的袖子會偏短，手一彎就吊起來。',
        '手腕骨在小指那一側。袖子最後做多長，要看款式，這個尺寸只是基準。量兩隻手，如果不一樣長，用比較長的那一隻。',
        sequence([
          path('s7-line', sleeveLine, 'structure', { accent: 'amber', strokeWidth: 1.3, duration: 1.8 }),
          point('s7-sp', pt(K + BODY.spX, BODY.spY), '', { accent: 'indigo' }),
          point('s7-wrist', pt(K + 25.6, BODY.wristY), '手腕骨', { labelOffset: { dx: -0.5, dy: 4 }, anchor: 'middle', accent: 'indigo', delay: 1.6 }),
          text('s7-name', pt(K + 29, 56), 'SL', { anchor: 'start', accent: 'amber', weight: 'bold', persist: true, delay: 1.8 }),
        ], 0, 0.4),
      ),
      makeStep(
        8,
        'record',
        '記錄並再量一次',
        '記錄順序：B → W → H → BL → 肩寬 → SL',
        '把六個尺寸依序寫下來。每個尺寸都量兩次，兩次一樣才算數；差超過 0.5 cm 就重量。左上角列出這六個要記的項目，旁邊填上你自己量到的數字。',
        '量身很容易有小誤差：尺滑掉、呼吸、站姿稍微變了。量兩次，是最便宜的檢查方法。尺寸錯了，後面整張原型都會跟著錯。',
        '養成固定順序，才不會漏項。把量身表和日期寫在一起，三個月後身材改變時，就可以比較。',
        sequence(
          [
            text('s8-title', pt(-65, 4), '量身表', { anchor: 'start', size: 'md', accent: 'indigo', weight: 'bold' }),
            ...tableLines.map((a, i) => text(`s8-a${i}`, pt(-65, 9.5 + i * 4.2), a, { anchor: 'start', accent: 'slate', weight: 'bold' })),
          ],
          0,
          0.35,
        ),
      ),
    ],
  };
}

const lesson: LessonModule = { id: '1-4', build };
export default lesson;
