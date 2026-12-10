import { useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { CATEGORIES, CategoryId, UserSettings } from '../types/quiz';
import { ExchangeRateInput } from './ExchangeRateInput';
import {
  acresToPyeong,
  acresToSqM,
  celsiusToFahrenheit,
  cmToFeetInches,
  cupsToMl,
  fahrenheitToCelsius,
  feetInchesToCm,
  flOzToMl,
  formatKoreanLargeNumber,
  gallonsToLiters,
  gramsToOz,
  kgToPounds,
  kmToMiles,
  milesToKm,
  ozToGrams,
  parseEnglishNumber,
  pintsToMl,
  poundsToKg,
  splitEnglishBlocks,
  splitKoreanBlocks,
  sqFtToPyeong,
  sqFtToSqM,
  yardsToMeters,
} from '../utils/numberConverter';

interface QuickConverterProps {
  settings: UserSettings;
  onUpdateSettings: (next: UserSettings) => void;
}

const PRESET_NUMBERS = [
  '150 thousand',
  '12.5 million',
  '250M',
  '3.4 billion',
  '1.25 trillion',
  'two hundred forty million',
];

export function QuickConverter({ settings, onUpdateSettings }: QuickConverterProps) {
  const [activeCategory, setActiveCategory] = useState<CategoryId>('large_number');
  const [copiedText, setCopiedText] = useState<string | null>(null);

  // 1. Large number state
  const [engInput, setEngInput] = useState('3.4 billion');

  // 2. Currency state
  const [currencyAmount, setCurrencyAmount] = useState('100');
  const [currencyScale, setCurrencyScale] = useState<0.01 | 1 | 1e3 | 1e6 | 1e9 | 1e12>(1);

  // 3. Weight state
  const [lbVal, setLbVal] = useState('50');
  const [ozVal, setOzVal] = useState('16');

  // 4. Distance state
  const [mileVal, setMileVal] = useState('60');
  const [yardVal, setYardVal] = useState('100');

  // 5. Height state
  const [feetVal, setFeetVal] = useState('5');
  const [inchVal, setInchVal] = useState('10');
  const [cmVal, setCmVal] = useState('178');

  // 6. Temperature state
  const [fahrVal, setFahrVal] = useState('77');

  // 7. Volume state
  const [galVal, setGalVal] = useState('1');
  const [flOzVal, setFlOzVal] = useState('16');
  const [cupVal, setCupVal] = useState('2');
  const [pintVal, setPintVal] = useState('1');

  // 8. Area state
  const [sqftVal, setSqftVal] = useState('1000');
  const [acreVal, setAcreVal] = useState('1');

  const copyValue = (text: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedText(text);
    window.setTimeout(() => setCopiedText(null), 1500);
  };

  const parsedLargeNum = useMemo(() => parseEnglishNumber(engInput), [engInput]);
  const koreanFormatted = useMemo(
    () => (parsedLargeNum !== null ? formatKoreanLargeNumber(parsedLargeNum) : null),
    [parsedLargeNum]
  );
  const engBlocks = useMemo(
    () => (parsedLargeNum !== null && parsedLargeNum >= 1 ? splitEnglishBlocks(parsedLargeNum) : []),
    [parsedLargeNum]
  );
  const korBlocks = useMemo(
    () => (parsedLargeNum !== null && parsedLargeNum >= 1 ? splitKoreanBlocks(parsedLargeNum) : []),
    [parsedLargeNum]
  );

  // Currency calc
  const usdTotal = (parseFloat(currencyAmount) || 0) * currencyScale;
  const krwTotal = usdTotal * settings.usdToKrw;

  // Height handlers
  const handleFeetInchChange = (nextFt: string, nextIn: string) => {
    setFeetVal(nextFt);
    setInchVal(nextIn);
    const f = parseFloat(nextFt) || 0;
    const i = parseFloat(nextIn) || 0;
    setCmVal(Math.round(feetInchesToCm(f, i)).toString());
  };

  const handleCmChange = (nextCm: string) => {
    setCmVal(nextCm);
    const c = parseFloat(nextCm);
    if (!Number.isNaN(c) && c > 0) {
      const { feet, inches } = cmToFeetInches(c);
      setFeetVal(String(feet));
      setInchVal(String(inches));
    }
  };

  // Temperature helpers
  const fahrNum = parseFloat(fahrVal);
  const celsiusNum = Number.isFinite(fahrNum) ? fahrenheitToCelsius(fahrNum) : null;

  const tempFeelLabel = useMemo(() => {
    if (celsiusNum === null) return '';
    if (celsiusNum <= 0) return '물이 어는 영하 · 한파';
    if (celsiusNum <= 10) return '쌀쌀한 초겨울 · 패딩 필요';
    if (celsiusNum <= 18) return '선선한 봄·가을 날씨';
    if (celsiusNum <= 24) return '쾌적한 실내 · 활동하기 좋은 기온';
    if (celsiusNum <= 30) return '따뜻함 · 초여름';
    if (celsiusNum <= 36) return '무더운 한여름';
    if (celsiusNum <= 42) return '정상 체온(36.5~37.5°C) 또는 고열 구간';
    if (celsiusNum <= 120) return '물이 끓거나 사우나 온도';
    return '오븐 조리 고온 구간';
  }, [celsiusNum]);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
        <div className="max-w-2xl">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            실시간 한영 수감각 · 단위 변환기
          </h1>
          <p className="text-sm text-slate-600 mt-1.5">
            영어 기사, 유튜브, 해외 쇼핑, 날씨를 보면서 바로 숫자와 단위를 한국 감각으로 확인하세요.
          </p>
        </div>

        {/* Category Filter Tabs */}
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

        {/* Active Converter Body */}
        <div className="mt-8">
          {/* 1. LARGE NUMBER */}
          {activeCategory === 'large_number' && (
            <div className="space-y-6">
              <div>
                <label htmlFor="eng-num-input" className="block text-xs font-semibold text-slate-600 mb-2">
                  영어 숫자 또는 영단어 입력 (예: 3.4 billion, 250M, 12500000, two hundred million)
                </label>
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    id="eng-num-input"
                    type="text"
                    value={engInput}
                    onChange={(e) => setEngInput(e.target.value)}
                    placeholder="예: 3.4 billion 또는 45.8M"
                    className="flex-1 px-4 py-3 text-lg font-mono-num bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {PRESET_NUMBERS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setEngInput(preset)}
                        className="px-3 py-2 text-xs font-mono-num font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {parsedLargeNum !== null && koreanFormatted !== null ? (
                <div className="space-y-6">
                  <div className="p-6 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <div className="text-xs font-medium text-slate-500">한국어 수감각 변환 결과</div>
                      <div className="font-display text-3xl sm:text-5xl font-bold text-blue-600 mt-1">
                        {koreanFormatted}
                      </div>
                      <div className="font-mono-num text-sm text-slate-500 mt-2">
                        아라비아 숫자: {Math.round(parsedLargeNum).toLocaleString('en-US')}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => copyValue(koreanFormatted)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-white border border-slate-200 hover:border-slate-300 rounded-xl text-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copiedText === koreanFormatted ? (
                        <>
                          <Check className="w-4 h-4 text-emerald-600" />
                          <span>복사됨</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" />
                          <span>결과 복사</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* 3-digit vs 4-digit Visual Block Comparison */}
                  {parsedLargeNum >= 1000 && (
                    <div className="border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">
                          왜 헷갈릴까요? 3자리(영어) vs 4자리(한국어) 끊어 읽기 비교
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          영어는 0이 3개마다(Thousand·Million·Billion), 한국어는 4개마다(만·억·조) 단위가 바뀝니다.
                        </p>
                      </div>

                      <div className="space-y-4">
                        <div>
                          <div className="text-xs font-semibold text-slate-500 mb-1.5">
                            영어 3자리 묶음 (쉼표 기준)
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {engBlocks.map((b, i) => (
                              <div
                                key={`eng-${i}`}
                                className="px-3 py-2 bg-slate-100 rounded-lg text-center min-w-[76px]"
                              >
                                <div className="font-mono-num text-base font-bold text-slate-900">
                                  {b.digits}
                                </div>
                                <div className="text-[11px] font-medium text-slate-500">
                                  {b.label || 'Ones'}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div>
                          <div className="text-xs font-semibold text-blue-600 mb-1.5">
                            한국어 4자리 묶음 (만 · 억 · 조 기준)
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {korBlocks.map((b, i) => (
                              <div
                                key={`kor-${i}`}
                                className={`px-3 py-2 rounded-lg text-center min-w-[88px] border ${
                                  b.value > 0
                                    ? 'bg-blue-50 border-blue-200'
                                    : 'bg-slate-50 border-slate-200 opacity-60'
                                }`}
                              >
                                <div className="font-mono-num text-base font-bold text-slate-900">
                                  {b.digits}
                                </div>
                                <div className="text-[11px] font-bold text-blue-700">
                                  {b.label}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-600">
                  인식 가능한 숫자나 영어 단위를 입력해 주세요. (예: <span className="font-mono-num">12.5 million</span>, <span className="font-mono-num">3.4B</span>)
                </div>
              )}
            </div>
          )}

          {/* 2. CURRENCY */}
          {activeCategory === 'currency' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-semibold text-slate-500 mr-1">자주 쓰는 예시:</span>
                {[
                  { label: '50¢', amount: '50', scale: 0.01 as const },
                  { label: '$15', amount: '15', scale: 1 as const },
                  { label: '$100', amount: '100', scale: 1 as const },
                  { label: '$1,000', amount: '1000', scale: 1 as const },
                  { label: '$100K', amount: '100', scale: 1e3 as const },
                  { label: '$1M', amount: '1', scale: 1e6 as const },
                  { label: '$1B', amount: '1', scale: 1e9 as const },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setCurrencyAmount(preset.amount);
                      setCurrencyScale(preset.scale);
                    }}
                    className="px-2.5 py-1 text-xs font-mono-num font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-2">
                    {currencyScale === 0.01 ? '금액 (센트 ¢)' : '달러 금액 ($)'}
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={currencyAmount}
                    onChange={(e) => setCurrencyAmount(e.target.value)}
                    className="w-full px-4 py-3 text-lg font-mono-num bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-2">
                    단위 선택 (소액 ~ 큰 수)
                  </label>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-1 p-1 bg-slate-100 rounded-xl">
                    {[
                      { label: '¢ 센트', val: 0.01 as const },
                      { label: '$1', val: 1 as const },
                      { label: 'K (천)', val: 1e3 as const },
                      { label: 'M (백만)', val: 1e6 as const },
                      { label: 'B (십억)', val: 1e9 as const },
                      { label: 'T (조)', val: 1e12 as const },
                    ].map((s) => (
                      <button
                        key={s.label}
                        type="button"
                        onClick={() => setCurrencyScale(s.val)}
                        className={`py-2.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                          currencyScale === s.val
                            ? 'bg-white text-blue-600 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>
                <ExchangeRateInput
                  value={settings.usdToKrw}
                  onChange={(nextRate) => onUpdateSettings({ ...settings, usdToKrw: nextRate })}
                />
              </div>

              <div className="p-6 bg-slate-50 border border-slate-200 rounded-2xl">
                <div className="text-xs text-slate-500 font-mono-num">
                  {usdTotal > 0 && usdTotal < 1
                    ? `${Math.round(usdTotal * 100)}¢ ($${usdTotal.toFixed(2)})`
                    : `$${usdTotal.toLocaleString('en-US', { maximumFractionDigits: 2 })}${
                        usdTotal >= 1000 ? ` (${formatKoreanLargeNumber(usdTotal)} 달러)` : ''
                      }`}{' '}
                  × {settings.usdToKrw.toLocaleString('ko-KR')}원
                </div>
                <div className="font-display text-3xl sm:text-5xl font-bold text-blue-600 mt-1.5">
                  약 {formatKoreanLargeNumber(Math.round(krwTotal))}원
                </div>
                <div className="font-mono-num text-sm text-slate-500 mt-2">
                  정확한 계산: {Math.round(krwTotal).toLocaleString('ko-KR')}원
                </div>
              </div>
            </div>
          )}

          {/* 3. WEIGHT */}
          {activeCategory === 'weight' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-5 border border-slate-200 rounded-2xl space-y-4">
                <h3 className="font-display text-base font-bold text-slate-900">
                  파운드 (lb) ↔ 킬로그램 (kg)
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">파운드 (lb)</label>
                    <input
                      type="number"
                      value={lbVal}
                      onChange={(e) => setLbVal(e.target.value)}
                      className="w-full px-3.5 py-2.5 font-mono-num text-lg bg-slate-50 border border-slate-300 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">킬로그램 (kg)</label>
                    <input
                      type="number"
                      value={
                        lbVal === ''
                          ? ''
                          : Number(poundsToKg(parseFloat(lbVal) || 0).toFixed(2))
                      }
                      onChange={(e) => {
                        const kg = parseFloat(e.target.value);
                        setLbVal(Number.isNaN(kg) ? '' : Number(kgToPounds(kg).toFixed(1)).toString());
                      }}
                      className="w-full px-3.5 py-2.5 font-mono-num text-lg bg-blue-50/50 border border-blue-200 rounded-xl text-blue-700 font-bold"
                    />
                  </div>
                </div>
                <p className="text-xs text-slate-500">
                  수하물 기준 50 lb = 약 22.7 kg · 1 lb ≈ 0.454 kg
                </p>
              </div>

              <div className="p-5 border border-slate-200 rounded-2xl space-y-4">
                <h3 className="font-display text-base font-bold text-slate-900">
                  온스 (oz) ↔ 그램 (g)
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">온스 (oz)</label>
                    <input
                      type="number"
                      value={ozVal}
                      onChange={(e) => setOzVal(e.target.value)}
                      className="w-full px-3.5 py-2.5 font-mono-num text-lg bg-slate-50 border border-slate-300 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">그램 (g)</label>
                    <input
                      type="number"
                      value={
                        ozVal === ''
                          ? ''
                          : Math.round(ozToGrams(parseFloat(ozVal) || 0))
                      }
                      onChange={(e) => {
                        const g = parseFloat(e.target.value);
                        setOzVal(Number.isNaN(g) ? '' : Number(gramsToOz(g).toFixed(1)).toString());
                      }}
                      className="w-full px-3.5 py-2.5 font-mono-num text-lg bg-blue-50/50 border border-blue-200 rounded-xl text-blue-700 font-bold"
                    />
                  </div>
                </div>
                <p className="text-xs text-slate-500">
                  스테이크 8 oz ≈ 227 g · 16 oz = 1 lb (454 g)
                </p>
              </div>
            </div>
          )}

          {/* 4. DISTANCE */}
          {activeCategory === 'distance' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-5 border border-slate-200 rounded-2xl space-y-4">
                <h3 className="font-display text-base font-bold text-slate-900">
                  마일 (mile / mph) ↔ 킬로미터 (km / km/h)
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">마일 (mile)</label>
                    <input
                      type="number"
                      value={mileVal}
                      onChange={(e) => setMileVal(e.target.value)}
                      className="w-full px-3.5 py-2.5 font-mono-num text-lg bg-slate-50 border border-slate-300 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">킬로미터 (km)</label>
                    <input
                      type="number"
                      value={
                        mileVal === ''
                          ? ''
                          : Number(milesToKm(parseFloat(mileVal) || 0).toFixed(2))
                      }
                      onChange={(e) => {
                        const km = parseFloat(e.target.value);
                        setMileVal(Number.isNaN(km) ? '' : Number(kmToMiles(km).toFixed(1)).toString());
                      }}
                      className="w-full px-3.5 py-2.5 font-mono-num text-lg bg-blue-50/50 border border-blue-200 rounded-xl text-blue-700 font-bold"
                    />
                  </div>
                </div>
                <p className="text-xs text-slate-500">
                  1 mile ≈ 1.609 km · 고속도로 65 mph ≈ 105 km/h
                </p>
              </div>

              <div className="p-5 border border-slate-200 rounded-2xl space-y-4">
                <h3 className="font-display text-base font-bold text-slate-900">
                  야드 (yard) → 미터 (m)
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">야드 (yard)</label>
                    <input
                      type="number"
                      value={yardVal}
                      onChange={(e) => setYardVal(e.target.value)}
                      className="w-full px-3.5 py-2.5 font-mono-num text-lg bg-slate-50 border border-slate-300 rounded-xl"
                    />
                  </div>
                  <div className="px-3.5 py-2.5 bg-blue-50/50 border border-blue-200 rounded-xl">
                    <div className="text-xs text-slate-500">미터 (m)</div>
                    <div className="font-mono-num text-lg font-bold text-blue-700 mt-0.5">
                      {Number(yardsToMeters(parseFloat(yardVal) || 0).toFixed(1))} m
                    </div>
                  </div>
                </div>
                <p className="text-xs text-slate-500">
                  1 yard = 0.9144 m (야드에서 약 10% 빼면 미터)
                </p>
              </div>
            </div>
          )}

          {/* 5. HEIGHT */}
          {activeCategory === 'height' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-2">
                    피트 (ft)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="9"
                    value={feetVal}
                    onChange={(e) => handleFeetInchChange(e.target.value, inchVal)}
                    className="w-full px-4 py-3 text-lg font-mono-num bg-slate-50 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-2">
                    인치 (in)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="11"
                    value={inchVal}
                    onChange={(e) => handleFeetInchChange(feetVal, e.target.value)}
                    className="w-full px-4 py-3 text-lg font-mono-num bg-slate-50 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-blue-600 mb-2">
                    센티미터 (cm) 직접 수정 가능
                  </label>
                  <input
                    type="number"
                    value={cmVal}
                    onChange={(e) => handleCmChange(e.target.value)}
                    className="w-full px-4 py-3 text-lg font-mono-num font-bold text-blue-700 bg-blue-50/50 border border-blue-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex flex-wrap gap-2">
                {[
                  [5, 3],
                  [5, 5],
                  [5, 7],
                  [5, 9],
                  [5, 10],
                  [6, 0],
                  [6, 2],
                ].map(([f, i]) => (
                  <button
                    key={`${f}-${i}`}
                    type="button"
                    onClick={() => handleFeetInchChange(String(f), String(i))}
                    className="px-3 py-1.5 text-xs font-mono-num bg-white border border-slate-200 hover:border-blue-500 rounded-lg cursor-pointer"
                  >
                    {f}&apos;{i}&quot; ({Math.round(feetInchesToCm(f, i))}cm)
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 6. TEMPERATURE */}
          {activeCategory === 'temperature' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-2">
                    화씨 온도 (°F)
                  </label>
                  <input
                    type="number"
                    value={fahrVal}
                    onChange={(e) => setFahrVal(e.target.value)}
                    className="w-full px-4 py-3 text-2xl font-mono-num bg-slate-50 border border-slate-300 rounded-xl"
                  />
                  <input
                    type="range"
                    min="-10"
                    max="450"
                    value={Number.isFinite(fahrNum) ? Math.min(450, Math.max(-10, fahrNum)) : 77}
                    onChange={(e) => setFahrVal(e.target.value)}
                    className="w-full mt-3 accent-blue-600"
                  />
                  <div className="flex justify-between text-[11px] font-mono-num text-slate-400">
                    <span>-10°F</span>
                    <span>32°F(어는점)</span>
                    <span>98.6°F(체온)</span>
                    <span>212°F(끓는점)</span>
                    <span>450°F(오븐)</span>
                  </div>
                </div>

                <div className="p-6 bg-slate-50 border border-slate-200 rounded-2xl">
                  <div className="text-xs text-slate-500">섭씨 온도 (°C)</div>
                  <div className="font-display text-4xl font-bold text-blue-600 mt-1">
                    {celsiusNum !== null ? `${celsiusNum.toFixed(1)}°C` : '-'}
                  </div>
                  <div className="text-sm text-slate-700 font-medium mt-2">{tempFeelLabel}</div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {[32, 50, 68, 77, 98.6, 350, 400].map((presetF) => (
                      <button
                        key={presetF}
                        type="button"
                        onClick={() => setFahrVal(String(presetF))}
                        className="px-2.5 py-1 text-xs font-mono-num bg-white border border-slate-200 hover:border-blue-500 rounded-lg cursor-pointer"
                      >
                        {presetF}°F
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="text-xs text-slate-500">
                참고: 섭씨 → 화씨 공식은 <span className="font-mono-num">(°C × 1.8) + 32</span>입니다 (예: 25°C ={' '}
                {celsiusToFahrenheit(25).toFixed(0)}°F).
              </div>
            </div>
          )}

          {/* 7. VOLUME (RECOMMENDED EXTRA) */}
          {activeCategory === 'volume' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 border border-slate-200 rounded-xl space-y-2">
                <div className="text-xs font-semibold text-slate-600">갤런 (gal → L)</div>
                <input
                  type="number"
                  value={galVal}
                  onChange={(e) => setGalVal(e.target.value)}
                  className="w-full px-3 py-2 font-mono-num bg-slate-50 border border-slate-300 rounded-lg"
                />
                <div className="font-mono-num text-xl font-bold text-blue-600">
                  {gallonsToLiters(parseFloat(galVal) || 0).toFixed(2)} L
                </div>
                <div className="text-[11px] text-slate-500">주유소 · 큰 생수통</div>
              </div>

              <div className="p-4 border border-slate-200 rounded-xl space-y-2">
                <div className="text-xs font-semibold text-slate-600">액량 온스 (fl oz → mL)</div>
                <input
                  type="number"
                  value={flOzVal}
                  onChange={(e) => setFlOzVal(e.target.value)}
                  className="w-full px-3 py-2 font-mono-num bg-slate-50 border border-slate-300 rounded-lg"
                />
                <div className="font-mono-num text-xl font-bold text-blue-600">
                  {Math.round(flOzToMl(parseFloat(flOzVal) || 0))} mL
                </div>
                <div className="text-[11px] text-slate-500">카페 그란데 16 oz ≈ 473 mL</div>
              </div>

              <div className="p-4 border border-slate-200 rounded-xl space-y-2">
                <div className="text-xs font-semibold text-slate-600">미국 컵 (US cup → mL)</div>
                <input
                  type="number"
                  value={cupVal}
                  onChange={(e) => setCupVal(e.target.value)}
                  className="w-full px-3 py-2 font-mono-num bg-slate-50 border border-slate-300 rounded-lg"
                />
                <div className="font-mono-num text-xl font-bold text-blue-600">
                  {Math.round(cupsToMl(parseFloat(cupVal) || 0))} mL
                </div>
                <div className="text-[11px] text-slate-500">미국 레시피 1 cup ≈ 237 mL</div>
              </div>

              <div className="p-4 border border-slate-200 rounded-xl space-y-2">
                <div className="text-xs font-semibold text-slate-600">파인트 (pint → mL)</div>
                <input
                  type="number"
                  value={pintVal}
                  onChange={(e) => setPintVal(e.target.value)}
                  className="w-full px-3 py-2 font-mono-num bg-slate-50 border border-slate-300 rounded-lg"
                />
                <div className="font-mono-num text-xl font-bold text-blue-600">
                  {Math.round(pintsToMl(parseFloat(pintVal) || 0))} mL
                </div>
                <div className="text-[11px] text-slate-500">맥주 · 아이스크림 파인트</div>
              </div>
            </div>
          )}

          {/* 8. AREA (RECOMMENDED EXTRA) */}
          {activeCategory === 'area' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-5 border border-slate-200 rounded-2xl space-y-3">
                <h3 className="font-display text-base font-bold text-slate-900">
                  제곱피트 (sq ft) → 평 · ㎡
                </h3>
                <input
                  type="number"
                  value={sqftVal}
                  onChange={(e) => setSqftVal(e.target.value)}
                  className="w-full px-3.5 py-2.5 font-mono-num text-lg bg-slate-50 border border-slate-300 rounded-xl"
                />
                <div className="p-4 bg-blue-50/50 border border-blue-200 rounded-xl flex items-baseline justify-between">
                  <div>
                    <div className="text-xs text-slate-500">한국 평수</div>
                    <div className="font-mono-num text-2xl font-bold text-blue-700">
                      약 {sqFtToPyeong(parseFloat(sqftVal) || 0).toFixed(1)}평
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-slate-500">제곱미터</div>
                    <div className="font-mono-num text-lg font-semibold text-slate-800">
                      {sqFtToSqM(parseFloat(sqftVal) || 0).toFixed(1)} ㎡
                    </div>
                  </div>
                </div>
                <p className="text-xs text-slate-500">
                  암산 팁: 제곱피트 ÷ 35.6 = 평수 (1,000 sq ft ≈ 28평)
                </p>
              </div>

              <div className="p-5 border border-slate-200 rounded-2xl space-y-3">
                <h3 className="font-display text-base font-bold text-slate-900">
                  에이커 (acre) → 평 · ㎡
                </h3>
                <input
                  type="number"
                  value={acreVal}
                  onChange={(e) => setAcreVal(e.target.value)}
                  className="w-full px-3.5 py-2.5 font-mono-num text-lg bg-slate-50 border border-slate-300 rounded-xl"
                />
                <div className="p-4 bg-blue-50/50 border border-blue-200 rounded-xl flex items-baseline justify-between">
                  <div>
                    <div className="text-xs text-slate-500">한국 평수</div>
                    <div className="font-mono-num text-2xl font-bold text-blue-700">
                      약 {Math.round(acresToPyeong(parseFloat(acreVal) || 0)).toLocaleString('ko-KR')}평
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-slate-500">제곱미터</div>
                    <div className="font-mono-num text-lg font-semibold text-slate-800">
                      {Math.round(acresToSqM(parseFloat(acreVal) || 0)).toLocaleString('ko-KR')} ㎡
                    </div>
                  </div>
                </div>
                <p className="text-xs text-slate-500">
                  1 acre ≈ 4,047 ㎡ ≈ 1,224평 (축구장 절반보다 조금 큰 넓이)
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
