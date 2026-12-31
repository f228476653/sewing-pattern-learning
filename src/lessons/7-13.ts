import type { LessonModule, PatternDraft, PatternShape, PatternStep } from '../types/pattern';
import { computeBodiceGeometry, sloperUnderlay, smoothSegs, translatePt, withDefaults } from './kit';
import { computeBody } from './_unit4a';
import {
  DASH,
  L,
  add,
  closed,
  dim,
  dist,
  fillet,
  fitViewBox,
  fmt,
  joinPolys,
  line,
  mul,
  packPieces,
  path,
  placedShapes,
  point,
  polyLen,
  pt,
  sampleSegs,
  seq,
  shiftPoly,
  sub,
  text,
  unit,
  type Piece,
  type Poly,
  type Pt,
} from './_unit7b';

/**
 * 7-13 斗篷：由原型的肩線、領圍出發，肩頂畫成圓弧，脇邊往外斜出（下襬擺開），脇邊留開手位
 */
const CAPE_BELOW_WL = 20; // 斗篷長 = 背長 + 20
const SHOULDER_OUT = 1.5; // 肩頂外加
const SHOULDER_DROP = 1.0; // 肩頂下降
const SWING = 20; // 後片脇邊外斜角（度）
const HEM_SAG = 1.5; // 下襬中央比兩端低
const SLIT_TOP = 6; // 開手位起點：腋下（胸圍線）往下
const SLIT_LEN = 22; // 開手位長
const OVERLAP = 2;
const FACE_W = 6;

function make(params: Parameters<LessonModule['build']>[0], k: number): PatternDraft {
  const p = withDefaults(params);
  const g = computeBodiceGeometry(params);
  const WL = params.BL;
  const TW = g.bodyWidth;
  const hemY = WL + CAPE_BELOW_WL;
  const body = computeBody(g, { drop: 0, eB: 0, eF: 0, backClose: 1, frontClose: 0, ext: 0 });
  const spB = body.spB;
  const spF = g.frontSP;
  const dirSB = unit(sub(spB, g.backSNP));
  const dirSF = unit(sub(spF, g.frontSNP));
  const tipB = add(add(spB, mul(dirSB, SHOULDER_OUT)), pt(0, SHOULDER_DROP));
  const tipF = add(add(spF, mul(dirSF, SHOULDER_OUT)), pt(0, SHOULDER_DROP));
  const phiB = (SWING * Math.PI) / 180;
  const sideLen = (hemY - tipB.y) / Math.cos(phiB);
  const sB = add(tipB, pt(Math.sin(phiB) * sideLen, hemY - tipB.y));
  const cosF = (hemY - tipF.y) / sideLen;
  const phiF = Math.acos(Math.min(1, cosF));
  const sF = pt(tipF.x - Math.sin(phiF) * sideLen, hemY);
  const frontX = TW + OVERLAP;
  const topB = fillet([g.backSNP, spB, tipB], 5, 8);
  const topF = fillet([g.frontSNP, spF, tipF], 5, 8);
  const hemCurve = (a: Pt, c: Pt): Poly => sampleSegs(smoothSegs([a, pt((a.x + c.x) / 2, hemY + HEM_SAG * 0.75), c]), 8);
  const cbB = pt(0, hemY + HEM_SAG);
  const cfF = pt(frontX, hemY + HEM_SAG);
  const hemB = hemCurve(sB, cbB);
  const hemF = hemCurve(sF, cfF);
  const backNeck = sampleSegs(g.backNeckCurve, 10);
  const frontNeck = sampleSegs(g.frontNeckCurve, 10);
  const backPoly = joinPolys(backNeck, topB, [sB], hemB);
  const frontLocal = joinPolys(topF, [sF], hemF, [pt(frontX, g.FNP.y), g.FNP], [...frontNeck].reverse());
  const dxF = Math.max(...backPoly.map((q) => q.x)) - Math.min(...frontLocal.map((q) => q.x)) + 12;
  const frontPoly = sh(frontLocal);
  const S1 = add(g.frontSNP, mul(dirSF, 3.5));
  const innerP1 = pt(frontX - FACE_W, g.FNP.y + 5);
  const faceInner = sampleSegs(smoothSegs([S1, pt((S1.x + innerP1.x) / 2, (S1.y + innerP1.y) / 2 + 2.5), innerP1, pt(frontX - FACE_W, hemY)]), 8);
  const facingPoly = sh(joinPolys([S1, g.frontSNP], frontNeck, [pt(frontX, g.FNP.y), pt(frontX, hemY + HEM_SAG), pt(frontX - FACE_W, hemY + HEM_SAG)], [...faceInner].reverse()));
  const neckHalf = polyLen(backNeck) + polyLen(frontNeck);
  // 開手位（在脇邊接縫上）
  const slitY0 = g.bustLineY + SLIT_TOP;
  const slitY1 = slitY0 + SLIT_LEN;
  const onSide = (y: number): Pt => pt(tipB.x + ((sB.x - tipB.x) * (y - tipB.y)) / (hemY - tipB.y), y);
  const onSideF = (y: number): Pt => sub(pt(tipF.x + ((sF.x - tipF.x) * (y - tipF.y)) / (hemY - tipF.y), y), pt(0, 0));
  const sideSeamLen = sideLen;
  const slitLenAlong = (SLIT_LEN / (hemY - tipB.y)) * sideLen;
  // 口袋（前片）
  const pk0 = pt(frontX - 14 + dxF, WL - 2);
  const pk1 = pt(frontX - 12 + dxF, WL + 14);
  const swingSpread = sB.x - tipB.x;

  const steps: Array<Omit<PatternStep, 'stepNumber'>> = [];
  steps.push({
    id: 'step-1-design',
    title: '款式與參考尺寸',
    formula: `斗篷長 = 背長 + ${CAPE_BELOW_WL} = ${fmt(hemY)} cm；脇邊外斜 ${SWING}°`,
    action: `斗篷沒有袖子，從肩膀垂下來，手從側邊的開口伸出去。這一課畫腰部以下的短斗篷：長度 = 背長 ${fmt(WL)} + ${CAPE_BELOW_WL} = ${fmt(hemY)} cm。版型直接從原型的領圍和肩線出發，下襬往外擺開。前面是開的，前端往外 ${OVERLAP} cm 留給釦子。先看底圖：後片在左、前片在右。`,
    why: '斗篷靠肩膀和脖子承重，所以領圍、肩線一定要合身，其他地方可以隨意擺開成大圓弧。因此版型從原型的肩、領出發，比從零開始更準確。',
    proTip: '這些數字都是常用的參考值：斗篷長度可以到臀部、膝蓋甚至腳踝，越長越需要更大的下襬。圓形斗篷的畫法（用領圍算半徑）是另一種做法，這一課用「原型加擺開」。',
    shapes: seq([
      path('d-wl', L(pt(-1, WL), pt(TW + dxF + 6, WL)), 'construction', { dashArray: DASH, accent: 'indigo' }),
      text('d-wl-t', pt(-1.5, WL - 0.8 * k), '腰圍線', { anchor: 'end', accent: 'indigo', weight: 'semibold' }),
      path('d-hem', L(pt(-1, hemY), pt(TW + dxF + 6, hemY)), 'structure', { accent: 'amber', strokeWidth: 1.2 }),
      dim('d-len', pt(-3.2 * k, 0), pt(-3.2 * k, hemY), `長 ${fmt(hemY)}`, { orientation: 'vertical', accent: 'amber', offset: { dx: -1.2 * k, dy: 0 } }),
    ], 0.6, 1.0),
  });
  steps.push({
    id: 'step-2-shoulder',
    title: '肩線：後肩褶全部關起來',
    formula: `後肩線 = 前肩線 = ${fmt(dist(g.frontSNP, spF))} cm`,
    action: `斗篷的肩線要平順地蓋在肩膀上，不留吃勢。所以把後肩褶（${fmt(g.shoulderDartWidth)} cm 寬）整個關起來：以褶尖 E 為圓心，把後肩點 SP 轉向褶線，後肩線就變成 ${fmt(dist(g.backSNP, spB))} cm，和前肩線 ${fmt(dist(g.frontSNP, spF))} cm 一樣長。前片沒有肩褶，不用動。`,
    why: '褶子關起來之後，肩線上沒有凸出的部分，斗篷才會平平地披在肩上，不會被肩胛骨頂出一塊。關起來的褶量會變成下襬多擺開的量，這就是斗篷擺開的來源之一。',
    proTip: '前後肩線一樣長是縫合的條件：前後肩縫在一起，長度不同，縫起來肩線會歪。',
    shapes: seq([
      line('sh-b', [g.backSNP, spB], 'structure', { accent: 'indigo', duration: 1.2 }),
      point('sh-b-sp', spB, "SP′", { accent: 'amber', labelOffset: { dx: 0.4, dy: -0.5 * k }, anchor: 'start' }),
      line('sh-f', [translatePt(g.frontSNP, dxF, 0), translatePt(spF, dxF, 0)], 'structure', { accent: 'indigo', duration: 1.2 }),
      dim('sh-db', g.backSNP, spB, fmt(dist(g.backSNP, spB)), { accent: 'amber', offset: { dx: 0, dy: -1.1 * k } }),
      dim('sh-df', translatePt(g.frontSNP, dxF, 0), translatePt(spF, dxF, 0), fmt(dist(g.frontSNP, spF)), { accent: 'amber', offset: { dx: 0, dy: -1.1 * k } }),
    ], 0.7, 1.0),
  });
  steps.push({
    id: 'step-3-round',
    title: '肩頂圓弧：防止滑落',
    formula: `肩點沿肩線外加 ${SHOULDER_OUT} cm，再下降 ${SHOULDER_DROP} cm，轉角畫圓弧`,
    action: `把肩點 SP 沿著肩線再往外延長 ${SHOULDER_OUT} cm，接著往下 ${SHOULDER_DROP} cm，得到肩頂點。肩線和脇邊斜線的轉角用圓弧連起來（半徑約 5 cm）。前後片都這樣畫。`,
    why: '斗篷沒有袖子可以拉住，全靠肩膀頂著。肩頂如果是尖角，布會在肩點懸空、往外滑；畫成圓弧、再往下垂一點，布會順著肩膀的坡度貼住，斗篷就比較不容易滑落。',
    proTip: '肩頂外加、下降量都是設計值。肩膀比較斜（溜肩）的人，下降量可以多 0.5 cm；布料很滑時，下降量也要多一點。',
    shapes: seq([
      line('rd-b', topB, 'structure', { accent: 'amber', strokeWidth: 1.3, duration: 1.4 }),
      line('rd-f', sh(topF), 'structure', { accent: 'amber', strokeWidth: 1.3, duration: 1.4 }),
      text('rd-t', pt(tipB.x + 2, tipB.y - 2.2 * k), '肩頂圓弧', { anchor: 'start', accent: 'amber', weight: 'semibold' }),
    ], 0.8, 1.0),
  });
  steps.push({
    id: 'step-4-swing',
    title: '脇邊斜線：下襬擺開',
    formula: `後片脇邊外斜 ${SWING}°，長 ${fmt(sideLen)} cm；前片外斜 ${fmt((phiF * 180) / Math.PI)}°`,
    action: `從後片肩頂往下畫脇邊線，往外斜 ${SWING}°，一直畫到下襬線（${fmt(hemY)} cm），線長 ${fmt(sideLen)} cm。下襬因此往外擺開 ${fmt(swingSpread)} cm。前片的脇邊線也從肩頂往外斜，長度取一樣的 ${fmt(sideLen)} cm（前後片脇邊要縫在一起）。算出前片要斜 ${fmt((phiF * 180) / Math.PI)}°，兩邊的下襬才會在同一水平線上。`,
    why: '脇邊斜出去，下襬的寬度就比肩膀寬很多，布料垂下來形成自然的波浪。斜得越多越蓬。前後脇邊要縫在一起，長度一定要一樣，所以前片的角度要用長度反推。',
    proTip: `外斜角度是設計值：${SWING}° 是中等的擺開，30° 以上會像半圓披風，15° 以下比較像直筒。要更大的擺開，可以用「切開展開」把下襬再展開。`,
    shapes: seq([
      line('sw-b', [tipB, sB], 'structure', { accent: 'indigo', duration: 1.4 }),
      line('sw-f', sh([tipF, sF]), 'structure', { accent: 'indigo', duration: 1.4 }),
      path('sw-vb', L(tipB, pt(tipB.x, hemY)), 'construction', { accent: 'indigo', dashArray: DASH, duration: 1.0 }),
      text('sw-a', pt(tipB.x + 3.6, tipB.y + 11), `${SWING}°`, { anchor: 'middle', accent: 'amber', weight: 'semibold' }),
      text('sw-len', pt((tipB.x + sB.x) / 2 + 2, (tipB.y + sB.y) / 2), `${fmt(sideLen)}`, { anchor: 'start', accent: 'amber', weight: 'semibold' }),
    ], 0.8, 1.0),
  });
  steps.push({
    id: 'step-5-hem',
    title: '中心線與下襬弧線',
    formula: `下襬弧線：中央比兩端低 ${HEM_SAG} cm；前端線 = 前中心外 ${OVERLAP} cm`,
    action: `後中心線從 A 點垂直往下，畫到比下襬線低 ${HEM_SAG} cm。前端線在前中心線外 ${OVERLAP} cm，也垂直往下畫到同樣的深度。下襬用圓順的曲線連到脇邊的下襬端點，中央比兩端低 ${HEM_SAG} cm，領圍線沿用原型。`,
    why: '布料垂下來之後，斜裁的脇邊會比中心線「縮短」一點，所以下襬中央要多留一點長度，穿起來下襬才會水平。圓順的弧線也避免下襬出現尖角。',
    proTip: '下襬的圓弧最好穿在身上或人台上，用別針調整，再回頭修版型。這類版型下襬的弧線通常需要實際垂掛後再修。',
    shapes: seq([
      line('hm-b', hemB, 'structure', { accent: 'indigo', duration: 1.4 }),
      path('cb', L(pt(0, 0), cbB), 'structure', { accent: 'indigo', duration: 1.2 }),
      line('hm-f', sh(hemF), 'structure', { accent: 'indigo', duration: 1.4 }),
      path('cf', L(pt(frontX + dxF, g.FNP.y), pt(frontX + dxF, hemY + HEM_SAG)), 'structure', { accent: 'indigo', duration: 1.2 }),
      path('cf2', L(pt(TW + dxF, g.FNP.y), pt(frontX + dxF, g.FNP.y)), 'structure', { accent: 'indigo', duration: 0.6 }),
    ], 0.7, 1.0),
  });
  steps.push({
    id: 'step-6-slit',
    title: '開手位：脇邊不縫的那一段',
    formula: `開手位：胸圍線下 ${SLIT_TOP} cm 起，長 ${SLIT_LEN} cm`,
    action: `前後脇邊線縫在一起時，中間留一段不縫，手就能從這裡伸出來。開口的起點在胸圍線往下 ${SLIT_TOP} cm（約手肘高度），長度 ${SLIT_LEN} cm，沿著脇邊線量約 ${fmt(slitLenAlong)} cm。標出起點和終點，兩端要加強車縫防止撕裂。`,
    why: '開手位太高，手臂舉起來斗篷會被拉得很緊；太低，手要彎很多才伸得出來。放在手肘附近，雙手自然下垂時剛好伸得出來，也方便拿東西。',
    proTip: `開口長度 ${SLIT_LEN} cm 是參考值，大約等於手臂的寬度加活動量。開口兩端要打記號並回針加固，邊緣內折車縫或加貼邊，避免脫線。`,
    shapes: seq([
      path('sl-seg', L(onSide(slitY0), onSide(slitY1)), 'structure', { accent: 'amber', strokeWidth: 1.6, duration: 1.2 }),
      point('sl-a', onSide(slitY0), '起點', { accent: 'amber', labelOffset: { dx: 0.8, dy: -0.3 * k }, anchor: 'start' }),
      point('sl-b', onSide(slitY1), '終點', { accent: 'amber', labelOffset: { dx: 0.8, dy: 0.5 * k }, anchor: 'start' }),
      path('sl-segf', L(translatePt(onSideF(slitY0), dxF, 0), translatePt(onSideF(slitY1), dxF, 0)), 'structure', { accent: 'amber', strokeWidth: 1.6, duration: 1.2 }),
      text('sl-t', pt(onSide(slitY0).x + 6, (slitY0 + slitY1) / 2), `開手位 ${SLIT_LEN}`, { anchor: 'start', accent: 'amber', weight: 'semibold' }),
    ], 0.7, 1.0),
  });
  steps.push({
    id: 'step-7-pocket',
    title: '前側口袋',
    formula: '口袋口：離前端 12～14 cm，長約 16 cm，略微斜向',
    action: `在前片靠前端的地方加一個直插袋：袋口離前端線約 12～14 cm，從腰圍線上 2 cm 往下畫 16 cm，下端稍微靠近前端（斜 2 cm）。手可以從袋口直接伸進口袋，不必從開手位找。`,
    why: '斗篷沒有袖子，手常常縮在裡面，所以口袋口要放在手自然垂下的前面。斜一點的袋口比較容易放手進去，也不會被前端的釦子擋到。',
    proTip: '前側口袋的位置和開手位是兩件事：開手位讓手臂出來，口袋讓手有地方放。口袋袋布用薄布，才不會讓斗篷前面鼓起來。',
    shapes: seq([
      path('pk-m', L(pk0, pk1), 'structure', { accent: 'indigo', duration: 1.2 }),
      point('pk-a', pk0, '', { accent: 'amber' }),
      point('pk-b', pk1, '', { accent: 'amber' }),
      text('pk-t', pt(pk0.x - 1.5, (pk0.y + pk1.y) / 2), '袋口', { anchor: 'end', accent: 'indigo', weight: 'semibold' }),
    ], 0.7, 1.0),
  });
  steps.push({
    id: 'step-8-facing',
    title: '前貼邊與領圍',
    formula: `貼邊寬 ${FACE_W} cm；領圍線長（半邊）${fmt(neckHalf)} cm`,
    action: `前端內側畫貼邊：從肩線上離頸側點 3.5 cm 開始，沿著領圍線、前端線一路往下到下襬，寬 ${FACE_W} cm。領圍線全長（半邊）是後領圍加前領圍，共 ${fmt(neckHalf)} cm，可以用一條斜布條包邊，或加一個小立領，領子的長度就取這個數字。`,
    why: '斗篷的領圍只靠領圍線貼著脖子，沒有領子的話邊緣容易變形，用貼邊或包邊整理最乾淨。前端的貼邊也能撐住釦子的位置。',
    proTip: '想加領子，用 6-3 立領的畫法，長度就用這裡量出的領圍長。斗篷通常用領口的一顆大釦或扣環固定，不需要整排釦子。',
    shapes: seq([
      path('fc', `${L(...facingPoly)} Z`, 'construction', { accent: 'amber', dashArray: DASH, duration: 1.8 }),
      text('fc-t', pt(frontX + dxF - FACE_W / 2, WL + 4), '貼邊', { anchor: 'middle', accent: 'amber', weight: 'semibold' }),
    ], 0.7, 1.0),
  });

  const pieces: Piece[] = [
    { key: 'back', name: '斗篷後片', poly: backPoly },
    { key: 'front', name: '斗篷前片', poly: frontPoly },
    { key: 'facing', name: '前貼邊', poly: facingPoly },
  ];
  const pk = packPieces(pieces, Math.max(...frontPoly.map((q) => q.x)) + 10, -6, 90, 6);
  steps.push({
    id: 'step-9-pieces',
    title: '完成：斗篷的裁片',
    formula: '斗篷後片（對折裁）、斗篷前片（左右各一）、前貼邊（左右各一）',
    action: `把每一片描成粗線並寫上名稱：斗篷後片（後中心對折，裁一片連在一起）、斗篷前片（左右各一）、前貼邊（左右各一）。檢查：前後肩線各 ${fmt(dist(g.frontSNP, spF))} cm；前後脇邊線各 ${fmt(sideSeamLen)} cm（其中開手位 ${fmt(slitLenAlong)} cm 不縫）；前後領圍長合計 ${fmt(neckHalf)} cm。`,
    why: '斗篷只有兩個主要的縫合邊：肩線和脇邊，這兩條一旦長度不對，就會歪掉或拉扯。所以特別要確認。',
    proTip: '斗篷的布紋方向會影響垂墜：後中心放直布紋，脇邊會是斜布紋，自然垂下來。先用胚布做一件，掛在人台上看下襬是不是水平，再修下襬弧線。',
    shapes: placedShapes(pk.placed, 'fin', k / 2.4),
  });

  const stepsNum: PatternStep[] = steps.map((st, i) => ({ ...st, stepNumber: i + 1 }));
  const base: PatternShape[] = [
    ...sloperUnderlay(g, { part: 'back' }),
    ...sloperUnderlay(g, { part: 'front', prefix: 'basef', dx: dxF }),
  ];
  const viewBox = fitViewBox([...base, ...stepsNum.flatMap((st) => st.shapes)], { left: 4, right: 4, top: 4, bottom: 4 });
  void p; void closed;
  return {
    viewBox,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '斗篷長', formula: `背長 + ${CAPE_BELOW_WL}`, value: `${fmt(hemY)} cm` },
      { label: '脇邊外斜', formula: '設計值', value: `${SWING}°（下襬擺開 ${fmt(swingSpread)} cm）` },
      { label: '開手位', formula: `胸圍線下 ${SLIT_TOP} cm 起`, value: `長 ${SLIT_LEN} cm` },
      { label: '領圍長（半邊）', formula: '後領圍 + 前領圍', value: `${fmt(neckHalf)} cm` },
    ],
    base,
    steps: stepsNum,
  };
  function sh(q: Poly): Poly {
    return shiftPoly(q, dxF, 0);
  }
}

function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  let d = make(params, 2.7);
  d = make(params, d.viewBox.width / 63);
  return d;
}

const lesson: LessonModule = { id: '7-13', paramKeys: ['B', 'BL', 'W'], build };
export default lesson;
