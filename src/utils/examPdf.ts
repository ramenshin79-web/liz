import { jsPDF } from 'jspdf';
import { QuizQuestion } from '../types/quiz';

export interface SubjectiveUnitInfo {
  prefix: string;
  unit: string;
  note?: string;
}

export function extractSubjectiveUnit(question: QuizQuestion): SubjectiveUnitInfo {
  const answer = question.options[question.correctIndex] ?? '';
  switch (question.category) {
    case 'large_number':
      return { prefix: '', unit: '', note: '만·억·조' };
    case 'currency':
      return { prefix: '약', unit: '원' };
    case 'weight':
      return {
        prefix: '약',
        unit: answer.endsWith('kg') ? 'kg' : 'g',
      };
    case 'distance':
      return {
        prefix: '약',
        unit: answer.endsWith('km/h') ? 'km/h' : answer.endsWith('km') ? 'km' : 'm',
      };
    case 'height':
      return { prefix: '약', unit: 'cm' };
    case 'temperature':
      return { prefix: '약', unit: '°C' };
    case 'volume':
      return {
        prefix: '약',
        unit: answer.endsWith('mL') ? 'mL' : 'L',
      };
    case 'area':
      return { prefix: '약', unit: '평' };
  }
}

export interface ExamPdfOptions {
  title: string;
  questions: QuizQuestion[];
  perPageCount: number;
  printSides: 'single' | 'double';
  includeAnswerSheet: boolean;
  diffLabel: string;
  catSummaryLabel: string;
  usdToKrw: number;
}

const SCALE = 8; // 8 px per mm -> 1680 x 2376 (~203 DPI crisp A4)
const mm = (v: number) => v * SCALE;

const PAGE_W = mm(210);
const PAGE_H = mm(297);
const MARGIN_X = mm(12);
const MARGIN_Y = mm(10);
const CONTENT_W = PAGE_W - MARGIN_X * 2;

const FONT_SANS = '"Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
const FONT_DISPLAY = '"Outfit", "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
const FONT_MONO = '"JetBrains Mono", "Noto Sans KR", monospace';

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let trimmed = text;
  while (trimmed.length > 1 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed}…`;
}

function createSheetCanvas(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = PAGE_W;
  canvas.height = PAGE_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D 캔버스 컨텍스트를 초기화할 수 없습니다.');
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, PAGE_W, PAGE_H);
  ctx.textBaseline = 'alphabetic';
  return { canvas, ctx };
}

function drawQuestionPage(
  pageQuestions: QuizQuestion[],
  startIndex: number,
  pageIdx: number,
  totalExamPages: number,
  opts: ExamPdfOptions
): HTMLCanvasElement {
  const { canvas, ctx } = createSheetCanvas();
  const totalQ = opts.questions.length;
  const padDigits = totalQ >= 100 ? 3 : 2;

  // Header
  const headerTop = MARGIN_Y;
  const headerBottom = headerTop + mm(12.5);

  ctx.fillStyle = '#0F172A';
  ctx.font = `700 ${mm(4.3)}px ${FONT_DISPLAY}`;
  const pageTag = totalExamPages > 1 ? ` (${pageIdx + 1}/${totalExamPages}면)` : '';
  ctx.fillText(`${opts.title || '영어 큰 수 · 단위 변환 평가'}${pageTag}`, MARGIN_X, headerTop + mm(4.5));

  ctx.fillStyle = '#475569';
  ctx.font = `400 ${mm(2.6)}px ${FONT_SANS}`;
  const rangeStart = startIndex + 1;
  const rangeEnd = startIndex + pageQuestions.length;
  const metaText = `${rangeStart}~${rangeEnd}번 · ${opts.diffLabel} · ${opts.catSummaryLabel} (1 USD = ${opts.usdToKrw.toLocaleString('ko-KR')}원)`;
  ctx.fillText(truncateText(ctx, metaText, CONTENT_W - mm(68)), MARGIN_X, headerTop + mm(9.5));

  // Right student info on page 1, continuation info on page 2
  ctx.fillStyle = '#1E293B';
  ctx.font = `500 ${mm(2.8)}px ${FONT_MONO}`;
  ctx.textAlign = 'right';
  if (pageIdx === 0) {
    ctx.fillText(
      `이름: ________   날짜: ___.__.__   점수: ___/${totalQ}`,
      PAGE_W - MARGIN_X,
      headerTop + mm(9.5)
    );
  } else {
    ctx.fillText(
      `뒷면 계속 (${rangeStart}~${rangeEnd}번 / 총 ${totalQ}문항)`,
      PAGE_W - MARGIN_X,
      headerTop + mm(9.5)
    );
  }
  ctx.textAlign = 'left';

  // Header bottom rule
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = mm(0.45);
  ctx.beginPath();
  ctx.moveTo(MARGIN_X, headerBottom);
  ctx.lineTo(PAGE_W - MARGIN_X, headerBottom);
  ctx.stroke();

  // Footer
  const footerTop = PAGE_H - MARGIN_Y - mm(5);
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = mm(0.2);
  ctx.beginPath();
  ctx.moveTo(MARGIN_X, footerTop);
  ctx.lineTo(PAGE_W - MARGIN_X, footerTop);
  ctx.stroke();

  ctx.fillStyle = '#64748B';
  ctx.font = `400 ${mm(2.4)}px ${FONT_SANS}`;
  ctx.fillText(
    `한영수감각 · A4 주관식 시험지${totalExamPages > 1 ? ` · ${pageIdx + 1}/${totalExamPages}면` : ''}`,
    MARGIN_X,
    footerTop + mm(4)
  );
  ctx.textAlign = 'right';
  ctx.fillText('변환된 값을 해당 단위에 맞추어 적으세요.', PAGE_W - MARGIN_X, footerTop + mm(4));
  ctx.textAlign = 'left';

  // Grid Area
  const gridTop = headerBottom + mm(1.5);
  const gridBottom = footerTop - mm(1.5);
  const gridH = gridBottom - gridTop;

  const colGap = mm(7);
  const colW = (CONTENT_W - colGap) / 2;
  const rows = Math.ceil(pageQuestions.length / 2);
  const rowH = gridH / Math.max(rows, 1);

  const unitReservedW = mm(10.5);
  const lineW = mm(18.5);
  const arrowW = mm(4);
  const numW = totalQ >= 100 ? mm(7) : mm(5.6);

  pageQuestions.forEach((q, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x0 = MARGIN_X + col * (colW + colGap);
    const yTop = gridTop + row * rowH;
    const yBottom = yTop + rowH;
    const yBaseline = yTop + rowH * 0.62;

    // Row divider
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = mm(0.22);
    ctx.beginPath();
    ctx.moveTo(x0, yBottom);
    ctx.lineTo(x0 + colW, yBottom);
    ctx.stroke();

    // Right side: unit + blank + arrow
    const sub = extractSubjectiveUnit(q);
    ctx.textAlign = 'right';
    if (sub.unit) {
      ctx.fillStyle = '#0F172A';
      ctx.font = `700 ${mm(2.9)}px ${FONT_MONO}`;
      ctx.fillText(sub.unit, x0 + colW, yBaseline);
    } else {
      ctx.fillStyle = '#64748B';
      ctx.font = `500 ${mm(2.45)}px ${FONT_SANS}`;
      ctx.fillText('만·억·조', x0 + colW, yBaseline);
    }

    const lineRight = x0 + colW - unitReservedW;
    const lineLeft = lineRight - lineW;
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = mm(0.28);
    ctx.beginPath();
    ctx.moveTo(lineLeft, yBaseline + mm(0.7));
    ctx.lineTo(lineRight, yBaseline + mm(0.7));
    ctx.stroke();

    ctx.fillStyle = '#94A3B8';
    ctx.font = `400 ${mm(2.6)}px ${FONT_SANS}`;
    ctx.fillText('→', lineLeft - mm(1), yBaseline);
    ctx.textAlign = 'left';

    // Left side: number + prompt
    const qNumStr = `${String(startIndex + idx + 1).padStart(padDigits, '0')}.`;
    ctx.fillStyle = '#64748B';
    ctx.font = `500 ${mm(2.55)}px ${FONT_MONO}`;
    ctx.fillText(qNumStr, x0, yBaseline);

    const promptX = x0 + numW;
    const maxPromptW = lineLeft - arrowW - promptX - mm(1.5);
    ctx.fillStyle = '#0F172A';
    ctx.font = `700 ${mm(3.25)}px ${FONT_DISPLAY}`;
    ctx.fillText(truncateText(ctx, q.prompt, Math.max(maxPromptW, mm(10))), promptX, yBaseline);
  });

  return canvas;
}

function drawAnswerPage(
  pageQuestions: QuizQuestion[],
  startIndex: number,
  pageIdx: number,
  totalAnswerPages: number,
  opts: ExamPdfOptions
): HTMLCanvasElement {
  const { canvas, ctx } = createSheetCanvas();
  const totalQ = opts.questions.length;
  const padDigits = totalQ >= 100 ? 3 : 2;

  const headerTop = MARGIN_Y;
  const headerBottom = headerTop + mm(12.5);

  ctx.fillStyle = '#0F172A';
  ctx.font = `700 ${mm(4.3)}px ${FONT_DISPLAY}`;
  const pageTag = totalAnswerPages > 1 ? ` (${pageIdx + 1}/${totalAnswerPages})` : '';
  ctx.fillText(`${opts.title || '영어 큰 수 · 단위 변환 평가'} — 정답지${pageTag}`, MARGIN_X, headerTop + mm(4.5));

  ctx.fillStyle = '#475569';
  ctx.font = `400 ${mm(2.6)}px ${FONT_SANS}`;
  const rangeStart = startIndex + 1;
  const rangeEnd = startIndex + pageQuestions.length;
  ctx.fillText(
    `${rangeStart}~${rangeEnd}번 (총 ${totalQ}문항) · ${opts.diffLabel} · 1 USD = ${opts.usdToKrw.toLocaleString('ko-KR')}원`,
    MARGIN_X,
    headerTop + mm(9.5)
  );

  ctx.fillStyle = '#64748B';
  ctx.font = `600 ${mm(2.6)}px ${FONT_MONO}`;
  ctx.textAlign = 'right';
  ctx.fillText('ANSWER KEY', PAGE_W - MARGIN_X, headerTop + mm(9.5));
  ctx.textAlign = 'left';

  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = mm(0.45);
  ctx.beginPath();
  ctx.moveTo(MARGIN_X, headerBottom);
  ctx.lineTo(PAGE_W - MARGIN_X, headerBottom);
  ctx.stroke();

  const footerTop = PAGE_H - MARGIN_Y - mm(5);
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = mm(0.2);
  ctx.beginPath();
  ctx.moveTo(MARGIN_X, footerTop);
  ctx.lineTo(PAGE_W - MARGIN_X, footerTop);
  ctx.stroke();

  ctx.fillStyle = '#64748B';
  ctx.font = `400 ${mm(2.4)}px ${FONT_SANS}`;
  ctx.fillText(
    `한영수감각 · 정답지${totalAnswerPages > 1 ? ` · ${pageIdx + 1}/${totalAnswerPages}` : ''}`,
    MARGIN_X,
    footerTop + mm(4)
  );
  ctx.textAlign = 'right';
  ctx.fillText(`1 USD = ${opts.usdToKrw.toLocaleString('ko-KR')}원 기준`, PAGE_W - MARGIN_X, footerTop + mm(4));
  ctx.textAlign = 'left';

  const gridTop = headerBottom + mm(1.5);
  const gridBottom = footerTop - mm(1.5);
  const gridH = gridBottom - gridTop;

  const colGap = mm(7);
  const colW = (CONTENT_W - colGap) / 2;
  const rows = Math.ceil(pageQuestions.length / 2);
  const rowH = gridH / Math.max(rows, 1);
  const numW = totalQ >= 100 ? mm(7) : mm(5.6);

  pageQuestions.forEach((q, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x0 = MARGIN_X + col * (colW + colGap);
    const yTop = gridTop + row * rowH;
    const yBottom = yTop + rowH;
    const yBaseline = yTop + rowH * 0.62;

    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = mm(0.22);
    ctx.beginPath();
    ctx.moveTo(x0, yBottom);
    ctx.lineTo(x0 + colW, yBottom);
    ctx.stroke();

    const answer = q.options[q.correctIndex] ?? '';
    ctx.fillStyle = '#1D4ED8';
    ctx.font = `700 ${mm(3.0)}px ${FONT_MONO}`;
    const ansW = ctx.measureText(answer).width;
    ctx.textAlign = 'right';
    ctx.fillText(answer, x0 + colW, yBaseline);
    ctx.textAlign = 'left';

    const qNumStr = `${String(startIndex + idx + 1).padStart(padDigits, '0')}.`;
    ctx.fillStyle = '#64748B';
    ctx.font = `500 ${mm(2.55)}px ${FONT_MONO}`;
    ctx.fillText(qNumStr, x0, yBaseline);

    const promptX = x0 + numW;
    const maxPromptW = colW - numW - ansW - mm(3);
    ctx.fillStyle = '#1E293B';
    ctx.font = `500 ${mm(2.85)}px ${FONT_SANS}`;
    ctx.fillText(truncateText(ctx, q.prompt, Math.max(maxPromptW, mm(10))), promptX, yBaseline);
  });

  return canvas;
}

export async function generateAndDownloadExamPdf(
  opts: ExamPdfOptions
): Promise<{ filename: string; blobUrl: string }> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const pageChunks: { questions: QuizQuestion[]; startIndex: number }[] = [];
  for (let i = 0; i < opts.questions.length; i += opts.perPageCount) {
    pageChunks.push({
      questions: opts.questions.slice(i, i + opts.perPageCount),
      startIndex: i,
    });
  }

  const canvases: HTMLCanvasElement[] = [];

  pageChunks.forEach((chunk, idx) => {
    canvases.push(drawQuestionPage(chunk.questions, chunk.startIndex, idx, pageChunks.length, opts));
  });

  if (opts.includeAnswerSheet) {
    pageChunks.forEach((chunk, idx) => {
      canvases.push(drawAnswerPage(chunk.questions, chunk.startIndex, idx, pageChunks.length, opts));
    });
  }

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  canvases.forEach((canvas, idx) => {
    if (idx > 0) doc.addPage('a4', 'portrait');
    const imgData = canvas.toDataURL('image/png');
    doc.addImage(imgData, 'PNG', 0, 0, 210, 297, undefined, 'FAST');
  });

  const sidesLabel = opts.printSides === 'double' ? '양면' : '단면';
  const filename = `한영수감각_${sidesLabel}시험지_${opts.questions.length}문제.pdf`;

  const blob = doc.output('blob');
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);

  return { filename, blobUrl };
}
