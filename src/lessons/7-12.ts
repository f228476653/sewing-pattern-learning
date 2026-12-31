import type { LessonModule, PatternDraft, PatternShape, PatternStep } from '../types/pattern';
import { computeBodiceGeometry, sloperUnderlay, translatePt, withDefaults } from './kit';
import {
  DASH,
  FILL_AMBER,
  FILL_INDIGO,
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
  phaseLapel,
  placedShapes,
  point,
  polyLen,
  pt,
  seq,
  text,
  type KimonoCfg,
  type Piece,
  type Pt,
} from './_unit7b';

/**
 * 7-12 連袖剪接短外套：連袖＋袖底弧形剪接片，短版下襬用羅紋帶收束
 */
const cfg: KimonoCfg = {
  drop: 4,
  eB: 1.5,
  eF: 1.5,
  alpha: 40,
  slLen: 53,
  cuffW: 13,
  hemBelowWL: 10,
  flare: -3,
  overlap: 2,
  armpitR: 6,
  facingW: 7,
  panel: { fromCuff: 20, hemWidth: 9 },
  lapel: {
    style: 'open',
    overlap: 2,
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
    facingW: 7,
  },
};
const BAND = 6;

function make(params: Parameters<LessonModule['build']>[0], k: number): PatternDraft {
  const p = withDefaults(params);
  const g = computeBodiceGeometry(params);
  const m = buildKimono(params, cfg);
  const { b, f, WL, hemY, dxF, TW } = m;
  const panel = cfg.panel as { fromCuff: number; hemWidth: number };
  const bust2 = 2 * (b.UB.x + (TW - b.UF.x));
  const backHemHalf = m.sideBottomB.x;
  const frontHemHalf = m.frontX - (m.sideBottomF.x - dxF);
  const hemCirc = 2 * (backHemHalf + frontHemHalf);
  const hemRatio = hemCirc / bust2;
  const bandLen = hemCirc * 0.9;
  const arcLenB = polyLen(m.arcB);
  const arcLenF = polyLen(m.arcF);

  const steps: Array<Omit<PatternStep, 'stepNumber'>> = [];
  steps.push({
    id: 'step-1-design',
    title: '款式與參考尺寸',
    formula: `衣長 = 背長 + ${cfg.hemBelowWL} = ${fmt(hemY)} cm；袖角度 ${cfg.alpha}°；袖底剪接片`,
    action: `這一課畫連袖的短外套。連袖的缺點是腋下容易有斜皺，所以我們在袖底加一片弧形的剪接片，用布料的方向和縫線把腋下的鬆份收乾淨。衣長 = 背長 ${fmt(WL)} + ${cfg.hemBelowWL} = ${fmt(hemY)} cm，短到腰圍線下一點；完成胸圍約 ${fmt(bust2)} cm，比胸圍多 ${fmt(bust2 - p.B)} cm；袖角度用 ${cfg.alpha}°（比 7-11 大衣的 28° 更往下，袖子更貼身）。`,
    why: '連袖的袖子角度越往下，手臂放下時越貼身好看，但是腋下會有被拉住的感覺，而且會有斜斜的皺褶。袖底剪接片是在腋下多給一片布，讓手舉起來時有足夠的布料，放下來時皺褶不會堆在外面。',
    proTip: '短版外套的衣長、袖角度、剪接片大小，全都是設計值。角度越大越需要剪接片，如果角度小於 30° 通常就不用。',
    shapes: phaseDesign({ WL, hemY, frontX: m.frontX, dxF }, k),
  });
  steps.push({
    id: 'step-2-body',
    title: '腋下位置與脇邊放量',
    formula: `腋下下降 ${cfg.drop} cm；脇邊前後各加 ${cfg.eB} cm`,
    action: `從胸圍線往下 ${cfg.drop} cm 做腋下標記，脇邊前後各往外 ${cfg.eB} cm。這個外套比大衣合身，所以放量比 7-11 少。畫出垂直的脇邊線到下襬。`,
    why: '放量少，衣服才會貼身，短版外套才好看。有袖底剪接片的幫忙，腋下就算降得不多，手臂也能抬起來。',
    proTip: '腋下降 3～5 cm、脇邊各加 1～2 cm 是這一類短外套常用的範圍。',
    shapes: seq([
      point('ua-b', b.UB, '', { accent: 'amber' }),
      point('ua-f', translatePt(b.UF, dxF, 0), '', { accent: 'amber' }),
      path('ua-sb', L(b.UB, pt(b.UB.x, hemY)), 'construction', { dashArray: DASH, accent: 'indigo', duration: 1.2 }),
      path('ua-sf', L(translatePt(b.UF, dxF, 0), pt(b.UF.x + dxF, hemY)), 'construction', { dashArray: DASH, accent: 'indigo', duration: 1.2 }),
      dim('ua-drop', pt(b.UB.x + 2.2, g.bustLineY), pt(b.UB.x + 2.2, b.UB.y), fmt(cfg.drop), { orientation: 'vertical', accent: 'amber', offset: { dx: 1.1 * k, dy: 0 } }),
    ], 0.7, 1.0),
  });
  steps.push({
    id: 'step-3-sleeve',
    title: '袖線與肩線圓弧',
    formula: `袖線 = 肩點往下 ${cfg.alpha}° 延長 ${cfg.slLen} cm；袖口寬 ${cfg.cuffW} cm`,
    action: `從肩點往下斜 ${cfg.alpha}° 延長 ${cfg.slLen} cm 得到袖口上角，再垂直往下量 ${cfg.cuffW} cm 是袖口下角。肩點處的轉角畫成半徑約 6 cm 的圓弧。前後片各畫一次，前片方向相反。`,
    why: '袖口寬 13 cm，袖口全圍 26 cm，比大衣窄很多，貼手腕的袖子才俐落。角度大、袖口窄，就是比較合身的連袖。',
    proTip: '袖口寬要比手掌最寬處的圍度大一點（約手圍 + 2 cm，再除以 2 就是這裡的寬度）。這裡的數字是參考值。',
    shapes: seq([
      line('sl-b', m.topB, 'structure', { accent: 'indigo', duration: 1.4 }),
      path('sl-cuff-b', L(m.CuB, m.ClB), 'structure', { accent: 'indigo', duration: 0.8 }),
      line('sl-f', m.topF, 'structure', { accent: 'indigo', duration: 1.4 }),
      path('sl-cuff-f', L(m.CuF, m.ClF), 'structure', { accent: 'indigo', duration: 0.8 }),
      text('sl-a-b', pt(m.spB.x + 7, m.spB.y + 3.4 * k), `${cfg.alpha}°`, { anchor: 'middle', accent: 'amber', weight: 'semibold' }),
      text('sl-a-f', pt(m.spF.x - 7, m.spF.y + 3.4 * k), `${cfg.alpha}°`, { anchor: 'middle', accent: 'amber', weight: 'semibold' }),
    ], 0.7, 1.0),
  });
  steps.push({
    id: 'step-4-under',
    title: '袖下線、腋下圓弧與收束的下襬',
    formula: `脇邊內收 ${-cfg.flare} cm（單邊）；袖下加脇邊長 前後各 ${fmt(m.underLen)} cm`,
    action: `從袖口下角往腋下標記畫斜線，轉成垂直脇邊線，轉角畫成半徑約 ${cfg.armpitR} cm 的圓弧。短外套的下襬要收束，所以脇邊往下時，下襬處往內收 ${-cfg.flare} cm。下襬畫水平。前後片從袖口下角到下襬的長度要一樣：兩片都是 ${fmt(m.underLen)} cm。`,
    why: '下襬往內收，再接上羅紋帶（或下襬帶）束起來，衣服會呈現蛋型的輪廓，這是短版外套的特徵。袖下加脇邊的長度前後片要一樣，縫起來袖子才不會扭。',
    proTip: '前片的腋下標記要稍微調整才能和後片一樣長，大約差 1～2 cm。如果用的是不同布料，請先量過再修。',
    shapes: seq([
      line('un-b', m.underB, 'structure', { accent: 'indigo', duration: 1.6 }),
      line('un-f', m.underF, 'structure', { accent: 'indigo', duration: 1.6 }),
      path('hem-b', L(m.sideBottomB, pt(0, hemY)), 'structure', { accent: 'indigo', duration: 1.0 }),
      path('hem-f', L(m.sideBottomF, pt(g.bodyWidth + dxF + cfg.overlap, hemY)), 'structure', { accent: 'indigo', duration: 1.0 }),
      path('cb', L(pt(0, 0), pt(0, hemY)), 'structure', { accent: 'indigo', duration: 1.2 }),
    ], 0.7, 1.0),
  });
  steps.push({
    id: 'step-5-panel-seam',
    title: '袖底剪接線（弧形）',
    formula: `起點：袖下線上離袖口 ${panel.fromCuff} cm；終點：下襬離脇邊 ${panel.hemWidth} cm`,
    action: `在袖下線上，從袖口下角往腋下量 ${panel.fromCuff} cm 做記號，這是剪接線的起點。從這裡畫一條圓順的弧線，一開始沿著袖下線的方向，再慢慢轉成垂直，落在下襬離脇邊 ${panel.hemWidth} cm 的地方。後片弧線長 ${fmt(arcLenB)} cm，前片弧線長 ${fmt(arcLenF)} cm。`,
    why: '這條弧線把腋下那一大塊布切下來變成獨立的一片。弧線的起點離袖口越近，剪接片越大，袖子上半截的連袖就越貼身。弧形的線條也比直線更順著手臂活動的方向。',
    proTip: '起點離袖口的距離和下襬的寬度都是設計值。剪接片太窄，腋下還是會有皺；太寬，衣服前後看起來會很多塊拼接。',
    shapes: seq([
      point('ps-b', m.PsB, '', { accent: 'amber' }),
      point('ps-f', m.PsF, '', { accent: 'amber' }),
      line('arc-b', m.arcB, 'structure', { accent: 'amber', strokeWidth: 1.3, duration: 1.6 }),
      line('arc-f', m.arcF, 'structure', { accent: 'amber', strokeWidth: 1.3, duration: 1.6 }),
      dim('ps-d', m.ClB, m.PsB, String(panel.fromCuff), { accent: 'amber', offset: { dx: 0.8 * k, dy: 0.8 * k } }),
    ], 0.7, 1.0),
  });
  steps.push({
    id: 'step-6-panel-pieces',
    title: '剪下袖底片',
    formula: `大片的弧線 = 袖底片的弧線：後 ${fmt(arcLenB)} cm、前 ${fmt(arcLenF)} cm`,
    action: `沿著剪接線把紙型剪開，腋下這一塊就是袖底片：前、後各一塊。要縫在一起的邊有兩種：一種是袖下線，後片和前片的袖口到起點那一段要縫在一起，長度都是 ${panel.fromCuff} cm；另一種是弧線，大片的弧線和袖底片的弧線要縫在一起，長度完全相同。`,
    why: '袖底片的邊就是從大片剪下來的邊，所以長度一定一樣。分開之後，大片的袖子上半部不會再被腋下拉住，袖子就可以做得更貼身。',
    proTip: `袖底片的袖下邊，前後各 ${fmt(m.underLen - panel.fromCuff)} cm，要縫在一起，所以也要一樣長。這一課的前後腋下位置已經調整成長度相等了。`,
    shapes: seq([
      path('pp-b', `${L(...m.panelB)} Z`, 'dart', { transient: true, fill: FILL_AMBER, accent: 'amber', duration: 1.4 }),
      path('pp-f', `${L(...m.panelF)} Z`, 'dart', { transient: true, fill: FILL_INDIGO, accent: 'indigo', duration: 1.4 }),
      text('pp-tb', pt(m.sideBottomB.x - 4, hemY - 6), '後袖底片', { anchor: 'middle', accent: 'amber', weight: 'semibold' }),
      text('pp-tf', pt(m.sideBottomF.x + 4, hemY - 6), '前袖底片', { anchor: 'middle', accent: 'indigo', weight: 'semibold' }),
    ], 0.9, 1.0),
  });
  steps.push({
    id: 'step-7-hem-band',
    title: '短版下襬的收束比例',
    formula: `下襬圍 ${fmt(hemCirc)} cm = 完成胸圍的 ${fmt(hemRatio * 100, 0)}%；下襬帶 ${fmt(bandLen)} × ${BAND * 2} cm`,
    action: `量出前後片下襬的寬度：後片半身 ${fmt(backHemHalf)} cm、前片半身 ${fmt(frontHemHalf)} cm，全圍 ${fmt(hemCirc)} cm，是完成胸圍 ${fmt(bust2)} cm 的 ${fmt(hemRatio * 100, 0)}%。這個比例越小，下襬收得越緊、越蓬。下襬帶長度取下襬圍的 90%（${fmt(bandLen)} cm），寬 ${BAND * 2} cm 對折成 ${BAND} cm，縫的時候輕輕拉伸去對下襬。`,
    why: '短版外套下襬收起來，衣服有蓬度，腰線看起來更高，比例上比較顯腿長。下襬帶用有一點彈性的布，穿起來才不會緊勒。',
    proTip: '下襬收束的比例（85～95% 常見）是設計值。如果下襬帶是不太有彈性的布，長度就要等於下襬圍，再加開口讓人穿得進去。',
    shapes: seq([
      dim('hb-b', pt(0, hemY + 2), pt(backHemHalf, hemY + 2), fmt(backHemHalf), { accent: 'amber', offset: { dx: 0, dy: 1.1 * k } }),
      dim('hb-f', pt(m.sideBottomF.x, hemY + 2), pt(m.frontX + dxF, hemY + 2), fmt(frontHemHalf), { accent: 'amber', offset: { dx: 0, dy: 1.1 * k } }),
    ], 0.8, 1.0),
  });
  const lapelHost = { f, dxF, lapelEdge: m.lapelEdge };
  steps.push({
    id: 'step-8-collar',
    title: '前端、翻領與領片',
    formula: `前打合い ${cfg.overlap} cm；翻領寬 ${fmt(cfg.lapel.lapelW)} cm`,
    action: `前中心往外 ${cfg.overlap} cm 是前端線。領子用 6-10 開領的畫法，不再重複：肩線延長 ${fmt(cfg.lapel.stand)} cm 得 T，連到翻折止點 K 是翻折線；串口線往下 ${fmt(cfg.lapel.gorgeDeg)}°；翻領寬 ${fmt(cfg.lapel.lapelW)} cm。領片後中心取領座 ${fmt(cfg.lapel.backStand)} + 領面 ${fmt(cfg.lapel.backFall)} cm，倒し量 ${fmt(cfg.lapel.layBack)} cm。`,
    why: '短版外套的前身不需要太多重疊，領子也簡單一點，讓視覺重點留在袖底剪接線和下襬收束。',
    proTip: '前端線、領寬都是設計值。領圍線長度務必和領片相同。',
    shapes: [
      ...phaseLapel(lapelHost, k),
      ...phaseCollar(lapelHost, k).map((sh) => ({ ...sh, delay: (sh.delay ?? 0) + 6 })),
    ],
  });

  const pieceOf = (key: string): Piece => m.pieces.find((q) => q.key === key) as Piece;
  const maxX = Math.max(...m.front.map((q) => q.x), ...m.panelF.map((q) => q.x));
  const rect = (w: number, h: number): Pt[] => [pt(0, 0), pt(w, 0), pt(w, h), pt(0, h)];
  const small: Piece[] = [pieceOf('panelB'), pieceOf('panelF'), pieceOf('facing'), pieceOf('collar'), { key: 'band', name: '下襬帶', poly: rect(bandLen, BAND * 2) }];
  const pk = packPieces(small, maxX + 8, -10, 60, 6);
  steps.push({
    id: 'step-9-pieces',
    title: '完成：連袖剪接短外套的裁片',
    formula: '後片、前片（連袖）、後袖底片、前袖底片、前貼邊、領片、下襬帶',
    action: `把每一片描成粗線並寫上名稱：後片（連袖）、前片（連袖）、後袖底片、前袖底片、前貼邊、領片、下襬帶。檢查縫合邊：袖下線後前各 ${panel.fromCuff} cm、袖底片袖下邊各 ${fmt(m.underLen - panel.fromCuff)} cm、剪接弧線後片 ${fmt(arcLenB)} cm（和袖底片相同）、前片 ${fmt(arcLenF)} cm；下襬帶 ${fmt(bandLen)} cm 要縮進下襬圍 ${fmt(hemCirc)} cm。`,
    why: '剪接片多的版型，最容易出錯的就是縫線對不上。每一對要縫在一起的邊，都要先量過，長度相同才下剪刀。',
    proTip: '因為前後片的腋下位置被調整成「袖下長相等」，所以前後片的袖底片形狀不完全一樣，標記清楚哪一片是前、哪一片是後。',
    shapes: [
      ...seq([
        closed('fin-back', m.back, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.4 }),
        closed('fin-front', m.front, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.4 }),
        text('fin-t-b', pt(9, WL - 12), '後片（連袖）', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold' }),
        text('fin-t-f', pt(m.frontX + dxF - 9, WL - 12), '前片（連袖）', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold' }),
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
  return {
    viewBox,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '完成胸圍', formula: '原型 + 腋下放量', value: `${fmt(bust2)} cm（B + ${fmt(bust2 - p.B)}）` },
      { label: '袖角度', formula: '設計值', value: `${cfg.alpha}°` },
      { label: '袖底剪接起點', formula: '離袖口', value: `${panel.fromCuff} cm` },
      { label: '下襬圍', formula: '前後半身 × 2', value: `${fmt(hemCirc)} cm（胸圍的 ${fmt(hemRatio * 100, 0)}%）` },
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

const lesson: LessonModule = { id: '7-12', paramKeys: ['B', 'BL', 'W', 'SL'], build };
export default lesson;
