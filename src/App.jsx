import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { collection, getDocs, limit, orderBy, query, where } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TopNav } from './components/TopNav';
import { HomeView } from './components/HomeView';
import { NotesView } from './components/NotesView';
import { VerbsView } from './components/VerbsView';
import { QuizzesView } from './components/QuizzesView';
import { InstructorView } from './components/InstructorView';

function FrancoFlowShell() {
  const { authReady, user, isAdmin, authError } = useAuth();
  const [activeView, setActiveView] = useState('home');
  const [pendingQuizId, setPendingQuizId] = useState(null);

  const [modules, setModules] = useState([]);
  const [lessons, setLessons] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(true);

  const [attempts, setAttempts] = useState([]);
  const [attemptsLoading, setAttemptsLoading] = useState(false);

  const loadCatalog = useCallback(async () => {
    setCatalogLoading(true);
    try {
      const modQuery = isAdmin
        ? query(collection(db, 'modules'), limit(60))
        : query(collection(db, 'modules'), where('isPublished', '==', true), limit(60));
      const lessonQuery = isAdmin
        ? query(collection(db, 'lessons'), limit(150))
        : query(collection(db, 'lessons'), where('isPublished', '==', true), limit(150));

      const [modSnap, lessonSnap] = await Promise.all([
        getDocs(modQuery),
        getDocs(lessonQuery),
      ]);

      const modList = modSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (a.order ?? 999) - (b.order ?? 999) || (a.weekNumber || 0) - (b.weekNumber || 0));

      const lessonList = lessonSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (a.weekNumber || 0) - (b.weekNumber || 0) || (a.order || 0) - (b.order || 0));

      setModules(modList);
      setLessons(lessonList);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'modules');
    } finally {
      setCatalogLoading(false);
    }
  }, [isAdmin]);

  const loadMyAttempts = useCallback(async () => {
    if (!user) {
      setAttempts([]);
      return;
    }
    setAttemptsLoading(true);
    try {
      const q = query(
        collection(db, 'quizAttempts'),
        where('userId', '==', user.uid),
        orderBy('createdAt', 'desc'),
        limit(50)
      );
      const snap = await getDocs(q);
      setAttempts(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch (err) {
      // Fallback if composite index for userId+createdAt is still building
      try {
        const fallbackQ = query(
          collection(db, 'quizAttempts'),
          where('userId', '==', user.uid),
          limit(50)
        );
        const snap = await getDocs(fallbackQ);
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => {
            const ta = a.createdAt?.toMillis?.() || 0;
            const tb = b.createdAt?.toMillis?.() || 0;
            return tb - ta;
          });
        setAttempts(list);
      } catch {
        handleFirestoreError(err, OperationType.LIST, 'quizAttempts');
      }
    } finally {
      setAttemptsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authReady) return;
    loadCatalog().catch(() => {});
  }, [authReady, loadCatalog]);

  useEffect(() => {
    if (!authReady) return;
    loadMyAttempts().catch(() => {});
  }, [authReady, loadMyAttempts]);

  // If a non-admin ends up on instructor view after sign-out, route home
  useEffect(() => {
    if (activeView === 'instructor' && !isAdmin) {
      setActiveView('home');
    }
  }, [activeView, isAdmin]);

  const handleNavigate = (viewId) => {
    setActiveView(viewId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartSectionQuiz = (quizId) => {
    setPendingQuizId(quizId);
    setActiveView('quizzes');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleConsumeInitialTopic = useCallback(() => {
    setPendingQuizId(null);
  }, []);

  const lessonStats = useMemo(() => {
    return {
      totalLessons: lessons.length,
      freeCount: lessons.filter((l) => l.accessTier === 'free').length,
    };
  }, [lessons]);

  const quizStats = useMemo(() => {
    if (attempts.length === 0) return { count: 0, average: 0 };
    const sum = attempts.reduce((acc, a) => acc + (a.percentage || 0), 0);
    return {
      count: attempts.length,
      average: Math.round(sum / attempts.length),
    };
  }, [attempts]);

  return (
    <div className="min-h-screen bg-cream text-ink font-sans">
      <TopNav activeView={activeView} onNavigate={handleNavigate} />

      {authError && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-4">
          <div className="bg-crimson-soft border border-crimson/30 text-crimson-dark text-sm rounded-lg px-4 py-3">
            {authError}
          </div>
        </div>
      )}

      <main>
        {activeView === 'home' && (
          <HomeView
            onNavigate={handleNavigate}
            lessonStats={lessonStats}
            quizStats={quizStats}
          />
        )}

        {activeView === 'notes' && (
          <NotesView
            modules={modules}
            lessons={lessons}
            catalogLoading={catalogLoading}
            onNavigate={handleNavigate}
            onAttemptSaved={loadMyAttempts}
            onStartSectionQuiz={handleStartSectionQuiz}
          />
        )}

        {activeView === 'verbs' && (
          <VerbsView onStartSectionQuiz={handleStartSectionQuiz} />
        )}

        {activeView === 'quizzes' && (
          <QuizzesView
            attempts={attempts}
            attemptsLoading={attemptsLoading}
            onAttemptSaved={loadMyAttempts}
            onNavigate={handleNavigate}
            initialTopicId={pendingQuizId}
            onConsumeInitialTopic={handleConsumeInitialTopic}
          />
        )}

        {activeView === 'instructor' && (
          <InstructorView
            modules={modules}
            lessons={lessons}
            onCatalogChanged={loadCatalog}
          />
        )}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <FrancoFlowShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
