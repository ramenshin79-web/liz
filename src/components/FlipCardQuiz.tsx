import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Clock,
  Eye,
  Play,
  RotateCcw,
  Shuffle,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  CATEGORIES,
  CategoryId,
  CurrencyScope,
  Difficulty,
  QuizQuestion,
  QuizRecord,
  UserSettings,
} from '../types/quiz';
import { generateQuizBatch } from '../utils/quizGenerator';
import { soundEngine } from '../utils/sound';
import { ExchangeRateInput } from './ExchangeRateInput';

interface FlipCardQuizProps {
  settings: UserSettings;
  onUpdateSettings: (next: UserSettings) => void;
  records: QuizRecord[];
  onSaveRecord: (record: QuizRecord) => void;
}

type FlipSubMode = 'match' | 'flash';
type FlipPhase = 'setup' | 'playing' | 'summary';

interface MatchCardItem {
  uid: string;
  pairId: string;
  side: 'eng' | 'kor';
  category: CategoryId;
  text: string;
  pairSummary: string;
  matched: boolean;
}

interface FlashCardItem {
  uid: string;
  category: CategoryId;
  prompt: string;
  answer: string;
  explanation: string;
  flipped: boolean;
  mastered: boolean;
}

const CARD_COUNT_PRESETS = [20, 30, 40, 50, 60];
const ALL_CATEGORY_IDS: CategoryId[] = CATEGORIES.map((c) => c.id);

const DIFFICULTY_OPTIONS: Array<{ id: Difficulty; label: string; desc: string }> = [
  { id: 'beginner', label: '입문', desc: '핵심 정수 · 기본 단위' },
  { id: 'intermediate', label: '실전', desc: '소수점 · 뉴스/일상 표현' },
  { id: 'master', label: '마스터', desc: '문장형 숫자 · 고난도 암산' },
];

const CURRENCY_SCOPE_OPTIONS: Array<{ id: CurrencyScope; label: string; desc: string }> = [
  { id: 'all', label: '전체 혼합', desc: '소액 + 뉴스/사업' },
  { id: 'small', label: '일상 소액', desc: '센트(¢) · $1~$1,000' },
  { id: 'large', label: '뉴스 · 사업', desc: '$10K · $M · $B · $T' },
];

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function FlipCardQuiz({
  settings,
  onUpdateSettings,
  records,
  onSaveRecord,
}: FlipCardQuizProps) {
  const [phase, setPhase] = useState<FlipPhase>('setup');
  const [subMode, setSubMode] = useState<FlipSubMode>('match');
  const [cardCount, setCardCount] = useState<number>(20);
  const [selectedCategories, setSelectedCategories] = useState<CategoryId[]>(['large_number']);
  const [customCategories, setCustomCategories] = useState<CategoryId[]>(['large_number']);
  const [difficulty, setDifficulty] = useState<Difficulty>('intermediate');
  const [currencyScope, setCurrencyScope] = useState<CurrencyScope>('all');

  // Playing state
  const [matchCards, setMatchCards] = useState<MatchCardItem[]>([]);
  const [selectedMatchIds, setSelectedMatchIds] = useState<string[]>([]);
  const [mismatchIds, setMismatchIds] = useState<string[]>([]);
  const [mistakes, setMistakes] = useState(0);

  const [flashCards, setFlashCards] = useState<FlashCardItem[]>([]);
  const [showOnlyUnmastered, setShowOnlyUnmastered] = useState(false);

  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [score, setScore] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [summaryStats, setSummaryStats] = useState<{
    totalPairsOrCards: number;
    correctCount: number;
    totalTimeMs: number;
    score: number;
    maxStreak: number;
    mistakes: number;
  } | null>(null);

  const startTimeRef = useRef<number>(0);
  const mismatchTimerRef = useRef<number | null>(null);
  const finishedRef = useRef<boolean>(false);

  // Normalized count: Match mode always uses an even card count between 20 and 60
  const effectiveCardCount = useMemo(() => {
    const clamped = Math.min(60, Math.max(20, Math.round(cardCount)));
    if (subMode === 'match' && clamped % 2 !== 0) {
      return clamped + 1 <= 60 ? clamped + 1 : clamped - 1;
    }
    return clamped;
  }, [cardCount, subMode]);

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

  const selectFocusedCategories = () => {
    if (selectedCategories.length === ALL_CATEGORY_IDS.length) {
      setSelectedCategories(
        customCategories.length < ALL_CATEGORY_IDS.length ? customCategories : ['large_number']
      );
    }
  };

  const clearMismatchTimer = useCallback(() => {
    if (mismatchTimerRef.current !== null) {
      window.clearTimeout(mismatchTimerRef.current);
      mismatchTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearMismatchTimer();
  }, [clearMismatchTimer]);

  // Timer loop while playing
  useEffect(() => {
    if (phase !== 'playing') return;
    const interval = window.setInterval(() => {
      setElapsedMs(performance.now() - startTimeRef.current);
    }, 100);
    return () => window.clearInterval(interval);
  }, [phase]);

  const startFlipGame = useCallback(() => {
    clearMismatchTimer();
    finishedRef.current = false;
    const activeCats = selectedCategories.length > 0 ? selectedCategories : ALL_CATEGORY_IDS;

    if (subMode === 'match') {
      const pairCount = Math.floor(effectiveCardCount / 2);
      const questions: QuizQuestion[] = generateQuizBatch(
        activeCats,
        difficulty,
        pairCount,
        settings.usdToKrw,
        { uniqueAnswers: true, currencyScope }
      );

      const deck: MatchCardItem[] = [];
      questions.forEach((q, idx) => {
        const pairId = `pair-${idx}-${q.id}`;
        const answerText = q.options[q.correctIndex];
        const summary = `${q.prompt} = ${answerText}`;

        deck.push({
          uid: `${pairId}-eng`,
          pairId,
          side: 'eng',
          category: q.category,
          text: q.prompt,
          pairSummary: summary,
          matched: false,
        });
        deck.push({
          uid: `${pairId}-kor`,
          pairId,
          side: 'kor',
          category: q.category,
          text: answerText,
          pairSummary: summary,
          matched: false,
        });
      });

      setMatchCards(shuffleArray(deck));
      setSelectedMatchIds([]);
      setMismatchIds([]);
    } else {
      const questions: QuizQuestion[] = generateQuizBatch(
        activeCats,
        difficulty,
        effectiveCardCount,
        settings.usdToKrw,
        { currencyScope }
      );

      const deck: FlashCardItem[] = questions.map((q, idx) => ({
        uid: `flash-${idx}-${q.id}`,
        category: q.category,
        prompt: q.prompt,
        answer: q.options[q.correctIndex],
        explanation: q.explanation,
        flipped: false,
        mastered: false,
      }));
      setFlashCards(deck);
      setShowOnlyUnmastered(false);
    }

    setMistakes(0);
    setStreak(0);
    setMaxStreak(0);
    setScore(0);
    setElapsedMs(0);
    setSummaryStats(null);
    startTimeRef.current = performance.now();
    setPhase('playing');
  }, [
    clearMismatchTimer,
    currencyScope,
    difficulty,
    effectiveCardCount,
    selectedCategories,
    settings.usdToKrw,
    subMode,
  ]);

  const finishFlipGame = useCallback(
    (
      finalMode: 'flip_match' | 'flip_flash',
      totalItems: number,
      correctItems: number,
      finalScore: number,
      finalMaxStreak: number,
      finalMistakes: number,
      breakdownItems: Array<{ category: CategoryId; correct: boolean }>
    ) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      const totalTimeMs = Math.max(500, Math.round(performance.now() - startTimeRef.current));
      const avgReactionMs = totalItems > 0 ? Math.round(totalTimeMs / totalItems) : 0;

      const breakdown: QuizRecord['categoryBreakdown'] = {};
      for (const item of breakdownItems) {
        const prev = breakdown[item.category] ?? { total: 0, correct: 0, totalReactionMs: 0 };
        breakdown[item.category] = {
          total: prev.total + 1,
          correct: prev.correct + (item.correct ? 1 : 0),
          totalReactionMs: prev.totalReactionMs + avgReactionMs,
        };
      }

      const record: QuizRecord = {
        id: `rec-flip-${Date.now()}`,
        createdAt: new Date().toISOString(),
        mode: finalMode,
        difficulty,
        selectedCategories:
          selectedCategories.length === ALL_CATEGORY_IDS.length ? 'all' : [...selectedCategories],
        score: finalScore,
        totalQuestions: totalItems,
        correctCount: correctItems,
        totalTimeMs,
        avgReactionMs,
        maxStreak: finalMaxStreak,
        categoryBreakdown: breakdown,
      };

      if (totalItems > 0) {
        onSaveRecord(record);
      }

      soundEngine.playComplete(settings.soundEnabled);
      setSummaryStats({
        totalPairsOrCards: totalItems,
        correctCount: correctItems,
        totalTimeMs,
        score: finalScore,
        maxStreak: finalMaxStreak,
        mistakes: finalMistakes,
      });
      setPhase('summary');
    },
    [difficulty, onSaveRecord, selectedCategories, settings.soundEnabled]
  );

  // Match card click handler
  const handleMatchCardClick = (card: MatchCardItem) => {
    if (card.matched || mismatchIds.length > 0) return;

    // Deselect if clicking the same card
    if (selectedMatchIds.includes(card.uid)) {
      setSelectedMatchIds([]);
      return;
    }

    if (selectedMatchIds.length === 0) {
      setSelectedMatchIds([card.uid]);
      return;
    }

    const firstId = selectedMatchIds[0];
    const firstCard = matchCards.find((c) => c.uid === firstId);
    if (!firstCard) {
      setSelectedMatchIds([card.uid]);
      return;
    }

    // Check match: must share pairId and be opposite sides (eng vs kor)
    if (firstCard.pairId === card.pairId && firstCard.side !== card.side) {
      const nextStreak = streak + 1;
      const nextMaxStreak = Math.max(maxStreak, nextStreak);
      const nextScore = score + 100 + Math.min(80, (nextStreak - 1) * 15);

      soundEngine.playCorrect(settings.soundEnabled, nextStreak);
      setStreak(nextStreak);
      setMaxStreak(nextMaxStreak);
      setScore(nextScore);
      setSelectedMatchIds([]);

      const updatedDeck = matchCards.map((c) =>
        c.uid === firstCard.uid || c.uid === card.uid ? { ...c, matched: true } : c
      );
      setMatchCards(updatedDeck);

      const allMatched = updatedDeck.every((c) => c.matched);
      if (allMatched) {
        const pairCards = updatedDeck.filter((c) => c.side === 'eng');
        window.setTimeout(() => {
          finishFlipGame(
            'flip_match',
            pairCards.length,
            pairCards.length,
            nextScore,
            nextMaxStreak,
            mistakes,
            pairCards.map((p) => ({ category: p.category, correct: true }))
          );
        }, 380);
      }
    } else {
      // Mismatch feedback
      soundEngine.playWrong(settings.soundEnabled);
      setStreak(0);
      setMistakes((m) => m + 1);
      setMismatchIds([firstCard.uid, card.uid]);
      setSelectedMatchIds([]);

      clearMismatchTimer();
      mismatchTimerRef.current = window.setTimeout(() => {
        setMismatchIds([]);
      }, 450);
    }
  };

  // Flashcard handlers
  const handleToggleFlashFlip = (uid: string) => {
    setFlashCards((prev) =>
      prev.map((c) => (c.uid === uid ? { ...c, flipped: !c.flipped } : c))
    );
  };

  const handleSetMastered = (uid: string, mastered: boolean) => {
    const nextDeck = flashCards.map((c) =>
      c.uid === uid ? { ...c, mastered, flipped: mastered ? true : false } : c
    );
    setFlashCards(nextDeck);

    if (mastered) {
      const nextStreak = streak + 1;
      const nextMax = Math.max(maxStreak, nextStreak);
      const nextScore = score + 80;
      setStreak(nextStreak);
      setMaxStreak(nextMax);
      setScore(nextScore);
      soundEngine.playCorrect(settings.soundEnabled, nextStreak);

      if (nextDeck.every((c) => c.mastered)) {
        window.setTimeout(() => {
          finishFlipGame(
            'flip_flash',
            nextDeck.length,
            nextDeck.length,
            nextScore,
            nextMax,
            0,
            nextDeck.map((c) => ({ category: c.category, correct: true }))
          );
        }, 360);
      }
    } else {
      setStreak(0);
    }
  };

  const handleFinishFlashEarly = () => {
    const masteredCount = flashCards.filter((c) => c.mastered).length;
    finishFlipGame(
      'flip_flash',
      flashCards.length,
      masteredCount,
      masteredCount * 80,
      maxStreak,
      flashCards.length - masteredCount,
      flashCards.map((c) => ({ category: c.category, correct: c.mastered }))
    );
  };

  const bestFlipScore = useMemo(() => {
    const targetMode = subMode === 'match' ? 'flip_match' : 'flip_flash';
    const matching = records.filter((r) => r.mode === targetMode);
    if (matching.length === 0) return null;
    return matching.reduce((best, r) => (r.score > best.score ? r : best), matching[0]);
  }, [records, subMode]);

  // --- SETUP VIEW ---
  if (phase === 'setup') {
    return (
      <div className="space-y-8">
        <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-blue-600 tracking-wide mb-2">
                전체 카드 한눈에 보기 · 20~60장 세트
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight break-keep">
                카드를 전부 펼치고 빠르게 뒤집으며 수감각을 익히세요
              </h1>
              <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                20장부터 60장까지 원하는 카드 세트를 선택하면 모든 카드가 한 화면에 펼쳐집니다.
                영어·한국어 짝을 찾아 뒤집거나, 플래시카드로 클릭해 정답을 확인하세요.
              </p>
            </div>

            <button
              type="button"
              onClick={startFlipGame}
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-base font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{effectiveCardCount}장 카드 펼치기</span>
            </button>
          </div>

          {/* Flip Mode + Card Set Size + Difficulty */}
          <div className="mt-8 pt-6 border-t border-slate-100 grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Sub-mode */}
            <div>
              <div className="text-xs font-semibold text-slate-500 mb-2.5">카드 뒤집기 방식</div>
              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setSubMode('match')}
                  className={`px-3 py-2.5 rounded-lg text-left transition-colors cursor-pointer ${
                    subMode === 'match'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <div className="text-sm font-semibold whitespace-nowrap">짝 맞추기 뒤집기</div>
                  <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                    영어·한국어 짝 찾아 뒤집기
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setSubMode('flash')}
                  className={`px-3 py-2.5 rounded-lg text-left transition-colors cursor-pointer ${
                    subMode === 'flash'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <div className="text-sm font-semibold whitespace-nowrap">플래시카드 뒤집기</div>
                  <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                    클릭해 정답 확인 · 자가 체크
                  </div>
                </button>
              </div>
            </div>

            {/* Card Set Size 20~60 */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs font-semibold text-slate-500">카드 세트 수 (20~60장)</span>
                <span className="font-mono-num text-xs font-bold text-blue-600">
                  {effectiveCardCount}장
                  {subMode === 'match' ? ` (${effectiveCardCount / 2}쌍)` : ''}
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1.5 mb-2.5">
                {CARD_COUNT_PRESETS.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setCardCount(n)}
                    className={`py-2 text-xs font-mono-num font-semibold rounded-lg border transition-colors cursor-pointer ${
                      effectiveCardCount === n
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    {n}장
                  </button>
                ))}
              </div>
              <input
                type="range"
                min={20}
                max={60}
                step={subMode === 'match' ? 2 : 1}
                value={effectiveCardCount}
                onChange={(e) => setCardCount(Number(e.target.value))}
                aria-label="카드 세트 개수 선택 슬라이더 (20~60)"
                className="w-full accent-blue-600 cursor-pointer"
              />
            </div>

            {/* Difficulty */}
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
          </div>

          <div className="mt-5 pt-5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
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
            </div>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-xl shrink-0">
              {CURRENCY_SCOPE_OPTIONS.map((opt) => {
                const active = selectedCategories.includes('currency') && currencyScope === opt.id;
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
                    className={`px-3 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-white text-blue-600 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <div className="text-xs font-semibold whitespace-nowrap">{opt.label}</div>
                    <div className="text-[10px] text-slate-500 mt-0.5 whitespace-nowrap">
                      {opt.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Category Selection Grid */}
        <section>
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                출제 영역 선택 ({selectedCategories.length}개 선택됨)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                원하는 영역만 선택하거나 8개 전체를 섞어 카드 세트를 만들 수 있습니다.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedCategories(ALL_CATEGORY_IDS)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedCategories.length === ALL_CATEGORY_IDS.length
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
                  selectedCategories.length < ALL_CATEGORY_IDS.length
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                }`}
              >
                선택한 영역만 집중
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {CATEGORIES.map((cat) => {
              const selected = selectedCategories.includes(cat.id);
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => toggleCategory(cat.id)}
                  className={`text-left p-4 rounded-xl border transition-colors cursor-pointer flex items-start justify-between gap-3 ${
                    selected
                      ? 'bg-blue-50/50 border-blue-600'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div>
                    <div className="font-display text-sm font-bold text-slate-900">{cat.name}</div>
                    <div className="text-xs text-slate-500 mt-0.5">{cat.example}</div>
                  </div>
                  <span
                    className={`w-5 h-5 rounded flex items-center justify-center border shrink-0 mt-0.5 ${
                      selected
                        ? 'bg-blue-600 border-blue-600 text-white'
                        : 'bg-white border-slate-300 text-transparent'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Exchange Rate & Sound Strip */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
          <ExchangeRateInput
            compact
            value={settings.usdToKrw}
            onChange={(nextRate) => onUpdateSettings({ ...settings, usdToKrw: nextRate })}
          />
          <div className="flex items-center gap-4">
            {bestFlipScore && (
              <span className="text-xs text-slate-600">
                카드 최고 점수:{' '}
                <strong className="font-mono-num text-blue-600">
                  {bestFlipScore.score.toLocaleString('ko-KR')}점
                </strong>
              </span>
            )}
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

  // --- PLAYING VIEW (ALL 20~60 CARDS VISIBLE) ---
  if (phase === 'playing') {
    const matchedPairsCount = matchCards.filter((c) => c.matched).length / 2;
    const totalPairsCount = matchCards.length / 2;
    const masteredFlashCount = flashCards.filter((c) => c.mastered).length;
    const visibleFlashCards = showOnlyUnmastered
      ? flashCards.filter((c) => !c.mastered)
      : flashCards;

    return (
      <div className="space-y-5">
        {/* Top Board HUD */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:px-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-5">
            <div>
              <div className="text-[11px] font-medium text-slate-500">
                {subMode === 'match' ? '맞춘 짝' : '확인 완료'}
              </div>
              <div className="font-mono-num text-lg font-bold text-slate-900">
                {subMode === 'match'
                  ? `${matchedPairsCount} / ${totalPairsCount}쌍 (${matchCards.length}장)`
                  : `${masteredFlashCount} / ${flashCards.length}장`}
              </div>
            </div>

            <div className="h-8 w-px bg-slate-200" aria-hidden="true" />

            <div>
              <div className="text-[11px] font-medium text-slate-500">경과 시간</div>
              <div className="font-mono-num text-lg font-bold text-slate-900 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-slate-400" />
                {(elapsedMs / 1000).toFixed(1)}초
              </div>
            </div>

            <div className="h-8 w-px bg-slate-200 hidden sm:block" aria-hidden="true" />

            <div className="hidden sm:block">
              <div className="text-[11px] font-medium text-slate-500">연속</div>
              <div className="font-mono-num text-lg font-bold text-blue-600 flex items-center gap-1">
                <Zap className="w-4 h-4" />
                {streak}연속
              </div>
            </div>

            {subMode === 'match' && (
              <div>
                <div className="text-[11px] font-medium text-slate-500">오답 시도</div>
                <div className="font-mono-num text-lg font-bold text-slate-700">{mistakes}회</div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {subMode === 'flash' && (
              <>
                <button
                  type="button"
                  onClick={() => setShowOnlyUnmastered((v) => !v)}
                  className={`px-3 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                    showOnlyUnmastered
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {showOnlyUnmastered ? '전체 카드 보기' : '미완료만 보기'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setFlashCards((prev) =>
                      prev.map((c) => ({ ...c, flipped: !prev.every((x) => x.flipped) }))
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-200 hover:border-slate-300 rounded-lg cursor-pointer whitespace-nowrap"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>전체 뒤집기</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFlashCards((prev) => shuffleArray(prev))}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-200 hover:border-slate-300 rounded-lg cursor-pointer whitespace-nowrap"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>섞기</span>
                </button>
                <button
                  type="button"
                  onClick={handleFinishFlashEarly}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer whitespace-nowrap"
                >
                  완료 · 기록 저장
                </button>
              </>
            )}

            <button
              type="button"
              onClick={startFlipGame}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-200 hover:border-slate-300 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>새 세트</span>
            </button>
            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg cursor-pointer whitespace-nowrap"
            >
              설정
            </button>
          </div>
        </div>

        {/* Instruction line */}
        <p className="text-xs text-slate-500">
          {subMode === 'match'
            ? '한 화면에 펼쳐진 영어 카드와 한국어 정답 카드를 짝지어 클릭하면 카드가 뒤집히며 완료됩니다.'
            : '원하는 카드를 클릭해 뒤집고 한국어 정답을 확인한 뒤 알았음 체크를 누르세요.'}
        </p>

        {/* ALL CARDS VISIBLE GRID: PAIR MATCH MODE */}
        {subMode === 'match' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {matchCards.map((card) => {
              const catMeta = CATEGORIES.find((c) => c.id === card.category);
              const isSelected = selectedMatchIds.includes(card.uid);
              const isMismatch = mismatchIds.includes(card.uid);

              return (
                <div key={card.uid} className="card-perspective h-28 sm:h-32">
                  <button
                    type="button"
                    disabled={card.matched}
                    onClick={() => handleMatchCardClick(card)}
                    className={`card-inner-3d w-full h-full text-left cursor-pointer disabled:cursor-default focus-visible:outline-none ${
                      card.matched ? 'is-flipped' : ''
                    }`}
                  >
                    {/* FRONT FACE (Visible on board) */}
                    <div
                      className={`card-face absolute inset-0 rounded-xl border p-3.5 flex flex-col justify-between transition-colors ${
                        isMismatch
                          ? 'bg-rose-50 border-rose-500 ring-2 ring-rose-500'
                          : isSelected
                            ? 'bg-blue-50 border-blue-600 ring-2 ring-blue-600'
                            : card.side === 'eng'
                              ? 'bg-white border-slate-200 hover:border-slate-400'
                              : 'bg-slate-50 border-slate-200 hover:border-blue-400'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-medium">
                        <span className={card.side === 'eng' ? 'text-slate-500' : 'text-blue-600'}>
                          {card.side === 'eng' ? 'ENG' : 'KOR'} · {catMeta?.shortName}
                        </span>
                      </div>
                      <div
                        className={`font-mono-num font-bold leading-snug break-words ${
                          card.text.length > 16 ? 'text-xs sm:text-sm' : 'text-sm sm:text-base'
                        } ${card.side === 'eng' ? 'text-slate-900' : 'text-blue-700'}`}
                      >
                        {card.text}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {isSelected ? '짝을 선택하세요' : '클릭하여 선택'}
                      </div>
                    </div>

                    {/* BACK FACE (Flipped when matched!) */}
                    <div className="card-face card-face-back absolute inset-0 rounded-xl border border-emerald-300 bg-emerald-50/70 p-3.5 flex flex-col justify-between">
                      <div className="flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                        <Check className="w-3.5 h-3.5" />
                        <span>짝 맞춤 완료</span>
                      </div>
                      <div className="font-mono-num text-xs font-semibold text-emerald-950 leading-snug line-clamp-3">
                        {card.pairSummary}
                      </div>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* ALL CARDS VISIBLE GRID: FLASHCARD FLIP MODE */}
        {subMode === 'flash' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {visibleFlashCards.map((card, idx) => {
              const catMeta = CATEGORIES.find((c) => c.id === card.category);
              return (
                <div key={card.uid} className="card-perspective h-36 sm:h-40">
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => handleToggleFlashFlip(card.uid)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleToggleFlashFlip(card.uid);
                      }
                    }}
                    className={`card-inner-3d w-full h-full cursor-pointer select-none ${
                      card.flipped ? 'is-flipped' : ''
                    }`}
                  >
                    {/* FRONT: English Prompt */}
                    <div
                      className={`card-face absolute inset-0 rounded-xl border p-3.5 flex flex-col justify-between transition-colors ${
                        card.mastered
                          ? 'bg-emerald-50/40 border-emerald-300'
                          : 'bg-white border-slate-200 hover:border-blue-500'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span>
                          #{idx + 1} · {catMeta?.shortName}
                        </span>
                        {card.mastered && (
                          <span className="inline-flex items-center gap-0.5 text-emerald-700 font-semibold">
                            <Check className="w-3 h-3" />
                            완료
                          </span>
                        )}
                      </div>
                      <div
                        className={`font-display font-bold text-slate-900 leading-snug break-words ${
                          card.prompt.length > 16 ? 'text-sm sm:text-base' : 'text-lg sm:text-xl'
                        }`}
                      >
                        {card.prompt}
                      </div>
                      <div className="text-[11px] text-slate-400">클릭해서 정답 뒤집기</div>
                    </div>

                    {/* BACK: Korean Answer + Mastery Actions */}
                    <div className="card-face card-face-back absolute inset-0 rounded-xl border border-blue-300 bg-slate-900 text-white p-3.5 flex flex-col justify-between">
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span>{card.prompt}</span>
                        <span>{catMeta?.shortName}</span>
                      </div>
                      <div>
                        <div className="font-mono-num text-base sm:text-lg font-bold text-blue-300 leading-snug">
                          {card.answer}
                        </div>
                        <p className="text-[10px] text-slate-300 mt-1 line-clamp-2 font-mono-num">
                          {card.explanation}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSetMastered(card.uid, !card.mastered);
                          }}
                          className={`flex-1 py-1.5 text-[11px] font-semibold rounded-lg transition-colors cursor-pointer ${
                            card.mastered
                              ? 'bg-emerald-600 text-white'
                              : 'bg-blue-600 hover:bg-blue-500 text-white'
                          }`}
                        >
                          {card.mastered ? '완료됨 ✓' : '알았음'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // --- SUMMARY VIEW ---
  if (phase === 'summary' && summaryStats) {
    const accuracy =
      summaryStats.totalPairsOrCards > 0
        ? Math.round((summaryStats.correctCount / summaryStats.totalPairsOrCards) * 100)
        : 0;

    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-medium text-blue-600">
                {subMode === 'match' ? '카드 짝 맞추기 뒤집기 완료' : '플래시카드 학습 완료'}
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
                최종 점수 {summaryStats.score.toLocaleString('ko-KR')}점
              </h2>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={startFlipGame}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                <span>같은 세트로 다시 하기</span>
              </button>
              <button
                type="button"
                onClick={() => setPhase('setup')}
                className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-xl cursor-pointer whitespace-nowrap"
              >
                카드 수 · 설정 변경
              </button>
            </div>
          </div>

          <div className="mt-6 pt-6 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-6">
            <div>
              <div className="text-xs text-slate-500">완료 카드</div>
              <div className="font-mono-num text-2xl font-bold text-slate-900 mt-1">
                {summaryStats.correctCount} / {summaryStats.totalPairsOrCards}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">완료율</div>
              <div className="font-mono-num text-2xl font-bold text-blue-600 mt-1">
                {accuracy}%
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">총 소요 시간</div>
              <div className="font-mono-num text-2xl font-bold text-slate-900 mt-1">
                {(summaryStats.totalTimeMs / 1000).toFixed(1)}초
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">최대 연속</div>
              <div className="font-mono-num text-2xl font-bold text-slate-900 mt-1">
                {summaryStats.maxStreak}연속
              </div>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return null;
}
