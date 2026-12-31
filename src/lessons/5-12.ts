import type { LessonModule, PatternDraft } from '../types/pattern';
import {
  DASH,
  L,
  continuePath,
  dim,
  dist,
  fmt,
  lerp,
  mid,
  path,
  point,
  polygon,
  pt,
  reverseSegs,
  rotateAround,
  text,
  unit,
  sub,
  add,
  mul,
  type Pt,
} from './kit';
import { computeSleeveGeometry } from './_sleeveGeometry';
import { FILL_AMBER, FILL_PIECE, grainLine, notchMark, sleeveUnderlay } from './_unit5b';

/**
 * 5-12 窄袖（合身一片袖）：袖口收窄、袖肘加褶子（袖肘褶），後袖下留袖口開衩。
 */
function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const s = computeSleeveGeometry(params);
  const SL = s.sleeveLength;
  const B = s.backHalfWidth;
  const F = s.frontHalfWidth;
  const capH = s.capHeight;
  const elbowY = s.elbowY;

  // 設計值（常用參考值）
  const cuff = 22; // 袖口總寬（有開衩的合身袖）
  const dartW = 2; // 袖肘褶寬（後袖下）
  const dartLen = 9; // 袖肘褶長
  const vent = 8; // 袖口開衩長

  const cuffB = pt(-cuff / 2, SL);
  const cuffF = pt(cuff / 2, SL);
  const tAt = (elbowY - capH) / (SL - capH);
  const Eb = lerp(s.backUnderarm, cuffB, tAt);
  const Ef = lerp(s.frontUnderarm, cuffF, tAt);
  const K = Ef;
  const D = dist(Eb, Ef);
  const theta = (Math.atan2(dartW, D) * 180) / Math.PI;
  const rot = (p: Pt) => rotateAround(p, K, -theta);
  const Eb2 = rot(Eb);
  const cuffB2 = rot(cuffB);
  const cuffF2 = rot(cuffF);
  const M = mid(Eb, Eb2);
  const T = add(M, mul(unit(sub(K, M)), dartLen));
  const lowerBefore = polygon(Eb, Ef, cuffF, cuffB);
  const lowerAfter = polygon(Eb2, Ef, cuffF2, cuffB2);

  const ventTop = add(cuffB2, mul(unit(sub(Eb2, cuffB2)), vent));
  const frontLen = dist(s.frontUnderarm, K) + dist(K, cuffF2);
  const backLen = dist(s.backUnderarm, Eb) + dist(Eb2, cuffB2);
  const diff = Math.abs(backLen - frontLen);
  const shiftCuff = (cuffB2.x + cuffF2.x) / 2;

  const outline = `${L(s.backUnderarm, Eb, T, Eb2, cuffB2, cuffF2, K, s.frontUnderarm)} ${continuePath(reverseSegs(s.frontCap))} ${continuePath(s.backCap)} Z`;

  const minX = -B - 10;
  const maxX = F + 14;
  const minY = -6;
  const maxY = SL + 8;
  const k = (maxX - minX) / 63;

  return {
    viewBox: { minX, minY, width: maxX - minX, height: maxY - minY },
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '袖口總寬', formula: '設計值（有開衩）', value: `${fmt(cuff)} cm` },
      { label: '袖肘線', formula: 'SL/2 + 2.5', value: `${fmt(elbowY)} cm` },
      { label: '袖肘褶寬', formula: '設計值', value: `${fmt(dartW)} cm` },
      { label: '袖肘褶轉動角度', formula: '褶寬 ÷ 袖肘線寬', value: `${fmt(theta)}°` },
      { label: '袖肘褶長', formula: '設計值', value: `${fmt(dartLen)} cm` },
      { label: '袖口開衩', formula: '設計值', value: `${fmt(vent)} cm` },
    ],
    base: sleeveUnderlay(s, (p) => p),
    steps: [
      // === 1 ===
      {
        id: 'step-1-idea',
        stepNumber: 1,
        title: '窄袖要解決兩件事',
        formula: '袖口收窄 ＋ 手肘彎曲的活動量',
        action: `窄袖是合身的一片袖，袖子貼著手臂。袖原型是直筒，要先把袖口收窄。收窄之後，手臂一彎，手肘那裡布會不夠，所以要在袖肘加一個褶子，叫袖肘褶。這一課的參考值：袖口總寬 ${cuff} cm、袖肘褶寬 ${dartW} cm、袖口開衩 ${vent} cm。`,
        why: '手肘彎起來的時候，手肘外側（後袖下）需要比內側多一些長度。直筒袖沒有這個長度，手一彎袖子就被拉緊，袖口往上縮。袖肘褶就是預先把這個量留給手肘。',
        proTip: '袖口寬度太小，手會穿不過去，所以窄袖通常要加開衩，或在袖口裝拉鍊、釦子。',
        shapes: [
          path('s1-el', L(s.backElbow, s.frontElbow), 'construction', { accent: 'amber', dashArray: DASH, duration: 0.8 }),
          text('s1-el-t', pt(F + 1 * k, elbowY + 0.5), 'EL 袖肘線', { accent: 'amber', anchor: 'start', delay: 0.6 }),
        ],
      },
      // === 2 ===
      {
        id: 'step-2-cuff',
        stepNumber: 2,
        title: '在袖口線上定出新袖口寬',
        formula: `袖口總寬 ${cuff} cm，左右各 ${cuff / 2} cm`,
        action: `在袖口線上，以袖中心線為中心，向左、向右各取 ${cuff / 2} cm，做兩個記號。袖口總寬是 ${cuff} cm，比原型的袖口 ${fmt(s.sleeveWidth)} cm 窄 ${fmt(s.sleeveWidth - cuff)} cm。`,
        why: '袖口要比手掌最寬的地方大，手才穿得過去；又要比手腕粗，袖口才不會鬆垮。有開衩的時候，袖口可以比手掌小一點。',
        proTip: `${cuff} cm 是有開衩的常用參考值。如果袖口沒有開衩，總寬至少要 24 cm，手才穿得過。`,
        shapes: [
          point('s2-cb', cuffB, '', { accent: 'amber', delay: 0.2 }),
          point('s2-cf', cuffF, '', { accent: 'amber', delay: 0.5 }),
          dim('s2-dim', cuffB, cuffF, `${cuff}`, { orientation: 'horizontal', offset: { dx: 0, dy: 1.8 * k }, accent: 'amber', delay: 0.8 }),
        ],
      },
      // === 3 ===
      {
        id: 'step-3-taper',
        stepNumber: 3,
        title: '畫收窄的袖下線',
        formula: '腋下點 → 新袖口點（直線）',
        action: `從後腋下點畫直線到後袖口點，從前腋下點畫直線到前袖口點。這兩條線就是新的袖下線。後側收進 ${fmt(B - cuff / 2)} cm，前側收進 ${fmt(F - cuff / 2)} cm。`,
        why: '袖下線從腋下一路斜到袖口，袖子才會貼著手臂越來越細。因為後袖幅比前袖幅大，所以後側收得比前側多。',
        proTip: '先用直線畫，完成後再看順不順。袖下線在腋下的轉角要平順，不要有突然的轉折。',
        shapes: [
          path('s3-back', L(s.backUnderarm, cuffB), 'structure', { accent: 'indigo', duration: 1.2 }),
          path('s3-front', L(s.frontUnderarm, cuffF), 'structure', { accent: 'indigo', delay: 1.0, duration: 1.2 }),
          path('s3-hem', L(cuffB, cuffF), 'structure', { accent: 'indigo', delay: 2.0, duration: 0.8 }),
        ],
      },
      // === 4 ===
      {
        id: 'step-4-elbow',
        stepNumber: 4,
        title: '找出袖肘線和兩端的點',
        formula: `袖肘線 ＝ SL/2 + 2.5 ＝ ${fmt(elbowY)} cm`,
        action: `袖肘線離袖山點 ${fmt(elbowY)} cm。它和新的後袖下線、前袖下線各有一個交點，後側叫 E1，前側叫 E2。兩點之間距離 ${fmt(D)} cm。`,
        why: '袖肘褶要開在手肘彎曲的高度，所以要先找出袖肘線的位置。袖肘線寬度也是之後算轉動角度用的。',
        proTip: '袖肘線的位置要對準自己的手肘。可以彎起手臂，用軟尺量肩點到手肘的長度，再比對 SL/2 + 2.5。',
        shapes: [
          path('s4-el', L(Eb, Ef), 'construction', { accent: 'indigo', dashArray: DASH, duration: 0.9 }),
          point('s4-e1', Eb, 'E1', { accent: 'amber', labelOffset: { dx: -0.7 * k, dy: -0.6 * k }, anchor: 'end', delay: 0.8 }),
          point('s4-e2', Ef, 'E2', { accent: 'amber', labelOffset: { dx: 0.7 * k, dy: -0.6 * k }, anchor: 'start', delay: 1.1 }),
          dim('s4-dim', Eb, Ef, `${fmt(D)}`, { orientation: 'horizontal', offset: { dx: 0, dy: 1.4 * k }, accent: 'amber', delay: 1.3 }),
        ],
      },
      // === 5 ===
      {
        id: 'step-5-slash',
        stepNumber: 5,
        title: '沿袖肘線剪開，留住前側',
        formula: '從 E1 剪到 E2 前，不剪斷',
        action: '沿著袖肘線，從後側的 E1 往前剪到 E2，在 E2 前面留一點點不剪斷。塗色的這一片是袖肘線下面的部分，等一下要以 E2 當轉動中心轉動。',
        why: '手肘往前彎，所以前側（手肘內側）不用多布，後側（手肘外側）需要多一點長度。以前側的 E2 為中心轉動，後側就會自然張開一個缺口。',
        proTip: '剪的時候要留一點相連，才轉得動。如果剪斷了，轉動的中心就會跑掉。',
        shapes: [
          path('s5-lower', lowerBefore, 'dart', { transient: true, accent: 'indigo', fill: FILL_PIECE, duration: 1.2 }),
          path('s5-cut', L(Eb, Ef), 'structure', { accent: 'amber', delay: 0.5, duration: 1.0 }),
          point('s5-pivot', K, '轉動中心', { accent: 'amber', labelOffset: { dx: 0.8 * k, dy: 1.6 * k }, anchor: 'start', delay: 1.4 }),
        ],
      },
      // === 6 ===
      {
        id: 'step-6-rotate',
        stepNumber: 6,
        title: '以 E2 為中心，把下半截轉出褶子',
        formula: `褶寬 ${fmt(dartW)} cm ⇒ 轉動 ${fmt(theta)}°`,
        action: `壓住 E2，把袖肘線下面這一片往前（逆時針）轉，讓後側 E1 的缺口張開 ${fmt(dartW)} cm。轉動角度大約是 ${fmt(theta)}°。袖口會跟著往前移約 ${fmt(Math.abs(shiftCuff), 1)} cm，這就是手臂自然向前彎的樣子。`,
        why: '轉動之後，後袖下變長了，剛好是手肘外側需要的長度；袖口往前移，袖子才順著手臂自然垂下的方向。',
        proTip: '褶寬 1.5～2 cm 是常用的參考值，手臂較粗或要穿在外套裡面時可以加到 2.5 cm。',
        shapes: [
          path('s6-lower', lowerAfter, 'dart', {
            transient: true,
            accent: 'indigo',
            fill: FILL_PIECE,
            duration: 2.0,
            motion: { kind: 'rotate', cx: K.x, cy: K.y, fromDeg: theta },
          }),
          point('s6-e1b', Eb2, "E1'", { accent: 'amber', labelOffset: { dx: -0.7 * k, dy: 1.4 * k }, anchor: 'end', delay: 2.2 }),
          dim('s6-dim', Eb, Eb2, `${fmt(dartW)}`, { orientation: 'vertical', offset: { dx: -1.4 * k, dy: 0 }, accent: 'amber', delay: 2.4 }),
        ],
      },
      // === 7 ===
      {
        id: 'step-7-dart',
        stepNumber: 7,
        title: '畫袖肘褶：褶尖縮短到 9 cm',
        formula: `褶長 ${dartLen} cm，褶口 ${fmt(dartW)} cm`,
        action: `E1 和 E1′ 之間的缺口就是褶口，寬 ${fmt(dartW)} cm。從缺口中點朝 E2 的方向量 ${dartLen} cm，做褶尖。把 E1 和 E1′ 各自連到褶尖，畫成一個細長的三角形，這就是袖肘褶。`,
        why: '轉動時缺口一路連到 E2，太長了。真正車縫的褶子只要集中在手肘那一小段，褶尖停在手肘附近就好。再往內，這個量會被布料自己吸收。',
        proTip: '褶尖不要太尖也不要太靠近袖中心線。車縫時從袖下往褶尖車，最後一針不要回針，打結即可。',
        shapes: [
          path('s7-dart', polygon(Eb, T, Eb2), 'dart', { accent: 'amber', fill: FILL_AMBER, duration: 1.4 }),
          point('s7-tip', T, '褶尖', { accent: 'amber', labelOffset: { dx: 0.8 * k, dy: 1.8 * k }, anchor: 'start', delay: 1.2 }),
          dim('s7-len', M, T, `${dartLen}`, { orientation: 'aligned', offset: { dx: 0, dy: 1.3 * k }, accent: 'amber', delay: 1.5 }),
        ],
      },
      // === 8 ===
      {
        id: 'step-8-outline',
        stepNumber: 8,
        title: '描出新的袖下線和袖口線',
        formula: '袖下線：腋下 → 褶 → 袖口',
        action: `把後袖下從腋下點畫到 E1，褶子之後再從 E1′ 畫到後袖口。前袖下從前腋下點經 E2 畫到前袖口。袖口線連接兩個新的袖口點。量一量：前袖下 ${fmt(frontLen)} cm，後袖下（不含褶子）${fmt(backLen)} cm，相差 ${fmt(diff)} cm。`,
        why: '前、後袖下縫在一起，長度要差不多，不然袖子會歪。相差的一點點量，縫的時候把比較長的那邊均勻地縫縮進去，肘部會更順。',
        proTip: '相差超過 1 cm 時，檢查轉動中心有沒有壓好，或褶寬是不是量錯了。',
        shapes: [
          path('s8-back1', L(s.backUnderarm, Eb), 'structure', { accent: 'indigo', duration: 0.8 }),
          path('s8-back2', L(Eb2, cuffB2), 'structure', { accent: 'indigo', delay: 0.6, duration: 0.8 }),
          path('s8-front', L(s.frontUnderarm, K, cuffF2), 'structure', { accent: 'indigo', delay: 1.2, duration: 1.0 }),
          path('s8-hem', L(cuffB2, cuffF2), 'structure', { accent: 'indigo', delay: 2.0, duration: 0.8 }),
        ],
      },
      // === 9 ===
      {
        id: 'step-9-vent',
        stepNumber: 9,
        title: '畫袖口開衩、合印和布紋線',
        formula: `開衩長 ${vent} cm，開在後袖下`,
        action: `在後袖下線上，從袖口往上量 ${vent} cm，做開衩的止點。開衩開在後袖下，從外面比較看不到。再標前合印（離前腋下點 ${fmt(s.frontNotchLength)} cm）和袖肘線記號。布紋線畫在袖中心線，從袖山往下。`,
        why: '袖口窄的時候，手要穿過去，需要一個開口。開在後袖下最不明顯。止點記號是車縫時停止的位置，不可以超過。',
        proTip: `開衩常見長度 7～10 cm，要裝釦子的話，開衩的縫份要多留 1.5 cm 做釦襟。`,
        shapes: [
          path('s9-vent', L(cuffB2, ventTop), 'construction', { accent: 'amber', dashArray: DASH, duration: 1.0 }),
          point('s9-vent-top', ventTop, '開衩止點', { accent: 'amber', labelOffset: { dx: -1.8 * k, dy: 0 }, anchor: 'end', delay: 0.9 }),
          point('s9-notch', s.frontNotch, '前合印', { accent: 'amber', labelOffset: { dx: 1.0 * k, dy: 1.6 * k }, anchor: 'start', delay: 1.2 }),
          grainLine('s9-grain', pt(0, 3), pt(0, elbowY - 3), { delay: 1.6 }),
          text('s9-grain-t', pt(1 * k, elbowY * 0.55), '布紋線', { accent: 'amber', anchor: 'start', delay: 2.0 }),
        ],
      },
      // === 10 ===
      {
        id: 'step-10-finish',
        stepNumber: 10,
        title: '完成：窄袖的袖片',
        formula: '袖片 2 片（左右各一）',
        action: `描粗外框，標上「前」「後」、袖肘褶、開衩和布紋線，窄袖就完成了。袖口總寬 ${cuff} cm，袖山弧線 ${fmt(s.capLength)} cm（和袖原型相同），袖山吃勢 ${fmt(s.ease)} cm。`,
        why: '窄袖只改了袖下線和袖口，袖山曲線完全沒動。所以它仍然可以縫在原來的袖襱上，吃勢也一樣。',
        proTip: '窄袖的袖山不能太高，也不要有太多吃勢，不然貼身的袖子會看到很多皺紋。',
        shapes: [
          path('s10-outline', outline, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 3.0 }),
          path('s10-dart', polygon(Eb, T, Eb2), 'dart', { accent: 'amber', fill: FILL_AMBER, delay: 2.6, duration: 0.6 }),
          path('s10-vent', L(cuffB2, ventTop), 'structure', { accent: 'amber', strokeWidth: 1.1, delay: 2.8, duration: 0.6, dashArray: '0.5 0.35' }),
          notchMark('s10-notch', s.frontNotch, pt(0.5, -1), { delay: 3.0 }),
          grainLine('s10-grain', pt(0, 3), pt(0, elbowY - 3), { delay: 3.0 }),
          text('s10-label', pt(-1.5 * k, 8), '袖片 × 2', { anchor: 'end', size: 'lg', accent: 'slate', weight: 'semibold', delay: 3.2 }),
          text('s10-front', pt(F / 2, SL * 0.8), '前', { anchor: 'middle', accent: 'slate', delay: 3.2 }),
          text('s10-back', pt(-B / 2, SL * 0.8), '後', { anchor: 'middle', accent: 'slate', delay: 3.2 }),
          text('s10-dart-t', pt(Eb.x + 6, Eb.y - 1.8 * k), '袖肘褶', { anchor: 'middle', accent: 'amber', delay: 3.4 }),
        ],
      },
    ],
  };
}

const lesson: LessonModule = {
  id: '5-12',
  paramKeys: ['B', 'BL', 'W', 'SL'],
  build,
};

export default lesson;
