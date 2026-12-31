import type { LessonModule, PatternDraft } from '../types/pattern';
import {
  DASH,
  L,
  computeBodiceGeometry,
  degToRad,
  dim,
  dist,
  fmt,
  path,
  point,
  pt,
  rotateAround,
  sloperUnderlay,
  text,
  translatePt,
  type Pt,
} from './kit';
import {
  AMBER_FILL,
  INDIGO_FILL,
  curveBetween,
  backModel,
  frontModel,
  joinPolys,
  pathOf,
  revPoly,
  rotPoly,
  viewBoxOf,
} from './_unit4b';

/**
 * 4-9 寬襬輪廓：關閉胸褶、把下襬展開成 A 字
 */
function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const g = computeBodiceGeometry(params);
  const { BP, G, sideX, sidePoint, bodyWidth: TW, bustLineY: yBL } = g;
  const WL = params.BL;
  const EXT = 18; // 腰下衣長（設計值，約臀圍線）
  const Hh = WL + EXT;
  const fm = frontModel(g);
  const th = fm.closeDeg;
  const thRad = degToRad(th);
  const rot = (p: Pt): Pt => rotateAround(p, BP, th);
  const sideLen = Hh - yBL; // 脇邊線（腋下到下襬）的長度

  // ---- 前片：要轉動的那一片（展開線以左） ----
  const H0 = pt(BP.x, Hh);
  const pieceBefore = joinPolys([BP], fm.armLower.slice(0, 1), fm.armLower, [sidePoint, pt(sideX, Hh), H0]);
  const pieceAfter = rotPoly(pieceBefore, BP, th);
  const H0r = rot(H0);
  const Pn = rot(pt(sideX, Hh)); // 新脇邊的下襬端
  const sideRot = rot(sidePoint);
  const gap = dist(H0, H0r);

  // 下襬：和前中心線垂直、和新脇邊線也垂直的圓順曲線
  const hemFront = curveBetween(pt(TW, Hh), pt(-1, 0), Pn, pt(-Math.cos(thRad), -Math.sin(thRad)), 0.34);
  const armLowerRot = rotPoly(fm.armLower, BP, th);
  const frontOutline = joinPolys(
    fm.neck,
    [g.FNP, pt(TW, Hh)],
    hemFront,
    [sideRot],
    revPoly(armLowerRot),
    revPoly(fm.armUpper),
    revPoly(fm.shoulder),
  );

  // ---- 後片：脇邊同樣向外斜 th 度，長度和前片脇邊一樣 ----
  const sdir = pt(Math.sin(thRad), Math.cos(thRad));
  const Pb = pt(sidePoint.x + sdir.x * sideLen, sidePoint.y + sdir.y * sideLen);
  const hemBack = curveBetween(pt(0, Hh), pt(1, 0), Pb, pt(Math.cos(thRad), -Math.sin(thRad)), 0.34);
  const bm = backModel(g);
  const backOutline = joinPolys(
    bm.neck,
    [g.shoulderDartLeg1, g.E, g.shoulderDartLeg2],
    bm.shoulder.slice(1),
    bm.armhole,
    [Pb],
    revPoly(hemBack),
    [g.A],
  );

  // 位置：前片整個往右移，讓兩片的下襬不要重疊
  const backMaxX = Math.max(Pb.x, sidePoint.x);
  const frontMinX = Math.min(...frontOutline.map((q) => q.x), Pn.x);
  const D = Math.ceil(backMaxX - frontMinX + 7);
  const F = (p: Pt): Pt => translatePt(p, D, 0);
  const FP = (poly: Pt[]): Pt[] => poly.map(F);

  const vb = viewBoxOf(
    [
      [pt(0, g.backSNP.y), pt(backMaxX, Hh)],
      [F(pt(frontMinX, g.frontTopY)), F(pt(TW, Hh))],
    ],
    { left: 5, right: 5, top: 5, bottom: 4 },
  );
  const k = vb.width / 63;

  return {
    viewBox: vb,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '胸褶角度（關掉的角度）', formula: 'B/4 − 2.5', value: `${fmt(g.bustDartAngle)}°` },
      { label: '脇邊向外斜', formula: '＝ 胸褶角度', value: `${fmt(th)}°` },
      { label: '下襬多出來的缺口', formula: '展開線底端的開口', value: `${fmt(gap)} cm` },
      { label: '衣長（腰下）', formula: '設計值，約到臀圍線', value: `${EXT} cm` },
      { label: '脇邊長（腋下到下襬）', formula: '前後片要一樣', value: `${fmt(sideLen)} cm` },
    ],
    base: [
      ...sloperUnderlay(g, { part: 'back', prefix: 'bb' }),
      ...sloperUnderlay(g, { part: 'front', prefix: 'bf', dx: D }),
    ],
    steps: [
      {
        id: 'step-1-idea',
        stepNumber: 1,
        title: '先看原型的胸褶',
        formula: `胸褶角度 = B/4 − 2.5 = ${fmt(g.bustDartAngle)}°`,
        action: `A 字輪廓的做法，是把前片袖襱上的胸褶關起來。這個褶子的角度是 ${fmt(th)}°，關掉以後，這 ${fmt(th)}° 的布量會跑到下襬，讓下襬自然張開。`,
        why: '胸褶是為了讓布包住胸部才存在的。A 字衣服的下襬很寬，布會從胸部直接垂下來，不貼著腰，所以不需要再用褶子把布收進去。把褶子關掉，下襬就多出同樣的量。',
        proTip: 'A 字款不收腰，所以原型的腰褶這一課先不管它。如果你想要的 A 字沒那麼大，可以只關一部分的角度，剩下的留成胸褶。',
        shapes: [
          path('s1-dart', pathOf([F(G), F(BP), F(g.bustDartUpper)]), 'dart', { accent: 'amber', duration: 1.0, fill: AMBER_FILL }),
          text('s1-angle', F(pt(BP.x - 6.5, BP.y - 7.2)), `${fmt(th)}°`, {
            anchor: 'middle',
            accent: 'amber',
            weight: 'semibold',
            delay: 1.0,
          }),
        ],
      },
      {
        id: 'step-2-extend',
        stepNumber: 2,
        title: '往下延長，定出衣長',
        formula: `衣長：腰圍線往下 ${EXT} cm（設計值）`,
        action: `把前中心線和脇邊線都垂直往下延長 ${EXT} cm，再畫一條水平線當下襬線。${EXT} cm 大約到臀圍線，這是上衣常用的參考長度，你可以依款式增減。`,
        why: '原型只到腰圍線，A 字款要有足夠的長度，才能看出下襬展開的形狀。先把長度定好，後面轉動時才知道下襬會張到哪裡。',
        proTip: '延長線一定要和腰圍線垂直。前中心線如果歪了，之後整個前片都會跟著歪。',
        shapes: [
          path('s2-cf', L(F(pt(TW, WL)), F(pt(TW, Hh))), 'construction', { accent: 'indigo', dashArray: DASH, duration: 0.8 }),
          path('s2-side', L(F(pt(sideX, WL)), F(pt(sideX, Hh))), 'construction', { accent: 'indigo', dashArray: DASH, delay: 0.6, duration: 0.8 }),
          path('s2-hem', L(F(pt(sideX, Hh)), F(pt(TW, Hh))), 'construction', { accent: 'indigo', dashArray: DASH, delay: 1.2, duration: 0.9 }),
          dim('s2-dim', F(pt(TW + 1.6, WL)), F(pt(TW + 1.6, Hh)), `${EXT}`, {
            orientation: 'vertical',
            offset: { dx: 1.2 * k, dy: 0 },
            accent: 'amber',
            delay: 1.6,
          }),
        ],
      },
      {
        id: 'step-3-slash',
        stepNumber: 3,
        title: '畫展開線：BP 垂直往下',
        formula: '展開線：BP → 下襬線（垂直）',
        action: `從 BP 垂直往下畫一條線到下襬線，交點叫 H。這條線要剪開，等一下下襬會從這裡張開。`,
        why: '展開線一定要從 BP 出發，因為胸褶是以 BP 為中心在轉的。線畫垂直，展開後下襬的缺口會在身體正中間，左右看起來比較均衡。',
        proTip: '展開線不一定要垂直，也可以斜著畫到脇邊，缺口就會偏到脇邊那一側。初學者先練垂直的。',
        shapes: [
          path('s3-slash', L(F(BP), F(H0)), 'construction', { accent: 'indigo', dashArray: DASH, duration: 1.0 }),
          point('s3-h', F(H0), 'H', { labelOffset: { dx: 0, dy: 1.2 * k }, delay: 0.9 }),
          point('s3-bp', F(BP), '', { accent: 'amber', delay: 0.1 }),
        ],
      },
      {
        id: 'step-4-piece',
        stepNumber: 4,
        title: '找出要轉動的那一片',
        formula: '轉動範圍：展開線的左邊（含袖襱下段、脇邊）',
        action: '看塗色的這一片：它是展開線左邊的整片，包含袖襱下段、腋下點、脇邊線和左邊的下襬。等一下只有這一片繞著 BP 轉，右邊的前中心那一片不動。',
        why: '胸褶的下褶線是這一片的邊。把這一片轉向上褶線，褶子就關起來。展開線把它和右邊分開，所以轉動時下襬才會被撐開。',
        proTip: '實際操作時，把原型描在另一張紙上，用錐子壓住 BP，剪開展開線，只轉左邊那一片，就能看到下襬打開。',
        shapes: [
          path('s4-piece', pathOf(pieceBefore.map(F), true), 'dart', {
            transient: true,
            accent: 'indigo',
            duration: 1.6,
            fill: INDIGO_FILL,
          }),
          text('s4-pivot', F(pt(BP.x + 0.8, BP.y + 1.8)), '圓心 BP', {
            anchor: 'start',
            accent: 'amber',
            weight: 'semibold',
            delay: 1.2,
          }),
        ],
      },
      {
        id: 'step-5-rotate',
        stepNumber: 5,
        title: '轉動這一片，關起胸褶',
        formula: `轉動角度 = 胸褶角度 ${fmt(th)}°`,
        action: `壓住 BP，把這一片順時針轉 ${fmt(th)}°，直到袖襱上的褶子完全合起來。你會看到下襬在展開線那裡張開一個缺口，寬約 ${fmt(gap)} cm。`,
        why: '關掉多少角度，下襬就張開多少角度。缺口的寬度要看離 BP 有多遠：離得越遠，同樣的角度張得越寬。所以衣長越長，下襬展開的量就越大。',
        proTip: `這個缺口 ${fmt(gap)} cm 是左右各一半的概念：整件衣服前後片加起來，下襬會比腰圍多出很多，穿起來才有擺動感。`,
        shapes: [
          path('s5-piece', pathOf(pieceAfter.map(F), true), 'dart', {
            transient: true,
            accent: 'indigo',
            duration: 2.4,
            fill: INDIGO_FILL,
            motion: { kind: 'rotate', cx: F(BP).x, cy: F(BP).y, fromDeg: -th },
          }),
          path('s5-gap', L(F(BP), F(H0), F(H0r), F(BP)), 'dart', {
            transient: true,
            accent: 'amber',
            delay: 2.6,
            duration: 0.9,
            fill: AMBER_FILL,
          }),
          dim('s5-dim', F(H0r), F(H0), `${fmt(gap)}`, {
            orientation: 'aligned',
            offset: { dx: 0, dy: 1.4 * k },
            accent: 'amber',
            delay: 3.2,
          }),
        ],
      },
      {
        id: 'step-6-side',
        stepNumber: 6,
        title: '描出新的脇邊線和袖襱',
        formula: '袖襱長度不變；脇邊長度不變',
        action: `把轉過去的脇邊線描下來：從腋下點斜向外到下襬，長度還是 ${fmt(sideLen)} cm，只是向外斜了 ${fmt(th)}°。袖襱現在是一條連續的弧線，褶子不見了。`,
        why: '我們只是把同一片布轉個方向，沒有拉長也沒有縮短，所以脇邊長度和袖襱長度都和原型一樣。這點很重要：後片的脇邊要和它縫在一起，長度必須相同。',
        proTip: '如果量出來脇邊長度變了，通常是轉動時圓心沒有壓好，或描線描歪了，回去重做比較快。',
        shapes: [
          path('s6-armhole', pathOf(FP(joinPolys(fm.armUpper, armLowerRot))), 'structure', {
            accent: 'indigo',
            duration: 1.4,
          }),
          path('s6-side', L(F(sideRot), F(Pn)), 'structure', { accent: 'indigo', delay: 1.2, duration: 1.0 }),
          point('s6-sp', F(sideRot), '', { delay: 1.4 }),
          dim('s6-dim', F(sideRot), F(Pn), `${fmt(sideLen)}`, {
            orientation: 'aligned',
            offset: { dx: -1.4 * k, dy: 0 },
            accent: 'amber',
            delay: 2.0,
          }),
        ],
      },
      {
        id: 'step-7-hem',
        stepNumber: 7,
        title: '修順下襬，轉角畫成直角',
        formula: '下襬和前中心線、脇邊線都垂直',
        action: '下襬的缺口不能留著，也不能在脇邊留一個尖角。用圓順的曲線，從前中心線的下襬角出發，一路連到脇邊的下襬端，並且讓曲線和前中心線、新脇邊線各成 90°。',
        why: 'A 字下襬的布在脇邊是斜紋，會往下垂，如果轉角是尖的，車好以後脇邊會垂成一個尖角，很難看。把角修成直角，兩片縫合後下襬才會連成圓順的一圈。',
        proTip: '修下襬時，把前後片的脇邊對合起來看，下襬曲線要在脇邊接成一條順的線。這個檢查比量長度更重要。',
        shapes: [
          path('s7-hem', pathOf(FP(hemFront)), 'structure', { accent: 'indigo', duration: 1.6 }),
          path(
            's7-ra1',
            L(F(pt(TW - 1, Hh)), F(pt(TW - 1, Hh - 1)), F(pt(TW, Hh - 1))),
            'dimension',
            { isSymbol: true, delay: 1.4 },
          ),
          path(
            's7-ra2',
            L(
              F(pt(Pn.x + Math.sin(thRad), Pn.y - Math.cos(thRad))),
              F(pt(Pn.x + Math.sin(thRad) + Math.cos(thRad), Pn.y - Math.cos(thRad) + Math.sin(thRad))),
              F(pt(Pn.x + Math.cos(thRad), Pn.y + Math.sin(thRad))),
            ),
            'dimension',
            { isSymbol: true, delay: 1.6 },
          ),
          text('s7-note', F(pt(TW - 22, Hh + 2.6)), '下襬曲線', { anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 1.8 }),
        ],
      },
      {
        id: 'step-8-back',
        stepNumber: 8,
        title: '後片：用同樣的斜度',
        formula: `後片脇邊：從腋下點向外斜 ${fmt(th)}°，長 ${fmt(sideLen)} cm`,
        action: `後片也要變成 A 字。後中心線垂直往下延長 ${EXT} cm，脇邊線從腋下點向外斜 ${fmt(th)}°，長度取 ${fmt(sideLen)} cm，和前片脇邊一樣長。最後同樣用圓順的曲線連起下襬。`,
        why: '前後片的脇邊要縫在一起，所以斜度和長度都要一樣。斜度一樣，縫起來的脇邊才是一條順順向外張開的線，不會一邊多一邊少。',
        proTip: '後片的肩褶這一課維持原型的樣子，後片的腰褶不用。後腰如果想要稍微收一點，可以另外在脇邊加一點內縮，這屬於 4-8 收腰輪廓的做法。',
        shapes: [
          path('s8-cb', L(g.A, pt(0, Hh)), 'structure', { accent: 'indigo', duration: 0.8 }),
          path('s8-side', L(sidePoint, Pb), 'structure', { accent: 'indigo', delay: 0.7, duration: 1.0 }),
          path('s8-hem', pathOf(hemBack), 'structure', { accent: 'indigo', delay: 1.6, duration: 1.4 }),
          dim('s8-dim', sidePoint, Pb, `${fmt(sideLen)}`, {
            orientation: 'aligned',
            offset: { dx: 1.6 * k, dy: 0 },
            accent: 'amber',
            delay: 2.6,
          }),
        ],
      },
      {
        id: 'step-9-finish',
        stepNumber: 9,
        title: '完成：前片與後片',
        formula: '檢查：前後脇邊等長；下襬轉角成直角',
        action: `描出完成的前片和後片外框。檢查兩件事：前後片的脇邊都是 ${fmt(sideLen)} cm；下襬在中心線和脇邊線都是直角。`,
        why: '兩片能不能順利縫合，看的就是脇邊長度和下襬的銜接。這兩個檢查通過，穿起來下襬才會平均地向外張開。',
        proTip: '實際縫製時，A 字下襬的脇邊是斜紋，布容易被拉長。車縫前可以先在脇邊車一道穩定線，或熨上一條牽條。',
        shapes: [
          path('s9-front', pathOf(FP(frontOutline), true), 'structure', {
            accent: 'indigo',
            strokeWidth: 1.4,
            duration: 3.0,
          }),
          path('s9-back', pathOf(backOutline, true), 'structure', {
            accent: 'indigo',
            strokeWidth: 1.4,
            delay: 0.6,
            duration: 3.0,
          }),
          text('s9-lf', F(pt(BP.x - 7, (WL + Hh) / 2 + 3)), '前片（A 字襬）', {
            anchor: 'middle',
            size: 'lg',
            accent: 'slate',
            weight: 'semibold',
            delay: 3.4,
          }),
          text('s9-lb', pt(16, (WL + Hh) / 2 + 3), '後片（A 字襬）', {
            anchor: 'middle',
            size: 'lg',
            accent: 'slate',
            weight: 'semibold',
            delay: 3.6,
          }),
        ],
      },
    ],
  };
}

const lesson: LessonModule = { id: '4-9', paramKeys: ['B', 'BL', 'W'], build };
export default lesson;
