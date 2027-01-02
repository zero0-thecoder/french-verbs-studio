import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Edit3,
  Eye,
  ListOrdered,
  Lock,
  LogOut,
  Plus,
  Search,
  Star,
  Trash2,
  UserCheck,
  UserX,
  BookPlus,
  ShieldAlert,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType, sanitizeId } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { STARTER_LESSONS, STARTER_MODULES } from '../data/starterCurriculum';
import { RichNoteRenderer } from './RichNoteRenderer';
import { CrimsonWave } from './BrandMark';
import { LessonMediaEditor } from './LessonMediaEditor';
import { ModuleEditorCard } from './ModuleEditorCard';
import { InstructorQuizReview } from './InstructorQuizReview';
import { InstructorActivityTracker } from './InstructorActivityTracker';
import {
  deletePdfChunks,
  formatLessonPdfFileName,
  syncAssetAccess,
  uploadPdfChunks,
} from '../lib/pdfStorage';

const SKILL_OPTIONS = [
  'Grammar',
  'Vocabulary',
  'Listening',
  'Reading',
  'Writing',
  'Speaking',
  'Exam Strategy',
];

const EMPTY_MODULE = {
  id: null,
  weekNumber: 1,
  title: '',
  skillFocus: 'Grammar',
  description: '',
  targetLevel: '',
  estimatedHours: '',
  objectives: [],
  instructorTip: '',
  linkedVerbSectionId: '',
  isCurrentWeek: false,
  order: 1,
  isPublished: true,
};

const EMPTY_LESSON = {
  id: null,
  moduleId: '',
  title: '',
  category: 'Grammar',
  summary: '',
  accessTier: 'paid',
  estimatedMinutes: 15,
  order: 1,
  isPublished: true,
  keyRule: '',
  bodyMarkdown: '',
  exampleFr: '',
  exampleEn: '',
  mistakeWrong: '',
  mistakeRight: '',
  mistakeWhy: '',
};

function toMillis(ts) {
  if (!ts) return null;
  if (typeof ts.toMillis === 'function') return ts.toMillis();
  if (typeof ts.seconds === 'number') return ts.seconds * 1000;
  if (ts instanceof Date) return ts.getTime();
  const parsed = new Date(ts).getTime();
  return Number.isNaN(parsed) ? null : parsed;
}

function formatDate(ts) {
  const ms = toMillis(ts);
  if (ms === null) return '—';
  try {
    return new Date(ms).toLocaleDateString('en-CA', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '—';
  }
}

function toDateInputValue(ts) {
  const ms = toMillis(ts);
  if (ms === null) return '';
  const d = new Date(ms);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDaysToDateInput(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseEndOfDayTimestamp(dateStr) {
  if (!dateStr) return null;
  const parts = String(dateStr).split('-').map((n) => parseInt(n, 10));
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
  const [y, m, d] = parts;
  const dt = new Date(y, m - 1, d, 23, 59, 59, 999);
  if (Number.isNaN(dt.getTime())) return null;
  return Timestamp.fromDate(dt);
}

function isStudentExpired(student, nowMs = Date.now()) {
  if (!student || student.membershipStatus !== 'paid') return false;
  const ms = toMillis(student.accessExpiresAt);
  return ms !== null && ms <= nowMs;
}

function getDaysRemaining(student, nowMs = Date.now()) {
  const ms = toMillis(student?.accessExpiresAt);
  if (ms === null) return null;
  return Math.ceil((ms - nowMs) / 86_400_000);
}

export function InstructorView({ modules, lessons, onCatalogChanged }) {
  const { user, isAdmin } = useAuth();
  const [tab, setTab] = useState('students'); // 'students' | 'curriculum' | 'progress'
  const [banner, setBanner] = useState({ type: '', text: '' });

  // Students & requests state
  const [students, setStudents] = useState([]);
  const [requestsMap, setRequestsMap] = useState({});
  const [sessionsMap, setSessionsMap] = useState({});
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [studentSearch, setStudentSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [batchDrafts, setBatchDrafts] = useState({});
  const [expiryDrafts, setExpiryDrafts] = useState({});
  const [updatingUid, setUpdatingUid] = useState(null);

  // Progress state
  const [allAttempts, setAllAttempts] = useState([]);
  const [progressLoading, setProgressLoading] = useState(false);

  // Student activity tracking state
  const [activities, setActivities] = useState([]);
  const [activityLoading, setActivityLoading] = useState(false);
  const [activityLoaded, setActivityLoaded] = useState(false);

  // Curriculum editor state
  const [moduleForm, setModuleForm] = useState(EMPTY_MODULE);
  const [showModuleForm, setShowModuleForm] = useState(false);
  const [lessonForm, setLessonForm] = useState(EMPTY_LESSON);
  const [showLessonForm, setShowLessonForm] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [savingCurriculum, setSavingCurriculum] = useState(false);
  const [saveStatusText, setSaveStatusText] = useState('');
  const [seeding, setSeeding] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null); // { type: 'module'|'lesson', id, title }

  // Attached PDF & Live Quiz editor state
  const [existingPdfMeta, setExistingPdfMeta] = useState({
    hasNotePdf: false,
    notePdfName: '',
    notePdfSize: 0,
    notePdfChunks: 0,
    hasPracticePdf: false,
    practicePdfName: '',
    practicePdfSize: 0,
    practicePdfChunks: 0,
  });
  const [notePdfPending, setNotePdfPending] = useState(null);
  const [practicePdfPending, setPracticePdfPending] = useState(null);
  const [removeNotePdf, setRemoveNotePdf] = useState(false);
  const [removePracticePdf, setRemovePracticePdf] = useState(false);
  const [quizTitle, setQuizTitle] = useState('');
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [quizSourceFileName, setQuizSourceFileName] = useState('');
  const [hadExistingQuiz, setHadExistingQuiz] = useState(false);

  const resetMediaState = () => {
    setExistingPdfMeta({
      hasNotePdf: false,
      notePdfName: '',
      notePdfSize: 0,
      notePdfChunks: 0,
      hasPracticePdf: false,
      practicePdfName: '',
      practicePdfSize: 0,
      practicePdfChunks: 0,
    });
    setNotePdfPending(null);
    setPracticePdfPending(null);
    setRemoveNotePdf(false);
    setRemovePracticePdf(false);
    setQuizTitle('');
    setQuizQuestions([]);
    setQuizSourceFileName('');
    setHadExistingQuiz(false);
    setSaveStatusText('');
  };

  const showMessage = (type, text) => {
    setBanner({ type, text });
    window.setTimeout(() => {
      setBanner((prev) => (prev.text === text ? { type: '', text: '' } : prev));
    }, 4500);
  };

  const loadStudents = useCallback(async () => {
    if (!isAdmin) return;
    setStudentsLoading(true);
    try {
      const [usersSnap, reqSnap, sessSnap] = await Promise.all([
        getDocs(query(collection(db, 'users'), limit(150))),
        getDocs(query(collection(db, 'accessRequests'), limit(150))),
        getDocs(query(collection(db, 'userSessions'), limit(150))),
      ]);
      const usersList = usersSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      const nowMs = Date.now();
      usersList.sort((a, b) => {
        const rank = (u) => {
          if (u.membershipStatus === 'pending') return 0;
          if (isStudentExpired(u, nowMs)) return 1;
          if (u.membershipStatus === 'free') return 2;
          return 3;
        };
        return rank(a) - rank(b);
      });
      setStudents(usersList);

      const drafts = {};
      const expDrafts = {};
      usersList.forEach((u) => {
        drafts[u.uid] = u.batchName || '';
        expDrafts[u.uid] = toDateInputValue(u.accessExpiresAt);
      });
      setBatchDrafts(drafts);
      setExpiryDrafts(expDrafts);

      const map = {};
      reqSnap.docs.forEach((d) => {
        map[d.id] = d.data();
      });
      setRequestsMap(map);

      const sMap = {};
      sessSnap.docs.forEach((d) => {
        sMap[d.id] = d.data();
      });
      setSessionsMap(sMap);
    } catch (err) {
      showMessage('error', 'Could not load students list.');
      handleFirestoreError(err, OperationType.LIST, 'users');
    } finally {
      setStudentsLoading(false);
    }
  }, [isAdmin]);

  const loadProgress = useCallback(async () => {
    if (!isAdmin) return;
    setProgressLoading(true);
    try {
      const snap = await getDocs(
        query(collection(db, 'quizAttempts'), orderBy('createdAt', 'desc'), limit(150))
      );
      setAllAttempts(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch (err) {
      showMessage('error', 'Could not load student quiz attempts.');
      handleFirestoreError(err, OperationType.LIST, 'quizAttempts');
    } finally {
      setProgressLoading(false);
    }
  }, [isAdmin]);

  const loadActivity = useCallback(async () => {
    if (!isAdmin) return;
    setActivityLoading(true);
    try {
      const snap = await getDocs(
        query(collection(db, 'studentActivity'), orderBy('createdAt', 'desc'), limit(200))
      );
      setActivities(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setActivityLoaded(true);
    } catch (err) {
      showMessage('error', 'Could not load student activity feed.');
      handleFirestoreError(err, OperationType.LIST, 'studentActivity');
    } finally {
      setActivityLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!isAdmin) return;
    loadStudents().catch(() => {});
    loadProgress().catch(() => {});
  }, [isAdmin, loadStudents, loadProgress]);

  useEffect(() => {
    if (!isAdmin || tab !== 'activity' || activityLoaded) return;
    loadActivity().catch(() => {});
  }, [isAdmin, tab, activityLoaded, loadActivity]);

  const handleSetMembership = async (student, nextStatus) => {
    setUpdatingUid(student.uid);
    const batchName = String(batchDrafts[student.uid] ?? student.batchName ?? '').trim().slice(0, 80);
    const draftDateStr = String(expiryDrafts[student.uid] ?? '').trim();
    const nextExpiry = nextStatus === 'paid' ? parseEndOfDayTimestamp(draftDateStr) : null;
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', student.uid), {
        membershipStatus: nextStatus,
        batchName,
        accessExpiresAt: nextExpiry,
        updatedAt: serverTimestamp(),
      });
      if (requestsMap[student.uid]) {
        batch.update(doc(db, 'accessRequests', student.uid), {
          status: nextStatus === 'paid' ? 'approved' : nextStatus === 'free' ? 'declined' : 'pending',
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      showMessage(
        'success',
        nextStatus === 'paid'
          ? nextExpiry
            ? `Approved paid access for ${student.displayName} until ${formatDate(nextExpiry)}.`
            : `Approved paid access for ${student.displayName} (no expiry).`
          : `Updated access status for ${student.displayName} to ${nextStatus}.`
      );
      await loadStudents();
    } catch (err) {
      showMessage('error', 'Failed to update student membership.');
      handleFirestoreError(err, OperationType.UPDATE, `users/${student.uid}`);
    } finally {
      setUpdatingUid(null);
    }
  };

  const handleSaveBatch = async (student) => {
    setUpdatingUid(student.uid);
    const batchName = String(batchDrafts[student.uid] ?? '').trim().slice(0, 80);
    try {
      await updateDoc(doc(db, 'users', student.uid), {
        batchName,
        updatedAt: serverTimestamp(),
      });
      showMessage('success', `Saved batch label for ${student.displayName}.`);
      await loadStudents();
    } catch (err) {
      showMessage('error', 'Failed to save batch label.');
      handleFirestoreError(err, OperationType.UPDATE, `users/${student.uid}`);
    } finally {
      setUpdatingUid(null);
    }
  };

  const handleSaveExpiry = async (student) => {
    setUpdatingUid(student.uid);
    const draftDateStr = String(expiryDrafts[student.uid] ?? '').trim();
    const nextExpiry = parseEndOfDayTimestamp(draftDateStr);
    try {
      await updateDoc(doc(db, 'users', student.uid), {
        accessExpiresAt: nextExpiry,
        updatedAt: serverTimestamp(),
      });
      showMessage(
        'success',
        nextExpiry
          ? `Subscription end date set to ${formatDate(nextExpiry)} for ${student.displayName}.`
          : `Cleared subscription end date for ${student.displayName} (no expiry).`
      );
      await loadStudents();
    } catch (err) {
      showMessage('error', 'Failed to save subscription end date.');
      handleFirestoreError(err, OperationType.UPDATE, `users/${student.uid}`);
    } finally {
      setUpdatingUid(null);
    }
  };

  const handleQuickExpiry = (studentUid, days) => {
    setExpiryDrafts((prev) => ({
      ...prev,
      [studentUid]: days === null ? '' : addDaysToDateInput(days),
    }));
  };

  const handleResetSession = async (student) => {
    setUpdatingUid(student.uid);
    const prevSession = sessionsMap[student.uid];
    try {
      await setDoc(doc(db, 'userSessions', student.uid), {
        userId: student.uid,
        activeSessionId: 'revoked',
        deviceLabel: String(prevSession?.deviceLabel || '').slice(0, 120),
        revokedByAdmin: true,
        updatedAt: serverTimestamp(),
      });
      showMessage(
        'success',
        `Signed out all active devices for ${student.displayName}. They will need to sign in again.`
      );
      await loadStudents();
    } catch (err) {
      showMessage('error', 'Failed to reset student session.');
      handleFirestoreError(err, OperationType.WRITE, `userSessions/${student.uid}`);
    } finally {
      setUpdatingUid(null);
    }
  };

  // Seed starter curriculum (9 docs total, strictly explicit instructor click)
  const handleSeedStarter = async () => {
    setSeeding(true);
    try {
      const batch = writeBatch(db);
      STARTER_MODULES.forEach((m) => {
        batch.set(doc(db, 'modules', m.id), {
          weekNumber: m.weekNumber,
          title: m.title,
          skillFocus: m.skillFocus,
          description: m.description,
          order: m.order,
          isPublished: m.isPublished,
          createdBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      STARTER_LESSONS.forEach((l) => {
        batch.set(doc(db, 'lessons', l.id), {
          moduleId: l.moduleId,
          weekNumber: l.weekNumber,
          title: l.title,
          category: l.category,
          summary: l.summary,
          accessTier: l.accessTier,
          estimatedMinutes: l.estimatedMinutes,
          order: l.order,
          isPublished: l.isPublished,
          createdBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'lessonContents', l.id), {
          lessonId: l.id,
          accessTier: l.accessTier,
          isPublished: l.isPublished,
          bodyMarkdown: l.content.bodyMarkdown,
          keyRule: l.content.keyRule,
          exampleFr: l.content.exampleFr,
          exampleEn: l.content.exampleEn,
          mistakeWrong: l.content.mistakeWrong,
          mistakeRight: l.content.mistakeRight,
          mistakeWhy: l.content.mistakeWhy,
          updatedBy: user.uid,
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
      showMessage('success', 'Loaded 3 starter topics and example lessons.');
      if (onCatalogChanged) await onCatalogChanged();
    } catch (err) {
      showMessage('error', 'Could not load starter curriculum.');
      handleFirestoreError(err, OperationType.WRITE, 'modules');
    } finally {
      setSeeding(false);
    }
  };

  // Module CRUD + Custom Arrangement
  const handleSaveModule = async (e) => {
    e.preventDefault();
    const title = moduleForm.title.trim().slice(0, 140);
    if (title.length < 2) {
      showMessage('error', 'Module title must be at least 2 characters.');
      return;
    }
    setSavingCurriculum(true);
    const weekNumber = Math.min(52, Math.max(1, parseInt(moduleForm.weekNumber, 10) || 1));
    const order = Math.min(1000, Math.max(0, parseInt(moduleForm.order, 10) || 0));
    const modId = moduleForm.id || `week-${weekNumber}-${sanitizeId(title).slice(0, 32) || Date.now().toString(36)}`;
    const objectives = (Array.isArray(moduleForm.objectives) ? moduleForm.objectives : [])
      .map((item) => String(item || '').trim().slice(0, 180))
      .filter(Boolean)
      .slice(0, 8);

    const payload = {
      weekNumber,
      title,
      skillFocus: moduleForm.skillFocus,
      description: String(moduleForm.description || '').trim().slice(0, 500),
      targetLevel: String(moduleForm.targetLevel || '').trim().slice(0, 40),
      estimatedHours: String(moduleForm.estimatedHours || '').trim().slice(0, 40),
      objectives,
      instructorTip: String(moduleForm.instructorTip || '').trim().slice(0, 400),
      linkedVerbSectionId: String(moduleForm.linkedVerbSectionId || '').trim().slice(0, 80),
      isCurrentWeek: Boolean(moduleForm.isCurrentWeek),
      order,
      isPublished: Boolean(moduleForm.isPublished),
    };

    try {
      const batch = writeBatch(db);
      if (payload.isCurrentWeek) {
        modules.forEach((m) => {
          if (m.id !== modId && m.isCurrentWeek) {
            batch.update(doc(db, 'modules', m.id), {
              isCurrentWeek: false,
              updatedAt: serverTimestamp(),
            });
          }
        });
      }

      if (moduleForm.id) {
        batch.update(doc(db, 'modules', modId), {
          ...payload,
          updatedAt: serverTimestamp(),
        });
        // Keep child lessons synced if the instructor changed the week number
        lessons.forEach((lesson) => {
          if (lesson.moduleId === modId && lesson.weekNumber !== weekNumber) {
            batch.update(doc(db, 'lessons', lesson.id), {
              weekNumber,
              updatedAt: serverTimestamp(),
            });
          }
        });
      } else {
        batch.set(doc(db, 'modules', modId), {
          ...payload,
          createdBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      showMessage(
        'success',
        moduleForm.id ? `Updated topic: ${title}.` : `Created topic: ${title}.`
      );
      setShowModuleForm(false);
      setModuleForm(EMPTY_MODULE);
      if (onCatalogChanged) await onCatalogChanged();
    } catch (err) {
      showMessage('error', 'Failed to save topic.');
      handleFirestoreError(err, OperationType.WRITE, `modules/${modId}`);
    } finally {
      setSavingCurriculum(false);
    }
  };

  const handleMoveModule = async (idx, direction) => {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= modules.length) return;
    setSavingCurriculum(true);
    try {
      const reordered = [...modules];
      const temp = reordered[idx];
      reordered[idx] = reordered[targetIdx];
      reordered[targetIdx] = temp;

      const batch = writeBatch(db);
      reordered.forEach((m, position) => {
        const nextOrder = position + 1;
        if ((m.order ?? -1) !== nextOrder) {
          batch.update(doc(db, 'modules', m.id), {
            order: nextOrder,
            updatedAt: serverTimestamp(),
          });
        }
      });
      await batch.commit();
      if (onCatalogChanged) await onCatalogChanged();
    } catch (err) {
      showMessage('error', 'Could not reorder modules.');
      handleFirestoreError(err, OperationType.UPDATE, 'modules');
    } finally {
      setSavingCurriculum(false);
    }
  };

  const handleRenumberWeeks = async () => {
    if (modules.length === 0) return;
    setSavingCurriculum(true);
    try {
      const batch = writeBatch(db);
      modules.forEach((m, idx) => {
        const nextWeek = idx + 1;
        const nextOrder = idx + 1;
        if (m.weekNumber !== nextWeek || m.order !== nextOrder) {
          batch.update(doc(db, 'modules', m.id), {
            weekNumber: nextWeek,
            order: nextOrder,
            updatedAt: serverTimestamp(),
          });
        }
        lessons.forEach((lesson) => {
          if (lesson.moduleId === m.id && lesson.weekNumber !== nextWeek) {
            batch.update(doc(db, 'lessons', lesson.id), {
              weekNumber: nextWeek,
              updatedAt: serverTimestamp(),
            });
          }
        });
      });
      await batch.commit();
      showMessage('success', `Renumbered all ${modules.length} topics cleanly from 1 to ${modules.length}.`);
      if (onCatalogChanged) await onCatalogChanged();
    } catch (err) {
      showMessage('error', 'Could not renumber topics.');
      handleFirestoreError(err, OperationType.UPDATE, 'modules');
    } finally {
      setSavingCurriculum(false);
    }
  };

  const handleToggleCurrentWeek = async (targetMod) => {
    setSavingCurriculum(true);
    const nextVal = !targetMod.isCurrentWeek;
    try {
      const batch = writeBatch(db);
      if (nextVal) {
        modules.forEach((m) => {
          if (m.id !== targetMod.id && m.isCurrentWeek) {
            batch.update(doc(db, 'modules', m.id), {
              isCurrentWeek: false,
              updatedAt: serverTimestamp(),
            });
          }
        });
      }
      batch.update(doc(db, 'modules', targetMod.id), {
        isCurrentWeek: nextVal,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      showMessage(
        'success',
        nextVal
          ? `Pinned "${targetMod.title}" as the current focus topic.`
          : `Unpinned "${targetMod.title}" from focus.`
      );
      if (onCatalogChanged) await onCatalogChanged();
    } catch (err) {
      showMessage('error', 'Could not update focus topic.');
      handleFirestoreError(err, OperationType.UPDATE, `modules/${targetMod.id}`);
    } finally {
      setSavingCurriculum(false);
    }
  };

  const openAddSessionForModule = (mod) => {
    resetMediaState();
    const modCount = lessons.filter((l) => l.moduleId === mod.id).length;
    setLessonForm({
      ...EMPTY_LESSON,
      moduleId: mod.id,
      category: mod.skillFocus || 'Grammar',
      order: modCount + 1,
    });
    setPreviewMode(false);
    setShowLessonForm(true);
    setShowModuleForm(false);
  };

  // Lesson CRUD
  const openEditLesson = async (lesson) => {
    resetMediaState();
    setPreviewMode(false);
    setShowLessonForm(true);
    setExistingPdfMeta({
      hasNotePdf: Boolean(lesson.hasNotePdf),
      notePdfName: lesson.notePdfName || '',
      notePdfSize: Number(lesson.notePdfSize) || 0,
      notePdfChunks: Number(lesson.notePdfChunks) || 0,
      hasPracticePdf: Boolean(lesson.hasPracticePdf),
      practicePdfName: lesson.practicePdfName || '',
      practicePdfSize: Number(lesson.practicePdfSize) || 0,
      practicePdfChunks: Number(lesson.practicePdfChunks) || 0,
    });
    setLessonForm({
      id: lesson.id,
      moduleId: lesson.moduleId,
      title: lesson.title,
      category: lesson.category,
      summary: lesson.summary || '',
      accessTier: lesson.accessTier || 'paid',
      estimatedMinutes: lesson.estimatedMinutes || 15,
      order: lesson.order ?? 1,
      isPublished: Boolean(lesson.isPublished),
      keyRule: '',
      bodyMarkdown: '',
      exampleFr: '',
      exampleEn: '',
      mistakeWrong: '',
      mistakeRight: '',
      mistakeWhy: '',
    });

    try {
      const [bodySnap, quizSnap] = await Promise.all([
        getDoc(doc(db, 'lessonContents', lesson.id)),
        lesson.hasLiveQuiz
          ? getDoc(doc(db, 'lessonQuizzes', lesson.id))
          : Promise.resolve(null),
      ]);
      if (bodySnap.exists()) {
        const c = bodySnap.data();
        setLessonForm((prev) => ({
          ...prev,
          keyRule: c.keyRule || '',
          bodyMarkdown: c.bodyMarkdown || '',
          exampleFr: c.exampleFr || '',
          exampleEn: c.exampleEn || '',
          mistakeWrong: c.mistakeWrong || '',
          mistakeRight: c.mistakeRight || '',
          mistakeWhy: c.mistakeWhy || '',
        }));
      }
      if (quizSnap && quizSnap.exists()) {
        const q = quizSnap.data();
        setQuizTitle(q.title || '');
        setQuizQuestions(Array.isArray(q.questions) ? q.questions : []);
        setQuizSourceFileName(q.sourceFileName || '');
        setHadExistingQuiz(true);
      }
    } catch (err) {
      showMessage('error', 'Could not load lesson details for editing.');
      handleFirestoreError(err, OperationType.GET, `lessonContents/${lesson.id}`);
    }
  };

  const handleSaveLesson = async (e) => {
    e.preventDefault();
    const title = lessonForm.title.trim().slice(0, 160);
    if (title.length < 2) {
      showMessage('error', 'Note title must be at least 2 characters.');
      return;
    }
    let targetMod = modules.find((m) => m.id === lessonForm.moduleId) || modules[0] || null;
    const autoCreateGeneralMod = !targetMod;
    if (autoCreateGeneralMod) {
      targetMod = {
        id: 'general-lessons',
        weekNumber: 1,
        title: 'General Lessons',
        skillFocus: lessonForm.category || 'Grammar',
        description: 'Standalone lessons and PDF practice sets you can study in any order.',
        order: 1,
        isPublished: true,
      };
    }

    // Validate live quiz questions (supports both fill-in-the-blank and multiple-choice)
    const sanitizedQuizQuestions = [];
    if (quizQuestions.length > 0) {
      for (let i = 0; i < quizQuestions.length; i += 1) {
        const raw = quizQuestions[i];
        const qType =
          raw.type === 'fill'
            ? 'fill'
            : raw.type === 'mcq'
              ? 'mcq'
              : Array.isArray(raw.options) && raw.options.length >= 2
                ? 'mcq'
                : 'fill';
        const prompt = String(raw.prompt || '').trim().slice(0, 500);
        const correct = String(raw.correct || '').trim().slice(0, 220);

        if (!prompt) {
          showMessage('error', `Quiz question #${i + 1} is missing a question prompt.`);
          return;
        }

        if (qType === 'fill') {
          if (!correct) {
            showMessage('error', `Quiz question #${i + 1} is missing the correct answer.`);
            return;
          }
          const acceptedAnswers = [
            ...new Set(
              (Array.isArray(raw.acceptedAnswers) ? raw.acceptedAnswers : [])
                .map((a) => String(a || '').trim().slice(0, 220))
                .filter((a) => a && a.toLowerCase() !== correct.toLowerCase())
            ),
          ].slice(0, 5);

          const promptEn = String(raw.promptEn || '').trim().slice(0, 500);
          const correctEn = String(raw.correctEn || '').trim().slice(0, 220);

          sanitizedQuizQuestions.push({
            type: 'fill',
            prompt,
            promptEn,
            options: [],
            optionTranslations: {},
            correct,
            correctEn,
            acceptedAnswers,
            hint: String(raw.hint || '').trim().slice(0, 140),
            focus: String(raw.focus || 'Practice').trim().slice(0, 80) || 'Practice',
            explanation: String(raw.explanation || '').trim().slice(0, 600),
          });
        } else {
          const options = (Array.isArray(raw.options) ? raw.options : [])
            .map((o) => String(o || '').trim().slice(0, 220))
            .filter(Boolean);
          const uniqueOptions = [...new Set(options)].slice(0, 5);

          if (uniqueOptions.length < 2) {
            showMessage('error', `Quiz question #${i + 1} needs at least 2 distinct options.`);
            return;
          }
          if (!uniqueOptions.includes(correct)) {
            showMessage('error', `Select the correct answer radio button for quiz question #${i + 1}.`);
            return;
          }

          const rawOptMap =
            raw.optionTranslations && typeof raw.optionTranslations === 'object'
              ? raw.optionTranslations
              : {};
          const optionTranslations = {};
          uniqueOptions.forEach((opt) => {
            const gloss = String(rawOptMap[opt] || '').trim().slice(0, 220);
            if (gloss) optionTranslations[opt] = gloss;
          });
          const promptEn = String(raw.promptEn || '').trim().slice(0, 500);
          const correctEn = String(raw.correctEn || '').trim().slice(0, 220);

          sanitizedQuizQuestions.push({
            type: 'mcq',
            prompt,
            promptEn,
            options: uniqueOptions,
            optionTranslations,
            correct,
            correctEn,
            acceptedAnswers: [],
            hint: '',
            focus: String(raw.focus || 'Practice').trim().slice(0, 80) || 'Practice',
            explanation: String(raw.explanation || '').trim().slice(0, 600),
          });
        }
      }
    }

    setSavingCurriculum(true);
    setSaveStatusText('Saving note...');
    const lessonId =
      lessonForm.id ||
      `note-w${targetMod.weekNumber}-${sanitizeId(title).slice(0, 32)}-${Date.now().toString(36)}`;
    const estimatedMinutes = Math.min(180, Math.max(1, parseInt(lessonForm.estimatedMinutes, 10) || 12));
    const order = Math.min(1000, Math.max(0, parseInt(lessonForm.order, 10) || 1));

    const batch = writeBatch(db);
    if (autoCreateGeneralMod) {
      batch.set(doc(db, 'modules', targetMod.id), {
        weekNumber: 1,
        title: targetMod.title,
        skillFocus: targetMod.skillFocus,
        description: targetMod.description,
        targetLevel: '',
        estimatedHours: '',
        objectives: [],
        instructorTip: '',
        linkedVerbSectionId: '',
        isCurrentWeek: false,
        order: 1,
        isPublished: true,
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    const metaRef = doc(db, 'lessons', lessonId);
    const bodyRef = doc(db, 'lessonContents', lessonId);

    const commonAccess = lessonForm.accessTier === 'free' ? 'free' : 'paid';
    const commonPublished = Boolean(lessonForm.isPublished);

    if (lessonForm.id) {
      batch.update(metaRef, {
        moduleId: targetMod.id,
        weekNumber: targetMod.weekNumber,
        title,
        category: lessonForm.category,
        summary: lessonForm.summary.trim().slice(0, 400),
        accessTier: commonAccess,
        estimatedMinutes,
        order,
        isPublished: commonPublished,
        updatedAt: serverTimestamp(),
      });
      batch.update(bodyRef, {
        accessTier: commonAccess,
        isPublished: commonPublished,
        bodyMarkdown: lessonForm.bodyMarkdown.slice(0, 25000),
        keyRule: lessonForm.keyRule.trim().slice(0, 1000),
        exampleFr: lessonForm.exampleFr.trim().slice(0, 500),
        exampleEn: lessonForm.exampleEn.trim().slice(0, 500),
        mistakeWrong: lessonForm.mistakeWrong.trim().slice(0, 400),
        mistakeRight: lessonForm.mistakeRight.trim().slice(0, 400),
        mistakeWhy: lessonForm.mistakeWhy.trim().slice(0, 800),
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(metaRef, {
        moduleId: targetMod.id,
        weekNumber: targetMod.weekNumber,
        title,
        category: lessonForm.category,
        summary: lessonForm.summary.trim().slice(0, 400),
        accessTier: commonAccess,
        estimatedMinutes,
        order,
        isPublished: commonPublished,
        hasNotePdf: false,
        notePdfName: '',
        notePdfSize: 0,
        notePdfChunks: 0,
        hasPracticePdf: false,
        practicePdfName: '',
        practicePdfSize: 0,
        practicePdfChunks: 0,
        hasLiveQuiz: false,
        liveQuizCount: 0,
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(bodyRef, {
        lessonId,
        accessTier: commonAccess,
        isPublished: commonPublished,
        bodyMarkdown: lessonForm.bodyMarkdown.slice(0, 25000),
        keyRule: lessonForm.keyRule.trim().slice(0, 1000),
        exampleFr: lessonForm.exampleFr.trim().slice(0, 500),
        exampleEn: lessonForm.exampleEn.trim().slice(0, 500),
        mistakeWrong: lessonForm.mistakeWrong.trim().slice(0, 400),
        mistakeRight: lessonForm.mistakeRight.trim().slice(0, 400),
        mistakeWhy: lessonForm.mistakeWhy.trim().slice(0, 800),
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      });
    }

    try {
      await batch.commit();

      // Upload / delete PDF chunks & sync access tier
      const mediaMetaPatch = {};
      let touchedMediaMeta = false;

      if (notePdfPending) {
        setSaveStatusText('Uploading Teaching Guide PDF...');
        const chunkCount = await uploadPdfChunks({
          lessonId,
          kind: 'note',
          base64: notePdfPending.base64,
          accessTier: commonAccess,
          isPublished: commonPublished,
          userId: user.uid,
        });
        mediaMetaPatch.hasNotePdf = true;
        mediaMetaPatch.notePdfName = formatLessonPdfFileName({ sessionNumber: order, kind: 'note' });
        mediaMetaPatch.notePdfSize = notePdfPending.size;
        mediaMetaPatch.notePdfChunks = chunkCount;
        touchedMediaMeta = true;
      } else if (removeNotePdf && existingPdfMeta.hasNotePdf) {
        setSaveStatusText('Removing old Teaching Guide PDF...');
        await deletePdfChunks(lessonId, 'note');
        mediaMetaPatch.hasNotePdf = false;
        mediaMetaPatch.notePdfName = '';
        mediaMetaPatch.notePdfSize = 0;
        mediaMetaPatch.notePdfChunks = 0;
        touchedMediaMeta = true;
      } else if (existingPdfMeta.hasNotePdf) {
        const expectedNoteName = formatLessonPdfFileName({ sessionNumber: order, kind: 'note' });
        if (existingPdfMeta.notePdfName !== expectedNoteName) {
          mediaMetaPatch.notePdfName = expectedNoteName;
          touchedMediaMeta = true;
        }
      }

      if (practicePdfPending) {
        setSaveStatusText('Uploading Practice Workbook PDF...');
        const chunkCount = await uploadPdfChunks({
          lessonId,
          kind: 'practice',
          base64: practicePdfPending.base64,
          accessTier: commonAccess,
          isPublished: commonPublished,
          userId: user.uid,
        });
        mediaMetaPatch.hasPracticePdf = true;
        mediaMetaPatch.practicePdfName = formatLessonPdfFileName({ sessionNumber: order, kind: 'practice' });
        mediaMetaPatch.practicePdfSize = practicePdfPending.size;
        mediaMetaPatch.practicePdfChunks = chunkCount;
        touchedMediaMeta = true;
      } else if (removePracticePdf && existingPdfMeta.hasPracticePdf) {
        setSaveStatusText('Removing old Practice Workbook PDF...');
        await deletePdfChunks(lessonId, 'practice');
        mediaMetaPatch.hasPracticePdf = false;
        mediaMetaPatch.practicePdfName = '';
        mediaMetaPatch.practicePdfSize = 0;
        mediaMetaPatch.practicePdfChunks = 0;
        touchedMediaMeta = true;
      } else if (existingPdfMeta.hasPracticePdf) {
        const expectedPracticeName = formatLessonPdfFileName({ sessionNumber: order, kind: 'practice' });
        if (existingPdfMeta.practicePdfName !== expectedPracticeName) {
          mediaMetaPatch.practicePdfName = expectedPracticeName;
          touchedMediaMeta = true;
        }
      }

      // Sync accessTier / isPublished on any unchanged existing PDF chunks
      if (lessonForm.id && !notePdfPending && !practicePdfPending) {
        await syncAssetAccess({
          lessonId,
          accessTier: commonAccess,
          isPublished: commonPublished,
          userId: user.uid,
        });
      }

      // Save or delete live quiz linked to this lesson
      if (sanitizedQuizQuestions.length > 0) {
        setSaveStatusText('Saving live practice quiz...');
        const finalQuizTitle =
          quizTitle.trim().slice(0, 160) || `${title} — Practice`.slice(0, 160);
        await setDoc(doc(db, 'lessonQuizzes', lessonId), {
          lessonId,
          title: finalQuizTitle,
          accessTier: commonAccess,
          isPublished: commonPublished,
          sourceFileName: (quizSourceFileName || '').slice(0, 200),
          questions: sanitizedQuizQuestions,
          updatedBy: user.uid,
          updatedAt: serverTimestamp(),
        });
        mediaMetaPatch.hasLiveQuiz = true;
        mediaMetaPatch.liveQuizCount = sanitizedQuizQuestions.length;
        touchedMediaMeta = true;
      } else if (hadExistingQuiz) {
        await deleteDoc(doc(db, 'lessonQuizzes', lessonId));
        mediaMetaPatch.hasLiveQuiz = false;
        mediaMetaPatch.liveQuizCount = 0;
        touchedMediaMeta = true;
      }

      if (touchedMediaMeta) {
        await updateDoc(metaRef, {
          ...mediaMetaPatch,
          updatedAt: serverTimestamp(),
        });
      }

      showMessage('success', lessonForm.id ? `Updated "${title}".` : `Published note "${title}".`);
      setShowLessonForm(false);
      setLessonForm(EMPTY_LESSON);
      resetMediaState();
      if (onCatalogChanged) await onCatalogChanged();
    } catch (err) {
      showMessage('error', 'Could not save this note and its attachments.');
      handleFirestoreError(err, OperationType.WRITE, `lessons/${lessonId}`);
    } finally {
      setSavingCurriculum(false);
      setSaveStatusText('');
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    const { type, id, title } = confirmDelete;
    setConfirmDelete(null);
    try {
      if (type === 'lesson') {
        await deletePdfChunks(id);
        const batch = writeBatch(db);
        batch.delete(doc(db, 'lessons', id));
        batch.delete(doc(db, 'lessonContents', id));
        batch.delete(doc(db, 'lessonQuizzes', id));
        await batch.commit();
      } else {
        const modLessons = lessons.filter((l) => l.moduleId === id);
        for (const l of modLessons) {
          await deletePdfChunks(l.id);
        }
        const batch = writeBatch(db);
        modLessons.forEach((l) => {
          batch.delete(doc(db, 'lessons', l.id));
          batch.delete(doc(db, 'lessonContents', l.id));
          batch.delete(doc(db, 'lessonQuizzes', l.id));
        });
        batch.delete(doc(db, 'modules', id));
        await batch.commit();
      }
      showMessage('success', `Deleted "${title}".`);
      if (onCatalogChanged) await onCatalogChanged();
    } catch (err) {
      showMessage('error', `Could not delete "${title}".`);
      handleFirestoreError(err, OperationType.DELETE, `${type}s/${id}`);
    }
  };

  const appendMarkdown = (snippet) => {
    setLessonForm((prev) => ({
      ...prev,
      bodyMarkdown: prev.bodyMarkdown
        ? `${prev.bodyMarkdown}\n${snippet}`
        : snippet,
    }));
  };

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    const nowMs = Date.now();
    return students.filter((s) => {
      const expired = isStudentExpired(s, nowMs);
      if (statusFilter === 'expired' && !expired) return false;
      if (statusFilter === 'paid' && !(s.membershipStatus === 'paid' && !expired)) return false;
      if ((statusFilter === 'pending' || statusFilter === 'free') && s.membershipStatus !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        (s.displayName || '').toLowerCase().includes(q) ||
        (s.email || '').toLowerCase().includes(q) ||
        (s.batchName || '').toLowerCase().includes(q)
      );
    });
  }, [students, studentSearch, statusFilter]);

  const studentCounts = useMemo(() => {
    const nowMs = Date.now();
    return {
      all: students.length,
      pending: students.filter((s) => s.membershipStatus === 'pending').length,
      paid: students.filter((s) => s.membershipStatus === 'paid' && !isStudentExpired(s, nowMs)).length,
      expired: students.filter((s) => isStudentExpired(s, nowMs)).length,
      free: students.filter((s) => s.membershipStatus === 'free').length,
    };
  }, [students]);

  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <ShieldAlert className="w-10 h-10 text-crimson mx-auto" />
        <h1 className="font-display text-3xl font-semibold text-royal">
          Instructor access required
        </h1>
        <p className="text-sm text-ink-muted">
          Only verified Franco Flow instructors can manage student approvals and publish study
          materials.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8 ff-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-sand pb-6">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
            Institute Administration · {user?.email}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-royal">
            Instructor Panel
          </h1>
          <CrimsonWave className="w-20 h-2.5" />
        </div>

        {/* Section Tabs */}
        <div className="inline-flex bg-cream-soft border border-sand p-1 rounded-lg self-start md:self-auto overflow-x-auto max-w-full">
          {[
            { id: 'students', label: `Students (${studentCounts.pending} pending)` },
            { id: 'curriculum', label: `Lessons & Topics (${lessons.length})` },
            { id: 'progress', label: 'Quiz Review' },
            { id: 'activity', label: 'Activity' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-1.5 rounded-md text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                tab === t.id
                  ? 'bg-white text-royal border border-sand'
                  : 'text-ink-muted hover:text-royal'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Inline Status Banner */}
      {banner.text && (
        <div
          className={`px-4 py-3 rounded-lg border text-sm font-medium ff-fade-in ${
            banner.type === 'error'
              ? 'bg-crimson-soft border-crimson/30 text-crimson-dark'
              : 'bg-pine-soft border-pine/30 text-pine'
          }`}
        >
          {banner.text}
        </div>
      )}

      {/* TAB 1: STUDENTS & MANUAL APPROVAL */}
      {tab === 'students' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="relative max-w-md w-full">
              <Search className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder="Search students by name, email, or batch..."
                className="w-full pl-10 pr-4 py-2 rounded-lg border border-sand bg-white text-sm text-ink focus:border-royal transition-colors"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                { id: 'all', label: `All (${studentCounts.all})` },
                { id: 'pending', label: `Pending (${studentCounts.pending})` },
                { id: 'paid', label: `Paid Active (${studentCounts.paid})` },
                { id: 'expired', label: `Expired (${studentCounts.expired})` },
                { id: 'free', label: `Free (${studentCounts.free})` },
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => setStatusFilter(f.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap shrink-0 transition-colors ${
                    statusFilter === f.id
                      ? 'bg-royal text-white border-royal'
                      : 'bg-white text-ink-muted border-sand hover:border-royal'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {studentsLoading ? (
            <div className="h-48 bg-white border border-sand rounded-xl animate-pulse" />
          ) : filteredStudents.length === 0 ? (
            <div className="bg-white border border-sand rounded-xl p-10 text-center space-y-2">
              <p className="font-display text-xl text-royal">No students found</p>
              <p className="text-sm text-ink-muted">
                Students appear here automatically once they verify their account and sign in.
              </p>
            </div>
          ) : (
            <div className="bg-white border border-sand rounded-xl overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-cream-soft/70 border-b border-sand text-xs font-semibold text-ink-muted">
                  <tr>
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Access Ends (Auto)</th>
                    <th className="px-4 py-3">Batch Label</th>
                    <th className="px-4 py-3">Request Note</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand">
                  {filteredStudents.map((s) => {
                    const req = requestsMap[s.uid];
                    const sess = sessionsMap[s.uid];
                    const hasActiveSession =
                      Boolean(sess) &&
                      !sess.revokedByAdmin &&
                      sess.activeSessionId &&
                      sess.activeSessionId !== 'revoked';
                    const isSelf = s.uid === user?.uid;
                    const busy = updatingUid === s.uid;
                    const expired = isStudentExpired(s);
                    const daysLeft = getDaysRemaining(s);
                    const savedExpiryStr = toDateInputValue(s.accessExpiresAt);
                    const draftExpiryStr = expiryDrafts[s.uid] ?? '';
                    const expiryDirty = draftExpiryStr !== savedExpiryStr;
                    return (
                      <tr key={s.uid} className="hover:bg-cream-soft/25 align-top">
                        <td className="px-4 py-4">
                          <p className="font-semibold text-ink">{s.displayName}</p>
                          <p className="text-xs text-ink-muted">{s.email}</p>
                          {!isSelf && sess && (
                            <p
                              className={`text-[11px] mt-1 font-mono tabular-nums ${
                                hasActiveSession ? 'text-ink-subtle' : 'text-crimson'
                              }`}
                            >
                              {hasActiveSession
                                ? `Device: ${sess.deviceLabel || 'Web Browser'} · ${formatDate(sess.updatedAt)}`
                                : `Session reset · ${formatDate(sess.updatedAt)}`}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap">
                          <div className="space-y-0.5">
                            <span
                              className={`text-xs font-semibold ${
                                expired
                                  ? 'text-crimson'
                                  : s.membershipStatus === 'paid'
                                    ? 'text-pine'
                                    : s.membershipStatus === 'pending'
                                      ? 'text-crimson'
                                      : 'text-ink-muted'
                              }`}
                            >
                              {expired
                                ? 'Access Expired'
                                : s.membershipStatus === 'paid'
                                  ? 'Paid Active'
                                  : s.membershipStatus === 'pending'
                                    ? 'Pending Approval'
                                    : 'Free Account'}
                            </span>
                            {s.membershipStatus === 'paid' && (
                              <p className="text-[11px] font-mono tabular-nums text-ink-subtle">
                                {expired
                                  ? `Ended ${formatDate(s.accessExpiresAt)}`
                                  : daysLeft !== null
                                    ? daysLeft <= 0
                                      ? 'Ends today'
                                      : `${daysLeft}d left`
                                    : 'No expiry'}
                              </p>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-4 min-w-[230px]">
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-1.5">
                              <input
                                type="date"
                                value={draftExpiryStr}
                                onChange={(e) =>
                                  setExpiryDrafts((prev) => ({
                                    ...prev,
                                    [s.uid]: e.target.value,
                                  }))
                                }
                                aria-label={`Subscription end date for ${s.displayName}`}
                                className="px-2 py-1 rounded border border-sand bg-cream/40 text-xs text-ink font-mono tabular-nums focus:border-royal dark:[color-scheme:dark]"
                              />
                              {s.membershipStatus === 'paid' && (
                                <button
                                  type="button"
                                  onClick={() => handleSaveExpiry(s)}
                                  disabled={busy || !expiryDirty}
                                  className={`px-2 py-1 rounded text-xs font-semibold transition-colors ${
                                    expiryDirty
                                      ? 'bg-royal text-white hover:bg-royal-dark'
                                      : 'text-ink-subtle cursor-default'
                                  } disabled:opacity-50`}
                                >
                                  Save
                                </button>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px]">
                              {[30, 90, 180].map((d) => (
                                <button
                                  key={d}
                                  type="button"
                                  onClick={() => handleQuickExpiry(s.uid, d)}
                                  disabled={busy}
                                  className="text-royal hover:underline underline-offset-2 font-medium"
                                >
                                  +{d}d
                                </button>
                              ))}
                              {draftExpiryStr && (
                                <button
                                  type="button"
                                  onClick={() => handleQuickExpiry(s.uid, null)}
                                  disabled={busy}
                                  className="text-ink-subtle hover:text-crimson font-medium"
                                >
                                  No expiry
                                </button>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={batchDrafts[s.uid] ?? ''}
                              onChange={(e) =>
                                setBatchDrafts((prev) => ({ ...prev, [s.uid]: e.target.value }))
                              }
                              maxLength={80}
                              placeholder="e.g., Jan 2027"
                              className="w-28 px-2.5 py-1 rounded border border-sand bg-cream/40 text-xs text-ink focus:border-royal"
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveBatch(s)}
                              disabled={busy}
                              className="px-2 py-1 rounded text-xs font-medium text-royal hover:bg-royal-soft transition-colors"
                            >
                              Save
                            </button>
                          </div>
                        </td>
                        <td className="px-4 py-4 max-w-[200px]">
                          {req ? (
                            <div className="text-xs space-y-0.5">
                              {req.paymentReference && (
                                <p className="font-semibold text-ink">{req.paymentReference}</p>
                              )}
                              {req.message && <p className="text-ink-muted">{req.message}</p>}
                            </div>
                          ) : (
                            <span className="text-xs text-ink-subtle">—</span>
                          )}
                        </td>
                        <td className="px-4 py-4 text-right whitespace-nowrap">
                          <div className="inline-flex flex-col items-end gap-1.5">
                            {s.membershipStatus !== 'paid' ? (
                              <button
                                type="button"
                                onClick={() => handleSetMembership(s, 'paid')}
                                disabled={busy}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-pine text-white text-xs font-semibold hover:opacity-90 disabled:opacity-60 transition-opacity"
                              >
                                <UserCheck className="w-3.5 h-3.5" />
                                Approve Paid
                              </button>
                            ) : expired ? (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleSetMembership(s, 'paid')}
                                  disabled={busy}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-pine text-white text-xs font-semibold hover:opacity-90 disabled:opacity-60 transition-opacity"
                                >
                                  <UserCheck className="w-3.5 h-3.5" />
                                  Renew Paid
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSetMembership(s, 'free')}
                                  disabled={busy}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-sand text-xs font-semibold text-ink-muted hover:text-crimson hover:border-crimson disabled:opacity-60 transition-colors"
                                >
                                  <UserX className="w-3.5 h-3.5" />
                                  Revoke
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleSetMembership(s, 'free')}
                                disabled={busy}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-sand text-xs font-semibold text-ink-muted hover:text-crimson hover:border-crimson disabled:opacity-60 transition-colors"
                              >
                                <UserX className="w-3.5 h-3.5" />
                                Revoke
                              </button>
                            )}
                            {!isSelf && hasActiveSession && (
                              <button
                                type="button"
                                onClick={() => handleResetSession(s)}
                                disabled={busy}
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-muted hover:text-crimson transition-colors disabled:opacity-50"
                                title="Sign out this student from all active devices"
                              >
                                <LogOut className="w-3 h-3" />
                                Reset Session
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: LESSONS & TOPICS MANAGER */}
      {tab === 'curriculum' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => {
                  resetMediaState();
                  setLessonForm({
                    ...EMPTY_LESSON,
                    moduleId: modules[0]?.id || '',
                    category: modules[0]?.skillFocus || 'Grammar',
                    order: lessons.length + 1,
                  });
                  setPreviewMode(false);
                  setShowLessonForm(true);
                  setShowModuleForm(false);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-royal text-white text-sm font-semibold hover:bg-royal-dark transition-colors"
              >
                <BookPlus className="w-4 h-4" />
                Add Lesson / PDF
              </button>
              <button
                onClick={() => {
                  setModuleForm({
                    ...EMPTY_MODULE,
                    weekNumber: modules.length + 1,
                    order: modules.length + 1,
                  });
                  setShowModuleForm(true);
                  setShowLessonForm(false);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-royal text-royal bg-white text-sm font-semibold hover:bg-royal-soft transition-colors"
              >
                <Plus className="w-4 h-4" />
                Create Topic / Unit
              </button>
              {modules.length > 1 && (
                <button
                  onClick={handleRenumberWeeks}
                  disabled={savingCurriculum}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-sand bg-white text-xs sm:text-sm font-medium text-ink-muted hover:border-royal hover:text-royal disabled:opacity-50 transition-colors"
                  title="Auto-number topics 1 to N matching current order"
                >
                  <ListOrdered className="w-4 h-4" />
                  Re-number Topics 1–{modules.length}
                </button>
              )}
            </div>

            {modules.length === 0 && (
              <button
                onClick={handleSeedStarter}
                disabled={seeding}
                className="px-4 py-2 rounded-lg border border-sand bg-white text-ink-muted text-xs font-semibold hover:border-pine hover:text-pine disabled:opacity-60 transition-colors"
              >
                {seeding ? 'Loading Examples...' : 'Or load 3 example topics'}
              </button>
            )}
          </div>

          {/* Module Form */}
          {showModuleForm && (
            <ModuleEditorCard
              moduleForm={moduleForm}
              setModuleForm={setModuleForm}
              onSubmit={handleSaveModule}
              onCancel={() => {
                setShowModuleForm(false);
                setModuleForm(EMPTY_MODULE);
              }}
              saving={savingCurriculum}
            />
          )}

          {/* Lesson / Note Form */}
          {showLessonForm && (
            <form
              onSubmit={handleSaveLesson}
              className="bg-white border border-sand rounded-2xl p-6 space-y-5 ff-fade-in"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-xl font-semibold text-royal">
                  {lessonForm.id ? 'Edit Lesson & Paired Quiz' : 'New Lesson / PDF + Paired Quiz'}
                </h2>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setPreviewMode((p) => !p)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-royal hover:text-crimson"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    {previewMode ? 'Back to Editor' : 'Preview Note'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowLessonForm(false)}
                    className="text-xs font-medium text-ink-muted hover:text-crimson"
                  >
                    Cancel
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <label className="space-y-1 text-xs font-semibold text-ink">
                  Topic / Unit
                  <select
                    value={lessonForm.moduleId}
                    onChange={(e) => {
                      const nextModuleId = e.target.value;
                      const matchedMod = modules.find((m) => m.id === nextModuleId);
                      setLessonForm((prev) => ({
                        ...prev,
                        moduleId: nextModuleId,
                        ...(!prev.id && matchedMod?.skillFocus
                          ? { category: matchedMod.skillFocus }
                          : {}),
                      }));
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-sand bg-cream/30 text-sm focus:border-royal"
                  >
                    {modules.length === 0 ? (
                      <option value="">General Lessons (auto-created)</option>
                    ) : (
                      modules.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.title}
                        </option>
                      ))
                    )}
                  </select>
                </label>
                <label className="space-y-1 text-xs font-semibold text-ink">
                  Session #
                  <input
                    type="number"
                    min={1}
                    max={999}
                    value={lessonForm.order}
                    onChange={(e) =>
                      setLessonForm({ ...lessonForm, order: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-sand bg-cream/30 text-sm font-mono tabular-nums focus:border-royal"
                  />
                </label>
                <label className="space-y-1 text-xs font-semibold text-ink">
                  Category
                  <select
                    value={lessonForm.category}
                    onChange={(e) => setLessonForm({ ...lessonForm, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-sand bg-cream/30 text-sm focus:border-royal"
                  >
                    {SKILL_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1 text-xs font-semibold text-ink">
                  Access Level
                  <select
                    value={lessonForm.accessTier}
                    onChange={(e) => setLessonForm({ ...lessonForm, accessTier: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-sand bg-cream/30 text-sm focus:border-royal"
                  >
                    <option value="paid">Paid Students Only (Locked)</option>
                    <option value="free">Free Preview (Public)</option>
                  </select>
                </label>
                <label className="space-y-1 text-xs font-semibold text-ink">
                  Read Time (minutes)
                  <input
                    type="number"
                    min={1}
                    max={180}
                    value={lessonForm.estimatedMinutes}
                    onChange={(e) =>
                      setLessonForm({ ...lessonForm, estimatedMinutes: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-sand bg-cream/30 text-sm font-mono tabular-nums focus:border-royal"
                  />
                </label>
              </div>

              <label className="block space-y-1 text-xs font-semibold text-ink">
                Lesson Title
                <input
                  type="text"
                  required
                  maxLength={160}
                  value={lessonForm.title}
                  onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })}
                  placeholder="e.g., Conditionnel Présent for Polite TCF Speaking Requests"
                  className="w-full px-3 py-2 rounded-lg border border-sand bg-cream/30 text-sm focus:border-royal"
                />
              </label>

              <label className="block space-y-1 text-xs font-semibold text-ink">
                Public Outline Summary (visible even when locked)
                <input
                  type="text"
                  maxLength={400}
                  value={lessonForm.summary}
                  onChange={(e) => setLessonForm({ ...lessonForm, summary: e.target.value })}
                  placeholder="Brief 1-sentence summary shown before unlocking..."
                  className="w-full px-3 py-2 rounded-lg border border-sand bg-cream/30 text-sm focus:border-royal"
                />
              </label>

              <label className="block space-y-1 text-xs font-semibold text-ink">
                Key Rule Callout (protected)
                <input
                  type="text"
                  maxLength={1000}
                  value={lessonForm.keyRule}
                  onChange={(e) => setLessonForm({ ...lessonForm, keyRule: e.target.value })}
                  placeholder="One crisp rule of thumb students must remember..."
                  className="w-full px-3 py-2 rounded-lg border border-sand bg-cream/30 text-sm focus:border-royal"
                />
              </label>

              {/* Body editor or preview */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-ink">
                    Written Notes Body (protected)
                  </span>
                  {!previewMode && (
                    <div className="flex flex-wrap gap-1.5 text-xs">
                      <button
                        type="button"
                        onClick={() => appendMarkdown('## Section Heading')}
                        className="px-2 py-1 rounded border border-sand hover:border-royal text-ink-muted hover:text-royal"
                      >
                        + Heading
                      </button>
                      <button
                        type="button"
                        onClick={() => appendMarkdown('- **Key point**: explanation here')}
                        className="px-2 py-1 rounded border border-sand hover:border-royal text-ink-muted hover:text-royal"
                      >
                        + Bullet
                      </button>
                      <button
                        type="button"
                        onClick={() => appendMarkdown('> Example quote or tip')}
                        className="px-2 py-1 rounded border border-sand hover:border-royal text-ink-muted hover:text-royal"
                      >
                        + Callout
                      </button>
                    </div>
                  )}
                </div>

                {previewMode ? (
                  <div className="border border-sand rounded-xl p-5 bg-cream/40 min-h-[200px]">
                    <RichNoteRenderer content={lessonForm.bodyMarkdown} />
                  </div>
                ) : (
                  <textarea
                    rows={10}
                    maxLength={25000}
                    value={lessonForm.bodyMarkdown}
                    onChange={(e) => setLessonForm({ ...lessonForm, bodyMarkdown: e.target.value })}
                    placeholder="Write your lesson using ## Headings, - bullet points, **bold**, and *italic* French words..."
                    className="w-full px-3.5 py-2.5 rounded-lg border border-sand bg-cream/30 text-sm font-sans leading-relaxed focus:border-royal"
                  />
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1 text-xs font-semibold text-ink">
                  French Example Sentence (with Audio)
                  <input
                    type="text"
                    maxLength={500}
                    value={lessonForm.exampleFr}
                    onChange={(e) => setLessonForm({ ...lessonForm, exampleFr: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-sand bg-cream/30 text-sm focus:border-royal"
                  />
                </label>
                <label className="space-y-1 text-xs font-semibold text-ink">
                  English Translation
                  <input
                    type="text"
                    maxLength={500}
                    value={lessonForm.exampleEn}
                    onChange={(e) => setLessonForm({ ...lessonForm, exampleEn: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-sand bg-cream/30 text-sm focus:border-royal"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1 text-xs font-semibold text-ink">
                  Common Mistake (Avoid)
                  <input
                    type="text"
                    maxLength={400}
                    value={lessonForm.mistakeWrong}
                    onChange={(e) => setLessonForm({ ...lessonForm, mistakeWrong: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-sand bg-cream/30 text-sm focus:border-royal"
                  />
                </label>
                <label className="space-y-1 text-xs font-semibold text-ink">
                  Correct French Version
                  <input
                    type="text"
                    maxLength={400}
                    value={lessonForm.mistakeRight}
                    onChange={(e) => setLessonForm({ ...lessonForm, mistakeRight: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-sand bg-cream/30 text-sm focus:border-royal"
                  />
                </label>
              </div>
              <label className="block space-y-1 text-xs font-semibold text-ink">
                Why it matters
                <input
                  type="text"
                  maxLength={800}
                  value={lessonForm.mistakeWhy}
                  onChange={(e) => setLessonForm({ ...lessonForm, mistakeWhy: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-sand bg-cream/30 text-sm focus:border-royal"
                />
              </label>

              <LessonMediaEditor
                lessonTitle={lessonForm.title}
                sessionNumber={lessonForm.order}
                notePdfMeta={existingPdfMeta}
                practicePdfMeta={existingPdfMeta}
                notePdfPending={notePdfPending}
                practicePdfPending={practicePdfPending}
                removeNotePdf={removeNotePdf}
                removePracticePdf={removePracticePdf}
                quizTitle={quizTitle}
                quizQuestions={quizQuestions}
                quizSourceFileName={quizSourceFileName}
                onNotePdfSelected={(pdf) => {
                  setNotePdfPending(pdf);
                  setRemoveNotePdf(false);
                }}
                onNotePdfCleared={() => {
                  setNotePdfPending(null);
                  setRemoveNotePdf(true);
                }}
                onPracticePdfSelected={(pdf) => {
                  setPracticePdfPending(pdf);
                  setRemovePracticePdf(false);
                }}
                onPracticePdfCleared={() => {
                  setPracticePdfPending(null);
                  setRemovePracticePdf(true);
                }}
                onQuizTitleChange={setQuizTitle}
                onQuizQuestionsChange={setQuizQuestions}
                onQuizSourceFileNameChange={setQuizSourceFileName}
                disabled={savingCurriculum}
              />

              <label className="inline-flex items-center gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={lessonForm.isPublished}
                  onChange={(e) => setLessonForm({ ...lessonForm, isPublished: e.target.checked })}
                />
                Published (visible in Notes catalog)
              </label>

              <div className="pt-2 flex items-center gap-3">
                <button
                  type="submit"
                  disabled={savingCurriculum}
                  className="px-5 py-2.5 rounded-lg bg-royal text-white text-sm font-semibold hover:bg-royal-dark disabled:opacity-60 transition-colors"
                >
                  {savingCurriculum ? saveStatusText || 'Saving...' : 'Save Lesson & Quiz'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowLessonForm(false);
                    resetMediaState();
                  }}
                  className="px-4 py-2.5 rounded-lg text-sm font-medium text-ink-muted hover:text-royal"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {/* Existing Modules & Lessons List */}
          <div className="space-y-4">
            {modules.length === 0 ? (
              <div className="bg-white border border-sand rounded-xl p-10 text-center space-y-2">
                <p className="font-display text-xl text-royal">No lessons created yet</p>
                <p className="text-sm text-ink-muted">
                  Click Add Lesson / PDF above to upload your first handout and paired quiz right away, or create a Topic to group lessons.
                </p>
              </div>
            ) : (
              modules.map((mod, modIdx) => {
                const modLessons = lessons
                  .filter((l) => l.moduleId === mod.id)
                  .sort((a, b) => (a.order || 0) - (b.order || 0));

                return (
                  <div
                    key={mod.id}
                    className={`bg-white border rounded-xl overflow-hidden ${
                      mod.isCurrentWeek ? 'border-royal/50' : 'border-sand'
                    }`}
                  >
                    <div className="px-5 py-4 bg-cream-soft/70 border-b border-sand flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0 max-w-2xl">
                        <p className="text-xs text-ink-muted font-medium">
                          <span className="font-mono tabular-nums font-semibold text-royal">
                            {modLessons.length} {modLessons.length === 1 ? 'lesson' : 'lessons'}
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
                              <span className="text-crimson font-semibold">Focus Topic</span>
                            </>
                          )}
                          {!mod.isPublished && (
                            <>
                              <span aria-hidden="true" className="mx-1.5">·</span>
                              <span className="text-crimson font-semibold">Draft</span>
                            </>
                          )}
                        </p>
                        <h3 className="font-display text-lg font-semibold text-royal">
                          {mod.title}
                        </h3>
                        {mod.description && (
                          <p className="text-xs text-ink-muted leading-relaxed">
                            {mod.description}
                          </p>
                        )}
                        {Array.isArray(mod.objectives) && mod.objectives.length > 0 && (
                          <p className="text-[11px] text-pine font-medium">
                            {mod.objectives.length}{' '}
                            {mod.objectives.length === 1 ? 'learning goal' : 'learning goals'}
                            {mod.linkedVerbSectionId ? ' · Linked verb quiz' : ''}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openAddSessionForModule(mod)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-royal/30 bg-white text-xs font-semibold text-royal hover:border-royal hover:bg-royal-soft/40 transition-colors"
                          title="Add lesson or PDF directly to this topic"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Add Lesson
                        </button>
                        <button
                          type="button"
                          disabled={modIdx === 0 || savingCurriculum}
                          onClick={() => handleMoveModule(modIdx, -1)}
                          className="p-1.5 rounded-lg text-ink-muted hover:text-royal hover:bg-white disabled:opacity-30 transition-colors"
                          title="Move topic up"
                        >
                          <ArrowUp className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={modIdx === modules.length - 1 || savingCurriculum}
                          onClick={() => handleMoveModule(modIdx, 1)}
                          className="p-1.5 rounded-lg text-ink-muted hover:text-royal hover:bg-white disabled:opacity-30 transition-colors"
                          title="Move topic down"
                        >
                          <ArrowDown className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={savingCurriculum}
                          onClick={() => handleToggleCurrentWeek(mod)}
                          className={`p-1.5 rounded-lg hover:bg-white transition-colors ${
                            mod.isCurrentWeek ? 'text-crimson' : 'text-ink-muted hover:text-crimson'
                          }`}
                          title={mod.isCurrentWeek ? 'Unpin Focus Topic' : 'Pin as Focus Topic'}
                        >
                          <Star
                            className="w-4 h-4"
                            fill={mod.isCurrentWeek ? 'currentColor' : 'none'}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setModuleForm({
                              id: mod.id,
                              weekNumber: mod.weekNumber,
                              title: mod.title,
                              skillFocus: mod.skillFocus,
                              description: mod.description || '',
                              targetLevel: mod.targetLevel || '',
                              estimatedHours: mod.estimatedHours || '',
                              objectives: Array.isArray(mod.objectives) ? mod.objectives : [],
                              instructorTip: mod.instructorTip || '',
                              linkedVerbSectionId: mod.linkedVerbSectionId || '',
                              isCurrentWeek: Boolean(mod.isCurrentWeek),
                              order: mod.order ?? modIdx + 1,
                              isPublished: Boolean(mod.isPublished),
                            });
                            setShowModuleForm(true);
                            setShowLessonForm(false);
                          }}
                          className="p-1.5 rounded-lg text-ink-muted hover:text-royal hover:bg-white transition-colors"
                          title="Edit topic"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDelete({
                              type: 'module',
                              id: mod.id,
                              title: mod.title,
                              childCount: modLessons.length,
                            })
                          }
                          className="p-1.5 rounded-lg text-ink-muted hover:text-crimson hover:bg-white transition-colors"
                          title="Delete topic"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {modLessons.length === 0 ? (
                      <div className="px-5 py-4 flex items-center justify-between gap-2 text-xs text-ink-muted">
                        <span>No lessons or PDFs in this topic yet.</span>
                        <button
                          type="button"
                          onClick={() => openAddSessionForModule(mod)}
                          className="font-semibold text-royal hover:text-crimson"
                        >
                          Add first lesson →
                        </button>
                      </div>
                    ) : (
                      <div className="divide-y divide-sand">
                        {modLessons.map((lesson) => (
                          <div
                            key={lesson.id}
                            className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
                          >
                            <div className="space-y-0.5 min-w-0">
                              <div className="flex items-center gap-2">
                                {lesson.accessTier === 'paid' ? (
                                  <Lock className="w-3.5 h-3.5 text-crimson shrink-0" />
                                ) : (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-pine shrink-0" />
                                )}
                                <p className="text-sm font-semibold text-ink truncate">
                                  {lesson.title}
                                </p>
                              </div>
                              <p className="text-xs text-ink-muted">
                                <span className="font-mono tabular-nums font-semibold text-royal">
                                  Session {lesson.order || 1}
                                </span>
                                <span aria-hidden="true" className="mx-1.5">·</span>
                                {lesson.accessTier === 'free' ? 'Free preview' : 'Paid only'}
                                <span aria-hidden="true" className="mx-1.5">·</span>
                                <span>{lesson.category}</span>
                                <span aria-hidden="true" className="mx-1.5">·</span>
                                <span className="font-mono tabular-nums">
                                  {lesson.estimatedMinutes} min
                                </span>
                                {lesson.hasNotePdf && (
                                  <>
                                    <span aria-hidden="true" className="mx-1.5">·</span>
                                    <span className="text-royal font-medium">Teaching Guide</span>
                                  </>
                                )}
                                {lesson.hasPracticePdf && (
                                  <>
                                    <span aria-hidden="true" className="mx-1.5">·</span>
                                    <span className="text-royal font-medium">Practice Workbook</span>
                                  </>
                                )}
                                {lesson.hasLiveQuiz && (
                                  <>
                                    <span aria-hidden="true" className="mx-1.5">·</span>
                                    <span className="text-pine font-semibold font-mono tabular-nums">
                                      {lesson.liveQuizCount || 0} quiz Qs
                                    </span>
                                  </>
                                )}
                                {!lesson.isPublished && (
                                  <>
                                    <span aria-hidden="true" className="mx-1.5">·</span>
                                    <span className="text-crimson font-semibold">Draft</span>
                                  </>
                                )}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                onClick={() => openEditLesson(lesson)}
                                className="px-3 py-1.5 rounded-lg border border-sand text-xs font-semibold text-royal hover:border-royal transition-colors"
                              >
                                Edit Lesson
                              </button>
                              <button
                                onClick={() =>
                                  setConfirmDelete({
                                    type: 'lesson',
                                    id: lesson.id,
                                    title: lesson.title,
                                  })
                                }
                                className="p-1.5 rounded-lg text-ink-muted hover:text-crimson hover:bg-crimson-soft transition-colors"
                                title="Delete lesson"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 3: QUIZ REVIEW (PER-STUDENT SCORES & ANSWERS) */}
      {tab === 'progress' && (
        <InstructorQuizReview
          attempts={allAttempts}
          loading={progressLoading}
          onRefresh={() => loadProgress().catch(() => {})}
          students={students}
        />
      )}

      {/* TAB 4: STUDENT ACTIVITY TRACKER */}
      {tab === 'activity' && (
        <InstructorActivityTracker
          activities={activities}
          loading={activityLoading}
          onRefresh={() => loadActivity().catch(() => {})}
        />
      )}

      {/* Confirm Delete Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-40 bg-ink/40 flex items-center justify-center p-4">
          <div className="bg-white border border-sand rounded-2xl max-w-sm w-full p-6 space-y-4 ff-fade-in">
            <h3 className="font-display text-xl font-semibold text-royal">
              Delete {confirmDelete.type === 'module' ? 'topic' : 'lesson'}?
            </h3>
            <p className="text-sm text-ink-muted">
              This will permanently remove <strong className="text-ink">{confirmDelete.title}</strong>
              {confirmDelete.type === 'module' && confirmDelete.childCount > 0 ? (
                <>
                  {' '}and all{' '}
                  <strong className="text-crimson">
                    {confirmDelete.childCount}{' '}
                    {confirmDelete.childCount === 1 ? 'lesson' : 'lessons'}
                  </strong>{' '}
                  (notes, PDFs, and quizzes) inside it.
                </>
              ) : (
                '.'
              )}
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 rounded-lg border border-sand text-sm font-medium text-ink-muted hover:text-royal"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-lg bg-crimson text-white text-sm font-semibold hover:bg-crimson-dark"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
