import type { LessonModule, PatternDraft } from '../types/pattern';
import { DASH, L, add, fmt, mul, path, point, polygon, pt, sub, text, unit, type Pt } from './kit';
import {
  FILL_A,
  FILL_I,
  buttonsAt,
  closed,
  dimH,
  dimV,
  dot,
  len,
  makeGarment,
  numberSteps,
  pieceLabel,
  rev,
  sequence,
  smoothPoly,
  viewBoxFrom,
} from './_unit7a';

/**
 * 7-6 背心：合身剪接背心（V 領、單排釦、前襟尖角、後腰調節帶）
 * 所有設計值（鬆份、肩寬內移、V 領深、尖角深、釦距、腰帶長度）都是常用的參考值。
 */
const DROP = 1; // 袖襱底下降
const EASE_SIDE = 1; // 每條脇邊加的鬆份
const SHOULDER_IN = 1.5; // 肩寬內移
const OVERLAP = 2; // 持出
const VEE_ABOVE_BL = 4; // V 領的尖點在胸圍線上多少
const HEM_SIDE = 5; // 脇邊下襬：腰圍線下
const TIP = 5; // 前襟尖角：再往下
const NECK_DART = 0.8; // 領口貼合省
const N_BTN = 5;
const STRAP_W = 3;

function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const gm = makeGarment(params, { drop: DROP, eB: EASE_SIDE, eF: EASE_SIDE, backClose: 1, frontClose: 1, ext: -SHOULDER_IN, spread: 0 });
  const { g, b, WL, p } = gm;
  const hemY = WL + HEM_SIDE;
  const tipY = hemY + TIP;
  const E = gm.front.cfX + OVERLAP;
  const UB = gm.back.U;
  const UF = gm.front.U;
  const snpF = gm.front.shoulder[0];
  const spF = gm.front.shoulder[1];
  const spB = gm.back.shoulder[1];

  /* ----- 腰部收身（用原型的腰褶分配比例） ----- */
  const T = g.waistDartTotal;
  const wa = g.waistDarts.a;
  const wb = g.waistDarts.b;
  const wd = g.waistDarts.d;
  const we = g.waistDarts.e;
  const dSide = g.waistDarts.c.width; // 脇邊
  const dCB = g.waistDarts.f.width; // 後中心
  const dartShape = (x: number, topY: number, w: number): Pt[] => [pt(x - w / 2, WL), pt(x, topY), pt(x + w / 2, WL)];
  const frontDarts = [dartShape(wa.x + gm.dxF, wa.topY, wa.width), dartShape(wb.x + gm.dxF, wb.topY, wb.width)];
  const backDarts = [dartShape(wd.x, wd.topY, wd.width), dartShape(we.x, we.topY, we.width)];
  const bpX = g.BP.x + gm.dxF;

  // 脇邊：腰圍處往內收 dSide/2（前後片各一半）
  const waistSideB = pt(UB.x - dSide / 2, WL);
  const waistSideF = pt(UF.x + dSide / 2, WL);
  const extend = (u: Pt, w: Pt): Pt => add(w, mul(sub(w, u), (hemY - WL) / (WL - u.y)));
  const hemSideB = extend(UB, waistSideB);
  const hemSideF = extend(UF, waistSideF);
  const sideB = smoothPoly([UB, waistSideB, hemSideB], 6);
  const sideF = smoothPoly([UF, waistSideF, hemSideF], 6);
  const sideLenB = len(sideB);
  const sideLenF = len(sideF);

  // 後中心：腰圍處往內收 dCB
  const cbBust = pt(0, g.bustLineY);
  const cbWaist = pt(dCB, WL);
  const cbHem = pt(dCB, hemY);

  /* ----- V 領 ----- */
  const vY = g.bustLineY - VEE_ABOVE_BL;
  const vPt = pt(E, vY);
  const vLen = len([snpF, vPt]);
  const vDir = unit(sub(vPt, snpF));
  const dartPos = snpF; // 先宣告避免未用警告
  void dartPos;
  const pm = add(snpF, mul(vDir, vLen * 0.4));
  const nd1 = sub(pm, mul(vDir, NECK_DART / 2));
  const nd2 = add(pm, mul(vDir, NECK_DART / 2));
  const bpS = pt(bpX, g.BP.y);
  const toBp = unit(sub(bpS, pm));
  const ndTip = add(pm, mul(toBp, Math.hypot(bpS.x - pm.x, bpS.y - pm.y) - 3));

  /* ----- 前襟尖角 ----- */
  const tipPt = pt(E, tipY);
  const hemF = [hemSideF, tipPt];
  const tipAngle = (a: number) => {
    // 前襟（垂直）與下襬線的夾角
    const dy = a;
    const dx = E - hemSideF.x;
    return 90 - (Math.atan2(dy, dx) * 180) / Math.PI;
  };
  const ang = tipAngle(TIP);
  const altTip = (d: number): Pt[] => [hemSideF, pt(E, hemY + d)];

  /* ----- 釦位 ----- */
  const y1 = vY + 1.5;
  const yN = tipY - 4;
  const btnGap = (yN - y1) / (N_BTN - 1);
  const btnPts = Array.from({ length: N_BTN }, (_, i) => pt(gm.front.cfX, y1 + btnGap * i));

  /* ----- 外框 ----- */
  const frontOut = [snpF, vPt, tipPt, hemSideF, ...sideF.slice(0, -1).reverse(), ...rev(gm.front.arm).slice(1)];
  const backOut = [...gm.back.neck, spB, ...gm.back.arm.slice(1), ...sideB.slice(1), cbHem, cbWaist, cbBust];

  /* ----- 後腰調節帶 ----- */
  const wBack = waistSideB.x - cbWaist.x;
  const strap1 = wBack + 3;
  const strap2 = wBack + 10;
  const sx = 0;
  const sy1 = tipY + 8;
  const sy2 = sy1 + STRAP_W + 6;
  const strapRect = (x: number, y: number, l: number): Pt[] => [pt(x, y), pt(x + l, y), pt(x + l, y + STRAP_W), pt(x, y + STRAP_W)];
  const strapPos = [pt(cbWaist.x, WL - STRAP_W / 2), pt(waistSideB.x, WL - STRAP_W / 2)];

  const viewBox = viewBoxFrom([pt(-7, -9), pt(E + 10, sy2 + STRAP_W + 9)], 0);
  const k = Math.max(1, viewBox.width / 63);

  const steps = numberSteps([
    {
      id: 'step-1-design',
      title: '先看款式、決定尺寸',
      formula: `成品胸圍 = B + 12 + 4 = ${fmt(p.B + 16)} cm；肩寬內移 ${SHOULDER_IN} cm`,
      action: `這件是合身剪接背心：V 領、單排 ${N_BTN} 顆釦、前襟尖角、後腰有調節帶。設計值（參考值）：成品胸圍 ${fmt(p.B + 16)} cm、肩寬往內 ${SHOULDER_IN} cm、袖襱底下降 ${DROP} cm、衣長在腰圍線下 ${HEM_SIDE} cm，前面尖角再往下 ${TIP} cm。`,
      why: '背心沒有袖子，常常穿在襯衫外面，所以要合身、不要太鬆；但裡面有襯衫，所以胸圍還是要加一點點鬆份。肩膀、袖襱和領口離皮膚近，貼合度最重要，這些地方的尺寸都要特別小心。',
      proTip: '背心的鬆份比襯衫少。如果裡面要穿比較厚的衣服，每條脇邊再加 0.5～1 cm。',
      shapes: sequence(
        [
          text('s1-t0', pt(E + 3, 3), '尺寸設定表', { anchor: 'start', size: 'md', accent: 'slate', weight: 'semibold' }),
          text('s1-t1', pt(E + 3, 3 + 2.4 * k), `胸圍 B+16 = ${fmt(p.B + 16)}`, { anchor: 'start', accent: 'indigo' }),
          text('s1-t2', pt(E + 3, 3 + 4.4 * k), `肩寬內移 ${SHOULDER_IN}`, { anchor: 'start', accent: 'indigo' }),
          text('s1-t3', pt(E + 3, 3 + 6.4 * k), `袖襱降 ${DROP}`, { anchor: 'start', accent: 'indigo' }),
          text('s1-t4', pt(E + 3, 3 + 8.4 * k), `衣長 腰線下 ${HEM_SIDE}`, { anchor: 'start', accent: 'indigo' }),
          text('s1-t5', pt(E + 3, 3 + 10.4 * k), `尖角 再下 ${TIP}`, { anchor: 'start', accent: 'indigo' }),
        ],
        0.1,
        0.5,
      ),
    },
    {
      id: 'step-2-shoulder',
      title: '肩寬內移與袖襱',
      formula: `肩點沿肩線往內 ${SHOULDER_IN} cm；腋下點下降 ${DROP} cm、外移 ${EASE_SIDE} cm`,
      action: `前、後肩點 SP 各沿肩線往領子方向移 ${SHOULDER_IN} cm。腋下點從原型的位置往下 ${DROP} cm、往外 ${EASE_SIDE} cm。後肩褶關起來，前片胸褶關起來，袖襱重新畫圓順，袖襱貼著身體，不留缺口。`,
      why: '背心的肩線不蓋住肩膀，肩線內移之後，袖襱才不會滑到手臂上，穿起來也比較俐落。胸褶和肩褶關起來，袖襱就沒有缺口，貼著身體，不會浮起來。',
      proTip: '肩寬內移的量是設計值，1～2 cm 都常見。內移越多，背心看起來越窄，肩膀的皮膚露出越多。內移之後袖襱長度變短，這一課沒有袖子，所以不需要算 AH。',
      shapes: sequence(
        [
          path('s2-arm-b', L(...gm.back.arm), 'structure', { accent: 'indigo', duration: 1.2 }),
          path('s2-arm-f', L(...gm.front.arm), 'structure', { accent: 'indigo', duration: 1.2 }),
          path('s2-sh-b', L(...gm.back.shoulder), 'structure', { accent: 'indigo', duration: 0.8 }),
          path('s2-sh-f', L(...gm.front.shoulder), 'structure', { accent: 'indigo', duration: 0.8 }),
          dot('s2-spb', spB, '', {}),
          dot('s2-spf', spF, '', {}),
          dot('s2-ub', UB, ''),
          dot('s2-uf', UF, ''),
        ],
        0.1,
        0.5,
      ),
    },
    {
      id: 'step-3-vee',
      title: '前片 V 領',
      formula: `V 領尖點 = 胸圍線上 ${VEE_ABOVE_BL} cm，在前端線上`,
      action: `前端線在前中心外 ${OVERLAP} cm。在前端線上，胸圍線上方 ${VEE_ABOVE_BL} cm（${fmt(vY)} cm 處）做記號當 V 領尖點，從前 SNP 直線連到尖點。領口長 ${fmt(vLen)} cm。後領圍照原型畫。`,
      why: '背心的 V 領尖點低，露出裡面的襯衫領。尖點在前端線上（不是前中心），因為門襟要重疊，領口的尖點才會在扣起來的位置。尖點越低，領口越深，越容易浮起來（下一步處理）。',
      proTip: 'V 領的深度是設計值：尖點靠近胸圍線比較休閒，靠近肩膀比較保守。畫的時候先用直線連，別急著修成曲線，因為 V 領的邊緣是直的。',
      shapes: sequence(
        [
          path('s3-cf', L(pt(gm.front.cfX, snpF.y), pt(gm.front.cfX, tipY)), 'construction', { accent: 'indigo', duration: 0.9 }),
          path('s3-edge', L(pt(E, vY), pt(E, tipY)), 'structure', { accent: 'indigo', duration: 1.0 }),
          path('s3-vee', L(snpF, vPt), 'structure', { accent: 'indigo', strokeWidth: 1.2, duration: 1.2 }),
          dot('s3-v', vPt, 'V', { labelOffset: { dx: -0.8 * k, dy: -0.6 * k }, anchor: 'end' }),
          dimV('s3-d', E + 1.8, g.bustLineY - VEE_ABOVE_BL, g.bustLineY, `${VEE_ABOVE_BL}`, k, 1),
          path('s3-back-neck', L(...gm.back.neck), 'structure', { accent: 'indigo', duration: 0.9 }),
        ],
        0.1,
        0.6,
      ),
    },
    {
      id: 'step-4-neck-dart',
      title: '領口貼合省',
      formula: `領口省量 ${NECK_DART} cm，指向 BP，褶尖離 BP 3 cm`,
      action: `V 領的邊是斜裁的，容易被拉長，領口會浮起來。在 V 領線上，從 SNP 往下約 ${fmt(vLen * 0.4)} cm 的地方做一個領口省，省量 ${NECK_DART} cm，省尖指向 BP，離 BP 3 cm 停。縫好之後領口就會貼著胸口。`,
      why: '領口開得深，邊緣是斜的，布會被胸部撐開，領口離開身體，叫做「浮領」。把一小塊多餘的布收掉，領口就貼回身體。省尖指向 BP，是因為 BP 是胸部最高處，布料多餘的量就在那附近。',
      proTip: `省量 ${NECK_DART} cm 是參考值（0.5～1 cm）。更常見的做法是先用假縫試穿，再決定要收多少。如果布料有彈性或領口貼了斜布條拉緊，省量可以更小。`,
      shapes: sequence(
        [
          path('s4-dart', polygon(nd1, ndTip, nd2), 'dart', { fill: FILL_A, accent: 'amber', duration: 1.2 }),
          dot('s4-bp', bpS, '', { accent: 'slate' }),
          path('s4-ray', L(pm, bpS), 'construction', { accent: 'amber', transient: true, duration: 1.0 }),
        ],
        0.1,
        0.8,
      ),
    },
    {
      id: 'step-5-front',
      title: '前端與釦位',
      formula: `釦距 = (最下釦 − 最上釦) ÷ ${N_BTN - 1} = ${fmt(btnGap)} cm`,
      action: `釦子都在前中心線上。第一顆在 V 領尖點下 1.5 cm（${fmt(y1)} cm），最後一顆在尖角上方 4 cm（${fmt(yN)} cm），中間平分，共 ${N_BTN} 顆，釦距 ${fmt(btnGap)} cm。`,
      why: '背心的釦子等距，扣起來才平整。第一顆太靠近 V 領尖點，領口會被扯開；最後一顆太靠近下襬，尖角會翹起來。',
      proTip: '背心的最後一顆釦子常常不扣，讓前襟自然敞開，比較好坐下。所以要留一點距離，不要讓它剛好壓在尖角上。',
      shapes: sequence(
        [...buttonsAt('s5-btn', btnPts, 0.55, 0, 0.35), dimV('s5-d', gm.front.cfX - 3, y1, yN, fmt(yN - y1), k, -1)],
        0.1,
        0.6,
      ),
    },
    {
      id: 'step-6-tip',
      title: '前襟尖角與下襬',
      formula: `尖角：前端往下 ${TIP} cm；前襟與下襬的夾角約 ${fmt(ang, 0)}°`,
      action: `脇邊的下襬在腰圍線下 ${HEM_SIDE} cm（${fmt(hemY)} cm）。前端的下襬再往下 ${TIP} cm 做尖點，從脇邊下襬點直線連到尖點。尖角約 ${fmt(ang, 0)}°。後片下襬是水平線。`,
      why: '尖角是背心的特色，也讓前襟看起來比較修長。尖角太深（角度太小），前襟會翹起來或被坐扁；太淺（角度太大），看起來又不像尖角。要讓角度「剛剛好」，眼睛看起來平衡。',
      proTip: `用虛線比較：尖 3 cm 太平、尖 8 cm 太尖。本課用 ${TIP} cm，是常用的參考值。尖角是設計值，可以換成圓角或平的。`,
      shapes: sequence(
        [
          path('s6-alt1', L(...altTip(3)), 'construction', { accent: 'indigo', transient: true, duration: 0.8 }),
          path('s6-alt2', L(...altTip(8)), 'construction', { accent: 'amber', transient: true, duration: 0.8 }),
          path('s6-hem-f', L(...hemF), 'structure', { accent: 'indigo', strokeWidth: 1.2, duration: 1.2 }),
          path('s6-hem-b', L(hemSideB, cbHem), 'structure', { accent: 'indigo', duration: 1.0 }),
          text('s6-ang', pt(E - 2.5, tipY - 1.2), `${fmt(ang, 0)}°`, { anchor: 'end', accent: 'amber', weight: 'semibold', delay: 1.4 }),
          dimV('s6-tip', E + 1.8, hemY, tipY, `${TIP}`, k, 1),
        ],
        0.1,
        0.7,
      ),
    },
    {
      id: 'step-7-waist',
      title: '腰部收身：腰褶與脇邊',
      formula: `總收量 = 身寬 − (W/2 + 3) = ${fmt(T)} cm，依 a14 b15 c11 d35 e18 f7 分配`,
      action: `背心要合身，腰部要收。收的總量是 ${fmt(T)} cm，照原型的比例分開：前片兩個腰褶 ${fmt(wa.width)} cm 和 ${fmt(wb.width)} cm（a、b，一個在 BP 正下方）、後片兩個腰褶 ${fmt(wd.width)} cm 和 ${fmt(we.width)} cm（d、e）、脇邊每片收 ${fmt(dSide / 2)} cm、後中心收 ${fmt(dCB)} cm。脇邊從腋下點經過腰部收進去的點，再往下畫到下襬。`,
      why: '人體胸圍比腰圍大，如果衣服的腰部和胸圍一樣寬，穿起來會像一個直筒，腰部有多餘的布。把多的量用褶子和脇邊、後中心收掉，衣服才會貼著腰線。比例照原型來，每一處收得不會太多，也不會有任何一邊吃力。',
      proTip: `收太多腰會緊到呼吸不順，腰圍至少要有 3 cm 以上的鬆份（原型已含）。後腰有調節帶，所以後面可以收得比較貼。`,
      shapes: sequence(
        [
          ...frontDarts.map((d, i) => path(`s7-fd${i}`, L(...d), 'dart', { fill: FILL_A, accent: 'amber', duration: 1.0 })),
          ...backDarts.map((d, i) => path(`s7-bd${i}`, L(...d), 'dart', { fill: FILL_A, accent: 'amber', duration: 1.0 })),
          path('s7-side-b', L(...sideB), 'structure', { accent: 'indigo', duration: 1.2 }),
          path('s7-side-f', L(...sideF), 'structure', { accent: 'indigo', duration: 1.2 }),
          path('s7-cb', L(g.A, cbBust, cbWaist, cbHem), 'structure', { accent: 'indigo', duration: 1.2 }),
          path('s7-wl', L(pt(-2, WL), pt(E + 2, WL)), 'construction', { accent: 'indigo', transient: true, duration: 0.8 }),
        ],
        0.1,
        0.6,
      ),
    },
    {
      id: 'step-8-belt',
      title: '後腰調節帶',
      formula: `腰帶寬 ${STRAP_W} cm；帶扣側 = 後腰寬 + 3，穿孔側 = 後腰寬 + 10`,
      action: `後片的腰圍線上，畫一條寬 ${STRAP_W} cm 的帶子位置（腰圍線上下各 1.5 cm）。帶子的兩端縫在脇邊，中間分成兩條，用帶扣調整鬆緊。後腰寬是 ${fmt(wBack)} cm，帶扣側長 ${fmt(strap1)} cm，穿孔側長 ${fmt(strap2)} cm，各裁一條。`,
      why: '腰圍會因為穿的衣服多寡、吃飽與否而有變化，背心常用後腰調節帶來微調。穿孔側比後腰寬多出 10 cm，是給帶扣調整用的長度。帶扣側只要比後腰寬長一點，能縫進脇邊即可。',
      proTip: '腰帶的長度是設計值，要看帶扣的尺寸和調節範圍。長度越長，可調整的範圍越大。腰帶縫在脇邊的縫份裡，所以記得兩端要多留縫份。',
      shapes: sequence(
        [
          path('s8-strap-pos', `${L(...strapRect(strapPos[0].x, strapPos[0].y, wBack))} Z`, 'structure', { accent: 'amber', fill: FILL_A, duration: 1.2 }),
          dimH('s8-w', cbWaist.x, waistSideB.x, WL + 3, fmt(wBack), k, { offset: { dx: 0, dy: 1.3 * k } }),
          closed('s8-p1', strapRect(sx, sy1, strap1), { accent: 'indigo', fill: FILL_I, duration: 1.2 }),
          closed('s8-p2', strapRect(sx, sy2, strap2), { accent: 'indigo', fill: FILL_I, duration: 1.2 }),
          text('s8-t1', pt(sx + strap1 + 1.5, sy1 + STRAP_W / 2 + 0.6), `帶扣側 ${fmt(strap1)}`, { anchor: 'start', accent: 'slate', weight: 'semibold' }),
          text('s8-t2', pt(sx + strap2 + 1.5, sy2 + STRAP_W / 2 + 0.6), `穿孔側 ${fmt(strap2)}`, { anchor: 'start', accent: 'slate', weight: 'semibold' }),
        ],
        0.1,
        0.7,
      ),
    },
    {
      id: 'step-9-check',
      title: '檢查縫線長度',
      formula: '縫在一起的邊，長度一樣（或知道差多少）',
      action: `脇邊：後片 ${fmt(sideLenB)} cm、前片 ${fmt(sideLenF)} cm。肩線：後肩比前肩長 ${fmt(b.shoulderEase)} cm（吃勢）。V 領線 ${fmt(vLen)} cm、後領圍 ${fmt(len(gm.back.neck))} cm，領口的貼邊或包邊條用這兩個長度（含 V 領省後縮短 ${NECK_DART} cm）。後中心：腰部收 ${fmt(dCB)} cm，兩片縫起來。`,
      why: '背心沒有袖子，要檢查的縫線就只有脇邊、肩線、後中心和領口、袖襱的包邊。前後脇邊長度一樣，縫起來才不會一邊多一邊少。領口和袖襱要用包邊或貼邊處理，長度要先量好。',
      proTip: '袖襱和領口常用斜布條包邊，包邊條要稍微拉緊，不要拉長。袖襱長度可以用皮尺立起來量。',
      shapes: sequence(
        [
          path('s9-side-b', L(...sideB), 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true, duration: 1 }),
          path('s9-side-f', L(...sideF), 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true, duration: 1 }),
          path('s9-sh-b', L(...gm.back.shoulder), 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true, duration: 0.8 }),
          path('s9-sh-f', L(...gm.front.shoulder), 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true, duration: 0.8 }),
          path('s9-vee', L(snpF, vPt), 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true, duration: 0.8 }),
        ],
        0.1,
        0.5,
      ),
    },
    {
      id: 'step-10-final',
      title: '完成：所有裁片',
      formula: '前片 ×2、後片 ×2、帶扣側 ×1、穿孔側 ×1（面布）；裡布照面布另裁',
      action: '把每一片的外框描一次，標上名字和片數。後中心有縫，所以後片是左右各一片。前片左右各一片。背心通常有裡布，裡布的紙型和面布一樣，只是領口、袖襱、下襬的縫份處理不同。',
      why: '背心的裁片很少，但每一片都要貼合。裁片名稱和片數寫清楚，才不會少裁。布紋線平行於前中心線和後中心線；後腰帶的布紋沿長邊。',
      proTip: '縫份一般 1 cm。領口、袖襱如果用面布裡布「對縫翻出」的做法，縫份要修窄（0.7 cm）並打牙口。',
      shapes: [
        path('s10-front', `${L(...frontOut)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.2 }),
        path('s10-back', `${L(...backOut)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 1.6, duration: 2.2 }),
        path('s10-nd', polygon(nd1, ndTip, nd2), 'dart', { fill: FILL_A, accent: 'amber', delay: 3.6 }),
        ...frontDarts.map((d, i) => path(`s10-fd${i}`, L(...d), 'dart', { fill: FILL_A, accent: 'amber', delay: 3.7 })),
        ...backDarts.map((d, i) => path(`s10-bd${i}`, L(...d), 'dart', { fill: FILL_A, accent: 'amber', delay: 3.8 })),
        path('s10-s1', `${L(...strapRect(sx, sy1, strap1))} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 4.0, duration: 0.8 }),
        path('s10-s2', `${L(...strapRect(sx, sy2, strap2))} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 4.4, duration: 0.8 }),
        ...pieceLabel('s10-l1', pt((UB.x + dCB) / 2 - 1, g.bustLineY + 8.5), '後片', k, '×2（左右各一）', 5.0),
        ...pieceLabel('s10-l2', pt((UF.x + E) / 2, g.bustLineY + 8.5), '前片', k, '×2（左右各一）', 5.1),
        ...pieceLabel('s10-l3', pt(strap1 + 9, sy1 + 2.8), '帶扣側 ×1', k, undefined, 5.2),
        ...pieceLabel('s10-l4', pt(strap2 + 9, sy2 + 2.8), '穿孔側 ×1', k, undefined, 5.3),
      ],
    },
  ]);

  void DASH;
  void point;
  return {
    viewBox,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '成品胸圍', formula: 'B + 12 + 4 × 1', value: `${fmt(p.B + 16)} cm` },
      { label: '總收腰量', formula: '身寬 − (W/2 + 3)', value: `${fmt(T)} cm` },
      { label: 'V 領線長', formula: 'SNP 到尖點', value: `${fmt(vLen)} cm` },
      { label: '前襟尖角', formula: `下襬再往下 ${TIP} cm`, value: `${fmt(ang, 0)}°` },
    ],
    base: gm.base,
    steps,
  };
}

const lesson: LessonModule = { id: '7-6', paramKeys: ['B', 'BL', 'W'], build };
export default lesson;
