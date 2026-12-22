import React, { useState, useMemo } from 'react';
import {
  Volume2,
  Search,
  BookOpen,
  Brain,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  RotateCcw,
  Layers,
  ChevronRight,
  Award,
  XCircle
} from 'lucide-react';

// Helper for French TTS pronunciation using Web Speech API
const speakFrench = (text) => {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'fr-FR';
    utterance.rate = 0.88; // Slightly slower for A1 learners
    window.speechSynthesis.speak(utterance);
  } catch (e) {
    // Gracefully ignore speech errors in unsupported environments
  }
};

// 8 Rich Look-Alike / Similar-Task Verb Groups
const LOOK_ALIKE_GROUPS = [
  {
    id: 'sleep',
    title: 'Sleep & Bedtime',
    subtitle: '4 closely related verbs learners mix up constantly',
    category: 'Daily Routine & Sleep',
    summary: 'Follow the timeline: get into bed (se coucher) → drift off (s’endormir) → be asleep (dormir).',
    verbs: [
      {
        infinitive: 'se coucher',
        english: 'to go to bed / lie down',
        auxiliary: 'être',
        group: 'Pronominal (-er)',
        conjugation: { je: 'me couche', tu: 'te couches', il: 'se couche', nous: 'nous couchons', vous: 'vous couchez', ils: 'se couchent' },
        exampleFr: 'En général, je me couche à 22h30 pour lire un peu.',
        exampleEn: 'Usually, I go to bed at 10:30 PM to read a little.',
        wrong: 'Je dors à 22h30.',
        right: 'Je me couche à 22h30.',
        why: 'Use « se coucher » for the physical action of getting into bed—not « dormir » (which means actually being asleep).'
      },
      {
        infinitive: "s'endormir",
        english: 'to fall asleep',
        auxiliary: 'être',
        group: 'Pronominal (-ir)',
        conjugation: { je: "m'endors", tu: "t'endors", il: "s'endort", nous: 'nous endormons', vous: 'vous endormez', ils: "s'endorment" },
        exampleFr: "Je suis fatigué, donc je m'endors très vite ce soir.",
        exampleEn: 'I am tired, so I am falling asleep very quickly tonight.',
        wrong: 'Je dors vite.',
        right: "Je m'endors vite.",
        why: '« S’endormir » captures the transition moment from awake to asleep. « Dormir » is the ongoing state.'
      },
      {
        infinitive: 'dormir',
        english: 'to sleep (be asleep)',
        auxiliary: 'avoir',
        group: 'Irregular (-ir)',
        conjugation: { je: 'dors', tu: 'dors', il: 'dort', nous: 'dormons', vous: 'dormez', ils: 'dorment' },
        exampleFr: 'Je dors huit heures par nuit pendant la semaine.',
        exampleEn: 'I sleep eight hours a night during the week.',
        wrong: 'Je me suis dormi.',
        right: "J'ai bien dormi.",
        why: '« Dormir » is NOT reflexive and uses « avoir » in the past tense (passé composé).'
      },
      {
        infinitive: 'endormir',
        english: 'to put someone to sleep / bore',
        auxiliary: 'avoir',
        group: 'Irregular (-ir)',
        conjugation: { je: 'endors', tu: 'endors', il: 'endort', nous: 'endormons', vous: 'endormez', ils: 'endorment' },
        exampleFr: 'Cette histoire endort mon petit frère en cinq minutes.',
        exampleEn: 'This story puts my little brother to sleep in five minutes.',
        wrong: "J'endors à minuit.",
        right: "Je m'endors à minuit.",
        why: 'Without « se », « endormir » means putting someone ELSE to sleep (or boring them!).'
      }
    ]
  },
  {
    id: 'knowing',
    title: 'Knowing: Savoir vs. Connaître',
    subtitle: 'Facts & skills vs. people, places & familiarity',
    category: 'Communication & Thinking',
    summary: 'Rule of thumb: If a verb or « que » follows, use SAVOIR. If a person or place follows, use CONNAÎTRE.',
    verbs: [
      {
        infinitive: 'savoir',
        english: 'to know (a fact, how to do something)',
        auxiliary: 'avoir',
        group: 'Essential Irregular',
        conjugation: { je: 'sais', tu: 'sais', il: 'sait', nous: 'savons', vous: 'savez', ils: 'savent' },
        exampleFr: 'Est-ce que vous savez où est la gare centrale ?',
        exampleEn: 'Do you know where the central station is?',
        wrong: 'Je connais parler français.',
        right: 'Je sais parler français.',
        why: 'Always use « savoir » + infinitive for skills (knowing how to swim, drive, speak).'
      },
      {
        infinitive: 'connaître',
        english: 'to know (be familiar with a person/place)',
        auxiliary: 'avoir',
        group: 'Essential Irregular',
        conjugation: { je: 'connais', tu: 'connais', il: 'connaît', nous: 'connaissons', vous: 'connaissez', ils: 'connaissent' },
        exampleFr: 'Je connais très bien Montréal et ses quartiers.',
        exampleEn: 'I know Montreal and its neighborhoods very well.',
        wrong: 'Je sais bien ton ami.',
        right: 'Je connais bien ton ami.',
        why: 'Always use « connaître » + direct noun (person, city, restaurant, movie).'
      }
    ]
  },
  {
    id: 'speaking',
    title: 'Speaking & Telling',
    subtitle: 'parler vs. dire vs. raconter',
    category: 'Communication & Thinking',
    summary: 'Speak a language/to someone (parler) • say a specific word/fact (dire) • tell a story/event (raconter).',
    verbs: [
      {
        infinitive: 'parler',
        english: 'to speak / to talk',
        auxiliary: 'avoir',
        group: 'Regular (-er)',
        conjugation: { je: 'parle', tu: 'parles', il: 'parle', nous: 'parlons', vous: 'parlez', ils: 'parlent' },
        exampleFr: 'Je parle français avec mes collègues tous les jours.',
        exampleEn: 'I speak French with my colleagues every day.',
        wrong: 'Je dis français.',
        right: 'Je parle français.',
        why: 'Use « parler » for languages and the general act of conversing (parler à / parler de).'
      },
      {
        infinitive: 'dire',
        english: 'to say / to tell (short info)',
        auxiliary: 'avoir',
        group: 'Essential Irregular',
        conjugation: { je: 'dis', tu: 'dis', il: 'dit', nous: 'disons', vous: 'dites', ils: 'disent' },
        exampleFr: 'Il dit que le cours commence à 18h00.',
        exampleEn: 'He says that the class starts at 6:00 PM.',
        wrong: 'Il parle que le cours commence.',
        right: 'Il dit que le cours commence.',
        why: 'Use « dire » (never « parler ») before « que » or a specific quoted message. Watch « vous dites »!'
      },
      {
        infinitive: 'raconter',
        english: 'to tell (a story, trip, or event)',
        auxiliary: 'avoir',
        group: 'Regular (-er)',
        conjugation: { je: 'raconte', tu: 'racontes', il: 'raconte', nous: 'racontons', vous: 'racontez', ils: 'racontent' },
        exampleFr: 'Elle raconte son voyage au Canada à ses amis.',
        exampleEn: 'She is telling her friends about her trip to Canada.',
        wrong: 'Elle dit son voyage.',
        right: 'Elle raconte son voyage.',
        why: 'For narratives, jokes, or recounting experiences (TCF Task 2!), use « raconter ».'
      }
    ]
  },
  {
    id: 'bringing',
    title: 'Bringing & Taking',
    subtitle: 'apporter / amener / emporter / emmener',
    category: 'Action & Movement',
    summary: 'Two questions solve all 4 verbs: Person (mener) or Thing (porter)? Here (a-) or Away (em-)?',
    verbs: [
      {
        infinitive: 'apporter',
        english: 'to bring (a thing / object here)',
        auxiliary: 'avoir',
        group: 'Regular (-er)',
        conjugation: { je: 'apporte', tu: 'apportes', il: 'apporte', nous: 'apportons', vous: 'apportez', ils: 'apportent' },
        exampleFr: "J'apporte mon passeport et les documents à l'entretien.",
        exampleEn: 'I am bringing my passport and documents to the interview.',
        wrong: "J'apporte mon ami à la fête.",
        right: "J'amène mon ami à la fête.",
        why: '« Porter » means to carry—you carry objects, not people! Use « apporter » for things.'
      },
      {
        infinitive: 'amener',
        english: 'to bring (a person here)',
        auxiliary: 'avoir',
        group: 'Stem-changing (-er)',
        conjugation: { je: 'amène', tu: 'amènes', il: 'amène', nous: 'amenons', vous: 'amenez', ils: 'amènent' },
        exampleFr: 'Tu amènes ta sœur au dîner ce soir ?',
        exampleEn: 'Are you bringing your sister to dinner tonight?',
        wrong: "J'amène un gâteau.",
        right: "J'apporte un gâteau.",
        why: 'Use « amener » for people or pets coming toward the speaker/destination.'
      },
      {
        infinitive: 'emporter',
        english: 'to take away (a thing / takeout)',
        auxiliary: 'avoir',
        group: 'Regular (-er)',
        conjugation: { je: 'emporte', tu: 'emportes', il: 'emporte', nous: 'emportons', vous: 'emportez', ils: 'emportent' },
        exampleFr: 'Je voudrais un café à emporter, s’il vous plaît.',
        exampleEn: 'I would like a coffee to go, please.',
        wrong: 'Un café à apporter.',
        right: 'Un café à emporter.',
        why: '« Em- » = away! Taking food away from a café is always « à emporter ».'
      },
      {
        infinitive: 'emmener',
        english: 'to take (a person somewhere else)',
        auxiliary: 'avoir',
        group: 'Stem-changing (-er)',
        conjugation: { je: 'emmène', tu: 'emmènes', il: 'emmène', nous: 'emmenons', vous: 'emmenez', ils: 'emmènent' },
        exampleFr: "J'emmène les enfants à l'école chaque matin.",
        exampleEn: 'I take the kids to school every morning.',
        wrong: "J'emporte les enfants à l'école.",
        right: "J'emmène les enfants à l'école.",
        why: 'Use « emmener » when leading or driving a person away to another place.'
      }
    ]
  },
  {
    id: 'returning',
    title: 'Returning: Retourner / Revenir / Rentrer',
    subtitle: 'All three mean "to return"—but direction matters!',
    category: 'Action & Movement',
    summary: 'Go back there (retourner) • Come back here (revenir) • Go/come back home (rentrer).',
    verbs: [
      {
        infinitive: 'retourner',
        english: 'to go back (to a place)',
        auxiliary: 'être',
        group: 'Regular (-er)',
        conjugation: { je: 'retourne', tu: 'retournes', il: 'retourne', nous: 'retournons', vous: 'retournez', ils: 'retournent' },
        exampleFr: 'Nous retournons à Québec cet été pour les vacances.',
        exampleEn: 'We are going back to Quebec City this summer for vacation.',
        wrong: "J'ai retourné à Québec.",
        right: 'Je suis retourné(e) à Québec.',
        why: 'All three return verbs use « être » in passé composé when meaning movement.'
      },
      {
        infinitive: 'revenir',
        english: 'to come back (here, to speaker)',
        auxiliary: 'être',
        group: 'Essential Irregular',
        conjugation: { je: 'reviens', tu: 'reviens', il: 'revient', nous: 'revenons', vous: 'revenez', ils: 'reviennent' },
        exampleFr: 'Je reviens dans dix minutes, attendez-moi ici.',
        exampleEn: "I'm coming back in ten minutes, wait for me here.",
        wrong: 'Je retourne ici dans dix minutes.',
        right: 'Je reviens dans dix minutes.',
        why: 'Use « revenir » when returning to the exact place where you (or the listener) are right now.'
      },
      {
        infinitive: 'rentrer',
        english: 'to go / come back home',
        auxiliary: 'être',
        group: 'Regular (-er)',
        conjugation: { je: 'rentre', tu: 'rentres', il: 'rentre', nous: 'rentrons', vous: 'rentrez', ils: 'rentrent' },
        exampleFr: 'Je rentre chez moi vers 18h30 après le bureau.',
        exampleEn: 'I head back home around 6:30 PM after the office.',
        wrong: 'Je retourne à ma maison.',
        right: 'Je rentre chez moi.',
        why: 'For returning home (or to your home country), « rentrer » is the most natural French verb.'
      }
    ]
  },
  {
    id: 'visiting',
    title: 'Visiting: Visiter vs. Rendre visite à',
    subtitle: 'One of the #1 TCF Canada traps for English speakers',
    category: 'Action & Movement',
    summary: 'Places = visiter. People = rendre visite à (or aller voir).',
    verbs: [
      {
        infinitive: 'visiter',
        english: 'to visit (a place, city, museum)',
        auxiliary: 'avoir',
        group: 'Regular (-er)',
        conjugation: { je: 'visite', tu: 'visites', il: 'visite', nous: 'visitons', vous: 'visitez', ils: 'visitent' },
        exampleFr: 'Ce week-end, je vais visiter le musée des Beaux-Arts.',
        exampleEn: 'This weekend, I am going to visit the Museum of Fine Arts.',
        wrong: 'Je visite mes parents dimanche.',
        right: 'Je rends visite à mes parents dimanche.',
        why: 'NEVER use « visiter » with a person—in French it sounds like inspecting them like a building!'
      },
      {
        infinitive: 'rendre visite à',
        english: 'to visit (a person)',
        auxiliary: 'avoir',
        group: 'Expression (-re)',
        conjugation: { je: 'rends visite à', tu: 'rends visite à', il: 'rend visite à', nous: 'rendons visite à', vous: 'rendez visite à', ils: 'rendent visite à' },
        exampleFr: 'Nous rendons visite à notre grand-mère ce samedi.',
        exampleEn: 'We are visiting our grandmother this Saturday.',
        wrong: 'Nous rendons visite notre grand-mère.',
        right: 'Nous rendons visite à notre grand-mère.',
        why: 'Always keep the preposition « à » (which contracts to au / aux before le / les).'
      }
    ]
  },
  {
    id: 'time-money',
    title: 'Spending: Passer vs. Dépenser',
    subtitle: 'Time & exams vs. money & energy',
    category: 'Daily Routine & Sleep',
    summary: 'Time/exams = passer. Money/energy = dépenser.',
    verbs: [
      {
        infinitive: 'passer',
        english: 'to spend (time) / take (an exam) / stop by',
        auxiliary: 'avoir / être',
        group: 'Regular (-er)',
        conjugation: { je: 'passe', tu: 'passes', il: 'passe', nous: 'passons', vous: 'passez', ils: 'passent' },
        exampleFr: 'Je vais passer le TCF Canada le mois prochain.',
        exampleEn: 'I am going to take the TCF Canada next month.',
        wrong: 'Je dépense beaucoup de temps ici.',
        right: 'Je passe beaucoup de temps ici.',
        why: '« Passer » = spend time or take an exam (note: to pass/succeed an exam is « réussir »!).'
      },
      {
        infinitive: 'dépenser',
        english: 'to spend (money or energy)',
        auxiliary: 'avoir',
        group: 'Regular (-er)',
        conjugation: { je: 'dépense', tu: 'dépenses', il: 'dépense', nous: 'dépensons', vous: 'dépensez', ils: 'dépensent' },
        exampleFr: 'Il ne dépense pas beaucoup d’argent au restaurant.',
        exampleEn: "He doesn't spend a lot of money at restaurants.",
        wrong: 'Il passe 100 dollars.',
        right: 'Il dépense 100 dollars.',
        why: 'Always use « dépenser » for money, budgets, or physical energy.'
      }
    ]
  },
  {
    id: 'waiting',
    title: 'Waiting, Hoping & Expecting',
    subtitle: "attendre vs. espérer vs. s'attendre à",
    category: 'Communication & Thinking',
    summary: "No « pour » after attendre! Don't confuse waiting for something with hoping or expecting it.",
    verbs: [
      {
        infinitive: 'attendre',
        english: 'to wait for',
        auxiliary: 'avoir',
        group: 'Regular (-re)',
        conjugation: { je: 'attends', tu: 'attends', il: 'attend', nous: 'attendons', vous: 'attendez', ils: 'attendent' },
        exampleFr: "J'attends le bus devant la gare depuis dix minutes.",
        exampleEn: 'I have been waiting for the bus in front of the station for ten minutes.',
        wrong: "J'attends pour le bus.",
        right: "J'attends le bus.",
        why: 'The word « for » is already built into « attendre »—never add « pour »!'
      },
      {
        infinitive: 'espérer',
        english: 'to hope',
        auxiliary: 'avoir',
        group: 'Stem-changing (-er)',
        conjugation: { je: 'espère', tu: 'espères', il: 'espère', nous: 'espérons', vous: 'espérez', ils: 'espèrent' },
        exampleFr: "J'espère obtenir un bon score au TCF Canada.",
        exampleEn: 'I hope to get a good score on the TCF Canada.',
        wrong: "J'attends d'avoir un bon score.",
        right: "J'espère avoir un bon score.",
        why: 'Use « espérer » for wishes and hopes (no « de » before the infinitive!).'
      },
      {
        infinitive: "s'attendre à",
        english: 'to expect (something to happen)',
        auxiliary: 'être',
        group: 'Pronominal (-re)',
        conjugation: { je: "m'attends à", tu: "t'attends à", il: "s'attend à", nous: 'nous attendons à', vous: 'vous attendez à', ils: "s'attendent à" },
        exampleFr: "Je m'attends à une journée très chargée demain.",
        exampleEn: 'I expect a very busy day tomorrow.',
        wrong: "J'attends un examen facile.",
        right: "Je m'attends à un examen facile.",
        why: 'To mean “expect,” make it pronominal and add « à »: « s’attendre à ».'
      }
    ]
  }
];

// Standalone Essential Irregulars to ensure complete A1 foundation
const EXTRA_IRREGULARS = [
  {
    id: 'extra-irreg',
    title: 'Core Building-Block Irregulars',
    subtitle: 'Must-know verbs used in almost every TCF sentence',
    category: 'Essential Irregulars',
    summary: 'Master these 4 core verbs first—they power tense formation (futur proche, passé composé) and daily conversation.',
    verbs: [
      {
        infinitive: 'être',
        english: 'to be',
        auxiliary: 'avoir',
        group: 'Essential Irregular',
        conjugation: { je: 'suis', tu: 'es', il: 'est', nous: 'sommes', vous: 'êtes', ils: 'sont' },
        exampleFr: 'Je suis ravi de vous rencontrer aujourd’hui.',
        exampleEn: 'I am delighted to meet you today.',
        wrong: 'Je suis 25 ans.',
        right: "J'ai 25 ans.",
        why: 'French uses « avoir » (not « être ») for age, hunger, thirst, heat, and cold.'
      },
      {
        infinitive: 'avoir',
        english: 'to have',
        auxiliary: 'avoir',
        group: 'Essential Irregular',
        conjugation: { je: 'ai', tu: 'as', il: 'a', nous: 'avons', vous: 'avez', ils: 'ont' },
        exampleFr: "J'ai besoin d'informations sur ce cours, s'il vous plaît.",
        exampleEn: 'I need information about this course, please.',
        wrong: 'Je suis besoin de...',
        right: "J'ai besoin de...",
        why: 'Always use « avoir besoin de » (to need), never « être ».'
      },
      {
        infinitive: 'aller',
        english: 'to go',
        auxiliary: 'être',
        group: 'Essential Irregular',
        conjugation: { je: 'vais', tu: 'vas', il: 'va', nous: 'allons', vous: 'allez', ils: 'vont' },
        exampleFr: 'Demain, je vais aller à la bibliothèque municipale.',
        exampleEn: 'Tomorrow, I am going to go to the municipal library.',
        wrong: 'Je vais à le parc.',
        right: 'Je vais au parc.',
        why: 'Remember mandatory contraction: à + le = « au », à + les = « aux ».'
      },
      {
        infinitive: 'faire',
        english: 'to do / to make',
        auxiliary: 'avoir',
        group: 'Essential Irregular',
        conjugation: { je: 'fais', tu: 'fais', il: 'fait', nous: 'faisons', vous: 'faites', ils: 'font' },
        exampleFr: 'Il fait froid en hiver, mais je fais du sport chaque semaine.',
        exampleEn: 'It is cold in winter, but I play sports every week.',
        wrong: 'Vous faisez du sport.',
        right: 'Vous faites du sport.',
        why: 'Watch out for the irregular « vous faites » and « ils font »!'
      }
    ]
  }
];

const ALL_GROUPS = [...LOOK_ALIKE_GROUPS, ...EXTRA_IRREGULARS];

const QUIZ_QUESTIONS = [
  {
    prompt: 'En général, je ______ à 22h30 pour lire un livre avant de dormir.',
    options: ['me couche', 'dors', 'endors'],
    correct: 'me couche',
    explanation: '« Se coucher » means to physically get into bed. « Dormir » means to already be asleep.'
  },
  {
    prompt: 'Je suis très fatigué, donc je ______ en cinq minutes ce soir !',
    options: ["m'endors", 'me couche', 'endors'],
    correct: "m'endors",
    explanation: "« S'endormir » describes falling asleep (transition). Without « se », « endormir » means putting someone else to sleep."
  },
  {
    prompt: 'Est-ce que vous ______ parler français couramment ?',
    options: ['savez', 'connaissez', 'parlez'],
    correct: 'savez',
    explanation: 'Use « savoir » before an infinitive verb for learned skills (savoir parler, savoir nager).'
  },
  {
    prompt: 'Je ______ très bien cette ville, j’y habite depuis deux ans.',
    options: ['connais', 'sais', 'visite'],
    correct: 'connais',
    explanation: 'Use « connaître » for familiarity with people, cities, and places.'
  },
  {
    prompt: 'Ce week-end, je vais ______ mes grands-parents à Québec.',
    options: ['rendre visite à', 'visiter', 'retourner'],
    correct: 'rendre visite à',
    explanation: 'Use « rendre visite à » for people! « Visiter » is strictly for places, cities, and monuments.'
  },
  {
    prompt: 'Excusez-moi, un café ______ s’il vous plaît.',
    options: ['à emporter', 'à apporter', 'à amener'],
    correct: 'à emporter',
    explanation: '« Emporter » = take a thing away (takeout). « Apporter » = bring a thing here.'
  },
  {
    prompt: "J'______ le bus devant la gare depuis dix minutes.",
    options: ['attends', 'attends pour', 'espère'],
    correct: 'attends',
    explanation: 'NEVER add « pour » after « attendre » — "for" is already built into the verb!'
  },
  {
    prompt: 'Je n’ai pas beaucoup de temps, donc je ______ vite à la maison.',
    options: ['rentre', 'retourne', 'dépense'],
    correct: 'rentre',
    explanation: '« Rentrer » is the natural French verb for going or coming back home.'
  },
  {
    prompt: 'Elle ______ son voyage au Canada à ses nouveaux collègues.',
    options: ['raconte', 'dit', 'parle'],
    correct: 'raconte',
    explanation: 'Use « raconter » for telling a story, trip, or sequence of events.'
  },
  {
    prompt: 'Je ne veux pas ______ trop d’argent ce mois-ci.',
    options: ['dépenser', 'passer', 'payer pour'],
    correct: 'dépenser',
    explanation: 'Use « dépenser » for money or energy. « Passer » is for time or taking exams.'
  }
];

const TABS = [
  { id: 'all', label: 'All Verbs' },
  { id: 'lookalike', label: 'Look-Alike Groups' },
  { id: 'Daily Routine & Sleep', label: 'Daily Routine & Sleep' },
  { id: 'Communication & Thinking', label: 'Communication & Thinking' },
  { id: 'Action & Movement', label: 'Action & Movement' },
  { id: 'Essential Irregulars', label: 'Essential Irregulars' }
];

export default function App() {
  const [mode, setMode] = useState('study'); // 'study' | 'quiz'
  const [activeTab, setActiveTab] = useState('lookalike');
  const [searchQuery, setSearchQuery] = useState('');
  const [mastered, setMastered] = useState({});
  const [expandedConj, setExpandedConj] = useState({});

  // Quiz state
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [score, setScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);

  const totalVerbs = useMemo(
    () => ALL_GROUPS.reduce((sum, g) => sum + g.verbs.length, 0),
    []
  );
  const masteredCount = Object.values(mastered).filter(Boolean).length;

  const toggleMastered = (infinitive) => {
    setMastered((prev) => ({ ...prev, [infinitive]: !prev[infinitive] }));
  };

  const toggleConjugation = (infinitive) => {
    setExpandedConj((prev) => ({ ...prev, [infinitive]: !prev[infinitive] }));
  };

  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ALL_GROUPS.map((group) => {
      // Tab filter
      if (activeTab === 'lookalike' && group.id === 'extra-irreg') return null;
      if (
        activeTab !== 'all' &&
        activeTab !== 'lookalike' &&
        group.category !== activeTab
      ) {
        return null;
      }

      // Search filter inside group
      const matchingVerbs = q
        ? group.verbs.filter(
            (v) =>
              v.infinitive.toLowerCase().includes(q) ||
              v.english.toLowerCase().includes(q) ||
              v.exampleFr.toLowerCase().includes(q) ||
              v.exampleEn.toLowerCase().includes(q)
          )
        : group.verbs;

      if (matchingVerbs.length === 0) return null;
      return { ...group, verbs: matchingVerbs };
    }).filter(Boolean);
  }, [activeTab, searchQuery]);

  const handleOptionSelect = (option) => {
    if (selectedOption !== null) return;
    setSelectedOption(option);
    if (option === QUIZ_QUESTIONS[quizIndex].correct) {
      setScore((s) => s + 1);
    }
  };

  const handleNextQuestion = () => {
    if (quizIndex + 1 >= QUIZ_QUESTIONS.length) {
      setQuizDone(true);
    } else {
      setQuizIndex((i) => i + 1);
      setSelectedOption(null);
    }
  };

  const resetQuiz = () => {
    setQuizIndex(0);
    setSelectedOption(null);
    setScore(0);
    setQuizDone(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-900 text-white flex items-center justify-center shadow-sm">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900">
                French Essential Verbs Studio
              </h1>
              <p className="text-xs sm:text-sm text-slate-500">
                A1 / TCF Canada • Look-Alike Comparisons, Mistakes to Avoid & Audio
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {/* Progress pill */}
            <div className="flex items-center gap-2 bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1.5 rounded-full text-xs font-semibold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>
                {masteredCount} / {totalVerbs} Mastered
              </span>
            </div>

            {/* Mode Toggle */}
            <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                onClick={() => setMode('study')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-semibold transition ${
                  mode === 'study'
                    ? 'bg-white text-indigo-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Layers className="w-4 h-4" />
                Study Mode
              </button>
              <button
                onClick={() => setMode('quiz')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-semibold transition ${
                  mode === 'quiz'
                    ? 'bg-indigo-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Brain className="w-4 h-4" />
                Quiz Mode
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {mode === 'study' ? (
          <>
            {/* Search & Filter Controls */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-6 shadow-sm space-y-4">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search verbs in French or English (e.g., endormir, sleep, savoir, wait)..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                {TABS.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium transition border ${
                      activeTab === tab.id
                        ? 'bg-indigo-900 text-white border-indigo-900 shadow-sm'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Groups Display */}
            {filteredGroups.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-2xl border border-slate-200">
                <p className="text-slate-500 font-medium">
                  No verbs matched your search. Try another term or clear the filter.
                </p>
              </div>
            ) : (
              <div className="space-y-8">
                {filteredGroups.map((group) => (
                  <section
                    key={group.id}
                    className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
                  >
                    {/* Group Header */}
                    <div className="bg-slate-900 text-white px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 text-indigo-300 text-xs font-semibold uppercase tracking-wider mb-1">
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>{group.category}</span>
                        </div>
                        <h2 className="text-lg sm:text-xl font-bold">{group.title}</h2>
                        <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                          {group.summary}
                        </p>
                      </div>
                      <span className="self-start sm:self-center text-xs bg-white/10 text-white px-3 py-1 rounded-full font-medium">
                        {group.verbs.length} {group.verbs.length === 1 ? 'verb' : 'verbs'}
                      </span>
                    </div>

                    {/* Side-by-side Verb Cards */}
                    <div
                      className={`p-5 sm:p-6 grid gap-5 ${
                        group.verbs.length === 2
                          ? 'grid-cols-1 md:grid-cols-2'
                          : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3'
                      }`}
                    >
                      {group.verbs.map((verb) => {
                        const isMastered = !!mastered[verb.infinitive];
                        const isOpen = !!expandedConj[verb.infinitive];

                        return (
                          <div
                            key={verb.infinitive}
                            className={`flex flex-col justify-between rounded-xl border p-4 sm:p-5 transition ${
                              isMastered
                                ? 'border-emerald-300 bg-emerald-50/20'
                                : 'border-slate-200 bg-slate-50/40 hover:border-indigo-200'
                            }`}
                          >
                            <div className="space-y-3.5">
                              {/* Verb Title + Audio + Mastered */}
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <div className="flex items-center gap-2">
                                    <h3 className="text-xl font-bold text-indigo-950">
                                      {verb.infinitive}
                                    </h3>
                                    <button
                                      onClick={() => speakFrench(verb.infinitive)}
                                      title="Listen to pronunciation"
                                      className="p-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition"
                                    >
                                      <Volume2 className="w-4 h-4" />
                                    </button>
                                  </div>
                                  <p className="text-sm font-medium text-slate-600">
                                    {verb.english}
                                  </p>
                                </div>

                                <button
                                  onClick={() => toggleMastered(verb.infinitive)}
                                  title="Mark as mastered"
                                  className={`p-1.5 rounded-full transition ${
                                    isMastered
                                      ? 'text-emerald-600 bg-emerald-100'
                                      : 'text-slate-300 hover:text-emerald-500 hover:bg-slate-100'
                                  }`}
                                >
                                  <CheckCircle2 className="w-5 h-5" />
                                </button>
                              </div>

                              {/* Meta badges */}
                              <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
                                <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-600">
                                  {verb.group}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-md border ${
                                    verb.auxiliary === 'être'
                                      ? 'bg-purple-50 border-purple-200 text-purple-700'
                                      : 'bg-sky-50 border-sky-200 text-sky-700'
                                  }`}
                                >
                                  Aux: {verb.auxiliary}
                                </span>
                              </div>

                              {/* Example Sentence */}
                              <div className="bg-white rounded-lg border border-slate-200 p-3">
                                <div className="flex items-start justify-between gap-2">
                                  <p className="text-sm font-semibold text-slate-900 leading-snug">
                                    {verb.exampleFr}
                                  </p>
                                  <button
                                    onClick={() => speakFrench(verb.exampleFr)}
                                    title="Listen to example"
                                    className="shrink-0 p-1 rounded-md text-indigo-600 hover:bg-indigo-50 transition"
                                  >
                                    <Volume2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                                <p className="text-xs text-slate-500 mt-1">
                                  {verb.exampleEn}
                                </p>
                              </div>

                              {/* Mistake to Avoid Callout */}
                              <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 space-y-1.5">
                                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900 uppercase tracking-wide">
                                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                                  Mistake to Avoid
                                </div>
                                <p className="text-xs text-rose-700 font-medium">
                                  ❌ <span className="line-through">{verb.wrong}</span>
                                </p>
                                <p className="text-xs text-emerald-800 font-semibold">
                                  ✅ {verb.right}
                                </p>
                                <p className="text-xs text-slate-700 leading-relaxed">
                                  {verb.why}
                                </p>
                              </div>
                            </div>

                            {/* Collapsible Present Conjugation */}
                            <div className="mt-4 pt-3 border-t border-slate-200">
                              <button
                                onClick={() => toggleConjugation(verb.infinitive)}
                                className="w-full flex items-center justify-between text-xs font-semibold text-indigo-800 hover:text-indigo-950"
                              >
                                <span>Present Tense Conjugation</span>
                                <ChevronRight
                                  className={`w-4 h-4 transition-transform ${
                                    isOpen ? 'rotate-90' : ''
                                  }`}
                                />
                              </button>

                              {isOpen && (
                                <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs bg-white rounded-lg border border-slate-200 p-2.5">
                                  <div>
                                    <span className="text-slate-400">je </span>
                                    <span className="font-semibold text-slate-800">{verb.conjugation.je}</span>
                                  </div>
                                  <div>
                                    <span className="text-slate-400">nous </span>
                                    <span className="font-semibold text-slate-800">{verb.conjugation.nous}</span>
                                  </div>
                                  <div>
                                    <span className="text-slate-400">tu </span>
                                    <span className="font-semibold text-slate-800">{verb.conjugation.tu}</span>
                                  </div>
                                  <div>
                                    <span className="text-slate-400">vous </span>
                                    <span className="font-semibold text-slate-800">{verb.conjugation.vous}</span>
                                  </div>
                                  <div>
                                    <span className="text-slate-400">il/elle </span>
                                    <span className="font-semibold text-slate-800">{verb.conjugation.il}</span>
                                  </div>
                                  <div>
                                    <span className="text-slate-400">ils/elles </span>
                                    <span className="font-semibold text-slate-800">{verb.conjugation.ils}</span>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </>
        ) : (
          /* QUIZ MODE */
          <div className="max-w-2xl mx-auto">
            {quizDone ? (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center space-y-5">
                <div className="w-16 h-16 mx-auto rounded-full bg-indigo-50 text-indigo-900 flex items-center justify-center">
                  <Award className="w-8 h-8" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">Quiz Complete!</h2>
                  <p className="text-slate-600 mt-1">
                    You scored{' '}
                    <span className="font-bold text-indigo-900">
                      {score} / {QUIZ_QUESTIONS.length}
                    </span>
                  </p>
                </div>
                <p className="text-sm text-slate-500">
                  {score === QUIZ_QUESTIONS.length
                    ? 'Parfait ! You have mastered these tricky verb differences.'
                    : score >= 7
                    ? 'Très bien ! Review the few tricky pairs you missed and try again.'
                    : 'Good warm-up! Switch to Study Mode to review the Look-Alike Groups.'}
                </p>
                <div className="flex justify-center gap-3 pt-2">
                  <button
                    onClick={resetQuiz}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-900 text-white font-semibold text-sm hover:bg-indigo-800 transition"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Try Again
                  </button>
                  <button
                    onClick={() => setMode('study')}
                    className="px-5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 font-semibold text-sm hover:bg-slate-50 transition"
                  >
                    Back to Study Mode
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                  <span>
                    Question {quizIndex + 1} of {QUIZ_QUESTIONS.length}
                  </span>
                  <span className="text-indigo-900">Score: {score}</span>
                </div>

                {/* Progress Bar */}
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-900 transition-all duration-300"
                    style={{
                      width: `${((quizIndex + 1) / QUIZ_QUESTIONS.length) * 100}%`
                    }}
                  />
                </div>

                <div>
                  <p className="text-xs uppercase tracking-wider font-bold text-indigo-600 mb-2">
                    Choose the best verb
                  </p>
                  <h2 className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
                    {QUIZ_QUESTIONS[quizIndex].prompt}
                  </h2>
                </div>

                <div className="space-y-3">
                  {QUIZ_QUESTIONS[quizIndex].options.map((opt) => {
                    const isSelected = selectedOption === opt;
                    const isCorrect = opt === QUIZ_QUESTIONS[quizIndex].correct;
                    let btnStyle =
                      'border-slate-200 bg-white hover:border-indigo-400 hover:bg-indigo-50/40 text-slate-800';

                    if (selectedOption !== null) {
                      if (isCorrect) {
                        btnStyle =
                          'border-emerald-500 bg-emerald-50 text-emerald-900 font-bold';
                      } else if (isSelected) {
                        btnStyle =
                          'border-rose-400 bg-rose-50 text-rose-900 font-semibold';
                      } else {
                        btnStyle = 'border-slate-200 bg-slate-50 text-slate-400';
                      }
                    }

                    return (
                      <button
                        key={opt}
                        onClick={() => handleOptionSelect(opt)}
                        disabled={selectedOption !== null}
                        className={`w-full text-left px-4 py-3.5 rounded-xl border text-base transition flex items-center justify-between ${btnStyle}`}
                      >
                        <span>{opt}</span>
                        {selectedOption !== null && isCorrect && (
                          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                        )}
                        {selectedOption !== null && isSelected && !isCorrect && (
                          <XCircle className="w-5 h-5 text-rose-500 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {selectedOption !== null && (
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3">
                    <p className="text-sm text-slate-700 leading-relaxed">
                      <strong className="text-slate-900">Why: </strong>
                      {QUIZ_QUESTIONS[quizIndex].explanation}
                    </p>
                    <button
                      onClick={handleNextQuestion}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-900 text-white text-sm font-semibold hover:bg-indigo-800 transition"
                    >
                      {quizIndex + 1 >= QUIZ_QUESTIONS.length
                        ? 'See Results'
                        : 'Next Question'}
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
