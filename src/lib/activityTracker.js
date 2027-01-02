import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';

const VALID_EVENT_TYPES = new Set([
  'lesson_view',
  'pdf_view',
  'quiz_start',
  'quiz_complete',
  'verb_section',
]);

// Prevent duplicate writes when a student flips tabs or re-renders (10 min cooldown per item)
const COOLDOWN_MS = 10 * 60 * 1000;
const recentEvents = new Map();

export function logStudentActivity({
  user,
  profile,
  isAdmin = false,
  eventType,
  targetId,
  targetTitle,
  category = '',
  detail = '',
  skipCooldown = false,
}) {
  if (!user || !user.emailVerified || isAdmin) return;
  if (!VALID_EVENT_TYPES.has(eventType)) return;

  const cleanTargetId = String(targetId || '').trim().slice(0, 128);
  const cleanTargetTitle = String(targetTitle || '').trim().slice(0, 160);
  if (!cleanTargetId || !cleanTargetTitle) return;

  const dedupeKey = `${user.uid}|${eventType}|${cleanTargetId}`;
  const now = Date.now();
  if (!skipCooldown) {
    const lastTs = recentEvents.get(dedupeKey);
    if (lastTs && now - lastTs < COOLDOWN_MS) return;
  }
  recentEvents.set(dedupeKey, now);

  // Keep memory map bounded
  if (recentEvents.size > 200) {
    const oldestKey = recentEvents.keys().next().value;
    if (oldestKey) recentEvents.delete(oldestKey);
  }

  const studentName = String(
    profile?.displayName || user.displayName || user.email || 'Student'
  )
    .trim()
    .slice(0, 120);
  const studentEmail = String(user.email || profile?.email || 'unknown@local')
    .trim()
    .slice(0, 200);

  const payload = {
    userId: user.uid,
    studentName: studentName || 'Student',
    studentEmail: studentEmail.length >= 3 ? studentEmail : 'unknown@local',
    eventType,
    targetId: cleanTargetId,
    targetTitle: cleanTargetTitle,
    category: String(category || '').trim().slice(0, 60),
    detail: String(detail || '').trim().slice(0, 240),
    createdAt: serverTimestamp(),
  };

  // Fire-and-forget so tracking never blocks or disrupts learning UX
  addDoc(collection(db, 'studentActivity'), payload).catch(() => {
    // Allow retry later if transient error occurred
    recentEvents.delete(dedupeKey);
  });
}

export function buildQuizResponseRecord(question, studentAnswer, isCorrect) {
  const prompt = String(question?.prompt || '').trim().slice(0, 300);
  const correctAnswer = String(question?.correct || '').trim().slice(0, 220);
  const safeStudent = String(studentAnswer || '').trim().slice(0, 220);
  if (!prompt || !correctAnswer) return null;

  const entry = {
    prompt,
    studentAnswer: safeStudent,
    correctAnswer,
    isCorrect: Boolean(isCorrect),
  };
  const focus = String(question?.focus || '').trim().slice(0, 80);
  if (focus) entry.focus = focus;
  const promptEn = String(question?.promptEn || '').trim().slice(0, 300);
  if (promptEn) entry.promptEn = promptEn;
  const correctEn = String(question?.correctEn || '').trim().slice(0, 200);
  if (correctEn) entry.correctEn = correctEn;
  const explanation = String(question?.explanation || '').trim().slice(0, 400);
  if (explanation) entry.explanation = explanation;
  return entry;
}
