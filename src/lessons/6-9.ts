import type { PatternDraft, PatternShape } from '../types/pattern';
import {
  DASH,
  DASH_FINE,
  L,
  add,
  computeBodiceGeometry,
  continuePath,
  dim,
  dist,
  fmt,
  lerp,
  mul,
  path,
  point,
  pt,
  reverseSegs,
  rotateAround,
  rotateSegs,
  segsLength,
  segsToPath,
  smooth,
  sloperUnderlay,
  sub,
  text,
  unit,
  type CubicSeg,
  type Pt,
} from './kit';
import { FILL_AMBER, FILL_INDIGO, fitViewBox, makeLesson, seq } from './_unit6b';

/**
 * 6-9 水兵領：前後片在肩線對合（再重疊一個角度）→ 前領圍降成 V 領 → 畫後面的大方領片
 */
const V_DROP = 6; // V 領尖比原型前領深（FNP）再低幾 cm
const OVERLAP_DEG = 10; // 肩線重疊角度（參考 10～15°）
const BACK_DEPTH = 19; // 後中心長度
const BACK_WIDTH = 16; // 後領片橫寬
const BULGE = 1.2;

function build(params: Parameters<ReturnType<typeof makeLesson>['build']>[0]): PatternDraft {
  const g = computeBodiceGeometry(params);
  const TW = g.bodyWidth;
  const WL = params.BL;
  const SNP = g.frontSNP;

  // 前：V 領
  const V = pt(TW, g.FNP.y + V_DROP);
  const vLen = dist(SNP, V);

  // 後片搬到前片上：肩線對合、上下翻過來（像翻書一樣以肩線為軸）
  const uF = unit(sub(g.frontSP, SNP));
  const nUp = pt(-uF.y, uF.x);
  const uB = unit(sub(g.backSP, g.backSNP));
  const nB = pt(-uB.y, uB.x);
  const hinge = (p: Pt): Pt => {
    const v = sub(p, g.backSNP);
    const a = v.x * uB.x + v.y * uB.y;
    const b = v.x * nB.x + v.y * nB.y;
    return add(add(SNP, mul(uF, a)), mul(nUp, b));
  };
  const hingeSegs = (segs: CubicSeg[]): CubicSeg[] =>
    segs.map((s) => ({ p0: hinge(s.p0), c1: hinge(s.c1), c2: hinge(s.c2), p1: hinge(s.p1) }));
  const place = (p: Pt): Pt => rotateAround(hinge(p), SNP, -OVERLAP_DEG);

  const neck0 = hingeSegs(g.backNeckCurve); // 還沒重疊
  const neck1 = rotateSegs(neck0, SNP, -OVERLAP_DEG); // 重疊後
  const A1 = place(g.A);
  const SP1 = place(g.backSP);
  const SP0 = hinge(g.backSP);
  const backNeckLen = segsLength(g.backNeckCurve);

  // 後中心線（原型的後中心是垂直線）與領片
  const cbDir = unit(sub(place(pt(0, 1)), place(pt(0, 0))));
  const P3 = add(A1, mul(cbDir, BACK_DEPTH));
  const botDir = unit(sub(place(pt(1, 0)), place(pt(0, 0))));
  const P2 = add(P3, mul(botDir, BACK_WIDTH));
  // 外緣：P2 → V（微鼓）
  const dOut = unit(sub(V, P2));
  const outN = pt(-dOut.y, dOut.x);
  const bulgeSide = (p: Pt) => ((p.x - P2.x) * 0 + 1); // 保留：方向由下方判斷
  void bulgeSide;
  const mid = lerp(P2, V, 0.5);
  const midA = add(mid, mul(outN, BULGE));
  const midB = add(mid, mul(outN, -BULGE));
  // 外緣往身體外側（離頸孔較遠）鼓：選離 SNP 較遠的那個
  const midOut = dist(midA, SNP) > dist(midB, SNP) ? midA : midB;
  const outerSegs = smoothSegsLocal([P2, midOut, V]);
  const outerD = segsToPath(outerSegs);

  const neckLen = vLen + backNeckLen;

  const base = sloperUnderlay(g, { part: 'front', prefix: 'base' });
  const frontNeckD = segsToPath(g.frontNeckCurve);
  const vD = L(SNP, V);

  const steps: PatternDraft['steps'] = [
    {
      id: 'step-1-look',
      stepNumber: 1,
      title: '認識水兵領的構造',
      formula: '前：V 領；後：大方領片；肩線重疊',
      action: '水兵領前面是兩條往下收窄、尖端在前中心的細長領片，後面是一大片方形的領片，披在背上。畫法是把後片放到前片上，在肩線對合，再依輪廓畫出領子的形狀。先看原型的前領圍。',
      why: '水兵領是平貼在肩膀上的領子，沒有領座，所以不能直接用領圍線量，要把前片和後片的肩線接起來，領子才畫得出自然服貼的形狀。',
      proTip: '水兵領是平領的一種。平領的領圍曲線比原型領圍更貼合肩膀，所以肩線要「重疊」一點，後面會說明。',
      shapes: seq([
        path('s1-neck', frontNeckD, 'structure', { accent: 'indigo', strokeWidth: 1.3 }),
        point('s1-fnp', g.FNP, 'FNP', { labelOffset: { dx: 0.6, dy: 0.2 }, anchor: 'start', accent: 'amber' }),
        text('s1-cf', pt(TW + 0.6, g.FNP.y + 6), '前中心', { anchor: 'start', accent: 'indigo', weight: 'semibold' }),
      ]),
    },
    {
      id: 'step-2-v',
      stepNumber: 2,
      title: '前領圍降成 V 領',
      formula: `V 領尖 = FNP 往下 ${fmt(V_DROP)} cm`,
      action: `從原型的前中心領點 FNP，沿前中心線往下量 ${fmt(V_DROP)} cm，做記號 V。再用直線把 SNP 連到 V，這條線就是新的前領圍，長度約 ${fmt(vLen)} cm。`,
      why: '水兵領的領口是 V 字形，讓領子的前端兩條細領片自然斜下來、尖端在胸前交會。V 開得越深，領片的前端就越長。',
      proTip: `V 的深度是設計值，${fmt(V_DROP)} cm 只是常用的參考值：想要領口更開，就再降 1～2 cm；想要比較端莊，就少降一點。`,
      shapes: seq([
        point('s2-v', V, 'V', { labelOffset: { dx: 0.7, dy: 0.5 }, anchor: 'start', accent: 'amber' }),
        dim('s2-drop', g.FNP, V, `${fmt(V_DROP)}`, { orientation: 'vertical', accent: 'amber', offset: { dx: 1.2, dy: 0 } }),
        path('s2-vline', vD, 'structure', { accent: 'indigo', strokeWidth: 1.3 }),
      ]),
    },
    {
      id: 'step-3-back',
      stepNumber: 3,
      title: '把後片的領圍和肩線接上來',
      formula: '兩條肩線重合，SNP 對 SNP',
      action: '把後片以肩線為軸「翻」到前片的上方：後 SNP 對到前 SNP，後肩線和前肩線重合。這樣後領圍曲線就會在前領圍的上方，兩條曲線一起圍成脖子的形狀。',
      why: '領子是繞著脖子一圈的。前後衣身在肩膀相連，把肩線接起來，就能在平面上看到整個脖子一圈的形狀，領子才畫得準。',
      proTip: '實際做的時候，用透明描圖紙分別描前片和後片的領圍、肩線，再讓兩張的 SNP 重合，會比較容易對。',
      shapes: seq([
        path('s3-back-neck', segsToPath(neck0), 'construction', { accent: 'indigo', dashArray: DASH }),
        path('s3-back-shoulder', L(SNP, SP0), 'construction', { accent: 'indigo', dashArray: DASH }),
        text('s3-a', add(hinge(g.A), pt(0.6, -0.4)), '後中心（A′）', { anchor: 'start', accent: 'amber', weight: 'semibold' }),
        text('s3-t', pt(SNP.x + 3, SNP.y - 3), '後領圍（翻上來）', { anchor: 'start', accent: 'indigo', weight: 'semibold' }),
      ]),
    },
    {
      id: 'step-4-overlap',
      stepNumber: 4,
      title: `肩線重疊 ${OVERLAP_DEG}°`,
      formula: `以 SNP 為圓心，後片往前片轉 ${OVERLAP_DEG}°（參考 10～15°）`,
      action: `壓住 SNP，把後片的領圍和肩線再往前片的方向轉 ${OVERLAP_DEG}°，讓兩條肩線在肩膀那一端互相重疊。後領圍曲線會跟著轉到新的位置，A′ 點也跟著移動。`,
      why: '平領要貼在肩膀上。如果前後肩線剛好接在一起，領子外圈會太緊、翹起來。多重疊一點角度，領子外圈就變長，平躺時才不會被拉起來。',
      proTip: '重疊的角度要看肩型：平肩的人少重疊一點（約 10°），斜肩的人多重疊一點（約 15°）。10～15° 是常用的參考值，不是固定公式。',
      shapes: [
        path('s4-neck', segsToPath(neck1), 'structure', {
          accent: 'indigo',
          strokeWidth: 1.3,
          duration: 2.0,
          motion: { kind: 'rotate', cx: SNP.x, cy: SNP.y, fromDeg: OVERLAP_DEG },
        }),
        path('s4-shoulder', L(SNP, SP1), 'construction', {
          accent: 'indigo',
          dashArray: DASH,
          duration: 2.0,
          motion: { kind: 'rotate', cx: SNP.x, cy: SNP.y, fromDeg: OVERLAP_DEG },
        }),
        point('s4-a', A1, 'A′', { labelOffset: { dx: 0.5, dy: -0.6 }, anchor: 'start', accent: 'amber', delay: 2.2 }),
        text('s4-ang', pt(SP1.x + 3.2, SP1.y + 3.2), `${OVERLAP_DEG}°`, { anchor: 'start', accent: 'amber', weight: 'semibold', delay: 2.2 }),
      ],
    },
    {
      id: 'step-5-cb',
      stepNumber: 5,
      title: '畫後中心線與領片寬度',
      formula: `後中心線長 ${fmt(BACK_DEPTH)} cm；橫寬 ${fmt(BACK_WIDTH)} cm`,
      action: `從 A′ 沿著原後中心線的方向，往外畫 ${fmt(BACK_DEPTH)} cm 的後中心線，到 C 點。再從 C 點垂直後中心線，往肩膀的方向畫 ${fmt(BACK_WIDTH)} cm，到 D 點。這兩邊圍成方形的後領片。`,
      why: '水兵領的後面是一大片方形領片，蓋住整個上背。後中心線和下緣互相垂直，才是「方」的。',
      proTip: `後領片的長度和寬度都是設計值，${fmt(BACK_DEPTH)}×${fmt(BACK_WIDTH)} cm 只是常用的參考比例：領片大，看起來比較有水手服的感覺，但也比較重。可以先在紙上畫好再調整。`,
      shapes: seq([
        path('s5-cb', L(A1, P3), 'structure', { accent: 'indigo', strokeWidth: 1.3 }),
        point('s5-c', P3, 'C', { labelOffset: { dx: 0.6, dy: -0.2 }, anchor: 'start', accent: 'amber' }),
        dim('s5-cb-dim', A1, P3, `${fmt(BACK_DEPTH)}`, { accent: 'amber', offset: { dx: 1.2, dy: 0 } }),
        path('s5-bottom', L(P3, P2), 'structure', { accent: 'indigo', strokeWidth: 1.3 }),
        point('s5-d', P2, 'D', { labelOffset: { dx: -0.6, dy: -0.4 }, anchor: 'end', accent: 'amber' }),
        dim('s5-bot-dim', P3, P2, `${fmt(BACK_WIDTH)}`, { accent: 'amber', offset: { dx: 0, dy: -1.2 } }),
      ]),
    },
    {
      id: 'step-6-outer',
      stepNumber: 6,
      title: '畫領片外緣，尖端落在 V 點',
      formula: '外緣：D 點 → V 點（圓順，微微鼓出）',
      action: `把 D 點用圓順的曲線連到 V 點，曲線微微向外鼓出約 ${fmt(BULGE)} cm。這條線就是領片的外緣，到 V 點收成尖端。`,
      why: '外緣越靠近前面越窄，最後收在 V 點，這樣前面兩片領片才能在胸前交會成一個漂亮的尖角。曲線要圓順，不可以有折角。',
      proTip: '外緣如果畫成直線，領子看起來會比較硬、比較像制服；微微鼓出的弧線比較柔和。弧度太大則會讓領子翹起來，要適可而止。',
      shapes: seq([
        path('s6-outer', outerD, 'structure', { accent: 'indigo', strokeWidth: 1.3, duration: 1.6 }),
        point('s6-tip', V, '', { accent: 'amber' }),
      ]),
    },
    {
      id: 'step-7-tip',
      stepNumber: 7,
      title: '前尖點對齊前中心線',
      formula: '尖端 V 在前中心線（x = B/2 + 6）上',
      action: '檢查 V 點是不是剛好落在前中心線上。左右兩片領片的尖端都要交會在前中心，領子穿起來才會對稱、前面才不會歪。',
      why: '兩片領片是左右對稱的。如果尖端不在前中心線上，左右一邊長、一邊短，領子穿上去就會歪向一邊。',
      proTip: '做好後把領片放在人台上，兩邊尖端要剛好碰在一起。如果想要尖端互相重疊一點（像交叉領），那是另一種設計，這一課不做。',
      shapes: seq([
        path('s7-cf', L(pt(TW, SNP.y - 4), pt(TW, WL)), 'construction', { accent: 'indigo', dashArray: DASH_FINE }),
        point('s7-v', V, 'V', { labelOffset: { dx: 0.7, dy: 0.5 }, anchor: 'start', accent: 'amber' }),
        text('s7-t', pt(TW + 0.8, V.y + 4), '尖端在這條線上', { anchor: 'start', accent: 'amber', weight: 'semibold' }),
      ]),
    },
    {
      id: 'step-8-length',
      stepNumber: 8,
      title: '檢查領圍線長度',
      formula: `領圍線 = V 領 ${fmt(vLen)} + 後領圍 ${fmt(backNeckLen)} = ${fmt(neckLen)} cm`,
      action: `領片內側（接衣身的那一邊）由兩段組成：SNP 到 V 約 ${fmt(vLen)} cm，加上 A′ 到 SNP 的後領圍約 ${fmt(backNeckLen)} cm，合計約 ${fmt(neckLen)} cm。用皮尺沿著線量一次，和衣身領圍的長度比對。`,
      why: '領子和衣身領圍要一樣長才縫得服貼。領子太短，衣身會被拉皺；太長，領子會鬆鬆地浮起來。',
      proTip: '平領車好後折邊會吃掉一點長度，所以常把領片的領圍線在尖端或後中心多放 0.5 cm 左右（參考值）。量出來有差就用平行線把差的量補到領圍線上。',
      shapes: seq([
        path('s8-neck', `${segsToPath(neck1)} ${L(SNP, V).replace(/^M [\d.-]+ [\d.-]+ /, '')}`, 'structure', {
          accent: 'amber',
          strokeWidth: 1.5,
          duration: 1.8,
        }),
        text('s8-t', pt(SNP.x + 3.5, SNP.y + 4.5), `領圍線 ${fmt(neckLen)} cm`, { anchor: 'start', accent: 'amber', weight: 'semibold' }),
      ]),
    },
    {
      id: 'step-9-finish',
      stepNumber: 9,
      title: '完成：水兵領的領片',
      formula: '領片：左右各一片，在後中心相連（或剪開縫合）',
      action: '把領片的外框描成粗線：後中心線、方形下緣、外緣、前尖端、領圍線。前衣身的領圍也同時改成 V 字形。紙型上標「領片」，後中心線對摺布料剪下。',
      why: '領片的後中心線在布上是連在一起的（對折裁），所以只要畫一半。前衣身的領圍改成 V 領，領片縫在 V 領圍上就是完成的水兵領。',
      proTip: '領片和衣身 V 領圍的長度要一樣，完成後再量一次。這一課的後領片尺寸、V 領深度都是設計值，可依喜好調整。',
      shapes: ((): PatternShape[] => {
        const collar = `${segsToPath(neck1)} ${L(SNP, V).replace(/^M [\d.-]+ [\d.-]+ /, '')} ${continuePath(reverseSegs(outerSegs))} ${L(P2, P3, A1).replace(/^M [\d.-]+ [\d.-]+ /, '')}`;
        return seq([
          path('s9-collar', collar, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.6, fill: FILL_INDIGO }),
          path('s9-front-v', L(SNP, V), 'structure', { accent: 'amber', strokeWidth: 1.4, duration: 1.0, delay: 2.0 }),
          text('s9-l', pt(lerp(P3, P2, 0.5).x + 4, lerp(P3, P2, 0.5).y + 6), '領片（對折裁）', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 3.0 }),
        ]);
      })(),
    },
  ];
  void FILL_AMBER;

  const all: PatternShape[] = [...base, ...steps.flatMap((s) => s.shapes)];
  return {
    viewBox: fitViewBox(all, { left: 4, right: 6, top: 4, bottom: 4 }, { minX: g.sideX - 1, maxY: WL + 3 }),
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: 'V 領尖深度', formula: 'FNP 往下（設計值）', value: `${fmt(V_DROP)} cm` },
      { label: '肩線重疊角度', formula: '參考 10～15°', value: `${OVERLAP_DEG}°` },
      { label: '後領圍長', formula: '量原型後領圍', value: `${fmt(backNeckLen)} cm` },
      { label: '領圍線總長', formula: 'V 領 ＋ 後領圍', value: `${fmt(neckLen)} cm` },
    ],
    base,
    steps,
  };
}

/** 通過數點的平滑曲線 */
function smoothSegsLocal(pts: Pt[]): CubicSeg[] {
  const segs: CubicSeg[] = [];
  const t = 0.5 / 3;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    segs.push({
      p0: p1,
      c1: add(p1, mul(sub(p2, p0), t)),
      c2: sub(p2, mul(sub(p3, p1), t)),
      p1: p2,
    });
  }
  return segs;
}
void smooth;

export default makeLesson('6-9', build);
