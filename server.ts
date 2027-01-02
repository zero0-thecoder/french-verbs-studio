import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import { createRemoteJWKSet, jwtVerify } from 'jose';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ADMIN_EMAIL = 'hbrar8852@gmail.com';
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Load Firebase projectId from firebase-applet-config.json (compatible with node & tsx)
const firebaseConfigRaw = fs.readFileSync(
  path.join(__dirname, 'firebase-applet-config.json'),
  'utf-8'
);
const firebaseConfig = JSON.parse(firebaseConfigRaw) as { projectId: string };
const FIREBASE_PROJECT_ID = firebaseConfig.projectId;

// Google's public JWK set for Firebase Auth ID tokens (no Admin SDK IAM needed)
const FIREBASE_JWKS = createRemoteJWKSet(
  new URL(
    'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
  )
);

const MAX_PDF_BASE64_LENGTH = 5_800_000; // ~4.1 MB raw PDF
const MAX_QUESTIONS = 120;
const TRANSLATE_BATCH_SIZE = 30;
const TRANSLATE_CACHE_MAX = 1500;
const WORD_RATE_LIMIT_MAX = 90;
const WORD_RATE_WINDOW_MS = 60_000;

interface WordTranslationEntry {
  word: string;
  translation: string;
  partOfSpeech: string;
  note: string;
}

interface AnswerTranslationEntry {
  correctEn: string;
  fullSentenceEn: string;
}

// Lightweight in-memory LRU-like caches to make repeat word/answer lookups instant
const wordCache = new Map<string, WordTranslationEntry>();
const answerCache = new Map<string, AnswerTranslationEntry>();
const lookupHits = new Map<string, { count: number; resetAt: number }>();

function setBoundedCache<T>(cache: Map<string, T>, key: string, value: T) {
  if (cache.has(key)) {
    cache.delete(key);
  } else if (cache.size >= TRANSLATE_CACHE_MAX) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, value);
}

function checkLookupRateLimit(req: Request): boolean {
  const ip =
    (typeof req.headers['x-forwarded-for'] === 'string'
      ? req.headers['x-forwarded-for'].split(',')[0].trim()
      : '') ||
    req.socket.remoteAddress ||
    'unknown';
  const now = Date.now();
  const entry = lookupHits.get(ip);
  if (!entry || now > entry.resetAt) {
    lookupHits.set(ip, { count: 1, resetAt: now + WORD_RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= WORD_RATE_LIMIT_MAX) return false;
  entry.count += 1;
  return true;
}

type QuizQuestionType = 'mcq' | 'fill';
type QuizConvertMode = 'auto' | 'fill' | 'mcq';

interface RawQuestion {
  type?: unknown;
  prompt?: unknown;
  promptEn?: unknown;
  options?: unknown;
  optionEn?: unknown;
  optionTranslations?: unknown;
  correct?: unknown;
  correctEn?: unknown;
  acceptedAnswers?: unknown;
  hint?: unknown;
  focus?: unknown;
  explanation?: unknown;
}

interface CleanQuestion {
  type: QuizQuestionType;
  prompt: string;
  promptEn: string;
  options: string[];
  optionTranslations: Record<string, string>;
  correct: string;
  correctEn: string;
  acceptedAnswers: string[];
  hint: string;
  focus: string;
  explanation: string;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const err = new Error(
      'Gemini API key is not configured yet. Please add or select GEMINI_API_KEY in Settings > Secrets, then refresh and try again.'
    );
    (err as Error & { statusCode?: number }).statusCode = 500;
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function verifyInstructorToken(req: Request): Promise<{ uid: string; email: string }> {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    const err = new Error('Authentication required. Please sign in as the instructor.');
    (err as Error & { statusCode?: number }).statusCode = 401;
    throw err;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    const err = new Error('Missing authentication token.');
    (err as Error & { statusCode?: number }).statusCode = 401;
    throw err;
  }

  let payload: Record<string, unknown>;
  try {
    const verified = await jwtVerify(token, FIREBASE_JWKS, {
      issuer: `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`,
      audience: FIREBASE_PROJECT_ID,
    });
    payload = verified.payload as Record<string, unknown>;
  } catch {
    const err = new Error('Invalid or expired sign-in session. Please sign in again.');
    (err as Error & { statusCode?: number }).statusCode = 401;
    throw err;
  }

  const email = typeof payload.email === 'string' ? payload.email.toLowerCase() : '';
  const emailVerified = payload.email_verified === true;
  const uid = typeof payload.user_id === 'string' ? payload.user_id : typeof payload.sub === 'string' ? payload.sub : '';

  if (!emailVerified || email !== ADMIN_EMAIL) {
    const err = new Error('Only the verified Franco Flow instructor can convert practice PDFs.');
    (err as Error & { statusCode?: number }).statusCode = 403;
    throw err;
  }

  return { uid, email };
}

function isValidPdfBase64(b64: string): boolean {
  try {
    const prefixBuf = Buffer.from(b64.slice(0, 32), 'base64');
    return prefixBuf.subarray(0, 5).toString('ascii') === '%PDF-';
  } catch {
    return false;
  }
}

function sanitizeQuestions(rawList: unknown, mode: QuizConvertMode): CleanQuestion[] {
  if (!Array.isArray(rawList)) return [];
  const cleaned: CleanQuestion[] = [];

  for (const item of rawList) {
    if (cleaned.length >= MAX_QUESTIONS) break;
    if (!item || typeof item !== 'object') continue;
    const raw = item as RawQuestion;
    const prompt = String(raw.prompt ?? '').trim().slice(0, 500);
    if (prompt.length < 3) continue;

    const rawOpts = Array.isArray(raw.options) ? raw.options : [];
    const rawOptEn = Array.isArray(raw.optionEn) ? raw.optionEn : [];
    const rawOptMap =
      raw.optionTranslations && typeof raw.optionTranslations === 'object'
        ? (raw.optionTranslations as Record<string, unknown>)
        : null;
    const seen = new Set<string>();
    const options: string[] = [];
    const optionTranslations: Record<string, string> = {};
    for (let i = 0; i < rawOpts.length; i += 1) {
      const text = String(rawOpts[i] ?? '').trim().slice(0, 220);
      if (text && !seen.has(text)) {
        seen.add(text);
        options.push(text);
        const mappedEn = rawOptMap?.[text] ?? rawOptEn[i] ?? '';
        const cleanEn = String(mappedEn ?? '').trim().slice(0, 220);
        if (cleanEn) optionTranslations[text] = cleanEn;
      }
      if (options.length >= 5) break;
    }

    let correct = String(raw.correct ?? '').trim().slice(0, 220);
    const rawType = raw.type === 'fill' ? 'fill' : raw.type === 'mcq' ? 'mcq' : null;

    let type: QuizQuestionType;
    if (mode === 'fill') {
      type = 'fill';
    } else if (mode === 'mcq') {
      type = options.length >= 2 ? 'mcq' : 'fill';
    } else {
      type = rawType ?? (options.length >= 2 ? 'mcq' : 'fill');
    }

    if (type === 'mcq') {
      if (correct && !options.includes(correct)) {
        if (options.length < 5) {
          options.push(correct);
        } else {
          options[options.length - 1] = correct;
        }
      }
      if (options.length < 2) {
        if (!correct) continue;
        type = 'fill';
      } else if (!correct) {
        correct = options[0];
      }
    }

    if (type === 'fill' && !correct) continue;

    const acceptedSet = new Set<string>();
    const rawAccepted = Array.isArray(raw.acceptedAnswers) ? raw.acceptedAnswers : [];
    for (const alt of rawAccepted) {
      const text = String(alt ?? '').trim().slice(0, 220);
      if (text && text.toLowerCase() !== correct.toLowerCase()) {
        acceptedSet.add(text);
      }
      if (acceptedSet.size >= 5) break;
    }

    const promptEn = String(raw.promptEn ?? '').trim().slice(0, 500);
    const correctEn = String(raw.correctEn ?? '').trim().slice(0, 220);
    const hint = String(raw.hint ?? '').trim().slice(0, 140);
    const focus = String(raw.focus ?? '').trim().slice(0, 80) || 'Practice';
    const explanation = String(raw.explanation ?? '').trim().slice(0, 600);

    cleaned.push({
      type,
      prompt,
      promptEn,
      options: type === 'mcq' ? options : [],
      optionTranslations: type === 'mcq' ? optionTranslations : {},
      correct,
      correctEn,
      acceptedAnswers: type === 'fill' ? [...acceptedSet] : [],
      hint,
      focus,
      explanation,
    });
  }

  return cleaned;
}

function extractHttpError(err: unknown): { status: number; message: string } {
  const anyErr = err as { statusCode?: number; status?: number; message?: string };
  const rawStatus = anyErr?.statusCode ?? anyErr?.status ?? 500;
  const rawMsg = typeof anyErr?.message === 'string' ? anyErr.message : 'Unexpected server error.';

  if (rawStatus === 401 || rawStatus === 403 || rawStatus === 400 || rawStatus === 404 || rawStatus === 429) {
    if (rawMsg.includes('API_KEY_INVALID') || rawMsg.includes('PERMISSION_DENIED')) {
      return {
        status: rawStatus,
        message: 'Please verify your Gemini API key in Settings > Secrets and try again.',
      };
    }
    if (rawStatus === 429 || rawMsg.includes('RESOURCE_EXHAUSTED')) {
      return {
        status: 429,
        message: 'Quota limit reached while reading the PDF. Please wait a moment and retry.',
      };
    }
    return { status: rawStatus, message: rawMsg };
  }

  return {
    status: rawStatus >= 400 && rawStatus < 600 ? rawStatus : 500,
    message: rawMsg || 'Could not convert the practice PDF right now.',
  };
}

async function createServer() {
  const app = express();

  app.use(express.json({ limit: '10mb' }));

  // Convert an uploaded Practice Set PDF into structured live quiz questions
  app.post('/api/quiz-from-pdf', async (req: Request, res: Response) => {
    try {
      await verifyInstructorToken(req);

      const body = (req.body || {}) as {
        pdfBase64?: unknown;
        fileName?: unknown;
        lessonTitle?: unknown;
        mode?: unknown;
      };

      const rawBase64 = typeof body.pdfBase64 === 'string' ? body.pdfBase64.trim() : '';
      const cleanBase64 = rawBase64.includes(',')
        ? rawBase64.slice(rawBase64.indexOf(',') + 1).trim()
        : rawBase64;
      const fileName = String(body.fileName ?? 'practice-set.pdf').trim().slice(0, 200);
      const lessonTitle = String(body.lessonTitle ?? '').trim().slice(0, 160);
      const mode: QuizConvertMode =
        body.mode === 'fill' || body.mode === 'mcq' ? body.mode : 'auto';

      if (!cleanBase64) {
        res.status(400).json({ error: 'Please upload a valid practice-set PDF file.' });
        return;
      }
      if (cleanBase64.length > MAX_PDF_BASE64_LENGTH) {
        res.status(400).json({ error: 'PDF is too large. Please upload a PDF under 4 MB.' });
        return;
      }
      if (!isValidPdfBase64(cleanBase64)) {
        res.status(400).json({ error: 'The uploaded file does not appear to be a valid PDF document.' });
        return;
      }

      const ai = getGeminiClient();

      const modeInstructions =
        mode === 'fill'
          ? '- Output EVERY question with type: "fill" and options: []. For blanks, mark the exact gap as "___". For error-spotting/correction items (no choices), keep the full faulty sentence in "prompt" (e.g., "Corrigez l\'erreur : « Je connais parler français. »"), put the exact fix in "correct", include both the corrected word/phrase and corrected full sentence in "acceptedAnswers" when helpful, and set "hint" to guide what to type (e.g., "Type the corrected word" or "Type the corrected sentence").'
          : mode === 'mcq'
            ? '- Output EVERY question with type: "mcq". Convert blanks or error-spotting sentences into crisp 4-option multiple-choice questions (either picking the incorrect word/sentence or choosing the correct fix), with plausible French distractors and "correct" matching ONE option verbatim.'
            : '- Match the original PDF format:\n  * Fill-in-the-blank / conjugation / word-completion questions → type: "fill" (options: [], exact "___" marker in "prompt", concise missing word/phrase in "correct", plus "hint" and "acceptedAnswers" when helpful).\n  * Questions that list choices (including "pick the incorrect sentence/word" MCQs) → type: "mcq" with the exact choices from the PDF.\n  * Error-spotting / "find & fix the mistake" items without choices → type: "fill" (options: []), placing the instruction and faulty sentence clearly in "prompt" (e.g., "Corrigez l\'erreur : « ... »"), putting the exact correction from the answer key in "correct", adding alternate valid forms (e.g., just the fixed word vs. the full corrected sentence) in "acceptedAnswers", and setting "hint" to clarify whether to type the wrong word, fixed word, or full corrected sentence.';

      const promptParts = [
        'Extract all practice exercises and quiz questions from the attached French practice-set PDF.',
        lessonTitle ? `Lesson context: "${lessonTitle}".` : '',
        'Rules:',
        '- Read the ENTIRE PDF first — including any Answer Key / Corrigé / Réponses / Corrections section at the end or bottom — before generating questions.',
        '- Match every answer STRICTLY to its corresponding exercise/question using the PDF answer key.',
        '- NEVER turn the answer key lines into duplicate/extra questions, and NEVER leak the answer inside "prompt".',
        '- Preserve the exact French sentences, accents, blanks (marked "___"), and difficulty from the PDF.',
        modeInstructions,
        '- For "fill" blanks, keep "correct" concise (only the exact word or short phrase that fills the blank — do NOT repeat the whole sentence).',
        '- For error-spotting questions, use "focus" such as "Spot the Mistake" or the specific grammar error (e.g., "Erreur · Accord", "Erreur · Préposition"), and explain both what was wrong and why the fix is right in "explanation".',
        '- For "hint" on fill questions, include any verb infinitive/tense cue shown in the PDF (e.g., "aller · passé composé") or what to type for error corrections. Leave empty string if not applicable.',
        '- CRITICAL FOR TOPIC PARTS: Set "focus" to the BROAD Teaching Guide section / chapter heading under which the exercise appears in the PDF (e.g., "C\'est vs Il est", "Savoir vs Connaître", "Everyday Expressions"). Aim for 2 to 6 broad section names across the whole worksheet — NEVER assign a unique per-question micro-tag like "avoir" or "Question 3". Every question inside the same section MUST share the exact same "focus" string.',
        '- Provide natural English translations: "promptEn" (keeping "___" for blanks without leaking the answer!), "correctEn" (concise English meaning of the correct answer), and for MCQ questions "optionEn" (parallel array matching the exact order/length of "options" with concise English glosses; [] for fill questions).',
        '- Write a concise, helpful English "explanation" (1–2 sentences) explaining why the answer is correct.',
        `- CRITICAL FOR COMPLETENESS: Extract EVERY SINGLE practice question from the PDF — do NOT skip, sample, shorten, or stop early at 20 or 40. Include all exercises across every section/page in order (up to ${MAX_QUESTIONS} questions).`,
      ]
        .filter(Boolean)
        .join('\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'You are an expert French TCF Canada (CLB 7+) curriculum designer. Convert uploaded PDF practice worksheets accurately into structured interactive quiz JSON. Always inspect the full document including its answer key (Corrigé / Answer Key) so answers match verbatim without duplicating key lines. Faithfully support fill-in-the-blank drills, multiple-choice questions, and error-spotting ("pick the mistake in the sentence or word") exercises.',
        input: [
          {
            type: 'document',
            mime_type: 'application/pdf',
            data: cleanBase64,
          },
          {
            type: 'text',
            text: promptParts,
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              quizTitle: {
                type: 'string',
                description: 'Concise title for this practice quiz derived from the PDF or lesson.',
              },
              questions: {
                type: 'array',
                description: 'Ordered list of interactive quiz questions extracted from the PDF.',
                items: {
                  type: 'object',
                  properties: {
                    type: {
                      type: 'string',
                      enum: ['fill', 'mcq'],
                      description: '"fill" for fill-in-the-blank typing questions, "mcq" for multiple-choice.',
                    },
                    prompt: {
                      type: 'string',
                      description: 'The question text in French/English, using "___" for blanks.',
                    },
                    promptEn: {
                      type: 'string',
                      description: 'Natural English translation of the question prompt, keeping "___" as a blank without revealing the answer.',
                    },
                    options: {
                      type: 'array',
                      items: { type: 'string' },
                      description: '2 to 5 distinct answer choices for "mcq"; empty array [] for "fill".',
                    },
                    optionEn: {
                      type: 'array',
                      items: { type: 'string' },
                      description: 'Concise English meaning for each MCQ option in the exact same order; empty array [] for "fill".',
                    },
                    correct: {
                      type: 'string',
                      description: 'Exact word/phrase filling the blank (for fill) or exact matching option (for mcq).',
                    },
                    correctEn: {
                      type: 'string',
                      description: 'Concise English translation/meaning of the correct answer.',
                    },
                    acceptedAnswers: {
                      type: 'array',
                      items: { type: 'string' },
                      description: 'Optional alternate valid answers for "fill" questions (e.g., gender variants).',
                    },
                    hint: {
                      type: 'string',
                      description: 'Optional clue such as verb infinitive or tense for "fill" questions.',
                    },
                    focus: {
                      type: 'string',
                      description: 'Short grammar or vocabulary focus label.',
                    },
                    explanation: {
                      type: 'string',
                      description: 'Brief English explanation of why the answer is correct.',
                    },
                  },
                  required: ['type', 'prompt', 'promptEn', 'options', 'optionEn', 'correct', 'correctEn', 'acceptedAnswers', 'hint', 'focus', 'explanation'],
                },
              },
            },
            required: ['quizTitle', 'questions'],
          },
        },
      });

      const rawText = interaction.output_text?.trim() || '';
      if (!rawText) {
        res.status(502).json({
          error: 'Could not extract readable questions from this PDF. Please try a clearer PDF or add questions manually.',
        });
        return;
      }

      let parsed: { quizTitle?: unknown; questions?: unknown };
      try {
        parsed = JSON.parse(rawText) as { quizTitle?: unknown; questions?: unknown };
      } catch {
        res.status(502).json({
          error: 'Unexpected response format while reading the PDF. Please retry.',
        });
        return;
      }

      const questions = sanitizeQuestions(parsed.questions, mode);
      if (questions.length === 0) {
        res.status(422).json({
          error: 'No practice questions were found in this PDF. Make sure it contains exercises or questions.',
        });
        return;
      }

      const quizTitle =
        String(parsed.quizTitle ?? '').trim().slice(0, 160) ||
        (lessonTitle ? `${lessonTitle} — Practice` : 'Session Practice Quiz');

      res.json({
        quizTitle,
        questions,
        sourceFileName: fileName,
      });
    } catch (err) {
      const { status, message } = extractHttpError(err);
      res.status(status).json({ error: message });
    }
  });

  // Translate an existing lesson quiz into English (instructor-only)
  app.post('/api/translate-quiz', async (req: Request, res: Response) => {
    try {
      await verifyInstructorToken(req);

      const body = (req.body || {}) as { questions?: unknown };
      if (!Array.isArray(body.questions) || body.questions.length === 0) {
        res.status(400).json({ error: 'No quiz questions provided to translate.' });
        return;
      }

      const items = body.questions.slice(0, MAX_QUESTIONS).map((raw, idx) => {
        const q = (raw && typeof raw === 'object' ? raw : {}) as RawQuestion;
        const opts = Array.isArray(q.options)
          ? q.options.map((o) => String(o ?? '').trim().slice(0, 220)).filter(Boolean).slice(0, 5)
          : [];
        return {
          index: idx,
          type: q.type === 'fill' || opts.length < 2 ? 'fill' : 'mcq',
          prompt: String(q.prompt ?? '').trim().slice(0, 500),
          options: opts,
          correct: String(q.correct ?? '').trim().slice(0, 220),
        };
      });

      const ai = getGeminiClient();
      const merged: Array<{
        index: number;
        promptEn: string;
        correctEn: string;
        optionTranslations: Record<string, string>;
      }> = [];

      // Translate in batches of 30 so large quizzes never hit output limits
      for (let start = 0; start < items.length; start += TRANSLATE_BATCH_SIZE) {
        const batch = items.slice(start, start + TRANSLATE_BATCH_SIZE);
        const interaction = await ai.interactions.create({
          model: 'gemini-helium',
          store: false,
          system_instruction:
            'You are an expert French-to-English TCF Canada language tutor. Provide crisp, natural English translations for quiz prompts, answers, and multiple-choice options without ever leaking the answer inside a blanked prompt.',
          input: [
            {
              type: 'text',
              text: [
                'Translate each French quiz item below into clear, natural English.',
                'Rules:',
                '- Keep any "___" blank as "___" inside promptEn — NEVER fill in or reveal the answer inside promptEn.',
                '- For correctEn, give the concise English meaning of "correct" in context.',
                '- For MCQ items, return optionEn with the exact same length and order as "options", giving a concise English gloss for each choice. For fill items, return optionEn: [].',
                `Items JSON:\n${JSON.stringify(batch)}`,
              ].join('\n'),
            },
          ],
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                translations: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      index: { type: 'integer' },
                      promptEn: { type: 'string' },
                      correctEn: { type: 'string' },
                      optionEn: {
                        type: 'array',
                        items: { type: 'string' },
                      },
                    },
                    required: ['index', 'promptEn', 'correctEn', 'optionEn'],
                  },
                },
              },
              required: ['translations'],
            },
          },
        });

        const rawText = interaction.output_text?.trim() || '';
        if (!rawText) {
          res.status(502).json({ error: 'Could not generate English translations right now.' });
          return;
        }

        let parsed: { translations?: unknown };
        try {
          parsed = JSON.parse(rawText) as { translations?: unknown };
        } catch {
          res.status(502).json({ error: 'Unexpected translation response format. Please retry.' });
          return;
        }

        const list = Array.isArray(parsed.translations) ? parsed.translations : [];
        const byIndex = new Map<
          number,
          { promptEn: string; correctEn: string; optionEn: string[] }
        >();
        list.forEach((entry) => {
          if (!entry || typeof entry !== 'object') return;
          const rec = entry as {
            index?: unknown;
            promptEn?: unknown;
            correctEn?: unknown;
            optionEn?: unknown;
          };
          const idx = typeof rec.index === 'number' ? rec.index : -1;
          if (idx < 0 || idx >= items.length) return;
          byIndex.set(idx, {
            promptEn: String(rec.promptEn ?? '').trim().slice(0, 500),
            correctEn: String(rec.correctEn ?? '').trim().slice(0, 220),
            optionEn: Array.isArray(rec.optionEn)
              ? rec.optionEn.map((s) => String(s ?? '').trim().slice(0, 220))
              : [],
          });
        });

        batch.forEach((it) => {
          const t = byIndex.get(it.index);
          const optionTranslations: Record<string, string> = {};
          if (it.type === 'mcq' && t) {
            it.options.forEach((opt, optIdx) => {
              const gloss = t.optionEn[optIdx];
              if (gloss) optionTranslations[opt] = gloss;
            });
          }
          merged.push({
            index: it.index,
            promptEn: t?.promptEn || '',
            correctEn: t?.correctEn || '',
            optionTranslations,
          });
        });
      }

      res.json({ translations: merged });
    } catch (err) {
      const { status, message } = extractHttpError(err);
      res.status(status).json({ error: message });
    }
  });

  // Translate a single clicked French word in sentence context (open to students & guests)
  app.post('/api/translate-word', async (req: Request, res: Response) => {
    try {
      if (!checkLookupRateLimit(req)) {
        res.status(429).json({ error: 'Too many word lookups. Please pause for a moment.' });
        return;
      }

      const body = (req.body || {}) as { word?: unknown; context?: unknown };
      const word = String(body.word ?? '').trim().slice(0, 80);
      const context = String(body.context ?? '').trim().slice(0, 400);
      if (!word) {
        res.status(400).json({ error: 'Please provide a word to translate.' });
        return;
      }

      const cacheKey = `${word.toLowerCase()}|${context.toLowerCase().slice(0, 180)}`;
      const cached = wordCache.get(cacheKey);
      if (cached) {
        res.json(cached);
        return;
      }

      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        store: false,
        system_instruction:
          'French-English dictionary. Give the concise meaning in context. Never fill in any "___" blank.',
        input: [
          {
            type: 'text',
            text: context
              ? `Word: "${word}" | Sentence: "${context}"`
              : `Word: "${word}"`,
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              translation: { type: 'string' },
              partOfSpeech: { type: 'string' },
              note: { type: 'string' },
            },
            required: ['translation', 'partOfSpeech', 'note'],
          },
        },
      });

      const rawText = interaction.output_text?.trim() || '';
      if (!rawText) {
        res.status(502).json({ error: 'Could not translate that word right now.' });
        return;
      }
      const parsed = JSON.parse(rawText) as {
        translation?: unknown;
        partOfSpeech?: unknown;
        note?: unknown;
      };
      const result: WordTranslationEntry = {
        word,
        translation: String(parsed.translation ?? '').trim().slice(0, 120) || '—',
        partOfSpeech: String(parsed.partOfSpeech ?? '').trim().slice(0, 40),
        note: String(parsed.note ?? '').trim().slice(0, 140),
      };
      setBoundedCache(wordCache, cacheKey, result);
      res.json(result);
    } catch (err) {
      const { status, message } = extractHttpError(err);
      res.status(status).json({ error: message });
    }
  });

  // Translate the right answer (+ full completed sentence) when checking a question
  app.post('/api/translate-answer', async (req: Request, res: Response) => {
    try {
      if (!checkLookupRateLimit(req)) {
        res.status(429).json({ error: 'Too many translation requests. Please pause briefly.' });
        return;
      }

      const body = (req.body || {}) as { prompt?: unknown; correct?: unknown };
      const prompt = String(body.prompt ?? '').trim().slice(0, 500);
      const correct = String(body.correct ?? '').trim().slice(0, 220);
      if (!correct) {
        res.status(400).json({ error: 'Missing answer text to translate.' });
        return;
      }

      const cacheKey = `${correct.toLowerCase()}|${prompt.toLowerCase().slice(0, 220)}`;
      const cached = answerCache.get(cacheKey);
      if (cached) {
        res.json(cached);
        return;
      }

      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        store: false,
        system_instruction:
          'French-English tutor. Translate the correct answer (correctEn) and the completed sentence (fullSentenceEn).',
        input: [
          {
            type: 'text',
            text: prompt
              ? `Sentence: "${prompt}" | Correct answer: "${correct}"`
              : `Correct answer: "${correct}"`,
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              correctEn: { type: 'string' },
              fullSentenceEn: { type: 'string' },
            },
            required: ['correctEn', 'fullSentenceEn'],
          },
        },
      });

      const rawText = interaction.output_text?.trim() || '';
      if (!rawText) {
        res.status(502).json({ error: 'Could not translate this answer right now.' });
        return;
      }
      const parsed = JSON.parse(rawText) as {
        correctEn?: unknown;
        fullSentenceEn?: unknown;
      };
      const result: AnswerTranslationEntry = {
        correctEn: String(parsed.correctEn ?? '').trim().slice(0, 220),
        fullSentenceEn: String(parsed.fullSentenceEn ?? '').trim().slice(0, 400),
      };
      setBoundedCache(answerCache, cacheKey, result);
      res.json(result);
    } catch (err) {
      const { status, message } = extractHttpError(err);
      res.status(status).json({ error: message });
    }
  });

  // Generate 10 structured questions per Teaching Guide topic without requiring a PDF (instructor-only)
  app.post('/api/generate-topic-quiz', async (req: Request, res: Response) => {
    try {
      await verifyInstructorToken(req);

      const body = (req.body || {}) as {
        topics?: unknown;
        lessonTitle?: unknown;
        mode?: unknown;
        questionsPerTopic?: unknown;
      };

      const rawTopics = Array.isArray(body.topics)
        ? body.topics
        : typeof body.topics === 'string'
          ? body.topics.split(/[\n,;]+/)
          : [];

      const topics = [
        ...new Set(
          rawTopics
            .map((t) => String(t ?? '').trim().slice(0, 80))
            .filter((t) => t.length >= 2)
        ),
      ].slice(0, 10);

      if (topics.length === 0) {
        res.status(400).json({ error: 'Please enter at least one Teaching Guide topic name.' });
        return;
      }

      const lessonTitle = String(body.lessonTitle ?? '').trim().slice(0, 160);
      const mode: QuizConvertMode =
        body.mode === 'fill' || body.mode === 'mcq' ? body.mode : 'mcq';
      const perTopic = Math.min(15, Math.max(1, Number(body.questionsPerTopic) || 10));

      const ai = getGeminiClient();
      const allQuestions: CleanQuestion[] = [];

      const formatRule =
        mode === 'fill'
          ? '- Every question must be type: "fill" with options: [], optionEn: [], and exact "___" for the blank in "prompt". Keep "correct" concise (only the word/phrase filling the blank).'
          : mode === 'auto'
            ? '- Mix 6 crisp 4-option "mcq" questions and 4 "fill" blank questions ("___" marker in prompt, concise answer in correct, helpful clue in hint).'
            : '- Every question must be type: "mcq" with 4 distinct plausible French options and "correct" matching ONE option verbatim. Use "___" for the blank inside "prompt".';

      for (const topic of topics) {
        const promptText = [
          `Create EXACTLY ${perTopic} high-quality French TCF Canada (A2–B2 / CLB 7+) practice questions strictly on this single Teaching Guide topic: "${topic}".`,
          lessonTitle ? `Lesson context: "${lessonTitle}".` : '',
          'Rules:',
          `- Return EXACTLY ${perTopic} distinct questions progressing from foundational to exam-level nuance.`,
          `- Set "focus" on EVERY question to EXACTLY "${topic}" so the quiz partitions cleanly into parts.`,
          formatRule,
          '- Provide natural English translations: "promptEn" (keeping "___" blank without leaking the answer!), "correctEn" (concise English meaning of the correct answer), and for MCQ questions "optionEn" (parallel array matching exact length/order of "options"; [] for fill questions).',
          '- Write a concise 1–2 sentence English "explanation" stating the exact grammar rule and common trap.',
        ]
          .filter(Boolean)
          .join('\n');

        const interaction = await ai.interactions.create({
          model: 'gemini-helium',
          store: false,
          system_instruction:
            'You are a senior French TCF Canada curriculum author. Generate crystal-clear, grammatically accurate, natural Canadian-French practice drills with exact English translations and zero duplicate questions.',
          input: [{ type: 'text', text: promptText }],
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                questions: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      type: { type: 'string', enum: ['fill', 'mcq'] },
                      prompt: { type: 'string' },
                      promptEn: { type: 'string' },
                      options: { type: 'array', items: { type: 'string' } },
                      optionEn: { type: 'array', items: { type: 'string' } },
                      correct: { type: 'string' },
                      correctEn: { type: 'string' },
                      acceptedAnswers: { type: 'array', items: { type: 'string' } },
                      hint: { type: 'string' },
                      focus: { type: 'string' },
                      explanation: { type: 'string' },
                    },
                    required: [
                      'type',
                      'prompt',
                      'promptEn',
                      'options',
                      'optionEn',
                      'correct',
                      'correctEn',
                      'acceptedAnswers',
                      'hint',
                      'focus',
                      'explanation',
                    ],
                  },
                },
              },
              required: ['questions'],
            },
          },
        });

        const rawText = interaction.output_text?.trim() || '';
        if (!rawText) continue;
        try {
          const parsed = JSON.parse(rawText) as { questions?: unknown };
          const cleaned = sanitizeQuestions(parsed.questions, mode)
            .slice(0, perTopic)
            .map((q) => ({ ...q, focus: topic }));
          allQuestions.push(...cleaned);
        } catch {
          // Skip malformed chunk while preserving other topics
        }
      }

      if (allQuestions.length === 0) {
        res.status(502).json({
          error: 'Could not generate topic questions right now. Please retry.',
        });
        return;
      }

      res.json({
        quizTitle: lessonTitle ? `${lessonTitle} — Topic Practice` : `${topics[0]} — Practice`,
        questions: allQuestions.slice(0, MAX_QUESTIONS),
        topicsGenerated: topics,
      });
    } catch (err) {
      const { status, message } = extractHttpError(err);
      res.status(status).json({ error: message });
    }
  });

  // Unknown API routes return JSON 404
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((req: Request, res: Response, next: NextFunction) => {
      if (req.method !== 'GET' || req.path.startsWith('/api')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Franco Flow server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start Franco Flow server:', err);
  process.exit(1);
});
