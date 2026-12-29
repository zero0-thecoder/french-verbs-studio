export const INSTRUCTOR_PROFILE = {
  brand: 'Franco Flow',
  instagramHandle: '@francoflow.ca',
  instagramUrl: 'https://instagram.com/francoflow.ca/',
  portraitUrl: '/assets/aistudio/instructor_headshot.jpg',
  portraitAlt:
    'Franco Flow instructor in a black suit, black turban, and crimson tie standing against a warm architectural wood wall',
  headline: 'Learn French live from zero to CLB 7+',
  summary:
    'Train directly in live classes with an instructor who sat his first TCF Canada exam after roughly 3 months of focused preparation and cleared every section at CLB 7+ for Canadian immigration.',
};

// Official IRCC TCF Canada NCLC/CLB equivalencies:
// CO (/699): 549-699 = CLB 10
// CE (/699): 549-699 = CLB 10 | 524-548 = CLB 9 | 499-523 = CLB 8
// EO (/20):  16-20 = CLB 10 | 14-15 = CLB 9 | 12-13 = CLB 8 | 10-11 = CLB 7
// EE (/20):  16-20 = CLB 10 | 14-15 = CLB 9 | 12-13 = CLB 8 | 10-11 = CLB 7
export const VERIFIED_RESULTS = [
  {
    id: 'result-clb8',
    shortTab: 'CLB 8–10 Report',
    label: 'Official TCF Canada Result · Report 01',
    headlineScore: '699 / 699 Listening · 13 / 20 Speaking',
    summary:
      'Every single module cleared CLB 8 or higher, capped by a perfect 699/699 score in Listening (Compréhension orale).',
    clbRange: 'CLB 8 – 10',
    imageUrl: '/assets/aistudio/tcf_ahmd_b2a49d20.jpeg',
    imageAlt:
      'Official TCF Canada result sheet showing Compréhension orale 699/699 C2, Compréhension écrite 518/699 C1, Expression orale 13/20 B2, Expression écrite 12/20 B2',
    modules: [
      {
        code: 'CO',
        name: 'Compréhension orale',
        english: 'Listening',
        raw: 699,
        max: 699,
        displayScore: '699 / 699',
        cefr: 'C2',
        clb: 'CLB 10',
      },
      {
        code: 'CE',
        name: 'Compréhension écrite',
        english: 'Reading',
        raw: 518,
        max: 699,
        displayScore: '518 / 699',
        cefr: 'C1',
        clb: 'CLB 8',
      },
      {
        code: 'EO',
        name: 'Expression orale',
        english: 'Speaking',
        raw: 13,
        max: 20,
        displayScore: '13 / 20',
        cefr: 'B2',
        clb: 'CLB 8',
      },
      {
        code: 'EE',
        name: 'Expression écrite',
        english: 'Writing',
        raw: 12,
        max: 20,
        displayScore: '12 / 20',
        cefr: 'B2',
        clb: 'CLB 8',
      },
    ],
  },
  {
    id: 'result-clb7',
    shortTab: 'CLB 7–10 Report',
    label: 'Official TCF Canada Result · Report 02',
    headlineScore: '690 / 699 Listening · 603 / 699 Reading',
    summary:
      'Dual C2 scores in Listening and Reading paired with solid B2 scores in both Speaking and Writing — clearing CLB 7+ across all four skills.',
    clbRange: 'CLB 7 – 10',
    imageUrl: '/assets/aistudio/tcf_nepal_ec9b6005.jpeg',
    imageAlt:
      'Official TCF Canada result sheet showing Compréhension orale 690/699 C2, Compréhension écrite 603/699 C2, Expression orale 11/20 B2, Expression écrite 10/20 B2',
    modules: [
      {
        code: 'CO',
        name: 'Compréhension orale',
        english: 'Listening',
        raw: 690,
        max: 699,
        displayScore: '690 / 699',
        cefr: 'C2',
        clb: 'CLB 10',
      },
      {
        code: 'CE',
        name: 'Compréhension écrite',
        english: 'Reading',
        raw: 603,
        max: 699,
        displayScore: '603 / 699',
        cefr: 'C2',
        clb: 'CLB 10',
      },
      {
        code: 'EO',
        name: 'Expression orale',
        english: 'Speaking',
        raw: 11,
        max: 20,
        displayScore: '11 / 20',
        cefr: 'B2',
        clb: 'CLB 7',
      },
      {
        code: 'EE',
        name: 'Expression écrite',
        english: 'Writing',
        raw: 10,
        max: 20,
        displayScore: '10 / 20',
        cefr: 'B2',
        clb: 'CLB 7',
      },
    ],
  },
];

export const JOURNEY_STAGES = [
  {
    id: 'month-1',
    step: '01',
    phase: 'Month 1',
    title: 'Core Foundations & Daily Speech',
    target: 'Zero → A2',
    summary:
      'Instead of memorizing random textbook lists, we lock down high-frequency verbs, sound patterns, and present/past/near-future structures you actually use on exam day.',
    liveFocus: 'Pronunciation habits, core sentence rhythm, and everyday speaking prompts.',
    ctaLabel: 'Open Verb Studio',
    targetView: 'verbs',
  },
  {
    id: 'month-2',
    step: '02',
    phase: 'Month 2',
    title: 'Structure, Listening & Active Writing',
    target: 'A2 → B1',
    summary:
      'We build real TCF comprehension speed through daily audio shadowing, preposition drills, and structured Task 1–2 writing templates with direct line-by-line corrections.',
    liveFocus: 'Passé composé vs. imparfait, look-alike verbs, and clear paragraph flow.',
    ctaLabel: 'Browse Study Notes',
    targetView: 'notes',
  },
  {
    id: 'month-3',
    step: '03',
    phase: 'Month 3',
    title: 'Exam Simulation & B2 Argumentation',
    target: 'B1 → CLB 7+',
    summary:
      'Timed mock speaking interviews (Tasks 1, 2 & 3), persuasive connectors, subjunctive triggers, and strict error elimination so your exam feels familiar before you sit down.',
    liveFocus: 'Full TCF Canada mock runs, hesitation control, and Task 3 essay structure.',
    ctaLabel: 'Practice Section Quizzes',
    targetView: 'quizzes',
  },
  {
    id: 'exam-day',
    step: '04',
    phase: 'Exam Day',
    title: 'First Attempt Passed at CLB 7+',
    target: 'PR Goal Unlocked',
    summary:
      'Walking into the test center after roughly 3 months of structured prep produced verified CLB 7+ scores across every section — turning Express Entry French points into reality.',
    liveFocus: 'Calm pacing, clear time management, and repeatable strategies for every task.',
    ctaLabel: 'Inspect Official Results',
    scrollTo: 'results',
  },
];

export const LIVE_CLASS_TRACKS = [
  {
    id: 'cohort',
    tabLabel: 'Small-Group Live Cohort',
    kicker: 'Most Structured Path',
    title: 'Interactive Small-Group TCF Classes',
    summary:
      'Learn alongside committed Canadian PR candidates in focused live sessions where everyone speaks, gets corrected on the spot, and follows the exact weekly Franco Flow notes.',
    highlights: [
      'Direct live teaching from zero foundations to CLB 7+ strategy',
      'Paired with full access to Franco Flow weekly notes and grammar guides',
      'Guided speaking drills for TCF Canada Tasks 1, 2, and 3',
      'Structured pacing modeled on the ~3-month exam preparation roadmap',
    ],
    idealFor: 'Beginners or A1–B1 learners who want accountability, live speaking time, and a clear weekly plan.',
    ctaMessage: 'Ask about the next batch schedule & seat availability on Instagram.',
  },
  {
    id: 'one-on-one',
    tabLabel: '1-on-1 Coaching',
    kicker: 'Personalized Pace',
    title: 'Private 1-on-1 Exam Mentorship',
    summary:
      'Tailored schedules and custom correction plans built entirely around your current French level, work hours, and target TCF Canada test date.',
    highlights: [
      'Flexible live class timings designed for working professionals',
      'Focused elimination of your specific grammar and pronunciation gaps',
      'Realistic mock speaking exams scored against B2/CLB 7+ rubrics',
      'Direct feedback on your Expression Écrite Tasks 1, 2, and 3',
    ],
    idealFor: 'Busy professionals or retakers pushing specifically from CLB 5–6 into CLB 7+.',
    ctaMessage: 'Send your current level and target exam date via Instagram DM.',
  },
  {
    id: 'clinics',
    tabLabel: 'Speaking & Writing Clinics',
    kicker: 'Exam Polish',
    title: 'Targeted Speaking & Writing Feedback',
    summary:
      'Short, high-impact evaluation sessions centered purely on the two modules where candidates lose the most CLB points: Expression Orale and Expression Écrite.',
    highlights: [
      'Line-by-line essay corrections with B2 connector & subjunctive upgrades',
      'Live roleplay practice for Task 2 (information gathering) & Task 3 (argumentation)',
      'Actionable scoring notes showing exactly what separates 9/20 from 12–13/20',
      'Seamless follow-up drills inside Franco Flow Quizzes & Verb Studio',
    ],
    idealFor: 'Self-study students preparing for an upcoming test date who need honest instructor scoring.',
    ctaMessage: 'Message on Instagram to book a speaking or writing evaluation slot.',
  },
];
