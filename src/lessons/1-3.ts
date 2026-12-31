import type { LessonModule, PatternDraft } from '../types/pattern';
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
  sideProfiles,
} from './_unit1';

/**
 * 1-3 量身部位基準點的縮寫代號
 * 左邊正面、右邊側面，代號一個一個標到人體上。
 */
function build(): PatternDraft {
  const F = FIG_LEFT;
  const K = FIG_RIGHT;
  const { back: sideBack } = sideProfiles(K);

  const dot = (id: string, p: { x: number; y: number }, label: string, dx: number, dy: number, anchor: 'start' | 'end' | 'middle', delay: number, accent: 'indigo' | 'amber' = 'indigo') =>
    point(id, p, label, { labelOffset: { dx, dy }, anchor, accent, delay });

  const sideLine = (y: number, id: string, label: string) => [
    path(`${id}-line`, hLine(y, F - 28, F + 28), 'construction', { accent: 'amber', dashArray: DASH, duration: 1.4 }),
    text(`${id}-name`, pt(F - 29.5, y + 0.8), label, { anchor: 'end', accent: 'amber', weight: 'bold', persist: true, delay: 1.2 }),
  ];

  // 袖襱（正面右側）與脇邊線
  const ahCurve = smooth([
    pt(F + BODY.spX, BODY.spY),
    pt(F + 16.2, 35),
    pt(F + 14.6, 39.5),
    pt(F + 14.9, 43),
  ]);
  const ssCurve = smooth([pt(F + 14.9, 43), pt(F + 14.7, 51), pt(F + 12.5, 58), pt(F + BODY.waistHalf, BODY.wlY)]);

  return {
    viewBox: FIG_VIEWBOX,
    unitLabel: '人體示意圖（不是實際比例）',
    summaryMetrics: [
      { label: '頸部三點', formula: 'BNP、SNP、FNP', value: '後、側、前' },
      { label: '身體中心線', formula: 'CF、CB', value: '前中心、後中心' },
      { label: '水平線', formula: 'BL、WL、HL、EL', value: '胸、腰、臀、肘' },
    ],
    base: [...bodyFigure('front', F, 'f'), ...sideFigure(K, 's')],
    steps: [
      makeStep(
        1,
        'why',
        '為什麼要用代號',
        '代號 = 英文名稱的第一個字母',
        '打版圖上有很多點和線，每次都寫中文太長了。所以教科書把英文名稱取字頭當代號。例如胸高點的英文是 Bust Point，縮寫就是 BP。看圖時先認得這幾個代號，後面的課才讀得懂。',
        '全世界的打版書都用同一套縮寫。學會之後，看日本書、英文書都能對得上。代號放在點旁邊，一眼就知道這個點是哪裡。',
        '第一次看到代號，先回頭看這張人體圖，把代號和身體的位置連起來，比硬背字母有效。',
        sequence([
          dot('s1-bp-f', pt(F + BODY.bpX, BODY.blY), 'BP', 0.7, -1.2, 'start', 0.2),
          dot('s1-bp-s', pt(K + SIDE.bp.x, SIDE.bp.y), '', 0, 0, 'middle', 0.5),
          text('s1-en', pt(40, 8), 'Bust Point', { anchor: 'start', size: 'md', accent: 'slate', weight: 'bold', delay: 0.9 }),
          text('s1-zh', pt(40, 13.5), '胸高點', { anchor: 'start', size: 'md', accent: 'slate', weight: 'bold', delay: 1.4 }),
          text('s1-abbr', pt(40, 19), '→ BP', { anchor: 'start', size: 'md', accent: 'amber', weight: 'bold', delay: 1.9 }),
        ], 0, 0.2),
      ),
      makeStep(
        2,
        'bnp',
        'BNP 後頸點',
        'BNP = Back Neck Point',
        '看右邊的側面圖。低下頭，脖子後面會凸出一塊骨頭，那是第七頸椎。這個點就是後頸點 BNP。它是所有長度尺寸的起點，背長就是從這裡往下量。',
        '頸子後面的這個骨頭很好摸，每個人都找得到，位置也不會因為姿勢改變，所以拿來當量身和製圖的起點最穩。',
        '找 BNP 時請對方低頭，用手指從後頸往下摸，第一塊明顯突出的骨頭就是。找到後用筆在皮膚或衣服上做個小記號。',
        sequence([
          dot('s2-bnp', pt(SIDE.bnp.x + K, SIDE.bnp.y), 'BNP', -1.2, -1.2, 'end', 0),
        ]),
      ),
      makeStep(
        3,
        'snp',
        'SNP 頸側點',
        'SNP = Side Neck Point',
        '再看脖子的側面。找到脖子和肩膀交接的地方，在脖子的正側面做記號，這個點就是頸側點 SNP。正面圖的左右各有一個，右邊的側面圖也標出來。',
        '頸側點是肩線的起點，也是領圍的起點。肩線從 SNP 出發，一直畫到肩點。SNP 位置歪了，領口和肩線都會歪。',
        '想像脖子是一根圓柱，SNP 在圓柱的正側面，不是偏前也不是偏後。從側面看，它大約在脖子的正中間。',
        sequence([
          dot('s3-snp-r', pt(F + BODY.snpX, BODY.snpY), 'SNP', 1.2, -1.4, 'start', 0),
          dot('s3-snp-l', pt(F - BODY.snpX, BODY.snpY), '', 0, 0, 'middle', 0.4),
          dot('s3-snp-s', pt(K - 0.5, BODY.snpY), 'SNP', 7.2, 0.3, 'start', 0.8),
          path('s3-neck-base', L(pt(F - BODY.snpX, BODY.snpY), pt(F, BODY.fnpY), pt(F + BODY.snpX, BODY.snpY)), 'construction', { dashArray: DASH, delay: 1.2, duration: 0.8 }),
        ]),
      ),
      makeStep(
        4,
        'fnp',
        'FNP 前頸點',
        'FNP = Front Neck Point',
        '看脖子的前面，兩邊鎖骨中間有一個小凹洞，這個點就是前頸點 FNP。從 FNP 往兩側連到 SNP，就是頸根的圍線，也就是領圍的位置。',
        '前頸點是前中心線上的第一個點，也是領口最低的基準。找得到 FNP，才知道領子要從哪裡開始量。',
        '用手指輕輕按脖子底部中央，會摸到一個軟軟的凹洞，就在那裡。FNP 和 BNP 不在同一個高度，前面的比較低，這是正常的。',
        sequence([
          dot('s4-fnp', pt(F, BODY.fnpY), 'FNP', 1.2, 4, 'start', 0),
          dot('s4-fnp-s', pt(K + SIDE.fnp.x, BODY.fnpY), 'FNP', 2, 3.6, 'start', 0.6),
        ]),
      ),
      makeStep(
        5,
        'sp',
        'SP 肩點',
        'SP = Shoulder Point',
        '沿著肩線往外摸，到肩膀最外面，手臂開始往下的地方，有一個突出的骨頭。這就是肩點 SP。左右肩膀各有一個。',
        '肩點是肩線的終點，也是袖子接縫的最上面。肩線從 SNP 畫到 SP，長度就是這一段。袖子的頂點會對在 SP 上。',
        '請對方手臂上下慢慢抬，肩膀外側會出現一個小凹洞，SP 就在凹洞稍微上面一點。肩點位置每本書的說法略有差別，照你用的教材。',
        sequence([
          dot('s5-sp-r', pt(F + BODY.spX, BODY.spY), 'SP', 0.8, -1, 'start', 0),
          dot('s5-sp-l', pt(F - BODY.spX, BODY.spY), 'SP', -0.8, -1, 'end', 0.4),
          path('s5-shoulder', L(pt(F + BODY.snpX, BODY.snpY), pt(F + BODY.spX, BODY.spY)), 'structure', { accent: 'amber', strokeWidth: 1.2, delay: 1.2, duration: 0.8 }),
        ]),
      ),
      makeStep(
        6,
        'bp',
        'BP 胸高點',
        'BP = Bust Point',
        '胸部最突出的地方，就是乳尖，叫胸高點 BP。左右各有一個，在正面圖上，BP 離前中心線大約 9 cm（依胸圍而不同）。側面圖可以看到它是身體最往前凸出的位置。',
        'BP 是做胸褶的中心。所有胸褶、腰褶、公主線都對準 BP。BP 位置不對，褶子就收在錯誤的地方，胸前會出現斜紋或空洞。',
        '用同一個點量胸圍，所以量胸圍時軟尺要通過 BP。穿的內衣不同，BP 位置也會稍微改變，量身時請穿平常會搭配這件衣服的內衣。',
        sequence([
          dot('s6-bp-r', pt(F + BODY.bpX, BODY.blY), 'BP', 0.7, -1.2, 'start', 0),
          dot('s6-bp-l', pt(F - BODY.bpX, BODY.blY), 'BP', -0.7, -1.2, 'end', 0.4),
          dot('s6-bp-s', pt(K + SIDE.bp.x, SIDE.bp.y), 'BP', 1.4, -1.2, 'start', 0.8),
        ]),
      ),
      makeStep(
        7,
        'center',
        'CF 與 CB 中心線',
        'CF = Center Front；CB = Center Back',
        '身體正中間有一條看不見的縱線。前面那條叫前中心線 CF，從 FNP 一路往下。背面那條叫後中心線 CB，從 BNP 沿著脊椎往下。圖上畫成虛線。',
        '原型只畫半邊身體的一部分，左右對稱，中心線就是對稱軸。很多版型要把布「對折」來剪，折邊就放在 CF 或 CB 上。',
        'CF 和 CB 之後會一直出現。看到圖上的垂直長線，先問自己：這是前中心還是後中心？',
        sequence([
          path('s7-cf', L(pt(F, BODY.fnpY), pt(F, BODY.hemY)), 'construction', { accent: 'amber', dashArray: DASH, duration: 1.6 }),
          text('s7-cf-name', pt(F + 1, 91.5), 'CF', { anchor: 'start', accent: 'amber', weight: 'bold', persist: true, delay: 1.5 }),
          path('s7-cb', smooth(sideBack.slice(2)), 'construction', { accent: 'amber', dashArray: DASH, duration: 1.8, delay: 0.8 }),
          text('s7-cb-name', pt(K - 11.5, 91.5), 'CB', { anchor: 'end', accent: 'amber', weight: 'bold', persist: true, delay: 2.3 }),
        ]),
      ),
      makeStep(
        8,
        'lines',
        'BL、WL、HL、EL 水平線',
        'BL 胸圍線；WL 腰圍線；HL 臀圍線；EL 肘線',
        '身體上有幾條重要的水平線：過 BP 的是胸圍線 BL，腰最細處是腰圍線 WL，臀部最突出處是臀圍線 HL，手肘彎曲處是肘線 EL。圖上一條一條畫給你看。',
        '水平線是做圖的骨架。原型先畫出這幾條橫線，再把各點放上去，這樣上下位置才準。「L」都是 Line（線）的意思。',
        '注意：BL 在這裡是胸圍線（Bust Line）。本站的量身尺寸也用 BL 代表背長（Back Length）。兩個意思不同，看它是水平線還是一段長度就能分辨。',
        sequence([
          ...sideLine(BODY.blY, 's8-bl', 'BL'),
          ...sideLine(BODY.wlY, 's8-wl', 'WL'),
          ...sideLine(BODY.hlY, 's8-hl', 'HL'),
          ...sideLine(BODY.elY, 's8-el', 'EL'),
        ], 0, 0.9),
      ),
      makeStep(
        9,
        'ah-ss',
        'AH 袖襱與 SS 脇邊',
        'AH = Arm Hole；SS = Side Seam',
        '身體和手臂連接的地方，圍一圈就是袖襱 AH，英文是 Arm Hole。身體左右兩側的縱線，叫脇邊線，縮寫是 SS（Side Seam）。圖上畫出了右半邊。',
        '袖襱是要裝袖子的洞，形狀要順著手臂根部。脇邊是前片和後片縫在一起的地方，位置在身體的正側面。',
        'AH 在日本書上常寫成 A.H.，脇邊線有些書寫成 SL 或 S.S.，各家略有不同。遇到不熟的縮寫，先看書的前面有沒有符號表。',
        sequence([
          path('s9-ah', ahCurve, 'structure', { accent: 'amber', strokeWidth: 1.3, duration: 1.2 }),
          text('s9-ah-name', pt(F + 6.2, 38), 'AH', { anchor: 'start', accent: 'amber', weight: 'bold', delay: 1.1 }),
          path('s9-ss', ssCurve, 'structure', { accent: 'indigo', strokeWidth: 1.3, duration: 1.2, delay: 1.4 }),
          text('s9-ss-name', pt(F + 13.6, 57.5), 'SS', { anchor: 'start', accent: 'indigo', weight: 'bold', delay: 2.4 }),
        ], 0, 0.1),
      ),
    ],
  };
}

const lesson: LessonModule = { id: '1-3', build };
export default lesson;
