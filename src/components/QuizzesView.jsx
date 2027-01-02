import React, { useEffect, useMemo, useRef, useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import {
  Award,
  CheckCircle2,
  ChevronRight,
  Flame,
  History,
  Languages,
  Layers,
  RotateCcw,
  Volume2,
  XCircle,
  Play,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useAuth } from '../context/AuthContext';
import {
  ALL_QUIZ_TOPICS,
  MEGA_QUIZZES,
  SECTION_QUIZZES,
  SKILL_QUIZZES,
  getClbBand,
} from '../data/quizzesData';
import { VERB_SECTIONS, speakFrench } from '../data/verbsData';
import { CrimsonWave } from './BrandMark';
import { ClickableFrenchText } from './ClickableFrenchText';
import {
  fetchAnswerTranslation,
  getCachedAnswerTranslation,
} from '../lib/quizTranslation';
import {
  buildQuizResponseRecord,
  logStudentActivity,
} from '../lib/activityTracker';

function formatDate(ts) {
  if (!ts) return 'Just now';
  try {
    const date = typeof ts.toDate === 'function' ? ts.toDate() : new Date(ts);
    return date.toLocaleDateString('en-CA', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '—';
  }
}

function getQuizParts(topic) {
  const qs = Array.isArray(topic?.questions) ? topic.questions : [];
  const order = [];
  const map = new Map();
  qs.forEach((q) => {
    const label = String(q?.focus || '').trim() || 'General Practice';
    const key = label.toLowerCase();
    if (!map.has(key)) {
      map.set(key, { key, label, questions: [] });
      order.push(key);
    }
    map.get(key).questions.push(q);
  });
  return order.map((key, idx) => ({
    ...map.get(key),
    partNumber: idx + 1,
  }));
}

export function QuizzesView({
  attempts,
  attemptsLoading,
  onAttemptSaved,
  onNavigate,
  initialTopicId,
  onConsumeInitialTopic,
}) {
  const { user, profile, isAdmin, masteredVerbs, openAuthModal } = useAuth();
  const responsesRef = useRef([]);
  const [subTab, setSubTab] = useState('practice'); // 'practice' | 'history'
  const [practiceGroup, setPracticeGroup] = useState('sections'); // 'sections' | 'skills' | 'mega'
  const [activeTopic, setActiveTopic] = useState(null);
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [score, setScore] = useState(0);
  const [missedFocus, setMissedFocus] = useState([]);
  const [quizDone, setQuizDone] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [historyFilter, setHistoryFilter] = useState('all');
  const [showEnglish, setShowEnglish] = useState(() => {
    try {
      const saved = localStorage.getItem('ff_quiz_en');
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });
  const [liveAnswerEn, setLiveAnswerEn] = useState({
    loading: false,
    correctEn: '',
    fullSentenceEn: '',
  });

  const activeQuestion =
    activeTopic && !quizDone ? activeTopic.questions[quizIndex] : null;

  useEffect(() => {
    if (selectedOption === null || !showEnglish || !activeQuestion) {
      setLiveAnswerEn({ loading: false, correctEn: '', fullSentenceEn: '' });
      return undefined;
    }
    const staticCorrectEn = String(activeQuestion.correctEn || '').trim();
    const staticPromptEn = String(activeQuestion.promptEn || '').trim();
    const hasBlank = /_{2,}/.test(String(activeQuestion.prompt || ''));
    if (staticCorrectEn && (staticPromptEn || !hasBlank)) {
      const fullSentenceEn =
        hasBlank && /_{2,}/.test(staticPromptEn)
          ? staticPromptEn.replace(/_{2,}/, staticCorrectEn)
          : !hasBlank
            ? staticPromptEn
            : '';
      setLiveAnswerEn({
        loading: false,
        correctEn: staticCorrectEn,
        fullSentenceEn,
      });
      return undefined;
    }
    const cached = getCachedAnswerTranslation(activeQuestion.prompt, activeQuestion.correct);
    if (cached) {
      setLiveAnswerEn({
        loading: false,
        correctEn: staticCorrectEn || cached.correctEn,
        fullSentenceEn: cached.fullSentenceEn || '',
      });
      return undefined;
    }
    const hasSentence =
      hasBlank ||
      String(activeQuestion.prompt || '').trim().split(/\s+/).length >= 4;
    if (staticCorrectEn && !hasSentence) {
      setLiveAnswerEn({ loading: false, correctEn: staticCorrectEn, fullSentenceEn: '' });
      return undefined;
    }
    let cancelled = false;
    setLiveAnswerEn({ loading: !staticCorrectEn, correctEn: staticCorrectEn, fullSentenceEn: '' });
    fetchAnswerTranslation(activeQuestion.prompt, activeQuestion.correct)
      .then((res) => {
        if (cancelled) return;
        setLiveAnswerEn({
          loading: false,
          correctEn: staticCorrectEn || res.correctEn || '',
          fullSentenceEn: res.fullSentenceEn || '',
        });
      })
      .catch(() => {
        if (cancelled) return;
        setLiveAnswerEn({ loading: false, correctEn: staticCorrectEn, fullSentenceEn: '' });
      });
    return () => {
      cancelled = true;
    };
  }, [selectedOption, showEnglish, activeQuestion]);

  const toggleEnglish = () => {
    setShowEnglish((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('ff_quiz_en', next ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const sectionById = useMemo(() => {
    const map = {};
    VERB_SECTIONS.forEach((s) => {
      map[s.id] = s;
    });
    return map;
  }, []);

  const startTopic = (topic) => {
    responsesRef.current = [];
    setActiveTopic(topic);
    setQuizIndex(0);
    setSelectedOption(null);
    setScore(0);
    setMissedFocus([]);
    setQuizDone(false);
    setSavedFlag(false);
    setSaveError('');
    if (topic) {
      logStudentActivity({
        user,
        profile,
        isAdmin,
        eventType: 'quiz_start',
        targetId: topic.id,
        targetTitle: topic.title,
        category:
          topic.category === 'mega'
            ? 'Mega Quiz'
            : topic.category === 'section'
              ? 'Verb Quiz'
              : 'Skill Quiz',
        detail: `${topic.questions?.length || 0} questions`,
      });
    }
  };

  const startMegaPart = (megaTopic, part) => {
    startTopic({
      ...megaTopic,
      id: `${megaTopic.id}-p-${part.partNumber}`,
      parentMegaId: megaTopic.id,
      title: `Part ${part.partNumber} · ${part.label}`,
      questions: part.questions,
    });
  };

  useEffect(() => {
    if (!initialTopicId) return;
    const match = ALL_QUIZ_TOPICS.find((t) => t.id === initialTopicId);
    if (match) {
      setSubTab('practice');
      setPracticeGroup(
        match.category === 'mega'
          ? 'mega'
          : match.category === 'section'
            ? 'sections'
            : 'skills'
      );
      startTopic(match);
    }
    if (onConsumeInitialTopic) onConsumeInitialTopic();
  }, [initialTopicId, onConsumeInitialTopic]);

  const handleOptionSelect = (option) => {
    if (selectedOption !== null || !activeTopic) return;
    setSelectedOption(option);
    const q = activeTopic.questions[quizIndex];
    const isCorrect = option === q.correct;
    const rec = buildQuizResponseRecord(q, option, isCorrect);
    if (rec) {
      responsesRef.current[quizIndex] = rec;
    }
    if (isCorrect) {
      setScore((s) => s + 1);
    } else if (q.focus) {
      setMissedFocus((prev) => (prev.includes(q.focus) ? prev : [...prev, q.focus]));
    }
  };

  const saveAttempt = async (topic, finalScore, weakItems) => {
    if (!user) return;
    setSaving(true);
    setSaveError('');
    const total = topic.questions.length;
    const pct = Math.round((finalScore / total) * 100);
    const responses = responsesRef.current.filter(Boolean).slice(0, 120);
    const payload = {
      userId: user.uid,
      studentName: (profile?.displayName || user.displayName || user.email || 'Student').slice(0, 120),
      topicId: topic.id,
      topicTitle: topic.title.slice(0, 140),
      score: finalScore,
      totalQuestions: total,
      percentage: pct,
      weakVerbs: weakItems.slice(0, 20),
      responses,
      createdAt: serverTimestamp(),
    };
    try {
      await addDoc(collection(db, 'quizAttempts'), payload);
      setSavedFlag(true);
      logStudentActivity({
        user,
        profile,
        isAdmin,
        eventType: 'quiz_complete',
        targetId: topic.id,
        targetTitle: topic.title,
        category:
          topic.category === 'mega'
            ? 'Mega Quiz'
            : topic.category === 'section'
              ? 'Verb Quiz'
              : 'Skill Quiz',
        detail: `Score: ${finalScore}/${total} (${pct}%)`,
        skipCooldown: true,
      });
      if (onAttemptSaved) await onAttemptSaved();
    } catch (err) {
      setSaveError('Quiz completed, but we could not save this attempt to your history.');
      handleFirestoreError(err, OperationType.CREATE, 'quizAttempts');
    } finally {
      setSaving(false);
    }
  };

  const handleNextQuestion = async () => {
    if (!activeTopic) return;
    if (quizIndex + 1 >= activeTopic.questions.length) {
      setQuizDone(true);
      await saveAttempt(activeTopic, score, missedFocus);
    } else {
      setQuizIndex((i) => i + 1);
      setSelectedOption(null);
    }
  };

  const bestByTopic = useMemo(() => {
    const map = {};
    attempts.forEach((a) => {
      if (!map[a.topicId] || a.percentage > map[a.topicId]) {
        map[a.topicId] = a.percentage;
      }
    });
    return map;
  }, [attempts]);

  const filteredHistory = useMemo(() => {
    if (historyFilter === 'all') return attempts;
    return attempts.filter((a) => a.topicId === historyFilter);
  }, [attempts, historyFilter]);

  const stats = useMemo(() => {
    if (attempts.length === 0) {
      return { count: 0, average: 0, best: 0 };
    }
    const sum = attempts.reduce((acc, a) => acc + (a.percentage || 0), 0);
    const best = attempts.reduce((max, a) => Math.max(max, a.percentage || 0), 0);
    return {
      count: attempts.length,
      average: Math.round(sum / attempts.length),
      best,
    };
  }, [attempts]);

  const frequentWeakSpots = useMemo(() => {
    const counts = {};
    attempts.forEach((a) => {
      (a.weakVerbs || []).forEach((item) => {
        counts[item] = (counts[item] || 0) + 1;
      });
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
  }, [attempts]);

  const band = stats.count > 0 ? getClbBand(stats.average) : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8 ff-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-sand pb-6">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
            Self-Evaluation · {SECTION_QUIZZES.length} Verb Sections (10 Qs each) · {SKILL_QUIZZES.length} Skill Drills · {MEGA_QUIZZES.length} Hard-Topic Mega Quizzes
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-royal">
            Quizzes & Progress Tracking
          </h1>
          <CrimsonWave className="w-20 h-2.5" />
        </div>

        {/* Practice / History Switch */}
        <div className="inline-flex bg-cream-soft border border-sand p-1 rounded-lg self-start md:self-auto">
          <button
            onClick={() => {
              setSubTab('practice');
            }}
            className={`px-4 py-1.5 rounded-md text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
              subTab === 'practice'
                ? 'bg-white text-royal border border-sand'
                : 'text-ink-muted hover:text-royal'
            }`}
          >
            Practice Topics
          </button>
          <button
            onClick={() => {
              setSubTab('history');
              setActiveTopic(null);
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-md text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
              subTab === 'history'
                ? 'bg-white text-royal border border-sand'
                : 'text-ink-muted hover:text-royal'
            }`}
          >
            <History className="w-4 h-4" />
            Score History
            {attempts.length > 0 && (
              <span className="font-mono tabular-nums text-xs text-ink-muted">
                ({attempts.length})
              </span>
            )}
          </button>
        </div>
      </div>

      {/* PRACTICE TAB */}
      {subTab === 'practice' ? (
        activeTopic ? (
          <div className="max-w-2xl mx-auto">
            {quizDone ? (
              <div className="bg-white border border-sand rounded-2xl p-8 sm:p-10 text-center space-y-6 ff-fade-in">
                <div className="w-16 h-16 mx-auto rounded-full bg-royal-soft text-royal flex items-center justify-center">
                  <Award className="w-8 h-8" />
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
                    {activeTopic.title}
                  </p>
                  <h2 className="font-display text-3xl font-semibold text-royal">
                    Quiz Complete
                  </h2>
                  <p className="text-lg text-ink">
                    Score:{' '}
                    <span className="font-mono tabular-nums font-semibold text-royal">
                      {score} / {activeTopic.questions.length}
                    </span>{' '}
                    <span className="font-mono tabular-nums text-ink-muted">
                      ({Math.round((score / activeTopic.questions.length) * 100)}%)
                    </span>
                  </p>
                </div>

                <div className="text-sm text-ink-muted max-w-md mx-auto">
                  {saving
                    ? 'Saving score to your account...'
                    : savedFlag
                      ? 'Saved to your Score History.'
                      : !user
                        ? (
                          <button
                            type="button"
                            onClick={() => openAuthModal('signin')}
                            className="text-royal font-semibold underline underline-offset-4 hover:text-crimson transition-colors"
                          >
                            Sign in or create a free account to save your progress and weak topics
                          </button>
                        )
                        : saveError
                          ? saveError
                          : ''}
                </div>

                {missedFocus.length > 0 && (
                  <div className="bg-cream-soft/70 border border-sand rounded-xl p-4 text-left space-y-1.5">
                    <p className="text-xs font-semibold text-royal uppercase tracking-wide">
                      Review These Before Your Next Attempt
                    </p>
                    <p className="text-sm text-ink">
                      {missedFocus.join(' · ')}
                    </p>
                  </div>
                )}

                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <button
                    onClick={() => startTopic(activeTopic)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-royal text-white text-sm font-semibold hover:bg-royal-dark transition-colors"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Retake Quiz
                  </button>
                  <button
                    onClick={() => {
                      setActiveTopic(null);
                      setSubTab('history');
                    }}
                    className="px-5 py-2.5 rounded-lg border border-sand bg-white text-royal text-sm font-semibold hover:border-royal transition-colors"
                  >
                    View Score History
                  </button>
                  <button
                    onClick={() => setActiveTopic(null)}
                    className="px-5 py-2.5 rounded-lg text-sm font-medium text-ink-muted hover:text-royal transition-colors"
                  >
                    All Topics
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-white border border-sand rounded-2xl p-6 sm:p-8 space-y-6 ff-fade-in">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-ink-muted">
                  <button
                    onClick={() => setActiveTopic(null)}
                    className="text-royal hover:text-crimson transition-colors font-semibold"
                  >
                    ← All Topics
                  </button>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={toggleEnglish}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[11px] font-semibold transition-colors ${
                        showEnglish
                          ? 'bg-royal-soft/70 border-royal/30 text-royal'
                          : 'bg-cream-soft border-sand text-ink-muted hover:text-royal'
                      }`}
                      title={showEnglish ? 'Hide English translations' : 'Show English translations'}
                    >
                      <Languages className="w-3.5 h-3.5" />
                      {showEnglish ? 'EN On' : 'EN Off'}
                    </button>
                    <span className="font-mono tabular-nums">
                      Question {quizIndex + 1} / {activeTopic.questions.length}
                      <span aria-hidden="true" className="mx-2">·</span>
                      Score: {score}
                    </span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="w-full h-1.5 bg-cream-deep rounded-full overflow-hidden">
                  <div
                    className="h-full bg-royal transition-all duration-200"
                    style={{
                      width: `${((quizIndex + 1) / activeTopic.questions.length) * 100}%`,
                    }}
                  />
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.1em] text-crimson">
                    {activeTopic.title} · Choose the best answer
                  </p>
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1.5">
                      <h2 className="font-display text-2xl sm:text-[1.7rem] font-semibold text-ink leading-snug">
                        <ClickableFrenchText
                          text={activeTopic.questions[quizIndex].prompt}
                          context={activeTopic.questions[quizIndex].prompt}
                          enabled={showEnglish}
                        />
                      </h2>
                      {showEnglish && (
                        <p className="text-[11px] text-ink-subtle">
                          Click any dotted-underlined word for its English meaning.
                        </p>
                      )}
                      {showEnglish && activeTopic.questions[quizIndex].promptEn && (
                        <p className="text-sm text-ink-muted italic leading-relaxed">
                          EN: {activeTopic.questions[quizIndex].promptEn}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const q = activeTopic.questions[quizIndex];
                        speakFrench(
                          selectedOption !== null
                            ? q.correct
                            : String(q.prompt || '').replace(/_{2,}/g, ' ... ')
                        );
                      }}
                      aria-label={selectedOption !== null ? 'Listen to answer' : 'Listen to question'}
                      title={selectedOption !== null ? 'Listen to answer' : 'Listen to question'}
                      className="p-2 rounded-lg text-royal hover:bg-royal-soft transition-colors shrink-0"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  {activeTopic.questions[quizIndex].options.map((opt) => {
                    const currentQ = activeTopic.questions[quizIndex];
                    const isSelected = selectedOption === opt;
                    const isCorrect = opt === currentQ.correct;
                    const optEn = currentQ.optionTranslations?.[opt] || '';
                    let cls =
                      'border-sand bg-white text-ink hover:border-royal hover:bg-royal-soft/40';

                    if (selectedOption !== null) {
                      if (isCorrect) {
                        cls = 'border-pine bg-pine-soft text-pine font-semibold';
                      } else if (isSelected) {
                        cls = 'border-crimson bg-crimson-soft text-crimson-dark font-semibold';
                      } else {
                        cls = 'border-sand bg-cream-soft/50 text-ink-subtle';
                      }
                    }

                    if (selectedOption !== null) {
                      return (
                        <div
                          key={opt}
                          className={`w-full text-left px-4 py-3.5 rounded-xl border text-base transition-colors flex items-center justify-between gap-3 ${cls}`}
                        >
                          <span className="flex flex-col">
                            <ClickableFrenchText
                              text={opt}
                              context={currentQ.prompt}
                              enabled={showEnglish}
                              stopPropagation
                            />
                            {showEnglish && optEn && (
                              <span className="text-xs font-normal opacity-85 mt-0.5">
                                {optEn}
                              </span>
                            )}
                          </span>
                          {isCorrect && (
                            <CheckCircle2 className="w-5 h-5 text-pine shrink-0" />
                          )}
                          {isSelected && !isCorrect && (
                            <XCircle className="w-5 h-5 text-crimson shrink-0" />
                          )}
                        </div>
                      );
                    }

                    return (
                      <button
                        key={opt}
                        onClick={() => handleOptionSelect(opt)}
                        className={`w-full text-left px-4 py-3.5 rounded-xl border text-base transition-colors flex items-center justify-between gap-3 ${cls}`}
                      >
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>

                {selectedOption !== null && (
                  <div className="bg-cream-soft/80 border border-sand rounded-xl p-5 space-y-4 ff-fade-in">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1.5 text-sm text-ink leading-relaxed">
                        {showEnglish &&
                          (liveAnswerEn.loading ||
                            liveAnswerEn.correctEn ||
                            activeTopic.questions[quizIndex].correctEn) && (
                            <div className="space-y-0.5">
                              <p className="text-xs font-semibold text-royal">
                                Right answer in English:{' '}
                                {liveAnswerEn.loading &&
                                !liveAnswerEn.correctEn &&
                                !activeTopic.questions[quizIndex].correctEn ? (
                                  <span className="font-normal italic text-ink-subtle">
                                    Translating...
                                  </span>
                                ) : (
                                  <span className="font-normal text-ink">
                                    <ClickableFrenchText
                                      text={activeTopic.questions[quizIndex].correct}
                                      context={activeTopic.questions[quizIndex].prompt}
                                      enabled={showEnglish}
                                      wordClassName="font-semibold text-royal"
                                    />{' '}
                                    —{' '}
                                    <em>
                                      {liveAnswerEn.correctEn ||
                                        activeTopic.questions[quizIndex].correctEn}
                                    </em>
                                  </span>
                                )}
                              </p>
                              {liveAnswerEn.fullSentenceEn &&
                                liveAnswerEn.fullSentenceEn.toLowerCase() !==
                                  (
                                    liveAnswerEn.correctEn ||
                                    activeTopic.questions[quizIndex].correctEn ||
                                    ''
                                  ).toLowerCase() && (
                                  <p className="text-xs text-ink-muted">
                                    Full sentence: <em>&ldquo;{liveAnswerEn.fullSentenceEn}&rdquo;</em>
                                  </p>
                                )}
                            </div>
                          )}
                        <p>
                          <strong className="font-semibold text-royal">Explanation: </strong>
                          {activeTopic.questions[quizIndex].explanation}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => speakFrench(activeTopic.questions[quizIndex].correct)}
                        aria-label="Listen to correct answer"
                        title="Listen to answer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold text-royal hover:bg-white transition-colors shrink-0"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        Answer
                      </button>
                    </div>
                    <button
                      onClick={handleNextQuestion}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-royal text-white text-sm font-semibold hover:bg-royal-dark transition-colors"
                    >
                      {quizIndex + 1 >= activeTopic.questions.length
                        ? 'See Results'
                        : 'Next Question'}
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {/* Fragment Quiz Group Toggle */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="inline-flex flex-wrap bg-cream-soft border border-sand p-1 rounded-lg self-start gap-0.5">
                <button
                  onClick={() => setPracticeGroup('sections')}
                  className={`px-3.5 py-1.5 rounded-md text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    practiceGroup === 'sections'
                      ? 'bg-white text-royal border border-sand'
                      : 'text-ink-muted hover:text-royal'
                  }`}
                >
                  By Verb Section{' '}
                  <span className="font-mono tabular-nums text-xs text-ink-muted">
                    ({SECTION_QUIZZES.length})
                  </span>
                </button>
                <button
                  onClick={() => setPracticeGroup('skills')}
                  className={`px-3.5 py-1.5 rounded-md text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    practiceGroup === 'skills'
                      ? 'bg-white text-royal border border-sand'
                      : 'text-ink-muted hover:text-royal'
                  }`}
                >
                  Mixed &amp; TCF Skills{' '}
                  <span className="font-mono tabular-nums text-xs text-ink-muted">
                    ({SKILL_QUIZZES.length})
                  </span>
                </button>
                <button
                  onClick={() => setPracticeGroup('mega')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    practiceGroup === 'mega'
                      ? 'bg-white text-crimson border border-crimson/30'
                      : 'text-ink-muted hover:text-crimson'
                  }`}
                >
                  <Flame className="w-3.5 h-3.5" />
                  Hard Topics &amp; Mega{' '}
                  <span className="font-mono tabular-nums text-xs opacity-80">
                    ({MEGA_QUIZZES.length})
                  </span>
                </button>
              </div>
              <p className="text-xs text-ink-muted">
                {practiceGroup === 'sections'
                  ? '10 questions per verb section — aligned with the Verb Studio.'
                  : practiceGroup === 'skills'
                    ? '10-question mixed drills covering pairs, tenses, prepositions, and connectors.'
                    : 'Extra deep practice for hard tenses, rules & exam traps — partitioned into 10-question topic parts.'}
              </p>
            </div>

            {practiceGroup === 'sections' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {SECTION_QUIZZES.map((topic) => {
                  const best = bestByTopic[topic.id];
                  const sec = sectionById[topic.sectionId];
                  const masteredInSection = sec
                    ? sec.verbs.filter((v) => masteredVerbs.includes(v.infinitive)).length
                    : 0;
                  const totalInSection = sec ? sec.verbs.length : 0;

                  return (
                    <div
                      key={topic.id}
                      className="bg-white border border-sand rounded-2xl p-6 flex flex-col justify-between space-y-5 hover:border-royal transition-colors"
                    >
                      <div className="space-y-2.5">
                        <p className="text-xs text-ink-muted font-medium">
                          <span className="font-mono tabular-nums font-semibold text-royal">
                            {topic.sectionNumber}
                          </span>
                          <span aria-hidden="true" className="mx-1.5">·</span>
                          <span>{topic.targetLevel}</span>
                          <span aria-hidden="true" className="mx-1.5">·</span>
                          <span className="font-mono tabular-nums">
                            {topic.questions.length} q
                          </span>
                        </p>
                        <h2 className="font-display text-xl font-semibold text-royal leading-snug">
                          {topic.title}
                        </h2>
                        <p className="text-sm text-ink-muted leading-relaxed">
                          {topic.description}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-sand flex items-center justify-between gap-3">
                        <div className="text-[11px] font-mono tabular-nums text-ink-muted leading-snug">
                          <div>
                            {totalInSection > 0
                              ? `${masteredInSection}/${totalInSection} verbs mastered`
                              : ''}
                          </div>
                          <div className={best !== undefined ? 'text-pine font-semibold' : ''}>
                            {best !== undefined ? `Best: ${best}%` : 'Not attempted'}
                          </div>
                        </div>
                        <button
                          onClick={() => startTopic(topic)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-royal text-white text-xs font-semibold hover:bg-royal-dark transition-colors whitespace-nowrap shrink-0"
                        >
                          <Play className="w-3.5 h-3.5" />
                          Start
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : practiceGroup === 'skills' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {SKILL_QUIZZES.map((topic, idx) => {
                  const best = bestByTopic[topic.id];
                  return (
                    <div
                      key={topic.id}
                      className="bg-white border border-sand rounded-2xl p-7 flex flex-col justify-between space-y-6 hover:border-royal transition-colors"
                    >
                      <div className="space-y-3">
                        <p className="text-xs text-ink-muted font-medium">
                          <span className="font-mono tabular-nums font-semibold text-royal">
                            {String(idx + 1).padStart(2, '0')}.
                          </span>{' '}
                          {topic.skill}
                          <span aria-hidden="true" className="mx-1.5">·</span>
                          <span>{topic.targetLevel}</span>
                          <span aria-hidden="true" className="mx-1.5">·</span>
                          <span className="font-mono tabular-nums">
                            {topic.questions.length} questions
                          </span>
                        </p>
                        <h2 className="font-display text-2xl font-semibold text-royal">
                          {topic.title}
                        </h2>
                        <p className="text-sm text-ink-muted leading-relaxed">
                          {topic.description}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-sand flex items-center justify-between gap-4">
                        <span className="text-xs font-mono tabular-nums text-ink-muted">
                          {best !== undefined ? `Best score: ${best}%` : 'Not attempted yet'}
                        </span>
                        <button
                          onClick={() => startTopic(topic)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-royal text-white text-sm font-semibold hover:bg-royal-dark transition-colors whitespace-nowrap shrink-0"
                        >
                          <Play className="w-3.5 h-3.5" />
                          Start Quiz
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-6">
                {MEGA_QUIZZES.map((mega) => {
                  const parts = getQuizParts(mega);
                  const bestAll = bestByTopic[mega.id];
                  return (
                    <div
                      key={mega.id}
                      className="bg-white border border-sand rounded-2xl p-6 sm:p-7 space-y-5"
                    >
                      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                        <div className="space-y-2 max-w-2xl">
                          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-crimson flex flex-wrap items-center gap-1.5">
                            <Flame className="w-3.5 h-3.5" />
                            <span>{mega.skill}</span>
                            <span aria-hidden="true" className="text-ink-subtle">·</span>
                            <span className="text-ink-muted">{mega.targetLevel}</span>
                          </p>
                          <h2 className="font-display text-2xl font-semibold text-royal">
                            {mega.title}
                          </h2>
                          <p className="text-sm text-ink-muted leading-relaxed">
                            {mega.description}
                          </p>
                        </div>
                        <div className="flex flex-col sm:items-end gap-1.5 shrink-0">
                          <button
                            onClick={() => startTopic(mega)}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-crimson text-white text-sm font-semibold hover:bg-crimson-dark transition-colors whitespace-nowrap"
                          >
                            <Play className="w-4 h-4" />
                            Full Mega Quiz ({mega.questions.length} Qs)
                          </button>
                          <span className="text-[11px] font-mono tabular-nums text-ink-muted">
                            {bestAll !== undefined ? `Full best: ${bestAll}%` : 'Or practice one 10-Q part below'}
                          </span>
                        </div>
                      </div>

                      <div className="pt-4 border-t border-sand space-y-2.5">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-muted flex items-center gap-1.5">
                          <Layers className="w-3.5 h-3.5 text-royal" />
                          Practice by Topic Part (10 questions each)
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                          {parts.map((part) => {
                            const partId = `${mega.id}-p-${part.partNumber}`;
                            const partBest = bestByTopic[partId];
                            return (
                              <button
                                key={part.key}
                                type="button"
                                onClick={() => startMegaPart(mega, part)}
                                className="text-left px-4 py-3 rounded-xl border border-sand bg-cream-soft/45 hover:border-royal hover:bg-royal-soft/40 transition-colors flex items-center justify-between gap-2"
                              >
                                <div className="min-w-0">
                                  <p className="text-[11px] font-mono tabular-nums font-semibold text-royal">
                                    Part {part.partNumber} · {part.questions.length} Qs
                                  </p>
                                  <p className="text-xs sm:text-sm font-semibold text-ink truncate">
                                    {part.label}
                                  </p>
                                  {partBest !== undefined && (
                                    <p className="text-[11px] font-mono tabular-nums text-pine font-semibold">
                                      Best: {partBest}%
                                    </p>
                                  )}
                                </div>
                                <Play className="w-3.5 h-3.5 text-royal shrink-0" />
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )
      ) : (
        /* SCORE HISTORY TAB */
        <div className="space-y-8">
          {!user ? (
            <div className="bg-white border border-sand rounded-2xl p-10 text-center space-y-4">
              <History className="w-8 h-8 text-royal mx-auto" />
              <h2 className="font-display text-2xl font-semibold text-royal">
                Sign in to view your score history
              </h2>
              <p className="text-sm text-ink-muted max-w-md mx-auto">
                Every quiz you finish while signed in is linked securely to your account so you can
                track your climb toward CLB 7+.
              </p>
              <button
                onClick={() => openAuthModal('signin')}
                className="px-5 py-2.5 rounded-lg bg-royal text-white text-sm font-semibold hover:bg-royal-dark transition-colors"
              >
                Sign In or Create Account
              </button>
            </div>
          ) : (
            <>
              {/* KPI Summary Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-sand rounded-xl p-5">
                  <p className="text-xs text-ink-muted font-medium">Completed Quizzes</p>
                  <p className="font-mono tabular-nums text-2xl font-semibold text-royal mt-1">
                    {stats.count}
                  </p>
                </div>
                <div className="bg-white border border-sand rounded-xl p-5">
                  <p className="text-xs text-ink-muted font-medium">Average Accuracy</p>
                  <p className="font-mono tabular-nums text-2xl font-semibold text-royal mt-1">
                    {stats.count > 0 ? `${stats.average}%` : '—'}
                  </p>
                </div>
                <div className="bg-white border border-sand rounded-xl p-5">
                  <p className="text-xs text-ink-muted font-medium">Best Score</p>
                  <p className="font-mono tabular-nums text-2xl font-semibold text-pine mt-1">
                    {stats.count > 0 ? `${stats.best}%` : '—'}
                  </p>
                </div>
                <div className="bg-white border border-sand rounded-xl p-5">
                  <p className="text-xs text-ink-muted font-medium">Current Readiness</p>
                  <p
                    className={`text-base font-semibold mt-2 ${
                      band?.tone === 'pine'
                        ? 'text-pine'
                        : band?.tone === 'crimson'
                          ? 'text-crimson'
                          : 'text-royal'
                    }`}
                  >
                    {band ? band.label : 'Take 1st quiz'}
                  </p>
                </div>
              </div>

              {/* Frequent Weak Spots */}
              {frequentWeakSpots.length > 0 && (
                <div className="bg-cream-soft/80 border border-sand rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold uppercase tracking-[0.1em] text-crimson">
                      Suggested Verbs & Traps to Revisit
                    </p>
                    <p className="text-sm text-ink font-medium">
                      {frequentWeakSpots.map(([verb, count]) => `${verb} (${count}×)`).join(' · ')}
                    </p>
                  </div>
                  <button
                    onClick={() => onNavigate('verbs')}
                    className="text-sm font-semibold text-royal hover:text-crimson underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors"
                  >
                    Review in Verb Studio
                  </button>
                </div>
              )}

              {/* Topic Filter Dropdown */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <label className="text-xs font-semibold text-ink-muted flex items-center gap-2.5">
                  <span>Filter by topic</span>
                  <select
                    value={historyFilter}
                    onChange={(e) => setHistoryFilter(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-sand bg-white text-sm font-medium text-ink focus:border-royal transition-colors"
                  >
                    <option value="all">All topics ({ALL_QUIZ_TOPICS.length})</option>
                    <optgroup label="Verb Section Quizzes (12)">
                      {SECTION_QUIZZES.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.sectionNumber} · {t.title}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Mixed & TCF Skills (4)">
                      {SKILL_QUIZZES.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.title}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Hard Topics & Mega Quizzes (3)">
                      {MEGA_QUIZZES.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.title}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </label>

                <span className="text-xs font-mono tabular-nums text-ink-muted">
                  Showing {filteredHistory.length} {filteredHistory.length === 1 ? 'attempt' : 'attempts'}
                </span>
              </div>

              {/* Attempts Table */}
              {attemptsLoading ? (
                <div className="h-48 bg-white border border-sand rounded-xl animate-pulse" />
              ) : filteredHistory.length === 0 ? (
                <div className="bg-white border border-sand rounded-xl p-10 text-center space-y-2">
                  <p className="font-display text-xl text-royal">No quiz attempts recorded yet</p>
                  <p className="text-sm text-ink-muted">
                    Complete any practice topic to start building your progress log.
                  </p>
                  <button
                    onClick={() => setSubTab('practice')}
                    className="mt-2 px-4 py-2 rounded-lg bg-royal text-white text-sm font-semibold hover:bg-royal-dark transition-colors"
                  >
                    Go to Practice Topics
                  </button>
                </div>
              ) : (
                <div className="bg-white border border-sand rounded-xl overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-cream-soft/70 border-b border-sand text-xs font-semibold text-ink-muted">
                      <tr>
                        <th className="px-5 py-3">Date</th>
                        <th className="px-5 py-3">Topic</th>
                        <th className="px-5 py-3">Score</th>
                        <th className="px-5 py-3">Accuracy</th>
                        <th className="px-5 py-3">Missed Focus</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-sand">
                      {filteredHistory.map((row) => (
                        <tr key={row.id} className="hover:bg-cream-soft/30">
                          <td className="px-5 py-3.5 font-mono tabular-nums text-xs text-ink-muted whitespace-nowrap">
                            {formatDate(row.createdAt)}
                          </td>
                          <td className="px-5 py-3.5 font-semibold text-ink">
                            {row.topicTitle}
                          </td>
                          <td className="px-5 py-3.5 font-mono tabular-nums text-ink whitespace-nowrap">
                            {row.score} / {row.totalQuestions}
                          </td>
                          <td
                            className={`px-5 py-3.5 font-mono tabular-nums font-semibold whitespace-nowrap ${
                              row.percentage >= 70
                                ? 'text-pine'
                                : row.percentage >= 50
                                  ? 'text-royal'
                                  : 'text-crimson'
                            }`}
                          >
                            {row.percentage}%
                          </td>
                          <td className="px-5 py-3.5 text-xs text-ink-muted max-w-xs truncate">
                            {row.weakVerbs?.length > 0
                              ? row.weakVerbs.join(' · ')
                              : 'Perfect run'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
