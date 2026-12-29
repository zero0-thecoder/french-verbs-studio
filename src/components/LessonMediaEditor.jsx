import React, { useRef, useState } from 'react';
import {
  FileText,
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
    options: type === 'mcq' ? ['', '', '', ''] : [],
    correct: '',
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
        `Extracted ${summaryLabel} questions. Review or edit below, then click Save Note.`
      );
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Failed to generate live quiz.');
    } finally {
      setGenerating(false);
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
    if (quizQuestions.length >= 40) return;
    onQuizQuestionsChange([...quizQuestions, createBlankQuestion(type)]);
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

      {/* Editable Live Quiz Questions */}
      <div className="bg-white border border-sand rounded-xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-royal">
              Live Practice Quiz Questions ({quizQuestions.length}/40)
            </p>
            {quizSourceFileName && (
              <p className="text-[11px] text-ink-subtle">Source: {quizSourceFileName}</p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {quizQuestions.length > 0 && (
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
            )}
            <button
              type="button"
              disabled={disabled || quizQuestions.length >= 40}
              onClick={() => addQuestion('fill')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-sand text-xs font-semibold text-royal hover:border-royal transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Fill-in-Blank
            </button>
            <button
              type="button"
              disabled={disabled || quizQuestions.length >= 40}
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
                        value={q.focus || ''}
                        onChange={(e) => updateQuestionField(qIdx, 'focus', e.target.value)}
                        placeholder="Focus tag (e.g., Subjonctif)"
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
          </div>
        )}
      </div>
    </div>
  );
}
