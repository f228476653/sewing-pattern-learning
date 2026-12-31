import type { LessonModule, PatternDraft } from '../types/pattern';
import { DASH, L, computeBodiceGeometry, dim, fmt, path, point, pt, text } from './kit';
import {
  bandOutline,
  grainArrow,
  makeBand,
  neckMeasureShapes,
  notchMark,
  numberSteps,
  polyLength,
  polyPath,
  sequence,
  shiftPts,
  viewBoxFrom,
} from './_unit6a';

/**
 * 6-5 翻領：領座 + 領面連在一起，沿翻折線折下來
 */
const STAND = 2.5; // 領座高（參考值）
const FALL_EXTRA = 1; // 領面比領座多（參考值 0.5～1）
const FALL = STAND + FALL_EXTRA; // 領面寬（後中心）
const FALL_F = FALL + 0.5; // 前端的領面寬
const DROP = 2; // 領圍線前端下垂量（參考值）
const Y0 = 17;

function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const g = computeBodiceGeometry(params);
  const { shapes: measure, info } = neckMeasureShapes(g, 's1');
  const N = info.total;
  const Nb = info.back;

  const mk = (drop: number, hB: number, hF: number) =>
    makeBand({ len: N, rise: drop, hBack: hB, hFront: hF, centreOnCollarSide: false, collarUp: true });
  const outer = mk(DROP, STAND + FALL, STAND + FALL_F);
  const fold = mk(DROP, STAND, STAND);
  const seamP = shiftPts(outer.seam, 0, Y0);
  const outerP = shiftPts(outer.edge, 0, Y0);
  const foldP = shiftPts(fold.edge, 0, Y0);
  const outline = bandOutline(outer, { dy: Y0, roundFront: 1.5 });
  const endS = seamP[seamP.length - 1];
  const endO = outerP[outerP.length - 1];
  const endF = foldP[foldP.length - 1];
  const snp = pt(outer.seamAt(Nb).x, outer.seamAt(Nb).y + Y0);
  const flatDrop = mk(0, STAND + FALL, STAND + FALL_F);
  const flatP = shiftPts(flatDrop.edge, 0, Y0);
  const bigDrop = mk(4.5, STAND + FALL, STAND + FALL_F);
  const bigSeam = shiftPts(bigDrop.seam, 0, Y0);
  const bigEdge = shiftPts(bigDrop.edge, 0, Y0);

  // 剖面小圖（右側）：放大 1.5 倍的示意圖
  const K = 1.5;
  const Ox = N + 6;
  const Oy = Y0;
  const P0 = pt(Ox, Oy);
  const Fp = pt(Ox + 0.4 * K, Oy - STAND * K);
  const dirFall = pt(0.5, 0.866);
  const E1 = pt(Fp.x + dirFall.x * FALL * K, Fp.y + dirFall.y * FALL * K);
  const E0 = pt(Fp.x + dirFall.x * STAND * K, Fp.y + dirFall.y * STAND * K);

  const viewBox = viewBoxFrom([pt(-4, -6), pt(N + 19, Y0 + 5)], 1.5);

  const steps = numberSteps([
    {
      id: 'step-1-measure',
      title: '先量前後領圍',
      formula: `領圍長 = ${fmt(info.back)} + ${fmt(info.front)}`,
      action: `沿衣身領圍線量：後領圍 ${fmt(info.back)} cm，前領圍 ${fmt(info.front)} cm，合計 ${fmt(N)} cm。翻領的領圍線就是這個長度。`,
      why: '翻領是一片連在一起的領子：靠近脖子的一段站起來（領座），再沿著一條折線翻下來（領面）。它縫在衣身領圍上，所以領圍線要和衣身領圍一樣長。',
      proTip: '翻領又叫「一片領」。和 6-6 的襯衫領不同，襯衫領的領座和領面是兩片分開的。',
      shapes: measure,
    },
    {
      id: 'step-2-base',
      title: '基準線和肩線位置',
      formula: `基準線 = ${fmt(N)} cm；SNP 離後中心 ${fmt(Nb)} cm`,
      action: `畫一條水平線，長 ${fmt(N)} cm。左端是後中心，右端是前中心。從後中心量 ${fmt(Nb)} cm，標出 SNP。後中心往上畫一條垂直線。`,
      why: '先把領圍長和肩線的位置放好，後面所有的弧線都以這條線為準。領子是一條長條，沒有基準線，後面的弧線和高度就沒有依據，很容易畫歪。',
      proTip: '習慣把後中心放左邊、前中心放右邊。',
      shapes: sequence(
        [
          path('s2-base', L(pt(0, Y0), pt(N, Y0)), 'construction', { accent: 'indigo', dashArray: DASH, duration: 1.2 }),
          path('s2-cb', L(pt(0, Y0), pt(0, Y0 - STAND - FALL - 1)), 'construction', { accent: 'indigo', dashArray: DASH, duration: 0.8 }),
          point('s2-p0', pt(0, Y0), '後中心', { labelOffset: { dx: -0.6, dy: 1.6 }, anchor: 'end' }),
          point('s2-p1', pt(N, Y0), '前中心', { labelOffset: { dx: 0.4, dy: 1.6 } }),
          point('s2-snp', pt(Nb, Y0), 'SNP', { labelOffset: { dx: 0, dy: 1.7 }, accent: 'amber' }),
        ],
        0.1,
        0.7,
      ),
    },
    {
      id: 'step-3-heights',
      title: '決定領座高和領面寬',
      formula: `領座 ${STAND} cm；領面 = 領座 + ${FALL_EXTRA} = ${fmt(FALL)} cm`,
      action: `在後中心的垂直線上，從基準線往上量 ${STAND} cm，這是領座高，做記號當翻折線的位置。再往上量 ${fmt(FALL)} cm，這是領面寬。後中心全高 ${fmt(STAND + FALL)} cm。`,
      why: `翻下來的領面要蓋住領座和領子縫在衣身上的縫線，所以領面一定要比領座寬。差 ${FALL_EXTRA} cm（0.5～1 cm）是常用的參考值。領面如果只和領座一樣寬，折下來剛好對齊，縫線就會露在外面。`,
      proTip: '領座太高，會頂到脖子和下巴；太低，領子站不起來。2.5 cm 是常見的參考值，可以依領型調整。',
      shapes: sequence(
        [
          dim('s3-d1', pt(0, Y0), pt(0, Y0 - STAND), `領座 ${STAND}`, { orientation: 'vertical', accent: 'amber', offset: { dx: -1.4, dy: 0 } }),
          dim('s3-d2', pt(0, Y0 - STAND), pt(0, Y0 - STAND - FALL), `領面 ${fmt(FALL)}`, { orientation: 'vertical', accent: 'amber', offset: { dx: -1.4, dy: 0 } }),
          point('s3-fold', pt(0, Y0 - STAND), '', { accent: 'amber' }),
          point('s3-top', pt(0, Y0 - STAND - FALL), '', { accent: 'amber' }),
        ],
        0.1,
        0.9,
      ),
    },
    {
      id: 'step-4-seam',
      title: '領圍線畫成向下彎的弧線',
      formula: `前端下垂 ${DROP} cm（參考值 1.5～3 cm）`,
      action: `在前端往下 ${DROP} cm 做記號，把後中心到這個記號畫成圓順的弧線，弧線長還是 ${fmt(N)} cm。注意這個彎的方向，和立領相反。`,
      why: '立領的領圍線往上彎，領子往內收、貼緊脖子。翻領的領圍線往下彎，領子上面比下面長，會往外散開，才有辦法翻下來攤在肩膀上。彎得越多，領子越平；彎得越少，領子越直立。',
      proTip: '這就是「領圍線弧度控制領子站或躺」的道理。想要領子站高一點，下垂量就少一點；想要它服貼躺平，下垂量就多一點。',
      shapes: sequence(
        [
          dim('s4-drop', pt(endS.x, Y0), endS, `${DROP}`, { orientation: 'vertical', accent: 'amber', offset: { dx: 1.2, dy: 0 } }),
          path('s4-seam', polyPath(seamP), 'structure', { accent: 'indigo', strokeWidth: 1.2, duration: 1.8 }),
        ],
        0.1,
        0.8,
      ),
    },
    {
      id: 'step-5-fold',
      title: '畫翻折線',
      formula: `翻折線 = 領圍線往上 ${STAND} cm（平行）`,
      action: `從領圍線往上 ${STAND} cm 的地方，畫一條和領圍線同方向的弧線，這就是翻折線。領子會沿著這條線折下來。後中心和前端都要量垂直距離，不要只往上量。`,
      why: '翻折線是領座和領面的分界。它和領圍線平行，領座的高度才會從後到前一樣；它的形狀會決定領子折下來順不順。',
      proTip: '用紙實際折折看：沿著翻折線折下去，領面不應該有皺紋或翹起。如果有，表示領圍線的弧度或翻折線的位置要再修。',
      shapes: sequence(
        [
          path('s5-fold', polyPath(foldP), 'construction', { accent: 'amber', dashArray: DASH, duration: 1.8 }),
          text('s5-t', pt(N / 2, endF.y - 1.2 - 3), '翻折線', { anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 1.8 }),
        ],
        0,
        0,
      ),
    },
    {
      id: 'step-6-outer',
      title: '畫領外緣',
      formula: `後中心 ${fmt(STAND + FALL)} cm、前端 ${fmt(STAND + FALL_F)} cm`,
      action: `後中心從基準線往上 ${fmt(STAND + FALL)} cm，前端往上 ${fmt(STAND + FALL_F)} cm（領面在前面再寬 0.5 cm，翻下來比較不容易翹），垂直於領圍線量。把兩點連成弧線，這就是領外緣。`,
      why: '領面前端稍微寬一點，翻下來蓋在前襟上，視覺比較平衡。外緣是向下彎的弧線，長度比領圍線長很多，這份多出來的長度，翻折後就變成翻下來的領面。',
      proTip: '領外緣是領子最顯眼的邊緣，畫完用手指沿線摸一遍，不能有凹凸或折角。',
      shapes: sequence(
        [
          path('s6-cb', L(seamP[0], outerP[0]), 'structure', { accent: 'indigo', duration: 0.6 }),
          path('s6-edge', polyPath(outerP), 'structure', { accent: 'indigo', strokeWidth: 1.2, delay: 0.6, duration: 1.8 }),
          path('s6-front', L(endS, endO), 'structure', { accent: 'indigo', delay: 2.2, duration: 0.6 }),
        ],
        0,
        0,
      ),
    },
    {
      id: 'step-7-corner',
      title: '修前端的圓角',
      formula: '前端兩角修圓，半徑約 1.5 cm',
      action: '前端的外角修成圓角，半徑約 1.5 cm。下面和領圍線相交的角也稍微修圓。左右兩片用同一個形板描，才會對稱。',
      why: '前端是領子翻下來後最顯眼的地方，圓角比較柔和，也比較不容易因為翻折而翹起來。',
      proTip: '如果想做成尖角（像襯衫領），就不要修圓；但尖角的設計要在 6-6 才會用到。',
      shapes: [path('s7-outline', polyPath(outline, true), 'structure', { accent: 'indigo', strokeWidth: 1.2, fill: 'rgba(79, 70, 229, 0.08)', duration: 2.2 })],
    },
    {
      id: 'step-8-check',
      title: '量三條線的長度',
      formula: `領圍線 ${fmt(outer.seamLen)}；翻折線 ${fmt(polyLength(fold.edge))}；外緣 ${fmt(outer.edgeLen)}`,
      action: `量領圍線：${fmt(outer.seamLen)} cm，要等於衣身領圍。量翻折線：${fmt(polyLength(fold.edge))} cm。量領外緣：${fmt(outer.edgeLen)} cm。由下而上，三條線一條比一條長。`,
      why: '翻折線比領圍線稍長，領座就會稍微往外傾斜，不會勒脖子。外緣更長，翻下來的領面才有足夠的長度蓋住領座和肩膀，不會緊繃。',
      proTip: '如果三條長度差很大，領子翻下來會鬆垮，要減少領圍線的下垂量。差太小，領面會被拉得緊緊的，翹起來。',
      shapes: sequence(
        [
          path('s8-seam', polyPath(seamP), 'structure', { transient: true, accent: 'amber', strokeWidth: 1.4, duration: 1.0 }),
          path('s8-fold', polyPath(foldP), 'structure', { transient: true, accent: 'amber', strokeWidth: 1.4, delay: 1.1, duration: 1.0 }),
          path('s8-outer', polyPath(outerP), 'structure', { transient: true, accent: 'amber', strokeWidth: 1.4, delay: 2.2, duration: 1.0 }),
          text('s8-t1', pt(N / 2, Y0 + 2.0), `領圍線 ${fmt(outer.seamLen)}`, { anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 0.8 }),
          text('s8-t2', pt(N / 2, endF.y - 3.2), `翻折線 ${fmt(polyLength(fold.edge))}`, { anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 1.9 }),
          text('s8-t3', pt(N / 2, endO.y - 2.6), `外緣 ${fmt(outer.edgeLen)}`, { anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 3.0 }),
        ],
        0,
        0,
      ),
    },
    {
      id: 'step-9-section',
      title: '側面看：領面為什麼要比領座寬',
      formula: `領面 ${fmt(FALL)} cm > 領座 ${STAND} cm`,
      action: `看右邊的側面示意圖。領座從縫線往上站起來，到翻折線轉彎，領面再往下折。領面比領座寬 ${FALL_EXTRA} cm，折下來剛好蓋過縫線；如果一樣寬，縫線就會從領面下面露出來。`,
      why: '翻領穿在身上時，後面的領圍縫線是看得到的位置。領面多出來的寬度，就是用來蓋住這條縫線的「餘量」。',
      proTip: '布料厚時，折線處會佔用一點空間，領面要再多留 0.2～0.3 cm。薄布則剛好。',
      shapes: sequence(
        [
          path('s9-body', L(pt(Ox + 6, Oy + 1.6), P0), 'structure', { accent: 'indigo', duration: 0.8 }),
          path('s9-neck', L(P0, pt(Ox - 0.8, Oy - 7)), 'construction', { accent: 'indigo', dashArray: DASH, duration: 0.8 }),
          path('s9-stand', L(P0, Fp), 'structure', { accent: 'indigo', strokeWidth: 1.3, duration: 0.8 }),
          path('s9-fall', L(Fp, E1), 'structure', { accent: 'indigo', strokeWidth: 1.3, duration: 0.8 }),
          path('s9-bad', L(Fp, E0), 'construction', { accent: 'amber', dashArray: DASH, duration: 0.8 }),
          point('s9-seam', P0, '縫線', { labelOffset: { dx: -0.6, dy: 1.6 }, anchor: 'end', accent: 'amber' }),
          text('s9-t1', pt(Fp.x + 0.8, Fp.y - 0.9), '翻折線', { anchor: 'start', accent: 'slate', weight: 'semibold' }),
          text('s9-t2', pt(E1.x + 0.6, E1.y + 1.8), '領面蓋過縫線', { anchor: 'middle', accent: 'indigo', weight: 'semibold' }),
          text('s9-t3', pt(E0.x + 1.0, E0.y - 0.6), '一樣寬會露縫線', { anchor: 'start', accent: 'amber', weight: 'semibold' }),
        ],
        0.1,
        0.7,
      ),
    },
    {
      id: 'step-10-compare',
      title: '比較：領圍線弧度對領子的影響',
      formula: '下垂 0：領子站直；下垂 4.5 cm：領子躺平',
      action: `比較三條線。領圍線下垂 0（水平）時，領外緣只有 ${fmt(flatDrop.edgeLen)} cm，領子會站得很直；下垂 ${DROP} cm 是剛畫的，外緣 ${fmt(outer.edgeLen)} cm；下垂 4.5 cm，外緣 ${fmt(bigDrop.edgeLen)} cm，領子會躺平在肩膀上。`,
      why: '領圍線越彎，外緣和領圍線的長度差越大，領面就越有餘裕往外攤開，翻下來越平。反過來，差越小，領面被領圍線拉住，就會站起來。',
      proTip: '這是一個很實用的調整：領子翻下來太翹，就加一點下垂量；領子太塌，就減一點。每次改 0.5 cm，再用紙試折。',
      shapes: [
        path('s10-flat', polyPath(flatP), 'construction', { transient: true, accent: 'indigo', dashArray: DASH, duration: 1.0 }),
        path('s10-big1', polyPath(bigSeam), 'construction', { transient: true, accent: 'amber', dashArray: DASH, delay: 1.0, duration: 1.2 }),
        path('s10-big2', polyPath(bigEdge), 'construction', { transient: true, accent: 'amber', dashArray: DASH, delay: 1.0, duration: 1.2 }),
        text('s10-t0', pt(N + 0.5, flatP[flatP.length - 1].y - 0.5), '下垂 0', { anchor: 'start', accent: 'slate', delay: 0.6 }),
        text('s10-t4', pt(bigEdge[bigEdge.length - 1].x + 0.5, bigEdge[bigEdge.length - 1].y), '下垂 4.5', { anchor: 'start', accent: 'amber', delay: 2.0 }),
        path('s10-mid', polyPath(outline, true), 'structure', { accent: 'indigo', delay: 2.4, duration: 1.0 }),
      ],
    },
    {
      id: 'step-11-finish',
      title: '完成：翻領的領片',
      formula: '標上後中心、布紋、肩剪口、翻折線',
      action: `描出完成的領片外框。標上後中心，布紋線和後中心平行。在 SNP 做剪口，再在翻折線的兩端各做一個小記號，之後折領子時對準。領圍線 ${fmt(N)} cm。`,
      why: '剪口讓領子縫上衣身時前後不歪。翻折線記號讓你燙折時折得準，左右兩邊折痕才會對稱。',
      proTip: '翻領通常要裁兩層（領面和領裡），領裡可以比領面小 0.2 cm，翻折後內層才不會露出來。這是常見的做法，可以依布料厚度調整。',
      shapes: [
        path('s11-outline', polyPath(outline, true), 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.2 }),
        path('s11-fold', polyPath(foldP), 'construction', { accent: 'amber', dashArray: DASH, delay: 2.0, duration: 1.0 }),
        notchMark('s11-notch', snp, pt(0, 1), 0.9, 2.2),
        text('s11-cb', pt(-1.0, Y0 - (STAND + FALL) / 2), '後中心', { anchor: 'end', accent: 'slate', weight: 'semibold', delay: 2.4 }),
        ...grainArrow('s11-grain', pt(2.6, Y0 - 0.8), pt(2.6, Y0 - STAND - FALL + 0.8), { delay: 2.6, label: '布紋' }),
        text('s11-name', pt(N / 2, Y0 - 10.5), '翻領', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 3.0 }),
      ],
    },
  ]);

  return {
    viewBox,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '領圍線長', formula: '後領圍 + 前領圍', value: `${fmt(N)} cm` },
      { label: '領座高（參考）', formula: '2.5～3 cm', value: `${STAND} cm` },
      { label: '領面寬（參考）', formula: '領座 + 0.5～1', value: `${fmt(FALL)} cm` },
      { label: '前端下垂（參考）', formula: '1.5～3 cm', value: `${DROP} cm` },
    ],
    steps,
  };
}

const lesson: LessonModule = { id: '6-5', paramKeys: ['B', 'BL', 'W'], build };
export default lesson;
