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
const MAX_QUESTIONS = 40;

type QuizQuestionType = 'mcq' | 'fill';
type QuizConvertMode = 'auto' | 'fill' | 'mcq';

interface RawQuestion {
  type?: unknown;
  prompt?: unknown;
  options?: unknown;
  correct?: unknown;
  acceptedAnswers?: unknown;
  hint?: unknown;
  focus?: unknown;
  explanation?: unknown;
}

interface CleanQuestion {
  type: QuizQuestionType;
  prompt: string;
  options: string[];
  correct: string;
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
    const seen = new Set<string>();
    const options: string[] = [];
    for (const opt of rawOpts) {
      const text = String(opt ?? '').trim().slice(0, 220);
      if (text && !seen.has(text)) {
        seen.add(text);
        options.push(text);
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

    const hint = String(raw.hint ?? '').trim().slice(0, 140);
    const focus = String(raw.focus ?? '').trim().slice(0, 80) || 'Practice';
    const explanation = String(raw.explanation ?? '').trim().slice(0, 600);

    cleaned.push({
      type,
      prompt,
      options: type === 'mcq' ? options : [],
      correct,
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
        '- Set "focus" to a concise 1–3 word grammar/verb/topic label (e.g., "Passé Composé", "Subjonctif", "Spot the Mistake").',
        '- Write a concise, helpful English "explanation" (1–2 sentences) explaining why the answer is correct.',
        `- Return up to ${MAX_QUESTIONS} questions in order from the worksheet.`,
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
                    options: {
                      type: 'array',
                      items: { type: 'string' },
                      description: '2 to 5 distinct answer choices for "mcq"; empty array [] for "fill".',
                    },
                    correct: {
                      type: 'string',
                      description: 'Exact word/phrase filling the blank (for fill) or exact matching option (for mcq).',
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
                  required: ['type', 'prompt', 'options', 'correct', 'acceptedAnswers', 'hint', 'focus', 'explanation'],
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
