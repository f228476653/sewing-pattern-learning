import type { LessonModule, PatternDraft, PatternShape, PatternStep } from '../types/pattern';
import { computeBodiceGeometry, sloperUnderlay, translatePt, withDefaults } from './kit';
import {
  DASH,
  L,
  buildJacket,
  dim,
  fitViewBox,
  fmt,
  jacketSleeve,
  line,
  packPieces,
  path,
  phaseCollar,
  phaseDesign,
  phaseFrontEdge,
  phaseHem,
  phaseLapel,
  phasePanels,
  phaseSleeveCap,
  phaseSleeveCurve,
  phaseSleeveSplit,
  phaseUnderarm,
  phaseWaist,
  placedShapes,
  point,
  polyLen,
  pt,
  seq,
  text,
  type JacketCfg,
  type Piece,
  type Pt,
  type TailoredCfg,
} from './_unit7b';

/**
 * 7-10 雙排釦外套：前打合い 7 cm、劍領（戧駁頭）、後中心開衩、兩片袖
 */
const lapel: TailoredCfg = {
  style: 'peak',
  overlap: 7,
  breakBelowBust: 3,
  stand: 2.5,
  lapelW: 9,
  gorgeDeg: 18,
  gorgeLen: 3,
  topDeg: 38,
  collarEndDeg: 100,
  collarTipLen: 3.5,
  layBack: 2.8,
  backStand: 3,
  backFall: 4,
  lapelBulge: 0.8,
  facingW: 12,
};

const cfg: JacketCfg = {
  drop: 3,
  eB: 1.5,
  eF: 1.5,
  ext: 1,
  hemBelowWL: 24,
  waistEase: 12,
  hipEase: 12,
  overlap: 7,
  lapel,
  cornerR: 4,
  facingW: 12,
  vent: { height: 22, lap: 4 },
};

function make(params: Parameters<LessonModule['build']>[0], k: number): PatternDraft {
  const p = withDefaults(params);
  const g = computeBodiceGeometry(params);
  const j = buildJacket(params, cfg);
  const { f, WL, hemY, dxF } = j;
  if (!f) throw new Error('需要翻領');
  const s = jacketSleeve(j, { SL: p.SL, cuffCut: 5, notchFront: polyLen(j.frontArmLower), notchBack: polyLen(j.backArmLower) });
  const bust2 = 2 * j.BC;
  const cfX = g.bodyWidth + dxF;
  const ROW = 9;
  const rows = [f.K.y, f.K.y + ROW, f.K.y + 2 * ROW];
  const outer: Pt[] = rows.map((y) => pt(cfX + 4, y));
  const inner: Pt[] = rows.map((y) => pt(cfX - 4, y));
  const hemWidthHalf = j.BC; // 下襬附近（臀圍線以下）的半身寬 ≈ 臀圍放量後
  const vent = cfg.vent as { height: number; lap: number };
  const vt = hemY - vent.height;
  const cbHem = j.cbEdge[j.cbEdge.length - 1];
  const cbVt = j.cbEdge.reduce((a, q) => (Math.abs(q.y - vt) < Math.abs(a.y - vt) ? q : a));
  const steps: Array<Omit<PatternStep, 'stepNumber'>> = [];

  steps.push({
    id: 'step-1-design',
    title: '款式與參考尺寸',
    formula: `衣長 = 背長 + ${cfg.hemBelowWL}；前打合い ${cfg.overlap} cm；釦子 6 顆（2 排 × 3 顆）`,
    action: `雙排釦外套的前身比單排釦多一大片，左右兩片前身疊在一起，釦子排成兩排。這一課的款式是：6 顆釦子、劍領、後中心開衩、兩片袖。參考尺寸：衣長 = 背長 ${fmt(WL)} + ${cfg.hemBelowWL} = ${fmt(hemY)} cm，比單排釦西裝稍長；完成胸圍約 ${fmt(bust2)} cm；腰圍 W + ${cfg.waistEase} cm；臀圍 H + ${cfg.hipEase} cm；前打合い ${cfg.overlap} cm（單排釦只有 2 cm）。先畫出腰圍線和下襬線。`,
    why: '雙排釦外套前面要疊兩層，穿起來比單排釦厚重，所以放量要比單排釦多一些（這裡袖襱下降 3 cm，脇邊各加 1.5 cm）。衣長也稍長，讓衣服的比例好看。',
    proTip: '這一課的衣身、剪接和袖子做法和 7-9 西裝相同，所以只講不一樣的地方：打合い、釦位、劍領、開衩。所有數字都是常用的參考值。',
    shapes: phaseDesign(j, k),
  });

  steps.push({
    id: 'step-2-body',
    title: '衣身放量與袖襱',
    formula: `袖襱下降 ${cfg.drop} cm；脇邊各加 ${cfg.eB} cm；完成胸圍 ${fmt(bust2)} cm`,
    action: `從胸圍線往下 ${cfg.drop} cm 做新的腋下點，脇邊前後各往外 ${cfg.eB} cm，再把袖襱下半段畫順。前後片多出的量一共 ${fmt(2 * (cfg.eB + cfg.eF), 1)} cm，加上原型的 12 cm 鬆份，完成胸圍 ${fmt(bust2)} cm。肩點沿肩線外加 ${cfg.ext} cm 預留肩墊。`,
    why: '放量比單排釦外套多一點，是因為雙排釦的前襟是兩層布，而且常穿在較厚的衣服外面。袖襱降低，手臂才抬得起來。',
    proTip: '胸圍放量可以從 B + 16 cm 到 B + 24 cm，依布料厚薄和裡面穿的衣服調整。',
    shapes: phaseUnderarm(j, k),
  });

  steps.push({
    id: 'step-3-panels',
    title: '公主線剪接',
    formula: '前：U～BP、G～BP 往下垂直；後：Pb 往下垂直',
    action: `和西裝一樣，用公主線把胸褶收進縫線：前片的剪接線通過 BP，上褶線 U～BP 是前片的邊，下褶線 G～BP 是前脇片的邊；後片的剪接線從後袖襱上的 Pb 點垂直往下。四片之間的縫線都先畫成垂直的線。`,
    why: '雙排釦外套前面是兩層布，更需要把立體感藏進縫線，不能再靠褶子，否則前襟會鼓鼓的。剪接線通過 BP，胸褶的量就能完全收進去。',
    proTip: '前面的剪接線位置如果要移動，只能在 BP 左右 1 cm 內微調，不然胸部的立體量會收不到。',
    shapes: phasePanels(j, k),
  });

  steps.push({
    id: 'step-4-waist',
    title: '收腰與下襬寬度',
    formula: `胸圍半身 ${fmt(j.BC)} → 腰圍半身 ${fmt(j.WCh)}：共收 ${fmt(j.sW)} cm`,
    action: `半身共要收 ${fmt(j.sW)} cm，分給四條縫線：後中心 ${fmt(j.amount.cb)}、後剪接 ${fmt(j.amount.back)}、脇邊 ${fmt(j.amount.side)}、前剪接 ${fmt(j.amount.front)} cm（每條兩邊各一半）。臀圍線以下縫線往下垂，下襬的半身寬度約 ${fmt(j.HHh)} cm，也就是完成臀圍 ${fmt(j.HHh * 2)} cm。`,
    why: '雙排釦外套通常比較有型，腰身要收，但下襬不能比臀圍窄太多，否則前襟疊起來會往上翹。下襬寬度由臀圍加放量決定。',
    proTip: `前打合い 7 cm 會讓前襟多出兩層，所以前片的下襬看起來比後片寬。如果穿起來下襬翹，把臀圍放量加大 2 cm 試試。`,
    shapes: phaseWaist(j, k),
  });

  steps.push({
    id: 'step-5-overlap',
    title: '前打合い、釦位與下襬',
    formula: `前端線 = 前中心外 ${cfg.overlap} cm；釦位線 = 前端線往內 3 cm；每排相距 ${ROW} cm`,
    action: `前中心線往右 ${cfg.overlap} cm 畫前端線。釦子排成兩排：外側那排離前端線 3 cm，也就是在前中心外 ${cfg.overlap - 3} cm；內側那排鏡像在前中心內 ${cfg.overlap - 3} cm。一共 3 排，第一排和翻折止點 K 同高，往下每 ${ROW} cm 一排，第三排在腰圍線下 ${fmt(rows[2] - WL)} cm。下襬轉角畫成圓角。`,
    why: '雙排釦的前身會左右疊起來，所以前端線要放得比較遠。釦子離邊太近，布容易被拉破；太遠，前襟會鼓起來。約釦子直徑加 0.5～1 cm 是常見的距離。',
    proTip: '釦位排列是設計值：6 釦 2 排最常見，也有 4 釦 2 排。要先決定釦子大小，再決定排距。內排釦子是真的扣上，外排有些是裝飾用，所以要做釦眼的是壓在上面的那一片。',
    shapes: [...phaseHem(j), ...phaseFrontEdge(j, k, [...outer, ...inner], [g.bodyWidth + cfg.overlap - 3, g.bodyWidth - (cfg.overlap - 3)])],
  });

  steps.push({
    id: 'step-6-peak',
    title: '劍領（戧駁頭）',
    formula: `翻領寬 ${fmt(lapel.lapelW)} cm；領尖上揚 ${fmt(lapel.topDeg)}°；串口線 ${fmt(lapel.gorgeDeg)}°`,
    action: `劍領和缺口領的差別在翻領尖：缺口領的尖角朝外，劍領的尖角往上揚。翻折線一樣是 K 連到 T（肩線延長 ${fmt(lapel.stand)} cm）。串口線從頸側點往下降 ${fmt(lapel.gorgeDeg)}°，延長 ${fmt(lapel.gorgeLen)} cm 到 N。翻領上緣從 N 往外上揚 ${fmt(lapel.topDeg)}°，領寬 ${fmt(lapel.lapelW)} cm，翻領尖就會高高翹起。`,
    why: `劍領的尖角往上，讓整個領口看起來又高又有氣勢，所以常配雙排釦。串口線畫得比缺口領平一點（${fmt(lapel.gorgeDeg)}°），是為了讓領尖往上翹時不會碰到下巴。`,
    proTip: '詳細的劍領畫法在 6-13，這裡只做重點。領尖的上揚角度是設計值，角度越大越誇張；太大時領尖會往後倒，穿起來容易歪。',
    shapes: phaseLapel(j, k),
  });

  steps.push({
    id: 'step-7-collar',
    title: '領片',
    formula: `後領圍 ${fmt(f.bn)} cm；領座 ${fmt(lapel.backStand)} ＋ 領面 ${fmt(lapel.backFall)} cm`,
    action: `領片的畫法和西裝一樣：量後領圍 ${fmt(f.bn)} cm，往外倒 ${fmt(lapel.layBack)} cm，後中心取領座 ${fmt(lapel.backStand)} cm 加領面 ${fmt(lapel.backFall)} cm。劍領的缺口比較小，領尖在 N 點往上 ${fmt(lapel.collarTipLen)} cm。`,
    why: '領片和翻領要在 N 點對齊，兩邊的缺口大小才會左右對稱，穿起來看起來才整齊。',
    proTip: '做好後用領片領圍線去量衣身領圍（後領圍加串口線），長度要相等。',
    shapes: phaseCollar(j, k),
  });

  const ventLines: PatternShape[] = seq([
    path('vt-top', L(cbVt, pt(cbVt.x - vent.lap, vt)), 'structure', { accent: 'amber', duration: 0.8 }),
    path('vt-side', L(pt(cbVt.x - vent.lap, vt), pt(cbHem.x - vent.lap, hemY)), 'structure', { accent: 'amber', duration: 1.0 }),
    dim('vt-h', pt(-4 * k * 0.5, vt), pt(-4 * k * 0.5, hemY), `開衩高 ${vent.height}`, { orientation: 'vertical', accent: 'amber', offset: { dx: -1.2 * k, dy: 0 } }),
    dim('vt-w', pt(cbHem.x - vent.lap, hemY + 1.8), pt(cbHem.x, hemY + 1.8), `${vent.lap}`, { accent: 'amber', offset: { dx: 0, dy: 1.0 * k } }),
    path('vt-fold', L(pt(-1, hemY - 4), pt(j.backSeamL[j.backSeamL.length - 1].x, hemY - 4)), 'construction', { dashArray: DASH, accent: 'indigo' }),
    text('vt-fold-t', pt(j.backSeamL[j.backSeamL.length - 1].x + 0.5, hemY - 4.6), '下襬折邊 4', { anchor: 'start', accent: 'indigo', weight: 'semibold' }),
  ], 0.7, 1.0);
  steps.push({
    id: 'step-8-vent',
    title: '後中心開衩',
    formula: `開衩高 ${vent.height} cm；重疊 ${vent.lap} cm`,
    action: `在後片的後中心線上，從下襬往上 ${vent.height} cm 做記號。右邊的後片在這裡往外多放 ${vent.lap} cm，一直放到下襬，形成「蓋在上面」的一片；左邊的後片不放，只留縫份。下襬往上折 4 cm 當折邊。`,
    why: '開衩是讓人走路、坐下時下襬可以打開，不會被拉得很緊。後中心開衩最常見，因為它在後面，不影響正面的線條。重疊的那一片蓋在上面，開口才不會露出裡面。',
    proTip: '開衩高度 20～25 cm、重疊 3～4 cm 都是常見的值。縫的時候開衩頂端要加回針加固，不然走路拉扯會裂開。開衩兩側的貼邊就是這個重疊量加折邊。',
    shapes: ventLines,
  });

  steps.push({
    id: 'step-9-sleeve',
    title: '袖山與袖口',
    formula: `袖山高 ${fmt(s.capH)} cm；吃勢 ${fmt(s.ease)} cm（約 ${fmt(s.easePct)}%）`,
    action: `袖子用 7-9 兩片袖的方法：先量衣身袖襱（前 ${fmt(s.frontAH)} cm、後 ${fmt(s.backAH)} cm），袖山高 = (肩點中點到新腋下線) × 5/6 = ${fmt(s.capH)} cm，畫出袖山曲線，袖山線比袖襱長 ${fmt(s.ease)} cm 當吃勢。袖長 ${fmt(s.SL)} cm，袖口收窄 ${fmt(s.width - s.cuffW)} cm，在前、後袖山上做合印。`,
    why: '袖子的大小完全由衣身袖襱決定。袖襱降低多少，袖山就要跟著加高多少，袖子才合得起來。',
    proTip: '因為外套通常比較厚，吃勢可以稍微多一點，但不要超過 AH 的 8%，否則縮不平。',
    shapes: [...phaseSleeveCap(j, s, k), ...phaseSleeveCurve(j, s, k).map((sh) => ({ ...sh, delay: (sh.delay ?? 0) + 5.5 }))],
  });

  steps.push({
    id: 'step-10-split',
    title: '分成大袖和小袖',
    formula: '大袖 ＋ 小袖；前、後縫線長度各自相同',
    action: `在前、後袖幅的一半處往下畫切線到袖口，中間是大袖。兩側的條子，把後側那條以腋下點為圓心轉 ${fmt(Math.abs(s.phi))}°，和前側條子接在一起，就是小袖。前切線長 ${fmt(polyLen(s.seamF))} cm、後切線長 ${fmt(polyLen(s.seamB))} cm，大小袖兩邊要一樣長。`,
    why: '兩片袖讓縫線落在手臂的前面和後面，手肘彎起來時比較不吃力，袖子也更挺。',
    proTip: '大衣袖口常比西裝袖口寬一點，所以袖口收窄量可以改小到 3～4 cm。',
    shapes: phaseSleeveSplit(j, s),
  });

  const pieceOf = (key: string): Piece => j.pieces.find((q) => q.key === key) as Piece;
  const pieces: Piece[] = [
    pieceOf('back'), pieceOf('backSide'), pieceOf('front'), pieceOf('frontSide'),
    { key: 'big', name: '大袖', poly: s.big }, { key: 'small', name: '小袖', poly: s.small },
    pieceOf('facing'), pieceOf('collar'),
  ];
  const pk = packPieces(pieces, 80, -6, 92, 4);
  steps.push({
    id: 'step-11-pieces',
    title: '完成：雙排釦外套的所有裁片',
    formula: '後片、後脇片、前片、前脇片、大袖、小袖、領片、貼邊',
    action: `把每一片描成粗線並寫上名字：後片（含開衩重疊）、後脇片、前片、前脇片、大袖、小袖、領片、貼邊。檢查縫合邊：前剪接線 ${fmt(polyLen(j.frontSeamUp) + polyLen(j.frontSeamC))} cm、後剪接線 ${fmt(polyLen(j.backSeamL))} cm、脇邊 ${fmt(polyLen(j.backSide))} cm，兩側要相等；袖山吃勢 ${fmt(s.ease)} cm。`,
    why: '雙排釦的前片比較大，貼邊也要加寬，才能撐住前襟、讓釦子釘在雙層布上。',
    proTip: '前片貼邊在這裡畫了 12 cm 寬，要能蓋過整排釦子與釦眼。正式裁布前，先用胚布做一件試穿修正。',
    shapes: placedShapes(pk.placed, 'fin', k / 2.4),
  });

  const stepsNum: PatternStep[] = steps.map((st, i) => ({ ...st, stepNumber: i + 1 }));
  const base: PatternShape[] = [
    ...sloperUnderlay(g, { part: 'back' }),
    ...sloperUnderlay(g, { part: 'front', prefix: 'basef', dx: dxF }),
  ];
  const viewBox = fitViewBox([...base, ...stepsNum.flatMap((st) => st.shapes)], { left: 4, right: 4, top: 4, bottom: 4 });
  void hemWidthHalf;
  void line;
  void point;
  void translatePt;
  return {
    viewBox,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '完成胸圍', formula: '原型 + 放量', value: `${fmt(bust2)} cm（B + ${fmt(bust2 - p.B)}）` },
      { label: '前打合い', formula: '雙排釦參考值', value: `${cfg.overlap} cm` },
      { label: '衣長', formula: `背長 + ${cfg.hemBelowWL}`, value: `${fmt(hemY)} cm` },
      { label: '後開衩', formula: '高 × 重疊', value: `${vent.height} × ${vent.lap} cm` },
      { label: '袖山吃勢', formula: '袖山線長 − AH', value: `${fmt(s.ease)} cm` },
    ],
    base,
    steps: stepsNum,
  };
}

function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  let d = make(params, 2.7);
  d = make(params, d.viewBox.width / 63);
  return d;
}

const lesson: LessonModule = { id: '7-10', paramKeys: ['B', 'BL', 'W', 'H', 'SL'], build };
export default lesson;
