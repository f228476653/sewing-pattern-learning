/**
 * 人體量身參數（單位：公分 cm）
 */
export interface BodyParams {
  /** 胸圍 Bust (預設 83 cm，新文化式教科書參考尺寸) */
  B: number;
  /** 背長 Back Length (預設 38 cm) */
  BL: number;
  /** 腰圍 Waist (預設 64 cm) */
  W: number;
  /** 袖長 Sleeve Length (預設 52 cm) */
  SL?: number;
  /** 臀圍 Hip (預設 91 cm) */
  H?: number;
}

export type ParamKey = keyof BodyParams;

/**
 * SVG 線段繪製語意角色
 * - construction: 基礎基準線 / 輔助線（淡灰虛線）
 * - structure: 結構主線（深石板色實線）
 * - dimension: 尺寸標註與輔助箭頭
 * - dart: 褶線 / 省道結構
 */
export type ShapeRole = 'construction' | 'structure' | 'dimension' | 'dart';

export interface PatternPathShape {
  kind: 'path';
  id: string;
  /** SVG path `d` 字串（使用公分座標，由畫布統一縮放） */
  d: string;
  role: ShapeRole;
  /** 動畫順序偏移（秒） */
  delay?: number;
  /** 動畫持續時間（秒） */
  duration?: number;
  /** 虛線樣式 */
  dashArray?: string;
  /** 覆寫強調色（僅用於當前高亮步驟區分主次） */
  accent?: 'indigo' | 'amber';
  /** 自訂線寬（公分座標下的相對權重倍率） */
  strokeWidth?: number;
  /** 繪製直角記號等無動畫縮放需求時使用 */
  isSymbol?: boolean;
  /** 填色（如褶道半透明區域） */
  fill?: string;
  /** 只在自己的步驟顯示，下一步就消失（用於示意用的暫時圖形，例如「要轉動的那一片」） */
  transient?: boolean;
  /**
   * 整片移動動畫：圖形的 d 是「最後的位置」，播放時從偏移的位置移回來。
   * 用於褶子轉移（旋轉法）、剪開展開等「紙型在動」的步驟。
   */
  motion?:
    | { kind: 'rotate'; cx: number; cy: number; fromDeg: number }
    | { kind: 'translate'; fromDx: number; fromDy: number };
}

export interface PatternPointMarker {
  kind: 'point';
  id: string;
  x: number;
  y: number;
  label?: string;
  /** 文字相對於點位的偏移（公分座標） */
  labelOffset?: { dx: number; dy: number };
  anchor?: 'start' | 'middle' | 'end';
  accent?: 'indigo' | 'amber' | 'slate';
  delay?: number;
  hideDot?: boolean;
}

export interface PatternDimensionLabel {
  kind: 'dimension';
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  text: string;
  /** 文字相對於線段中點的偏移（公分座標） */
  offset?: { dx: number; dy: number };
  orientation?: 'horizontal' | 'vertical' | 'aligned';
  accent?: 'indigo' | 'amber';
  delay?: number;
  /** 是否繪製雙向尺寸延伸線 */
  showTicks?: boolean;
  /** 步驟結束後是否繼續顯示（預設只在當前步驟顯示，避免畫面擁擠） */
  persist?: boolean;
}

export interface PatternTextAnnotation {
  kind: 'text';
  id: string;
  x: number;
  y: number;
  text: string;
  size?: 'sm' | 'md' | 'lg';
  anchor?: 'start' | 'middle' | 'end';
  accent?: 'indigo' | 'amber' | 'slate';
  delay?: number;
  weight?: 'normal' | 'medium' | 'semibold' | 'bold';
  /** 步驟結束後是否繼續顯示（預設只在當前步驟顯示，避免畫面擁擠） */
  persist?: boolean;
}

export type PatternShape =
  | PatternPathShape
  | PatternPointMarker
  | PatternDimensionLabel
  | PatternTextAnnotation;

/**
 * 單一打版教學步驟
 */
export interface PatternStep {
  id: string;
  stepNumber: number;
  /** 步驟名稱（簡潔明確） */
  title: string;
  /** 計算公式（新文化式官方公式） */
  formula: string;
  /** 操作指令（必須含代入當前參數後的即時計算數值） */
  action: string;
  /** 人體工學或幾何原理（為什麼這樣畫？） */
  why: string;
  /** 實務提醒或常見錯誤 */
  proTip: string;
  /** 此步驟新增的 SVG 幾何元素 */
  shapes: PatternShape[];
}

/**
 * 互動畫布所需之版型視圖資料
 */
export interface PatternViewBox {
  minX: number;
  minY: number;
  width: number;
  height: number;
}

/**
 * 完整打版章節資料（由參數計算函式產生）
 */
export interface PatternDraft {
  viewBox: PatternViewBox;
  /** 圖紙背景參考標註 */
  unitLabel: string;
  /** 關鍵衍生計算數值摘要 */
  summaryMetrics: Array<{ label: string; formula: string; value: string }>;
  /** 有序的製圖教學步驟 */
  steps: PatternStep[];
  /** 底圖：一開始就淡淡顯示的圖（例如原型），不屬於任何步驟 */
  base?: PatternShape[];
}

/**
 * 一課的模組。每課一個檔案：src/lessons/<課號>.ts，default export 這個物件。
 */
export interface LessonModule {
  /** 課號，必須與 curriculum.ts 的 id 以及檔名相同，例如 '3-2' */
  id: string;
  /** 這一課用得到的量身尺寸（決定尺寸面板顯示哪些欄位）；不填代表不需要尺寸 */
  paramKeys?: ParamKey[];
  build: (params: BodyParams) => PatternDraft;
}

export type LessonLevel = 'Beginner' | 'Intermediate' | 'Advanced' | 'Master';

export interface CurriculumLesson {
  id: string;
  code: string;
  title: string;
  level: LessonLevel;
  implemented: boolean;
  highlight?: boolean;
  description: string;
  keyPoints: string[];
  estimatedMinutes: number;
}

export interface CurriculumUnit {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  lessons: CurriculumLesson[];
}
