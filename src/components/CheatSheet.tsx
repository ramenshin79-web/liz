import { Play } from 'lucide-react';
import { CategoryId } from '../types/quiz';

interface CheatSheetProps {
  onPracticeCategory: (cat: CategoryId) => void;
}

const LARGE_NUMBER_TABLE = [
  { eng: '1 thousand (1K)', zeros: '1,000', kor: '1천', tip: '천 단위' },
  { eng: '10 thousand (10K)', zeros: '10,000', kor: '1만', tip: '한국어 만의 시작' },
  { eng: '100 thousand (100K)', zeros: '100,000', kor: '10만', tip: 'K에 0 하나 빼고 만' },
  { eng: '1 million (1M)', zeros: '1,000,000', kor: '100만', tip: 'M 숫자 × 100만' },
  { eng: '10 million (10M)', zeros: '10,000,000', kor: '1,000만', tip: '1천만' },
  { eng: '100 million (100M)', zeros: '100,000,000', kor: '1억', tip: '억의 시작 = 100M' },
  { eng: '1 billion (1B)', zeros: '1,000,000,000', kor: '10억', tip: 'B 숫자 × 10억' },
  { eng: '100 billion (100B)', zeros: '100,000,000,000', kor: '1,000억', tip: '1천억' },
  { eng: '1 trillion (1T)', zeros: '1,000,000,000,000', kor: '1조', tip: 'T 숫자 × 1조' },
];

export function CheatSheet({ onPracticeCategory }: CheatSheetProps) {
  return (
    <div className="space-y-8">
      {/* Large Number Master Table */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              영어 큰 수 &amp; 미국 단위 치트시트
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              핵심 기준점 몇 개만 외워두면 뉴스·유튜브·해외 직구 숫자가 1초 만에 읽힙니다.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onPracticeCategory('large_number')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>큰 수 퀴즈 바로 풀기</span>
          </button>
        </div>

        {/* 3-second mental math formula strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
            <div className="text-xs font-semibold text-blue-600">공식 1 · Million (M)</div>
            <div className="font-display text-lg font-bold text-slate-900 mt-1">
              숫자에 0 두 개 붙이고 &lsquo;만&rsquo;
            </div>
            <p className="text-xs text-slate-600 mt-1 font-mono-num">
              3.5M → 350만 · 45M → 4,500만
            </p>
          </div>
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
            <div className="text-xs font-semibold text-blue-600">공식 2 · Billion (B)</div>
            <div className="font-display text-lg font-bold text-slate-900 mt-1">
              숫자에 0 한 개 붙이고 &lsquo;억&rsquo;
            </div>
            <p className="text-xs text-slate-600 mt-1 font-mono-num">
              2.4B → 24억 · 15B → 150억
            </p>
          </div>
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
            <div className="text-xs font-semibold text-blue-600">공식 3 · Trillion (T)</div>
            <div className="font-display text-lg font-bold text-slate-900 mt-1">
              숫자 그대로 &lsquo;조&rsquo;
            </div>
            <p className="text-xs text-slate-600 mt-1 font-mono-num">
              1.5T → 1조 5,000억 · 3T → 3조
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="py-3 pr-4">영어 표기</th>
                <th className="py-3 px-4">아라비아 숫자</th>
                <th className="py-3 px-4">한국어 읽기</th>
                <th className="py-3 pl-4">암기 포인트</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {LARGE_NUMBER_TABLE.map((row) => (
                <tr key={row.eng} className="hover:bg-slate-50/70">
                  <td className="py-3 pr-4 font-mono-num font-semibold text-slate-900 whitespace-nowrap">
                    {row.eng}
                  </td>
                  <td className="py-3 px-4 font-mono-num text-slate-500 whitespace-nowrap">
                    {row.zeros}
                  </td>
                  <td className="py-3 px-4 font-display font-bold text-blue-600 whitespace-nowrap">
                    {row.kor}
                  </td>
                  <td className="py-3 pl-4 text-xs text-slate-600">{row.tip}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Requested 5 Core Units + Recommended Extra Units */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {/* Currency */}
        <article className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">1. 화폐 단위 · Currency</div>
            <h2 className="font-display text-lg font-bold text-slate-900 mt-1">
              일상 소액 ~ 큰 돈 감각 (1,400원 기준)
            </h2>
            <ul className="mt-4 space-y-1.5 text-xs text-slate-600 font-mono-num">
              <li className="flex justify-between"><span>50¢ (센트 · 잔돈)</span><span className="font-semibold text-slate-900">약 700원</span></li>
              <li className="flex justify-between"><span>$1 · $10 (지폐)</span><span className="font-semibold text-slate-900">약 1,400원 · 1만 4,000원</span></li>
              <li className="flex justify-between"><span>$100 · $1,000</span><span className="font-semibold text-slate-900">약 14만 원 · 140만 원</span></li>
              <li className="flex justify-between pt-1.5 border-t border-slate-100"><span>$100K (연봉)</span><span className="font-semibold text-slate-900">약 1억 4,000만 원</span></li>
              <li className="flex justify-between"><span>$1M (백만 불)</span><span className="font-semibold text-slate-900">약 14억 원</span></li>
              <li className="flex justify-between"><span>$1B (유니콘)</span><span className="font-semibold text-slate-900">약 1조 4,000억 원</span></li>
            </ul>
          </div>
          <button
            type="button"
            onClick={() => onPracticeCategory('currency')}
            className="mt-5 w-full py-2 text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
          >
            화폐 단위 퀴즈 풀기
          </button>
        </article>

        {/* Weight */}
        <article className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">2. 무게 · Weight</div>
            <h2 className="font-display text-lg font-bold text-slate-900 mt-1">
              파운드(lb) &amp; 온스(oz) 암산법
            </h2>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              파운드는 절반(÷2)을 나눈 뒤 10%를 빼면 kg에 거의 일치합니다. 온스는 ×30g으로 어림잡으세요.
            </p>
            <ul className="mt-3 space-y-1.5 text-xs text-slate-600 font-mono-num">
              <li className="flex justify-between"><span>1 lb (16 oz)</span><span className="font-semibold text-slate-900">454 g (0.45 kg)</span></li>
              <li className="flex justify-between"><span>50 lb (위탁수하물)</span><span className="font-semibold text-slate-900">22.7 kg</span></li>
              <li className="flex justify-between"><span>8 oz (스테이크)</span><span className="font-semibold text-slate-900">227 g</span></li>
            </ul>
          </div>
          <button
            type="button"
            onClick={() => onPracticeCategory('weight')}
            className="mt-5 w-full py-2 text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
          >
            무게 퀴즈 풀기
          </button>
        </article>

        {/* Distance */}
        <article className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">3. 거리·속도 · Distance</div>
            <h2 className="font-display text-lg font-bold text-slate-900 mt-1">
              마일(mile) &amp; 야드(yard)
            </h2>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              마일에는 1.6을 곱하고, 야드에서는 약 10%를 빼면 미터가 됩니다.
            </p>
            <ul className="mt-3 space-y-1.5 text-xs text-slate-600 font-mono-num">
              <li className="flex justify-between"><span>1 mile</span><span className="font-semibold text-slate-900">1.61 km</span></li>
              <li className="flex justify-between"><span>26.2 miles (마라톤)</span><span className="font-semibold text-slate-900">42.195 km</span></li>
              <li className="flex justify-between"><span>65 mph (고속도로)</span><span className="font-semibold text-slate-900">105 km/h</span></li>
            </ul>
          </div>
          <button
            type="button"
            onClick={() => onPracticeCategory('distance')}
            className="mt-5 w-full py-2 text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
          >
            거리·속도 퀴즈 풀기
          </button>
        </article>

        {/* Height */}
        <article className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">4. 키 · Height</div>
            <h2 className="font-display text-lg font-bold text-slate-900 mt-1">
              피트·인치 기준점 암기
            </h2>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              1피트 = 30.5cm, 1인치 = 2.54cm입니다. 핵심 기준 4개만 외우면 앞뒤 계산이 쉽습니다.
            </p>
            <ul className="mt-3 space-y-1.5 text-xs text-slate-600 font-mono-num">
              <li className="flex justify-between"><span>5&apos;3&quot; (여성 평균)</span><span className="font-semibold text-slate-900">160 cm</span></li>
              <li className="flex justify-between"><span>5&apos;7&quot;</span><span className="font-semibold text-slate-900">170 cm</span></li>
              <li className="flex justify-between"><span>5&apos;10&quot;</span><span className="font-semibold text-slate-900">178 cm</span></li>
              <li className="flex justify-between"><span>6&apos;0&quot; (장신 기준)</span><span className="font-semibold text-slate-900">183 cm</span></li>
            </ul>
          </div>
          <button
            type="button"
            onClick={() => onPracticeCategory('height')}
            className="mt-5 w-full py-2 text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
          >
            키(신장) 퀴즈 풀기
          </button>
        </article>

        {/* Temperature */}
        <article className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">5. 기온 · Temperature</div>
            <h2 className="font-display text-lg font-bold text-slate-900 mt-1">
              화씨(°F) → 섭씨(°C) 3초 어림
            </h2>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              정확한 공식은 (°F - 32) × 5/9이지만, 빠르게는 <strong>(화씨 - 30) ÷ 2</strong>로 어림잡으세요.
            </p>
            <ul className="mt-3 space-y-1.5 text-xs text-slate-600 font-mono-num">
              <li className="flex justify-between"><span>32°F (어는점)</span><span className="font-semibold text-slate-900">0°C</span></li>
              <li className="flex justify-between"><span>68°F (봄·실내)</span><span className="font-semibold text-slate-900">20°C</span></li>
              <li className="flex justify-between"><span>86°F (더운 여름)</span><span className="font-semibold text-slate-900">30°C</span></li>
              <li className="flex justify-between"><span>98.6°F (정상 체온)</span><span className="font-semibold text-slate-900">37°C</span></li>
            </ul>
          </div>
          <button
            type="button"
            onClick={() => onPracticeCategory('temperature')}
            className="mt-5 w-full py-2 text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
          >
            기온 퀴즈 풀기
          </button>
        </article>

        {/* Recommended Extras: Volume & Area */}
        <article className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="text-xs font-medium text-blue-600">추천 추가 단위 · 일상 실전</div>
            <h2 className="font-display text-lg font-bold text-slate-900 mt-1">
              이외에 꼭 알아둘 미국 단위들
            </h2>
            <ul className="mt-3 space-y-2 text-xs text-slate-600">
              <li>
                <strong className="text-slate-900">부피·요리 (gal, fl oz, cup):</strong> 주유소 1갤런(3.8L), 카페 벤티 20 fl oz(591mL), 미국 1컵(237mL)
              </li>
              <li>
                <strong className="text-slate-900">넓이·평수 (sq ft, acre):</strong> 제곱피트 ÷ 35.6 = 평수 (1,000 sq ft ≈ 28평)
              </li>
              <li>
                <strong className="text-slate-900">연비·공기압 (MPG, PSI):</strong> 30 MPG ≈ 12.8 km/L · 타이어 35 PSI ≈ 241 kPa
              </li>
              <li>
                <strong className="text-slate-900">관용 수량·날짜:</strong> a dozen(12), a couple(2), MM/DD/YYYY(월/일/년 순서)
              </li>
            </ul>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onPracticeCategory('volume')}
              className="py-2 text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
            >
              부피 퀴즈 풀기
            </button>
            <button
              type="button"
              onClick={() => onPracticeCategory('area')}
              className="py-2 text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
            >
              넓이·평수 퀴즈
            </button>
          </div>
        </article>
      </section>
    </div>
  );
}
