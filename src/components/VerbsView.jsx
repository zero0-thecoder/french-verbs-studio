import React, { useMemo, useState } from 'react';
import {
  Volume2,
  Search,
  CheckCircle2,
  AlertTriangle,
  Maximize2,
  X,
  ClipboardCheck,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  VERB_SECTIONS,
  TOTAL_VERBS_COUNT,
  speakFrench,
} from '../data/verbsData';
import { PRONOUN_LABELS } from '../data/verbConjugator';
import { useAuth } from '../context/AuthContext';
import { CrimsonWave } from './BrandMark';
import { VerbModal } from './VerbModal';
import { logStudentActivity } from '../lib/activityTracker';

const VOWEL_RE = /^[aeiouhàâéèêîïôùûüœæ]/i;

function formatPronounPair(key, label, value) {
  if (!value || value === '—') return { p: `${label} `, v: '—' };
  if (key === 'je') {
    const elide = VOWEL_RE.test(value.trim());
    return { p: elide ? "j'" : 'je ', v: value };
  }
  return { p: `${label} `, v: value };
}

export function VerbsView({ onStartSectionQuiz }) {
  const { user, profile, isAdmin, masteredVerbs, toggleVerbMastered, openAuthModal } = useAuth();
  const [activeSectionId, setActiveSectionId] = useState(VERB_SECTIONS[0].id);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVerbEntry, setSelectedVerbEntry] = useState(null); // { verb, sectionTitle }

  const isSearching = searchQuery.trim().length > 0;

  const activeSectionIndex = VERB_SECTIONS.findIndex((s) => s.id === activeSectionId);
  const prevSection = activeSectionIndex > 0 ? VERB_SECTIONS[activeSectionIndex - 1] : null;
  const nextSection =
    activeSectionIndex >= 0 && activeSectionIndex < VERB_SECTIONS.length - 1
      ? VERB_SECTIONS[activeSectionIndex + 1]
      : null;

  const jumpToSection = (sectionId) => {
    setActiveSectionId(sectionId);
    const sec = VERB_SECTIONS.find((s) => s.id === sectionId);
    if (sec) {
      logStudentActivity({
        user,
        profile,
        isAdmin,
        eventType: 'verb_section',
        targetId: sec.id,
        targetTitle: sec.title,
        category: 'Verb Studio',
        detail: `${sec.verbs?.length || 0} verbs`,
      });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // When searching, scan across ALL verbs. Otherwise show ONLY the active section to avoid overwhelm.
  const displayedGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      return VERB_SECTIONS.map((sec) => {
        const matches = sec.verbs.filter(
          (v) =>
            v.infinitive.toLowerCase().includes(q) ||
            v.english.toLowerCase().includes(q) ||
            v.exampleFr.toLowerCase().includes(q) ||
            v.exampleEn.toLowerCase().includes(q) ||
            sec.title.toLowerCase().includes(q)
        );
        if (matches.length === 0) return null;
        return { ...sec, verbs: matches };
      }).filter(Boolean);
    }

    const activeSection =
      VERB_SECTIONS.find((s) => s.id === activeSectionId) || VERB_SECTIONS[0];
    return [activeSection];
  }, [activeSectionId, searchQuery]);

  const masteredCount = masteredVerbs.length;

  const sectionMasteredCount = (section) =>
    section.verbs.filter((v) => masteredVerbs.includes(v.infinitive)).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-7 ff-fade-in">
      {/* Page Heading */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-sand pb-6">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
            Self-Study Reference · {VERB_SECTIONS.length} Focused Sections · Audio Enabled
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-royal">
            Essential Verbs & Tenses Studio
          </h1>
          <CrimsonWave className="w-20 h-2.5" />
        </div>

        <div className="text-sm text-ink-muted flex flex-col md:items-end gap-1">
          <span className="font-mono tabular-nums font-semibold text-royal">
            {masteredCount} / {TOTAL_VERBS_COUNT} mastered
          </span>
          {!user && (
            <button
              onClick={() => openAuthModal('signin')}
              className="text-xs text-royal underline underline-offset-4 hover:text-crimson transition-colors"
            >
              Sign in to save your verb progress across devices
            </button>
          )}
        </div>
      </div>

      {/* Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
        <div className="relative max-w-xl w-full">
          <Search className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Search across all ${TOTAL_VERBS_COUNT} verbs (e.g., prendre, falloir, savoir, sleep)...`}
            className="w-full pl-10 pr-10 py-2.5 rounded-lg border border-sand bg-white text-sm text-ink placeholder:text-ink-subtle focus:border-royal transition-colors"
          />
          {isSearching && (
            <button
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-ink-subtle hover:text-royal"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {isSearching && (
          <p className="text-xs text-ink-muted">
            Searching all sections ·{' '}
            <span className="font-mono tabular-nums font-semibold text-royal">
              {displayedGroups.reduce((sum, g) => sum + g.verbs.length, 0)}
            </span>{' '}
            matches
          </p>
        )}
      </div>

      {/* Section Selector Grid (Shows 1 calm section at a time) */}
      {!isSearching && (
        <div
          className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2"
          role="tablist"
          aria-label="Verb Sections"
        >
          {VERB_SECTIONS.map((section, idx) => {
            const active = activeSectionId === section.id;
            const doneCount = sectionMasteredCount(section);
            return (
              <button
                key={section.id}
                role="tab"
                aria-selected={active}
                onClick={() => setActiveSectionId(section.id)}
                className={`text-left px-3 py-2.5 rounded-xl border transition-colors flex flex-col justify-between gap-1 ${
                  active
                    ? 'bg-royal text-white border-royal'
                    : 'bg-white text-ink border-sand hover:border-royal'
                }`}
              >
                <span
                  className={`font-mono tabular-nums text-[10px] ${
                    active ? 'text-white/75' : 'text-ink-subtle'
                  }`}
                >
                  {String(idx + 1).padStart(2, '0')} · {doneCount}/{section.verbs.length}
                </span>
                <span className="text-xs font-semibold leading-snug line-clamp-2">
                  {section.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Active Section OR Search Matches */}
      {displayedGroups.length === 0 ? (
        <div className="bg-white border border-sand rounded-xl py-16 text-center space-y-2">
          <p className="font-display text-xl text-royal">No verbs matched your search</p>
          <p className="text-sm text-ink-muted">
            Try another French infinitive or English meaning.
          </p>
          <button
            onClick={() => setSearchQuery('')}
            className="mt-2 px-4 py-2 rounded-lg border border-sand text-sm font-medium text-royal hover:border-royal transition-colors"
          >
            Clear Search
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {displayedGroups.map((group) => (
            <section
              key={group.id}
              className="bg-white border border-sand rounded-2xl overflow-hidden ff-fade-in"
            >
              {/* Section Header */}
              <div className="px-6 py-5 border-b border-sand bg-cream-soft/60 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs text-ink-muted font-medium">
                    {group.category}
                    <span aria-hidden="true" className="mx-1.5">·</span>
                    <span className="font-mono tabular-nums">
                      {group.verbs.length} {group.verbs.length === 1 ? 'verb' : 'verbs'}
                    </span>
                    <span aria-hidden="true" className="mx-1.5">·</span>
                    <span>Présent inline — click &ldquo;All Tenses&rdquo; for full window</span>
                  </p>
                  <h2 className="font-display text-2xl font-semibold text-royal">
                    {group.title}
                  </h2>
                  <p className="text-sm text-ink-muted max-w-3xl">{group.summary}</p>
                </div>

                {onStartSectionQuiz && (
                  <button
                    onClick={() => onStartSectionQuiz(`quiz-${group.id}`)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-royal text-white text-sm font-semibold hover:bg-royal-dark transition-colors whitespace-nowrap shrink-0 self-start md:self-center"
                  >
                    <ClipboardCheck className="w-4 h-4" />
                    Quiz This Section
                  </button>
                )}
              </div>

              {/* Verb Cards Grid */}
              <div className="p-6 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {group.verbs.map((verb) => {
                  const isMastered = masteredVerbs.includes(verb.infinitive);

                  return (
                    <article
                      key={verb.infinitive}
                      className="flex flex-col justify-between bg-cream/35 border border-sand rounded-xl p-5 space-y-4 hover:border-royal transition-colors"
                    >
                      <div className="space-y-3.5">
                        {/* Title & Audio & Mastery */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <h3 className="font-display text-2xl font-semibold text-royal truncate">
                                {verb.infinitive}
                              </h3>
                              <button
                                onClick={() => speakFrench(verb.infinitive)}
                                title={`Listen to ${verb.infinitive}`}
                                aria-label={`Listen to ${verb.infinitive}`}
                                className="p-1.5 rounded-lg text-royal hover:bg-royal-soft transition-colors shrink-0"
                              >
                                <Volume2 className="w-4 h-4" />
                              </button>
                            </div>
                            <p className="text-sm font-medium text-ink mt-0.5">{verb.english}</p>
                            <p className="text-xs text-ink-muted mt-0.5">
                              {verb.group}
                              <span aria-hidden="true" className="mx-1.5">·</span>
                              Aux: <strong className="font-semibold text-ink">{verb.auxiliary}</strong>
                            </p>
                          </div>

                          <button
                            onClick={() => toggleVerbMastered(verb.infinitive)}
                            title={isMastered ? 'Marked as mastered' : 'Mark as mastered'}
                            aria-label={
                              isMastered
                                ? `Unmark ${verb.infinitive} as mastered`
                                : `Mark ${verb.infinitive} as mastered`
                            }
                            className={`p-1.5 rounded-lg transition-colors shrink-0 ${
                              isMastered
                                ? 'bg-pine-soft text-pine'
                                : 'text-ink-subtle hover:text-pine hover:bg-white'
                            }`}
                          >
                            <CheckCircle2 className="w-5 h-5" />
                          </button>
                        </div>

                        {/* Present Tense Conjugation ONLY (Clean & Scannable) */}
                        <div className="bg-white border border-sand rounded-lg p-3.5 space-y-2">
                          <div className="flex items-center justify-between">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                              Présent
                            </p>
                            <button
                              onClick={() =>
                                setSelectedVerbEntry({ verb, sectionTitle: group.title })
                              }
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-royal hover:text-crimson transition-colors whitespace-nowrap shrink-0"
                            >
                              <Maximize2 className="w-3 h-3" />
                              All Tenses
                            </button>
                          </div>

                          {verb.impersonal ? (
                            <div className="text-sm py-1">
                              <span className="text-ink-subtle">il </span>
                              <span className="font-semibold text-ink">{verb.conjugation.il}</span>
                              <span className="ml-2 text-xs text-ink-muted">(impersonal verb)</span>
                            </div>
                          ) : (
                            <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                              {PRONOUN_LABELS.map(({ key, label }) => {
                                const pair = formatPronounPair(key, label, verb.conjugation[key]);
                                return (
                                  <div key={key} className="truncate">
                                    <span className="text-ink-subtle">{pair.p}</span>
                                    <span className="font-semibold text-ink">{pair.v}</span>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {/* Compact Mistake Cue */}
                        <div className="text-xs space-y-1 pt-1">
                          <p className="font-semibold text-crimson flex items-center gap-1">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            Quick Tip
                          </p>
                          <p className="text-ink-muted leading-relaxed">{verb.why}</p>
                        </div>
                      </div>

                      {/* Footer action: Full Verb Window */}
                      <button
                        onClick={() => setSelectedVerbEntry({ verb, sectionTitle: group.title })}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-sand bg-white text-xs font-semibold text-royal hover:border-royal hover:bg-royal-soft/40 transition-colors"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                        Open Full Tenses & Examples
                      </button>
                    </article>
                  );
                })}
              </div>

              {/* Section Footer Navigation (only when browsing section-by-section) */}
              {!isSearching && (
                <div className="px-6 py-4 border-t border-sand bg-cream-soft/40 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <button
                    onClick={() => prevSection && jumpToSection(prevSection.id)}
                    disabled={!prevSection}
                    className={`inline-flex items-center gap-1.5 text-sm font-semibold transition-colors ${
                      prevSection
                        ? 'text-royal hover:text-crimson'
                        : 'text-ink-subtle cursor-not-allowed'
                    }`}
                  >
                    <ChevronLeft className="w-4 h-4" />
                    {prevSection ? prevSection.shortLabel : 'First section'}
                  </button>

                  {onStartSectionQuiz && (
                    <button
                      onClick={() => onStartSectionQuiz(`quiz-${group.id}`)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-sand bg-white text-xs font-semibold text-royal hover:border-royal transition-colors whitespace-nowrap shrink-0"
                    >
                      <ClipboardCheck className="w-3.5 h-3.5" />
                      Test these {group.verbs.length} verbs
                    </button>
                  )}

                  <button
                    onClick={() => nextSection && jumpToSection(nextSection.id)}
                    disabled={!nextSection}
                    className={`inline-flex items-center gap-1.5 text-sm font-semibold transition-colors ${
                      nextSection
                        ? 'text-royal hover:text-crimson'
                        : 'text-ink-subtle cursor-not-allowed'
                    }`}
                  >
                    {nextSection ? nextSection.shortLabel : 'Final section'}
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </section>
          ))}
        </div>
      )}

      {/* Full Verb Conjugation Window */}
      {selectedVerbEntry && (
        <VerbModal
          verb={selectedVerbEntry.verb}
          sectionTitle={selectedVerbEntry.sectionTitle}
          isMastered={masteredVerbs.includes(selectedVerbEntry.verb.infinitive)}
          onToggleMastered={toggleVerbMastered}
          onClose={() => setSelectedVerbEntry(null)}
        />
      )}
    </div>
  );
}
