import { CategoryId } from '../types/quiz';

const EXCLUDED_ROBOTIC_VOICES = new Set([
  'albert',
  'bad news',
  'bahh',
  'bells',
  'boing',
  'bubbles',
  'cellos',
  'deranged',
  'eddy',
  'flo',
  'fred',
  'good news',
  'grandma',
  'grandpa',
  'hysterical',
  'jester',
  'junior',
  'kathy',
  'organ',
  'princess',
  'ralph',
  'reed',
  'rocko',
  'sandy',
  'shelley',
  'superstar',
  'trinoids',
  'whisper',
  'wobble',
  'zarvox',
]);

function isExcludedRoboticVoice(voice: SpeechSynthesisVoice): boolean {
  const lower = voice.name.toLowerCase();
  for (const bad of EXCLUDED_ROBOTIC_VOICES) {
    if (lower.includes(bad)) return true;
  }
  return false;
}

function scoreEnglishVoice(voice: SpeechSynthesisVoice): number {
  const lang = voice.lang.toLowerCase();
  if (!lang.startsWith('en')) return -1;
  if (isExcludedRoboticVoice(voice)) return 0;

  const name = voice.name.toLowerCase();
  let score = lang.startsWith('en-us') ? 50 : 30;

  // Highest priority: modern neural / cloud natural voices
  if (name.includes('google us english')) score += 120;
  if (name.includes('natural') || name.includes('neural')) score += 115;
  if (name.includes('google uk english')) score += 95;
  if (name.includes('aria') || name.includes('jenny') || name.includes('ava') || name.includes('andrew') || name.includes('guy')) {
    score += 90;
  }

  // High-quality Apple / OS voices
  if (name.includes('samantha') || name.includes('siri') || name.includes('allison') || name.includes('nicky') || name.includes('aaron')) {
    score += 80;
  }
  if (name.includes('enhanced') || name.includes('premium')) {
    score += 40;
  }
  if (name.includes('daniel') || name.includes('karen') || name.includes('alex') || name.includes('victoria')) {
    score += 55;
  }

  return score;
}

function pickBestEnglishVoice(synth: SpeechSynthesis): SpeechSynthesisVoice | undefined {
  const voices = synth.getVoices();
  if (!voices.length) return undefined;

  let bestVoice: SpeechSynthesisVoice | undefined;
  let bestScore = -1;

  for (const voice of voices) {
    const score = scoreEnglishVoice(voice);
    if (score > bestScore) {
      bestScore = score;
      bestVoice = voice;
    }
  }

  return bestScore > 0 ? bestVoice : voices.find((v) => v.lang.toLowerCase().startsWith('en'));
}

// Pre-warm voices list in browsers where getVoices() populates asynchronously
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  try {
    window.speechSynthesis.getVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', () => {
      window.speechSynthesis.getVoices();
    });
  } catch {
    // Ignore unsupported environments
  }
}

function unitWord(numStr: string, singular: string, plural: string): string {
  const val = parseFloat(numStr.replace(/,/g, ''));
  return val === 1 ? singular : plural;
}

export function formatPromptForSpeech(prompt: string, category: CategoryId): string {
  let text = prompt.trim();

  if (category === 'height') {
    const primeMatch = text.match(/^(\d+)\s*'\s*(\d+)\s*"?$/);
    if (primeMatch) {
      const ft = unitWord(primeMatch[1], 'foot', 'feet');
      const inch = unitWord(primeMatch[2], 'inch', 'inches');
      return `${primeMatch[1]} ${ft} ${primeMatch[2]} ${inch}`;
    }
    text = text
      .replace(/(\d+(?:\.\d+)?)\s*ft\b/gi, (_, n) => `${n} ${unitWord(n, 'foot', 'feet')}`)
      .replace(/(\d+(?:\.\d+)?)\s*in\b/gi, (_, n) => `${n} ${unitWord(n, 'inch', 'inches')}`);
    return text;
  }

  if (category === 'currency') {
    const centSymbolMatch = text.match(/^(\d+)\s*¢$/);
    if (centSymbolMatch) {
      const c = Number(centSymbolMatch[1]);
      return `${c} ${c === 1 ? 'cent' : 'cents'}`;
    }
    if (/\bcents?\b/i.test(text) && !text.includes('$')) {
      return text;
    }

    const hasDollar = text.includes('$');
    text = text.replace(/\$/g, '').trim();
    const expanded = text
      .replace(/(\d+(?:\.\d+)?)\s*K\b/gi, '$1 thousand')
      .replace(/(\d+(?:\.\d+)?)\s*M\b/gi, '$1 million')
      .replace(/(\d+(?:\.\d+)?)\s*B\b/gi, '$1 billion')
      .replace(/(\d+(?:\.\d+)?)\s*T\b/gi, '$1 trillion');
    if (!hasDollar) return expanded;

    // Plain decimal price like "19.99" or "3.50" (without thousand/million/billion/trillion)
    const decimalPriceMatch = expanded.match(/^([\d,]+)\.(\d{1,2})$/);
    if (decimalPriceMatch) {
      const dollarsNum = Number(decimalPriceMatch[1].replace(/,/g, ''));
      const centsNum = Number(decimalPriceMatch[2].padEnd(2, '0'));
      const dollarLabel = dollarsNum === 1 ? 'dollar' : 'dollars';
      if (centsNum === 0) {
        return `${decimalPriceMatch[1]} ${dollarLabel}`;
      }
      const centLabel = centsNum === 1 ? 'cent' : 'cents';
      return `${decimalPriceMatch[1]} ${dollarLabel} and ${centsNum} ${centLabel}`;
    }

    const isSingularOne = expanded === '1';
    return `${expanded} ${isSingularOne ? 'dollar' : 'dollars'}`;
  }

  if (category === 'large_number') {
    return text
      .replace(/(\d+(?:\.\d+)?)\s*K\b/gi, '$1 thousand')
      .replace(/(\d+(?:\.\d+)?)\s*M\b/gi, '$1 million')
      .replace(/(\d+(?:\.\d+)?)\s*B\b/gi, '$1 billion')
      .replace(/(\d+(?:\.\d+)?)\s*T\b/gi, '$1 trillion');
  }

  if (category === 'weight') {
    return text
      .replace(/([\d,.]+)\s*lbs?\b/gi, (_, n) => `${n} ${unitWord(n, 'pound', 'pounds')}`)
      .replace(/([\d,.]+)\s*oz\b/gi, (_, n) => `${n} ${unitWord(n, 'ounce', 'ounces')}`);
  }

  if (category === 'distance') {
    return text
      .replace(/\bmph\b/gi, 'miles per hour')
      .replace(/([\d,.]+)\s*miles?\b/gi, (_, n) => `${n} ${unitWord(n, 'mile', 'miles')}`)
      .replace(/([\d,.]+)\s*yards?\b/gi, (_, n) => `${n} ${unitWord(n, 'yard', 'yards')}`);
  }

  if (category === 'temperature') {
    return text
      .replace(/^-(\d)/, 'minus $1')
      .replace(/°\s*F\b/gi, ' degrees Fahrenheit');
  }

  if (category === 'volume') {
    return text
      .replace(/([\d,.]+)\s*fl\s*oz\b/gi, (_, n) => `${n} fluid ${unitWord(n, 'ounce', 'ounces')}`)
      .replace(/([\d,.]+)\s*gal\b/gi, (_, n) => `${n} ${unitWord(n, 'gallon', 'gallons')}`)
      .replace(/([\d,.]+)\s*pints?\b/gi, (_, n) => `${n} ${unitWord(n, 'pint', 'pints')}`)
      .replace(/([\d,.]+)\s*US\s+cups?\b/gi, (_, n) => `${n} ${unitWord(n, 'cup', 'cups')}`);
  }

  if (category === 'area') {
    return text
      .replace(/\bsq\s*ft\b/gi, 'square feet')
      .replace(/([\d,.]+)\s*acres?\b/gi, (_, n) => `${n} ${unitWord(n, 'acre', 'acres')}`);
  }

  return text;
}

export function stopSpeech(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore speech cancellation errors
    }
  }
}

export function speakEnglishPrompt(
  prompt: string,
  category: CategoryId,
  onStateChange?: (speaking: boolean) => void
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return;
  }

  try {
    const synth = window.speechSynthesis;
    if (synth.speaking || synth.pending) {
      synth.cancel();
    }

    const spoken = formatPromptForSpeech(prompt, category);
    const utterance = new SpeechSynthesisUtterance(spoken);
    utterance.lang = 'en-US';
    utterance.rate = 0.96;
    utterance.pitch = 1.0;

    const bestVoice = pickBestEnglishVoice(synth);
    if (bestVoice) {
      utterance.voice = bestVoice;
      utterance.lang = bestVoice.lang;
    }

    utterance.onstart = () => onStateChange?.(true);
    utterance.onend = () => onStateChange?.(false);
    utterance.onerror = () => onStateChange?.(false);

    onStateChange?.(true);
    synth.speak(utterance);
  } catch {
    onStateChange?.(false);
  }
}
