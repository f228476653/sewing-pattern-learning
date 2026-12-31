import type { LessonModule, PatternDraft } from '../types/pattern';
import { DASH, L, arc, computeBodiceGeometry, dim, fmt, path, point, pt, text } from './kit';
import {
  bandOutline,
  grainArrow,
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
 * 6-6 襯衫領：台領（領座）+ 上領（領面），兩片分開畫
 */
const OVERLAP = 1.5; // 台領前端持出（參考值）
const SB = 3; // 台領後中心高
const SF = 2.5; // 台領前端高
const BAND_RISE = 1.5; // 台領前端上揚
const FB = SB + 1; // 上領後中心寬 = 台領高 + 1（參考值）
const FF = 6; // 上領前端寬（參考值）
const FALL_RISE = 2; // 上領領圍線上揚（弧度，參考值）
const TIP = 1.5; // 領尖外斜量（參考值）
const Y0B = 17; // 台領基準線 y
const Y0F = 27.5; // 上領基準線 y

function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const g = computeBodiceGeometry(params);
  const { shapes: measure, info } = neckMeasureShapes(g, 's1');
  const N = info.total;
  const Nb = info.back;
  const LEN = N + OVERLAP;

  const band = makeBand({ len: LEN, rise: BAND_RISE, hBack: SB, hFront: SF, centreOnCollarSide: true, collarUp: true });
  const Bs = shiftPts(band.seam, 0, Y0B);
  const Be = shiftPts(band.edge, 0, Y0B);
  const bandOut = bandOutline(band, { dy: Y0B, roundFront: 1.4 });
  const endBS = Bs[Bs.length - 1];
  const endBE = Be[Be.length - 1];
  // 台領上緣從後中心量到前中心的長度（= 上領縫合長）
  const topToCF = band.edgeLen * (N / LEN);
  const LS = topToCF;

  const mkFall = (rise: number) =>
    makeBand({ len: LS, rise, hBack: FB, hFront: FF, centreOnCollarSide: false, collarUp: false });
  const fall = mkFall(FALL_RISE);
  const fallLo = mkFall(0.5);
  const fallHi = mkFall(3.5);
  const Fs = shiftPts(fall.seam, 0, Y0F);
  const Fe = shiftPts(fall.edge, 0, Y0F);
  const fallOut = bandOutline(fall, { dy: Y0F, tipSkew: TIP });
  const endFS = Fs[Fs.length - 1];
  const endFE = Fe[Fe.length - 1];
  const tanEnd = fall.tanAt(LS);
  const tip = pt(endFE.x + tanEnd.x * TIP, endFE.y + tanEnd.y * TIP);
  const prevO = Fe[Fe.length - 2];
  const v1 = pt(prevO.x - tip.x, prevO.y - tip.y);
  const v2 = pt(endFS.x - tip.x, endFS.y - tip.y);
  const tipAngle =
    (Math.acos((v1.x * v2.x + v1.y * v2.y) / (Math.hypot(v1.x, v1.y) * Math.hypot(v2.x, v2.y))) * 180) / Math.PI;
  const FeLo = shiftPts(fallLo.edge, 0, Y0F);
  const FeHi = shiftPts(fallHi.edge, 0, Y0F);
  const FsLo = shiftPts(fallLo.seam, 0, Y0F);
  const FsHi = shiftPts(fallHi.seam, 0, Y0F);

  const bandAt = (s: number, h = 0) => {
    const p = h === 0 ? band.seamAt(s) : band.edgeAt(s, h);
    return pt(p.x, p.y + Y0B);
  };
  const fallSeamAt = (s: number) => {
    const p = fall.seamAt(s);
    return pt(p.x, p.y + Y0F);
  };
  const button = bandAt(N, band.widthAt(N) / 2);
  const snpFall = fallSeamAt((Nb / N) * LS);
  const viewBox = viewBoxFrom([pt(-4, -6), pt(Math.max(LEN, LS + TIP) + 5, Y0F + 9.5)], 1.5);

  const steps = numberSteps([
    {
      id: 'step-1-measure',
      title: '先量前後領圍',
      formula: `領圍長 = ${fmt(info.back)} + ${fmt(info.front)} = ${fmt(N)}`,
      action: `沿衣身領圍線量：後領圍 ${fmt(info.back)} cm，前領圍 ${fmt(info.front)} cm，合計 ${fmt(N)} cm。襯衫領有兩片：台領（領座）縫在衣身上，上領（領面）縫在台領上面。`,
      why: '襯衫領為什麼要分兩片？領座要站著貼住脖子，領面要翻下來蓋住領座。兩個部分的形狀需求不同，所以分開畫、分開裁，再縫在一起，才能同時站得直又翻得好看。',
      proTip: '襯衫領是最常見的領型，上面是兩片，下面是台領的一片，三者要依序縫合：先把上領縫成領面，再夾住台領。縫合順序之後在縫製課說明。',
      shapes: measure,
    },
    {
      id: 'step-2-band-base',
      title: '台領：基準線與持出',
      formula: `基準線 = ${fmt(N)} + 持出 ${OVERLAP} = ${fmt(LEN)} cm`,
      action: `先畫台領（作法和 6-4 一樣）。畫水平線長 ${fmt(N)} cm，右端是前中心，再往右延長 ${OVERLAP} cm 當持出。從後中心量 ${fmt(Nb)} cm，標出 SNP。`,
      why: '台領是襯衫領的底座，上領的長度要由它量出來，所以一定要先畫好台領。持出的部分是為了釘釦子、扣起來時兩端重疊。',
      proTip: `台領的畫法在 6-4 已經詳細說過，這裡快速複習。持出 ${OVERLAP} cm 是常用參考值。`,
      shapes: sequence(
        [
          path('s2-base', L(pt(0, Y0B), pt(N, Y0B)), 'construction', { accent: 'indigo', dashArray: DASH, duration: 1.0 }),
          path('s2-ext', L(pt(N, Y0B), pt(LEN, Y0B)), 'construction', { accent: 'amber', dashArray: DASH, duration: 0.5 }),
          path('s2-cb', L(pt(0, Y0B), pt(0, Y0B - SB - 1)), 'construction', { accent: 'indigo', dashArray: DASH, duration: 0.5 }),
          point('s2-p0', pt(0, Y0B), '後中心', { labelOffset: { dx: -0.6, dy: 1.6 }, anchor: 'end' }),
          point('s2-p1', pt(N, Y0B), '前中心', { labelOffset: { dx: -0.2, dy: 1.6 }, anchor: 'end' }),
          point('s2-snp', pt(Nb, Y0B), 'SNP', { labelOffset: { dx: 0, dy: -0.9 }, accent: 'amber' }),
        ],
        0.1,
        0.6,
      ),
    },
    {
      id: 'step-3-band',
      title: '台領：畫出弧線和高度',
      formula: `上揚 ${BAND_RISE} cm；高度後 ${SB}、前 ${SF} cm`,
      action: `前端往上 ${BAND_RISE} cm，畫出向上彎的領圍線，長度 ${fmt(LEN)} cm。後中心往上 ${SB} cm，前端往上 ${SF} cm，連成上緣弧線，最後把前端修成圓角。`,
      why: '台領的領圍線向上彎，領座才會貼著脖子站起來。這是「領圍線弧度控制領子站或躺」的原則：弧線向上彎，領子往內收；向下彎，領子往外攤。',
      proTip: `台領的高度、上揚量都是設計值（${SB} / ${SF} cm、${BAND_RISE} cm 是常用參考）。想要領子站高一點就加高度，想貼頸一點就加上揚量。`,
      shapes: sequence(
        [
          path('s3-seam', polyPath(Bs), 'structure', { accent: 'indigo', strokeWidth: 1.2, duration: 1.4 }),
          path('s3-edge', polyPath(Be), 'structure', { accent: 'indigo', strokeWidth: 1.2, duration: 1.4 }),
          path('s3-out', polyPath(bandOut, true), 'structure', { accent: 'indigo', strokeWidth: 1.2, fill: 'rgba(79, 70, 229, 0.08)', duration: 1.6 }),
          dim('s3-d1', Bs[0], Be[0], `${SB}`, { orientation: 'vertical', accent: 'amber', offset: { dx: -1.2, dy: 0 } }),
          dim('s3-d2', endBS, endBE, `${SF}`, { orientation: 'vertical', accent: 'amber', offset: { dx: 1.2, dy: 0 } }),
        ],
        0.1,
        1.0,
      ),
    },
    {
      id: 'step-4-button',
      title: '台領：釦位',
      formula: '釦子在前中心線上，領座高的中間',
      action: `在前中心的正上方、領座高度的中間畫一個圓，代表釦子。台領就畫好了。台領上緣是接下來上領要縫的地方。`,
      why: '釦子放在前中心線上，兩邊領座疊起來時前中心才會對齊。釦子在領座高度的中間，才不會偏上或偏下。',
      proTip: '襯衫領座的釦位是常見做法，也有款式把釦子往前端靠，依設計調整。',
      shapes: [path('s4-btn', `${arc(button, 0.55, 0, 180)} ${arc(button, 0.55, 180, 360)}`, 'structure', { accent: 'amber', strokeWidth: 1.2, duration: 0.8 })],
    },
    {
      id: 'step-5-length',
      title: '量台領上緣，決定上領長度',
      formula: `上領縫合長 = 台領上緣（後中心到前中心）= ${fmt(LS)} cm`,
      action: `用軟尺沿台領上緣，從後中心量到前中心記號，長度是 ${fmt(LS)} cm。這就是上領要縫在台領上的長度，也是上領領圍線（縫合線）的長度。`,
      why: '台領上緣比下緣短（因為弧度），上領是縫在這條上緣上的，所以要用上緣的長度，不能用領圍長。用錯了，兩片縫在一起就會一邊鬆一邊緊。',
      proTip: `這是不少人容易搞錯的地方：台領下緣 ${fmt(band.seamLen)} cm，上緣（到前中心）${fmt(LS)} cm。上領要跟上緣一樣長。有些書會讓上領比台領上緣再短 0.3～0.5 cm，做成稍微吃勢，這裡先不加，以方便初學。`,
      shapes: [
        path('s5-top', polyPath(Be.filter((_, i) => i <= Math.round((Be.length - 1) * (N / LEN)))), 'structure', { transient: true, accent: 'amber', strokeWidth: 1.5, duration: 1.8 }),
        text('s5-t', pt(N / 2, Y0B - 7.5), `上緣 ${fmt(LS)}`, { anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 1.4 }),
      ],
    },
    {
      id: 'step-6-fall-seam',
      title: '上領：畫縫合線',
      formula: `縫合線長 ${fmt(LS)} cm，兩端高低差 ${FALL_RISE} cm`,
      action: `在下方空白處，先畫一條水平線長 ${fmt(LS)} cm，前端往上 ${FALL_RISE} cm，畫成向上彎的弧線。上領的領片在這條線的下面，往下展開。`,
      why: '上領要翻下來，外緣必須比縫合線長。縫合線向上彎，弧心在上方，下面的外緣就會自然變長。這個彎度，決定領面平不平。',
      proTip: '可以把上領想成一個環形的一小段：縫合線是內圈，外緣是外圈。內圈彎得越多，外圈就越長，領面越能攤平。',
      shapes: sequence(
        [
          path('s6-base', L(pt(0, Y0F), pt(LS, Y0F)), 'construction', { accent: 'indigo', dashArray: DASH, duration: 1.0 }),
          dim('s6-rise', pt(endFS.x, Y0F), endFS, `${FALL_RISE}`, { orientation: 'vertical', accent: 'amber', offset: { dx: 1.2, dy: 0 } }),
          path('s6-seam', polyPath(Fs), 'structure', { accent: 'indigo', strokeWidth: 1.2, duration: 1.6 }),
          point('s6-p0', pt(0, Y0F), '後中心', { labelOffset: { dx: -0.6, dy: 1.5 }, anchor: 'end' }),
        ],
        0.1,
        0.8,
      ),
    },
    {
      id: 'step-7-fall-width',
      title: '上領：後中心和前端的領寬',
      formula: `後中心 ${FB} cm（= 台領高 ${SB} + 1）；前端 ${FF} cm`,
      action: `後中心往下 ${FB} cm，比台領高多 1 cm。前端垂直於縫合線往下 ${FF} cm。把兩點連成弧線，這就是上領外緣。`,
      why: '上領後面比台領高 1 cm，翻下來才能蓋住台領和縫線，不會露出台領。前面寬一些，就是領子往前尖出來的部分，也就是「領尖」。',
      proTip: `${FB} cm 和 ${FF} cm 都是常用的參考值。領尖想長一點就把前端寬度加大（6～8 cm 都有）。`,
      shapes: sequence(
        [
          path('s7-cb', L(Fs[0], Fe[0]), 'structure', { accent: 'indigo', duration: 0.6 }),
          path('s7-edge', polyPath(Fe), 'structure', { accent: 'indigo', strokeWidth: 1.2, delay: 0.6, duration: 1.6 }),
          path('s7-front', L(endFS, endFE), 'structure', { transient: true, accent: 'indigo', delay: 2.2, duration: 0.6 }),
          dim('s7-d1', Fs[0], Fe[0], `${FB}`, { orientation: 'vertical', accent: 'amber', offset: { dx: -1.2, dy: 0 }, delay: 0.4 }),
          dim('s7-d2', endFS, endFE, `${FF}`, { orientation: 'vertical', accent: 'amber', offset: { dx: 1.2, dy: 0 }, delay: 2.4 }),
        ],
        0,
        0,
      ),
    },
    {
      id: 'step-8-tip',
      title: '修出領尖',
      formula: `領尖外斜 ${TIP} cm，領尖角約 ${fmt(tipAngle, 0)}°`,
      action: `在外緣的前端，沿著弧線的方向再往外延長 ${TIP} cm，做成尖點。再從尖點直線連回縫合線的前端。這個尖角約 ${fmt(tipAngle, 0)}°。`,
      why: '襯衫領的領尖是尖的。如果前端是直角，翻下來會顯得方正、笨重；稍微外斜，角度變小，看起來比較俐落。',
      proTip: '領尖角度是設計值：角度小（約 70°）比較修長，角度大（接近 90°）比較方正，圓領尖則是把尖角修圓。左右兩片要對稱。',
      shapes: [
        path('s8-outline', polyPath(fallOut, true), 'structure', { accent: 'indigo', strokeWidth: 1.2, fill: 'rgba(79, 70, 229, 0.08)', duration: 2.2 }),
        text('s8-angle', pt(tip.x - 1.5, tip.y + 2.0), `${fmt(tipAngle, 0)}°`, { anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 2.0 }),
      ],
    },
    {
      id: 'step-9-compare',
      title: '比較：上領縫合線的弧度',
      formula: '弧度小：領外緣短，領子站；弧度大：外緣長，領子平',
      action: `比較三種弧度。上揚 0.5 cm，外緣長 ${fmt(fallLo.edgeLen)} cm；上揚 ${FALL_RISE} cm（剛畫的），外緣長 ${fmt(fall.edgeLen)} cm；上揚 3.5 cm，外緣長 ${fmt(fallHi.edgeLen)} cm。縫合線一樣長，外緣越長，領面越容易攤平。`,
      why: '上領外緣要比縫合線長，翻下來才有餘裕。外緣太短，領面被往上拉，領尖會翹起來；外緣太長，領面又太鬆，會塌在肩膀上。',
      proTip: '想讓領尖服貼，不翹起，就加大弧度。想讓領子站挺一點（像男襯衫），弧度小一點。實際用薄布料試做，再微調。',
      shapes: [
        path('s9-lo1', polyPath(FsLo), 'construction', { transient: true, accent: 'indigo', dashArray: DASH, duration: 0.8 }),
        path('s9-lo2', polyPath(FeLo), 'construction', { transient: true, accent: 'indigo', dashArray: DASH, delay: 0.2, duration: 1.0 }),
        path('s9-hi1', polyPath(FsHi), 'construction', { transient: true, accent: 'amber', dashArray: DASH, delay: 1.2, duration: 0.8 }),
        path('s9-hi2', polyPath(FeHi), 'construction', { transient: true, accent: 'amber', dashArray: DASH, delay: 1.4, duration: 1.0 }),
        text('s9-t0', pt(LS + 0.8, FeLo[FeLo.length - 1].y), '上揚 0.5', { anchor: 'start', accent: 'slate', delay: 0.8 }),
        text('s9-t3', pt(FeHi[FeHi.length - 1].x + 0.8, FeHi[FeHi.length - 1].y + 1.2), '上揚 3.5', { anchor: 'start', accent: 'amber', delay: 2.2 }),
        path('s9-mid', polyPath(fallOut, true), 'structure', { accent: 'indigo', delay: 2.6, duration: 1.0 }),
      ],
    },
    {
      id: 'step-10-notch',
      title: '剪口：兩片要對準',
      formula: '上領與台領：後中心、SNP、前中心三處對位',
      action: `在上領縫合線上，後中心、離後中心 ${fmt((Nb / N) * LS)} cm（SNP）和前端各做剪口。台領上緣相同的位置也做剪口。縫的時候兩片的剪口要一一對準。`,
      why: '台領上緣和上領縫合線形狀不一樣，縫合時兩邊都是弧線，沒有剪口很容易偏。剪口對準，領子左右才會對稱。',
      proTip: '襯衫領縫製常用的順序是：先把兩片上領面對面車好、翻出，再把台領夾在中間車縫，然後再接到衣身上。剪口在每一次車縫前都要對。',
      shapes: sequence(
        [
          notchMark('s10-n0', Fs[0], pt(0, -1), 0.9),
          notchMark('s10-n1', snpFall, pt(0, -1), 0.9),
          notchMark('s10-n2', endFS, pt(0, -1), 0.9),
          text('s10-t1', pt(snpFall.x, snpFall.y - 1.8), 'SNP', { anchor: 'middle', accent: 'amber', weight: 'semibold' }),
        ],
        0,
        0.6,
      ),
    },
    {
      id: 'step-11-finish',
      title: '完成：台領與上領',
      formula: '標上後中心、布紋、剪口',
      action: `描出兩片的外框：台領下緣 ${fmt(LEN)} cm、上緣 ${fmt(band.edgeLen)} cm；上領縫合線 ${fmt(LS)} cm、外緣 ${fmt(fall.edgeLen)} cm。標上後中心，布紋線平行後中心。`,
      why: '兩片領子的布紋都要和後中心平行，這樣領子左右對稱、不會歪。台領和上領要在後中心對折裁，或各自加縫份。',
      proTip: '裁布時加縫份：台領下緣 1 cm（接衣身），其他邊 0.7 cm。台領和上領都要燙襯，才會挺。',
      shapes: [
        path('s11-band', polyPath(bandOut, true), 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 1.6 }),
        path('s11-fall', polyPath(fallOut, true), 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 1.2, duration: 2.0 }),
        ...grainArrow('s11-g1', pt(2.6, Y0B - 0.6), pt(2.6, Y0B - SB + 0.6), { delay: 2.6, label: '布紋' }),
        ...grainArrow('s11-g2', pt(2.6, Y0F + 0.8), pt(2.6, Y0F + FB - 0.8), { delay: 2.8, label: '布紋' }),
        text('s11-n1', pt(LEN / 2, Y0B - 7.3), '台領（領座）', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 3.0 }),
        text('s11-n2', pt(LS / 2, Y0F + 9), '上領（領面）', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 3.2 }),
      ],
    },
  ]);

  return {
    viewBox,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '台領下緣', formula: '領圍長 + 持出', value: `${fmt(LEN)} cm` },
      { label: '台領上緣（到前中心）', formula: '量上緣', value: `${fmt(LS)} cm` },
      { label: '領高（參考）', formula: '台領 3、上領 4', value: `${SB} / ${FB} cm` },
      { label: '領尖角（約）', formula: '量角', value: `${fmt(tipAngle, 0)}°` },
    ],
    steps,
  };
}

const lesson: LessonModule = { id: '6-6', paramKeys: ['B', 'BL', 'W'], build };
export default lesson;
