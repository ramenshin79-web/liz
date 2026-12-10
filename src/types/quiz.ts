export type CategoryId =
  | 'large_number'
  | 'currency'
  | 'weight'
  | 'distance'
  | 'height'
  | 'temperature'
  | 'volume'
  | 'area';

export type Difficulty = 'beginner' | 'intermediate' | 'master';

export type CurrencyScope = 'all' | 'small' | 'large';

export type QuizMode = '10q' | '60s' | 'flip_match' | 'flip_flash';

export type AppTab = 'quiz' | 'visual' | 'converter' | 'guide' | 'records';

export interface CategoryMeta {
  id: CategoryId;
  name: string;
  shortName: string;
  englishLabel: string;
  description: string;
  example: string;
  isRecommendedExtra?: boolean;
}

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'large_number',
    name: '영어 큰 수',
    shortName: '큰 수',
    englishLabel: 'Thousand · Million · Billion · Trillion',
    description: '3자리 단위 영어 큰 수를 한국어 만·억·조 체계로 즉시 변환',
    example: '3.4 billion → 34억',
  },
  {
    id: 'currency',
    name: '화폐 단위',
    shortName: '화폐',
    englishLabel: '¢(센트) · $1~$1,000 · K / M / B → 원화',
    description: '일상 소액(센트·$1~$1,000)부터 뉴스·투자금($M·$B)까지 원화 감각으로 환산',
    example: '$15 → 약 2만 1,000원 · $25M → 약 350억 원',
  },
  {
    id: 'weight',
    name: '무게',
    shortName: '무게',
    englishLabel: 'lb(파운드) · oz(온스) → kg / g',
    description: '수하물·식재료·체중 등의 파운드와 온스를 킬로그램·그램으로 변환',
    example: '50 lb → 22.7 kg',
  },
  {
    id: 'distance',
    name: '거리 · 속도',
    shortName: '거리',
    englishLabel: 'mile · yard · mph → km / m',
    description: '도로 표지판·마라톤·자동차 속도를 km와 미터 단위로 변환',
    example: '60 mph → 97 km/h',
  },
  {
    id: 'height',
    name: '키 (신장)',
    shortName: '키',
    englishLabel: 'ft · in (피트·인치) → cm',
    description: '프로필이나 대화에서 자주 나오는 피트·인치 키를 cm로 즉시 계산',
    example: "5'10\" → 178 cm",
  },
  {
    id: 'temperature',
    name: '기온 (화씨→섭씨)',
    shortName: '기온',
    englishLabel: '°F (Fahrenheit) → °C (Celsius)',
    description: '미국 날씨, 체온, 오븐 온도의 화씨를 섭씨 온도로 변환',
    example: '77°F → 25°C',
  },
  {
    id: 'volume',
    name: '부피 · 요리 계량',
    shortName: '부피',
    englishLabel: 'gal · fl oz · cup · pint → L / mL',
    description: '주유소 갤런, 카페 온스, 레시피 컵 단위를 리터·밀리리터로 변환',
    example: '1 gal → 3.8 L',
    isRecommendedExtra: true,
  },
  {
    id: 'area',
    name: '넓이 · 평수',
    shortName: '넓이',
    englishLabel: 'sq ft · acre → ㎡ / 평',
    description: '해외 부동산과 뉴스에 자주 나오는 제곱피트·에이커를 ㎡와 평으로 변환',
    example: '1,000 sq ft → 약 28평',
    isRecommendedExtra: true,
  },
];

export interface QuizQuestion {
  id: string;
  category: CategoryId;
  difficulty: Difficulty;
  prompt: string;
  promptContext?: string;
  questionText: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  hint: string;
}

export interface QuestionAttempt {
  questionId: string;
  category: CategoryId;
  prompt: string;
  selectedOption: string;
  correctOption: string;
  isCorrect: boolean;
  reactionMs: number;
  explanation: string;
}

export interface QuizRecord {
  id: string;
  createdAt: string;
  mode: QuizMode;
  difficulty: Difficulty;
  selectedCategories: CategoryId[] | 'all';
  score: number;
  totalQuestions: number;
  correctCount: number;
  totalTimeMs: number;
  avgReactionMs: number;
  maxStreak: number;
  categoryBreakdown: Partial<
    Record<
      CategoryId,
      {
        total: number;
        correct: number;
        totalReactionMs: number;
      }
    >
  >;
}

export interface UserSettings {
  usdToKrw: number;
  soundEnabled: boolean;
  autoAdvanceOnCorrect: boolean;
}
