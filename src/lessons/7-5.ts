import type { LessonModule, PatternDraft } from '../types/pattern';
import { DASH, L, dim, fmt, path, pt, text } from './kit';
import {
  FILL_A,
  FILL_I,
  bandOutline,
  buttonsAt,
  closed,
  dimH,
  dimV,
  dot,
  hemCurve,
  join,
  lastPt,
  makeBand,
  makeGarment,
  makeSleeve,
  neckInfo,
  notchMark,
  numberSteps,
  pieceLabel,
  rev,
  sequence,
  shiftP,
  splitAtY,
  viewBoxFrom,
} from './_unit7a';

/**
 * 7-5 襯衫領襯衫：台領 + 上領（兩片領）、前立、後育克、後中心活褶、圓弧下襬、長袖
 * 設計值（鬆份、褶量、領高、釦距……）都是常用的參考值。
 */
const DROP = 2;
const EASE_SIDE = 1.5;
const SHIRT_LEN = 20;
const RISE = 4.5; // 圓弧下襬：脇邊翹起
const OVERLAP = 1.5;
const BAND = 3;
const FOLD = 4;
const PLEAT = 2; // 後中心活褶：半片往外加（左右合計 4 cm，摺成寬 2 cm 的盒形褶）
// 領（同 6-6）
const SB = 3; // 台領後中心高
const SF = 2.5; // 台領前端高
const BAND_RISE = 1.5;
const FB = SB + 1; // 上領後中心寬
const FF = 6; // 上領前端寬
const FALL_RISE = 2;
const TIP = 1.5;
// 袖
const CUFF_LEN = 22;
const CUFF_H = 5.5;
const PLEAT_CUFF = 4;
const SLIT = 10;
const N_BTN = 5;

function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const gm = makeGarment(params, { drop: DROP, eB: EASE_SIDE, eF: EASE_SIDE, backClose: 0.7, frontClose: 2 / 3, ext: 0, spread: 0.5 });
  const { g, b, WL, p } = gm;
  const hemY = WL + SHIRT_LEN;
  const yokeY = g.E.y;
  const E = gm.front.cfX + OVERLAP;
  const cutX = E + FOLD;
  const S = E - BAND;
  const UB = gm.back.U;
  const UF = gm.front.U;
  const fnpY = gm.front.fnp.y;

  /* ----- 後片（含活褶）、育克 ----- */
  const cbX = -PLEAT; // 加了活褶份的後中心
  const hemB = hemCurve(pt(cbX, hemY), pt(UB.x, hemY), RISE);
  const sideB = [UB, lastPt(hemB)];
  const [armUp, armLow] = splitAtY(gm.back.arm, yokeY);
  const yokeCross = lastPt(armUp);
  const yoke = [...gm.back.neck, ...gm.back.shoulder.slice(1), ...armUp.slice(1), pt(0, yokeY)];
  const backLow = [pt(cbX, yokeY), pt(0, yokeY), yokeCross, ...armLow.slice(1), ...sideB.slice(1), ...rev(hemB).slice(1)];
  const sideLen = hemY - RISE - UB.y;

  /* ----- 前片 ----- */
  const hemF = hemCurve(pt(E, hemY), pt(UF.x, hemY), RISE);
  const sideF = [UF, lastPt(hemF)];
  const frontCut = [...gm.front.neck, pt(cutX, fnpY), pt(cutX, hemY), pt(E, hemY), ...hemF.slice(1), UF, ...rev(gm.front.arm).slice(1), gm.front.shoulder[0]];
  const y1 = fnpY + 7;
  const y5 = WL + 6;
  const btnGap = (y5 - y1) / (N_BTN - 1);
  const btnPts = Array.from({ length: N_BTN }, (_, i) => pt(gm.front.cfX, y1 + btnGap * i));

  /* ----- 袖 ----- */
  const sleeveLen = p.SL - CUFF_H + 1.5;
  const probe = makeSleeve(params, b, { len: sleeveLen });
  const cuffW = Math.min(CUFF_LEN + PLEAT_CUFF, probe.fHalf + probe.bHalf - 4);
  const sl = makeSleeve(params, b, { len: sleeveLen, cuffW });
  const ox = cutX + 9 + sl.bHalf;
  const oy = 0;
  const slOut = sl.outline(ox, oy);
  const capTop = pt(ox, oy);
  const UBs = pt(ox + sl.UB.x, oy + sl.UB.y);
  const UFs = pt(ox + sl.UF.x, oy + sl.UF.y);
  const wB = pt(ox + sl.wristB.x, oy + sl.wristB.y);
  const wF = pt(ox + sl.wristF.x, oy + sl.wristF.y);
  const slitX = ox + sl.wristB.x / 2;
  const slitTop = pt(slitX, oy + sleeveLen - SLIT);
  const slitBot = pt(slitX, oy + sleeveLen);
  const capPoly = join(rev(sl.capB), sl.capF).map((q) => pt(q.x + ox, q.y + oy));
  const ahTotal = sl.ahF + sl.ahB;

  /* ----- 台領、上領 ----- */
  const info = neckInfo(g);
  const N = info.total;
  const Nb = info.back;
  const LEN = N + OVERLAP;
  const band = makeBand({ len: LEN, rise: BAND_RISE, hBack: SB, hFront: SF, centreOnCollarSide: true, collarUp: true });
  const LS = band.edgeLen * (N / LEN); // 上領縫合長 = 台領上緣（後中心到前中心）
  const fall = makeBand({ len: LS, rise: FALL_RISE, hBack: FB, hFront: FF, centreOnCollarSide: false, collarUp: false });
  const bx = 2;
  const by = hemY + 13;
  const fx = bx + LEN + 7;
  const fy = hemY + 9.5;
  const Bs = shiftP(band.seam, bx, by);
  const Be = shiftP(band.edge, bx, by);
  const bandOut = bandOutline(band, { dx: bx, dy: by, roundFront: 1.4 });
  const Fs = shiftP(fall.seam, fx, fy);
  const Fe = shiftP(fall.edge, fx, fy);
  const fallOut = bandOutline(fall, { dx: fx, dy: fy, tipSkew: TIP });
  const bandAt = (s: number) => {
    const q = band.seamAt(s);
    return pt(q.x + bx, q.y + by);
  };
  const bandTopAt = (s: number) => {
    const q = band.edgeAt(s);
    return pt(q.x + bx, q.y + by);
  };
  const bandBtn = (() => {
    const q = band.edgeAt(N, band.widthAt(N) / 2);
    return pt(q.x + bx, q.y + by);
  })();

  /* ----- 袖口布、袖叉條 ----- */
  const cuX = fx + LS + TIP + 8;
  const cuY = hemY + 6;
  const cuffOutline = [pt(cuX, cuY), pt(cuX + CUFF_LEN - 1.2, cuY), pt(cuX + CUFF_LEN, cuY + 1.2), pt(cuX + CUFF_LEN, cuY + 2 * CUFF_H - 1.2), pt(cuX + CUFF_LEN - 1.2, cuY + 2 * CUFF_H), pt(cuX, cuY + 2 * CUFF_H)];
  const plX = cuX + CUFF_LEN + 6;
  const plLen = SLIT * 2 + 2;
  const plShape = [pt(plX, cuY), pt(plX + 2.5, cuY), pt(plX + 2.5, cuY + plLen), pt(plX, cuY + plLen)];

  const viewBox = viewBoxFrom(
    [pt(-6, -9), pt(Math.max(ox + sl.fHalf, plX + 3) + 5, Math.max(hemY + 8, cuY + Math.max(2 * CUFF_H, plLen) + 5, by + 8, fy + FF + 6) + 9)],
    0,
  );
  const k = viewBox.width / 63;
  const bandTop = band.edgeLen * (N / LEN);

  const steps = numberSteps([
    {
      id: 'step-1-design',
      title: '先看款式、決定尺寸',
      formula: `成品胸圍 = B + 12 + 6 = ${fmt(p.B + 18)} cm；衣長 = 腰圍線下 ${SHIRT_LEN} cm`,
      action: `這件是經典的襯衫領襯衫：台領加上領（兩片領）、前立、後育克、後中心活褶、圓弧下襬、長袖。先定設計值：成品胸圍 ${fmt(p.B + 18)} cm，衣長在腰圍線下 ${SHIRT_LEN} cm，袖長 ${fmt(p.SL)} cm。這些都是常用的參考值。`,
      why: '襯衫領襯衫和 7-2 的翻領襯衫身體部分差不多，不同的是領子分成台領和上領兩片，後面多一個活褶。先把共同的部分一口氣畫完，再把心力放在不一樣的地方。',
      proTip: '這一課的衣身、袖子，做法和 7-2 一樣，這裡只快速帶過。如果你還沒做過 7-2，可以先看一遍。',
      shapes: sequence(
        [
          text('s1-t0', pt(ox - 14, 3), '尺寸設定表（參考值）', { anchor: 'start', size: 'md', accent: 'slate', weight: 'semibold' }),
          text('s1-t1', pt(ox - 14, 3 + 2.4 * k), `成品胸圍　B + 18 = ${fmt(p.B + 18)}`, { anchor: 'start', accent: 'indigo' }),
          text('s1-t2', pt(ox - 14, 3 + 4.4 * k), `衣長　腰圍線下 ${SHIRT_LEN} cm`, { anchor: 'start', accent: 'indigo' }),
          text('s1-t3', pt(ox - 14, 3 + 6.4 * k), `活褶　後中心 +${PLEAT}（共 ${2 * PLEAT}）`, { anchor: 'start', accent: 'indigo' }),
          text('s1-t4', pt(ox - 14, 3 + 8.4 * k), `台領高 ${SB} ／ 上領高 ${FB}`, { anchor: 'start', accent: 'indigo' }),
          text('s1-t5', pt(ox - 14, 3 + 10.4 * k), `持出 ${OVERLAP}　前立寬 ${BAND}`, { anchor: 'start', accent: 'indigo' }),
        ],
        0.1,
        0.5,
      ),
    },
    {
      id: 'step-2-body',
      title: '衣身：袖襱底下降、脇邊加鬆份',
      formula: `新腋下點 = 胸圍線下 ${DROP} cm、脇邊外移 ${EASE_SIDE} cm`,
      action: `和 7-2 一樣：腋下點往下 ${DROP} cm、往外 ${EASE_SIDE} cm，前後片都做。後肩褶關 7 成，前片胸褶關 2/3，重畫袖襱。脇邊垂直往下。`,
      why: '襯衫要能抬手、坐下，所以袖襱底要降一點，脇邊要加鬆份。這是所有襯衫共通的衣身，變化都在領子、褶子和下襬。',
      proTip: '想做貼身一點的襯衫，鬆份可以改小，並在腰部加腰褶。這一課做的是寬鬆的直筒襯衫。',
      shapes: sequence(
        [
          path('s2-arm-b', L(...gm.back.arm), 'structure', { accent: 'indigo', duration: 1.2 }),
          path('s2-arm-f', L(...gm.front.arm), 'structure', { accent: 'indigo', duration: 1.2 }),
          dot('s2-ub', UB, ''),
          dot('s2-uf', UF, ''),
          dimV('s2-d-b', UB.x + 1.6, g.bustLineY, UB.y, `${DROP}`, k, 1),
          dimV('s2-d-f', UF.x - 1.6, g.bustLineY, UF.y, `${DROP}`, k, -1),
        ],
        0.1,
        0.55,
      ),
    },
    {
      id: 'step-3-yoke',
      title: '後育克',
      formula: `育克線在離後頸點 ${fmt(yokeY)} cm（肩褶尖的高度）`,
      action: `從後頸點往下 ${fmt(yokeY)} cm 畫水平線到袖襱。線的上面是後育克。肩褶大部分關起來，沒關完的量留在肩線當吃勢。`,
      why: '育克把肩膀的曲面包起來，後片的下半部才能做活褶。肩褶尖正好在育克線上，所以肩褶不用車。',
      proTip: '育克雙層裁，肩線夾在中間車縫，外面看不到縫線。',
      shapes: sequence(
        [
          path('s3-yoke-line', L(pt(0, yokeY), yokeCross), 'structure', { accent: 'indigo', duration: 1.2 }),
          path('s3-yoke-fill', `${L(...yoke)} Z`, 'dart', { fill: FILL_I, transient: true, accent: 'indigo', duration: 1 }),
          dimV('s3-d', -2, 0, yokeY, fmt(yokeY), k, -1),
        ],
        0.1,
        0.7,
      ),
    },
    {
      id: 'step-4-pleat',
      title: '後中心的活褶',
      formula: `活褶 = 後中心往外加 ${PLEAT} cm（左右片合計 ${2 * PLEAT} cm）`,
      action: `育克線以下，後中心線往外（左邊）平移 ${PLEAT} cm，畫一條新的後中心線，一直畫到下襬。原來的後中心線留著當褶的中心記號。左右兩片合起來，多的 ${2 * PLEAT} cm 摺成一個寬 ${PLEAT} cm 的盒形褶，從育克線一直到下襬。`,
      why: '襯衫後背要彎腰、伸手，需要一點多餘的布。活褶把量集中在後中心，好看又好活動。褶頂縫在育克上，所以後片上緣比育克下緣長，長的量剛好是褶量。',
      proTip: `褶量是設計值。想要鬆一點可以加到 3 cm。注意：褶量只加在育克線以下，育克本身不動。後片上緣因此比育克下緣多 ${PLEAT} cm（半片），縫的時候把多的量摺成褶。`,
      shapes: sequence(
        [
          path('s4-old-cb', L(pt(0, yokeY), pt(0, hemY)), 'construction', { accent: 'indigo', duration: 1.0 }),
          path('s4-new-cb', L(pt(cbX, yokeY), pt(cbX, hemY)), 'structure', { accent: 'indigo', duration: 1.2 }),
          path('s4-top', L(pt(cbX, yokeY), pt(0, yokeY)), 'structure', { accent: 'indigo', duration: 0.6 }),
          path('s4-fill', `${L(pt(cbX, yokeY), pt(0, yokeY), pt(0, hemY), pt(cbX, hemY))} Z`, 'dart', { fill: FILL_A, transient: true, accent: 'amber', duration: 1.2 }),
          dimH('s4-d', cbX, 0, hemY + 1.8, `${PLEAT}`, k),
          text('s4-t', pt(cbX + PLEAT / 2, hemY - 4), '褶', { anchor: 'middle', accent: 'amber', weight: 'semibold' }),
        ],
        0.1,
        0.7,
      ),
    },
    {
      id: 'step-5-front',
      title: '前中心：持出、前立與釦位',
      formula: `前端 = 前中心外 ${OVERLAP} cm；前立寬 ${BAND}；釦距 ${fmt(btnGap)} cm`,
      action: `前中心線外面 ${OVERLAP} cm 畫前端線，領圍線水平延伸到這條線；往內 ${BAND} cm 畫前立縫線；前端外另留 ${FOLD} cm 折份。釦子在前中心線上，最上一顆在領圍線下 7 cm，最下一顆在腰圍線下 6 cm，共 ${N_BTN} 顆，釦距 ${fmt(btnGap)} cm。`,
      why: '前端比前中心多出來的持出，是為了兩片重疊後釘釦子。釦子等距，扣起來才平整。這些尺寸和 7-2 相同，是常用的參考值。',
      proTip: '領座上還有一顆釦子，它的位置在台領那一步決定，要和這裡的第一顆對齊在同一條前中心線上。',
      shapes: sequence(
        [
          path('s5-cf', L(pt(gm.front.cfX, fnpY), pt(gm.front.cfX, hemY)), 'construction', { accent: 'indigo', duration: 0.9 }),
          path('s5-edge', L(pt(gm.front.cfX, fnpY), pt(E, fnpY), pt(E, hemY)), 'structure', { accent: 'indigo', duration: 1.2 }),
          path('s5-stitch', L(pt(S, fnpY), pt(S, hemY)), 'structure', { accent: 'indigo', dashArray: '0.35 0.35', duration: 1.2 }),
          path('s5-cut', L(pt(E, fnpY), pt(cutX, fnpY), pt(cutX, hemY), pt(E, hemY)), 'construction', { accent: 'amber', duration: 1.4 }),
          ...buttonsAt('s5-btn', btnPts, 0.55, 0, 0.35),
        ],
        0.1,
        0.65,
      ),
    },
    {
      id: 'step-6-hem',
      title: '圓弧下襬',
      formula: `下襬：中央腰圍線下 ${SHIRT_LEN} cm，脇邊翹起 ${RISE} cm`,
      action: `前中心和後中心的下襬在 ${fmt(hemY)} cm。脇邊那一端往上 ${RISE} cm，用圓順的弧線連起來。前後片的脇邊都一樣長，是 ${fmt(sideLen)} cm。`,
      why: '圓弧下襬比直線下襬更需要小心：弧線畫得不順，下襬車起來會有角。脇邊翹起的量比 7-2 稍大，穿在外面時線條比較俐落，坐下時前後也不會被壓住。',
      proTip: `翹起 ${RISE} cm 是參考值，一般 3～6 cm。畫的時候在脇邊和中心都要保持與下襬線垂直，這樣縫合後下襬才沒有角。`,
      shapes: sequence(
        [
          path('s6-side-b', L(...sideB), 'structure', { accent: 'indigo', duration: 0.9 }),
          path('s6-hem-b', L(...hemB), 'structure', { accent: 'indigo', duration: 1.2 }),
          path('s6-side-f', L(...sideF), 'structure', { accent: 'indigo', duration: 0.9 }),
          path('s6-hem-f', L(...hemF), 'structure', { accent: 'indigo', duration: 1.2 }),
          dimV('s6-rise', UB.x + 1.5, hemY - RISE, hemY, `${RISE}`, k, 1),
        ],
        0.1,
        0.6,
      ),
    },
    {
      id: 'step-7-sleeve',
      title: '袖子：袖山與袖下',
      formula: `袖山高 = ${fmt(sl.capH)} cm；袖山曲線 ${fmt(sl.lenF + sl.lenB)} cm；吃勢 ${fmt(sl.ease)} cm`,
      action: `和 7-2 一樣，用新袖襱的 AH（前 ${fmt(sl.ahF)}、後 ${fmt(sl.ahB)}，合計 ${fmt(ahTotal)} cm）畫袖山。袖山高 ${fmt(sl.capH)} cm，袖幅 ${fmt(sl.fHalf + sl.bHalf)} cm。袖山曲線比 AH 長 ${fmt(sl.ease)} cm，是吃勢。袖長畫到 ${fmt(sleeveLen)} cm（不含袖口布），袖口收到 ${fmt(cuffW)} cm。`,
      why: '袖山曲線比袖襱稍長，縫的時候把多的量均勻吃進去，肩膀才圓、才不會有皺紋。袖口比袖下窄，是因為手腕比上臂細。',
      proTip: '袖子的畫法在 5-3，袖山吃勢的算法在 7-2 有說明。袖襱降低多少，袖山就要重算多少。',
      shapes: sequence(
        [
          path('s7-ul', L(UBs, UFs), 'construction', { accent: 'indigo', duration: 0.9 }),
          path('s7-cl', L(pt(ox, oy - 1.5), pt(ox, oy + sleeveLen)), 'construction', { accent: 'indigo', duration: 0.9 }),
          dot('s7-top', capTop, '袖山點', { labelOffset: { dx: 0, dy: -1 * k } }),
          path('s7-cap', L(...capPoly), 'structure', { accent: 'indigo', strokeWidth: 1.2, duration: 1.8 }),
          path('s7-under-b', L(UBs, wB), 'structure', { accent: 'indigo', duration: 0.9 }),
          path('s7-under-f', L(UFs, wF), 'structure', { accent: 'indigo', duration: 0.9 }),
          path('s7-wrist', L(wB, wF), 'structure', { accent: 'indigo', duration: 0.9 }),
          dimV('s7-h', ox - 1.6, oy, oy + sl.capH, fmt(sl.capH), k, -1),
        ],
        0.1,
        0.55,
      ),
    },
    {
      id: 'step-8-cuff',
      title: '袖叉與袖口布',
      formula: `袖口布 ${CUFF_LEN} × ${CUFF_H} cm；袖叉長 ${SLIT} cm；袖口褶 ${PLEAT_CUFF} cm`,
      action: `袖口後側的中間開袖叉，從袖口往上 ${SLIT} cm。袖口布長 ${CUFF_LEN} cm（腕圍約 16 + 鬆份 4 + 持出 2）、完成寬 ${CUFF_H} cm，對折用所以畫 ${2 * CUFF_H} cm 寬。袖子下端 ${fmt(cuffW)} cm，比袖口布多 ${fmt(cuffW - CUFF_LEN)} cm，摺成褶收進去。袖叉條 2.5 × ${plLen} cm。`,
      why: '袖叉讓手能穿過袖口，袖口褶讓袖子比袖口布寬，手臂動起來比較自在。袖口布要比腕圍鬆，不然手套不進去。',
      proTip: '袖叉和袖口的細節，7-2 有更完整的說明。腕圍 16 cm 只是參考，請換成自己量的數字。',
      shapes: sequence(
        [
          path('s8-slit', L(slitTop, slitBot), 'structure', { accent: 'amber', duration: 0.9 }),
          closed('s8-cuff', cuffOutline, { accent: 'indigo', strokeWidth: 1.2, fill: FILL_I, duration: 1.6 }),
          path('s8-fold', L(pt(cuX, cuY + CUFF_H), pt(cuX + CUFF_LEN, cuY + CUFF_H)), 'construction', { accent: 'amber', duration: 0.9 }),
          ...buttonsAt('s8-btn', [pt(cuX + CUFF_LEN - 1.8, cuY + CUFF_H / 2)], 0.55, 0),
          closed('s8-pl', plShape, { accent: 'indigo', fill: FILL_I, duration: 1.0 }),
        ],
        0.1,
        0.7,
      ),
    },
    {
      id: 'step-9-band',
      title: '台領：長度和弧度',
      formula: `台領下緣 = 後領圍 ${fmt(Nb)} + 前領圍 ${fmt(info.front)} + 持出 ${OVERLAP} = ${fmt(LEN)} cm`,
      action: `量衣身領圍：後 ${fmt(Nb)} cm、前 ${fmt(info.front)} cm，加持出 ${OVERLAP} cm，台領下緣長 ${fmt(LEN)} cm。畫成向上彎的弧線，前端比後中心高 ${BAND_RISE} cm。後中心高 ${SB} cm、前端高 ${SF} cm，前端修成圓角。`,
      why: '台領是領子的底座，縫在衣身領圍上，所以下緣一定要和衣身領圍加持出一樣長。向上彎的弧線讓領座貼著脖子站起來。台領高度比上領低，上領才能蓋住它。',
      proTip: '台領和上領的詳細畫法在 6-6，這裡直接用同樣的數字（台領 3 cm、前端 2.5 cm、上揚 1.5 cm）。',
      shapes: sequence(
        [
          path('s9-seam', L(...Bs), 'structure', { accent: 'indigo', strokeWidth: 1.2, duration: 1.4 }),
          path('s9-edge', L(...Be), 'structure', { accent: 'indigo', strokeWidth: 1.2, duration: 1.4 }),
          path('s9-out', `${L(...bandOut)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.2, fill: FILL_I, duration: 1.6 }),
          dimV('s9-d1', bx - 1.6, by, by - SB, `${SB}`, k, -1),
        ],
        0.1,
        0.9,
      ),
    },
    {
      id: 'step-10-fall',
      title: '上領：縫合線與領寬',
      formula: `上領縫合線 = 台領上緣 ${fmt(LS)} cm；後 ${FB} cm、前 ${FF} cm`,
      action: `上領縫在台領的上緣，所以縫合線長是台領上緣（後中心到前中心）的長度 ${fmt(LS)} cm，比下緣 ${fmt(N)} cm 長一點點。縫合線前端上揚 ${FALL_RISE} cm，往下畫領寬：後中心 ${FB} cm（比台領高多 1 cm）、前端 ${FF} cm，再在前端外斜 ${TIP} cm 修出領尖。`,
      why: '上領外緣比縫合線長，翻下來才不會往上翹。後面比台領多 1 cm，才能蓋住台領和縫線。領尖外斜，角度比直角小，看起來比較俐落。',
      proTip: '用錯長度是最常見的錯誤：上領要跟「台領上緣」一樣長，不是跟領圍一樣長。',
      shapes: sequence(
        [
          path('s10-seam', L(...Fs), 'structure', { accent: 'indigo', strokeWidth: 1.2, duration: 1.4 }),
          path('s10-edge', L(...Fe), 'structure', { accent: 'indigo', strokeWidth: 1.2, duration: 1.4 }),
          path('s10-out', `${L(...fallOut)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.2, fill: FILL_I, duration: 1.8 }),
          dimV('s10-d1', fx - 1.6, fy, fy + FB, `${FB}`, k, -1),
        ],
        0.1,
        0.9,
      ),
    },
    {
      id: 'step-11-align',
      title: '台領與門襟的中心對位',
      formula: `台領上的記號：後中心 0、SNP ${fmt(Nb)}、前中心 ${fmt(N)}、前端 ${fmt(LEN)} cm`,
      action: `在台領下緣，從後中心開始量：${fmt(Nb)} cm 做 SNP 記號，${fmt(N)} cm 做前中心記號，${fmt(LEN)} cm 是前端。縫的時候，台領的前中心記號要對準衣身的前中心，前端對準前立的邊。釦子釘在台領前端，高度的中間。`,
      why: '襯衫扣起來時，領座的前端要剛好碰在前中心。如果台領偏了，領子會一邊長一邊短，領尖一高一低。記號就是用來對位的。',
      proTip: '剪口（記號）打在縫份裡，不要剪到完成線。台領、上領和衣身，三者在後中心、SNP、前中心都要對準。',
      shapes: sequence(
        [
          notchMark('s11-n0', bandAt(0), pt(0, 1), 0.9),
          notchMark('s11-n1', bandAt(Nb), pt(0, 1), 0.9),
          notchMark('s11-n2', bandAt(N), pt(0, 1), 0.9),
          notchMark('s11-n3', bandAt(LEN), pt(0, 1), 0.9),
          text('s11-t0', pt(bandAt(0).x, bandAt(0).y + 3 * k), '後中心', { anchor: 'start', accent: 'amber', weight: 'semibold' }),
          text('s11-t1', pt(bandAt(Nb).x, bandAt(Nb).y + 4.6 * k), 'SNP', { anchor: 'middle', accent: 'amber', weight: 'semibold' }),
          text('s11-t2', pt(bandAt(N).x, bandAt(N).y + 3 * k), '前中心', { anchor: 'middle', accent: 'amber', weight: 'semibold' }),
          ...buttonsAt('s11-btn', [bandBtn], 0.55, 0.3),
          dot('s11-top', bandTopAt(N), ''),
        ],
        0.1,
        0.6,
      ),
    },
    {
      id: 'step-12-check',
      title: '檢查縫線長度',
      formula: '縫在一起的邊長度要一樣，或知道差多少',
      action: `脇邊：前、後都是 ${fmt(sideLen)} cm。肩線：後肩比前肩長 ${fmt(b.shoulderEase)} cm（吃勢）。袖山 ${fmt(sl.lenF + sl.lenB)} cm、袖襱 ${fmt(ahTotal)} cm，吃勢 ${fmt(sl.ease)} cm。台領下緣 ${fmt(LEN)} cm = 衣身領圍 + 持出。上領 ${fmt(LS)} cm = 台領上緣 ${fmt(bandTop)} cm。後片上緣比育克下緣多 ${PLEAT} cm（半片），就是活褶量。`,
      why: '每一組要縫在一起的邊都要核對。有意讓它不一樣長的地方（袖山吃勢、活褶），要確定差多少、在哪裡收掉。',
      proTip: '襯衫領最容易錯在台領和上領的長度。多用軟尺沿線量一次，比試縫時才發現再拆開省事。',
      shapes: sequence(
        [
          path('s12-side-b', L(...sideB), 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true, duration: 0.8 }),
          path('s12-side-f', L(...sideF), 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true, duration: 0.8 }),
          path('s12-cap', L(...capPoly), 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true, duration: 1.2 }),
          path('s12-band', L(...Bs), 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true, duration: 1 }),
          path('s12-fall', L(...Fs), 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true, duration: 1 }),
          path('s12-neck-b', L(...gm.back.neck), 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true, duration: 1 }),
          path('s12-neck-f', L(...gm.front.neck), 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true, duration: 1 }),
        ],
        0.1,
        0.5,
      ),
    },
    {
      id: 'step-13-final',
      title: '完成：所有裁片',
      formula: '前片 ×2、後片 ×1、育克 ×2、袖 ×2、台領 ×2、上領 ×2、袖口布 ×4、袖叉條 ×2',
      action: '把每一片的外框描一次，標上名字和片數。後片的後中心放在布的折雙上，活褶的記號要打在褶頂和下襬。台領和上領都要燙襯。',
      why: '裁片名稱和數量寫清楚，裁布時才不會少裁或多裁。布紋線平行於前後中心線。',
      proTip: '每一片都要加縫份（一般 1 cm，下襬 2～3 cm）。這一課的圖沒有畫縫份。',
      shapes: [
        path('s13-front', `${L(...frontCut)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.0 }),
        path('s13-back', `${L(...backLow)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 1.5, duration: 2.0 }),
        path('s13-pl', L(pt(0, yokeY), pt(0, hemY)), 'construction', { accent: 'amber', delay: 2.5 }),
        path('s13-yoke', `${L(...yoke)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 3.0, duration: 1.4 }),
        path('s13-sleeve', `${L(...slOut)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 4.0, duration: 2.0 }),
        path('s13-band', `${L(...bandOut)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 5.0, duration: 1.2 }),
        path('s13-fall', `${L(...fallOut)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 5.6, duration: 1.2 }),
        path('s13-cuff', `${L(...cuffOutline)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 6.2, duration: 1.2 }),
        path('s13-plk', `${L(...plShape)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 6.8, duration: 0.8 }),
        ...pieceLabel('s13-l1', pt((UF.x + E) / 2, g.bustLineY + 12), '前片', k, '×2', 7.2),
        ...pieceLabel('s13-l2', pt(UB.x / 2, g.bustLineY + 12), '後片', k, '×1（對折）', 7.3),
        ...pieceLabel('s13-l3', pt(g.backWidth / 2 + 1, yokeY - 2.6), '育克 ×2', k, undefined, 7.4),
        ...pieceLabel('s13-l4', pt(ox, oy + sl.capH + 8), '袖', k, '×2', 7.5),
        ...pieceLabel('s13-l5', pt(bx + LEN / 2, by + 5.2 * k), '台領 ×2', k, undefined, 7.6),
        ...pieceLabel('s13-l6', pt(fx + LS / 2, fy + FF + 5.2 * k), '上領 ×2', k, undefined, 7.7),
        ...pieceLabel('s13-l7', pt(cuX + CUFF_LEN / 2, cuY + 2 * CUFF_H + 2.4 * k), '袖口布 ×4', k, undefined, 7.8),
        ...pieceLabel('s13-l8', pt(plX + 1.25, cuY + plLen + 2.4 * k), '袖叉條 ×2', k, undefined, 7.9),
      ],
    },
  ]);

  return {
    viewBox,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '成品胸圍', formula: 'B + 12 + 4 × 1.5', value: `${fmt(p.B + 18)} cm` },
      { label: '台領下緣', formula: '領圍長 + 持出', value: `${fmt(LEN)} cm` },
      { label: '上領縫合線', formula: '台領上緣（後中心到前中心）', value: `${fmt(LS)} cm` },
      { label: '後中心活褶', formula: `半片 +${PLEAT}，共 ${2 * PLEAT}`, value: `${2 * PLEAT} cm` },
    ],
    base: gm.base,
    steps,
  };
}

void DASH;
void dim;
void FILL_A;

const lesson: LessonModule = { id: '7-5', paramKeys: ['B', 'BL', 'W', 'SL'], build };
export default lesson;
