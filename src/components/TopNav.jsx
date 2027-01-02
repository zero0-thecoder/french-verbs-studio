import React, { useEffect, useRef, useState } from 'react';
import { Menu, X, LogOut, UserCheck, Clock, Shield, Moon, Sun } from 'lucide-react';
import { FrancoFlowSeal } from './BrandMark';
import { useAuth } from '../context/AuthContext';

export function TopNav({ activeView, onNavigate }) {
  const {
    user,
    profile,
    isAdmin,
    isPaid,
    isAccessExpired,
    accessExpiresAtMs,
    openAuthModal,
    signOutUser,
    authReady,
  } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [isDark, setIsDark] = useState(() => {
    try {
      return document.documentElement.classList.contains('dark');
    } catch {
      return false;
    }
  });
  const accountRef = useRef(null);

  const toggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle('dark', next);
      try {
        localStorage.setItem('ff_theme', next ? 'dark' : 'light');
      } catch {
        // Ignore storage errors in restricted contexts
      }
      return next;
    });
  };

  useEffect(() => {
    const onDocClick = (e) => {
      if (accountRef.current && !accountRef.current.contains(e.target)) {
        setAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const navItems = [
    { id: 'home', label: 'Home' },
    { id: 'notes', label: 'Notes' },
    { id: 'verbs', label: 'Verbs' },
    { id: 'quizzes', label: 'Quizzes' },
    ...(isAdmin ? [{ id: 'instructor', label: 'Instructor' }] : []),
  ];

  const handleNav = (id) => {
    onNavigate(id);
    setMenuOpen(false);
    setAccountOpen(false);
  };

  const membershipLabel = isAdmin
    ? 'Instructor'
    : isAccessExpired
      ? 'Access Expired'
      : isPaid
        ? 'Paid Access'
        : profile?.membershipStatus === 'pending'
          ? 'Pending Approval'
          : 'Free Account';

  const expiryLabel =
    !isAdmin && accessExpiresAtMs
      ? new Date(accessExpiresAtMs).toLocaleDateString('en-CA', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
      : '';

  const initials = (profile?.displayName || user?.displayName || user?.email || 'FF')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 bg-cream/95 backdrop-blur border-b border-sand">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand wordmark + logo */}
        <button
          onClick={() => handleNav('home')}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-left"
          aria-label="Franco Flow Home"
        >
          <FrancoFlowSeal className="w-9 h-9" />
          <span className="font-display text-xl font-bold tracking-tight text-royal">
            Franco <em className="italic font-semibold">Flow</em>
          </span>
        </button>

        {/* Zone 2: Clean single-line text nav links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary">
          {navItems.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active ? 'text-royal font-semibold' : 'text-ink-muted hover:text-royal'
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute left-0 right-0 -bottom-0.5 h-0.5 rounded-full bg-crimson transition-transform origin-left duration-150 ${
                    active ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Theme toggle + primary action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to night mode'}
            title={isDark ? 'Light mode' : 'Night mode'}
            className="p-2 rounded-lg border border-sand bg-white text-royal hover:border-royal transition-colors shrink-0"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {!authReady ? (
            <div className="w-20 h-9 rounded-lg bg-cream-deep animate-pulse" />
          ) : user ? (
            <div className="relative" ref={accountRef}>
              <button
                onClick={() => setAccountOpen((o) => !o)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-sand bg-white hover:border-royal transition-colors text-sm font-medium text-ink whitespace-nowrap shrink-0"
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="w-6 h-6 rounded-full object-cover"
                  />
                ) : (
                  <span className="w-6 h-6 rounded-full bg-royal text-white text-[11px] font-semibold flex items-center justify-center">
                    {initials}
                  </span>
                )}
                <span className="hidden sm:inline max-w-[120px] truncate">
                  {profile?.displayName || user.displayName || 'Account'}
                </span>
              </button>

              {accountOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white border border-sand rounded-xl shadow-lg p-4 space-y-3 ff-fade-in">
                  <div className="space-y-0.5 pb-3 border-b border-sand">
                    <p className="text-sm font-semibold text-ink truncate">
                      {profile?.displayName || user.displayName}
                    </p>
                    <p className="text-xs text-ink-muted truncate">{user.email}</p>
                    <div className="pt-1.5 flex items-center gap-1.5 text-xs font-medium text-royal">
                      {isAdmin ? (
                        <Shield className="w-3.5 h-3.5 text-royal" />
                      ) : isPaid ? (
                        <UserCheck className="w-3.5 h-3.5 text-pine" />
                      ) : (
                        <Clock className="w-3.5 h-3.5 text-ink-muted" />
                      )}
                      <span
                        className={
                          isAccessExpired && !isAdmin
                            ? 'text-crimson'
                            : isPaid && !isAdmin
                              ? 'text-pine'
                              : profile?.membershipStatus === 'pending'
                                ? 'text-crimson'
                                : 'text-ink-muted'
                        }
                      >
                        {membershipLabel}
                      </span>
                      {profile?.batchName && (
                        <>
                          <span aria-hidden="true" className="text-sand-strong">
                            ·
                          </span>
                          <span className="text-ink-muted truncate">{profile.batchName}</span>
                        </>
                      )}
                    </div>
                    {expiryLabel && (
                      <p className="text-[11px] font-mono tabular-nums text-ink-subtle pt-0.5">
                        {isAccessExpired ? `Ended ${expiryLabel}` : `Access ends ${expiryLabel}`}
                      </p>
                    )}
                  </div>
                  {isAdmin && (
                    <button
                      onClick={() => handleNav('instructor')}
                      className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-royal hover:bg-royal-soft transition-colors"
                    >
                      Open Instructor Panel
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setAccountOpen(false);
                      signOutUser();
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-ink-muted hover:bg-cream-soft hover:text-crimson transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={() => openAuthModal('signin')}
              className="px-4 py-2 rounded-lg bg-royal text-white text-sm font-semibold hover:bg-royal-dark transition-colors whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
          )}

          {/* Mobile menu toggle */}
          <button
            onClick={() => setMenuOpen((o) => !o)}
            className="md:hidden p-2 rounded-lg text-royal hover:bg-cream-soft transition-colors"
            aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile slide-down nav */}
      {menuOpen && (
        <div className="md:hidden border-t border-sand bg-white px-4 py-3 space-y-1 ff-fade-in">
          {navItems.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active ? 'bg-royal-soft text-royal font-semibold' : 'text-ink hover:bg-cream-soft'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      )}
    </header>
  );
}
