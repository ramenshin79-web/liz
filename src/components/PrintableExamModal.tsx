import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, FileDown, Printer, RefreshCw, X } from 'lucide-react';
import {
  CATEGORIES,
  CategoryId,
  CurrencyScope,
  Difficulty,
  QuizQuestion,
  UserSettings,
} from '../types/quiz';
import { generateQuizBatch } from '../utils/quizGenerator';
import { extractSubjectiveUnit, generateAndDownloadExamPdf } from '../utils/examPdf';
import { trackEvent } from '../utils/analytics';

interface PrintableExamModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialCategories: CategoryId[];
  initialDifficulty: Difficulty;
  settings: UserSettings;
}

const ALL_CATEGORY_IDS: CategoryId[] = CATEGORIES.map((c) => c.id);

export function PrintableExamModal({
  isOpen,
  onClose,
  initialCategories,
  initialDifficulty,
  settings,
}: PrintableExamModalProps) {
  const [title, setTitle] = useState('영어 큰 수 · 단위 변환 평가');
  const [printSides, setPrintSides] = useState<'single' | 'double'>('single');
  const [perPageCount, setPerPageCount] = useState<20 | 30 | 40 | 50 | 60 | 70>(60);
  const [difficulty, setDifficulty] = useState<Difficulty>(initialDifficulty);
  const [currencyScope, setCurrencyScope] = useState<CurrencyScope>('all');
  const [selectedCategories, setSelectedCategories] = useState<CategoryId[]>(
    initialCategories.length > 0 ? initialCategories : ALL_CATEGORY_IDS
  );
  const [includeAnswerSheet, setIncludeAnswerSheet] = useState(true);
  const [seedNonce, setSeedNonce] = useState(0);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [downloadMessage, setDownloadMessage] = useState<string | null>(null);
  const [pdfLink, setPdfLink] = useState<{ url: string; name: string } | null>(null);

  const totalQuestionCount = printSides === 'double' ? perPageCount * 2 : perPageCount;

  // Revoke any created PDF blob URL on unmount or replacement
  useEffect(() => {
    return () => {
      if (pdfLink?.url) URL.revokeObjectURL(pdfLink.url);
    };
  }, [pdfLink]);

  useEffect(() => {
    setDownloadMessage(null);
    setPdfLink(null);
  }, [
    title,
    printSides,
    perPageCount,
    difficulty,
    currencyScope,
    selectedCategories,
    includeAnswerSheet,
    seedNonce,
  ]);

  // Sync body class for @media print isolation
  useEffect(() => {
    if (!isOpen) return;
    document.body.classList.add('printing-exam');
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.body.classList.remove('printing-exam');
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen, onClose]);

  const questions = useMemo(() => {
    if (!isOpen) return [];
    const cats = selectedCategories.length > 0 ? selectedCategories : ALL_CATEGORY_IDS;
    return generateQuizBatch(cats, difficulty, totalQuestionCount, settings.usdToKrw, {
      currencyScope,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, selectedCategories, difficulty, currencyScope, totalQuestionCount, settings.usdToKrw, seedNonce]);

  const pageChunks = useMemo(() => {
    const chunks: { questions: QuizQuestion[]; startIndex: number }[] = [];
    for (let i = 0; i < questions.length; i += perPageCount) {
      chunks.push({
        questions: questions.slice(i, i + perPageCount),
        startIndex: i,
      });
    }
    return chunks;
  }, [questions, perPageCount]);

  const toggleCategory = (id: CategoryId) => {
    setSelectedCategories((prev) => {
      if (prev.includes(id)) {
        if (prev.length === 1) return prev;
        return prev.filter((c) => c !== id);
      }
      return [...prev, id];
    });
  };

  const diffLabel =
    difficulty === 'beginner' ? '입문' : difficulty === 'intermediate' ? '실전' : '마스터';
  const catSummaryLabel =
    selectedCategories.length === ALL_CATEGORY_IDS.length
      ? '전체 8개 영역'
      : selectedCategories
          .map((id) => CATEGORIES.find((c) => c.id === id)?.shortName ?? id)
          .join(' · ');

  const handleDownloadPdf = useCallback(async () => {
    if (isDownloadingPdf || questions.length === 0) return;
    setIsDownloadingPdf(true);
    setDownloadMessage(null);
    try {
      const { filename, blobUrl } = await generateAndDownloadExamPdf({
        title,
        questions,
        perPageCount,
        printSides,
        includeAnswerSheet,
        diffLabel,
        catSummaryLabel,
        usdToKrw: settings.usdToKrw,
      });
      setPdfLink((prev) => {
        if (prev?.url) URL.revokeObjectURL(prev.url);
        return { url: blobUrl, name: filename };
      });
      trackEvent('exam_pdf_download', {
        print_sides: printSides,
        total_questions: questions.length,
        difficulty,
      });
      setDownloadMessage(`"${filename}" 생성 완료`);
    } catch {
      setDownloadMessage('PDF 생성 중 오류가 발생했습니다. HTML 저장을 이용해 주세요.');
    } finally {
      setIsDownloadingPdf(false);
    }
  }, [
    isDownloadingPdf,
    questions,
    title,
    perPageCount,
    printSides,
    includeAnswerSheet,
    diffLabel,
    catSummaryLabel,
    settings.usdToKrw,
  ]);

  const handlePrintPdf = useCallback(() => {
    window.print();
  }, []);

  const handleDownloadStandaloneHtml = useCallback(() => {
    const areaEl = document.getElementById('printable-exam-sheets');
    if (!areaEl) return;

    const htmlDoc = `<!doctype html>
<html lang="ko">
<head>
<meta charset="UTF-8" />
<title>${title}</title>
<style>
  @page { size: A4 portrait; margin: 10mm 12mm; }
  * { box-sizing: border-box; }
  body { font-family: "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif; color: #0f172a; margin: 0; padding: 0; background: #fff; }
  .a4-sheet { width: 210mm; height: 297mm; margin: 0 auto; padding: 10mm 12mm; display: flex; flex-direction: column; overflow: hidden; }
  @media print { .a4-sheet { width: 100%; height: 276mm; padding: 0; margin: 0; } }
  .a4-page-break { page-break-before: always; break-before: page; }
  .exam-header { border-bottom: 1.5px solid #0f172a; padding-bottom: 6px; margin-bottom: 6px; display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; flex-shrink: 0; }
  .exam-title { font-size: 16px; font-weight: 700; margin: 0; }
  .exam-meta { font-size: 10px; color: #475569; margin-top: 2px; }
  .student-box { font-size: 11px; display: flex; gap: 12px; white-space: nowrap; }
  .grid-2 { flex: 1; min-height: 0; display: grid; grid-template-columns: 1fr 1fr; grid-auto-rows: 1fr; column-gap: 22px; }
  .q-row { border-bottom: 1px solid #e2e8f0; padding: 2px 0; display: flex; align-items: center; justify-content: space-between; gap: 6px; break-inside: avoid; }
  .q-left { display: flex; align-items: baseline; gap: 5px; min-width: 0; }
  .q-num { font-size: 10px; color: #64748b; width: 22px; flex-shrink: 0; }
  .q-prompt { font-size: 12.5px; font-weight: 700; color: #0f172a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .q-right { display: flex; align-items: flex-end; gap: 5px; flex-shrink: 0; }
  .q-arrow { font-size: 10px; color: #94a3b8; }
  .q-line { width: 72px; border-bottom: 1px solid #334155; height: 12px; }
  .q-unit { font-size: 11px; font-weight: 700; color: #0f172a; min-width: 32px; text-align: right; }
  .q-unit-muted { font-size: 9px; font-weight: 500; color: #64748b; min-width: 32px; text-align: right; }
  .ans-row { border-bottom: 1px solid #e2e8f0; padding: 2px 0; display: flex; align-items: center; justify-content: space-between; gap: 8px; break-inside: avoid; font-size: 11px; }
  .ans-val { font-weight: 700; color: #1d4ed8; white-space: nowrap; }
  .footer-note { margin-top: 6px; padding-top: 4px; border-top: 1px solid #f1f5f9; font-size: 9px; color: #64748b; display: flex; justify-content: space-between; flex-shrink: 0; }
</style>
</head>
<body>
${areaEl.dataset.exportHtml ?? ''}
<script>window.onload = function(){ setTimeout(function(){ window.print(); }, 250); };</script>
</body>
</html>`;

    const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const sidesLabel = printSides === 'double' ? '양면' : '단면';
    a.download = `한영수감각_${sidesLabel}시험지_${totalQuestionCount}문제.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [printSides, title, totalQuestionCount]);

  if (!isOpen) return null;

  const padDigits = totalQuestionCount >= 100 ? 3 : 2;

  const exportHtml = [
    ...pageChunks.map((chunk, pageIdx) => {
      const rangeStart = chunk.startIndex + 1;
      const rangeEnd = chunk.startIndex + chunk.questions.length;
      const pageTag = pageChunks.length > 1 ? ` (${pageIdx + 1}/${pageChunks.length}면)` : '';
      return `
    <div class="a4-sheet ${pageIdx > 0 ? 'a4-page-break' : ''}">
      <div class="exam-header">
        <div>
          <h1 class="exam-title">${title}${pageTag}</h1>
          <div class="exam-meta">${rangeStart}~${rangeEnd}번 · ${diffLabel} · ${catSummaryLabel} (1 USD = ${settings.usdToKrw.toLocaleString('ko-KR')}원)</div>
        </div>
        <div class="student-box">
          ${
            pageIdx === 0
              ? `<span>이름: __________</span><span>날짜: ___.__.__</span><span>점수: ___/${totalQuestionCount}</span>`
              : `<span>뒷면 계속 (${rangeStart}~${rangeEnd}번 / 총 ${totalQuestionCount}문항)</span>`
          }
        </div>
      </div>
      <div class="grid-2">
        ${chunk.questions
          .map((q, idx) => {
            const sub = extractSubjectiveUnit(q);
            const qNum = String(chunk.startIndex + idx + 1).padStart(padDigits, '0');
            return `
            <div class="q-row">
              <div class="q-left">
                <span class="q-num">${qNum}.</span>
                <span class="q-prompt">${q.prompt}</span>
              </div>
              <div class="q-right">
                <span class="q-arrow">→</span>
                <span class="q-line"></span>
                <span class="${sub.unit ? 'q-unit' : 'q-unit-muted'}">${sub.unit || '만·억·조'}</span>
              </div>
            </div>`;
          })
          .join('')}
      </div>
      <div class="footer-note"><span>한영수감각 · A4 주관식 시험지${pageChunks.length > 1 ? ` · ${pageIdx + 1}/${pageChunks.length}면` : ''}</span><span>변환된 값을 해당 단위에 맞추어 적으세요.</span></div>
    </div>`;
    }),
    ...(includeAnswerSheet
      ? pageChunks.map((chunk, pageIdx) => {
          const rangeStart = chunk.startIndex + 1;
          const rangeEnd = chunk.startIndex + chunk.questions.length;
          const pageTag = pageChunks.length > 1 ? ` (${pageIdx + 1}/${pageChunks.length})` : '';
          return `
    <div class="a4-sheet a4-page-break">
      <div class="exam-header">
        <div>
          <h1 class="exam-title">${title} — 정답지${pageTag}</h1>
          <div class="exam-meta">${rangeStart}~${rangeEnd}번 (총 ${totalQuestionCount}문항) · ${diffLabel} · 1 USD = ${settings.usdToKrw.toLocaleString('ko-KR')}원</div>
        </div>
      </div>
      <div class="grid-2">
        ${chunk.questions
          .map((q, idx) => {
            const ans = q.options[q.correctIndex] ?? '';
            const qNum = String(chunk.startIndex + idx + 1).padStart(padDigits, '0');
            return `
            <div class="ans-row">
              <span><strong>${qNum}.</strong> ${q.prompt}</span>
              <span class="ans-val">${ans}</span>
            </div>`;
          })
          .join('')}
      </div>
      <div class="footer-note"><span>한영수감각 · 정답지${pageChunks.length > 1 ? ` · ${pageIdx + 1}/${pageChunks.length}` : ''}</span><span>1 USD = ${settings.usdToKrw.toLocaleString('ko-KR')}원 기준</span></div>
    </div>`;
        })
      : []),
  ].join('');

  return (
    <div
      id="printable-exam-overlay"
      className="fixed inset-0 z-50 bg-slate-800/90 flex flex-col overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="A4 주관식 시험지 출력 창"
    >
      {/* Dedicated Top Control Bar (hidden when printing) */}
      <div className="no-print bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5 shrink-0">
        <div className="max-w-6xl mx-auto space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-slate-900">
                A4 주관식 시험지 출력 · PDF 저장
              </h2>
              <p className="text-xs text-slate-500">
                {printSides === 'double'
                  ? `양면 꽉 채움 모드: 앞면 ${perPageCount}문제 + 뒷면 ${perPageCount}문제 (총 ${totalQuestionCount}문항)`
                  : `단면 꽉 채움 모드: A4 1면 ${totalQuestionCount}문항`}
                {downloadMessage && (
                  <span className="ml-2 inline-flex items-center gap-1.5 font-semibold text-blue-600">
                    <span>{downloadMessage}</span>
                    {pdfLink && (
                      <a
                        href={pdfLink.url}
                        download={pdfLink.name}
                        className="underline hover:text-blue-800"
                      >
                        직접 저장하기
                      </a>
                    )}
                  </span>
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setDownloadMessage(null);
                  setSeedNonce((n) => n + 1);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-lg cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>문제 새로 뽑기</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadStandaloneHtml}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>HTML 저장</span>
              </button>
              <button
                type="button"
                onClick={handlePrintPdf}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-lg cursor-pointer whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>직접 인쇄</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={isDownloadingPdf}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg cursor-pointer whitespace-nowrap"
              >
                <FileDown className="w-4 h-4" />
                <span>{isDownloadingPdf ? 'PDF 생성 중...' : 'PDF 파일 다운로드'}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="출력 창 닫기"
                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg cursor-pointer whitespace-nowrap"
              >
                <X className="w-4 h-4" />
                <span>닫기</span>
              </button>
            </div>
          </div>

          {/* Exam Settings Row */}
          <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 font-semibold">제목</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="px-2.5 py-1 border border-slate-300 rounded-md text-xs text-slate-900 w-44 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            {/* Single vs Double-sided print selector */}
            <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setPrintSides('single')}
                className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer whitespace-nowrap ${
                  printSides === 'single'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                단면 (1면)
              </button>
              <button
                type="button"
                onClick={() => setPrintSides('double')}
                className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer whitespace-nowrap ${
                  printSides === 'double'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                양면 꽉 채움 (2면)
              </button>
            </div>

            {/* Questions per side */}
            <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg">
              <span className="px-1.5 text-[11px] font-medium text-slate-500">면당</span>
              {([20, 30, 40, 50, 60, 70] as const).map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => setPerPageCount(cnt)}
                  className={`px-2 py-1 rounded-md font-mono-num font-semibold cursor-pointer ${
                    perPageCount === cnt
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cnt}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'beginner', label: '입문' },
                  { id: 'intermediate', label: '실전' },
                  { id: 'master', label: '마스터' },
                ] as const
              ).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDifficulty(d.id)}
                  className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                    difficulty === d.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => setSelectedCategories(ALL_CATEGORY_IDS)}
                className={`px-2 py-1 rounded border font-medium cursor-pointer ${
                  selectedCategories.length === ALL_CATEGORY_IDS.length
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                전체
              </button>
              {CATEGORIES.map((c) => {
                const active = selectedCategories.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => toggleCategory(c.id)}
                    className={`px-2 py-1 rounded border font-medium cursor-pointer ${
                      active
                        ? 'bg-blue-50 text-blue-700 border-blue-400'
                        : 'bg-white text-slate-500 border-slate-200'
                    }`}
                  >
                    {c.shortName}
                  </button>
                );
              })}
            </div>

            {selectedCategories.includes('currency') && (
              <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg">
                <span className="px-1.5 text-[11px] font-medium text-slate-500">화폐</span>
                {(
                  [
                    { id: 'all', label: '혼합' },
                    { id: 'small', label: '소액' },
                    { id: 'large', label: '뉴스·사업' },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setCurrencyScope(s.id)}
                    className={`px-2 py-1 rounded-md font-semibold cursor-pointer whitespace-nowrap ${
                      currencyScope === s.id
                        ? 'bg-white text-blue-600 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            )}

            <label className="inline-flex items-center gap-1.5 text-slate-700 font-medium cursor-pointer ml-auto">
              <input
                type="checkbox"
                checked={includeAnswerSheet}
                onChange={(e) => setIncludeAnswerSheet(e.target.checked)}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-600"
              />
              <span>정답지 포함</span>
            </label>
          </div>
        </div>
      </div>

      {/* Scrollable A4 Desk Preview */}
      <div className="flex-1 overflow-auto p-4 sm:p-8 print:p-0 print:block">
        <div
          id="printable-exam-sheets"
          data-export-html={exportHtml}
          className="min-w-fit mx-auto flex flex-col items-center space-y-8 print:space-y-0 print:block"
        >
          {/* EXAM PAGES (1 page for single-sided, 2 full pages for double-sided) */}
          {pageChunks.map((chunk, pageIdx) => {
            const rangeStart = chunk.startIndex + 1;
            const rangeEnd = chunk.startIndex + chunk.questions.length;
            const pageTag = pageChunks.length > 1 ? ` (${pageIdx + 1}/${pageChunks.length}면)` : '';

            return (
              <article
                key={`exam-page-${pageIdx}`}
                className={`a4-sheet shadow-xl rounded-sm border border-slate-200 ${
                  pageIdx > 0 ? 'a4-page-break' : ''
                }`}
              >
                <header className="border-b-2 border-slate-900 pb-1.5 mb-2 flex items-end justify-between gap-2 shrink-0">
                  <div>
                    <h1 className="font-display text-base font-bold text-slate-900 leading-tight">
                      {title || '영어 큰 수 · 단위 변환 평가'}
                      {pageTag}
                    </h1>
                    <p className="text-[10px] text-slate-600 mt-0.5">
                      {rangeStart}~{rangeEnd}번 · {diffLabel} · {catSummaryLabel} (1 USD ={' '}
                      {settings.usdToKrw.toLocaleString('ko-KR')}원)
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-slate-800 whitespace-nowrap font-mono-num">
                    {pageIdx === 0 ? (
                      <>
                        <span>이름: __________</span>
                        <span>날짜: ___.__.__</span>
                        <span>점수: ___/{totalQuestionCount}</span>
                      </>
                    ) : (
                      <span className="text-slate-600">
                        뒷면 계속 ({rangeStart}~{rangeEnd}번 / 총 {totalQuestionCount}문항)
                      </span>
                    )}
                  </div>
                </header>

                <div className="flex-1 min-h-0 grid grid-cols-2 auto-rows-fr gap-x-6">
                  {chunk.questions.map((q, idx) => {
                    const sub = extractSubjectiveUnit(q);
                    const qNum = String(chunk.startIndex + idx + 1).padStart(padDigits, '0');
                    return (
                      <div
                        key={q.id}
                        className="border-b border-slate-200 py-0.5 break-inside-avoid flex items-center justify-between gap-1.5 min-w-0"
                      >
                        <div className="flex items-baseline gap-1 min-w-0">
                          <span className="font-mono-num text-[10px] text-slate-400 w-6 shrink-0">
                            {qNum}.
                          </span>
                          <span className="font-display text-[12.5px] font-bold text-slate-900 truncate">
                            {q.prompt}
                          </span>
                        </div>

                        <div className="flex items-end gap-1 shrink-0">
                          <span className="text-[10px] text-slate-400">→</span>
                          <span className="w-[72px] border-b border-slate-500 h-3" />
                          {sub.unit ? (
                            <span className="font-mono-num text-[11px] font-bold text-slate-900 min-w-[32px] text-right">
                              {sub.unit}
                            </span>
                          ) : (
                            <span className="text-[9.5px] text-slate-500 min-w-[32px] text-right">
                              만·억·조
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <footer className="mt-2 pt-1.5 border-t border-slate-100 flex items-center justify-between text-[9.5px] text-slate-400 shrink-0">
                  <span>
                    한영수감각 · A4 주관식 시험지
                    {pageChunks.length > 1 ? ` · ${pageIdx + 1}/${pageChunks.length}면` : ''}
                  </span>
                  <span>변환된 값을 해당 단위에 맞추어 적으세요.</span>
                </footer>
              </article>
            );
          })}

          {/* ANSWER SHEET PAGES */}
          {includeAnswerSheet &&
            pageChunks.map((chunk, pageIdx) => {
              const rangeStart = chunk.startIndex + 1;
              const rangeEnd = chunk.startIndex + chunk.questions.length;
              const pageTag =
                pageChunks.length > 1 ? ` (${pageIdx + 1}/${pageChunks.length})` : '';

              return (
                <article
                  key={`ans-page-${pageIdx}`}
                  className="a4-sheet a4-page-break shadow-xl rounded-sm border border-slate-200"
                >
                  <header className="border-b-2 border-slate-900 pb-1.5 mb-2 flex items-end justify-between gap-4 shrink-0">
                    <div>
                      <h2 className="font-display text-base font-bold text-slate-900 leading-tight">
                        {title || '영어 큰 수 · 단위 변환 평가'} — 정답지{pageTag}
                      </h2>
                      <p className="text-[10px] text-slate-600 mt-0.5">
                        {rangeStart}~{rangeEnd}번 (총 {totalQuestionCount}문항) · {diffLabel} · 1 USD ={' '}
                        {settings.usdToKrw.toLocaleString('ko-KR')}원
                      </p>
                    </div>
                    <span className="text-[10px] font-mono-num text-slate-500">ANSWER KEY</span>
                  </header>

                  <div className="flex-1 min-h-0 grid grid-cols-2 auto-rows-fr gap-x-6">
                    {chunk.questions.map((q, idx) => {
                      const answer = q.options[q.correctIndex] ?? '';
                      const qNum = String(chunk.startIndex + idx + 1).padStart(padDigits, '0');
                      return (
                        <div
                          key={`ans-${q.id}`}
                          className="border-b border-slate-200 py-0.5 break-inside-avoid flex items-center justify-between gap-2 min-w-0"
                        >
                          <span className="font-mono-num text-[11px] text-slate-800 truncate">
                            <strong className="text-slate-500 font-medium mr-1">{qNum}.</strong>
                            {q.prompt}
                          </span>
                          <span className="font-mono-num text-[11.5px] font-bold text-blue-700 shrink-0">
                            {answer}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <footer className="mt-2 pt-1.5 border-t border-slate-100 flex items-center justify-between text-[9.5px] text-slate-400 shrink-0">
                    <span>
                      한영수감각 · 정답지
                      {pageChunks.length > 1 ? ` · ${pageIdx + 1}/${pageChunks.length}` : ''}
                    </span>
                    <span>1 USD = {settings.usdToKrw.toLocaleString('ko-KR')}원 기준</span>
                  </footer>
                </article>
              );
            })}
        </div>
      </div>
    </div>
  );
}
