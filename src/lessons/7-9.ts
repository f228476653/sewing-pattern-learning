import type { LessonModule, PatternDraft, PatternShape, PatternStep } from '../types/pattern';
import { computeBodiceGeometry, sloperUnderlay, withDefaults } from './kit';
import {
  DASH,
  DASH_FINE,
  L,
  buildJacket,
  closed,
  dim,
  dist,
  fitViewBox,
  fmt,
  jacketSleeve,
  line,
  lerp,
  notchAt,
  packPieces,
  path,
  phaseDarts,
  phaseDesign,
  phaseFrontEdge,
  phaseHem,
  phasePanels,
  phaseShoulder,
  phaseUnderarm,
  phaseWaist,
  placedShapes,
  point,
  polyLen,
  pt,
  revPoly,
  seq,
  sleeveFrame,
  text,
  type JacketCfg,
  type Piece,
  type Pt,
  type TailoredCfg,
  FILL_AMBER,
  FILL_INDIGO,
  shiftPoly,
  sampleSegs,
} from './_unit7b';
import { translatePt } from './kit';

/**
 * 7-9 西裝：單排釦、缺口翻領、公主線剪接（前片＋前脇片、後片＋後脇片）、兩片袖
 */
const lapel: TailoredCfg = {
  style: 'notch',
  overlap: 2,
  breakBelowBust: 4,
  stand: 2.5,
  lapelW: 8,
  gorgeDeg: 22,
  gorgeLen: 3.5,
  topDeg: 12,
  collarEndDeg: 102,
  collarTipLen: 4,
  layBack: 2.8,
  backStand: 3,
  backFall: 4,
  lapelBulge: 0.6,
  facingW: 7.5,
};

const cfg: JacketCfg = {
  drop: 2.5,
  eB: 1.25,
  eF: 1.25,
  ext: 1,
  hemBelowWL: 22,
  waistEase: 12,
  hipEase: 10,
  overlap: 2,
  lapel,
  cornerR: 4,
  facingW: 7.5,
};

function make(params: Parameters<LessonModule['build']>[0], k: number): PatternDraft {
  const p = withDefaults(params);
  const g = computeBodiceGeometry(params);
  const j = buildJacket(params, cfg);
  const { b, f, WL, hemY, dxF } = j;
  if (!f) throw new Error('需要翻領');
  const s = jacketSleeve(j, {
    SL: p.SL,
    cuffCut: 5,
    notchFront: polyLen(j.frontArmLower),
    notchBack: polyLen(j.backArmLower),
  });
  const fr = sleeveFrame(j, s);
  const { SX, SY } = fr;
  const Fp = (q: Pt): Pt => translatePt(q, dxF, 0);
  const SS = (q: Pt): Pt => translatePt(q, SX, SY);
  const sp = (poly: Pt[]) => shiftPoly(poly, SX, SY);
  const bust2 = 2 * j.BC;
  const easeChest = bust2 - p.B;
  const buttonY2 = f.K.y + 10;
  const buttons = [pt(g.bodyWidth + dxF, f.K.y), pt(g.bodyWidth + dxF, buttonY2)];

  /* ---------- 步驟 ---------- */
  const steps: Array<Omit<PatternStep, 'stepNumber'>> = [];

  steps.push({
    id: 'step-1-design',
    title: '款式與參考尺寸',
    formula: `衣長 = 背長 + ${cfg.hemBelowWL}；完成胸圍 ≈ B + ${fmt(easeChest, 0)}`,
    action: `這一課畫經典的單排釦西裝：兩顆釦、缺口翻領、前後都有公主線剪接，袖子是兩片袖。先定幾個參考值：衣長是背長 ${fmt(WL)} 加 ${cfg.hemBelowWL} cm，也就是 ${fmt(hemY)} cm，剛好蓋住臀部；完成胸圍約 ${fmt(bust2)} cm，比你的胸圍 ${fmt(p.B)} cm 多 ${fmt(easeChest)} cm；完成腰圍 W + ${cfg.waistEase} cm；完成臀圍 H + ${cfg.hipEase} cm。先在底圖上畫出腰圍線和下襬線。`,
    why: '西裝要穿在襯衫外面，裡面可能還有毛衣，所以要比原型寬鬆。原型的胸圍鬆份是 12 cm，外套再加上袖襱和脇邊的放量，才有足夠的活動空間。衣長則決定整件衣服的比例。',
    proTip: '這些數字都是常用的參考值，不是固定答案：布料越厚、裡面穿得越多，放量就要越大。底圖淡灰色的是原型，後片在左、前片在右，我們直接在它上面改。',
    shapes: phaseDesign(j, k),
  });

  steps.push({
    id: 'step-2-underarm',
    title: '袖襱下降與脇邊放量',
    formula: `袖襱底下降 ${fmt(cfg.drop)} cm；脇邊前後各加 ${fmt(cfg.eB)} cm`,
    action: `從胸圍線往下 ${fmt(cfg.drop)} cm，前後片各做一個新的腋下點。再把脇邊往外 ${fmt(cfg.eB)} cm，就是新腋下點的位置。把原型袖襱的下半段順著新腋下點畫順，上半段不動。這樣前後片一共多了 ${fmt(2 * (cfg.eB + cfg.eF), 1)} cm，連同原型本來的 12 cm 鬆份，完成胸圍就是 ${fmt(bust2)} cm。`,
    why: '西裝袖子要蓋住肩墊和襯衫，袖襱必須比原型深一點，手臂才抬得起來。如果只加寬、不降低袖襱，手一舉衣服就會被帶起來。',
    proTip: '袖襱下降、脇邊放量都是設計值。下降 2～3 cm 是外套常見的範圍；降越多越舒適，但手臂舉高時衣身會跟著上提。',
    shapes: phaseUnderarm(j, k),
  });

  steps.push({
    id: 'step-3-shoulder',
    title: '肩線：外加與吃勢',
    formula: `肩點沿肩線外加 ${fmt(cfg.ext)} cm；後肩留吃勢 ${fmt(b.shoulderEase)} cm`,
    action: `肩點沿著肩線往外延長 ${fmt(cfg.ext)} cm，這是留給肩墊的位置。後肩褶只關起 2/3，剩下的 1/3 留在後肩線上當吃勢，所以後肩線比前肩線長 ${fmt(b.shoulderEase)} cm。後肩線 ${fmt(dist(g.backSNP, b.spB))} cm，前肩線 ${fmt(dist(g.frontSNP, b.spF))} cm。`,
    why: '肩墊會把肩膀墊高，肩點要往外一點才包得住。後肩比前肩長，是因為肩胛骨凸起，多出來的一點布要縮縫（吃勢）才貼身。',
    proTip: '縫肩線時，把後肩的吃勢均勻縮進去，不要集中在一個地方，不然肩線會起泡。肩墊的厚度不同，肩點外加的量也不同。',
    shapes: phaseShoulder(j, k),
  });

  steps.push({
    id: 'step-4-darts',
    title: '褶子藏進剪接線',
    formula: `胸褶 ${fmt(g.bustDartAngle)}° → 公主線；後肩褶一部分當吃勢`,
    action: `前片的胸褶（${fmt(g.bustDartAngle)}°）不留在袖襱上，我們讓公主線剛好經過褶子的兩條邊：上褶線 U～BP 是前片的邊，下褶線 G～BP 是前脇片的邊。兩片縫起來，褶子就自然收進縫線裡。後肩褶則像上一步那樣大部分關起來。`,
    why: '褶尖在 BP，公主線通過 BP，褶子的兩條邊就變成兩片布的邊。縫合時邊和邊對起來，布就被收成立體的形狀，表面看不到褶子，只看到一條好看的縫線。',
    proTip: '公主線一定要經過 BP（胸點）才能把胸褶收乾淨。這是為什麼剪接線位置不能亂移，只能微調 1 cm 左右。',
    shapes: phaseDarts(j, k),
  });

  steps.push({
    id: 'step-5-panels',
    title: '決定剪接線位置',
    formula: '前：U～BP 往下垂直；後：袖襱上 Pb 往下垂直',
    action: `前片：褶子上褶線的端點 U 連到 BP，再從 BP 垂直往下畫到下襬；下褶線 G～BP 是前脇片的邊。後片：背寬線和脇邊線之間，取離背寬線約 ${fmt((cfg.backSeamFrac ?? 0.15) * 100, 0)}% 的位置，往下畫垂直線，碰到後袖襱的點叫 Pb（${fmt(j.xb)} cm 處），一路畫到下襬。`,
    why: '這兩條縫線把身體分成「正面」和「側面」，讓腰線可以在縫裡收進去，不用另外車褶子。位置放在胸寬和背寬的邊緣附近，是因為那裡是身體最自然的轉折。',
    proTip: '後脇剪接線的位置是設計值，離背寬線近就是窄脇片，離脇邊近就是寬脇片。位置愈靠近身體的轉折，愈能表現腰身。',
    shapes: phasePanels(j, k),
  });

  steps.push({
    id: 'step-6-waist',
    title: '收腰：每條縫線各收一點',
    formula: `胸圍 ${fmt(j.BC * 2)} → 腰圍 ${fmt(j.WCh * 2)}（半身共收 ${fmt(j.sW)} cm）`,
    action: `完成腰圍是 W + ${cfg.waistEase} = ${fmt(j.WCh * 2)} cm，半身 ${fmt(j.WCh)} cm。半身胸圍是 ${fmt(j.BC)} cm，所以半身共要收 ${fmt(j.sW)} cm。把它分給四條縫線：後中心收 ${fmt(j.amount.cb)}、後脇剪接線收 ${fmt(j.amount.back)}、脇邊收 ${fmt(j.amount.side)}、前剪接線收 ${fmt(j.amount.front)}。每條縫線收的量，兩邊各分一半，在腰圍線附近最多，往上往下慢慢回到 0，畫成圓順的曲線。`,
    why: '把收腰量分散在四條縫線上，每條只收一點，曲線才會順；全部集中收在一條線上，那條線會變得很彎，也容易在腰部起皺。前面收得多一些，是因為胸腰差通常比背部大。',
    proTip: `各條縫線的分配比例（後中心 16%、後脇 20%、脇邊 20%、前剪接 44%）是常用的參考值。臀圍部分用完成臀圍 H + ${cfg.hipEase} 檢查：現在是 ${fmt(j.HHh * 2)} cm，臀圍線以下縫線就保持這個寬度往下垂。`,
    shapes: phaseWaist(j, k),
  });

  steps.push({
    id: 'step-7-hem',
    title: '下襬、前端線與釦位',
    formula: `前打合い ${fmt(cfg.overlap)} cm；釦子在前中心線上`,
    action: `把各條縫線下端用水平線連起來，就是下襬。前中心線往外 ${fmt(cfg.overlap)} cm 是前端線，下襬轉角畫成圓角。單排釦的兩顆釦子都釘在前中心線上：第一釦和翻折止點同高，離胸圍線 ${fmt(lapel.breakBelowBust)} cm；第二釦往下 10 cm。`,
    why: '前端線比前中心線多出一點，兩片前身疊起來才扣得住。圓角的前襬穿起來比較柔和，也不容易在下襬轉角處翹起來。',
    proTip: '打合い 2 cm 是常用的參考值，大約是釦子直徑加一點。第二釦的距離（10 cm）也是參考值，兩釦之間太近會顯得擠。',
    shapes: [...phaseHem(j), ...phaseFrontEdge(j, k, buttons)],
  });

  const rollTop = Fp(f.rollTop);
  const lapelShapes: PatternShape[] = seq([
    path('lp-roll', L(Fp(f.K), rollTop), 'construction', { dashArray: DASH, accent: 'amber', strokeWidth: 1.2 }),
    point('lp-k', Fp(f.K), 'K', { labelOffset: { dx: 0.7, dy: 0.3 * k }, anchor: 'start', accent: 'amber' }),
    point('lp-t', Fp(f.T), 'T', { labelOffset: { dx: 0.3, dy: -0.6 * k }, anchor: 'start', accent: 'amber' }),
    text('lp-roll-t', pt(lerp(Fp(f.K), Fp(f.T), 0.5).x - 0.9, lerp(Fp(f.K), Fp(f.T), 0.5).y), '翻折線', { anchor: 'end', accent: 'amber', weight: 'semibold' }),
    line('lp-gorge', [Fp(f.B), Fp(f.N)], 'structure', { accent: 'indigo' }),
    point('lp-n', Fp(f.N), 'N', { labelOffset: { dx: 0.5, dy: 1.3 }, anchor: 'start', accent: 'amber' }),
    line('lp-top', [Fp(f.N), Fp(f.Pl)], 'structure', { accent: 'indigo' }),
    line('lp-edge', j.lapelEdge, 'structure', { accent: 'indigo', duration: 1.4 }),
    text('lp-name', pt(Fp(f.Pl).x + 0.8, Fp(f.Pl).y + 4.2 * k), '翻領', { anchor: 'start', accent: 'indigo', weight: 'semibold' }),
  ], 0.6, 1.0);
  steps.push({
    id: 'step-8-lapel',
    title: '翻折線、串口線與翻領',
    formula: `翻領寬 ${fmt(lapel.lapelW)} cm；領座 ${fmt(lapel.stand)} cm；串口線 ${fmt(lapel.gorgeDeg)}°`,
    action: `翻領的畫法在 6-12 西裝領已經詳細教過，這裡只做重點。肩線延長 ${fmt(lapel.stand)} cm 得到 T，連到翻折止點 K 就是翻折線。從頸側點 SNP 往前下降 ${fmt(lapel.gorgeDeg)}° 畫串口線，延長 ${fmt(lapel.gorgeLen)} cm 到缺口點 N。翻領寬 ${fmt(lapel.lapelW)} cm，外緣微微鼓出。`,
    why: '翻折線決定領子從哪裡開始外翻；串口線是領子和前身縫在一起的線。兩條線畫對了，領子才會自然地平躺在胸前。',
    proTip: '這些數字都是設計值：領寬 8 cm 是常見的西裝比例。翻領寬度要和身材協調：嬌小的人用窄一點（7 cm），肩寬的人可以寬一點。',
    shapes: lapelShapes,
  });

  const Fo = Fp(f.Fo);
  const Ff = Fp(f.F);
  const Fs = Fp(f.Fs);
  steps.push({
    id: 'step-9-collar',
    title: '領片：領座與領面',
    formula: `後領圍長 ${fmt(f.bn)} cm；領座 ${fmt(lapel.backStand)} ＋ 領面 ${fmt(lapel.backFall)} cm`,
    action: `領片縫在後領圍和串口線上。量原型後領圍長是 ${fmt(f.bn)} cm，沿著平行翻折線的方向取這個長度，再往外倒 ${fmt(lapel.layBack)} cm 得到點 F。從 F 往外量領座 ${fmt(lapel.backStand)} cm，再量領面 ${fmt(lapel.backFall)} cm，共 ${fmt(lapel.backStand + lapel.backFall)} cm 是後中心的領寬。領尖往上 ${fmt(lapel.collarTipLen)} cm，和翻領之間夾出缺口。`,
    why: '領子要倒下來貼著脖子，所以後領圍的線要往外倒一個角度（倒し量）。領面比領座寬，翻下來才能蓋住領圍的縫份。',
    proTip: '做好後，用領片的領圍線去量衣身的領圍線（後領圍加串口線），長度要一樣。領座和領面的數字是參考值，布料厚就再各加 0.3 cm。',
    shapes: seq([
      line('cl-seam', sampleSegs([f.seamSeg], 10).map(Fp), 'structure', { accent: 'indigo' }),
      line('cl-cb', [Ff, Fo], 'structure', { accent: 'indigo' }),
      point('cl-f', Ff, 'F', { labelOffset: { dx: -0.6, dy: -0.4 * k }, anchor: 'end', accent: 'amber' }),
      dim('cl-stand', Ff, Fs, fmt(lapel.backStand), { accent: 'amber', offset: { dx: -0.4, dy: -1.0 * k } }),
      dim('cl-fall', Fs, Fo, fmt(lapel.backFall), { accent: 'amber', offset: { dx: -0.4, dy: -1.0 * k } }),
      line('cl-outer', sampleSegs(f.outerSegs, 10).map(Fp), 'structure', { accent: 'indigo', duration: 1.4 }),
      line('cl-end', [Fp(f.N), Fp(f.Ct)], 'structure', { accent: 'indigo' }),
      point('cl-ct', Fp(f.Ct), '領尖', { labelOffset: { dx: 0.5, dy: -0.4 * k }, anchor: 'start', accent: 'amber' }),
    ], 0.6, 1.0),
  });

  // ---- 袖子 ----
  steps.push({
    id: 'step-10-cap',
    title: '袖山高與袖幅',
    formula: `袖山高 = (肩點中點到新腋下線) × 5/6 = ${fmt(s.capH)} cm`,
    action: `先量衣身新袖襱：前 AH 是 ${fmt(s.frontAH)} cm，後 AH 是 ${fmt(s.backAH)} cm。因為袖襱降低了 ${fmt(cfg.drop)} cm，袖山高也要用「肩點中點到新腋下線」的距離重新算，乘上 5/6，得到 ${fmt(s.capH)} cm。在下方空白處畫袖山點、袖幅線，從袖山點量前斜線（長 = 前 AH）和後斜線（長 = 後 AH + 1 + ${fmt(s.star, 1)}），斜線碰到袖幅線的點就是前後腋下點，袖幅共 ${fmt(s.width)} cm。`,
    why: '袖山高決定袖子的立體度：袖山越高，袖子越窄、手臂垂下來越好看；越低，手臂越好活動。西裝要好看，所以用 5/6 這個較高的比例。袖襱降低時，袖山高要跟著加，袖子和衣身才合得起來。',
    proTip: '斜線長度就是袖襱的長度，所以袖幅是「算出來」的，不用自己猜。如果袖幅太寬或太窄，先檢查袖襱有沒有量對。',
    shapes: seq([
      path('sc-center', L(SS(pt(0, -1)), SS(pt(0, s.SL))), 'construction', { dashArray: DASH_FINE, accent: 'indigo' }),
      path('sc-line', L(SS(pt(-s.bw - 2, s.capH)), SS(pt(s.fw + 2, s.capH))), 'construction', { dashArray: DASH, accent: 'indigo' }),
      point('sc-top', SS(s.capTop), '袖山點', { labelOffset: { dx: 0.6, dy: -0.4 * k }, anchor: 'start', accent: 'amber' }),
      dim('sc-h', SS(pt(-s.bw - 3.5, 0)), SS(pt(-s.bw - 3.5, s.capH)), fmt(s.capH), { orientation: 'vertical', accent: 'amber', offset: { dx: -1.1 * k, dy: 0 } }),
      path('sc-sf', L(SS(s.capTop), SS(s.F)), 'construction', { dashArray: DASH, accent: 'indigo' }),
      path('sc-sb', L(SS(s.capTop), SS(s.Bk)), 'construction', { dashArray: DASH, accent: 'indigo' }),
      point('sc-f', SS(s.F), '前腋下', { labelOffset: { dx: 0.5, dy: 1.2 * k }, anchor: 'start', accent: 'amber' }),
      point('sc-b', SS(s.Bk), '後腋下', { labelOffset: { dx: -0.5, dy: 1.2 * k }, anchor: 'end', accent: 'amber' }),
      text('sc-ft', SS(pt(s.fw * 0.55, s.capH * 0.35)), `前 AH ${fmt(s.frontAH)}`, { anchor: 'start', accent: 'indigo', weight: 'semibold' }),
      text('sc-bt', SS(pt(-s.bw * 0.55, s.capH * 0.35)), `後 AH+1+★ ${fmt(s.backAH + 1 + s.star)}`, { anchor: 'end', accent: 'indigo', weight: 'semibold' }),
    ], 0.55, 0.9),
  });

  const capD = (poly: Pt[]) => sp(poly);
  steps.push({
    id: 'step-11-curve',
    title: '袖山曲線、吃勢與袖口',
    formula: `吃勢 = 袖山線長 − AH = ${fmt(s.capLen)} − ${fmt(s.frontAH + s.backAH)} = ${fmt(s.ease)} cm`,
    action: `把前後袖山畫成圓順的曲線：在斜線 1/4 處往外凸 1.85 cm（前）和 1.95 cm（後），靠近腋下的地方稍微收回。袖山曲線總長 ${fmt(s.capLen)} cm，比袖襱 ${fmt(s.frontAH + s.backAH)} cm 長 ${fmt(s.ease)} cm（約 ${fmt(s.easePct)}%），這就是縫袖子時要縮進去的吃勢。袖長取 ${fmt(s.SL)} cm，袖口比袖幅窄 ${fmt(s.width - s.cuffW)} cm，兩邊各收 ${fmt(s.taper)} cm，袖口寬約 ${fmt(s.cuffW)} cm。再在前、後袖山上，離腋下點 ${fmt(s.notchFront)} cm 與 ${fmt(s.notchBack)} cm 處做合印。`,
    why: '袖山曲線比袖襱長，多出的長度縮縫進去，袖山才會圓圓地包住肩膀。吃勢太少，袖子會平貼、緊繃；太多，縮不平，會起皺褶。袖口收窄，是為了讓手腕周圍不要鬆垮。',
    proTip: '西裝的袖山吃勢常見是 AH 的 6～8%，這裡算出來是參考值。吃勢要集中在袖山頂的兩側，腋下附近不要吃。合印一定要做，車的時候才對得準。',
    shapes: seq([
      line('cv-front', capD(s.frontCap), 'structure', { accent: 'indigo', duration: 1.4 }),
      line('cv-back', capD(s.backCap), 'structure', { accent: 'indigo', duration: 1.4 }),
      path('sc-elbow', L(SS(pt(-s.bw, s.elbowY)), SS(pt(s.fw, s.elbowY))), 'construction', { dashArray: DASH_FINE, accent: 'indigo' }),
      text('sc-elbow-t', SS(pt(-s.bw - 1, s.elbowY - 0.5 * k)), '袖肘線', { anchor: 'end', accent: 'indigo', weight: 'semibold' }),
      line('cv-edge-f', [SS(s.F), SS(s.corner)], 'structure', { accent: 'indigo' }),
      line('cv-edge-b', [SS(s.Bk), SS(pt(-s.bw + s.taper, s.SL))], 'structure', { accent: 'indigo' }),
      line('cv-cuff', [SS(s.corner), SS(pt(-s.bw + s.taper, s.SL))], 'structure', { accent: 'indigo' }),
      dim('cv-sl', SS(pt(s.fw + 3.5, 0)), SS(pt(s.fw + 3.5, s.SL)), `袖長 ${fmt(s.SL)}`, { orientation: 'vertical', accent: 'amber', offset: { dx: 1.1 * k, dy: 0 } }),
      ...[{ id: 'f', poly: s.frontCap, len: s.notchFront, inward: pt(0, s.capH) }, { id: 'b', poly: s.backCap, len: s.notchBack, inward: pt(0, s.capH) }].map((n) => {
        const rev = revPoly(n.poly);
        const [a, c] = notchAt(rev, n.len, n.inward, 1.0);
        return path(`cv-notch-${n.id}`, L(SS(a), SS(c)), 'structure', { accent: 'amber', strokeWidth: 1.6, duration: 0.4 });
      }),
    ], 0.6, 1.0),
  });

  // 兩片袖
  const smallDX = fr.smallDX;
  const smallDY = fr.smallDY;
  const SM = (q: Pt): Pt => translatePt(q, smallDX, smallDY);
  const after = shiftPoly(s.backStrip.map(s.T), smallDX, smallDY);
  const frontStripS = shiftPoly(s.frontStrip, smallDX, smallDY);
  steps.push({
    id: 'step-12-two-piece',
    title: '分成大袖和小袖',
    formula: `切線：前袖幅 1/2 處、後袖幅 1/2 處；縫線長 前 ${fmt(polyLen(s.seamF))}／後 ${fmt(polyLen(s.seamB))} cm`,
    action: `把袖子分成兩片：在前袖幅和後袖幅各取一半的位置，畫兩條往下的切線，一直到袖口。中間那一片包住手臂外側，叫大袖；剩下兩條邊條要接起來，變成包住手臂內側的小袖。接法是：把後側那一條，以腋下點為圓心轉 ${fmt(Math.abs(s.phi))}°，讓它的外側邊和前側那一條的外側邊重合。轉好後，小袖就是一片完整的紙型。大袖和小袖的前切線、後切線長度各自相同，縫起來才會對齊。`,
    why: '兩片袖的接縫不在手臂正下方，而在手臂的前面和後面。這樣袖子可以自然地往前彎，手臂垂下來時不會被袖子拉扯，所以西裝袖看起來比一片袖更合身、更挺。',
    proTip: '切線位置、袖口收窄量都是常用的設計值；有些教法會把大袖在肘部微微向後彎，讓袖子更貼合手臂。初學者先照這裡的直線版畫就好，之後再加彎度。',
    shapes: seq([
      path('ts-cut-f', L(SS(s.seamF[0]), SS(s.seamF[1]), SS(s.seamF[2])), 'structure', { accent: 'amber', strokeWidth: 1.2, duration: 1.2 }),
      path('ts-cut-b', L(SS(s.seamB[0]), SS(s.seamB[1]), SS(s.seamB[2])), 'structure', { accent: 'amber', strokeWidth: 1.2, duration: 1.2 }),
      text('ts-big', SS(pt((s.PB.x + s.PF.x) / 2, s.elbowY + 5)), '大袖', { anchor: 'middle', size: 'lg', accent: 'indigo', weight: 'semibold' }),
      path('ts-fs', `${L(...frontStripS)} Z`, 'dart', { transient: true, fill: FILL_INDIGO, accent: 'indigo', duration: 1.0 }),
      path('ts-bs', `${L(...after)} Z`, 'dart', {
        transient: true,
        fill: FILL_AMBER,
        accent: 'amber',
        duration: 2.0,
        motion: { kind: 'rotate', cx: SM(s.F).x, cy: SM(s.F).y, fromDeg: -s.phi },
      }),
      closed('ts-small', shiftPoly(s.small, smallDX, smallDY), 'structure', { accent: 'indigo', delay: 2.2, duration: 1.8 }),
      text('ts-small-t', SM(pt(lerp(s.Cf, s.corner, 0.5).x - 2, s.elbowY + 5)), '小袖', { anchor: 'middle', size: 'lg', accent: 'indigo', weight: 'semibold', delay: 3.4 }),
    ], 0.8, 1.0),
  });

  // 細節
  const pocketY = WL + 7;
  const pCx = Fp(pt((b.UF.x + g.BP.x) / 2, 0)).x;
  const pw = 14;
  const pocket = [pt(pCx - pw / 2, pocketY + 0.5), pt(pCx + pw / 2, pocketY - 0.5)];
  const flap = [pocket[0], pocket[1], pt(pocket[1].x, pocket[1].y + 5), pt(pocket[0].x, pocket[0].y + 5)];
  steps.push({
    id: 'step-13-details',
    title: '細節：釦位、口袋、貼邊',
    formula: `口袋開口 ${pw} cm；貼邊寬 ${fmt(cfg.facingW ?? 7.5)} cm`,
    action: `畫兩顆釦子的位置（第一釦在 K 點，往下 10 cm 是第二釦）。腰圍線下 7 cm 畫有蓋口袋：口袋口長 ${pw} cm，靠前中心那一端稍微高 1 cm，口袋蓋寬 5 cm。最後畫貼邊：從肩線上離頸側點 3.5 cm 處開始，沿著前端往下，寬約 ${fmt(cfg.facingW ?? 7.5)} cm，一直到下襬。`,
    why: '口袋口稍微斜向前上方，手比較容易放進去，看起來也比水平的更修長。貼邊讓前端和翻領的裡面也有乾淨的布，並且撐住前端不變形。',
    proTip: '口袋位置、大小是設計值。口袋蓋要比口袋口長 1 cm 左右。後片還可以加後中心開衩（見 7-10）。',
    shapes: seq([
      ...buttons.map((q, i) => point(`dt-btn${i}`, q, i === 0 ? '釦1' : '釦2', { accent: 'amber', labelOffset: { dx: -0.8, dy: 0.3 * k }, anchor: 'end' })),
      path('dt-pocket', L(...pocket), 'structure', { accent: 'indigo', duration: 0.8 }),
      path('dt-flap', `${L(...flap)} Z`, 'structure', { accent: 'indigo', duration: 1.2 }),
      path('dt-facing', `${L(...j.facing)} Z`, 'construction', { accent: 'amber', dashArray: DASH, duration: 1.6 }),
      text('dt-facing-t', pt(j.frontX + dxF - 4, f.K.y + 8), '貼邊', { anchor: 'middle', accent: 'amber', weight: 'semibold' }),
    ], 0.7, 1.0),
  });

  // 最後：全部裁片
  const pieceOf = (key: string): Piece => j.pieces.find((q) => q.key === key) as Piece;
  const pieces: Piece[] = [
    pieceOf('back'),
    pieceOf('backSide'),
    pieceOf('front'),
    pieceOf('frontSide'),
    { key: 'big', name: '大袖', poly: s.big },
    { key: 'small', name: '小袖', poly: s.small },
    pieceOf('facing'),
    pieceOf('collar'),
  ];
  const pk = packPieces(pieces, 74, -6, 86, 4);
  steps.push({
    id: 'step-14-pieces',
    title: '完成：西裝的所有裁片',
    formula: '後片、後脇片、前片、前脇片、大袖、小袖、領片、貼邊',
    action: `把每一片描成粗線，一共 8 種裁片：後片和後脇片（後中心縫對剪兩片）、前片和前脇片（左右各一）、大袖和小袖（左右各一）、領片、貼邊。檢查縫合的邊長度要一樣：前剪接線兩邊各 ${fmt(polyLen(j.frontSeamUp) + polyLen(j.frontSeamC))} cm、後剪接線兩邊各 ${fmt(polyLen(j.backSeamL))} cm、脇邊兩邊各 ${fmt(polyLen(j.backSide))} cm；袖襱與袖山相差 ${fmt(s.ease)} cm 的吃勢。`,
    why: '版型畫完最後一定要檢查：要縫在一起的邊，長度要一樣（有吃勢的地方就是刻意多出來的）。長度對不起來，做出來的衣服不是起皺就是歪掉。',
    proTip: '實際做的時候每片還要加縫份（一般 1 cm，下襬 3～4 cm），並畫上布紋線和合印。正式做之前，建議先用便宜的棉布做一件試穿版（胚衣）再修正。',
    shapes: placedShapes(pk.placed, 'fin', k / 2.4),
  });

  const stepsNum: PatternStep[] = steps.map((st, i) => ({ ...st, stepNumber: i + 1 }));
  const base: PatternShape[] = [
    ...sloperUnderlay(g, { part: 'back' }),
    ...sloperUnderlay(g, { part: 'front', prefix: 'basef', dx: dxF }),
  ];
  const all = [...base, ...stepsNum.flatMap((st) => st.shapes)];
  const viewBox = fitViewBox(all, { left: 4, right: 4, top: 4, bottom: 4 });
  return {
    viewBox,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '完成胸圍', formula: '原型 + 袖襱下降與脇邊放量', value: `${fmt(bust2)} cm（B + ${fmt(easeChest)}）` },
      { label: '完成腰圍', formula: `W + ${cfg.waistEase}`, value: `${fmt(j.WCh * 2)} cm` },
      { label: '衣長', formula: `背長 + ${cfg.hemBelowWL}`, value: `${fmt(hemY)} cm` },
      { label: '袖山高', formula: '(肩點中點到新腋下線) × 5/6', value: `${fmt(s.capH)} cm` },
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

const lesson: LessonModule = { id: '7-9', paramKeys: ['B', 'BL', 'W', 'H', 'SL'], build };
export default lesson;
