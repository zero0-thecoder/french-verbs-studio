import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { ADMIN_EMAIL, auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [accessRequest, setAccessRequest] = useState(null);
  const [masteredVerbs, setMasteredVerbs] = useState([]);
  const [completedLessons, setCompletedLessons] = useState([]);
  const [authError, setAuthError] = useState('');
  const [profileLoading, setProfileLoading] = useState(false);

  const loadAccountData = useCallback(async (firebaseUser) => {
    if (!firebaseUser) {
      setProfile(null);
      setIsAdmin(false);
      setAccessRequest(null);
      setMasteredVerbs([]);
      setCompletedLessons([]);
      return;
    }

    setProfileLoading(true);
    setAuthError('');
    try {
      const uid = firebaseUser.uid;
      const email = (firebaseUser.email || '').trim().toLowerCase();
      const verified = Boolean(firebaseUser.emailVerified);

      // Check admin status (bootstrapped verified owner email OR /admins/{uid})
      let adminFlag = verified && email === ADMIN_EMAIL.toLowerCase();
      if (!adminFlag && verified) {
        try {
          const adminSnap = await getDoc(doc(db, 'admins', uid));
          if (adminSnap.exists()) adminFlag = true;
        } catch {
          // Non-admin user without admin doc
        }
      }
      setIsAdmin(adminFlag);

      // Ensure user profile exists
      const userRef = doc(db, 'users', uid);
      let userSnap;
      try {
        userSnap = await getDoc(userRef);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${uid}`);
      }

      if (!userSnap.exists()) {
        const displayName = (firebaseUser.displayName || email.split('@')[0] || 'Student').slice(0, 120);
        const safeEmail = (firebaseUser.email || 'student@example.com').slice(0, 200);
        const photoURL = (firebaseUser.photoURL || '').slice(0, 500);
        const payload = {
          uid,
          displayName,
          email: safeEmail,
          photoURL,
          membershipStatus: adminFlag ? 'paid' : 'free',
          batchName: adminFlag ? 'Instructor' : '',
          adminNote: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        try {
          await setDoc(userRef, payload);
          const fresh = await getDoc(userRef);
          setProfile(fresh.exists() ? fresh.data() : { ...payload, createdAt: null, updatedAt: null });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `users/${uid}`);
        }
      } else {
        setProfile(userSnap.data());
      }

      // Fetch student's access request (if any)
      try {
        const reqSnap = await getDoc(doc(db, 'accessRequests', uid));
        setAccessRequest(reqSnap.exists() ? reqSnap.data() : null);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `accessRequests/${uid}`);
      }

      // Fetch verb & lesson progress
      try {
        const progSnap = await getDoc(doc(db, 'verbProgress', uid));
        if (progSnap.exists()) {
          const data = progSnap.data();
          setMasteredVerbs(Array.isArray(data.masteredVerbs) ? data.masteredVerbs : []);
          setCompletedLessons(Array.isArray(data.completedLessons) ? data.completedLessons : []);
        } else {
          setMasteredVerbs([]);
          setCompletedLessons([]);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `verbProgress/${uid}`);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to load your account right now.');
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      await loadAccountData(firebaseUser);
      setAuthReady(true);
    });
    return unsub;
  }, [loadAccountData]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      if (err?.code !== 'auth/popup-closed-by-user') {
        setAuthError(err?.message || 'Sign-in failed. Please allow popups and try again.');
      }
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError('');
    try {
      await signOut(auth);
    } catch (err) {
      setAuthError(err?.message || 'Could not sign out.');
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (auth.currentUser) {
      await loadAccountData(auth.currentUser);
    }
  }, [loadAccountData]);

  const persistProgress = useCallback(
    async (nextVerbs, nextLessons) => {
      if (!user) return;
      const uid = user.uid;
      const ref = doc(db, 'verbProgress', uid);
      const safeVerbs = Array.from(new Set(nextVerbs)).slice(0, 150);
      const safeLessons = Array.from(new Set(nextLessons)).slice(0, 200);
      try {
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          await setDoc(ref, {
            userId: uid,
            masteredVerbs: safeVerbs,
            completedLessons: safeLessons,
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(ref, {
            masteredVerbs: safeVerbs,
            completedLessons: safeLessons,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `verbProgress/${uid}`);
      }
    },
    [user]
  );

  const toggleVerbMastered = useCallback(
    async (infinitive) => {
      const exists = masteredVerbs.includes(infinitive);
      const next = exists
        ? masteredVerbs.filter((v) => v !== infinitive)
        : [...masteredVerbs, infinitive];
      setMasteredVerbs(next);
      if (user) {
        await persistProgress(next, completedLessons);
      }
    },
    [masteredVerbs, completedLessons, user, persistProgress]
  );

  const toggleLessonCompleted = useCallback(
    async (lessonId) => {
      const exists = completedLessons.includes(lessonId);
      const next = exists
        ? completedLessons.filter((id) => id !== lessonId)
        : [...completedLessons, lessonId];
      setCompletedLessons(next);
      if (user) {
        await persistProgress(masteredVerbs, next);
      }
    },
    [masteredVerbs, completedLessons, user, persistProgress]
  );

  const submitAccessRequest = useCallback(
    async ({ message = '', paymentReference = '' }) => {
      if (!user || !profile) throw new Error('Please sign in first.');
      const uid = user.uid;
      const safeMsg = String(message).trim().slice(0, 600);
      const safeRef = String(paymentReference).trim().slice(0, 120);
      const safeName = (profile.displayName || user.displayName || 'Student').slice(0, 120);
      const safeEmail = (profile.email || user.email || '').slice(0, 200);

      const batch = writeBatch(db);
      const reqRef = doc(db, 'accessRequests', uid);
      const userRef = doc(db, 'users', uid);

      if (!accessRequest) {
        batch.set(reqRef, {
          userId: uid,
          studentName: safeName,
          studentEmail: safeEmail,
          message: safeMsg,
          paymentReference: safeRef,
          status: 'pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.update(reqRef, {
          studentName: safeName,
          message: safeMsg,
          paymentReference: safeRef,
          status: 'pending',
          updatedAt: serverTimestamp(),
        });
      }

      if (profile.membershipStatus === 'free') {
        batch.update(userRef, {
          membershipStatus: 'pending',
          updatedAt: serverTimestamp(),
        });
      }

      try {
        await batch.commit();
        await refreshProfile();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `accessRequests/${uid}`);
      }
    },
    [user, profile, accessRequest, refreshProfile]
  );

  const isPaid = isAdmin || profile?.membershipStatus === 'paid';

  const value = {
    authReady,
    user,
    profile,
    profileLoading,
    isAdmin,
    isPaid,
    accessRequest,
    masteredVerbs,
    completedLessons,
    authError,
    signInWithGoogle,
    signOutUser,
    refreshProfile,
    toggleVerbMastered,
    toggleLessonCompleted,
    submitAccessRequest,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
