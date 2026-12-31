import type { LessonModule, PatternDraft } from '../types/pattern';
import { DASH, L, fmt, path, pt, text, type Pt } from './kit';
import {
  FILL_A,
  FILL_I,
  bandOutline,
  buttonsAt,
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
  twoPieceSleeve,
  viewBoxFrom,
} from './_unit7a';

/**
 * 7-8 騎士夾克：非對稱斜門襟（斜拉鍊）、左右不同的翻領、兩片袖、肩部與腋下活動量
 * 所有設計值（鬆份、斜度、持出、領高、縫線位置）都是常用的參考值，款式變化很大。
 */
const DROP = 3; // 腋下點下降
const EASE_SIDE = 3; // 每條脇邊的鬆份
const SHOULDER_OUT = 1; // 肩點往外
const JACKET_LEN = 8; // 衣長：腰圍線下
const SKEW = 10; // 斜門襟：下襬處離前中心
const OL = 3; // 上襟持出（蓋過拉鍊的量）
const STAND = 3; // 領座
const FALL = 4; // 領面
const SEAM_F = 4; // 袖縫線：前（袖幅線處）
const SEAM_B = 4.5; // 袖縫線：後
const SEAM_W = 4.5; // 袖縫線：袖口處
const CUFF = 28; // 袖口總寬（參考值）

function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const gm = makeGarment(params, { drop: DROP, eB: EASE_SIDE, eF: EASE_SIDE, backClose: 0.5, frontClose: 2 / 3, ext: SHOULDER_OUT, spread: SKEW / 2 + 2 });
  const { g, b, WL, p } = gm;
  const hemY = WL + JACKET_LEN;
  const UB = gm.back.U;
  const UF = gm.front.U;
  const cfX = gm.front.cfX;
  const fnpY = gm.front.fnp.y;
  const snpF = gm.front.shoulder[0];

  /* ----- 後片 ----- */
  const sideB = [UB, pt(UB.x, hemY)];
  const backOut = [...gm.back.neck, ...gm.back.shoulder.slice(1), ...gm.back.arm.slice(1), ...sideB.slice(1), pt(0, hemY)];

  /* ----- 前片：斜門襟 ----- */
  const edgeOver = [pt(cfX + OL, fnpY), pt(cfX + OL + SKEW, hemY)];
  const edgeUnder = [pt(cfX, fnpY), pt(cfX - SKEW, hemY)];
  const sideF = [UF, pt(UF.x, hemY)];
  const overOut = [...gm.front.neck, edgeOver[0], edgeOver[1], pt(UF.x, hemY), ...rev(gm.front.arm), snpF].filter((q, i, a) => i === 0 || Math.hypot(q.x - a[i - 1].x, q.y - a[i - 1].y) > 1e-6);
  const underOut = [...gm.front.neck, edgeUnder[0], edgeUnder[1], pt(UF.x, hemY), ...rev(gm.front.arm), snpF].filter((q, i, a) => i === 0 || Math.hypot(q.x - a[i - 1].x, q.y - a[i - 1].y) > 1e-6);
  const zipA = pt(cfX + OL / 2 - 0.3, fnpY);
  const zipB = pt(cfX + OL / 2 - 0.3 + SKEW, hemY);
  const tiltDeg = (Math.atan2(SKEW, hemY - fnpY) * 180) / Math.PI;
  const widthUnder = cfX - SKEW - UF.x;
  const widthOver = cfX + OL + SKEW - UF.x;

  /* ----- 領（左右不同） ----- */
  const info = neckInfo(g);
  const N = info.total;
  const lenOver = N + OL;
  const lenUnder = N;
  const mk = (l: number) => makeBand({ len: l, rise: 2.5, hBack: STAND + FALL, hFront: STAND + FALL + 0.5, centreOnCollarSide: false, collarUp: true });
  const cOver = mk(lenOver);
  const cUnder = mk(lenUnder);

  /* ----- 袖 ----- */
  const sleeveLen = p.SL;
  const probe = makeSleeve(params, b, { len: sleeveLen });
  const cuffW = Math.min(CUFF, probe.fHalf + probe.bHalf - 6);
  const sl = makeSleeve(params, b, { len: sleeveLen, cuffW });
  const two = twoPieceSleeve(sl, SEAM_F, SEAM_B, SEAM_W);

  /* ----- 配置 ----- */
  const bounds = (ps: Pt[]) => ({ minX: Math.min(...ps.map((q) => q.x)), maxX: Math.max(...ps.map((q) => q.x)), minY: Math.min(...ps.map((q) => q.y)), maxY: Math.max(...ps.map((q) => q.y)) });
  const overB = bounds(overOut);
  const underB = bounds(underOut);
  const GAP = 7;
  const tUnder = overB.maxX + GAP - underB.minX;
  const underP = shiftP(underOut, tUnder, 0);
  const underEdgeP = shiftP(edgeUnder, tUnder, 0);
  const underNeckP = shiftP(gm.front.neck, tUnder, 0);
  void underNeckP;
  const underMax = underB.maxX + tUnder;
  // 完整一片袖（講解用）放在前片右邊，兩片袖再放在它的右邊
  const fullX = underMax + GAP + sl.bHalf + 1;
  const fullY = 0;
  const fullOut = sl.outline(fullX, fullY);
  const fullRight = fullX + sl.fHalf;
  const bigB = bounds(two.big);
  const smallB = bounds(two.small);
  const sx0 = fullRight + GAP - bigB.minX;
  const bigP = shiftP(two.big, sx0, 0);
  const sx1 = sx0 + bigB.maxX + GAP - smallB.minX;
  const smallP = shiftP(two.small, sx1, 0);
  const smallMax = bounds(smallP).maxX;
  // 領放在下面
  const cy = hemY + 14;
  const cxO = 2;
  const cxU = cxO + lenOver + 8;
  const outOver = bandOutline(cOver, { dx: cxO, dy: cy, tipSkew: 3 });
  const outUnder = bandOutline(cUnder, { dx: cxU, dy: cy, roundFront: 1.6 });
  const seamOver = shiftP(cOver.seam, cxO, cy);
  const seamUnder = shiftP(cUnder.seam, cxU, cy);
  const edgeOverC = shiftP(cOver.edge, cxO, cy);

  const rightEnd = Math.max(smallMax, cxU + lenUnder) + 5;
  const k = Math.max(1, (rightEnd + 6) / 63);
  const viewBox = viewBoxFrom([pt(-6, -9), pt(rightEnd, cy + 6.8 * k)], 0);

  const topLenB = len([g.backSNP, gm.back.shoulder[1]]);
  const topLenF = len(gm.front.shoulder);
  const ahTotal = sl.ahF + sl.ahB;

  const steps = numberSteps([
    {
      id: 'step-1-design',
      title: '先看款式、決定尺寸',
      formula: `成品胸圍 = B + 12 + 12 = ${fmt(p.B + 24)} cm；斜門襟離前中心 ${SKEW} cm`,
      action: `這件是騎士夾克：斜向拉鍊門襟、左右不一樣的翻領、兩片袖、衣長短。設計值（參考值）：成品胸圍 ${fmt(p.B + 24)} cm（裡面要穿厚一點的衣服），腋下點下降 ${DROP} cm，肩點往外 ${SHOULDER_OUT} cm，衣長在腰圍線下 ${JACKET_LEN} cm，袖長 ${fmt(p.SL)} cm。`,
      why: '騎士夾克常用較硬的皮革或厚布，布料不太會伸縮，所以身體要有足夠的鬆份。騎車時手要往前伸，肩膀、背和腋下的活動量比一般外套更重要。這些尺寸是起點，實際要看布料厚薄調整。',
      proTip: '騎士夾克的款式變化很多，這一課做的是常見的「斜拉鍊、兩片袖、短版」。如果你的設計稿不一樣（例如雙排釦、有腰帶），可以依 7-1 的流程重新設定尺寸。',
      shapes: sequence(
        [
          text('s1-t0', pt(cfX + 10, 3), '尺寸設定表（參考值）', { anchor: 'start', size: 'md', accent: 'slate', weight: 'semibold' }),
          text('s1-t1', pt(cfX + 10, 3 + 2.4 * k), `成品胸圍　B + 24 = ${fmt(p.B + 24)}`, { anchor: 'start', accent: 'indigo' }),
          text('s1-t2', pt(cfX + 10, 3 + 4.4 * k), `腋下降 ${DROP}　肩點外 ${SHOULDER_OUT}`, { anchor: 'start', accent: 'indigo' }),
          text('s1-t3', pt(cfX + 10, 3 + 6.4 * k), `衣長　腰圍線下 ${JACKET_LEN} cm`, { anchor: 'start', accent: 'indigo' }),
          text('s1-t4', pt(cfX + 10, 3 + 8.4 * k), `斜度 ${SKEW} cm　持出 ${OL} cm`, { anchor: 'start', accent: 'indigo' }),
        ],
        0.1,
        0.5,
      ),
    },
    {
      id: 'step-2-activity',
      title: '肩部與腋下的活動量',
      formula: `肩點外移 ${SHOULDER_OUT}；腋下點降 ${DROP}、外移 ${EASE_SIDE} cm`,
      action: `前、後肩點 SP 各沿肩線往外 ${SHOULDER_OUT} cm，肩膀變寬一點。腋下點從原型的位置往下 ${DROP} cm、往外 ${EASE_SIDE} cm。後肩褶關 5 成，剩下的量留在肩線當吃勢；前片胸褶關 2/3。袖襱重新畫圓順。`,
      why: '手往前伸、往上抬時，背部和肩膀的布會被拉緊。肩點往外、腋下降低、脇邊加鬆份，這三件事都是在給手臂多一點空間。硬挺的布料不會伸縮，這些量一定要先給足。',
      proTip: '腋下降越多，手越好動，但手放下來時，腋下的布會堆起來。騎士夾克是「騎車姿勢」的衣服，所以寧可站著看起來鬆一點。',
      shapes: sequence(
        [
          path('s2-arm-b', L(...gm.back.arm), 'structure', { accent: 'indigo', duration: 1.2 }),
          path('s2-arm-f', L(...gm.front.arm), 'structure', { accent: 'indigo', duration: 1.2 }),
          path('s2-sh-b', L(...gm.back.shoulder), 'structure', { accent: 'indigo', duration: 0.8 }),
          path('s2-sh-f', L(...gm.front.shoulder), 'structure', { accent: 'indigo', duration: 0.8 }),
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
      id: 'step-3-length',
      title: '脇邊、衣長與後中心',
      formula: `衣長 = 腰圍線下 ${JACKET_LEN} cm（${fmt(hemY)} cm）`,
      action: `脇邊從腋下點垂直往下，畫到下襬線。下襬線是水平線，在腰圍線下 ${JACKET_LEN} cm（${fmt(hemY)} cm）。後中心線垂直畫到下襬。騎士夾克很短，下襬通常會再加一條腰帶（下襬帶）收邊，這一課不畫。`,
      why: '短版夾克的下襬剛好在腰到臀之間，騎車時不會被座椅壓住，也不會因為彎腰而往上縮。脇邊垂直畫，是因為下襬有腰帶束緊，不需要再展開。',
      proTip: '前後脇邊長度要一樣。這一課的脇邊是垂直的，所以只要下襬線是水平，前後自然一樣長：' + `${fmt(hemY - UB.y)} cm。`,
      shapes: sequence(
        [
          path('s3-cb', L(g.A, pt(0, hemY)), 'structure', { accent: 'indigo', duration: 1.0 }),
          path('s3-side-b', L(...sideB), 'structure', { accent: 'indigo', duration: 1.0 }),
          path('s3-hem-b', L(pt(0, hemY), sideB[1]), 'structure', { accent: 'indigo', duration: 0.9 }),
          path('s3-side-f', L(...sideF), 'structure', { accent: 'indigo', duration: 1.0 }),
          dimV('s3-len', -3, WL, hemY, `${JACKET_LEN}`, k, -1),
        ],
        0.1,
        0.6,
      ),
    },
    {
      id: 'step-4-zip',
      title: '斜向門襟：拉鍊線與持出',
      formula: `拉鍊線：領圍線處在前中心，下襬處離前中心 ${SKEW} cm（斜 ${fmt(tiltDeg, 0)}°）`,
      action: `從前頸點 FNP 附近往下畫一條斜線，到下襬離前中心 ${SKEW} cm 的位置，這是拉鍊線（斜 ${fmt(tiltDeg, 0)}°）。上襟（蓋在上面的那片）從拉鍊線再往外加持出 ${OL} cm；下襟（在下面的那片）剛好到拉鍊線。兩片都畫在同一張前片上，用不同顏色區分。`,
      why: '騎士夾克的拉鍊是斜的，一邊壓在另一邊上面，擋風又有特色。上襟比拉鍊多出 3 cm，蓋住拉鍊齒；下襟只到拉鍊，所以兩片前片的寬度不一樣，要分開畫、分開裁。',
      proTip: `斜度越大，造型越強烈，但下襟會越窄。拉鍊也要記得買「開尾拉鍊」，長度大約是斜線長：${fmt(len([zipA, zipB]))} cm。`,
      shapes: sequence(
        [
          path('s4-zip', L(zipA, zipB), 'construction', { accent: 'amber', duration: 1.2 }),
          path('s4-over', L(...edgeOver), 'structure', { accent: 'indigo', duration: 1.2 }),
          path('s4-under', L(...edgeUnder), 'structure', { accent: 'amber', duration: 1.2 }),
          path('s4-hem-o', L(pt(UF.x, hemY), edgeOver[1]), 'structure', { accent: 'indigo', duration: 1.0 }),
          path('s4-hem-u', L(pt(UF.x, hemY), edgeUnder[1]), 'structure', { accent: 'amber', duration: 1.0 }),
          dimH('s4-d', cfX, cfX - SKEW, hemY + 1.8, `${SKEW}`, k, { offset: { dx: 0, dy: 1.3 * k } }),
          text('s4-t1', pt(cfX + OL + SKEW + 1, hemY - 3), '上襟', { anchor: 'start', accent: 'indigo', weight: 'semibold', delay: 1.2 }),
          text('s4-t2', pt(cfX - SKEW - 1, hemY + 3.4), '下襟', { anchor: 'end', accent: 'amber', weight: 'semibold', delay: 1.4 }),
        ],
        0.1,
        0.65,
      ),
    },
    {
      id: 'step-5-front-pieces',
      title: '兩片前片的寬度',
      formula: `上襟寬 = ${fmt(widthOver)} cm；下襟寬 = ${fmt(widthUnder)} cm（脇邊到前端）`,
      action: `上襟（在上）從脇邊到前端寬 ${fmt(widthOver)} cm；下襟從脇邊到前端寬 ${fmt(widthUnder)} cm，窄 ${fmt(widthOver - widthUnder)} cm。領圍線在上襟延伸到前端（多 ${OL} cm），在下襟畫到前中心為止。`,
      why: '兩片前片的肩線、袖襱、脇邊完全一樣，不同的只有前端。這樣兩片縫在身體兩側，扣起來之後，拉鍊斜著跨過前中心。如果前端的位置算錯，兩邊領口就接不起來。',
      proTip: '左右不同的紙型，布紋線要小心：兩片都用平行於「前中心線」的方向，不是平行於斜線。標記清楚哪一片是左、哪一片是右，要用鏡射裁出。',
      shapes: sequence(
        [
          path('s5-neck-o', L(gm.front.neck[gm.front.neck.length - 1], edgeOver[0]), 'structure', { accent: 'indigo', duration: 0.8 }),
          dimH('s5-wo', UF.x, cfX + OL + SKEW, hemY + 6, fmt(widthOver), k),
          dimH('s5-wu', UF.x, cfX - SKEW, hemY + 10, fmt(widthUnder), k, { accent: 'amber' }),
        ],
        0.1,
        0.8,
      ),
    },
    {
      id: 'step-6-collar',
      title: '非對稱翻領：左右長度不同',
      formula: `領圍長 ${fmt(N)} cm；上襟側 = ${fmt(lenOver)} cm、下襟側 = ${fmt(lenUnder)} cm`,
      action: `量衣身領圍：後 ${fmt(info.back)} cm、前 ${fmt(info.front)} cm，合計 ${fmt(N)} cm。領子左右各一片，後中心縫在一起。上襟側領圍線要加持出 ${OL} cm，長 ${fmt(lenOver)} cm，領尖斜長；下襟側剛好 ${fmt(lenUnder)} cm，領尖修圓。領座 ${STAND} cm，領面 ${FALL} cm，總寬 ${STAND + FALL} cm。`,
      why: '一般的領子左右一樣，一片領對折裁就可以。這件夾克的上襟和下襟前端位置不同，領子縫上去的長度就不一樣，所以只能左右各裁一片。上襟的領尖長、尖，壓在上面，有騎士夾克的氣勢。',
      proTip: `領座 ${STAND} cm、領面 ${FALL} cm 是參考值。皮革領比布領厚，領面要比領座多 1 cm 以上，才蓋得住縫線。`,
      shapes: sequence(
        [
          path('s6-over', `${L(...outOver)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.2, fill: FILL_I, duration: 1.8 }),
          path('s6-under', `${L(...outUnder)} Z`, 'structure', { accent: 'amber', strokeWidth: 1.2, fill: FILL_A, duration: 1.8 }),
          path('s6-seam-o', L(...seamOver), 'structure', { accent: 'indigo', duration: 1.0 }),
          path('s6-seam-u', L(...seamUnder), 'structure', { accent: 'amber', duration: 1.0 }),
          text('s6-to', pt(cxO + lenOver / 2, cy + 3.2 * k), `上襟側 ${fmt(lenOver)}`, { anchor: 'middle', accent: 'indigo', weight: 'semibold', delay: 1.6 }),
          text('s6-tu', pt(cxU + lenUnder / 2, cy + 3.2 * k), `下襟側 ${fmt(lenUnder)}`, { anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 1.8 }),
        ],
        0.1,
        0.8,
      ),
    },
    {
      id: 'step-7-sleeve',
      title: '袖子：先畫一片袖',
      formula: `袖山高 ${fmt(sl.capH)} cm；袖幅 ${fmt(sl.fHalf + sl.bHalf)} cm；袖口 ${fmt(cuffW)} cm`,
      action: `新袖襱 AH：前 ${fmt(sl.ahF)} cm、後 ${fmt(sl.ahB)} cm，合計 ${fmt(ahTotal)} cm。先照一般的方法畫一片袖：袖山高 ${fmt(sl.capH)} cm、袖幅 ${fmt(sl.fHalf + sl.bHalf)} cm，袖山曲線 ${fmt(sl.lenF + sl.lenB)} cm（吃勢 ${fmt(sl.ease)} cm）。袖長 ${fmt(sleeveLen)} cm，袖口收到 ${fmt(cuffW)} cm（參考值）。`,
      why: '兩片袖是從一片袖「切開、重新配置」做出來的，所以第一步要有一片完整的袖子，袖山和袖襱的關係都已經確定。袖子切成兩片以後，總長度和袖山曲線不會變。',
      proTip: '皮革不好吃勢，袖山吃勢要少（約 AH 的 3～5%），這裡的吃勢比較多，是以一般布料為例。皮革夾克要把袖山高再降 1 cm 左右。',
      shapes: sequence(
        [
          path('s7-outline', `${L(...fullOut)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.2, fill: FILL_I, duration: 2.0 }),
          path('s7-cl', L(pt(fullX, fullY - 1.5), pt(fullX, fullY + sleeveLen)), 'construction', { accent: 'indigo', duration: 0.9 }),
          path('s7-ul', L(pt(fullX + sl.UB.x, fullY + sl.capH), pt(fullX + sl.UF.x, fullY + sl.capH)), 'construction', { accent: 'indigo', duration: 0.9 }),
        ],
        0.1,
        0.8,
      ),
    },
    {
      id: 'step-8-split',
      title: '兩片袖：決定縫線的位置',
      formula: `前縫線離前腋下 ${SEAM_F} cm；後縫線離後腋下 ${SEAM_B} cm；袖口處各離 ${SEAM_W} cm`,
      action: `在袖幅線上，從前腋下點往內量 ${SEAM_F} cm、從後腋下點往內量 ${SEAM_B} cm，各做一個記號，往上對到袖山曲線，往下連到袖口離邊緣 ${SEAM_W} cm 的位置。這兩條線把袖子分成中間的大袖和兩側的細條。`,
      why: '兩片袖的縫線不在腋下，而是移到手臂的前側和後側，這樣手臂彎起來時，縫線落在手肘的內外兩側，袖子比較順，也比較貼手臂。腋下那條縫消失了，改由小袖連起來。',
      proTip: '前、後縫線距離不一樣（4 和 4.5 cm），是因為後面的袖山曲線比較凸。這兩個數字是參考值，各家有 2～4 cm 的差別。',
      shapes: sequence(
        [
          path('s8-seamF', L(...shiftP(two.seamF, fullX, fullY)), 'structure', { accent: 'amber', duration: 1.2 }),
          path('s8-seamB', L(...shiftP(two.seamB, fullX, fullY)), 'structure', { accent: 'amber', duration: 1.2 }),
          dimH('s8-df', fullX + sl.fHalf - SEAM_F, fullX + sl.fHalf, fullY + sl.capH + 2, `${SEAM_F}`, k),
          dimH('s8-db', fullX - sl.bHalf, fullX - sl.bHalf + SEAM_B, fullY + sl.capH + 2, `${SEAM_B}`, k),
        ],
        0.1,
        0.8,
      ),
    },
    {
      id: 'step-9-pieces',
      title: '大袖與小袖',
      formula: `大袖 = 兩條縫線中間；小袖 = 前後兩條細條在袖下接起來`,
      action: `大袖是兩條縫線中間的那一片。兩條細條（前、後）剪下來，把前面那條轉一點角度（約 ${fmt(Math.abs(two.rotDeg))}°），貼到後面那條的外側，袖下線對齊，接成一片，就是小袖。小袖兩邊的縫線長度和大袖一樣：前 ${fmt(two.seamLenF)} cm、後 ${fmt(two.seamLenB)} cm。`,
      why: '小袖就是原本一片袖的「袖下」部分，把前後兩條細條接起來，袖下就沒有縫線，穿的時候手臂內側很平順。大小袖的縫線是同一條線，所以長度要一樣。',
      proTip: '做這個步驟最簡單的方法：用紙描出細條，剪下來，對齊袖下線貼好，再描新的邊。袖子還要加手肘的彎度和吃勢，那是 5-13 的內容，這一課只畫基本形。',
      shapes: sequence(
        [
          path('s9-big', `${L(...bigP)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.2, fill: FILL_I, duration: 1.8 }),
          path('s9-small', `${L(...smallP)} Z`, 'structure', { accent: 'amber', strokeWidth: 1.2, fill: FILL_A, duration: 1.8 }),
          text('s9-tb', pt(sx0 + (bigB.minX + bigB.maxX) / 2, sleeveLen / 2), '大袖', { anchor: 'middle', size: 'md', accent: 'indigo', weight: 'semibold', delay: 1.6 }),
          text('s9-ts', pt(sx1 + (smallB.minX + smallB.maxX) / 2, sleeveLen / 2), '小袖', { anchor: 'middle', size: 'md', accent: 'amber', weight: 'semibold', delay: 1.8 }),
        ],
        0.1,
        0.8,
      ),
    },
    {
      id: 'step-10-check',
      title: '檢查縫線長度',
      formula: '縫在一起的邊，長度一樣（或知道差多少）',
      action: `肩線：後肩 ${fmt(topLenB)} cm、前肩 ${fmt(topLenF)} cm，後肩多 ${fmt(topLenB - topLenF)} cm（吃勢）。脇邊：前後都是 ${fmt(hemY - UB.y)} cm。袖山曲線 ${fmt(sl.lenF + sl.lenB)} cm、袖襱 ${fmt(ahTotal)} cm，吃勢 ${fmt(sl.ease)} cm。大小袖縫線：前 ${fmt(two.seamLenF)} cm、後 ${fmt(two.seamLenB)} cm，兩片一樣長。領子：上襟側 ${fmt(lenOver)} cm、下襟側 ${fmt(lenUnder)} cm。`,
      why: '騎士夾克的布料硬，縫線長度差一點點就會起皺，又不好拆。所以紙型階段一定要先檢查：肩線、脇邊、袖山、大小袖縫線、領圍，五種縫線都要核對。',
      proTip: '領子長度最容易錯：因為左右不一樣。先量好上襟側和下襟側的衣身領圍（含持出），再和領子的縫線比較。',
      shapes: sequence(
        [
          path('s10-sh-b', L(...gm.back.shoulder), 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true, duration: 0.8 }),
          path('s10-sh-f', L(...gm.front.shoulder), 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true, duration: 0.8 }),
          path('s10-arm-b', L(...gm.back.arm), 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true, duration: 1.0 }),
          path('s10-arm-f', L(...gm.front.arm), 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true, duration: 1.0 }),
          path('s10-seam', L(...shiftP(two.seamF, fullX, fullY)), 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true, duration: 0.8 }),
        ],
        0.1,
        0.6,
      ),
    },
    {
      id: 'step-11-final',
      title: '完成：所有裁片',
      formula: '後片 ×1（對折）、上襟 ×1、下襟 ×1、大袖 ×2、小袖 ×2、領 ×2',
      action: '把每一片的外框描一次，標上名字。後片後中心放在布的折雙上；上襟和下襟左右不一樣，各裁一片，裁的時候注意左右；大袖、小袖各裁 2 片（左右手）；領子上襟側、下襟側各一片。',
      why: '非對稱的衣服最怕裁錯邊，所以每一片都要標清楚「上襟」「下襟」「左」「右」。名稱和片數寫清楚，才不會少裁、多裁。',
      proTip: '每一片都要加縫份（皮革 0.7～1 cm，布料 1 cm）。這一課的圖沒有畫縫份。口袋、下襬帶、裡布等細節，可以依 7-1 的流程再加。',
      shapes: [
        path('s11-back', `${L(...backOut)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.0 }),
        path('s11-over', `${L(...overOut)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 1.2, duration: 2.0 }),
        path('s11-under', `${L(...underP)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 2.4, duration: 2.0 }),
        path('s11-big', `${L(...bigP)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 3.6, duration: 1.6 }),
        path('s11-small', `${L(...smallP)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 4.2, duration: 1.6 }),
        path('s11-co', `${L(...outOver)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 4.8, duration: 1.4 }),
        path('s11-cu', `${L(...outUnder)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 5.2, duration: 1.4 }),
        ...pieceLabel('s11-l1', pt(UB.x / 2, g.bustLineY + 8), '後片', k, '×1（對折）', 5.6),
        ...pieceLabel('s11-l2', pt((UF.x + cfX) / 2, g.bustLineY + 8), '上襟', k, '×1', 5.7),
        ...pieceLabel('s11-l3', pt(tUnder + (UF.x + cfX) / 2 - 2, g.bustLineY + 8), '下襟', k, '×1', 5.8),
        ...pieceLabel('s11-l4', pt(sx0 + (bigB.minX + bigB.maxX) / 2, sleeveLen / 2 + 6), '大袖', k, '×2', 5.9),
        ...pieceLabel('s11-l5', pt(sx1 + (smallB.minX + smallB.maxX) / 2, sleeveLen / 2 + 6), '小袖', k, '×2', 6.0),
        ...pieceLabel('s11-l6', pt(cxO + lenOver / 2, cy + 3.2 * k), '領（上襟側）', k, '×1', 6.1),
        ...pieceLabel('s11-l7', pt(cxU + lenUnder / 2, cy + 3.2 * k), '領（下襟側）', k, '×1', 6.2),
      ],
    },
  ]);

  void DASH;
  void buttonsAt;
  void hemCurve;
  void join;
  void lastPt;
  void underEdgeP;
  void edgeOverC;
  return {
    viewBox,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '成品胸圍', formula: 'B + 12 + 4 × 3', value: `${fmt(p.B + 24)} cm` },
      { label: '拉鍊斜度', formula: `下襬離前中心 ${SKEW} cm`, value: `${fmt(tiltDeg, 0)}°` },
      { label: '領圍線（上／下襟側）', formula: `領圍 + 持出 ${OL}／領圍`, value: `${fmt(lenOver)}／${fmt(lenUnder)} cm` },
      { label: '袖山吃勢', formula: '袖山曲線 − AH', value: `${fmt(sl.ease)} cm` },
    ],
    base: gm.base,
    steps,
  };
}

const lesson: LessonModule = { id: '7-8', paramKeys: ['B', 'BL', 'W', 'SL'], build };
export default lesson;
