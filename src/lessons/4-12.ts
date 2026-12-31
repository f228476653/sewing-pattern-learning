import type { LessonModule, PatternDraft } from '../types/pattern';
import {
  DASH,
  DASH_FINE,
  L,
  computeBodiceGeometry,
  dim,
  dist,
  fmt,
  lerp,
  path,
  point,
  pt,
  rightAngle,
  rotateAround,
  sloperUnderlay,
  text,
  type Pt,
} from './kit';
import {
  AMBER_FILL,
  INDIGO_FILL,
  crossY,
  frontModel,
  joinPolys,
  pathOf,
  revPoly,
  rotPoly,
  shiftPoly,
  splitAtLen,
} from './_unit4b';

/**
 * 4-12 胸襠：橫向剪接線（胸育克），把胸褶轉到剪接線上
 */
function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const g = computeBodiceGeometry(params);
  const { BP, G, sideX, bodyWidth: TW } = g;
  const WL = params.BL;
  const fm = frontModel(g);
  const th = fm.closeDeg;
  const rot = (p: Pt): Pt => rotateAround(p, BP, -th); // 逆時針：關閉胸褶
  const Gu = g.bustDartUpper;

  // 胸襠線的高度：袖襱貼著胸寬線（最靠內、線條最垂直）的位置再往下 2 cm（設計值）
  const touchY = g.frontArmholeUpper[0].p1.y;
  const BELOW = 2;
  const Ys = touchY + BELOW;
  const hit = crossY(fm.armUpper, Ys)!;
  const Ap = hit.pt;
  const R = pt(TW, Ys);
  const Q = pt(BP.x, Ys); // 新褶的位置：BP 正上方
  const [armTop, armBot] = splitAtLen(fm.armUpper, hit.s);

  // 要轉動的那一片（在胸襠線下方、Q–BP 線左邊、上褶線上方）
  const sectorBefore = joinPolys([BP, Q, Ap], armBot);
  const sectorAfter = rotPoly(sectorBefore, BP, -th);
  const Qr = rot(Q);
  const Apr = rot(Ap);
  const armBotRot = rotPoly(armBot, BP, -th);
  const gapW = dist(Q, Qr);
  const mid = lerp(Q, Qr, 0.5);
  const tip = lerp(BP, mid, 3 / dist(BP, mid));

  // 上襠長度與下片上緣長度（褶子縫好後）
  const lenYoke = dist(R, Ap);
  const lenLow = dist(R, Q) + dist(Qr, Apr);

  // 兩片外框
  const yoke = joinPolys(fm.neck, [g.FNP, R, Ap], revPoly(armTop), revPoly(fm.shoulder));
  const lower = joinPolys(
    [R, Q, tip, Qr, Apr],
    armBotRot,
    fm.armLower,
    [pt(sideX, WL), pt(TW, WL)],
  );
  const SEP = 5;
  const yokeSep = shiftPoly(yoke, 0, -SEP);

  // 袖襱在胸襠線上的切線（畫直角用）
  const minX = sideX - 8;
  const minY = g.frontTopY - 4 - SEP;
  const width = TW - minX + 9;
  const k = width / 63;

  return {
    viewBox: { minX, minY, width, height: WL - minY + 5 },
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '胸襠線位置', formula: '袖襱貼胸寬線處往下（設計值）', value: `${BELOW} cm` },
      { label: '胸襠線離 BP', formula: '垂直距離', value: `${fmt(BP.y - Ys)} cm` },
      { label: '胸褶角度', formula: 'B/4 − 2.5', value: `${fmt(th)}°` },
      { label: '新褶口（胸襠線上）', formula: '角度不變、離 BP 較遠', value: `${fmt(gapW)} cm` },
      { label: '胸襠下緣長 ＝ 下片上緣長', formula: '褶子縫好後', value: `${fmt(lenYoke)} cm` },
    ],
    base: sloperUnderlay(g, { part: 'front' }),
    steps: [
      {
        id: 'step-1-what',
        stepNumber: 1,
        title: '什麼是胸襠',
        formula: '胸襠 = 前胸上方的橫向剪接片',
        action: `胸襠（也叫胸育克）是前胸上面一塊橫向的布片，下面再接另一片衣身。原型的胸褶開在袖襱上，角度是 ${fmt(th)}°。這一課要把它移到胸襠的接縫線上。`,
        why: '胸褶的作用是讓布包住胸部。胸襠線是一條橫的接縫，褶子藏在這條縫裡，衣服表面看不到褶子，卻同樣有立體感。襯衫、牛仔外套和許多洋裝都有胸襠。',
        proTip: '胸襠是上方一塊平的片子，下片可以直接縫、也可以抽褶。抽褶的做法在後面的步驟會看到。',
        shapes: [
          path('s1-dart', L(G, BP, Gu), 'dart', { accent: 'amber', duration: 1.0, fill: AMBER_FILL }),
          text('s1-angle', pt(BP.x - 8.4, BP.y - 7.6), `${fmt(th)}°`, { anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 1.0 }),
        ],
      },
      {
        id: 'step-2-line',
        stepNumber: 2,
        title: '畫胸襠線',
        formula: `胸襠線：水平線，袖襱貼胸寬線處再往下 ${BELOW} cm`,
        action: `在前中心線上取 R 點，高度和袖襱上的 Ap 點一樣，畫一條水平線連起來。Ap 在袖襱貼著胸寬線的位置往下 ${BELOW} cm。這條線離 BP 約 ${fmt(BP.y - Ys)} cm，在胸褶上褶線端點的上方。`,
        why: '胸襠線要放在胸褶的上方，褶子才有地方轉過去。袖襱貼胸寬線的位置，線條最直、最垂直，從這裡附近橫切，兩條線接近直角，縫起來袖襱才順。',
        proTip: `${BELOW} cm 和胸襠的高度都是常用的參考值。想要胸襠高一點或低一點都可以，但不要低過胸褶的上褶線端點，否則褶子會被切在線的下方。`,
        shapes: [
          path('s2-line', L(R, Ap), 'construction', { accent: 'indigo', dashArray: DASH, duration: 1.3 }),
          point('s2-r', R, 'R', { labelOffset: { dx: 0.7, dy: 0.1 }, anchor: 'start', delay: 0.2 }),
          point('s2-ap', Ap, 'Ap', { labelOffset: { dx: -0.7, dy: -0.4 }, anchor: 'end', delay: 1.1 }),
          dim('s2-dim', pt(TW + 1.8, Ys), pt(TW + 1.8, BP.y), `${fmt(BP.y - Ys)}`, {
            orientation: 'vertical',
            offset: { dx: 1.2 * k, dy: 0 },
            accent: 'amber',
            delay: 1.5,
          }),
        ],
      },
      {
        id: 'step-3-angle',
        stepNumber: 3,
        title: '胸襠線和袖襱要接近直角',
        formula: '胸襠線 ⊥ 袖襱（約 90°）',
        action: '在 Ap 點檢查：胸襠線和袖襱的夾角要接近 90°。這裡袖襱幾乎是垂直的，所以水平的胸襠線剛好垂直相交，不需要修改。',
        why: '袖襱是要接袖子的。如果胸襠線斜斜地撞上袖襱，兩片縫好後袖襱會出現一個轉折，袖子接上去就會不平順。接近直角時，兩片的袖襱接在一起剛好連成一條順的線。',
        proTip: '如果款式需要斜的胸襠線（例如 V 字形），在靠近袖襱的 3 cm 內還是要把線畫回垂直相交，再轉成斜線。',
        shapes: [
          path('s3-ra', rightAngle(Ap.x, Ap.y, 1, -1, 1.0), 'dimension', { isSymbol: true, duration: 0.8 }),
          path('s3-tan', L(pt(Ap.x, Ap.y - 3.2), pt(Ap.x, Ap.y + 3.2)), 'construction', {
            transient: true,
            accent: 'amber',
            dashArray: DASH_FINE,
            delay: 0.4,
            duration: 0.8,
          }),
          text('s3-t', pt(Ap.x - 1.0, Ap.y - 4.2), '約 90°', { anchor: 'end', accent: 'amber', weight: 'semibold', delay: 1.0 }),
        ],
      },
      {
        id: 'step-4-move',
        stepNumber: 4,
        title: '定出新褶的位置',
        formula: '新褶線：BP → 胸襠線（垂直向上）',
        action: `從 BP 垂直往上畫線，交胸襠線在 Q 點。BP 到 Q 就是新褶子的中心線，褶子會開在胸襠線上、離前中心線 ${fmt(TW - BP.x)} cm 的地方。`,
        why: 'BP 是胸部最高的點，褶子永遠以它為中心。垂直向上畫，新褶口會在胸部正上方，包住胸部的方向最自然。',
        proTip: '新褶不一定要在 BP 正上方，往領圍或袖襱偏都可以，只是偏得越多，褶線越斜。初學者先用垂直線練習。',
        shapes: [
          path('s4-line', L(BP, Q), 'construction', { accent: 'indigo', dashArray: DASH, duration: 1.0 }),
          point('s4-q', Q, 'Q', { labelOffset: { dx: 0, dy: -0.9 }, delay: 0.9 }),
        ],
      },
      {
        id: 'step-5-piece',
        stepNumber: 5,
        title: '找出要轉動的那一片',
        formula: '範圍：上褶線 ～ Q–BP 線之間，胸襠線以下',
        action: '看塗色的這一片：它夾在上褶線和新褶線 Q–BP 之間，上緣是胸襠線的一段，左邊是袖襱的一小段。轉它，用 BP 當圓心。',
        why: '上褶線轉到下褶線，褶子就關起來。這一片就是褶子上面那塊布，它轉過去，缺口就留在新褶線的位置。',
        proTip: '這一片很小，實際操作時用手壓住 BP，轉動時要小心，別讓它滑動。',
        shapes: [
          path('s5-piece', pathOf(sectorBefore, true), 'dart', { transient: true, accent: 'indigo', duration: 1.5, fill: INDIGO_FILL }),
          text('s5-pivot', pt(BP.x + 0.8, BP.y + 1.9), '圓心 BP', { anchor: 'start', accent: 'amber', weight: 'semibold', delay: 1.2 }),
        ],
      },
      {
        id: 'step-6-rotate',
        stepNumber: 6,
        title: '逆時針轉動，關起胸褶',
        formula: `轉動角度 = 胸褶角度 ${fmt(th)}°`,
        action: `壓住 BP，把這一片逆時針轉 ${fmt(th)}°，上褶線貼上下褶線，袖襱上的褶子關起來了。胸襠線被轉成 Qʹ，和原來的 Q 之間張開一個缺口，寬約 ${fmt(gapW)} cm。`,
        why: '這次轉的方向和 3-2 相反，因為新褶在上方。原則不變：關掉多少角度，新的地方就打開多少角度。缺口的寬度只和它離 BP 的距離有關，離得越遠越寬。',
        proTip: '轉完看一下袖襱：上段的 Ap 到下褶線的弧線，現在接上原本下段的袖襱，要是順順的一條線。',
        shapes: [
          path('s6-piece', pathOf(sectorAfter, true), 'dart', {
            transient: true,
            accent: 'indigo',
            duration: 2.2,
            fill: INDIGO_FILL,
            motion: { kind: 'rotate', cx: BP.x, cy: BP.y, fromDeg: th },
          }),
          point('s6-qr', Qr, 'Qʹ', { labelOffset: { dx: -0.5, dy: -0.9 }, delay: 2.6 }),
          dim('s6-gap', Qr, Q, `${fmt(gapW)}`, { offset: { dx: 0, dy: -1.5 * k }, accent: 'amber', delay: 3.0 }),
        ],
      },
      {
        id: 'step-7-dart',
        stepNumber: 7,
        title: '描出新褶，褶尖退 3 cm',
        formula: '褶尖 = 離 BP 3 cm（常用參考值）',
        action: '把 Q、Qʹ 兩條褶線描出來，再把褶尖從 BP 沿著褶中心線往上退 3 cm，改成連到新的褶尖。袖襱改成一條連續的弧線。',
        why: '褶尖車到 BP 的話，胸部最高點會被車出一個尖角，穿起來不自然。後退一點，讓布在胸前保持圓順。',
        proTip: '褶尖後退的距離看胸型和布料，一般 2～3 cm，胸部豐滿或布料厚時可以到 4 cm。',
        shapes: [
          path('s7-armhole', pathOf(joinPolys([Apr], armBotRot, fm.armLower)), 'structure', {
            accent: 'indigo',
            duration: 1.2,
          }),
          path('s7-dart', pathOf([Q, tip, Qr], true), 'dart', { accent: 'amber', delay: 1.0, duration: 1.2, fill: AMBER_FILL }),
          point('s7-tip', tip, '褶尖', { labelOffset: { dx: 1.0, dy: 0.2 }, anchor: 'start', delay: 2.0 }),
        ],
      },
      {
        id: 'step-8-gather',
        stepNumber: 8,
        title: '變化：把褶子改成抽褶',
        formula: '下片上緣 = 胸襠下緣 + 缺口量',
        action: `也可以不車褶子，把缺口留著，改成抽褶：下片上緣的長度是胸襠下緣 ${fmt(lenYoke)} cm 再加缺口 ${fmt(gapW)} cm，共 ${fmt(lenYoke + gapW)} cm，縫合時把多的 ${fmt(gapW)} cm 均勻抽縮進去。`,
        why: '抽褶是把褶子的量分散成許多小皺褶，看起來比較柔和。缺口的量就是胸部需要的立體量，只是改用抽褶來收，而不是一條集中的褶子。',
        proTip: '想要更蓬一點，把下片沿著垂直線剪開、再平行展開加量，多展開的量就是額外的抽褶量。常見的抽褶量是接縫長度的 1.3～1.5 倍，視布料厚薄調整。',
        shapes: [
          path('s8-top', pathOf([R, Q, Qr, Apr]), 'structure', { transient: true, accent: 'amber', duration: 1.6 }),
          text('s8-t', pt(Q.x - 2.5, Ys - 1.6), `抽褶量 ${fmt(gapW)}`, { anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 1.4 }),
        ],
      },
      {
        id: 'step-9-finish',
        stepNumber: 9,
        title: '完成：胸襠與前下片',
        formula: '檢查：胸襠下緣 = 下片上緣（褶子縫好後）',
        action: `描出兩片的外框。胸襠沒有褶子；前下片的上緣有一個褶子。檢查：胸襠下緣是 ${fmt(lenYoke)} cm，前下片上緣縫好褶子後是 ${fmt(lenLow)} cm，兩條一樣長。`,
        why: '兩片縫在一起，縫合的邊一定要一樣長。這裡用旋轉法做，轉動不會改變長度，所以天生就相等。如果自己重畫，一定要再量一次。',
        proTip: '在胸襠線上做對合記號：前中心、新褶的兩條褶線、袖襱的接點。縫合時對記號，褶子才會落在正確的位置。腰褶這一課沒有畫，後面的派內爾線會處理。',
        shapes: [
          path('s9-yoke', pathOf(yokeSep, true), 'structure', {
            accent: 'indigo',
            strokeWidth: 1.4,
            duration: 2.0,
            motion: { kind: 'translate', fromDx: 0, fromDy: SEP },
          }),
          path('s9-lower', pathOf(lower, true), 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 0.5, duration: 2.4 }),
          text('s9-ly', pt((Ap.x + TW) / 2 + 1, Ys - SEP - 2.6), '胸襠', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 2.6 }),
          text('s9-ll', pt(BP.x + 3, BP.y + 9), '前下片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 2.8 }),
        ],
      },
    ],
  };
}

const lesson: LessonModule = { id: '4-12', paramKeys: ['B', 'BL'], build };
export default lesson;
