import { AlertTriangle, Calculator, HelpCircle, ListChecks, Ruler } from 'lucide-react';
import type { PatternDraft } from '../types/pattern';

interface StepExplanationProps {
  draft: PatternDraft;
  currentStepIndex: number;
  onSelectStep: (index: number) => void;
}

export function StepExplanation({ draft, currentStepIndex, onSelectStep }: StepExplanationProps) {
  const step = draft.steps[currentStepIndex];

  return (
    <aside className="flex min-w-0 flex-col gap-3" aria-label="步驟解說">
      {/* 這一步的公式與原理 */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="space-y-3.5 p-4">
          <div className="rounded-lg border border-indigo-100 bg-indigo-50/60 p-3">
            <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-indigo-700">
              <Calculator className="h-3.5 w-3.5" />
              公式
            </div>
            <p className="font-mono text-[13px] font-semibold leading-relaxed text-indigo-950">
              {step.formula}
            </p>
          </div>

          <div>
            <div className="mb-1.5 flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <HelpCircle className="h-4 w-4 text-indigo-600" />
              為什麼這樣畫？
            </div>
            <p className="text-sm leading-relaxed text-slate-700">{step.why}</p>
          </div>

          <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3">
            <div className="mb-1 flex items-center gap-1.5 text-xs font-bold text-amber-900">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
              提醒／常見錯誤
            </div>
            <p className="text-[13px] leading-relaxed text-amber-950/90">{step.proTip}</p>
          </div>
        </div>
      </div>

      {/* 步驟清單 */}
      <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-xs">
        <div className="mb-2 flex items-center gap-1.5 px-1 text-xs font-semibold text-slate-800">
          <ListChecks className="h-3.5 w-3.5 text-indigo-600" />
          本課步驟
        </div>
        <ol className="space-y-0.5">
          {draft.steps.map((s, idx) => {
            const active = idx === currentStepIndex;
            const done = idx < currentStepIndex;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => onSelectStep(idx)}
                  aria-current={active ? 'step' : undefined}
                  className={`flex min-h-9 w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] transition-colors ${
                    active
                      ? 'bg-indigo-600 font-semibold text-white'
                      : done
                        ? 'text-slate-700 hover:bg-slate-100'
                        : 'text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-bold ${
                      active
                        ? 'bg-white/20 text-white'
                        : done
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    {s.stepNumber}
                  </span>
                  <span className="min-w-0 flex-1">{s.title}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      {/* 依目前尺寸算出的數值 */}
      <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-xs">
        <div className="mb-2 flex items-center gap-1.5 px-1 text-xs font-semibold text-slate-800">
          <Ruler className="h-3.5 w-3.5 text-indigo-600" />
          依你的尺寸算出的數值
        </div>
        <dl className="grid grid-cols-2 gap-1.5">
          {draft.summaryMetrics.map((metric) => (
            <div key={metric.label} className="rounded-lg bg-slate-50 px-2.5 py-2">
              <dt className="text-[11px] text-slate-500">{metric.label}</dt>
              <dd className="font-mono text-[13px] font-bold text-slate-900">{metric.value}</dd>
              <dd className="font-mono text-[10px] text-slate-400">{metric.formula}</dd>
            </div>
          ))}
        </dl>
      </div>
    </aside>
  );
}
