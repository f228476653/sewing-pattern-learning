import type { LessonModule, PatternDraft } from '../types/pattern';
import { DASH, L, computeBodiceGeometry, dim, fmt, path, point, pt, text } from './kit';
import {
  bandOutline,
  grainArrow,
  leanAngleDeg,
  makeBand,
  neckMeasureShapes,
  notchMark,
  numberSteps,
  polyPath,
  sequence,
  shiftPts,
  viewBoxFrom,
} from './_unit6a';

/**
 * 6-3 立領：領圍線是弧線，領片才會貼著脖子站起來
 */
const H_BACK = 3; // 後中心領高（參考值）
const H_FRONT = 2.5; // 前端領高（參考值）
const RISE = 2.5; // 前端上揚量（參考值）
const Y0 = 17; // 領片基準線的 y

function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const g = computeBodiceGeometry(params);
  const { shapes: measure, info } = neckMeasureShapes(g, 's1');
  const N = info.total;
  const Nb = info.back;

  const mk = (rise: number, hF = H_FRONT) =>
    makeBand({ len: N, rise, hBack: H_BACK, hFront: hF, centreOnCollarSide: true, collarUp: true });
  const band = mk(RISE);
  const straight = mk(0, H_BACK);
  const closer = mk(5);
  const at = (b: ReturnType<typeof mk>) => ({
    seam: shiftPts(b.seam, 0, Y0),
    edge: shiftPts(b.edge, 0, Y0),
  });
  const B = at(band);
  const S = at(straight);
  const C = at(closer);
  const endS = B.seam[B.seam.length - 1];
  const endE = B.edge[B.edge.length - 1];
  const lean = leanAngleDeg(band.seamLen, band.edgeLen, (H_BACK + H_FRONT) / 2);
  const outline = bandOutline(band, { dy: Y0, roundFront: 0.8 });
  const snp = pt(band.seamAt(Nb).x, band.seamAt(Nb).y + Y0);

  const viewBox = viewBoxFrom([pt(-4, -6), pt(Math.max(N, 24) + 3, Y0 + 5)], 1.5);

  const steps = numberSteps([
    {
      id: 'step-1-measure',
      title: '先量前後領圍',
      formula: `領圍長 = 後領圍 + 前領圍 = ${fmt(info.back)} + ${fmt(info.front)}`,
      action: `用軟尺立起來，沿著衣身領圍線量。後領圍是 ${fmt(info.back)} cm，前領圍是 ${fmt(info.front)} cm，加起來 ${fmt(N)} cm。這就是立領要縫上去的長度。`,
      why: '領子縫在衣身的領圍上，所以領圍線一定要和衣身領圍一樣長。太短領子會勒脖子、衣身起皺；太長領子會鬆垮不貼。',
      proTip: '軟尺要沿著線立起來量，才量得到彎曲的長度。如果領圍線改過（例如開大），要量改過以後的那一條。這裡只量半邊（後中心到前中心）。',
      shapes: measure,
    },
    {
      id: 'step-2-baseline',
      title: '畫一條基準線，長度 = 領圍長',
      formula: `基準線 = ${fmt(N)} cm`,
      action: `在下面空白處畫一條水平線，長 ${fmt(N)} cm。左端是後中心，右端是前中心。在左端垂直往上畫一條線，這是領子的後中心邊。`,
      why: '領片是一條細長的布，要先決定它有多長，再決定它的形狀。基準線代表「還沒彎的領圍線」。',
      proTip: '畫領子時習慣把後中心放左邊、前中心放右邊，這樣和看衣服背面轉到前面的方向一致，不容易畫反。',
      shapes: sequence(
        [
          path('s2-base', L(pt(0, Y0), pt(N, Y0)), 'construction', { accent: 'indigo', dashArray: DASH, duration: 1.4 }),
          path('s2-cb', L(pt(0, Y0), pt(0, Y0 - H_BACK - 1)), 'construction', { accent: 'indigo', dashArray: DASH, duration: 0.8 }),
          point('s2-p0', pt(0, Y0), '後中心', { labelOffset: { dx: -0.6, dy: 1.6 }, anchor: 'end' }),
          point('s2-p1', pt(N, Y0), '前中心', { labelOffset: { dx: 0.4, dy: 1.6 } }),
          dim('s2-dim', pt(0, Y0), pt(N, Y0), `${fmt(N)}`, { accent: 'amber', offset: { dx: 0, dy: 1.6 } }),
        ],
        0.1,
        0.7,
      ),
    },
    {
      id: 'step-3-snp',
      title: '標出肩線的位置',
      formula: `SNP 離後中心 = 後領圍 ${fmt(Nb)} cm`,
      action: `從後中心沿基準線量 ${fmt(Nb)} cm，做記號 SNP。這一點之前是後領圍，之後是前領圍。後面會在這裡做剪口，縫合時對準衣身的肩線。`,
      why: '領子是一整條，但衣身分成前後兩片。肩線的位置要在領子上標出來，縫的時候兩邊才對得準，不會一邊多、一邊少。',
      proTip: '這個記號先留著，最後一步要變成剪口。很多初學者忘了做，縫的時候領子就歪向一邊。',
      shapes: sequence(
        [
          point('s3-snp', pt(Nb, Y0), 'SNP', { labelOffset: { dx: 0, dy: -0.9 }, accent: 'amber' }),
          dim('s3-db', pt(0, Y0), pt(Nb, Y0), `後 ${fmt(info.back)}`, { accent: 'amber', offset: { dx: 0, dy: 1.6 } }),
          dim('s3-df', pt(Nb, Y0), pt(N, Y0), `前 ${fmt(info.front)}`, { accent: 'amber', offset: { dx: 0, dy: 3.6 } }),
        ],
        0.1,
        0.8,
      ),
    },
    {
      id: 'step-4-straight',
      title: '先試試最簡單的長方形',
      formula: '上揚 0 = 長方形 = 直筒',
      action: `如果直接畫成長方形，長 ${fmt(N)} cm、高 ${H_BACK} cm，圍起來就是一個直筒。直筒的領子，上緣和下緣一樣長，會直直往上，離脖子很遠。`,
      why: '人的脖子是下粗上細的圓錐。直筒只和脖子底部貼合，越往上越鬆，看起來就會像一個圈圈套在脖子上，領口會空空的。',
      proTip: '直筒不是不能用。有些款式故意要寬鬆、外張的立領（例如中式立領的鬆版），就會用接近直筒的畫法。',
      shapes: sequence(
        [
          path('s4-rect', polyPath([pt(0, Y0), pt(N, Y0), pt(N, Y0 - H_BACK), pt(0, Y0 - H_BACK)], true), 'construction', {
            transient: true,
            accent: 'indigo',
            dashArray: DASH,
            fill: 'rgba(79, 70, 229, 0.08)',
            duration: 1.8,
          }),
          text('s4-t', pt(N / 2, Y0 - H_BACK - 1.0), '直筒：不貼頸', { anchor: 'middle', accent: 'amber', weight: 'semibold' }),
        ],
        0,
        1.4,
      ),
    },
    {
      id: 'step-5-rise',
      title: '前端往上揚，領圍線變成弧線',
      formula: `前端上揚 ${RISE} cm（參考值 1.5～3 cm）`,
      action: `在前中心那一端，垂直往上量 ${RISE} cm 做記號。再把後中心到這個記號畫成一條圓順的弧線，弧線的長度還是 ${fmt(N)} cm。後中心那一頭保持水平。`,
      why: '前端上揚，領圍線就變成一條向上彎的弧線，領片就成了圓錐的一段：下緣長、上緣短，才包得住下粗上細的脖子。上揚越多，領子越貼頸。',
      proTip: '上揚量是設計值：想要貼頸就多一點（3 cm 左右），想要鬆一點就少一點（1.5 cm）。注意弧線是彎的，所以前端的記號會比基準線的終點稍微靠左一點，這是正常的。',
      shapes: sequence(
        [
          dim('s5-rise', pt(endS.x, Y0), endS, `${RISE}`, { orientation: 'vertical', accent: 'amber', offset: { dx: 1.2, dy: 0 } }),
          path('s5-seam', polyPath(B.seam), 'structure', { accent: 'indigo', strokeWidth: 1.2, duration: 1.8 }),
        ],
        0.1,
        0.8,
      ),
    },
    {
      id: 'step-6-top',
      title: '畫領上緣，量出領高',
      formula: `後中心高 ${H_BACK} cm、前端高 ${H_FRONT} cm`,
      action: `在後中心往上 ${H_BACK} cm 做記號。在前端，垂直於領圍線往上 ${H_FRONT} cm 做記號。把兩個記號連成和領圍線同方向的弧線，就是領上緣。`,
      why: '領高越高，領子越容易頂到下巴。前端比後面低 0.5 cm，是為了轉頭、低頭時不被領子頂到，穿起來比較舒服。',
      proTip: `領高 ${H_BACK} cm 是常用的參考值（2.5～4 cm 都常見）。高領口的款式可以更高，但越高越要多上揚，否則領子頂在脖子上不舒服。`,
      shapes: sequence(
        [
          path('s6-cb', L(B.seam[0], B.edge[0]), 'structure', { accent: 'indigo', duration: 0.6 }),
          path('s6-edge', polyPath(B.edge), 'structure', { accent: 'indigo', strokeWidth: 1.2, delay: 0.6, duration: 1.8 }),
          path('s6-front', L(endS, endE), 'structure', { accent: 'indigo', delay: 2.2, duration: 0.6 }),
          dim('s6-d1', B.seam[0], B.edge[0], `${H_BACK}`, { orientation: 'vertical', accent: 'amber', offset: { dx: -1.2, dy: 0 }, delay: 0.4 }),
          dim('s6-d2', endS, endE, `${H_FRONT}`, { orientation: 'vertical', accent: 'amber', offset: { dx: 1.2, dy: 0 }, delay: 2.4 }),
        ],
        0,
        0,
      ),
    },
    {
      id: 'step-7-check',
      title: '量一量：上緣比下緣短',
      formula: `下緣 ${fmt(band.seamLen)} cm、上緣 ${fmt(band.edgeLen)} cm`,
      action: `量領圍線，長度是 ${fmt(band.seamLen)} cm，等於衣身領圍。量領上緣，只有 ${fmt(band.edgeLen)} cm，短了 ${fmt(band.seamLen - band.edgeLen)} cm。這個差，讓領子往脖子的方向傾斜約 ${fmt(lean)}°。`,
      why: '上緣比下緣短，領子上面就收進去了，剛好貼住脖子。這個傾斜角是我們用幾何算出來的近似值：把領子當作圓錐的一段，用上下緣的長度差除以圓周率，得到半徑的差，再除以領高。',
      proTip: '傾斜角越大，領子越貼頸；角度太大，領子會緊勒脖子。穿起來覺得太緊時，先檢查是不是上揚做太多了。',
      shapes: sequence(
        [
          path('s7-seam', polyPath(B.seam), 'structure', { transient: true, accent: 'amber', strokeWidth: 1.4, duration: 1.2 }),
          path('s7-edge', polyPath(B.edge), 'structure', { transient: true, accent: 'amber', strokeWidth: 1.4, delay: 1.4, duration: 1.2 }),
          text('s7-t1', pt(N / 2, Y0 + 1.8), `下緣 ${fmt(band.seamLen)}`, { anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 1.0 }),
          text('s7-t2', pt(N / 2, Y0 - 6.2), `上緣 ${fmt(band.edgeLen)}`, { anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 2.4 }),
        ],
        0,
        0,
      ),
    },
    {
      id: 'step-8-corner',
      title: '修前端的角',
      formula: '前端兩個角修成小圓角',
      action: '前中心那一端有兩個直角，把它修成半徑約 0.8 cm 的小圓角，手摸起來不刺。後中心那邊維持直角，因為它會連在一起或對折裁。',
      why: '前端是最常碰到下巴和皮膚的地方，尖角會刺，也容易磨損、起毛邊。小圓角車起來好看，翻出來也比較平整。',
      proTip: '如果前端要釦上釦子（需要重疊的前端），會留 1.5 cm 左右的持出，那是下一課「帶領」的內容。這一課的立領前端剛好到前中心。',
      shapes: [path('s8-outline', polyPath(outline, true), 'structure', { accent: 'indigo', strokeWidth: 1.2, fill: 'rgba(79, 70, 229, 0.08)', duration: 2.2 })],
    },
    {
      id: 'step-9-compare',
      title: '比較：上揚多一點、少一點',
      formula: '上揚 0：直筒；上揚 5 cm：非常貼頸',
      action: `比較三條弧線。上揚 0 是直線，領子是直筒。上揚 ${RISE} cm 是剛才畫的，微微貼頸。上揚 5 cm 弧線更彎，領上緣只剩 ${fmt(closer.edgeLen)} cm，領子更貼近脖子，像高領的內搭衣。`,
      why: '上揚就是弧線的彎度。越彎，上下緣差越大，領子越像一個往內縮的圓錐，貼頸程度越高。所以領型靠領圍線的弧度決定，不是靠領高。',
      proTip: '想要看起來貼頸又不緊，要配合布料的彈性：有伸縮的布料可以多上揚，不會伸縮的梭織布要保守一點。',
      shapes: [
        path('s9-s', polyPath(S.edge), 'construction', { transient: true, accent: 'indigo', dashArray: DASH, duration: 1.0 }),
        path('s9-c1', polyPath(C.seam), 'construction', { transient: true, accent: 'amber', dashArray: DASH, delay: 1.0, duration: 1.2 }),
        path('s9-c2', polyPath(C.edge), 'construction', { transient: true, accent: 'amber', dashArray: DASH, delay: 1.0, duration: 1.2 }),
        text('s9-t0', pt(N + 0.5, S.edge[S.edge.length - 1].y), '上揚 0', { anchor: 'start', accent: 'slate', delay: 0.6 }),
        text('s9-t5', pt(C.edge[C.edge.length - 1].x + 0.5, C.edge[C.edge.length - 1].y), '上揚 5', { anchor: 'start', accent: 'amber', delay: 2.0 }),
        path('s9-mid', polyPath(outline, true), 'structure', { accent: 'indigo', delay: 2.4, duration: 1.0 }),
      ],
    },
    {
      id: 'step-10-finish',
      title: '完成：立領的領片',
      formula: '標上後中心、布紋、肩剪口',
      action: `描出完成的領片外框：領圍線 ${fmt(N)} cm，後中心高 ${H_BACK} cm，前端高 ${H_FRONT} cm。標上後中心，布紋線畫在領片中間，和後中心平行。在 SNP 的位置做一個剪口。`,
      why: '剪口讓你縫合時知道領子的哪一點要對衣身的肩線。布紋和後中心平行，領子才會左右對稱、不會歪斜。',
      proTip: '領子通常左右各一片、前中心分開，或後中心連在一起裁。裁布時加縫份：領圍線 1 cm，其他邊 0.7～1 cm。立領常會燙襯，讓它挺立。',
      shapes: [
        path('s10-outline', polyPath(outline, true), 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.2 }),
        notchMark('s10-notch', snp, pt(0, 1), 0.9, 2.0),
        text('s10-notch-label', pt(snp.x + 0.6, snp.y + 1.6), 'SNP 剪口', { anchor: 'start', accent: 'amber', weight: 'semibold', delay: 2.3 }),
        text('s10-cb', pt(-1.0, Y0 - H_BACK / 2), '後中心', { anchor: 'end', accent: 'slate', weight: 'semibold', delay: 2.4 }),
        ...grainArrow('s10-grain', pt(2.6, Y0 - 0.6 + 0), pt(2.6, Y0 - H_BACK + 0.6), { delay: 2.6, label: '布紋' }),
        text('s10-name', pt(N / 2, Y0 - 8.2), '立領', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 3.0 }),
      ],
    },
  ]);

  return {
    viewBox,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '領圍線長', formula: '後領圍 + 前領圍', value: `${fmt(N)} cm` },
      { label: '領高（參考）', formula: '後 3、前 2.5', value: `${H_BACK} / ${H_FRONT} cm` },
      { label: '前端上揚（參考）', formula: '1.5～3 cm', value: `${RISE} cm` },
      { label: '領上緣長', formula: '量上緣', value: `${fmt(band.edgeLen)} cm` },
    ],
    steps,
  };
}

const lesson: LessonModule = { id: '6-3', paramKeys: ['B', 'BL', 'W'], build };
export default lesson;
