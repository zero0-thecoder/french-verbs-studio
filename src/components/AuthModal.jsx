import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  MailCheck,
  RefreshCw,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { FrancoFlowSeal } from './BrandMark';

function GoogleIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

export function AuthModal() {
  const {
    authModalOpen,
    authModalTab,
    authModalNotice,
    authModalPrefillEmail,
    pendingVerificationEmail,
    setAuthModalTab,
    closeAuthModal,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    resendVerificationEmail,
    checkEmailVerifiedAndProceed,
    cancelPendingVerification,
    sendResetPassword,
  } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  // Sync prefilled email & clear stale form errors whenever modal opens or tab changes
  useEffect(() => {
    if (!authModalOpen) return;
    setError('');
    setInfo(authModalNotice || '');
    if (authModalPrefillEmail) {
      setEmail(authModalPrefillEmail);
    }
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirm(false);
  }, [authModalOpen, authModalTab, authModalNotice, authModalPrefillEmail]);

  // Countdown for resend verification cooldown
  useEffect(() => {
    if (resendCooldown <= 0) return undefined;
    const timer = window.setTimeout(() => setResendCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  // Lock body scroll and listen for Escape while modal is open
  useEffect(() => {
    if (!authModalOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        closeAuthModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [authModalOpen, closeAuthModal]);

  if (!authModalOpen) return null;

  const switchTab = (nextTab) => {
    setError('');
    setInfo('');
    setAuthModalTab(nextTab);
  };

  const handleGoogle = async () => {
    setBusy(true);
    setError('');
    setInfo('');
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSignInSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    if (!email.trim() || !password) {
      setError('Please enter both your email and password.');
      return;
    }
    setBusy(true);
    try {
      await signInWithEmail({ email: email.trim(), password });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign in.');
    } finally {
      setBusy(false);
    }
  };

  const handleSignUpSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    if (cleanName.length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!cleanEmail) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setBusy(true);
    try {
      await signUpWithEmail({ name: cleanName, email: cleanEmail, password });
      setResendCooldown(30);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create account.');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyCheck = async () => {
    setBusy(true);
    setError('');
    setInfo('');
    try {
      const res = await checkEmailVerifiedAndProceed();
      if (!res.verified) {
        setError(
          'Your email is not verified yet. Open the link in your inbox (or spam folder), then click this button again.'
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not check verification status.');
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    if (resendCooldown > 0) return;
    setBusy(true);
    setError('');
    setInfo('');
    try {
      await resendVerificationEmail();
      setResendCooldown(30);
      setInfo('A new verification email has been sent. Please check your inbox and spam folder.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not resend verification email.');
    } finally {
      setBusy(false);
    }
  };

  const handleCancelVerify = async () => {
    setBusy(true);
    setError('');
    setInfo('');
    try {
      await cancelPendingVerification();
    } finally {
      setBusy(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    if (!email.trim()) {
      setError('Enter the email address for your account first.');
      return;
    }
    setBusy(true);
    try {
      await sendResetPassword(email.trim());
      setInfo('Password reset link sent! Check your inbox and spam folder.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send password reset email.');
    } finally {
      setBusy(false);
    }
  };

  const showTabs = authModalTab === 'signin' || authModalTab === 'signup';

  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-ink/55 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeAuthModal();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Account sign in and registration"
    >
      <div className="w-full max-w-md bg-white border border-sand rounded-2xl shadow-2xl overflow-hidden max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="px-6 pt-5 pb-4 border-b border-sand flex items-start justify-between gap-3 bg-cream-soft/50">
          <div className="flex items-center gap-3">
            <FrancoFlowSeal className="w-10 h-10 shrink-0" />
            <div>
              <h2 className="font-display text-xl font-semibold text-royal leading-tight">
                {authModalTab === 'signup'
                  ? 'Create Your Account'
                  : authModalTab === 'verify'
                    ? 'Verify Your Email'
                    : authModalTab === 'forgot'
                      ? 'Reset Password'
                      : 'Sign In to Franco Flow'}
              </h2>
              <p className="text-xs text-ink-muted mt-0.5">
                Save progress, quiz history &amp; unlock paid lessons
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeAuthModal}
            aria-label="Close sign in window"
            className="p-1.5 rounded-lg text-ink-muted hover:text-royal hover:bg-white transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Segmented Tabs: Sign In / Create Account */}
          {showTabs && (
            <div className="grid grid-cols-2 gap-1 bg-cream-soft border border-sand p-1 rounded-xl">
              <button
                type="button"
                onClick={() => switchTab('signin')}
                className={`py-2 rounded-lg text-sm font-semibold transition-colors ${
                  authModalTab === 'signin'
                    ? 'bg-white text-royal border border-sand'
                    : 'text-ink-muted hover:text-royal'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => switchTab('signup')}
                className={`py-2 rounded-lg text-sm font-semibold transition-colors ${
                  authModalTab === 'signup'
                    ? 'bg-white text-royal border border-sand'
                    : 'text-ink-muted hover:text-royal'
                }`}
              >
                Create Account
              </button>
            </div>
          )}

          {/* Status Banners */}
          {info && (
            <div className="rounded-xl border border-pine/30 bg-pine-soft/60 px-3.5 py-2.5 text-xs sm:text-sm text-ink flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-pine shrink-0 mt-0.5" />
              <span>{info}</span>
            </div>
          )}
          {error && (
            <div className="rounded-xl border border-crimson/30 bg-crimson-soft/60 px-3.5 py-2.5 text-xs sm:text-sm text-crimson-dark">
              {error}
            </div>
          )}

          {/* VIEW: SIGN IN */}
          {authModalTab === 'signin' && (
            <div className="space-y-4">
              <button
                type="button"
                disabled={busy}
                onClick={handleGoogle}
                className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl border border-sand bg-white text-sm font-semibold text-ink hover:border-royal hover:bg-cream-soft/50 disabled:opacity-60 transition-colors"
              >
                <GoogleIcon />
                Continue with Google
              </button>

              <div className="relative flex items-center py-0.5">
                <div className="flex-grow border-t border-sand" />
                <span className="px-3 text-[11px] font-medium uppercase tracking-[0.08em] text-ink-subtle">
                  or sign in with email
                </span>
                <div className="flex-grow border-t border-sand" />
              </div>

              <form onSubmit={handleSignInSubmit} className="space-y-3.5">
                <label className="block space-y-1 text-xs font-semibold text-ink">
                  Email Address
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-sand bg-cream/30 text-sm text-ink placeholder:text-ink-subtle focus:border-royal transition-colors"
                  />
                </label>

                <label className="block space-y-1 text-xs font-semibold text-ink">
                  <span className="flex items-center justify-between">
                    <span>Password</span>
                    <button
                      type="button"
                      onClick={() => switchTab('forgot')}
                      className="text-[11px] font-semibold text-royal hover:text-crimson transition-colors"
                    >
                      Forgot password?
                    </button>
                  </span>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-sand bg-cream/30 text-sm text-ink placeholder:text-ink-subtle focus:border-royal transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-ink-subtle hover:text-royal"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </label>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full px-4 py-2.5 rounded-xl bg-royal text-white text-sm font-semibold hover:bg-royal-dark disabled:opacity-60 transition-colors"
                >
                  {busy ? 'Signing in...' : 'Sign In'}
                </button>
              </form>

              <p className="text-[11px] text-center text-ink-subtle leading-relaxed">
                Free verbs, quizzes, and open lessons stay available without an account. Sign in
                only to save progress or unlock paid access.
              </p>
            </div>
          )}

          {/* VIEW: CREATE ACCOUNT (SIGN UP) */}
          {authModalTab === 'signup' && (
            <div className="space-y-4">
              <form onSubmit={handleSignUpSubmit} className="space-y-3.5">
                <label className="block space-y-1 text-xs font-semibold text-ink">
                  Full Name
                  <input
                    type="text"
                    required
                    maxLength={120}
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Simran Kaur"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-sand bg-cream/30 text-sm text-ink placeholder:text-ink-subtle focus:border-royal transition-colors"
                  />
                </label>

                <label className="block space-y-1 text-xs font-semibold text-ink">
                  Email Address
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-sand bg-cream/30 text-sm text-ink placeholder:text-ink-subtle focus:border-royal transition-colors"
                  />
                </label>

                <label className="block space-y-1 text-xs font-semibold text-ink">
                  Password
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-sand bg-cream/30 text-sm text-ink placeholder:text-ink-subtle focus:border-royal transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-ink-subtle hover:text-royal"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </label>

                <label className="block space-y-1 text-xs font-semibold text-ink">
                  Confirm Password
                  <div className="relative">
                    <input
                      type={showConfirm ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter your password"
                      className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-sand bg-cream/30 text-sm text-ink placeholder:text-ink-subtle focus:border-royal transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm((s) => !s)}
                      aria-label={showConfirm ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-ink-subtle hover:text-royal"
                    >
                      {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </label>

                <p className="text-[11px] text-ink-muted leading-relaxed">
                  We&apos;ll send a verification link to your email first. After confirming it,
                  proceed to the Sign In tab.
                </p>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full px-4 py-2.5 rounded-xl bg-royal text-white text-sm font-semibold hover:bg-royal-dark disabled:opacity-60 transition-colors"
                >
                  {busy ? 'Sending verification link...' : 'Create Account & Verify Email'}
                </button>
              </form>

              <div className="relative flex items-center py-0.5">
                <div className="flex-grow border-t border-sand" />
                <span className="px-3 text-[11px] font-medium uppercase tracking-[0.08em] text-ink-subtle">
                  or
                </span>
                <div className="flex-grow border-t border-sand" />
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={handleGoogle}
                className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl border border-sand bg-white text-sm font-semibold text-ink hover:border-royal hover:bg-cream-soft/50 disabled:opacity-60 transition-colors"
              >
                <GoogleIcon />
                Continue with Google
              </button>
            </div>
          )}

          {/* VIEW: EMAIL VERIFICATION GATE */}
          {authModalTab === 'verify' && (
            <div className="space-y-4 text-center">
              <div className="w-14 h-14 mx-auto rounded-full bg-royal-soft text-royal flex items-center justify-center">
                <MailCheck className="w-7 h-7" />
              </div>
              <div className="space-y-1.5">
                <p className="text-sm text-ink leading-relaxed">
                  We sent a verification link to{' '}
                  <span className="font-semibold text-royal break-all">
                    {pendingVerificationEmail || email || 'your email address'}
                  </span>
                  .
                </p>
                <p className="text-xs text-ink-muted leading-relaxed">
                  Click the link in your inbox (check spam or promotions too), then press the button
                  below to proceed to Sign In.
                </p>
              </div>

              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleVerifyCheck}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-royal text-white text-sm font-semibold hover:bg-royal-dark disabled:opacity-60 transition-colors"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {busy ? 'Checking...' : "I've verified my email — Go to Sign In"}
                </button>

                <button
                  type="button"
                  disabled={busy || resendCooldown > 0}
                  onClick={handleResend}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-sand bg-white text-sm font-semibold text-royal hover:border-royal disabled:opacity-50 transition-colors"
                >
                  <RefreshCw className="w-4 h-4" />
                  {resendCooldown > 0
                    ? `Resend link in ${resendCooldown}s`
                    : 'Resend verification email'}
                </button>
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={handleCancelVerify}
                className="text-xs font-medium text-ink-muted hover:text-crimson transition-colors underline underline-offset-4"
              >
                Use a different email
              </button>
            </div>
          )}

          {/* VIEW: FORGOT PASSWORD */}
          {authModalTab === 'forgot' && (
            <form onSubmit={handleForgotSubmit} className="space-y-4">
              <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                Enter the email address connected to your Franco Flow account and we&apos;ll send
                you a password reset link.
              </p>

              <label className="block space-y-1 text-xs font-semibold text-ink">
                Email Address
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-sand bg-cream/30 text-sm text-ink placeholder:text-ink-subtle focus:border-royal transition-colors"
                />
              </label>

              <button
                type="submit"
                disabled={busy}
                className="w-full px-4 py-2.5 rounded-xl bg-royal text-white text-sm font-semibold hover:bg-royal-dark disabled:opacity-60 transition-colors"
              >
                {busy ? 'Sending link...' : 'Send Reset Link'}
              </button>

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => switchTab('signin')}
                  className="text-xs font-semibold text-royal hover:text-crimson transition-colors"
                >
                  ← Back to Sign In
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
