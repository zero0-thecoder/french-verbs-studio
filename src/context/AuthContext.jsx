import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { ADMIN_EMAIL, auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import { AuthModal } from '../components/AuthModal';

const AuthContext = createContext(null);

function isUnverifiedPasswordUser(firebaseUser) {
  if (!firebaseUser || firebaseUser.emailVerified) return false;
  return (
    Array.isArray(firebaseUser.providerData) &&
    firebaseUser.providerData.some((provider) => provider.providerId === 'password')
  );
}

function formatAuthError(err) {
  const code = err?.code || '';
  if (code === 'auth/unauthorized-domain') {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
    return `Sign-in is not yet authorized for "${host}". Add this domain in Firebase Console → Authentication → Settings → Authorized domains.`;
  }
  if (code === 'auth/email-already-in-use') {
    return 'An account with this email already exists. Try signing in or resetting your password.';
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return 'Incorrect email or password. Please check your details and try again.';
  }
  if (code === 'auth/weak-password') {
    return 'Please choose a stronger password (at least 6 characters).';
  }
  if (code === 'auth/invalid-email') {
    return 'Please enter a valid email address.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many attempts. Please wait a minute and try again.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Email/Password sign-in is not enabled yet in Firebase Console → Authentication → Sign-in method.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Pop-up was blocked by your browser. Please allow pop-ups or use Email & Password instead.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error. Please check your internet connection and try again.';
  }
  return err?.message || 'Sign-in failed. Please try again.';
}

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

  // Unified Sign In / Sign Up / Verification modal state
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState('signin'); // 'signin' | 'signup' | 'verify' | 'forgot'
  const [authModalNotice, setAuthModalNotice] = useState('');
  const [authModalPrefillEmail, setAuthModalPrefillEmail] = useState('');
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState('');

  const openAuthModal = useCallback(
    (tab = 'signin', notice = '') => {
      setAuthError('');
      setAuthModalNotice(notice);
      if (pendingVerificationEmail && tab === 'signin' && !notice) {
        setAuthModalTab('verify');
      } else {
        setAuthModalTab(tab);
      }
      setAuthModalOpen(true);
    },
    [pendingVerificationEmail]
  );

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
    setAuthModalNotice('');
  }, []);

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
      // Keep unverified email/password accounts strictly out of signed-in app state & Firestore
      if (isUnverifiedPasswordUser(firebaseUser)) {
        setPendingVerificationEmail(firebaseUser.email || '');
        setUser(null);
        await loadAccountData(null);
        setAuthReady(true);
        return;
      }

      setPendingVerificationEmail('');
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
      setAuthModalOpen(false);
      setAuthModalNotice('');
    } catch (err) {
      if (err?.code === 'auth/popup-closed-by-user') return;
      const message = formatAuthError(err);
      setAuthError(message);
      throw new Error(message);
    }
  }, []);

  const signUpWithEmail = useCallback(async ({ name, email, password }) => {
    setAuthError('');
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName: name.slice(0, 120) });
      await sendEmailVerification(cred.user);
      setPendingVerificationEmail(cred.user.email || email);
      setAuthModalPrefillEmail(cred.user.email || email);
      setAuthModalNotice('');
      setAuthModalTab('verify');
      setAuthModalOpen(true);
    } catch (err) {
      throw new Error(formatAuthError(err));
    }
  }, []);

  const signInWithEmail = useCallback(
    async ({ email, password }) => {
      setAuthError('');
      try {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        await cred.user.reload();
        if (!cred.user.emailVerified) {
          setPendingVerificationEmail(cred.user.email || email);
          setAuthModalPrefillEmail(cred.user.email || email);
          setAuthModalTab('verify');
          setAuthModalOpen(true);
          throw new Error(
            'Please verify your email address before signing in. We kept your verification screen open below.'
          );
        }
        // Force refresh ID token so Firestore rules see email_verified == true immediately
        await cred.user.getIdToken(true);
        setPendingVerificationEmail('');
        setUser(cred.user);
        await loadAccountData(cred.user);
        setAuthModalOpen(false);
        setAuthModalNotice('');
      } catch (err) {
        if (err instanceof Error && err.message.startsWith('Please verify your email')) {
          throw err;
        }
        throw new Error(formatAuthError(err));
      }
    },
    [loadAccountData]
  );

  const resendVerificationEmail = useCallback(async () => {
    const current = auth.currentUser;
    if (!current) {
      throw new Error('Please sign in again with your email and password to resend the link.');
    }
    try {
      await sendEmailVerification(current);
    } catch (err) {
      throw new Error(formatAuthError(err));
    }
  }, []);

  const checkEmailVerifiedAndProceed = useCallback(async () => {
    const current = auth.currentUser;
    if (!current) {
      setPendingVerificationEmail('');
      setAuthModalTab('signin');
      return { verified: true };
    }
    try {
      await current.reload();
      if (!current.emailVerified) {
        return { verified: false };
      }
      const verifiedEmail = current.email || pendingVerificationEmail;
      await signOut(auth);
      setPendingVerificationEmail('');
      setAuthModalPrefillEmail(verifiedEmail);
      setAuthModalNotice('Your email is verified! Please sign in below to continue.');
      setAuthModalTab('signin');
      setAuthModalOpen(true);
      return { verified: true };
    } catch (err) {
      throw new Error(formatAuthError(err));
    }
  }, [pendingVerificationEmail]);

  const cancelPendingVerification = useCallback(async () => {
    try {
      if (auth.currentUser && !auth.currentUser.emailVerified) {
        await signOut(auth);
      }
    } catch {
      // Ignore sign-out errors during reset
    }
    setPendingVerificationEmail('');
    setAuthModalNotice('');
    setAuthModalTab('signin');
  }, []);

  const sendResetPassword = useCallback(async (email) => {
    try {
      await sendPasswordResetEmail(auth, email);
    } catch (err) {
      throw new Error(formatAuthError(err));
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError('');
    setPendingVerificationEmail('');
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
    authModalOpen,
    authModalTab,
    authModalNotice,
    authModalPrefillEmail,
    pendingVerificationEmail,
    setAuthModalTab,
    openAuthModal,
    closeAuthModal,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    resendVerificationEmail,
    checkEmailVerifiedAndProceed,
    cancelPendingVerification,
    sendResetPassword,
    signOutUser,
    refreshProfile,
    toggleVerbMastered,
    toggleLessonCompleted,
    submitAccessRequest,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
      <AuthModal />
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
