import { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Grid3x3,
  Pause,
  Play,
  RotateCcw,
  Tag,
} from 'lucide-react';
import type {
  PatternDimensionLabel,
  PatternDraft,
  PatternPathShape,
  PatternPointMarker,
  PatternShape,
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
  onTogglePlay: () => void;
  onPrevStep: () => void;
  onNextStep: () => void;
  onReplay: () => void;
  onSelectStep: (index: number) => void;
  onChangeSpeed: (speed: number) => void;
  onToggleGrid: () => void;
  onToggleLabels: () => void;
}

const ACCENT_HEX = {
  indigo: '#4F46E5',
  amber: '#D97706',
  slate: '#334155',
};

const SPEEDS = [0.5, 1, 1.5, 2];

export function PatternCanvas({
  draft,
  currentStepIndex,
  isPlaying,
  speed,
  showGrid,
  showLabels,
  playSeed,
  onTogglePlay,
  onPrevStep,
  onNextStep,
  onReplay,
  onSelectStep,
  onChangeSpeed,
  onToggleGrid,
  onToggleLabels,
}: PatternCanvasProps) {
  const { viewBox, steps } = draft;
  const vbString = `${viewBox.minX} ${viewBox.minY} ${viewBox.width} ${viewBox.height}`;

  // 輔助方格紙範圍（取整數公分範圍）
  const gridLines = useMemo(() => {
    const startX = Math.floor(viewBox.minX / 5) * 5;
    const endX = Math.ceil((viewBox.minX + viewBox.width) / 5) * 5;
    const startY = Math.floor(viewBox.minY / 5) * 5;
    const endY = Math.ceil((viewBox.minY + viewBox.height) / 5) * 5;
    const xs: number[] = [];
    const ys: number[] = [];
    for (let x = startX; x <= endX; x += 1) xs.push(x);
    for (let y = startY; y <= endY; y += 1) ys.push(y);
    return { startX, endX, startY, endY, xs, ys };
  }, [viewBox]);

  const animScale = 1 / speed;

  const renderPath = (shape: PatternPathShape, isActive: boolean, stepIdx: number) => {
    // 已完成步驟降權為穩定色，當前步驟高亮呈現
    let stroke = '#1E293B';
    let strokeWidth = 0.24 * (shape.strokeWidth ?? 1);
    let opacity = 1;
    let fill = shape.fill ?? 'none';

    if (isActive) {
      stroke = shape.accent === 'amber' ? ACCENT_HEX.amber : ACCENT_HEX.indigo;
      strokeWidth = shape.role === 'construction' ? 0.2 : 0.34 * (shape.strokeWidth ?? 1);
      opacity = 1;
    } else {
      switch (shape.role) {
        case 'construction':
          stroke = '#CBD5E1';
          strokeWidth = 0.16;
          opacity = 0.9;
          fill = 'none';
          break;
        case 'structure':
          stroke = '#1E293B';
          strokeWidth = 0.24 * (shape.strokeWidth ?? 1);
          opacity = 0.88;
          fill = 'none';
          break;
        case 'dart':
          stroke = '#475569';
          strokeWidth = 0.2;
          opacity = 0.82;
          fill = shape.fill ? 'rgba(71, 85, 105, 0.06)' : 'none';
          break;
        case 'dimension':
          stroke = '#94A3B8';
          strokeWidth = 0.15;
          opacity = showLabels ? 0.65 : 0;
          fill = 'none';
          break;
      }
    }

    if (shape.role === 'dimension' && !showLabels && !isActive) return null;

    const dash =
      shape.dashArray ?? (shape.role === 'construction' ? '0.75 0.5' : undefined);

    if (!isActive) {
      return (
        <path
          key={`prev-${stepIdx}-${shape.id}`}
          d={shape.d}
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeDasharray={dash}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={opacity}
        />
      );
    }

    // 當前高亮步驟使用 Framer Motion pathLength 一筆一劃繪製
    const delay = (shape.delay ?? 0) * animScale;
    const duration = (shape.duration ?? 0.65) * animScale;

    return (
      <motion.path
        key={`active-${playSeed}-${stepIdx}-${shape.id}`}
        d={shape.d}
        fill={fill}
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeDasharray={dash}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={shape.isSymbol ? { opacity: 0, scale: 0.9 } : { pathLength: 0, opacity: 0.15 }}
        animate={shape.isSymbol ? { opacity: 1, scale: 1 } : { pathLength: 1, opacity: 1 }}
        transition={{
          duration: shape.isSymbol ? 0.25 * animScale : duration,
          delay,
          ease: [0.22, 1, 0.36, 1],
        }}
      />
    );
  };

  const renderPoint = (shape: PatternPointMarker, isActive: boolean, stepIdx: number) => {
    const color = isActive
      ? ACCENT_HEX[shape.accent ?? 'amber']
      : '#64748B';
    const textColor = isActive
      ? shape.accent === 'indigo'
        ? '#3730A3'
        : '#B45309'
      : '#475569';
    const dx = shape.labelOffset?.dx ?? 0;
    const dy = shape.labelOffset?.dy ?? -0.7;

    const inner = (
      <>
        {!shape.hideDot && (
          <>
            {isActive && (
              <circle
                cx={shape.x}
                cy={shape.y}
                r={0.85}
                fill={color}
                opacity={0.18}
              />
            )}
            <circle
              cx={shape.x}
              cy={shape.y}
              r={isActive ? 0.38 : 0.26}
              fill={color}
              stroke="#FFFFFF"
              strokeWidth={0.12}
            />
          </>
        )}
        {showLabels && shape.label && (
          <text
            x={shape.x + dx}
            y={shape.y + dy}
            textAnchor={shape.anchor ?? 'middle'}
            fontSize={isActive ? 1.25 : 1.05}
            fontWeight={isActive ? 700 : 500}
            fill={textColor}
            className="select-none"
            paintOrder="stroke"
            stroke="#FAF9F6"
            strokeWidth={0.35}
            strokeLinejoin="round"
          >
            {shape.label}
          </text>
        )}
      </>
    );

    if (!isActive) {
      return <g key={`prev-${stepIdx}-${shape.id}`}>{inner}</g>;
    }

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

  const renderDimension = (
    shape: PatternDimensionLabel,
    isActive: boolean,
    stepIdx: number,
  ) => {
    if (!showLabels) return null;

    const stroke = isActive
      ? ACCENT_HEX[shape.accent ?? 'indigo']
      : '#94A3B8';
    const textFill = isActive
      ? shape.accent === 'amber'
        ? '#B45309'
        : '#3730A3'
      : '#64748B';
    const mx = (shape.x1 + shape.x2) / 2 + (shape.offset?.dx ?? 0);
    const my = (shape.y1 + shape.y2) / 2 + (shape.offset?.dy ?? 0);
    const isVert = shape.orientation === 'vertical';
    const tick = 0.45;

    const inner = (
      <g>
        <line
          x1={shape.x1}
          y1={shape.y1}
          x2={shape.x2}
          y2={shape.y2}
          stroke={stroke}
          strokeWidth={isActive ? 0.14 : 0.11}
          strokeDasharray={isActive ? undefined : '0.4 0.3'}
        />
        {(shape.showTicks ?? true) && (
          <>
            <line
              x1={isVert ? shape.x1 - tick : shape.x1}
              y1={isVert ? shape.y1 : shape.y1 - tick}
              x2={isVert ? shape.x1 + tick : shape.x1}
              y2={isVert ? shape.y1 : shape.y1 + tick}
              stroke={stroke}
              strokeWidth={0.14}
            />
            <line
              x1={isVert ? shape.x2 - tick : shape.x2}
              y1={isVert ? shape.y2 : shape.y2 - tick}
              x2={isVert ? shape.x2 + tick : shape.x2}
              y2={isVert ? shape.y2 : shape.y2 + tick}
              stroke={stroke}
              strokeWidth={0.14}
            />
          </>
        )}
        <text
          x={mx}
          y={my}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={isActive ? 1.18 : 1.0}
          fontWeight={isActive ? 600 : 500}
          fontFamily="JetBrains Mono, Noto Sans TC, monospace"
          fill={textFill}
          paintOrder="stroke"
          stroke="#FAF9F6"
          strokeWidth={0.48}
          strokeLinejoin="round"
          className="select-none"
        >
          {shape.text}
        </text>
      </g>
    );

    if (!isActive) {
      return <g key={`prev-${stepIdx}-${shape.id}`} opacity={0.75}>{inner}</g>;
    }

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
    const fontSizeMap = { sm: 1.05, md: 1.25, lg: 1.5 };
    const fill = isActive
      ? shape.accent === 'amber'
        ? '#B45309'
        : shape.accent === 'indigo'
          ? '#3730A3'
          : '#334155'
      : '#64748B';

    const node = (
      <text
        x={shape.x}
        y={shape.y}
        textAnchor={shape.anchor ?? 'start'}
        fontSize={fontSizeMap[shape.size ?? 'sm']}
        fontWeight={shape.weight ?? (isActive ? 'semibold' : 'medium')}
        fill={fill}
        paintOrder="stroke"
        stroke="#FAF9F6"
        strokeWidth={0.4}
        strokeLinejoin="round"
        className="select-none"
      >
        {shape.text}
      </text>
    );

    if (!isActive) {
      return <g key={`prev-${stepIdx}-${shape.id}`}>{node}</g>;
    }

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

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-xs">
      {/* 畫布頂部工具列 */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 bg-slate-50/70 px-3.5 py-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center rounded-md bg-indigo-600 px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
            步驟 {currentStep.stepNumber} / {steps.length}
          </span>
          <span className="truncate text-xs font-semibold text-slate-800">
            {currentStep.title}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {/* 輔助圖例（精簡顯示） */}
          <div className="mr-2 hidden items-center gap-2.5 text-[10px] text-slate-500 xl:flex">
            <span className="flex items-center gap-1">
              <span className="inline-block h-0.5 w-3 border-t border-dashed border-slate-400" />
              基準線
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block h-0.5 w-3 bg-slate-800" />
              已完成
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block h-0.5 w-3 bg-indigo-600" />
              當前步驟
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block h-0.5 w-3 bg-amber-600" />
              關鍵標註
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleGrid}
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
              showGrid
                ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
                : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
            }`}
          >
            <Grid3x3 className="h-3.5 w-3.5" />
            網格
          </button>
          <button
            type="button"
            onClick={onToggleLabels}
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
              showLabels
                ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
                : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
            }`}
          >
            <Tag className="h-3.5 w-3.5" />
            標籤
          </button>
        </div>
      </div>

      {/* 米白打版方格紙 SVG 區域 */}
      <div className="relative flex min-h-[420px] flex-1 items-center justify-center bg-[#FAF9F6] p-2 sm:p-4">
        <span className="pointer-events-none absolute top-2.5 left-3.5 rounded bg-white/80 px-1.5 py-0.5 font-mono text-[10px] text-slate-400 backdrop-blur-[1px]">
          {draft.unitLabel}
        </span>

        <svg
          viewBox={vbString}
          className="h-full max-h-[560px] w-full"
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label={`新文化式打版步驟 ${currentStep.stepNumber}：${currentStep.title}`}
        >
          {/* 方格紙背景網格 */}
          {showGrid && (
            <g className="pointer-events-none" aria-hidden="true">
              {gridLines.xs.map((x) => {
                const isMajor = x % 5 === 0;
                return (
                  <line
                    key={`gx-${x}`}
                    x1={x}
                    y1={gridLines.startY}
                    x2={x}
                    y2={gridLines.endY}
                    stroke={isMajor ? '#E2E0D8' : '#EFEDE6'}
                    strokeWidth={isMajor ? 0.12 : 0.06}
                  />
                );
              })}
              {gridLines.ys.map((y) => {
                const isMajor = y % 5 === 0;
                return (
                  <line
                    key={`gy-${y}`}
                    x1={gridLines.startX}
                    y1={y}
                    x2={gridLines.endX}
                    y2={y}
                    stroke={isMajor ? '#E2E0D8' : '#EFEDE6'}
                    strokeWidth={isMajor ? 0.12 : 0.06}
                  />
                );
              })}
            </g>
          )}

          {/* 先繪製前序已完成步驟（穩定深灰/淡灰） */}
          {steps.slice(0, currentStepIndex).map((step, sIdx) => (
            <g key={`layer-done-${step.id}`}>
              {step.shapes.map((shape) => renderShape(shape, false, sIdx))}
            </g>
          ))}

          {/* 再繪製當前高亮步驟（Framer Motion 動態繪線） */}
          <g key={`layer-active-${currentStep.id}`}>
            {currentStep.shapes.map((shape) =>
              renderShape(shape, true, currentStepIndex),
            )}
          </g>
        </svg>
      </div>

      {/* 底部播放控制列 */}
      <div className="border-t border-slate-200/80 bg-white px-3.5 py-2.5">
        {/* 步驟快速跳轉點條 */}
        <div className="mb-2.5 flex items-center gap-1">
          {steps.map((step, idx) => {
            const active = idx === currentStepIndex;
            const passed = idx < currentStepIndex;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => onSelectStep(idx)}
                title={`步驟 ${step.stepNumber}：${step.title}`}
                className="group flex flex-1 flex-col items-center gap-1 py-0.5"
              >
                <span
                  className={`h-1.5 w-full rounded-full transition-all ${
                    active
                      ? 'bg-indigo-600'
                      : passed
                        ? 'bg-slate-400 group-hover:bg-indigo-400'
                        : 'bg-slate-200 group-hover:bg-slate-300'
                  }`}
                />
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onReplay}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              title="重頭播放"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">重頭播放</span>
            </button>
            <button
              type="button"
              onClick={onPrevStep}
              disabled={currentStepIndex === 0}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              上一步
            </button>
            <button
              type="button"
              onClick={onTogglePlay}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  暫停
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  自動播放
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onNextStep}
              disabled={currentStepIndex === steps.length - 1}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              下一步
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1">
            <span className="mr-1 text-[11px] text-slate-400">速度</span>
            {SPEEDS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onChangeSpeed(s)}
                className={`rounded-md px-2 py-1 font-mono text-[11px] font-medium transition-colors ${
                  speed === s
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {s}x
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
