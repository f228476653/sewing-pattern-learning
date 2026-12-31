import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { animate, motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Grid3x3,
  Pause,
  Play,
  RotateCcw,
  Tag,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  PatternDimensionLabel,
  PatternDraft,
  PatternPathShape,
  PatternPointMarker,
  PatternShape,
  PatternStep,
  PatternTextAnnotation,
} from '../types/pattern';

interface PatternCanvasProps {
  draft: PatternDraft;
  currentStepIndex: number;
  isPlaying: boolean;
  speed: number;
  showGrid: boolean;
  showLabels: boolean;
  playSeed: number;
  /** 是否開啟語音朗讀 */
  narrate: boolean;
  /** 瀏覽器是否支援語音朗讀 */
  narrateSupported: boolean;
  onTogglePlay: () => void;
  onPrevStep: () => void;
  onNextStep: () => void;
  onReplay: () => void;
  onSelectStep: (index: number) => void;
  onChangeSpeed: (speed: number) => void;
  onToggleGrid: () => void;
  onToggleLabels: () => void;
  onToggleNarrate: () => void;
}

const ACCENT_HEX = {
  indigo: '#4F46E5',
  amber: '#D97706',
  slate: '#334155',
};
const ACCENT_TEXT = {
  indigo: '#3730A3',
  amber: '#B45309',
  slate: '#334155',
};

const SPEEDS = [0.5, 1, 1.5, 2];
const DEFAULT_PATH_DURATION = 0.65;
const PAPER = '#FAF9F6';

/** 一個步驟的線條全部畫完需要幾秒（1x 速度） */
export function stepDrawSeconds(step: PatternStep): number {
  let end = 0.6;
  for (const shape of step.shapes) {
    const delay = shape.delay ?? 0;
    const duration =
      shape.kind === 'path' ? (shape.isSymbol ? 0.25 : (shape.duration ?? DEFAULT_PATH_DURATION)) : 0.4;
    end = Math.max(end, delay + duration);
  }
  return end;
}

/** 自動播放時，一個步驟停留幾秒（畫完 + 閱讀字幕的時間，1x 速度） */
export function stepPlaySeconds(step: PatternStep): number {
  const reading = 1.5 + Math.min(5, step.action.length * 0.03);
  return stepDrawSeconds(step) + reading;
}

type ShapeMotion = NonNullable<PatternPathShape['motion']>;

/** 讓一組圖形從偏移的位置（旋轉或平移）移回原位：用於褶子轉移、剪開展開 */
function MovingGroup({
  move,
  delay,
  duration,
  children,
}: {
  move: ShapeMotion;
  delay: number;
  duration: number;
  children: ReactNode;
}) {
  const ref = useRef<SVGGElement>(null);
  useEffect(() => {
    const apply = (p: number) => {
      const rest = 1 - p;
      const value =
        move.kind === 'rotate'
          ? `rotate(${(move.fromDeg * rest).toFixed(3)} ${move.cx} ${move.cy})`
          : `translate(${(move.fromDx * rest).toFixed(3)} ${(move.fromDy * rest).toFixed(3)})`;
      ref.current?.setAttribute('transform', value);
    };
    apply(0);
    const controls = animate(0, 1, { delay, duration, ease: 'easeInOut', onUpdate: apply });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <g ref={ref}>{children}</g>;
}

export function PatternCanvas({
  draft,
  currentStepIndex,
  isPlaying,
  speed,
  showGrid,
  showLabels,
  playSeed,
  narrate,
  narrateSupported,
  onTogglePlay,
  onPrevStep,
  onNextStep,
  onReplay,
  onSelectStep,
  onChangeSpeed,
  onToggleGrid,
  onToggleLabels,
  onToggleNarrate,
}: PatternCanvasProps) {
  const { viewBox, steps } = draft;
  const vbString = `${viewBox.minX} ${viewBox.minY} ${viewBox.width} ${viewBox.height}`;

  const gridLines = useMemo(() => {
    // 格線畫得比版型範圍大，畫布兩側留白的地方也有方格
    const padX = Math.ceil(viewBox.height * 1.2);
    const padY = Math.ceil(viewBox.width * 0.6);
    const startX = Math.floor(viewBox.minX) - padX;
    const endX = Math.ceil(viewBox.minX + viewBox.width) + padX;
    const startY = Math.floor(viewBox.minY) - padY;
    const endY = Math.ceil(viewBox.minY + viewBox.height) + padY;
    const xs: number[] = [];
    const ys: number[] = [];
    // 畫布很大時只畫 5 cm 的粗格，避免格線太密
    const stepSize = viewBox.width > 110 ? 5 : 1;
    const from = (n: number) => Math.ceil(n / stepSize) * stepSize;
    for (let x = from(startX); x <= endX; x += stepSize) xs.push(x);
    for (let y = from(startY); y <= endY; y += stepSize) ys.push(y);
    return { startX, endX, startY, endY, xs, ys };
  }, [viewBox]);

  const animScale = 1 / speed;
  // 畫布越寬（例如大衣、斗篷），線寬與字級跟著放大，縮到螢幕上才看得清楚
  const k = Math.min(3, Math.max(1, viewBox.width / 63));
  const dashK = (d?: string): string | undefined =>
    d && k !== 1
      ? d
          .split(/\s+/)
          .map((n) => (parseFloat(n) * k).toFixed(2))
          .join(' ')
      : d;

  const renderPath = (shape: PatternPathShape, isActive: boolean, stepIdx: number) => {
    const weight = shape.strokeWidth ?? 1;
    const dash = shape.dashArray ?? (shape.role === 'construction' ? '0.7 0.5' : undefined);

    if (!isActive && shape.transient) return null;
    if (!isActive) {
      let stroke = '#1E293B';
      let strokeWidth = 0.22 * weight;
      let opacity = 0.9;
      let fill = 'none';
      switch (shape.role) {
        case 'construction':
          stroke = '#94A3B8';
          strokeWidth = 0.13;
          opacity = 0.8;
          break;
        case 'structure':
          break;
        case 'dart':
          stroke = '#475569';
          strokeWidth = 0.18;
          fill = shape.fill ? 'rgba(71, 85, 105, 0.07)' : 'none';
          break;
        case 'dimension':
          if (!showLabels) return null;
          stroke = '#94A3B8';
          strokeWidth = 0.13;
          opacity = 0.7;
          break;
      }
      return (
        <path
          key={`done-${stepIdx}-${shape.id}`}
          d={shape.d}
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth * k}
          strokeDasharray={dashK(dash)}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={opacity}
        />
      );
    }

    const stroke = shape.accent === 'amber' ? ACCENT_HEX.amber : ACCENT_HEX.indigo;
    const strokeWidth = shape.role === 'construction' ? 0.2 : 0.34 * weight;
    const delay = (shape.delay ?? 0) * animScale;
    const duration = (shape.duration ?? DEFAULT_PATH_DURATION) * animScale;
    const key = `active-${playSeed}-${stepIdx}-${shape.id}`;
    const common = {
      d: shape.d,
      stroke,
      strokeLinecap: 'round' as const,
      strokeLinejoin: 'round' as const,
    };

    // 整片移動（旋轉／平移）：圖形直接出現，再移到最後的位置
    if (shape.motion) {
      return (
        <MovingGroup key={key} move={shape.motion} delay={delay + 0.35 * animScale} duration={duration}>
          <motion.path
            {...common}
            fill={shape.fill ?? 'none'}
            strokeWidth={strokeWidth * k}
            strokeDasharray={dashK(dash)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 * animScale, delay }}
          />
        </MovingGroup>
      );
    }

    if (shape.isSymbol) {
      return (
        <motion.path
          key={key}
          {...common}
          fill="none"
          strokeWidth={0.18 * k}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.25 * animScale, delay }}
        />
      );
    }

    // 虛線：pathLength 動畫會蓋掉 strokeDasharray，所以先用實線「筆跡」畫過去，再淡入真正的虛線
    if (dash) {
      return (
        <g key={key}>
          <motion.path
            {...common}
            fill="none"
            strokeWidth={strokeWidth * k}
            initial={{ pathLength: 0, opacity: 0.9 }}
            animate={{ pathLength: 1, opacity: 0 }}
            transition={{
              pathLength: { duration, delay, ease: 'easeInOut' },
              opacity: { duration: 0.3 * animScale, delay: delay + duration },
            }}
          />
          <motion.path
            {...common}
            fill="none"
            strokeWidth={strokeWidth * k}
            strokeDasharray={dashK(dash)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 * animScale, delay: delay + duration * 0.85 }}
          />
        </g>
      );
    }

    return (
      <g key={key}>
        {shape.fill && (
          <motion.path
            d={shape.d}
            fill={shape.fill}
            stroke="none"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4 * animScale, delay: delay + duration * 0.8 }}
          />
        )}
        <motion.path
          {...common}
          fill="none"
          strokeWidth={strokeWidth * k}
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{
            pathLength: { duration, delay, ease: 'easeInOut' },
            opacity: { duration: 0.01, delay },
          }}
        />
      </g>
    );
  };

  const haloText = {
    paintOrder: 'stroke' as const,
    stroke: PAPER,
    strokeLinejoin: 'round' as const,
    className: 'select-none',
  };

  const renderPoint = (shape: PatternPointMarker, isActive: boolean, stepIdx: number) => {
    const accent = shape.accent ?? 'amber';
    const color = isActive ? ACCENT_HEX[accent] : '#64748B';
    const textColor = isActive ? ACCENT_TEXT[accent] : '#475569';
    const dx = shape.labelOffset?.dx ?? 0;
    const dy = shape.labelOffset?.dy ?? -0.7;

    const inner = (
      <>
        {!shape.hideDot && (
          <>
            {isActive && <circle cx={shape.x} cy={shape.y} r={0.8 * k} fill={color} opacity={0.18} />}
            <circle
              cx={shape.x}
              cy={shape.y}
              r={(isActive ? 0.34 : 0.22) * k}
              fill={color}
              stroke="#FFFFFF"
              strokeWidth={0.1 * k}
            />
          </>
        )}
        {showLabels && shape.label && (
          <text
            x={shape.x + dx}
            y={shape.y + dy}
            textAnchor={shape.anchor ?? 'middle'}
            fontSize={(isActive ? 1.3 : 1.05) * k}
            fontWeight={isActive ? 700 : 600}
            fill={textColor}
            strokeWidth={0.4 * k}
            {...haloText}
          >
            {shape.label}
          </text>
        )}
      </>
    );

    if (!isActive) return <g key={`done-${stepIdx}-${shape.id}`}>{inner}</g>;

    return (
      <motion.g
        key={`active-${playSeed}-${stepIdx}-${shape.id}`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: (shape.delay ?? 0.2) * animScale, duration: 0.35 * animScale }}
      >
        {inner}
      </motion.g>
    );
  };

  const renderDimension = (shape: PatternDimensionLabel, isActive: boolean, stepIdx: number) => {
    if (!showLabels) return null;
    if (!isActive && !shape.persist && stepIdx >= 0) return null;

    const accent = shape.accent ?? 'indigo';
    const stroke = isActive ? ACCENT_HEX[accent] : '#94A3B8';
    const textFill = isActive ? ACCENT_TEXT[accent] : '#64748B';
    const mx = (shape.x1 + shape.x2) / 2 + (shape.offset?.dx ?? 0);
    const my = (shape.y1 + shape.y2) / 2 + (shape.offset?.dy ?? 0);
    const isVert = shape.orientation === 'vertical';
    const tick = 0.45 * k;

    const inner = (
      <g>
        <line
          x1={shape.x1}
          y1={shape.y1}
          x2={shape.x2}
          y2={shape.y2}
          stroke={stroke}
          strokeWidth={0.12 * k}
        />
        {(shape.showTicks ?? true) && (
          <>
            <line
              x1={isVert ? shape.x1 - tick : shape.x1}
              y1={isVert ? shape.y1 : shape.y1 - tick}
              x2={isVert ? shape.x1 + tick : shape.x1}
              y2={isVert ? shape.y1 : shape.y1 + tick}
              stroke={stroke}
              strokeWidth={0.12 * k}
            />
            <line
              x1={isVert ? shape.x2 - tick : shape.x2}
              y1={isVert ? shape.y2 : shape.y2 - tick}
              x2={isVert ? shape.x2 + tick : shape.x2}
              y2={isVert ? shape.y2 : shape.y2 + tick}
              stroke={stroke}
              strokeWidth={0.12 * k}
            />
          </>
        )}
        <text
          x={mx}
          y={my}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={1.15 * k}
          fontWeight={600}
          fill={textFill}
          strokeWidth={0.5 * k}
          transform={isVert ? `rotate(-90 ${mx} ${my})` : undefined}
          {...haloText}
        >
          {shape.text}
        </text>
      </g>
    );

    if (!isActive) return <g key={`done-${stepIdx}-${shape.id}`}>{inner}</g>;

    return (
      <motion.g
        key={`active-${playSeed}-${stepIdx}-${shape.id}`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: (shape.delay ?? 0.3) * animScale, duration: 0.4 * animScale }}
      >
        {inner}
      </motion.g>
    );
  };

  const renderText = (shape: PatternTextAnnotation, isActive: boolean, stepIdx: number) => {
    if (!showLabels) return null;
    if (!isActive && !shape.persist && stepIdx >= 0) return null;
    const fontSizeMap = { sm: 1.1, md: 1.3, lg: 1.7 };
    const fill = isActive ? ACCENT_TEXT[shape.accent ?? 'slate'] : '#64748B';

    const node = (
      <text
        x={shape.x}
        y={shape.y}
        textAnchor={shape.anchor ?? 'start'}
        fontSize={fontSizeMap[shape.size ?? 'sm'] * k}
        fontWeight={shape.weight === 'bold' ? 700 : shape.weight === 'semibold' ? 600 : 500}
        fill={fill}
        strokeWidth={0.4 * k}
        {...haloText}
      >
        {shape.text}
      </text>
    );

    if (!isActive) return <g key={`done-${stepIdx}-${shape.id}`}>{node}</g>;

    return (
      <motion.g
        key={`active-${playSeed}-${stepIdx}-${shape.id}`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: (shape.delay ?? 0.35) * animScale, duration: 0.35 * animScale }}
      >
        {node}
      </motion.g>
    );
  };

  const renderShape = (shape: PatternShape, isActive: boolean, stepIdx: number) => {
    switch (shape.kind) {
      case 'path':
        return renderPath(shape, isActive, stepIdx);
      case 'point':
        return renderPoint(shape, isActive, stepIdx);
      case 'dimension':
        return renderDimension(shape, isActive, stepIdx);
      case 'text':
        return renderText(shape, isActive, stepIdx);
    }
  };

  const currentStep = steps[currentStepIndex];
  const isLast = currentStepIndex === steps.length - 1;
  const toggleClass = (on: boolean) =>
    `inline-flex h-8 items-center gap-1 rounded-md border px-2 text-xs font-medium transition-colors ${
      on
        ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
        : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
    }`;

  return (
    <section
      aria-label="製圖動畫播放器"
      className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs"
    >
      {/* 畫布 */}
      <div className="relative bg-[#FAF9F6]">
        <div className="pointer-events-none absolute top-2 left-2.5 z-10 flex items-center gap-1.5">
          <span className="rounded-md bg-indigo-600 px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
            {currentStep.stepNumber} / {steps.length}
          </span>
          <span className="hidden rounded bg-white/85 px-1.5 py-0.5 text-[10px] text-slate-500 sm:inline">
            {draft.unitLabel}
          </span>
        </div>

        <div className="absolute top-2 right-2.5 z-10 flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleGrid}
            aria-pressed={showGrid}
            className={toggleClass(showGrid)}
          >
            <Grid3x3 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">方格</span>
          </button>
          <button
            type="button"
            onClick={onToggleLabels}
            aria-pressed={showLabels}
            className={toggleClass(showLabels)}
          >
            <Tag className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">標註</span>
          </button>
        </div>

        <svg
          viewBox={vbString}
          className="block max-h-[clamp(280px,60vh,680px)] w-full"
          style={{ aspectRatio: `${viewBox.width} / ${viewBox.height}` }}
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label={`步驟 ${currentStep.stepNumber}：${currentStep.title}`}
        >
          {showGrid && (
            <g className="pointer-events-none" aria-hidden="true">
              {gridLines.xs.map((x) => {
                const major = x % 5 === 0;
                return (
                  <line
                    key={`gx-${x}`}
                    x1={x}
                    y1={gridLines.startY}
                    x2={x}
                    y2={gridLines.endY}
                    stroke={major ? '#E0DDD3' : '#ECEAE2'}
                    strokeWidth={major ? 0.1 : 0.05}
                  />
                );
              })}
              {gridLines.ys.map((y) => {
                const major = y % 5 === 0;
                return (
                  <line
                    key={`gy-${y}`}
                    x1={gridLines.startX}
                    y1={y}
                    x2={gridLines.endX}
                    y2={y}
                    stroke={major ? '#E0DDD3' : '#ECEAE2'}
                    strokeWidth={major ? 0.1 : 0.05}
                  />
                );
              })}
            </g>
          )}

          {draft.base && (
            <g opacity={0.5} aria-hidden="true">
              {draft.base.map((shape) => renderShape(shape, false, -1))}
            </g>
          )}

          {steps.slice(0, currentStepIndex).map((step, sIdx) => (
            <g key={`layer-done-${step.id}`}>
              {step.shapes.map((shape) => renderShape(shape, false, sIdx))}
            </g>
          ))}

          <g key={`layer-active-${currentStep.id}`}>
            {currentStep.shapes.map((shape) => renderShape(shape, true, currentStepIndex))}
          </g>
        </svg>
      </div>

      {/* 字幕：這一步要做什麼 */}
      <div className="border-t border-slate-200 bg-slate-900 px-4 py-3 text-slate-100" aria-live="polite">
        <h3 className="text-sm font-semibold text-white">
          <span className="mr-1.5 font-mono text-amber-400">{currentStep.stepNumber}.</span>
          {currentStep.title}
        </h3>
        <p className="mt-1 text-[13px] leading-relaxed text-slate-300">{currentStep.action}</p>
      </div>

      {/* 進度列 */}
      <div className="flex gap-1 px-3 pt-3" role="tablist" aria-label="步驟">
        {steps.map((step, idx) => {
          const active = idx === currentStepIndex;
          const passed = idx < currentStepIndex;
          return (
            <button
              key={step.id}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={`步驟 ${step.stepNumber}：${step.title}`}
              title={`${step.stepNumber}. ${step.title}`}
              onClick={() => onSelectStep(idx)}
              className="group flex h-6 min-w-0 flex-1 items-center"
            >
              <span
                className={`relative h-1.5 w-full overflow-hidden rounded-full transition-colors ${
                  passed ? 'bg-indigo-600' : 'bg-slate-200 group-hover:bg-slate-300'
                }`}
              >
                {active && (
                  <motion.span
                    key={`${playSeed}-${idx}-${isPlaying}`}
                    className="absolute inset-y-0 left-0 rounded-full bg-indigo-600"
                    initial={{ width: isPlaying ? '0%' : '100%' }}
                    animate={{ width: '100%' }}
                    transition={{
                      duration: isPlaying ? stepPlaySeconds(step) * animScale : 0,
                      ease: 'linear',
                    }}
                  />
                )}
              </span>
            </button>
          );
        })}
      </div>

      {/* 播放控制 */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-3 pt-1 pb-3">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onPrevStep}
            disabled={currentStepIndex === 0}
            aria-label="上一步"
            className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            <span className="hidden sm:inline">上一步</span>
          </button>
          <button
            type="button"
            onClick={onTogglePlay}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-indigo-600 px-4 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700"
          >
            {isPlaying ? (
              <>
                <Pause className="h-4 w-4" />
                暫停
              </>
            ) : (
              <>
                <Play className="h-4 w-4" />
                {isLast ? '重看一次' : '播放'}
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onNextStep}
            disabled={isLast}
            aria-label="下一步"
            className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span className="hidden sm:inline">下一步</span>
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onReplay}
            aria-label="從頭播放"
            title="從頭播放"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {narrateSupported && (
            <button
              type="button"
              onClick={onToggleNarrate}
              aria-pressed={narrate}
              className={toggleClass(narrate)}
              title="用語音唸出每一步的說明"
            >
              {narrate ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              朗讀
            </button>
          )}
          <div className="flex items-center rounded-md border border-slate-200 p-0.5" role="group" aria-label="播放速度">
            {SPEEDS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onChangeSpeed(s)}
                aria-pressed={speed === s}
                className={`h-7 rounded px-1.5 font-mono text-[11px] font-medium transition-colors ${
                  speed === s ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {s}x
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
