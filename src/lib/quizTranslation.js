import { lookupCoreWord } from './frenchCoreDict';

const WORD_CACHE_KEY = 'ff_word_cache_v1';
const ANSWER_CACHE_KEY = 'ff_answer_cache_v1';
const MAX_LOCAL_ENTRIES = 500;
const REQUEST_TIMEOUT_MS = 10_000;

const wordMemCache = new Map();
const answerMemCache = new Map();
let cachesLoaded = false;

function loadCachesOnce() {
  if (cachesLoaded) return;
  cachesLoaded = true;
  try {
    const rawWords = localStorage.getItem(WORD_CACHE_KEY);
    if (rawWords) {
      const parsed = JSON.parse(rawWords);
      if (parsed && typeof parsed === 'object') {
        Object.entries(parsed).forEach(([k, v]) => wordMemCache.set(k, v));
      }
    }
  } catch {
    // Ignore storage errors
  }
  try {
    const rawAnswers = localStorage.getItem(ANSWER_CACHE_KEY);
    if (rawAnswers) {
      const parsed = JSON.parse(rawAnswers);
      if (parsed && typeof parsed === 'object') {
        Object.entries(parsed).forEach(([k, v]) => answerMemCache.set(k, v));
      }
    }
  } catch {
    // Ignore storage errors
  }
}

function persistMap(map, key) {
  try {
    const entries = [...map.entries()];
    const trimmed = entries.length > MAX_LOCAL_ENTRIES ? entries.slice(-MAX_LOCAL_ENTRIES) : entries;
    localStorage.setItem(key, JSON.stringify(Object.fromEntries(trimmed)));
  } catch {
    // Ignore storage quota errors
  }
}

function normalizeWordKey(word, context) {
  return `${String(word || '').trim().toLowerCase()}|${String(context || '').trim().toLowerCase().slice(0, 140)}`;
}

function normalizeAnswerKey(prompt, correct) {
  return `${String(correct || '').trim().toLowerCase()}|${String(prompt || '').trim().toLowerCase().slice(0, 180)}`;
}

async function fetchJsonWithRetry(url, body, retries = 1) {
  let lastErr = null;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        const msg = payload?.error || 'Translation temporarily unavailable.';
        const err = new Error(msg);
        if (response.status >= 400 && response.status < 500 && response.status !== 429) {
          throw err;
        }
        lastErr = err;
      } else {
        return payload;
      }
    } catch (err) {
      lastErr =
        err?.name === 'AbortError'
          ? new Error('Translation timed out — please tap again.')
          : err;
    } finally {
      window.clearTimeout(timer);
    }
  }
  throw lastErr || new Error('Translation unavailable right now.');
}

export function getCachedWordTranslation(word, context) {
  loadCachesOnce();
  const cached = wordMemCache.get(normalizeWordKey(word, context));
  if (cached) return cached;
  // Instant 0ms local dictionary hit
  return lookupCoreWord(word);
}

export async function fetchWordTranslation(word, context) {
  loadCachesOnce();
  const key = normalizeWordKey(word, context);
  const existing = wordMemCache.get(key);
  if (existing) return existing;

  const coreHit = lookupCoreWord(word);
  if (coreHit) return coreHit;

  const payload = await fetchJsonWithRetry('/api/translate-word', { word, context }, 1);
  const entry = {
    word: payload.word || word,
    translation: payload.translation || '—',
    partOfSpeech: payload.partOfSpeech || '',
    note: payload.note || '',
  };
  wordMemCache.set(key, entry);
  persistMap(wordMemCache, WORD_CACHE_KEY);
  return entry;
}

export function getCachedAnswerTranslation(prompt, correct) {
  loadCachesOnce();
  return answerMemCache.get(normalizeAnswerKey(prompt, correct)) || null;
}

export async function fetchAnswerTranslation(prompt, correct) {
  loadCachesOnce();
  const key = normalizeAnswerKey(prompt, correct);
  const existing = answerMemCache.get(key);
  if (existing) return existing;

  const payload = await fetchJsonWithRetry('/api/translate-answer', { prompt, correct }, 1);
  const entry = {
    correctEn: payload.correctEn || '',
    fullSentenceEn: payload.fullSentenceEn || '',
  };
  answerMemCache.set(key, entry);
  persistMap(answerMemCache, ANSWER_CACHE_KEY);
  return entry;
}
