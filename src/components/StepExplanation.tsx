import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle,
  Calculator,
  HelpCircle,
  ListChecks,
  MoveRight,
} from 'lucide-react';
import type { PatternDraft } from '../types/pattern';

interface StepExplanationProps {
  draft: PatternDraft;
  currentStepIndex: number;
  onSelectStep: (index: number) => void;
}

export function StepExplanation({
  draft,
  currentStepIndex,
  onSelectStep,
}: StepExplanationProps) {
  const step = draft.steps[currentStepIndex];

  return (
    <aside className="flex flex-col gap-3">
      {/* 當前步驟深度解說卡片 */}
      <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-xs">
        <div className="border-b border-slate-100 bg-slate-50/80 px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
              STEP {step.stepNumber} / {draft.steps.length}
            </span>
            <span className="text-[11px] text-slate-400">深度原理解析</span>
          </div>
          <h3 className="mt-2 text-base font-bold leading-snug text-slate-900">
            {step.title}
          </h3>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={step.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
            className="space-y-4 p-4"
          >
            {/* 官方公式 */}
            <div className="rounded-lg border border-indigo-100 bg-indigo-50/60 p-3">
              <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-indigo-700">
                <Calculator className="h-3.5 w-3.5" />
                計算公式（新文化式官方）
              </div>
              <p className="font-mono text-xs font-semibold leading-relaxed text-indigo-950">
                {step.formula}
              </p>
            </div>

            {/* 操作指令（含動態代入數值） */}
            <div>
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                <MoveRight className="h-3.5 w-3.5 text-indigo-600" />
                操作指令（即時數值）
              </div>
              <p className="text-[13px] leading-relaxed text-slate-700">
                {step.action}
              </p>
            </div>

            {/* 為什麼這樣畫？ */}
            <div className="rounded-lg border border-slate-200 bg-[#FAF9F6] p-3.5">
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-900">
                <HelpCircle className="h-3.5 w-3.5 text-indigo-600" />
                為什麼這樣畫？（人體工學／幾何原理）
              </div>
              <p className="text-[13px] leading-relaxed text-slate-700">
                {step.why}
              </p>
            </div>

            {/* 實務提醒與常見錯誤 */}
            <div className="rounded-lg border border-amber-200/80 bg-amber-50/70 p-3.5">
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-amber-900">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                實務提醒／常見錯誤
              </div>
              <p className="text-[12.5px] leading-relaxed text-amber-950/90">
                {step.proTip}
              </p>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* 即時公式總覽表 */}
      <div className="rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-xs">
        <h4 className="mb-2.5 text-xs font-semibold text-slate-800">
          關鍵尺寸即時速查
        </h4>
        <div className="grid grid-cols-2 gap-2">
          {draft.summaryMetrics.map((metric) => (
            <div
              key={metric.label}
              className="rounded-lg border border-slate-100 bg-slate-50/70 px-2.5 py-2"
            >
              <div className="text-[10px] font-medium text-slate-500">
                {metric.label}
              </div>
              <div className="mt-0.5 font-mono text-xs font-bold text-slate-900">
                {metric.value}
              </div>
              <div className="truncate font-mono text-[9.5px] text-slate-400">
                {metric.formula}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 步驟清單導覽 */}
      <div className="rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-xs">
        <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-800">
          <ListChecks className="h-3.5 w-3.5 text-indigo-600" />
          本章製圖步驟索引
        </div>
        <ol className="space-y-1">
          {draft.steps.map((s, idx) => {
            const active = idx === currentStepIndex;
            const done = idx < currentStepIndex;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => onSelectStep(idx)}
                  className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors ${
                    active
                      ? 'bg-indigo-600 font-semibold text-white'
                      : done
                        ? 'text-slate-600 hover:bg-slate-100'
                        : 'text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-bold ${
                      active
                        ? 'bg-white/20 text-white'
                        : done
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    {s.stepNumber}
                  </span>
                  <span className="truncate">{s.title}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </aside>
  );
}
