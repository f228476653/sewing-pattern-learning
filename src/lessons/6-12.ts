import type { PatternDraft } from '../types/pattern';
import { fmt } from './kit';
import { buildTailored, defaultCopy, makeLesson, type TailoredCfg } from './_unit6b';

/**
 * 6-12 西裝領（單排釦、缺口領）：直接畫在前衣身上
 */
const cfg: TailoredCfg = {
  style: 'notch',
  overlap: 2,
  breakBelowBust: 4,
  stand: 2.5,
  lapelW: 8,
  gorgeDeg: 22,
  gorgeLen: 3.5,
  topDeg: 12,
  collarEndDeg: 102,
  collarTipLen: 4,
  layBack: 2.8,
  backStand: 3,
  backFall: 4,
  lapelBulge: 0.6,
  facingW: 7.5,
};

export default makeLesson('6-12', (params): PatternDraft =>
  buildTailored(params, {
    cfg,
    finishLabel: '西裝領',
    summary: (f) => [
      { label: '前打合い', formula: '單排釦參考值', value: `${fmt(cfg.overlap)} cm` },
      { label: '領座（前）', formula: '肩線延長', value: `${fmt(cfg.stand)} cm` },
      { label: '後領圍長', formula: '量原型後領圍', value: `${fmt(f.bn)} cm` },
      { label: '倒し量', formula: '參考 2.5～3 cm', value: `${fmt(cfg.layBack)} cm` },
    ],
    copy: (f) => {
      const d = defaultCopy(f);
      return {
        ...d,
        overlap: {
          ...d.overlap,
          title: '決定前打合い（持出）',
          action: `西裝是單排釦，從前中心線向外（向右）量 ${fmt(cfg.overlap)} cm，畫前端線。前端線和前中心線平行，釦子釘在前中心線上。`,
          why: '兩片前身疊在一起才扣得住。單排釦西裝的前端線只要多出一顆釦子的直徑，所以只要 1.7～2.5 cm，這是常用的參考值。',
        },
        breakpt: {
          ...d.breakpt,
          title: '第一釦位與翻折止點',
          formula: '翻折止點 K = 第一釦位（胸圍線下約 4 cm）',
          action: `在前端線上，從胸圍線往下量 ${fmt(cfg.breakBelowBust)} cm，做記號 K。K 同時是第一顆釦子的高度，也是翻領開始往外翻的最低點。這是常用的參考值，介於胸圍線和腰圍線之間。`,
          why: '西裝的第一顆釦子扣上之後，領子就從這個位置往上翻開。K 越低，翻領越長，領口越深、越顯瘦長；K 越高，領口越保守。',
          proTip: '兩釦西裝的第一釦常在腰圍線附近，三釦西裝則高一些。K 的高度請對照你要做的款式，不用硬記數字。',
        },
        gorge: {
          ...d.gorge,
          title: '畫串口線（領子和前身的接縫）',
          action: `從 SNP 往前、往下畫一條斜線，下降約 ${fmt(cfg.gorgeDeg)}°，和翻折線相交。再往外延長 ${fmt(cfg.gorgeLen)} cm，終點 N 就是缺口點。這條線之後要和領片車合，叫串口線。`,
          why: '串口線的位置最影響西裝領好不好看，它決定領子在胸前「站」在哪裡。線畫得太低，翻折線會變彎曲；畫得太高，領口會緊。',
          proTip: '串口線的角度各家教法不同，常見是 20～30°；先用鉛筆畫，套在人台或自己身上確認再描。',
        },
        notch: {
          ...d.notch,
          title: '畫缺口（刻み）與領尖',
          action: `從 N 往上畫領片的前端線，長度約 ${fmt(cfg.collarTipLen)} cm，得到領尖。翻領上緣從 N 往外上揚，和領片前端線夾出約 90° 的缺口。最後把領尖和領片外緣畫成圓順的曲線。`,
          why: '缺口是領片和翻領之間的 V 形。西裝領的缺口角度約 90°，這個比例看起來最平衡。太尖像劍領，太鈍會顯得呆。',
          proTip: '缺口的深度、角度和領尖長度都是設計值，這裡用的是常見的比例。可以先畫在紙上剪下來比一比。',
        },
        finish: {
          ...d.finish,
          title: '完成：西裝領的前片、領片和貼邊',
        },
      };
    },
  }),
);
