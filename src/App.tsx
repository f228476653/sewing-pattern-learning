import { useEffect, useMemo, useState } from 'react';
import { BookOpenCheck, Menu } from 'lucide-react';
import { Sidebar } from './components/Sidebar';
import { ParameterPanel } from './components/ParameterPanel';
import { PatternCanvas } from './components/PatternCanvas';
import { StepExplanation } from './components/StepExplanation';
import { LessonPlaceholder } from './components/LessonPlaceholder';
import { ALL_LESSONS, CURRICULUM } from './data/curriculum';
import { buildNewBunkaBodice } from './data/bunkaBodice';
import type { BodyParams, CurriculumLesson, CurriculumUnit } from './types/pattern';

const CORE_LESSON_ID = '2-2';

export function App() {
  const [activeLessonId, setActiveLessonId] = useState<string>(CORE_LESSON_ID);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // 即時身體參數（預設標準 9AR 參考尺寸：胸圍 84、背長 38、腰圍 64）
  const [params, setParams] = useState<BodyParams>({
    B: 84,
    BL: 38,
    W: 64,
  });

  // 動畫播放與畫布開關狀態
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [showGrid, setShowGrid] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [playSeed, setPlaySeed] = useState(1);

  const activeEntry = useMemo(
    () => ALL_LESSONS.find((entry) => entry.lesson.id === activeLessonId) ?? ALL_LESSONS[0],
    [activeLessonId],
  );

  const bodiceDraft = useMemo(() => buildNewBunkaBodice(params), [params]);
  const totalSteps = bodiceDraft.steps.length;

  // 自動播放定時推進步驟
  useEffect(() => {
    if (!isPlaying || activeLessonId !== CORE_LESSON_ID) return;
    const stepDurationMs = Math.round(2900 / speed);
    const timer = window.setTimeout(() => {
      if (currentStepIndex < totalSteps - 1) {
        setCurrentStepIndex((prev) => prev + 1);
      } else {
        setIsPlaying(false);
      }
    }, stepDurationMs);
    return () => window.clearTimeout(timer);
  }, [isPlaying, currentStepIndex, totalSteps, speed, activeLessonId]);

  const handleSelectLesson = (lesson: CurriculumLesson, _unit: CurriculumUnit) => {
    setActiveLessonId(lesson.id);
    setIsPlaying(false);
  };

  const handleJumpToCore = () => {
    const coreUnit = CURRICULUM.find((u) => u.id === 'unit-2');
    const coreLesson = coreUnit?.lessons.find((l) => l.id === CORE_LESSON_ID);
    if (coreUnit && coreLesson) {
      setActiveLessonId(CORE_LESSON_ID);
      setIsPlaying(false);
    }
  };

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (currentStepIndex >= totalSteps - 1) {
      setCurrentStepIndex(0);
      setPlaySeed((s) => s + 1);
    }
    setIsPlaying(true);
  };

  const handlePrevStep = () => {
    setIsPlaying(false);
    setCurrentStepIndex((prev) => Math.max(0, prev - 1));
  };

  const handleNextStep = () => {
    setIsPlaying(false);
    setCurrentStepIndex((prev) => Math.min(totalSteps - 1, prev + 1));
  };

  const handleReplay = () => {
    setCurrentStepIndex(0);
    setPlaySeed((s) => s + 1);
    setIsPlaying(true);
  };

  const handleSelectStep = (idx: number) => {
    setIsPlaying(false);
    setCurrentStepIndex(idx);
    setPlaySeed((s) => s + 1);
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#FAF9F6] text-slate-800">
      {/* 左側可摺疊課程側邊欄 */}
      <Sidebar
        activeLessonId={activeLessonId}
        onSelectLesson={handleSelectLesson}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* 右側主工作區 */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* 頂部章節導覽列 */}
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200/90 bg-white/95 px-4 py-2.5 backdrop-blur-xs">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 lg:hidden"
              aria-label="開啟章節目錄"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] font-medium text-slate-500">
                <span className="text-indigo-600">{activeEntry.unit.number}</span>
                <span>/</span>
                <span className="truncate">{activeEntry.unit.title}</span>
              </div>
              <h2 className="truncate text-sm font-bold text-slate-900 sm:text-base">
                <span className="mr-1.5 font-mono text-indigo-600">
                  {activeEntry.lesson.code}
                </span>
                {activeEntry.lesson.title}
              </h2>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {activeEntry.lesson.implemented ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                <BookOpenCheck className="h-3 w-3" />
                互動教學已上線
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
                建置中
              </span>
            )}
          </div>
        </header>

        {/* 主內容滾動區 */}
        <main className="flex-1 overflow-y-auto px-3 py-3 sm:px-5 sm:py-4">
          {activeLessonId === CORE_LESSON_ID ? (
            <div className="mx-auto flex max-w-[1440px] flex-col gap-3.5">
              {/* 即時參數輸入面板 */}
              <ParameterPanel params={params} onChange={setParams} />

              {/* 畫布與深度解說雙欄佈局 */}
              <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_390px]">
                <PatternCanvas
                  draft={bodiceDraft}
                  currentStepIndex={currentStepIndex}
                  isPlaying={isPlaying}
                  speed={speed}
                  showGrid={showGrid}
                  showLabels={showLabels}
                  playSeed={playSeed}
                  onTogglePlay={handleTogglePlay}
                  onPrevStep={handlePrevStep}
                  onNextStep={handleNextStep}
                  onReplay={handleReplay}
                  onSelectStep={handleSelectStep}
                  onChangeSpeed={setSpeed}
                  onToggleGrid={() => setShowGrid((g) => !g)}
                  onToggleLabels={() => setShowLabels((l) => !l)}
                />

                <StepExplanation
                  draft={bodiceDraft}
                  currentStepIndex={currentStepIndex}
                  onSelectStep={handleSelectStep}
                />
              </div>
            </div>
          ) : (
            <LessonPlaceholder
              unit={activeEntry.unit}
              lesson={activeEntry.lesson}
              onJumpToCore={handleJumpToCore}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
