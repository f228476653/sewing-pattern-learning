import type { LessonModule, PatternDraft } from '../types/pattern';
import { DASH, DASH_FINE, L, arc, dim, fmt, path, point, polygon, pt, text } from './kit';
import {
  CUFF_HALF,
  LIFT,
  baseShapes,
  dolmanOutline,
  flapPoly,
  label,
  makeCtx,
  makeFlap,
  solveFrontFlap,
  stag,
  underarmAngle,
  screenAngle,
} from './_unit5c';

/**
 * 5-17 連袖的構成與製圖法：把袖子接在肩點上，一片剪裁。
 * 後片擺上排、前片擺下排，袖子從肩點往外伸出去。
 */
const ALPHA = 25; // 後袖角度（參考值）
const DROP = 2; // 腋下點下降量（參考值）

function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const c = makeCtx(params, { alphaMin: 10, alphaMax: 28, hw: 13 });
  const { g, SL, back: B, front: F, k } = c;
  const Qb = c.sideAt('back', DROP);
  const Qf = c.sideAt('front', DROP);
  const fb = makeFlap(B, SL, ALPHA, CUFF_HALF, Qb);
  const ff = solveFrontFlap(fb, F, SL, CUFF_HALF, Qf);
  const phiB = underarmAngle(fb);
  const sideVecF = pt(0, 1); // 前片脇褶縫起來後，脇邊線是垂直的
  const phiF = underarmAngle(ff, sideVecF);

  // 三種候選角度（後片）下的腋下夾角
  const cand = [15, 25, 35].map((a) => {
    const f = makeFlap(B, SL, a, CUFF_HALF, Qb);
    return { a, f, phi: underarmAngle(f) };
  });

  const outB = dolmanOutline(B, fb);
  const outF = dolmanOutline(F, ff);

  const kk = (n: number) => n * k;
  const startDeg = 75; // 袖子一開始「垂在身邊」的角度

  const steps: PatternDraft['steps'] = [
    {
      id: 'step-1-prepare',
      stepNumber: 1,
      title: '準備前後片原型',
      formula: '前片胸褶先轉到脇邊（做法同 3-2）',
      action: `把後片原型放在上面，前片原型放在下面，中間留出很大的空位，袖子才有地方伸出去。前片的胸褶已經轉到脇邊，所以前片袖襱上沒有褶子。`,
      why: '連袖是把袖子直接接在身片的肩點上，一起剪成一片。袖襱上如果還有胸褶，袖子接上去會被褶子頂開，所以一定要先把它轉走。',
      proTip: '連袖的版面會很寬。前後片分開畫是正常的做法，等畫完再靠肩線和脇邊把兩片對起來。',
      shapes: stag([
        label('s1-back', B.T(pt(g.backWidth / 2 + 2, g.bustLineY + 9)), '後片', 'indigo', 'middle', 'lg'),
        label('s1-front', F.T(pt(g.sideX + (g.bodyWidth - g.sideX) / 2 + 2, g.bustLineY + 14)), '前片', 'indigo', 'middle', 'lg'),
        path('s1-dart', polygon(F.T(c.PRot), F.T(c.tip), F.T(c.P)), 'dart', {
          accent: 'amber',
          fill: 'rgba(217, 119, 6, 0.18)',
          duration: 1,
        }),
        label('s1-dart-label', F.T(pt(g.sideX - 1, c.P.y + 4)), '脇褶（胸褶轉來的）', 'amber', 'end'),
      ]),
    },
    {
      id: 'step-2-lift',
      stepNumber: 2,
      title: '把肩點抬高 1 cm',
      formula: `肩線以 SNP 為中心往上轉，SP 抬高 ${LIFT} cm`,
      action: `以 SNP 為中心，把肩線往上轉，讓肩點抬高 ${LIFT} cm（肩線長度不變）。後片抬高後的肩點叫 SP′，肩線斜度從 18° 變成約 ${fmt(B.shoulderDeg)}°；前片從 22° 變成約 ${fmt(F.shoulderDeg)}°。`,
      why: '袖子接在肩點上以後，手臂的重量會把肩點往下拉。事先抬高一點點，穿起來肩線才不會往下垂、也不會在肩頭出現斜皺。',
      proTip: `抬高 ${LIFT} cm 是常用的參考值，布料軟、袖子重的款式可以多抬一點（1～1.5 cm）。後肩褶先留在原位，不用管它。`,
      shapes: stag([
        path('s2-b-line', L(B.T(B.SNP), B.T(B.SPl)), 'structure', { accent: 'indigo', duration: 1 }),
        point('s2-b-sp', B.T(B.SPl), "SP′", { labelOffset: { dx: 0.8, dy: -1.8 }, anchor: 'start', accent: 'amber' }),
        dim('s2-b-dim', B.T(pt(B.SPl.x, B.SP.y)), B.T(B.SPl), `${LIFT}`, {
          orientation: 'vertical',
          offset: { dx: kk(1.4), dy: 0 },
          accent: 'amber',
        }),
        path('s2-f-line', L(F.T(F.SNP), F.T(F.SPl)), 'structure', { accent: 'indigo', duration: 1 }),
        point('s2-f-sp', F.T(F.SPl), "SP′", { labelOffset: { dx: -0.8, dy: -1.8 }, anchor: 'end', accent: 'amber' }),
        dim('s2-f-dim', F.T(pt(F.SPl.x, F.SP.y)), F.T(F.SPl), `${LIFT}`, {
          orientation: 'vertical',
          offset: { dx: -kk(1.4), dy: 0 },
          accent: 'amber',
        }),
      ], 0.5),
    },
    {
      id: 'step-3-angle',
      stepNumber: 3,
      title: '決定袖子的角度',
      formula: '袖中心線 = 從 SP′ 往外下方，與水平線夾 α 度',
      action: `從 SP′ 畫一條水平線，再畫三條不同角度的線：15°、25°、35°。這一課先選 ${ALPHA}°當後袖角度。角度越小，袖子越平，手臂容易抬高，但手放下時腋下布會堆起來；角度越大，腋下越服貼，但手臂比較抬不高。`,
      why: '連袖沒有袖襱的接縫，手臂抬起來的時候是靠整片布去拉。袖子越接近水平，手臂抬起來的空間越大；袖子越往下垂，手放下的樣子越好看。每一種款式都是在這兩件事中取平衡。',
      proTip: '常用參考：和服袖（連袖中最寬鬆的一種）約 0～10°，一般連袖約 15～30°，比較合身的連袖約 30° 以上。這些都是設計值，不是固定公式。',
      shapes: stag([
        path('s3-h', L(B.T(B.SPl), B.T(pt(B.SPl.x + SL * 0.62, B.SPl.y))), 'construction', { dashArray: DASH_FINE }),
        ...cand.flatMap(({ a, f, phi }) => {
          const end = f.loc(SL * 0.6, 0);
          const main = a === ALPHA;
          return [
            path(`s3-axis-${a}`, L(B.T(f.O), B.T(end)), main ? 'structure' : 'construction', {
              accent: main ? 'indigo' : undefined,
              dashArray: main ? undefined : DASH,
              duration: 0.9,
            }),
            text(`s3-lbl-${a}`, B.T(pt(end.x + 1.2, end.y + 0.8)), `${a}°（夾角 ${fmt(phi, 0)}°）`, {
              anchor: 'start',
              size: 'sm',
              accent: main ? 'amber' : 'slate',
              weight: 'semibold',
            }),
          ];
        }),
      ], 0.45),
    },
    {
      id: 'step-4-swing',
      stepNumber: 4,
      title: '把袖子轉到肩點上',
      formula: `袖子的上緣 = 肩線的延長，長度 = 袖長 ${fmt(SL)} cm`,
      action: `想像把袖子原型垂在身旁，袖山點對準 SP′。以 SP′ 為圓心，把袖子往外轉到 ${ALPHA}°。袖子的上緣就是肩線的延長，從 SP′ 往外量 ${fmt(SL)} cm 就是袖口的上角 C0。`,
      why: '這樣袖子和身片就連成一片，肩線一路順著手臂往下，中間沒有袖襱的接縫。袖長一定要從肩點算起，量法和一般袖子一樣。',
      proTip: '塗色的那一塊是袖子和身片重疊的地方。重疊越多，表示袖子越貼著身體；後面會用「腋下點」把多出來的部分修掉。',
      shapes: [
        path('s4-axis', L(B.T(fb.O), B.T(fb.C0)), 'structure', { accent: 'indigo', delay: 2.4, duration: 0.8 }),
        path('s4-flap', flapPoly({ ...fb, O: B.T(fb.O), C0: B.T(fb.C0), C: B.T(fb.C), Q: B.T(fb.Q) }), 'dart', {
          transient: true,
          accent: 'indigo',
          fill: 'rgba(79, 70, 229, 0.12)',
          duration: 2,
          motion: { kind: 'rotate', cx: B.T(fb.O).x, cy: B.T(fb.O).y, fromDeg: startDeg - ALPHA },
        }),
        point('s4-c0', B.T(fb.C0), 'C0', { labelOffset: { dx: 0.5, dy: -0.9 }, anchor: 'start', accent: 'amber', delay: 2.8 }),
        dim('s4-sl', B.T(fb.O), B.T(fb.C0), `袖長 ${fmt(SL)}`, {
          orientation: 'aligned',
          offset: { dx: 0, dy: -kk(4) },
          accent: 'amber',
          delay: 2.8,
        }),
      ],
    },
    {
      id: 'step-5-underarm',
      stepNumber: 5,
      title: '腋下點往下降',
      formula: `Q = 腋下點往下 ${DROP} cm（脇邊線上）`,
      action: `在脇邊線上，從原本的腋下點 U 往下量 ${DROP} cm，做記號 Q。袖子的下緣之後會連到 Q。`,
      why: '袖子接成一片以後，手臂抬起來時會把腋下的布往上拉。腋下點先降低一點，等於多留一些布，手舉起來衣服才不會跟著被拉高。',
      proTip: `降低 ${DROP} cm 是常用的參考值，一般 1.5～3 cm。降越多越寬鬆，也越容易在腋下出現皺紋。前後片降的量要一樣，脇邊縫起來才會一樣長。`,
      shapes: stag([
        point('s5-u', B.T(B.U), 'U', { labelOffset: { dx: -0.7, dy: -0.5 }, anchor: 'end' }),
        path('s5-side', L(B.T(B.U), B.T(Qb)), 'structure', { accent: 'indigo', duration: 0.7 }),
        point('s5-q', B.T(Qb), 'Q', { labelOffset: { dx: -0.7, dy: 0.9 }, anchor: 'end', accent: 'amber' }),
        dim('s5-dim', B.T(pt(B.U.x - 2.6, B.U.y)), B.T(pt(B.U.x - 2.6, Qb.y)), `${DROP}`, {
          orientation: 'vertical',
          offset: { dx: -kk(1.2), dy: 0 },
          accent: 'amber',
        }),
      ], 0.5),
    },
    {
      id: 'step-6-cuff',
      stepNumber: 6,
      title: '袖口和袖下線',
      formula: `袖口半寬 ${CUFF_HALF} cm；袖下線 = 袖口下角 C 連到 Q`,
      action: `從袖口上角 C0，垂直袖中心線往下量 ${CUFF_HALF} cm 得到 C，這是後半邊袖口的寬度（整個袖口 ${CUFF_HALF * 2} cm）。再把 C 連到 Q，就是袖下線，長度約 ${fmt(fb.ulen)} cm。`,
      why: '袖口要比手掌大，手才伸得出去，所以袖口寬不能太小；但連袖整片都比較寬鬆，袖口通常也比一般袖子稍大一點。從寬的袖口連到腋下，袖子自然就由寬變窄。',
      proTip: `袖口 ${CUFF_HALF * 2} cm 是參考值（一般 22～26 cm）。想要袖口收小，就把 C 往 C0 靠近，但袖下線的長度要記得重新量。`,
      shapes: stag([
        path('s6-cuff', L(B.T(fb.C0), B.T(fb.C)), 'structure', { accent: 'indigo', duration: 0.7 }),
        point('s6-c', B.T(fb.C), 'C', { labelOffset: { dx: 0.5, dy: 0.9 }, anchor: 'start', accent: 'amber' }),
        dim('s6-cuff-dim', B.T(fb.C0), B.T(fb.C), `${CUFF_HALF}`, {
          orientation: 'aligned',
          offset: { dx: kk(1.5), dy: 0 },
          accent: 'amber',
        }),
        path('s6-under', L(B.T(fb.C), B.T(fb.Q)), 'structure', { accent: 'indigo', duration: 1.2 }),
        dim('s6-under-dim', B.T(fb.C), B.T(fb.Q), `${fmt(fb.ulen)}`, {
          orientation: 'aligned',
          offset: { dx: 0, dy: kk(1.8) },
          accent: 'amber',
        }),
      ], 0.6),
    },
    {
      id: 'step-7-front',
      stepNumber: 7,
      title: '前片：找出前袖的角度',
      formula: '前袖下線長 = 後袖下線長',
      action: `前片用同樣的方法：SP′ 往外量袖長 ${fmt(SL)} cm，袖口半寬 ${CUFF_HALF} cm，腋下點也降 ${DROP} cm 得到 Q。因為前片的肩點離脇邊比較遠，而且腋下點因為胸褶轉移而比較高，角度如果和後片一樣，前袖下線會比較短。所以要把前袖角度調成約 ${fmt(ff.alpha)}°，讓前袖下線也是 ${fmt(ff.ulen)} cm。`,
      why: '前後袖下線以後要縫在一起，一定要一樣長，不然縫起來一邊會多、一邊會少，袖子就會歪向一邊。「前後連袖弧長一致化」指的就是這件事。',
      proTip: '調角度的方法：先用同一個角度畫出來，量兩條袖下線，短的那一邊就把角度改小一點再量一次，直到兩條一樣長為止。',
      shapes: stag([
        path('s7-axis', L(F.T(ff.O), F.T(ff.C0)), 'structure', { accent: 'indigo', duration: 1 }),
        point('s7-c0', F.T(ff.C0), 'C0', { labelOffset: { dx: -0.5, dy: -0.9 }, anchor: 'end', accent: 'amber' }),
        path('s7-cuff', L(F.T(ff.C0), F.T(ff.C)), 'structure', { accent: 'indigo', duration: 0.7 }),
        point('s7-c', F.T(ff.C), 'C', { labelOffset: { dx: -0.5, dy: 0.9 }, anchor: 'end', accent: 'amber' }),
        path('s7-side', L(F.T(F.U), F.T(Qf)), 'structure', { accent: 'indigo', duration: 0.6 }),
        point('s7-q', F.T(Qf), 'Q', { labelOffset: { dx: 0.7, dy: 0.9 }, anchor: 'start', accent: 'amber' }),
        path('s7-under', L(F.T(ff.C), F.T(Qf)), 'structure', { accent: 'indigo', duration: 1.2 }),
        text('s7-alpha', F.T(pt(ff.O.x - 16, ff.O.y + 8)), `前袖角度 ${fmt(ff.alpha)}°`, {
          anchor: 'middle',
          accent: 'amber',
          weight: 'semibold',
        }),
      ], 0.55),
    },
    {
      id: 'step-8-check',
      stepNumber: 8,
      title: '檢查要縫在一起的邊',
      formula: '袖上緣、袖下線、脇邊：前後要一樣長',
      action: `檢查三組要縫在一起的邊：袖子上緣前後都是 ${fmt(SL)} cm；袖下線前後都是 ${fmt(fb.ulen)} cm；脇邊線從 Q 到腰圍，前後也相等（前片把脇褶縫起來之後和後片一樣長）。有差的話就回頭調角度。`,
      why: '連袖整件衣服只靠這幾條縫連在一起，沒有袖襱可以用吃勢去補長度。長度只要差 1 cm，穿起來就會在那條縫旁邊起皺。',
      proTip: `肩線要特別注意：後肩線本來就比前肩線長 ${fmt(g.shoulderDartWidth)} cm（就是後肩褶的量）。縫肩線和袖上緣時，後片要把這 ${fmt(g.shoulderDartWidth)} cm 縮縫進去（吃勢），不能把前片拉長去配。`,
      shapes: stag([
        dim('s8-b-top', B.T(fb.O), B.T(fb.C0), `${fmt(SL)}`, { orientation: 'aligned', offset: { dx: kk(1.2), dy: -kk(2.2) }, accent: 'amber' }),
        dim('s8-b-under', B.T(fb.C), B.T(fb.Q), `${fmt(fb.ulen)}`, { orientation: 'aligned', offset: { dx: 0, dy: kk(1.8) }, accent: 'amber' }),
        dim('s8-f-top', F.T(ff.O), F.T(ff.C0), `${fmt(SL)}`, { orientation: 'aligned', offset: { dx: -kk(1.2), dy: -kk(2.2) }, accent: 'amber' }),
        dim('s8-f-under', F.T(ff.C), F.T(Qf), `${fmt(ff.ulen)}`, { orientation: 'aligned', offset: { dx: 0, dy: kk(1.8) }, accent: 'amber' }),
      ], 0.4),
    },
    {
      id: 'step-9-wrinkle',
      stepNumber: 9,
      title: '腋下夾角：皺紋從哪裡來',
      formula: '腋下夾角 = 袖下線與脇邊線（垂直）的夾角',
      action: `看後片的 Q 點：脇邊線垂直往下，袖下線往外斜，兩條線的夾角約 ${fmt(phiB)}°（前片約 ${fmt(phiF)}°，前片的脇褶縫起來後脇邊線也是垂直的）。手臂放下來的時候，這個夾角會被壓到接近 0°，多出來的布就變成腋下的皺紋。`,
      why: `夾角越大，手放下時要擠掉的布越多，皺紋越明顯；夾角越小，布越服貼，但手臂就抬不高。袖角度從 15° 加到 35°，夾角會從約 ${fmt(cand[0].phi, 0)}° 縮到約 ${fmt(cand[2].phi, 0)}°，這就是角度和皺紋互相取捨的數字。`,
      proTip: '想少一點腋下皺紋，可以加大袖角度、或把 Q 點升高；想要手臂活動方便，就反過來。更進一步的解法是在腋下加剪接或襠片，下一課會教。',
      shapes: stag([
        path('s9-side', L(B.T(Qb), B.T(pt(Qb.x, Qb.y + 14))), 'construction', { accent: 'amber', dashArray: DASH }),
        path(
          's9-arc',
          arc(B.T(Qb), 7, 90, screenAngle(Qb, fb.C)),
          'dimension',
          { accent: 'amber', isSymbol: true },
        ),
        text('s9-phi-b', B.T(pt(Qb.x + 8, Qb.y + 8)), `${fmt(phiB, 0)}°`, { anchor: 'start', accent: 'amber', weight: 'semibold' }),
        path('s9-f-side', L(F.T(Qf), F.T(pt(Qf.x + sideVecF.x * 14, Qf.y + sideVecF.y * 14))), 'construction', { accent: 'amber', dashArray: DASH }),
        path(
          's9-f-arc',
          arc(F.T(Qf), 7, screenAngle(Qf, pt(Qf.x + sideVecF.x, Qf.y + sideVecF.y)), screenAngle(Qf, ff.C)),
          'dimension',
          { accent: 'amber', isSymbol: true },
        ),
        text('s9-phi-f', F.T(pt(Qf.x - 9, Qf.y + 5.5)), `${fmt(phiF, 0)}°`, { anchor: 'end', accent: 'amber', weight: 'semibold' }),
      ], 0.5),
    },
    {
      id: 'step-10-finish',
      stepNumber: 10,
      title: '完成：連袖的前後片',
      formula: '外框 = 領圍 → 肩線 → 袖上緣 → 袖口 → 袖下線 → 脇邊 → 腰圍',
      action: `把外框描一次：從領圍、肩線、袖上緣一路畫到袖口，再沿著袖下線回到 Q，最後下到腰圍。在 SP′ 和 Q 兩個轉角各修成圓角（約 3～4 cm 的小弧線），穿起來才不會有尖角頂住身體。`,
      why: '轉角修圓是因為布料沒有辦法在一個點上折得很尖，尖角那裡會被拉緊、出現放射狀的皺紋。弧線讓力量分散，外觀也比較自然。',
      proTip: '剪裁時肩線與袖上緣要接在一起剪，不要在 SP′ 處剪斷。縫份、布紋方向：布紋線放在袖中心線的方向，或沿著肩線的延長畫。',
      shapes: [
        path('s10-back', outB, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 3 }),
        path('s10-front', outF, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 3, delay: 1 }),
        text('s10-b-name', B.T(pt(g.backWidth / 2 + 3, g.bustLineY + 8)), '後身片（連袖）', {
          anchor: 'middle',
          size: 'lg',
          accent: 'slate',
          weight: 'semibold',
          delay: 3.5,
        }),
        text('s10-f-name', F.T(pt(g.sideX + (g.bodyWidth - g.sideX) / 2 + 2, g.bustLineY + 14)), '前身片（連袖）', {
          anchor: 'middle',
          size: 'lg',
          accent: 'slate',
          weight: 'semibold',
          delay: 4,
        }),
      ],
    },
  ];

  return {
    viewBox: c.viewBox,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '肩點抬高', formula: '參考值', value: `${LIFT} cm` },
      { label: '後袖角度 ／ 前袖角度', formula: '後：設計值；前：讓袖下線等長', value: `${fmt(fb.alpha, 0)}° ／ ${fmt(ff.alpha)}°` },
      { label: '腋下點下降', formula: '參考值 1.5～3 cm', value: `${DROP} cm` },
      { label: '袖下線長（前＝後）', formula: 'C 到 Q', value: `${fmt(fb.ulen)} cm` },
    ],
    base: baseShapes(c),
    steps,
  };
}

const lesson: LessonModule = { id: '5-17', paramKeys: ['B', 'BL', 'W', 'SL'], build };
export default lesson;
