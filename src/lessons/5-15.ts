import type { LessonModule, PatternDraft } from '../types/pattern';
import {
  DASH,
  L,
  arc,
  computeBodiceGeometry,
  dim,
  fmt,
  path,
  point,
  polygon,
  pt,
  sloperUnderlay,
  text,
  withDefaults,
  type Pt,
} from './kit';
import { FILL_AMBER, FILL_PIECE, grainLine, kimonoOutlineD, kimonoPair, notchMark } from './_unit5b';

/**
 * 5-15 袖下襠：連身袖腋下加一片菱形襠布。
 * 後片畫連身袖（袖線 30°、腋下點在胸圍線上、不修圓角），
 * 在腋下點 U 往袖口方向、往下各量 a，缺口三角形和前片的缺口拼起來就是菱形襠布。
 */
function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const g = computeBodiceGeometry(params);
  const P = withDefaults(params);
  const SL = P.SL;
  const WL = params.BL;

  // 設計值（常用參考值）
  const alpha = 30;
  const cuff = 12;
  const a = 10; // 襠布每邊長度

  const { back } = kimonoPair(g, SL, { alpha, cuff, drop: 0, corner: 0 });
  const U = back.Pu;
  const toCuff = { x: (back.C2.x - U.x) / back.underLen, y: (back.C2.y - U.y) / back.underLen };
  const phi = back.wedgeDeg; // U 的缺口角
  const half = (phi * Math.PI) / 360;
  const M1 = pt(U.x + toCuff.x * a, U.y + toCuff.y * a);
  const M2 = pt(U.x, U.y + a);
  const longD = 2 * a * Math.cos(half);
  const shortD = 2 * a * Math.sin(half);
  const dgs = (aa: number) => ({ l: 2 * aa * Math.cos(half), s: 2 * aa * Math.sin(half) });

  // 襠布擺在右下方
  const h1max = 12 * Math.cos(half);
  const gy = Math.max(WL, back.C2.y) + 7 + h1max;
  const gx = 38;
  const rhombus = (cx: number, cy: number, aa: number): Pt[] => {
    const hh = aa * Math.cos(half);
    const ww = aa * Math.sin(half);
    return [pt(cx, cy - hh), pt(cx + ww, cy), pt(cx, cy + hh), pt(cx - ww, cy)];
  };
  const gus = rhombus(gx, gy, a);
  const [Pt_, G1, Pb_, G2] = gus; // 上、右(M1)、下、左(M2)

  const minX = -7;
  const maxX = back.C1.x + 8;
  const minY = Math.min(g.backSNP.y, 0) - 7;
  const maxY = gy + h1max + 7;
  const k = (maxX - minX) / 63;
  const angU = (Math.atan2(toCuff.y, toCuff.x) * 180) / Math.PI;

  const outline = kimonoOutlineD(g, back, (p) => p, 3);

  return {
    viewBox: { minX, minY, width: maxX - minX, height: maxY - minY },
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '袖線角度', formula: '設計值', value: `${alpha}°` },
      { label: '腋下缺口角 φ', formula: '袖下線與脇邊線的夾角', value: `${fmt(phi)}°` },
      { label: '襠布每邊 a', formula: '設計值', value: `${fmt(a)} cm` },
      { label: '襠布長對角線', formula: '2a × cos(φ/2)', value: `${fmt(longD)} cm` },
      { label: '襠布短對角線', formula: '2a × sin(φ/2)', value: `${fmt(shortD)} cm` },
    ],
    base: sloperUnderlay(g, { part: 'back', labels: false }),
    steps: [
      // === 1 ===
      {
        id: 'step-1-base',
        stepNumber: 1,
        title: '先畫一片合身的連身袖',
        formula: `袖線 ${alpha}°；腋下點在胸圍線上；不修圓角`,
        action: `照上一課的方法畫後片連身袖，這次有三個改變：袖線改成 ${alpha}°（比較貼身）、腋下點 U 就放在胸圍線上、腋下的轉角不修圓，保留尖角。袖口每片 ${cuff} cm。畫出來的外框是這樣。`,
        why: '袖子貼身、袖線角度大的連身袖，手抬起來時腋下會被緊緊拉住，因為布不夠。這時不是靠修圓角，而是要在腋下補一塊布，叫「袖下襠」。',
        proTip: '腋下點放在胸圍線上，是為了讓襠布有位置可以放，襠布本身會把腋下的深度補回來。',
        shapes: [
          path('s1-outline', outline, 'structure', { accent: 'indigo', strokeWidth: 1.2, duration: 3.0 }),
          point('s1-u', U, 'U', { accent: 'amber', labelOffset: { dx: -0.9 * k, dy: 1.6 * k }, anchor: 'end', delay: 2.8 }),
        ],
      },
      // === 2 ===
      {
        id: 'step-2-angle',
        stepNumber: 2,
        title: '看腋下的缺口角度',
        formula: `φ ＝ 袖下線與脇邊線的夾角 ＝ ${fmt(phi)}°`,
        action: `在腋下點 U，袖下線往袖口走，脇邊線往下走，兩條線中間夾出一個缺口，角度是 ${fmt(phi)}°。襠布就是用來補這個缺口的。前片也有同樣的缺口，兩個缺口合起來，就是菱形襠布。`,
        why: '前片和後片各有一個三角形的缺口，大小一樣。把兩個三角形底邊對底邊拼起來，就是一個菱形。所以菱形襠布不是隨便畫的，它的角度要跟衣服的缺口角度一樣。',
        proTip: '袖線角度越大（越貼身），缺口角 φ 越小，菱形越窄長。袖線接近水平時，φ 接近 90°，菱形接近正方形。',
        shapes: [
          path('s2-under', L(U, pt(U.x + toCuff.x * 14, U.y + toCuff.y * 14)), 'construction', { accent: 'amber', dashArray: DASH, duration: 0.8 }),
          path('s2-side', L(U, pt(U.x, U.y + 14)), 'construction', { accent: 'amber', dashArray: DASH, delay: 0.6, duration: 0.8 }),
          path('s2-arc', arc(U, 6, angU, 90), 'construction', { accent: 'amber', delay: 1.2, duration: 0.6 }),
          text('s2-phi', pt(U.x + 4.2 * k, U.y + 8 * k), `φ ${fmt(phi)}°`, { accent: 'amber', anchor: 'middle', weight: 'semibold', delay: 1.6 }),
        ],
      },
      // === 3 ===
      {
        id: 'step-3-a',
        stepNumber: 3,
        title: '決定襠布每邊的長度 a',
        formula: `a ＝ ${fmt(a)} cm（設計值）`,
        action: `襠布的每一邊長 a。這一課取 ${fmt(a)} cm。從 U 沿袖下線往袖口量 ${fmt(a)} cm，做記號 M1。再從 U 沿脇邊線往下量 ${fmt(a)} cm，做記號 M2。M1 到 U 到 M2 這一段，先不縫合。`,
        why: 'a 決定襠布的大小，也決定不縫合的範圍有多長。a 越大，腋下的活動空間越大，但襠布越大，外觀也越明顯。',
        proTip: `a 一般取 8～12 cm，是常用的參考值。a 要小於袖下線和脇邊線的長度。這裡袖下線有 ${fmt(back.underLen)} cm，夠長。`,
        shapes: [
          path('s3-m1', L(U, M1), 'structure', { accent: 'amber', strokeWidth: 1.5, duration: 1.0 }),
          path('s3-m2', L(U, M2), 'structure', { accent: 'amber', strokeWidth: 1.5, delay: 0.9, duration: 1.0 }),
          point('s3-m1p', M1, 'M1', { accent: 'amber', labelOffset: { dx: 0.4 * k, dy: -1.0 * k }, anchor: 'middle', delay: 0.9 }),
          point('s3-m2p', M2, 'M2', { accent: 'amber', labelOffset: { dx: -0.9 * k, dy: 0.6 * k }, anchor: 'end', delay: 1.8 }),
          dim('s3-dim-m1', U, M1, `${fmt(a)}`, { orientation: 'aligned', offset: { dx: -0.8 * k, dy: -2.0 * k }, accent: 'amber', delay: 1.0 }),
          dim('s3-dim-m2', U, M2, `${fmt(a)}`, { orientation: 'vertical', offset: { dx: -1.4 * k, dy: 0 }, accent: 'amber', delay: 1.9 }),
        ],
      },
      // === 4 ===
      {
        id: 'step-4-wedge',
        stepNumber: 4,
        title: '這個三角形缺口就是襠布的一半',
        formula: '三角形 U‑M1‑M2：兩邊 a、夾角 φ',
        action: `把 M1 和 M2 連起來。三角形 U‑M1‑M2 有兩條邊是 ${fmt(a)} cm，夾角是 ${fmt(phi)}°，底邊 M1‑M2 長 ${fmt(shortD)} cm。這個三角形就是後片這一邊要補的缺口。前片有一個一樣的三角形。`,
        why: '兩邊等長的三角形，用底邊對底邊拼起來一定是菱形，四條邊一樣長。我們不用另外算襠布的形狀，只要照缺口畫就可以。',
        proTip: '如果前後片的缺口角度差一點點（1～2°），取兩者的平均值畫襠布，縫的時候用縫份吸收。',
        shapes: [
          path('s4-tri', polygon(U, M1, M2), 'dart', { accent: 'indigo', fill: FILL_PIECE, duration: 1.4 }),
          path('s4-base', L(M1, M2), 'construction', { accent: 'amber', dashArray: DASH, delay: 1.0, duration: 0.8 }),
          dim('s4-dim', M1, M2, `${fmt(shortD)}`, { orientation: 'aligned', offset: { dx: 2.0 * k, dy: 1.0 * k }, accent: 'amber', delay: 1.6 }),
        ],
      },
      // === 5 ===
      {
        id: 'step-5-gusset',
        stepNumber: 5,
        title: '畫出菱形襠布',
        formula: `長對角線 ${fmt(longD)}、短對角線 ${fmt(shortD)}`,
        action: `在旁邊畫襠布。先畫一條水平短線 ${fmt(shortD)} cm，左端叫 M2、右端叫 M1。從這條線的中點，往上、往下各量 ${fmt(longD / 2)} cm，得到上下兩個頂點。四個點連起來，就是邊長 ${fmt(a)} cm 的菱形。上半是後片的缺口，下半是前片的缺口。`,
        why: '長對角線 = 2a × cos(φ/2)，短對角線 = 2a × sin(φ/2)。長對角線的長度，就是手臂抬起來時腋下多出來的布。',
        proTip: '先用硬紙板做出這個菱形，放在腋下比一比，確認大小，再用在布上。',
        shapes: [
          path('s5-rhombus', polygon(Pt_, G1, Pb_, G2), 'structure', { accent: 'indigo', strokeWidth: 1.3, fill: FILL_PIECE, duration: 2.0 }),
          path('s5-diag-s', L(G2, G1), 'construction', { accent: 'amber', dashArray: DASH, delay: 0.4, duration: 0.8 }),
          path('s5-diag-l', L(Pt_, Pb_), 'construction', { accent: 'amber', dashArray: DASH, delay: 1.2, duration: 0.8 }),
          point('s5-m1', G1, 'M1', { accent: 'amber', labelOffset: { dx: 0.8 * k, dy: 0.5 * k }, anchor: 'start', delay: 1.8 }),
          point('s5-m2', G2, 'M2', { accent: 'amber', labelOffset: { dx: -0.8 * k, dy: 0.5 * k }, anchor: 'end', delay: 1.8 }),
          point('s5-pb', Pt_, 'U（後）', { accent: 'indigo', labelOffset: { dx: 0, dy: -1.8 * k }, delay: 1.9 }),
          point('s5-pf', Pb_, 'U（前）', { accent: 'indigo', labelOffset: { dx: 0, dy: 2.6 * k }, delay: 1.9 }),
        ],
      },
      // === 6 ===
      {
        id: 'step-6-match',
        stepNumber: 6,
        title: '襠布怎麼和衣片對在一起',
        formula: '襠布兩邊 ↔ M1‑U 與 U‑M2',
        action: `後片的 M1‑U 邊縫在襠布的右上邊，U‑M2 邊縫在左上邊。襠布上方的頂點對後片的 U。前片同樣縫在下半。每一條邊都是 ${fmt(a)} cm，長度剛好一樣，所以不用吃縫。`,
        why: '襠布和衣片縫合的每一條邊都等長，所以縫起來是平的，沒有多餘的皺褶。襠布和衣片的接縫是斜的（斜紋），要小心不要拉伸。',
        proTip: '縫襠布時，在 U 點的位置車縫加固，不要超過這一點，不然衣片的角會被縫破。通常在 U 點縫份剪牙口，讓角能攤開。',
        shapes: [
          path('s6-edge1', L(U, M1), 'structure', { accent: 'amber', strokeWidth: 1.5, duration: 0.8 }),
          path('s6-edge2', L(U, M2), 'structure', { accent: 'amber', strokeWidth: 1.5, delay: 0.5, duration: 0.8 }),
          path('s6-g1', L(Pt_, G1), 'structure', { accent: 'amber', strokeWidth: 1.5, delay: 1.2, duration: 0.8 }),
          path('s6-g2', L(Pt_, G2), 'structure', { accent: 'amber', strokeWidth: 1.5, delay: 1.7, duration: 0.8 }),
          text('s6-t1', pt(U.x + 6 * k, U.y - 3.2 * k), '縫在襠布右上邊', { accent: 'amber', anchor: 'start', delay: 1.0 }),
          text('s6-t2', pt(gx + 1.0 * k, gy - h1max - 1.5 * k), '襠布', { accent: 'slate', anchor: 'middle', delay: 2.4 }),
        ],
      },
      // === 7 ===
      {
        id: 'step-7-shape',
        stepNumber: 7,
        title: '襠布大小對活動度的影響',
        formula: 'a 越大 → 長對角線越長 → 腋下多出來的布越多',
        action: `虛線是 a = 8 cm 和 a = 12 cm 的襠布。a = 8 cm 時長對角線 ${fmt(dgs(8).l)} cm；a = ${fmt(a)} cm 時 ${fmt(longD)} cm；a = 12 cm 時 ${fmt(dgs(12).l)} cm。手臂要抬得高，就用大一點的襠布；想要外觀簡潔，就用小一點的。`,
        why: '襠布的長對角線，就是手臂抬高時腋下需要多出來的長度。襠布太小，手還是抬不起來；太大，手放下時腋下會鼓一團布。',
        proTip: '運動服、舞蹈服需要大幅度抬手，襠布取大一點；一般外出服取 8～10 cm 就夠。襠布的邊長也不要超過袖下線長度的一半。',
        shapes: [
          path('s7-r8', polygon(...rhombus(gx, gy, 8)), 'construction', { accent: 'indigo', dashArray: DASH, duration: 1.2 }),
          path('s7-r12', polygon(...rhombus(gx, gy, 12)), 'construction', { accent: 'amber', dashArray: DASH, delay: 1.0, duration: 1.2 }),
          text('s7-t8', pt(gx + 8 * Math.sin(half) + 1 * k, gy - 8 * Math.cos(half) * 0.5), 'a = 8', { accent: 'indigo', anchor: 'start', delay: 1.0 }),
          text('s7-t12', pt(gx + 12 * Math.sin(half) + 1 * k, gy + 12 * Math.cos(half) * 0.5), 'a = 12', { accent: 'amber', anchor: 'start', delay: 2.0 }),
        ],
      },
      // === 8 ===
      {
        id: 'step-8-marks',
        stepNumber: 8,
        title: '標上對位記號和布紋線',
        formula: '衣片：U、M1、M2；襠布：四個頂點',
        action: `在後片的 U、M1、M2 各做一個合印。襠布的四個頂點也標上同樣的名字，縫的時候記號對記號。襠布的布紋線沿長對角線（上下方向）畫。後片的布紋線平行後中心線。`,
        why: '襠布是用斜向接縫縫在衣片上的，一旦位置對錯，整個腋下會扭曲。合印讓每個頂點都不會搞錯。',
        proTip: '襠布的布紋方向各家做法略有不同。沿長對角線是常見的做法，這樣兩條長邊都是斜紋，比較容易順著衣片的弧度縫合。',
        shapes: [
          notchMark('s8-nu', U, pt(0.7, -1), { delay: 0.2 }),
          notchMark('s8-n1', M1, pt(0.4, -1), { delay: 0.5 }),
          notchMark('s8-n2', M2, pt(-1, 0.2), { delay: 0.8 }),
          grainLine('s8-grain-b', pt(10, 10), pt(10, 30), { delay: 1.1 }),
          grainLine('s8-grain-g', pt(gx, gy - h1max * 0.55 - 1.5), pt(gx, gy + h1max * 0.55 + 1.5), { delay: 1.5 }),
          text('s8-grain-t', pt(gx + 1.2 * k, gy - 2.2 * k), '布紋線', { accent: 'amber', anchor: 'start', delay: 2.0 }),
        ],
      },
      // === 9 ===
      {
        id: 'step-9-finish',
        stepNumber: 9,
        title: '完成：連身袖衣片和襠布',
        formula: '衣片：前、後各 1；襠布 1 片（或前後各半 2 片）',
        action: `描粗衣片外框和襠布外框。衣片在 U‑M1、U‑M2 這兩段先不縫。襠布邊長 ${fmt(a)} cm，長對角線 ${fmt(longD)} cm，短對角線 ${fmt(shortD)} cm，標上布紋線和合印。前片的畫法和後片完全一樣，襠布左右各一片。`,
        why: '袖下襠讓緊身的連身袖也能把手舉高。因為腋下多了一塊菱形，手舉起來時，布料有地方可以伸展，不用硬拉整件衣服。',
        proTip: '縫製前，先用坯布做一次，穿上去舉手看看。如果還覺得緊，把 a 加大 1～2 cm 重新試。',
        shapes: [
          path('s9-outline', outline, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 3.0 }),
          path('s9-gusset', polygon(Pt_, G1, Pb_, G2), 'structure', { accent: 'indigo', strokeWidth: 1.4, fill: FILL_AMBER, delay: 2.4, duration: 1.2 }),
          text('s9-label-b', pt(16, 21), '後片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 3.0 }),
          text('s9-label-g', pt(gx + 11, gy), '袖下襠 × 2', { anchor: 'start', accent: 'slate', weight: 'semibold', delay: 3.2 }),
          notchMark('s9-nu-g', Pt_, pt(0, -1), { delay: 3.2 }),
          notchMark('s9-nu-g2', Pb_, pt(0, 1), { delay: 3.2 }),
          notchMark('s9-n1-g', G1, pt(1, 0), { delay: 3.2 }),
          notchMark('s9-n2-g', G2, pt(-1, 0), { delay: 3.2 }),
        ],
      },
    ],
  };
}

const lesson: LessonModule = {
  id: '5-15',
  paramKeys: ['B', 'BL', 'W', 'SL'],
  build,
};

export default lesson;
