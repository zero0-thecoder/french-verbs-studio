import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Search,
  User,
  XCircle,
  AlertCircle,
} from 'lucide-react';

function toMillis(ts) {
  if (!ts) return null;
  if (typeof ts.toMillis === 'function') return ts.toMillis();
  if (typeof ts.seconds === 'number') return ts.seconds * 1000;
  if (ts instanceof Date) return ts.getTime();
  const parsed = new Date(ts).getTime();
  return Number.isNaN(parsed) ? null : parsed;
}

function formatDate(ts) {
  const ms = toMillis(ts);
  if (ms === null) return '—';
  try {
    return new Date(ms).toLocaleDateString('en-CA', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '—';
  }
}

function formatDateTime(ts) {
  const ms = toMillis(ts);
  if (ms === null) return '—';
  try {
    return new Date(ms).toLocaleString('en-CA', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

function scoreColorClass(pct) {
  if (pct >= 70) return 'text-pine';
  if (pct >= 50) return 'text-royal';
  return 'text-crimson';
}

export function InstructorQuizReview({
  attempts,
  loading,
  onRefresh,
  students = [],
}) {
  const [selectedStudentId, setSelectedStudentId] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyMistakes, setOnlyMistakes] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [reviewMode, setReviewMode] = useState('mistakes'); // 'mistakes' | 'all'

  const studentEmailById = useMemo(() => {
    const map = {};
    students.forEach((s) => {
      map[s.uid || s.id] = s.email || '';
    });
    return map;
  }, [students]);

  // Per-student summary cards
  const studentSummaries = useMemo(() => {
    const map = new Map();
    attempts.forEach((a) => {
      const uid = a.userId || a.studentName || 'unknown';
      if (!map.has(uid)) {
        map.set(uid, {
          userId: uid,
          name: a.studentName || 'Student',
          email: studentEmailById[uid] || '',
          attempts: 0,
          sumPct: 0,
          lastMs: 0,
          lastAt: null,
          withResponses: 0,
          weakCounts: {},
        });
      }
      const entry = map.get(uid);
      entry.attempts += 1;
      entry.sumPct += a.percentage || 0;
      const ms = toMillis(a.createdAt) || 0;
      if (ms > entry.lastMs) {
        entry.lastMs = ms;
        entry.lastAt = a.createdAt;
      }
      if (Array.isArray(a.responses) && a.responses.length > 0) {
        entry.withResponses += 1;
      }
      (a.weakVerbs || []).forEach((w) => {
        if (!w) return;
        entry.weakCounts[w] = (entry.weakCounts[w] || 0) + 1;
      });
    });

    return Array.from(map.values())
      .map((s) => ({
        ...s,
        avgPct: s.attempts > 0 ? Math.round(s.sumPct / s.attempts) : 0,
        topWeak: Object.entries(s.weakCounts)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3)
          .map(([label]) => label),
      }))
      .sort((a, b) => b.lastMs - a.lastMs);
  }, [attempts, studentEmailById]);

  const filteredAttempts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return attempts.filter((a) => {
      if (selectedStudentId !== 'all' && a.userId !== selectedStudentId) return false;
      if (onlyMistakes && (a.score >= a.totalQuestions)) return false;
      if (!q) return true;
      return (
        String(a.studentName || '').toLowerCase().includes(q) ||
        String(a.topicTitle || '').toLowerCase().includes(q) ||
        (a.weakVerbs || []).some((w) => String(w).toLowerCase().includes(q))
      );
    });
  }, [attempts, selectedStudentId, onlyMistakes, searchQuery]);

  // Overall / filtered KPIs
  const summary = useMemo(() => {
    if (filteredAttempts.length === 0) {
      return { total: 0, avgPct: 0, learnerCount: 0, topWeak: [] };
    }
    const sum = filteredAttempts.reduce((acc, a) => acc + (a.percentage || 0), 0);
    const learners = new Set(filteredAttempts.map((a) => a.userId || a.studentName)).size;
    const weakMap = {};
    filteredAttempts.forEach((a) => {
      (a.weakVerbs || []).forEach((w) => {
        if (!w) return;
        weakMap[w] = (weakMap[w] || 0) + 1;
      });
    });
    const topWeak = Object.entries(weakMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
    return {
      total: filteredAttempts.length,
      avgPct: Math.round(sum / filteredAttempts.length),
      learnerCount: learners,
      topWeak,
    };
  }, [filteredAttempts]);

  const toggleExpand = (attempt) => {
    if (expandedId === attempt.id) {
      setExpandedId(null);
      return;
    }
    setExpandedId(attempt.id);
    const responses = Array.isArray(attempt.responses) ? attempt.responses : [];
    const mistakeCount = responses.filter((r) => !r.isCorrect).length;
    setReviewMode(mistakeCount > 0 ? 'mistakes' : 'all');
  };

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-sand rounded-xl p-5">
          <p className="text-xs text-ink-muted font-medium">Quiz Attempts</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-royal mt-1">
            {summary.total}
          </p>
        </div>
        <div className="bg-white border border-sand rounded-xl p-5">
          <p className="text-xs text-ink-muted font-medium">Active Students</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-royal mt-1">
            {summary.learnerCount}
          </p>
        </div>
        <div className="bg-white border border-sand rounded-xl p-5">
          <p className="text-xs text-ink-muted font-medium">Average Score</p>
          <p className={`font-mono tabular-nums text-2xl font-semibold mt-1 ${summary.total > 0 ? scoreColorClass(summary.avgPct) : 'text-royal'}`}>
            {summary.total > 0 ? `${summary.avgPct}%` : '—'}
          </p>
        </div>
        <div className="bg-white border border-sand rounded-xl p-5">
          <p className="text-xs text-ink-muted font-medium">Top Weak Area</p>
          <p className="text-sm font-semibold text-crimson-dark mt-1.5 truncate" title={summary.topWeak[0]?.[0] || ''}>
            {summary.topWeak[0]?.[0] || 'None recorded'}
          </p>
          {summary.topWeak[0] && (
            <p className="text-[11px] text-ink-subtle font-mono tabular-nums mt-0.5">
              Missed {summary.topWeak[0][1]}×
            </p>
          )}
        </div>
      </div>

      {/* Student Selector Cards */}
      {studentSummaries.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-[0.1em] text-ink-muted">
              Students ({studentSummaries.length}) — click a student to review their quizzes
            </h2>
            {selectedStudentId !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedStudentId('all')}
                className="text-xs font-semibold text-royal hover:text-crimson transition-colors"
              >
                Show All Students
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {studentSummaries.map((s) => {
              const active = selectedStudentId === s.userId;
              return (
                <button
                  key={s.userId}
                  type="button"
                  onClick={() =>
                    setSelectedStudentId((prev) => (prev === s.userId ? 'all' : s.userId))
                  }
                  className={`text-left p-4 rounded-xl border transition-colors ${
                    active
                      ? 'bg-royal-soft/50 border-royal'
                      : 'bg-white border-sand hover:border-royal/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink truncate flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-royal shrink-0" />
                        {s.name}
                      </p>
                      {s.email && (
                        <p className="text-[11px] text-ink-subtle truncate mt-0.5">{s.email}</p>
                      )}
                    </div>
                    <span className={`font-mono tabular-nums text-base font-semibold shrink-0 ${scoreColorClass(s.avgPct)}`}>
                      {s.avgPct}%
                    </span>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between text-[11px] text-ink-muted">
                    <span className="font-mono tabular-nums">
                      {s.attempts} {s.attempts === 1 ? 'quiz' : 'quizzes'}
                    </span>
                    <span>Last: {formatDate(s.lastAt)}</span>
                  </div>
                  {s.topWeak.length > 0 && (
                    <p className="mt-2 text-[11px] text-crimson-dark truncate" title={s.topWeak.join(' · ')}>
                      Review: {s.topWeak.join(' · ')}
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Most Missed Focus Summary */}
      {summary.topWeak.length > 0 && (
        <div className="bg-cream-soft/55 border border-sand rounded-xl p-4 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted">
            {selectedStudentId === 'all'
              ? 'Most Missed Topics Across Class'
              : 'Most Missed Topics for Selected Student'}
          </p>
          <div className="flex flex-wrap gap-2">
            {summary.topWeak.map(([label, count]) => (
              <button
                key={label}
                type="button"
                onClick={() => setSearchQuery((prev) => (prev === label ? '' : label))}
                className="px-2.5 py-1 rounded-md border border-crimson/25 bg-white text-xs text-crimson-dark hover:bg-crimson-soft/45 transition-colors"
                title="Filter attempts by this weak topic"
              >
                {label} <span className="font-mono tabular-nums font-semibold">×{count}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search student, quiz, or weak topic..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-sand bg-white text-sm text-ink placeholder:text-ink-subtle focus:border-royal"
            />
          </div>
          <select
            value={selectedStudentId}
            onChange={(e) => setSelectedStudentId(e.target.value)}
            aria-label="Filter by student"
            className="px-3 py-2 rounded-lg border border-sand bg-white text-sm text-ink focus:border-royal"
          >
            <option value="all">All Students</option>
            {studentSummaries.map((s) => (
              <option key={s.userId} value={s.userId}>
                {s.name} ({s.attempts})
              </option>
            ))}
          </select>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-ink-muted cursor-pointer select-none px-2">
            <input
              type="checkbox"
              checked={onlyMistakes}
              onChange={(e) => setOnlyMistakes(e.target.checked)}
              className="accent-royal rounded"
            />
            Has mistakes only
          </label>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-sand bg-white text-xs font-semibold text-royal hover:border-royal disabled:opacity-50 transition-colors shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Attempts List with Expandable Question-by-Question Review */}
      {loading ? (
        <div className="h-48 bg-white border border-sand rounded-xl animate-pulse" />
      ) : filteredAttempts.length === 0 ? (
        <div className="bg-white border border-sand rounded-xl p-10 text-center space-y-2">
          <p className="font-display text-xl text-royal">
            {attempts.length === 0 ? 'No student quiz attempts yet' : 'No matching attempts'}
          </p>
          <p className="text-sm text-ink-muted">
            {attempts.length === 0
              ? 'As signed-in learners finish quizzes, their scores and full answer breakdowns appear here.'
              : 'Try adjusting your student filter or search text.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredAttempts.map((a) => {
            const responses = Array.isArray(a.responses) ? a.responses : [];
            const hasResponses = responses.length > 0;
            const mistakeResponses = responses.filter((r) => !r.isCorrect);
            const isExpanded = expandedId === a.id;
            const displayedResponses =
              reviewMode === 'mistakes' ? mistakeResponses : responses;

            return (
              <div
                key={a.id}
                className="bg-white border border-sand rounded-xl overflow-hidden transition-colors"
              >
                <button
                  type="button"
                  onClick={() => toggleExpand(a)}
                  className="w-full px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left hover:bg-cream-soft/30 transition-colors"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <span className="text-sm font-semibold text-ink">{a.studentName}</span>
                      <span className="text-ink-subtle text-xs">·</span>
                      <span className="text-sm text-royal font-medium truncate">
                        {a.topicTitle}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
                      <span className="font-mono tabular-nums">{formatDateTime(a.createdAt)}</span>
                      {a.weakVerbs?.length > 0 && (
                        <span className="text-crimson-dark truncate max-w-md">
                          Weak: {a.weakVerbs.slice(0, 4).join(' · ')}
                        </span>
                      )}
                      {hasResponses ? (
                        <span className="text-ink-subtle">
                          {mistakeResponses.length === 0
                            ? 'All answers saved (0 mistakes)'
                            : `${mistakeResponses.length} ${mistakeResponses.length === 1 ? 'mistake' : 'mistakes'} to review`}
                        </span>
                      ) : (
                        <span className="text-ink-subtle italic">Summary only (earlier attempt)</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <span
                      className={`font-mono tabular-nums text-base font-semibold ${scoreColorClass(a.percentage)}`}
                    >
                      {a.score}/{a.totalQuestions} ({a.percentage}%)
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-royal">
                      {isExpanded ? 'Hide' : 'Review'}
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </span>
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t border-sand bg-cream-soft/35 p-5 space-y-4">
                    {!hasResponses ? (
                      <div className="flex items-start gap-2.5 text-sm text-ink-muted bg-white border border-sand rounded-lg p-4">
                        <AlertCircle className="w-4 h-4 text-royal shrink-0 mt-0.5" />
                        <div className="space-y-1">
                          <p className="font-medium text-ink">
                            Per-question answers were not stored for this older attempt.
                          </p>
                          <p className="text-xs">
                            Every new quiz submitted from now on records each question, the
                            student&apos;s exact answer, the right answer, and the explanation.
                          </p>
                          {a.weakVerbs?.length > 0 && (
                            <p className="text-xs text-crimson-dark pt-1">
                              Saved missed areas: {a.weakVerbs.join(' · ')}
                            </p>
                          )}
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="inline-flex bg-white border border-sand p-0.5 rounded-lg text-xs font-semibold">
                            <button
                              type="button"
                              onClick={() => setReviewMode('mistakes')}
                              className={`px-3 py-1 rounded-md transition-colors ${
                                reviewMode === 'mistakes'
                                  ? 'bg-crimson text-white'
                                  : 'text-ink-muted hover:text-royal'
                              }`}
                            >
                              Mistakes Only ({mistakeResponses.length})
                            </button>
                            <button
                              type="button"
                              onClick={() => setReviewMode('all')}
                              className={`px-3 py-1 rounded-md transition-colors ${
                                reviewMode === 'all'
                                  ? 'bg-royal text-white'
                                  : 'text-ink-muted hover:text-royal'
                              }`}
                            >
                              All Questions ({responses.length})
                            </button>
                          </div>
                          <span className="text-xs text-ink-muted font-mono tabular-nums">
                            {responses.filter((r) => r.isCorrect).length} right ·{' '}
                            {mistakeResponses.length} wrong
                          </span>
                        </div>

                        {displayedResponses.length === 0 ? (
                          <div className="bg-pine-soft/45 border border-pine/25 rounded-lg p-4 text-sm text-pine font-medium">
                            Perfect attempt — zero mistakes recorded on this quiz!
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {displayedResponses.map((r, idx) => (
                              <div
                                key={`${a.id}-q-${idx}`}
                                className={`rounded-xl border p-4 bg-white space-y-2 ${
                                  r.isCorrect ? 'border-pine/30' : 'border-crimson/30'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-3">
                                  <div className="space-y-0.5 min-w-0">
                                    {r.focus && (
                                      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-subtle">
                                        {r.focus}
                                      </p>
                                    )}
                                    <p className="text-sm font-semibold text-royal leading-relaxed">
                                      {r.prompt}
                                    </p>
                                    {r.promptEn && (
                                      <p className="text-xs text-ink-muted italic">{r.promptEn}</p>
                                    )}
                                  </div>
                                  {r.isCorrect ? (
                                    <CheckCircle2 className="w-5 h-5 text-pine shrink-0 mt-0.5" />
                                  ) : (
                                    <XCircle className="w-5 h-5 text-crimson shrink-0 mt-0.5" />
                                  )}
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
                                  <div
                                    className={`px-3 py-2 rounded-lg border ${
                                      r.isCorrect
                                        ? 'bg-pine-soft/45 border-pine/25 text-pine'
                                        : 'bg-crimson-soft/45 border-crimson/25 text-crimson-dark'
                                    }`}
                                  >
                                    <span className="font-semibold block text-[11px] opacity-80">
                                      Student answered
                                    </span>
                                    <span className="font-medium">
                                      {r.studentAnswer || '(blank)'}
                                    </span>
                                  </div>
                                  {!r.isCorrect && (
                                    <div className="px-3 py-2 rounded-lg border bg-pine-soft/40 border-pine/25 text-pine">
                                      <span className="font-semibold block text-[11px] opacity-80">
                                        Correct answer
                                      </span>
                                      <span className="font-medium">
                                        {r.correctAnswer}
                                        {r.correctEn ? ` — ${r.correctEn}` : ''}
                                      </span>
                                    </div>
                                  )}
                                </div>

                                {r.explanation && (
                                  <p className="text-xs text-ink-muted leading-relaxed pt-0.5">
                                    <span className="font-semibold text-ink">Rule:</span>{' '}
                                    {r.explanation}
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
