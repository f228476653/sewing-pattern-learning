import type { LessonModule, PatternDraft } from '../types/pattern';
import { DASH, L, arc, computeBodiceGeometry, dim, fmt, path, point, pt, text } from './kit';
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
 * 6-4 帶領（台領）：襯衫領的領座，含前端持出與領嘴圓弧
 */
const OVERLAP = 1.5; // 前端持出（參考值）
const H_BACK = 3; // 後中心領座高（參考值）
const H_FRONT = 2.5; // 前端領座高（參考值）
const RISE = 1.5; // 前端上揚量（參考值）
const Y0 = 17;

function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const g = computeBodiceGeometry(params);
  const { shapes: measure, info } = neckMeasureShapes(g, 's1');
  const N = info.total;
  const Nb = info.back;
  const LEN = N + OVERLAP;

  const mk = (rise: number) =>
    makeBand({ len: LEN, rise, hBack: H_BACK, hFront: H_FRONT, centreOnCollarSide: true, collarUp: true });
  const band = mk(RISE);
  const flat = mk(0);
  const high = mk(3);
  const B = { seam: shiftPts(band.seam, 0, Y0), edge: shiftPts(band.edge, 0, Y0) };
  const F = { seam: shiftPts(flat.seam, 0, Y0), edge: shiftPts(flat.edge, 0, Y0) };
  const Hh = { seam: shiftPts(high.seam, 0, Y0), edge: shiftPts(high.edge, 0, Y0) };
  const outline = bandOutline(band, { dy: Y0, roundFront: 1.4 });
  const at = (s: number, h = 0) => {
    const p = h === 0 ? band.seamAt(s) : band.edgeAt(s, h);
    return pt(p.x, p.y + Y0);
  };
  const cfSeam = at(N);
  const button = at(N, band.widthAt(N) / 2);
  const snp = at(Nb);
  const endS = B.seam[B.seam.length - 1];
  const endE = B.edge[B.edge.length - 1];
  const lean = leanAngleDeg(band.seamLen, band.edgeLen, (H_BACK + H_FRONT) / 2);
  const viewBox = viewBoxFrom([pt(-4, -6), pt(Math.max(LEN, 24) + 3, Y0 + 5)], 1.5);

  const steps = numberSteps([
    {
      id: 'step-1-measure',
      title: '先量前後領圍',
      formula: `領圍長 = 後領圍 + 前領圍 = ${fmt(info.back)} + ${fmt(info.front)}`,
      action: `沿著衣身領圍線量一圈的一半：後領圍 ${fmt(info.back)} cm，前領圍 ${fmt(info.front)} cm，合計 ${fmt(N)} cm。帶領（襯衫的領座）縫在這條線上，所以長度要一樣。`,
      why: '襯衫領由兩片組成：下面一圈包住脖子的叫「領座」（也叫台領、帶領），上面翻出來的叫「領面」。領座直接縫在衣身領圍上，所以它的下緣一定等於領圍長。',
      proTip: '這一課只畫領座。領面（上領）留到 6-6 襯衫領一起畫。量領圍時，軟尺要立起來沿線量。',
      shapes: measure,
    },
    {
      id: 'step-2-base',
      title: '基準線：領圍長再加持出',
      formula: `基準線 = 領圍長 ${fmt(N)} + 持出 ${OVERLAP} = ${fmt(LEN)} cm`,
      action: `畫一條水平線，長 ${fmt(N)} cm，右端是前中心。再往右延長 ${OVERLAP} cm，延長的這一段叫「持出」，是領子前端多出前中心的部分。後中心往上畫一條垂直線。`,
      why: '襯衫的領口要扣釦子，左右兩片領座的前端要疊在一起。超出前中心的那一小段，就是用來重疊、釘釦子的位置。沒有持出，領子扣起來會一點空隙都沒有，反而緊。',
      proTip: `持出量常用 ${OVERLAP} cm（1.5～2 cm 都有人用），會跟釦子大小有關。釦子大，持出就要多一點。`,
      shapes: sequence(
        [
          path('s2-base', L(pt(0, Y0), pt(N, Y0)), 'construction', { accent: 'indigo', dashArray: DASH, duration: 1.2 }),
          path('s2-ext', L(pt(N, Y0), pt(LEN, Y0)), 'construction', { accent: 'amber', dashArray: DASH, duration: 0.6 }),
          path('s2-cb', L(pt(0, Y0), pt(0, Y0 - H_BACK - 1)), 'construction', { accent: 'indigo', dashArray: DASH, duration: 0.6 }),
          point('s2-p0', pt(0, Y0), '後中心', { labelOffset: { dx: -0.6, dy: 1.6 }, anchor: 'end' }),
          point('s2-p1', pt(N, Y0), '前中心', { labelOffset: { dx: -0.2, dy: 1.6 }, anchor: 'end' }),
          point('s2-p2', pt(LEN, Y0), '前端', { labelOffset: { dx: 0.5, dy: 1.6 }, anchor: 'start', accent: 'amber' }),
          dim('s2-dim', pt(N, Y0), pt(LEN, Y0), `${OVERLAP}`, { accent: 'amber', offset: { dx: 0, dy: -1.2 } }),
        ],
        0.1,
        0.6,
      ),
    },
    {
      id: 'step-3-snp',
      title: '標出肩線和前中心的位置',
      formula: `SNP 離後中心 ${fmt(Nb)} cm`,
      action: `從後中心量 ${fmt(Nb)} cm，標出 SNP（肩線的位置）。前中心記號在 ${fmt(N)} cm 處，也就是前端往回 ${OVERLAP} cm。這兩個點之後都要做剪口。`,
      why: '領座只是一條長條布，沒有記號，縫的時候不知道哪裡對肩線、哪裡對前中心，領子很容易歪。',
      proTip: '前中心的剪口特別重要。它對準衣身的前中心線，持出的部分就會自然超出去，剛好蓋在門襟上。',
      shapes: sequence(
        [
          point('s3-snp', pt(Nb, Y0), 'SNP', { labelOffset: { dx: 0, dy: -0.9 }, accent: 'amber' }),
          dim('s3-db', pt(0, Y0), pt(Nb, Y0), `${fmt(Nb)}`, { accent: 'amber', offset: { dx: 0, dy: 1.6 } }),
          dim('s3-df', pt(0, Y0), pt(N, Y0), `${fmt(N)}`, { accent: 'amber', offset: { dx: 0, dy: 3.6 } }),
        ],
        0.1,
        0.8,
      ),
    },
    {
      id: 'step-4-seam',
      title: '畫領座下緣（領圍線）',
      formula: `前端上揚 ${RISE} cm（參考值 1～2 cm）`,
      action: `在前端往上 ${RISE} cm 做記號，把後中心到這個記號畫成一條平緩的弧線，後中心那一頭保持水平。弧線全長是 ${fmt(LEN)} cm（${fmt(N)} + ${OVERLAP}）。`,
      why: '襯衫領座是一圈包住脖子的環。把領圍線畫成向上彎的弧線，領座就成了圓錐的一段，上緣比下緣略短，貼近脖子。完全畫成直線，領座穿起來會往外撐開。',
      proTip: `帶領的上揚量比 6-3 立領小，因為襯衫領座要容許喉結和頭部轉動。${RISE} cm 是常用參考值，想要更貼頸可到 2～3 cm。`,
      shapes: sequence(
        [
          dim('s4-rise', pt(endS.x, Y0), endS, `${RISE}`, { orientation: 'vertical', accent: 'amber', offset: { dx: 1.2, dy: 0 } }),
          path('s4-seam', polyPath(B.seam), 'structure', { accent: 'indigo', strokeWidth: 1.2, duration: 1.8 }),
        ],
        0.1,
        0.8,
      ),
    },
    {
      id: 'step-5-top',
      title: '畫領座上緣，量出領座高',
      formula: `後中心 ${H_BACK} cm、前端 ${H_FRONT} cm`,
      action: `後中心往上 ${H_BACK} cm，前端垂直於領圍線往上 ${H_FRONT} cm，兩點連成弧線。前端比較低，是因為領座最後要和領面一起翻折，前端太高會頂到下巴。`,
      why: '後面領座高一點，翻領時才蓋得住後頸；前面低一點，下巴才不會被頂住，也比較好扣釦子。',
      proTip: `領座高 ${H_BACK} cm 是常見的參考值，男襯衫會更高。領座的高度也決定了領面最後翻在哪個位置，之後的領面要比領座高 1 cm 左右。`,
      shapes: sequence(
        [
          path('s5-cb', L(B.seam[0], B.edge[0]), 'structure', { accent: 'indigo', duration: 0.6 }),
          path('s5-edge', polyPath(B.edge), 'structure', { accent: 'indigo', strokeWidth: 1.2, delay: 0.6, duration: 1.8 }),
          path('s5-front', L(endS, endE), 'structure', { accent: 'indigo', delay: 2.2, duration: 0.6 }),
          dim('s5-d1', B.seam[0], B.edge[0], `${H_BACK}`, { orientation: 'vertical', accent: 'amber', offset: { dx: -1.2, dy: 0 }, delay: 0.4 }),
          dim('s5-d2', endS, endE, `${H_FRONT}`, { orientation: 'vertical', accent: 'amber', offset: { dx: 1.2, dy: 0 }, delay: 2.4 }),
        ],
        0,
        0,
      ),
    },
    {
      id: 'step-6-corner',
      title: '修領嘴的圓弧',
      formula: '前端兩角修圓，半徑約 1.4 cm',
      action: '前端有兩個角：上面的角最容易碰到下巴和脖子，把它修成圓弧，半徑約 1.4 cm。下面的角也稍微修圓。左右兩片要用同一個形板，才會對稱。',
      why: '領座前端是釦子所在的地方，尖角容易翹起來，穿久了還會磨到皮膚。圓弧的領嘴比較服貼，翻出來也好看。',
      proTip: '圓弧的大小是設計值：想要比較俐落可以小一點，想要比較可愛就大一點。有些襯衫的領座前端是直的，那就不修。',
      shapes: [path('s6-outline', polyPath(outline, true), 'structure', { accent: 'indigo', strokeWidth: 1.2, fill: 'rgba(79, 70, 229, 0.08)', duration: 2.2 })],
    },
    {
      id: 'step-7-button',
      title: '釦位和剪口',
      formula: `釦子在前中心線上，領座高的中間`,
      action: `在前中心記號（離前端 ${OVERLAP} cm）的正上方、領座高度的中間，畫一個圓代表釦子。再在 SNP 和前中心的位置做剪口。左片相同位置開釦眼，右片釘釦子。`,
      why: '兩片領座的前端疊起來時，前中心線要對在一起，釦子放在那條線上，扣起來才不會偏。放在高度中間，領座才不會往上或往下歪。',
      proTip: '襯衫領座的釦位是常見做法，也有款式把釦子往前端靠一點。釦眼的大小通常是釦子直徑加 0.3 cm 左右。',
      shapes: sequence(
        [
          path('s7-btn', `${arc(button, 0.55, 0, 180)} ${arc(button, 0.55, 180, 360)}`, 'structure', { accent: 'amber', strokeWidth: 1.2, duration: 0.8 }),
          text('s7-btn-t', pt(button.x - 1.0, button.y - 2.2), '釦位', { anchor: 'end', accent: 'amber', weight: 'semibold' }),
          notchMark('s7-n1', snp, pt(0, 1), 0.9),
          notchMark('s7-n2', cfSeam, pt(0, 1), 0.9),
        ],
        0,
        0.7,
      ),
    },
    {
      id: 'step-8-compare',
      title: '比較：領座弧度多一點、少一點',
      formula: '上揚 0：直筒外張；上揚 3 cm：很貼頸',
      action: `比較三條弧線。上揚 0 是直線；上揚 ${RISE} cm 是剛才畫的；上揚 3 cm 更彎，領座上緣只有 ${fmt(high.edgeLen)} cm。你剛畫的領座上緣長 ${fmt(band.edgeLen)} cm，比下緣短 ${fmt(band.seamLen - band.edgeLen)} cm，約往脖子傾斜 ${fmt(lean)}°（用圓錐近似算出）。`,
      why: '領座的弧度越大，上下緣的差越大，領座越貼近脖子。但太貼會勒、不好活動，所以襯衫領座通常只上揚一點點。',
      proTip: '這個傾斜角只是幫助理解的近似值。實際做完以後，把領座圍在人台或身上，用手指在領座和脖子之間能放進 1～2 指為宜。',
      shapes: [
        path('s8-f', polyPath(F.edge), 'construction', { transient: true, accent: 'indigo', dashArray: DASH, duration: 1.0 }),
        path('s8-h1', polyPath(Hh.seam), 'construction', { transient: true, accent: 'amber', dashArray: DASH, delay: 1.0, duration: 1.2 }),
        path('s8-h2', polyPath(Hh.edge), 'construction', { transient: true, accent: 'amber', dashArray: DASH, delay: 1.0, duration: 1.2 }),
        text('s8-t0', pt(LEN + 0.5, F.edge[F.edge.length - 1].y), '上揚 0', { anchor: 'start', accent: 'slate', delay: 0.6 }),
        text('s8-t3', pt(Hh.edge[Hh.edge.length - 1].x + 0.5, Hh.edge[Hh.edge.length - 1].y), '上揚 3', { anchor: 'start', accent: 'amber', delay: 2.0 }),
        path('s8-mid', polyPath(outline, true), 'structure', { accent: 'indigo', delay: 2.4, duration: 1.0 }),
      ],
    },
    {
      id: 'step-9-finish',
      title: '完成：帶領（領座）',
      formula: '標上後中心、布紋、剪口、釦位',
      action: `描出完成的領座外框：下緣長 ${fmt(LEN)} cm（含持出 ${OVERLAP} cm），高度後 ${H_BACK} cm、前 ${H_FRONT} cm。標上後中心，布紋線和後中心平行，保留釦位和兩個剪口。`,
      why: '後中心對折裁（或有後中心縫），布紋平行後中心，領座左右才會一樣挺。領座通常要燙襯，才站得穩。',
      proTip: '領座要裁兩片（外側和內側，兩片中夾襯）。裁布要加縫份：領圍線 1 cm，上緣 0.7 cm 左右。',
      shapes: [
        path('s9-outline', polyPath(outline, true), 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.2 }),
        text('s9-cb', pt(-1.0, Y0 - H_BACK / 2), '後中心', { anchor: 'end', accent: 'slate', weight: 'semibold', delay: 2.4 }),
        ...grainArrow('s9-grain', pt(2.6, Y0 - 0.6), pt(2.6, Y0 - H_BACK + 0.6), { delay: 2.6, label: '布紋' }),
        text('s9-name', pt(LEN / 2, Y0 - 7.8), '帶領（領座）', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 3.0 }),
      ],
    },
  ]);

  return {
    viewBox,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '領圍線長', formula: '後領圍 + 前領圍', value: `${fmt(N)} cm` },
      { label: '持出（參考）', formula: '1.5～2 cm', value: `${OVERLAP} cm` },
      { label: '領座高（參考）', formula: '後 3、前 2.5', value: `${H_BACK} / ${H_FRONT} cm` },
      { label: '前端上揚（參考）', formula: '1～2 cm', value: `${RISE} cm` },
    ],
    steps,
  };
}

const lesson: LessonModule = { id: '6-4', paramKeys: ['B', 'BL', 'W'], build };
export default lesson;
