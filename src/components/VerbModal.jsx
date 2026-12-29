import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Volume2,
  CheckCircle2,
  AlertTriangle,
  BookOpen,
} from 'lucide-react';
import { getVerbAllTenses } from '../data/verbConjugator';
import { speakFrench } from '../data/verbsData';
import { CrimsonWave } from './BrandMark';

const TENSE_FILTERS = [
  { id: 'all', label: 'All Tenses' },
  { id: 'core', label: 'Core (Présent · Passé · Futur)' },
  { id: 'clb7', label: 'CLB 7+ (Conditionnel · Subjonctif · Plus-que-parfait)' },
];

export function VerbModal({ verb, sectionTitle, isMastered, onToggleMastered, onClose }) {
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  const data = useMemo(() => (verb ? getVerbAllTenses(verb) : null), [verb]);

  if (!verb || !data) return null;

  const visibleTenses = data.tenses.filter((t) => {
    if (filter === 'core') {
      return ['present', 'passe-compose', 'imparfait', 'futur-proche', 'futur-simple'].includes(t.id);
    }
    if (filter === 'clb7') {
      return ['plus-que-parfait', 'conditionnel', 'subjonctif', 'imperatif'].includes(t.id);
    }
    return true;
  });

  const buildSpeakText = (tense) => {
    return tense.rows
      .map((r) => `${r.p}${r.v}`.replace(/\(e\)s?/g, '').replace(/\s+/g, ' ').trim())
      .filter((line) => !line.endsWith('—'))
      .join('. ');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-[2px] flex items-start sm:items-center justify-center p-2 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="verb-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-cream w-full max-w-5xl rounded-2xl border border-sand shadow-2xl overflow-hidden my-auto max-h-[94svh] flex flex-col ff-fade-in">
        {/* Sticky Modal Header */}
        <div className="bg-white border-b border-sand px-5 sm:px-7 py-5 flex items-start justify-between gap-4 shrink-0">
          <div className="space-y-1.5 min-w-0">
            <p className="text-xs font-medium text-ink-muted">
              {sectionTitle}
              <span aria-hidden="true" className="mx-1.5">·</span>
              <span>{verb.group}</span>
              <span aria-hidden="true" className="mx-1.5">·</span>
              <span>
                Aux: <strong className="font-semibold text-ink">{verb.auxiliary}</strong>
              </span>
              {data.pastParticiple && (
                <>
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  <span>
                    Participe passé:{' '}
                    <strong className="font-semibold text-royal">{data.pastParticiple}</strong>
                  </span>
                </>
              )}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <h2
                id="verb-modal-title"
                className="font-display text-3xl sm:text-4xl font-semibold text-royal"
              >
                {verb.infinitive}
              </h2>
              <button
                onClick={() => speakFrench(verb.infinitive)}
                aria-label={`Listen to ${verb.infinitive}`}
                className="p-2 rounded-lg bg-royal-soft text-royal hover:bg-royal hover:text-white transition-colors"
              >
                <Volume2 className="w-4 h-4" />
              </button>
              <span className="text-base sm:text-lg font-medium text-ink-muted">
                {verb.english}
              </span>
            </div>
            <CrimsonWave className="w-16 h-2" />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => onToggleMastered(verb.infinitive)}
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                isMastered
                  ? 'bg-pine-soft text-pine'
                  : 'border border-sand text-ink-muted hover:border-pine hover:text-pine'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              {isMastered ? 'Mastered' : 'Mark Mastered'}
            </button>
            <button
              onClick={onClose}
              aria-label="Close conjugation window"
              className="p-2 rounded-lg text-ink-muted hover:bg-cream-soft hover:text-crimson transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto p-5 sm:p-7 space-y-6">
          {/* Example + Mistake Summary Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white border border-sand rounded-xl p-4 space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-royal" />
                    Example in Context
                  </p>
                  <p className="text-sm sm:text-base font-semibold text-royal mt-1">
                    {verb.exampleFr}
                  </p>
                </div>
                <button
                  onClick={() => speakFrench(verb.exampleFr)}
                  aria-label="Listen to example sentence"
                  className="p-1.5 rounded-lg text-royal hover:bg-royal-soft transition-colors shrink-0"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs sm:text-sm text-ink-muted">{verb.exampleEn}</p>
            </div>

            <div className="bg-crimson-soft/45 border border-crimson/20 rounded-xl p-4 space-y-1">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-crimson flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                Mistake to Avoid
              </p>
              <p className="text-xs sm:text-sm text-crimson-dark">
                Avoid: <span className="line-through font-medium">{verb.wrong}</span>
              </p>
              <p className="text-xs sm:text-sm text-pine font-semibold">Use: {verb.right}</p>
              <p className="text-xs text-ink-muted leading-relaxed">{verb.why}</p>
            </div>
          </div>

          {/* Tense Group Filter */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-xl font-semibold text-royal">
              Complete Conjugation Table
              <span className="ml-2 text-xs font-sans font-normal text-ink-muted">
                {visibleTenses.length} {visibleTenses.length === 1 ? 'tense' : 'tenses'} shown
              </span>
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {TENSE_FILTERS.map((tf) => {
                const active = filter === tf.id;
                return (
                  <button
                    key={tf.id}
                    onClick={() => setFilter(tf.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'bg-royal text-white border-royal'
                        : 'bg-white text-ink-muted border-sand hover:border-royal hover:text-royal'
                    }`}
                  >
                    {tf.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* All Tenses Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleTenses.map((tense) => (
              <div
                key={tense.id}
                className="bg-white border border-sand rounded-xl p-4 flex flex-col justify-between space-y-3"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2 pb-2 border-b border-sand">
                    <div>
                      <h4 className="font-display text-lg font-semibold text-royal leading-tight">
                        {tense.title}
                      </h4>
                      <p className="text-[11px] text-ink-muted mt-0.5">{tense.subtitle}</p>
                    </div>
                    <button
                      onClick={() => speakFrench(buildSpeakText(tense))}
                      title={`Listen to ${tense.title}`}
                      aria-label={`Listen to ${tense.title} conjugation`}
                      className="p-1.5 rounded-lg text-royal hover:bg-royal-soft transition-colors shrink-0"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <dl className="space-y-1.5 text-sm">
                    {tense.rows.map((row, idx) => (
                      <div key={idx} className="flex items-baseline gap-1.5">
                        <dt className="text-xs text-ink-subtle font-normal whitespace-nowrap">
                          {row.p}
                        </dt>
                        <dd className="font-semibold text-ink">{row.v}</dd>
                      </div>
                    ))}
                  </dl>
                </div>

                {tense.note && (
                  <p className="text-[11px] text-ink-muted pt-2 border-t border-sand leading-snug">
                    {tense.note}
                  </p>
                )}
              </div>
            ))}
          </div>

          {/* Mobile Mastered Action */}
          <div className="sm:hidden pt-2 flex justify-between items-center border-t border-sand">
            <button
              onClick={() => onToggleMastered(verb.infinitive)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold ${
                isMastered ? 'bg-pine-soft text-pine' : 'bg-white border border-sand text-ink'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              {isMastered ? 'Mastered' : 'Mark Mastered'}
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-royal text-white text-xs font-semibold"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
