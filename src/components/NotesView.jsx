import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { doc, getDoc } from 'firebase/firestore';
import {
  Lock,
  Search,
  Volume2,
  CheckCircle2,
  AlertTriangle,
  BookOpen,
  Clock,
  Send,
  FileText,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Columns2,
  X,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { speakFrench } from '../data/verbsData';
import { RichNoteRenderer } from './RichNoteRenderer';
import { CrimsonWave } from './BrandMark';
import { PdfViewerCard } from './PdfViewerCard';
import { logStudentActivity } from '../lib/activityTracker';
import { LessonQuizPlayer } from './LessonQuizPlayer';
import { SECTION_QUIZZES } from '../data/sectionQuizzes';

const SKILL_FILTERS = [
  'All',
  'Grammar',
  'Vocabulary',
  'Listening',
  'Reading',
  'Writing',
  'Speaking',
  'Exam Strategy',
];

const normalizeSkill = (value) => String(value || '').trim().toLowerCase();

function matchesSkillFilter(lesson, mod, skillFilter) {
  if (skillFilter === 'All') return true;
  const target = normalizeSkill(skillFilter);
  const lessonCategory = normalizeSkill(lesson?.category);
  const moduleSkill = normalizeSkill(mod?.skillFocus);
  return (
    lessonCategory === target ||
    moduleSkill === target ||
    lessonCategory.includes(target) ||
    moduleSkill.includes(target)
  );
}

export function NotesView({
  modules,
  lessons,
  catalogLoading,
  onNavigate,
  onAttemptSaved,
  onStartSectionQuiz,
}) {
  const {
    user,
    profile,
    isAdmin,
    isPaid,
    isAccessExpired,
    accessExpiresAtMs,
    accessRequest,
    completedLessons,
    toggleLessonCompleted,
    submitAccessRequest,
    openAuthModal,
  } = useAuth();

  const expiryDateText =
    !isAdmin && accessExpiresAtMs
      ? new Date(accessExpiresAtMs).toLocaleDateString('en-CA', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
      : '';

  const [skillFilter, setSkillFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLessonId, setSelectedLessonId] = useState(null);
  const [lessonContent, setLessonContent] = useState(null);
  const [contentLoading, setContentLoading] = useState(false);
  const [contentError, setContentError] = useState('');

  // Tabbed reader & lazy-loaded live quiz state
  const [readerTab, setReaderTab] = useState('notes'); // 'notes' | 'notePdf' | 'quiz' | 'practicePdf'
  const [splitStudy, setSplitStudy] = useState(false);
  const [lessonQuiz, setLessonQuiz] = useState(null);
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizError, setQuizError] = useState('');

  // Access request form state
  const [reqMessage, setReqMessage] = useState('');
  const [reqRef, setReqRef] = useState('');
  const [reqBusy, setReqBusy] = useState(false);
  const [reqSuccess, setReqSuccess] = useState('');
  const [reqError, setReqError] = useState('');

  const moduleById = useMemo(() => {
    const map = new Map();
    modules.forEach((mod) => map.set(mod.id, mod));
    return map;
  }, [modules]);

  const skillCounts = useMemo(() => {
    const counts = { All: lessons.length };
    SKILL_FILTERS.slice(1).forEach((skill) => {
      counts[skill] = lessons.filter((lesson) =>
        matchesSkillFilter(lesson, moduleById.get(lesson.moduleId) || null, skill)
      ).length;
    });
    return counts;
  }, [lessons, moduleById]);

  const visibleModules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch = (lesson, mod) => {
      if (!q) return true;
      return (
        (lesson.title || '').toLowerCase().includes(q) ||
        (lesson.summary || '').toLowerCase().includes(q) ||
        (lesson.category || '').toLowerCase().includes(q) ||
        (mod?.title || '').toLowerCase().includes(q) ||
        (mod?.skillFocus || '').toLowerCase().includes(q)
      );
    };

    const grouped = modules
      .map((mod) => {
        const modLessons = lessons
          .filter((lesson) => lesson.moduleId === mod.id)
          .filter((lesson) => matchesSkillFilter(lesson, mod, skillFilter))
          .filter((lesson) => matchesSearch(lesson, mod))
          .sort((a, b) => (a.order || 0) - (b.order || 0));

        if (modLessons.length === 0) return null;
        return { ...mod, lessons: modLessons };
      })
      .filter(Boolean);

    // Ensure lessons whose parent module is missing/unpublished are never silently hidden
    const ungroupedLessons = lessons
      .filter((lesson) => !moduleById.has(lesson.moduleId))
      .filter((lesson) => matchesSkillFilter(lesson, null, skillFilter))
      .filter((lesson) => matchesSearch(lesson, null))
      .sort((a, b) => (a.order || 0) - (b.order || 0));

    if (ungroupedLessons.length > 0) {
      grouped.push({
        id: '__ungrouped__',
        title: 'Other Lessons',
        skillFocus: skillFilter === 'All' ? 'Mixed Skills' : skillFilter,
        description: 'Lessons not currently attached to a published topic.',
        lessons: ungroupedLessons,
      });
    }

    return grouped;
  }, [modules, lessons, moduleById, skillFilter, searchQuery]);

  const readerScrollRef = useRef(null);

  const selectedLesson = useMemo(
    () => lessons.find((l) => l.id === selectedLessonId) || null,
    [lessons, selectedLessonId]
  );

  const selectedModule = useMemo(
    () => (selectedLesson ? modules.find((m) => m.id === selectedLesson.moduleId) || null : null),
    [modules, selectedLesson]
  );

  const selectedSessionNumber = useMemo(() => {
    if (!selectedLesson) return 1;
    const explicitOrder = parseInt(selectedLesson.order, 10);
    if (explicitOrder > 0) return explicitOrder;
    const siblings = lessons
      .filter((l) => l.moduleId === selectedLesson.moduleId)
      .sort((a, b) => (a.order || 0) - (b.order || 0));
    const idx = siblings.findIndex((l) => l.id === selectedLesson.id);
    return idx >= 0 ? idx + 1 : 1;
  }, [selectedLesson, lessons]);

  const closeReader = useCallback(() => {
    setSelectedLessonId(null);
    setSplitStudy(false);
  }, []);

  // Close reader if the selected lesson was removed from the catalog
  useEffect(() => {
    if (!catalogLoading && selectedLessonId && !lessons.some((l) => l.id === selectedLessonId)) {
      closeReader();
    }
  }, [catalogLoading, selectedLessonId, lessons, closeReader]);

  // Lock background scroll & support Escape key while the reader window is open
  useEffect(() => {
    if (!selectedLesson) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        closeReader();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedLesson, closeReader]);

  // Always start at the top of the reader window on lesson or tab change
  useEffect(() => {
    if (selectedLessonId && readerScrollRef.current) {
      readerScrollRef.current.scrollTop = 0;
    }
  }, [selectedLessonId, readerTab]);

  const canReadSelected =
    !!selectedLesson &&
    (isAdmin || selectedLesson.accessTier === 'free' || isPaid);

  const selectedHasNotePdf = Boolean(selectedLesson?.hasNotePdf);
  const selectedHasLiveQuiz = Boolean(selectedLesson?.hasLiveQuiz);
  const selectedHasPracticePdf = Boolean(selectedLesson?.hasPracticePdf);

  // Fetch protected lesson body from Firestore only when authorized
  useEffect(() => {
    let active = true;
    setLessonContent(null);
    setContentError('');
    setLessonQuiz(null);
    setQuizError('');
    setReaderTab('notes');
    setSplitStudy(false);

    if (!selectedLessonId || !canReadSelected) {
      setContentLoading(false);
      return undefined;
    }

    const fetchBody = async () => {
      setContentLoading(true);
      try {
        const snap = await getDoc(doc(db, 'lessonContents', selectedLessonId));
        if (!active) return;
        if (snap.exists()) {
          const data = snap.data();
          setLessonContent(data);
          logStudentActivity({
            user,
            profile,
            isAdmin,
            eventType: 'lesson_view',
            targetId: selectedLessonId,
            targetTitle: selectedLesson?.title || 'Lesson Note',
            category: selectedLesson?.category || 'Lesson',
            detail: selectedLesson?.weekNumber
              ? `Week ${selectedLesson.weekNumber} · ${selectedLesson.accessTier === 'paid' ? 'Paid' : 'Free'}`
              : '',
          });
          // If session is PDF-only (no written notes), open the Teaching Guide tab automatically
          const hasText = Boolean(
            (data.bodyMarkdown || '').trim() ||
              (data.keyRule || '').trim() ||
              (data.exampleFr || '').trim()
          );
          if (!hasText && selectedHasNotePdf) {
            setReaderTab('notePdf');
          } else if (!hasText && selectedHasLiveQuiz) {
            setReaderTab('quiz');
          } else if (!hasText && selectedHasPracticePdf) {
            setReaderTab('practicePdf');
          }
        } else {
          setContentError('Lesson content is not published yet.');
        }
      } catch (err) {
        if (!active) return;
        setContentError(
          'This lesson requires active paid access. If your instructor just approved you, refresh the page.'
        );
        handleFirestoreError(err, OperationType.GET, `lessonContents/${selectedLessonId}`);
      } finally {
        if (active) setContentLoading(false);
      }
    };

    fetchBody().catch(() => {
      // Handled inline in state above
    });

    return () => {
      active = false;
    };
  }, [
    selectedLessonId,
    canReadSelected,
    selectedHasNotePdf,
    selectedHasLiveQuiz,
    selectedHasPracticePdf,
    selectedLesson?.title,
    selectedLesson?.category,
    selectedLesson?.weekNumber,
    selectedLesson?.accessTier,
    user,
    profile,
    isAdmin,
  ]);

  // Log PDF and live quiz views when student switches tabs inside a readable lesson
  useEffect(() => {
    if (!selectedLesson || !canReadSelected) return;
    if (readerTab === 'notePdf') {
      logStudentActivity({
        user,
        profile,
        isAdmin,
        eventType: 'pdf_view',
        targetId: `${selectedLesson.id}_notePdf`,
        targetTitle: `${selectedLesson.title} (Teaching Guide)`,
        category: 'Teaching Guide PDF',
        detail: selectedLesson.category || '',
      });
    } else if (readerTab === 'practicePdf') {
      logStudentActivity({
        user,
        profile,
        isAdmin,
        eventType: 'pdf_view',
        targetId: `${selectedLesson.id}_practicePdf`,
        targetTitle: `${selectedLesson.title} (Practice Workbook)`,
        category: 'Practice PDF',
        detail: selectedLesson.category || '',
      });
    } else if (readerTab === 'quiz') {
      logStudentActivity({
        user,
        profile,
        isAdmin,
        eventType: 'quiz_start',
        targetId: `${selectedLesson.id}_liveQuiz`,
        targetTitle: `${selectedLesson.title} — Live Quiz`,
        category: 'Lesson Quiz',
        detail: selectedLesson.liveQuizCount ? `${selectedLesson.liveQuizCount} questions` : '',
      });
    }
  }, [readerTab, selectedLesson, canReadSelected, user, profile, isAdmin]);

  // Lazy-load protected live practice quiz when student opens Quiz tab or Side-by-Side mode
  useEffect(() => {
    let active = true;
    const needsQuiz = readerTab === 'quiz' || splitStudy;
    if (!needsQuiz || !selectedLessonId || !canReadSelected || !selectedHasLiveQuiz) {
      return undefined;
    }
    if (lessonQuiz && lessonQuiz.lessonId === selectedLessonId) {
      return undefined;
    }

    const fetchQuiz = async () => {
      setQuizLoading(true);
      setQuizError('');
      try {
        const snap = await getDoc(doc(db, 'lessonQuizzes', selectedLessonId));
        if (!active) return;
        if (snap.exists()) {
          setLessonQuiz(snap.data());
        } else {
          setQuizError('Practice quiz is not available for this session yet.');
        }
      } catch (err) {
        if (!active) return;
        setQuizError('Unable to load the practice quiz right now. Check your access and refresh.');
        handleFirestoreError(err, OperationType.GET, `lessonQuizzes/${selectedLessonId}`);
      } finally {
        if (active) setQuizLoading(false);
      }
    };

    fetchQuiz().catch(() => {});

    return () => {
      active = false;
    };
  }, [readerTab, splitStudy, selectedLessonId, canReadSelected, selectedHasLiveQuiz, lessonQuiz]);

  const handleRequestAccess = async (e) => {
    e.preventDefault();
    setReqBusy(true);
    setReqError('');
    setReqSuccess('');
    try {
      await submitAccessRequest({
        message: reqMessage,
        paymentReference: reqRef,
      });
      setReqSuccess('Request submitted! Your instructor will review and unlock your access shortly.');
      setReqMessage('');
      setReqRef('');
    } catch (err) {
      setReqError(err instanceof Error ? err.message : 'Unable to send request right now.');
    } finally {
      setReqBusy(false);
    }
  };

  const isCompleted = selectedLesson
    ? completedLessons.includes(selectedLesson.id)
    : false;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8 ff-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-sand pb-6">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
            Lesson-by-Lesson TCF Study · Notes, PDFs & Paired Quizzes
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-royal">
            Lessons & Study Library
          </h1>
          <CrimsonWave className="w-20 h-2.5" />
        </div>

        <div className="text-sm text-ink-muted flex flex-col md:items-end gap-1">
          <span className="font-medium text-ink">
            {isAdmin
              ? 'Instructor view · All lessons unlocked'
              : isAccessExpired
                ? `Paid access expired${expiryDateText ? ` on ${expiryDateText}` : ''} · Renew to unlock`
                : isPaid
                  ? expiryDateText
                    ? `Paid member · Active until ${expiryDateText}`
                    : 'Paid member · Full library unlocked'
                  : profile?.membershipStatus === 'pending'
                    ? 'Access request pending instructor approval'
                    : 'Free preview · Locked notes require approval'}
          </span>
          {!isPaid && user && (
            <span className="text-xs text-ink-subtle">
              Completed <span className="font-mono tabular-nums">{completedLessons.length}</span> lessons so far
            </span>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="space-y-4">
        <div className="relative max-w-xl">
          <Search className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search lessons, topics, or grammar guides..."
            className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-sand bg-white text-sm text-ink placeholder:text-ink-subtle focus:border-royal transition-colors"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {SKILL_FILTERS.map((skill) => {
            const active = skillFilter === skill;
            const count = skillCounts[skill] || 0;
            return (
              <button
                key={skill}
                onClick={() => setSkillFilter(skill)}
                className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 border transition-colors ${
                  active
                    ? 'bg-royal text-white border-royal'
                    : 'bg-white text-ink-muted border-sand hover:border-royal hover:text-royal'
                }`}
              >
                {skill}
                {!catalogLoading && lessons.length > 0 && (
                  <span
                    className={`ml-1.5 font-mono tabular-nums text-[11px] ${
                      active ? 'text-white/80' : 'text-ink-subtle'
                    }`}
                  >
                    ({count})
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Content Area */}
      {catalogLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-52 bg-white border border-sand rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : visibleModules.length === 0 ? (
        <div className="bg-white border border-sand rounded-2xl p-12 text-center space-y-3">
          <BookOpen className="w-8 h-8 text-royal mx-auto" />
          <h2 className="font-display text-2xl font-semibold text-royal">
            {lessons.length === 0
              ? 'Your lesson library is ready for its first handout'
              : 'No lessons matched your filter'}
          </h2>
          <p className="text-sm text-ink-muted max-w-md mx-auto">
            {lessons.length === 0
              ? isAdmin
                ? 'Open the Instructor Panel to add your first lesson PDF and paired quiz in one step.'
                : 'Your instructor is preparing TCF Canada lessons and practice quizzes. Check back soon or practice in the Verb Studio meanwhile.'
              : 'Try clearing your search term or switching back to All skills.'}
          </p>
          <div className="pt-2 flex items-center justify-center gap-3">
            {lessons.length === 0 && isAdmin ? (
              <button
                onClick={() => onNavigate('instructor')}
                className="px-5 py-2.5 rounded-lg bg-royal text-white text-sm font-semibold hover:bg-royal-dark transition-colors"
              >
                Open Instructor Panel
              </button>
            ) : lessons.length === 0 ? (
              <button
                onClick={() => onNavigate('verbs')}
                className="px-5 py-2.5 rounded-lg bg-royal text-white text-sm font-semibold hover:bg-royal-dark transition-colors"
              >
                Practice Verbs
              </button>
            ) : (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSkillFilter('All');
                }}
                className="px-5 py-2.5 rounded-lg border border-sand text-sm font-semibold text-royal hover:border-royal transition-colors"
              >
                Show All Notes
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className={visibleModules.length === 1 ? 'space-y-6' : 'grid grid-cols-1 lg:grid-cols-2 gap-6 items-start'}>
          {visibleModules.map((mod) => {
            const linkedQuiz = mod.linkedVerbSectionId
              ? SECTION_QUIZZES.find((q) => q.sectionId === mod.linkedVerbSectionId)
              : null;
            const hasObjectives = Array.isArray(mod.objectives) && mod.objectives.length > 0;
            const isSingleTopic = visibleModules.length === 1;
            const useTwoColLessons = isSingleTopic && mod.lessons.length > 1;

            return (
              <div
                key={mod.id}
                className={`bg-white border rounded-2xl overflow-hidden ${
                  mod.isCurrentWeek ? 'border-royal/50' : 'border-sand'
                }`}
              >
                <div className="px-5 py-4 bg-cream-soft/70 border-b border-sand space-y-1.5">
                  <p className="text-xs text-ink-muted font-medium">
                    <span className="font-mono tabular-nums font-semibold text-royal">
                      {mod.lessons.length} {mod.lessons.length === 1 ? 'lesson' : 'lessons'}
                    </span>
                    <span aria-hidden="true" className="mx-1.5">·</span>
                    <span>{mod.skillFocus}</span>
                    {mod.targetLevel && (
                      <>
                        <span aria-hidden="true" className="mx-1.5">·</span>
                        <span className="text-ink font-medium">{mod.targetLevel}</span>
                      </>
                    )}
                    {mod.estimatedHours && (
                      <>
                        <span aria-hidden="true" className="mx-1.5">·</span>
                        <span className="font-mono tabular-nums">{mod.estimatedHours}</span>
                      </>
                    )}
                    {mod.isCurrentWeek && (
                      <>
                        <span aria-hidden="true" className="mx-1.5">·</span>
                        <span className="text-crimson font-semibold">Focus</span>
                      </>
                    )}
                  </p>
                  <h2 className="font-display text-xl font-semibold text-royal leading-snug">
                    {mod.title}
                  </h2>
                  {mod.description && (
                    <p className="text-sm text-ink-muted leading-relaxed">
                      {mod.description}
                    </p>
                  )}
                  {(hasObjectives || mod.instructorTip || linkedQuiz) && (
                    <div className="pt-1.5 space-y-2">
                      {hasObjectives && (
                        <ul className="space-y-1 text-xs text-ink-muted leading-snug">
                          {mod.objectives.map((goal, idx) => (
                            <li key={idx} className="flex items-start gap-1.5">
                              <span className="text-pine font-bold mt-[1px]">✓</span>
                              <span>{goal}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                      {mod.instructorTip && (
                        <p className="text-xs text-royal/90 italic leading-snug">
                          Tip: {mod.instructorTip}
                        </p>
                      )}
                      {linkedQuiz && onStartSectionQuiz && (
                        <button
                          type="button"
                          onClick={() => onStartSectionQuiz(linkedQuiz.id)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-royal hover:text-crimson transition-colors"
                        >
                          Practice linked verbs: {linkedQuiz.title}
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div
                  className={
                    useTwoColLessons
                      ? 'grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:gap-px md:bg-sand'
                      : 'divide-y divide-sand'
                  }
                >
                  {mod.lessons.map((lesson, idx) => {
                    const unlocked = isAdmin || lesson.accessTier === 'free' || isPaid;
                    const done = completedLessons.includes(lesson.id);
                    const sessionNum = parseInt(lesson.order, 10) > 0 ? parseInt(lesson.order, 10) : idx + 1;
                    const spanFullRow =
                      useTwoColLessons &&
                      mod.lessons.length % 2 === 1 &&
                      idx === mod.lessons.length - 1;

                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => setSelectedLessonId(lesson.id)}
                        className={`group w-full text-left bg-white px-5 py-4 hover:bg-royal-soft/40 transition-colors flex items-start justify-between gap-4 ${
                          spanFullRow ? 'md:col-span-2' : ''
                        }`}
                      >
                        <div className="min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-muted">
                            <span className="font-mono tabular-nums font-semibold text-royal">
                              Session {sessionNum}
                            </span>
                            {lesson.category && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{lesson.category}</span>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span
                              className={
                                lesson.accessTier === 'free'
                                  ? 'text-pine font-medium'
                                  : unlocked
                                    ? 'text-royal font-medium'
                                    : 'text-crimson font-medium'
                              }
                            >
                              {lesson.accessTier === 'free'
                                ? 'Free preview'
                                : unlocked
                                  ? 'Unlocked'
                                  : 'Paid only'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">{lesson.estimatedMinutes} min</span>
                            {!lesson.isPublished && isAdmin && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-crimson font-semibold">Draft</span>
                              </>
                            )}
                          </div>

                          <h3 className="text-sm sm:text-base font-semibold text-ink group-hover:text-royal leading-snug transition-colors">
                            {lesson.title}
                          </h3>

                          {lesson.summary && (
                            <p className="text-xs text-ink-muted line-clamp-2 leading-relaxed">
                              {lesson.summary}
                            </p>
                          )}

                          <p className="text-xs text-ink-muted pt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            {lesson.hasNotePdf && (
                              <span className="text-royal font-medium">Teaching Guide</span>
                            )}
                            {lesson.hasPracticePdf && (
                              <span className="text-royal font-medium">
                                {lesson.hasNotePdf ? '· ' : ''}Practice Workbook
                              </span>
                            )}
                            {lesson.hasLiveQuiz && (
                              <span className="text-pine font-semibold">
                                {(lesson.hasNotePdf || lesson.hasPracticePdf) ? '· ' : ''}
                                Quiz ({lesson.liveQuizCount || 0})
                              </span>
                            )}
                            {!lesson.hasNotePdf && !lesson.hasPracticePdf && !lesson.hasLiveQuiz && (
                              <span>Study notes</span>
                            )}
                          </p>
                        </div>

                        <div className="shrink-0 flex flex-col items-end justify-between gap-2 pt-0.5">
                          {done ? (
                            <CheckCircle2 className="w-4 h-4 text-pine" aria-label="Completed" />
                          ) : !unlocked ? (
                            <Lock className="w-4 h-4 text-crimson" aria-label="Locked" />
                          ) : (
                            <ArrowRight className="w-4 h-4 text-royal group-hover:translate-x-0.5 transition-transform" />
                          )}
                          <span className="text-[11px] font-semibold text-royal">
                            {unlocked ? 'Open' : 'Unlock'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Dedicated Lesson Reader Window docked cleanly below TopNav via portal */}
      {selectedLesson &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={selectedLesson.title}
            className="fixed inset-x-0 top-[65px] bottom-0 z-20 bg-cream flex flex-col"
          >
            {/* Sticky Reader Toolbar */}
            <header className="bg-white border-b border-sand px-3.5 sm:px-6 py-3 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                <button
                  type="button"
                  onClick={closeReader}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-sand text-xs sm:text-sm font-semibold text-royal hover:border-royal hover:bg-royal-soft/40 transition-colors shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span className="hidden sm:inline">Lessons</span>
                </button>
                <div className="min-w-0">
                <p className="text-[11px] text-ink-muted truncate font-medium">
                  <span className="font-semibold text-royal">
                    {selectedModule?.title || 'Lesson'}
                  </span>
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  <span className="font-mono tabular-nums">Session {selectedSessionNumber}</span>
                </p>
                <h2 className="text-sm sm:text-base font-semibold text-ink truncate leading-tight">
                  {selectedLesson.title}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {canReadSelected && selectedLesson.hasLiveQuiz && (
                <button
                  type="button"
                  onClick={() => {
                    if (splitStudy) {
                      setSplitStudy(false);
                    } else {
                      if (readerTab === 'quiz') {
                        setReaderTab(selectedLesson.hasNotePdf ? 'notePdf' : 'notes');
                      }
                      setSplitStudy(true);
                    }
                  }}
                  className={`hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    splitStudy
                      ? 'bg-royal text-white'
                      : 'border border-royal/30 text-royal hover:border-royal hover:bg-royal-soft/40'
                  }`}
                >
                  <Columns2 className="w-3.5 h-3.5" />
                  {splitStudy ? 'Exit Side-by-Side' : 'Side-by-Side Quiz'}
                </button>
              )}
              {canReadSelected && selectedLesson.hasLiveQuiz && !splitStudy && readerTab !== 'quiz' && (
                <button
                  type="button"
                  onClick={() => setReaderTab('quiz')}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-pine text-white text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Take Quiz ({selectedLesson.liveQuizCount || 0})
                </button>
              )}
              {canReadSelected && user && (
                <button
                  type="button"
                  onClick={() => toggleLessonCompleted(selectedLesson.id)}
                  className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    isCompleted
                      ? 'bg-pine-soft text-pine'
                      : 'border border-sand text-ink-muted hover:border-pine hover:text-pine'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {isCompleted ? 'Completed' : 'Mark Complete'}
                </button>
              )}
              <button
                type="button"
                onClick={closeReader}
                aria-label="Close lesson reader"
                className="p-2 rounded-lg border border-sand text-ink-muted hover:text-royal hover:border-royal transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </header>

          {/* Scrollable Lesson Reader Body */}
          <div ref={readerScrollRef} className="flex-1 overflow-y-auto px-3 sm:px-6 py-4 sm:py-8">
            <div
              className={`mx-auto w-full ${
                splitStudy ? 'max-w-7xl' : 'max-w-5xl'
              } bg-white border border-sand rounded-2xl p-4 sm:p-8 lg:p-10 space-y-6`}
            >
              {/* Lesson Title & Meta */}
              <div className="space-y-3 border-b border-sand pb-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-ink-muted font-medium">
                    <span className="font-mono tabular-nums font-semibold text-royal">
                      Session {selectedSessionNumber}
                    </span>
                    <span aria-hidden="true" className="mx-1.5">·</span>
                    <span>{selectedLesson.category}</span>
                    <span aria-hidden="true" className="mx-1.5">·</span>
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                      <Clock className="w-3.5 h-3.5" />
                      {selectedLesson.estimatedMinutes} min
                    </span>
                    <span aria-hidden="true" className="mx-1.5">·</span>
                    <span
                      className={
                        selectedLesson.accessTier === 'free'
                          ? 'text-pine font-semibold'
                          : canReadSelected
                            ? 'text-royal font-semibold'
                            : 'text-crimson font-semibold'
                      }
                    >
                      {selectedLesson.accessTier === 'free'
                        ? 'Free Preview'
                        : canReadSelected
                          ? 'Paid Unlocked'
                          : 'Paid Members Only'}
                    </span>
                  </p>

                  {/* Mobile completion button */}
                  {canReadSelected && user && (
                    <button
                      type="button"
                      onClick={() => toggleLessonCompleted(selectedLesson.id)}
                      className={`sm:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        isCompleted
                          ? 'bg-pine-soft text-pine'
                          : 'border border-sand text-ink-muted hover:border-pine hover:text-pine'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {isCompleted ? 'Completed' : 'Mark Complete'}
                    </button>
                  )}
                </div>

                <h1 className="font-display text-2xl sm:text-3xl font-semibold text-royal leading-tight">
                  {selectedLesson.title}
                </h1>
                {selectedLesson.summary && (
                  <p className="text-sm sm:text-base text-ink-muted leading-relaxed max-w-[70ch]">
                    {selectedLesson.summary}
                  </p>
                )}
              </div>

              {/* Protected Content OR Locked Paywall */}
              {!canReadSelected ? (
                <div className="bg-cream-soft/70 border border-sand rounded-xl p-6 sm:p-8 space-y-5">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-crimson-soft text-crimson flex items-center justify-center shrink-0">
                      <Lock className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="font-display text-xl font-semibold text-royal">
                        {isAccessExpired
                          ? 'Your paid access has expired'
                          : 'Enrolled student material'}
                      </h3>
                      <p className="text-sm text-ink-muted leading-relaxed max-w-xl">
                        {isAccessExpired
                          ? `Your subscription ended${expiryDateText ? ` on ${expiryDateText}` : ''}. Submit a renewal request below or message your instructor to extend your access.`
                          : 'This lesson body is protected for approved Franco Flow students. Request access after enrollment and your instructor will unlock the full library manually.'}
                      </p>
                    </div>
                  </div>

                  {!user ? (
                    <div className="pt-2">
                      <button
                        onClick={() => openAuthModal('signin')}
                        className="px-5 py-2.5 rounded-lg bg-royal text-white text-sm font-semibold hover:bg-royal-dark transition-colors"
                      >
                        Sign In or Create Account to Request Access
                      </button>
                    </div>
                  ) : profile?.membershipStatus === 'pending' || accessRequest?.status === 'pending' ? (
                    <div className="bg-white border border-sand rounded-lg p-4 space-y-1">
                      <p className="text-sm font-semibold text-royal">
                        Your paid access request is pending approval
                      </p>
                      <p className="text-xs text-ink-muted">
                        Once your instructor marks your account as Paid in the Instructor Panel,
                        all locked modules and notes will open automatically.
                      </p>
                    </div>
                  ) : (
                    <form onSubmit={handleRequestAccess} className="space-y-4 max-w-lg pt-1">
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-ink">
                          Batch or payment reference (optional)
                        </label>
                        <input
                          type="text"
                          value={reqRef}
                          onChange={(e) => setReqRef(e.target.value)}
                          maxLength={120}
                          placeholder="e.g., Interac e-Transfer / January Evening Batch"
                          className="w-full px-3.5 py-2 rounded-lg border border-sand bg-white text-sm text-ink focus:border-royal transition-colors"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-ink">
                          Note to instructor (optional)
                        </label>
                        <textarea
                          rows={2}
                          value={reqMessage}
                          onChange={(e) => setReqMessage(e.target.value)}
                          maxLength={600}
                          placeholder="Target exam date, current level, or enrollment details..."
                          className="w-full px-3.5 py-2 rounded-lg border border-sand bg-white text-sm text-ink focus:border-royal transition-colors"
                        />
                      </div>
                      {reqError && <p className="text-xs text-crimson font-medium">{reqError}</p>}
                      {reqSuccess && <p className="text-xs text-pine font-medium">{reqSuccess}</p>}
                      <button
                        type="submit"
                        disabled={reqBusy}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-royal text-white text-sm font-semibold hover:bg-royal-dark disabled:opacity-60 transition-colors"
                      >
                        <Send className="w-4 h-4" />
                        {reqBusy ? 'Submitting...' : 'Request Paid Access'}
                      </button>
                    </form>
                  )}
                </div>
              ) : contentLoading ? (
                <div className="space-y-4">
                  <div className="h-20 bg-cream-soft rounded-xl animate-pulse" />
                  <div className="h-4 bg-cream-soft rounded w-3/4 animate-pulse" />
                  <div className="h-4 bg-cream-soft rounded w-full animate-pulse" />
                  <div className="h-4 bg-cream-soft rounded w-5/6 animate-pulse" />
                </div>
              ) : contentError ? (
                <div className="bg-crimson-soft/50 border border-crimson/20 rounded-xl p-5 text-sm text-crimson-dark">
                  {contentError}
                </div>
              ) : lessonContent ? (
                <div className="space-y-6">
                  {/* Segmented Lesson Tabs */}
                  {(selectedLesson.hasNotePdf ||
                    selectedLesson.hasLiveQuiz ||
                    selectedLesson.hasPracticePdf) && (
                    <div className="flex flex-wrap gap-1.5 bg-cream-soft border border-sand p-1 rounded-xl">
                      {Boolean(
                        (lessonContent.bodyMarkdown || '').trim() ||
                          (lessonContent.keyRule || '').trim() ||
                          (lessonContent.exampleFr || '').trim()
                      ) && (
                        <button
                          type="button"
                          onClick={() => setReaderTab('notes')}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                            readerTab === 'notes'
                              ? 'bg-white text-royal border border-sand'
                              : 'text-ink-muted hover:text-royal'
                          }`}
                        >
                          <BookOpen className="w-4 h-4" />
                          Study Notes
                        </button>
                      )}
                      {selectedLesson.hasNotePdf && (
                        <button
                          type="button"
                          onClick={() => setReaderTab('notePdf')}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                            readerTab === 'notePdf'
                              ? 'bg-white text-royal border border-sand'
                              : 'text-ink-muted hover:text-royal'
                          }`}
                        >
                          <FileText className="w-4 h-4" />
                          Teaching Guide
                        </button>
                      )}
                      {!splitStudy && selectedLesson.hasLiveQuiz && (
                        <button
                          type="button"
                          onClick={() => setReaderTab('quiz')}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                            readerTab === 'quiz'
                              ? 'bg-white text-pine border border-sand'
                              : 'text-ink-muted hover:text-pine'
                          }`}
                        >
                          <Sparkles className="w-4 h-4" />
                          Practice Quiz
                          <span className="font-mono tabular-nums text-[11px] opacity-80">
                            ({selectedLesson.liveQuizCount || 0})
                          </span>
                        </button>
                      )}
                      {selectedLesson.hasPracticePdf && (
                        <button
                          type="button"
                          onClick={() => setReaderTab('practicePdf')}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                            readerTab === 'practicePdf'
                              ? 'bg-white text-royal border border-sand'
                              : 'text-ink-muted hover:text-royal'
                          }`}
                        >
                          <FileText className="w-4 h-4" />
                          Practice Workbook
                        </button>
                      )}
                    </div>
                  )}

                  {/* Main Lesson Area (+ Side-by-Side Quiz when enabled on desktop) */}
                  <div className={splitStudy && selectedLesson.hasLiveQuiz ? 'grid grid-cols-1 lg:grid-cols-2 gap-6 items-start' : ''}>
                    <div className="min-w-0">
                      {/* TAB: Written Study Notes */}
                      {readerTab === 'notes' && (
                        <div className="space-y-7">
                          {lessonContent.keyRule && (
                            <div className="bg-royal-soft/60 border border-royal/20 rounded-xl p-5 space-y-1.5">
                              <p className="text-xs font-semibold uppercase tracking-[0.1em] text-royal">
                                Key Rule to Remember
                              </p>
                              <p className="text-sm sm:text-[15px] text-ink font-medium leading-relaxed">
                                {lessonContent.keyRule}
                              </p>
                            </div>
                          )}

                          <RichNoteRenderer content={lessonContent.bodyMarkdown} />

                          {lessonContent.exampleFr && (
                            <div className="bg-cream-soft/70 border border-sand rounded-xl p-5 space-y-1.5">
                              <div className="flex items-start justify-between gap-3">
                                <div className="space-y-1">
                                  <p className="text-xs font-semibold uppercase tracking-[0.1em] text-ink-muted">
                                    Example in Context
                                  </p>
                                  <p className="text-base font-semibold text-royal">
                                    {lessonContent.exampleFr}
                                  </p>
                                </div>
                                <button
                                  onClick={() => speakFrench(lessonContent.exampleFr)}
                                  aria-label="Listen to French example"
                                  className="p-2 rounded-lg text-royal hover:bg-white transition-colors shrink-0"
                                >
                                  <Volume2 className="w-4 h-4" />
                                </button>
                              </div>
                              {lessonContent.exampleEn && (
                                <p className="text-sm text-ink-muted">{lessonContent.exampleEn}</p>
                              )}
                            </div>
                          )}

                          {(lessonContent.mistakeWrong || lessonContent.mistakeRight) && (
                            <div className="bg-crimson-soft/45 border border-crimson/20 rounded-xl p-5 space-y-2">
                              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-crimson">
                                <AlertTriangle className="w-4 h-4" />
                                Common TCF Mistake to Avoid
                              </div>
                              {lessonContent.mistakeWrong && (
                                <p className="text-sm text-crimson-dark">
                                  Avoid: <span className="line-through font-medium">{lessonContent.mistakeWrong}</span>
                                </p>
                              )}
                              {lessonContent.mistakeRight && (
                                <p className="text-sm text-pine font-semibold">
                                  Better: {lessonContent.mistakeRight}
                                </p>
                              )}
                              {lessonContent.mistakeWhy && (
                                <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                                  {lessonContent.mistakeWhy}
                                </p>
                              )}
                            </div>
                          )}

                          {/* Quiet CTA to jump straight into Lesson PDF or Live Practice Quiz */}
                          {(selectedLesson.hasNotePdf || selectedLesson.hasLiveQuiz) && (
                            <div className="pt-2 border-t border-sand flex flex-wrap items-center justify-between gap-3">
                              <p className="text-xs text-ink-muted">
                                Continue this lesson with its attached materials:
                              </p>
                              <div className="flex flex-wrap gap-2">
                                {selectedLesson.hasNotePdf && (
                                  <button
                                    type="button"
                                    onClick={() => setReaderTab('notePdf')}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-sand bg-white text-xs font-semibold text-royal hover:border-royal transition-colors"
                                  >
                                    Open Teaching Guide
                                  </button>
                                )}
                                {selectedLesson.hasLiveQuiz && (
                                  <button
                                    type="button"
                                    onClick={() => setReaderTab('quiz')}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-royal text-white text-xs font-semibold hover:bg-royal-dark transition-colors"
                                  >
                                    Start Practice Quiz
                                    <ArrowRight className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* TAB: Teaching Guide PDF Viewer */}
                      {readerTab === 'notePdf' && selectedLesson.hasNotePdf && (
                        <PdfViewerCard
                          lessonId={selectedLesson.id}
                          kind="note"
                          sessionNumber={selectedSessionNumber}
                          fileName={selectedLesson.notePdfName}
                          fileSize={selectedLesson.notePdfSize}
                          totalChunks={selectedLesson.notePdfChunks}
                          label="Teaching Guide"
                        />
                      )}

                      {/* TAB: Live Practice Quiz Player (when NOT in side-by-side mode) */}
                      {!splitStudy && readerTab === 'quiz' && selectedLesson.hasLiveQuiz && (
                        quizLoading ? (
                          <div className="border border-sand rounded-2xl p-8 space-y-4 bg-cream-soft/30">
                            <div className="h-5 bg-sand/60 rounded w-1/3 animate-pulse" />
                            <div className="h-12 bg-sand/40 rounded-lg animate-pulse" />
                            <div className="h-12 bg-sand/40 rounded-lg animate-pulse" />
                            <div className="h-12 bg-sand/40 rounded-lg animate-pulse" />
                          </div>
                        ) : quizError ? (
                          <div className="bg-crimson-soft/50 border border-crimson/20 rounded-xl p-5 text-sm text-crimson-dark">
                            {quizError}
                          </div>
                        ) : lessonQuiz ? (
                          <LessonQuizPlayer
                            lessonId={selectedLesson.id}
                            lessonTitle={selectedLesson.title}
                            quizTitle={lessonQuiz.title}
                            questions={lessonQuiz.questions}
                            sourceFileName={lessonQuiz.sourceFileName}
                            onAttemptSaved={onAttemptSaved}
                            onBackToNotes={() =>
                              setReaderTab(selectedLesson.hasNotePdf ? 'notePdf' : 'notes')
                            }
                          />
                        ) : null
                      )}

                      {/* TAB: Practice Workbook PDF Viewer */}
                      {readerTab === 'practicePdf' && selectedLesson.hasPracticePdf && (
                        <PdfViewerCard
                          lessonId={selectedLesson.id}
                          kind="practice"
                          sessionNumber={selectedSessionNumber}
                          fileName={selectedLesson.practicePdfName}
                          fileSize={selectedLesson.practicePdfSize}
                          totalChunks={selectedLesson.practicePdfChunks}
                          label="Practice Workbook"
                        />
                      )}
                    </div>

                    {/* Side-by-Side Paired Quiz Column */}
                    {splitStudy && selectedLesson.hasLiveQuiz && (
                      <div className="min-w-0 lg:sticky lg:top-2">
                        {quizLoading ? (
                          <div className="border border-sand rounded-2xl p-8 space-y-4 bg-cream-soft/30">
                            <div className="h-5 bg-sand/60 rounded w-1/3 animate-pulse" />
                            <div className="h-12 bg-sand/40 rounded-lg animate-pulse" />
                            <div className="h-12 bg-sand/40 rounded-lg animate-pulse" />
                            <div className="h-12 bg-sand/40 rounded-lg animate-pulse" />
                          </div>
                        ) : quizError ? (
                          <div className="bg-crimson-soft/50 border border-crimson/20 rounded-xl p-5 text-sm text-crimson-dark">
                            {quizError}
                          </div>
                        ) : lessonQuiz ? (
                          <LessonQuizPlayer
                            lessonId={selectedLesson.id}
                            lessonTitle={selectedLesson.title}
                            quizTitle={lessonQuiz.title}
                            questions={lessonQuiz.questions}
                            sourceFileName={lessonQuiz.sourceFileName}
                            onAttemptSaved={onAttemptSaved}
                            onBackToNotes={() => setSplitStudy(false)}
                          />
                        ) : null}
                      </div>
                    )}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
