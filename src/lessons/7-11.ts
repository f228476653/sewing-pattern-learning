import type { LessonModule, PatternDraft, PatternShape, PatternStep } from '../types/pattern';
import { computeBodiceGeometry, sloperUnderlay, translatePt, withDefaults } from './kit';
import {
  DASH,
  L,
  buildKimono,
  closed,
  dim,
  fitViewBox,
  fmt,
  line,
  packPieces,
  path,
  phaseCollar,
  phaseDesign,
  phaseFrontEdge,
  phaseLapel,
  placedShapes,
  point,
  polyLen,
  pt,
  seq,
  text,
  type KimonoCfg,
  type Pt,
} from './_unit7b';

/**
 * 7-11 連袖外套：衣身與袖子連在一起裁，寬鬆的大衣輪廓，開領（翻領）
 */
const cfg: KimonoCfg = {
  drop: 6,
  eB: 2.5,
  eF: 2.5,
  alpha: 28,
  slLen: 54,
  cuffW: 16,
  hemBelowWL: 48,
  flare: 3,
  overlap: 3,
  armpitR: 7,
  facingW: 8,
  lapel: {
    style: 'open',
    overlap: 3,
    breakBelowBust: 0,
    stand: 2.5,
    lapelW: 6.5,
    gorgeDeg: 14,
    gorgeLen: 2.5,
    topDeg: 25,
    collarEndDeg: 115,
    collarTipLen: 3.5,
    layBack: 2.5,
    backStand: 2.5,
    backFall: 3.5,
    lapelBulge: 0.4,
    facingW: 8,
  },
};
const CUFF_FACE = 6;

function make(params: Parameters<LessonModule['build']>[0], k: number): PatternDraft {
  const p = withDefaults(params);
  const g = computeBodiceGeometry(params);
  const m = buildKimono(params, cfg);
  const { b, f, WL, hemY, dxF, TW } = m;
  const bust2 = 2 * (b.UB.x + (TW - b.UF.x));
  const sleeveFull = cfg.slLen;
  const cfX = TW + dxF;
  const rows = Array.from({ length: 5 }, (_, i) => f.K.y + i * 11);
  const buttons: Pt[] = rows.map((y) => pt(cfX, y));
  const mid = (a: Pt, c: Pt): Pt => pt((a.x + c.x) / 2, (a.y + c.y) / 2);
  const u = pt(Math.cos((cfg.alpha * Math.PI) / 180), Math.sin((cfg.alpha * Math.PI) / 180));
  const uf = pt(-u.x, u.y);

  const steps: Array<Omit<PatternStep, 'stepNumber'>> = [];
  steps.push({
    id: 'step-1-design',
    title: '款式與參考尺寸',
    formula: `衣長 = 背長 + ${cfg.hemBelowWL} = ${fmt(hemY)} cm；袖角度 ${cfg.alpha}°`,
    action: `這一課畫寬鬆的連袖大衣：肩膀和袖子連成一片，沒有袖襱的接縫，前面是開領。衣長 = 背長 ${fmt(WL)} + ${cfg.hemBelowWL} = ${fmt(hemY)} cm（大約到膝蓋上方）；完成胸圍約 ${fmt(bust2)} cm，比胸圍 ${fmt(p.B)} cm 多 ${fmt(bust2 - p.B)} cm。先畫腰圍線和下襬線，前後片左右分開擺，因為袖子很長，兩片中間要留很寬。`,
    why: '大衣穿在最外面，裡面可能還有外套，所以要很寬鬆。連袖的袖子不用接縫，肩線順順地延伸到袖口，輪廓比較柔和，布料厚的時候也比較不會在袖襱處堆疊。',
    proTip: '所有數字都是常用的參考值。連袖款的版型比一般袖子「寬」很多，製圖用的紙要先準備得夠大。',
    shapes: phaseDesign({ WL, hemY, frontX: m.frontX, dxF }, k),
  });
  steps.push({
    id: 'step-2-body',
    title: '腋下位置與脇邊放量',
    formula: `腋下下降 ${cfg.drop} cm；脇邊前後各加 ${cfg.eB} cm`,
    action: `連袖沒有袖襱，但是腋下的位置還是要定。從胸圍線往下 ${cfg.drop} cm 做腋下標記，脇邊再往外 ${cfg.eB} cm。前後片各畫一條垂直的脇邊線，往下到下襬。這些量加起來，完成胸圍就是 ${fmt(bust2)} cm。`,
    why: '腋下放得越低，手臂放下時腋下的布料越不會被拉扯，也越能容納厚的衣服。因為袖子和衣身連在一起，手臂舉起時整件衣服會被帶起來，所以放量要足夠。',
    proTip: '連袖大衣的腋下常降 5～8 cm。這個版型不處理胸褶（寬鬆款的鬆份可以消化），重點放在腋下的弧形。',
    shapes: seq([
      point('ua-b', b.UB, '', { accent: 'amber' }),
      point('ua-f', translatePt(b.UF, dxF, 0), '', { accent: 'amber' }),
      path('ua-sb', L(b.UB, pt(b.UB.x, hemY)), 'construction', { dashArray: DASH, accent: 'indigo', duration: 1.2 }),
      path('ua-sf', L(translatePt(b.UF, dxF, 0), pt(b.UF.x + dxF, hemY)), 'construction', { dashArray: DASH, accent: 'indigo', duration: 1.2 }),
      dim('ua-drop', pt(b.UB.x + 2.2, g.bustLineY), pt(b.UB.x + 2.2, b.UB.y), fmt(cfg.drop), { orientation: 'vertical', accent: 'amber', offset: { dx: 1.1 * k, dy: 0 } }),
      dim('ua-ease', pt(g.sideX, b.UB.y + 2), pt(b.UB.x, b.UB.y + 2), fmt(cfg.eB), { accent: 'amber', offset: { dx: 0, dy: 1.1 * k } }),
    ], 0.7, 1.0),
  });
  steps.push({
    id: 'step-3-sleeve-line',
    title: '袖線：肩線延長、袖角度、袖長',
    formula: `袖線 = 肩點往下 ${cfg.alpha}° 延長 ${fmt(sleeveFull)} cm；袖口寬 ${cfg.cuffW} cm`,
    action: `把肩線從肩點 SP 往外延長，延長線不是水平的，而是往下斜 ${cfg.alpha}°（和水平線的夾角），長度 ${fmt(sleeveFull)} cm（袖長 ${fmt(p.SL)} cm 再多 ${fmt(sleeveFull - p.SL)} cm 給袖口翻折）。終點就是袖口上角。從這個點垂直袖線往下量 ${cfg.cuffW} cm，是袖口下角，畫出袖口線。前後片都一樣，前片方向相反。`,
    why: '袖角度決定手臂放下來時袖子貼不貼身：角度小（更接近水平），袖子在腋下的布越多、越寬鬆，但手臂放下來腋下會有很多皺褶；角度大，袖子比較貼身，但手臂舉起來會被拉住。大衣要寬鬆，所以角度用得比較小。',
    proTip: '這個角度是設計值，常見的範圍是 20～40°。畫之前可以用硬紙板剪出幾種角度比一比。袖口寬 16 cm 是前後片各一片，袖口全圍 32 cm。',
    shapes: seq([
      path('sl-b', L(m.spB, m.CuB), 'structure', { accent: 'indigo', duration: 1.2 }),
      path('sl-cuff-b', L(m.CuB, m.ClB), 'structure', { accent: 'indigo', duration: 0.8 }),
      path('sl-f', L(m.spF, m.CuF), 'structure', { accent: 'indigo', duration: 1.2 }),
      path('sl-cuff-f', L(m.CuF, m.ClF), 'structure', { accent: 'indigo', duration: 0.8 }),
      text('sl-a-b', pt(m.spB.x + 8, m.spB.y + 3.2 * k), `${cfg.alpha}°`, { anchor: 'middle', accent: 'amber', weight: 'semibold' }),
      text('sl-a-f', pt(m.spF.x - 8, m.spF.y + 3.2 * k), `${cfg.alpha}°`, { anchor: 'middle', accent: 'amber', weight: 'semibold' }),
      text('sl-len-b', mid(m.spB, m.CuB), `袖線 ${fmt(sleeveFull)}`, { anchor: 'middle', accent: 'amber', weight: 'semibold' }),
      text('sl-cw-b', pt(m.CuB.x + 2, (m.CuB.y + m.ClB.y) / 2), `袖口 ${cfg.cuffW}`, { anchor: 'start', accent: 'amber', weight: 'semibold' }),
    ], 0.7, 1.0).map((sh) => (sh.kind === 'text' && sh.id === 'sl-len-b' ? { ...sh, y: sh.y - 1.8 * k } : sh)),
  });
  steps.push({
    id: 'step-4-round',
    title: '肩線圓弧',
    formula: '肩點處的折角改成半徑約 6 cm 的圓弧',
    action: '肩線和袖線在肩點相接，形成一個轉折的角。把這個角畫成圓弧：先用一條圓順的曲線，從離肩點約 6 cm 的肩線上，繞過肩點，連到袖線上離肩點約 6 cm 的位置。前後片都這樣畫。',
    why: '布料很厚，肩線如果有尖角，穿起來會頂出一個稜角，也會在肩膀上撐出皺褶。畫成圓弧後，布料才會順著肩膀滑下去。圓弧的曲度也讓肩線比較不容易從肩膀滑落。',
    proTip: '圓弧半徑是設計值：布料越厚、衣服越寬，圓弧可以越大。圓弧的前後片曲度要一樣，縫起來才會順。',
    shapes: seq([
      line('rd-b', m.topB, 'structure', { accent: 'amber', strokeWidth: 1.3, duration: 1.4 }),
      line('rd-f', m.topF, 'structure', { accent: 'amber', strokeWidth: 1.3, duration: 1.4 }),
      text('rd-t', pt(m.spB.x, m.spB.y - 2.6 * k), '肩線圓弧', { anchor: 'middle', accent: 'amber', weight: 'semibold' }),
    ], 0.8, 1.0),
  });
  steps.push({
    id: 'step-5-under',
    title: '腋下圓角、脇邊與下襬',
    formula: `腋下圓弧半徑 ${cfg.armpitR} cm；脇邊下襬外展 ${cfg.flare} cm；袖下加脇邊長 前後同為 ${fmt(m.underLen)} cm`,
    action: `從袖口下角往腋下畫一條斜線，到腋下標記再轉成垂直的脇邊線，轉角用半徑約 ${cfg.armpitR} cm 的圓弧圓角，這就是腋下的圓弧。脇邊線往下時，下襬處往外多放 ${cfg.flare} cm（A 字形）。下襬畫成水平線。前後片從袖口下角經腋下到下襬的長度必須相同：這裡兩邊都是 ${fmt(m.underLen)} cm。`,
    why: '連袖的腋下是圓弧，不是尖角，手臂放下時布料才有地方堆疊，舉手時也能展開。袖下加脇邊的長度是前後片要縫在一起的，所以一定要一樣長，否則縫起來袖子會扭。',
    proTip: `因為前後肩點到脇邊的距離不同，要讓兩邊一樣長，前片的腋下位置會稍微調整（前片腋下標記比後片低或高約 ${fmt(Math.abs(m.HF.y - (b.UB.y)))} cm）。圓弧半徑越大，腋下越寬鬆。`,
    shapes: seq([
      line('un-b', m.underB, 'structure', { accent: 'indigo', duration: 1.6 }),
      line('un-f', m.underF, 'structure', { accent: 'indigo', duration: 1.6 }),
      path('hem-b', L(m.sideBottomB, pt(0, hemY)), 'structure', { accent: 'indigo', duration: 1.0 }),
      path('hem-f', L(m.sideBottomF, pt(g.bodyWidth + dxF + cfg.overlap, hemY)), 'structure', { accent: 'indigo', duration: 1.0 }),
      path('cb', L(pt(0, 0), pt(0, hemY)), 'structure', { accent: 'indigo', duration: 1.2 }),
      text('un-t', pt(b.UB.x + 6, hemY - 6), `袖下＋脇邊 ${fmt(m.underLen)}`, { anchor: 'start', accent: 'amber', weight: 'semibold' }),
    ], 0.7, 1.0),
  });
  steps.push({
    id: 'step-6-front',
    title: '前打合い與釦位',
    formula: `前端線 = 前中心外 ${cfg.overlap} cm；5 顆釦子，每顆相距 11 cm`,
    action: `前中心線往右 ${cfg.overlap} cm 是前端線，下襬轉角畫圓角。釦子釘在前中心線上，共 5 顆：第一顆和翻折止點同高（胸圍線上），往下每隔 11 cm 一顆。大衣的釦子比較大，所以打合い比襯衫、西裝多一點。`,
    why: '大衣的釦子又大又重，前端要有足夠的重疊量才釘得牢。釦子的距離要平均，扣起來看起來才整齊。',
    proTip: '打合い 3 cm、釦距 11 cm 都是參考值。如果換成很大的釦子（直徑 3 cm 以上），打合い要加到 3.5～4 cm。',
    shapes: [...phaseFrontEdge({ g, TW, frontX: m.frontX, dxF, f, WL, hemY, cfg: { overlap: cfg.overlap } }, k, buttons)],
  });
  steps.push({
    id: 'step-7-lapel',
    title: '開領：翻折線與翻領',
    formula: `翻領寬 ${fmt(cfg.lapel.lapelW)} cm；領座 ${fmt(cfg.lapel.stand)} cm`,
    action: `領子用 6-10 國民領（開領）的畫法：肩線延長 ${fmt(cfg.lapel.stand)} cm 得到 T，連到翻折止點 K（在胸圍線上）就是翻折線；串口線從頸側點往下 ${fmt(cfg.lapel.gorgeDeg)}°；翻領寬 ${fmt(cfg.lapel.lapelW)} cm，外緣微微鼓出。`,
    why: '大衣的領子要能立起來擋風，也能翻下來。翻折止點放得高（胸圍線上），領口比較淺，領子比較保暖。',
    proTip: '連袖大衣也可以換成立領，只要改領子就好，衣身不用動。想要立領，請看 6-3。',
    shapes: phaseLapel({ f, dxF, lapelEdge: m.lapelEdge }, k),
  });
  steps.push({
    id: 'step-8-collar',
    title: '領片',
    formula: `後領圍 ${fmt(f.bn)} cm；領座 ${fmt(cfg.lapel.backStand)} ＋ 領面 ${fmt(cfg.lapel.backFall)} cm`,
    action: `領片的畫法和西裝領一樣：量後領圍 ${fmt(f.bn)} cm，往外倒 ${fmt(cfg.lapel.layBack)} cm，後中心取領座 ${fmt(cfg.lapel.backStand)} cm 加領面 ${fmt(cfg.lapel.backFall)} cm，再畫領尖。`,
    why: '領片縫在後領圍上，長度要和衣身領圍一樣。領面比領座寬，翻下來才蓋得住縫份。',
    proTip: '縫之前，用領片領圍線去量衣身領圍線，長度要相同。厚布料的領子可以把領面再加寬 0.3 cm。',
    shapes: phaseCollar({ f, dxF, lapelEdge: m.lapelEdge }, k),
  });
  const cuffFold = (Cu: Pt, Cl: Pt, dir: Pt, id: string): PatternShape =>
    path(id, L(pt(Cu.x - dir.x * CUFF_FACE, Cu.y - dir.y * CUFF_FACE), pt(Cl.x - dir.x * CUFF_FACE, Cl.y - dir.y * CUFF_FACE)), 'construction', { accent: 'amber', dashArray: DASH, duration: 1.0 });
  steps.push({
    id: 'step-9-cuff',
    title: '袖口翻折貼邊與前貼邊',
    formula: `袖口折邊 ${CUFF_FACE} cm；前貼邊寬 ${cfg.facingW} cm`,
    action: `大衣的袖口通常往上折一段當貼邊：離袖口 ${CUFF_FACE} cm 畫一條平行線，這是翻折線，折上去的部分就是袖口貼邊。前端也畫貼邊，寬 ${cfg.facingW} cm，從肩線離頸側點 3.5 cm 開始，沿著翻領內緣往下到下襬。`,
    why: '袖口折邊讓袖口有厚度、比較挺，也可以藏住布邊。大衣用的布料厚，貼邊也要寬一點才撐得住。',
    proTip: '想要袖口可以調整長度，折邊可以多留 2～3 cm 的備用量。前貼邊要蓋過所有釦子與釦眼，寬度不夠釦眼會開到貼邊外面。',
    shapes: seq([
      cuffFold(m.CuB, m.ClB, u, 'cf-b'),
      cuffFold(m.CuF, m.ClF, uf, 'cf-f'),
      text('cf-t', pt(m.ClB.x + 2, m.ClB.y - 3), `折邊 ${CUFF_FACE}`, { anchor: 'start', accent: 'amber', weight: 'semibold' }),
      path('fc', `${L(...m.facing)} Z`, 'construction', { accent: 'indigo', dashArray: DASH, duration: 1.6 }),
    ], 0.8, 1.0),
  });
  const smallPieces = m.pieces.filter((q) => q.key === 'facing' || q.key === 'collar');
  const maxX = Math.max(...m.front.map((q) => q.x));
  const pk = packPieces(smallPieces, maxX + 8, -10, 26, 6);
  steps.push({
    id: 'step-10-pieces',
    title: '完成：連袖外套的裁片',
    formula: '後片（連袖）、前片（連袖）、貼邊、領片',
    action: `把每一片描成粗線並寫上名稱：後片（連袖，後中心對折裁）、前片（連袖，左右各一）、前貼邊、領片。檢查：前後片肩線到袖口的上緣長度後片 ${fmt(m.topLenB)} cm、前片 ${fmt(m.topLenF)} cm（相差 ${fmt(Math.abs(m.topLenB - m.topLenF))} cm，由肩線的微小差距造成，縫的時候順著縫份修順）；袖下加脇邊長兩片相同，各 ${fmt(m.underLen)} cm。`,
    why: '連袖的版型就是兩大片布，所以最重要的就是肩線、袖下兩段縫線一樣長。這兩段決定了袖子穿起來有沒有歪。',
    proTip: '正式做之前，先用胚布做一件，把手臂舉起來、放下來都試一下，看腋下的皺褶，再回頭修腋下圓弧的大小。',
    shapes: [
      ...seq([
        closed('fin-back', m.back, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.4 }),
        closed('fin-front', m.front, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.4 }),
        text('fin-t-b', pt(b.UB.x - 8, WL + 10), '後片（連袖）', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold' }),
        text('fin-t-f', pt(b.UF.x + dxF + 12, WL + 10), '前片（連袖）', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold' }),
      ], 0.9, 1.0),
      ...placedShapes(pk.placed, 'fin2', k / 2.4),
    ],
  });

  const stepsNum: PatternStep[] = steps.map((st, i) => ({ ...st, stepNumber: i + 1 }));
  const base: PatternShape[] = [
    ...sloperUnderlay(g, { part: 'back' }),
    ...sloperUnderlay(g, { part: 'front', prefix: 'basef', dx: dxF }),
  ];
  const viewBox = fitViewBox([...base, ...stepsNum.flatMap((st) => st.shapes)], { left: 4, right: 4, top: 4, bottom: 4 });
  void polyLen;
  return {
    viewBox,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '完成胸圍', formula: '原型 + 腋下放量', value: `${fmt(bust2)} cm（B + ${fmt(bust2 - p.B)}）` },
      { label: '袖角度', formula: '設計值', value: `${cfg.alpha}°` },
      { label: '袖線長', formula: '袖長 + 折邊', value: `${fmt(sleeveFull)} cm` },
      { label: '袖口寬', formula: '前後片各一片', value: `${cfg.cuffW} cm` },
      { label: '衣長', formula: `背長 + ${cfg.hemBelowWL}`, value: `${fmt(hemY)} cm` },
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

const lesson: LessonModule = { id: '7-11', paramKeys: ['B', 'BL', 'W', 'SL'], build };
export default lesson;
