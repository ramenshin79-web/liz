import { useState } from 'react';
import { Play } from 'lucide-react';
import { CATEGORIES, CategoryId, UserSettings } from '../types/quiz';
import { ExchangeRateInput } from './ExchangeRateInput';
import {
  AreaGraphic,
  CurrencyGraphic,
  DistanceGraphic,
  HeightGraphic,
  LargeNumberGraphic,
  TemperatureGraphic,
  VolumeGraphic,
  WeightGraphic,
} from './visuals/UnitGraphics';

interface VisualStudyProps {
  settings: UserSettings;
  onUpdateSettings: (next: UserSettings) => void;
  onPracticeCategory: (cat: CategoryId) => void;
}

const INSIGHTS: Record<CategoryId, { rule: string; context: string }> = {
  large_number: {
    rule: '영어는 3자리(000), 한국어는 4자리(0000)로 끊기 때문에 Million(10⁶)과 Billion(10⁹)에서 자릿수 어긋남이 발생하며, Trillion(10¹² = 1조)에서 다시 만납니다.',
    context: 'Million = 숫자에 0 두 개 + 만 · Billion = 숫자에 0 한 개 + 억',
  },
  currency: {
    rule: '뉴스에 나오는 $M과 $B는 먼저 한국어 큰 수(만·억)로 바꾼 뒤 환율(약 1,400원)을 곱하면 규모가 즉시 그려집니다.',
    context: '$1M ≈ 14억 원 · $100M ≈ 1,400억 원 · $1B ≈ 1조 4,000억 원',
  },
  weight: {
    rule: '파운드(lb)는 절반에서 10%를 빼면 kg에 근접하고, 온스(oz)는 16개가 모여 1파운드(454g)가 됩니다.',
    context: '50 lb 수하물 = 22.7 kg · 8 oz 스테이크 = 227 g',
  },
  distance: {
    rule: '도로 표지판의 마일(mile)과 속도(mph)는 1.6배를 곱하면 km 감각으로 바로 바뀝니다. 야드(yard)는 미터보다 약 9% 짧습니다.',
    context: '65 mph ≈ 105 km/h · 26.2 miles = 42.195 km (풀 마라톤)',
  },
  height: {
    rule: '1피트는 약 30.5cm, 1인치는 2.54cm입니다. 5\'0"(152cm)와 6\'0"(183cm) 두 기준선만 잡으면 나머지 키가 한눈에 들어옵니다.',
    context: '5\'5" = 165 cm · 5\'10" = 178 cm · 6\'0" = 183 cm',
  },
  temperature: {
    rule: '화씨 32°F가 0°C, 212°F가 100°C입니다. 일상 기온에서는 (화씨 - 30) ÷ 2로 어림잡으면 체감 온도와 거의 일치합니다.',
    context: '68°F = 20°C (실내) · 98.6°F = 37°C (체온) · 350°F = 177°C (베이킹)',
  },
  volume: {
    rule: '미국 1컵(237mL)은 한국 계량컵(200mL)보다 크며, 카페 음료의 fl oz는 개당 약 30mL로 계산하면 정확합니다.',
    context: '12 fl oz = 355 mL · 16 fl oz(1 pint) = 473 mL · 1 gal = 3.79 L',
  },
  area: {
    rule: '미국 주택 면적(sq ft)을 35.6으로 나누면 익숙한 한국 평수가 됩니다. 토지 단위 1에이커는 약 1,224평입니다.',
    context: '1평 ≈ 35.6 sq ft (3.3㎡) · 1,200 sq ft ≈ 34평',
  },
};

export function VisualStudy({ settings, onUpdateSettings, onPracticeCategory }: VisualStudyProps) {
  const [activeCategory, setActiveCategory] = useState<CategoryId>('large_number');
  const catMeta = CATEGORIES.find((c) => c.id === activeCategory) ?? CATEGORIES[0];
  const insight = INSIGHTS[activeCategory];

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-blue-600 tracking-wide">
              시각적 수감각 스튜디오 · 8개 파트
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              그래픽으로 이해하는 영미권 단위 비례
            </h1>
            <p className="text-sm text-slate-600 mt-1.5">
              각 파트의 눈금과 도형을 직접 조절하며 숫자의 크기와 실생활 기준점을 직관적으로 익히세요.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onPracticeCategory(activeCategory)}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>{catMeta.shortName} 퀴즈 풀기</span>
          </button>
        </div>

        {/* Category Segmented Tabs */}
        <div className="mt-6 flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-xl">
          {CATEGORIES.map((cat) => {
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat.shortName}
              </button>
            );
          })}
        </div>

        {/* Active Graphic Header */}
        <div className="mt-8 mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              {catMeta.name}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">{catMeta.englishLabel}</p>
          </div>
          {activeCategory === 'currency' ? (
            <ExchangeRateInput
              compact
              value={settings.usdToKrw}
              onChange={(nextRate) => onUpdateSettings({ ...settings, usdToKrw: nextRate })}
            />
          ) : (
            <span className="text-xs font-mono-num text-slate-500">{insight.context}</span>
          )}
        </div>

        {/* Interactive Graphic Stage */}
        <div>
          {activeCategory === 'large_number' && <LargeNumberGraphic />}
          {activeCategory === 'currency' && <CurrencyGraphic usdToKrw={settings.usdToKrw} />}
          {activeCategory === 'weight' && <WeightGraphic />}
          {activeCategory === 'distance' && <DistanceGraphic />}
          {activeCategory === 'height' && <HeightGraphic />}
          {activeCategory === 'temperature' && <TemperatureGraphic />}
          {activeCategory === 'volume' && <VolumeGraphic />}
          {activeCategory === 'area' && <AreaGraphic />}
        </div>

        {/* Concise Adult Editorial Takeaway */}
        <div className="mt-6 pt-5 border-t border-slate-100 text-sm text-slate-700 leading-relaxed">
          <span className="font-semibold text-slate-900">핵심 원리: </span>
          {insight.rule}
        </div>
      </section>
    </div>
  );
}
