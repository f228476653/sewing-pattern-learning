import type { PatternDraft } from '../types/pattern';
import { DASH, DASH_FINE, L, add, fmt, mul, path, point, pt, text, unit } from './kit';
import { buildTailored, defaultCopy, dirUp, makeLesson, seq, type TailoredCfg } from './_unit6b';

/**
 * 6-13 劍領（雙排釦、戧駁頭 peak lapel）：翻領尖向上揚，缺口左右對稱
 */
const cfg: TailoredCfg = {
  style: 'peak',
  overlap: 7,
  breakBelowBust: 3,
  stand: 2.5,
  lapelW: 9,
  gorgeDeg: 18,
  gorgeLen: 3,
  topDeg: 38,
  collarEndDeg: 100,
  collarTipLen: 3.5,
  layBack: 2.8,
  backStand: 3,
  backFall: 4,
  lapelBulge: 0.8,
  facingW: 13,
};

export default makeLesson('6-13', (params): PatternDraft =>
  buildTailored(params, {
    cfg,
    finishLabel: '劍領',
    summary: (f) => [
      { label: '前打合い', formula: '雙排釦參考值', value: `${fmt(cfg.overlap)} cm` },
      { label: '翻領寬', formula: '設計值', value: `${fmt(cfg.lapelW)} cm` },
      { label: '領尖上揚角', formula: '設計值', value: `${fmt(cfg.topDeg)}°` },
      { label: '後領圍長', formula: '量原型後領圍', value: `${fmt(f.bn)} cm` },
    ],
    extra: [
      {
        after: 'breakpt',
        build: (f) => {
          const colX = cfg.overlap - 3;
          const rows = [f.K.y, f.K.y + 9];
          const dots = rows.flatMap((y, i) => [
            point(`bt-r${i}`, pt(f.TW + colX, y), '', { accent: 'amber' }),
            point(`bt-l${i}`, pt(f.TW - colX, y), '', { accent: 'indigo' }),
          ]);
          return {
            id: '',
            title: '雙排釦的釦位',
            formula: `釦子離前中心 ±（打合い − 3）= ±${fmt(colX)} cm`,
            action: `雙排釦有左右兩排釦子，對稱排在前中心線兩側，各離前中心 ${fmt(colX)} cm。最上面一排和 K 同高，往下再排一排，間隔約 9 cm。這是常用的參考值，要依釦子大小調整。`,
            why: '雙排釦的前身重疊得多，釦子要排在重疊區裡面。兩排釦離前中心的距離相同，穿起來才左右對稱。釦子離前端線至少要留一個釦子的寬度，不然釦眼會太靠邊。',
            proTip: '真正扣的釦子是裡面那一排（內釦）；外面那排是裝飾釦。打合い越大，兩排釦離前中心越遠，款式越有「雙排」的氣勢。',
            shapes: seq([
              path('bt-cf', L(pt(f.TW, f.K.y - 4), pt(f.TW, f.K.y + 12)), 'construction', { accent: 'indigo', dashArray: DASH_FINE }),
              ...dots,
              text('bt-t', pt(f.TW + colX + 1, f.K.y + 4.5), '釦子', { anchor: 'start', accent: 'amber', weight: 'semibold' }),
            ]),
          };
        },
      },
      {
        after: 'notch',
        build: (f) => {
          const bis = (cfg.topDeg + cfg.collarEndDeg) / 2;
          const half = (cfg.collarEndDeg - cfg.topDeg) / 2;
          const bisEnd = add(f.N, mul(dirUp(bis), 8));
          void unit;
          return {
            id: '',
            title: '缺口左右對稱的檢查',
            formula: `缺口角 = ${fmt(cfg.collarEndDeg - cfg.topDeg)}°，平分線兩側各 ${fmt(half)}°`,
            action: `從缺口點 N 畫一條角平分線，方向約 ${fmt(bis)}°。劍領的翻領上緣和領片前端線，離平分線的角度要相同，各約 ${fmt(half)}°。這樣缺口才是對稱的尖角。`,
            why: '劍領的特色是缺口像劍刃一樣尖。兩條邊離平分線的角度相同，缺口看起來才銳利、端正；一邊偏了，領子會歪。',
            proTip: '劍領的翻領尖要比領尖更長、更往上揚，視覺重心才會落在翻領尖。這些角度和長度都是設計值，可以先剪紙樣比對。',
            shapes: seq([
              path('sy-bis', `M ${f.N.x.toFixed(2)} ${f.N.y.toFixed(2)} L ${bisEnd.x.toFixed(2)} ${bisEnd.y.toFixed(2)}`, 'construction', { accent: 'amber', dashArray: DASH }),
              text('sy-a1', add(f.N, pt(3.2, -3.6)), `${fmt(half)}°`, { anchor: 'start', accent: 'amber', weight: 'semibold' }),
              text('sy-a2', add(f.N, pt(-3.8, -3.6)), `${fmt(half)}°`, { anchor: 'end', accent: 'amber', weight: 'semibold' }),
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
          title: '決定前打合い（雙排釦）',
          action: `劍領常用在雙排釦上衣。從前中心線向外量 ${fmt(cfg.overlap)} cm，畫前端線。雙排釦的打合い比單排釦大很多，這是常用的參考值。`,
          why: '雙排釦的前片要重疊很多，才有空間排兩排釦子，也才能把胸前整個蓋住。打合い不夠，釦子會靠近前端，容易磨破、撐開。',
        },
        breakpt: {
          ...d.breakpt,
          title: '決定翻折止點',
          action: `在前端線上，從胸圍線往下量 ${fmt(cfg.breakBelowBust)} cm，做記號 K。這是最上面那排釦子的高度。雙排釦的 K 常比單排釦高一些，這是設計值。`,
        },
        roll: {
          ...d.roll,
          why: '翻折線是領子往外翻的折線。劍領的翻領很寬，翻折線的準確度更重要：線畫歪，翻領折起來就會歪，劍尖也會跟著跑掉。',
        },
        gorge: {
          ...d.gorge,
          action: `從 SNP 往前、往下畫串口線，下降約 ${fmt(cfg.gorgeDeg)}°，和翻折線相交，再往外延長 ${fmt(cfg.gorgeLen)} cm，終點 N 是缺口點。劍領的串口線比西裝領略高、略平。`,
        },
        lapelBody: {
          ...d.lapelBody,
          action: `劍領的翻領比較寬，這裡用 ${fmt(cfg.lapelW)} cm。從翻折線往衣身內垂直量 ${fmt(cfg.lapelW)} cm 找 P′（翻領尖），從 K 連到 P′ 畫翻領外緣，再連回缺口點 N 的鏡像位置。`,
          why: '翻領寬決定視覺上的氣勢。劍領走的是莊重、有力的路線，所以翻領比一般西裝領更寬。',
        },
        notch: {
          ...d.notch,
          title: '畫劍尖：上揚的翻領尖',
          action: `從 N 往上畫領片前端線，長度約 ${fmt(cfg.collarTipLen)} cm 得到領尖。翻領上緣從 N 往外上揚約 ${fmt(cfg.topDeg)}°，連到翻領尖 P，這就是「劍」的尖端。把領尖和領片外緣畫成圓順的曲線。`,
          why: '西裝領的翻領上緣接近水平，劍領的翻領上緣向上翹，尖端朝向肩膀，所以看起來像劍。',
          proTip: '劍尖太長太翹會顯得誇張，太短又失去特色。上揚角度常用 30～45°，是參考值。',
        },
        finish: { ...d.finish, title: '完成：劍領的前片、領片和貼邊', action: '把前片外框（肩線、串口線、劍尖、翻領外緣、前端線）和領片外框描成粗線。虛線是貼邊的內緣，雙排釦的貼邊比較寬，這裡約 13 cm，要蓋住兩排釦子。' },
      };
    },
  }),
);
