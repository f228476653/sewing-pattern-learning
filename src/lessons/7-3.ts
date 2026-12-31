import type { LessonModule, PatternDraft } from '../types/pattern';
import { L, fmt, path, polygon, pt, text, translatePt, unit, type Pt } from './kit';
import {
  FILL_A,
  FILL_I,
  buttonsAt,
  dimH,
  dimV,
  dot,
  hemCurve,
  lastPt,
  len,
  makeGarment,
  notchMark,
  numberSteps,
  pieceLabel,
  rev,
  sequence,
  shiftP,
  viewBoxFrom,
} from './_unit7a';
import { offsetByTans, roundCorner, sampleSegs as sampleWithTans } from './_unit6a';

/**
 * 7-3 連袖罩衫：袖子和衣身連在一起裁（和服袖／連袖），寬鬆、圓擺、後開叉、領口貼邊
 * 所有設計值（鬆份、袖角度、袖長、袖口、衣長）都是常用的參考值。
 */
const DROP = 4; // 腋下點下降
const EASE_SIDE = 3; // 每條脇邊加的鬆份
const ALPHA = 25; // 袖上線的角度（水平線往下）
const BLOUSE_LEN = 12; // 衣長：腰圍線下
const FLARE = 2; // 下襬脇邊往外
const RISE = 5; // 圓擺：脇邊翹起
const UNDER_RISE = 3; // 袖口下端比腋下點「高」的量（垂直於袖上線）
const ROUND_R = 5; // 腋下圓角半徑
const NECK_FACE = 3.5;
const SLIT = 8;

interface Side {
  sp: Pt; // 肩點
  e: Pt; // 袖口上端
  cb: Pt; // 袖口下端
  w: number; // 袖口寬
  under: Pt[]; // 袖口下端 → 腋下 → 脇邊下端（含圓角）
  hemCorner: Pt;
}

function sideGeom(sp: Pt, u: Pt, dir: 1 | -1, ls: number, alpha: number, flare: number, hemTop: number, lu?: number): Side {
  const a = (alpha * Math.PI) / 180;
  const du = pt(dir * Math.cos(a), Math.sin(a));
  const nrm = dir === 1 ? pt(-Math.sin(a), Math.cos(a)) : pt(Math.sin(a), Math.cos(a));
  const e = pt(sp.x + du.x * ls, sp.y + du.y * ls);
  const dPerp = (u.x - e.x) * nrm.x + (u.y - e.y) * nrm.y;
  const w = dPerp - UNDER_RISE;
  let cb = pt(e.x + nrm.x * w, e.y + nrm.y * w);
  if (lu !== undefined) {
    const d = unit(pt(cb.x - u.x, cb.y - u.y));
    cb = pt(u.x + d.x * lu, u.y + d.y * lu);
  }
  const hemCorner = pt(u.x + dir * flare, hemTop);
  const r = roundCorner(cb, u, hemCorner, ROUND_R, 8);
  return { sp, e, cb, w: Math.hypot(e.x - cb.x, e.y - cb.y), under: [cb, ...r, hemCorner], hemCorner };
}

function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const o = { drop: DROP, eB: EASE_SIDE, eF: EASE_SIDE, backClose: 1, frontClose: 0, ext: 0 };
  const gm0 = makeGarment(params, { ...o, dxF: 0 });
  const { g, WL, p } = gm0;
  const hemY = WL + BLOUSE_LEN;
  const LS = Math.round(p.SL * 0.42); // 袖長（從肩點沿袖上線量）
  const hemTop = hemY - RISE;

  // 後片
  const UBp = gm0.back.U;
  const spB = gm0.back.shoulder[1];
  const sB = sideGeom(spB, UBp, 1, LS, ALPHA, FLARE, hemTop);
  // 前片（先用 dxF = 0 算出本地座標，再整片平移）
  const UF0 = gm0.front.U;
  const spF0 = gm0.front.shoulder[1];
  const sF0 = sideGeom(spF0, UF0, -1, LS, ALPHA, FLARE, hemTop, len([sB.cb, UBp]));
  const backMaxX = Math.max(sB.e.x, sB.cb.x, sB.hemCorner.x);
  const frontMinX = Math.min(sF0.e.x, sF0.cb.x, gm0.front.neck[0].x);
  const dxF = backMaxX + 9 - frontMinX;
  const gm = makeGarment(params, { ...o, dxF });
  const sh = (q: Pt): Pt => translatePt(q, dxF - gm0.dxF, 0);
  const sF: Side = { sp: sh(sF0.sp), e: sh(sF0.e), cb: sh(sF0.cb), w: sF0.w, under: sF0.under.map(sh), hemCorner: sh(sF0.hemCorner) };
  const UB = gm.back.U;
  const UF = gm.front.U;
  const cfX = gm.front.cfX;

  // 下襬
  const hemB = hemCurve(pt(0, hemY), pt(sB.hemCorner.x, hemY), RISE);
  const hemF = hemCurve(pt(cfX, hemY), pt(sF.hemCorner.x, hemY), RISE);
  const sideLenB = len([UB, sB.hemCorner]);

  // 外框
  const backOut = [...gm.back.neck, spB, sB.e, ...sB.under, ...rev(hemB).slice(1)];
  const frontOut = [...gm.front.neck, pt(cfX, hemY), ...hemF.slice(1), ...rev(sF.under), sF.e, sF.sp, gm.front.shoulder[0]];

  // 貼邊
  const bN = sampleWithTans(g.backNeckCurve, 12);
  const bOff = offsetByTans(bN.pts, bN.tans, NECK_FACE);
  const shB = unit(pt(spB.x - g.backSNP.x, spB.y - g.backSNP.y));
  const q1b = pt(g.backSNP.x + shB.x * 4, g.backSNP.y + shB.y * 4);
  const backFace = [...gm.back.neck, q1b, ...rev(bOff)];
  const fN = sampleWithTans(g.frontNeckCurve.map((s) => ({ p0: translatePt(s.p0, gm.dxF, 0), c1: translatePt(s.c1, gm.dxF, 0), c2: translatePt(s.c2, gm.dxF, 0), p1: translatePt(s.p1, gm.dxF, 0) })), 10);
  const fOff = offsetByTans(fN.pts, fN.tans, NECK_FACE);
  const shF = unit(pt(gm.front.shoulder[1].x - gm.front.shoulder[0].x, gm.front.shoulder[1].y - gm.front.shoulder[0].y));
  const q1f = pt(gm.front.shoulder[0].x + shF.x * 4, gm.front.shoulder[0].y + shF.y * 4);
  const frontFace = [gm.front.shoulder[0], ...gm.front.neck.slice(1), lastPt(fOff), ...rev(fOff).slice(1), q1f];
  const faceX = cfX + 8;
  const bFaceP = shiftP(backFace, faceX - Math.min(...backFace.map((q) => q.x)), 4 - Math.min(...backFace.map((q) => q.y)));
  const bFaceBottom = Math.max(...bFaceP.map((q) => q.y));
  const fFaceP = shiftP(frontFace, faceX - Math.min(...frontFace.map((q) => q.x)), bFaceBottom + 12 - Math.min(...frontFace.map((q) => q.y)));

  // 比較用：不同袖角度的袖上線
  const altLine = (deg: number): Pt[] => {
    const a = (deg * Math.PI) / 180;
    return [spB, pt(spB.x + Math.cos(a) * LS, spB.y + Math.sin(a) * LS)];
  };

  const topLenB = len([g.backSNP, spB]) + LS;
  const topLenF = len([gm.front.shoulder[0], gm.front.shoulder[1]]) + LS;
  const underLenB = len(sB.under.slice(0, sB.under.length - 1));
  void underLenB;
  const cuffB = len([sB.e, sB.cb]);
  const cuffF = len([sF.e, sF.cb]);
  const N = len(gm.back.neck) + len(gm.front.neck);

  const viewBox = viewBoxFrom(
    [pt(-6, -9), pt(Math.max(...fFaceP.map((q) => q.x), faceX + 24) + 6, hemY + 12)],
    0,
  );
  const k = viewBox.width / 63;
  const sleeveCircum = 2 * sB.w;

  const steps = numberSteps([
    {
      id: 'step-1-design',
      title: '先看款式、決定尺寸',
      formula: `成品胸圍 = B + 12 + 12 = ${fmt(p.B + 24)} cm；袖角度 ${ALPHA}°`,
      action: `這件是寬鬆的連袖罩衫：袖子和衣身連在一起裁，沒有袖襱的縫線。設計值（參考值）：成品胸圍 ${fmt(p.B + 24)} cm，腋下點下降 ${DROP} cm，袖上線角度 ${ALPHA}°，袖長（從肩點量）${LS} cm，衣長在腰圍線下 ${BLOUSE_LEN} cm，圓擺。`,
      why: '連袖沒有袖襱，手臂抬起來的時候是拉動整片衣身。所以胸圍要大、腋下點要降低，手才抬得起來；袖子的角度越往下，手放下時越平順，但抬手就越緊。',
      proTip: '袖角度和腋下下降量是一組：角度越小（袖越平），腋下就要降得越多、袖口越寬。本課用 25° 和 4 cm，是適合日常穿的中間值。連袖的詳細原理在 5-14、5-17。',
      shapes: sequence(
        [
          text('s1-t0', pt(faceX, 3), '尺寸設定表（參考值）', { anchor: 'start', size: 'md', accent: 'slate', weight: 'semibold' }),
          text('s1-t1', pt(faceX, 3 + 2.4 * k), `成品胸圍　B + 24 = ${fmt(p.B + 24)}`, { anchor: 'start', accent: 'indigo' }),
          text('s1-t2', pt(faceX, 3 + 4.4 * k), `腋下點下降　${DROP} cm`, { anchor: 'start', accent: 'indigo' }),
          text('s1-t3', pt(faceX, 3 + 6.4 * k), `袖上線　${ALPHA}°，長 ${LS} cm`, { anchor: 'start', accent: 'indigo' }),
          text('s1-t4', pt(faceX, 3 + 8.4 * k), `衣長　腰圍線下 ${BLOUSE_LEN} cm`, { anchor: 'start', accent: 'indigo' }),
          text('s1-t5', pt(faceX, 3 + 10.4 * k), `下襬　圓擺，翹起 ${RISE} cm`, { anchor: 'start', accent: 'indigo' }),
          path('s1-hem', L(pt(-2, hemY), pt(gm.front.cfX + 3, hemY)), 'construction', { accent: 'amber', duration: 1.2 }),
          dimV('s1-len', -3, WL, hemY, `${BLOUSE_LEN}`, k, -1, { delay: 1 }),
        ],
        0.1,
        0.5,
      ),
    },
    {
      id: 'step-2-underarm',
      title: '肩線不變，找新的腋下點',
      formula: `新腋下點 = 胸圍線下 ${DROP} cm、脇邊外移 ${EASE_SIDE} cm`,
      action: `連袖沒有袖襱，所以原型的袖襱線不用了。肩線照原型畫到肩點 SP（後肩褶關起來，前片胸褶不處理）。腋下點從原型的位置往下 ${DROP} cm、往外 ${EASE_SIDE} cm。前、後片都做。`,
      why: '袖子是肩線接出去的，腋下點決定了袖子和衣身交會的位置。降低腋下點，等於把袖襱的位置放低，手臂才有活動的空間。這一課寬鬆，所以降得比 7-2 的襯衫多。',
      proTip: '前片的胸褶這裡不處理：衣服本來就很寬鬆，胸前的量由鬆份吃掉。如果想讓胸前更合身，可以先用 3-2 把胸褶轉到脇邊再畫。',
      shapes: sequence(
        [
          path('s2-sh-b', L(...gm.back.shoulder), 'structure', { accent: 'indigo', duration: 0.9 }),
          path('s2-sh-f', L(...gm.front.shoulder), 'structure', { accent: 'indigo', duration: 0.9 }),
          dot('s2-ub', UB, ''),
          dot('s2-uf', UF, ''),
          dimV('s2-d-b', UB.x + 1.6, g.bustLineY, UB.y, `${DROP}`, k, 1),
          dimV('s2-d-f', UF.x - 1.6, g.bustLineY, UF.y, `${DROP}`, k, -1),
        ],
        0.1,
        0.6,
      ),
    },
    {
      id: 'step-3-sleeve-top',
      title: '袖上線：從肩點往下延長',
      formula: `袖上線：從 SP 起，水平線往下 ${ALPHA}°，長 ${LS} cm`,
      action: `從肩點 SP 開始，畫一條往下 ${ALPHA}° 的直線，長 ${LS} cm，終點是袖口上端 E。後片往右下、前片往左下。這條線和肩線連起來，就是「肩線 + 袖上線」的一整條縫線。`,
      why: '連袖的袖上線其實就是肩線的延長。角度決定手臂放下時，袖子貼在手臂上的位置。肩線原本是 18°～22°，袖上線改成 25°，轉折很小，所以肩膀看起來是一條順順的斜線。',
      proTip: `袖長是從 SP 沿著袖上線量，不是量垂直的。本課取 SL × 0.42 = ${LS} cm（約到手肘上方，參考值）。`,
      shapes: sequence(
        [
          path('s3-top-b', L(spB, sB.e), 'structure', { accent: 'indigo', duration: 1.2 }),
          path('s3-top-f', L(sF.sp, sF.e), 'structure', { accent: 'indigo', duration: 1.2 }),
          dot('s3-e-b', sB.e, 'E', { labelOffset: { dx: 0.8 * k, dy: -0.8 * k }, anchor: 'start' }),
          dot('s3-e-f', sF.e, 'E', { labelOffset: { dx: -0.8 * k, dy: -0.8 * k }, anchor: 'end' }),
          path('s3-h-b', L(spB, pt(spB.x + 8, spB.y)), 'construction', { accent: 'amber', duration: 0.8 }),
          text('s3-a', pt(spB.x + 8.6, spB.y + 2.2), `${ALPHA}°`, { anchor: 'start', accent: 'amber', weight: 'semibold', delay: 1 }),
        ],
        0.1,
        0.6,
      ),
    },
    {
      id: 'step-4-cuff',
      title: '袖口：垂直袖上線往下',
      formula: `袖口寬 = (E 到腋下點的垂直距離) − ${UNDER_RISE} = ${fmt(sB.w)} cm`,
      action: `從 E 點畫一條垂直袖上線的線往下，量到比腋下點高 ${UNDER_RISE} cm 的位置，記號 F。袖口寬（E 到 F）是 ${fmt(sB.w)} cm。後片的袖口一圈（前後相加）約 ${fmt(sleeveCircum)} cm。`,
      why: '袖口一定要和袖上線垂直，袖子兩片縫在一起之後，袖口才是圓順的一圈，不會有尖角。袖口寬比腋下點高一點，袖下線才會往外斜上去，不會變成水平，手臂放下時腋下就不會堆太多布。',
      proTip: `袖口一圈 ${fmt(sleeveCircum)} cm 比上臂（約 26～30 cm）大很多，所以是寬鬆的垂墜袖。想要袖口小一點，就把 ${UNDER_RISE} 改大。`,
      shapes: sequence(
        [
          path('s4-cuff-b', L(sB.e, sB.cb), 'structure', { accent: 'indigo', duration: 1.0 }),
          path('s4-cuff-f', L(sF.e, sF.cb), 'structure', { accent: 'indigo', duration: 1.0 }),
          dot('s4-f-b', sB.cb, 'F', { labelOffset: { dx: 0.8 * k, dy: 1.2 * k }, anchor: 'start' }),
          dot('s4-f-f', sF.cb, 'F', { labelOffset: { dx: -0.8 * k, dy: 1.2 * k }, anchor: 'end' }),
        ],
        0.1,
        0.8,
      ),
    },
    {
      id: 'step-5-under',
      title: '袖下線與腋下圓角',
      formula: `袖下線：F → 腋下點；腋下圓角半徑 ${ROUND_R} cm`,
      action: `把 F 點直線連到新的腋下點，再往下接脇邊。腋下是一個轉角，用半徑約 ${ROUND_R} cm 的圓弧修順。前後片的袖下線長度要一樣，都是 ${fmt(len([sB.cb, UB]))} cm。`,
      why: '腋下的轉角如果是尖的，手一抬，布料就被拉成一個尖角，容易破，也會有拉扯的皺紋。修成圓弧，受力會分散。前後片的袖下線縫在一起，所以長度要相同。',
      proTip: '圓角的半徑越大，腋下越寬鬆；半徑太小，抬手還是緊。最小也要 3 cm 左右，這個值在 5-14 有更詳細的說明。',
      shapes: sequence(
        [
          path('s5-under-b', L(...sB.under), 'structure', { accent: 'indigo', duration: 1.6 }),
          path('s5-under-f', L(...sF.under), 'structure', { accent: 'indigo', duration: 1.6 }),
          dimH('s5-r', UB.x - 0.2, UB.x + ROUND_R, UB.y + 1.6 + 5, `R${ROUND_R}`, k),
        ],
        0.1,
        0.9,
      ),
    },
    {
      id: 'step-6-hem',
      title: '脇邊與圓擺下襬',
      formula: `脇邊往外 ${FLARE} cm；下襬中央腰圍線下 ${BLOUSE_LEN} cm，脇邊翹起 ${RISE} cm`,
      action: `脇邊從腋下往下，到下襬時往外 ${FLARE} cm（微微的 A 字）。下襬中央（前中心、後中心）在腰圍線下 ${BLOUSE_LEN} cm，也就是 ${fmt(hemY)} cm，脇邊那端往上翹 ${RISE} cm，用圓順的曲線連起來，做成圓擺。前、後脇邊都是 ${fmt(sideLenB)} cm。`,
      why: '寬鬆的衣服下擺加一點外展，坐下、走路時比較不會被緊緊包住。圓擺在脇邊翹起，下襬曲線包住身體線條，視覺上比直線下襬輕盈。這是「圓擺收尾線條」的關鍵：曲線要順，脇邊與下襬線要接成直角。',
      proTip: '圓擺最容易出錯的地方是脇邊的轉角。前後片的脇邊縫起來之後，下襬弧線要是一條連續的圓弧，不能有角。畫完請把前後片的脇邊靠在一起檢查。',
      shapes: sequence(
        [
          path('s6-cb', L(g.A, pt(0, hemY)), 'structure', { accent: 'indigo', duration: 0.9 }),
          path('s6-hem-b', L(...hemB), 'structure', { accent: 'indigo', duration: 1.2 }),
          path('s6-cf', L(gm.front.fnp, pt(cfX, hemY)), 'structure', { accent: 'indigo', duration: 0.9 }),
          path('s6-hem-f', L(...hemF), 'structure', { accent: 'indigo', duration: 1.2 }),
          dimV('s6-rise', sB.hemCorner.x + 1.5, hemY - RISE, hemY, `${RISE}`, k, 1),
        ],
        0.1,
        0.6,
      ),
    },
    {
      id: 'step-7-neck',
      title: '領口：貼邊與後開叉',
      formula: `領圍長 ${fmt(N)} cm；貼邊寬 ${NECK_FACE} cm；後開叉 ${SLIT} cm`,
      action: `領圍線照原型畫，前後領圍合計 ${fmt(N)} cm。領口用貼邊處理：沿領圍線往下 ${NECK_FACE} cm 畫平行線，貼邊從衣身描下來。因為領圍比頭圍小，後中心開一個 ${SLIT} cm 的後開叉，領口頂端釘一個釦子加釦環。`,
      why: '原型的領圍是貼著脖子的，頭是穿不過去的（頭圍約 55 cm，領圍只有 38 cm 左右）。所以要在後面開一個口，穿脫完再扣起來。貼邊把領口的縫份翻到裡面，讓領口平整。',
      proTip: '也可以把領圍開大（領寬、前領深各加 1～2 cm）做成套頭款，這樣就不需要後開叉。領口開大後，要重新量領圍長度。',
      shapes: sequence(
        [
          path('s7-bslit', L(g.A, pt(0, SLIT)), 'structure', { accent: 'amber', dashArray: '0.35 0.35', duration: 0.9 }),
          ...buttonsAt('s7-loop', [pt(1.4, 1.3)], 0.5, 0),
          path('s7-boff', L(...bOff), 'structure', { accent: 'amber', dashArray: '0.35 0.35', duration: 1.2 }),
          path('s7-bfill', `${L(...backFace)} Z`, 'dart', { fill: FILL_A, transient: true, accent: 'amber', duration: 1.0 }),
          path('s7-foff', L(...fOff), 'structure', { accent: 'amber', dashArray: '0.35 0.35', duration: 1.2 }),
          path('s7-ffill', `${L(...frontFace)} Z`, 'dart', { fill: FILL_A, transient: true, accent: 'amber', duration: 1.0 }),
        ],
        0.1,
        0.7,
      ),
    },
    {
      id: 'step-8-angle',
      title: '落肩比例：比較不同的袖角度',
      formula: '角度越小，袖越平、腋下要越鬆；角度越大，越貼手臂',
      action: `用虛線畫出 15° 和 35° 的袖上線做比較。15° 的袖子很平，像和服，腋下布料很多；35° 的袖子貼著手臂，腋下比較服貼，但抬手會緊。這一課用 ${ALPHA}°，是兩者之間。`,
      why: '手臂垂下時是接近垂直的，袖上線越往下，袖子和手臂越貼，外觀越俐落，但手往上抬時，要拉動的布越多，會被衣身牽著走。所以連袖的角度，是「好看」和「好動」之間的折衷。',
      proTip: '想要貼身的連袖，要在腋下加襠布（5-15）。想要寬鬆的連袖，就用小一點的角度，加大腋下下降量。',
      shapes: sequence(
        [
          path('s8-a15', L(...altLine(15)), 'construction', { accent: 'indigo', transient: true, duration: 1.0 }),
          path('s8-a35', L(...altLine(35)), 'construction', { accent: 'amber', transient: true, duration: 1.0 }),
          path('s8-a25', L(...altLine(ALPHA)), 'structure', { accent: 'indigo', transient: true, duration: 1.0 }),
          text('s8-t15', pt(altLine(15)[1].x + 0.8, altLine(15)[1].y - 0.6), '15° 平', { anchor: 'start', accent: 'indigo' }),
          text('s8-t25', pt(altLine(ALPHA)[1].x + 0.8, altLine(ALPHA)[1].y + 0.4), `${ALPHA}° 本課`, { anchor: 'start', accent: 'slate', weight: 'semibold' }),
          text('s8-t35', pt(altLine(35)[1].x + 0.8, altLine(35)[1].y + 1.6), '35° 貼', { anchor: 'start', accent: 'amber' }),
        ],
        0.1,
        0.9,
      ),
    },
    {
      id: 'step-9-check',
      title: '檢查縫線長度',
      formula: '縫在一起的邊，長度一樣（或知道差多少）',
      action: `肩線加袖上線：後片 ${fmt(topLenB)} cm、前片 ${fmt(topLenF)} cm，後片多 ${fmt(topLenB - topLenF)} cm（是肩線的吃勢）。袖下線加脇邊：前後都是 ${fmt(len([sB.cb, UB]) + sideLenB)} cm。袖口：後片 ${fmt(cuffB)} cm、前片 ${fmt(cuffF)} cm。領口貼邊：和衣身領圍一樣長。`,
      why: '連袖沒有袖襱，要檢查的縫線只有三條：肩加袖上線、袖下加脇邊、領口。這三條前後片不一樣長，就會出現扭曲的皺紋。',
      proTip: '如果前後袖口寬差太多（超過 1 cm），縫起來袖口會歪，要回頭修腋下點的高度。',
      shapes: sequence(
        [
          path('s9-top-b', L(g.backSNP, spB, sB.e), 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true, duration: 1 }),
          path('s9-top-f', L(gm.front.shoulder[0], sF.sp, sF.e), 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true, duration: 1 }),
          path('s9-under-b', L(...sB.under), 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true, duration: 1 }),
          path('s9-under-f', L(...sF.under), 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true, duration: 1 }),
        ],
        0.1,
        0.6,
      ),
    },
    {
      id: 'step-10-final',
      title: '完成：所有裁片',
      formula: '前片 ×1（對折）、後片 ×1（對折）、前貼邊 ×1、後貼邊 ×1',
      action: '把每一片的外框描一次，標上名字。前片、後片的中心線都放在布的折雙上，貼邊也是。袖口、下襬折邊 2 cm 另外加。',
      why: '連袖罩衫只有四片：前片、後片和兩片領口貼邊，非常簡單。因為袖子連在身上，布紋線放在前後中心，袖子的布紋就會斜斜的，所以這種衣服袖子的垂墜感特別好。',
      proTip: '布紋線平行前後中心線。縫份一般 1 cm，下襬與袖口折 2 cm。這一課的圖沒有畫縫份。',
      shapes: [
        path('s10-back', `${L(...backOut)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.4 }),
        path('s10-front', `${L(...frontOut)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 1.8, duration: 2.4 }),
        path('s10-bf', `${L(...bFaceP)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 3.6, duration: 1.0 }),
        path('s10-ff', `${L(...fFaceP)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 4.2, duration: 1.0 }),
        path('s10-slit', L(g.A, pt(0, SLIT)), 'structure', { accent: 'amber', delay: 4.6 }),
        ...pieceLabel('s10-l1', pt(UB.x / 2 + 2, g.bustLineY + 12), '後片', k, '×1（對折）', 5.0),
        ...pieceLabel('s10-l2', pt((UF.x + cfX) / 2, g.bustLineY + 12), '前片', k, '×1（對折）', 5.1),
        ...pieceLabel('s10-l3', pt(Math.min(...bFaceP.map((q) => q.x)) + 4, bFaceBottom + 2.4 * k), '後貼邊 ×1', k, undefined, 5.2),
        ...pieceLabel('s10-l4', pt(Math.min(...fFaceP.map((q) => q.x)) + 5, Math.max(...fFaceP.map((q) => q.y)) + 2.4 * k), '前貼邊 ×1', k, undefined, 5.3),
      ],
    },
  ]);

  void polygon;
  void notchMark;
  void FILL_I;
  void translatePt;
  return {
    viewBox,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '成品胸圍', formula: 'B + 12 + 4 × 3', value: `${fmt(p.B + 24)} cm` },
      { label: '袖上線', formula: `SP 起，往下 ${ALPHA}°，SL × 0.42`, value: `${LS} cm` },
      { label: '袖口寬', formula: `垂直量，比腋下點高 ${UNDER_RISE}`, value: `${fmt(sB.w)} cm` },
      { label: '衣長', formula: `腰圍線下 ${BLOUSE_LEN} cm`, value: `${fmt(hemY)} cm` },
    ],
    base: gm.base,
    steps,
  };
}

const lesson: LessonModule = { id: '7-3', paramKeys: ['B', 'BL', 'W', 'SL'], build };
export default lesson;
