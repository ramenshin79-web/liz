import { useState } from 'react';
import {
  acresToPyeong,
  acresToSqM,
  cmToFeetInches,
  fahrenheitToCelsius,
  feetInchesToCm,
  formatKoreanLargeNumber,
  kgToPounds,
  milesToKm,
  poundsToKg,
  sqFtToPyeong,
  sqFtToSqM,
} from '../../utils/numberConverter';

/* ============================================================================
 * 1. LARGE NUMBER: 3-Digit (English) vs 4-Digit (Korean) Structural Diagram
 * ========================================================================== */
const LARGE_MILESTONES = [
  { exp: 3, eng: '1K (1 Thousand)', kor: '1천', value: 1e3 },
  { exp: 4, eng: '10K (10 Thousand)', kor: '1만', value: 1e4 },
  { exp: 5, eng: '100K (100 Thousand)', kor: '10만', value: 1e5 },
  { exp: 6, eng: '1M (1 Million)', kor: '100만', value: 1e6 },
  { exp: 7, eng: '10M (10 Million)', kor: '1,000만', value: 1e7 },
  { exp: 8, eng: '100M (100 Million)', kor: '1억', value: 1e8 },
  { exp: 9, eng: '1B (1 Billion)', kor: '10억', value: 1e9 },
  { exp: 10, eng: '10B (10 Billion)', kor: '100억', value: 1e10 },
  { exp: 11, eng: '100B (100 Billion)', kor: '1,000억', value: 1e11 },
  { exp: 12, eng: '1T (1 Trillion)', kor: '1조', value: 1e12 },
];

export function LargeNumberGraphic() {
  const [selectedExp, setSelectedExp] = useState(9); // 1B default
  const active = LARGE_MILESTONES.find((m) => m.exp === selectedExp) ?? LARGE_MILESTONES[6];

  // SVG coordinate helper: exp 3..12 mapped cleanly to x: 56..684
  const xForExp = (exp: number) => 56 + ((exp - 3) / 9) * 628;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-1.5">
        {LARGE_MILESTONES.map((m) => {
          const isSelected = m.exp === selectedExp;
          return (
            <button
              key={m.exp}
              type="button"
              onClick={() => setSelectedExp(m.exp)}
              className={`px-3 py-1.5 text-xs font-mono-num font-semibold rounded-lg border transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
              }`}
            >
              10^{m.exp} · {m.kor}
            </button>
          );
        })}
      </div>

      <div className="bg-[#FAFBFD] border border-slate-200 rounded-2xl p-4 sm:p-6 overflow-x-auto">
        <svg
          viewBox="0 0 740 250"
          className="w-full min-w-[600px] h-auto select-none"
          role="img"
          aria-label="영어 3자리 단위와 한국어 4자리 단위 비교 다이어그램"
        >
          {/* Subtle architectural grid lines */}
          {LARGE_MILESTONES.map((m) => {
            const x = xForExp(m.exp);
            const isSelected = m.exp === selectedExp;
            return (
              <g key={m.exp}>
                <line
                  x1={x}
                  y1={34}
                  x2={x}
                  y2={212}
                  stroke={isSelected ? '#2563EB' : '#E2E8F0'}
                  strokeWidth={isSelected ? 1.5 : 1}
                  strokeDasharray={isSelected ? undefined : '3 3'}
                />
              </g>
            );
          })}

          {/* Track 1: English 3-digit grid */}
          <text x="16" y="54" className="fill-slate-400 text-[10px] font-semibold">
            ENG (3자리)
          </text>
          <line x1="56" y1="74" x2="684" y2="74" stroke="#94A3B8" strokeWidth="1.5" />

          {[
            { exp: 3, label: 'Thousand', sub: '10³' },
            { exp: 6, label: 'Million', sub: '10⁶' },
            { exp: 9, label: 'Billion', sub: '10⁹' },
            { exp: 12, label: 'Trillion', sub: '10¹²' },
          ].map((node) => {
            const x = xForExp(node.exp);
            return (
              <g key={node.exp}>
                <rect
                  x={x - 32}
                  y={42}
                  width={64}
                  height={24}
                  rx={4}
                  fill="#FFFFFF"
                  stroke="#94A3B8"
                  strokeWidth={1}
                />
                <text
                  x={x}
                  y={57}
                  textAnchor="middle"
                  className="fill-slate-800 text-[10px] font-semibold"
                >
                  {node.label}
                </text>
                <circle cx={x} cy={74} r={4.5} fill="#0F172A" />
              </g>
            );
          })}

          {/* Track 2: Korean 4-digit grid */}
          <text x="16" y="170" className="fill-blue-600 text-[10px] font-semibold">
            KOR (4자리)
          </text>
          <line x1="56" y1="150" x2="684" y2="150" stroke="#2563EB" strokeWidth="1.5" />

          {[
            { exp: 4, label: '만', sub: '10⁴' },
            { exp: 8, label: '억', sub: '10⁸' },
            { exp: 12, label: '조', sub: '10¹²' },
          ].map((node) => {
            const x = xForExp(node.exp);
            return (
              <g key={node.exp}>
                <circle cx={x} cy={150} r={5} fill="#2563EB" />
                <rect
                  x={x - 24}
                  y={162}
                  width={48}
                  height={24}
                  rx={4}
                  fill="#EFF6FF"
                  stroke="#2563EB"
                  strokeWidth={1}
                />
                <text
                  x={x}
                  y={178}
                  textAnchor="middle"
                  className="fill-blue-700 text-[11px] font-bold"
                >
                  {node.label}
                </text>
              </g>
            );
          })}

          {/* Offset Bridge Callouts between the two tracks */}
          <line x1={xForExp(6)} y1={78} x2={xForExp(4)} y2={145} stroke="#CBD5E1" strokeWidth="1" />
          <line x1={xForExp(9)} y1={78} x2={xForExp(8)} y2={145} stroke="#CBD5E1" strokeWidth="1" />
          <line
            x1={xForExp(12)}
            y1={78}
            x2={xForExp(12)}
            y2={145}
            stroke="#2563EB"
            strokeWidth="1.5"
          />

          {/* Active Milestone Indicator */}
          {(() => {
            const ax = xForExp(active.exp);
            return (
              <g>
                <circle cx={ax} cy={112} r={6} fill="#2563EB" />
                <circle cx={ax} cy={112} r={11} fill="none" stroke="#2563EB" strokeWidth="1" opacity="0.4" />
                <rect
                  x={Math.min(545, Math.max(56, ax - 90))}
                  y={202}
                  width={180}
                  height={34}
                  rx={6}
                  fill="#0F172A"
                />
                <text
                  x={Math.min(635, Math.max(146, ax))}
                  y={223}
                  textAnchor="middle"
                  className="fill-white text-[11px] font-semibold"
                >
                  {active.eng} = {active.kor}
                </text>
              </g>
            );
          })()}

          {/* Bottom baseline exponents */}
          {LARGE_MILESTONES.map((m) => (
            <text
              key={`lbl-${m.exp}`}
              x={xForExp(m.exp)}
              y={26}
              textAnchor="middle"
              className={`text-[10px] font-mono ${
                m.exp === selectedExp ? 'fill-blue-600 font-bold' : 'fill-slate-400'
              }`}
            >
              10^{m.exp}
            </text>
          ))}
        </svg>
      </div>

      {/* Architectural summary readout */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 bg-white border border-slate-200 rounded-xl">
          <div className="text-xs text-slate-500">선택된 영어 단위</div>
          <div className="font-display text-lg font-bold text-slate-900 mt-0.5">{active.eng}</div>
        </div>
        <div className="p-4 bg-white border border-slate-200 rounded-xl">
          <div className="text-xs text-slate-500">한국어 수감각</div>
          <div className="font-display text-lg font-bold text-blue-600 mt-0.5">{active.kor}</div>
        </div>
        <div className="p-4 bg-white border border-slate-200 rounded-xl">
          <div className="text-xs text-slate-500">아라비아 표기</div>
          <div className="font-mono-num text-sm font-semibold text-slate-800 mt-1">
            {active.value.toLocaleString('en-US')}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. CURRENCY: Proportional Scale & Asset Architecture
 * ========================================================================== */
const CURRENCY_SMALL_TIERS = [
  { label: '50¢', usd: 0.5, desc: '동전 잔돈 · 소액 팁', bars: 1 },
  { label: '$5', usd: 5, desc: '카페 커피 · 간단한 간식', bars: 2 },
  { label: '$20', usd: 20, desc: '외식 한 끼 · 택시비', bars: 3 },
  { label: '$100', usd: 100, desc: '100달러 지폐 · 장보기', bars: 4 },
  { label: '$1,000', usd: 1_000, desc: '노트북 · 항공권 · 월세', bars: 5 },
];

const CURRENCY_LARGE_TIERS = [
  { label: '$100K', usd: 100_000, desc: '미국 시니어 평균 연봉 구간', bars: 1 },
  { label: '$1M', usd: 1_000_000, desc: '서울 핵심지 아파트 1채 규모', bars: 2 },
  { label: '$10M', usd: 10_000_000, desc: '중소형 빌딩 · 시리즈A 투자', bars: 3 },
  { label: '$100M', usd: 100_000_000, desc: '중견 상장사 시가총액 구간', bars: 4 },
  { label: '$1B', usd: 1_000_000_000, desc: '유니콘 스타트업 기업가치', bars: 5 },
];

export function CurrencyGraphic({ usdToKrw }: { usdToKrw: number }) {
  const [scaleMode, setScaleMode] = useState<'small' | 'large'>('small');
  const [selectedIdx, setSelectedIdx] = useState(2); // $20 or $10M default
  const tiers = scaleMode === 'small' ? CURRENCY_SMALL_TIERS : CURRENCY_LARGE_TIERS;
  const tier = tiers[selectedIdx] ?? tiers[0];
  const krw = Math.round(tier.usd * usdToKrw);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 bg-slate-100 rounded-xl">
          <button
            type="button"
            onClick={() => {
              setScaleMode('small');
              setSelectedIdx(2);
            }}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              scaleMode === 'small'
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            일상 소액 (50¢ ~ $1,000)
          </button>
          <button
            type="button"
            onClick={() => {
              setScaleMode('large');
              setSelectedIdx(1);
            }}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              scaleMode === 'large'
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            뉴스 · 사업 ($100K ~ $1B)
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {tiers.map((t, idx) => (
            <button
              key={t.label}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              className={`px-3.5 py-1.5 text-xs font-mono-num font-semibold rounded-lg border transition-colors cursor-pointer ${
                selectedIdx === idx
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-[#FAFBFD] border border-slate-200 rounded-2xl p-4 sm:p-6">
        <svg
          viewBox="0 0 720 230"
          className="w-full h-auto select-none"
          role="img"
          aria-label="달러 화폐 규모별 원화 환산 건축 스케일 다이어그램"
        >
          {/* Baseline horizon */}
          <line x1="40" y1="184" x2="680" y2="184" stroke="#94A3B8" strokeWidth="1" />

          {tiers.map((t, idx) => {
            const x = 72 + idx * 124;
            const heights = [30, 56, 88, 122, 152];
            const h = heights[idx];
            const y = 184 - h;
            const active = idx === selectedIdx;
            const krwLabel = formatKoreanLargeNumber(Math.round(t.usd * usdToKrw));

            return (
              <g
                key={t.label}
                onClick={() => setSelectedIdx(idx)}
                className="cursor-pointer"
              >
                {/* Architectural monolith column */}
                <rect
                  x={x}
                  y={y}
                  width={76}
                  height={h}
                  rx={2}
                  fill={active ? '#EFF6FF' : '#FFFFFF'}
                  stroke={active ? '#2563EB' : '#CBD5E1'}
                  strokeWidth={active ? 2 : 1}
                />
                {/* Fine architectural interior floor lines */}
                {Array.from({ length: idx + 1 }).map((_, lineIdx) => {
                  const ly = y + ((lineIdx + 1) * h) / (idx + 2);
                  return (
                    <line
                      key={lineIdx}
                      x1={x + 10}
                      y1={ly}
                      x2={x + 66}
                      y2={ly}
                      stroke={active ? '#93C5FD' : '#E2E8F0'}
                      strokeWidth="1"
                    />
                  );
                })}
                <text
                  x={x + 38}
                  y={y - 10}
                  textAnchor="middle"
                  className={`text-[11px] font-mono font-bold ${
                    active ? 'fill-blue-600' : 'fill-slate-600'
                  }`}
                >
                  {t.label}
                </text>
                <text
                  x={x + 38}
                  y={204}
                  textAnchor="middle"
                  className={`text-[11px] font-semibold ${
                    active ? 'fill-slate-900' : 'fill-slate-500'
                  }`}
                >
                  약 {krwLabel}원
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="p-4 bg-white border border-slate-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <span className="font-mono-num text-base font-bold text-slate-900">{tier.label}</span>
          <span className="mx-2 text-slate-300">·</span>
          <span className="font-display text-base font-bold text-blue-600">
            약 {formatKoreanLargeNumber(krw)}원
          </span>
        </div>
        <span className="text-xs text-slate-500">
          체감 규모: {tier.desc} (1달러 = {usdToKrw.toLocaleString('ko-KR')}원 기준)
        </span>
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. WEIGHT: Precision Balance & Mass Reference
 * ========================================================================== */
const WEIGHT_ANCHORS = [
  { lb: 0.5, label: '8 oz 스테이크 (227g)', shape: 'plate' as const },
  { lb: 3, label: '울트라북 노트북 (1.4kg)', shape: 'laptop' as const },
  { lb: 20, label: '기내용 캐리어 (9.1kg)', shape: 'carryon' as const },
  { lb: 50, label: '국제선 위탁수하물 (22.7kg)', shape: 'trunk' as const },
  { lb: 155, label: '성인 체중 예시 (70.3kg)', shape: 'barbell' as const },
];

export function WeightGraphic() {
  const [lb, setLb] = useState(50);
  const kg = poundsToKg(lb);
  const oz = lb * 16;

  // Map lb (0..200) to x (60..660)
  const clampedLb = Math.min(200, Math.max(0.5, lb));
  const pointerX = 60 + (clampedLb / 200) * 600;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {WEIGHT_ANCHORS.map((a) => (
          <button
            key={a.label}
            type="button"
            onClick={() => setLb(a.lb)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
              Math.abs(lb - a.lb) < 0.2
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
            }`}
          >
            {a.label}
          </button>
        ))}
      </div>

      <div className="bg-[#FAFBFD] border border-slate-200 rounded-2xl p-4 sm:p-6">
        <svg
          viewBox="0 0 720 200"
          className="w-full h-auto select-none"
          role="img"
          aria-label="파운드와 킬로그램 정밀 저울 비교 그래픽"
        >
          {/* Minimalist Precision Balance Beam */}
          <polygon points="360,152 346,178 374,178" fill="#0F172A" />
          <line x1="210" y1="152" x2="510" y2="152" stroke="#0F172A" strokeWidth="2" />

          {/* Left Weight Block (Imperial lb) */}
          <rect x="224" y="106" width="96" height="44" rx={4} fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.5" />
          <text x="272" y="126" textAnchor="middle" className="fill-slate-900 text-[13px] font-mono font-bold">
            {lb} lb
          </text>
          <text x="272" y="141" textAnchor="middle" className="fill-slate-500 text-[10px] font-mono">
            {Math.round(oz).toLocaleString('en-US')} oz
          </text>

          {/* Right Weight Block (Metric kg) */}
          <rect x="400" y="106" width="96" height="44" rx={4} fill="#EFF6FF" stroke="#2563EB" strokeWidth="1.5" />
          <text x="448" y="126" textAnchor="middle" className="fill-blue-700 text-[13px] font-mono font-bold">
            {kg.toFixed(1)} kg
          </text>
          <text x="448" y="141" textAnchor="middle" className="fill-blue-500 text-[10px] font-mono">
            {Math.round(kg * 1000).toLocaleString('ko-KR')} g
          </text>

          {/* Top Dual-Calibrated Linear Ruler (0 - 200 lb / 0 - 90.7 kg) */}
          <line x1="60" y1="52" x2="660" y2="52" stroke="#94A3B8" strokeWidth="1.5" />
          {[0, 25, 50, 75, 100, 125, 150, 175, 200].map((tickLb) => {
            const tx = 60 + (tickLb / 200) * 600;
            const tickKg = Math.round(poundsToKg(tickLb));
            return (
              <g key={tickLb}>
                <line x1={tx} y1={44} x2={tx} y2={60} stroke="#64748B" strokeWidth="1" />
                <text x={tx} y={36} textAnchor="middle" className="fill-slate-600 text-[10px] font-mono">
                  {tickLb}lb
                </text>
                <text x={tx} y={74} textAnchor="middle" className="fill-blue-600 text-[10px] font-mono">
                  {tickKg}kg
                </text>
              </g>
            );
          })}

          {/* Active Cursor */}
          <line x1={pointerX} y1={38} x2={pointerX} y2={66} stroke="#2563EB" strokeWidth="2.5" />
          <circle cx={pointerX} cy={52} r={4.5} fill="#2563EB" />
        </svg>

        <div className="mt-2">
          <input
            type="range"
            min="1"
            max="200"
            step="1"
            value={Math.round(lb)}
            onChange={(e) => setLb(Number(e.target.value))}
            aria-label="파운드 무게 조절 슬라이더"
            className="w-full accent-blue-600 cursor-pointer"
          />
        </div>
      </div>

      <div className="text-xs text-slate-600 flex flex-wrap justify-between gap-2">
        <span>암산 기준: 파운드(lb)를 2로 나눈 뒤 10%를 빼면 kg (예: {lb} ÷ 2 × 0.9 ≈ {(lb * 0.45).toFixed(1)} kg)</span>
        <span className="font-mono-num text-slate-500">1 kg = {kgToPounds(1).toFixed(2)} lb</span>
      </div>
    </div>
  );
}

/* ============================================================================
 * 4. DISTANCE & SPEED: Braun-Style Dual-Ring Speedometer & Distance Track
 * ========================================================================== */
const SPEED_PRESETS = [
  { mph: 25, label: '25 mph · 스쿨존/주택가' },
  { mph: 35, label: '35 mph · 시내 도로' },
  { mph: 55, label: '55 mph · 일반 국도' },
  { mph: 65, label: '65 mph · 고속도로' },
  { mph: 80, label: '80 mph · 주간고속도로' },
];

export function DistanceGraphic() {
  const [mph, setMph] = useState(65);
  const kmh = milesToKm(mph);

  // Dial angle from -125 deg (0 mph) to +125 deg (120 mph)
  const angle = -125 + (Math.min(120, Math.max(0, mph)) / 120) * 250;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {SPEED_PRESETS.map((p) => (
          <button
            key={p.mph}
            type="button"
            onClick={() => setMph(p.mph)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
              mph === p.mph
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="bg-[#FAFBFD] border border-slate-200 rounded-2xl p-4 sm:p-6">
        <svg
          viewBox="0 0 720 240"
          className="w-full h-auto select-none"
          role="img"
          aria-label="마일 속도계 및 거리 비교 그래픽"
        >
          {/* Left: Precision Dual-Scale Speedometer Dial */}
          <g transform="translate(170, 130)">
            <circle cx="0" cy="0" r="96" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
            <circle cx="0" cy="0" r="68" fill="none" stroke="#E2E8F0" strokeWidth="1" strokeDasharray="2 3" />

            {[0, 20, 40, 60, 80, 100, 120].map((tickMph) => {
              const deg = -125 + (tickMph / 120) * 250;
              const rad = ((deg - 90) * Math.PI) / 180;
              const x1 = Math.cos(rad) * 84;
              const y1 = Math.sin(rad) * 84;
              const x2 = Math.cos(rad) * 94;
              const y2 = Math.sin(rad) * 94;
              const lx = Math.cos(rad) * 74;
              const ly = Math.sin(rad) * 74;
              return (
                <g key={tickMph}>
                  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#475569" strokeWidth="1.5" />
                  <text
                    x={lx}
                    y={ly + 3}
                    textAnchor="middle"
                    className="fill-slate-600 text-[9px] font-mono font-semibold"
                  >
                    {tickMph}
                  </text>
                </g>
              );
            })}

            {/* Precision needle */}
            <g transform={`rotate(${angle})`}>
              <line x1="0" y1="12" x2="0" y2="-78" stroke="#2563EB" strokeWidth="2.5" strokeLinecap="round" />
            </g>
            <circle cx="0" cy="0" r="6" fill="#0F172A" />

            <text x="0" y="38" textAnchor="middle" className="fill-slate-900 text-[13px] font-mono font-bold">
              {mph} mph
            </text>
            <text x="0" y="54" textAnchor="middle" className="fill-blue-600 text-[12px] font-mono font-bold">
              {Math.round(kmh)} km/h
            </text>
          </g>

          {/* Right: Horizontal Distance Scale Bars */}
          <g transform="translate(320, 46)">
            <text x="0" y="0" className="fill-slate-900 text-[12px] font-bold">
              거리 체감 비교 (Distance Scale)
            </text>

            {/* 1 km vs 1 mile */}
            <text x="0" y="34" className="fill-slate-500 text-[10px] font-mono">
              1 km (기준)
            </text>
            <rect x="0" y="42" width="140" height="12" rx={2} fill="#CBD5E1" />

            <text x="0" y="76" className="fill-blue-600 text-[10px] font-mono font-bold">
              1 mile = 1.61 km (약 1.6배)
            </text>
            <rect x="0" y="84" width="225" height="12" rx={2} fill="#2563EB" />

            <text x="0" y="118" className="fill-slate-600 text-[10px] font-mono">
              100 yards = 91.4 m (미식축구 경기장)
            </text>
            <rect x="0" y="126" width="128" height="10" rx={2} fill="#0F172A" />

            <text x="0" y="162" className="fill-slate-500 text-[10px] font-mono">
              마라톤 풀코스: 26.2 miles = 42.195 km
            </text>
          </g>
        </svg>

        <div className="mt-2">
          <input
            type="range"
            min="5"
            max="120"
            step="5"
            value={mph}
            onChange={(e) => setMph(Number(e.target.value))}
            aria-label="속도 mph 조절 슬라이더"
            className="w-full accent-blue-600 cursor-pointer"
          />
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 5. HEIGHT: Architectural Stadiometer & Human Proportion Scale
 * ========================================================================== */
const HEIGHT_PRESETS = [
  { ft: 5, inc: 3, label: '5\'3" (160cm)' },
  { ft: 5, inc: 5, label: '5\'5" (165cm)' },
  { ft: 5, inc: 8, label: '5\'8" (173cm)' },
  { ft: 5, inc: 10, label: '5\'10" (178cm)' },
  { ft: 6, inc: 0, label: '6\'0" (183cm)' },
  { ft: 6, inc: 3, label: '6\'3" (191cm)' },
];

export function HeightGraphic() {
  const [cm, setCm] = useState(178);
  const { feet, inches } = cmToFeetInches(cm);

  // Map cm (150..200) to y (210 down to 30)
  const yForCm = (c: number) => 210 - ((c - 150) / 50) * 180;
  const currentY = yForCm(cm);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {HEIGHT_PRESETS.map((p) => {
          const presetCm = Math.round(feetInchesToCm(p.ft, p.inc));
          return (
            <button
              key={p.label}
              type="button"
              onClick={() => setCm(presetCm)}
              className={`px-3 py-1.5 text-xs font-mono-num font-semibold rounded-lg border transition-colors cursor-pointer ${
                Math.abs(cm - presetCm) <= 1
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      <div className="bg-[#FAFBFD] border border-slate-200 rounded-2xl p-4 sm:p-6">
        <svg
          viewBox="0 0 720 245"
          className="w-full h-auto select-none"
          role="img"
          aria-label="피트 인치와 센티미터 건축적 신장 비례 스케일"
        >
          {/* Left Vertical Axis: Feet / Inches */}
          <line x1="150" y1="24" x2="150" y2="216" stroke="#94A3B8" strokeWidth="1.5" />
          {[
            { f: 5, i: 0 },
            { f: 5, i: 3 },
            { f: 5, i: 6 },
            { f: 5, i: 9 },
            { f: 6, i: 0 },
            { f: 6, i: 3 },
            { f: 6, i: 6 },
          ].map((mark) => {
            const mCm = feetInchesToCm(mark.f, mark.i);
            const my = yForCm(mCm);
            return (
              <g key={`${mark.f}-${mark.i}`}>
                <line x1="142" y1={my} x2="150" y2={my} stroke="#475569" strokeWidth="1" />
                <text x="134" y={my + 3} textAnchor="end" className="fill-slate-600 text-[10px] font-mono">
                  {mark.f}&apos;{mark.i}&quot;
                </text>
              </g>
            );
          })}

          {/* Right Vertical Axis: Metric cm */}
          <line x1="570" y1="24" x2="570" y2="216" stroke="#94A3B8" strokeWidth="1.5" />
          {[150, 160, 170, 180, 190, 200].map((markCm) => {
            const my = yForCm(markCm);
            return (
              <g key={markCm}>
                <line x1="570" y1={my} x2="578" y2={my} stroke="#475569" strokeWidth="1" />
                <text x="586" y={my + 3} textAnchor="start" className="fill-slate-600 text-[10px] font-mono">
                  {markCm} cm
                </text>
                <line x1="150" y1={my} x2="570" y2={my} stroke="#F1F5F9" strokeWidth="1" />
              </g>
            );
          })}

          {/* Floor line */}
          <line x1="120" y1="216" x2="600" y2="216" stroke="#0F172A" strokeWidth="1.5" />

          {/* Minimalist Architectural Proportion Silhouette (scales cleanly from floor y=216 up to currentY) */}
          {(() => {
            const figureHeight = 216 - currentY;
            const headR = figureHeight * 0.068;
            const headCy = currentY + headR;
            const shoulderY = currentY + figureHeight * 0.19;
            const waistY = currentY + figureHeight * 0.48;
            const halfShoulder = figureHeight * 0.115;
            const halfWaist = figureHeight * 0.075;
            const cx = 360;

            return (
              <g>
                <circle
                  cx={cx}
                  cy={headCy}
                  r={headR}
                  fill="#EFF6FF"
                  stroke="#0F172A"
                  strokeWidth="1.5"
                />
                {/* Torso & legs architectural silhouette */}
                <path
                  d={`M ${cx - halfShoulder} ${shoulderY}
                      L ${cx + halfShoulder} ${shoulderY}
                      L ${cx + halfWaist} ${waistY}
                      L ${cx + halfWaist * 0.85} 216
                      L ${cx + 4} 216
                      L ${cx} ${waistY + 14}
                      L ${cx - 4} 216
                      L ${cx - halfWaist * 0.85} 216
                      L ${cx - halfWaist} ${waistY} Z`}
                  fill="#EFF6FF"
                  stroke="#0F172A"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
              </g>
            );
          })()}

          {/* Horizontal Laser Datum Line */}
          <line x1="150" y1={currentY} x2="570" y2={currentY} stroke="#2563EB" strokeWidth="2" />
          <rect x="292" y={currentY - 26} width="136" height="22" rx={4} fill="#0F172A" />
          <text x="360" y={currentY - 11} textAnchor="middle" className="fill-white text-[11px] font-mono font-bold">
            {feet}&apos;{inches}&quot; · {cm} cm
          </text>
        </svg>

        <div className="mt-2">
          <input
            type="range"
            min="152"
            max="198"
            step="1"
            value={cm}
            onChange={(e) => setCm(Number(e.target.value))}
            aria-label="키 cm 조절 슬라이더"
            className="w-full accent-blue-600 cursor-pointer"
          />
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 6. TEMPERATURE: Calibrated Thermal Column (°F ↔ °C)
 * ========================================================================== */
const TEMP_PRESETS = [
  { f: 32, label: '32°F · 어는점 (0°C)' },
  { f: 50, label: '50°F · 쌀쌀 (10°C)' },
  { f: 68, label: '68°F · 쾌적 (20°C)' },
  { f: 86, label: '86°F · 여름 (30°C)' },
  { f: 98.6, label: '98.6°F · 체온 (37°C)' },
  { f: 212, label: '212°F · 끓는점 (100°C)' },
  { f: 350, label: '350°F · 오븐 (177°C)' },
];

export function TemperatureGraphic() {
  const [fahr, setFahr] = useState(68);
  const celsius = fahrenheitToCelsius(fahr);

  // Map 0..400 °F to x (60..660)
  const xForF = (f: number) => 60 + (Math.min(400, Math.max(0, f)) / 400) * 600;
  const activeX = xForF(fahr);

  const barColor = celsius <= 5 ? '#3B82F6' : celsius <= 28 ? '#0F172A' : '#D97706';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {TEMP_PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => setFahr(p.f)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
              Math.abs(fahr - p.f) < 0.5
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="bg-[#FAFBFD] border border-slate-200 rounded-2xl p-4 sm:p-6">
        <svg
          viewBox="0 0 720 175"
          className="w-full h-auto select-none"
          role="img"
          aria-label="화씨와 섭씨 정밀 온도 컬럼 그래픽"
        >
          {/* Thermal Tube Track */}
          <rect x="60" y="76" width="600" height="18" rx={9} fill="#E2E8F0" />
          <rect x="60" y="76" width={Math.max(8, activeX - 60)} height="18" rx={9} fill={barColor} />

          {/* Datum ticks */}
          {[
            { f: 32, c: '0°C', note: '어는점' },
            { f: 68, c: '20°C', note: '실내' },
            { f: 98.6, c: '37°C', note: '체온' },
            { f: 212, c: '100°C', note: '끓는점' },
            { f: 350, c: '177°C', note: '오븐' },
          ].map((d) => {
            const dx = xForF(d.f);
            return (
              <g key={d.f}>
                <line x1={dx} y1={66} x2={dx} y2={104} stroke="#64748B" strokeWidth="1" />
                <text x={dx} y={56} textAnchor="middle" className="fill-slate-600 text-[10px] font-mono">
                  {d.f}°F
                </text>
                <text x={dx} y={122} textAnchor="middle" className="fill-blue-600 text-[10px] font-mono font-semibold">
                  {d.c}
                </text>
                <text x={dx} y={136} textAnchor="middle" className="fill-slate-400 text-[9px]">
                  {d.note}
                </text>
              </g>
            );
          })}

          {/* Active Indicator */}
          <circle cx={activeX} cy={85} r={8} fill="#FFFFFF" stroke={barColor} strokeWidth="3" />
          <rect
            x={Math.min(545, Math.max(60, activeX - 75))}
            y={10}
            width={150}
            height={26}
            rx={5}
            fill="#0F172A"
          />
          <text
            x={Math.min(620, Math.max(135, activeX))}
            y={27}
            textAnchor="middle"
            className="fill-white text-[11px] font-mono font-bold"
          >
            {fahr}°F = {celsius.toFixed(1)}°C
          </text>
        </svg>

        <div className="mt-2">
          <input
            type="range"
            min="0"
            max="400"
            step="1"
            value={Math.round(fahr)}
            onChange={(e) => setFahr(Number(e.target.value))}
            aria-label="화씨 온도 조절 슬라이더"
            className="w-full accent-blue-600 cursor-pointer"
          />
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 7. VOLUME: Architectural Vessel Cross-Section Comparison
 * ========================================================================== */
const VESSELS = [
  { id: 'kr_cup', name: '한국 1컵', eng: 'Metric Cup', ml: 200, w: 46, h: 48 },
  { id: 'us_cup', name: '미국 1컵', eng: '1 US Cup', ml: 237, w: 50, h: 56 },
  { id: 'can', name: '음료 캔', eng: '12 fl oz', ml: 355, w: 46, h: 76 },
  { id: 'pint', name: '그란데/파인트', eng: '16 fl oz · 1pt', ml: 473, w: 54, h: 96 },
  { id: 'venti', name: '벤티 사이즈', eng: '20 fl oz', ml: 591, w: 58, h: 114 },
  { id: 'gallon', name: '1 갤런 통', eng: '1 Gallon', ml: 3785, w: 96, h: 148 },
];

export function VolumeGraphic() {
  const [selectedId, setSelectedId] = useState('us_cup');
  const active = VESSELS.find((v) => v.id === selectedId) ?? VESSELS[1];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {VESSELS.map((v) => (
          <button
            key={v.id}
            type="button"
            onClick={() => setSelectedId(v.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
              v.id === selectedId
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
            }`}
          >
            {v.eng} ({v.ml}mL)
          </button>
        ))}
      </div>

      <div className="bg-[#FAFBFD] border border-slate-200 rounded-2xl p-4 sm:p-6 overflow-x-auto">
        <svg
          viewBox="0 0 720 220"
          className="w-full min-w-[580px] h-auto select-none"
          role="img"
          aria-label="부피 및 요리 계량 용기 단면 비교 다이어그램"
        >
          {/* Baseline shelf */}
          <line x1="36" y1="176" x2="684" y2="176" stroke="#94A3B8" strokeWidth="1.5" />

          {VESSELS.map((v, idx) => {
            const xCenters = [84, 184, 286, 394, 504, 622];
            const cx = xCenters[idx];
            const x = cx - v.w / 2;
            const y = 176 - v.h;
            const isSelected = v.id === selectedId;
            const fillH = v.h * 0.78;

            return (
              <g
                key={v.id}
                onClick={() => setSelectedId(v.id)}
                className="cursor-pointer"
              >
                {/* Vessel outline */}
                <rect
                  x={x}
                  y={y}
                  width={v.w}
                  height={v.h}
                  rx={3}
                  fill="#FFFFFF"
                  stroke={isSelected ? '#2563EB' : '#64748B'}
                  strokeWidth={isSelected ? 2 : 1.2}
                />
                {/* Liquid fill level */}
                <rect
                  x={x + 2}
                  y={176 - fillH}
                  width={v.w - 4}
                  height={fillH - 2}
                  rx={1.5}
                  fill={isSelected ? '#DBEAFE' : '#F1F5F9'}
                />
                <line
                  x1={x + 2}
                  y1={176 - fillH}
                  x2={x + v.w - 2}
                  y2={176 - fillH}
                  stroke={isSelected ? '#2563EB' : '#94A3B8'}
                  strokeWidth="1.2"
                />

                <text
                  x={cx}
                  y={y - 10}
                  textAnchor="middle"
                  className={`text-[10px] font-mono font-bold ${
                    isSelected ? 'fill-blue-600' : 'fill-slate-600'
                  }`}
                >
                  {v.ml >= 1000 ? `${(v.ml / 1000).toFixed(2)} L` : `${v.ml} mL`}
                </text>
                <text
                  x={cx}
                  y={195}
                  textAnchor="middle"
                  className={`text-[10px] font-semibold ${
                    isSelected ? 'fill-slate-900' : 'fill-slate-600'
                  }`}
                >
                  {v.name}
                </text>
                <text x={cx} y={209} textAnchor="middle" className="fill-slate-400 text-[9px] font-mono">
                  {v.eng}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="p-4 bg-white border border-slate-200 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-slate-900">
          선택됨: {active.name} ({active.eng}) ={' '}
          <span className="text-blue-600 font-mono-num">{active.ml.toLocaleString('ko-KR')} mL</span>
        </span>
        <span className="text-slate-500">
          주의: 미국 레시피의 1 Cup(237mL)은 한국 계량컵(200mL)보다 약 18% 더 큽니다.
        </span>
      </div>
    </div>
  );
}

/* ============================================================================
 * 8. AREA: Architectural Floor Plan Grid (sq ft / acre ↔ 평 / ㎡)
 * ========================================================================== */
const AREA_PRESETS = [
  { id: 'studio', label: '350 sq ft · 스튜디오', sqft: 350, rooms: 1 },
  { id: 'onebr', label: '850 sq ft · 1베드룸 아파트', sqft: 850, rooms: 2 },
  { id: 'twobr', label: '1,200 sq ft · 한국 34평형', sqft: 1200, rooms: 3 },
  { id: 'house', label: '2,500 sq ft · 미국 단독주택', sqft: 2500, rooms: 4 },
  { id: 'acre', label: '1 acre · 43,560 sq ft 대지', sqft: 43560, rooms: 0 },
];

export function AreaGraphic() {
  const [selectedId, setSelectedId] = useState('twobr');
  const active = AREA_PRESETS.find((p) => p.id === selectedId) ?? AREA_PRESETS[2];
  const pyeong = active.id === 'acre' ? acresToPyeong(1) : sqFtToPyeong(active.sqft);
  const sqm = active.id === 'acre' ? acresToSqM(1) : sqFtToSqM(active.sqft);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {AREA_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setSelectedId(p.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
              p.id === selectedId
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="bg-[#FAFBFD] border border-slate-200 rounded-2xl p-4 sm:p-6">
        <svg
          viewBox="0 0 720 220"
          className="w-full h-auto select-none"
          role="img"
          aria-label="제곱피트와 평수 건축 평면도 비례 다이어그램"
        >
          {/* Left: Reference 1 Pyeong Unit Module */}
          <g transform="translate(56, 46)">
            <text x="0" y="-12" className="fill-slate-600 text-[11px] font-semibold">
              기준 단위: 1평
            </text>
            <rect x="0" y="0" width="72" height="72" fill="#EFF6FF" stroke="#2563EB" strokeWidth="1.5" />
            <line x1="0" y1="36" x2="72" y2="36" stroke="#93C5FD" strokeDasharray="2 2" />
            <line x1="36" y1="0" x2="36" y2="72" stroke="#93C5FD" strokeDasharray="2 2" />
            <text x="36" y="92" textAnchor="middle" className="fill-slate-800 text-[11px] font-mono font-bold">
              3.3 ㎡
            </text>
            <text x="36" y="108" textAnchor="middle" className="fill-blue-600 text-[10px] font-mono">
              ≈ 35.6 sq ft
            </text>
          </g>

          {/* Architectural Blueprint Floor Plan */}
          <g transform="translate(220, 32)">
            {(() => {
              const widths: Record<string, number> = {
                studio: 120,
                onebr: 200,
                twobr: 260,
                house: 360,
                acre: 430,
              };
              const w = widths[active.id] ?? 260;
              const h = active.id === 'acre' ? 140 : 128;

              return (
                <g>
                  {/* Dimension line top */}
                  <line x1="0" y1="-10" x2={w} y2="-10" stroke="#475569" strokeWidth="1" />
                  <line x1="0" y1="-15" x2="0" y2="-5" stroke="#475569" strokeWidth="1" />
                  <line x1={w} y1="-15" x2={w} y2="-5" stroke="#475569" strokeWidth="1" />
                  <text x={w / 2} y="-16" textAnchor="middle" className="fill-slate-900 text-[11px] font-mono font-bold">
                    {active.sqft.toLocaleString('en-US')} sq ft ≈ {Math.round(pyeong).toLocaleString('ko-KR')}평 ({Math.round(sqm).toLocaleString('ko-KR')} ㎡)
                  </text>

                  {/* Main floorplan boundary */}
                  <rect x="0" y="0" width={w} height={h} fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />

                  {/* 1-Pyeong overlay grid */}
                  <rect x="8" y="8" width="24" height="24" fill="#EFF6FF" stroke="#2563EB" strokeWidth="1" />
                  <text x="20" y="23" textAnchor="middle" className="fill-blue-600 text-[8px] font-mono font-bold">
                    1평
                  </text>

                  {/* Room partitions */}
                  {active.rooms >= 2 && (
                    <line x1={w * 0.45} y1="0" x2={w * 0.45} y2={h} stroke="#94A3B8" strokeWidth="1.2" />
                  )}
                  {active.rooms >= 3 && (
                    <line x1={w * 0.45} y1={h * 0.52} x2={w} y2={h * 0.52} stroke="#94A3B8" strokeWidth="1.2" />
                  )}
                  {active.rooms >= 4 && (
                    <line x1={w * 0.72} y1="0" x2={w * 0.72} y2={h} stroke="#94A3B8" strokeWidth="1.2" />
                  )}

                  {active.id === 'acre' && (
                    <text x={w / 2} y={h / 2 + 4} textAnchor="middle" className="fill-slate-600 text-[12px] font-semibold">
                      축구장 면적의 약 56% · 1,224평 대지 규모
                    </text>
                  )}
                </g>
              );
            })()}
          </g>
        </svg>
      </div>

      <div className="p-4 bg-white border border-slate-200 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-slate-900">
          {active.label} →{' '}
          <span className="text-blue-600 font-mono-num">
            약 {Math.round(pyeong).toLocaleString('ko-KR')}평 ({Math.round(sqm).toLocaleString('ko-KR')} ㎡)
          </span>
        </span>
        <span className="text-slate-500">암산 기준: sq ft ÷ 35.6 = 한국 평수</span>
      </div>
    </div>
  );
}
