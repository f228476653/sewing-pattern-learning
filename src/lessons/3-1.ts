import type { LessonModule, PatternDraft, PatternShape } from '../types/pattern';
import {
  DASH,
  DASH_FINE,
  L,
  computeBodiceGeometry,
  degToRad,
  dim,
  fmt,
  lerp,
  path,
  pt,
  sloperUnderlay,
  text,
  type Pt,
} from './kit';
import { pointAlong, scaleOf, transferFront } from './_unit3';

/**
 * 3-1 關於褶子轉移：觀念課。
 * 用前片原型說明「褶子角度不變、位置可以換」，再示範兩種做法：剪開法、旋轉法。
 */
function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const g = computeBodiceGeometry(params);
  const { BP, G, sideX, bodyWidth: TW, bustLineY: yBL, bustDartUpper: U } = g;
  const WL = params.BL;
  const theta = g.bustDartAngle;

  // 六個可以放褶子的位置（都在前片外框上，由 BP 放射出去）
  const Pside = pt(sideX, yBL + 5);
  const Pshoulder = lerp(g.frontSNP, g.frontSP, 0.5);
  const Pneck = pointAlong(g.frontNeckCurve, 0.5);
  const Parm = pointAlong([{ p0: G, c1: G, c2: U, p1: U }], 0.5); // 原型褶子所在的袖襱
  const Pwaist = pt(BP.x, WL);
  const Pcf = pt(TW, yBL);

  const side = transferFront(g, Pside); // 剪開法示範（脇邊）
  const shoulder = transferFront(g, Pshoulder, { mode: 'upper' }); // 旋轉法示範（肩線）

  const minX = sideX - 16;
  const minY = g.frontTopY - 5;
  const vb = { minX, minY, width: TW - minX + 9, height: WL - minY + 5 };
  const S = scaleOf(vb.width);

  // 左上角的小圖：一塊圓形的布，剪掉一個缺口再合起來
  const fc = pt(minX + 8.5, g.frontTopY + 9);
  const fr = 6;
  const gapA = 90 + theta / 2; // 缺口朝下
  const fanPoint = (deg: number): Pt => pt(fc.x + fr * Math.cos(degToRad(deg)), fc.y + fr * Math.sin(degToRad(deg)));
  const f0 = fanPoint(90 + theta / 2);
  const f1 = fanPoint(90 - theta / 2);
  const fanOutline = `M ${fc.x.toFixed(2)} ${fc.y.toFixed(2)} L ${f0.x.toFixed(2)} ${f0.y.toFixed(2)} A ${fr} ${fr} 0 1 1 ${f1.x.toFixed(2)} ${f1.y.toFixed(2)} Z`;
  const gapTri = L(fc, f0, f1) + ' Z';
  void gapA;

  const rays: Array<{ key: string; name: string; P: Pt; lab: Pt; anchor: 'start' | 'middle' | 'end' }> = [
    { key: 'side', name: '脇邊', P: Pside, lab: pt(Pside.x - 0.9, Pside.y + 0.4), anchor: 'end' },
    { key: 'shoulder', name: '肩線', P: Pshoulder, lab: pt(Pshoulder.x, Pshoulder.y - 1.1), anchor: 'middle' },
    { key: 'neck', name: '領圍', P: Pneck, lab: pt(Pneck.x + 0.5, Pneck.y - 1.2), anchor: 'middle' },
    { key: 'arm', name: '袖襱', P: Parm, lab: pt(Parm.x - 0.9, Parm.y - 0.4), anchor: 'end' },
    { key: 'waist', name: '腰線／下襬', P: Pwaist, lab: pt(Pwaist.x, Pwaist.y + 2.0), anchor: 'middle' },
    { key: 'cf', name: '前中心', P: Pcf, lab: pt(Pcf.x + 0.9, Pcf.y + 0.4), anchor: 'start' },
  ];
  const raySlots: PatternShape[] = rays.flatMap((r, i) => [
    path(`s4-ray-${r.key}`, L(BP, r.P), 'construction', { accent: 'indigo', dashArray: DASH, delay: i * 0.5, duration: 0.7 }),
    text(`s4-lab-${r.key}`, r.lab, r.name, {
      anchor: r.anchor,
      accent: 'indigo',
      weight: 'semibold',
      delay: i * 0.5 + 0.5,
    }),
  ]);

  const cutEnd = lerp(Pside, BP, 1 - 0.5 / Math.hypot(Pside.x - BP.x, Pside.y - BP.y));

  const draft: PatternDraft = {
    viewBox: vb,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '胸褶角度', formula: 'B/4 − 2.5', value: `${fmt(theta)}°` },
      { label: '轉到脇邊的褶口', formula: '角度不變、離 BP 較遠', value: `${fmt(side.width)} cm` },
      { label: '轉到肩線的褶口', formula: '角度不變、離 BP 較近', value: `${fmt(shoulder.width)} cm` },
      { label: '褶尖後退', formula: '離 BP', value: '3 cm' },
    ],
    base: sloperUnderlay(g, { part: 'front' }),
    steps: [
      {
        id: 'step-1-why',
        stepNumber: 1,
        title: '為什麼衣服需要褶子',
        formula: '平面的布 + 褶子 = 立體的胸',
        action: '人的胸部是凸出來的，像一個圓錐。布是平的，直接蓋上去，BP 旁邊的布會多出一塊。把多出來的布收掉，就是褶子。看左邊的小圖：一塊圓形的布剪掉一個缺口再合起來，就變成立體的錐形。',
        why: '胸部凸出，所以 BP 到袖襱、脇邊之間的布要比腰部那一側長。不收掉多的量，布會浮起來、起皺。褶子就是把平面的布「收」成包住胸部的形狀。',
        proTip: '褶子的尖端一定指向胸部最高的地方，也就是 BP。所以不管褶子畫在哪裡，這條規則都不會變。',
        shapes: [
          path('s1-fan', fanOutline, 'structure', { accent: 'indigo', duration: 1.4 }),
          path('s1-fan-gap', gapTri, 'dart', { accent: 'amber', delay: 1.2, duration: 0.8, fill: 'rgba(217, 119, 6, 0.2)' }),
          text('s1-fan-label', pt(fc.x, fc.y + fr + 1.6), '缺口合起來 → 立體', {
            anchor: 'middle',
            accent: 'slate',
            weight: 'semibold',
            delay: 1.8,
          }),
          path('s1-dart', L(G, BP, U), 'dart', {
            accent: 'amber',
            delay: 2.0,
            duration: 1.0,
            fill: 'rgba(217, 119, 6, 0.16)',
          }),
        ],
      },
      {
        id: 'step-2-parts',
        stepNumber: 2,
        title: '褶子的兩個要素',
        formula: '胸褶角度 = (B/4 − 2.5)°　褶尖 = BP',
        action: `一個褶子有兩個要素。第一是褶尖，一定在 BP。第二是褶子的角度，也就是兩條褶線之間張開多大。原型的胸褶開在袖襱，角度是 ${fmt(theta)}°。`,
        why: '角度決定布被收掉多少。角度大，胸部凸得多；角度小，胸部比較平。這個角度是由胸圍算出來的，胸圍越大，角度越大。',
        proTip: '看褶子時，先找角度，不要先看寬度。褶口的寬度會隨著位置變，角度才是真正「收掉的量」。',
        shapes: [
          path('s2-dart', L(G, BP, U), 'dart', { accent: 'amber', duration: 0.8, fill: 'rgba(217, 119, 6, 0.2)' }),
          text('s2-tip', pt(BP.x + 0.8, BP.y + 1.6), '褶尖 = BP', { anchor: 'start', accent: 'amber', weight: 'semibold', delay: 0.6 }),
          text('s2-angle', pt(BP.x - 3.2 * S, BP.y - 4.2 * S), `角度 ${fmt(theta)}°`, {
            anchor: 'middle',
            accent: 'amber',
            weight: 'semibold',
            delay: 1.2,
          }),
        ],
      },
      {
        id: 'step-3-rule',
        stepNumber: 3,
        title: '規則：角度不變，位置可以換',
        formula: '轉移前後：褶尖 = BP、角度 = 不變',
        action: `把袖襱的褶子關起來，同樣大小的角度 ${fmt(theta)}° 就會在別的地方打開。圖上虛線是搬到脇邊以後的新褶，角度和原來一模一樣，只是位置不同。這就是褶子轉移。`,
        why: '胸部的立體量只看角度。角度沒變，包住胸部的效果就沒變。所以我們可以依款式，把褶子藏在脇邊、肩線或腰裡，穿起來的合身度一樣。',
        proTip: '新褶口的寬度會比原來寬或窄，這是正常的：離 BP 越遠，同樣的角度張得越寬。不要為了「寬度一樣」去改角度。',
        shapes: [
          path('s3-old', L(G, BP, U), 'dart', { accent: 'amber', duration: 0.8, fill: 'rgba(217, 119, 6, 0.12)' }),
          path('s3-new', L(side.P, side.tip, side.Pr), 'dart', {
            accent: 'indigo',
            dashArray: DASH,
            delay: 1.0,
            duration: 1.2,
          }),
          text('s3-same', pt(sideX - 1.5 * S, yBL + 10), `同樣是 ${fmt(theta)}°`, {
            anchor: 'end',
            accent: 'indigo',
            weight: 'semibold',
            delay: 2.0,
          }),
        ],
      },
      {
        id: 'step-4-places',
        stepNumber: 4,
        title: '褶子可以放在哪裡',
        formula: '從 BP 放射出去的每一條線，都可以是新褶線',
        action: '從 BP 向外畫線，線的另一端落在衣片外框上，那裡就可以放褶子。常見的位置有六個：脇邊、肩線、領圍、袖襱、腰線（下襬）和前中心。選哪一個看款式：想看不到褶子就放脇邊或袖襱，想有設計感可以放肩線或領圍。',
        why: '褶子藏在哪裡是設計的選擇，不是構造的限制。只要線通過 BP，新褶的作用就跟原來的胸褶一樣。',
        proTip: '褶線最好不要正好貼著外框的轉角。離轉角 2 cm 以上，縫起來的角度才會順。',
        shapes: raySlots,
      },
      {
        id: 'step-5-slash',
        stepNumber: 5,
        title: '方法一：剪開法（切展法）',
        formula: '沿新褶線剪到 BP 前，不要剪斷',
        action: `把原型描在另一張紙上。先畫出新褶線，這裡用脇邊：從 P 連到 BP。沿著這條線剪開，剪到離 BP 約 0.5 cm 就停，留一點點連著。圖上藍色這一片就是剪下來的、夾在新褶線和舊褶之間的那一片。`,
        why: '留一點點不剪斷，是為了讓這一片可以繞著 BP 轉動，不會滑走。BP 就是轉動的中心。',
        proTip: '剪開法最適合第一次練習：你可以親眼看到紙片轉過去，缺口張開來，很好懂。',
        shapes: [
          path('s5-new-line', L(Pside, BP), 'construction', { accent: 'indigo', dashArray: DASH, duration: 0.8 }),
          text('s5-p', pt(Pside.x - 0.7, Pside.y + 0.4), 'P', { anchor: 'end', accent: 'indigo', weight: 'semibold', delay: 0.3 }),
          path('s5-cut', L(Pside, cutEnd), 'construction', { accent: 'amber', dashArray: DASH_FINE, delay: 0.8, duration: 0.8 }),
          text('s5-cut-label', pt(sideX - 1.2 * S, yBL + 8.5), '沿線剪開', {
            anchor: 'end',
            accent: 'amber',
            weight: 'semibold',
            delay: 1.4,
          }),
          path('s5-piece', side.pieceBefore, 'dart', {
            transient: true,
            accent: 'indigo',
            delay: 1.2,
            duration: 1.2,
            fill: 'rgba(79, 70, 229, 0.12)',
          }),
        ],
      },
      {
        id: 'step-6-spread',
        stepNumber: 6,
        title: '把舊褶合起來，新褶就張開',
        formula: `轉動角度 = ${fmt(theta)}°，圓心 = BP`,
        action: `壓住 BP，把剪下來的這一片往上轉 ${fmt(theta)}°，直到袖襱的缺口合起來。同時脇邊的 P 點被帶上去，新褶線那裡張開一個缺口，寬約 ${fmt(side.width)} cm。把缺口兩邊描下來，就是新的脇褶。`,
        why: '舊褶合起來多少角度，新褶就張開多少角度。兩個角度完全相等，所以胸部的立體量不會變。',
        proTip: `剪開法的紙片會在新褶口留下一個三角形空白。這個空白的角度要和原來的胸褶角度一樣。可以量量看：約 ${fmt(side.width)} cm 寬。`,
        shapes: [
          path('s6-piece', side.pieceAfter, 'dart', {
            transient: true,
            accent: 'indigo',
            duration: 2.2,
            fill: 'rgba(79, 70, 229, 0.12)',
            motion: { kind: 'rotate', cx: BP.x, cy: BP.y, fromDeg: -side.angle },
          }),
          path('s6-dart', side.dartPath, 'dart', {
            accent: 'amber',
            delay: 2.4,
            duration: 1.0,
            fill: 'rgba(217, 119, 6, 0.18)',
          }),
          text('s6-pr', pt(side.Pr.x - 0.7, side.Pr.y - 0.3), "P'", { anchor: 'end', accent: 'indigo', weight: 'semibold', delay: 2.4 }),
          dim('s6-width', pt(sideX - 1.6, side.Pr.y), pt(sideX - 1.6, side.P.y), `${fmt(side.width)}`, {
            orientation: 'vertical',
            offset: { dx: -1.0, dy: 0 },
            accent: 'amber',
            delay: 2.8,
          }),
        ],
      },
      {
        id: 'step-7-pivot',
        stepNumber: 7,
        title: '方法二：旋轉法',
        formula: '固定下半，轉動上半；圓心 = BP',
        action: `旋轉法不用剪紙。把原型放在紙上，用錐子或大頭針壓住 BP。先描下不動的部分，再把原型繞 BP 轉 ${fmt(theta)}°，把轉過去的部分描完。這裡示範新褶放在肩線中點：轉動的是袖襱到肩線這一片，轉完以後，肩線上張開一個新褶口，寬約 ${fmt(shoulder.width)} cm。`,
        why: '旋轉法和剪開法的結果是一樣的，只是少了剪的動作。因為只有一個圓心 BP，每個點轉動的距離都由它離 BP 多遠決定，所以弧線長度和邊長都不會改變。',
        proTip: '旋轉法的重點是壓住 BP 不能移動。轉的時候如果原型滑動，描出來的袖襱和肩線長度就會不對。',
        shapes: [
          path('s7-line', L(Pshoulder, BP), 'construction', { accent: 'indigo', dashArray: DASH, duration: 0.8 }),
          text('s7-p', pt(Pshoulder.x, Pshoulder.y - 0.9), 'P', { anchor: 'middle', accent: 'indigo', weight: 'semibold', delay: 0.3 }),
          path('s7-piece', shoulder.pieceAfter, 'dart', {
            transient: true,
            accent: 'indigo',
            delay: 0.8,
            duration: 2.2,
            fill: 'rgba(79, 70, 229, 0.12)',
            motion: { kind: 'rotate', cx: BP.x, cy: BP.y, fromDeg: -shoulder.angle },
          }),
          path('s7-dart', shoulder.dartPath, 'dart', {
            accent: 'amber',
            delay: 3.0,
            duration: 1.0,
            fill: 'rgba(217, 119, 6, 0.18)',
          }),
          text('s7-pr', pt(shoulder.Pr.x - 0.8, shoulder.Pr.y + 0.6), "P'", { anchor: 'end', accent: 'indigo', weight: 'semibold', delay: 3.0 }),
        ],
      },
      {
        id: 'step-8-summary',
        stepNumber: 8,
        title: '完成：記住這四件事',
        formula: '褶尖 = BP　角度不變　圓心 = BP　褶尖後退 2～3 cm',
        action: `一，褶尖永遠在 BP。二，角度不變：這裡是 ${fmt(theta)}°。三，轉動的圓心是 BP。四，真正車縫時，褶尖要從 BP 退後 2～3 cm。圖上是把褶子轉到脇邊的結果，兩條褶線一樣長。接下來幾課，會一個位置一個位置練習。`,
        why: '兩條褶線之後要縫在一起，所以一定一樣長，這是檢查有沒有畫對的簡單方法。如果褶尖直接車到 BP，胸部最高的地方會出現尖角，所以要退後一點。',
        proTip: '轉移完成之後，記得檢查三件事：褶線等長、袖襱（或其他邊）弧線長度沒變、外框修順。',
        shapes: [
          path(
            's8-outline',
            side.outline,
            'structure',
            { accent: 'indigo', strokeWidth: 1.4, duration: 3.0 },
          ),
          text('s8-label', pt((sideX + TW) / 2 + 2, (yBL + WL) / 2 + 4), '前片（脇褶）', {
            anchor: 'middle',
            size: 'lg',
            accent: 'slate',
            weight: 'semibold',
            delay: 3.0,
          }),
        ],
      },
    ],
  };
  // 除了最後一步的完成外框，其他步驟的線都只是示意，下一步就收掉
  draft.steps.slice(0, -1).forEach((st) =>
    st.shapes.forEach((sh) => {
      if (sh.kind === 'path') sh.transient = true;
    }),
  );
  return draft;
}

const lesson: LessonModule = {
  id: '3-1',
  paramKeys: ['B', 'BL', 'W'],
  build,
};

export default lesson;
