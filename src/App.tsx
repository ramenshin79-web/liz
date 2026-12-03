import { useCallback, useState } from 'react';
import { Printer } from 'lucide-react';
import { CheatSheet } from './components/CheatSheet';
import { FlipCardQuiz } from './components/FlipCardQuiz';
import { Header } from './components/Header';
import { PrintableExamModal } from './components/PrintableExamModal';
import { QuickConverter } from './components/QuickConverter';
import { RecordsView } from './components/RecordsView';
import { SpeedQuiz } from './components/SpeedQuiz';
import { VisualStudy } from './components/VisualStudy';
import { AppTab, CATEGORIES, CategoryId, QuizRecord, UserSettings } from './types/quiz';
import {
  clearAllRecords,
  loadRecords,
  loadSettings,
  saveRecord,
  saveSettings,
} from './utils/storage';
import { trackEvent } from './utils/analytics';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('quiz');
  const [quizWorkspaceMode, setQuizWorkspaceMode] = useState<'speed' | 'flip'>('speed');
  const [examModalOpen, setExamModalOpen] = useState(false);
  const [records, setRecords] = useState<QuizRecord[]>(() => loadRecords());
  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());
  const [quickLaunchConfig, setQuickLaunchConfig] = useState<{
    categories: CategoryId[];
    nonce: number;
  } | null>(null);

  const handleUpdateSettings = useCallback((next: UserSettings) => {
    setSettings(next);
    saveSettings(next);
  }, []);

  const handleSaveRecord = useCallback((record: QuizRecord) => {
    const updated = saveRecord(record);
    setRecords(updated);
    trackEvent('quiz_complete', {
      mode: record.mode,
      difficulty: record.difficulty,
      total_questions: record.totalQuestions,
      correct_count: record.correctCount,
    });
  }, []);

  const handleClearRecords = useCallback(() => {
    clearAllRecords();
    setRecords([]);
  }, []);

  const launchCategoryQuiz = useCallback((cat: CategoryId) => {
    setActiveTab('quiz');
    setQuizWorkspaceMode('speed');
    setQuickLaunchConfig({ categories: [cat], nonce: Date.now() });
  }, []);

  const handleQuickStartAll = useCallback(() => {
    setActiveTab('quiz');
    setQuizWorkspaceMode('speed');
    setQuickLaunchConfig({
      categories: CATEGORIES.map((c) => c.id),
      nonce: Date.now(),
    });
  }, []);

  return (
    <>
      <div id="app-root-shell" className="min-h-screen flex flex-col bg-[#F6F8FA] text-[#0F172A]">
      <Header
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          trackEvent('tab_view', { tab_name: tab });
        }}
        onQuickStartQuiz={handleQuickStartAll}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
        {activeTab === 'quiz' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl">
                <button
                  type="button"
                  onClick={() => setQuizWorkspaceMode('speed')}
                  className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    quizWorkspaceMode === 'speed'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  5지선다 스피드 퀴즈
                </button>
                <button
                  type="button"
                  onClick={() => setQuizWorkspaceMode('flip')}
                  className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    quizWorkspaceMode === 'flip'
                      ? 'bg-white text-blue-600 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  카드 뒤집기 퀴즈 (20~60장)
                </button>
              </div>

              <button
                type="button"
                onClick={() => setExamModalOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-800 bg-white border border-slate-300 hover:border-blue-500 hover:text-blue-600 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>A4 주관식 시험지 출력</span>
              </button>
            </div>

            {quizWorkspaceMode === 'speed' ? (
              <SpeedQuiz
                settings={settings}
                onUpdateSettings={handleUpdateSettings}
                records={records}
                onSaveRecord={handleSaveRecord}
                quickLaunchConfig={quickLaunchConfig}
              />
            ) : (
              <FlipCardQuiz
                settings={settings}
                onUpdateSettings={handleUpdateSettings}
                records={records}
                onSaveRecord={handleSaveRecord}
              />
            )}
          </div>
        )}

        {activeTab === 'visual' && (
          <VisualStudy
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            onPracticeCategory={launchCategoryQuiz}
          />
        )}

        {activeTab === 'converter' && (
          <QuickConverter
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
          />
        )}

        {activeTab === 'guide' && (
          <CheatSheet onPracticeCategory={launchCategoryQuiz} />
        )}

        {activeTab === 'records' && (
          <RecordsView
            records={records}
            onClearRecords={handleClearRecords}
            onPracticeCategory={launchCategoryQuiz}
            onGoToQuiz={() => setActiveTab('quiz')}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>한영수감각 · 영어 큰 수 및 영미권 단위 변환 훈련</span>
          <span>모든 기록은 사용 중인 브라우저에 안전하게 저장됩니다.</span>
        </div>
      </footer>
      </div>

      <PrintableExamModal
        isOpen={examModalOpen}
        onClose={() => setExamModalOpen(false)}
        initialCategories={CATEGORIES.map((c) => c.id)}
        initialDifficulty="intermediate"
        settings={settings}
      />
    </>
  );
}
