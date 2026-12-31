# 袖原型幾何 API（`src/lessons/_sleeveGeometry.ts`）

給單元五（袖子）各課使用。新文化式（2000 年改版）成人女子袖原型，純計算、不含教學文字。

```ts
import { computeSleeveGeometry } from './_sleeveGeometry';
const s = computeSleeveGeometry(params); // BodyParams；袖長用 params.SL，沒填用 52
```

## 座標系

- 單位 cm，y 向下。**袖中心線 x = 0，袖山點 (0, 0)**。
- **後側（背面）是負 x，前側是正 x**。
- 袖幅線（腋下）y = `capHeight`；袖口線 y = `sleeveLength`；袖肘線 y = `elbowY`。
- 袖下線目前是垂直線，袖口寬 = 袖幅（筒狀原型）。
- 想把袖子放在身片旁邊、讓腋下對齊胸圍線：`dx = 任意, dy = bodice.bustLineY - capHeight`。

## 欄位

| 欄位 | 意義 |
|---|---|
| `bodice` | `computeBodiceGeometry` 的結果（身片座標） |
| `sleeveLength` | 袖長 SL |
| `frontSPClosed`, `backSP` | 胸褶合起來後的前肩點、後肩點（**身片座標**） |
| `shoulderMidY`, `shoulderMidToBust` | 兩肩點高度中點的 y；它到胸圍線的距離 |
| `bodiceCapTop` | 袖山點在身片上的位置（脇邊線上，身片座標） |
| `frontAH`, `backAH`, `totalAH` | 身片前、後、合計袖襱長 |
| `star` | 後袖幅加算量 ★（B<85：0；85–89：0.1；之後每 5 cm +0.1，最多 0.5） |
| `capHeight` | 袖山高 = `shoulderMidToBust` × 5/6 |
| `frontSlantLength`, `backSlantLength` | 前斜線 = 前 AH；後斜線 = 後 AH + 1 + ★ |
| `frontHalfWidth`, `backHalfWidth`, `sleeveWidth` | 中心線到前／後腋下點的水平距離；袖幅 |
| `capTop`, `frontUnderarm`, `backUnderarm`, `wristCenter` | 關鍵點（袖座標） |
| `gLineY` | G 線在袖子上的 y（= `capHeight` − 身片胸圍線到 G 線距離） |
| `frontGCross`, `backGCross` | 斜線與 G 線交點 |
| `frontQuarter`, `backQuarter` | 斜線上 AH/4 處 |
| `frontBulge`, `backBulge` | 外凸點（垂直於斜線往外 1.85／1.95 cm） |
| `frontKnee`, `backKnee` | 折點（前：G 交點沿斜線往上 1 cm；後：往下 1 cm） |
| `frontCap`, `backCap` | `CubicSeg[]`，從袖山點畫到腋下點 |
| `frontCapLength`, `backCapLength`, `capLength` | 袖山曲線長 |
| `ease`, `frontEase`, `backEase` | 吃勢 = 袖山曲線長 − AH（總、前、後） |
| `frontNotch`, `frontNotchLength` | 前合印位置；它離前腋下點的弧長（= 身片前袖襱下段長） |
| `elbowY`, `frontElbow`, `backElbow` | 袖肘線 y = SL/2 + 2.5 及兩端 |
| `frontWrist`, `backWrist` | 袖口線兩端 |

常數：`SLEEVE_FRONT_BULGE = 1.85`、`SLEEVE_BACK_BULGE = 1.95`；函式 `sleeveStar(B)`。

## 參考值（B83、背長 38、W64、SL52）

袖山高 14.58、前 AH 20.64、後 AH 21.70、袖幅 32.00（前 14.61 + 後 17.39）、前袖山曲線 21.87、後 23.72、吃勢 3.24（約 AH 的 7.7%）、袖肘線 28.5。

## 範例：把袖子畫成底圖

```ts
import { computeSleeveGeometry } from './_sleeveGeometry';
import { L, path, segsToPath, shiftSegs, continuePath, reverseSegs, pt } from './kit';

const s = computeSleeveGeometry(params);
const ox = 60, oy = 0; // 袖子擺放位置
const back = reverseSegs(shiftSegs(s.backCap, ox, oy)); // 後腋下點 → 袖山點
const outline =
  `${L(pt(s.backWrist.x + ox, s.backWrist.y + oy), pt(s.backUnderarm.x + ox, s.backUnderarm.y + oy))} ` +
  `${continuePath(back)} ${continuePath(shiftSegs(s.frontCap, ox, oy))} ` +
  `L ${s.frontWrist.x + ox} ${s.frontWrist.y + oy} L ${s.backWrist.x + ox} ${s.backWrist.y + oy} Z`;
const underlay = [path('sleeve-base', outline, 'structure')];
```

（完整寫法見 `src/lessons/2-5.ts` 的 `outlineSleeve`。）
