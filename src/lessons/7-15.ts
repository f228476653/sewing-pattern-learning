import type { LessonModule, PatternDraft, PatternShape, PatternStep } from '../types/pattern';
import { computeBodiceGeometry, segsLength, sloperUnderlay, translatePt, withDefaults } from './kit';
import {
  DASH,
  DASH_FINE,
  L,
  buildJacket,
  closed,
  dim,
  fitViewBox,
  fmt,
  jacketSleeve,
  line,
  packPieces,
  path,
  phaseDarts,
  phaseDesign,
  phaseHem,
  phasePanels,
  phaseShoulder,
  phaseUnderarm,
  phaseWaist,
  placedShapes,
  point,
  polyLen,
  pt,
  sampleSegs,
  seq,
  shiftPoly,
  sleeveFrame,
  text,
  type JacketCfg,
  type Piece,
  type Poly,
  type Pt,
} from './_unit7b';

/**
 * 7-15 高領外套：公主線合身、前拉鍊、高立領（領圍線用「切開展開」畫成弧線）
 */
const cfg: JacketCfg = {
  drop: 2.5,
  eB: 1.25,
  eF: 1.25,
  ext: 0.5,
  hemBelowWL: 20,
  waistEase: 14,
  hipEase: 12,
  overlap: 0,
  cornerR: 2,
  facingW: 4,
};
const COLLAR_H = 7;
const LEAN = 2; // 領上緣比領圍線短的量（半邊）
const SLASHES = 3;

function make(params: Parameters<LessonModule['build']>[0], k: number): PatternDraft {
  const p = withDefaults(params);
  const g = computeBodiceGeometry(params);
  const j = buildJacket(params, cfg);
  const { WL, hemY, dxF, TW } = j;
  const s = jacketSleeve(j, { SL: p.SL, cuffCut: 4, notchFront: 0, notchBack: 0 });
  const bust2 = 2 * j.BC;
  const lf = segsLength(g.frontNeckCurve);
  const lb = segsLength(g.backNeckCurve);
  const N = lf + lb;
  const Nt = N - LEAN;
  const theta = (N - Nt) / COLLAR_H; // 弧度
  const rt = Nt / theta;
  const rb = rt + COLLAR_H;
  // 領片放在袖子旁邊的空地
  const CX = 44;
  const CY = hemY + 40;
  const O = pt(CX, CY - rt - COLLAR_H);
  const at = (r: number, a: number): Pt => pt(O.x + r * Math.sin(a), O.y + r * Math.cos(a));
  const arcPts = (r: number, a0: number, a1: number, n = 14): Poly => Array.from({ length: n + 1 }, (_, i) => at(r, a0 + ((a1 - a0) * i) / n));
  const collarTop = arcPts(rt, 0, theta);
  const collarBot = arcPts(rb, 0, theta);
  const collarOutline: Poly = [...collarBot, ...[...collarTop].reverse()];
  // 切開展開示意：長方形（長 Nt、高 COLLAR_H）
  const RX = CX - 4;
  const RY = CY + COLLAR_H + 6;
  const rectTop = RY;
  const rect: Poly = [pt(RX, rectTop), pt(RX + Nt, rectTop), pt(RX + Nt, rectTop + COLLAR_H), pt(RX, rectTop + COLLAR_H)];
  const { SX, SY } = sleeveFrame(j, s);
  const SS = (q: Pt): Pt => translatePt(q, SX, SY);
  const cfX = TW + dxF;
  const frontNeckS = shiftPoly(sampleSegs(g.frontNeckCurve, 10), dxF, 0);
  const backNeckS = sampleSegs(g.backNeckCurve, 10);

  const steps: Array<Omit<PatternStep, 'stepNumber'>> = [];
  steps.push({
    id: 'step-1-design',
    title: '款式與參考尺寸',
    formula: `衣長 = 背長 + ${cfg.hemBelowWL} = ${fmt(hemY)} cm；領高 ${COLLAR_H} cm`,
    action: `這一課畫合身的高領防風外套：前面裝拉鍊，用公主線收出腰身，領子是立起來的高領，高 ${COLLAR_H} cm，把脖子整個包住。衣長 = 背長 ${fmt(WL)} + ${cfg.hemBelowWL} = ${fmt(hemY)} cm；完成胸圍約 ${fmt(bust2)} cm，腰圍 W + ${cfg.waistEase} cm，臀圍 H + ${cfg.hipEase} cm。先畫腰圍線和下襬線。`,
    why: '防風外套只要穿在一件薄衣服外面，不需要很大的放量，所以比西裝合身。高領是它的特色：領子高過下巴，才擋得住風。',
    proTip: '防風外套的布料常常是不太有彈性的尼龍布，放量不能太少：至少要比胸圍多 12 cm，手才抬得起來。所有數字都是常用的參考值。',
    shapes: phaseDesign(j, k),
  });
  steps.push({
    id: 'step-2-body',
    title: '袖襱與肩線',
    formula: `袖襱下降 ${cfg.drop} cm；脇邊各加 ${cfg.eB} cm；肩點外加 ${cfg.ext} cm`,
    action: `袖襱底往下 ${cfg.drop} cm，脇邊前後各往外 ${cfg.eB} cm，肩點往外 ${cfg.ext} cm（沒有肩墊，所以只加一點點）。再把新袖襱畫順。後肩褶關 2/3，剩下的當吃勢，後肩比前肩長 ${fmt(j.b.shoulderEase)} cm。`,
    why: '合身的外套袖襱不要降太多：降越多，手臂舉起時衣服被拉得越高。沒有肩墊，肩點就不用外加太多。',
    proTip: '這一段和 7-9 西裝的做法一樣，只是放量少一點。薄的防風布可以更貼身，但記得留活動量。',
    shapes: [...phaseUnderarm(j, k), ...phaseShoulder(j, k).map((sh) => ({ ...sh, delay: (sh.delay ?? 0) + 3.2 }))],
  });
  steps.push({
    id: 'step-3-panels',
    title: '公主線與收腰',
    formula: `胸圍半身 ${fmt(j.BC)} → 腰圍半身 ${fmt(j.WCh)}（共收 ${fmt(j.sW)} cm）`,
    action: `前後都用公主線把褶子藏進縫線：前片剪接線通過 BP，上褶線 U～BP、下褶線 G～BP 是前片和前脇片的邊（胸褶 ${fmt(g.bustDartAngle)}°）。半身共收 ${fmt(j.sW)} cm，分給四條縫線：後中心 ${fmt(j.amount.cb)}、後剪接 ${fmt(j.amount.back)}、脇邊 ${fmt(j.amount.side)}、前剪接 ${fmt(j.amount.front)} cm。`,
    why: '合身的外套需要收腰，把收腰量分到幾條縫線上，每條只收一點，線條比較順，也比較容易修改。',
    proTip: '每條縫線的收量是參考值，分配比例同 7-9。把褶子變成剪接線，也方便在縫線上夾口袋或反光條。',
    shapes: [...phaseDarts(j, k), ...phasePanels(j, k).map((sh) => ({ ...sh, delay: (sh.delay ?? 0) + 2.5 })), ...phaseWaist(j, k).map((sh) => ({ ...sh, delay: (sh.delay ?? 0) + 8 }))],
  });
  steps.push({
    id: 'step-4-hem',
    title: '下襬與前拉鍊',
    formula: '前端線 = 前中心線；貼邊寬 4 cm',
    action: `把縫線下端用水平線連起來，就是下襬，在腰圍線下 ${cfg.hemBelowWL} cm（${fmt(hemY)} cm）。拉鍊款的前端線就是前中心線，不用重疊。從前中心往內 ${cfg.facingW} cm 畫拉鍊貼邊，從肩線離頸側點 3.5 cm 開始，一直到下襬。`,
    why: '貼邊讓拉鍊那一邊多一層布，比較挺，也不會被拉鍊的硬齒刮到皮膚或內層衣服。',
    proTip: '貼邊寬度是參考值：拉鍊布帶約 1 cm 寬，加縫份與車縫的位置，4 cm 比較好處理。',
    shapes: [
      ...phaseHem(j),
      ...seq([
        path('zp-cf', L(pt(cfX, g.FNP.y - 3), pt(cfX, hemY + 1)), 'structure', { accent: 'amber', strokeWidth: 1.2, duration: 1.2, delay: 3.2 }),
        path('zp-facing', `${L(...j.facing)} Z`, 'construction', { accent: 'indigo', dashArray: DASH, duration: 1.4, delay: 4.4 }),
      ], 0.7, 1.0),
    ],
  });
  steps.push({
    id: 'step-5-collar-len',
    title: '量領圍：領子要縫多長',
    formula: `領圍長（半邊）= 後領圍 ${fmt(lb)} + 前領圍 ${fmt(lf)} = ${fmt(N)} cm`,
    action: `沿著衣身領圍線量：後領圍 ${fmt(lb)} cm、前領圍 ${fmt(lf)} cm，加起來 ${fmt(N)} cm。這是半邊（後中心到前中心）的長度，領子下緣要縫在這條線上，所以領子下緣就是 ${fmt(N)} cm。`,
    why: '領子下緣縫在領圍線上，長度一定要和領圍一樣，不然會繃緊或是鬆垮。高領貼著脖子，差 1 cm 就能感覺到。',
    proTip: '軟尺要沿著線立起來量，才量得到彎曲的長度。如果領圍有改過（例如開大），要量改過後的。',
    shapes: seq([
      line('cm-back', backNeckS, 'structure', { accent: 'amber', strokeWidth: 1.4, duration: 1.0 }),
      line('cm-front', frontNeckS, 'structure', { accent: 'amber', strokeWidth: 1.4, duration: 1.0 }),
      text('cm-t', pt(g.backSNP.x + dxF / 2 - 4, g.backSNP.y - 3.4 * k), `後 ${fmt(lb)} ＋ 前 ${fmt(lf)} = ${fmt(N)}`, { anchor: 'middle', accent: 'amber', weight: 'semibold' }),
    ], 0.8, 1.0),
  });
  steps.push({
    id: 'step-6-collar-rect',
    title: '領子：長方形與切開線',
    formula: `領高 ${COLLAR_H} cm；上緣長 = ${fmt(N)} − ${LEAN} = ${fmt(Nt)} cm`,
    action: `先畫一個長方形：長 ${fmt(Nt)} cm（比領圍短 ${LEAN} cm）、高 ${COLLAR_H} cm。這個長度是領子上緣，比下緣短，領子才會往脖子的方向收進去，不會像喇叭一樣張開。在長方形上畫 ${SLASHES} 條從下緣往上、停在離上緣 0.3 cm 的切開線，位置平均分布。`,
    why: '脖子是上細下粗的圓錐形。如果領子上下一樣長，上緣會比脖子大，領子就會往外開、灌風。上緣短一點，領子才會貼住脖子。',
    proTip: `「上緣短多少」是設計值：短 1～3 cm 都常見。短越多，領子越貼脖子，也越不好穿脫。這裡用 ${LEAN} cm。`,
    shapes: seq([
      closed('cr-rect', rect, 'structure', { accent: 'indigo', duration: 1.4 }),
      ...Array.from({ length: SLASHES }, (_, i) => {
        const x = RX + (Nt * (i + 1)) / (SLASHES + 1);
        return path(`cr-slash${i}`, L(pt(x, rectTop + COLLAR_H), pt(x, rectTop + 0.3)), 'construction', { accent: 'amber', dashArray: DASH, duration: 0.7 });
      }),
      dim('cr-len', pt(RX, rectTop - 1.2), pt(RX + Nt, rectTop - 1.2), fmt(Nt), { accent: 'amber', offset: { dx: 0, dy: -1.1 * k } }),
      dim('cr-h', pt(RX - 1.5, rectTop), pt(RX - 1.5, rectTop + COLLAR_H), fmt(COLLAR_H), { orientation: 'vertical', accent: 'amber', offset: { dx: -1.1 * k, dy: 0 } }),
    ], 0.7, 1.0),
  });
  steps.push({
    id: 'step-7-collar-open',
    title: '切開展開：下緣拉長成弧線',
    formula: `下緣展開到 ${fmt(N)} cm；展開角 ${fmt((theta * 180) / Math.PI)}°`,
    action: `把切開線在下緣張開，上緣的端點不動，讓下緣的總長增加到 ${fmt(N)} cm（共 ${LEAN} cm，每條切開線張開約 ${fmt(LEAN / (SLASHES + 1))} cm）。展開後整片領子變成一段圓弧：上緣半徑 ${fmt(rt)} cm、下緣半徑 ${fmt(rb)} cm，展開角約 ${fmt((theta * 180) / Math.PI)}°。把上下兩條弧線畫順，兩端用直線連起來。上方用長方形示意，下方是展開後的領片。`,
    why: '切開再張開，直線就變成弧線，這就是「劈開」的原理。下緣被拉長，領子才能繞著脖子圍起來並往內收。弧度不大，所以領子看起來接近直的，但穿起來就差很多。',
    proTip: '你也可以直接用圓規畫兩段同心圓弧（圓心在領子上方），結果一樣。弧度小的時候，用切開展開比較容易控制。',
    shapes: seq([
      closed('co-out', collarOutline, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.2 }),
      text('co-t1', pt(CX + N / 2, CY - 4.2 * k), `上緣半徑 ${fmt(rt)}、下緣半徑 ${fmt(rb)}（圓心在領子正上方）`, { anchor: 'middle', accent: 'amber', weight: 'semibold' }),
      text('co-t2', pt(CX + N / 2, CY + COLLAR_H + 2.6 * k + 1.5), `領片：下緣 ${fmt(N)}／上緣 ${fmt(Nt)}／高 ${COLLAR_H}`, { anchor: 'middle', accent: 'indigo', weight: 'semibold' }),
    ], 0.8, 1.0),
  });
  const stopY = g.FNP.y - 0.7;
  steps.push({
    id: 'step-8-zip-top',
    title: '拉鍊頂端的包邊設計',
    formula: '拉鍊止點 = 領子上緣下 0.7 cm；領子前端內裡包住拉鍊頂',
    action: `拉鍊拉到最上面時，拉鍊頂端會碰到下巴。所以拉鍊的止點不要放在領子最上緣，要比上緣低約 0.7 cm。領子的前端分成面和裡兩片，面、裡在前端縫在一起，把拉鍊布帶的頂端包在裡面，這樣拉鍊的頂端就不會外露、也不會刮到下巴。`,
    why: '拉鍊的金屬或塑膠頂端又硬又冷，直接貼著下巴會很不舒服；布帶的切口也會脫線。用領子的面裡把頂端包起來，是一個簡單又耐用的做法。',
    proTip: '領子裡面常再加一小片柔軟的「下巴護片」（約 3 cm 寬的布），讓拉鍊拉到頂時更舒服。這些尺寸是常見的設計值。',
    shapes: seq([
      path('zt-line', L(pt(cfX, g.FNP.y - 8), pt(cfX, hemY + 1)), 'construction', { accent: 'indigo', dashArray: DASH_FINE, duration: 1.0 }),
      point('zt-stop', pt(cfX, stopY), '拉鍊止點', { accent: 'amber', labelOffset: { dx: 0.8, dy: -0.3 * k }, anchor: 'start' }),
      path('zt-top', L(pt(cfX - 3, g.FNP.y - 7.3), pt(cfX, g.FNP.y - 7.3)), 'structure', { accent: 'amber', duration: 0.8 }),
      text('zt-t', pt(cfX - 3.5, g.FNP.y - 7.8), '領上緣', { anchor: 'end', accent: 'amber', weight: 'semibold' }),
    ], 0.8, 1.0),
  });
  steps.push({
    id: 'step-9-sleeve',
    title: '一片袖與束口袖',
    formula: `袖山高 ${fmt(s.capH)} cm；袖長 ${fmt(s.SL)} cm；袖口收窄 ${fmt(s.width - s.cuffW)} cm`,
    action: `袖子用一片袖。先量衣身袖襱（前 ${fmt(s.frontAH)} cm、後 ${fmt(s.backAH)} cm），袖山高 = (肩點中點到新腋下線) × 5/6 = ${fmt(s.capH)} cm，袖幅 ${fmt(s.width)} cm。袖山線比袖襱長 ${fmt(s.ease)} cm（${fmt(s.easePct)}%）當吃勢。袖長 ${fmt(s.SL)} cm，袖口比袖幅窄 ${fmt(s.width - s.cuffW)} cm，加鬆緊帶或魔鬼氈束口。`,
    why: '防風外套的袖子要貼手臂，但袖口要能放進手，所以袖口收窄但不能太小。高袖山讓手臂放下時袖子比較平順。',
    proTip: '袖口寬 = 手圍（手掌最寬處）+ 3 cm 以上，手才穿得過去。如果用鬆緊帶束口，袖口可以比手圍大，穿好後會自動縮起來。',
    shapes: seq([
      closed('sl-outline', shiftPoly(s.outline, SX, SY), 'structure', { accent: 'indigo', duration: 2.4 }),
      path('sl-line', L(SS(pt(-s.bw - 2, s.capH)), SS(pt(s.fw + 2, s.capH))), 'construction', { dashArray: DASH, accent: 'indigo' }),
      dim('sl-h', SS(pt(-s.bw - 3.5, 0)), SS(pt(-s.bw - 3.5, s.capH)), fmt(s.capH), { orientation: 'vertical', accent: 'amber', offset: { dx: -1.1 * k, dy: 0 } }),
      dim('sl-len', SS(pt(s.fw + 3.5, 0)), SS(pt(s.fw + 3.5, s.SL)), `袖長 ${fmt(s.SL)}`, { orientation: 'vertical', accent: 'amber', offset: { dx: 1.1 * k, dy: 0 } }),
    ], 0.9, 1.0),
  });

  const pieceOf = (key: string): Piece => j.pieces.find((q) => q.key === key) as Piece;
  const pieces: Piece[] = [
    pieceOf('back'), pieceOf('backSide'), pieceOf('front'), pieceOf('frontSide'),
    { key: 'sleeve', name: '袖', poly: s.outline },
    { key: 'collar', name: '領片', poly: collarOutline },
    pieceOf('facing'),
  ];
  const pk = packPieces(pieces, 78, -6, 88, 4);
  steps.push({
    id: 'step-10-pieces',
    title: '完成：高領外套的所有裁片',
    formula: '後片、後脇片、前片、前脇片、袖、領片、前貼邊',
    action: `把每一片描成粗線並寫上名稱：後片、後脇片、前片、前脇片、袖、領片、前貼邊。領片面、裡各裁一次。檢查：前剪接線兩邊各 ${fmt(polyLen(j.frontSeamUp) + polyLen(j.frontSeamC))} cm、後剪接線各 ${fmt(polyLen(j.backSeamL))} cm、脇邊各 ${fmt(polyLen(j.backSide))} cm；領片下緣 ${fmt(N)} cm = 領圍；袖山吃勢 ${fmt(s.ease)} cm。`,
    why: '每一對要縫在一起的邊都要一樣長，有吃勢的地方就是刻意多出來的。領圍特別重要：領子短了會勒脖子，長了領子會鬆垮。',
    proTip: '實際製作時要加縫份（1 cm）並畫布紋線與合印。尼龍布不好拆線，先用便宜的布做一件試穿。',
    shapes: placedShapes(pk.placed, 'fin', k / 2.4),
  });

  const stepsNum: PatternStep[] = steps.map((st, i) => ({ ...st, stepNumber: i + 1 }));
  const base: PatternShape[] = [
    ...sloperUnderlay(g, { part: 'back' }),
    ...sloperUnderlay(g, { part: 'front', prefix: 'basef', dx: dxF }),
  ];
  const viewBox = fitViewBox([...base, ...stepsNum.flatMap((st) => st.shapes)], { left: 4, right: 4, top: 4, bottom: 4 });
  return {
    viewBox,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '完成胸圍', formula: '原型 + 放量', value: `${fmt(bust2)} cm（B + ${fmt(bust2 - p.B)}）` },
      { label: '領圍長（半邊）', formula: '後領圍 + 前領圍', value: `${fmt(N)} cm` },
      { label: '領高', formula: '設計值', value: `${COLLAR_H} cm` },
      { label: '領上緣', formula: `領圍 − ${LEAN}`, value: `${fmt(Nt)} cm` },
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

const lesson: LessonModule = { id: '7-15', paramKeys: ['B', 'BL', 'W', 'H', 'SL'], build };
export default lesson;
