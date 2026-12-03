import { CategoryId } from '../types/quiz';

export function formatPromptForSpeech(prompt: string, category: CategoryId): string {
  let text = prompt.trim();

  if (category === 'height') {
    const primeMatch = text.match(/^(\d+)\s*'\s*(\d+)\s*"?$/);
    if (primeMatch) {
      return `${primeMatch[1]} feet ${primeMatch[2]} inches`;
    }
    text = text.replace(/\bft\b/gi, 'feet').replace(/\bin\b/gi, 'inches');
    return text;
  }

  if (category === 'currency') {
    const hasDollar = text.includes('$');
    text = text.replace(/\$/g, '').trim();
    text = text
      .replace(/(\d+(?:\.\d+)?)\s*K\b/gi, '$1 thousand')
      .replace(/(\d+(?:\.\d+)?)\s*M\b/gi, '$1 million')
      .replace(/(\d+(?:\.\d+)?)\s*B\b/gi, '$1 billion')
      .replace(/(\d+(?:\.\d+)?)\s*T\b/gi, '$1 trillion');
    return hasDollar ? `${text} dollars` : text;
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
      .replace(/\blbs\b/gi, 'pounds')
      .replace(/\blb\b/gi, 'pound')
      .replace(/\boz\b/gi, 'ounces');
  }

  if (category === 'distance') {
    return text.replace(/\bmph\b/gi, 'miles per hour');
  }

  if (category === 'temperature') {
    return text.replace(/°\s*F\b/gi, ' degrees Fahrenheit');
  }

  if (category === 'volume') {
    return text
      .replace(/\bfl\s*oz\b/gi, 'fluid ounces')
      .replace(/\bgal\b/gi, 'gallons')
      .replace(/\bUS\s+(cup|cups)\b/gi, '$1');
  }

  if (category === 'area') {
    return text.replace(/\bsq\s*ft\b/gi, 'square feet');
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
    synth.cancel();

    const spoken = formatPromptForSpeech(prompt, category);
    const utterance = new SpeechSynthesisUtterance(spoken);
    utterance.lang = 'en-US';
    utterance.rate = 0.92;

    const voices = synth.getVoices();
    const enVoice =
      voices.find((v) => v.lang === 'en-US' && v.localService) ??
      voices.find((v) => v.lang.startsWith('en-US')) ??
      voices.find((v) => v.lang.startsWith('en'));
    if (enVoice) {
      utterance.voice = enVoice;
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
