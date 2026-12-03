import { useMemo, useState } from 'react';
import { Play, Trash2 } from 'lucide-react';
import { CATEGORIES, CategoryId, QuizRecord } from '../types/quiz';

interface RecordsViewProps {
  records: QuizRecord[];
  onClearRecords: () => void;
  onPracticeCategory: (cat: CategoryId) => void;
  onGoToQuiz: () => void;
}

const DIFF_LABELS = {
  beginner: '입문',
  intermediate: '실전',
  master: '마스터',
};

const MODE_LABELS: Record<QuizRecord['mode'], string> = {
  '10q': '10문제',
  '60s': '60초',
  flip_match: '카드 짝맞추기',
  flip_flash: '플래시 카드',
};

export function RecordsView({
  records,
  onClearRecords,
  onPracticeCategory,
  onGoToQuiz,
}: RecordsViewProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  const summary = useMemo(() => {
    if (records.length === 0) {
      return null;
    }
    const totalGames = records.length;
    const totalQuestions = records.reduce((sum, r) => sum + r.totalQuestions, 0);
    const totalCorrect = records.reduce((sum, r) => sum + r.correctCount, 0);
    const bestScore = records.reduce((max, r) => Math.max(max, r.score), 0);
    const bestStreak = records.reduce((max, r) => Math.max(max, r.maxStreak), 0);
    const avgReactionMs = Math.round(
      records.reduce((sum, r) => sum + r.avgReactionMs, 0) / totalGames
    );
    const accuracy = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;

    return {
      totalGames,
      totalQuestions,
      totalCorrect,
      bestScore,
      bestStreak,
      avgReactionMs,
      accuracy,
    };
  }, [records]);

  const categoryStats = useMemo(() => {
    const map: Record<CategoryId, { total: number; correct: number; totalMs: number }> = {
      large_number: { total: 0, correct: 0, totalMs: 0 },
      currency: { total: 0, correct: 0, totalMs: 0 },
      weight: { total: 0, correct: 0, totalMs: 0 },
      distance: { total: 0, correct: 0, totalMs: 0 },
      height: { total: 0, correct: 0, totalMs: 0 },
      temperature: { total: 0, correct: 0, totalMs: 0 },
      volume: { total: 0, correct: 0, totalMs: 0 },
      area: { total: 0, correct: 0, totalMs: 0 },
    };

    for (const rec of records) {
      for (const [catId, val] of Object.entries(rec.categoryBreakdown)) {
        const key = catId as CategoryId;
        if (val && map[key]) {
          map[key].total += val.total;
          map[key].correct += val.correct;
          map[key].totalMs += val.totalReactionMs;
        }
      }
    }

    return CATEGORIES.map((cat) => {
      const s = map[cat.id];
      const accuracy = s.total > 0 ? Math.round((s.correct / s.total) * 100) : null;
      const avgSec = s.total > 0 ? (s.totalMs / s.total / 1000).toFixed(2) : null;
      return {
        ...cat,
        total: s.total,
        correct: s.correct,
        accuracy,
        avgSec,
      };
    });
  }, [records]);

  const weakestCategory = useMemo(() => {
    const played = categoryStats.filter((c) => c.total >= 2 && c.accuracy !== null);
    if (played.length === 0) return null;
    return played.reduce((weakest, curr) =>
      (curr.accuracy ?? 100) < (weakest.accuracy ?? 100) ? curr : weakest
    );
  }, [categoryStats]);

  if (!summary) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-12 text-center max-w-2xl mx-auto">
        <h1 className="font-display text-2xl font-bold text-slate-900">
          아직 저장된 퀴즈 기록이 없습니다
        </h1>
        <p className="text-sm text-slate-600 mt-2">
          스피드 퀴즈를 한 판 완료하면 점수, 정답률, 평균 반응 속도, 영역별 약점 분석이 이곳에 자동으로 기록됩니다.
        </p>
        <button
          type="button"
          onClick={onGoToQuiz}
          className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors cursor-pointer"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>첫 스피드 퀴즈 시작하기</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Summary Strip */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              내 스피드 퀴즈 기록
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              브라우저에 자동 저장되는 개인 훈련 히스토리입니다.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {weakestCategory && (
              <button
                type="button"
                onClick={() => onPracticeCategory(weakestCategory.id)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>약점 집중 ({weakestCategory.shortName})</span>
              </button>
            )}

            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-600 hover:text-rose-600 border border-slate-200 hover:border-rose-200 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>기록 초기화</span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5 bg-rose-50 border border-rose-200 rounded-xl px-3 py-1.5">
                <span className="text-xs font-medium text-rose-800 whitespace-nowrap">
                  전체 삭제할까요?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onClearRecords();
                    setConfirmClear(false);
                  }}
                  className="px-2.5 py-1 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer"
                >
                  삭제
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  취소
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-6 pt-5 border-t border-slate-100">
          <div>
            <div className="text-xs text-slate-500">총 플레이</div>
            <div className="font-mono-num text-2xl font-bold text-slate-900 mt-1">
              {summary.totalGames}회
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">최고 점수</div>
            <div className="font-mono-num text-2xl font-bold text-blue-600 mt-1">
              {summary.bestScore.toLocaleString('ko-KR')}점
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">누적 정답률</div>
            <div className="font-mono-num text-2xl font-bold text-slate-900 mt-1">
              {summary.accuracy}%
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">평균 반응 속도</div>
            <div className="font-mono-num text-2xl font-bold text-slate-900 mt-1">
              {(summary.avgReactionMs / 1000).toFixed(2)}초
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">최고 연속 정답</div>
            <div className="font-mono-num text-2xl font-bold text-slate-900 mt-1">
              {summary.bestStreak}연속
            </div>
          </div>
        </div>
      </section>

      {/* Per-Category Mastery */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6">
        <h2 className="font-display text-lg font-bold text-slate-900 mb-4">
          영역별 정답률 및 반응 속도
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {categoryStats.map((cat) => (
            <div
              key={cat.id}
              className="p-4 border border-slate-200 rounded-xl flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold text-slate-900">{cat.name}</span>
                  <span className="font-mono-num text-xs text-slate-500">{cat.total}문제</span>
                </div>
                {cat.total > 0 ? (
                  <div className="mt-3 flex items-baseline justify-between">
                    <span className="font-mono-num text-xl font-bold text-blue-600">
                      {cat.accuracy}%
                    </span>
                    <span className="font-mono-num text-xs text-slate-500">
                      평균 {cat.avgSec}초
                    </span>
                  </div>
                ) : (
                  <div className="mt-3 text-xs text-slate-400">아직 기록 없음</div>
                )}
              </div>
              <button
                type="button"
                onClick={() => onPracticeCategory(cat.id)}
                className="mt-4 w-full py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                연습하기
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* History Log Table */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6">
        <h2 className="font-display text-lg font-bold text-slate-900 mb-4">
          최근 기록 로그 ({records.length})
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="py-3 pr-4">일시</th>
                <th className="py-3 px-3">모드 · 난이도</th>
                <th className="py-3 px-3">영역</th>
                <th className="py-3 px-3 text-right">점수</th>
                <th className="py-3 px-3 text-right">정답률</th>
                <th className="py-3 pl-3 text-right">평균 반응</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {records.map((rec) => {
                const dateStr = new Date(rec.createdAt).toLocaleString('ko-KR', {
                  month: 'numeric',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                });
                const catLabel =
                  rec.selectedCategories === 'all'
                    ? '전체 혼합'
                    : rec.selectedCategories
                        .map((id) => CATEGORIES.find((c) => c.id === id)?.shortName ?? id)
                        .join(', ');
                const acc =
                  rec.totalQuestions > 0
                    ? Math.round((rec.correctCount / rec.totalQuestions) * 100)
                    : 0;

                return (
                  <tr key={rec.id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-4 font-mono-num text-xs text-slate-500 whitespace-nowrap">
                      {dateStr}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-700 whitespace-nowrap">
                      {MODE_LABELS[rec.mode] ?? rec.mode} · {DIFF_LABELS[rec.difficulty]}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-600 max-w-[220px] truncate">
                      {catLabel}
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num font-bold text-slate-900 whitespace-nowrap">
                      {rec.score.toLocaleString('ko-KR')}점
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num text-xs text-slate-700 whitespace-nowrap">
                      {acc}% ({rec.correctCount}/{rec.totalQuestions})
                    </td>
                    <td className="py-3 pl-3 text-right font-mono-num text-xs text-blue-600 whitespace-nowrap">
                      {(rec.avgReactionMs / 1000).toFixed(2)}초
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
