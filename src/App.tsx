import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpenCheck, Menu } from 'lucide-react';
import { Sidebar } from './components/Sidebar';
import { DEFAULT_PARAMS, PARAM_LIMITS, ParameterPanel } from './components/ParameterPanel';
import { PatternCanvas, stepPlaySeconds } from './components/PatternCanvas';
import { StepExplanation } from './components/StepExplanation';
import { LessonPlaceholder } from './components/LessonPlaceholder';
import { ALL_LESSONS } from './data/curriculum';
import { IMPLEMENTED_LESSON_IDS, loadLesson } from './lessons/registry';
import type { BodyParams, CurriculumLesson, LessonModule, PatternDraft } from './types/pattern';

const CORE_LESSON_ID = '2-2';
const PARAMS_STORAGE_KEY = 'spl.bodyParams.v2';
const NARRATE_STORAGE_KEY = 'spl.narrate.v1';

/** 網址格式：#/2-2 或 #/2-2/5（第 5 步） */
function parseHash(hash: string): { lessonId: string; step: number } {
  const [, lessonId = '', stepRaw = ''] = hash.replace(/^#/, '').split('/');
  const known = ALL_LESSONS.some((entry) => entry.lesson.id === lessonId);
  const step = Number.parseInt(stepRaw, 10);
  return {
    lessonId: known ? lessonId : CORE_LESSON_ID,
    step: Number.isFinite(step) && step > 0 ? step - 1 : 0,
  };
}

function loadParams(): Required<BodyParams> {
  try {
    const raw = window.localStorage.getItem(PARAMS_STORAGE_KEY);
    if (!raw) return DEFAULT_PARAMS;
    const parsed = JSON.parse(raw) as Partial<BodyParams>;
    const next = { ...DEFAULT_PARAMS };
    (Object.keys(PARAM_LIMITS) as Array<keyof typeof PARAM_LIMITS>).forEach((key) => {
      const value = parsed[key];
      const { min, max } = PARAM_LIMITS[key];
      if (typeof value === 'number' && value >= min && value <= max) next[key] = value;
    });
    return next;
  } catch {
    return DEFAULT_PARAMS;
  }
}

const speechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

export function App() {
  const initial = useMemo(() => parseHash(window.location.hash), []);
  const [activeLessonId, setActiveLessonId] = useState<string>(initial.lessonId);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [params, setParams] = useState<Required<BodyParams>>(loadParams);
  const [lessonModule, setLessonModule] = useState<LessonModule | null>(null);

  const [currentStepIndex, setCurrentStepIndex] = useState(initial.step);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [showGrid, setShowGrid] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [playSeed, setPlaySeed] = useState(1);
  const [narrate, setNarrate] = useState(
    () => speechSupported && window.localStorage.getItem(NARRATE_STORAGE_KEY) === '1',
  );

  const activeEntry = useMemo(
    () => ALL_LESSONS.find((entry) => entry.lesson.id === activeLessonId) ?? ALL_LESSONS[0],
    [activeLessonId],
  );
  const hasLesson = IMPLEMENTED_LESSON_IDS.has(activeLessonId);

  // 點到哪一課才載入那一課的內容
  useEffect(() => {
    let cancelled = false;
    setLessonModule(null);
    if (!hasLesson) return undefined;
    loadLesson(activeLessonId).then((mod) => {
      if (!cancelled) setLessonModule(mod);
    });
    return () => {
      cancelled = true;
    };
  }, [activeLessonId, hasLesson]);

  const draft = useMemo<PatternDraft | null>(
    () => (lessonModule && lessonModule.id === activeLessonId ? lessonModule.build(params) : null),
    [lessonModule, activeLessonId, params],
  );
  const isCore = draft !== null;
  const totalSteps = draft?.steps.length ?? 1;
  const stepIndex = Math.min(currentStepIndex, totalSteps - 1);
  const draftRef = useRef(draft);
  draftRef.current = draft;

  // 記住使用者的尺寸與朗讀設定
  useEffect(() => {
    try {
      window.localStorage.setItem(PARAMS_STORAGE_KEY, JSON.stringify(params));
    } catch {
      /* 無法寫入時略過 */
    }
  }, [params]);
  useEffect(() => {
    try {
      window.localStorage.setItem(NARRATE_STORAGE_KEY, narrate ? '1' : '0');
    } catch {
      /* 無法寫入時略過 */
    }
  }, [narrate]);

  // 網址跟著課程與步驟走，方便分享或重新整理後回到同一步
  useEffect(() => {
    const next = hasLesson ? `#/${activeLessonId}/${stepIndex + 1}` : `#/${activeLessonId}`;
    if (window.location.hash !== next) window.history.replaceState(null, '', next);
  }, [activeLessonId, stepIndex, hasLesson]);
  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseHash(window.location.hash);
      setActiveLessonId(parsed.lessonId);
      setCurrentStepIndex(parsed.step);
      setIsPlaying(false);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // 語音朗讀目前步驟（只在換步驟或重播時唸，拖動尺寸不重唸）
  useEffect(() => {
    if (!speechSupported) return undefined;
    window.speechSynthesis.cancel();
    const step = draftRef.current?.steps[stepIndex];
    if (!narrate || !isCore || !step) return undefined;
    const utterance = new SpeechSynthesisUtterance(`${step.title}。${step.action}`);
    utterance.lang = 'zh-TW';
    utterance.rate = Math.min(1.6, Math.max(0.7, speed));
    window.speechSynthesis.speak(utterance);
    return () => window.speechSynthesis.cancel();
  }, [narrate, isCore, stepIndex, playSeed, speed]);

  // 自動播放：線畫完、字幕讀完（有開朗讀就等唸完）再進下一步
  useEffect(() => {
    const playingStep = draftRef.current?.steps[stepIndex];
    if (!isPlaying || !isCore || !playingStep) return undefined;
    let timer = 0;
    const advance = () => {
      if (narrate && speechSupported && window.speechSynthesis.speaking) {
        timer = window.setTimeout(advance, 300);
        return;
      }
      if (stepIndex < totalSteps - 1) setCurrentStepIndex(stepIndex + 1);
      else setIsPlaying(false);
    };
    const waitMs = (stepPlaySeconds(playingStep) / speed) * 1000;
    timer = window.setTimeout(advance, waitMs);
    return () => window.clearTimeout(timer);
  }, [isPlaying, isCore, stepIndex, totalSteps, speed, narrate, playSeed]);

  const handleSelectLesson = (lesson: CurriculumLesson) => {
    setActiveLessonId(lesson.id);
    setCurrentStepIndex(0);
    setIsPlaying(false);
  };

  const handleTogglePlay = useCallback(() => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (stepIndex >= totalSteps - 1) setCurrentStepIndex(0);
    setPlaySeed((s) => s + 1);
    setIsPlaying(true);
  }, [isPlaying, stepIndex, totalSteps]);

  const handlePrevStep = useCallback(() => {
    setIsPlaying(false);
    setCurrentStepIndex(Math.max(0, stepIndex - 1));
  }, [stepIndex]);

  const handleNextStep = useCallback(() => {
    setIsPlaying(false);
    setCurrentStepIndex(Math.min(totalSteps - 1, stepIndex + 1));
  }, [stepIndex, totalSteps]);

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

  // 鍵盤：空白鍵播放／暫停，左右鍵換步驟
  useEffect(() => {
    if (!isCore) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === ' ' && tag !== 'BUTTON') {
        event.preventDefault();
        handleTogglePlay();
      } else if (event.key === 'ArrowRight') {
        handleNextStep();
      } else if (event.key === 'ArrowLeft') {
        handlePrevStep();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isCore, handleTogglePlay, handleNextStep, handlePrevStep]);

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-[#FAF9F6] text-slate-800">
      <Sidebar
        activeLessonId={activeLessonId}
        onSelectLesson={handleSelectLesson}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-3 py-2.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 lg:hidden"
              aria-label="開啟課程目錄"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium text-slate-500">
                <span className="text-indigo-600">{activeEntry.unit.number}</span>
                <span className="mx-1.5">/</span>
                {activeEntry.unit.title}
              </p>
              <h1 className="truncate text-sm font-bold text-slate-900 sm:text-base">
                <span className="mr-1.5 font-mono text-indigo-600">{activeEntry.lesson.code}</span>
                {activeEntry.lesson.title}
              </h1>
            </div>
          </div>

          {activeEntry.lesson.implemented ? (
            <span className="hidden shrink-0 items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 sm:inline-flex">
              <BookOpenCheck className="h-3 w-3" />
              動畫教學
            </span>
          ) : (
            <span className="hidden shrink-0 items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 sm:inline-flex">
              製作中
            </span>
          )}
        </header>

        <main className="flex-1 overflow-x-hidden overflow-y-auto px-3 py-3 sm:px-5 sm:py-4">
          {draft ? (
            <div className="mx-auto grid max-w-[1500px] items-start gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
              <div className="flex min-w-0 flex-col gap-3">
                <PatternCanvas
                  draft={draft}
                  currentStepIndex={stepIndex}
                  isPlaying={isPlaying}
                  speed={speed}
                  showGrid={showGrid}
                  showLabels={showLabels}
                  playSeed={playSeed}
                  narrate={narrate}
                  narrateSupported={speechSupported}
                  onTogglePlay={handleTogglePlay}
                  onPrevStep={handlePrevStep}
                  onNextStep={handleNextStep}
                  onReplay={handleReplay}
                  onSelectStep={handleSelectStep}
                  onChangeSpeed={setSpeed}
                  onToggleGrid={() => setShowGrid((g) => !g)}
                  onToggleLabels={() => setShowLabels((l) => !l)}
                  onToggleNarrate={() => setNarrate((n) => !n)}
                />
                <ParameterPanel
                  keys={lessonModule?.paramKeys ?? []}
                  params={params}
                  onChange={(next) => setParams({ ...DEFAULT_PARAMS, ...next })}
                />
                <p className="hidden px-1 text-[11px] text-slate-400 lg:block">
                  鍵盤：空白鍵 播放／暫停　← → 上一步／下一步
                </p>
              </div>

              <StepExplanation draft={draft} currentStepIndex={stepIndex} onSelectStep={handleSelectStep} />
            </div>
          ) : hasLesson ? (
            <p className="py-16 text-center text-sm text-slate-400">載入課程中…</p>
          ) : (
            <LessonPlaceholder
              unit={activeEntry.unit}
              lesson={activeEntry.lesson}
              onJumpToCore={() =>
                handleSelectLesson(ALL_LESSONS.find((e) => e.lesson.id === CORE_LESSON_ID)!.lesson)
              }
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
