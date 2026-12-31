import type { LessonModule, PatternDraft } from '../types/pattern';
import { L, fmt, path, point, polygon, pt, text, translatePt, type Pt } from './kit';
import {
  FILL_A,
  FILL_I,
  buttonsAt,
  capAt,
  closed,
  crossX,
  dimH,
  dimV,
  dot,
  flatLayout,
  headLen,
  hemCurve,
  join,
  lastPt,
  makeGarment,
  makeSleeve,
  neckInfo,
  notchMark,
  numberSteps,
  pieceLabel,
  rev,
  sequence,
  shiftP,
  viewBoxFrom,
} from './_unit7a';
import { offsetByTans, polyLength, sampleSegs as sampleWithTans } from './_unit6a';

/**
 * 7-4 平領襯衫：平領（彼得潘領）+ 微澎袖（袖山抽褶）+ 前貼邊
 * 所有設計值（鬆份、領寬、肩端重疊量、抽褶量……）都是常用的參考值。
 */
const DROP = 1.5;
const EASE_SIDE = 1;
const BLOUSE_LEN = 12; // 衣長：腰圍線下
const RISE = 2; // 下襬脇邊翹起
const OVERLAP = 1.5; // 持出
const FACE_W = 5; // 前貼邊寬
const NECK_FACE = 3.5; // 領口貼邊寬
const COLLAR_OVERLAP = 2; // 領的肩端重疊量（同 6-7）
const COLLAR_W = 6; // 領寬（同 6-7）
const CAP_LIFT = 1.5; // 袖山加高
const CAP_EXTRA = 1; // 袖幅兩側各加（沿斜線）
const BELOW = 8; // 短袖：袖幅線（腋下）往下的袖下長
const GATHER = 7; // 抽褶範圍：袖山點兩側各 7 cm
const N_BTN = 6;

function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const gm = makeGarment(params, { drop: DROP, eB: EASE_SIDE, eF: EASE_SIDE, backClose: 0.5, frontClose: 2 / 3, ext: 0, spread: 0.5 });
  const { g, b, WL, p } = gm;
  const hemY = WL + BLOUSE_LEN;
  const E = gm.front.cfX + OVERLAP;
  const cutX = E + FACE_W; // 貼邊連裁時折份的布邊（這一課貼邊另裁，所以只用來畫輔助線）
  const UB = gm.back.U;
  const UF = gm.front.U;
  const fnpY = gm.front.fnp.y;

  /* ----- 身片 ----- */
  const hemB = hemCurve(pt(0, hemY), pt(UB.x, hemY), RISE);
  const sideB = [UB, lastPt(hemB)];
  const hemF = hemCurve(pt(E, hemY), pt(UF.x, hemY), RISE);
  const sideF = [UF, lastPt(hemF)];
  const sideLen = hemY - RISE - UB.y;
  const backOut = [...gm.back.neck, ...gm.back.shoulder.slice(1), ...gm.back.arm.slice(1), ...sideB.slice(1), ...rev(hemB).slice(1)];
  const frontOut = [...gm.front.neck, pt(E, fnpY), pt(E, hemY), ...hemF.slice(1), UF, ...rev(gm.front.arm).slice(1), gm.front.shoulder[0]];

  /* ----- 釦位 ----- */
  const y1 = fnpY + 1.5;
  const y6 = WL + 6;
  const btnGap = (y6 - y1) / (N_BTN - 1);
  const btnPts = Array.from({ length: N_BTN }, (_, i) => pt(gm.front.cfX, y1 + btnGap * i));

  /* ----- 貼邊 ----- */
  const fN = sampleWithTans(g.frontNeckCurve.map((s) => ({ p0: translatePt(s.p0, gm.dxF, 0), c1: translatePt(s.c1, gm.dxF, 0), c2: translatePt(s.c2, gm.dxF, 0), p1: translatePt(s.p1, gm.dxF, 0) })), 10);
  const fOff = offsetByTans(fN.pts, fN.tans, NECK_FACE);
  const xIn = E - FACE_W;
  const cutF = crossX(fOff, xIn);
  const fOffCut = cutF ? [...fOff.slice(0, cutF.idx + 1), cutF.pt] : fOff;
  const fYin = cutF ? cutF.pt.y : fnpY + NECK_FACE;
  const shDirF = (() => {
    const a = gm.front.shoulder[0];
    const c = gm.front.shoulder[1];
    const d = Math.hypot(c.x - a.x, c.y - a.y);
    return pt((c.x - a.x) / d, (c.y - a.y) / d);
  })();
  const q1f = pt(gm.front.shoulder[0].x + shDirF.x * 4, gm.front.shoulder[0].y + shDirF.y * 4);
  const frontFace = [
    gm.front.shoulder[0],
    ...gm.front.neck.slice(1),
    pt(E, fnpY),
    pt(E, hemY),
    pt(xIn, hemY),
    pt(xIn, fYin),
    ...rev(fOffCut).slice(1),
    q1f,
  ];
  const bN = sampleWithTans(g.backNeckCurve, 12);
  const bOff = offsetByTans(bN.pts, bN.tans, NECK_FACE);
  const shDirB = pt(Math.cos((18 * Math.PI) / 180), Math.sin((18 * Math.PI) / 180));
  const q1b = pt(g.backSNP.x + shDirB.x * 4, g.backSNP.y + shDirB.y * 4);
  const backFace = [...gm.back.neck, q1b, ...rev(bOff)];

  /* ----- 袖（微澎） ----- */
  const plain = makeSleeve(params, b, { len: 30 });
  const SLEEVE_LEN = Math.round(plain.capH + CAP_LIFT + BELOW); // 袖山點到袖口
  const probe = makeSleeve(params, b, { len: SLEEVE_LEN, capLift: CAP_LIFT, extra: CAP_EXTRA });
  const hemW = probe.fHalf + probe.bHalf - 4;
  const sl = makeSleeve(params, b, { len: SLEEVE_LEN, capLift: CAP_LIFT, extra: CAP_EXTRA, cuffW: hemW });
  const ox = E + 4 + 10 + sl.bHalf;
  const oy = 0;
  const slOut = sl.outline(ox, oy);
  const capTop = pt(ox, oy);
  const UBs = pt(ox + sl.UB.x, oy + sl.UB.y);
  const UFs = pt(ox + sl.UF.x, oy + sl.UF.y);
  const wB = pt(ox + sl.wristB.x, oy + sl.wristB.y);
  const wF = pt(ox + sl.wristF.x, oy + sl.wristF.y);
  const capPoly = join(rev(sl.capB), sl.capF).map((q) => pt(q.x + ox, q.y + oy));
  const plainPoly = join(rev(plain.capB), plain.capF).map((q) => pt(q.x + ox, q.y + oy));
  const gP1 = capAt(sl, -1, GATHER);
  const gP2 = capAt(sl, 1, GATHER);
  const gB = pt(gP1.x + ox, gP1.y + oy);
  const gF = pt(gP2.x + ox, gP2.y + oy);
  const zonePoly = [...rev(headLen(sl.capB, GATHER)), ...headLen(sl.capF, GATHER).slice(1)].map((q) => pt(q.x + ox, q.y + oy));
  const ahTotal = sl.ahF + sl.ahB;
  const gatherAmt = sl.ease;
  const gatherZone = 2 * GATHER;
  const gatherSewn = gatherZone - gatherAmt;

  /* ----- 平領（用 6-7 的做法，畫在最下面一排） ----- */
  const info = neckInfo(g);
  const N = info.total;
  const lay = flatLayout(g, COLLAR_OVERLAP, COLLAR_W);
  const lo = flatLayout(g, 0.5, COLLAR_W);
  const hi = flatLayout(g, 4, COLLAR_W);
  const allC = [...lay.polygon, ...lay.inner, lay.backSP, lay.frontSP, lay.frontSP0, ...lo.polygon, ...hi.polygon, ...lay.backPts];
  const cMinX = Math.min(...allC.map((q) => q.x));
  const cMinY = Math.min(...allC.map((q) => q.y));
  const cMaxX = Math.max(...allC.map((q) => q.x));
  const cMaxY = Math.max(...allC.map((q) => q.y));
  const cdx = 2 - cMinX;
  const cdy = hemY + 10 - cMinY;
  const cs = (q: Pt): Pt => pt(q.x + cdx, q.y + cdy);
  const csa = (a: Pt[]): Pt[] => shiftP(a, cdx, cdy);
  const snpC = cs(lay.snp);
  const f0 = sampleWithTans(g.frontNeckCurve, 14).pts.map((q) => cs(pt(q.x + lay.shift.x, q.y + lay.shift.y)));
  const frontNeckRot = csa(lay.frontPts);
  const collarPoly = csa(lay.polygon);
  const collarLen = polyLength(lay.outer);
  const loLen = polyLength(lo.outer);
  const hiLen = polyLength(hi.outer);
  const collarW = cMaxX - cMinX;
  const collarH = cMaxY - cMinY;

  /* ----- 貼邊與袖口等的位置 ----- */
  const fcX = ox + sl.fHalf + 8;
  const frontFaceP = shiftP(frontFace, fcX - Math.min(...frontFace.map((q) => q.x)), 0);
  const backFaceX = fcX + FACE_W + NECK_FACE + 6;
  const backFaceP = shiftP(backFace, backFaceX - Math.min(...backFace.map((q) => q.x)), 4);

  const viewBox = viewBoxFrom(
    [pt(-6, -9), pt(Math.max(fcX + FACE_W + 14, backFaceX + 16, cs(pt(cMaxX, cMaxY)).x + 4) + 3, Math.max(hemY + 6, cs(pt(cMaxX, cMaxY)).y) + 11)],
    0,
  );
  const k = viewBox.width / 63;

  const steps = numberSteps([
    {
      id: 'step-1-design',
      title: '先看款式、決定尺寸',
      formula: `成品胸圍 = B + 12 + 4 = ${fmt(p.B + 16)} cm；衣長 = 腰圍線下 ${BLOUSE_LEN} cm`,
      action: `這件是復古日常的平領襯衫：彼得潘式平領、前開釦、短袖、袖山微微抽褶。設計值（參考值）：成品胸圍 ${fmt(p.B + 16)} cm，衣長在腰圍線下 ${BLOUSE_LEN} cm（${fmt(hemY)} cm），領寬 ${COLLAR_W} cm，袖長 ${SLEEVE_LEN} cm（腋下往下 ${BELOW} cm）。`,
      why: '這一課的重點是兩個地方：平領要貼著肩膀躺平，袖山要有一點蓬度又不能太誇張。其他地方（衣身、袖襱）和 7-2 的襯衫一樣。所以先把整件衣服的尺寸定好，再專心處理這兩個重點。',
      proTip: '鬆份比 7-2 少一點（脇邊各加 1 cm），因為這一款比較像貼身的小可愛，不是寬大的男友襯衫。想要更寬鬆，把鬆份加大就可以。',
      shapes: sequence(
        [
          text('s1-t0', pt(fcX - 6, 3), '尺寸設定表（參考值）', { anchor: 'start', size: 'md', accent: 'slate', weight: 'semibold' }),
          text('s1-t1', pt(fcX - 6, 3 + 2.4 * k), `成品胸圍　B + 16 = ${fmt(p.B + 16)}`, { anchor: 'start', accent: 'indigo' }),
          text('s1-t2', pt(fcX - 6, 3 + 4.4 * k), `衣長　腰圍線下 ${BLOUSE_LEN} cm`, { anchor: 'start', accent: 'indigo' }),
          text('s1-t3', pt(fcX - 6, 3 + 6.4 * k), `領寬 ${COLLAR_W}　肩端重疊 ${COLLAR_OVERLAP}`, { anchor: 'start', accent: 'indigo' }),
          text('s1-t4', pt(fcX - 6, 3 + 8.4 * k), `袖下長 ${BELOW}　袖山加高 ${CAP_LIFT}`, { anchor: 'start', accent: 'indigo' }),
        ],
        0.1,
        0.5,
      ),
    },
    {
      id: 'step-2-body',
      title: '衣身：袖襱、脇邊、下襬',
      formula: `腋下點：胸圍線下 ${DROP} cm、脇邊外移 ${EASE_SIDE} cm；下襬 = 腰圍線下 ${BLOUSE_LEN} cm`,
      action: `腋下點往下 ${DROP} cm、往外 ${EASE_SIDE} cm，前後片都做。後肩褶關一半，剩下的量留在肩線當吃勢；前片胸褶關 2/3。脇邊垂直往下，下襬中央在腰圍線下 ${BLOUSE_LEN} cm（${fmt(hemY)} cm），脇邊翹起 ${RISE} cm。前後脇邊都是 ${fmt(sideLen)} cm。`,
      why: '衣身的畫法和 4-2、7-2 一樣：袖襱底稍微降低、脇邊加一點鬆份，手才抬得起來。衣長只到腰圍線下 12 cm，是刻意做短，可以搭裙子或高腰褲。',
      proTip: '前後的脇邊要一樣長，縫起來才不會一邊拉、一邊皺。下襬翹起的弧度，兩片也要一樣。',
      shapes: sequence(
        [
          path('s2-arm-b', L(...gm.back.arm), 'structure', { accent: 'indigo', duration: 1.2 }),
          path('s2-arm-f', L(...gm.front.arm), 'structure', { accent: 'indigo', duration: 1.2 }),
          dot('s2-ub', UB, ''),
          dot('s2-uf', UF, ''),
          path('s2-cb', L(g.A, pt(0, hemY)), 'structure', { accent: 'indigo', duration: 1 }),
          path('s2-side-b', L(...sideB), 'structure', { accent: 'indigo', duration: 0.9 }),
          path('s2-hem-b', L(...hemB), 'structure', { accent: 'indigo', duration: 1.1 }),
          path('s2-side-f', L(...sideF), 'structure', { accent: 'indigo', duration: 0.9 }),
          path('s2-hem-f', L(...hemF), 'structure', { accent: 'indigo', duration: 1.1 }),
          dimV('s2-len', -3, WL, hemY, `${BLOUSE_LEN}`, k, -1),
        ],
        0.1,
        0.5,
      ),
    },
    {
      id: 'step-3-front',
      title: '前端、前貼邊與釦位',
      formula: `前端 = 前中心外 ${OVERLAP} cm；貼邊寬 ${FACE_W} cm；${N_BTN} 顆釦，釦距 ${fmt(btnGap)} cm`,
      action: `前中心外 ${OVERLAP} cm 畫前端線，領圍線水平延伸到這條線。往內 ${FACE_W} cm 畫一條垂直線，是前貼邊的內緣。釦子在前中心線上，第一顆離領圍 1.5 cm（${fmt(y1)} cm），最後一顆在腰圍線下 6 cm（${fmt(y6)} cm），共 ${N_BTN} 顆，釦距 ${fmt(btnGap)} cm。`,
      why: '平領的領子前端剛好碰到前中心，第一顆釦子就在領子下面，所以離領圍很近。前端要用貼邊（一片裡布）包住，釦子和釦洞才有支撐，邊緣也不會變形。',
      proTip: '貼邊另外裁一片，用前片描下來，這樣前端和領圍的線一定完全一樣。釦距是等分的，太寬會露出內衣，太窄又擠。',
      shapes: sequence(
        [
          path('s3-cf', L(pt(gm.front.cfX, fnpY), pt(gm.front.cfX, hemY)), 'construction', { accent: 'indigo', duration: 0.9 }),
          path('s3-edge', L(pt(gm.front.cfX, fnpY), pt(E, fnpY), pt(E, hemY)), 'structure', { accent: 'indigo', duration: 1.2 }),
          path('s3-face', L(pt(xIn, hemY), pt(xIn, fYin)), 'structure', { accent: 'amber', dashArray: '0.35 0.35', duration: 1.2 }),
          ...buttonsAt('s3-btn', btnPts, 0.55, 0, 0.35),
          dimH('s3-d1', gm.front.cfX, E, hemY + 1.8, `${OVERLAP}`, k, { offset: { dx: 0, dy: 1.3 * k } }),
          dimH('s3-d2', xIn, E, hemY + 5.4, `${FACE_W}`, k),
        ],
        0.1,
        0.65,
      ),
    },
    {
      id: 'step-4-facing',
      title: '前貼邊與後領口貼邊',
      formula: `貼邊 = 前端寬 ${FACE_W} cm；領口寬 ${NECK_FACE} cm`,
      action: `前貼邊：沿著領圍線往下量 ${NECK_FACE} cm，畫一條和領圍平行的線，連到前端內緣的垂直線，再連到肩線上離 SNP 4 cm 的地方。後領口貼邊：沿後領圍往下 ${NECK_FACE} cm 畫平行線，連到肩線同樣的位置。貼邊都是從衣身描下來的，所以外緣和衣身完全一樣。`,
      why: '平領有領子夾在中間，領圍線靠貼邊把縫份包起來。貼邊太窄翻不住，會翹出來；太寬又會在衣服裡面顯得厚。3.5～5 cm 是常用的參考寬度。',
      proTip: '貼邊最好燙襯，領口才不會變形。貼邊的肩線要和衣身肩線一樣長，所以記得它只到離 SNP 4 cm 的位置，不要超過肩線的 1/2。',
      shapes: sequence(
        [
          path('s4-off', L(...fOffCut), 'structure', { accent: 'amber', dashArray: '0.35 0.35', duration: 1.4 }),
          path('s4-q1', L(q1f, fOffCut[0]), 'structure', { accent: 'amber', dashArray: '0.35 0.35', duration: 0.6 }),
          path('s4-fill', `${L(...frontFace)} Z`, 'dart', { fill: FILL_A, transient: true, accent: 'amber', duration: 1.2 }),
          path('s4-boff', L(...bOff), 'structure', { accent: 'amber', dashArray: '0.35 0.35', duration: 1.2 }),
          path('s4-bq', L(q1b, lastPt(bOff)), 'structure', { accent: 'amber', dashArray: '0.35 0.35', duration: 0.6 }),
          path('s4-bfill', `${L(...backFace)} Z`, 'dart', { fill: FILL_A, transient: true, accent: 'amber', duration: 1.2 }),
        ],
        0.1,
        0.8,
      ),
    },
    {
      id: 'step-5-collar-join',
      title: '平領：前後肩線靠攏',
      formula: `領圍線 = 後領圍 ${fmt(info.back)} + 前領圍 ${fmt(info.front)} = ${fmt(N)} cm`,
      action: `在下面的空白處畫領子。先畫後領圍，再把前領圍的 SNP 疊在後領圍的 SNP 上，壓住 SNP，把前片往後轉，讓前後肩線靠攏。這時領圍線連成一條弧線，長度是 ${fmt(N)} cm，和衣身領圍一樣。`,
      why: '平領是平貼在肩膀上的領子。肩線靠得越近，領圍線越圓，領子越貼著脖子。轉動不會改變領圍線的長度，所以領圍線一定和衣身領圍一樣長。',
      proTip: '這一步和 6-7 的做法完全一樣，是整片紙型繞著 SNP 轉。這裡不重複解釋，重點是接下來的「重疊量」。',
      shapes: sequence(
        [
          path('s5-back', L(...csa(lay.backPts)), 'structure', { accent: 'indigo', duration: 1.0 }),
          path('s5-front0', L(...f0), 'construction', { accent: 'indigo', transient: true, duration: 1.0 }),
          path('s5-front', L(...frontNeckRot), 'structure', {
            accent: 'indigo',
            duration: 1.6,
            motion: { kind: 'rotate', cx: snpC.x, cy: snpC.y, fromDeg: -lay.rotDeg },
          }),
          point('s5-snp', snpC, 'SNP', { accent: 'amber', labelOffset: { dx: -0.8 * k, dy: -0.8 * k }, anchor: 'end', delay: 1.2 }),
        ],
        0.1,
        0.9,
      ),
    },
    {
      id: 'step-6-collar-overlap',
      title: '平領：肩端重疊 2 cm',
      formula: `肩端（SP）相距約 ${fmt(lay.spGap)} cm，重疊量參考 1～3 cm`,
      action: `不要把肩線轉到完全重合，在肩端留 ${COLLAR_OVERLAP} cm 的重疊（前後肩端相距約 ${fmt(lay.spGap)} cm）。重疊量比較了三種：0.5 cm 領外緣長 ${fmt(loLen)} cm，領子比較平；2 cm 長 ${fmt(collarLen)} cm；4 cm 長 ${fmt(hiLen)} cm，領子會立起來。這一款要貼服，所以用 2 cm。`,
      why: '平領外緣比領圍線長。重疊越多，外緣越短，領子被「拉住」，就會微微立起來貼著脖子；重疊越少，領子越平，但肩膀處容易浮起。復古的小領子通常要服貼，所以不宜太立也不宜太平。',
      proTip: '重疊量是這件衣服最容易調整的地方。先用 2 cm 做，假縫在人台上看看：領子翹起來就多重疊一點，浮在肩膀上就少一點。',
      shapes: sequence(
        [
          path('s6-lo', L(...csa(lo.outer)), 'construction', { accent: 'indigo', transient: true, duration: 1.2 }),
          path('s6-hi', L(...csa(hi.outer)), 'construction', { accent: 'amber', transient: true, duration: 1.2 }),
          path('s6-wedge', polygon(snpC, cs(lay.backSP), cs(lay.frontSP)), 'dart', { transient: true, accent: 'amber', fill: FILL_A, duration: 1.0 }),
          text('s6-bsp', pt(cs(lay.backSP).x + 0.8 * k, cs(lay.backSP).y + 1.6 * k), '後 SP', { anchor: 'start', accent: 'indigo', weight: 'semibold' }),
          text('s6-fsp', pt(cs(lay.frontSP).x - 0.8 * k, cs(lay.frontSP).y - 0.8 * k), '前 SP', { anchor: 'end', accent: 'indigo', weight: 'semibold' }),
        ],
        0.1,
        0.9,
      ),
    },
    {
      id: 'step-7-collar',
      title: '平領：領寬與領嘴',
      formula: `領寬 ${COLLAR_W} cm（垂直於領圍線量）；前端圓角`,
      action: `沿領圍線往外，每一點垂直量 ${COLLAR_W} cm，連成領外緣。肩線重疊的地方，前後外緣會交叉，把交叉的部分剪掉，連成一條圓順的線。前中心這一端修成圓角（半徑約 2.5 cm）。領子在 SNP 做剪口，對衣身肩線。`,
      why: '領寬要一圈都一樣，所以每一點都要垂直領圍線去量。前端圓角是彼得潘領的特色，圓角也比較不會翹。',
      proTip: `領子是左右各一片，前中心分開。領寬 ${COLLAR_W} cm 是參考值，5 cm 比較小巧，7 cm 比較可愛。`,
      shapes: sequence(
        [
          path('s7-outer', L(...csa(lay.outer)), 'structure', { accent: 'indigo', strokeWidth: 1.2, duration: 1.8 }),
          path('s7-out', `${L(...collarPoly)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.2, fill: FILL_I, duration: 2.0 }),
          notchMark('s7-notch', snpC, pt(-lay.backTans[lay.backTans.length - 1].y, lay.backTans[lay.backTans.length - 1].x), 1.0),
          dimV('s7-w', cs(g.A).x - 1.6, cs(g.A).y, cs(g.A).y + COLLAR_W, `${COLLAR_W}`, k, -1),
        ],
        0.1,
        0.9,
      ),
    },
    {
      id: 'step-8-cap',
      title: '袖子：袖山加高、加寬',
      formula: `袖山高 = 一般 ${fmt(plain.capH)} + ${CAP_LIFT} = ${fmt(sl.capH)} cm`,
      action: `先照 7-2 的方法算新袖襱：AH 前 ${fmt(sl.ahF)} cm、後 ${fmt(sl.ahB)} cm，合計 ${fmt(ahTotal)} cm。微澎袖的袖山高比一般多 ${CAP_LIFT} cm，是 ${fmt(sl.capH)} cm；袖幅兩側的斜線各多 ${CAP_EXTRA} cm，袖幅變成 ${fmt(sl.fHalf + sl.bHalf)} cm。畫袖山曲線，量起來 ${fmt(sl.lenF + sl.lenB)} cm。`,
      why: '袖山加高，袖山上面才有蓬起來的空間；袖幅加寬，袖山曲線就變長，多出來的長度可以抽褶。一般的袖山曲線只比袖襱長 3 cm 左右，微澎袖多的量要靠抽褶收進去。',
      proTip: '袖山高每加 1 cm，袖子越蓬、手臂越不好抬高。1～2 cm 是「微」澎的範圍。更澎的袖子在 5-6 和 5-9。',
      shapes: sequence(
        [
          path('s8-ul', L(UBs, UFs), 'construction', { accent: 'indigo', duration: 0.9 }),
          path('s8-cl', L(pt(ox, oy - 1.5), pt(ox, oy + SLEEVE_LEN)), 'construction', { accent: 'indigo', duration: 0.9 }),
          dot('s8-top', capTop, '袖山點', { labelOffset: { dx: 0, dy: -1 * k } }),
          path('s8-plain', L(...plainPoly), 'construction', { accent: 'indigo', transient: true, duration: 1.2 }),
          path('s8-cap', L(...capPoly), 'structure', { accent: 'indigo', strokeWidth: 1.2, duration: 1.8 }),
          dimV('s8-h', ox - 1.6, oy, oy + sl.capH, fmt(sl.capH), k, -1),
        ],
        0.1,
        0.6,
      ),
    },
    {
      id: 'step-9-gather',
      title: '抽褶的起點與終點',
      formula: `抽褶量 = 袖山曲線 − AH = ${fmt(gatherAmt)} cm`,
      action: `在袖山曲線上，從袖山點往前、往後各量 ${GATHER} cm，做兩個記號，這中間 ${fmt(gatherZone)} cm 要抽褶。袖山曲線比 AH 多 ${fmt(gatherAmt)} cm，抽褶後這一段縮成約 ${fmt(gatherSewn)} cm，其餘地方和衣身一樣長，不抽褶。`,
      why: '抽褶只放在袖山頂上，肩膀才會像小泡泡一樣蓬起來；如果把量散到整條袖山曲線，會在腋下起皺，手臂也不好動。記號就是告訴縫的人：只有這一段要抽。',
      proTip: `抽褶範圍 ${GATHER} cm 是參考值。抽褶的時候，用大針距車兩道線，拉其中一條線，把布均勻縮到要的長度，再和袖襱對好縫合。`,
      shapes: sequence(
        [
          dot('s9-gb', gB, '抽褶起點', { labelOffset: { dx: -0.8 * k, dy: -0.9 * k }, anchor: 'end' }),
          dot('s9-gf', gF, '抽褶終點', { labelOffset: { dx: 0.8 * k, dy: -0.9 * k }, anchor: 'start' }),
          path('s9-zone', L(...zonePoly), 'structure', { accent: 'amber', strokeWidth: 1.6, duration: 1.2 }),
        ],
        0.1,
        0.8,
      ),
    },
    {
      id: 'step-10-hem',
      title: '袖口：短袖的袖長與袖口',
      formula: `袖長 ${SLEEVE_LEN} cm（腋下往下 ${BELOW} cm）；袖口寬 ${fmt(hemW)} cm`,
      action: `袖山點往下量 ${SLEEVE_LEN} cm（腋下往下 ${BELOW} cm）畫袖口線。兩邊袖下線從腋下點往內收，袖口寬 ${fmt(hemW)} cm（比袖幅窄 4 cm），再連到袖口。袖口折進去 2 cm 車縫，也可以套鬆緊帶，做成可愛的泡泡袖口。`,
      why: '袖子下面收窄，袖口才不會太鬆垮，蓬度會集中在上面。如果袖口和袖幅一樣寬，整隻袖子會像一個大筒子。',
      proTip: '袖口收多收少，決定袖子的輪廓。收得多，袖子像燈籠；收得少，袖子比較自然。這一課只做微澎，所以只收 4 cm。',
      shapes: sequence(
        [
          path('s10-under-b', L(UBs, wB), 'structure', { accent: 'indigo', duration: 0.9 }),
          path('s10-under-f', L(UFs, wF), 'structure', { accent: 'indigo', duration: 0.9 }),
          path('s10-wrist', L(wB, wF), 'structure', { accent: 'indigo', duration: 0.9 }),
          dimV('s10-d', ox + sl.fHalf + 2.5, oy, oy + SLEEVE_LEN, `${SLEEVE_LEN}`, k, 1),
          dimH('s10-w', wB.x, wF.x, wB.y + 1.8, fmt(hemW), k),
        ],
        0.1,
        0.7,
      ),
    },
    {
      id: 'step-11-check',
      title: '檢查縫線長度',
      formula: '縫在一起的邊，長度一樣（或知道差多少）',
      action: `脇邊：前後都是 ${fmt(sideLen)} cm。肩線：後肩比前肩長 ${fmt(b.shoulderEase)} cm（吃勢）。領子：領圍線 ${fmt(N)} cm，等於衣身領圍。袖子：袖山曲線 ${fmt(sl.lenF + sl.lenB)} cm、袖襱 ${fmt(ahTotal)} cm，差 ${fmt(gatherAmt)} cm，全部在 ${fmt(gatherZone)} cm 的抽褶範圍收掉。貼邊：外緣和衣身一樣長。`,
      why: '平領襯衫要檢查的重點是：領圍線和衣身領圍一樣長，袖山的抽褶量收得掉。檢查完才能裁布，不然縫到一半才發現對不起來，要整件拆掉重做。',
      proTip: '袖山曲線多出來的量如果超過 6 cm，抽褶會很明顯，要考慮減少袖山加高或袖幅加寬的量。',
      shapes: sequence(
        [
          path('s11-cap', L(...capPoly), 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true, duration: 1.2 }),
          path('s11-arm-b', L(...gm.back.arm), 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true, duration: 1 }),
          path('s11-arm-f', L(...gm.front.arm), 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true, duration: 1 }),
          path('s11-collar', L(...csa(lay.inner)), 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true, duration: 1.2 }),
        ],
        0.1,
        0.5,
      ),
    },
    {
      id: 'step-12-final',
      title: '完成：所有裁片',
      formula: '前片 ×2、後片 ×1、前貼邊 ×2、後領口貼邊 ×1、袖 ×2、領 ×2',
      action: '把每一片的外框描一次，標上名字。後片、後領口貼邊的後中心放在布的折雙上；前片左右各一片；領子左右各一片，要燙襯。',
      why: '裁片名稱和片數寫清楚，才不會少裁。布紋線要平行前後中心線；袖子的布紋線在袖中心。',
      proTip: '每一片要加縫份（一般 1 cm，下襬、袖口 2 cm）。這一課的圖沒有畫縫份。',
      shapes: [
        path('s12-front', `${L(...frontOut)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.0 }),
        path('s12-back', `${L(...backOut)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 1.5, duration: 2.0 }),
        path('s12-sleeve', `${L(...slOut)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 3.0, duration: 2.0 }),
        path('s12-ff', `${L(...frontFaceP)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 4.5, duration: 1.4 }),
        path('s12-bf', `${L(...backFaceP)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 5.2, duration: 1.0 }),
        path('s12-collar', `${L(...collarPoly)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 5.8, duration: 1.4 }),
        ...pieceLabel('s12-l1', pt((UF.x + E) / 2, g.bustLineY + 11), '前片', k, '×2', 6.4),
        ...pieceLabel('s12-l2', pt(UB.x / 2, g.bustLineY + 11), '後片', k, '×1（對折）', 6.5),
        ...pieceLabel('s12-l3', pt(ox, oy + SLEEVE_LEN + 2.6 * k), '袖', k, '×2', 6.6),
        ...pieceLabel('s12-l4', pt(fcX + 2.5, hemY + 4 * k), '前貼邊 ×2', k, undefined, 6.7),
        ...pieceLabel('s12-l5', pt(backFaceX + 6, Math.max(...backFaceP.map((q) => q.y)) + 3 * k), '後領口貼邊', k, '×1（對折）', 6.8),
        ...pieceLabel('s12-l6', pt(cs(pt(cMaxX, cMaxY)).x + 1 - collarW / 2, cs(pt(cMaxX, cMaxY)).y + 3.2 * k), '平領 ×2', k, undefined, 6.9),
      ],
    },
  ]);

  void collarH;
  void cutX;
  return {
    viewBox,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '成品胸圍', formula: 'B + 12 + 4 × 1', value: `${fmt(p.B + 16)} cm` },
      { label: '領圍線（平領）', formula: '後領圍 + 前領圍', value: `${fmt(N)} cm` },
      { label: '袖山高', formula: `一般袖山高 + ${CAP_LIFT}`, value: `${fmt(sl.capH)} cm` },
      { label: '抽褶量', formula: '袖山曲線 − AH', value: `${fmt(gatherAmt)} cm` },
    ],
    base: gm.base,
    steps,
  };
}

void closed;
void dimH;
void FILL_I;

const lesson: LessonModule = { id: '7-4', paramKeys: ['B', 'BL', 'W', 'SL'], build };
export default lesson;
