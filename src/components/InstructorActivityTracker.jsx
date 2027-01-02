import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  ClipboardCheck,
  FileText,
  Languages,
  Play,
  RefreshCw,
  Search,
  User,
} from 'lucide-react';

const EVENT_META = {
  lesson_view: {
    label: 'Lesson Note',
    group: 'lessons',
    icon: BookOpen,
    colorClass: 'text-royal bg-royal-soft/60 border-royal/20',
  },
  pdf_view: {
    label: 'PDF Viewed',
    group: 'pdfs',
    icon: FileText,
    colorClass: 'text-crimson-dark bg-crimson-soft/60 border-crimson/20',
  },
  quiz_start: {
    label: 'Quiz Started',
    group: 'quizzes',
    icon: Play,
    colorClass: 'text-royal bg-cream-soft border-sand',
  },
  quiz_complete: {
    label: 'Quiz Completed',
    group: 'quizzes',
    icon: ClipboardCheck,
    colorClass: 'text-pine bg-pine-soft/60 border-pine/25',
  },
  verb_section: {
    label: 'Verb Section',
    group: 'verbs',
    icon: Languages,
    colorClass: 'text-ink-muted bg-cream-soft border-sand',
  },
};

function toMillis(ts) {
  if (!ts) return null;
  if (typeof ts.toMillis === 'function') return ts.toMillis();
  if (typeof ts.seconds === 'number') return ts.seconds * 1000;
  if (ts instanceof Date) return ts.getTime();
  const parsed = new Date(ts).getTime();
  return Number.isNaN(parsed) ? null : parsed;
}

function formatRelative(ts) {
  const ms = toMillis(ts);
  if (ms === null) return '—';
  const diffMin = Math.floor((Date.now() - ms) / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  try {
    return new Date(ms).toLocaleDateString('en-CA', {
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return '—';
  }
}

function formatExactTime(ts) {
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

export function InstructorActivityTracker({
  activities,
  loading,
  onRefresh,
}) {
  const [selectedStudentId, setSelectedStudentId] = useState('all');
  const [groupFilter, setGroupFilter] = useState('all'); // 'all' | 'lessons' | 'pdfs' | 'quizzes' | 'verbs'
  const [searchQuery, setSearchQuery] = useState('');

  // Per-student engagement summary
  const studentCards = useMemo(() => {
    const map = new Map();
    activities.forEach((ev) => {
      const uid = ev.userId || ev.studentEmail || 'unknown';
      if (!map.has(uid)) {
        map.set(uid, {
          userId: uid,
          name: ev.studentName || 'Student',
          email: ev.studentEmail || '',
          total: 0,
          lessons: 0,
          pdfs: 0,
          quizzes: 0,
          verbs: 0,
          lastMs: 0,
          lastAt: null,
          lastTitle: '',
        });
      }
      const entry = map.get(uid);
      entry.total += 1;
      const meta = EVENT_META[ev.eventType];
      if (meta?.group === 'lessons') entry.lessons += 1;
      else if (meta?.group === 'pdfs') entry.pdfs += 1;
      else if (meta?.group === 'quizzes') entry.quizzes += 1;
      else if (meta?.group === 'verbs') entry.verbs += 1;

      const ms = toMillis(ev.createdAt) || 0;
      if (ms >= entry.lastMs) {
        entry.lastMs = ms;
        entry.lastAt = ev.createdAt;
        entry.lastTitle = ev.targetTitle || '';
      }
    });
    return Array.from(map.values()).sort((a, b) => b.lastMs - a.lastMs);
  }, [activities]);

  const filteredActivities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activities.filter((ev) => {
      if (selectedStudentId !== 'all' && ev.userId !== selectedStudentId) return false;
      if (groupFilter !== 'all') {
        const meta = EVENT_META[ev.eventType];
        if (!meta || meta.group !== groupFilter) return false;
      }
      if (!q) return true;
      return (
        String(ev.studentName || '').toLowerCase().includes(q) ||
        String(ev.studentEmail || '').toLowerCase().includes(q) ||
        String(ev.targetTitle || '').toLowerCase().includes(q) ||
        String(ev.category || '').toLowerCase().includes(q) ||
        String(ev.detail || '').toLowerCase().includes(q)
      );
    });
  }, [activities, selectedStudentId, groupFilter, searchQuery]);

  const kpis = useMemo(() => {
    const weekAgo = Date.now() - 7 * 86_400_000;
    const activeWeek = new Set(
      activities
        .filter((ev) => (toMillis(ev.createdAt) || 0) >= weekAgo)
        .map((ev) => ev.userId)
    ).size;
    const lessonsAndPdfs = filteredActivities.filter(
      (ev) => ev.eventType === 'lesson_view' || ev.eventType === 'pdf_view'
    ).length;
    const quizActions = filteredActivities.filter(
      (ev) => ev.eventType === 'quiz_start' || ev.eventType === 'quiz_complete'
    ).length;
    return {
      activeWeek,
      total: filteredActivities.length,
      lessonsAndPdfs,
      quizActions,
    };
  }, [activities, filteredActivities]);

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-sand rounded-xl p-5">
          <p className="text-xs text-ink-muted font-medium">Active Students (7d)</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-royal mt-1">
            {kpis.activeWeek}
          </p>
        </div>
        <div className="bg-white border border-sand rounded-xl p-5">
          <p className="text-xs text-ink-muted font-medium">Logged Actions</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-royal mt-1">
            {kpis.total}
          </p>
        </div>
        <div className="bg-white border border-sand rounded-xl p-5">
          <p className="text-xs text-ink-muted font-medium">Lessons &amp; PDFs Viewed</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-royal mt-1">
            {kpis.lessonsAndPdfs}
          </p>
        </div>
        <div className="bg-white border border-sand rounded-xl p-5">
          <p className="text-xs text-ink-muted font-medium">Quiz Activity</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-pine mt-1">
            {kpis.quizActions}
          </p>
        </div>
      </div>

      {/* Per-Student Engagement Summary */}
      {studentCards.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-[0.1em] text-ink-muted">
              Student Engagement ({studentCards.length}) — click to filter feed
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
            {studentCards.map((s) => {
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
                      <p className="text-[11px] text-ink-subtle truncate mt-0.5">{s.email}</p>
                    </div>
                    <span className="text-[11px] font-medium text-ink-muted whitespace-nowrap shrink-0">
                      {formatRelative(s.lastAt)}
                    </span>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-ink-muted font-mono tabular-nums">
                    <span>{s.lessons} notes</span>
                    <span>{s.pdfs} PDFs</span>
                    <span>{s.quizzes} quizzes</span>
                    <span>{s.verbs} verbs</span>
                  </div>
                  {s.lastTitle && (
                    <p className="mt-1.5 text-[11px] text-royal truncate">
                      Last: {s.lastTitle}
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Filters & Search */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-3 justify-between">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search student or content title..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-sand bg-white text-sm text-ink placeholder:text-ink-subtle focus:border-royal"
            />
          </div>

          <div className="inline-flex bg-cream-soft border border-sand p-0.5 rounded-lg text-xs font-semibold">
            {[
              { id: 'all', label: 'All' },
              { id: 'lessons', label: 'Lessons' },
              { id: 'pdfs', label: 'PDFs' },
              { id: 'quizzes', label: 'Quizzes' },
              { id: 'verbs', label: 'Verbs' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setGroupFilter(f.id)}
                className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap ${
                  groupFilter === f.id
                    ? 'bg-white text-royal border border-sand'
                    : 'text-ink-muted hover:text-royal'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <select
            value={selectedStudentId}
            onChange={(e) => setSelectedStudentId(e.target.value)}
            aria-label="Filter activity by student"
            className="px-3 py-2 rounded-lg border border-sand bg-white text-sm text-ink focus:border-royal"
          >
            <option value="all">All Students</option>
            {studentCards.map((s) => (
              <option key={s.userId} value={s.userId}>
                {s.name} ({s.total})
              </option>
            ))}
          </select>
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

      {/* Activity Timeline */}
      {loading ? (
        <div className="h-48 bg-white border border-sand rounded-xl animate-pulse" />
      ) : filteredActivities.length === 0 ? (
        <div className="bg-white border border-sand rounded-xl p-10 text-center space-y-2">
          <p className="font-display text-xl text-royal">
            {activities.length === 0 ? 'No student activity logged yet' : 'No matching activity'}
          </p>
          <p className="text-sm text-ink-muted">
            {activities.length === 0
              ? 'As signed-in students read lessons, view PDFs, take quizzes, or explore verb sections, their activity appears here automatically.'
              : 'Try clearing the search text or changing the student/content filter.'}
          </p>
        </div>
      ) : (
        <div className="bg-white border border-sand rounded-xl divide-y divide-sand">
          {filteredActivities.map((ev) => {
            const meta = EVENT_META[ev.eventType] || EVENT_META.lesson_view;
            const Icon = meta.icon;
            return (
              <div
                key={ev.id}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-cream-soft/25 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${meta.colorClass}`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-sm text-ink leading-snug">
                      <span className="font-semibold">{ev.studentName}</span>{' '}
                      <span className="text-ink-muted">· {meta.label} ·</span>{' '}
                      <span className="font-medium text-royal">{ev.targetTitle}</span>
                    </p>
                    <p className="text-xs text-ink-muted truncate">
                      {[ev.category, ev.detail].filter(Boolean).join(' — ') || ev.studentEmail}
                    </p>
                  </div>
                </div>
                <div className="sm:text-right shrink-0 pl-11 sm:pl-0">
                  <p className="text-xs font-medium text-ink">{formatRelative(ev.createdAt)}</p>
                  <p className="text-[11px] text-ink-subtle font-mono tabular-nums">
                    {formatExactTime(ev.createdAt)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
