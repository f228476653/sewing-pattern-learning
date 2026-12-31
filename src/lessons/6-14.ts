import type { PatternDraft, PatternShape } from '../types/pattern';
import {
  DASH,
  DASH_FINE,
  L,
  add,
  continuePath,
  dim,
  fmt,
  lerp,
  mul,
  path,
  point,
  pt,
  reverseSegs,
  segsToPath,
  smoothSegs,
  sloperUnderlay,
  text,
} from './kit';
import { fitViewBox, makeLesson, seq, tailoredFrame, type TailoredCfg } from './_unit6b';

/**
 * 6-14 絲瓜領（shawl collar）：領子和前身連在一起裁
 */
const cfg: TailoredCfg = {
  style: 'notch',
  overlap: 2,
  breakBelowBust: 6,
  stand: 2.5,
  lapelW: 8,
  gorgeDeg: 20,
  gorgeLen: 3,
  topDeg: 12,
  collarEndDeg: 100,
  collarTipLen: 4,
  layBack: 3,
  backStand: 3,
  backFall: 5,
  lapelBulge: 0.6,
  facingW: 7,
};

function build(params: Parameters<ReturnType<typeof makeLesson>['build']>[0]): PatternDraft {
  const f = tailoredFrame(params, cfg);
  const { g, TW, WL, K, T, r, nOut, B, F, Fs, Fo, E, frontX } = f;
  const w = cfg.lapelW;
  const Q1 = add(lerp(K, T, 0.5), mul(nOut, w * 0.75));
  const Q2 = add(add(T, mul(nOut, w)), mul(r, 2));
  const outerSegs = smoothSegs([K, Q1, Q2, Fo]);
  const outerD = segsToPath(outerSegs);
  const seamD = f.seam;
  const frontNeckD = segsToPath(g.frontNeckCurve);
  const diff = f.seamLen - f.bn;

  const base = sloperUnderlay(g, { part: 'front', prefix: 'base' });

  const steps: PatternDraft['steps'] = [
    {
      id: 'step-1-overlap',
      stepNumber: 1,
      title: '決定前打合い',
      formula: `打合い（持出）= ${fmt(cfg.overlap)} cm`,
      action: `絲瓜領是領子和前身連在一起的領子。先從前中心線向外量 ${fmt(cfg.overlap)} cm，畫前端線。這是單排釦常用的參考值。`,
      why: '左右前身要疊起來才扣得住。絲瓜領的衣服常常不扣，或只扣一顆，打合い不需要太大。',
      proTip: '有的款式不扣釦子，只用腰帶綁。這時候打合い也可以再多一些，讓前身更有包覆感。',
      shapes: seq([
        path('s1-cf', L(pt(TW, g.FNP.y - 3), pt(TW, WL)), 'construction', { dashArray: DASH, accent: 'indigo' }),
        path('s1-edge', L(pt(frontX, K.y - 6), pt(frontX, WL)), 'structure', { accent: 'amber' }),
        dim('s1-dim', pt(TW, WL - 4), pt(frontX, WL - 4), `${fmt(cfg.overlap)}`, { accent: 'amber', offset: { dx: 0, dy: -0.9 } }),
      ]),
    },
    {
      id: 'step-2-break',
      stepNumber: 2,
      title: '決定翻折止點',
      formula: '翻折止點 K：前端線上的一點',
      action: `在前端線上，從胸圍線往下量 ${fmt(cfg.breakBelowBust)} cm，做記號 K。絲瓜領的領子很長，一路翻到這一點，所以 K 常比西裝領低一些。這是設計值。`,
      why: 'K 決定領子往下翻多長。絲瓜領的特色是領子從後頸一路順著連到胸前，沒有缺口，K 越低，領口 V 字越深。',
      proTip: '想要領口比較保守，K 往上移；想要比較大方、有垂墜的感覺，K 往下移。',
      shapes: seq([
        path('s2-bust', L(pt(g.sidePoint.x - 1, g.bustLineY), pt(frontX + 2, g.bustLineY)), 'construction', { dashArray: DASH_FINE }),
        point('s2-k', K, 'K', { labelOffset: { dx: 0.7, dy: 0.3 }, anchor: 'start', accent: 'amber' }),
        dim('s2-dim', pt(frontX + 1.6, g.bustLineY), pt(frontX + 1.6, K.y), `${fmt(cfg.breakBelowBust)}`, { orientation: 'vertical', accent: 'amber', offset: { dx: 1.0, dy: 0 } }),
      ]),
    },
    {
      id: 'step-3-roll',
      stepNumber: 3,
      title: '畫翻折線',
      formula: `T = 肩線延長 ${fmt(cfg.stand)} cm；翻折線 = K～T 再往上延長`,
      action: `沿著前肩線，從 SNP 往領圍方向延長 ${fmt(cfg.stand)} cm 得到 T，把 K 和 T 連成直線，再往上延長，這是翻折線。延長出去的部分，就是後領要接上去的方向。`,
      why: '領子沿著翻折線折過去。絲瓜領的前身和領子是一體的，翻折線一路從 K 畫到後頸，領子才會順著身體自然翻下來。',
      proTip: '領座高度常用 2～3 cm，是設計值。翻折線要用尺畫直，不要畫成弧線，後面的倒し量才算得準。',
      shapes: seq([
        path('s3-sh', L(B, T), 'construction', { dashArray: DASH_FINE, accent: 'indigo' }),
        point('s3-t', T, 'T', { labelOffset: { dx: -0.4, dy: -0.5 }, anchor: 'end', accent: 'amber' }),
        dim('s3-stand', B, T, `${fmt(cfg.stand)}`, { accent: 'amber', offset: { dx: 0, dy: 0.9 } }),
        path('s3-roll', L(K, T), 'construction', { dashArray: DASH, accent: 'amber', strokeWidth: 1.2 }),
        path('s3-ext', L(T, f.rollTop), 'construction', { dashArray: DASH_FINE, accent: 'amber' }),
        text('s3-name', pt(lerp(K, T, 0.5).x - 0.8, lerp(K, T, 0.5).y), '翻折線', { anchor: 'end', accent: 'amber', weight: 'semibold' }),
      ]),
    },
    {
      id: 'step-4-backlen',
      stepNumber: 4,
      title: '後領的平行線',
      formula: `BE = 後領圍長 ${fmt(f.bn)} cm（和翻折線平行）`,
      action: `用皮尺量原型後領圍的長度，約 ${fmt(f.bn)} cm。從 SNP（記為 B）畫一條和翻折線平行的線，長度 ${fmt(f.bn)} cm，終點是 E。`,
      why: '領子後面這一段要縫在後領圍上，所以長度一定要等於後領圍的長度。先畫一條平行的線，就是最直立的情況：領子像一個圈圈直直立起來。',
      proTip: '一定要用皮尺沿著領圍曲線量，不能用直尺量兩端的直線距離，量出來會偏短。',
      shapes: seq([
        path('s4-par', L(B, E), 'construction', { accent: 'indigo', dashArray: DASH }),
        point('s4-e', E, 'E', { labelOffset: { dx: 0.4, dy: 0.9 }, anchor: 'start', accent: 'amber' }),
        text('s4-len', pt(B.x - 3.0, B.y - 3.0), `BE = ${fmt(f.bn)}`, { anchor: 'end', accent: 'indigo', weight: 'semibold' }),
      ]),
    },
    {
      id: 'step-5-laybak',
      stepNumber: 5,
      title: '後領劈開：倒し量',
      formula: `倒し ${fmt(cfg.layBack)} cm；BF 長度不變 = ${fmt(f.bn)} cm`,
      action: `以 B 為圓心，把 E 向外轉開，讓 E 移動 ${fmt(cfg.layBack)} cm 變成 F。轉的時候 BF 的長度仍是 ${fmt(f.bn)} cm。這個轉開的角度，就是後領劈開（倒し）的角度。`,
      why: '領子如果直直立起，會緊緊貼住脖子，翻下來的外圈又太短。轉開一個角度，領子才會往外倒下來，外圈變長，自然服貼在頸部和肩膀上。',
      proTip: `倒し量常用 2.5～3 cm，是參考值。量大一點，領子倒得比較低；量少一點，領子立得比較高。這一課用 ${fmt(cfg.layBack)} cm。`,
      shapes: seq([
        path('s5-tilt', L(B, F), 'construction', { accent: 'amber', dashArray: DASH }),
        point('s5-f', F, 'F', { labelOffset: { dx: -0.6, dy: -0.4 }, anchor: 'end', accent: 'amber' }),
        dim('s5-lb', E, F, `${fmt(cfg.layBack)}`, { accent: 'amber', offset: { dx: -0.2, dy: -1.0 } }),
      ]),
    },
    {
      id: 'step-6-cb',
      stepNumber: 6,
      title: '後中心線與領寬',
      formula: `領座 ${fmt(cfg.backStand)} cm ＋ 領面 ${fmt(cfg.backFall)} cm`,
      action: `把 B 到 F 畫成圓順的曲線，這是領子接後領圍的線。從 F 垂直這條線畫後中心線：先量 ${fmt(cfg.backStand)} cm（領座），再往外量 ${fmt(cfg.backFall)} cm（領面），共 ${fmt(cfg.backStand + cfg.backFall)} cm，終點是 Fo。`,
      why: '絲瓜領的領面比一般領子更寬，因為前面要翻出一大片蓋在胸前，後面也要有足夠的寬度，領子才會順順地連起來。',
      proTip: `領寬是設計值：絲瓜領常用 7～9 cm 左右。這裡用 ${fmt(cfg.backStand + cfg.backFall)} cm。後領越寬，領子越有份量。`,
      shapes: seq([
        path('s6-seam', seamD, 'structure', { accent: 'indigo' }),
        path('s6-cb', L(F, Fo), 'structure', { accent: 'indigo' }),
        dim('s6-stand', F, Fs, `${fmt(cfg.backStand)}`, { accent: 'amber', offset: { dx: -0.4, dy: -1.1 } }),
        dim('s6-fall', Fs, Fo, `${fmt(cfg.backFall)}`, { accent: 'amber', offset: { dx: -0.4, dy: -1.1 } }),
        text('s6-t', pt(F.x - 0.8, F.y - 1.6), '後中心', { anchor: 'end', accent: 'indigo', weight: 'semibold' }),
      ]),
    },
    {
      id: 'step-7-outer',
      stepNumber: 7,
      title: '畫領子外緣（翻領連到前身）',
      formula: `翻領最寬處 ${fmt(w)} cm（垂直翻折線）`,
      action: `從 K 開始，沿翻折線往上，領子逐漸變寬，在肩線附近最寬，約 ${fmt(w)} cm（垂直翻折線量）。再用圓順的曲線連到後領的 Fo 點。整條外緣一筆畫完，沒有缺口、沒有轉角。`,
      why: '絲瓜領的前身和領子是同一片布。外緣是一條連續的曲線，所以看起來像絲瓜一樣流暢。這條線要自然、不能有折角。',
      proTip: '外緣曲線的弧度是設計值。可以先用軟尺或曲線尺擺出形狀，確定順了再描。弧度太大領子會鬆垮，太小又不夠柔和。',
      shapes: seq([
        path('s7-outer', outerD, 'structure', { accent: 'indigo', strokeWidth: 1.3, duration: 2.0 }),
        point('s7-q', Q2, '', { accent: 'amber' }),
        text('s7-w', pt(Q2.x + 0.8, Q2.y - 0.6), `最寬 ${fmt(w)}`, { anchor: 'start', accent: 'amber', weight: 'semibold' }),
      ]),
    },
    {
      id: 'step-8-length',
      stepNumber: 8,
      title: '校正領圍長度',
      formula: `領圍曲線 BF ≈ 後領圍 ${fmt(f.bn)} cm`,
      action: `用皮尺沿著領圍曲線 BF 量一次，約 ${fmt(f.seamLen)} cm；原型後領圍是 ${fmt(f.bn)} cm，差 ${fmt(Math.abs(diff))} cm。${Math.abs(diff) < 0.3 ? '差距很小，不用修正。' : '如果差距超過 0.3 cm，就把曲線修平一點或修彎一點，直到長度相同。'}`,
      why: '領子是縫在後領圍上的，兩邊要一樣長。領子短了，衣身會被拉皺；長了會鬆浮。曲線比直線長，所以量的時候要沿著曲線量。',
      proTip: '電腦畫出來的曲線和手畫的會有點差。實際做時一定要自己量，差一點點可以在縫的時候用「吃勢」處理。',
      shapes: seq([
        path('s8-seam', seamD, 'structure', { accent: 'amber', strokeWidth: 1.5, duration: 1.4 }),
        text('s8-t', pt(B.x - 5.5, B.y - 5.0), `領圍曲線 ${fmt(f.seamLen)} cm`, { anchor: 'end', accent: 'amber', weight: 'semibold' }),
      ]),
    },
    {
      id: 'step-9-clip',
      stepNumber: 9,
      title: '在彎折點打剪口',
      formula: '剪口：在 SNP 的領圍彎折點',
      action: '在領圍線轉彎的地方（SNP 附近）標上一個小剪口，兩邊各剪 0.3 cm 深。這是縫合時對點用的記號，也是後頸領圍曲線和肩線的對位點。',
      why: '絲瓜領的領圍線是一條彎曲的長線，縫的時候容易愈縫愈歪。彎折點的剪口讓你知道領子和衣身要在哪裡對上，也避免布被拉長。',
      proTip: '剪口不要超過縫份的一半，避免縫合後破洞。如果布料容易鬚邊，用記號筆或粉片做記號就好。',
      shapes: seq([
        path('s9-clip', `M ${(B.x - 0.4).toFixed(2)} ${(B.y - 0.5).toFixed(2)} L ${B.x.toFixed(2)} ${B.y.toFixed(2)} L ${(B.x - 0.4).toFixed(2)} ${(B.y + 0.5).toFixed(2)}`, 'structure', { accent: 'amber', strokeWidth: 1.6 }),
        text('s9-t', pt(B.x + 1.2, B.y - 1.2), '剪口（SNP）', { anchor: 'start', accent: 'amber', weight: 'semibold' }),
      ]),
    },
    {
      id: 'step-10-finish',
      stepNumber: 10,
      title: '完成：領子與前身連裁的外形',
      formula: '一片：前身 ＋ 翻領 ＋ 後領（後中心連接）',
      action: '把外框描成粗線：肩線、領圍曲線、後中心線、領子外緣、前端線。虛線是翻折線和原來的前領圍，原來的前領圍不用剪開（領子折起來蓋住它）。',
      why: '因為領子和前身是一片，所以不需要串口線、也沒有缺口。折起來的領子會自己形成前面的 V 字領口。',
      proTip: '絲瓜領要另外做同樣形狀的貼邊（或用同布裡襯），沿著領子外緣和前端縫合翻出來，領子才有兩層布，翻起來比較挺。',
      shapes: ((): PatternShape[] => {
        const piece = `${L(g.frontSP, B)} ${continuePath([f.seamSeg])} ${L(F, Fo).replace(/^M [\d.-]+ [\d.-]+ /, '')} ${continuePath(reverseSegs(outerSegs))} ${L(K, pt(frontX, WL), pt(g.sideX, WL)).replace(/^M [\d.-]+ [\d.-]+ /, '')}`;
        return seq([
          path('s10-piece', piece, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 3.0 }),
          path('s10-neck', frontNeckD, 'construction', { accent: 'amber', dashArray: DASH, delay: 2.6, duration: 1.0 }),
          text('s10-l', pt(lerp(g.sidePoint, pt(TW, WL), 0.5).x - 1, (g.bustLineY + WL) / 2 + 5), '前片（連領）', { anchor: 'middle', size: 'lg', accent: 'slate', weight: 'semibold', delay: 3.2 }),
        ], 0.5);
      })(),
    },
  ];

  const all: PatternShape[] = [...base, ...steps.flatMap((s) => s.shapes)];
  return {
    viewBox: fitViewBox(all, { left: 3, right: 5, top: 4, bottom: 4 }, { minX: g.sideX - 1, maxY: WL + 3 }),
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '前打合い', formula: '參考值', value: `${fmt(cfg.overlap)} cm` },
      { label: '領座', formula: '肩線延長', value: `${fmt(cfg.stand)} cm` },
      { label: '後領圍長', formula: '量原型後領圍', value: `${fmt(f.bn)} cm` },
      { label: '倒し量', formula: '參考 2.5～3 cm', value: `${fmt(cfg.layBack)} cm` },
    ],
    base,
    steps,
  };
}

export default makeLesson('6-14', build);
