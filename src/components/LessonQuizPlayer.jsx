import React, { useEffect, useMemo, useRef, useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Languages,
  Layers,
  RotateCcw,
  Volume2,
  XCircle,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType, sanitizeId } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { speakFrench } from '../data/verbsData';
import { getClbBand } from '../data/quizzesData';
import { ClickableFrenchText } from './ClickableFrenchText';
import {
  fetchAnswerTranslation,
  getCachedAnswerTranslation,
} from '../lib/quizTranslation';
import {
  buildQuizResponseRecord,
  logStudentActivity,
} from '../lib/activityTracker';

const FRENCH_ACCENTS = ['é', 'è', 'ê', 'ë', 'à', 'â', 'ç', 'î', 'ï', 'ô', 'û', 'ù', 'œ'];

function normalizeAnswer(str) {
  return String(str || '')
    .trim()
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/\s+/g, ' ')
    .replace(/[.!?;:,]+$/g, '')
    .trim();
}

function stripDiacritics(str) {
  return normalizeAnswer(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

const HAS_CONNECTOR_DASH_RE = /[-‐‑‒–—−]/;
const CONNECTOR_DASH_RE = /[-‐‑‒–—−]+/g;
const MAX_CONNECTOR_GRACE = 2;

function normalizeConnectorKey(str, { removeHyphen = false } = {}) {
  const base = normalizeAnswer(str).replace(/\s*'\s*/g, "'");
  const adjusted = removeHyphen
    ? base.replace(CONNECTOR_DASH_RE, '')
    : base.replace(CONNECTOR_DASH_RE, ' ');
  return adjusted.replace(/\s+/g, ' ').trim();
}

function isConnectorOnlySlip(normUser, candidates) {
  return candidates.some((candidate) => {
    const normCand = normalizeAnswer(candidate);
    if (normUser === normCand) return false;

    const candHasHyphen = HAS_CONNECTOR_DASH_RE.test(normCand);
    const userHasHyphen = HAS_CONNECTOR_DASH_RE.test(normUser);
    const candHasApostrophe = normCand.includes("'");
    if (!candHasHyphen && !userHasHyphen && !candHasApostrophe) return false;

    // Missing/swapped hyphen replaced with space, or extra space around apostrophe
    if (normalizeConnectorKey(normUser) === normalizeConnectorKey(normCand)) {
      return true;
    }
    // Missing hyphen with words joined (e.g., "peutetre" vs "peut-etre")
    if (
      (candHasHyphen || userHasHyphen) &&
      normalizeConnectorKey(normUser, { removeHyphen: true }) ===
        normalizeConnectorKey(normCand, { removeHyphen: true })
    ) {
      return true;
    }
    // Missing apostrophe replaced with space (e.g., "d accord" vs "d'accord")
    if (candHasApostrophe) {
      const noAposUser = normalizeConnectorKey(normUser)
        .replace(/'/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      const noAposCand = normalizeConnectorKey(normCand)
        .replace(/'/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (noAposUser === noAposCand) {
        return true;
      }
    }
    return false;
  });
}

function evaluateFillAnswer(userInput, question, priorConnectorSlips = 0) {
  const normUser = normalizeAnswer(userInput);
  if (!normUser) {
    return {
      checked: false,
      correct: false,
      accentSlip: false,
      connectorSlip: false,
      connectorPenalized: false,
      connectorStrike: priorConnectorSlips,
    };
  }

  const candidates = [
    question.correct,
    ...(Array.isArray(question.acceptedAnswers) ? question.acceptedAnswers : []),
  ]
    .map((c) => String(c || '').trim())
    .filter(Boolean);

  const exactMatch = candidates.some((c) => normalizeAnswer(c) === normUser);
  if (exactMatch) {
    return {
      checked: true,
      correct: true,
      accentSlip: false,
      connectorSlip: false,
      connectorPenalized: false,
      connectorStrike: priorConnectorSlips,
    };
  }

  if (isConnectorOnlySlip(normUser, candidates)) {
    const nextStrike = priorConnectorSlips + 1;
    const withinGrace = nextStrike <= MAX_CONNECTOR_GRACE;
    return {
      checked: true,
      correct: withinGrace,
      accentSlip: false,
      connectorSlip: true,
      connectorPenalized: !withinGrace,
      connectorStrike: nextStrike,
    };
  }

  const strippedUser = stripDiacritics(normUser);
  const accentSlip = candidates.some((c) => stripDiacritics(c) === strippedUser);
  return {
    checked: true,
    correct: false,
    accentSlip,
    connectorSlip: false,
    connectorPenalized: false,
    connectorStrike: priorConnectorSlips,
  };
}

function isFillQuestion(q) {
  if (!q) return false;
  if (q.type === 'fill') return true;
  if (q.type === 'mcq') return false;
  return !Array.isArray(q.options) || q.options.length < 2;
}

function getPartLabel(q) {
  const raw = String(q?.focus || '').trim();
  return raw || 'General Practice';
}

function normalizePartKey(label) {
  return String(label || '')
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[^a-zà-ÿ0-9]+/g, ' ')
    .trim();
}

const MIN_PART_QUESTIONS = 3;

export function LessonQuizPlayer({
  lessonId,
  lessonTitle,
  quizTitle,
  questions,
  sourceFileName,
  onAttemptSaved,
  onBackToNotes,
}) {
  const { user, profile, isAdmin, openAuthModal } = useAuth();
  const inputRef = useRef(null);
  const responsesRef = useRef([]);

  const [selectedPart, setSelectedPart] = useState('__all__');
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [typedAnswer, setTypedAnswer] = useState('');
  const [fillResult, setFillResult] = useState(null); // { checked, correct, accentSlip, connectorSlip, connectorPenalized, connectorStrike }
  const [connectorSlipCount, setConnectorSlipCount] = useState(0);
  const [score, setScore] = useState(0);
  const [missedFocus, setMissedFocus] = useState([]);
  const [quizDone, setQuizDone] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [liveAnswerEn, setLiveAnswerEn] = useState({
    loading: false,
    correctEn: '',
    fullSentenceEn: '',
  });
  const [showEnglish, setShowEnglish] = useState(() => {
    try {
      const saved = localStorage.getItem('ff_quiz_en');
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });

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

  const allQuestions = useMemo(
    () => (Array.isArray(questions) ? questions : []),
    [questions]
  );

  // Group questions into clean Teaching Guide topic parts (merge case/punctuation variants,
  // require >=3 questions per part, fold tiny 1-2 Q micro-tags into Mixed Practice).
  const topicParts = useMemo(() => {
    const order = [];
    const rawBuckets = new Map();
    allQuestions.forEach((q) => {
      const label = getPartLabel(q);
      const key = normalizePartKey(label) || 'general practice';
      if (!rawBuckets.has(key)) {
        rawBuckets.set(key, { key, label, questions: [] });
        order.push(key);
      }
      rawBuckets.get(key).questions.push(q);
    });

    const majorParts = [];
    const strayQuestions = [];
    order.forEach((key) => {
      const bucket = rawBuckets.get(key);
      if (bucket.questions.length >= MIN_PART_QUESTIONS) {
        majorParts.push(bucket);
      } else {
        strayQuestions.push(...bucket.questions);
      }
    });

    if (majorParts.length === 0) {
      return [];
    }
    if (strayQuestions.length >= MIN_PART_QUESTIONS) {
      majorParts.push({
        key: '__mixed_practice__',
        label: 'Mixed Practice',
        questions: strayQuestions,
      });
    }
    return majorParts.map((part, idx) => ({
      ...part,
      partNumber: idx + 1,
    }));
  }, [allQuestions]);

  // Reset selected part if lesson changes
  useEffect(() => {
    responsesRef.current = [];
    setSelectedPart('__all__');
    setQuizIndex(0);
    setSelectedOption(null);
    setTypedAnswer('');
    setFillResult(null);
    setConnectorSlipCount(0);
    setScore(0);
    setMissedFocus([]);
    setQuizDone(false);
    setSavedFlag(false);
    setSaveError('');
  }, [lessonId]);

  const activePartObj =
    selectedPart === '__all__'
      ? null
      : topicParts.find((p) => p.key === selectedPart) || null;
  const activePartIndex = activePartObj
    ? topicParts.findIndex((p) => p.key === activePartObj.key)
    : -1;
  const nextPartObj =
    activePartIndex >= 0 && activePartIndex + 1 < topicParts.length
      ? topicParts[activePartIndex + 1]
      : null;

  const safeQuestions = activePartObj ? activePartObj.questions : allQuestions;
  const current = safeQuestions[quizIndex];
  const currentIsFill = isFillQuestion(current);
  const answered = Boolean(
    current && (currentIsFill ? fillResult : selectedOption !== null)
  );

  useEffect(() => {
    if (currentIsFill && !fillResult && !quizDone && inputRef.current) {
      inputRef.current.focus();
    }
  }, [quizIndex, currentIsFill, fillResult, quizDone, selectedPart]);

  // Automatically fetch right-answer English translation when checking older quizzes without saved correctEn
  useEffect(() => {
    if (!answered || !showEnglish || !current) {
      setLiveAnswerEn({ loading: false, correctEn: '', fullSentenceEn: '' });
      return undefined;
    }

    const staticCorrectEn = String(current.correctEn || '').trim();
    const staticPromptEn = String(current.promptEn || '').trim();
    const hasBlank = /_{2,}/.test(String(current.prompt || ''));

    // Fast path: if we already have static correctEn and promptEn (or no blank), resolve locally in 0ms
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

    const cached = getCachedAnswerTranslation(current.prompt, current.correct);
    if (cached) {
      setLiveAnswerEn({
        loading: false,
        correctEn: staticCorrectEn || cached.correctEn,
        fullSentenceEn: cached.fullSentenceEn || '',
      });
      return undefined;
    }

    // If static correctEn exists and it's a short phrase without a full sentence, skip network lookup
    const hasSentence = hasBlank || String(current.prompt || '').trim().split(/\s+/).length >= 4;
    if (staticCorrectEn && !hasSentence) {
      setLiveAnswerEn({
        loading: false,
        correctEn: staticCorrectEn,
        fullSentenceEn: '',
      });
      return undefined;
    }

    let cancelled = false;
    setLiveAnswerEn({
      loading: !staticCorrectEn,
      correctEn: staticCorrectEn,
      fullSentenceEn: '',
    });

    fetchAnswerTranslation(current.prompt, current.correct)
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
        setLiveAnswerEn({
          loading: false,
          correctEn: staticCorrectEn,
          fullSentenceEn: '',
        });
      });

    return () => {
      cancelled = true;
    };
  }, [answered, showEnglish, current]);

  if (allQuestions.length === 0) {
    return (
      <div className="bg-cream-soft/60 border border-sand rounded-xl p-8 text-center space-y-2">
        <p className="font-display text-lg font-semibold text-royal">No quiz questions yet</p>
        <p className="text-sm text-ink-muted">
          Your instructor has not added live practice questions for this lesson yet.
        </p>
      </div>
    );
  }

  const progressPct = Math.round(((quizIndex + 1) / safeQuestions.length) * 100);
  const finalPct = Math.round((score / safeQuestions.length) * 100);
  const band = getClbBand(finalPct);

  const isCorrect = currentIsFill
    ? Boolean(fillResult?.correct)
    : selectedOption === current?.correct;

  const resetRunState = () => {
    responsesRef.current = [];
    setQuizIndex(0);
    setSelectedOption(null);
    setTypedAnswer('');
    setFillResult(null);
    setConnectorSlipCount(0);
    setScore(0);
    setMissedFocus([]);
    setQuizDone(false);
    setSavedFlag(false);
    setSaveError('');
    setLiveAnswerEn({ loading: false, correctEn: '', fullSentenceEn: '' });
  };

  const resetQuiz = () => {
    resetRunState();
  };

  const selectPart = (partKey) => {
    if (partKey === selectedPart) return;
    setSelectedPart(partKey);
    resetRunState();
  };

  const handleOptionSelect = (option) => {
    if (selectedOption !== null) return;
    setSelectedOption(option);
    const isRight = option === current.correct;
    const rec = buildQuizResponseRecord(current, option, isRight);
    if (rec) {
      responsesRef.current[quizIndex] = rec;
    }
    if (isRight) {
      setScore((s) => s + 1);
    } else if (current.focus) {
      setMissedFocus((prev) =>
        prev.includes(current.focus) ? prev : [...prev, current.focus]
      );
    }
  };

  const handleCheckFill = (e) => {
    e?.preventDefault?.();
    if (fillResult) return;
    const trimmed = typedAnswer.trim();
    if (!trimmed) return;
    const res = evaluateFillAnswer(trimmed, current, connectorSlipCount);
    setFillResult(res);
    const rec = buildQuizResponseRecord(current, trimmed, res.correct);
    if (rec) {
      responsesRef.current[quizIndex] = rec;
    }
    if (res.connectorSlip) {
      setConnectorSlipCount(res.connectorStrike);
    }
    if (res.correct) {
      setScore((s) => s + 1);
    } else if (current.focus) {
      setMissedFocus((prev) =>
        prev.includes(current.focus) ? prev : [...prev, current.focus]
      );
    }
  };

  const insertAccent = (ch) => {
    if (fillResult) return;
    const el = inputRef.current;
    if (!el) {
      setTypedAnswer((prev) => prev + ch);
      return;
    }
    const start = el.selectionStart ?? typedAnswer.length;
    const end = el.selectionEnd ?? typedAnswer.length;
    const next = typedAnswer.slice(0, start) + ch + typedAnswer.slice(end);
    setTypedAnswer(next);
    window.requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + ch.length, start + ch.length);
    });
  };

  const saveAttempt = async (finalScore, weakItems) => {
    if (!user) return;
    setSaving(true);
    setSaveError('');
    const total = safeQuestions.length;
    const pct = Math.round((finalScore / total) * 100);
    const baseLessonId = sanitizeId(lessonId).slice(0, 48);
    const topicId = activePartObj
      ? `lesson-${baseLessonId}-p-${sanitizeId(activePartObj.label).slice(0, 40)}`
      : `lesson-${sanitizeId(lessonId).slice(0, 70)}`;
    const baseTitle = quizTitle || `${lessonTitle} Practice`;
    const topicTitle = activePartObj
      ? `${baseTitle} · ${activePartObj.label}`.slice(0, 140)
      : baseTitle.slice(0, 140);
    const responses = responsesRef.current.filter(Boolean).slice(0, 120);
    const payload = {
      userId: user.uid,
      studentName: (profile?.displayName || user.displayName || user.email || 'Student').slice(0, 120),
      topicId,
      topicTitle,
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
        targetId: topicId,
        targetTitle: topicTitle,
        category: 'Lesson Quiz',
        detail: `Score: ${finalScore}/${total} (${pct}%)`,
        skipCooldown: true,
      });
      if (onAttemptSaved) await onAttemptSaved();
    } catch (err) {
      setSaveError('Practice completed, but we could not save this score to your history.');
      handleFirestoreError(err, OperationType.CREATE, 'quizAttempts');
    } finally {
      setSaving(false);
    }
  };

  const handleNext = async () => {
    if (quizIndex + 1 >= safeQuestions.length) {
      setQuizDone(true);
      await saveAttempt(score, missedFocus);
    } else {
      setQuizIndex((i) => i + 1);
      setSelectedOption(null);
      setTypedAnswer('');
      setFillResult(null);
    }
  };

  const renderPromptWithBlank = (prompt) => {
    const rawPrompt = String(prompt || '');
    const parts = rawPrompt.split(/_{2,}/);
    if (parts.length < 2) {
      return (
        <ClickableFrenchText
          text={rawPrompt}
          context={rawPrompt}
          enabled={showEnglish}
        />
      );
    }

    const previewText = answered ? current.correct : typedAnswer.trim();
    return (
      <>
        {parts.map((part, idx) => (
          <React.Fragment key={idx}>
            <ClickableFrenchText
              text={part}
              context={rawPrompt}
              enabled={showEnglish}
            />
            {idx < parts.length - 1 && (
              <span
                className={`inline-block min-w-[5.5rem] mx-1 px-2 py-0.5 text-center border-b-2 rounded-t-md font-sans text-lg sm:text-xl align-baseline transition-colors ${
                  answered
                    ? isCorrect
                      ? fillResult?.connectorSlip
                        ? 'border-amber-500 text-amber-800 bg-amber-50'
                        : 'border-pine text-pine bg-pine-soft/60'
                      : 'border-crimson text-crimson-dark bg-crimson-soft/60'
                    : 'border-royal text-royal bg-royal-soft/40'
                }`}
              >
                {previewText || '\u00A0'}
              </span>
            )}
          </React.Fragment>
        ))}
      </>
    );
  };

  const renderPartsBar = () => {
    if (topicParts.length < 2) return null;

    // 5+ parts: sleek single-line dropdown + subtle prev/next step controls
    if (topicParts.length >= 5) {
      const prevKey =
        activePartIndex > 0
          ? topicParts[activePartIndex - 1].key
          : activePartIndex === 0
            ? '__all__'
            : topicParts[topicParts.length - 1].key;
      const nextKey =
        activePartIndex === -1
          ? topicParts[0].key
          : activePartIndex + 1 < topicParts.length
            ? topicParts[activePartIndex + 1].key
            : '__all__';

      return (
        <div className="flex items-center justify-between gap-2 mb-3 px-3 py-2 rounded-xl border border-sand/80 bg-cream-soft/45">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-ink-muted shrink-0">
            <Layers className="w-3.5 h-3.5 text-royal/80" />
            <span className="hidden sm:inline">Topic</span>
          </div>
          <select
            value={selectedPart}
            onChange={(e) => selectPart(e.target.value)}
            aria-label="Filter quiz by topic part"
            className="flex-1 min-w-0 px-2.5 py-1 rounded-lg border border-sand bg-white text-xs font-semibold text-royal focus:outline-none focus:border-royal truncate"
          >
            <option value="__all__">
              All Topics ({allQuestions.length} Qs)
            </option>
            {topicParts.map((part) => (
              <option key={part.key} value={part.key}>
                Part {part.partNumber} · {part.label} ({part.questions.length})
              </option>
            ))}
          </select>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => selectPart(prevKey)}
              aria-label="Previous topic part"
              title="Previous topic"
              className="p-1 rounded-md border border-sand bg-white text-ink-muted hover:text-royal hover:border-royal/50 transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => selectPart(nextKey)}
              aria-label="Next topic part"
              title="Next topic"
              className="p-1 rounded-md border border-sand bg-white text-ink-muted hover:text-royal hover:border-royal/50 transition-colors"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      );
    }

    // 2–4 parts: slim single-row pill strip
    return (
      <div className="mb-3 flex items-center gap-2 overflow-x-auto pb-1">
        <Layers className="w-3.5 h-3.5 text-royal/70 shrink-0" />
        <div className="flex items-center gap-1.5 flex-nowrap">
          <button
            type="button"
            onClick={() => selectPart('__all__')}
            className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold whitespace-nowrap transition-colors ${
              selectedPart === '__all__'
                ? 'bg-royal text-white border-royal'
                : 'bg-white/80 border-sand/90 text-ink-muted hover:border-royal/50 hover:text-royal'
            }`}
          >
            All <span className="font-mono tabular-nums opacity-75">{allQuestions.length}</span>
          </button>
          {topicParts.map((part) => {
            const active = selectedPart === part.key;
            return (
              <button
                key={part.key}
                type="button"
                onClick={() => selectPart(part.key)}
                className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-royal text-white border-royal'
                    : 'bg-white/80 border-sand/90 text-ink-muted hover:border-royal/50 hover:text-royal'
                }`}
              >
                {part.label}{' '}
                <span className="font-mono tabular-nums opacity-75">{part.questions.length}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  if (quizDone) {
    return (
      <div>
        {renderPartsBar()}
        <div className="bg-cream-soft/40 border border-sand rounded-2xl p-6 sm:p-10 text-center space-y-6 ff-fade-in">
          <div className="w-14 h-14 mx-auto rounded-full bg-royal-soft text-royal flex items-center justify-center">
            <Award className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
              {activePartObj
                ? `Part ${activePartObj.partNumber} · ${activePartObj.label}`
                : quizTitle || `${lessonTitle} Practice`}
            </p>
            <h3 className="font-display text-3xl font-semibold text-royal">
              {activePartObj ? 'Topic Part Complete' : 'Practice Set Complete'}
            </h3>
            <p className="text-lg text-ink">
              Score:{' '}
              <span className="font-mono tabular-nums font-semibold text-royal">
                {score} / {safeQuestions.length} ({finalPct}%)
              </span>
            </p>
            <p className={`text-sm font-semibold ${band.colorClass}`}>{band.label}</p>
          </div>

          {missedFocus.length > 0 && (
            <div className="bg-white border border-sand rounded-xl p-4 text-left max-w-md mx-auto space-y-1">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted">
                Focus to Review in Your Notes
              </p>
              <p className="text-sm font-medium text-crimson-dark">
                {missedFocus.join(' · ')}
              </p>
            </div>
          )}

          <div className="text-xs text-ink-muted">
            {!user ? (
              <button
                type="button"
                onClick={() => openAuthModal('signin')}
                className="text-royal font-semibold underline underline-offset-4 hover:text-crimson"
              >
                Sign in or create a free account to save scores to your history
              </button>
            ) : saving ? (
              'Saving score to your history...'
            ) : saveError ? (
              <span className="text-crimson">{saveError}</span>
            ) : savedFlag ? (
              <span className="text-pine font-semibold">Saved to your Score History</span>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            {nextPartObj && (
              <button
                type="button"
                onClick={() => selectPart(nextPartObj.key)}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-royal text-white text-sm font-semibold hover:bg-royal-dark transition-colors"
              >
                Next Part: {nextPartObj.label}
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={resetQuiz}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                nextPartObj
                  ? 'border border-sand bg-white text-royal hover:border-royal'
                  : 'bg-royal text-white hover:bg-royal-dark'
              }`}
            >
              <RotateCcw className="w-4 h-4" />
              {activePartObj ? 'Retake Part' : 'Retake Practice'}
            </button>
            {activePartObj && (
              <button
                type="button"
                onClick={() => selectPart('__all__')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-sand bg-white text-sm font-semibold text-royal hover:border-royal transition-colors"
              >
                All Parts ({allQuestions.length})
              </button>
            )}
            {onBackToNotes && (
              <button
                type="button"
                onClick={onBackToNotes}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-sand bg-white text-sm font-semibold text-royal hover:border-royal transition-colors"
              >
                <BookOpen className="w-4 h-4" />
                Review Notes
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const questionAudio = String(current.prompt || '').replace(/_{2,}/g, ' ... ');
  const answerAudio = String(current.correct || '').trim();

  const effectiveCorrectEn = liveAnswerEn.correctEn || current.correctEn || '';
  const effectiveFullSentenceEn = liveAnswerEn.fullSentenceEn || '';

  return (
    <div>
      {renderPartsBar()}
      <div className="border border-sand rounded-2xl bg-white overflow-visible">
        {/* Header / Progress */}
        <div className="px-5 py-4 bg-cream-soft/60 border-b border-sand rounded-t-2xl space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
            <span className="font-semibold text-royal">
              {activePartObj
                ? `Part ${activePartObj.partNumber} · ${activePartObj.label}`
                : quizTitle || `${lessonTitle} Practice`}
              {!activePartObj && sourceFileName && (
                <span className="font-normal text-ink-subtle ml-2">
                  from {sourceFileName}
                </span>
              )}
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={toggleEnglish}
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md border text-[11px] font-semibold transition-colors ${
                  showEnglish
                    ? 'bg-royal-soft/70 border-royal/30 text-royal'
                    : 'bg-white border-sand text-ink-muted hover:text-royal'
                }`}
                title={
                  showEnglish
                    ? 'Hide English translations & clickable word hints'
                    : 'Show English translations & clickable word hints'
                }
              >
                <Languages className="w-3 h-3" />
                {showEnglish ? 'EN On' : 'EN Off'}
              </button>
              <span className="font-mono tabular-nums font-semibold">
                {currentIsFill
                  ? /_{2,}/.test(String(current.prompt || ''))
                    ? 'Fill in the blank'
                    : 'Short answer / correction'
                  : 'Multiple choice'}
                <span aria-hidden="true" className="mx-1.5">·</span>
                Question {quizIndex + 1} of {safeQuestions.length}
              </span>
            </div>
          </div>
          <div className="h-1.5 w-full bg-sand/70 rounded-full overflow-hidden">
            <div
              className="h-full bg-royal transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Prompt & Input / Options */}
        <div className="p-5 sm:p-7 space-y-6">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1.5">
              {current.focus && (
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-crimson">
                  {current.focus}
                </p>
              )}
              <h3 className="font-display text-xl sm:text-2xl font-semibold text-royal leading-relaxed">
                {currentIsFill ? (
                  renderPromptWithBlank(current.prompt)
                ) : (
                  <ClickableFrenchText
                    text={current.prompt}
                    context={current.prompt}
                    enabled={showEnglish}
                  />
                )}
              </h3>
              {showEnglish && (
                <p className="text-[11px] text-ink-subtle">
                  Click any dotted-underlined word for its English meaning.
                </p>
              )}
              {showEnglish && current.promptEn && (
                <p className="text-sm text-ink-muted italic leading-relaxed">
                  EN: {current.promptEn}
                </p>
              )}
              {currentIsFill && current.hint && (
                <p className="text-xs sm:text-sm text-ink-muted">
                  Clue: <span className="font-medium text-ink">{current.hint}</span>
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => speakFrench(answered ? answerAudio : questionAudio)}
              aria-label={answered ? 'Listen to answer in French' : 'Read question aloud in French'}
              title={answered ? 'Listen to answer' : 'Listen to question'}
              className="p-2 rounded-lg text-royal hover:bg-cream-soft transition-colors shrink-0"
            >
              <Volume2 className="w-5 h-5" />
            </button>
          </div>

        {currentIsFill ? (
          <form onSubmit={handleCheckFill} className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                ref={inputRef}
                type="text"
                disabled={answered}
                value={typedAnswer}
                onChange={(e) => setTypedAnswer(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && answered) {
                    e.preventDefault();
                    handleNext();
                  }
                }}
                placeholder={
                  /_{2,}/.test(String(current.prompt || ''))
                    ? 'Type the missing French word or phrase...'
                    : 'Type the corrected French word or sentence...'
                }
                autoComplete="off"
                autoCapitalize="none"
                spellCheck="false"
                className={`flex-1 px-4 py-3 rounded-xl border text-base focus:outline-none transition-colors ${
                  answered
                    ? isCorrect
                      ? fillResult?.connectorSlip
                        ? 'border-amber-400 bg-amber-50/70 text-amber-900 font-semibold'
                        : 'border-pine bg-pine-soft/40 text-pine font-semibold'
                      : 'border-crimson bg-crimson-soft/40 text-crimson-dark'
                    : 'border-sand bg-cream/25 text-ink focus:border-royal'
                }`}
              />
              {!answered && (
                <button
                  type="submit"
                  disabled={!typedAnswer.trim()}
                  className="px-6 py-3 rounded-xl bg-royal text-white text-sm font-semibold hover:bg-royal-dark disabled:opacity-50 transition-colors shrink-0"
                >
                  Check Answer
                </button>
              )}
            </div>

            {!answered && (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="text-[11px] font-medium text-ink-subtle mr-1">Accents:</span>
                {FRENCH_ACCENTS.map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => insertAccent(ch)}
                    className="w-8 h-8 rounded-lg border border-sand bg-white text-sm font-medium text-royal hover:border-royal hover:bg-royal-soft/40 transition-colors"
                  >
                    {ch}
                  </button>
                ))}
              </div>
            )}
          </form>
        ) : (
          <div className="grid grid-cols-1 gap-2.5">
            {current.options.map((option) => {
              const chosen = selectedOption === option;
              const correctOpt = option === current.correct;

              let classes =
                'border-sand bg-cream/25 text-ink hover:border-royal hover:bg-royal-soft/30';
              if (answered) {
                if (correctOpt) {
                  classes = 'border-pine bg-pine-soft/70 text-pine font-semibold';
                } else if (chosen && !correctOpt) {
                  classes = 'border-crimson bg-crimson-soft/70 text-crimson-dark';
                } else {
                  classes = 'border-sand/70 bg-white text-ink-subtle opacity-70';
                }
              }

              const optEn = current.optionTranslations?.[option] || '';
              if (answered) {
                return (
                  <div
                    key={option}
                    className={`w-full text-left px-4 py-3.5 rounded-xl border text-sm sm:text-[15px] flex items-center justify-between gap-3 transition-colors ${classes}`}
                  >
                    <span className="flex flex-col">
                      <ClickableFrenchText
                        text={option}
                        context={current.prompt}
                        enabled={showEnglish}
                        stopPropagation
                      />
                      {showEnglish && optEn && (
                        <span className="text-xs font-normal opacity-85 mt-0.5">{optEn}</span>
                      )}
                    </span>
                    {correctOpt && <CheckCircle2 className="w-5 h-5 text-pine shrink-0" />}
                    {chosen && !correctOpt && (
                      <XCircle className="w-5 h-5 text-crimson shrink-0" />
                    )}
                  </div>
                );
              }
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => handleOptionSelect(option)}
                  className={`w-full text-left px-4 py-3.5 rounded-xl border text-sm sm:text-[15px] flex items-center justify-between gap-3 transition-colors ${classes}`}
                >
                  <span>{option}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Instant Feedback, Accent Hint & Explanation */}
        {answered && (
          <div className="space-y-4 pt-1 ff-fade-in">
            <div
              className={`rounded-xl p-4 border text-sm leading-relaxed ${
                isCorrect
                  ? fillResult?.connectorSlip
                    ? 'bg-amber-50 border-amber-300 text-ink'
                    : 'bg-pine-soft/50 border-pine/30 text-ink'
                  : 'bg-crimson-soft/45 border-crimson/25 text-ink'
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-1">
                <p
                  className={`font-semibold ${
                    isCorrect
                      ? fillResult?.connectorSlip
                        ? 'text-amber-800'
                        : 'text-pine'
                      : 'text-crimson-dark'
                  }`}
                >
                  {isCorrect
                    ? fillResult?.connectorSlip
                      ? `Almost — watch the hyphen/connector! (Marked correct · warning ${fillResult.connectorStrike} of ${MAX_CONNECTOR_GRACE})`
                      : 'Correct!'
                    : currentIsFill && fillResult?.connectorPenalized
                      ? `Incorrect — hyphen/connector missed (${fillResult.connectorStrike}× in this quiz)`
                      : currentIsFill && fillResult?.accentSlip
                        ? `Almost — check the French accent! Expected: ${current.correct}`
                        : `Correct answer: ${current.correct}`}
                </p>
                {answerAudio && (
                  <button
                    type="button"
                    onClick={() => speakFrench(answerAudio)}
                    aria-label="Listen to answer in French"
                    title="Listen to answer"
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold text-royal hover:bg-white/80 transition-colors shrink-0"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    Listen
                  </button>
                )}
              </div>
              {currentIsFill && fillResult?.connectorSlip && !fillResult?.connectorPenalized && (
                <p className="text-xs text-amber-900 mb-1.5">
                  Expected exact form: <span className="font-semibold">{current.correct}</span>.{' '}
                  {fillResult.connectorStrike < MAX_CONNECTOR_GRACE
                    ? 'You have 1 grace warning left for hyphens/connectors in this quiz; starting on the 3rd miss, it will be marked incorrect.'
                    : 'That was your last grace warning (2 of 2) — the next missing hyphen or connector in this quiz will be marked incorrect.'}
                </p>
              )}
              {currentIsFill && fillResult?.connectorPenalized && (
                <p className="text-xs text-crimson-dark mb-1.5">
                  Expected exact form: <span className="font-semibold">{current.correct}</span>. You
                  already received {MAX_CONNECTOR_GRACE} &ldquo;Almost&rdquo; grace warnings for
                  missing hyphens or connectors in this quiz, so this 3rd+ miss is marked incorrect.
                  Remember to include French connectors (like hyphens in <em>est-ce</em>,{' '}
                  <em>peut-être</em>, and apostrophes in <em>d&apos;accord</em>, <em>j&apos;ai</em>
                  ).
                </p>
              )}
              {currentIsFill &&
                Array.isArray(current.acceptedAnswers) &&
                current.acceptedAnswers.length > 0 && (
                  <p className="text-xs text-ink-muted mb-1">
                    Also accepted: {current.acceptedAnswers.join(' · ')}
                  </p>
                )}
              {showEnglish && (liveAnswerEn.loading || effectiveCorrectEn) && (
                <div className="mb-1.5 space-y-0.5">
                  <p className="text-xs font-semibold text-royal">
                    Right answer in English:{' '}
                    {liveAnswerEn.loading && !effectiveCorrectEn ? (
                      <span className="font-normal italic text-ink-subtle">Translating...</span>
                    ) : (
                      <span className="font-normal text-ink">
                        <ClickableFrenchText
                          text={current.correct}
                          context={current.prompt}
                          enabled={showEnglish}
                          wordClassName="font-semibold text-royal"
                        />{' '}
                        — <em>{effectiveCorrectEn}</em>
                      </span>
                    )}
                  </p>
                  {effectiveFullSentenceEn &&
                    effectiveFullSentenceEn.toLowerCase() !== effectiveCorrectEn.toLowerCase() && (
                      <p className="text-xs text-ink-muted">
                        Full sentence: <em>&ldquo;{effectiveFullSentenceEn}&rdquo;</em>
                      </p>
                    )}
                </div>
              )}
              {current.explanation && (
                <p className="text-ink-muted">{current.explanation}</p>
              )}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-royal text-white text-sm font-semibold hover:bg-royal-dark transition-colors"
              >
                {quizIndex + 1 >= safeQuestions.length
                  ? activePartObj
                    ? 'Finish Part & Save Score'
                    : 'Finish & Save Score'
                  : 'Next Question'}
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
        </div>
      </div>
    </div>
  );
}
