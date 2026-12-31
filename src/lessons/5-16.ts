import type { LessonModule, PatternDraft } from '../types/pattern';
import { DASH, L, angleBetween, computeBodiceGeometry, continuePath, dim, fmt, hermite, path, point, polygon, pt, reverseSegs, rotateAround, segsLength, segsToPath, shiftSegs, text, type CubicSeg, type Pt } from './kit';
import { fitSetInSleeve, label, numberSteps, stag } from './_unit5c';
import { computeSleeveGeometry } from './_sleeveGeometry';

/**
 * 5-16 卡肩袖（落肩袖）：把肩線往外延伸、肩點再下垂，腋下加深，袖山變低變平。
 * 版面：後片 | 袖子 | 前片，袖幅線對齊新的腋下點。
 */
const EXT = 4; // 肩線延伸量（參考值 2～5 cm）
const DROOP = 1; // 肩點額外下垂量（參考值）
const DEEP = 3; // 腋下加深量（參考值 2～4 cm）
const EASE_PCT = 0.05; // 落肩袖袖山吃勢約為袖襱長的 5%（參考值）

function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const g = computeBodiceGeometry(params);
  const SL = params.SL ?? 52;
  const WL = params.BL;
  const closeDeg = angleBetween(g.BP, g.G, g.bustDartUpper);
  const rotF = (p: Pt) => rotateAround(p, g.BP, closeDeg);

  // ---- 身片：新肩點、新腋下點、新袖襱（身片座標）----
  const dirB = pt(Math.cos((18 * Math.PI) / 180), Math.sin((18 * Math.PI) / 180));
  const dirF = pt(-Math.cos((22 * Math.PI) / 180), Math.sin((22 * Math.PI) / 180));
  const extB = pt(g.backSP.x + dirB.x * EXT, g.backSP.y + dirB.y * EXT);
  const extF = pt(g.frontSP.x + dirF.x * EXT, g.frontSP.y + dirF.y * EXT);
  const sp2B = pt(extB.x, extB.y + DROOP);
  const sp2F = pt(extF.x, extF.y + DROOP);
  const qB = pt(g.sideX, g.bustLineY + DEEP);
  const qF = rotF(qB);
  const sideRot = rotF(g.sidePoint);
  const armB: CubicSeg[] = [hermite(sp2B, pt(-Math.sin((18 * Math.PI) / 180), Math.cos((18 * Math.PI) / 180)), qB, pt(1, 0), 0.4)];
  const tEndF = rotateAround(pt(-1, 0), pt(0, 0), closeDeg);
  const armF: CubicSeg[] = [hermite(sp2F, pt(Math.sin((22 * Math.PI) / 180), Math.cos((22 * Math.PI) / 180)), qF, tEndF, 0.4)];
  const ahB = segsLength(armB);
  const ahF = segsLength(armF);
  const origB = g.backArmholeLength;
  const origF = g.frontArmholeLength;

  // ---- 袖子 ----
  const origCap = computeSleeveGeometry(params).capHeight; // 袖原型的袖山高
  const dropAvg = (sp2B.y - g.backSP.y + (sp2F.y - g.frontSP.y)) / 2; // 肩點垂直下降量（前後平均）
  const capH = origCap - dropAvg;
  const gDrop = g.bustLineY - g.gLineY;
  const sl = fitSetInSleeve(params.B, ahF, ahB, capH, gDrop, EASE_PCT);

  // ---- 版面 ----
  const gap = 4;
  const ox = g.sideX + sl.backHalf + gap; // 袖中心線 x
  const oy = qB.y - capH;
  const dxF = ox + sl.frontHalf + gap - qF.x;
  const dyF = qB.y - qF.y;
  const S = (p: Pt): Pt => pt(p.x + ox, p.y + oy);
  const Fp = (p: Pt): Pt => pt(p.x + dxF, p.y + dyF);
  const Fs = (s: CubicSeg[]) => shiftSegs(s, dxF, dyF);
  const Ss = (s: CubicSeg[]) => shiftSegs(s, ox, oy);
  const minX = -6;
  const maxX = dxF + g.bodyWidth + 6;
  const minY = Math.min(g.backSNP.y, g.frontTopY + dyF) - 7;
  const maxY = Math.max(WL, dyF + WL, oy + SL) + 6;
  const viewBox = { minX, minY, width: maxX - minX, height: maxY - minY };
  const k = viewBox.width / 63;
  const kk = (n: number) => n * k;

  // 前片原型（胸褶轉到脇邊後）的底圖
  const lowerRot = shiftSegs(g.frontArmholeLower, 0, 0).map((s) => ({
    p0: rotF(s.p0),
    c1: rotF(s.c1),
    c2: rotF(s.c2),
    p1: rotF(s.p1),
  }));
  const P = pt(g.sideX, g.bustLineY + 5);
  const PRot = rotF(P);
  const dartMid = pt((P.x + PRot.x) / 2, (P.y + PRot.y) / 2);
  const dl = Math.hypot(g.BP.x - dartMid.x, g.BP.y - dartMid.y);
  const tip = pt(g.BP.x + ((dartMid.x - g.BP.x) * 3) / dl, g.BP.y + ((dartMid.y - g.BP.y) * 3) / dl);

  const base = [
    // 後片
    path('b-neck', segsToPath(g.backNeckCurve), 'structure'),
    path('b-shoulder', L(g.backSNP, g.backSP), 'structure'),
    path('b-armhole', segsToPath(g.backArmhole), 'structure'),
    path('b-side', L(g.sidePoint, pt(g.sideX, WL)), 'structure'),
    path('b-waist', L(pt(0, WL), pt(g.sideX, WL)), 'structure'),
    path('b-cb', L(g.A, pt(0, WL)), 'structure'),
    point('b-snp', g.backSNP, 'SNP', { labelOffset: { dx: -0.3, dy: -0.8 } }),
    point('b-sp', g.backSP, 'SP', { labelOffset: { dx: 0.6, dy: -0.5 }, anchor: 'start' }),
    // 前片
    path('f-neck', segsToPath(Fs(g.frontNeckCurve)), 'structure'),
    path('f-shoulder', L(Fp(g.frontSNP), Fp(g.frontSP)), 'structure'),
    path('f-armhole', `${segsToPath(Fs(g.frontArmholeUpper))} ${continuePath(Fs(lowerRot))}`, 'structure'),
    path('f-side-up', L(Fp(sideRot), Fp(PRot)), 'structure'),
    path('f-dart', L(Fp(PRot), Fp(tip), Fp(P)), 'dart'),
    path('f-side-low', L(Fp(P), Fp(pt(g.sideX, WL))), 'structure'),
    path('f-waist', L(Fp(pt(g.sideX, WL)), Fp(pt(g.bodyWidth, WL))), 'structure'),
    path('f-cf', L(Fp(g.FNP), Fp(pt(g.bodyWidth, WL))), 'structure'),
    point('f-snp', Fp(g.frontSNP), 'SNP', { labelOffset: { dx: -0.4, dy: -0.8 }, anchor: 'end' }),
    point('f-sp', Fp(g.frontSP), 'SP', { labelOffset: { dx: -0.6, dy: -0.5 }, anchor: 'end' }),
  ];

  // 袖子外框（袖座標）：後袖口 → 後腋下 → 後袖山 → 前袖山 → 前腋下 → 前袖口
  const wristB = pt(-sl.backHalf, SL);
  const wristF = pt(sl.frontHalf, SL);
  const underB = pt(-sl.backHalf, capH);
  const underF = pt(sl.frontHalf, capH);
  const sleeveOutline = `M ${S(wristB).x.toFixed(2)} ${S(wristB).y.toFixed(2)} L ${S(underB).x.toFixed(2)} ${S(underB).y.toFixed(2)} ${continuePath(reverseSegs(Ss(sl.backCap)))} ${continuePath(Ss(sl.frontCap))} L ${S(wristF).x.toFixed(2)} ${S(wristF).y.toFixed(2)} Z`;
  const sleeveFrame = polygon(S(pt(-sl.backHalf, 0)), S(pt(sl.frontHalf, 0)), S(underF), S(underB));

  const outlineB = `${segsToPath(g.backNeckCurve)} L ${sp2B.x.toFixed(2)} ${sp2B.y.toFixed(2)} ${continuePath(armB)} L ${g.sideX.toFixed(2)} ${WL.toFixed(2)} L 0 ${WL.toFixed(2)} Z`;
  const outlineF = `M ${Fp(g.FNP).x.toFixed(2)} ${Fp(g.FNP).y.toFixed(2)} ${continuePath(reverseSegs(Fs(g.frontNeckCurve)))} L ${Fp(sp2F).x.toFixed(2)} ${Fp(sp2F).y.toFixed(2)} ${continuePath(Fs(armF))} L ${Fp(PRot).x.toFixed(2)} ${Fp(PRot).y.toFixed(2)} L ${Fp(tip).x.toFixed(2)} ${Fp(tip).y.toFixed(2)} L ${Fp(P).x.toFixed(2)} ${Fp(P).y.toFixed(2)} L ${Fp(pt(g.sideX, WL)).x.toFixed(2)} ${Fp(pt(g.sideX, WL)).y.toFixed(2)} L ${Fp(pt(g.bodyWidth, WL)).x.toFixed(2)} ${Fp(pt(g.bodyWidth, WL)).y.toFixed(2)} Z`;

  const easeF = sl.frontCapLen - ahF;
  const easeB = sl.backCapLen - ahB;

  const steps = numberSteps([
    {
      id: 'step-1-look',
      title: '先看原型的肩點和袖襱',
      formula: '落肩 = 肩點往外延伸 + 往下垂 + 腋下加深',
      action: '卡肩袖（也叫落肩袖）的肩線比較寬，肩點落在手臂上面，不是在肩膀的頂端。後片擺左邊，前片擺右邊，中間留一塊空位放袖子。前片的胸褶已經轉到脇邊。先認出原型上的肩點 SP 和袖襱，等一下要改的就是這兩個地方。',
      why: '一般袖子的接縫在肩膀的邊緣，袖襱是一個又窄又深的圈。卡肩袖把這個圈往手臂方向移，所以肩線變長、袖襱變寬變深，穿起來比較寬鬆休閒。',
      proTip: '這種袖子常見於寬鬆的 T 恤、針織衫、大衣。因為肩線已經落在手臂上，所以袖子要用比較矮、比較平的袖山。',
      shapes: stag([
        label('s1-back', pt(g.backWidth / 2, g.bustLineY + 8), '後片', 'indigo', 'middle', 'lg'),
        label('s1-front', Fp(pt(g.sideX + (g.bodyWidth - g.sideX) / 2 + 2, g.bustLineY + 14)), '前片', 'indigo', 'middle', 'lg'),
        label('s1-sleeve', S(pt((wristF.x + wristB.x) / 2, SL * 0.55)), '袖子', 'indigo', 'middle', 'lg'),
      ]),
    },
    {
      id: 'step-2-extend',
      title: `肩線往外延伸 ${EXT} cm`,
      formula: `新肩點 = 肩點沿肩線延長 ${EXT} cm`,
      action: `把肩線從 SP 沿著原本的方向，往袖子那一側延長 ${EXT} cm，後片和前片都一樣。延長後的點先叫 SP*。`,
      why: '肩線延長，肩點就往手臂的方向移出去，衣服的肩膀變寬。延長時要沿著肩線的方向，這樣肩線還是同一條直線，不會多出一個角。',
      proTip: `延伸量 ${EXT} cm 是參考值，一般 2～5 cm：款式越寬鬆，延伸越多。延伸太多，袖子要的空間會太大，手臂放下來時袖子會很短。`,
      shapes: stag([
        path('s2-b', L(g.backSP, extB), 'structure', { accent: 'indigo', duration: 1 }),
        point('s2-b-p', extB, 'SP*', { labelOffset: { dx: -0.4, dy: -1.1 }, anchor: 'end', accent: 'amber' }),
        dim('s2-b-d', g.backSP, extB, `${EXT}`, { orientation: 'aligned', offset: { dx: 0, dy: -kk(1.4) }, accent: 'amber' }),
        path('s2-f', L(Fp(g.frontSP), Fp(extF)), 'structure', { accent: 'indigo', duration: 1 }),
        point('s2-f-p', Fp(extF), 'SP*', { labelOffset: { dx: 0.4, dy: -1.1 }, anchor: 'start', accent: 'amber' }),
        dim('s2-f-d', Fp(g.frontSP), Fp(extF), `${EXT}`, { orientation: 'aligned', offset: { dx: 0, dy: -kk(1.4) }, accent: 'amber' }),
      ], 0.5),
    },
    {
      id: 'step-3-droop',
      title: `肩點再往下垂 ${DROOP} cm`,
      formula: `新肩點 SP2 = SP* 垂直往下 ${DROOP} cm`,
      action: `從 SP* 垂直往下量 ${DROOP} cm，得到新的肩點 SP2。後片的肩線從 SNP 連到 SP2，斜度大約是 ${fmt((Math.atan2(sp2B.y - g.backSNP.y, sp2B.x - g.backSNP.x) * 180) / Math.PI)}°；前片也一樣連到前面的 SP2。`,
      why: '肩點延伸出去以後，手臂的重量會把肩線拉得更斜，所以事先再降低一點點，肩線才不會看起來往上翹。這個下垂量就是「下垂量調整」，不夠會繃，太多會垮。',
      proTip: `下垂量 ${DROOP} cm 是參考值，常見 0.5～1.5 cm。布料越軟，下垂量越小；布料越挺，可以多一點。`,
      shapes: stag([
        path('s3-b', L(g.backSNP, sp2B), 'structure', { accent: 'indigo', duration: 1 }),
        point('s3-b-p', sp2B, 'SP2', { labelOffset: { dx: 0.9, dy: 1.4 }, anchor: 'start', accent: 'amber' }),
        dim('s3-b-d', extB, sp2B, `${DROOP}`, { orientation: 'vertical', offset: { dx: kk(1.2), dy: 0 }, accent: 'amber' }),
        path('s3-f', L(Fp(g.frontSNP), Fp(sp2F)), 'structure', { accent: 'indigo', duration: 1 }),
        point('s3-f-p', Fp(sp2F), 'SP2', { labelOffset: { dx: -0.9, dy: 1.4 }, anchor: 'end', accent: 'amber' }),
        dim('s3-f-d', Fp(extF), Fp(sp2F), `${DROOP}`, { orientation: 'vertical', offset: { dx: -kk(1.2), dy: 0 }, accent: 'amber' }),
      ], 0.5),
    },
    {
      id: 'step-4-deepen',
      title: `腋下往下加深 ${DEEP} cm`,
      formula: `新腋下點 Q = 腋下點往下 ${DEEP} cm（脇邊線上）`,
      action: `在脇邊線上，從原來的腋下點往下量 ${DEEP} cm，得到新的腋下點 Q。前片因為脇褶的關係，脇邊線是斜的，就沿著斜的脇邊線往下量 ${DEEP} cm。前後片一樣深，脇邊線縫起來長度才會一樣。`,
      why: '肩點往外移，袖襱的上端變寬，下端如果不跟著降低，袖襱會變成又寬又淺，手臂抬起來時袖襱會卡在腋下。加深袖襱，袖子才有足夠的空間，穿起來也比較舒服。',
      proTip: `加深量 ${DEEP} cm 是參考值，一般 2～4 cm。袖襱越深，衣服越寬鬆，也越接近「蝙蝠袖」。胸圍不夠寬時，不要一次加太多。`,
      shapes: stag([
        point('s4-b-q', qB, 'Q', { labelOffset: { dx: -0.7, dy: 0.9 }, anchor: 'end', accent: 'amber' }),
        path('s4-b-side', L(g.sidePoint, qB), 'structure', { accent: 'indigo', duration: 0.8 }),
        dim('s4-b-d', pt(g.sideX - 2.6, g.bustLineY), pt(g.sideX - 2.6, qB.y), `${DEEP}`, { orientation: 'vertical', offset: { dx: -kk(1.2), dy: 0 }, accent: 'amber' }),
        point('s4-f-q', Fp(qF), 'Q', { labelOffset: { dx: 0.7, dy: 0.9 }, anchor: 'start', accent: 'amber' }),
        path('s4-f-side', L(Fp(sideRot), Fp(qF)), 'structure', { accent: 'indigo', duration: 0.8 }),
      ], 0.5),
    },
    {
      id: 'step-5-armhole',
      title: '畫新的袖襱',
      formula: '袖襱：SP2 往下垂直出發 → 順順地轉到 Q，在 Q 點水平相接',
      action: `從 SP2 出發，先垂直肩線往下，再順順地彎進去，在 Q 點和脇邊線水平相接，畫出新袖襱。後片新袖襱長 ${fmt(ahB)} cm（原本 ${fmt(origB)} cm），前片 ${fmt(ahF)} cm（原本 ${fmt(origF)} cm），合計 ${fmt(ahB + ahF)} cm。`,
      why: '落肩的袖襱幾乎是直直往下的一條弧線，沒有一般袖襱那種「向身體凹進去」的深度，所以看起來比較平。袖襱長度重新量，是因為後面畫袖子要用這個數字。',
      proTip: '袖襱的弧線要畫得順，從 SP2 起頭要和肩線垂直，不然肩點會有一個尖角，穿起來肩頭會頂住。畫完用軟尺沿著曲線量，記下長度。',
      shapes: stag([
        path('s5-b', segsToPath(armB), 'structure', { accent: 'indigo', duration: 1.4 }),
        path('s5-f', segsToPath(Fs(armF)), 'structure', { accent: 'indigo', duration: 1.4 }),
        text('s5-bt', pt(sp2B.x - 3, (sp2B.y + qB.y) / 2), `${fmt(ahB)}`, { anchor: 'end', accent: 'amber', weight: 'semibold', delay: 1.4 }),
        text('s5-ft', Fp(pt(sp2F.x + 3, (sp2F.y + qF.y) / 2)), `${fmt(ahF)}`, { anchor: 'start', accent: 'amber', weight: 'semibold', delay: 1.4 }),
      ], 0.5),
    },
    {
      id: 'step-6-cap',
      title: '決定袖山高，畫出袖幅',
      formula: '袖山高 = 袖原型的袖山高 − 肩點下降量',
      action: `落肩袖的袖山要比袖原型矮。做法：袖原型的袖山高是 ${fmt(origCap)} cm，扣掉肩點往下掉的量（前後平均 ${fmt(dropAvg)} cm），得到袖山高 ${fmt(capH)} cm。袖子的袖幅線（腋下線）對齊 Q 的高度。從袖山點量前袖斜線 ${fmt(sl.frontSlant)} cm（前 AH）、後袖斜線 ${fmt(sl.backSlant)} cm（後 AH＋1＋${fmt(sl.star)}），得到前袖幅 ${fmt(sl.frontHalf)} cm、後袖幅 ${fmt(sl.backHalf)} cm。`,
      why: '肩點往手臂方向掉下去，袖子就不用再往上頂到肩膀，所以袖山變矮。袖山矮，袖子的斜線要量到同樣的袖襱長，袖幅就會變寬，袖子比較鬆，手臂放下來時比較舒服。這就是「寬袖襱的平衡比例」：袖襱變寬變深、袖山變低、袖幅變寬，三件事一起改。',
      proTip: '前袖斜線是前 AH，後袖斜線是後 AH 再加 1 cm 和 ★（胸圍 85 cm 以上才有 ★），和袖原型一樣。「袖山高減掉肩點下降量」是常見的做法，各家書略有出入，有的會再多減 1～2 cm，款式越鬆就可以越矮。',
      shapes: [
        path('s6-frame', sleeveFrame, 'construction', {
          accent: 'indigo',
          dashArray: DASH,
          duration: 1.2,
          motion: { kind: 'translate', fromDx: 0, fromDy: 14 },
        }),
        dim('s6-cap', S(pt(0, 0)), S(pt(0, capH)), `袖山高 ${fmt(capH)}`, { orientation: 'vertical', offset: { dx: -kk(1.6), dy: 0 }, accent: 'amber', delay: 1.4 }),
        dim('s6-width', S(underB), S(underF), `袖幅 ${fmt(sl.backHalf + sl.frontHalf)}`, { orientation: 'horizontal', offset: { dx: 0, dy: kk(1.6) }, accent: 'amber', delay: 1.8 }),
        point('s6-top', S(pt(0, 0)), '袖山點', { labelOffset: { dx: 0, dy: -1 }, accent: 'amber', delay: 1.4 }),
        path('s6-line', L(S(pt(-sl.backHalf - 4, capH)), S(pt(sl.frontHalf + 4, capH))), 'construction', { accent: 'amber', dashArray: DASH, delay: 1.8 }),
        path('s6-q-line', L(qB, pt(g.sideX + 2, qB.y)), 'construction', { accent: 'amber', dashArray: DASH, delay: 2.2 }),
      ],
    },
    {
      id: 'step-7-curve',
      title: '畫平緩的袖山曲線',
      formula: '外凸量 = 袖原型的 1.85／1.95 cm × 比例；折點同袖原型',
      action: `袖山曲線的畫法和袖原型一樣：在前後斜線的 1/4 處往外凸，再經過折點順順地連到腋下。但是落肩袖的袖山矮，曲線要畫得比較平，外凸量大約是袖原型的 ${fmt(sl.bulgeScale)} 倍（前約 ${fmt(1.85 * sl.bulgeScale)} cm、後約 ${fmt(1.95 * sl.bulgeScale)} cm）。前袖山曲線長 ${fmt(sl.frontCapLen)} cm，後袖山曲線長 ${fmt(sl.backCapLen)} cm。`,
      why: '袖山曲線越高越彎，袖子越合身、手臂活動越受限；曲線越平，袖子越寬鬆、手臂活動越方便。落肩袖是寬鬆款，所以曲線畫平。曲線的弧長也決定了袖子要縮縫多少（吃勢）。',
      proTip: '外凸量的倍率是我們用「吃勢約為袖襱長的 5%」反推出來的，常用的參考值，不是固定公式。款式更寬鬆，吃勢可以更少（甚至 0）；布料厚或挺，吃勢也要少一點，不然袖山縫不平。',
      shapes: stag([
        path('s7-back', segsToPath(Ss(sl.backCap)), 'structure', { accent: 'indigo', duration: 1.4 }),
        path('s7-front', segsToPath(Ss(sl.frontCap)), 'structure', { accent: 'indigo', duration: 1.4 }),
      ], 1.2),
    },
    {
      id: 'step-8-check',
      title: '檢查袖山和袖襱的長度',
      formula: `吃勢 = 袖山曲線長 − 袖襱長（約袖襱長的 ${fmt(EASE_PCT * 100, 0)}%）`,
      action: `比較要縫在一起的兩條線：後片袖襱 ${fmt(ahB)} cm、後袖山 ${fmt(sl.backCapLen)} cm，差 ${fmt(easeB)} cm；前片袖襱 ${fmt(ahF)} cm、前袖山 ${fmt(sl.frontCapLen)} cm，差 ${fmt(easeF)} cm。袖山比袖襱長的部分就是吃勢，縫的時候均勻縮縫進去。總吃勢 ${fmt(sl.ease)} cm。`,
      why: '袖子是一個圓筒，要縫到身片這個斜面上，袖山多出一點點長度，縫起來才會有一點立體的圓弧，肩頭才不會平扁。吃勢太多會起皺，太少又會繃，所以要用數字確認。',
      proTip: `落肩袖的吃勢通常比一般袖子少。吃勢（約 ${fmt(sl.ease)} cm）縫在肩點附近，腋下的一小段不吃。如果布料很挺、吃不進去，就把外凸量再畫小一點。`,
      shapes: stag([
        dim('s8-b-ah', sp2B, qB, `袖襱 ${fmt(ahB)}`, { orientation: 'aligned', offset: { dx: -kk(2.6), dy: 0 }, accent: 'amber' }),
        dim('s8-f-ah', Fp(sp2F), Fp(qF), `袖襱 ${fmt(ahF)}`, { orientation: 'aligned', offset: { dx: kk(2.6), dy: 0 }, accent: 'amber' }),
        text('s8-b-cap', S(pt(-sl.backHalf - 1, capH * 0.45)), `後袖山 ${fmt(sl.backCapLen)}`, { anchor: 'end', size: 'sm', accent: 'amber', weight: 'semibold' }),
        text('s8-f-cap', S(pt(sl.frontHalf + 1, capH * 0.45)), `前袖山 ${fmt(sl.frontCapLen)}`, { anchor: 'start', size: 'sm', accent: 'amber', weight: 'semibold' }),
      ], 0.5),
    },
    {
      id: 'step-9-finish',
      title: '完成：卡肩袖的前後片和袖子',
      formula: '後身片、前身片、袖片',
      action: `把三片外框描一次：身片用新的肩線和袖襱，袖子用新的袖山曲線，袖長 ${fmt(SL)} cm，袖口寬同袖幅（寬鬆款也可以依款式把袖口收小）。前後片的 SP2 和 Q 兩點要打剪口當合印，袖山點對肩點 SP2，袖子腋下點對 Q。`,
      why: '三片的外框描完，縫合長度就都確認過了。落肩袖的重點是「肩線變長、袖襱變寬變深、袖山變矮變平」，這三件事是一起改的，缺一不可。',
      proTip: '袖片的布紋線放在袖中心線上。袖子縫上身片時，從腋下開始往肩點縫，吃勢集中在肩點附近均勻分布。',
      shapes: [
        path('s9-back', outlineB, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.4 }),
        path('s9-front', outlineF, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.4, delay: 1 }),
        path('s9-sleeve', sleeveOutline, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.4, delay: 2 }),
        text('s9-n1', pt(g.backWidth / 2, g.bustLineY + 8), '後身片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 3.2 }),
        text('s9-n2', Fp(pt(g.sideX + (g.bodyWidth - g.sideX) / 2 + 2, g.bustLineY + 14)), '前身片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 3.6 }),
        text('s9-n3', S(pt((wristF.x + wristB.x) / 2, SL * 0.55)), '袖片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 4 }),
      ],
    },
  ]);

  return {
    viewBox,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '肩線延伸 ／ 下垂', formula: '參考值', value: `${EXT} ／ ${DROOP} cm` },
      { label: '腋下加深', formula: '參考值 2～4 cm', value: `${DEEP} cm` },
      { label: '新袖襱長（後＋前）', formula: '重新量', value: `${fmt(ahB + ahF)} cm` },
      { label: '袖山高', formula: '袖原型袖山高 − 肩點下降量', value: `${fmt(capH)} cm（原型 ${fmt(origCap)}）` },
    ],
    base,
    steps,
  };
}

const lesson: LessonModule = { id: '5-16', paramKeys: ['B', 'BL', 'W', 'SL'], build };
export default lesson;
