import { useEffect, useState } from 'react';

interface ExchangeRateInputProps {
  value: number;
  onChange: (nextRate: number) => void;
  compact?: boolean;
}

const RATE_PRESETS = [1350, 1400, 1450];

export function ExchangeRateInput({ value, onChange, compact = false }: ExchangeRateInputProps) {
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const handleInputChange = (raw: string) => {
    setDraft(raw);
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed >= 100 && parsed <= 10000) {
      onChange(Math.round(parsed));
    }
  };

  const handleBlur = () => {
    const parsed = Number(draft);
    if (!Number.isFinite(parsed) || parsed < 100) {
      setDraft(String(value));
    } else {
      const clamped = Math.min(10000, Math.max(100, Math.round(parsed)));
      setDraft(String(clamped));
      onChange(clamped);
    }
  };

  if (compact) {
    return (
      <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
        <label htmlFor="compact-usd-rate" className="text-xs font-semibold text-slate-600 whitespace-nowrap">
          적용 환율 (1 USD =)
        </label>
        <div className="inline-flex items-center">
          <input
            id="compact-usd-rate"
            type="number"
            min={100}
            max={10000}
            step={10}
            value={draft}
            onChange={(e) => handleInputChange(e.target.value)}
            onBlur={handleBlur}
            className="w-24 px-2.5 py-1 text-sm font-mono-num font-bold text-slate-900 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
          />
          <span className="ml-1.5 text-xs font-medium text-slate-600">원</span>
        </div>
        <div className="flex items-center gap-1">
          {RATE_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => onChange(preset)}
              className={`px-2 py-1 text-[11px] font-mono-num rounded border transition-colors cursor-pointer ${
                value === preset
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
              }`}
            >
              {preset.toLocaleString('ko-KR')}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      <label htmlFor="full-usd-rate" className="block text-xs font-semibold text-slate-600 mb-2">
        기준 환율 직접 입력 (1 USD = 원)
      </label>
      <div className="flex items-center gap-2">
        <input
          id="full-usd-rate"
          type="number"
          min={100}
          max={10000}
          step={10}
          value={draft}
          onChange={(e) => handleInputChange(e.target.value)}
          onBlur={handleBlur}
          className="w-full px-4 py-3 text-lg font-mono-num bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
        />
      </div>
      <div className="mt-2 flex items-center gap-1.5">
        {RATE_PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => onChange(preset)}
            className={`px-2.5 py-1 text-[11px] font-mono-num rounded-md border transition-colors cursor-pointer ${
              value === preset
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
            }`}
          >
            {preset.toLocaleString('ko-KR')}원
          </button>
        ))}
      </div>
    </div>
  );
}
