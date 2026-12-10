import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  HelpCircle,
  Play,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import {
  CATEGORIES,
  CategoryId,
  CurrencyScope,
  Difficulty,
  QuestionAttempt,
  QuizMode,
  QuizQuestion,
  QuizRecord,
  UserSettings,
} from '../types/quiz';
import { ExchangeRateInput } from './ExchangeRateInput';
import { generateQuestion, generateQuizBatch } from '../utils/quizGenerator';
import { soundEngine } from '../utils/sound';
import { speakEnglishPrompt, stopSpeech } from '../utils/speech';

interface SpeedQuizProps {
  settings: UserSettings;
  onUpdateSettings: (next: UserSettings) => void;
  records: QuizRecord[];
  onSaveRecord: (record: QuizRecord) => void;
  quickLaunchConfig: { categories: CategoryId[]; nonce: number } | null;
}

type QuizPhase = 'setup' | 'playing' | 'summary';

const DIFFICULTY_OPTIONS: Array<{ id: Difficulty; label: string; desc: string }> = [
  { id: 'beginner', label: '입문', desc: '핵심 정수 · 기본 단위' },
  { id: 'intermediate', label: '실전', desc: '소수점 · 뉴스/일상 표현' },
  { id: 'master', label: '마스터', desc: '문장형 숫자 · 고난도 암산' },
];

const MODE_OPTIONS: Array<{ id: QuizMode; label: string; desc: string }> = [
  { id: '10q', label: '10문제 스피드런', desc: '10문제를 최대한 빠르게 정복' },
  { id: '60s', label: '60초 타임어택', desc: '1분 안에 최대한 많은 문제 풀기' },
];

const CURRENCY_SCOPE_OPTIONS: Array<{ id: CurrencyScope; label: string; desc: string }> = [
  { id: 'all', label: '전체 혼합', desc: '소액 + 뉴스/사업' },
  { id: 'small', label: '일상 소액', desc: '센트(¢) · $1~$1,000' },
  { id: 'large', label: '뉴스 · 사업', desc: '$10K · $M · $B · $T' },
];

const ALL_CATEGORY_IDS: CategoryId[] = CATEGORIES.map((c) => c.id);

export function SpeedQuiz({
  settings,
  onUpdateSettings,
  records,
  onSaveRecord,
  quickLaunchConfig,
}: SpeedQuizProps) {
  const [phase, setPhase] = useState<QuizPhase>('setup');
  const [selectedCategories, setSelectedCategories] = useState<CategoryId[]>(['large_number']);
  const [customCategories, setCustomCategories] = useState<CategoryId[]>(['large_number']);
  const [difficulty, setDifficulty] = useState<Difficulty>('intermediate');
  const [currencyScope, setCurrencyScope] = useState<CurrencyScope>('all');
  const [mode, setMode] = useState<QuizMode>('10q');

  // Playing state
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [attempts, setAttempts] = useState<QuestionAttempt[]>([]);
  const [selectedOptionIdx, setSelectedOptionIdx] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [score, setScore] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const quizStartRef = useRef<number>(0);
  const questionStartRef = useRef<number>(0);
  const autoAdvanceTimerRef = useRef<number | null>(null);
  const finishedRef = useRef<boolean>(false);

  const clearAutoAdvance = useCallback(() => {
    if (autoAdvanceTimerRef.current !== null) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
  }, []);

  const currentQuestion = questions[currentIndex] ?? null;

  const finishQuiz = useCallback(
    (finalAttempts: QuestionAttempt[], finalScore: number, finalMaxStreak: number, totalMs: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      clearAutoAdvance();

      const totalQuestions = finalAttempts.length;
      const correctCount = finalAttempts.filter((a) => a.isCorrect).length;
      const avgReactionMs =
        totalQuestions > 0
          ? Math.round(finalAttempts.reduce((acc, a) => acc + a.reactionMs, 0) / totalQuestions)
          : 0;

      const breakdown: QuizRecord['categoryBreakdown'] = {};
      for (const att of finalAttempts) {
        const prev = breakdown[att.category] ?? { total: 0, correct: 0, totalReactionMs: 0 };
        breakdown[att.category] = {
          total: prev.total + 1,
          correct: prev.correct + (att.isCorrect ? 1 : 0),
          totalReactionMs: prev.totalReactionMs + att.reactionMs,
        };
      }

      const prevBest = records.reduce((max, r) => (r.score > max ? r.score : max), 0);
      setIsNewBest(finalScore > 0 && finalScore > prevBest);

      const record: QuizRecord = {
        id: `rec-${Date.now()}`,
        createdAt: new Date().toISOString(),
        mode,
        difficulty,
        selectedCategories:
          selectedCategories.length === ALL_CATEGORY_IDS.length ? 'all' : [...selectedCategories],
        score: finalScore,
        totalQuestions,
        correctCount,
        totalTimeMs: totalMs,
        avgReactionMs,
        maxStreak: finalMaxStreak,
        categoryBreakdown: breakdown,
      };

      if (totalQuestions > 0) {
        onSaveRecord(record);
      }

      soundEngine.playComplete(settings.soundEnabled);
      setPhase('summary');
    },
    [
      clearAutoAdvance,
      difficulty,
      mode,
      onSaveRecord,
      records,
      selectedCategories,
      settings.soundEnabled,
    ]
  );

  const startQuizWith = useCallback(
    (cats: CategoryId[], diff: Difficulty, qMode: QuizMode, cScope: CurrencyScope = currencyScope) => {
      clearAutoAdvance();
      finishedRef.current = false;
      const activeCats = cats.length > 0 ? cats : ALL_CATEGORY_IDS;
      const initialCount = qMode === '10q' ? 10 : 40;
      const batch = generateQuizBatch(activeCats, diff, initialCount, settings.usdToKrw, {
        currencyScope: cScope,
      });

      setQuestions(batch);
      setCurrentIndex(0);
      setAttempts([]);
      setSelectedOptionIdx(null);
      setShowHint(false);
      setStreak(0);
      setMaxStreak(0);
      setScore(0);
      setElapsedMs(0);
      setIsNewBest(false);

      const now = performance.now();
      quizStartRef.current = now;
      questionStartRef.current = now;
      setPhase('playing');
    },
    [clearAutoAdvance, currencyScope, settings.usdToKrw]
  );

  // Trigger quick launch from Header or Records
  useEffect(() => {
    if (!quickLaunchConfig) return;
    setSelectedCategories(quickLaunchConfig.categories);
    startQuizWith(quickLaunchConfig.categories, difficulty, mode, currencyScope);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quickLaunchConfig?.nonce]);

  // Live timer loop during playing
  useEffect(() => {
    if (phase !== 'playing') return;
    const interval = window.setInterval(() => {
      const now = performance.now();
      const elapsed = now - quizStartRef.current;
      setElapsedMs(elapsed);

      if (mode === '60s' && elapsed >= 60_000 && !finishedRef.current) {
        finishQuiz(attempts, score, maxStreak, 60_000);
      }
    }, 50);

    return () => window.clearInterval(interval);
  }, [attempts, finishQuiz, maxStreak, mode, phase, score]);

  useEffect(() => {
    return () => {
      clearAutoAdvance();
      stopSpeech();
    };
  }, [clearAutoAdvance]);

  const advanceQuestion = useCallback(
    (latestAttempts: QuestionAttempt[], latestScore: number, latestMaxStreak: number) => {
      clearAutoAdvance();
      stopSpeech();
      setIsSpeaking(false);
      const totalElapsed = Math.round(performance.now() - quizStartRef.current);

      if (mode === '10q' && currentIndex + 1 >= questions.length) {
        finishQuiz(latestAttempts, latestScore, latestMaxStreak, totalElapsed);
        return;
      }

      if (mode === '60s' && totalElapsed >= 60_000) {
        finishQuiz(latestAttempts, latestScore, latestMaxStreak, 60_000);
        return;
      }

      if (mode === '60s' && currentIndex + 2 >= questions.length) {
        const extra = generateQuestion(selectedCategories, difficulty, settings.usdToKrw, currencyScope);
        setQuestions((prev) => [...prev, extra]);
      }

      setCurrentIndex((prev) => prev + 1);
      setSelectedOptionIdx(null);
      setShowHint(false);
      questionStartRef.current = performance.now();
    },
    [
      clearAutoAdvance,
      currencyScope,
      currentIndex,
      difficulty,
      finishQuiz,
      mode,
      questions.length,
      selectedCategories,
      settings.usdToKrw,
    ]
  );

  const handleSelectOption = useCallback(
    (optionIdx: number) => {
      if (phase !== 'playing' || selectedOptionIdx !== null || !currentQuestion) return;

      const now = performance.now();
      const reactionMs = Math.max(150, Math.round(now - questionStartRef.current));
      const isCorrect = optionIdx === currentQuestion.correctIndex;

      setSelectedOptionIdx(optionIdx);

      const newStreak = isCorrect ? streak + 1 : 0;
      const newMaxStreak = Math.max(maxStreak, newStreak);

      // Speed bonus: faster answers & higher streaks earn more points
      const speedBonus = isCorrect ? Math.max(0, Math.round((6000 - Math.min(6000, reactionMs)) / 60)) : 0;
      const streakBonus = isCorrect ? Math.min(100, (newStreak - 1) * 20) : 0;
      const pointsEarned = isCorrect ? 100 + speedBonus + streakBonus : 0;
      const newScore = score + pointsEarned;

      setStreak(newStreak);
      setMaxStreak(newMaxStreak);
      setScore(newScore);

      if (isCorrect) {
        soundEngine.playCorrect(settings.soundEnabled, newStreak);
      } else {
        soundEngine.playWrong(settings.soundEnabled);
      }

      const attempt: QuestionAttempt = {
        questionId: currentQuestion.id,
        category: currentQuestion.category,
        prompt: currentQuestion.prompt,
        selectedOption: currentQuestion.options[optionIdx],
        correctOption: currentQuestion.options[currentQuestion.correctIndex],
        isCorrect,
        reactionMs,
        explanation: currentQuestion.explanation,
      };

      const nextAttempts = [...attempts, attempt];
      setAttempts(nextAttempts);

      // Show feedback briefly and advance automatically on correct; require explicit Next on wrong
      if (isCorrect && settings.autoAdvanceOnCorrect) {
        autoAdvanceTimerRef.current = window.setTimeout(() => {
          advanceQuestion(nextAttempts, newScore, newMaxStreak);
        }, 650);
      }
    },
    [
      advanceQuestion,
      attempts,
      currentQuestion,
      maxStreak,
      phase,
      score,
      selectedOptionIdx,
      settings.autoAdvanceOnCorrect,
      settings.soundEnabled,
      streak,
    ]
  );

  // Keyboard shortcuts during playing (1-5 to pick, R to read aloud, Space/Enter to advance, H for hint)
  useEffect(() => {
    if (phase !== 'playing') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.key.toLowerCase() === 'r' && currentQuestion) {
        e.preventDefault();
        speakEnglishPrompt(currentQuestion.prompt, currentQuestion.category, setIsSpeaking);
        return;
      }

      if (selectedOptionIdx === null) {
        if (['1', '2', '3', '4', '5'].includes(e.key)) {
          e.preventDefault();
          handleSelectOption(Number(e.key) - 1);
        } else if (e.key.toLowerCase() === 'h') {
          e.preventDefault();
          setShowHint((prev) => !prev);
        }
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        advanceQuestion(attempts, score, maxStreak);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [advanceQuestion, attempts, currentQuestion, handleSelectOption, maxStreak, phase, score, selectedOptionIdx]);

  const toggleCategory = (id: CategoryId) => {
    setSelectedCategories((prev) => {
      const next = prev.includes(id)
        ? prev.length === 1
          ? prev
          : prev.filter((c) => c !== id)
        : [...prev, id];
      if (next.length < ALL_CATEGORY_IDS.length) {
        setCustomCategories(next);
      }
      return next;
    });
  };

  const selectAllCategories = () => {
    setSelectedCategories(ALL_CATEGORY_IDS);
  };

  const selectFocusedCategories = () => {
    if (selectedCategories.length === ALL_CATEGORY_IDS.length) {
      setSelectedCategories(
        customCategories.length < ALL_CATEGORY_IDS.length ? customCategories : ['large_number']
      );
    }
  };

  const isAllSelected = selectedCategories.length === ALL_CATEGORY_IDS.length;

  const personalBestForSetup = useMemo(() => {
    if (records.length === 0) return null;
    const matching = records.filter((r) => r.mode === mode && r.difficulty === difficulty);
    if (matching.length === 0) return null;
    return matching.reduce((best, r) => (r.score > best.score ? r : best), matching[0]);
  }, [difficulty, mode, records]);

  // --- RENDER: SETUP PHASE ---
  if (phase === 'setup') {
    return (
      <div className="space-y-8">
        {/* Hero Intro + Start Action */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-blue-600 tracking-wide mb-2">
                스피드 퀴즈 트레이너 · 8개 실전 영역
              </p>
              <h1 className="font-display text-2xl sm:text-4xl font-bold text-slate-900 tracking-tight leading-tight break-keep">
                영어 큰 수와 미국 단위를
                <br className="hidden sm:inline" />{' '}
                한국어 수감각으로 즉시 변환하세요
              </h1>
              <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
                Million·Billion 단위부터 화폐, 무게(lb/oz), 거리(mile), 키(ft/in), 화씨 기온(°F), 그리고
                부피·평수까지. 원하는 영역만 골라 5지선다 스피드 퀴즈로 훈련하고 기록을 남기세요.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
              <button
                type="button"
                onClick={() => startQuizWith(selectedCategories, difficulty, mode)}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-base font-semibold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>선택한 조건으로 시작</span>
              </button>
              <span className="text-xs text-slate-500 text-center lg:text-right">
                키보드 <span className="font-mono-num font-semibold text-slate-700">1~5</span> 키로 즉시 선택 가능
              </span>
            </div>
          </div>

          {/* Setup Controls Strip */}
          <div className="mt-8 pt-6 border-t border-slate-100 grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div>
              <div className="text-xs font-semibold text-slate-500 mb-2.5">퀴즈 모드</div>
              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                {MODE_OPTIONS.map((opt) => {
                  const active = mode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setMode(opt.id)}
                      className={`px-3 py-2.5 rounded-lg text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <div className="text-sm font-semibold whitespace-nowrap">{opt.label}</div>
                      <div className="text-xs text-slate-500 mt-0.5 truncate">{opt.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-500 mb-2.5">난이도</div>
              <div className="grid grid-cols-3 gap-2 p-1 bg-slate-100 rounded-xl">
                {DIFFICULTY_OPTIONS.map((opt) => {
                  const active = difficulty === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDifficulty(opt.id)}
                      className={`px-3 py-2.5 rounded-lg text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <div className="text-sm font-semibold whitespace-nowrap">{opt.label}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5 truncate">{opt.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <span className="text-xs font-bold text-red-600">화폐 출제 범위</span>
                <span
                  className={`text-[11px] font-medium ${
                    selectedCategories.includes('currency') ? 'text-blue-600' : 'text-slate-400'
                  }`}
                >
                  {selectedCategories.includes('currency')
                    ? '화폐 영역 적용 중'
                    : '선택 시 화폐 자동 포함'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-xl">
                {CURRENCY_SCOPE_OPTIONS.map((opt) => {
                  const isCurrencyIncluded = selectedCategories.includes('currency');
                  const active = isCurrencyIncluded && currencyScope === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setCurrencyScope(opt.id);
                        if (!selectedCategories.includes('currency')) {
                          const next =
                            selectedCategories.length === 1 &&
                            selectedCategories[0] === 'large_number'
                              ? (['currency'] as CategoryId[])
                              : ([...selectedCategories, 'currency'] as CategoryId[]);
                          setSelectedCategories(next);
                          if (next.length < ALL_CATEGORY_IDS.length) {
                            setCustomCategories(next);
                          }
                        }
                      }}
                      className={`px-2.5 py-2.5 rounded-lg text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-white text-blue-600 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <div className="text-xs sm:text-sm font-semibold whitespace-nowrap">
                        {opt.label}
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5 truncate">{opt.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Category Selection Grid */}
        <section>
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                연습 영역 선택 ({selectedCategories.length}개 선택됨)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                하나만 집중 훈련하거나 여러 영역을 섞어서 출제할 수 있습니다.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={selectAllCategories}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isAllSelected
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                }`}
              >
                전체 8개 혼합
              </button>
              <button
                type="button"
                onClick={selectFocusedCategories}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  !isAllSelected
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                }`}
              >
                선택한 영역만 집중
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {CATEGORIES.map((cat) => {
              const selected = selectedCategories.includes(cat.id);
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => toggleCategory(cat.id)}
                  className={`group text-left p-5 rounded-xl border transition-colors cursor-pointer flex flex-col justify-between ${
                    selected
                      ? 'bg-blue-50/50 border-blue-600'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-medium text-slate-500">
                        {cat.isRecommendedExtra ? '추천 확장 단위' : '기본 핵심'}
                      </span>
                      <span
                        className={`w-5 h-5 rounded flex items-center justify-center border transition-colors shrink-0 ${
                          selected
                            ? 'bg-blue-600 border-blue-600 text-white'
                            : 'bg-white border-slate-300 text-transparent group-hover:border-slate-400'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    </div>
                    <h3 className="font-display text-base font-bold text-slate-900 mt-2">
                      {cat.name}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">{cat.englishLabel}</p>
                    <p className="text-xs text-slate-600 mt-2.5 leading-relaxed">{cat.description}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 text-xs font-mono-num text-slate-700">
                    예: {cat.example}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Quick Context Strip */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-600">
            <ExchangeRateInput
              compact
              value={settings.usdToKrw}
              onChange={(nextRate) => onUpdateSettings({ ...settings, usdToKrw: nextRate })}
            />
            {personalBestForSetup ? (
              <div>
                이 조건 최고 점수:{' '}
                <span className="font-mono-num font-semibold text-blue-600">
                  {personalBestForSetup.score.toLocaleString('ko-KR')}점
                </span>{' '}
                <span className="text-xs text-slate-500">
                  (정답률{' '}
                  {Math.round(
                    (personalBestForSetup.correctCount / personalBestForSetup.totalQuestions) * 100
                  )}
                  %)
                </span>
              </div>
            ) : (
              <div className="text-slate-500 text-xs">
                아직 이 조건의 기록이 없습니다. 첫 기록을 세워보세요!
              </div>
            )}
          </div>

          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.autoAdvanceOnCorrect}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, autoAdvanceOnCorrect: e.target.checked })
                }
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-600"
              />
              <span>정답 시 자동 다음 문제</span>
            </label>
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({ ...settings, soundEnabled: !settings.soundEnabled })
              }
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              {settings.soundEnabled ? (
                <Volume2 className="w-4 h-4 text-blue-600" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-400" />
              )}
              <span>{settings.soundEnabled ? '효과음 켜짐' : '음소거'}</span>
            </button>
          </div>
        </section>
      </div>
    );
  }

  // --- RENDER: PLAYING PHASE ---
  if (phase === 'playing' && currentQuestion) {
    const catMeta = CATEGORIES.find((c) => c.id === currentQuestion.category);
    const remainingMs = Math.max(0, 60_000 - elapsedMs);
    const progressPercent =
      mode === '10q'
        ? ((currentIndex + (selectedOptionIdx !== null ? 1 : 0)) / questions.length) * 100
        : (remainingMs / 60_000) * 100;

    const isAnswered = selectedOptionIdx !== null;
    const isCorrect = isAnswered && selectedOptionIdx === currentQuestion.correctIndex;

    return (
      <div className="max-w-3xl mx-auto space-y-5">
        {/* Top HUD */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:px-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-5">
            <div>
              <div className="text-[11px] font-medium text-slate-500">
                {mode === '10q' ? '진행률' : '풀이 수'}
              </div>
              <div className="font-mono-num text-lg font-bold text-slate-900">
                {mode === '10q' ? `${currentIndex + 1} / ${questions.length}` : `${attempts.length}문제`}
              </div>
            </div>

            <div className="h-8 w-px bg-slate-200" aria-hidden="true" />

            <div>
              <div className="text-[11px] font-medium text-slate-500">
                {mode === '10q' ? '경과 시간' : '남은 시간'}
              </div>
              <div
                className={`font-mono-num text-lg font-bold flex items-center gap-1.5 ${
                  mode === '60s' && remainingMs < 10_000 ? 'text-rose-600' : 'text-slate-900'
                }`}
              >
                <Clock className="w-4 h-4 text-slate-400" />
                {mode === '10q'
                  ? `${(elapsedMs / 1000).toFixed(1)}초`
                  : `${(remainingMs / 1000).toFixed(1)}초`}
              </div>
            </div>

            <div className="h-8 w-px bg-slate-200 hidden sm:block" aria-hidden="true" />

            <div className="hidden sm:block">
              <div className="text-[11px] font-medium text-slate-500">연속 정답</div>
              <div className="font-mono-num text-lg font-bold text-blue-600 flex items-center gap-1">
                <Zap className="w-4 h-4" />
                {streak}연속
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-[11px] font-medium text-slate-500">현재 점수</div>
              <div className="font-mono-num text-lg font-bold text-slate-900">
                {score.toLocaleString('ko-KR')}
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({ ...settings, soundEnabled: !settings.soundEnabled })
              }
              aria-label={settings.soundEnabled ? '효과음 끄기' : '효과음 켜기'}
              className="p-2 text-slate-500 hover:text-slate-900 rounded-lg border border-slate-200 cursor-pointer"
            >
              {settings.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => {
                clearAutoAdvance();
                stopSpeech();
                setIsSpeaking(false);
                setPhase('setup');
              }}
              className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg cursor-pointer whitespace-nowrap"
            >
              그만하기
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-150 ${
              mode === '60s' && remainingMs < 10_000 ? 'bg-rose-600' : 'bg-blue-600'
            }`}
            style={{ width: `${Math.min(100, Math.max(0, progressPercent))}%` }}
          />
        </div>

        {/* Question Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
          <div className="flex items-center justify-between gap-4">
            <div className="text-xs font-medium text-slate-500 flex items-center gap-2">
              <span className="text-blue-600 font-semibold">{catMeta?.name}</span>
              <span aria-hidden="true">·</span>
              <span>{currentQuestion.promptContext}</span>
            </div>
            <button
              type="button"
              onClick={() => setShowHint((prev) => !prev)}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-blue-600 cursor-pointer whitespace-nowrap"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>{showHint ? '힌트 닫기' : '암산 공식 (H)'}</span>
            </button>
          </div>

          <div className="my-8 text-center flex flex-col items-center">
            <div className="font-display text-4xl sm:text-5xl font-bold text-slate-900 tracking-tight break-words">
              {currentQuestion.prompt}
            </div>
            <button
              type="button"
              onClick={() =>
                speakEnglishPrompt(currentQuestion.prompt, currentQuestion.category, setIsSpeaking)
              }
              className={`mt-4 inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl border transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                isSpeaking
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-500 hover:text-blue-600'
              }`}
            >
              <Volume2 className="w-4 h-4" />
              <span>{isSpeaking ? '읽는 중...' : '읽어주기 (R)'}</span>
            </button>
          </div>

          {showHint && (
            <div className="mb-6 p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 text-center">
              공식 힌트: {currentQuestion.hint}
            </div>
          )}

          {/* 5-Choice List */}
          <div className="grid grid-cols-1 gap-2.5">
            {currentQuestion.options.map((option, idx) => {
              const isSelected = selectedOptionIdx === idx;
              const isRightOption = idx === currentQuestion.correctIndex;

              let buttonStyle =
                'bg-white border-slate-200 hover:border-blue-500 hover:bg-blue-50/30 text-slate-900';
              if (isAnswered) {
                if (isRightOption) {
                  buttonStyle = 'bg-emerald-50 border-emerald-600 text-emerald-950';
                } else if (isSelected && !isRightOption) {
                  buttonStyle = 'bg-rose-50 border-rose-600 text-rose-950';
                } else {
                  buttonStyle = 'bg-slate-50 border-slate-200 text-slate-400';
                }
              }

              return (
                <button
                  key={option}
                  type="button"
                  disabled={isAnswered}
                  onClick={() => handleSelectOption(idx)}
                  className={`min-h-[54px] px-5 py-3.5 rounded-xl border-2 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer disabled:cursor-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${buttonStyle}`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span
                      className={`font-mono-num text-xs font-bold w-6 h-6 rounded flex items-center justify-center shrink-0 ${
                        isAnswered && isRightOption
                          ? 'bg-emerald-600 text-white'
                          : isAnswered && isSelected && !isRightOption
                            ? 'bg-rose-600 text-white'
                            : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <span className="font-mono-num text-base sm:text-lg font-semibold truncate">
                      {option}
                    </span>
                  </div>

                  {isAnswered && isRightOption && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 shrink-0">
                      <Check className="w-4 h-4" />
                      정답
                    </span>
                  )}
                  {isAnswered && isSelected && !isRightOption && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 shrink-0">
                      <X className="w-4 h-4" />
                      오답
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Instant Calculation Explanation Banner */}
          {isAnswered && (
            <div
              className={`mt-5 p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                isCorrect
                  ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                  : 'bg-rose-50/70 border-rose-200 text-rose-950'
              }`}
            >
              <div className="text-sm">
                <div className="font-semibold flex items-center gap-1.5">
                  {isCorrect ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-600" />
                      <span>정답입니다!</span>
                    </>
                  ) : (
                    <>
                      <X className="w-4 h-4 text-rose-600" />
                      <span>아쉽네요 — 정답은 {currentQuestion.options[currentQuestion.correctIndex]}</span>
                    </>
                  )}
                </div>
                <p className="text-xs mt-1 opacity-90 font-mono-num">
                  {currentQuestion.explanation}
                </p>
              </div>

              {!isCorrect || !settings.autoAdvanceOnCorrect ? (
                <button
                  type="button"
                  onClick={() => advanceQuestion(attempts, score, maxStreak)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>다음 문제 (Space)</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <span className="text-xs font-medium text-emerald-700 whitespace-nowrap shrink-0">
                  다음 문제로 이동 중...
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // --- RENDER: SUMMARY PHASE ---
  const totalCount = attempts.length;
  const correctCount = attempts.filter((a) => a.isCorrect).length;
  const accuracy = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;
  const avgMs =
    totalCount > 0
      ? Math.round(attempts.reduce((sum, a) => sum + a.reactionMs, 0) / totalCount)
      : 0;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-slate-500 flex items-center gap-2">
              <span>{mode === '10q' ? '10문제 스피드런 완료' : '60초 타임어택 완료'}</span>
              <span aria-hidden="true">·</span>
              <span>{DIFFICULTY_OPTIONS.find((d) => d.id === difficulty)?.label}</span>
              {isNewBest && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                    <Trophy className="w-3.5 h-3.5" />
                    최고 점수 신기록!
                  </span>
                </>
              )}
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1.5">
              최종 점수 {score.toLocaleString('ko-KR')}점
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => startQuizWith(selectedCategories, difficulty, mode)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>다시 도전</span>
            </button>
            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              설정 변경
            </button>
          </div>
        </div>

        {/* 4-column Summary KPI strip */}
        <div className="mt-6 pt-6 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-6">
          <div>
            <div className="text-xs text-slate-500">정답률</div>
            <div className="font-mono-num text-2xl font-bold text-slate-900 mt-1">
              {accuracy}%
            </div>
            <div className="text-xs text-slate-500 font-mono-num mt-0.5">
              {correctCount} / {totalCount}문제
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">총 소요 시간</div>
            <div className="font-mono-num text-2xl font-bold text-slate-900 mt-1">
              {(elapsedMs / 1000).toFixed(1)}초
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">문제당 평균 반응</div>
            <div className="font-mono-num text-2xl font-bold text-blue-600 mt-1">
              {(avgMs / 1000).toFixed(2)}초
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">최대 연속 정답</div>
            <div className="font-mono-num text-2xl font-bold text-slate-900 mt-1">
              {maxStreak}연속
            </div>
          </div>
        </div>
      </section>

      {/* Round Review List */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6">
        <h3 className="font-display text-lg font-bold text-slate-900 mb-4">
          문제별 풀이 리뷰 및 오답 노트
        </h3>
        <div className="divide-y divide-slate-100">
          {attempts.map((att, idx) => {
            const cat = CATEGORIES.find((c) => c.id === att.category);
            return (
              <div
                key={`${att.questionId}-${idx}`}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono-num">#{idx + 1}</span>
                    <span aria-hidden="true">·</span>
                    <span>{cat?.shortName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">{(att.reactionMs / 1000).toFixed(2)}초</span>
                  </div>
                  <div className="flex flex-wrap items-baseline gap-2.5">
                    <span className="font-display text-base font-bold text-slate-900">
                      {att.prompt}
                    </span>
                    <span className="text-slate-400">→</span>
                    <span className="font-mono-num text-sm font-semibold text-emerald-700">
                      {att.correctOption}
                    </span>
                    {!att.isCorrect && (
                      <span className="font-mono-num text-xs text-rose-600">
                        (내 선택: {att.selectedOption})
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 font-mono-num">{att.explanation}</p>
                </div>

                <div className="shrink-0">
                  {att.isCorrect ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                      <Check className="w-4 h-4" />
                      정답
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600">
                      <X className="w-4 h-4" />
                      오답
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
