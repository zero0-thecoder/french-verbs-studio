import { VERB_SECTIONS_A } from './verbsPartA.js';
import { VERB_SECTIONS_B } from './verbsPartB.js';

// Helper for French TTS pronunciation using Web Speech API
export const speakFrench = (text) => {
  const cleanText = String(text ?? '').trim();
  if (!cleanText || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = 'fr-FR';
    utterance.rate = 0.88;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Gracefully ignore speech errors in unsupported environments
  }
};

// 12 Focused, Zero-Duplicate Sections — 108 Essential TCF Canada (CLB 7+) Verbs
export const VERB_SECTIONS = [...VERB_SECTIONS_A, ...VERB_SECTIONS_B];

// Flat exports for compatibility across HomeView / stats
export const ALL_VERB_GROUPS = VERB_SECTIONS;

export const TOTAL_VERBS_COUNT = VERB_SECTIONS.reduce(
  (sum, section) => sum + section.verbs.length,
  0
);
