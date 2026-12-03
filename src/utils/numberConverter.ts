export interface KoreanUnitChunk {
  label: string;
  digits: string;
  value: number;
}

export interface EnglishGroupChunk {
  label: string;
  digits: string;
}

/**
 * Formats a non-negative integer or clean decimal into natural Korean large-number reading.
 * Examples:
 *  150000 -> "15만"
 *  3400000000 -> "34억"
 *  1250000000 -> "12억 5,000만"
 *  1200000000000 -> "1조 2,000억"
 */
export function formatKoreanLargeNumber(num: number): string {
  if (!Number.isFinite(num)) return '0';
  if (num === 0) return '0';

  const negative = num < 0;
  const abs = Math.abs(num);

  if (abs < 10000) {
    const formatted = Number.isInteger(abs)
      ? abs.toLocaleString('ko-KR')
      : Number(abs.toFixed(2)).toLocaleString('ko-KR');
    return negative ? `-${formatted}` : formatted;
  }

  const rounded = Math.round(abs);
  const units = [
    { name: '경', divisor: 1e16 },
    { name: '조', divisor: 1e12 },
    { name: '억', divisor: 1e8 },
    { name: '만', divisor: 1e4 },
  ];

  let remaining = rounded;
  const parts: string[] = [];

  for (const unit of units) {
    if (remaining >= unit.divisor) {
      const q = Math.floor(remaining / unit.divisor);
      remaining = remaining % unit.divisor;
      parts.push(`${q.toLocaleString('ko-KR')}${unit.name}`);
    }
  }

  if (remaining > 0) {
    parts.push(remaining.toLocaleString('ko-KR'));
  }

  const result = parts.join(' ');
  return negative ? `-${result}` : result;
}

/**
 * Splits a number into 4-digit Korean blocks (조, 억, 만, 일) for visual explanation.
 */
export function splitKoreanBlocks(num: number): KoreanUnitChunk[] {
  const rounded = Math.max(0, Math.round(Math.abs(num)));
  const str = String(rounded);
  const labels = ['일', '만', '억', '조', '경'];
  const chunks: KoreanUnitChunk[] = [];

  let i = str.length;
  let blockIdx = 0;
  while (i > 0) {
    const start = Math.max(0, i - 4);
    const slice = str.slice(start, i);
    chunks.unshift({
      label: labels[blockIdx] ?? '',
      digits: slice,
      value: Number(slice),
    });
    i = start;
    blockIdx++;
  }
  return chunks;
}

/**
 * Splits a number into 3-digit English blocks (Thousand, Million, Billion, Trillion).
 */
export function splitEnglishBlocks(num: number): EnglishGroupChunk[] {
  const rounded = Math.max(0, Math.round(Math.abs(num)));
  const str = String(rounded);
  const labels = ['', 'Thousand', 'Million', 'Billion', 'Trillion', 'Quadrillion'];
  const chunks: EnglishGroupChunk[] = [];

  let i = str.length;
  let blockIdx = 0;
  while (i > 0) {
    const start = Math.max(0, i - 3);
    const slice = str.slice(start, i);
    chunks.unshift({
      label: labels[blockIdx] ?? '',
      digits: slice,
    });
    i = start;
    blockIdx++;
  }
  return chunks;
}

const SMALL_WORDS: Record<string, number> = {
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
};

const SCALE_WORDS: Record<string, number> = {
  thousand: 1e3,
  k: 1e3,
  million: 1e6,
  m: 1e6,
  billion: 1e9,
  b: 1e9,
  trillion: 1e12,
  t: 1e12,
};

/**
 * Parses numeric strings, shorthand ("3.4B", "250M", "12.5 million"),
 * or spoken English phrases ("two hundred fifty million", "one point five billion").
 */
export function parseEnglishNumber(input: string): number | null {
  const cleaned = input
    .trim()
    .toLowerCase()
    .replace(/[$€£¥,]/g, '')
    .replace(/-/g, ' ')
    .replace(/\band\b/g, ' ')
    .trim();

  if (!cleaned) return null;

  // Direct numeric + optional suffix like "3.4 billion", "250m", "12.5 k"
  const compactMatch = cleaned.match(
    /^(\d+(?:\.\d+)?)\s*(thousand|million|billion|trillion|k|m|b|t)?$/
  );
  if (compactMatch) {
    const base = parseFloat(compactMatch[1]);
    const suffix = compactMatch[2];
    if (!Number.isFinite(base)) return null;
    if (!suffix) return base;
    return base * (SCALE_WORDS[suffix] ?? 1);
  }

  // Handle "point" decimals like "three point five billion"
  const tokens = cleaned.split(/\s+/).filter(Boolean);
  let total = 0;
  let current = 0;
  let inDecimal = false;
  let decimalFactor = 0.1;

  for (const token of tokens) {
    if (token === 'point') {
      inDecimal = true;
      decimalFactor = 0.1;
      continue;
    }

    if (/^\d+(\.\d+)?$/.test(token)) {
      current += parseFloat(token);
      inDecimal = false;
      continue;
    }

    if (token in SMALL_WORDS) {
      const val = SMALL_WORDS[token];
      if (inDecimal) {
        current += val * decimalFactor;
        decimalFactor /= 10;
      } else {
        current += val;
      }
      continue;
    }

    if (token === 'hundred') {
      current = (current === 0 ? 1 : current) * 100;
      inDecimal = false;
      continue;
    }

    if (token in SCALE_WORDS) {
      const scale = SCALE_WORDS[token];
      total += (current === 0 ? 1 : current) * scale;
      current = 0;
      inDecimal = false;
      continue;
    }

    // Unknown token
    return null;
  }

  const result = total + current;
  return Number.isFinite(result) ? result : null;
}

// Unit conversions
export const poundsToKg = (lb: number) => lb * 0.45359237;
export const kgToPounds = (kg: number) => kg / 0.45359237;
export const ozToGrams = (oz: number) => oz * 28.3495231;
export const gramsToOz = (g: number) => g / 28.3495231;

export const milesToKm = (miles: number) => miles * 1.609344;
export const kmToMiles = (km: number) => km / 1.609344;
export const yardsToMeters = (yards: number) => yards * 0.9144;

export const feetInchesToCm = (feet: number, inches: number) => (feet * 12 + inches) * 2.54;
export const cmToFeetInches = (cm: number): { feet: number; inches: number } => {
  const totalInches = Math.round(cm / 2.54);
  return {
    feet: Math.floor(totalInches / 12),
    inches: totalInches % 12,
  };
};

export const fahrenheitToCelsius = (f: number) => ((f - 32) * 5) / 9;
export const celsiusToFahrenheit = (c: number) => (c * 9) / 5 + 32;

export const gallonsToLiters = (gal: number) => gal * 3.78541178;
export const flOzToMl = (flOz: number) => flOz * 29.5735296;
export const cupsToMl = (cups: number) => cups * 236.588236;
export const pintsToMl = (pints: number) => pints * 473.176473;

export const sqFtToSqM = (sqft: number) => sqft * 0.09290304;
export const sqFtToPyeong = (sqft: number) => sqFtToSqM(sqft) / 3.305785;
export const acresToSqM = (acres: number) => acres * 4046.85642;
export const acresToPyeong = (acres: number) => acresToSqM(acres) / 3.305785;
