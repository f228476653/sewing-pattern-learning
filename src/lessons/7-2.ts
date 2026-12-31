import type { LessonModule, PatternDraft } from '../types/pattern';
import { DASH, L, arc, dim, fmt, path, point, pt, text } from './kit';
import {
  FILL_A,
  FILL_I,
  bandOutline,
  buttonsAt,
  closed,
  crossY,
  dimH,
  dimV,
  dot,
  hemCurve,
  join,
  lastPt,
  len,
  makeBand,
  makeGarment,
  makeSleeve,
  neckInfo,
  numberSteps,
  pieceLabel,
  rev,
  sequence,
  shiftP,
  splitAtY,
  viewBoxFrom,
} from './_unit7a';

/**
 * 7-2 翻領襯衫：開襟、一片翻領、前立、後育克、胸口袋、長袖＋袖叉＋袖口布
 * 所有設計值（鬆份、衣長、領寬、釦距……）都是常用的參考值。
 */
const DROP = 2; // 袖襱底下降
const EASE_SIDE = 1.5; // 每條脇邊加的鬆份（前後片各一條，共 4 條）
const SHIRT_LEN = 20; // 衣長：腰圍線下
const RISE = 3; // 下襬弧線脇邊翹起
const OVERLAP = 1.5; // 持出
const BAND = 3; // 前立寬
const FOLD = 4; // 前立折份（折進去 3 cm + 再折 1 cm）
const STAND = 2.5; // 領座高
const FALL = 3.5; // 領面寬 = 領座 + 1
const FALL_F = 4; // 前端領面寬
const COLLAR_DROP = 2; // 領圍線前端下垂量（同 6-5）
const CUFF_LEN = 22; // 袖口布長（腕圍約 16 + 鬆份 4 + 持出 2）
const CUFF_H = 5.5; // 袖口布完成寬
const PLEAT = 4; // 袖口褶份（2 個褶，各 2 cm 布量）
const SLIT = 10; // 袖叉長
const POCKET_W = 10.5;
const POCKET_H = 12;
const N_BTN = 5;

function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const gm = makeGarment(params, { drop: DROP, eB: EASE_SIDE, eF: EASE_SIDE, backClose: 0.7, frontClose: 2 / 3, ext: 0, spread: 0.5 });
  const { g, b, WL, p } = gm;
  const hemY = WL + SHIRT_LEN;
  const yokeY = g.E.y;
  const E = gm.front.cfX + OVERLAP; // 前端（完成線）
  const cutX = E + FOLD; // 前立折份的布邊
  const S = E - BAND; // 前立內側縫線
  const UB = gm.back.U;
  const UF = gm.front.U;
  const sideLen = hemY - RISE - UB.y;

  /* ----- 後片、育克 ----- */
  const hemB = hemCurve(pt(0, hemY), pt(UB.x, hemY), RISE);
  const sideB = [UB, lastPt(hemB)];
  const [armUp, armLow] = splitAtY(gm.back.arm, yokeY);
  const yokeCross = lastPt(armUp);
  const yoke = [...gm.back.neck, ...gm.back.shoulder.slice(1), ...armUp.slice(1), pt(0, yokeY)];
  const backLow = [pt(0, yokeY), yokeCross, ...armLow.slice(1), ...sideB.slice(1), ...rev(hemB).slice(1)];

  /* ----- 前片 ----- */
  const hemF = hemCurve(pt(E, hemY), pt(UF.x, hemY), RISE);
  const sideF = [UF, lastPt(hemF)];
  const fnpY = gm.front.fnp.y;
  const frontCut = [...gm.front.neck, pt(cutX, fnpY), pt(cutX, hemY), pt(E, hemY), ...hemF.slice(1), UF, ...rev(gm.front.arm).slice(1), gm.front.shoulder[0]];

  /* ----- 釦位 ----- */
  const y1 = fnpY + 7;
  const y5 = WL + 6;
  const btnGap = (y5 - y1) / (N_BTN - 1);
  const btnPts = Array.from({ length: N_BTN }, (_, i) => pt(gm.front.cfX, y1 + btnGap * i));

  /* ----- 口袋（左胸） ----- */
  const bpX = g.BP.x + gm.dxF;
  const pkL = bpX + 0.5 - POCKET_W / 2;
  const pkR = pkL + POCKET_W;
  const pkT = g.bustLineY - 1;
  const pkB = pkT + POCKET_H;
  const pocketShape = [pt(pkL, pkT), pt(pkR, pkT), pt(pkR, pkB), pt((pkL + pkR) / 2, pkB + 1.5), pt(pkL, pkB)];

  /* ----- 袖子 ----- */
  const sleeveLen = p.SL - CUFF_H + 1.5; // 袖口布接上去之後，袖子會自然垂下約 1.5 cm
  const probe = makeSleeve(params, b, { len: sleeveLen });
  const cuffW = Math.min(CUFF_LEN + PLEAT, probe.fHalf + probe.bHalf - 4);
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

  /* ----- 領子 ----- */
  const info = neckInfo(g);
  const N = info.total;
  const LEN = N + OVERLAP;
  const mk = (hB: number, hF: number, rise = COLLAR_DROP) =>
    makeBand({ len: LEN, rise, hBack: hB, hFront: hF, centreOnCollarSide: false, collarUp: true });
  const collar = mk(STAND + FALL, STAND + FALL_F);
  const foldLine = mk(STAND, STAND);
  const cy0 = hemY + 15; // 領圍線的基準位置
  const cx0 = 2;
  const cSeam = shiftP(collar.seam, cx0, cy0);
  const cEdge = shiftP(collar.edge, cx0, cy0);
  const cFold = shiftP(foldLine.edge, cx0, cy0);
  const cOut = bandOutline(collar, { dx: cx0, dy: cy0, roundFront: 1.4 });
  const snpAt = (() => {
    const q = collar.seamAt(info.back);
    return pt(q.x + cx0, q.y + cy0);
  })();
  const backAtCollar = (() => {
    const q = collar.seamAt(0);
    return pt(q.x + cx0, q.y + cy0);
  })();

  /* ----- 袖口布、袖叉條 ----- */
  const cuX = cx0 + LEN + 10;
  const cuY = hemY + 6;
  const cuffOutline = [pt(cuX, cuY), pt(cuX + CUFF_LEN - 1.2, cuY), pt(cuX + CUFF_LEN, cuY + 1.2), pt(cuX + CUFF_LEN, cuY + 2 * CUFF_H - 1.2), pt(cuX + CUFF_LEN - 1.2, cuY + 2 * CUFF_H), pt(cuX, cuY + 2 * CUFF_H)];
  const plX = cuX + CUFF_LEN + 6;
  const plLen = SLIT * 2 + 2;
  const plShape = [pt(plX, cuY), pt(plX + 2.5, cuY), pt(plX + 2.5, cuY + plLen), pt(plX, cuY + plLen)];
  const pkX = plX + 9;
  const pocketPiece = shiftP(pocketShape, pkX - pkL, cuY + 0.5 - pkT);

  const viewBox = viewBoxFrom([pt(-5, -9), pt(Math.max(ox + sl.fHalf, pkX + POCKET_W) + 5, Math.max(hemY + 8, cuY + Math.max(2 * CUFF_H, plLen, POCKET_H + 2) + 7, cy0 + 11) + 8)], 0);
  const k = viewBox.width / 63;
  const ahTotal = sl.ahF + sl.ahB;
  const shoulderDiff = b.shoulderEase;

  const steps = numberSteps([
    {
      id: 'step-1-design',
      title: '先看款式、決定尺寸',
      formula: `成品胸圍 = B + 12（原型）+ 6（4 條脇邊各 1.5）= ${fmt(p.B + 18)} cm`,
      action: `這件是開襟翻領襯衫：一片翻領、前立、後育克、左胸口袋、長袖加袖口布。先定幾個設計值：成品胸圍 ${fmt(p.B + 18)} cm，衣長在腰圍線下 ${SHIRT_LEN} cm（約 ${fmt(hemY)} cm），袖長 ${fmt(p.SL)} cm。這些都是常用的參考值。`,
      why: '襯衫要能活動，又不能鬆垮。原型已經含 12 cm 的鬆份（原型的身寬是 B/2 + 6），襯衫再加一些，才夠把手抬起來、坐下去。先把數字定好，後面每一步都照數字畫，才不會畫到一半改來改去。',
      proTip: '鬆份是設計值：貼身款少加，寬鬆款多加。書上的數字只是起點，穿的人、布料不同，就要自己調整。',
      shapes: sequence(
        [
          text('s1-t0', pt(ox - 14, 3), '尺寸設定表（參考值）', { anchor: 'start', size: 'md', accent: 'slate', weight: 'semibold' }),
          text('s1-t1', pt(ox - 14, 3 + 2.4 * k), `成品胸圍　B + 18 = ${fmt(p.B + 18)}`, { anchor: 'start', accent: 'indigo' }),
          text('s1-t2', pt(ox - 14, 3 + 4.4 * k), `袖襱底下降　${DROP} cm`, { anchor: 'start', accent: 'indigo' }),
          text('s1-t3', pt(ox - 14, 3 + 6.4 * k), `衣長　腰圍線下 ${SHIRT_LEN} cm`, { anchor: 'start', accent: 'indigo' }),
          text('s1-t4', pt(ox - 14, 3 + 8.4 * k), `袖長　${fmt(p.SL)}（含袖口布）`, { anchor: 'start', accent: 'indigo' }),
          text('s1-t5', pt(ox - 14, 3 + 10.4 * k), `持出 ${OVERLAP}　前立寬 ${BAND}`, { anchor: 'start', accent: 'indigo' }),
          path('s1-hem', L(pt(-2, hemY), pt(gm.front.cfX + 5, hemY)), 'construction', { accent: 'amber', dashArray: DASH, duration: 1.2, delay: 0.3 }),
          dimV('s1-len', -3, WL, hemY, `${SHIRT_LEN}`, k, -1, { delay: 1 }),
        ],
        0.1,
        0.5,
      ),
    },
    {
      id: 'step-2-armhole',
      title: '袖襱底下降，脇邊加鬆份',
      formula: `新腋下點 = 胸圍線下 ${DROP} cm、脇邊外移 ${EASE_SIDE} cm`,
      action: `從原型的腋下點往下量 ${DROP} cm，再往外量 ${EASE_SIDE} cm，找到新的腋下點。前片、後片都做。後片的後肩褶關起來 7 成（剩下 3 成留在肩線當吃勢），前片的胸褶關起來 2/3，袖襱重新畫圓順。`,
      why: '襯衫是貼著皮膚外面再穿一層的衣服，袖襱底太高會勒住腋下，手一抬衣服就被帶上去。降低 2 cm、加寬一點，手臂才有活動空間。後肩褶關起來之後，肩膀才是平的，不需要褶子。',
      proTip: `袖襱底降得越多，袖山就要越低、袖子越寬，所以下降量要先決定，後面的袖子才算得出來。這裡的 ${DROP} cm 是襯衫常用的參考值。`,
      shapes: sequence(
        [
          path('s2-arm-b', L(...gm.back.arm), 'structure', { accent: 'indigo', duration: 1.2 }),
          path('s2-arm-f', L(...gm.front.arm), 'structure', { accent: 'indigo', duration: 1.2 }),
          dot('s2-ub', UB, '', {}),
          dot('s2-uf', UF, '', {}),
          dimV('s2-d-b', UB.x + 1.6, g.bustLineY, UB.y, `${DROP}`, k, 1),
          dimV('s2-d-f', UF.x - 1.6, g.bustLineY, UF.y, `${DROP}`, k, -1),
          dimH('s2-e-b', g.sideX, UB.x, UB.y + 1.8, `${EASE_SIDE}`, k),
          dimH('s2-e-f', UF.x, UF.x + EASE_SIDE, UF.y + 1.8, `${EASE_SIDE}`, k),
        ],
        0.1,
        0.55,
      ),
    },
    {
      id: 'step-3-yoke',
      title: '後育克：把肩褶藏進剪接線',
      formula: `育克線 = 後肩褶尖的高度，離頸點 ${fmt(yokeY)} cm`,
      action: `在後片從後頸點往下 ${fmt(yokeY)} cm（正好是肩褶尖的高度），畫一條水平線，連到袖襱。線的上面是後育克（肩襠）。肩褶關起來之後，肩膀變平，育克線上留下的小缺口就當作鬆份。`,
      why: '襯衫的後片是整塊布，肩胛骨那裡需要一點量才能把手往前伸。把剪接線放在肩褶尖的位置，肩褶就可以不用車，改成吃在育克線裡，布面又平整又有活動量。',
      proTip: '育克通常是雙層（外層加內層），肩線在中間夾住，所以裁兩片一樣的。格子布、條紋布常把育克斜裁，花紋會比較好看。',
      shapes: sequence(
        [
          path('s3-yoke-line', L(pt(0, yokeY), yokeCross), 'structure', { accent: 'indigo', duration: 1.2 }),
          dot('s3-e', pt(g.E.x, g.E.y), ''),
          dimV('s3-d', -2, 0, yokeY, fmt(yokeY), k, -1),
          path('s3-yoke-fill', `${L(...yoke)} Z`, 'dart', { fill: FILL_I, transient: true, accent: 'indigo', duration: 1 }),
        ],
        0.1,
        0.7,
      ),
    },
    {
      id: 'step-4-hem',
      title: '脇邊、下襬與後中心',
      formula: `脇邊垂直往下；下襬中央在腰圍線下 ${SHIRT_LEN} cm，脇邊翹起 ${RISE} cm`,
      action: `從新的腋下點垂直往下畫脇邊線。下襬中央（前中心、後中心）在腰圍線下 ${SHIRT_LEN} cm，也就是 ${fmt(hemY)} cm 的位置。脇邊那一端往上翹 ${RISE} cm，用圓順的曲線連起來，這就是襯衫的圓弧下襬。後中心線垂直畫到下襬。`,
      why: `襯衫常把下襬掖進褲子或裙子裡，也常直接穿在外面。中央長、兩側短的弧線，坐下時不會被大腿壓住往上縮，穿在外面也比較好看。前後的脇邊要一樣長（都是 ${fmt(sideLen)} cm），縫起來才不會一邊多一邊少。`,
      proTip: `下襬弧度越大，脇邊越短。翹起 ${RISE} cm 是常用參考值；想要直線下襬就把它改成 0。記得下襬要先畫成直角，再修弧線。`,
      shapes: sequence(
        [
          path('s4-cb', L(pt(0, yokeY), pt(0, hemY)), 'structure', { accent: 'indigo', duration: 0.9 }),
          path('s4-side-b', L(...sideB), 'structure', { accent: 'indigo', duration: 0.9 }),
          path('s4-hem-b', L(...hemB), 'structure', { accent: 'indigo', duration: 1.2 }),
          path('s4-side-f', L(...sideF), 'structure', { accent: 'indigo', duration: 0.9 }),
          path('s4-hem-f', L(...hemF), 'structure', { accent: 'indigo', duration: 1.2 }),
          dimV('s4-rise', UB.x + 1.5, hemY - RISE, hemY, `${RISE}`, k, 1),
        ],
        0.1,
        0.6,
      ),
    },
    {
      id: 'step-5-band',
      title: '前中心：持出與前立',
      formula: `前端 = 前中心外 ${OVERLAP} cm；前立寬 ${BAND} cm；折份 ${FOLD} cm`,
      action: `在前中心線外面 ${OVERLAP} cm 畫一條垂直線，這是前端的完成線（持出）。領圍線水平延伸到這條線。再往內 ${BAND} cm 畫前立的縫線。前端外面另外留 ${FOLD} cm 的折份（折進去 3 cm、再折 1 cm 收邊）。`,
      why: '襯衫的前門要扣起來，兩邊的前中心要重疊，釦子才釘得住，所以前端要比前中心線多出一段，叫做「持出」。前立是前端那條有釦子、有釦洞的帶狀部分，用布折出來，比較挺，釦洞也不容易破。',
      proTip: '持出和前立寬是常用參考值（1.5 cm、3 cm）。男襯衫通常右壓左，女襯衫相反，左壓右。做的時候兩片都要有前立，左右各一片。',
      shapes: sequence(
        [
          path('s5-cf', L(pt(gm.front.cfX, fnpY), pt(gm.front.cfX, hemY)), 'construction', { accent: 'indigo', duration: 0.9 }),
          path('s5-edge', L(pt(gm.front.cfX, fnpY), pt(E, fnpY), pt(E, hemY)), 'structure', { accent: 'indigo', duration: 1.2 }),
          path('s5-stitch', L(pt(S, fnpY), pt(S, hemY)), 'structure', { accent: 'indigo', dashArray: '0.35 0.35', duration: 1.2 }),
          path('s5-cut', L(pt(E, fnpY), pt(cutX, fnpY), pt(cutX, hemY), pt(E, hemY)), 'construction', { accent: 'amber', duration: 1.4 }),
          dimH('s5-d1', gm.front.cfX, E, hemY + 1.8, `${OVERLAP}`, k, { offset: { dx: 0, dy: 1.3 * k } }),
          dimH('s5-d2', S, E, hemY + 5.6, `${BAND}`, k),
          dimH('s5-d3', E, cutX, hemY + 1.8, `${FOLD}`, k, { offset: { dx: 0, dy: 1.3 * k } }),
        ],
        0.1,
        0.65,
      ),
    },
    {
      id: 'step-6-buttons',
      title: '釦位與左胸口袋',
      formula: `釦距 = (最下釦 − 最上釦) ÷ ${N_BTN - 1} = ${fmt(btnGap)} cm`,
      action: `釦子都在前中心線上。最上面一顆在領圍線下 7 cm（${fmt(y1)} cm），最下面一顆在腰圍線下 6 cm（${fmt(y5)} cm），中間平分，共 ${N_BTN} 顆，釦距 ${fmt(btnGap)} cm。左胸口袋寬 ${POCKET_W} cm、高 ${POCKET_H} cm，上緣在胸圍線上 1 cm，畫在 BP 附近。`,
      why: '釦子等距，扣起來才不會某一段特別鬆或緊。最上面的釦子離領子太遠，領口會開得太低；太近，又擠在領座上。口袋放在胸前，位置太高會頂到領子，太低看起來像肚子上的口袋。',
      proTip: `領座上還有 1 顆釦子，另外算。釦位和口袋位置是設計值，要先把衣服穿在人台上，用粉筆點出位置，再回來修改。`,
      shapes: sequence(
        [
          ...buttonsAt('s6-btn', btnPts, 0.55, 0, 0.35),
          closed('s6-pocket', pocketShape, { accent: 'indigo', fill: FILL_I, duration: 1.4 }),
          dimV('s6-pw', pkR + 1.6, pkT, pkB, `${POCKET_H}`, k, 1),
          dimH('s6-ph', pkL, pkR, pkT - 1.6, `${POCKET_W}`, k, { offset: { dx: 0, dy: -1.2 * k } }),
        ],
        0.1,
        0.5,
      ),
    },
    {
      id: 'step-7-cap',
      title: '袖子：用新袖襱算袖山高和袖幅',
      formula: `袖山高 = (肩點中點到胸圍線 + ${DROP}) × 5/6 = ${fmt(sl.capH)} cm`,
      action: `量新袖襱：前 AH ${fmt(sl.ahF)} cm、後 AH ${fmt(sl.ahB)} cm，合計 ${fmt(ahTotal)} cm。袖山高是 ${fmt(sl.capH)} cm。從袖山點往下量袖山高，畫袖幅線；再從袖山點斜著量前 AH、後 AH + 1，找到前後腋下點。袖幅是 ${fmt(sl.fHalf + sl.bHalf)} cm。`,
      why: '袖子是跟著袖襱做的：袖襱降低了，袖山高就要跟著算新的。袖山曲線一定要比袖襱稍長一點，多出來的量叫「吃勢」，縫的時候把它均勻吃進去，肩膀才會圓。',
      proTip: '袖襱的長度要用皮尺立起來沿著曲線量，不能用直線量。這一課的袖子畫法和 5-3 一樣，只是 AH 和袖山高換成新的數字。',
      shapes: sequence(
        [
          path('s7-cl', L(pt(ox, oy - 1.5), pt(ox, oy + sleeveLen)), 'construction', { accent: 'indigo', duration: 0.9 }),
          path('s7-ul', L(UBs, UFs), 'construction', { accent: 'indigo', duration: 0.9 }),
          dot('s7-top', capTop, '袖山點', { labelOffset: { dx: 0, dy: -1 * k } }),
          path('s7-sl-f', L(capTop, UFs), 'construction', { accent: 'indigo', duration: 0.9 }),
          path('s7-sl-b', L(capTop, UBs), 'construction', { accent: 'indigo', duration: 0.9 }),
          dimV('s7-h', ox - 1.6, oy, oy + sl.capH, fmt(sl.capH), k, -1),
          text('s7-ahf', pt(ox + sl.fHalf / 2 + 1.5, oy + sl.capH / 2 - 0.5), `前 AH ${fmt(sl.ahF)}`, { anchor: 'start', accent: 'amber', weight: 'semibold' }),
          text('s7-ahb', pt(ox - sl.bHalf / 2 - 1.5, oy + sl.capH / 2 - 0.5), `後 AH+1 ${fmt(sl.ahB + 1)}`, { anchor: 'end', accent: 'amber', weight: 'semibold' }),
        ],
        0.1,
        0.55,
      ),
    },
    {
      id: 'step-8-sleeve',
      title: '袖山曲線、袖下、袖口與袖叉',
      formula: `袖山曲線 ${fmt(sl.lenF + sl.lenB)} cm，吃勢 = ${fmt(sl.ease)} cm`,
      action: `畫出前後袖山曲線，前面略往外凸、後面凸得多一點。曲線量起來是 ${fmt(sl.lenF + sl.lenB)} cm，比 AH 多 ${fmt(sl.ease)} cm，就是吃勢。袖長（不含袖口布）畫到 ${fmt(sleeveLen)} cm，袖口收窄成 ${fmt(cuffW)} cm，兩邊垂直畫下去，再連到袖口。袖叉開在後側，從袖口往上 ${SLIT} cm。`,
      why: `袖口收窄是因為手腕比上臂細；收到 ${fmt(cuffW)} cm，比袖口布 ${CUFF_LEN} cm 多出 ${fmt(cuffW - CUFF_LEN)} cm，這段量要摺成袖口褶縫進袖口布。袖叉是讓手能穿過窄袖口的開口，要開在手臂自然下垂時看不到的後側。`,
      proTip: `吃勢是 AH 的 ${fmt((sl.ease / ahTotal) * 100, 0)}%。襯衫布料薄，通常吃得進去；布料偏硬的話要少吃一點。袖叉位置在後半袖口的中間，是常見做法，不同書略有出入。`,
      shapes: sequence(
        [
          path('s8-cap', L(...capPoly), 'structure', { accent: 'indigo', strokeWidth: 1.2, duration: 1.8 }),
          path('s8-under-b', L(UBs, wB), 'structure', { accent: 'indigo', duration: 0.9 }),
          path('s8-under-f', L(UFs, wF), 'structure', { accent: 'indigo', duration: 0.9 }),
          path('s8-wrist', L(wB, wF), 'structure', { accent: 'indigo', duration: 0.9 }),
          path('s8-slit', L(slitTop, slitBot), 'structure', { accent: 'amber', duration: 0.9 }),
          dimV('s8-slit-d', slitX - 1.6, slitTop.y, slitBot.y, `${SLIT}`, k, -1),
          dimH('s8-wd', wB.x, wF.x, wB.y + 1.8, fmt(cuffW), k),
        ],
        0.1,
        0.6,
      ),
    },
    {
      id: 'step-9-cuff',
      title: '袖口布',
      formula: `袖口布長 = 腕圍約 16 + 鬆份 4 + 持出 2 = ${CUFF_LEN} cm；寬 ${CUFF_H} cm`,
      action: `袖口布是一個長 ${CUFF_LEN} cm、寬 ${CUFF_H} cm 的長方形，對折起來用，所以畫成寬 ${2 * CUFF_H} cm。中間畫折線，前端兩個角修圓。釦子釘在持出那一端，離邊 1.2 cm。袖叉條另外裁一條 2.5 × ${plLen} cm 的長條。`,
      why: `袖口布要比手腕鬆一點，手才進得去，所以腕圍加 4 cm 鬆份。袖子下端是 ${fmt(cuffW)} cm，比袖口布長，多的 ${fmt(cuffW - CUFF_LEN)} cm 用兩個褶收進去。袖叉條包在開口的邊緣，不讓布邊散開。`,
      proTip: `腕圍 16 cm 只是參考，請改成自己量到的數字。袖口布常常會加一層襯（接著襯），這樣站得直、不容易變形。`,
      shapes: sequence(
        [
          closed('s9-cuff', cuffOutline, { accent: 'indigo', strokeWidth: 1.2, fill: FILL_I, duration: 1.6 }),
          path('s9-fold', L(pt(cuX, cuY + CUFF_H), pt(cuX + CUFF_LEN, cuY + CUFF_H)), 'construction', { accent: 'amber', duration: 0.9 }),
          ...buttonsAt('s9-btn', [pt(cuX + CUFF_LEN - 1.2 - 0.6, cuY + CUFF_H / 2)], 0.55, 0),
          dimH('s9-d1', cuX, cuX + CUFF_LEN, cuY - 1.6, `${CUFF_LEN}`, k, { offset: { dx: 0, dy: -1.2 * k } }),
          dimV('s9-d2', cuX - 1.6, cuY, cuY + 2 * CUFF_H, `${2 * CUFF_H}`, k, -1),
          closed('s9-pl', plShape, { accent: 'indigo', fill: FILL_I, duration: 1.0 }),
        ],
        0.1,
        0.7,
      ),
    },
    {
      id: 'step-10-collar-base',
      title: '翻領：領圍線、領座與領面',
      formula: `領圍線長 = 後 ${fmt(info.back)} + 前 ${fmt(info.front)} + 持出 ${OVERLAP} = ${fmt(LEN)} cm`,
      action: `量衣身領圍：後領圍 ${fmt(info.back)} cm、前領圍 ${fmt(info.front)} cm，加上持出 ${OVERLAP} cm，領圍線長 ${fmt(LEN)} cm。畫一條向下彎的領圍線（前端比後中心低 ${COLLAR_DROP} cm）。後中心往上量領座 ${STAND} cm 做翻折線，再往上量領面 ${FALL} cm。`,
      why: '翻領是一片領：靠脖子的一段站起來叫領座，上面翻下來的叫領面。領面要比領座寬一點點（這裡多 1 cm），翻下來才能蓋住領子和衣身的縫線。領圍線向下彎，領子才會貼著肩膀往外倒。',
      proTip: '領圍線長要「量衣身」，不要用原型的數字；領子的縫份、衣身的領圍有任何改動，這個長度都要重量。領的詳細畫法在 6-5。',
      shapes: sequence(
        [
          path('s10-seam', L(...cSeam), 'structure', { accent: 'indigo', strokeWidth: 1.2, duration: 1.4 }),
          dot('s10-cb', backAtCollar, '後中心', { accent: 'slate', labelOffset: { dx: 0.2 * k, dy: 2.8 * k }, anchor: 'start' }),
          dot('s10-snp', snpAt, 'SNP', { labelOffset: { dx: 0, dy: 2.8 * k } }),
          path('s10-fold', L(...cFold), 'construction', { accent: 'amber', duration: 1.4 }),
          dimV('s10-d1', cx0 - 1.6, cy0, cy0 - STAND, `${STAND}`, k, -1),
          dimV('s10-d2', cx0 - 1.6, cy0 - STAND, cy0 - STAND - FALL, `${FALL}`, k, -1),
        ],
        0.1,
        0.7,
      ),
    },
    {
      id: 'step-11-collar',
      title: '翻領：外緣與領尖',
      formula: `領面寬：後 ${STAND + FALL} cm → 前 ${STAND + FALL_F} cm`,
      action: `把後中心的領面上緣（離領圍線 ${STAND + FALL} cm）和前端（離領圍線 ${STAND + FALL_F} cm）用圓順的曲線連起來，前端修成圓角。領子就完成了。釦子扣起來時，領座上有一顆釦子，領子是敞開的。`,
      why: '領的外緣從後面窄、到前面稍微變寬，穿起來領子翻出來的樣子才會自然，也不會一翻就往內捲。前端修圓比較不容易翹起來。',
      proTip: '想要領尖尖的，就把前端留成角，領寬再加 0.5 cm。領型是設計值，領寬 6～8 cm 的襯衫領都很常見。',
      shapes: sequence(
        [
          path('s11-edge', L(...cEdge), 'structure', { accent: 'indigo', strokeWidth: 1.2, duration: 1.6 }),
          path('s11-out', `${L(...cOut)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.2, fill: FILL_I, duration: 1.8 }),
          dimV('s11-d1', cx0 - 1.6, cy0, cy0 - STAND - FALL, `${STAND + FALL}`, k, -1, { offset: { dx: -2.2 * k, dy: 0 } }),
        ],
        0.1,
        0.9,
      ),
    },
    {
      id: 'step-12-check',
      title: '檢查縫線長度',
      formula: '要縫在一起的邊，長度一樣（或知道差多少）',
      action: `脇邊：前、後都是 ${fmt(sideLen)} cm，一樣。肩線：後肩比前肩長 ${fmt(shoulderDiff)} cm，這是肩線的吃勢。袖山：袖山曲線 ${fmt(sl.lenF + sl.lenB)} cm、袖襱 ${fmt(ahTotal)} cm，吃勢 ${fmt(sl.ease)} cm。領子：領圍線 ${fmt(LEN)} cm，衣身領圍加持出也是 ${fmt(LEN)} cm。袖口：袖子下端 ${fmt(cuffW)} cm，袖口布 ${CUFF_LEN} cm，差的是 2 個褶。`,
      why: '紙型畫好了，一定要檢查一遍。縫在一起的邊不一樣長，不是這邊多出一塊、就是那邊被拉歪。有意思讓它不一樣長的地方（袖山吃勢、袖口褶），也要知道是差多少、在哪裡收掉。',
      proTip: '做法：用皮尺立起來沿著線量，一邊量一邊記。檢查表上每一項都對了，才可以裁布。',
      shapes: sequence(
        [
          path('s12-side-b', L(...sideB), 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true, duration: 0.8 }),
          path('s12-side-f', L(...sideF), 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true, duration: 0.8 }),
          path('s12-sh-b', L(...gm.back.shoulder), 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true, duration: 0.8 }),
          path('s12-sh-f', L(...gm.front.shoulder), 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true, duration: 0.8 }),
          path('s12-cap', L(...capPoly), 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true, duration: 1.2 }),
          path('s12-arm-b', L(...gm.back.arm), 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true, duration: 0.8 }),
          path('s12-arm-f', L(...gm.front.arm), 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true, duration: 0.8 }),
          path('s12-collar', L(...cSeam), 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true, duration: 1 }),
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
      formula: '前片 ×2、後片 ×1、育克 ×2、袖 ×2、領 ×2、袖口布 ×4、袖叉條 ×2、口袋 ×1',
      action: '把每一片的外框描一次，標上名字。前片左右各一片，後片裁一片（後中心放在布的折雙上），育克和領都是兩片（面和裡）。袖口布每隻袖子 2 片，共 4 片。',
      why: '裁片名稱和數量寫清楚，不然裁布時很容易少裁、多裁，或左右裁成同一邊。布紋線要平行於前中心線和後中心線。',
      proTip: '每一片都要加縫份（一般 1 cm，下襬 2～3 cm），再寫上布紋方向、合印和片數。這一課的圖沒有畫縫份。',
      shapes: [
        path('s13-front', `${L(...frontCut)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.0 }),
        path('s13-back', `${L(...backLow)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 1.5, duration: 2.0 }),
        path('s13-yoke', `${L(...yoke)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 3.0, duration: 1.4 }),
        path('s13-sleeve', `${L(...slOut)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 4.0, duration: 2.0 }),
        path('s13-slit', L(slitTop, slitBot), 'structure', { accent: 'amber', delay: 5.5, duration: 0.6 }),
        path('s13-collar', `${L(...cOut)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 5.0, duration: 1.4 }),
        path('s13-cuff', `${L(...cuffOutline)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 6.0, duration: 1.2 }),
        path('s13-plk', `${L(...plShape)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 6.6, duration: 0.8 }),
        path('s13-pocket', `${L(...pocketPiece)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 7.0, duration: 0.9 }),
        ...pieceLabel('s13-l1', pt((UF.x + E) / 2, g.bustLineY + 14), '前片', k, '×2', 7.4),
        ...pieceLabel('s13-l2', pt(UB.x / 2, g.bustLineY + 14), '後片', k, '×1（對折）', 7.5),
        ...pieceLabel('s13-l3', pt(g.backWidth / 2 + 1, yokeY - 2.6), '育克 ×2', k, undefined, 7.6),
        ...pieceLabel('s13-l4', pt(ox, oy + sl.capH + 8), '袖', k, '×2', 7.7),
        ...pieceLabel('s13-l5', pt(cx0 + LEN / 2, cy0 + 6.6 * k), '翻領 ×2', k, undefined, 7.8),
        ...pieceLabel('s13-l6', pt(cuX + CUFF_LEN / 2, cuY + 2 * CUFF_H + 2.4 * k), '袖口布 ×4', k, undefined, 7.9),
        ...pieceLabel('s13-l7', pt(plX + 1.25, cuY + plLen + 2.4 * k), '袖叉條 ×2', k, undefined, 8.0),
        ...pieceLabel('s13-l8', pt(pkX + POCKET_W / 2, cuY + POCKET_H + 4.5 * k), '口袋 ×1', k, undefined, 8.1),
      ],
    },
  ]);

  return {
    viewBox,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '成品胸圍', formula: 'B + 12 + 4 × 1.5', value: `${fmt(p.B + 18)} cm` },
      { label: '衣長', formula: `腰圍線下 ${SHIRT_LEN} cm`, value: `${fmt(hemY)} cm` },
      { label: '袖山高', formula: `(肩中點到胸圍線 + ${DROP}) × 5/6`, value: `${fmt(sl.capH)} cm` },
      { label: '袖山吃勢', formula: '袖山曲線 − AH', value: `${fmt(sl.ease)} cm` },
    ],
    base: gm.base,
    steps,
  };
}

// 避免未使用警告（arc、point、dim、crossY、len 之後可能用到）
void arc;
void point;
void dim;
void crossY;
void len;
void FILL_A;

const lesson: LessonModule = { id: '7-2', paramKeys: ['B', 'BL', 'W', 'SL'], build };
export default lesson;
