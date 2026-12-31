import type { LessonModule, PatternDraft } from '../types/pattern';
import { DASH, L, add, fmt, hermite, mul, path, point, pt, sub, text, unit, type Pt } from './kit';
import {
  FILL_A,
  FILL_I,
  dimH,
  dimV,
  dot,
  len,
  makeGarment,
  numberSteps,
  pieceLabel,
  rev,
  sequence,
  shiftP,
  smoothPoly,
  viewBoxFrom,
} from './_unit7a';
import { sampleSegs } from './_unit4a';

/**
 * 7-7 背心裙：無袖、高腰剪接線、公主線一路延伸到下襬（A 字裙襬）
 * 所有設計值（鬆份、領口、高腰位置、裙長、展開量）都是常用的參考值。
 */
const DROP = 2; // 袖襱底下降（預留內搭）
const EASE_SIDE = 2; // 每條脇邊加的鬆份
const NECK_W = 1.5; // 領寬加大
const NECK_D = 2; // 前領深加大
const HW_UP = 4; // 高腰線：腰圍線上
const HW_EASE = 4; // 高腰線位置的半圍鬆份（一般 3 + 內搭 1）
const SKIRT = 45; // 裙長：腰圍線下
const FL = 4; // 每條縫線在下襬往外展開
const ZIP_BELOW = 8; // 後中心拉鍊拉到腰圍線下

function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const gm = makeGarment(params, { drop: DROP, eB: EASE_SIDE, eF: EASE_SIDE, backClose: 0, frontClose: 0, ext: 0, spread: 1 });
  const { g, b, WL, p } = gm;
  const dxF = gm.dxF;
  const sh = (q: Pt): Pt => pt(q.x + dxF, q.y);
  const LF = (...p: Pt[]): string => L(...shiftP(p, dxF, 0));
  const hwY = WL - HW_UP;
  const hemY = WL + SKIRT;
  const UB = gm.back.U;
  const UF = b.UF; // 前片本地座標
  const cfL = g.bodyWidth; // 前中心（本地）
  const cfX = cfL + dxF;

  /* ----- 高腰線的寬度與收量 ----- */
  const frac = HW_UP / (WL - g.bustLineY);
  const hg = p.W / 2 + ((p.B - p.W) / 2) * frac; // 高腰線位置的人體半圍（直線內插，估計值）
  const target = hg + HW_EASE;
  const full = g.bodyWidth + 2 * EASE_SIDE; // 胸圍線的衣身半圍（前 + 後）
  const R = Math.max(2, full - target); // 高腰線要收掉的總量
  const dwF = 0.29 * R; // 前公主線（a + b 的比例）
  const dS = 0.11 * R; // 脇邊（c）
  const dwB = 0.53 * R; // 後公主線（d + e）
  const dCB = 0.07 * R; // 後中心（f）

  /* ----- 領口 ----- */
  const dirF = unit(sub(g.frontSP, g.frontSNP));
  const snpF = add(g.frontSNP, mul(dirF, NECK_W));
  const fnpF = pt(cfL, g.FNP.y + NECK_D);
  const neckFseg = hermite(snpF, pt(dirF.y, -dirF.x), fnpF, pt(1, 0), 0.42);
  const neckFl = sampleSegs([neckFseg], 14); // 前領圍（本地）
  const dirB = unit(sub(g.backSP, g.backSNP));
  const snpB = add(g.backSNP, mul(dirB, NECK_W));
  const neckBseg = hermite(g.A, pt(1, 0), snpB, pt(dirB.y, -dirB.x), 0.5);
  const neckB = sampleSegs([neckBseg], 14);
  const neckLenB = len(neckB);
  const neckLenF = len(neckFl);

  /* ----- 後片 ----- */
  const xPB = g.waistDarts.e.x; // 後公主線的中心線
  const leg1 = g.shoulderDartLeg1;
  const leg2 = g.shoulderDartLeg2;
  const E = g.E;
  const cWaistB = pt(xPB - dwB / 2, hwY); // 後中片的公主線在高腰線的位置
  const sWaistB = pt(xPB + dwB / 2, hwY);
  const cHemB = pt(cWaistB.x + FL, hemY);
  const sHemB = pt(sWaistB.x - FL, hemY);
  const waistSideB = pt(UB.x - dS / 2, hwY);
  const hemSideB = pt(waistSideB.x + FL, hemY);
  const sideB = smoothPoly([UB, waistSideB, hemSideB], 6);
  const cbBust = pt(0, g.bustLineY);
  const cbWaist = pt(dCB, hwY);
  const cbHem = pt(dCB, hemY);
  const backCenter = [g.A, ...neckB.slice(1), leg1, E, cWaistB, cHemB, cbHem, cbWaist, cbBust];
  const backSide = [leg2, ...gm.back.shoulder.slice(1), ...gm.back.arm.slice(1), ...sideB.slice(1), sHemB, sWaistB, E];

  /* ----- 前片（公主線 = 胸褶的上下褶線，從袖襱開始） ----- */
  const U1 = g.bustDartUpper;
  const G = g.G;
  const xPF = g.BP.x;
  const cWaistF = pt(xPF + dwF / 2, hwY);
  const sWaistF = pt(xPF - dwF / 2, hwY);
  const cHemF = pt(cWaistF.x - FL, hemY);
  const sHemF = pt(sWaistF.x + FL, hemY);
  const waistSideF = pt(UF.x + dS / 2, hwY);
  const hemSideF = pt(waistSideF.x - FL, hemY);
  const sideF = smoothPoly([UF, waistSideF, hemSideF], 6);
  const upperArm = sampleSegs(g.frontArmholeUpper, 10);
  const dU = sub(UF, g.sidePoint);
  const ramp = (y: number): number => {
    const t = Math.min(1, Math.max(0, (y - G.y) / (g.sidePoint.y - G.y)));
    return t * t * (3 - 2 * t);
  };
  const lowerArm = sampleSegs(g.frontArmholeLower, 10).map((q) => add(q, mul(dU, ramp(q.y))));
  const frontCenterL = [snpF, ...neckFl.slice(1), pt(cfL, hemY), cHemF, cWaistF, g.BP, U1, ...rev(upperArm).slice(1)];
  const frontSideL = [G, ...lowerArm.slice(1), ...sideF.slice(1), sHemF, sWaistF, g.BP];
  const frontCenter = shiftP(frontCenterL, dxF, 0);
  const frontSide = shiftP(frontSideL, dxF, 0);

  /* ----- 縫線長度 ----- */
  const seamCenterF = len([g.BP, U1]) + len([g.BP, cWaistF, cHemF]);
  const seamSideF = len([g.BP, G]) + len([g.BP, sWaistF, sHemF]);
  const seamCenterB = len([leg1, E]) + len([E, cWaistB, cHemB]);
  const seamSideB = len([leg2, E]) + len([E, sWaistB, sHemB]);
  const sideLenB = len(sideB);
  const sideLenF = len(sideF);
  const widthAt = (x1: number, x2: number): number => Math.abs(x2 - x1);
  const hemTotalHalf =
    widthAt(cbHem.x, cHemB.x) + widthAt(sHemB.x, hemSideB.x) + widthAt(hemSideF.x, sHemF.x) + widthAt(cHemF.x, cfL);

  /* ----- 最後的裁片配置（四片各自平移，不重疊） ----- */
  const bounds = (pts: Pt[]) => ({ minX: Math.min(...pts.map((q) => q.x)), maxX: Math.max(...pts.map((q) => q.x)) });
  const bc = bounds(backCenter);
  const bs = bounds(backSide);
  const fs = bounds(frontSide);
  const fc = bounds(frontCenter);
  const GAP = 6;
  const baseX = Math.max(cfX, bc.maxX) + 10; // 完成圖放在原型右邊
  const t1 = baseX - bc.minX;
  const t2 = baseX + (bc.maxX - bc.minX) + GAP - bs.minX;
  const t3 = baseX + (bc.maxX - bc.minX) + (bs.maxX - bs.minX) + 2 * GAP - fs.minX;
  const t4 = baseX + (bc.maxX - bc.minX) + (bs.maxX - bs.minX) + (fs.maxX - fs.minX) + 3 * GAP - fc.minX;
  const pBC = shiftP(backCenter, t1, 0);
  const pBS = shiftP(backSide, t2, 0);
  const pFS = shiftP(frontSide, t3, 0);
  const pFC = shiftP(frontCenter, t4, 0);
  const endX = t4 + fc.maxX;

  const viewBox = viewBoxFrom([pt(-7, -9), pt(endX + 5, hemY + 9)], 0);
  const k = Math.max(1, viewBox.width / 63);
  const zipY = WL + ZIP_BELOW;
  const midY = g.bustLineY + 14;

  const steps = numberSteps([
    {
      id: 'step-1-design',
      title: '先看款式、決定尺寸',
      formula: `成品胸圍 = B + 12 + 8 = ${fmt(p.B + 20)} cm；高腰線 = 腰圍線上 ${HW_UP} cm`,
      action: `這件是無袖高腰背心裙：高腰線在腰圍線上 ${HW_UP} cm（${fmt(hwY)} cm），公主線從上面一路延伸到下襬，裙擺是 A 字形。設計值（參考值）：成品胸圍 ${fmt(p.B + 20)} cm，袖襱底下降 ${DROP} cm，裙長在腰圍線下 ${SKIRT} cm（${fmt(hemY)} cm）。`,
      why: '背心裙裡面通常要穿襯衫或薄針織衫，所以胸圍和袖襱都要比單穿的洋裝鬆一點。公主線是從肩膀（或袖襱）經過胸部、腰部、一直到下襬的剪接線，同時讓衣服貼合身體，又能讓裙襬自然展開。',
      proTip: '「預留內搭空間」的做法是：袖襱底降低、脇邊加鬆份。內搭越厚，這兩個數字越大。每條脇邊加 2 cm，是穿薄襯衫的參考值。',
      shapes: sequence(
        [
          path('s1-hw', L(pt(-3, hwY), pt(cfX + 4, hwY)), 'construction', { accent: 'amber', dashArray: DASH, duration: 1.2 }),
          path('s1-hem', L(pt(-3, hemY), pt(cfX + 4, hemY)), 'construction', { accent: 'indigo', dashArray: DASH, duration: 1.2 }),
          dimV('s1-d', -4, hwY, hemY, `${SKIRT - HW_UP}`, k, -1),
        ],
        0.1,
        0.6,
      ),
    },
    {
      id: 'step-2-armhole',
      title: '胸圍與袖襱預留鬆份',
      formula: `腋下點 = 胸圍線下 ${DROP} cm、脇邊外移 ${EASE_SIDE} cm`,
      action: `腋下點從原型的位置往下 ${DROP} cm、往外 ${EASE_SIDE} cm，前後片都做。後片袖襱照原型下半段往新腋下點畫順；前片袖襱的下半段（從 G 點到腋下）也往新腋下點畫順。肩線和袖襱上半段不動，胸褶、肩褶先留著，下面做公主線時會用到。`,
      why: '袖襱底降低，內搭衣服的袖子才塞得進去，手臂也比較好抬。這一課的公主線會把胸褶和肩褶都收進去，所以現在不要先把它們關起來。',
      proTip: '背心裙的袖襱沒有袖子，不需要和 AH 配合，所以可以依造型調整。袖襱貼身一點好看，但內搭太厚時要稍微放大。',
      shapes: sequence(
        [
          path('s2-arm-b', L(...gm.back.arm), 'structure', { accent: 'indigo', duration: 1.2 }),
          path('s2-arm-f', L(...shiftP(lowerArm, dxF, 0)), 'structure', { accent: 'indigo', duration: 1.2 }),
          dot('s2-ub', UB, ''),
          dot('s2-uf', sh(UF), ''),
          dimV('s2-d-b', UB.x + 1.6, g.bustLineY, UB.y, `${DROP}`, k, 1),
          dimV('s2-d-f', sh(UF).x - 1.6, g.bustLineY, UF.y, `${DROP}`, k, -1),
        ],
        0.1,
        0.55,
      ),
    },
    {
      id: 'step-3-neck',
      title: '領口挖大',
      formula: `領寬加 ${NECK_W} cm、前領深加 ${NECK_D} cm`,
      action: `前、後的 SNP 各沿肩線往肩膀方向移 ${NECK_W} cm。前領口中心點（FNP）往下 ${NECK_D} cm。用圓順的曲線連起來：後領圍 ${fmt(neckLenB)} cm，前領圍 ${fmt(neckLenF)} cm。`,
      why: '背心裙裡面的襯衫領會從領口露出來，領口要開大一點，才不會擠在一起。把領口開大，頭也比較容易穿過去，加上後中心的拉鍊，穿脫就沒問題。',
      proTip: '領口開大之後，肩線會變短，肩帶比較窄。領口可以用貼邊或裡布處理（見最後一步的說明）。',
      shapes: sequence(
        [
          path('s3-neck-b', L(...neckB), 'structure', { accent: 'indigo', duration: 1.2 }),
          path('s3-neck-f', L(...shiftP(neckFl, dxF, 0)), 'structure', { accent: 'indigo', duration: 1.2 }),
          dot('s3-snp-b', snpB, ''),
          dot('s3-snp-f', sh(snpF), ''),
          dimV('s3-d', cfX + 1.8, g.FNP.y, g.FNP.y + NECK_D, `${NECK_D}`, k, 1),
        ],
        0.1,
        0.7,
      ),
    },
    {
      id: 'step-4-hw',
      title: '高腰線與收腰量',
      formula: `高腰線寬 = 人體半圍 ${fmt(hg)} + 鬆份 ${HW_EASE} = ${fmt(target)} cm；要收 ${fmt(R)} cm`,
      action: `在腰圍線上 ${HW_UP} cm 畫高腰線。這個位置的人體半圍比腰圍大一點，約 ${fmt(hg)} cm（由腰圍與胸圍直線內插估計）。加上 ${HW_EASE} cm 鬆份，高腰線的衣身半圍要 ${fmt(target)} cm。胸圍線的衣身半圍是 ${fmt(full)} cm，所以高腰線要收 ${fmt(R)} cm。`,
      why: '高腰裙的腰線在比較細的地方，但沒有細到腰圍的程度。收多了會卡在肋骨下面，穿起來很難受；收少了又不貼身。所以要先估一下那個高度的圍度，再算要收多少。',
      proTip: `${fmt(hg)} cm 是直線內插的估計，不是量出來的。更準的做法是請人量你高腰線位置的圍度，用它取代這個數字。`,
      shapes: sequence(
        [
          path('s4-hw-b', L(pt(0, hwY), pt(waistSideB.x + 2, hwY)), 'construction', { accent: 'amber', dashArray: DASH, duration: 1.0 }),
          path('s4-hw-f', L(pt(UF.x + dxF - 2, hwY), pt(cfX, hwY)), 'construction', { accent: 'amber', dashArray: DASH, duration: 1.0 }),
          dimV('s4-d', -2.5, hwY, WL, `${HW_UP}`, k, -1),
          text('s4-t', pt(cfX + 2, hwY - 1), '高腰線', { anchor: 'start', accent: 'amber', weight: 'semibold', delay: 1 }),
        ],
        0.1,
        0.7,
      ),
    },
    {
      id: 'step-5-front-princess',
      title: '前片公主線：用胸褶的兩條褶線',
      formula: '公主線 = 袖襱胸褶的上褶線 → BP → 腰；下褶線 → BP → 腰',
      action: `前片的公主線從袖襱上的胸褶開始。胸褶有兩條褶線，都連到 BP。往下，從 BP 垂直往下畫一條線到高腰線，左右各取 ${fmt(dwF / 2)} cm，做成腰部的收褶（共 ${fmt(dwF)} cm）。中間片（靠前中心）用上褶線，脇片（靠脇邊）用下褶線，兩條線一樣長。`,
      why: '公主線把「胸褶」和「腰褶」合在一起：袖襱上的褶口、BP、腰部的褶口，連成一條縫線，剪開以後再縫起來，就把兩個褶子一起處理了。兩片縫在一起的邊要一樣長，所以上、下褶線（本來就一樣長）正好用上。',
      proTip: '胸褶開在袖襱，公主線就叫「袖襱公主線」；開在肩線，就叫「肩公主線」。兩種的作法一樣，只是起點不同。袖襱公主線的接縫位置比較不容易被看見。',
      shapes: sequence(
        [
          path('s5-up', LF(U1, g.BP), 'structure', { accent: 'indigo', duration: 1.0 }),
          path('s5-low', LF(G, g.BP), 'structure', { accent: 'amber', duration: 1.0 }),
          path('s5-c', LF(g.BP, cWaistF), 'structure', { accent: 'indigo', duration: 1.0 }),
          path('s5-s', LF(g.BP, sWaistF), 'structure', { accent: 'amber', duration: 1.0 }),
          dimH('s5-w', sWaistF.x + dxF, cWaistF.x + dxF, hwY + 1.8, fmt(dwF), k),
          path('s5-wedge', `${LF(U1, g.BP, G)} Z`, 'dart', { fill: FILL_A, transient: true, accent: 'amber', duration: 1.0 }),
        ],
        0.1,
        0.8,
      ),
    },
    {
      id: 'step-6-back-princess',
      title: '後片公主線：用肩褶的兩條褶線',
      formula: `公主線 = 肩褶的兩條褶線 → 褶尖 E → 高腰線；收 ${fmt(dwB)} cm`,
      action: `後片的公主線從肩褶開始：肩褶的兩條褶線都連到褶尖 E，再往下畫到高腰線，左右各 ${fmt(dwB / 2)} cm，共收 ${fmt(dwB)} cm。後中片（靠後中心）用靠領子的褶線，後脇片用靠袖襱的褶線。`,
      why: '後背的肩胛骨凸起，所以肩褶和腰褶要連成一條線，才合身。把兩者畫成一條公主線，縫線是弧形的，比兩個尖褶更能貼著背部的曲線。',
      proTip: '後公主線的位置離後中心約背寬的一半。上面的兩條褶線長度本來就差不多（差 0.1～0.2 cm），縫的時候稍微拉一下就可以對上。',
      shapes: sequence(
        [
          path('s6-l1', L(leg1, E), 'structure', { accent: 'indigo', duration: 0.9 }),
          path('s6-l2', L(leg2, E), 'structure', { accent: 'amber', duration: 0.9 }),
          path('s6-c', L(E, cWaistB), 'structure', { accent: 'indigo', duration: 1.0 }),
          path('s6-s', L(E, sWaistB), 'structure', { accent: 'amber', duration: 1.0 }),
          dimH('s6-w', cWaistB.x, sWaistB.x, hwY + 1.8, fmt(dwB), k),
        ],
        0.1,
        0.8,
      ),
    },
    {
      id: 'step-7-side',
      title: '脇邊與後中心的收身',
      formula: `脇邊每片收 ${fmt(dS / 2)} cm；後中心收 ${fmt(dCB)} cm`,
      action: `收腰的總量照原型的比例分開：前公主線 ${fmt(dwF)} cm、脇邊 ${fmt(dS)} cm（前後片各 ${fmt(dS / 2)}）、後公主線 ${fmt(dwB)} cm、後中心 ${fmt(dCB)} cm，加起來剛好 ${fmt(R)} cm。脇邊從腋下點畫到高腰線往內收的位置；後中心從胸圍線畫到高腰線往內收 ${fmt(dCB)} cm。`,
      why: '總收量要分給不同的縫線，每條只收一點，布面才平順，不會哪裡突然緊縮。比例沿用原型腰褶的分配（前公主線 29%、脇邊 11%、後公主線 53%、後中心 7%）。',
      proTip: '分配比例是原型的參考做法，也可以依體型調整：背部比較直的人，後公主線少收一點；腰很細的人，脇邊多收。',
      shapes: sequence(
        [
          path('s7-side-b', L(...sideB.slice(0, 7)), 'structure', { accent: 'indigo', duration: 1.2 }),
          path('s7-side-f', L(...shiftP(sideF.slice(0, 7), dxF, 0)), 'structure', { accent: 'indigo', duration: 1.2 }),
          path('s7-cb', L(g.A, cbBust, cbWaist), 'structure', { accent: 'indigo', duration: 1.2 }),
          dot('s7-wsb', waistSideB, ''),
          dot('s7-wsf', sh(waistSideF), ''),
        ],
        0.1,
        0.7,
      ),
    },
    {
      id: 'step-8-skirt',
      title: '公主線延伸到下襬：展開裙襬',
      formula: `下襬每條縫線外移 ${FL} cm；下襬 = 腰圍線下 ${SKIRT} cm`,
      action: `高腰線以下，每一條縫線（前公主線、後公主線、脇邊）都往外斜出去：在下襬線上，從縫線的垂直位置往外量 ${FL} cm。前中心和後中心不外移（靠折雙裁）。下襬線是水平線，在 ${fmt(hemY)} cm 的位置。把每一片在高腰線和下襬的點連起來。圖上有幾條斜線看起來會交叉，那是因為前、後的兩片疊在同一張圖上，最後一步分開之後就不會了。`,
      why: '裙襬展開的量由每條縫線平均分擔，每條只多一點，A 字線條才自然。如果全部集中在脇邊，脇邊會突然外翻，也不好看。公主線一路接到下襬，每一片都是上窄下寬的形狀。',
      proTip: `外移 ${FL} cm 是參考值：越大越蓬，越小越貼。每多外移 1 cm，整條裙子的下襬就多 ${fmt(1 * 6 * 2)} cm（6 條縫線，前後兩半）。畫完要檢查：兩片縫在一起的邊，長度是否一樣。`,
      shapes: sequence(
        [
          path('s8-bcs', L(cWaistB, cHemB), 'structure', { accent: 'indigo', duration: 1.0 }),
          path('s8-bss', L(sWaistB, sHemB), 'structure', { accent: 'amber', duration: 1.0 }),
          path('s8-bside', L(...sideB.slice(6)), 'structure', { accent: 'indigo', duration: 1.0 }),
          path('s8-bcb', L(cbWaist, cbHem), 'structure', { accent: 'indigo', duration: 1.0 }),
          path('s8-bhem', L(cbHem, cHemB), 'structure', { accent: 'indigo', duration: 0.8 }),
          path('s8-bhem2', L(sHemB, hemSideB), 'structure', { accent: 'amber', duration: 0.8 }),
          path('s8-fcs', LF(cWaistF, cHemF), 'structure', { accent: 'indigo', duration: 1.0 }),
          path('s8-fss', L(sh(sWaistF), sh(sHemF)), 'structure', { accent: 'amber', duration: 1.0 }),
          path('s8-fside', L(...shiftP(sideF.slice(6), dxF, 0)), 'structure', { accent: 'indigo', duration: 1.0 }),
          path('s8-fcf', L(sh(fnpF), pt(cfX, hemY)), 'structure', { accent: 'indigo', duration: 1.0 }),
          path('s8-fhem', L(sh(cHemF), pt(cfX, hemY)), 'structure', { accent: 'indigo', duration: 0.8 }),
          path('s8-fhem2', L(sh(hemSideF), sh(sHemF)), 'structure', { accent: 'amber', duration: 0.8 }),
          dimH('s8-d', cHemB.x, cHemB.x + FL, hemY + 1.8, `${FL}`, k),
        ],
        0.1,
        0.45,
      ),
    },
    {
      id: 'step-9-zip',
      title: '後中心拉鍊與裡布',
      formula: `隱形拉鍊：領口下到腰圍線下 ${ZIP_BELOW} cm`,
      action: `後中心裝隱形拉鍊，從領口一路拉到腰圍線下 ${ZIP_BELOW} cm（${fmt(zipY)} cm），穿脫才方便。後中心縫份多留 1.5 cm 給拉鍊。這件背心裙用全裡布，裡布的紙型和面布一樣，領口、袖襱、下襬的縫份另外處理。`,
      why: '領圍只有大約 38 cm，頭圍有 55 cm，領口只開大一點還是穿不過去，所以後中心要開口。隱形拉鍊縫在縫線裡，從外面看不到，最適合洋裝。全裡布讓領口和袖襱的邊緣乾淨，也不會透。',
      proTip: '拉鍊的長度是設計值，要讓人穿得進去。腰圍比胸圍小很多的人，拉鍊要拉到臀部上面；寬鬆的款式可以只拉到腰圍線。',
      shapes: sequence(
        [
          path('s9-zip', L(pt(0.2, 0.5), pt(dCB * 0.9, zipY)), 'structure', { accent: 'amber', dashArray: '0.35 0.35', duration: 1.4 }),
          text('s9-t', pt(2, zipY + 2.5), '隱形拉鍊', { anchor: 'start', accent: 'amber', weight: 'semibold', delay: 1 }),
        ],
        0.1,
        0.6,
      ),
    },
    {
      id: 'step-10-check',
      title: '檢查縫線長度',
      formula: '縫在一起的邊，長度一樣（或知道差多少）',
      action: `前公主線：中間片 ${fmt(seamCenterF)} cm、脇片 ${fmt(seamSideF)} cm。後公主線：中間片 ${fmt(seamCenterB)} cm、脇片 ${fmt(seamSideB)} cm（差 ${fmt(Math.abs(seamCenterB - seamSideB))} cm，是肩褶兩條褶線的差）。脇邊：後 ${fmt(sideLenB)} cm、前 ${fmt(sideLenF)} cm。下襬一圈：${fmt(hemTotalHalf * 2)} cm。`,
      why: '公主線是曲線，兩片縫在一起，最怕一邊長一邊短，縫出來會起皺或拉扯。這一課前面都用「對稱」的方式畫，所以幾乎一樣長；後片肩褶的兩條褶線原本就略有差別，縫時把短的那一邊稍微拉一點即可。',
      proTip: '前後脇邊的長度如果不同，是因為前面袖襱下半段的曲線被拉長了一點（原型的特性）。差小於 1 cm 可以直接縫，大於 1 cm 要修腋下。',
      shapes: sequence(
        [
          path('s10-fc', LF(U1, g.BP, cWaistF, cHemF), 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true, duration: 1 }),
          path('s10-fs', LF(G, g.BP, sWaistF, sHemF), 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true, duration: 1 }),
          path('s10-bc', L(leg1, E, cWaistB, cHemB), 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true, duration: 1 }),
          path('s10-bs', L(leg2, E, sWaistB, sHemB), 'structure', { accent: 'amber', strokeWidth: 1.4, transient: true, duration: 1 }),
        ],
        0.1,
        0.6,
      ),
    },
    {
      id: 'step-11-final',
      title: '完成：四片裁片',
      formula: '後中片 ×2、後脇片 ×2、前脇片 ×2、前中片 ×1（對折）',
      action: '把四片分開，各自描出外框，標上名字和片數。前中片的前中心靠折雙裁；後中片的後中心縫在一起，所以左右各裁一片；脇片左右各一片。每一片的布紋線都垂直，沿著片子的中心。',
      why: '公主線把衣服切成四種裁片，每一片都有自己的形狀。分開以後才看得出，每片都是上窄下寬，每條縫線都是 A 字展開的結果。名稱和片數寫清楚，才不會裁錯。',
      proTip: '每一片都要加縫份（一般 1 cm，下襬 3 cm）。後中心要多留 1.5 cm 縫份給拉鍊。圖上沒有畫縫份，也沒有畫裡布。',
      shapes: [
        path('s11-bc', `${L(...pBC)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.4, duration: 2.2 }),
        path('s11-bs', `${L(...pBS)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 1.0, duration: 2.2 }),
        path('s11-fs', `${L(...pFS)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 2.0, duration: 2.2 }),
        path('s11-fc', `${L(...pFC)} Z`, 'structure', { accent: 'indigo', strokeWidth: 1.4, delay: 3.0, duration: 2.2 }),
        ...pieceLabel('s11-l1', pt(t1 + (bc.minX + bc.maxX) / 2, midY), '後中片', k, '×2', 5.4),
        ...pieceLabel('s11-l2', pt(t2 + (bs.minX + bs.maxX) / 2, midY), '後脇片', k, '×2', 5.5),
        ...pieceLabel('s11-l3', pt(t3 + (fs.minX + fs.maxX) / 2, midY), '前脇片', k, '×2', 5.6),
        ...pieceLabel('s11-l4', pt(t4 + (fc.minX + fc.maxX) / 2, midY), '前中片', k, '×1（對折）', 5.7),
      ],
    },
  ]);

  void FILL_I;
  void point;
  return {
    viewBox,
    unitLabel: '1 格 = 1 cm ／ 粗格 = 5 cm',
    summaryMetrics: [
      { label: '成品胸圍', formula: 'B + 12 + 4 × 2', value: `${fmt(p.B + 20)} cm` },
      { label: '高腰線位置', formula: `腰圍線上 ${HW_UP} cm`, value: `${fmt(hwY)} cm` },
      { label: '高腰線要收的量', formula: '胸圍線半圍 − (人體半圍 + 鬆份)', value: `${fmt(R)} cm` },
      { label: '下襬一圈', formula: `每條縫線外移 ${FL} cm`, value: `${fmt(hemTotalHalf * 2)} cm` },
    ],
    base: gm.base,
    steps,
  };
}

const lesson: LessonModule = { id: '7-7', paramKeys: ['B', 'BL', 'W'], build };
export default lesson;
