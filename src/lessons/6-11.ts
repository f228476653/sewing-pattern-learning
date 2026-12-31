import type { PatternDraft } from '../types/pattern';
import { DASH, L, add, fmt, mul, path, pt, text } from './kit';
import { buildTailored, defaultCopy, makeLesson, seq, type TailoredCfg } from './_unit6b';

/**
 * 6-11 長方領：翻領上緣水平、領片前端垂直，轉角接近直角；並示範調整領座高度（領後立度）
 */
const cfg: TailoredCfg = {
  style: 'rect',
  overlap: 2,
  breakBelowBust: 0,
  stand: 2.5,
  lapelW: 6.5,
  gorgeDeg: 8,
  gorgeLen: 3,
  topDeg: 0,
  collarEndDeg: 90,
  collarTipLen: 3.5,
  layBack: 2.5,
  backStand: 3,
  backFall: 4,
  lapelBulge: 0,
  facingW: 7,
};

export default makeLesson('6-11', (params): PatternDraft =>
  buildTailored(params, {
    cfg,
    finishLabel: '長方領',
    summary: (f) => [
      { label: '前打合い', formula: '參考值', value: `${fmt(cfg.overlap)} cm` },
      { label: '領座（後）', formula: '設計值', value: `${fmt(cfg.backStand)} cm` },
      { label: '翻領寬', formula: '設計值', value: `${fmt(cfg.lapelW)} cm` },
      { label: '後領圍長', formula: '量原型後領圍', value: `${fmt(f.bn)} cm` },
    ],
    extra: [
      {
        after: 'backcollar',
        build: (f) => {
          const c = pt(-f.dF.y, f.dF.x);
          const alts = [-0.5, 0.5].map((dv) => ({ along: add(f.F, mul(c, f.cfg.backStand + dv)) }));
          return {
            id: '',
            title: '調整後領的立度',
            formula: `領座 ${fmt(cfg.backStand)} cm ±0.5 cm`,
            action: `領片上的翻折線是從 T 連到後中心的領座點。領座點往下移（領座 ${fmt(cfg.backStand - 0.5)} cm），領子比較低、比較平；往上移（領座 ${fmt(cfg.backStand + 0.5)} cm），領子立得比較高。確定後，領面寬跟著調整，讓兩段加起來還是 ${fmt(cfg.backStand + cfg.backFall)} cm。`,
            why: '領座就是領子「站起來」的那段。領座高，領子貼著脖子往上立，翻下來的樣子比較端正；領座低，領子比較平躺，看起來比較休閒。',
            proTip: '長方領的線條很方正，立度太高容易顯得僵硬，太低又會塌在肩上。常用 2.5～3.5 cm，先用紙樣試戴再決定。',
            shapes: seq([
              path('adj-lo', L(f.T, alts[0].along), 'construction', { accent: 'indigo', dashArray: DASH }),
              text('adj-lo-p', add(alts[0].along, pt(-0.6, 0.4)), `${fmt(cfg.backStand - 0.5)}`, { anchor: 'end', accent: 'indigo', weight: 'semibold' }),
              path('adj-hi', L(f.T, alts[1].along), 'construction', { accent: 'indigo', dashArray: DASH }),
              text('adj-hi-p', add(alts[1].along, pt(0.6, -0.3)), `${fmt(cfg.backStand + 0.5)}`, { anchor: 'start', accent: 'indigo', weight: 'semibold' }),
              path('adj-mid', L(f.T, f.Fs), 'construction', { accent: 'amber', dashArray: DASH }),
              text('adj-t', pt(f.F.x - 0.8, f.F.y - 2.6), '領座高度可 ±0.5 cm 調整', { anchor: 'end', accent: 'amber', weight: 'semibold' }),
            ]),
          };
        },
      },
    ],
    copy: (f) => {
      const d = defaultCopy(f);
      return {
        ...d,
        overlap: {
          ...d.overlap,
          title: '決定前打合い（持出）',
          action: `長方領是單排釦，從前中心線向外量 ${fmt(cfg.overlap)} cm，畫前端線。這是常用的參考值。`,
        },
        breakpt: {
          ...d.breakpt,
          title: '決定翻折止點（胸圍線高度）',
          action: '在前端線上，取胸圍線的高度做記號 K。長方領的翻領不長，所以 K 放在胸圍線附近，領口大小適中。',
          why: '長方領的特色是方正、俐落，不需要很長的翻領。K 取在胸圍線，翻領長度剛好，轉角看起來比較穩。',
          proTip: 'K 越低，領口越深、翻領越長，轉角的方正感會被拉長稀釋。想保持方正，K 不要放太低。',
        },
        gorge: {
          ...d.gorge,
          action: `從 SNP 往前畫一條很平緩的斜線，下降約 ${fmt(cfg.gorgeDeg)}°，和翻折線相交，再往外延長 ${fmt(cfg.gorgeLen)} cm，終點 N 是缺口點。`,
          why: '長方領要「方」，所以串口線要畫得接近水平。線越平，領子的上緣越平直，轉角才會接近直角。',
        },
        lapelBody: {
          ...d.lapelBody,
          action: `在衣身側，從翻折線垂直量 ${fmt(cfg.lapelW)} cm 找 P′（翻領尖）。翻領上緣畫成水平線，這樣翻領尖就是一個接近直角的角。從 K 連到 P′ 畫成直線，不要有弧度。`,
          why: '方正的線條是長方領的特徵。翻領外緣畫成直線、上緣畫成水平線，轉角接近 90°，領子的樣子才夠「方」。',
        },
        notch: {
          ...d.notch,
          title: '畫領尖：垂直的前端線',
          action: `從 N 垂直往上畫領片前端線，長度約 ${fmt(cfg.collarTipLen)} cm，得到領尖。領片前端是垂直線，翻領上緣是水平線，兩條線在 N 夾成 90° 的缺口。領尖和領片外緣之間畫成接近直角的圓角。`,
          why: '兩條線互相垂直，缺口就是直角，領子的形狀就像兩個方塊接在一起，這就是「長方」的感覺。',
          proTip: '領尖的角做成直角、或很小的圓角（半徑 0.5 cm 左右）。太圓就不像長方領，太尖車縫時容易翻不出角。',
        },
        finish: { ...d.finish, title: '完成：長方領的前片、領片和貼邊' },
      };
    },
  }),
);
