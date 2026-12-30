import { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Compass,
  CheckCircle2,
  Clock,
  Sparkles,
  X,
} from 'lucide-react';
import {
  CURRICULUM,
  IMPLEMENTED_LESSON_COUNT,
  TOTAL_LESSON_COUNT,
} from '../data/curriculum';
import type { CurriculumLesson, CurriculumUnit } from '../types/pattern';

interface SidebarProps {
  activeLessonId: string;
  onSelectLesson: (lesson: CurriculumLesson, unit: CurriculumUnit) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activeLessonId,
  onSelectLesson,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  // 預設展開單元一與單元二（核心章節所在）
  const [expandedUnits, setExpandedUnits] = useState<Record<string, boolean>>({
    'unit-1': false,
    'unit-2': true,
    'unit-3': false,
    'unit-4': false,
    'unit-5': false,
    'unit-6': false,
    'unit-7': false,
  });

  const toggleUnit = (unitId: string) => {
    setExpandedUnits((prev) => ({ ...prev, [unitId]: !prev[unitId] }));
  };

  const progressPct = Math.round((IMPLEMENTED_LESSON_COUNT / TOTAL_LESSON_COUNT) * 100);

  const sidebarContent = (
    <aside className="flex h-full w-72 shrink-0 flex-col border-r border-slate-200/90 bg-white">
      {/* 頂部品牌標題 */}
      <div className="flex items-center justify-between border-b border-slate-200/80 px-4 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-amber-400 shadow-sm">
            <Compass className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight text-slate-900">
              新文化式平面打版
            </h1>
            <p className="text-[11px] font-medium text-slate-500">
              New Bunka · 第 8 代純系統
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 lg:hidden"
          aria-label="關閉導覽欄"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* 課程進度條 */}
      <div className="border-b border-slate-100 bg-slate-50/70 px-4 py-3">
        <div className="mb-1.5 flex items-center justify-between text-[11px]">
          <span className="font-medium text-slate-600">全站章節建置進度</span>
          <span className="font-mono font-semibold text-indigo-600">
            {IMPLEMENTED_LESSON_COUNT} / {TOTAL_LESSON_COUNT}
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full rounded-full bg-indigo-600 transition-all duration-300"
            style={{ width: `${Math.max(progressPct, 3)}%` }}
          />
        </div>
        <p className="mt-1.5 text-[10px] text-slate-400">
          從 Beginner 到 Master · 7 大單元完整對標
        </p>
      </div>

      {/* 7 大單元摺疊目錄 */}
      <nav className="flex-1 overflow-y-auto px-2 py-2.5" aria-label="課程章節目錄">
        {CURRICULUM.map((unit) => {
          const isOpen = !!expandedUnits[unit.id];
          const unitDone = unit.lessons.filter((l) => l.implemented).length;
          const hasActive = unit.lessons.some((l) => l.id === activeLessonId);

          return (
            <div key={unit.id} className="mb-1">
              <button
                type="button"
                onClick={() => toggleUnit(unit.id)}
                className={`flex w-full items-start gap-2 rounded-lg px-2.5 py-2 text-left transition-colors ${
                  hasActive
                    ? 'bg-indigo-50/70 text-slate-900'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="mt-0.5 shrink-0 text-slate-400">
                  {isOpen ? (
                    <ChevronDown className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold tracking-wider text-indigo-600 uppercase">
                      {unit.number}
                    </span>
                    <span className="font-mono text-[10px] text-slate-400">
                      {unitDone}/{unit.lessons.length}
                    </span>
                  </div>
                  <div className="truncate text-[13px] font-semibold text-slate-800">
                    {unit.title}
                  </div>
                </div>
              </button>

              {isOpen && (
                <ul className="mt-0.5 space-y-0.5 border-l border-slate-200/80 pl-2 ml-4 pr-1 pb-1.5">
                  {unit.lessons.map((lesson) => {
                    const isActive = lesson.id === activeLessonId;
                    return (
                      <li key={lesson.id}>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectLesson(lesson, unit);
                            onCloseMobile();
                          }}
                          className={`group flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors ${
                            isActive
                              ? 'bg-indigo-600 font-medium text-white shadow-sm'
                              : lesson.implemented
                                ? 'text-slate-800 hover:bg-indigo-50'
                                : 'text-slate-500 hover:bg-slate-100 hover:text-slate-700'
                          }`}
                        >
                          <span className="mt-0.5 shrink-0">
                            {lesson.implemented ? (
                              <CheckCircle2
                                className={`h-3.5 w-3.5 ${
                                  isActive ? 'text-amber-300' : 'text-emerald-600'
                                }`}
                              />
                            ) : (
                              <Clock className="h-3 w-3 text-slate-300 group-hover:text-slate-400" />
                            )}
                          </span>
                          <span className="min-w-0 flex-1 leading-snug">
                            <span
                              className={`mr-1 font-mono text-[10px] ${
                                isActive ? 'text-indigo-200' : 'text-slate-400'
                              }`}
                            >
                              {lesson.code}
                            </span>
                            {lesson.title}
                            {lesson.highlight && !isActive && (
                              <Sparkles className="ml-1 inline h-3 w-3 text-amber-500" />
                            )}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </nav>

      {/* 底部系統聲明 */}
      <div className="border-t border-slate-200/80 bg-[#FAF9F6] px-4 py-2.5 text-[10px] leading-relaxed text-slate-500">
        全站公式嚴格遵循日本新文化式第 8 代系統（不含舊文化式公式）。
      </div>
    </aside>
  );

  return (
    <>
      {/* 桌面常駐側邊欄 */}
      <div className="hidden h-full lg:block">{sidebarContent}</div>

      {/* 行動裝置抽屜側邊欄 */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full shadow-2xl">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
