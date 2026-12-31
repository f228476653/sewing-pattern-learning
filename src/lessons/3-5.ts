import type { LessonModule, PatternDraft } from '../types/pattern';
import {
  DASH,
  L,
  computeBodiceGeometry,
  continuePath,
  dim,
  dist,
  fmt,
  mid,
  path,
  point,
  pt,
  segsToPath,
  sloperUnderlay,
  text,
} from './kit';
import { frontLoop, pointAlong, scaleOf, transferFront, transferSplit, wavyPath } from './_unit3';

const GREEN = 'rgba(16, 185, 129, 0.14)';
const BLUE = 'rgba(79, 70, 229, 0.12)';
const AMBER = 'rgba(217, 119, 6, 0.18)';

/**
 * 3-5 褶子轉移的運用：拆成兩個褶、變成抽褶、變成細褶、放進接縫線、部分關閉留鬆份。
 */
function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const g = computeBodiceGeometry(params);
  const { BP, G, sideX, bodyWidth: TW, bustLineY: yBL, bustDartUpper: U } = g;
  const WL = params.BL;
  const theta = g.bustDartAngle;
  const loop = frontLoop(g);

  const P1 = pt(sideX, yBL + 5); // 脇邊
  const P2 = pt(BP.x, WL); // 腰線，BP 正下方
  const split = transferSplit(loop, BP, [P1, P2], [0.5, 0.5], 3);
  const [pa, pb] = split.pieces;
  const [d1, d2] = split.darts;

  const gather = transferFront(g, P1, { mode: 'lower' });

  const tuckPts = [3, 6, 9].map((k) => pt(sideX, yBL + k));
  const tuck = transferSplit(loop, BP, tuckPts, [1 / 3, 1 / 3, 1 / 3], tuckPts.map((p) => Math.max(1, dist(BP, p) - 4)));

  const Parm = pointAlong([{ p0: G, c1: G, c2: U, p1: U }], 0.5);

  const FRACTION = 2 / 3;
  const part = transferFront(g, P1, { mode: 'lower', fraction: FRACTION });
  const remain = part.remain!;
  const partOutline = `${segsToPath(part.fixed)} ${L(remain.a).replace(/^M/, 'L')} ${continuePath(part.movingRot)} ${L(part.tip, part.P).replace(/^M/, 'L')} Z`;

  const minX = sideX - 9;
  const minY = g.frontTopY - 4;
  const vb = { minX, minY, width: TW - minX + 9, height: WL - minY + 6 };
  const S = scaleOf(vb.width);
  const lab = (id: string, p: { x: number; y: number }, t: string, anchor: 'start' | 'middle' | 'end', delay = 0) =>
    text(id, p, t, { anchor, accent: 'indigo', weight: 'semibold', delay });

  const draft: PatternDraft = {
    viewBox: vb,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '胸褶角度', formula: 'B/4 − 2.5', value: `${fmt(theta)}°` },
      { label: '脇褶（分一半）', formula: `${fmt(theta / 2)}°`, value: `${fmt(d1.width)} cm` },
      { label: '腰褶（分一半）', formula: `${fmt(theta / 2)}°`, value: `${fmt(d2.width)} cm` },
      { label: '抽褶要縮的量', formula: '褶口寬', value: `${fmt(gather.width)} cm` },
    ],
    base: sloperUnderlay(g, { part: 'front' }),
    steps: [
      {
        id: 'step-1-idea',
        stepNumber: 1,
        title: '一個褶子可以拆成好幾個',
        formula: '角度總和不變：θ = θ₁ + θ₂ + …',
        action: `原型的胸褶是 ${fmt(theta)}°，全部集中在一個地方。其實可以把它拆開，分給幾個位置：例如一半放在脇邊，一半放在腰線。只要每個褶子的褶尖都在 BP，各個角度加起來還是 ${fmt(theta)}°，胸部的立體量就不會少。`,
        why: '一個很大的褶子會讓布料在 BP 附近拉得很緊，穿起來容易出現尖角。拆成兩個小褶，每個褶子收的量變小，曲面比較柔和，也比較好車縫。',
        proTip: '這一課有五種運用：拆成兩個褶、改成抽褶、改成細褶、放進接縫線、部分留作鬆份。方法都是同一個：繞著 BP 轉動，只是怎麼分配角度不同。',
        shapes: [
          path('s1-dart', L(G, BP, U), 'dart', {
            transient: true,
            accent: 'amber',
            duration: 1.0,
            fill: 'rgba(217, 119, 6, 0.16)',
          }),
          text('s1-angle', pt(BP.x - 4.5 * S, BP.y - 4.8 * S), `${fmt(theta)}°`, {
            anchor: 'middle',
            accent: 'amber',
            weight: 'semibold',
            delay: 1.0,
          }),
        ],
      },
      {
        id: 'step-2-plan',
        stepNumber: 2,
        title: '決定兩個新褶線，各分一半角度',
        formula: `脇褶 ${fmt(theta / 2)}° ＋ 腰褶 ${fmt(theta / 2)}° = ${fmt(theta)}°`,
        action: `先畫兩條新褶線，都連到 BP。第一條在脇邊，從腋下點往下 5 cm 做記號 P₁。第二條在 BP 的正下方，到腰線上的 P₂。兩個褶子各分一半角度，各 ${fmt(theta / 2)}°。`,
        why: '兩條線都通過 BP，每個新褶的褶尖才會都指向胸部最高點。角度對半分是最簡單的分法，也可以依款式分成 6 比 4 或 7 比 3，加起來等於舊褶角度就可以。',
        proTip: '兩個褶子的位置不要靠太近，離開 5 cm 以上比較好看。分配角度時，通常把比較多的量放在比較不顯眼的位置（例如脇邊）。',
        shapes: [
          path('s2-l1', L(P1, BP), 'construction', { accent: 'indigo', dashArray: DASH, duration: 0.8 }),
          path('s2-l2', L(P2, BP), 'construction', { accent: 'indigo', dashArray: DASH, delay: 0.5, duration: 0.8 }),
          lab('s2-p1', pt(P1.x - 0.7 * S, P1.y + 0.4), 'P₁（脇邊）', 'end', 0.6),
          lab('s2-p2', pt(P2.x, P2.y + 1.8 * S), 'P₂（腰線）', 'middle', 1.0),
        ],
      },
      {
        id: 'step-3-pieces',
        stepNumber: 3,
        title: '分成兩片轉動',
        formula: `第一片轉 ${fmt(theta)}°；第二片轉 ${fmt(theta / 2)}°；第三片不動`,
        action: `用兩條新褶線把衣片分成三塊。藍色這一片（袖襱下半到 P₁）要轉滿 ${fmt(theta)}°，把袖襱的舊褶關起來。綠色這一片（P₁ 到 P₂，包含脇邊和腰線左半）只轉一半，${fmt(theta / 2)}°。右邊的衣身不動。`,
        why: '藍色片轉滿角度，袖襱才會合起來。綠色片只轉一半，所以藍色和綠色之間會張開一半的角度（脇褶）；綠色和右邊衣身之間也張開一半的角度（腰褶）。一關一開，總量剛好分成兩份。',
        proTip: '想像三塊紙片用 BP 的一根針釘在一起，先轉第一片，再轉第二片。轉的角度只要記住：每過一條新褶線，少轉一份。',
        shapes: [
          path('s3-a', pa.pieceBefore, 'dart', { transient: true, accent: 'indigo', duration: 1.2, fill: BLUE }),
          path('s3-b', pb.pieceBefore, 'dart', { transient: true, accent: 'indigo', delay: 0.8, duration: 1.4, fill: GREEN }),
          point('s3-pivot', BP, '', { accent: 'amber', delay: 0.2 }),
          text('s3-pivot-label', pt(BP.x + 0.8 * S, BP.y - 0.4 * S), '圓心 BP', {
            anchor: 'start',
            accent: 'amber',
            weight: 'semibold',
            delay: 1.6,
          }),
        ],
      },
      {
        id: 'step-4-rotate',
        stepNumber: 4,
        title: '依序轉動，兩個褶子同時張開',
        formula: `藍片 ${fmt(Math.abs(pa.angle))}°　綠片 ${fmt(Math.abs(pb.angle))}°`,
        action: `壓住 BP，先把藍色片轉 ${fmt(Math.abs(pa.angle))}°，再把綠色片轉 ${fmt(Math.abs(pb.angle))}°。袖襱的褶子關起來了；脇邊張開一個褶口，寬約 ${fmt(d1.width)} cm；腰線也張開一個褶口，寬約 ${fmt(d2.width)} cm。`,
        why: '兩個褶口的角度一樣（各 ' + `${fmt(theta / 2)}°），但腰線離 BP 比脇邊遠，所以腰褶的褶口比較寬。看角度，不要看寬度。`,
        proTip: '轉完後檢查：袖襱要連成一條圓順的弧線，兩個褶口的角度大約相等。如果不相等，通常是第二片轉的角度算錯了。',
        shapes: [
          path('s4-a', pa.pieceAfter, 'dart', {
            transient: true,
            accent: 'indigo',
            duration: 1.8,
            fill: BLUE,
            motion: { kind: 'rotate', cx: BP.x, cy: BP.y, fromDeg: -pa.angle },
          }),
          path('s4-b', pb.pieceAfter, 'dart', {
            transient: true,
            accent: 'indigo',
            delay: 1.8,
            duration: 1.6,
            fill: GREEN,
            motion: { kind: 'rotate', cx: BP.x, cy: BP.y, fromDeg: -pb.angle },
          }),
          path('s4-d1', d1.path, 'dart', { transient: true, accent: 'amber', delay: 3.6, duration: 0.8, fill: AMBER }),
          path('s4-d2', d2.path, 'dart', { transient: true, accent: 'amber', delay: 3.8, duration: 0.8, fill: AMBER }),
        ],
      },
      {
        id: 'step-5-two-darts',
        stepNumber: 5,
        title: '描出兩個褶子，褶尖後退',
        formula: '褶尖後退 3 cm；兩條褶線等長',
        action: `把兩個褶子描出來：脇褶的褶口 ${fmt(d1.width)} cm，腰褶的褶口 ${fmt(d2.width)} cm。兩個褶尖都從 BP 沿褶子中心線退後 3 cm。每個褶子的兩條褶線都一樣長：脇褶各 ${fmt(dist(d1.tip, d1.X))} cm，腰褶各 ${fmt(dist(d2.tip, d2.X))} cm。`,
        why: '兩個褶尖都退後，BP 周圍才不會有兩個尖角擠在一起。褶線等長，車縫時才能對齊。這兩個褶子加起來收的量，就等於原來一個胸褶收的量。',
        proTip: '拆成兩個褶子之後，腰褶可以和原型的腰褶 a 合併（3-4 教過），脇褶可以和脇邊的腰褶 c 接在一起。款式越簡單，褶子越少越好。',
        shapes: [
          path('s5-d1', d1.path, 'dart', { transient: true, accent: 'amber', duration: 1.0, fill: AMBER }),
          path('s5-d2', d2.path, 'dart', { transient: true, accent: 'amber', delay: 0.6, duration: 1.0, fill: AMBER }),
          dim('s5-w1', d1.Y, d1.X, `${fmt(d1.width)}`, {
            orientation: 'vertical',
            offset: { dx: -1.0 * S, dy: 0 },
            accent: 'amber',
            delay: 1.4,
          }),
          dim('s5-w2', d2.Y, d2.X, `${fmt(d2.width)}`, {
            orientation: 'aligned',
            offset: { dx: 0, dy: 1.8 * S },
            accent: 'amber',
            delay: 1.6,
          }),
        ],
      },
      {
        id: 'step-6-gather',
        stepNumber: 6,
        title: '運用一：把褶子變成抽褶',
        formula: `抽褶量 = 褶口寬 = ${fmt(gather.width)} cm`,
        action: `不想看到褶子，可以把褶量改成抽褶。先把胸褶整個轉到脇邊，褶口寬 ${fmt(gather.width)} cm。這時不要把褶線縫起來，而是把褶口當成「多出來的長度」：脇邊這一段的布比後片脇邊多了 ${fmt(gather.width)} cm，車縫時用縮縫（縮到只剩原本的長度）把它收進去。圖上的波浪線就是抽褶的範圍。`,
        why: '抽褶是把一段長的布，用縮縫線抽成短的長度。收進去的量和褶子收的量一樣，只是分散在一整段上，看起來是柔和的皺褶，而不是一條尖尖的褶線。',
        proTip: '抽褶的地方不要太長，也不要離 BP 太遠，不然收進去的量會抽不平。薄、軟的布料（雙層紗、細棉）最適合做抽褶。縮縫的量是參考，厚布料要少一點。',
        shapes: [
          path('s6-outline', `${segsToPath(gather.fixed)} ${continuePath(gather.movingRot)} Z`, 'structure', {
            transient: true,
            accent: 'indigo',
            duration: 2.0,
          }),
          path('s6-wave', wavyPath(gather.P, gather.Pr, 5, 0.35), 'dart', {
            transient: true,
            accent: 'amber',
            delay: 2.0,
            duration: 1.0,
          }),
          text('s6-label', pt(sideX - 1.2 * S, yBL + 9.5 * S), `縮縫 ${fmt(gather.width)} cm`, {
            anchor: 'end',
            accent: 'amber',
            weight: 'semibold',
            delay: 2.6,
          }),
        ],
      },
      {
        id: 'step-7-tucks',
        stepNumber: 7,
        title: '運用二：把褶子變成細褶',
        formula: '3 個細褶，每個收 θ/3',
        action: `也可以把褶量分給三個很小的褶子，叫做細褶（tuck），沿脇邊排成一排。每個細褶分到 ${fmt(theta / 3)}°，褶口各約 ${fmt(tuck.darts[0].width)}、${fmt(tuck.darts[1].width)}、${fmt(tuck.darts[2].width)} cm。褶尖不用退到離 BP 那麼近，細褶的長度大約 4 cm 就好。`,
        why: '細褶每一個收的量很少，所以不會有明顯的尖角，而且是裝飾性的線條。用的原理還是同一個：每個褶尖朝向 BP，各角度加起來等於舊褶角度。',
        proTip: '細褶的方向可以平行，也可以像放射線。要整齊好看，每個細褶的長度和間隔要一樣。這裡是參考的畫法，實際長度依款式決定。',
        shapes: [
          path('s7-outline', tuck.outline, 'structure', { transient: true, accent: 'indigo', duration: 2.0 }),
          ...tuck.darts.map((d, i) =>
            path(`s7-d${i}`, d.path, 'dart', {
              transient: true,
              accent: 'amber',
              delay: 1.6 + i * 0.4,
              duration: 0.8,
              fill: AMBER,
            }),
          ),
        ],
      },
      {
        id: 'step-8-seam',
        stepNumber: 8,
        title: '運用三：把褶子放進接縫線（預告）',
        formula: '剪接線通過 BP：袖襱 → BP → 腰線',
        action: '如果沿著一條線把衣片剪開，褶子的量就可以收進這條接縫。圖上的線從袖襱出發、通過 BP、一直到腰線，把前片分成「前中片」和「側片」兩塊。這就是公主線的基本想法：褶尖原本指向 BP 的褶子，被接縫取代了。',
        why: '兩塊布沿著線縫在一起，接縫的弧度就能做出胸部的立體，不需要另外車褶子。款式上也多了一條好看的縱向線條。',
        proTip: '公主線的詳細畫法在單元四的「公主線」那一課，這裡只是先認識概念：褶子可以消失在接縫裡。',
        shapes: [
          path('s8-seam', L(Parm, BP, P2), 'construction', { transient: true, accent: 'amber', dashArray: DASH, duration: 1.6 }),
          lab('s8-side', pt(mid(P1, BP).x - 1.5 * S, WL - 4 * S), '側片', 'middle', 1.4),
          lab('s8-center', pt((BP.x + TW) / 2, WL - 4 * S), '前中片', 'middle', 1.6),
        ],
      },
      {
        id: 'step-9-partial',
        stepNumber: 9,
        title: '運用四：只關一部分，袖襱留鬆份',
        formula: `轉動 ${fmt(Math.abs(part.angle))}°（= θ × 2/3），留下 ${fmt(theta - Math.abs(part.angle))}°`,
        action: `不一定要把舊褶全部關起來。這裡只轉 ${fmt(Math.abs(part.angle))}°，脇邊張開一個褶口 ${fmt(part.width)} cm。袖襱還剩一個小缺口，寬約 ${fmt(remain.width)} cm，不車成褶子，而是把袖襱弧線修順，缺口的量變成胸部的鬆份（袖襱略微放大，縫袖子時縮進去）。`,
        why: '全部轉走的話，衣服會很合身。留下一點量，胸部就多了一點活動的空間，穿起來比較輕鬆，適合寬鬆一點的襯衫或洋裝。',
        proTip: '留多少看布料和款式：彈性布、寬鬆款可以多留，硬挺的布料和合身款要少留。這裡取 1/3 是參考。袖襱變長之後，記得和袖山長度對一下。',
        shapes: [
          path('s9-outline', partOutline, 'structure', { transient: true, accent: 'indigo', duration: 2.2 }),
          path('s9-wave', wavyPath(remain.b, remain.a, 3, 0.2), 'dart', {
            transient: true,
            accent: 'amber',
            delay: 2.0,
            duration: 0.8,
          }),
          path('s9-dart', part.dartPath, 'dart', { transient: true, accent: 'amber', delay: 2.4, duration: 0.8, fill: AMBER }),
          text('s9-ease', pt(remain.a.x - 1.0 * S, remain.a.y - 1.2 * S), `鬆份 ${fmt(remain.width)} cm`, {
            anchor: 'end',
            accent: 'amber',
            weight: 'semibold',
            delay: 2.6,
          }),
        ],
      },
      {
        id: 'step-10-finish',
        stepNumber: 10,
        title: '完成：脇褶加腰褶的前片',
        formula: `檢查：θ₁ + θ₂ = ${fmt(theta)}°；褶線等長；袖襱圓順`,
        action: `最後把第一種做法的結果描成完成的外框：袖襱是一條連續的弧線，脇邊有一個褶、腰線上有一個褶。兩個褶口的角度各 ${fmt(theta / 2)}°，加起來就是原來的 ${fmt(theta)}°。其他四種運用都是同一個原理，只是改變角度的分配。`,
        why: '不管拆成幾個、變成抽褶還是放進接縫，胸部的立體量都來自同一個角度。記住這個守恆的原理，之後遇到任何款式的褶子變化，都可以自己推出做法。',
        proTip: '設計新款式時，先決定褶量要「藏」在哪裡，再決定要用褶子、抽褶、細褶還是接縫來表現。畫好之後一定要量袖襱、肩線、脇邊的長度，確認沒有被改到。',
        shapes: [
          path('s10-outline', split.outline, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 3.0 }),
          text('s10-label', pt((BP.x + TW) / 2 + 1.0, WL - 8 * S), '前片', {
            anchor: 'middle',
            size: 'lg',
            accent: 'slate',
            weight: 'semibold',
            delay: 3.0,
          }),
          text('s10-label2', pt((BP.x + TW) / 2 + 1.0, WL - 6 * S), '脇褶＋腰褶', {
            anchor: 'middle',
            size: 'sm',
            accent: 'slate',
            weight: 'semibold',
            delay: 3.2,
          }),
        ],
      },
    ],
  };
  // 只有最後完成的外框留著，其他示意線都在自己的步驟顯示
  draft.steps.slice(0, -1).forEach((st) =>
    st.shapes.forEach((sh) => {
      if (sh.kind === 'path') sh.transient = true;
    }),
  );
  return draft;
}

const lesson: LessonModule = {
  id: '3-5',
  paramKeys: ['B', 'BL', 'W'],
  build,
};

export default lesson;
