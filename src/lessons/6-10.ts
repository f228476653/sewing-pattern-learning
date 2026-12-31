import type { PatternDraft } from '../types/pattern';
import { DASH_FINE, dim, fmt, mirrorX, path, point, pt, text } from './kit';
import { buildTailored, defaultCopy, makeLesson, seq, type TailoredCfg } from './_unit6b';

/**
 * 6-10 國民領（開領）：介於平領與翻領之間，翻折止點高、翻領窄
 */
const cfg: TailoredCfg = {
  style: 'open',
  overlap: 2,
  breakBelowBust: 0,
  stand: 2.5,
  lapelW: 6.5,
  gorgeDeg: 14,
  gorgeLen: 2.5,
  topDeg: 25,
  collarEndDeg: 115,
  collarTipLen: 3.5,
  layBack: 2.5,
  backStand: 2.5,
  backFall: 3.5,
  lapelBulge: 0.4,
  facingW: 6.5,
};

export default makeLesson('6-10', (params): PatternDraft =>
  buildTailored(params, {
    cfg,
    finishLabel: '國民領',
    summary: (f) => [
      { label: '前打合い', formula: '參考值', value: `${fmt(cfg.overlap)} cm` },
      { label: '領座', formula: '肩線延長', value: `${fmt(cfg.stand)} cm` },
      { label: '翻領寬', formula: '設計值', value: `${fmt(cfg.lapelW)} cm` },
      { label: '後領圍長', formula: '量原型後領圍', value: `${fmt(f.bn)} cm` },
    ],
    extra: [
      {
        after: 'notch',
        build: (f) => {
          const mN = mirrorX(f.N, f.TW);
          const mCt = mirrorX(f.Ct, f.TW);
          const mP = mirrorX(f.Pl, f.TW);
          const gap = Math.abs(f.N.x - mN.x);
          return {
            id: '',
            title: '用前中心檢查左右對稱',
            formula: '左右對稱：把右側的點對前中心線鏡射',
            action: `把 N、領尖、翻領尖對著前中心線翻到左側，得到左邊的位置。扣起來時，左右兩個缺口點 N 相距約 ${fmt(gap)} cm，這個距離就是前領的豁口（領口開的寬度）。`,
            why: '衣服左右是對稱的，所以只畫一邊，另一邊用鏡射得到。檢查鏡射之後的豁口：太窄領子會互相擠壓、翹起來；太寬領口會顯得空蕩。',
            proTip: `國民領講究簡潔，翻領寬 ${fmt(cfg.lapelW)} cm 和領片前端寬度差不多，看起來才平衡。豁口太大時，把串口線角度調平、或把翻折止點降低一點。`,
            shapes: seq([
              path('sy-cf', `M ${f.TW} ${f.N.y - 6} L ${f.TW} ${f.N.y + 10}`, 'construction', { accent: 'indigo', dashArray: DASH_FINE }),
              point('sy-n', mN, "N′", { labelOffset: { dx: 0.5, dy: -0.8 }, anchor: 'start', accent: 'amber' }),
              point('sy-ct', mCt, '', { accent: 'amber' }),
              point('sy-p', mP, '', { accent: 'amber' }),
              dim('sy-gap', f.N, mN, `${fmt(gap)}`, { accent: 'amber', offset: { dx: 0, dy: 2.2 } }),
              text('sy-t', pt(f.TW, f.N.y - 7), '前中心', { anchor: 'middle', accent: 'indigo', weight: 'semibold' }),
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
          action: `國民領通常是單排釦，從前中心線向外量 ${fmt(cfg.overlap)} cm 畫前端線。這個數字是常用的參考值，釦子比較大就多一點。`,
        },
        breakpt: {
          ...d.breakpt,
          title: '決定翻折止點（位置偏高）',
          action: `在前端線上，取胸圍線的高度，做記號 K。國民領的翻折止點比西裝領高，所以領口比較淺，看起來比較簡潔。`,
          why: '國民領介於平領和翻領之間：它有一小段翻折，但不像西裝領那樣一路翻到腰。K 設在胸圍線附近，翻領就會短而小巧，不會太像外套。',
          proTip: '這一課的 K 高度只是參考值。想要領口更開，就把 K 往下移；想要更像平領，就往上移。',
        },
        gorge: {
          ...d.gorge,
          action: `從 SNP 往前、往下畫一條很平緩的斜線，下降約 ${fmt(cfg.gorgeDeg)}°，和翻折線相交。再往外延長 ${fmt(cfg.gorgeLen)} cm，終點 N 是缺口點。`,
          why: '國民領的串口線畫得比西裝領平，所以領口比較高、領子看起來比較「立」，也更接近一般襯衫領的感覺。',
        },
        notch: {
          ...d.notch,
          action: `從 N 往上畫領片前端線，長度約 ${fmt(cfg.collarTipLen)} cm，得到領尖。翻領上緣從 N 往外上揚。兩條線夾出的缺口較大、較圓鈍，再把領尖和領片外緣畫成圓順的曲線。`,
          why: '國民領的缺口不像西裝領那樣尖，角度比較大，整體看起來比較柔和、簡單。',
        },
        finish: { ...d.finish, title: '完成：國民領的前片、領片和貼邊' },
      };
    },
  }),
);
