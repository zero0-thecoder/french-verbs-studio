import React, { useRef, useState } from 'react';
import {
  FileText,
  Languages,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { auth } from '../firebase';
import {
  formatFileSize,
  formatLessonPdfName,
  MAX_PDF_BYTES,
  validateAndReadPdf,
} from '../lib/pdfStorage';

function createBlankQuestion(type = 'fill') {
  return {
    type,
    prompt: '',
    promptEn: '',
    options: type === 'mcq' ? ['', '', '', ''] : [],
    optionTranslations: {},
    correct: '',
    correctEn: '',
    acceptedAnswers: [],
    hint: '',
    focus: 'Practice',
    explanation: '',
  };
}

function getQuestionType(q) {
  if (q.type === 'fill') return 'fill';
  if (q.type === 'mcq') return 'mcq';
  return Array.isArray(q.options) && q.options.length >= 2 ? 'mcq' : 'fill';
}

export function LessonMediaEditor({
  lessonTitle,
  sessionNumber = 1,
  notePdfMeta,
  practicePdfMeta,
  notePdfPending,
  practicePdfPending,
  removeNotePdf,
  removePracticePdf,
  quizTitle,
  quizQuestions,
  quizSourceFileName,
  onNotePdfSelected,
  onNotePdfCleared,
  onPracticePdfSelected,
  onPracticePdfCleared,
  onQuizTitleChange,
  onQuizQuestionsChange,
  onQuizSourceFileNameChange,
  disabled,
}) {
  const noteInputRef = useRef(null);
  const practiceInputRef = useRef(null);

  const [fileError, setFileError] = useState('');
  const [convertMode, setConvertMode] = useState('auto'); // 'auto' | 'fill' | 'mcq'
  const [generating, setGenerating] = useState(false);
  const [generatingTopics, setGeneratingTopics] = useState(false);
  const [topicInput, setTopicInput] = useState('');
  const [topicMode, setTopicMode] = useState('mcq'); // 'mcq' | 'fill' | 'auto'
  const [translating, setTranslating] = useState(false);
  const [toppingUp, setToppingUp] = useState(false);
  const [genError, setGenError] = useState('');
  const [genSuccess, setGenSuccess] = useState('');

  const handlePickNotePdf = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFileError('');
    try {
      const parsed = await validateAndReadPdf(file);
      onNotePdfSelected(parsed);
    } catch (err) {
      setFileError(err instanceof Error ? err.message : 'Could not read that PDF.');
    }
  };

  const handlePickPracticePdf = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFileError('');
    setGenError('');
    setGenSuccess('');
    try {
      const parsed = await validateAndReadPdf(file);
      onPracticePdfSelected(parsed);
    } catch (err) {
      setFileError(err instanceof Error ? err.message : 'Could not read that PDF.');
    }
  };

  const handleGenerateQuiz = async () => {
    if (!practicePdfPending?.base64) {
      setGenError('Upload a Practice Set PDF first so it can be converted into a live quiz.');
      return;
    }
    setGenerating(true);
    setGenError('');
    setGenSuccess('');

    try {
      const idToken = await auth.currentUser?.getIdToken();
      if (!idToken) {
        throw new Error('Your session expired. Please sign in again.');
      }

      const response = await fetch('/api/quiz-from-pdf', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          pdfBase64: practicePdfPending.base64,
          fileName: practicePdfPending.fileName,
          lessonTitle: lessonTitle || '',
          mode: convertMode,
        }),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload?.error || 'Could not convert the practice PDF into a quiz.');
      }

      const list = Array.isArray(payload.questions) ? payload.questions : [];
      if (list.length === 0) {
        throw new Error('No practice questions were found in that PDF.');
      }

      const fillCount = list.filter((q) => getQuestionType(q) === 'fill').length;
      const mcqCount = list.length - fillCount;
      const summaryLabel =
        fillCount > 0 && mcqCount > 0
          ? `${fillCount} fill-in-the-blank and ${mcqCount} multiple-choice`
          : fillCount > 0
            ? `${fillCount} fill-in-the-blank`
            : `${mcqCount} multiple-choice`;

      onQuizTitleChange(payload.quizTitle || `${lessonTitle || 'Lesson'} Practice`);
      onQuizQuestionsChange(list);
      onQuizSourceFileNameChange(payload.sourceFileName || practicePdfPending.fileName);
      setGenSuccess(
        `Extracted ${summaryLabel} questions with English translations. Review or edit below, then click Save Note.`
      );
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Failed to generate live quiz.');
    } finally {
      setGenerating(false);
    }
  };

  const handleTranslateQuiz = async () => {
    if (quizQuestions.length === 0) return;
    setTranslating(true);
    setGenError('');
    setGenSuccess('');
    try {
      const idToken = await auth.currentUser?.getIdToken();
      if (!idToken) {
        throw new Error('Your session expired. Please sign in again.');
      }
      const response = await fetch('/api/translate-quiz', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ questions: quizQuestions }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload?.error || 'Could not translate quiz questions right now.');
      }
      const translations = Array.isArray(payload.translations) ? payload.translations : [];
      const byIdx = new Map();
      translations.forEach((t) => byIdx.set(t.index, t));
      const updated = quizQuestions.map((q, idx) => {
        const t = byIdx.get(idx);
        if (!t) return q;
        return {
          ...q,
          promptEn: t.promptEn || q.promptEn || '',
          correctEn: t.correctEn || q.correctEn || '',
          optionTranslations:
            t.optionTranslations && Object.keys(t.optionTranslations).length > 0
              ? { ...q.optionTranslations, ...t.optionTranslations }
              : q.optionTranslations || {},
        };
      });
      onQuizQuestionsChange(updated);
      setGenSuccess(
        `Added English translations for ${translations.length} questions. Review below, then click Save Note.`
      );
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Failed to translate quiz.');
    } finally {
      setTranslating(false);
    }
  };

  const handleGenerateFromTopics = async (append = false) => {
    const rawTopics = topicInput
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 2);
    if (rawTopics.length === 0) {
      setGenError('Enter one or more Teaching Guide topics (comma or line separated), e.g., C\'est vs Il est, Savoir vs Connaître.');
      return;
    }
    setGeneratingTopics(true);
    setGenError('');
    setGenSuccess('');
    try {
      const idToken = await auth.currentUser?.getIdToken();
      if (!idToken) {
        throw new Error('Your session expired. Please sign in again.');
      }
      const response = await fetch('/api/generate-topic-quiz', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          topics: rawTopics,
          lessonTitle: lessonTitle || '',
          mode: topicMode,
          questionsPerTopic: 10,
        }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload?.error || 'Could not generate questions for those topics.');
      }
      const generated = Array.isArray(payload.questions) ? payload.questions : [];
      if (generated.length === 0) {
        throw new Error('No questions were generated. Please try clearer topic names.');
      }
      const nextList = append
        ? [...quizQuestions, ...generated].slice(0, 120)
        : generated.slice(0, 120);
      if (!quizTitle && payload.quizTitle) {
        onQuizTitleChange(payload.quizTitle);
      }
      onQuizQuestionsChange(nextList);
      onQuizSourceFileNameChange(append && quizSourceFileName ? quizSourceFileName : 'Generated by Teaching Guide topics');
      setGenSuccess(
        `Generated ${generated.length} questions across ${rawTopics.length} topic ${rawTopics.length === 1 ? 'part' : 'parts'} (with English translations). Review below, then click Save Note.`
      );
      setTopicInput('');
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Failed to generate topic quiz.');
    } finally {
      setGeneratingTopics(false);
    }
  };

  const updateQuestionField = (idx, field, value) => {
    const next = quizQuestions.map((q, i) => (i === idx ? { ...q, [field]: value } : q));
    onQuizQuestionsChange(next);
  };

  const switchQuestionType = (idx, nextType) => {
    const next = quizQuestions.map((q, i) => {
      if (i !== idx) return q;
      const currentType = getQuestionType(q);
      if (currentType === nextType) return q;
      if (nextType === 'fill') {
        return {
          ...q,
          type: 'fill',
          options: [],
          acceptedAnswers: Array.isArray(q.acceptedAnswers) ? q.acceptedAnswers : [],
          hint: q.hint || '',
        };
      }
      const seededOpts = [q.correct || '', '', '', ''];
      return {
        ...q,
        type: 'mcq',
        options: seededOpts,
        acceptedAnswers: [],
      };
    });
    onQuizQuestionsChange(next);
  };

  const updateOption = (qIdx, optIdx, value) => {
    const target = quizQuestions[qIdx];
    const oldVal = target.options[optIdx];
    const nextOpts = target.options.map((o, i) => (i === optIdx ? value : o));
    const nextCorrect = target.correct === oldVal ? value : target.correct;
    const next = quizQuestions.map((q, i) =>
      i === qIdx ? { ...q, options: nextOpts, correct: nextCorrect } : q
    );
    onQuizQuestionsChange(next);
  };

  const removeQuestion = (idx) => {
    onQuizQuestionsChange(quizQuestions.filter((_, i) => i !== idx));
  };

  const addQuestion = (type) => {
    if (quizQuestions.length >= 120) return;
    const lastFocus =
      quizQuestions.length > 0 ? quizQuestions[quizQuestions.length - 1]?.focus || 'Practice' : 'Practice';
    onQuizQuestionsChange([...quizQuestions, { ...createBlankQuestion(type), focus: lastFocus }]);
  };

  // Group summary showing how the quiz splits into Teaching Guide Topic Parts
  const partCounts = [];
  const partCountMap = new Map();
  quizQuestions.forEach((q) => {
    const label = String(q?.focus || '').trim() || 'General Practice';
    const key = label
      .toLowerCase()
      .replace(/[’‘`]/g, "'")
      .replace(/[^a-zà-ÿ0-9]+/g, ' ')
      .trim() || 'general practice';
    if (!partCountMap.has(key)) {
      const entry = { key, label, count: 0 };
      partCountMap.set(key, entry);
      partCounts.push(entry);
    }
    partCountMap.get(key).count += 1;
  });

  const thinParts = partCounts.filter((p) => p.count < 10);

  const handleTopUpThinParts = async () => {
    if (thinParts.length === 0 || quizQuestions.length >= 120) return;
    setToppingUp(true);
    setGenError('');
    setGenSuccess('');
    try {
      const idToken = await auth.currentUser?.getIdToken();
      if (!idToken) {
        throw new Error('Your session expired. Please sign in again.');
      }

      const existingPrompts = new Set(
        quizQuestions.map((q) => String(q.prompt || '').trim().toLowerCase())
      );
      const additions = [];
      let remainingBudget = 120 - quizQuestions.length;

      for (const part of thinParts) {
        if (remainingBudget <= 0) break;
        const needed = Math.min(10 - part.count, remainingBudget);
        if (needed <= 0) continue;

        const response = await fetch('/api/generate-topic-quiz', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            topics: [part.label],
            lessonTitle: lessonTitle || '',
            mode: topicMode,
            questionsPerTopic: needed,
          }),
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(payload?.error || `Could not top up "${part.label}".`);
        }
        const generated = Array.isArray(payload.questions) ? payload.questions : [];
        const unique = generated
          .filter((q) => {
            const k = String(q.prompt || '').trim().toLowerCase();
            if (!k || existingPrompts.has(k)) return false;
            existingPrompts.add(k);
            return true;
          })
          .slice(0, needed)
          .map((q) => ({ ...q, focus: part.label }));

        additions.push(...unique);
        remainingBudget -= unique.length;
      }

      if (additions.length === 0) {
        throw new Error('No new questions could be added. Please try again.');
      }

      onQuizQuestionsChange([...quizQuestions, ...additions].slice(0, 120));
      setGenSuccess(
        `Added ${additions.length} new questions to top up thin topic parts (max 10 per part, 120 total). Review below, then click Save Note.`
      );
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Failed to top up thin topic parts.');
    } finally {
      setToppingUp(false);
    }
  };

  const activeNoteName = notePdfPending
    ? notePdfPending.fileName
    : !removeNotePdf && notePdfMeta?.hasNotePdf
      ? notePdfMeta.notePdfName
      : '';
  const activeNoteSize = notePdfPending
    ? notePdfPending.size
    : !removeNotePdf && notePdfMeta?.hasNotePdf
      ? notePdfMeta.notePdfSize
      : 0;

  const activePracticeName = practicePdfPending
    ? practicePdfPending.fileName
    : !removePracticePdf && practicePdfMeta?.hasPracticePdf
      ? practicePdfMeta.practicePdfName
      : '';
  const activePracticeSize = practicePdfPending
    ? practicePdfPending.size
    : !removePracticePdf && practicePdfMeta?.hasPracticePdf
      ? practicePdfMeta.practicePdfSize
      : 0;

  const standardizedNoteName = formatLessonPdfName({ sessionNumber, kind: 'note' });
  const standardizedPracticeName = formatLessonPdfName({ sessionNumber, kind: 'practice' });

  return (
    <div className="border border-sand rounded-xl bg-cream-soft/45 p-5 space-y-5">
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-royal">
          Teaching Guide & Practice Workbook PDFs
        </p>
        <p className="text-xs text-ink-muted">
          Upload your Teaching Guide and Practice Workbook PDFs (max {formatFileSize(MAX_PDF_BYTES)} each).
          Files are displayed and downloaded as standardized <span className="font-medium text-ink">FrancoFlow Session</span> names.
        </p>
      </div>

      {fileError && (
        <div className="flex items-start gap-2 text-xs text-crimson-dark bg-crimson-soft/60 border border-crimson/25 rounded-lg px-3 py-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-crimson" />
          <span>{fileError}</span>
        </div>
      )}

      {/* Two PDF Upload Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Teaching Guide PDF */}
        <div className="bg-white border border-sand rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-ink">
              <FileText className="w-4 h-4 text-royal" />
              Teaching Guide PDF
            </div>
            {notePdfPending && (
              <span className="text-[11px] font-semibold text-pine">Ready to save</span>
            )}
          </div>
          <p className="text-[11px] text-ink-subtle truncate" title={standardizedNoteName}>
            Saves as: <span className="font-medium text-ink-muted">{standardizedNoteName}</span>
          </p>

          {activeNoteName ? (
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-cream/60 border border-sand">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-royal truncate" title={standardizedNoteName}>
                  {standardizedNoteName}
                </p>
                <p className="text-[11px] text-ink-subtle font-mono tabular-nums">
                  {formatFileSize(activeNoteSize)}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => noteInputRef.current?.click()}
                  className="px-2 py-1 text-[11px] font-semibold text-royal hover:bg-white rounded"
                >
                  Replace
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={onNotePdfCleared}
                  className="p-1 text-ink-muted hover:text-crimson rounded"
                  aria-label="Remove teaching guide PDF"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              disabled={disabled}
              onClick={() => noteInputRef.current?.click()}
              className="w-full py-5 px-3 rounded-lg border border-dashed border-sand hover:border-royal text-xs font-medium text-ink-muted hover:text-royal flex flex-col items-center gap-1.5 transition-colors"
            >
              <Upload className="w-4 h-4" />
              Choose Teaching Guide PDF
            </button>
          )}
          <input
            ref={noteInputRef}
            type="file"
            accept="application/pdf,.pdf"
            onChange={handlePickNotePdf}
            className="hidden"
          />
        </div>

        {/* Practice Workbook PDF */}
        <div className="bg-white border border-sand rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-ink">
              <FileText className="w-4 h-4 text-crimson" />
              Practice Workbook PDF
            </div>
            {practicePdfPending && (
              <span className="text-[11px] font-semibold text-pine">Ready to convert</span>
            )}
          </div>
          <p className="text-[11px] text-ink-subtle truncate" title={standardizedPracticeName}>
            Saves as: <span className="font-medium text-ink-muted">{standardizedPracticeName}</span>
          </p>

          {activePracticeName ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-cream/60 border border-sand">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-royal truncate" title={standardizedPracticeName}>
                    {standardizedPracticeName}
                  </p>
                  <p className="text-[11px] text-ink-subtle font-mono tabular-nums">
                    {formatFileSize(activePracticeSize)}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={disabled || generating}
                    onClick={() => practiceInputRef.current?.click()}
                    className="px-2 py-1 text-[11px] font-semibold text-royal hover:bg-white rounded"
                  >
                    Replace
                  </button>
                  <button
                    type="button"
                    disabled={disabled || generating}
                    onClick={onPracticePdfCleared}
                    className="p-1 text-ink-muted hover:text-crimson rounded"
                    aria-label="Remove practice workbook PDF"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] font-semibold text-ink-muted">Quiz Output Style</span>
                <select
                  value={convertMode}
                  disabled={disabled || generating}
                  onChange={(e) => setConvertMode(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-sand bg-cream/40 text-xs font-medium text-ink focus:border-royal"
                >
                  <option value="auto">Auto (blanks, MCQs & find-the-mistake)</option>
                  <option value="fill">Fill in Blank / Type Correction</option>
                  <option value="mcq">Multiple Choice (4 options per question)</option>
                </select>
                <p className="text-[11px] text-ink-subtle leading-snug pt-0.5">
                  Reads your PDF&apos;s answer key automatically and supports mistake-spotting exercises.
                </p>
              </div>

              <button
                type="button"
                disabled={disabled || generating || !practicePdfPending}
                onClick={handleGenerateQuiz}
                className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg bg-crimson text-white text-xs font-semibold hover:bg-crimson-dark disabled:opacity-50 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {generating
                  ? 'Reading PDF & Building Live Quiz...'
                  : practicePdfPending
                    ? 'Convert Practice PDF into Live Quiz'
                    : 'Re-upload PDF to regenerate quiz'}
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={disabled}
              onClick={() => practiceInputRef.current?.click()}
              className="w-full py-5 px-3 rounded-lg border border-dashed border-sand hover:border-crimson text-xs font-medium text-ink-muted hover:text-crimson flex flex-col items-center gap-1.5 transition-colors"
            >
              <Upload className="w-4 h-4" />
              Choose Practice Workbook PDF
            </button>
          )}
          <input
            ref={practiceInputRef}
            type="file"
            accept="application/pdf,.pdf"
            onChange={handlePickPracticePdf}
            className="hidden"
          />
        </div>
      </div>

      {genError && (
        <div className="flex items-start gap-2 text-xs text-crimson-dark bg-crimson-soft/60 border border-crimson/25 rounded-lg px-3 py-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-crimson" />
          <span>{genError}</span>
        </div>
      )}

      {genSuccess && (
        <div className="flex items-start gap-2 text-xs text-pine bg-pine-soft/60 border border-pine/25 rounded-lg px-3 py-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{genSuccess}</span>
        </div>
      )}

      {/* Generate 10 Qs per Teaching Guide Topic (No PDF required) */}
      <div className="bg-white border border-sand rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-royal">
              Generate 10 Questions per Topic (No PDF Needed)
            </p>
            <p className="text-[11px] text-ink-muted">
              Enter your Teaching Guide topics separated by commas — each topic gets 10 translated questions and its own quiz part tab.
            </p>
          </div>
          <select
            value={topicMode}
            disabled={disabled || generatingTopics}
            onChange={(e) => setTopicMode(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-sand bg-cream/40 text-xs font-medium text-ink focus:border-royal"
          >
            <option value="mcq">Multiple Choice (4 options)</option>
            <option value="fill">Fill in Blank</option>
            <option value="auto">Mixed (6 MCQ + 4 Fill)</option>
          </select>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={topicInput}
            disabled={disabled || generatingTopics}
            onChange={(e) => setTopicInput(e.target.value)}
            placeholder="e.g., C'est vs Il est, Savoir vs Connaître, Everyday Expressions"
            className="flex-1 px-3 py-2 rounded-lg border border-sand bg-cream/30 text-xs sm:text-sm text-ink focus:border-royal"
          />
          <div className="flex items-center gap-2 shrink-0">
            {quizQuestions.length > 0 && (
              <button
                type="button"
                disabled={disabled || generatingTopics || !topicInput.trim()}
                onClick={() => handleGenerateFromTopics(true)}
                className="px-3 py-2 rounded-lg border border-royal/40 text-xs font-semibold text-royal hover:bg-royal-soft/50 disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                {generatingTopics ? 'Generating...' : 'Add +10/Topic'}
              </button>
            )}
            <button
              type="button"
              disabled={disabled || generatingTopics || !topicInput.trim()}
              onClick={() => handleGenerateFromTopics(false)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-royal text-white text-xs font-semibold hover:bg-royal-dark disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {generatingTopics ? 'Generating...' : 'Build 10 Qs / Topic'}
            </button>
          </div>
        </div>
      </div>

      {/* Editable Live Quiz Questions */}
      <div className="bg-white border border-sand rounded-xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-royal">
              Live Practice Quiz Questions ({quizQuestions.length}/120)
            </p>
            {quizSourceFileName && (
              <p className="text-[11px] text-ink-subtle">Source: {quizSourceFileName}</p>
            )}
            {partCounts.length >= 1 && (
              <p className="text-[11px] text-ink-muted mt-0.5 leading-relaxed">
                Topic Parts ({partCounts.length}):{' '}
                {partCounts.length <= 6
                  ? partCounts
                      .map((p, idx) => `Part ${idx + 1} · ${p.label} (${p.count})`)
                      .join(' · ')
                  : `${partCounts
                      .slice(0, 4)
                      .map((p) => `${p.label} (${p.count})`)
                      .join(' · ')} · +${partCounts.length - 4} more`}
                {thinParts.length > 0 && (
                  <span className="text-crimson-dark font-medium ml-1">
                    ({thinParts.length} under 10 Qs)
                  </span>
                )}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {quizQuestions.length > 0 && (
              <>
                {thinParts.length > 0 && quizQuestions.length < 120 && (
                  <button
                    type="button"
                    disabled={disabled || toppingUp || generating || generatingTopics || translating}
                    onClick={handleTopUpThinParts}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-crimson/35 text-xs font-semibold text-crimson hover:bg-crimson-soft/45 disabled:opacity-50 transition-colors"
                    title="Generate only the missing questions needed so each topic part reaches 10 questions"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {toppingUp ? 'Topping up...' : 'Top up parts to 10 Qs'}
                  </button>
                )}
                <button
                  type="button"
                  disabled={disabled || translating || generating || toppingUp}
                  onClick={handleTranslateQuiz}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-royal/40 text-xs font-semibold text-royal hover:bg-royal-soft/50 disabled:opacity-50 transition-colors"
                  title="Auto-fill English translations for all questions and answers below"
                >
                  <Languages className="w-3.5 h-3.5" />
                  {translating ? 'Translating...' : 'Translate to EN'}
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    onQuizQuestionsChange([]);
                    onQuizSourceFileNameChange('');
                  }}
                  className="text-xs font-medium text-ink-muted hover:text-crimson"
                >
                  Clear All
                </button>
              </>
            )}
            <button
              type="button"
              disabled={disabled || quizQuestions.length >= 120}
              onClick={() => addQuestion('fill')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-sand text-xs font-semibold text-royal hover:border-royal transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Fill-in-Blank
            </button>
            <button
              type="button"
              disabled={disabled || quizQuestions.length >= 120}
              onClick={() => addQuestion('mcq')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-sand text-xs font-semibold text-ink-muted hover:border-royal hover:text-royal transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              MCQ
            </button>
          </div>
        </div>

        {quizQuestions.length === 0 ? (
          <p className="text-xs text-ink-muted py-2">
            Upload a Practice Set PDF above and click Convert, or add Fill-in-Blank / MCQ questions manually.
          </p>
        ) : (
          <div className="space-y-4">
            <label className="block space-y-1 text-xs font-semibold text-ink">
              Quiz Title
              <input
                type="text"
                maxLength={160}
                value={quizTitle}
                onChange={(e) => onQuizTitleChange(e.target.value)}
                placeholder="e.g., Passé Composé — Practice Set"
                className="w-full px-3 py-2 rounded-lg border border-sand bg-cream/30 text-sm focus:border-royal"
              />
            </label>

            <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
              {quizQuestions.map((q, qIdx) => {
                const qType = getQuestionType(q);
                const acceptedText = Array.isArray(q.acceptedAnswers)
                  ? q.acceptedAnswers.join(', ')
                  : '';

                return (
                  <div
                    key={qIdx}
                    className="border border-sand rounded-xl p-3.5 bg-cream/25 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-semibold text-royal">
                          Q{qIdx + 1}
                        </span>
                        <div className="inline-flex bg-white border border-sand rounded-lg p-0.5 text-[11px] font-semibold">
                          <button
                            type="button"
                            onClick={() => switchQuestionType(qIdx, 'fill')}
                            className={`px-2 py-0.5 rounded-md transition-colors ${
                              qType === 'fill'
                                ? 'bg-royal text-white'
                                : 'text-ink-muted hover:text-royal'
                            }`}
                          >
                            Fill in Blank
                          </button>
                          <button
                            type="button"
                            onClick={() => switchQuestionType(qIdx, 'mcq')}
                            className={`px-2 py-0.5 rounded-md transition-colors ${
                              qType === 'mcq'
                                ? 'bg-royal text-white'
                                : 'text-ink-muted hover:text-royal'
                            }`}
                          >
                            Multiple Choice
                          </button>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeQuestion(qIdx)}
                        className="p-1 text-ink-muted hover:text-crimson rounded"
                        aria-label={`Delete question ${qIdx + 1}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <input
                      type="text"
                      maxLength={500}
                      value={q.prompt}
                      onChange={(e) => updateQuestionField(qIdx, 'prompt', e.target.value)}
                      placeholder={
                        qType === 'fill'
                          ? 'Use ___ for the blank (e.g., Hier, nous ___ au cinéma.)'
                          : 'Question prompt...'
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-sand bg-white text-sm focus:border-royal"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        maxLength={500}
                        value={q.promptEn || ''}
                        onChange={(e) => updateQuestionField(qIdx, 'promptEn', e.target.value)}
                        placeholder="English question translation (keep ___ blank)"
                        className="sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-sand bg-cream/30 text-xs text-ink-muted focus:border-royal focus:text-ink"
                      />
                      <input
                        type="text"
                        maxLength={220}
                        value={q.correctEn || ''}
                        onChange={(e) => updateQuestionField(qIdx, 'correctEn', e.target.value)}
                        placeholder="Answer in English"
                        className="px-2.5 py-1.5 rounded-lg border border-sand bg-cream/30 text-xs text-ink-muted focus:border-royal focus:text-ink"
                      />
                    </div>

                    {qType === 'fill' ? (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input
                          type="text"
                          maxLength={220}
                          value={q.correct || ''}
                          onChange={(e) => updateQuestionField(qIdx, 'correct', e.target.value)}
                          placeholder="Correct answer (e.g., sommes allés)"
                          className="px-2.5 py-1.5 rounded-lg border border-pine/60 bg-white text-xs font-semibold text-pine focus:border-pine"
                        />
                        <input
                          type="text"
                          maxLength={300}
                          value={acceptedText}
                          onChange={(e) =>
                            updateQuestionField(
                              qIdx,
                              'acceptedAnswers',
                              e.target.value
                                .split(',')
                                .map((s) => s.trim())
                                .filter(Boolean)
                                .slice(0, 5)
                            )
                          }
                          placeholder="Also accept (comma-separated)"
                          className="px-2.5 py-1.5 rounded-lg border border-sand bg-white text-xs focus:border-royal"
                        />
                        <input
                          type="text"
                          maxLength={140}
                          value={q.hint || ''}
                          onChange={(e) => updateQuestionField(qIdx, 'hint', e.target.value)}
                          placeholder="Clue (e.g., aller · passé composé)"
                          className="px-2.5 py-1.5 rounded-lg border border-sand bg-white text-xs focus:border-royal"
                        />
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {(Array.isArray(q.options) ? q.options : ['', '', '', '']).map(
                          (opt, optIdx) => {
                            const isCorrect = opt && q.correct === opt;
                            return (
                              <div key={optIdx} className="flex items-center gap-1.5">
                                <input
                                  type="radio"
                                  name={`correct-${qIdx}`}
                                  checked={Boolean(isCorrect)}
                                  onChange={() => updateQuestionField(qIdx, 'correct', opt)}
                                  title="Mark as correct answer"
                                  className="accent-pine shrink-0"
                                />
                                <input
                                  type="text"
                                  maxLength={220}
                                  value={opt}
                                  onChange={(e) => updateOption(qIdx, optIdx, e.target.value)}
                                  placeholder={`Option ${optIdx + 1}`}
                                  className={`flex-1 px-2.5 py-1.5 rounded-lg border text-xs bg-white focus:border-royal ${
                                    isCorrect ? 'border-pine text-pine font-semibold' : 'border-sand'
                                  }`}
                                />
                              </div>
                            );
                          }
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        maxLength={80}
                        list="ff-topic-parts-list"
                        value={q.focus || ''}
                        onChange={(e) => updateQuestionField(qIdx, 'focus', e.target.value)}
                        placeholder="Topic / Part (Teaching Guide)"
                        title="Questions with the same Topic / Part label are grouped into a quiz part for students"
                        className="px-2.5 py-1.5 rounded-lg border border-sand bg-white text-xs focus:border-royal"
                      />
                      <input
                        type="text"
                        maxLength={600}
                        value={q.explanation || ''}
                        onChange={(e) => updateQuestionField(qIdx, 'explanation', e.target.value)}
                        placeholder="Short English explanation..."
                        className="sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-sand bg-white text-xs focus:border-royal"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <datalist id="ff-topic-parts-list">
              {partCounts.map((p) => (
                <option key={p.label} value={p.label} />
              ))}
            </datalist>
            <p className="text-[11px] text-ink-subtle">
              Tip: Give questions the same <span className="font-medium text-ink">Topic / Part</span> label
              (matching your Teaching Guide headings) and students will automatically see separate quiz part tabs.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
