import type { LessonModule, PatternDraft, PatternShape } from '../types/pattern';
import { L, computeBodiceGeometry, fmt, path, pt, text, withDefaults, type Pt } from './kit';
import { computeSleeveGeometry } from './_sleeveGeometry';
import { sampleSegs } from './_unit4a';
import { numberSteps, sequence, smoothPoly, shiftP, rev } from './_unit7a';
import { neckInfo } from './_unit6a';

/**
 * 7-1 版型款式應用：從款式圖到版型的工作流程（觀念課，用簡單的圖解說明）
 * 這一課每一步都是一張獨立的圖，所以所有線條都設成「只在自己的步驟顯示」。
 */
const T = true;
const W = 92; // 畫布寬
const K = W / 63;

const line = (id: string, p: Pt[], opts: Parameters<typeof path>[3] = {}, role: 'structure' | 'construction' = 'structure'): PatternShape =>
  path(id, L(...p), role, { transient: T, ...(role === 'construction' ? { dashArray: '0.7 0.5' } : {}), ...opts });
const shape = (id: string, p: Pt[], opts: Parameters<typeof path>[3] = {}): PatternShape =>
  path(id, `${L(...p)} Z`, 'structure', { transient: T, ...opts });
const label = (id: string, p: Pt, s: string, opts: Parameters<typeof text>[3] = {}): PatternShape =>
  text(id, p, s, { anchor: 'middle', accent: 'slate', weight: 'semibold', ...opts });
const box = (id: string, x: number, y: number, w: number, h: number, s: string, accent: 'indigo' | 'amber' = 'indigo', delay = 0): PatternShape[] => [
  shape(`${id}-b`, [pt(x, y), pt(x + w, y), pt(x + w, y + h), pt(x, y + h)], { accent, fill: accent === 'indigo' ? 'rgba(79,70,229,0.08)' : 'rgba(217,119,6,0.12)', delay, duration: 0.6 }),
  label(`${id}-t`, pt(x + w / 2, y + h / 2 + 0.5 * K), s, { delay: delay + 0.3, accent: accent === 'indigo' ? 'indigo' : 'amber' }),
];
const arrow = (id: string, a: Pt, b: Pt, delay = 0): PatternShape[] => {
  const d = pt(b.x - a.x, b.y - a.y);
  const l = Math.hypot(d.x, d.y) || 1;
  const u = pt(d.x / l, d.y / l);
  const n = pt(-u.y, u.x);
  const h = 1.1;
  return [
    line(`${id}-l`, [a, b], { accent: 'amber', delay, duration: 0.5 }),
    line(`${id}-h`, [pt(b.x - u.x * h + n.x * h * 0.5, b.y - u.y * h + n.y * h * 0.5), b, pt(b.x - u.x * h - n.x * h * 0.5, b.y - u.y * h - n.y * h * 0.5)], { accent: 'amber', delay: delay + 0.4, duration: 0.2 }),
  ];
};
const bbox = (ps: Pt[]) => ({ minX: Math.min(...ps.map((q) => q.x)), minY: Math.min(...ps.map((q) => q.y)), maxX: Math.max(...ps.map((q) => q.x)), maxY: Math.max(...ps.map((q) => q.y)) });
const ellipse = (cx: number, cy: number, a: number, b: number, n = 40): Pt[] =>
  Array.from({ length: n }, (_, i) => pt(cx + a * Math.cos((2 * Math.PI * i) / n), cy + b * Math.sin((2 * Math.PI * i) / n)));

function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const p = withDefaults(params);
  const g = computeBodiceGeometry(params);
  const sg = computeSleeveGeometry(params);
  const info = neckInfo(g);
  const ahB = g.backArmholeLength;
  const ahF = g.frontArmholeLength;
  const cap = sg.capLength;
  const viewBox = { minX: -3, minY: -3, width: W, height: 62 };

  /* ----- 步驟 1：流程圖 ----- */
  const bw = 19;
  const bh = 9;
  const gx = 4.2;
  const row1 = 8;
  const row2 = 30;
  const flow: Array<[string, number, number, 'indigo' | 'amber']> = [
    ['① 讀款式圖', 0, row1, 'indigo'],
    ['② 定鬆份、衣長', 1, row1, 'indigo'],
    ['③ 畫衣身', 2, row1, 'amber'],
    ['④ 畫袖子', 3, row1, 'amber'],
    ['⑤ 畫領子', 0, row2, 'amber'],
    ['⑥ 畫細節', 1, row2, 'amber'],
    ['⑦ 檢查縫線', 2, row2, 'indigo'],
  ];
  const fx = (i: number) => 0 + i * (bw + gx);
  const step1: PatternShape[] = [
    ...flow.flatMap(([s, i, y, a], n) => box(`s1-${n}`, fx(i), y, bw, bh, s, a, n * 0.45)),
    ...[0, 1, 2].flatMap((i) => arrow(`s1-a${i}`, pt(fx(i) + bw + 0.3, row1 + bh / 2), pt(fx(i + 1) - 0.3, row1 + bh / 2), 0.4 + i * 0.5)),
    ...arrow('s1-ad', pt(fx(3) + bw / 2, row1 + bh + 0.3), pt(fx(0) + bw / 2 + 3, row2 - 0.3), 2.2).map((s) => s),
    ...[0, 1].flatMap((i) => arrow(`s1-b${i}`, pt(fx(i) + bw + 0.3, row2 + bh / 2), pt(fx(i + 1) - 0.3, row2 + bh / 2), 2.8 + i * 0.5)),
    label('s1-note', pt(W / 2 - 3, row2 + bh + 7 * K), '每一步都要「回頭看一眼」前面的決定', { size: 'md', delay: 4, accent: 'amber' }),
  ];

  /* ----- 步驟 2：款式圖 ----- */
  const cx = 24;
  const garment: Pt[] = [pt(cx - 4, 9), pt(cx - 14, 13), pt(cx - 15, 40), pt(cx + 15, 40), pt(cx + 14, 13), pt(cx + 4, 9)];
  const neckV: Pt[] = [pt(cx - 4, 9), pt(cx, 14), pt(cx + 4, 9)];
  const sleeveL: Pt[] = [pt(cx - 14, 13), pt(cx - 22, 32), pt(cx - 17, 34), pt(cx - 13, 22)];
  const sleeveR: Pt[] = [pt(cx + 14, 13), pt(cx + 22, 32), pt(cx + 17, 34), pt(cx + 13, 22)];
  const callout = (id: string, from: Pt, y: number, s: string, d: number): PatternShape[] => [
    line(`${id}-l`, [from, pt(48, y)], { accent: 'amber', delay: d, duration: 0.5 }, 'construction'),
    label(`${id}-t`, pt(50, y + 0.5 * K), s, { anchor: 'start', delay: d + 0.3 }),
  ];
  const step2: PatternShape[] = [
    ...sequence([
      shape('s2-body', garment, { accent: 'indigo', duration: 1.0 }),
      line('s2-neck', neckV, { accent: 'indigo', duration: 0.5 }),
      shape('s2-sl-l', sleeveL, { accent: 'indigo', duration: 0.6 }),
      shape('s2-sl-r', sleeveR, { accent: 'indigo', duration: 0.6 }),
      line('s2-cf', [pt(cx, 14), pt(cx, 40)], { accent: 'indigo', duration: 0.6 }, 'construction'),
    ], 0, 0.5),
    ...callout('s2-c1', pt(cx + 3, 11), 10, '領型：翻領？平領？', 2.6),
    ...callout('s2-c2', pt(cx, 24), 18, '門襟：前開？套頭？', 3.1),
    ...callout('s2-c3', pt(cx + 20, 28), 26, '袖型：長袖？連袖？', 3.6),
    ...callout('s2-c4', pt(cx + 15, 40), 34, '衣長：到哪裡？', 4.1),
    ...callout('s2-c5', pt(cx + 8, 24), 42, '細節：口袋、釦子、剪接', 4.6),
    label('s2-bottom', pt(W / 2 - 3, 53), '把款式圖上看得到的每個特徵，寫成清單', { size: 'sm', delay: 5.2, accent: 'amber' }),
  ];

  /* ----- 步驟 3：尺寸設定表 ----- */
  const colX = [0, 22, 50, 70];
  const rows = [
    ['款式', '胸圍鬆份（加在 B 上）', '衣長', '袖襱底下降'],
    ['合身', 'B + 12～16', '腰線附近', '0～1 cm'],
    ['一般（襯衫）', 'B + 16～20', '腰下 18～22', '1.5～2 cm'],
    ['寬鬆（外套）', 'B + 24 以上', '及臀以下', '3～5 cm'],
  ];
  const tableTop = 6;
  const rh = 8;
  const step3: PatternShape[] = [
    ...[0, 1, 2, 3, 4].map((i) => line(`s3-h${i}`, [pt(-1, tableTop + i * rh), pt(W - 5, tableTop + i * rh)], { accent: 'indigo', delay: i * 0.2, duration: 0.5 })),
    ...colX.map((x, i) => line(`s3-v${i}`, [pt(x - 1, tableTop), pt(x - 1, tableTop + 4 * rh)], { accent: 'indigo', delay: 0.4, duration: 0.5 })),
    line('s3-vend', [pt(W - 5, tableTop), pt(W - 5, tableTop + 4 * rh)], { accent: 'indigo', delay: 0.4, duration: 0.5 }),
    ...rows.flatMap((r, ri) =>
      r.map((c, ci) => label(`s3-c${ri}-${ci}`, pt(colX[ci] + 0.5, tableTop + ri * rh + 5), c, { anchor: 'start', size: ri === 0 ? 'sm' : 'sm', accent: ri === 0 ? 'amber' : 'slate', delay: 0.8 + ri * 0.3 })),
    ),
    label('s3-n1', pt(0, tableTop + 4 * rh + 6), `原型本身已含 12 cm 鬆份（身寬 = B/2 + 6）。你的 B = ${fmt(p.B)} cm`, { anchor: 'start', delay: 2.4, accent: 'amber' }),
    label('s3-n2', pt(0, tableTop + 4 * rh + 6 + 2.4 * K), '以上都是常用的參考值，會因布料、內搭、設計而不同', { anchor: 'start', delay: 2.8, accent: 'slate' }),
  ];

  /* ----- 步驟 4：鬆份橫剖面圖 ----- */
  const ecx = 24;
  const ecy = 28;
  const levels: Array<[string, number, 'indigo' | 'amber' | 'slate']> = [
    [`人體胸圍 B = ${fmt(p.B)}`, 0, 'slate'],
    [`原型 B + 12 = ${fmt(p.B + 12)}`, 12, 'indigo'],
    [`襯衫 B + 18 = ${fmt(p.B + 18)}`, 18, 'amber'],
    [`外套 B + 24 = ${fmt(p.B + 24)}`, 24, 'indigo'],
  ];
  const step4: PatternShape[] = [
    ...levels.flatMap(([s, ease, a], i) => {
      const ra = 9 + ease * 0.3;
      const rb = 6.2 + ease * 0.21;
      const ring = ellipse(ecx, ecy, ra, rb);
      return [
        shape(`s4-e${i}`, ring, { accent: a === 'slate' ? 'indigo' : a, fill: i === 0 ? 'rgba(100,116,139,0.18)' : undefined, strokeWidth: i === 0 ? 1.3 : 1, delay: i * 0.8, duration: 0.9 }),
        line(`s4-l${i}`, [pt(ecx + ra * 0.72, ecy - rb * 0.69), pt(56, 8 + i * 8)], { accent: 'amber', delay: i * 0.8 + 0.5, duration: 0.4 }, 'construction'),
        label(`s4-t${i}`, pt(57, 8 + i * 8 + 0.5 * K), s, { anchor: 'start', accent: a, delay: i * 0.8 + 0.7 }),
      ];
    }),
    label('s4-note', pt(W / 2 - 3, 55), '鬆份越大，衣服離身體越遠，手臂越好動', { delay: 3.6, accent: 'amber' }),
  ];

  /* ----- 步驟 5：衣長 ----- */
  const BL = p.BL;
  const f5 = 46 / (BL + 50);
  const yy = (real: number) => 4 + real * f5;
  const sil: Array<[number, number]> = [
    [0, 3],
    [2, 9.5],
    [0.5 * BL, 8],
    [BL, 6.2],
    [BL + 18, 8.6],
    [BL + 50, 5.6],
  ];
  const fcx = 20;
  const rightSide = smoothPoly(sil.map(([y, w]) => pt(fcx + w, yy(y))), 8);
  const leftSide = smoothPoly(sil.map(([y, w]) => pt(fcx - w, yy(y))), 8);
  const silhouette = [...leftSide, ...rev(rightSide)];
  const lenRows: Array<[string, number]> = [
    [`短版：到腰線（背長 ${fmt(BL)}）`, BL],
    [`及臀：腰線下 18（${fmt(BL + 18)}）`, BL + 18],
    [`長版：腰線下 30（${fmt(BL + 30)}）`, BL + 30],
    [`膝上：腰線下 45（${fmt(BL + 45)}）`, BL + 45],
  ];
  const step5: PatternShape[] = [
    shape('s5-body', silhouette, { accent: 'indigo', fill: 'rgba(100,116,139,0.10)', delay: 0, duration: 1.4 }),
    ...lenRows.flatMap(([s, real], i) => [
      line(`s5-h${i}`, [pt(fcx - 13, yy(real)), pt(fcx + 13, yy(real))], { accent: 'amber', delay: 1.2 + i * 0.6, duration: 0.6 }, 'construction'),
      label(`s5-t${i}`, pt(fcx + 15, yy(real) + 0.5 * K), s, { anchor: 'start', delay: 1.5 + i * 0.6, accent: 'amber' }),
    ]),
    label('s5-n', pt(fcx + 15, yy(0) + 4), '背長 = 後頸點到腰圍線', { anchor: 'start', delay: 0.6, accent: 'slate' }),
    label('s5-n2', pt(fcx + 15, yy(0) + 4 + 2.2 * K), '衣長都是從後頸點量下來', { anchor: 'start', delay: 0.9, accent: 'slate' }),
  ];

  /* ----- 步驟 6：衣身、袖子、領子的連動 ----- */
  const backArm = sampleSegs(g.backArmhole, 10);
  const frontArm = sampleSegs([...g.frontArmholeUpper, ...g.frontArmholeLower], 8);
  const armBox = bbox([...backArm, ...frontArm]);
  const aDx = 2 - armBox.minX;
  const aDy = 12 - armBox.minY;
  const capPoly = [...rev(sampleSegs(sg.backCap, 10)), ...sampleSegs(sg.frontCap, 10).slice(1)];
  const capBox = bbox(capPoly);
  const cDx = 26 - capBox.minX;
  const cDy = 14 - capBox.minY;
  const nb = sampleSegs(g.backNeckCurve, 12);
  const nf = sampleSegs(g.frontNeckCurve, 8);
  const nbBox = bbox(nb);
  const nfBox = bbox(nf);
  const nxLeft = 72;
  const step6: PatternShape[] = [
    ...sequence([
      line('s6-ab', shiftP(backArm, aDx, aDy), { accent: 'indigo', duration: 1.0 }),
      line('s6-af', shiftP(frontArm, aDx, aDy), { accent: 'amber', duration: 1.0 }),
      line('s6-cap', shiftP(capPoly, cDx, cDy), { accent: 'indigo', strokeWidth: 1.2, duration: 1.4 }),
      line('s6-nb', shiftP(nb, nxLeft - nbBox.minX, 12 - nbBox.minY), { accent: 'indigo', duration: 0.8 }),
      line('s6-nf', shiftP(nf, nxLeft - nfBox.minX, 26 - nfBox.minY), { accent: 'amber', duration: 0.8 }),
    ], 0, 0.9),
    label('s6-ta', pt(2, 8), '衣身袖襱', { anchor: 'start', size: 'md', delay: 0.3 }),
    label('s6-tb', pt(26, 8), '袖山曲線', { anchor: 'start', size: 'md', delay: 1.2 }),
    label('s6-tc', pt(nxLeft, 8), '領圍', { anchor: 'start', size: 'md', delay: 2.4 }),
    label('s6-a1', pt(2, aDy + armBox.maxY - armBox.minY + 4), `後 AH ${fmt(ahB)}`, { anchor: 'start', accent: 'indigo', delay: 1.0 }),
    label('s6-a2', pt(2, aDy + armBox.maxY - armBox.minY + 4 + 2.2 * K), `前 AH ${fmt(ahF)}`, { anchor: 'start', accent: 'amber', delay: 1.2 }),
    label('s6-a3', pt(2, aDy + armBox.maxY - armBox.minY + 4 + 4.4 * K), `合計 ${fmt(ahB + ahF)}`, { anchor: 'start', accent: 'slate', delay: 1.4 }),
    label('s6-b1', pt(26, cDy + capBox.maxY - capBox.minY + 4), `袖山曲線 ${fmt(cap)}`, { anchor: 'start', accent: 'indigo', delay: 2.0 }),
    label('s6-b2', pt(26, cDy + capBox.maxY - capBox.minY + 4 + 2.2 * K), `吃勢 = ${fmt(cap)} − ${fmt(ahB + ahF)} = ${fmt(sg.ease)}`, { anchor: 'start', accent: 'amber', delay: 2.4 }),
    label('s6-c1', pt(nxLeft, 38), `後 ${fmt(info.back)}`, { anchor: 'start', accent: 'indigo', delay: 3.0 }),
    label('s6-c2', pt(nxLeft, 38 + 2.2 * K), `前 ${fmt(info.front)}`, { anchor: 'start', accent: 'amber', delay: 3.2 }),
    label('s6-c3', pt(nxLeft, 38 + 4.4 * K), `領子 ${fmt(info.total)}`, { anchor: 'start', accent: 'slate', delay: 3.4 }),
  ];

  /* ----- 步驟 7：細節（釦子、口袋） ----- */
  const px = 10;
  const pw = 30;
  const top = 8;
  const bot = 50;
  const nBtn = 5;
  const y1 = top + 8;
  const yN = bot - 5;
  const gap = (yN - y1) / (nBtn - 1);
  const pocketX = px + 6;
  const step7: PatternShape[] = [
    shape('s7-panel', [pt(px, top), pt(px + pw, top), pt(px + pw, bot), pt(px, bot)], { accent: 'indigo', duration: 0.9 }),
    line('s7-cf', [pt(px + pw - 4, top), pt(px + pw - 4, bot)], { accent: 'indigo', delay: 0.6, duration: 0.5 }, 'construction'),
    ...Array.from({ length: nBtn }, (_, i) =>
      path(`s7-b${i}`, `M ${px + pw - 4 + 0.6} ${y1 + gap * i} A 0.6 0.6 0 1 1 ${px + pw - 4 - 0.6} ${y1 + gap * i} A 0.6 0.6 0 1 1 ${px + pw - 4 + 0.6} ${y1 + gap * i}`, 'structure', { transient: T, accent: 'amber', delay: 1.0 + i * 0.3, duration: 0.3 }),
    ),
    shape('s7-pocket', [pt(pocketX, top + 14), pt(pocketX + 10, top + 14), pt(pocketX + 10, top + 26), pt(pocketX, top + 26)], { accent: 'indigo', fill: 'rgba(79,70,229,0.08)', delay: 2.4, duration: 0.8 }),
    label('s7-t1', pt(px + pw + 4, y1 + 1), `最上一顆：領圍線下 7`, { anchor: 'start', delay: 1.0, accent: 'amber' }),
    label('s7-t2', pt(px + pw + 4, y1 + 1 + 2.2 * K), `最下一顆：腰線下 6`, { anchor: 'start', delay: 1.2, accent: 'amber' }),
    label('s7-t3', pt(px + pw + 4, y1 + 1 + 4.4 * K), `釦距 = (下 − 上) ÷ (${nBtn} − 1)`, { anchor: 'start', delay: 1.4, accent: 'amber' }),
    label('s7-t4', pt(px + pw + 4, y1 + 12), `口袋：寬 10～11、高 12`, { anchor: 'start', delay: 2.6, accent: 'indigo' }),
    label('s7-t5', pt(px + pw + 4, y1 + 12 + 2.2 * K), `上緣約在胸圍線附近`, { anchor: 'start', delay: 2.8, accent: 'indigo' }),
    label('s7-t6', pt(px + pw + 4, y1 + 12 + 4.4 * K), `貼邊、前立：寬 3～5`, { anchor: 'start', delay: 3.0, accent: 'indigo' }),
  ];

  /* ----- 步驟 8：布性縮率 ----- */
  const sw = 20;
  const shrink = 0.03;
  const after = sw * (1 - shrink);
  const demoLen = 60;
  const need = demoLen / (1 - shrink);
  const finishedChest = p.B + 18;
  const step8: PatternShape[] = [
    shape('s8-before', [pt(4, 12), pt(4 + sw, 12), pt(4 + sw, 12 + sw), pt(4, 12 + sw)], { accent: 'indigo', fill: 'rgba(79,70,229,0.08)', duration: 0.9 }),
    shape('s8-after', [pt(4, 12), pt(4 + after, 12), pt(4 + after, 12 + after), pt(4, 12 + after)], { accent: 'amber', fill: 'rgba(217,119,6,0.15)', delay: 1.0, duration: 0.9 }),
    label('s8-t1', pt(4 + sw / 2, 9), '洗前 20 × 20', { accent: 'indigo', delay: 0.5 }),
    label('s8-t2', pt(4 + sw / 2, 12 + sw + 4), `洗後 ${fmt(after)} × ${fmt(after)}`, { accent: 'amber', delay: 1.5 }),
    label('s8-f1', pt(32, 16), '縮率 = (洗前 − 洗後) ÷ 洗前', { anchor: 'start', delay: 2.0, accent: 'slate' }),
    label('s8-f2', pt(32, 16 + 2.4 * K), `例：(20 − ${fmt(after)}) ÷ 20 = ${fmt(shrink * 100, 0)}%`, { anchor: 'start', delay: 2.3, accent: 'amber' }),
    label('s8-f3', pt(32, 16 + 5.4 * K), `衣長要 ${demoLen} cm：`, { anchor: 'start', delay: 2.8, accent: 'slate' }),
    label('s8-f4', pt(32, 16 + 7.6 * K), `紙型畫 ${demoLen} ÷ (1 − ${shrink}) = ${fmt(need)} cm`, { anchor: 'start', delay: 3.1, accent: 'amber' }),
    label('s8-f5', pt(32, 16 + 10.6 * K), `胸圍成品 ${fmt(finishedChest)} cm 同理：`, { anchor: 'start', delay: 3.6, accent: 'slate' }),
    label('s8-f6', pt(32, 16 + 12.8 * K), `紙型畫 ${fmt(finishedChest / (1 - shrink))} cm`, { anchor: 'start', delay: 3.9, accent: 'amber' }),
  ];

  /* ----- 步驟 9：檢查縫線長度 ----- */
  const rowsB: Array<{ a: string; la: number; b: string; lb: number; note: string }> = [
    { a: '後肩線', la: g.backShoulderLength, b: '前肩線', lb: g.frontShoulderLength, note: `後肩多 ${fmt(g.backShoulderLength - g.frontShoulderLength)}（原型是肩褶量）` },
    { a: '袖山曲線', la: cap, b: '袖襱 AH', lb: ahB + ahF, note: `袖山多 ${fmt(sg.ease)}（吃勢）` },
    { a: '領子縫線', la: info.total, b: '衣身領圍', lb: info.total, note: '一樣長' },
  ];
  const scale = Math.min(1, 62 / Math.max(cap, ahB + ahF, info.total, g.backShoulderLength));
  const step9: PatternShape[] = rowsB.flatMap((r, i) => {
    const y = 8 + i * 17;
    return [
      shape(`s9-a${i}`, [pt(2, y), pt(2 + r.la * scale, y), pt(2 + r.la * scale, y + 3), pt(2, y + 3)], { accent: 'indigo', fill: 'rgba(79,70,229,0.12)', delay: i * 1.0, duration: 0.7 }),
      shape(`s9-b${i}`, [pt(2, y + 5), pt(2 + r.lb * scale, y + 5), pt(2 + r.lb * scale, y + 8), pt(2, y + 8)], { accent: 'amber', fill: 'rgba(217,119,6,0.15)', delay: i * 1.0 + 0.4, duration: 0.7 }),
      label(`s9-ta${i}`, pt(2 + r.la * scale + 1.5, y + 2.2), `${r.a} ${fmt(r.la)}`, { anchor: 'start', delay: i * 1.0 + 0.6, accent: 'indigo' }),
      label(`s9-tb${i}`, pt(2 + r.lb * scale + 1.5, y + 7.2), `${r.b} ${fmt(r.lb)}`, { anchor: 'start', delay: i * 1.0 + 1.0, accent: 'amber' }),
      label(`s9-tn${i}`, pt(2, y + 11.8), r.note, { anchor: 'start', delay: i * 1.0 + 1.3, accent: 'slate', size: 'sm' }),
    ];
  });

  /* ----- 步驟 10：總整理 ----- */
  const list = [
    '1. 款式圖拆成清單：領、門襟、袖、長度、細節',
    '2. 定尺寸：胸圍鬆份、衣長、袖襱底、袖長',
    '3. 衣身：從原型改，處理褶子、袖襱、脇邊、下襬',
    '4. 袖子：用新袖襱的 AH 算袖山高與袖幅',
    '5. 領子：量衣身領圍，領圍線一樣長',
    '6. 細節：釦距等分、口袋、貼邊、拉鍊',
    '7. 檢查：縫在一起的邊要一樣長（或知道吃勢）',
    '8. 布料縮水的量，也要先算進去',
  ];
  const step10: PatternShape[] = list.map((s, i) => label(`s10-${i}`, pt(2, 8 + i * 5.6), s, { anchor: 'start', size: 'md', delay: i * 0.5, accent: i % 2 === 0 ? 'indigo' : 'slate' }));

  const steps = numberSteps([
    {
      id: 'step-1-flow',
      title: '從款式圖到版型的流程',
      formula: '款式圖 → 尺寸 → 衣身 → 袖子 → 領子 → 細節 → 檢查',
      action: '把一件衣服畫成版型，要走七個步驟：先讀款式圖，再決定鬆份和長度，然後畫衣身、袖子、領子，加上細節，最後檢查縫線長度。順序不要亂，因為後面的步驟要用到前面的數字。',
      why: '衣身決定袖襱的長度，袖襱的長度決定袖山的大小，衣身的領圍決定領子的長度。前面錯一點，後面全部都會錯。所以順序固定，每一步完成再往下做。',
      proTip: '這一單元的每一課（7-2 到 7-8）都照這個流程。你只要記住順序，換成別的款式也能自己畫。',
      shapes: step1,
    },
    {
      id: 'step-2-read',
      title: '讀懂款式圖',
      formula: '領型、門襟、袖型、衣長、細節 = 五個問題',
      action: '拿到款式圖，先問自己五個問題：領子是什麼形狀？前面怎麼打開（開襟還是套頭）？袖子是哪一種？衣服多長？有哪些口袋、釦子、剪接線？把答案寫成一張清單，這就是你的「設計說明」。',
      why: '款式圖是平面的，看起來簡單，但每個線條都有意義。如果沒有先把特徵一個一個列出來，畫到一半才發現漏了口袋或釦子位置，整張紙型就要重畫。',
      proTip: '看不清楚的地方（例如背面的樣子），要找背面圖或問設計的人，不要猜。猜錯的地方最容易出問題。',
      shapes: step2,
    },
    {
      id: 'step-3-table',
      title: '決定鬆份與長度：尺寸設定表',
      formula: `原型身寬 = B/2 + 6 = ${fmt(g.bodyWidth)} cm（已含 12 cm 鬆份）`,
      action: `根據款式決定尺寸。先看原型：你的胸圍 ${fmt(p.B)} cm，原型身寬是 ${fmt(g.bodyWidth)} cm，已經有 12 cm 的鬆份。貼身的款式幾乎不用再加，一般襯衫再加 4～8 cm，寬鬆的外套加 12 cm 以上。衣長和袖襱底下降，也隨款式而定。這些都是常用的參考值。`,
      why: '鬆份是設計值，沒有標準答案。貼身款多了會鬆垮，寬鬆款少了會動不了。先用一張表把數字記下來，後面每一步都照表做，比較不會前後不一致。',
      proTip: '要穿在別的衣服外面，鬆份就要再加；布料很硬、不能伸縮的，也要多加。第一次畫新款式，建議先用便宜的白胚布做一件試穿，再調整。',
      shapes: step3,
    },
    {
      id: 'step-4-ease',
      title: '鬆份是什麼？橫剖面圖',
      formula: `成品胸圍 = B + 鬆份；B = ${fmt(p.B)} cm`,
      action: `用橫剖面圖來看：最裡面是你的身體（胸圍 ${fmt(p.B)} cm），往外一圈是原型（B + 12 = ${fmt(p.B + 12)} cm），再外面是襯衫（B + 18 = ${fmt(p.B + 18)} cm）和外套（B + 24 = ${fmt(p.B + 24)} cm）。每多一圈，衣服離身體就遠一點。`,
      why: '鬆份分兩種：一種是「活動用」，手臂動、呼吸、坐下時需要；一種是「設計用」，為了做出寬鬆的輪廓。前者一定要有，後者才是自己決定。',
      proTip: '胸圍每多 6 cm，衣服半圍就多 3 cm，前後片各多 1.5 cm。所以在紙型上加鬆份時，是加在每條脇邊上，不是整片放大。',
      shapes: step4,
    },
    {
      id: 'step-5-length',
      title: '決定衣長',
      formula: `背長 ${fmt(BL)} cm；腰線下 18 cm 約在臀圍線`,
      action: `衣長都是從後頸點往下量。到腰線就是背長 ${fmt(BL)} cm（短版）；腰線下 18 cm 約在臀圍線（及臀）；再長 12 cm 是長版；腰線下 45 cm 大約是膝上。畫版型前，先決定衣長落在哪一條線。`,
      why: '衣長會改變整件衣服的比例，也決定需不需要處理臀圍：衣服長過臀圍線，下襬就要夠寬，不然會卡住。所以衣長要早一點決定，不要等畫完才發現。',
      proTip: '衣長最準的方法是量一件喜歡的衣服，或直接在人身上用皮尺量。圖上的數字（18、30、45）是常用的參考值，臀圍線的位置每個人不一樣（18～20 cm）。',
      shapes: step5,
    },
    {
      id: 'step-6-link',
      title: '衣身、袖子、領子的連動',
      formula: `吃勢 = 袖山曲線 ${fmt(cap)} − AH ${fmt(ahB + ahF)} = ${fmt(sg.ease)} cm`,
      action: `三樣東西彼此牽動：衣身的袖襱長（後 ${fmt(ahB)} + 前 ${fmt(ahF)} = ${fmt(ahB + ahF)} cm）決定袖子的大小；袖山曲線 ${fmt(cap)} cm 要比袖襱長一點，多出來的 ${fmt(sg.ease)} cm 是吃勢；衣身的領圍長 ${fmt(info.total)} cm，領子的縫線就要一樣長。`,
      why: '如果改了衣身的袖襱（降低袖襱底、加鬆份），AH 就變了，袖山高和袖幅也要重算。同樣，領圍改了，領子要跟著改。這就是順序固定的原因：前面改了，後面一定要重新量。',
      proTip: '記住一個習慣：只要衣身有改，就回頭量一次 AH 和領圍。把新的數字寫在尺寸表上，再畫袖子和領子。',
      shapes: step6,
    },
    {
      id: 'step-7-details',
      title: '細節：釦子、口袋、貼邊',
      formula: `釦距 = (最下釦 − 最上釦) ÷ (顆數 − 1)`,
      action: '細節放在最後畫，因為它們的位置要參考衣身。釦子在前中心線上，最上一顆離領圍線 7 cm、最下一顆在腰線下 6 cm 左右，中間平分。口袋位置參考 BP，不要太高也不要太低。前端的貼邊、前立寬 3～5 cm。',
      why: '釦子等距，扣起來才平整。口袋如果離 BP 太近，會顯得胸部鼓起來；太遠又不好用。先確定衣身，才知道這些細節放哪裡剛好。',
      proTip: '細節的數字都是設計值。口袋、釦子的位置，最好在人台或穿在身上用粉筆點出來，再回紙型上量下來。',
      shapes: step7,
    },
    {
      id: 'step-8-shrink',
      title: '布料縮率與鬆份',
      formula: '縮率 = (洗前 − 洗後) ÷ 洗前；紙型長度 = 成品長度 ÷ (1 − 縮率)',
      action: `有些布料洗過會縮。先裁一塊 20 × 20 cm 的布，洗過、燙平再量，假設變成 ${fmt(after)} cm，縮率就是 ${fmt(shrink * 100, 0)}%。想要成品衣長 ${demoLen} cm，紙型要畫 ${fmt(need)} cm。成品胸圍 ${fmt(finishedChest)} cm，紙型也要畫大一點：${fmt(finishedChest / (1 - shrink))} cm。`,
      why: '衣服洗了縮水，長度和胸圍都會變小。如果沒有先算進去，新衣服剛剛好，洗一次就變緊、變短。鬆份和縮率是連動的：縮率越大，原本的鬆份被吃掉越多。',
      proTip: '縮率 3% 只是舉例。棉、麻、羊毛每種布都不同，一定要用你自己的布去量，而且要用你打算的洗法（水洗或乾洗）。最簡單的方法是下手裁之前，先把整匹布洗過、燙過。',
      shapes: step8,
    },
    {
      id: 'step-9-check',
      title: '檢查縫線長度',
      formula: '縫在一起的邊，長度一樣（或知道差多少）',
      action: `畫完紙型，要把縫在一起的邊逐條檢查：後肩線 ${fmt(g.backShoulderLength)} cm、前肩線 ${fmt(g.frontShoulderLength)} cm（原型的後肩比前肩長的量，就是後肩褶的寬度；褶子關起來後，沒關的部分才是吃勢）；袖山曲線 ${fmt(cap)} cm、袖襱 ${fmt(ahB + ahF)} cm（差的就是吃勢）；領子縫線和衣身領圍 ${fmt(info.total)} cm 要一樣長。`,
      why: '紙型階段多花五分鐘檢查，可以省下試縫、拆線的好幾個小時。有意讓它不一樣長的（吃勢、抽褶），也要知道差多少、收在哪裡。',
      proTip: '檢查的方法：用軟尺立起來，沿著線量，不是用直尺量直線距離。把每一條的數字寫在紙型旁邊，隨手核對。',
      shapes: step9,
    },
    {
      id: 'step-10-summary',
      title: '總整理：自己畫一件衣服的清單',
      formula: '讀款式圖 → 定尺寸 → 衣身 → 袖 → 領 → 細節 → 檢查',
      action: '把今天的流程記成一張清單：款式圖拆成特徵，決定尺寸，畫衣身、袖子、領子，加上細節，最後檢查縫線，布料縮水的量也先算進去。接下來的 7-2 到 7-8，每一課都用這張清單做一件完整的衣服。',
      why: '完整的衣服不是一次畫完的，而是一步一步把前面的結果用到後面。有了這張清單，遇到新款式也知道從哪裡開始、檢查哪裡。',
      proTip: '剛開始畫新款式，一定會有地方量不對、要修改。這是正常的。用白胚布試做、記下修改，慢慢累積，下次就會更準。',
      shapes: step10,
    },
  ]);

  return {
    viewBox,
    unitLabel: '示意圖，不按比例（除了袖襱、領圍曲線）',
    summaryMetrics: [
      { label: '原型身寬', formula: 'B/2 + 6', value: `${fmt(g.bodyWidth)} cm` },
      { label: '袖襱 AH', formula: '前 AH + 後 AH', value: `${fmt(ahB + ahF)} cm` },
      { label: '袖山吃勢', formula: '袖山曲線 − AH', value: `${fmt(sg.ease)} cm` },
      { label: '領圍長', formula: '後領圍 + 前領圍', value: `${fmt(info.total)} cm` },
    ],
    steps,
  };
}

const lesson: LessonModule = { id: '7-1', paramKeys: ['B', 'BL', 'W', 'SL'], build };
export default lesson;
