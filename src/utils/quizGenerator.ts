import { CategoryId, CurrencyScope, Difficulty, QuizQuestion } from '../types/quiz';
import {
  acresToPyeong,
  cupsToMl,
  fahrenheitToCelsius,
  feetInchesToCm,
  flOzToMl,
  formatKoreanLargeNumber,
  gallonsToLiters,
  milesToKm,
  ozToGrams,
  pintsToMl,
  poundsToKg,
  sqFtToPyeong,
  sqFtToSqM,
  yardsToMeters,
} from './numberConverter';

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildOptions(correct: string, candidates: string[]): { options: string[]; correctIndex: number } {
  const uniqueDistractors: string[] = [];
  for (const c of candidates) {
    if (c !== correct && !uniqueDistractors.includes(c)) {
      uniqueDistractors.push(c);
    }
    if (uniqueDistractors.length === 4) break;
  }

  // Safety fallback if any candidate collided
  let guard = 1;
  while (uniqueDistractors.length < 4) {
    const fallback = `${correct} (오답 ${guard++})`;
    if (!uniqueDistractors.includes(fallback)) {
      uniqueDistractors.push(fallback);
    }
  }

  const options = shuffle([correct, ...uniqueDistractors]);
  return {
    options,
    correctIndex: options.indexOf(correct),
  };
}

let questionCounter = 0;
function nextId(cat: CategoryId): string {
  questionCounter += 1;
  return `${cat}-${Date.now()}-${questionCounter}`;
}

function intUnderThousandToWords(n: number): string {
  const ones = [
    'zero',
    'one',
    'two',
    'three',
    'four',
    'five',
    'six',
    'seven',
    'eight',
    'nine',
    'ten',
    'eleven',
    'twelve',
    'thirteen',
    'fourteen',
    'fifteen',
    'sixteen',
    'seventeen',
    'eighteen',
    'nineteen',
  ];
  const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

  if (n < 20) return ones[n] ?? '';
  if (n < 100) {
    const t = Math.floor(n / 10);
    const r = n % 10;
    return r === 0 ? tens[t] : `${tens[t]}-${ones[r]}`;
  }
  const h = Math.floor(n / 100);
  const rem = n % 100;
  return rem === 0 ? `${ones[h]} hundred` : `${ones[h]} hundred ${intUnderThousandToWords(rem)}`;
}

function numberToEnglishWords(num: number): string {
  const str = String(num);
  if (!str.includes('.')) {
    return intUnderThousandToWords(Math.floor(num));
  }
  const [intPart, decPart] = str.split('.');
  const digitWords = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  const intWords = intUnderThousandToWords(Number(intPart));
  const decWords = decPart
    .split('')
    .map((d) => digitWords[Number(d)] ?? d)
    .join(' ');
  return `${intWords} point ${decWords}`;
}

function generateLargeNumberQuestion(difficulty: Difficulty): QuizQuestion {
  type Spec = {
    prompt: string;
    value: number;
    context?: string;
    formulaHint: string;
  };

  const beginnerSpecs: Spec[] = [
    { prompt: '10 thousand', value: 10_000, formulaHint: '1만 = 10 thousand' },
    { prompt: '50 thousand', value: 50_000, formulaHint: '50 × 1,000 = 5만' },
    { prompt: '100 thousand', value: 100_000, formulaHint: '100 × 1,000 = 10만' },
    { prompt: '300 thousand', value: 300_000, formulaHint: '300 × 1,000 = 30만' },
    { prompt: '1 million', value: 1_000_000, formulaHint: '1 million = 100만' },
    { prompt: '5 million', value: 5_000_000, formulaHint: '5 × 100만 = 500만' },
    { prompt: '10 million', value: 10_000_000, formulaHint: '10 × 100만 = 1,000만' },
    { prompt: '100 million', value: 100_000_000, formulaHint: '100 million = 1억' },
    { prompt: '1 billion', value: 1_000_000_000, formulaHint: '1 billion = 10억' },
    { prompt: '3 billion', value: 3_000_000_000, formulaHint: '3 × 10억 = 30억' },
    { prompt: '1 trillion', value: 1_000_000_000_000, formulaHint: '1 trillion = 1조' },
  ];

  const intermediateSpecs: Spec[] = [
    { prompt: '2.5 million', value: 2_500_000, formulaHint: '2.5 × 100만 = 250만' },
    { prompt: '12 million', value: 12_000_000, formulaHint: '12 × 100만 = 1,200만' },
    { prompt: '45.8 million', value: 45_800_000, context: '유튜브 조회수 45.8M', formulaHint: '45.8 × 100만 = 4,580만' },
    { prompt: '250 million', value: 250_000_000, context: '250M', formulaHint: '250 × 100만 = 2억 5,000만' },
    { prompt: '1.4 billion', value: 1_400_000_000, context: '인구 1.4B', formulaHint: '1.4 × 10억 = 14억' },
    { prompt: '7.8 billion', value: 7_800_000_000, formulaHint: '7.8 × 10억 = 78억' },
    { prompt: '25 billion', value: 25_000_000_000, context: '25B', formulaHint: '25 × 10억 = 250억' },
    { prompt: '150 billion', value: 150_000_000_000, formulaHint: '150 × 10억 = 1,500억' },
    { prompt: '1.5 trillion', value: 1_500_000_000_000, formulaHint: '1.5 × 1조 = 1조 5,000억' },
    { prompt: '850 thousand', value: 850_000, context: '850K', formulaHint: '850 × 1,000 = 85만' },
  ];

  const masterSpecs: Spec[] = [
    { prompt: 'two hundred forty million', value: 240_000_000, context: '영어 문장형 읽기', formulaHint: '240 × 100만 = 2억 4,000만' },
    { prompt: 'thirty-five million', value: 35_000_000, context: '영어 문장형 읽기', formulaHint: '35 × 100만 = 3,500만' },
    { prompt: 'three point two billion', value: 3_200_000_000, context: '영어 문장형 읽기', formulaHint: '3.2 × 10억 = 32억' },
    { prompt: 'four hundred fifty billion', value: 450_000_000_000, context: '영어 문장형 읽기', formulaHint: '450 × 10억 = 4,500억' },
    { prompt: 'two point three five trillion', value: 2_350_000_000_000, context: '영어 문장형 읽기', formulaHint: '2.35 × 1조 = 2조 3,500억' },
    { prompt: 'one point zero eight billion', value: 1_080_000_000, context: '영어 문장형 읽기', formulaHint: '1.08 × 10억 = 10억 8,000만' },
    { prompt: 'seven hundred fifty million', value: 750_000_000, context: '영어 문장형 읽기', formulaHint: '750 × 100만 = 7억 5,000만' },
    { prompt: 'eighteen point five billion', value: 18_500_000_000, context: '영어 문장형 읽기', formulaHint: '18.5 × 10억 = 185억' },
    { prompt: 'zero point four five billion', value: 450_000_000, context: '영어 문장형 읽기', formulaHint: '0.45 × 10억 = 4억 5,000만' },
    { prompt: 'six hundred eighty thousand', value: 680_000, context: '영어 문장형 읽기', formulaHint: '680 × 1,000 = 68만' },
    { prompt: 'ninety-five thousand', value: 95_000, context: '영어 문장형 읽기', formulaHint: '95 × 1,000 = 9만 5,000' },
    { prompt: 'one hundred twenty million', value: 120_000_000, context: '영어 문장형 읽기', formulaHint: '120 × 100만 = 1억 2,000만' },
    { prompt: 'twelve point four billion', value: 12_400_000_000, context: '영어 문장형 읽기', formulaHint: '12.4 × 10억 = 124억' },
    { prompt: 'three point seven five trillion', value: 3_750_000_000_000, context: '영어 문장형 읽기', formulaHint: '3.75 × 1조 = 3조 7,500억' },
  ];

  const pool =
    difficulty === 'beginner'
      ? beginnerSpecs
      : difficulty === 'intermediate'
        ? intermediateSpecs
        : masterSpecs;

  // 50% chance (or procedural variety for large card sets) to synthesize fresh clean combinations
  let picked: Spec;
  if (Math.random() < 0.5) {
    const unitChoice = pickRandom([
      { name: 'thousand', mult: 1e3, formula: '× 1,000' },
      { name: 'million', mult: 1e6, formula: '× 100만' },
      { name: 'billion', mult: 1e9, formula: '× 10억' },
      { name: 'trillion', mult: 1e12, formula: '× 1조' },
    ]);
    const bases =
      difficulty === 'beginner'
        ? [2, 3, 4, 6, 7, 8, 9, 15, 20, 40, 50, 80, 200]
        : difficulty === 'intermediate'
          ? [1.2, 1.8, 2.4, 3.6, 4.5, 6.2, 8.5, 14, 18, 24, 32, 65, 120, 350]
          : [1.15, 1.35, 2.45, 3.85, 5.25, 7.4, 9.6, 16.5, 28.5, 42, 64, 85, 140, 180, 320, 480, 620];
    const base = pickRandom(bases);
    // Keep thousand clean (>= 10K) and trillion reasonable
    const safeBase =
      unitChoice.name === 'thousand' && base < 10
        ? Math.round(base * 10)
        : unitChoice.name === 'trillion' && base > 20
          ? Number((base / 10).toFixed(1))
          : base;
    const val = Math.round(safeBase * unitChoice.mult);
    const displayBase = difficulty === 'master' ? numberToEnglishWords(safeBase) : String(safeBase);
    picked = {
      prompt: `${displayBase} ${unitChoice.name}`,
      value: val,
      context: difficulty === 'master' ? '영어 문장형 읽기' : undefined,
      formulaHint: `${safeBase} ${unitChoice.formula} = ${formatKoreanLargeNumber(val)}`,
    };
  } else {
    picked = pickRandom(pool);
  }
  const correct = formatKoreanLargeNumber(picked.value);

  // Classic unit-shift distractors (10x, 0.1x, 100x, 0.01x, 1000x, 0.001x)
  const rawShifts = [
    picked.value * 10,
    picked.value / 10,
    picked.value * 100,
    picked.value / 100,
    picked.value * 1000,
    picked.value / 1000,
    picked.value * 2,
    picked.value / 2,
  ]
    .filter((v) => v >= 1000 && v <= 1e15)
    .map((v) => formatKoreanLargeNumber(v));

  const { options, correctIndex } = buildOptions(correct, rawShifts);

  return {
    id: nextId('large_number'),
    category: 'large_number',
    difficulty,
    prompt: picked.prompt,
    promptContext: picked.context ?? '영어 숫자 한국어 읽기',
    questionText: '한국어 숫자로 얼마일까요?',
    options,
    correctIndex,
    explanation: `${picked.prompt} = ${picked.value.toLocaleString('en-US')} → ${correct} (${picked.formulaHint})`,
    hint: 'Million = 100만 (0 두 개 + 만) · Billion = 10억 (0 한 개 + 억) · Trillion = 1조',
  };
}

function generateCurrencyQuestion(
  difficulty: Difficulty,
  usdToKrw: number,
  currencyScope: CurrencyScope = 'all'
): QuizQuestion {
  const rate = usdToKrw > 0 ? Math.round(usdToKrw) : 1400;

  const smallPresetsByDiff: Record<Difficulty, Array<{ label: string; usd: number; context: string }>> = {
    beginner: [
      { label: '25¢', usd: 0.25, context: '쿼터 동전 · 자판기' },
      { label: '50 cents', usd: 0.5, context: '동전 · 잔돈 (센트)' },
      { label: '$1', usd: 1, context: '1달러 지폐 · 소액' },
      { label: '$5', usd: 5, context: '카페 커피 한 잔' },
      { label: '$10', usd: 10, context: '간단한 식사 한 끼' },
      { label: '$20', usd: 20, context: '점심 식사 · 택시비' },
      { label: '$50', usd: 50, context: '마트 장보기 · 의류' },
      { label: '$100', usd: 100, context: '100달러 지폐 · 외식' },
      { label: '$500', usd: 500, context: '가전제품 · 항공권' },
      { label: '$1,000', usd: 1000, context: '노트북 · 1천 달러' },
    ],
    intermediate: [
      { label: '75¢', usd: 0.75, context: '동전 3개 · 잔돈 (센트)' },
      { label: '30 cents', usd: 0.3, context: '소액 할인 · 잔돈' },
      { label: '$3.50', usd: 3.5, context: '아메리카노 · 간식' },
      { label: '$9.99', usd: 9.99, context: '구독료 · 앱 결제' },
      { label: '$15', usd: 15, context: '스트리밍 월 구독' },
      { label: '$19.99', usd: 19.99, context: '온라인 쇼핑 가격' },
      { label: '$49', usd: 49, context: '생활용품 · 신발' },
      { label: '$120', usd: 120, context: '운동화 · 통신비' },
      { label: '$250', usd: 250, context: '소형 가전 · 호텔 1박' },
      { label: '$350', usd: 350, context: '무선 헤드폰 · 항공권' },
      { label: '$750', usd: 750, context: '스마트폰 · 월세 일부' },
    ],
    master: [
      { label: '15¢', usd: 0.15, context: '소액 수수료 · 센트' },
      { label: '99¢', usd: 0.99, context: '앱스토어 소액 결제' },
      { label: '$4.75', usd: 4.75, context: '라떼 한 잔 가격' },
      { label: '$18.50', usd: 18.5, context: '식사 + 팁 결제' },
      { label: '$68', usd: 68, context: '주유비 · 저녁 식사' },
      { label: '$185', usd: 185, context: '아울렛 쇼핑 합계' },
      { label: '$245', usd: 245, context: '주말 여행 숙박비' },
      { label: '$420', usd: 420, context: '태블릿 · 가구 구매' },
      { label: '$680', usd: 680, context: '왕복 항공권 가격' },
      { label: '$890', usd: 890, context: '월세 · 전자기기' },
    ],
  };

  const largePresetsByDiff: Record<Difficulty, Array<{ label: string; usd: number; context: string }>> = {
    beginner: [
      { label: '$10,000', usd: 10_000, context: '1만 달러 · 자동차/목돈' },
      { label: '$100,000', usd: 100_000, context: '미국 IT 신입 연봉' },
      { label: '$1 million', usd: 1_000_000, context: '100만 달러 · 자산가 기준' },
      { label: '$5 million', usd: 5_000_000, context: '시드 투자금 규모' },
      { label: '$10 million', usd: 10_000_000, context: '1,000만 달러 · 빌딩' },
      { label: '$100 million', usd: 100_000_000, context: '1억 달러 · 기업 매출' },
    ],
    intermediate: [
      { label: '$250K', usd: 250_000, context: '시니어 엔지니어 보상' },
      { label: '$2.5 million', usd: 2_500_000, context: '미국 주택 가격' },
      { label: '$35M', usd: 35_000_000, context: '영화 제작비' },
      { label: '$500M', usd: 500_000_000, context: '글로벌 박스오피스' },
      { label: '$1.5 billion', usd: 1_500_000_000, context: '유니콘 기업가치' },
      { label: '$12B', usd: 12_000_000_000, context: '기업 인수 금액' },
    ],
    master: [
      { label: '$4.2 million', usd: 4_200_000, context: '스포츠 선수 연봉' },
      { label: '$180M', usd: 180_000_000, context: '블록버스터 예산' },
      { label: '$3.5B', usd: 3_500_000_000, context: '스타트업 밸류에이션' },
      { label: '$45 billion', usd: 45_000_000_000, context: '빅테크 인수 규모' },
      { label: '$1.2 trillion', usd: 1_200_000_000_000, context: '미국 연방 예산 항목' },
    ],
  };

  let picked: { label: string; usd: number; context: string };
  const useEverydaySmall =
    currencyScope === 'small' ? true : currencyScope === 'large' ? false : Math.random() < 0.5;

  if (useEverydaySmall) {
    if (Math.random() < 0.55) {
      picked = pickRandom(smallPresetsByDiff[difficulty]);
    } else if (Math.random() < 0.28) {
      const centVals = difficulty === 'beginner' ? [10, 20, 25, 50] : [15, 35, 40, 60, 75, 80, 90];
      const cents = pickRandom(centVals);
      picked = {
        label: Math.random() < 0.5 ? `${cents}¢` : `${cents} cents`,
        usd: cents / 100,
        context: '일상 소액 · 센트',
      };
    } else {
      const dollarNums =
        difficulty === 'beginner'
          ? [2, 3, 7, 15, 25, 30, 40, 80, 200, 300, 600, 800]
          : difficulty === 'intermediate'
            ? [4.5, 12.5, 24.99, 35, 65, 85, 150, 280, 450, 650, 900]
            : [6.75, 14.5, 29.99, 55, 78, 135, 265, 390, 540, 720, 950];
      const val = pickRandom(dollarNums);
      const formatted = Number.isInteger(val) ? val.toLocaleString('en-US') : val.toFixed(2);
      picked = {
        label: `$${formatted}`,
        usd: val,
        context: val <= 50 ? '일상 생활 · 외식비' : '일상 소비 · 쇼핑',
      };
    }
  } else if (Math.random() < 0.55) {
    const scales = [
      { suffix: 'K', mult: 1e3, ctx: '연봉 · 비즈니스 규모' },
      { suffix: 'M', mult: 1e6, ctx: '기업 투자 · 뉴스 규모' },
      { suffix: 'B', mult: 1e9, ctx: '글로벌 기업 · M&A' },
    ];
    const sc = pickRandom(scales);
    const nums =
      sc.suffix === 'K'
        ? [50, 80, 120, 150, 200, 300, 450, 600, 750]
        : difficulty === 'beginner'
          ? [2, 3, 4, 6, 8, 15, 20, 30, 50]
          : [1.2, 1.8, 2.4, 3.2, 4.5, 6.5, 7.5, 14, 22, 48, 85, 120, 250];
    const num = pickRandom(nums);
    picked = {
      label: `$${num}${sc.suffix}`,
      usd: Math.round(num * sc.mult),
      context: sc.ctx,
    };
  } else {
    picked = pickRandom(largePresetsByDiff[difficulty]);
  }

  const krw = Math.round(picked.usd * rate);
  const correct = `약 ${formatKoreanLargeNumber(krw)}원`;

  const rawCandidates =
    picked.usd <= 1000
      ? [
          Math.round(krw * 10),
          Math.round(krw / 10),
          Math.round(krw * 2),
          Math.round(krw * 0.5),
          Math.round(krw * 1.5),
          Math.round(krw * 5),
          Math.round(krw * 100),
        ]
      : [
          Math.round(krw * 10),
          Math.round(krw / 10),
          Math.round(picked.usd * 1000),
          Math.round(krw * 2),
          Math.round(krw / 2),
          Math.round(krw * 100),
          Math.round(krw / 100),
        ];

  const candidates = rawCandidates
    .filter((v) => v >= 10)
    .map((v) => `약 ${formatKoreanLargeNumber(v)}원`);

  const { options, correctIndex } = buildOptions(correct, candidates);

  const usdReadable =
    picked.usd < 1
      ? `${Math.round(picked.usd * 100)}센트 ($${picked.usd.toFixed(2)})`
      : `${formatKoreanLargeNumber(picked.usd)}달러`;

  const hintText =
    picked.usd < 1
      ? '100센트(¢) = 1달러($)입니다. 50¢는 0.5달러, 25¢는 0.25달러로 계산하세요.'
      : picked.usd <= 1000
        ? `기준점 암기: $1 ≈ ${rate.toLocaleString('ko-KR')}원 · $10 ≈ ${formatKoreanLargeNumber(10 * rate)}원 · $100 ≈ ${formatKoreanLargeNumber(100 * rate)}원 · $1,000 ≈ ${formatKoreanLargeNumber(1000 * rate)}원`
        : `먼저 달러를 한국어 큰 수(만/억)로 바꾼 뒤 ${rate.toLocaleString('ko-KR')}원을 곱하세요.`;

  return {
    id: nextId('currency'),
    category: 'currency',
    difficulty,
    prompt: picked.label,
    promptContext: `${picked.context} · 1달러 = ${rate.toLocaleString('ko-KR')}원 기준`,
    questionText: '한국 원화로 대략 얼마일까요?',
    options,
    correctIndex,
    explanation: `${picked.label} (${usdReadable}) × ${rate.toLocaleString('ko-KR')}원 ≈ ${formatKoreanLargeNumber(krw)}원`,
    hint: hintText,
  };
}

function generateWeightQuestion(difficulty: Difficulty): QuizQuestion {
  const useOz = difficulty !== 'beginner' && Math.random() < 0.4;

  if (useOz) {
    const ozList = difficulty === 'intermediate' ? [8, 12, 16, 20, 32] : [6, 10, 14, 18, 24, 28];
    const oz = pickRandom(ozList);
    const grams = Math.round(ozToGrams(oz));
    const correct = `${grams.toLocaleString('ko-KR')} g`;
    const candidates = [
      `${Math.round(grams * 0.65).toLocaleString('ko-KR')} g`,
      `${Math.round(grams * 1.45).toLocaleString('ko-KR')} g`,
      `${Math.round(oz * 10).toLocaleString('ko-KR')} g`,
      `${Math.round(grams + 120).toLocaleString('ko-KR')} g`,
      `${Math.round(grams * 1.8).toLocaleString('ko-KR')} g`,
      `${Math.max(20, Math.round(grams - 90)).toLocaleString('ko-KR')} g`,
    ];
    const { options, correctIndex } = buildOptions(correct, candidates);
    return {
      id: nextId('weight'),
      category: 'weight',
      difficulty,
      prompt: `${oz} oz`,
      promptContext: '스테이크 · 식재료 무게 (온스)',
      questionText: '그램(g)으로 약 얼마일까요?',
      options,
      correctIndex,
      explanation: `1 oz ≈ 28.35 g → ${oz} × 28.35 ≈ ${grams} g`,
      hint: '1 oz ≈ 28g (약 30g으로 어림잡으면 빠릅니다. 16 oz = 1 lb ≈ 454g)',
    };
  }

  const lbPool =
    difficulty === 'beginner'
      ? [10, 20, 50, 100, 150, 200]
      : difficulty === 'intermediate'
        ? [15, 35, 44, 70, 130, 165, 180]
        : [23, 62, 118, 148, 195, 225];
  const lb = pickRandom(lbPool);
  const kg = Number(poundsToKg(lb).toFixed(1));
  const kgDisplay = Number.isInteger(kg) ? `${kg} kg` : `${kg} kg`;
  const correct = kgDisplay;

  const candidates = [
    `${Number((lb * 0.6).toFixed(1))} kg`,
    `${Number((lb * 0.35).toFixed(1))} kg`,
    `${Number((lb * 0.85).toFixed(1))} kg`,
    `${Number((kg + 8).toFixed(1))} kg`,
    `${Number(Math.max(1, kg - 7).toFixed(1))} kg`,
    `${Number((lb * 1.1).toFixed(1))} kg`,
  ];

  const { options, correctIndex } = buildOptions(correct, candidates);

  return {
    id: nextId('weight'),
    category: 'weight',
    difficulty,
    prompt: `${lb} lbs`,
    promptContext: lb <= 50 ? '수하물 · 아령 무게 (파운드)' : '체중 · 중량 (파운드)',
    questionText: '킬로그램(kg)으로 약 얼마일까요?',
    options,
    correctIndex,
    explanation: `1 lb ≈ 0.4536 kg → ${lb} × 0.4536 ≈ ${kg} kg (절반에서 10% 빼기!)`,
    hint: '암산 팁: 파운드 ÷ 2 한 값에서 10%를 빼면 거의 정확합니다.',
  };
}

function generateDistanceQuestion(difficulty: Difficulty): QuizQuestion {
  const isYard = difficulty !== 'beginner' && Math.random() < 0.25;

  if (isYard) {
    const yards = pickRandom([50, 100, 120, 200, 300, 500]);
    const meters = Math.round(yardsToMeters(yards));
    const correct = `${meters} m`;
    const candidates = [
      `${Math.round(yards * 1.2)} m`,
      `${Math.round(yards * 0.7)} m`,
      `${yards} m`,
      `${Math.round(yards * 1.5)} m`,
      `${Math.round(yards * 0.55)} m`,
      `${Math.round(meters + 35)} m`,
    ];
    const { options, correctIndex } = buildOptions(correct, candidates);
    return {
      id: nextId('distance'),
      category: 'distance',
      difficulty,
      prompt: `${yards} yards`,
      promptContext: '골프 · 미식축구 거리 (야드)',
      questionText: '미터(m)로 약 얼마일까요?',
      options,
      correctIndex,
      explanation: `1 yard ≈ 0.914 m → ${yards} × 0.914 ≈ ${meters} m`,
      hint: '1 yard ≈ 0.91 m (야드에서 약 10%를 빼면 미터!)',
    };
  }

  const isSpeed = Math.random() < 0.45;
  const milesPool =
    difficulty === 'beginner'
      ? [5, 10, 20, 50, 60, 100]
      : difficulty === 'intermediate'
        ? [15, 25, 35, 55, 65, 75, 120]
        : [13.1, 26.2, 42, 68, 85, 145];

  const miles = pickRandom(milesPool);
  const km = Math.round(milesToKm(miles));
  const unitLabel = isSpeed ? 'km/h' : 'km';
  const correct = `${km} ${unitLabel}`;

  const candidates = [
    `${Math.round(miles * 1.2)} ${unitLabel}`,
    `${Math.round(miles * 2.0)} ${unitLabel}`,
    `${Math.round(miles * 0.8)} ${unitLabel}`,
    `${Math.round(km + 22)} ${unitLabel}`,
    `${Math.max(3, Math.round(km - 15))} ${unitLabel}`,
    `${Math.round(miles * 2.4)} ${unitLabel}`,
  ];
  const { options, correctIndex } = buildOptions(correct, candidates);

  return {
    id: nextId('distance'),
    category: 'distance',
    difficulty,
    prompt: isSpeed ? `${miles} mph` : `${miles} miles`,
    promptContext: isSpeed ? '미국 도로 제한속도' : miles === 26.2 ? '풀 마라톤 거리' : '이동 거리 (마일)',
    questionText: `${unitLabel}로 약 얼마일까요?`,
    options,
    correctIndex,
    explanation: `1 mile ≈ 1.609 km → ${miles} × 1.609 ≈ ${km} ${unitLabel}`,
    hint: '암산 팁: 마일에 1.6을 곱하세요 (예: 10마일 ≈ 16km, 50마일 ≈ 80km).',
  };
}

function generateHeightQuestion(difficulty: Difficulty): QuizQuestion {
  const pools: Record<Difficulty, Array<[number, number]>> = {
    beginner: [
      [5, 0],
      [5, 4],
      [5, 6],
      [5, 8],
      [5, 10],
      [6, 0],
      [6, 2],
    ],
    intermediate: [
      [5, 2],
      [5, 5],
      [5, 7],
      [5, 9],
      [5, 11],
      [6, 1],
      [6, 3],
    ],
    master: [
      [4, 11],
      [5, 1],
      [5, 3],
      [6, 4],
      [6, 6],
      [6, 8],
      [7, 0],
    ],
  };

  const [feet, inches] = pickRandom(pools[difficulty]);
  const cm = Math.round(feetInchesToCm(feet, inches));
  const correct = `${cm} cm`;

  const candidates = [
    `${cm - 6} cm`,
    `${cm + 6} cm`,
    `${cm - 12} cm`,
    `${cm + 10} cm`,
    `${cm + 16} cm`,
    `${cm - 18} cm`,
  ];
  const { options, correctIndex } = buildOptions(correct, candidates);

  const promptStyle = Math.random() < 0.5 ? `${feet}'${inches}"` : `${feet} ft ${inches} in`;

  return {
    id: nextId('height'),
    category: 'height',
    difficulty,
    prompt: promptStyle,
    promptContext: '피트(ft) · 인치(in) 신장',
    questionText: '센티미터(cm)로 약 얼마일까요?',
    options,
    correctIndex,
    explanation: `${feet} ft(${feet * 30.48}cm) + ${inches} in(${(inches * 2.54).toFixed(1)}cm) ≈ ${cm} cm`,
    hint: '기준점 암기: 5\'0" ≈ 152cm · 5\'5" ≈ 165cm · 5\'10" ≈ 178cm · 6\'0" ≈ 183cm (1인치 ≈ 2.5cm)',
  };
}

function generateTemperatureQuestion(difficulty: Difficulty): QuizQuestion {
  const pools: Record<Difficulty, Array<{ f: number; context: string }>> = {
    beginner: [
      { f: 32, context: '물이 어는 온도' },
      { f: 50, context: '쌀쌀한 초봄/가을' },
      { f: 68, context: '쾌적한 실내 온도' },
      { f: 77, context: '따뜻한 초여름' },
      { f: 86, context: '더운 여름 날씨' },
      { f: 95, context: '한여름 폭염' },
      { f: 212, context: '물이 끓는 온도' },
    ],
    intermediate: [
      { f: 14, context: '영하의 추위' },
      { f: 41, context: '추운 겨울 아침' },
      { f: 59, context: '선선한 날씨' },
      { f: 72, context: '적정 냉방 온도' },
      { f: 98.6, context: '사람 정상 체온' },
      { f: 104, context: '고열 / 사막 기온' },
      { f: 350, context: '오븐 베이킹 온도' },
    ],
    master: [
      { f: 0, context: '미국 한파 기온' },
      { f: 23, context: '영하의 눈 오는 날' },
      { f: 64, context: '서늘한 저녁' },
      { f: 82, context: '후덥지근한 오후' },
      { f: 100, context: '열이 날 때' },
      { f: 400, context: '고온 오븐 로스팅' },
      { f: 450, context: '피자 오븐 온도' },
    ],
  };

  const picked = pickRandom(pools[difficulty]);
  const cRaw = fahrenheitToCelsius(picked.f);
  const c = Math.round(cRaw);
  const correct = `${c}°C`;

  const candidates = [
    `${c + 5}°C`,
    `${c - 5}°C`,
    `${c + 10}°C`,
    `${c - 10}°C`,
    `${c + 15}°C`,
    `${Math.round(picked.f / 2)}°C`,
  ];
  const { options, correctIndex } = buildOptions(correct, candidates);

  return {
    id: nextId('temperature'),
    category: 'temperature',
    difficulty,
    prompt: `${picked.f}°F`,
    promptContext: picked.context,
    questionText: '섭씨(°C)로 약 몇 도일까요?',
    options,
    correctIndex,
    explanation: `(${picked.f} - 32) × 5 ÷ 9 = ${cRaw.toFixed(1)}°C (약 ${c}°C)`,
    hint: '빠른 어림 계산: (화씨 - 30) ÷ 2 (예: 80°F → (80-30)÷2 = 약 25°C)',
  };
}

function generateVolumeQuestion(difficulty: Difficulty): QuizQuestion {
  const mode = pickRandom(['gal', 'floz', 'cup', 'pint'] as const);

  if (mode === 'gal') {
    const gals = difficulty === 'beginner' ? pickRandom([1, 2, 5, 10]) : pickRandom([3, 4, 8, 12, 15]);
    const liters = Number(gallonsToLiters(gals).toFixed(1));
    const correct = `${liters} L`;
    const candidates = [
      `${Number((gals * 2.5).toFixed(1))} L`,
      `${Number((gals * 4.8).toFixed(1))} L`,
      `${Number((gals * 1.9).toFixed(1))} L`,
      `${Number((liters + 3.5).toFixed(1))} L`,
      `${Number((gals * 5.6).toFixed(1))} L`,
    ];
    const { options, correctIndex } = buildOptions(correct, candidates);
    return {
      id: nextId('volume'),
      category: 'volume',
      difficulty,
      prompt: `${gals} gal`,
      promptContext: '미국 주유소 · 생수통 (갤런)',
      questionText: '리터(L)로 약 얼마일까요?',
      options,
      correctIndex,
      explanation: `1 US gallon ≈ 3.785 L → ${gals} × 3.785 ≈ ${liters} L`,
      hint: '1 갤런 ≈ 3.8 L (약 4리터에서 조금 모자람)',
    };
  }

  if (mode === 'floz') {
    const oz = pickRandom([8, 12, 16, 20, 24, 32]);
    const ml = Math.round(flOzToMl(oz) / 5) * 5;
    const correct = `${ml} mL`;
    const candidates = [
      `${ml + 120} mL`,
      `${Math.max(50, ml - 110)} mL`,
      `${oz * 20} mL`,
      `${oz * 40} mL`,
      `${ml + 220} mL`,
    ];
    const { options, correctIndex } = buildOptions(correct, candidates);
    return {
      id: nextId('volume'),
      category: 'volume',
      difficulty,
      prompt: `${oz} fl oz`,
      promptContext: oz === 16 ? '카페 그란데(Grande) 사이즈' : oz === 20 ? '카페 벤티(Venti) 사이즈' : '음료 용량 (액량 온스)',
      questionText: '밀리리터(mL)로 약 얼마일까요?',
      options,
      correctIndex,
      explanation: `1 fl oz ≈ 29.57 mL → ${oz} × 29.6 ≈ ${ml} mL`,
      hint: '1 fl oz ≈ 30 mL로 곱하면 99% 정확합니다! (12 oz 캔 = 약 355 mL)',
    };
  }

  if (mode === 'cup') {
    const cups = pickRandom([1, 2, 3, 4]);
    const ml = Math.round(cupsToMl(cups));
    const correct = `${ml} mL`;
    const candidates = [
      `${cups * 200} mL`,
      `${cups * 150} mL`,
      `${cups * 300} mL`,
      `${ml + 100} mL`,
      `${cups * 350} mL`,
    ];
    const { options, correctIndex } = buildOptions(correct, candidates);
    return {
      id: nextId('volume'),
      category: 'volume',
      difficulty,
      prompt: `${cups} US ${cups === 1 ? 'cup' : 'cups'}`,
      promptContext: '미국 베이킹 · 요리 계량컵',
      questionText: '밀리리터(mL)로 약 얼마일까요?',
      options,
      correctIndex,
      explanation: `1 미국 컵 ≈ 237 mL (한국 1컵 200mL보다 큼) → ${cups} × 237 ≈ ${ml} mL`,
      hint: '미국 1 cup = 약 240 mL (한국 종이컵·계량컵 200mL보다 조금 더 큽니다)',
    };
  }

  const pints = pickRandom([1, 2, 4]);
  const ml = Math.round(pintsToMl(pints));
  const correct = `${ml} mL`;
  const candidates = [
    `${pints * 350} mL`,
    `${pints * 600} mL`,
    `${pints * 250} mL`,
    `${ml + 180} mL`,
    `${pints * 750} mL`,
  ];
  const { options, correctIndex } = buildOptions(correct, candidates);
  return {
    id: nextId('volume'),
    category: 'volume',
    difficulty,
    prompt: `${pints} ${pints === 1 ? 'pint' : 'pints'}`,
    promptContext: '맥주 · 아이스크림 파인트',
    questionText: '밀리리터(mL)로 약 얼마일까요?',
    options,
    correctIndex,
    explanation: `1 US pint ≈ 473 mL → ${pints} × 473 ≈ ${ml} mL`,
    hint: '1 미국 파인트 ≈ 473 mL (약 500mL 생수 한 병 크기)',
  };
}

function generateAreaQuestion(difficulty: Difficulty): QuizQuestion {
  const useAcre = difficulty !== 'beginner' && Math.random() < 0.3;

  if (useAcre) {
    const acres = pickRandom([1, 2, 5, 10]);
    const pyeong = Math.round(acresToPyeong(acres));
    const correct = `약 ${pyeong.toLocaleString('ko-KR')}평`;
    const candidates = [
      `약 ${Math.round(pyeong * 0.5).toLocaleString('ko-KR')}평`,
      `약 ${Math.round(pyeong * 2).toLocaleString('ko-KR')}평`,
      `약 ${Math.round(acres * 300).toLocaleString('ko-KR')}평`,
      `약 ${Math.round(pyeong * 0.25).toLocaleString('ko-KR')}평`,
      `약 ${Math.round(pyeong * 3).toLocaleString('ko-KR')}평`,
    ];
    const { options, correctIndex } = buildOptions(correct, candidates);
    return {
      id: nextId('area'),
      category: 'area',
      difficulty,
      prompt: `${acres} ${acres === 1 ? 'acre' : 'acres'}`,
      promptContext: '토지 · 공원 넓이 (에이커)',
      questionText: '한국 평수로 대략 얼마일까요?',
      options,
      correctIndex,
      explanation: `1 acre ≈ 4,047 ㎡ ≈ 1,224평 → ${acres} × 1,224 ≈ ${pyeong.toLocaleString('ko-KR')}평`,
      hint: '1 에이커 ≈ 1,224평 (축구장 절반보다 조금 큰 넓이)',
    };
  }

  const sqftPool =
    difficulty === 'beginner'
      ? [700, 1000, 1400, 2000]
      : difficulty === 'intermediate'
        ? [850, 1200, 1600, 2500, 3200]
        : [640, 1150, 1800, 2850, 4000];
  const sqft = pickRandom(sqftPool);
  const pyeong = Math.round(sqFtToPyeong(sqft));
  const sqm = Math.round(sqFtToSqM(sqft));
  const correct = `약 ${pyeong}평 (${sqm}㎡)`;

  const candidates = [
    `약 ${Math.round(pyeong * 0.6)}평 (${Math.round(sqm * 0.6)}㎡)`,
    `약 ${Math.round(pyeong * 1.5)}평 (${Math.round(sqm * 1.5)}㎡)`,
    `약 ${Math.round(sqft / 10)}평 (${Math.round((sqft / 10) * 3.3)}㎡)`,
    `약 ${pyeong + 12}평 (${sqm + 40}㎡)`,
    `약 ${Math.max(5, pyeong - 9)}평 (${Math.max(16, sqm - 30)}㎡)`,
  ];
  const { options, correctIndex } = buildOptions(correct, candidates);

  return {
    id: nextId('area'),
    category: 'area',
    difficulty,
    prompt: `${sqft.toLocaleString('en-US')} sq ft`,
    promptContext: '미국 아파트 · 주택 면적',
    questionText: '한국 평수(㎡)로 약 얼마일까요?',
    options,
    correctIndex,
    explanation: `1평 ≈ 35.6 sq ft → ${sqft.toLocaleString('en-US')} ÷ 35.6 ≈ ${pyeong}평 (${sqm}㎡)`,
    hint: '암산 팁: 제곱피트(sq ft)를 35로 나누면 바로 평수! (예: 1,050 sq ft ÷ 35 = 30평)',
  };
}

export function generateQuestion(
  categories: CategoryId[],
  difficulty: Difficulty,
  usdToKrw: number,
  currencyScope: CurrencyScope = 'all'
): QuizQuestion {
  const cat = pickRandom(categories);
  switch (cat) {
    case 'large_number':
      return generateLargeNumberQuestion(difficulty);
    case 'currency':
      return generateCurrencyQuestion(difficulty, usdToKrw, currencyScope);
    case 'weight':
      return generateWeightQuestion(difficulty);
    case 'distance':
      return generateDistanceQuestion(difficulty);
    case 'height':
      return generateHeightQuestion(difficulty);
    case 'temperature':
      return generateTemperatureQuestion(difficulty);
    case 'volume':
      return generateVolumeQuestion(difficulty);
    case 'area':
      return generateAreaQuestion(difficulty);
  }
}

export function generateQuizBatch(
  categories: CategoryId[],
  difficulty: Difficulty,
  count: number,
  usdToKrw: number,
  options?: { uniqueAnswers?: boolean; currencyScope?: CurrencyScope }
): QuizQuestion[] {
  const usedPrompts = new Set<string>();
  const usedAnswers = new Set<string>();
  const questions: QuizQuestion[] = [];
  let attempts = 0;
  const maxAttempts = count * 20;

  while (questions.length < count && attempts < maxAttempts) {
    attempts++;
    const q = generateQuestion(categories, difficulty, usdToKrw, options?.currencyScope ?? 'all');
    const key = `${q.category}:${q.prompt}`;
    const answerText = q.options[q.correctIndex];
    const promptOk = !usedPrompts.has(key);
    const answerOk = !options?.uniqueAnswers || !usedAnswers.has(answerText);

    if ((promptOk && answerOk) || attempts > count * 14) {
      usedPrompts.add(key);
      usedAnswers.add(answerText);
      questions.push(q);
    }
  }
  return questions;
}
