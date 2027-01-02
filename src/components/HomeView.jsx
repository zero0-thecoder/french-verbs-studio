import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Languages,
  Lock,
  Maximize2,
  MessageCircle,
  ZoomIn,
} from 'lucide-react';
import { CrimsonWave, FrancoFlowSeal, InstagramIcon } from './BrandMark';
import { ResultLightbox } from './ResultLightbox';
import { useAuth } from '../context/AuthContext';
import { VERB_SECTIONS, TOTAL_VERBS_COUNT } from '../data/verbsData';
import { ALL_QUIZ_TOPICS } from '../data/quizzesData';
import {
  INSTRUCTOR_PROFILE,
  JOURNEY_STAGES,
  LIVE_CLASS_TRACKS,
  VERIFIED_RESULTS,
} from '../data/instructorProfile';

export function HomeView({ onNavigate, lessonStats, quizStats }) {
  const {
    user,
    profile,
    isAdmin,
    isPaid,
    isAccessExpired,
    masteredVerbs,
    completedLessons,
    openAuthModal,
  } = useAuth();

  const [activeResultIdx, setActiveResultIdx] = useState(0);
  const [lightboxIdx, setLightboxIdx] = useState(null);
  const [activeStageId, setActiveStageId] = useState(JOURNEY_STAGES[0].id);
  const [activeTrackId, setActiveTrackId] = useState(LIVE_CLASS_TRACKS[0].id);
  const [portraitFailed, setPortraitFailed] = useState(false);
  const [sheetFailedMap, setSheetFailedMap] = useState({});

  const activeResult = VERIFIED_RESULTS[activeResultIdx] || VERIFIED_RESULTS[0];
  const activeStage =
    JOURNEY_STAGES.find((s) => s.id === activeStageId) || JOURNEY_STAGES[0];
  const activeTrack =
    LIVE_CLASS_TRACKS.find((t) => t.id === activeTrackId) || LIVE_CLASS_TRACKS[0];

  const statusText = isAdmin
    ? 'Instructor Access'
    : isAccessExpired
      ? 'Access Expired'
      : isPaid
        ? 'Full Paid Access'
        : profile?.membershipStatus === 'pending'
          ? 'Approval Pending'
          : user
            ? 'Free Account'
            : 'Guest Preview';

  const scrollToSection = (sectionId) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const spaces = [
    {
      id: 'notes',
      title: 'Lesson Library & Paired Quizzes',
      kicker: 'Lesson-by-Lesson Study',
      description:
        'Work through focused French lessons and PDFs grouped by topic, each paired with its own interactive quiz right alongside. Free previews stay open; full library unlocks once approved.',
      meta: `${lessonStats.totalLessons || 0} lessons · ${lessonStats.freeCount || 0} free preview`,
      cta: 'Browse Lessons',
      icon: BookOpen,
    },
    {
      id: 'verbs',
      title: 'Verbs & Self-Study Studio',
      kicker: 'Open Reference',
      description:
        'Compare look-alike verbs side by side across 12 calm sections with full 9-tense conjugation windows, French pronunciation audio, and exam mistake cues.',
      meta: `${VERB_SECTIONS.length} sections · ${TOTAL_VERBS_COUNT} essential verbs · Audio enabled`,
      cta: 'Open Verb Studio',
      icon: Languages,
    },
    {
      id: 'quizzes',
      title: 'Quizzes & Score History',
      kicker: 'Self-Evaluation',
      description:
        'Test one verb section at a time or take mixed drills on tenses, prepositions, and CLB 7+ connectors. Every attempt is saved to your account.',
      meta: `${ALL_QUIZ_TOPICS.length} practice tracks · Section quizzes & tense drills`,
      cta: 'Start Practice',
      icon: ClipboardCheck,
    },
  ];

  return (
    <div className="ff-fade-in">
      {/* 1. Editorial Live-Instructor Hero Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 pb-8 sm:pb-10">
        <div className="relative rounded-2xl overflow-hidden bg-royal-dark text-white grid grid-cols-1 lg:grid-cols-12 items-stretch lg:min-h-[410px] lg:max-h-[440px]">
          {/* Seamlessly Blended Instructor Portrait (Right on desktop, compact crop on mobile) */}
          <div className="relative lg:col-span-5 lg:order-2 h-[260px] sm:h-[320px] lg:h-auto overflow-hidden bg-[#4f3826]">
            {!portraitFailed ? (
              <img
                src={INSTRUCTOR_PROFILE.portraitUrl}
                alt={INSTRUCTOR_PROFILE.portraitAlt}
                referrerPolicy="no-referrer"
                onError={() => setPortraitFailed(true)}
                className="w-full h-full object-cover object-[50%_12%] transition-transform duration-500 hover:scale-[1.03]"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-royal via-royal-dark to-ink flex items-center justify-center p-6">
                <FrancoFlowSeal className="w-28 h-28" />
              </div>
            )}

            {/* Wide feathered gradient dissolving portrait edge smoothly into royal-navy left column */}
            <div
              aria-hidden="true"
              className="hidden lg:block absolute inset-y-0 left-0 w-44 bg-gradient-to-r from-royal-dark via-royal-dark/70 to-transparent pointer-events-none"
            />
            <div
              aria-hidden="true"
              className="lg:hidden absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-royal-dark via-royal-dark/65 to-transparent pointer-events-none"
            />
            <div
              aria-hidden="true"
              className="hidden lg:block absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-royal-dark/65 to-transparent pointer-events-none"
            />
            <div
              aria-hidden="true"
              className="hidden lg:block absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-royal-dark/30 to-transparent pointer-events-none"
            />

            {/* Subtle Clickable Official Proof Chip */}
            <button
              onClick={() => setLightboxIdx(0)}
              className="group absolute bottom-3.5 right-3.5 sm:bottom-5 sm:right-5 text-left bg-white/95 backdrop-blur-sm text-ink rounded-xl px-3.5 py-2.5 border border-white/70 transition-transform duration-200 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-white"
              aria-label="Inspect verified TCF Canada score sheet"
            >
              <div className="flex items-center gap-3">
                <div>
                  <p className="text-[10px] font-medium text-ink-muted leading-none">
                    1st Attempt · Speaking
                  </p>
                  <p className="font-mono tabular-nums text-lg font-semibold text-ink leading-tight mt-0.5">
                    13 / 20
                  </p>
                </div>
                <span aria-hidden="true" className="h-7 w-px bg-sand" />
                <div>
                  <p className="text-[10px] font-medium text-ink-muted leading-none">
                    Listening C2
                  </p>
                  <p className="font-mono tabular-nums text-sm font-semibold text-crimson leading-tight mt-1">
                    699 / 699
                  </p>
                </div>
                <ZoomIn className="w-3.5 h-3.5 text-royal shrink-0 ml-0.5 transition-transform duration-200 group-hover:scale-110" />
              </div>
            </button>
          </div>

          {/* Left Copy Column */}
          <div className="relative z-10 lg:col-span-7 lg:order-1 px-7 py-8 sm:p-10 lg:py-11 lg:pl-12 lg:pr-6 flex flex-col justify-center space-y-5">
            <div className="flex items-center gap-3">
              <FrancoFlowSeal className="w-10 h-10 shrink-0 rounded-full bg-cream" />
              <div className="text-xs text-white/85 leading-snug">
                <span className="font-semibold text-white">Franco Flow</span>
                <span aria-hidden="true" className="mx-1.5 text-white/50">·</span>
                <a
                  href={INSTRUCTOR_PROFILE.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white underline underline-offset-4 transition-colors"
                >
                  {INSTRUCTOR_PROFILE.instagramHandle}
                </a>
                <span aria-hidden="true" className="mx-1.5 text-white/50">·</span>
                <span>Zero to CLB 7+</span>
              </div>
            </div>

            <div className="space-y-3">
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.95rem] font-semibold leading-[1.1] tracking-tight text-white">
                {INSTRUCTOR_PROFILE.headline}
              </h1>
              <CrimsonWave className="w-24 h-3" />
            </div>

            <p className="text-sm sm:text-base text-white/85 leading-relaxed max-w-xl">
              {INSTRUCTOR_PROFILE.summary}
            </p>

            {/* Primary CTA + Calm Secondary Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={INSTRUCTOR_PROFILE.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-cream text-royal-dark text-sm font-semibold hover:bg-white transition-colors whitespace-nowrap shrink-0"
              >
                <InstagramIcon className="w-4 h-4 text-crimson" />
                Message on Instagram
                <ArrowRight className="w-4 h-4" />
              </a>

              <button
                onClick={() => scrollToSection('results')}
                className="inline-flex items-center gap-1.5 px-5 py-3 rounded-lg border border-white/30 bg-white/10 text-white text-sm font-semibold hover:bg-white/20 transition-colors whitespace-nowrap shrink-0"
              >
                See Real Results
              </button>
            </div>

            <p className="text-xs text-white/75 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>Live cohorts &amp; 1-on-1 prep</span>
              <span aria-hidden="true" className="text-white/40">·</span>
              <button
                onClick={() => scrollToSection('live-classes')}
                className="underline underline-offset-4 text-white/90 hover:text-white transition-colors"
              >
                Compare class options
              </button>
              <span aria-hidden="true" className="text-white/40">·</span>
              <button
                onClick={() => onNavigate('verbs')}
                className="underline underline-offset-4 text-white/90 hover:text-white transition-colors"
              >
                Try the free Verb Studio
              </button>
            </p>
          </div>
        </div>
      </section>

      {/* 2. Account & Platform Readiness Strip (Full-Width Row Below Hero) */}
      <section className="border-y border-sand bg-cream-soft/75">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 grid grid-cols-2 lg:grid-cols-4 gap-6 items-center">
          <div>
            <p className="text-xs font-medium text-ink-muted">Your Current Access</p>
            <p
              className={`text-sm font-semibold mt-1 flex items-center gap-1.5 ${
                isPaid ? 'text-pine' : 'text-royal'
              }`}
            >
              {isPaid ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <Lock className="w-4 h-4 text-crimson shrink-0" />
              )}
              <span>{statusText}</span>
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-ink-muted">Verbs Mastered</p>
            <p className="font-mono tabular-nums text-xl font-semibold text-royal mt-0.5">
              {masteredVerbs.length} / {TOTAL_VERBS_COUNT}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-ink-muted">Quizzes &amp; Average</p>
            <p className="font-mono tabular-nums text-xl font-semibold text-royal mt-0.5">
              {quizStats.count > 0 ? `${quizStats.count} · ${quizStats.average}%` : '0 logged'}
            </p>
          </div>
          <div className="flex lg:justify-end">
            {!user ? (
              <button
                onClick={() => openAuthModal('signin')}
                className="text-xs font-semibold text-royal underline underline-offset-4 hover:text-crimson transition-colors text-left lg:text-right"
              >
                Sign in or create account to save scores &amp; unlock paid notes
              </button>
            ) : (
              <button
                onClick={() => onNavigate('notes')}
                className="text-xs font-semibold text-royal underline underline-offset-4 hover:text-crimson transition-colors"
              >
                {completedLessons.length} lessons completed · Continue →
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 3. Live Classes & Direct Enrollment (Promoted Right Below Hero!) */}
      <section id="live-classes" className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-14 scroll-mt-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
              Live Instruction · Direct Access
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-royal leading-tight">
              Join live classes built for CLB 7+ results.
            </h2>
          </div>

          <div
            className="inline-flex flex-wrap bg-cream-soft border border-sand p-1 rounded-lg self-start md:self-auto"
            role="tablist"
            aria-label="Live class formats"
          >
            {LIVE_CLASS_TRACKS.map((track) => {
              const active = activeTrack.id === track.id;
              return (
                <button
                  key={track.id}
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTrackId(track.id)}
                  className={`px-3.5 py-2 rounded-md text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-white text-royal border border-sand'
                      : 'text-ink-muted hover:text-royal'
                  }`}
                >
                  {track.tabLabel}
                </button>
              );
            })}
          </div>
        </div>

        <div
          key={activeTrack.id}
          className="bg-white border border-sand rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 ff-fade-in"
        >
          <div className="lg:col-span-7 p-7 sm:p-9 space-y-6">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-crimson">{activeTrack.kicker}</p>
              <h3 className="font-display text-2xl sm:text-3xl font-semibold text-royal">
                {activeTrack.title}
              </h3>
              <p className="text-sm sm:text-base text-ink-muted leading-relaxed">
                {activeTrack.summary}
              </p>
            </div>

            <ul className="space-y-3">
              {activeTrack.highlights.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-ink">
                  <Check className="w-4 h-4 text-pine shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <p className="text-xs sm:text-sm text-ink-muted pt-4 border-t border-sand">
              <strong className="font-semibold text-ink">Best suited for: </strong>
              {activeTrack.idealFor}
            </p>
          </div>

          <div className="lg:col-span-5 bg-royal-dark text-white p-7 sm:p-9 flex flex-col justify-between space-y-8">
            <div className="space-y-4">
              <MessageCircle className="w-7 h-7 text-white/90" />
              <div className="space-y-2">
                <h4 className="font-display text-2xl font-semibold leading-snug">
                  Reserve your spot or ask a quick question.
                </h4>
                <p className="text-sm text-white/80 leading-relaxed">
                  {activeTrack.ctaMessage}
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <a
                href={INSTRUCTOR_PROFILE.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-lg bg-cream text-royal-dark text-sm font-semibold hover:bg-white transition-colors"
              >
                <InstagramIcon className="w-4 h-4 text-crimson" />
                DM {INSTRUCTOR_PROFILE.instagramHandle}
                <ArrowRight className="w-4 h-4" />
              </a>
              <button
                onClick={() => (user ? onNavigate('notes') : openAuthModal('signin'))}
                className="w-full px-5 py-3 rounded-lg border border-white/25 text-white text-sm font-semibold hover:bg-white/10 transition-colors"
              >
                {user ? 'Open Study Notes & Access Status' : 'Sign In to Request Paid Notes'}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Verified Official TCF Canada Results Showcase (Immediate Proof Below Live Classes) */}
      <section id="results" className="border-y border-sand bg-cream-soft/60 py-14 sm:py-16 scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
                Verified Official Proof · TCF Canada
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-royal leading-tight">
                Real scores you can inspect up close.
              </h2>
              <p className="text-sm sm:text-base text-ink-muted leading-relaxed">
                Every strategy taught inside Franco Flow live classes comes directly from clearing
                TCF Canada at CLB 7+ across all four skills — including a 699/699 score in Listening.
              </p>
            </div>

            {/* Interactive Report Switcher */}
            <div
              className="inline-flex bg-white border border-sand p-1 rounded-lg self-start md:self-auto"
              role="tablist"
              aria-label="Select official TCF Canada result report"
            >
              {VERIFIED_RESULTS.map((res, idx) => {
                const active = activeResultIdx === idx;
                return (
                  <button
                    key={res.id}
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveResultIdx(idx)}
                    className={`px-4 py-2 rounded-md text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'bg-royal text-white'
                        : 'text-ink-muted hover:text-royal'
                    }`}
                  >
                    {res.shortTab}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            {/* Animated Score Breakdown (Left) */}
            <div className="lg:col-span-6 bg-white border border-sand rounded-2xl p-6 sm:p-8 flex flex-col justify-between space-y-6">
              <div className="space-y-2">
                <p className="text-xs font-medium text-ink-muted">
                  {activeResult.label}
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  <span className="font-mono tabular-nums text-pine font-semibold">
                    {activeResult.clbRange}
                  </span>
                </p>
                <h3 className="font-display text-2xl font-semibold text-royal">
                  {activeResult.headlineScore}
                </h3>
                <p className="text-sm text-ink-muted leading-relaxed">
                  {activeResult.summary}
                </p>
              </div>

              <div className="space-y-5 divide-y divide-sand/60">
                {activeResult.modules.map((mod) => {
                  const ratio = Math.max(0.05, Math.min(1, mod.raw / mod.max));
                  const isTop = mod.clb === 'CLB 10';
                  return (
                    <div key={mod.code} className="pt-4 first:pt-0 space-y-2">
                      <div className="flex items-baseline justify-between gap-4">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-ink truncate">
                            {mod.name}{' '}
                            <span className="font-normal text-ink-muted">({mod.english})</span>
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 font-mono tabular-nums text-xs sm:text-sm">
                          <span className="font-semibold text-royal">{mod.displayScore}</span>
                          <span aria-hidden="true" className="text-sand-strong">·</span>
                          <span className="font-semibold text-ink">{mod.cefr}</span>
                          <span aria-hidden="true" className="text-sand-strong">·</span>
                          <span className={isTop ? 'font-semibold text-pine' : 'font-semibold text-crimson'}>
                            {mod.clb}
                          </span>
                        </div>
                      </div>

                      {/* Compositor-only animated score bar */}
                      <div className="h-2 w-full rounded-full bg-cream-deep overflow-hidden">
                        <div
                          className={`h-full rounded-full origin-left transition-transform duration-300 ${
                            isTop ? 'bg-pine' : 'bg-royal'
                          }`}
                          style={{ transform: `scaleX(${ratio})` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <p className="text-[11px] text-ink-subtle pt-2 border-t border-sand">
                CLB levels mapped using official IRCC TCF Canada score equivalencies.
              </p>
            </div>

            {/* Interactive Official Result Sheet Plate (Right) */}
            <div className="lg:col-span-6 flex flex-col justify-between bg-white border border-sand rounded-2xl p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-medium text-ink-muted">
                  Official Result Sheet · Click to zoom
                </p>
                <button
                  onClick={() => setLightboxIdx(activeResultIdx)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-royal hover:text-crimson transition-colors whitespace-nowrap shrink-0"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  Open Full Screen
                </button>
              </div>

              <button
                onClick={() => setLightboxIdx(activeResultIdx)}
                className="group relative w-full flex-1 flex items-center justify-center bg-cream-soft/50 rounded-xl p-3 sm:p-4 overflow-hidden cursor-zoom-in"
                aria-label={`Zoom into ${activeResult.label}`}
              >
                {!sheetFailedMap[activeResult.id] ? (
                  <img
                    src={activeResult.imageUrl}
                    alt={activeResult.imageAlt}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setSheetFailedMap((prev) => ({ ...prev, [activeResult.id]: true }))
                    }
                    className="w-full max-h-[340px] object-contain rounded-lg transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="py-16 text-center space-y-2">
                    <p className="font-display text-xl text-royal">{activeResult.headlineScore}</p>
                    <p className="text-xs text-ink-muted">{activeResult.label}</p>
                  </div>
                )}

                <div className="absolute bottom-3 right-3 bg-royal/90 text-white px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 opacity-95 group-hover:bg-royal transition-colors">
                  <ZoomIn className="w-3.5 h-3.5" />
                  Inspect
                </div>
              </button>

              <div className="flex items-center justify-between gap-4 text-xs text-ink-muted pt-1">
                <span>Showing Report {activeResultIdx + 1} of {VERIFIED_RESULTS.length}</span>
                <button
                  onClick={() =>
                    setActiveResultIdx((activeResultIdx + 1) % VERIFIED_RESULTS.length)
                  }
                  className="font-semibold text-royal hover:text-crimson transition-colors whitespace-nowrap shrink-0"
                >
                  View Report {((activeResultIdx + 1) % VERIFIED_RESULTS.length) + 1} →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Interactive ~3-Month Journey to CLB 7+ */}
      <section id="journey" className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-16 scroll-mt-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Clean Editorial Milestone Summary Card (Left — no repeated tiny photo) */}
          <div className="lg:col-span-5">
            <div className="bg-white border border-sand rounded-2xl p-7 sm:p-8 space-y-6">
              <div className="flex items-center gap-4">
                <FrancoFlowSeal className="w-16 h-16 shrink-0" />
                <div className="min-w-0 space-y-1">
                  <p className="text-xs font-medium text-ink-muted">
                    First-Attempt Outcome
                  </p>
                  <p className="font-display text-2xl font-semibold text-royal leading-snug">
                    Zero to CLB 7+ in ~3 Months
                  </p>
                </div>
              </div>

              <p className="text-sm text-ink-muted leading-relaxed">
                Focused daily structure beats endless textbook grinding. Every weekly milestone
                inside our live batches maps directly to the routine that worked on exam day.
              </p>

              <div className="grid grid-cols-2 gap-4 pt-5 border-t border-sand">
                <div>
                  <p className="text-[11px] font-medium text-ink-muted">Preparation</p>
                  <p className="font-mono tabular-nums text-xl font-semibold text-royal mt-0.5">
                    ~3 months
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-ink-muted">Outcome</p>
                  <p className="font-mono tabular-nums text-xl font-semibold text-pine mt-0.5">
                    1st attempt
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-ink-muted">Peak Listening</p>
                  <p className="font-mono tabular-nums text-xl font-semibold text-royal mt-0.5">
                    699 / 699
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-ink-muted">All 4 Modules</p>
                  <p className="font-mono tabular-nums text-xl font-semibold text-crimson mt-0.5">
                    CLB 7+
                  </p>
                </div>
              </div>

              <button
                onClick={() => setLightboxIdx(0)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-sand bg-cream-soft/70 text-xs font-semibold text-royal hover:border-royal transition-colors"
              >
                <ZoomIn className="w-3.5 h-3.5" />
                Inspect Official TCF Score Reports
              </button>
            </div>
          </div>

          {/* Interactive Roadmap Explorer (Right) */}
          <div className="lg:col-span-7 space-y-7">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
                My Journey &amp; Method
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-royal leading-tight">
                How I reached CLB 7+ on my first attempt — and how we replicate it together.
              </h2>
              <p className="text-sm sm:text-base text-ink-muted leading-relaxed">
                Passing TCF Canada does not require years of passive grammar study. I prepared
                with focused structure for around three months to hit my immigration goal, and
                built Franco Flow so you can follow that exact roadmap with live guidance.
              </p>
            </div>

            {/* Clickable 4-Step Phase Bar */}
            <div
              className="grid grid-cols-2 sm:grid-cols-4 gap-2"
              role="tablist"
              aria-label="3-month preparation roadmap"
            >
              {JOURNEY_STAGES.map((stage) => {
                const active = activeStage.id === stage.id;
                return (
                  <button
                    key={stage.id}
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveStageId(stage.id)}
                    className={`text-left px-3.5 py-3 rounded-xl border transition-colors ${
                      active
                        ? 'bg-royal text-white border-royal'
                        : 'bg-white text-ink border-sand hover:border-royal'
                    }`}
                  >
                    <p
                      className={`font-mono tabular-nums text-[11px] ${
                        active ? 'text-white/75' : 'text-ink-subtle'
                      }`}
                    >
                      {stage.step} · {stage.phase}
                    </p>
                    <p className="text-xs font-semibold mt-1 truncate">{stage.target}</p>
                  </button>
                );
              })}
            </div>

            {/* Active Phase Detail Surface */}
            <div
              key={activeStage.id}
              className="bg-white border border-sand rounded-2xl p-6 sm:p-7 space-y-5 ff-fade-in"
            >
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-crimson font-mono tabular-nums">
                  Stage {activeStage.step} · {activeStage.phase} · {activeStage.target}
                </p>
                <h3 className="font-display text-2xl font-semibold text-royal">
                  {activeStage.title}
                </h3>
              </div>

              <p className="text-sm sm:text-base text-ink leading-relaxed">
                {activeStage.summary}
              </p>

              <p className="text-xs sm:text-sm text-ink-muted pt-3 border-t border-sand">
                <strong className="font-semibold text-royal">Live class focus: </strong>
                {activeStage.liveFocus}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <button
                  onClick={() =>
                    activeStage.scrollTo
                      ? scrollToSection(activeStage.scrollTo)
                      : onNavigate(activeStage.targetView)
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-royal text-white text-sm font-semibold hover:bg-royal-dark transition-colors whitespace-nowrap shrink-0"
                >
                  {activeStage.ctaLabel}
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href={INSTRUCTOR_PROFILE.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-semibold text-royal hover:text-crimson underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
                >
                  Ask about live batches
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Three Self-Study Workspaces (Quick Portal for Returning Students) */}
      <section className="border-t border-sand bg-cream-soft/45 py-14 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-9 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
              Online Student Portal
            </p>
            <h2 className="font-display text-3xl font-semibold text-royal">
              Everything your cohort needs between live classes.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {spaces.map((space, idx) => {
              const Icon = space.icon;
              return (
                <div
                  key={space.id}
                  className="bg-white border border-sand rounded-xl p-7 flex flex-col justify-between space-y-6 hover:border-royal transition-colors"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="font-mono tabular-nums text-xs text-ink-muted">
                        0{idx + 1}. {space.kicker}
                      </span>
                      <Icon className="w-5 h-5 text-royal" />
                    </div>
                    <h3 className="font-display text-2xl font-semibold text-royal leading-snug">
                      {space.title}
                    </h3>
                    <p className="text-sm text-ink-muted leading-relaxed">{space.description}</p>
                  </div>

                  <div className="pt-4 border-t border-sand space-y-4">
                    <p className="text-xs text-ink-subtle font-medium">{space.meta}</p>
                    <button
                      onClick={() => onNavigate(space.id)}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-royal hover:text-crimson transition-colors"
                    >
                      {space.cta}
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-sand bg-cream">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-ink-muted">
          <p>Franco Flow · Institut de Français · TCF Canada CLB 7+ Preparation</p>
          <div className="flex items-center gap-6">
            <a
              href={INSTRUCTOR_PROFILE.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-royal transition-colors font-medium"
            >
              {INSTRUCTOR_PROFILE.instagramHandle}
            </a>
            <button onClick={() => onNavigate('notes')} className="hover:text-royal transition-colors">
              Notes
            </button>
            <button onClick={() => onNavigate('verbs')} className="hover:text-royal transition-colors">
              Verbs
            </button>
            <button onClick={() => onNavigate('quizzes')} className="hover:text-royal transition-colors">
              Quizzes
            </button>
          </div>
        </div>
      </footer>

      {/* Interactive Result Proof Lightbox */}
      {lightboxIdx !== null && (
        <ResultLightbox
          results={VERIFIED_RESULTS}
          activeIndex={lightboxIdx}
          onChangeIndex={setLightboxIdx}
          onClose={() => setLightboxIdx(null)}
        />
      )}
    </div>
  );
}
