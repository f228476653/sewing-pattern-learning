import { ArrowRight, Clock, Compass, Sparkles } from 'lucide-react';
import type { CurriculumLesson, CurriculumUnit } from '../types/pattern';

interface LessonPlaceholderProps {
  unit: CurriculumUnit;
  lesson: CurriculumLesson;
  onJumpToCore: () => void;
}

const LEVEL_STYLES: Record<string, string> = {
  Beginner: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Intermediate: 'bg-sky-50 text-sky-700 border-sky-200',
  Advanced: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Master: 'bg-amber-50 text-amber-800 border-amber-200',
};

export function LessonPlaceholder({
  unit,
  lesson,
  onJumpToCore,
}: LessonPlaceholderProps) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 py-6">
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
            {unit.number} · {unit.title}
          </span>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
              LEVEL_STYLES[lesson.level] ?? 'bg-slate-50 text-slate-700'
            }`}
          >
            {lesson.level}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
            <Clock className="h-3 w-3" />
            動畫建置中
          </span>
        </div>

        <h2 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
          <span className="mr-2 font-mono text-indigo-600">{lesson.code}</span>
          {lesson.title}
        </h2>
        <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
          {lesson.description}
        </p>

        {/* 預覽方格紙提示框 */}
        <div className="mt-6 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-[#FAF9F6] px-6 py-10 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-xs ring-1 ring-slate-200">
            <Compass className="h-6 w-6" />
          </div>
          <p className="mt-3 text-sm font-semibold text-slate-800">
            此章節 SVG 動態製圖動畫即將推出
          </p>
          <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-500">
            遵循「一次精雕一個章節」的品質原則，本頁將於對應開發里程碑（請參考{' '}
            <code className="rounded bg-slate-200/70 px-1 py-0.5 font-mono text-[11px]">
              TASKS.md
            </code>
            ）補齊完整的數學推導與互動動畫。
          </p>
        </div>

        {/* 學習重點清單 */}
        <div className="mt-6">
          <h3 className="mb-3 flex items-center gap-1.5 text-xs font-bold tracking-wide text-slate-700 uppercase">
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            本章預計學習重點（預估研讀時間：{lesson.estimatedMinutes} 分鐘）
          </h3>
          <ul className="space-y-2">
            {lesson.keyPoints.map((pt) => (
              <li
                key={pt}
                className="flex items-start gap-2.5 rounded-lg border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-700"
              >
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                {pt}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
          <p className="text-xs text-slate-500">
            想先體驗完整互動動畫與即時參數計算引擎？
          </p>
          <button
            type="button"
            onClick={onJumpToCore}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700"
          >
            前往 2-2 新文化式原型（成人女子用原型）
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
