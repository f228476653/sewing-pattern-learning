import type { LessonModule, PatternDraft } from '../types/pattern';
import {
  DASH,
  L,
  add,
  computeBodiceGeometry,
  dim,
  dist,
  fmt,
  mul,
  path,
  point,
  pt,
  rotateAround,
  sloperUnderlay,
  text,
  translatePt,
  unit,
  sub,
  type Pt,
} from './kit';
import {
  AMBER_FILL,
  INDIGO_FILL,
  backModel,
  backShoulderDart,
  crossY,
  frontModel,
  joinPolys,
  pathOf,
  revPoly,
  rotPoly,
  shiftPoly,
  splitAtLen,
  waistEdge,
} from './_unit4b';

/**
 * 4-13 肩襠：後肩褶藏進肩襠接縫，並把肩線前移
 */
function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const g = computeBodiceGeometry(params);
  const { sideX, bodyWidth: TW, sidePoint } = g;
  const WL = params.BL;
  const fm = frontModel(g);
  const bm = backModel(g);
  const sd = backShoulderDart(g);
  const { E, leg1, leg2 } = sd;
  const phi = sd.angle; // 把 leg2 轉到 leg1 的角度（逆時針，所以是負的）
  const rot = (p: Pt): Pt => rotateAround(p, E, phi);
  const phiAbs = Math.abs(phi);
  const FDX = 9;
  const F = (p: Pt): Pt => translatePt(p, FDX, 0);
  const FP = (poly: Pt[]): Pt[] => poly.map(F);
  const SEP = 4;
  const MV = 1.5; // 肩線前移量（常用參考值）

  // 肩襠線：水平，通過褶尖 E，從後中心線畫到袖襱
  const Ys = E.y;
  const hit = crossY(bm.armhole, Ys)!;
  const Ap = hit.pt;
  const CB = pt(0, Ys);
  const [armTop, armBot] = splitAtLen(bm.armhole, hit.s);

  // 要轉動的那一片：E → 靠袖襱的褶線 → 肩線 → 袖襱上段 → 肩襠線
  const outerBefore = joinPolys([E, leg2], [g.backSP], armTop);
  const outerAfter = rotPoly(outerBefore, E, phi);
  const SPr = rot(g.backSP);
  const Apr = rot(Ap);
  const armTopRot = rotPoly(armTop, E, phi);

  const lenYokeEdge = dist(CB, E) + dist(E, Apr);
  const shBack = dist(g.backSNP, SPr);
  const shFront = g.frontShoulderLength;
  const shBackBefore = g.backShoulderLength;

  // 肩線前移
  const dirc = unit(sub(SPr, g.backSNP));
  const nOut = pt(dirc.y, -dirc.x);
  const SNPe = add(g.backSNP, mul(nOut, MV));
  const SPe = add(SPr, mul(nOut, MV));
  const neckTrim = splitAtLen(fm.neck, MV)[1];
  const armTrim = splitAtLen(fm.armUpper, MV)[1];
  const SNPf = neckTrim[0];
  const SPf = armTrim[0];
  const shFrontNew = dist(SNPf, SPf);
  const shYokeNew = dist(SNPe, SPe);

  // 外框
  const yokeFull = joinPolys(bm.neck, [SNPe, SPe, SPr], armTopRot, [E, CB, g.A]);
  const lowerBack = joinPolys(
    [CB, Ap],
    armBot,
    [bm.sideWaist],
    waistEdge(bm.sideWaist.x, bm.fWidth, [bm.d, bm.e], WL),
    [CB],
  );
  const frontPiece = joinPolys(
    neckTrim,
    [pt(TW, WL)],
    waistEdge(TW, fm.sideWaist.x, [fm.a, fm.b], WL),
    [sidePoint],
    revPoly(fm.armLower),
    [g.BP],
    revPoly(armTrim),
    [SNPf],
  );
  const yokeSep = shiftPoly(yokeFull, 0, -SEP);

  const minX = -5;
  const minY = Math.min(g.backSNP.y, g.frontTopY) - 4 - SEP - MV;
  const width = TW + FDX + 9 - minX;
  const k = width / 63;

  return {
    viewBox: { minX, minY, width, height: WL - minY + 5 },
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '後肩褶寬', formula: 'B/32 − 0.8', value: `${fmt(g.shoulderDartWidth)} cm` },
      { label: '轉動角度（關褶）', formula: '兩條褶線的夾角', value: `${fmt(phiAbs)}°` },
      { label: '肩襠線位置', formula: '通過褶尖 E（背長 8 cm 處）', value: `${fmt(Ys)} cm` },
      { label: '後肩線長（關褶後）', formula: '應接近前肩線長', value: `${fmt(shBack)} cm` },
      { label: '前肩線長', formula: '原型', value: `${fmt(shFront)} cm` },
      { label: '肩線前移量', formula: '常用參考值', value: `${MV} cm` },
    ],
    base: [
      ...sloperUnderlay(g, { part: 'back', prefix: 'bb' }),
      ...sloperUnderlay(g, { part: 'front', prefix: 'bf', dx: FDX }),
    ],
    steps: [
      {
        id: 'step-1-look',
        stepNumber: 1,
        title: '先看後肩褶',
        formula: '後肩褶寬 = B/32 − 0.8',
        action: `原型後片肩線上有一個肩褶，褶寬 ${fmt(g.shoulderDartWidth)} cm，褶尖 E 在背中心偏袖襱側、背長下 ${fmt(Ys)} cm 的位置。這個褶子讓布服貼肩胛骨的隆起。這一課要把它藏進肩襠的接縫。`,
        why: '背部的肩胛骨是凸出來的，平面的布蓋上去，肩線外側會浮起來。肩褶把這一點多餘的量收掉。襯衫和夾克常把它藏進肩襠，表面就看不到褶子了。',
        proTip: `肩褶的兩條褶線要一樣長才能縫合。原型上畫出來的兩條可能差 0.5 cm 左右，這一課先把它們修成一樣長（每條 ${fmt(sd.legLen)} cm）。`,
        shapes: [
          path('s1-dart', L(leg1, E, leg2), 'dart', { accent: 'amber', duration: 1.0, fill: AMBER_FILL }),
          point('s1-e', E, 'E', { labelOffset: { dx: -0.7, dy: 0.7 }, anchor: 'end', delay: 0.8 }),
          text('s1-w', pt(E.x + 3.2, E.y - 2.6), `${fmt(g.shoulderDartWidth)}`, { anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 1.2 }),
        ],
      },
      {
        id: 'step-2-line',
        stepNumber: 2,
        title: '畫肩襠線，通過褶尖',
        formula: '肩襠線：水平線，通過褶尖 E',
        action: `從後中心線上，和 E 同高的地方（背長下 ${fmt(Ys)} cm）往右畫水平線，一直畫到袖襱，交在 Ap 點。這條線就是肩襠線，肩襠就是它以上的部分。`,
        why: '剪接線要通過褶尖，褶子才能被它完全吸收。如果線畫在褶尖的上方，褶尖會留在下片，肩線上還是看得到一小段褶子。',
        proTip: `${fmt(Ys)} cm 是原型褶尖的位置。你也可以把肩襠線放得更低一些（例如多 1～2 cm），只要還是水平線、並且經過褶尖附近，做法就一樣。`,
        shapes: [
          path('s2-line', L(CB, Ap), 'construction', { accent: 'indigo', dashArray: DASH, duration: 1.4 }),
          point('s2-ap', Ap, 'Ap', { labelOffset: { dx: 0.6, dy: -0.6 }, anchor: 'start', delay: 1.2 }),
          dim('s2-dim', pt(-1.6, g.A.y), pt(-1.6, Ys), `${fmt(Ys)}`, {
            orientation: 'vertical',
            offset: { dx: -1.0 * k, dy: 0 },
            accent: 'amber',
            delay: 0.4,
          }),
        ],
      },
      {
        id: 'step-3-equal',
        stepNumber: 3,
        title: '把兩條褶線修成一樣長',
        formula: '褶線 E–leg1 = E–leg2',
        action: `以 E 為圓心，讓兩條褶線一樣長，都是 ${fmt(sd.legLen)} cm，褶口寬維持 ${fmt(g.shoulderDartWidth)} cm。兩條褶線的夾角是 ${fmt(phiAbs)}°。`,
        why: '褶子縫起來，兩條褶線要完全重合，所以一定要等長。不等長的話，長的那條會多出來，肩線上會出現一個小小的凸起。',
        proTip: '修的時候用圓規最方便：針尖放在 E，畫一小段弧，兩條褶線的端點都落在這道弧上。',
        shapes: [
          path('s3-dart', L(leg1, E, leg2), 'dart', { accent: 'amber', duration: 1.0, fill: AMBER_FILL }),
          dim('s3-d1', E, leg1, `${fmt(sd.legLen)}`, { orientation: 'aligned', offset: { dx: -1.4 * k, dy: 0 }, accent: 'amber', delay: 0.8 }),
          dim('s3-d2', E, leg2, `${fmt(sd.legLen)}`, { orientation: 'aligned', offset: { dx: 1.4 * k, dy: 0 }, accent: 'amber', delay: 1.3 }),
        ],
      },
      {
        id: 'step-4-piece',
        stepNumber: 4,
        title: '找出要轉動的那一片',
        formula: '範圍：褶子靠袖襱側的那一片，肩襠線以上',
        action: '看塗色的這一片：它在褶子靠袖襱那一側，包含一段肩線、袖襱的上段，下緣是肩襠線的一段。等一下它繞著 E 轉動，肩襠線以左（靠後中心線）的部分不動。',
        why: '要關掉肩褶，就是讓靠袖襱的褶線轉向靠領圍的褶線。這一片被轉走以後，褶子就合起來，缺口則留在肩襠線上。',
        proTip: '動手做時，沿著靠袖襱的褶線和肩襠線剪開，剪到褶尖 E 留一點點不要剪斷，它就是轉動的軸。',
        shapes: [
          path('s4-piece', pathOf(outerBefore, true), 'dart', { transient: true, accent: 'indigo', duration: 1.6, fill: INDIGO_FILL }),
          text('s4-pivot', pt(E.x - 0.6, E.y + 2.0), '圓心 E', { anchor: 'end', accent: 'amber', weight: 'semibold', delay: 1.2 }),
        ],
      },
      {
        id: 'step-5-rotate',
        stepNumber: 5,
        title: '以 E 為圓心，關起肩褶',
        formula: `轉動角度 = 褶線夾角 ${fmt(phiAbs)}°（逆時針）`,
        action: `壓住 E，把這一片逆時針轉 ${fmt(phiAbs)}°，兩條褶線就重合了，肩線上的褶子消失。肩襠線的右半段也被轉起來，離開原來的位置，留下一個楔形的缺口。`,
        why: '肩線上少掉的角度，剛好跑到肩襠線上。這個缺口就是肩胛骨需要的立體量。縫合時，下片的直線邊去配肩襠有彎度的邊，布就被塑成包住肩胛骨的形狀。',
        proTip: '肩襠線是直的，但關褶之後，肩襠右半段是斜的。縫合時要對記號慢慢縫，不要把斜的那邊拉直。',
        shapes: [
          path('s5-piece', pathOf(outerAfter, true), 'dart', {
            transient: true,
            accent: 'indigo',
            duration: 2.2,
            fill: INDIGO_FILL,
            motion: { kind: 'rotate', cx: E.x, cy: E.y, fromDeg: -phi },
          }),
          path('s5-gap', L(E, Ap, Apr, E), 'dart', { transient: true, accent: 'amber', delay: 2.5, duration: 0.8, fill: AMBER_FILL }),
          point('s5-apr', Apr, 'Apʹ', { labelOffset: { dx: 0.7, dy: -0.7 }, anchor: 'start', delay: 3.0 }),
        ],
      },
      {
        id: 'step-6-redraw',
        stepNumber: 6,
        title: '修順肩線，描出肩襠下緣',
        formula: '肩襠下緣 = 下片上緣',
        action: `把肩線畫成一條直線，從後 SNP 連到轉過去的 SP。再描出肩襠的下緣：從後中心線到 E，再到 Apʹ。它的長度是 ${fmt(lenYokeEdge)} cm，和後身片的上緣（後中心線到 Ap）一樣長。`,
        why: '肩線關褶之後，原本的折線需要修成一條順的直線。肩襠下緣和後身片上緣是要縫在一起的邊，所以長度必須相同。旋轉不會改變長度，所以兩邊天生就相等。',
        proTip: '轉動後，肩襠的袖襱和後身片的袖襱會在 Ap 附近各有一個端點，兩點沒有重合。這是正常的，縫好之後它們會接在一起。縫完要攤開檢查一次袖襱弧線順不順。',
        shapes: [
          path('s6-shoulder', L(g.backSNP, SPr), 'structure', { accent: 'indigo', duration: 1.0 }),
          path('s6-arm', pathOf(armTopRot), 'structure', { accent: 'indigo', delay: 0.8, duration: 1.0 }),
          path('s6-edge', L(CB, E, Apr), 'structure', { accent: 'amber', delay: 1.6, duration: 1.2 }),
          dim('s6-dim', CB, E, `${fmt(dist(CB, E))}`, { offset: { dx: 0, dy: -1.6 * k }, accent: 'amber', delay: 2.4 }),
          dim('s6-dim2', E, Apr, `${fmt(dist(E, Apr))}`, { orientation: 'aligned', offset: { dx: 0, dy: -1.8 * k }, accent: 'amber', delay: 2.8 }),
        ],
      },
      {
        id: 'step-7-shoulder',
        stepNumber: 7,
        title: '檢查肩線長度',
        formula: '後肩線（關褶後）≈ 前肩線',
        action: `量一量：後肩線原本 ${fmt(shBackBefore)} cm，關掉 ${fmt(g.shoulderDartWidth)} cm 的褶子以後是 ${fmt(shBack)} cm；前肩線是 ${fmt(shFront)} cm。兩者差 ${fmt(Math.abs(shBack - shFront))} cm，幾乎一樣。`,
        why: '前後肩線要縫在一起。原型的後肩線本來就比前肩線多出一個肩褶的寬度，這個多出來的量，正是用肩褶收掉的。把肩褶關起來，前後肩線就剛好等長。',
        proTip: '如果差超過 0.3 cm，可以用吃勢（把較長的一邊稍微縮縫）處理，不要硬把線改短。',
        shapes: [
          dim('s7-back', g.backSNP, SPr, `${fmt(shBack)}`, { orientation: 'aligned', offset: { dx: 0, dy: -1.6 * k }, accent: 'amber' }),
          dim('s7-front', F(g.frontSNP), F(g.frontSP), `${fmt(shFront)}`, { orientation: 'aligned', offset: { dx: 0, dy: -1.6 * k }, accent: 'amber', delay: 0.6 }),
        ],
      },
      {
        id: 'step-8-shift',
        stepNumber: 8,
        title: '肩線前移：讓肩襠蓋過肩頭',
        formula: `新肩縫：肩線往前平移 ${MV} cm（常用參考值）`,
        action: `襯衫常把肩襠加寬，蓋過肩頭，讓肩縫落到前面一點。前片：把肩線平行往下移 ${MV} cm，前肩線變成 ${fmt(shFrontNew)} cm。後肩襠：在肩線外側加一條寬 ${MV} cm 的帶子，肩線變成 ${fmt(shYokeNew)} cm。兩邊要一樣長。`,
        why: '人的肩頭並不是水平的，肩縫放在正中央，穿久了容易被手臂的重量往後拉。把肩縫往前移一點，縫線落在肩頭稍微靠前的位置，衣服比較貼肩，也不會往後滑。',
        proTip: `${MV} cm 是常用的參考值，各家做法略有不同。前移之後，前領圍和前袖襱各自少了一小段，記得量一次領圍和袖襱的長度有沒有變。`,
        shapes: [
          path('s8-front-line', L(F(SNPf), F(SPf)), 'structure', { accent: 'indigo', duration: 1.2 }),
          path('s8-strip', pathOf([g.backSNP, SNPe, SPe, SPr], true), 'dart', { accent: 'amber', delay: 1.0, duration: 1.2, fill: AMBER_FILL }),
          dim('s8-mv', g.backSNP, SNPe, `${MV}`, { orientation: 'aligned', offset: { dx: -2.2 * k, dy: 0 }, accent: 'amber', delay: 2.0 }),
          text('s8-eq', pt(sideX + FDX / 2 - 1, g.backSNP.y - 4.2), `前肩 ${fmt(shFrontNew)} ≈ 肩襠 ${fmt(shYokeNew)}`, {
            anchor: 'middle',
            accent: 'amber',
            weight: 'semibold',
            delay: 2.4,
          }),
        ],
      },
      {
        id: 'step-9-finish',
        stepNumber: 9,
        title: '完成：後肩襠、後身片、前片',
        formula: '三片：後肩襠、後身片、前片',
        action: '把三片分別描出外框。後肩襠沒有褶子，肩線蓋過肩頭；後身片的上緣是直線，下面有腰褶；前片的肩線往前移了。',
        why: '肩襠讓後片少一條縫線上的褶子，外觀乾淨，肩胛骨的立體量藏在肩襠接縫裡。肩線前移則改善了合肩度，衣服不會往後滑。',
        proTip: '縫合順序：先把肩襠的下緣和後身片的上緣縫好，再接前片的肩線，最後處理袖襱。縫份記得加在肩襠線上。',
        shapes: [
          path('s9-yoke', pathOf(yokeSep, true), 'structure', {
            accent: 'indigo',
            strokeWidth: 1.4,
            duration: 2.0,
            motion: { kind: 'translate', fromDx: 0, fromDy: SEP },
          }),
          path('s9-back', pathOf(lowerBack, true), 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 0.5, duration: 2.0 }),
          path('s9-front', pathOf(FP(frontPiece), true), 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 1.0, duration: 2.2 }),
          text('s9-t1', pt(4.5, Ys - SEP - 2.2), '後肩襠', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 2.6 }),
          text('s9-t2', pt(4.4, (Ys + WL) / 2 + 1), '後身片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 2.8 }),
          text('s9-t3', F(pt((g.BP.x + TW) / 2 + 1, g.BP.y + 6)), '前片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 3.0 }),
        ],
      },
    ],
  };
}

const lesson: LessonModule = { id: '4-13', paramKeys: ['B', 'BL', 'W'], build };
export default lesson;
