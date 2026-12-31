import type { LessonModule, PatternDraft, PatternShape, PatternStep } from '../types/pattern';
import { computeBodiceGeometry, sloperUnderlay, translatePt, withDefaults } from './kit';
import {
  DASH,
  DASH_FINE,
  L,
  FILL_AMBER,
  buildJacket,
  closed,
  dim,
  dist,
  fitViewBox,
  fmt,
  hoodGeometry,
  jacketSleeve,
  line,
  packPieces,
  path,
  phaseDarts,
  phaseDesign,
  phaseHem,
  phaseShoulder,
  phaseUnderarm,
  placedShapes,
  point,
  polyLen,
  pt,
  seq,
  shiftPoly,
  sleeveFrame,
  text,
  type JacketCfg,
  type Piece,
  type Pt,
} from './_unit7b';

/**
 * 7-14 連帽外套：寬鬆直筒、前拉鍊、斜插袋、羅紋下襬與袖口、兩片式帽子
 */
const cfg: JacketCfg = {
  drop: 5,
  eB: 2.5,
  eF: 2.5,
  ext: 1.5,
  hemBelowWL: 14,
  shaped: false,
  panels: false,
  overlap: 0,
  cornerR: 1.5,
  facingW: 4,
};
const BAND = 6; // 下襬羅紋帶完成寬度
const CAP_RATIO = 0.82; // 休閒款袖山比較低

function make(params: Parameters<LessonModule['build']>[0], k: number): PatternDraft {
  const p = withDefaults(params);
  const g = computeBodiceGeometry(params);
  const j = buildJacket(params, cfg);
  const { b, WL, hemY, dxF, TW } = j;
  const s = jacketSleeve(j, { SL: p.SL - BAND + 1, cuffCut: 0, notchFront: 0, notchBack: 0, capRatio: CAP_RATIO });
  const { SX, SY } = sleeveFrame(j, s);
  const SS = (q: Pt): Pt => translatePt(q, SX, SY);
  const hood = hoodGeometry(g);
  const bust2 = 2 * j.BC;
  const fullLen = hemY + BAND;
  const hemCirc = 2 * j.BC;
  const hemBandLen = hemCirc * 0.85;
  const cuffCirc = s.width;
  const cuffBandLen = cuffCirc * 0.7;
  const cfX = TW + dxF;
  // 斜插袋
  const pA = pt(cfX - 12, WL - 1);
  const pB = pt(b.UF.x + dxF - 0.2, WL + 7);
  const pocketLen = dist(pA, pB);

  const steps: Array<Omit<PatternStep, 'stepNumber'>> = [];
  steps.push({
    id: 'step-1-design',
    title: '款式與參考尺寸',
    formula: `衣長 = 背長 + ${cfg.hemBelowWL} + 羅紋帶 ${BAND} = ${fmt(fullLen)} cm`,
    action: `這一課畫休閒的連帽外套：寬鬆的直筒身形，前面裝拉鍊，兩側有斜插袋，下襬和袖口都接羅紋帶，上面接帽子。衣身畫到背長 ${fmt(WL)} 再往下 ${cfg.hemBelowWL} cm（${fmt(hemY)} cm），再接 ${BAND} cm 的羅紋帶，全長約 ${fmt(fullLen)} cm，剛好蓋住臀部。完成胸圍約 ${fmt(bust2)} cm，比胸圍 ${fmt(p.B)} cm 多 ${fmt(bust2 - p.B)} cm，是寬鬆的穿法。先在底圖上畫出腰圍線和衣身下襬線。`,
    why: '連帽外套是穿在外面、裡面還會再穿衣服，所以要很寬鬆，手臂才能自由活動。下襬用羅紋帶收起來，衣服才不會往上飄，也有保暖的效果。',
    proTip: '寬鬆休閒款的放量沒有標準答案：想要很寬就再多加。這些數字都是常用的參考值。羅紋帶是針織布，會比外面的布縮 15～30%，所以長度要另外算（見最後一步）。',
    shapes: phaseDesign(j, k),
  });
  steps.push({
    id: 'step-2-body',
    title: '袖襱下降與脇邊放量',
    formula: `袖襱下降 ${cfg.drop} cm；脇邊各加 ${cfg.eB} cm；肩點外加 ${cfg.ext} cm`,
    action: `休閒外套比較寬鬆，所以袖襱要降得多：從胸圍線往下 ${cfg.drop} cm 做新腋下點，脇邊前後各往外 ${cfg.eB} cm。前後片多出 ${fmt(2 * (cfg.eB + cfg.eF), 0)} cm，加上原型的 12 cm，完成胸圍就是 ${fmt(bust2)} cm。再把袖襱下半段畫順。`,
    why: '袖襱降得越低，肩線就越往外垂，手臂放下來時比較自然。寬鬆的衣服就靠這個「落肩」的剪裁，不需要貼身的肩線。',
    proTip: '這類寬鬆款的袖襱常降 4～6 cm，這裡用 5 cm 是參考值。降太多手臂抬高時衣服會被一起拉起來，要在好活動和好看之間取捨。',
    shapes: phaseUnderarm(j, k),
  });
  steps.push({
    id: 'step-3-shoulder',
    title: '肩線與褶子',
    formula: `肩點外加 ${cfg.ext} cm；後肩褶關 2/3；胸褶關 2/3`,
    action: `肩點沿著肩線往外 ${cfg.ext} cm，肩膀看起來會比較寬鬆。褶子不另外收：後肩褶關起 2/3，剩下的當作後肩吃勢（後肩比前肩長 ${fmt(b.shoulderEase)} cm）；胸褶也只關起 2/3，剩下 1/3 留在袖襱上變成鬆份。`,
    why: '寬鬆的衣服不需要收出立體感，把褶子大部分關掉，衣身就是比較平的直筒。留一點在袖襱當鬆份，胸前才不會繃緊。',
    proTip: '這個做法和單元四的直筒基本型一樣。衣服越寬鬆，褶子可以關得越多、處理得越簡單。',
    shapes: [...phaseShoulder(j, k), ...phaseDarts(j, k).map((sh) => ({ ...sh, delay: (sh.delay ?? 0) + 3.5 }))],
  });
  steps.push({
    id: 'step-4-hem',
    title: '下襬線與羅紋帶',
    formula: `身片到腰圍線下 ${cfg.hemBelowWL} cm；羅紋帶 ${BAND} cm`,
    action: `把前後片的脇邊往下垂直畫到下襬線，下襬線在腰圍線下 ${cfg.hemBelowWL} cm（${fmt(hemY)} cm 處），畫成水平。直筒不收腰也不放下襬，所以下襬寬度 = 胸圍處的寬度，半身 ${fmt(j.BC)} cm。下面再接 ${BAND} cm 的羅紋帶。`,
    why: '羅紋帶比衣身窄，會把衣身的下襬收起來、形成蓬鬆的輪廓，這是連帽外套的特色。所以衣身下襬畫成直的，不需要像西裝那樣收腰。',
    proTip: '羅紋帶接縫處的衣身布會被收皺，這是正常的。如果你想要更蓬鬆，就在衣身下襬加寬 2～3 cm。',
    shapes: phaseHem(j),
  });
  const zip: PatternShape[] = seq([
    path('zp-cf', L(pt(cfX, g.FNP.y - 3), pt(cfX, hemY + 1)), 'structure', { accent: 'amber', strokeWidth: 1.2, duration: 1.2 }),
    text('zp-cf-t', pt(cfX + 0.6, hemY + 3.4 * k), '前中心 = 拉鍊位置', { anchor: 'end', accent: 'amber', weight: 'semibold' }),
    path('zp-tape1', L(pt(cfX - 0.9, g.FNP.y - 2), pt(cfX - 0.9, hemY)), 'construction', { dashArray: DASH_FINE, accent: 'indigo' }),
    path('zp-facing', `${L(...j.facing)} Z`, 'construction', { accent: 'indigo', dashArray: DASH, duration: 1.4 }),
    dim('zp-w', pt(cfX - cfg.facingW!, WL + 6), pt(cfX, WL + 6), fmt(cfg.facingW as number), { accent: 'amber', offset: { dx: 0, dy: -1.1 * k } }),
  ], 0.7, 1.0);
  steps.push({
    id: 'step-5-zipper',
    title: '前拉鍊與貼邊',
    formula: `前端線 = 前中心線（打合い 0）；貼邊寬 ${cfg.facingW} cm`,
    action: `拉鍊款不需要重疊，前端線就是前中心線，拉鍊直接縫在前中心。在前片內側畫貼邊：寬 ${cfg.facingW} cm，從肩線離頸側點 3.5 cm 開始，沿著前領圍、前中心一路畫到下襬。貼邊會蓋住拉鍊布邊，也讓拉鍊那一邊更挺。`,
    why: '拉鍊本身很硬，只縫在單層布上會讓衣服前面皺皺的。貼邊多一層布，拉鍊就比較平整，也不會刮到皮膚。',
    proTip: '拉鍊的布帶寬約 1～1.2 cm，所以拉鍊齒到前端線要留 0.6～1 cm。貼邊寬度也是參考值，用 4 cm 比較好車。防風貼邊（裡面再多一條布擋住拉鍊縫）寬約 4 cm，這一課在最後的裁片列出。',
    shapes: zip,
  });
  steps.push({
    id: 'step-6-pocket',
    title: '斜插袋',
    formula: `袋口：離前中心 12 cm、腰圍線上 1 cm → 脇邊腰圍線下 7 cm（長 ${fmt(pocketLen)} cm）`,
    action: `在前片畫斜插袋：袋口前端在離前中心 12 cm、腰圍線上 1 cm 的位置，往下斜到脇邊，落在腰圍線下 7 cm。袋口長約 ${fmt(pocketLen)} cm，剛好放得進一隻手（手掌寬約 10～12 cm，加一點鬆份）。`,
    why: '袋口斜斜地開在側面，手伸進去的方向和手臂自然垂放的方向一樣，所以比橫的袋口好用。袋口離前中心太近，口袋會被拉鍊擋住。',
    proTip: '袋口長度、斜度都是設計值。袋口邊緣最好貼一條牙條或拉鍊，不然手一直伸進去會把口袋口拉大。',
    shapes: seq([
      path('pk-mouth', L(pA, pB), 'structure', { accent: 'amber', duration: 1.2 }),
      point('pk-a', pA, '', { accent: 'amber' }),
      point('pk-b', pB, '', { accent: 'amber' }),
      text('pk-t', pt((pA.x + pB.x) / 2 - 1, pB.y + 3.2 * k), `袋口 ${fmt(pocketLen)}`, { anchor: 'middle', accent: 'amber', weight: 'semibold' }),
    ], 0.7, 1.0),
  });
  steps.push({
    id: 'step-7-sleeve',
    title: '一片袖與羅紋袖口',
    formula: `袖山高 = (肩點中點到新腋下線) × ${fmt(CAP_RATIO, 2)} = ${fmt(s.capH)} cm`,
    action: `袖子用一片袖：先量衣身袖襱（前 ${fmt(s.frontAH)} cm、後 ${fmt(s.backAH)} cm）。休閒款的袖山不用那麼高，取 (肩點中點到新腋下線) × ${fmt(CAP_RATIO, 2)} = ${fmt(s.capH)} cm，袖幅就是 ${fmt(s.width)} cm。袖山曲線比袖襱長 ${fmt(s.ease)} cm（${fmt(s.easePct)}%），當作吃勢。袖長 ${fmt(s.SL)} cm（${fmt(p.SL)} 扣掉羅紋帶 ${BAND} 再多 1 cm 蓬量），袖口不收窄，直接收進羅紋袖口。`,
    why: '袖山越低，手臂越好抬高，衣服也越寬鬆舒服，是運動衣和外套常用的比例。吃勢少一點，是因為休閒布料（針織、機能布）本來就有伸縮，不需要縮縫很多。',
    proTip: '袖口羅紋帶的長度比袖口短（約 70%），縫的時候要拉伸羅紋帶去對袖口，袖口才會束起來。',
    shapes: seq([
      closed('sl-outline', shiftPoly(s.outline, SX, SY), 'structure', { accent: 'indigo', duration: 2.4 }),
      path('sl-line', L(SS(pt(-s.bw - 2, s.capH)), SS(pt(s.fw + 2, s.capH))), 'construction', { dashArray: DASH, accent: 'indigo' }),
      dim('sl-h', SS(pt(-s.bw - 3.5, 0)), SS(pt(-s.bw - 3.5, s.capH)), fmt(s.capH), { orientation: 'vertical', accent: 'amber', offset: { dx: -1.1 * k, dy: 0 } }),
      dim('sl-len', SS(pt(s.fw + 3.5, 0)), SS(pt(s.fw + 3.5, s.SL)), `袖長 ${fmt(s.SL)}`, { orientation: 'vertical', accent: 'amber', offset: { dx: 1.1 * k, dy: 0 } }),
    ], 0.9, 1.0),
  });

  const hs = (poly: Pt[]) => shiftPoly(poly, dxF, 0);
  steps.push({
    id: 'step-8-hood-size',
    title: '帽子：頭部尺寸與帽底長度',
    formula: `帽底 = 前領圍 ${fmt(hood.lf)} + 後領圍 ${fmt(hood.lb)} = ${fmt(hood.neckLen)} cm；帽寬 ${fmt(hood.W)}；帽高 ${fmt(hood.H)}`,
    action: `帽子的畫法在 6-15 詳細教過，這裡直接用結果。頭圍用 ${hood.headCirc} cm、往返長 ${hood.headRound} cm（常見成人參考值）。帽底要縫在領圍上，所以長度等於前領圍加後領圍，共 ${fmt(hood.neckLen)} cm。帽寬 = ${hood.headCirc} ÷ 2 + 2 = ${fmt(hood.W)} cm，帽高 = ${hood.headRound} ÷ 2 + 2 = ${fmt(hood.H)} cm，在前領圍上方畫出方框。`,
    why: '帽子要罩住整顆頭，大小由頭決定，不是由胸圍決定。帽底的長度必須等於領圍長，兩邊才縫得起來。',
    proTip: '休閒款連帽外套的帽子常常做得比較大，可以把帽寬、帽高再各加 1～2 cm，讓帽子戴起來比較蓬鬆。',
    shapes: seq([
      path('hd-box', `M ${(hood.xBack + dxF).toFixed(2)} ${hood.yTop.toFixed(2)} L ${(TW + dxF).toFixed(2)} ${hood.yTop.toFixed(2)} L ${(TW + dxF).toFixed(2)} ${g.frontSNP.y.toFixed(2)} L ${(hood.xBack + dxF).toFixed(2)} ${g.frontSNP.y.toFixed(2)} Z`, 'construction', { dashArray: DASH, accent: 'indigo' }),
      dim('hd-w', pt(hood.xBack + dxF, hood.yTop), pt(TW + dxF, hood.yTop), fmt(hood.W), { accent: 'amber', offset: { dx: 0, dy: -1.1 * k } }),
      dim('hd-h', pt(TW + dxF + 2.5, hood.yTop), pt(TW + dxF + 2.5, g.frontSNP.y), fmt(hood.H), { orientation: 'vertical', accent: 'amber', offset: { dx: 1.1 * k, dy: 0 } }),
      line('hd-bottom', hs(hood.bottom), 'structure', { accent: 'amber', duration: 1.4 }),
      text('hd-bt', pt(hood.A2.x + dxF + 3, g.FNP.y + 3.4 * k), `帽底 ${fmt(hood.neckLen)}`, { anchor: 'middle', accent: 'amber', weight: 'semibold' }),
    ], 0.7, 1.0),
  });
  steps.push({
    id: 'step-9-hood-shape',
    title: '帽子：前緣線與帽頂弧線',
    formula: '前緣線：FNP → 額頭 → 帽頂前角；帽頂弧線：前角 → 頂點 → 後腦 → 帽底後端',
    action: `從前領圍的起點 FNP 沿前中心線往上畫，到一半高度後慢慢往後彎，畫到帽頂前面的轉角，這是臉部開口的邊緣。再從轉角畫一條圓順的弧線，經過帽頂最高點、後腦最凸處，回到帽底的後端。這條弧線在兩片帽子之間就是中心縫線。`,
    why: '前緣線貼著額頭和臉頰，太直會頂到額頭，太彎會遮住視線。帽頂弧線要圓順，帽子戴起來才包得住頭，不會有尖角。',
    proTip: '帽子是左右各一片，沿著這條中心縫線縫起來。休閒款的帽子常會做成雙層（面布加裡布），裁布時就要多剪兩片。',
    shapes: seq([
      line('hd-front', hs(hood.frontEdge), 'structure', { accent: 'indigo', duration: 1.6 }),
      line('hd-crown', hs(hood.crown), 'structure', { accent: 'indigo', duration: 2.0 }),
      text('hd-cs', pt(hood.xBack + dxF + 5, hood.yTop + 0.35 * hood.H), '中心縫線', { anchor: 'middle', accent: 'indigo', weight: 'semibold' }),
    ], 0.7, 1.0),
  });
  const eyelets = [pt(hood.Ft.x + dxF - 0.2, hood.Ft.y + 9), pt(hood.Ft.x + dxF - 0.2, hood.Ft.y + 14)];
  steps.push({
    id: 'step-10-details',
    title: '抽繩通道與防風貼邊',
    formula: '前緣折邊 3 cm 穿抽繩；防風貼邊寬 4 cm',
    action: `帽子前緣向內折 3 cm 車好，就是穿抽繩的通道。在前緣靠下的位置做兩個抽繩孔（雞眼釦孔），位置離前緣約 0.7 cm。拉鍊的內側再加一條防風貼邊，寬 4 cm、長度到拉鍊頂端，擋住從拉鍊縫隙灌進來的風。`,
    why: '抽繩讓帽緣可以收緊，擋風、保暖。防風貼邊多一層布，風就不容易從拉鍊吹進來，也避免拉鍊直接貼著衣服裡面。',
    proTip: '抽繩孔要先加襯再打，因為這個位置會一直被拉扯。孔的位置、折邊寬度都是常用的設計值，請依你要穿的繩子粗細調整。',
    shapes: seq([
      path('dt-chan', L(...hs(hood.frontEdge).map((q) => translatePt(q, -3, 0))), 'construction', { dashArray: DASH, accent: 'amber', duration: 1.6 }),
      ...eyelets.map((q, i) => point(`dt-eye${i}`, q, i === 0 ? '抽繩孔' : '', { accent: 'amber', labelOffset: { dx: -0.8, dy: 0.3 * k }, anchor: 'end' })),
      path('dt-flap', L(pt(cfX - 4, g.FNP.y + 1), pt(cfX - 4, hemY)), 'construction', { dashArray: DASH_FINE, accent: 'indigo', duration: 1.2 }),
      text('dt-flap-t', pt(cfX - 4.6, WL + 12), '防風貼邊 4', { anchor: 'end', accent: 'indigo', weight: 'semibold' }),
    ], 0.7, 1.0),
  });

  const pieceOf = (key: string): Piece => j.pieces.find((q) => q.key === key) as Piece;
  const rect = (w: number, h: number): Pt[] => [pt(0, 0), pt(w, 0), pt(w, h), pt(0, h)];
  const pieces: Piece[] = [
    pieceOf('back'),
    pieceOf('front'),
    { key: 'sleeve', name: '袖', poly: s.outline },
    { key: 'hood', name: '帽身', poly: hood.outline },
    pieceOf('facing'),
    { key: 'hemband', name: '下襬羅紋帶', poly: rect(hemBandLen, BAND * 2) },
    { key: 'cuffband', name: '袖口羅紋帶', poly: rect(cuffBandLen, BAND * 2) },
  ];
  const pk = packPieces(pieces, 80, -40, 90, 4);
  steps.push({
    id: 'step-11-pieces',
    title: '完成：連帽外套的所有裁片',
    formula: '後片、前片、袖、帽身、前貼邊、下襬羅紋帶、袖口羅紋帶',
    action: `把每一片描成粗線並寫上名稱。後片裁一片（對折）、前片左右各一、袖兩片、帽身四片（面布、裡布各兩片）、前貼邊兩片、羅紋帶各一圈。下襬羅紋帶長 = 下襬圍 ${fmt(hemCirc)} × 0.85 ≈ ${fmt(hemBandLen)} cm，寬 ${BAND * 2} cm（對折後 ${BAND} cm）；袖口羅紋帶長 ≈ 袖口圍 ${fmt(cuffCirc)} × 0.7 ≈ ${fmt(cuffBandLen)} cm。`,
    why: '羅紋帶是針織布，會拉長也會縮回去，所以裁的長度要比它要接的邊短，縫的時候拉開去對，縫好之後才會自然收縮、把衣服束起來。',
    proTip: `羅紋帶的長度比例（下襬 85%、袖口 70%）是常見參考值，要看你選的羅紋布的彈性：越有彈性可以裁得越短。這一款沒有剪接線，縫合前只要確認：肩線、脇邊長度相等，袖山比袖襱長的吃勢是 ${fmt(s.ease)} cm，帽底長度等於領圍 ${fmt(hood.neckLen)} cm。`,
    shapes: placedShapes(pk.placed, 'fin', k / 2.4),
  });

  const stepsNum: PatternStep[] = steps.map((st, i) => ({ ...st, stepNumber: i + 1 }));
  const base: PatternShape[] = [
    ...sloperUnderlay(g, { part: 'back' }),
    ...sloperUnderlay(g, { part: 'front', prefix: 'basef', dx: dxF }),
  ];
  const viewBox = fitViewBox([...base, ...stepsNum.flatMap((st) => st.shapes)], { left: 4, right: 4, top: 4, bottom: 4 });
  void closed; void FILL_AMBER; void polyLen;
  return {
    viewBox,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '完成胸圍', formula: '原型 + 袖襱下降與脇邊放量', value: `${fmt(bust2)} cm（B + ${fmt(bust2 - p.B)}）` },
      { label: '衣長（含羅紋帶）', formula: `背長 + ${cfg.hemBelowWL} + ${BAND}`, value: `${fmt(fullLen)} cm` },
      { label: '袖山高', formula: `(肩點中點到新腋下線) × ${fmt(CAP_RATIO, 2)}`, value: `${fmt(s.capH)} cm` },
      { label: '帽底長', formula: '前領圍 + 後領圍', value: `${fmt(hood.neckLen)} cm` },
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

const lesson: LessonModule = { id: '7-14', paramKeys: ['B', 'BL', 'W', 'SL'], build };
export default lesson;
