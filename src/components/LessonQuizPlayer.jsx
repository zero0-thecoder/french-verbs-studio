import React, { useEffect, useRef, useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  RotateCcw,
  Volume2,
  XCircle,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType, sanitizeId } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { speakFrench } from '../data/verbsData';
import { getClbBand } from '../data/quizzesData';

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

export function LessonQuizPlayer({
  lessonId,
  lessonTitle,
  quizTitle,
  questions,
  sourceFileName,
  onAttemptSaved,
  onBackToNotes,
}) {
  const { user, profile, openAuthModal } = useAuth();
  const inputRef = useRef(null);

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

  const safeQuestions = Array.isArray(questions) ? questions : [];
  const current = safeQuestions[quizIndex];
  const currentIsFill = isFillQuestion(current);

  useEffect(() => {
    if (currentIsFill && !fillResult && !quizDone && inputRef.current) {
      inputRef.current.focus();
    }
  }, [quizIndex, currentIsFill, fillResult, quizDone]);

  if (safeQuestions.length === 0) {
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

  const answered = currentIsFill ? Boolean(fillResult) : selectedOption !== null;
  const isCorrect = currentIsFill
    ? Boolean(fillResult?.correct)
    : selectedOption === current.correct;

  const resetQuiz = () => {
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
  };

  const handleOptionSelect = (option) => {
    if (selectedOption !== null) return;
    setSelectedOption(option);
    if (option === current.correct) {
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
    const topicId = `lesson-${sanitizeId(lessonId).slice(0, 70)}`;
    const payload = {
      userId: user.uid,
      studentName: (profile?.displayName || user.displayName || user.email || 'Student').slice(0, 120),
      topicId,
      topicTitle: (quizTitle || `${lessonTitle} Practice`).slice(0, 140),
      score: finalScore,
      totalQuestions: total,
      percentage: pct,
      weakVerbs: weakItems.slice(0, 20),
      createdAt: serverTimestamp(),
    };
    try {
      await addDoc(collection(db, 'quizAttempts'), payload);
      setSavedFlag(true);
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
    const parts = String(prompt || '').split(/_{2,}/);
    if (parts.length < 2) return prompt;

    const previewText = answered ? current.correct : typedAnswer.trim();
    return (
      <>
        {parts.map((part, idx) => (
          <React.Fragment key={idx}>
            {part}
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

  if (quizDone) {
    return (
      <div className="bg-cream-soft/40 border border-sand rounded-2xl p-6 sm:p-10 text-center space-y-6 ff-fade-in">
        <div className="w-14 h-14 mx-auto rounded-full bg-royal-soft text-royal flex items-center justify-center">
          <Award className="w-7 h-7" />
        </div>
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
            {quizTitle || `${lessonTitle} Practice`}
          </p>
          <h3 className="font-display text-3xl font-semibold text-royal">
            Practice Set Complete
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
          <button
            type="button"
            onClick={resetQuiz}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-royal text-white text-sm font-semibold hover:bg-royal-dark transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Retake Practice
          </button>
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
    );
  }

  const questionAudio = String(current.prompt || '').replace(/_{2,}/g, ' ... ');
  const answerAudio = String(current.correct || '').trim();

  return (
    <div className="border border-sand rounded-2xl bg-white overflow-hidden">
      {/* Header / Progress */}
      <div className="px-5 py-4 bg-cream-soft/60 border-b border-sand space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
          <span className="font-semibold text-royal">
            {quizTitle || `${lessonTitle} Practice`}
            {sourceFileName && (
              <span className="font-normal text-ink-subtle ml-2">
                from {sourceFileName}
              </span>
            )}
          </span>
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
              {currentIsFill ? renderPromptWithBlank(current.prompt) : current.prompt}
            </h3>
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

              return (
                <button
                  key={option}
                  type="button"
                  disabled={answered}
                  onClick={() => handleOptionSelect(option)}
                  className={`w-full text-left px-4 py-3.5 rounded-xl border text-sm sm:text-[15px] flex items-center justify-between gap-3 transition-colors ${classes}`}
                >
                  <span>{option}</span>
                  {answered && correctOpt && <CheckCircle2 className="w-5 h-5 text-pine shrink-0" />}
                  {answered && chosen && !correctOpt && (
                    <XCircle className="w-5 h-5 text-crimson shrink-0" />
                  )}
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
                {quizIndex + 1 >= safeQuestions.length ? 'Finish & Save Score' : 'Next Question'}
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
