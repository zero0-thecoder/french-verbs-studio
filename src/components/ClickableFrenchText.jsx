import React, { useEffect, useRef, useState } from 'react';
import { Volume2, X } from 'lucide-react';
import { speakFrench } from '../data/verbsData';
import {
  fetchWordTranslation,
  getCachedWordTranslation,
} from '../lib/quizTranslation';

// Match French words including accented letters, ligatures, apostrophe contractions (l'école, c'est, d'accord), and hyphenated compounds (peut-être, est-ce)
const TOKEN_RE =
  /([A-Za-zÀ-ÖØ-öø-ÿŒœÆæ]+(?:['’][A-Za-zÀ-ÖØ-öø-ÿŒœÆæ]+)*(?:[-‐‑][A-Za-zÀ-ÖØ-öø-ÿŒœÆæ]+(?:['’][A-Za-zÀ-ÖØ-öø-ÿŒœÆæ]+)*)*)/g;

export function ClickableFrenchText({
  text,
  context,
  enabled = true,
  className = '',
  wordClassName = '',
  stopPropagation = false,
}) {
  const [active, setActive] = useState(null); // { key, word, loading, data, error }
  const containerRef = useRef(null);

  useEffect(() => {
    setActive(null);
  }, [text, context, enabled]);

  useEffect(() => {
    if (!active) return undefined;
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setActive(null);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setActive(null);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [active]);

  const raw = String(text || '');
  if (!enabled || !raw) {
    return <span className={className}>{raw}</span>;
  }

  const sentenceContext = context || raw;
  const parts = raw.split(TOKEN_RE);

  const handleWordClick = async (e, word, key) => {
    if (stopPropagation) e.stopPropagation();
    e.preventDefault();

    if (active?.key === key) {
      setActive(null);
      return;
    }

    const cached = getCachedWordTranslation(word, sentenceContext);
    if (cached) {
      setActive({ key, word, loading: false, data: cached, error: '' });
      return;
    }

    setActive({ key, word, loading: true, data: null, error: '' });
    try {
      const data = await fetchWordTranslation(word, sentenceContext);
      setActive((prev) =>
        prev && prev.key === key
          ? { key, word, loading: false, data, error: '' }
          : prev
      );
    } catch (err) {
      setActive((prev) =>
        prev && prev.key === key
          ? {
              key,
              word,
              loading: false,
              data: null,
              error: err instanceof Error ? err.message : 'Translation unavailable.',
            }
          : prev
      );
    }
  };

  return (
    <span ref={containerRef} className={`inline ${className}`}>
      {parts.map((part, idx) => {
        if (!part) return null;
        // Odd indexes come from the capturing group in TOKEN_RE
        const isWord = idx % 2 === 1;
        if (!isWord) {
          return <React.Fragment key={idx}>{part}</React.Fragment>;
        }
        const tokenKey = `${idx}-${part}`;
        const isSelected = active?.key === tokenKey;

        return (
          <span key={tokenKey} className="relative inline-block">
            <span
              role="button"
              tabIndex={0}
              onClick={(e) => handleWordClick(e, part, tokenKey)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  handleWordClick(e, part, tokenKey);
                }
              }}
              title="Click for English translation"
              className={`cursor-pointer rounded-sm transition-colors underline decoration-dotted underline-offset-[5px] ${
                isSelected
                  ? 'decoration-royal bg-royal-soft/80 text-royal'
                  : 'decoration-royal/40 hover:decoration-royal hover:bg-royal-soft/45'
              } ${wordClassName}`}
            >
              {part}
            </span>

            {isSelected && (
              <span
                role="dialog"
                aria-label={`Translation for ${part}`}
                onClick={(e) => e.stopPropagation()}
                className="absolute left-1/2 -translate-x-1/2 top-full mt-2 z-30 w-52 sm:w-56 text-left font-sans text-xs leading-snug bg-white border border-sand rounded-xl shadow-lg p-3 ff-fade-in whitespace-normal"
              >
                <span className="flex items-start justify-between gap-2 mb-1">
                  <span className="font-semibold text-royal text-sm leading-tight">
                    {part}
                  </span>
                  <span className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        speakFrench(part);
                      }}
                      aria-label={`Pronounce ${part}`}
                      className="p-1 rounded-md text-royal hover:bg-cream-soft transition-colors"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActive(null);
                      }}
                      aria-label="Close translation"
                      className="p-1 rounded-md text-ink-subtle hover:text-crimson hover:bg-cream-soft transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                </span>

                {active.loading ? (
                  <span className="block text-ink-subtle italic py-0.5">
                    Translating...
                  </span>
                ) : active.error ? (
                  <span className="block text-crimson-dark py-0.5">
                    {active.error}
                  </span>
                ) : active.data ? (
                  <span className="block space-y-1">
                    <span className="block text-ink font-medium text-[13px]">
                      {active.data.translation}
                    </span>
                    {active.data.partOfSpeech && (
                      <span className="inline-block text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">
                        {active.data.partOfSpeech}
                      </span>
                    )}
                    {active.data.note && (
                      <span className="block text-[11px] text-ink-muted italic">
                        {active.data.note}
                      </span>
                    )}
                  </span>
                ) : null}
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}
