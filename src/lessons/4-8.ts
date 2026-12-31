import type { LessonModule, PatternDraft } from '../types/pattern';
import { DASH, L, computeBodiceGeometry, dim, fmt, path, point, pt, sloperUnderlay, text, withDefaults } from './kit';
import { HIP_DEPTH, bodyPaths, bodyViewBox, computeBody } from './_unit4a';

/**
 * 4-8 收腰輪廓：脇邊內收 + 腰褶，腰到臀圍順順放寬，畫成 X 型衣身。
 */
function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const p = withDefaults(params);
  const g = computeBodiceGeometry(params);
  const o = { drop: 1.5, eB: 0.5, eF: 0.5, backClose: 0.5, frontClose: 2 / 3, ext: 0 };
  const b = computeBody(g, o);
  const sh = b.sh;
  const WL = b.WL;
  const HL = WL + HIP_DEPTH;
  const yBL = g.bustLineY;
  const { a, b: db, d, e, f, c } = g.waistDarts;
  const total = g.waistDartTotal;
  const hipNeed = p.H / 2 + 4; // 臀圍加 8 cm 鬆份的半圍
  const hipB0 = (hipNeed * g.sideX) / g.bodyWidth; // 依原型前後片的寬度比例分配
  const hipF0 = hipNeed - hipB0;
  const waistB = pt(g.sideX - c.width / 2, WL);
  const waistFl = pt(g.sideX + c.width / 2, WL);
  const hipB = pt(hipB0, HL);
  const hipFl = pt(g.bodyWidth - hipF0, HL);
  const sb = { pts: [b.UB, waistB, hipB], smooth: true };
  const sf = { pts: [b.UF, waistFl, hipFl], smooth: true };
  const cbPts = [pt(0, yBL), pt(f.width, WL), pt(0, HL)];
  const P = bodyPaths(b, sb, sf, cbPts);
  const vb = bodyViewBox(b, HL);
  const finishWaist = (g.bodyWidth - total) * 2;
  const dartShape = (id: string, dx0: number, key: 'a' | 'b' | 'd' | 'e', delay: number) => {
    const w = g.waistDarts[key];
    return path(id, L(pt(dx0 + w.x - w.width / 2, WL), pt(dx0 + w.x, w.topY), pt(dx0 + w.x + w.width / 2, WL)), 'dart', {
      accent: 'amber',
      delay,
      duration: 0.9,
      fill: 'rgba(217, 119, 6, 0.16)',
    });
  };
  const hipHalfFinish = hipNeed;

  return {
    viewBox: vb,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '原型的總收腰量', formula: 'B/2 + 6 − (W/2 + 3)', value: `${fmt(total)} cm` },
      { label: '完成腰圍', formula: 'W + 6（原型的腰圍鬆份）', value: `${fmt(finishWaist)} cm` },
      { label: '完成臀圍', formula: 'H + 8（臀圍鬆份，參考值）', value: `${fmt(hipHalfFinish * 2)} cm` },
      { label: '腰圍線到臀圍線', formula: '常用 18 cm', value: `${HIP_DEPTH} cm` },
    ],
    base: [
      ...sloperUnderlay(g, { part: 'back', prefix: 'bb' }),
      ...sloperUnderlay(g, { part: 'front', prefix: 'bf', dx: b.dxF }),
    ],
    steps: [
      {
        id: 'step-1-darts',
        stepNumber: 1,
        title: '原型的腰褶',
        formula: `總收腰量 = B/2 + 6 − (W/2 + 3) = ${fmt(total)} cm`,
        action: `淡淡的線是原型。原型的腰圍處比胸圍窄，兩者的差 ${fmt(total)} cm，就是要收掉的量。原型把它分成 6 份：前片兩個褶（a、b）、後片兩個褶（d、e）、後中心 f，和脇邊 c。`,
        why: '胸圍和腰圍的差，要靠褶子和脇邊收進去。把收的量分成好幾處，每一處收得少，布才不會被硬擠出皺紋。',
        proTip: '各處的比例是：a 14%、b 15%、c 11%、d 35%、e 18%、f 7%。這是新文化式的標準分配，這一課照用。',
        shapes: [
          ...(['a', 'b', 'd', 'e'] as const).map((k, i) =>
            dartShape(`s1-d-${k}`, k === 'a' || k === 'b' ? b.dxF : 0, k, i * 0.4),
          ),
          text('s1-tt', pt(g.sideX / 2, yBL + 6), `共收 ${fmt(total)} cm`, { anchor: 'middle', accent: 'amber', weight: 'semibold', delay: 1.8 }),
        ],
      },
      {
        id: 'step-2-waist',
        stepNumber: 2,
        title: '決定完成腰圍',
        formula: `完成腰圍 = W + 6 = ${fmt(p.W)} + 6 = ${fmt(finishWaist)} cm`,
        action: `腰圍 ${fmt(p.W)} cm 加上 6 cm 鬆份，完成的衣服腰圍是 ${fmt(finishWaist)} cm，半圍 ${fmt(finishWaist / 2)} cm。這是收得最緊的程度，不要再更小了。`,
        why: '人坐下、吃飯、彎腰時，腰圍會變大。如果衣服剛好等於腰圍，會勒得很不舒服。原型已經包含這 6 cm 的活動鬆份，是合身衣服最小的鬆份。',
        proTip: '6 cm 是原型使用的鬆份，可以當作合身衣服腰圍的下限。想要更寬鬆就多加，但不要比 W + 6 更小。布料有彈性的衣服，可以依彈性再少一點。',
        shapes: [
          text('s2-t', pt(g.sideX / 2, WL - 3), `腰圍 ${fmt(finishWaist)} cm`, { anchor: 'middle', accent: 'amber', weight: 'semibold', size: 'lg', delay: 0.2 }),
          path('s2-wl-b', L(pt(0, WL), pt(g.sideX, WL)), 'construction', { dashArray: DASH, accent: 'indigo', duration: 0.8 }),
          path('s2-wl-f', L(sh(pt(g.sideX, WL)), sh(pt(g.bodyWidth, WL))), 'construction', { dashArray: DASH, accent: 'indigo', delay: 0.6, duration: 0.8 }),
        ],
      },
      {
        id: 'step-3-waist-side',
        stepNumber: 3,
        title: '脇邊在腰圍處內收',
        formula: `脇邊內收 = c ÷ 2 = ${fmt(c.width)} ÷ 2 = ${fmt(c.width / 2)} cm`,
        action: `在腰圍線上，從脇邊線往中心內收 ${fmt(c.width / 2)} cm 做記號（前、後片都收）。這就是原型脇邊 c 的收法：c 的量一半給後片、一半給前片。`,
        why: '脇邊收腰，不用再多車一個褶子，縫線自己就把腰收進去了。收在脇邊也最自然，因為身體的側面本來就是從胸到腰漸漸凹進去的。',
        proTip: '腰圍線上這個記號要前後片相同，兩片的脇邊縫合時，才不會一邊多一邊少。',
        shapes: [
          point('s3-wb', waistB, '', { accent: 'amber', delay: 0.2 }),
          point('s3-wf', sh(waistFl), '', { accent: 'amber', delay: 0.5 }),
          dim('s3-d-b', pt(waistB.x, WL + 2), pt(g.sideX, WL + 2), fmt(c.width / 2), { offset: { dx: 0, dy: 1.3 }, accent: 'amber', delay: 0.8 }),
          dim('s3-d-f', sh(pt(g.sideX, WL + 2)), sh(pt(waistFl.x, WL + 2)), fmt(c.width / 2), { offset: { dx: 0, dy: 1.3 }, accent: 'amber', delay: 1.1 }),
        ],
      },
      {
        id: 'step-4-hip',
        stepNumber: 4,
        title: '找出臀圍的位置',
        formula: `臀圍半圍 = H/2 + 4 = ${fmt(hipNeed)} cm`,
        action: `腰圍線往下 ${HIP_DEPTH} cm 畫臀圍線。臀圍 ${fmt(p.H)} cm 加 8 cm 鬆份，半圍是 ${fmt(hipNeed)} cm。依照前後片原本的寬度比例分配：後片從後中心線量 ${fmt(hipB0)} cm，前片從前中心線量 ${fmt(hipF0)} cm，在臀圍線上做記號。`,
        why: '收腰的衣服，腰往內收，臀圍卻不能跟著縮。臀部要坐下、彎腰，要有夠寬的空間，所以要再往外放出來。',
        proTip: '臀圍鬆份 8 cm 是常用的參考值（坐下時需要）。這個衣長只畫到臀圍線，不接長；如果衣長更長，臀圍線以下可以直直往下或慢慢放大。',
        shapes: [
          path('s4-hl-b', L(pt(0, HL), pt(hipB.x + 2, HL)), 'construction', { dashArray: DASH, accent: 'indigo', duration: 0.9 }),
          path('s4-hl-f', L(sh(pt(hipFl.x - 2, HL)), sh(pt(g.bodyWidth, HL))), 'construction', { dashArray: DASH, accent: 'indigo', delay: 0.7, duration: 0.9 }),
          point('s4-hb', hipB, '', { accent: 'amber', delay: 1.4 }),
          point('s4-hf', sh(hipFl), '', { accent: 'amber', delay: 1.6 }),
          dim('s4-d', pt(-1.8, WL), pt(-1.8, HL), `${HIP_DEPTH}`, { orientation: 'vertical', offset: { dx: -1.2, dy: 0 }, accent: 'amber', delay: 1.0 }),
        ],
      },
      {
        id: 'step-5-side',
        stepNumber: 5,
        title: '畫脇邊曲線',
        formula: '腋下點 → 腰圍記號 → 臀圍記號，圓順連接',
        action: '用一條圓順的曲線，從腋下點經過腰圍的內收記號，再往外連到臀圍記號。前片、後片都這樣畫。曲線要順，不能有折角。',
        why: '身體側面從胸到腰是漸漸凹進去，從腰到臀又慢慢凸出來，曲線就是在模仿這個形狀。折角會讓衣服在那個位置起皺。',
        proTip: '用彎尺或手慢慢畫，先畫淡淡的線，確定順了再描深。曲線最凹的地方，要剛好落在腰圍線上。',
        shapes: [
          path('s5-side-b', P.back.side, 'structure', { accent: 'indigo', duration: 1.6 }),
          path('s5-side-f', P.front.side, 'structure', { accent: 'indigo', delay: 1.5, duration: 1.6 }),
        ],
      },
      {
        id: 'step-6-back',
        stepNumber: 6,
        title: '後片：腰褶 d、e 與後中心 f',
        formula: `d = ${fmt(d.width)}、e = ${fmt(e.width)}、f = ${fmt(f.width)} cm`,
        action: `在後片腰圍線上畫兩個褶子：褶 d 的中心離後中心線 ${fmt(d.x)} cm，寬 ${fmt(d.width)} cm，褶尖從 A 點往下 ${fmt(d.topY)} cm；褶 e 的中心離後中心線 ${fmt(e.x)} cm，寬 ${fmt(e.width)} cm，褶尖從 A 點往下 ${fmt(e.topY)} cm。再把後中心線在腰圍處內收 ${fmt(f.width)} cm，上下用曲線連起來。`,
        why: '後背的腰部要收進去的量最多，所以要分成兩個褶子加後中心收腰。這樣每一處收的量不大，背部的曲線才順。',
        proTip: '褶尖的位置不能太高，要停在肩胛骨下方，不然背部會被拉出一個尖角。這些位置是新文化式原型的標準位置。',
        shapes: [
          dartShape('s6-d', 0, 'd', 0.1),
          dartShape('s6-e', 0, 'e', 0.9),
          path('s6-cb', P.back.cb, 'structure', { accent: 'indigo', delay: 1.8, duration: 1.4 }),
        ],
      },
      {
        id: 'step-7-front',
        stepNumber: 7,
        title: '前片：腰褶 a、b',
        formula: `a = ${fmt(a.width)}、b = ${fmt(db.width)} cm`,
        action: `前片畫兩個腰褶：褶 a 在 BP 正下方，寬 ${fmt(a.width)} cm，褶尖離 BP 約 2.5 cm；褶 b 在偏脇邊的位置，寬 ${fmt(db.width)} cm，褶尖朝向 BP。`,
        why: '前片的褶子要指向 BP，因為胸部是從這裡凸出來的，褶子順著它收，腰部的形狀才好看。褶尖停在 BP 下面一點，是為了不讓褶尖壓出尖角。',
        proTip: '褶子縫好後要倒向前中心。為了褶子縫起來好看，褶尖前 1 cm 要縫在布的中線上，慢慢收尖。',
        shapes: [
          dartShape('s7-a', b.dxF, 'a', 0.1),
          dartShape('s7-b', b.dxF, 'b', 0.9),
          path('s7-cf', P.front.cf, 'structure', { accent: 'indigo', delay: 1.8, duration: 1.4 }),
        ],
      },
      {
        id: 'step-8-hem',
        stepNumber: 8,
        title: '畫下襬線',
        formula: '下襬 = 臀圍線（水平）',
        action: '在臀圍線上畫水平的下襬線，連接脇邊曲線的末端和中心線。前後片都畫。',
        why: '下襬水平，穿起來才會平均垂下。脇邊曲線和下襬線相交的角度如果太尖，縫合後下襬會突出一個角，可以把轉角稍微修圓。',
        proTip: '如果衣長要更長，從臀圍線再往下延伸，脇邊順著原來的方向垂直往下就好（見 4-3）。',
        shapes: [
          path('s8-hem-b', P.back.hem, 'structure', { accent: 'indigo', duration: 1.0 }),
          path('s8-hem-f', P.front.hem, 'structure', { accent: 'indigo', delay: 0.9, duration: 1.0 }),
        ],
      },
      {
        id: 'step-9-finish',
        stepNumber: 9,
        title: '完成：收腰衣身',
        formula: `腰圍 ${fmt(finishWaist)} cm；臀圍 ${fmt(hipHalfFinish * 2)} cm`,
        action: `用粗線描出後片和前片的外框，標上褶子。檢查：脇邊曲線圓順；兩個褶子的褶尖有沒有落在正確的位置；腰圍 ${fmt(finishWaist)} cm，臀圍 ${fmt(hipHalfFinish * 2)} cm。`,
        why: '收腰衣身的版型靠細節撐起來：曲線順不順、褶尖準不準。畫完一定要再量一次腰圍和臀圍，確認沒有收過頭。',
        proTip: '裁剪前先用便宜的布做一件白胚，穿起來看看腰線和臀圍是否合適，再修版。',
        shapes: [
          path('s9-out-b', P.back.outline, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.4 }),
          path('s9-out-f', P.front.outline, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 2.2, duration: 2.4 }),
          text('s9-lb', pt(g.sideX / 2 + 1, yBL + 5), '後片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 4.4 }),
          text('s9-lf', sh(pt((g.sideX + g.bodyWidth) / 2, yBL + 5)), '前片', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 4.6 }),
        ],
      },
    ],
  };
}

const lesson: LessonModule = {
  id: '4-8',
  paramKeys: ['B', 'BL', 'W', 'H'],
  build,
};

export default lesson;
