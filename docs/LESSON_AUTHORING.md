# 課程製作指南

這份文件給製作課程的人（或 AI）看。目標：讓完全沒學過打版的人，像看動畫教學影片一樣，一步一步看懂、照著做得出來。

## 一課 = 一個檔案

- 位置：`src/lessons/<課號>.ts`，例如 `src/lessons/4-3.ts`。檔名就是課號，放進去就會自動出現在網站上，不需要登記。
- 課號、標題、學習重點在 `src/data/curriculum.ts`，**不要改那個檔案**，照裡面的 `title`、`description`、`keyPoints` 來寫內容。
- 檔案 `default export` 一個 `LessonModule`：

```ts
import type { LessonModule, PatternDraft } from '../types/pattern';
import { computeBodiceGeometry, sloperUnderlay, path, point, dim, text, L, fmt, pt } from './kit';

function build(params: Parameters<LessonModule['build']>[0]): PatternDraft {
  const g = computeBodiceGeometry(params); // 成人女子原型的所有點
  return { viewBox, unitLabel, summaryMetrics, base, steps };
}

const lesson: LessonModule = { id: '4-3', paramKeys: ['B', 'BL', 'W'], build };
export default lesson;
```

- **範例請先讀**：`src/lessons/3-2.ts`（從原型出發、有紙型轉動的動畫）和 `src/lessons/_bodiceSteps.ts`（從零開始製圖）。
- 共用工具都在 `src/lessons/kit.ts`，先讀完它再動手。**不要修改** `kit.ts`、`src/types/`、`src/components/`、`_bodice*.ts`、`registry.ts`。需要額外的共用函式時，放在自己單元的 `src/lessons/_unitN.ts`（底線開頭的檔案不會被當成課程）。

## 座標與畫布

- 單位是公分，x 向右、y 向下。成人女子原型：後中心 x = 0，前中心 x = B/2 + 6，後頸點 A 在 (0, 0)，腰圍線 y = 背長。
- 所有座標都要由尺寸參數算出來，不可寫死。量身尺寸：`B` 胸圍、`BL` 背長、`W` 腰圍、`H` 臀圍、`SL` 袖長（用 `withDefaults(params)` 取得完整值）。`paramKeys` 只列這一課真的用到的；純觀念課可以不列。
- `viewBox` 要包住所有圖形和文字，四周留 3～6 cm。畫布比 63 cm 寬時，線寬和字會自動放大；這時標註的偏移量（`labelOffset`、`offset`）也請乘上 `viewBox.width / 63`。
- `base`：一開始就淡淡顯示的底圖。從原型出發的課，用 `sloperUnderlay(g, { part: 'front' | 'back' | 'both' })`。要把前後片分開擺，可以用 `dx` 平移其中一片。

## 圖形

| 工具 | 用途 |
|---|---|
| `path(id, d, role, opts)` | 線。`role`：`'construction'` 輔助線（虛線）、`'structure'` 完成線、`'dart'` 褶子（可加 `fill`） |
| `point(id, p, label, opts)` | 點和點名 |
| `dim(id, p1, p2, label, opts)` | 尺寸標註，只在當前步驟顯示 |
| `text(id, p, content, opts)` | 文字，只在當前步驟顯示；要一直留著加 `persist: true` |
| `L(a, b, c)`、`polygon(...)`、`smooth([...])`、`arc(...)`、`segsToPath(...)` | 產生路徑字串 |

- 每個圖形的 `id` 在整課裡不可重複。
- `delay`、`duration`（秒）決定每條線什麼時候開始畫、畫多久。一步裡的線要**一條一條依序出現**，像老師在畫，不要全部同時出現。
- `accent: 'indigo'` 是主要的線，`'amber'` 是要特別注意的（褶子、關鍵點、尺寸）。
- `transient: true`：只在自己的步驟顯示的暫時圖形（例如「要轉動的那一片」的示意）。
- `motion`：整片移動的動畫。`d` 寫最後的位置，`motion: { kind: 'rotate', cx, cy, fromDeg }` 或 `{ kind: 'translate', fromDx, fromDy }` 寫從哪裡移過來。褶子轉移、剪開展開都用這個。
- 最後一步請用較粗的線（`strokeWidth: 1.4`）把完成的版型外框描一次，並標上裁片名稱。

## 步驟與文字

每課 6～14 步。每一步 `PatternStep` 的欄位：

- `title`：這一步做什麼，10 個字左右。
- `formula`：公式或規則。沒有公式的步驟寫這一步的重點規則。
- `action`：**這段會變成字幕和語音朗讀**。寫成可以直接照著做的口語句子，並帶入算好的數字（用 `fmt(n)`），例如「從 A 點向下量 20.6 cm」。
- `why`：為什麼這樣畫。講人體或布料的道理：不這樣做，穿起來會發生什麼事。
- `proTip`：實務提醒或初學者最常犯的錯。

文字規則：

- 全部用**繁體中文**（台灣用語：褶子、脇邊、袖襱、領圍、縫份、貼邊、下襬）。
- 讀者是完全沒學過的人。用短句、白話，第一次出現的專有名詞要順手解釋。不要用「靈魂」「完美」「業界」這類誇張的詞。
- 觀念課（例如 1-1、3-1、5-1、6-1）沒有製圖，也一樣用步驟加圖解來講：用簡單的線條圖示意（人台輪廓、工具形狀、符號表、款式比較圖），每一步講一個重點。

## 正確性（最重要）

- 全站只用**新文化式（第 8 代，2000 年改版）**，不可混入舊文化式或其他系統的公式。
- 範圍只有**成人女子**。不做男子、兒童原型。
- 每個公式、數值、方向都要有依據：文化服裝學院教材《文化ファッション大系 服飾造形講座》各冊，或可查證的公開教學。能上網查就先查證，不要憑印象或自創係數。
- 查不到、不確定、或各家說法不一的地方，照最通行的做法畫，並且**寫進 `docs/review/<單元>.md`**：哪一課、哪一步、哪個數值、為什麼不確定。不可以把不確定的東西當成確定的寫。
- 款式課的鬆份、領高、袖口寬這類「設計值」本來就會因款式而異：在 `action` 或 `proTip` 裡說明這是常用的參考值。

## 檢查

寫完每一課都要做：

```bash
npx tsc -b                                         # 型別（只需要處理自己檔案的錯誤）
npx vitest run src/lessons/_allLessons.test.ts     # 自動檢查：欄位完整、座標沒壞、圖形在畫布內、id 不重複
npx tsx scripts/render-lesson.ts <課號> <第幾步> /tmp/x.svg   # 畫成圖
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --hide-scrollbars \
  --window-size=1200,1500 --screenshot=/tmp/x.png file:///tmp/x.svg      # 轉成 PNG 後打開來看
```

- **一定要打開圖來看**：至少看最後一步和一個中間步驟。確認版型形狀正確、線沒有交錯跑掉、文字沒有疊在一起或跑出畫面。
- 不要執行 `npm run build`、不要 `git commit`、不要啟動伺服器（可能有其他人同時在做別的單元）。
