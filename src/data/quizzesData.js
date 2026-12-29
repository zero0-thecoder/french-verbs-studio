import { SECTION_QUIZZES } from './sectionQuizzes.js';

export { SECTION_QUIZZES };

export const SKILL_QUIZZES = [
  {
    id: 'look-alike-verbs',
    category: 'skill',
    title: 'Mixed Look-Alike Verbs',
    skill: 'Vocabulary & Usage',
    targetLevel: 'A2 – B2',
    description:
      'High-frequency pairs learners confuse on TCF Canada: se coucher / s’endormir, savoir / connaître, visiter / rendre visite à, and bringing/taking verbs.',
    questions: [
      {
        prompt: 'En général, je ______ à 22h30 pour lire un livre avant de dormir.',
        options: ['me couche', 'dors', 'endors'],
        correct: 'me couche',
        focus: 'se coucher',
        explanation:
          '« Se coucher » means to physically get into bed. « Dormir » means to already be asleep.',
      },
      {
        prompt: 'Je suis très fatigué, donc je ______ en cinq minutes ce soir !',
        options: ["m'endors", 'me couche', 'endors'],
        correct: "m'endors",
        focus: "s'endormir",
        explanation:
          "« S'endormir » describes falling asleep (transition). Without « se », « endormir » means putting someone else to sleep.",
      },
      {
        prompt: 'Est-ce que vous ______ parler français couramment ?',
        options: ['savez', 'connaissez', 'parlez'],
        correct: 'savez',
        focus: 'savoir',
        explanation:
          'Use « savoir » before an infinitive verb for learned skills (savoir parler, savoir nager).',
      },
      {
        prompt: 'Je ______ très bien cette ville, j’y habite depuis deux ans.',
        options: ['connais', 'sais', 'visite'],
        correct: 'connais',
        focus: 'connaître',
        explanation:
          'Use « connaître » for familiarity with people, cities, and places.',
      },
      {
        prompt: 'Ce week-end, je vais ______ mes grands-parents à Québec.',
        options: ['rendre visite à', 'visiter', 'retourner'],
        correct: 'rendre visite à',
        focus: 'rendre visite à',
        explanation:
          'Use « rendre visite à » for people! « Visiter » is strictly for places, cities, and monuments.',
      },
      {
        prompt: 'Excusez-moi, un café ______ s’il vous plaît.',
        options: ['à emporter', 'à apporter', 'à amener'],
        correct: 'à emporter',
        focus: 'emporter',
        explanation:
          '« Emporter » = take a thing away (takeout). « Apporter » = bring a thing here.',
      },
      {
        prompt: "J'______ le bus devant la gare depuis dix minutes.",
        options: ['attends', 'attends pour', 'espère'],
        correct: 'attends',
        focus: 'attendre',
        explanation:
          'NEVER add « pour » after « attendre » — "for" is already built into the verb!',
      },
      {
        prompt: 'Je n’ai pas beaucoup de temps, donc je ______ vite à la maison.',
        options: ['rentre', 'retourne', 'dépense'],
        correct: 'rentre',
        focus: 'rentrer',
        explanation:
          '« Rentrer » is the natural French verb for going or coming back home.',
      },
      {
        prompt: 'Elle ______ son voyage au Canada à ses nouveaux collègues.',
        options: ['raconte', 'dit', 'parle'],
        correct: 'raconte',
        focus: 'raconter',
        explanation:
          'Use « raconter » for telling a story, trip, or sequence of events.',
      },
      {
        prompt: 'Je ne veux pas ______ trop d’argent ce mois-ci.',
        options: ['dépenser', 'passer', 'payer pour'],
        correct: 'dépenser',
        focus: 'dépenser',
        explanation:
          'Use « dépenser » for money or energy. « Passer » is for time or taking exams.',
      },
    ],
  },
  {
    id: 'tense-mastery',
    category: 'skill',
    title: 'Tense Mastery: Past, Future & Subjunctive',
    skill: 'Grammar & Tenses',
    targetLevel: 'B1 – B2 (CLB 7+)',
    description:
      'Practice the tenses that separate CLB 5 from CLB 7+: Passé composé vs. Imparfait, irregular Futur simple stems, Conditionnel, and Subjonctif triggers.',
    questions: [
      {
        prompt: 'Quand j’______ enfant, nous passions nos étés près du lac.',
        options: ['étais', 'ai été', 'serai'],
        correct: 'étais',
        focus: 'imparfait (habit)',
        explanation:
          'Use the « imparfait » for background scenes, childhood memories, and repeated past habits.',
      },
      {
        prompt: 'Hier soir, pendant que je lisais, mon téléphone ______.',
        options: ['a sonné', 'sonnait', 'sonnera'],
        correct: 'a sonné',
        focus: 'passé composé (interruption)',
        explanation:
          'Use « passé composé » for a sudden, completed action interrupting an ongoing « imparfait » action.',
      },
      {
        prompt: 'Demain matin, je vous ______ les documents signés par courriel.',
        options: ['enverrai', 'envoyerai', 'envoie'],
        correct: 'enverrai',
        focus: 'envoyer (futur simple)',
        explanation:
          '« Envoyer » uses the irregular stem « enverr- » in both Futur simple and Conditionnel.',
      },
      {
        prompt: 'L’année prochaine, nous ______ enfin notre professeur à Montréal.',
        options: ['verrons', 'voirons', 'voyons'],
        correct: 'verrons',
        focus: 'voir (futur simple)',
        explanation:
          '« Voir » has an irregular double-r future stem: « je verrai, nous verrons ».',
      },
      {
        prompt: 'Pour réussir l’entretien, il ______ arriver dix minutes en avance.',
        options: ['faudra', 'falloir', 'fallait'],
        correct: 'faudra',
        focus: 'falloir (futur simple)',
        explanation:
          '« Falloir » in Futur simple is « il faudra » (and Conditionnel is « il faudrait »).',
      },
      {
        prompt: 'À votre place, je ______ cette option avant de signer le bail.',
        options: ['vérifierais', 'vérifierai', 'vérifiais'],
        correct: 'vérifierais',
        focus: 'conditionnel (advice)',
        explanation:
          'Use « conditionnel présent » after « à votre place » to give polite, high-scoring CLB 7+ advice.',
      },
      {
        prompt: 'Il ______ mieux réserver vos billets dès maintenant.',
        options: ['vaudrait', 'valait', 'vaut pas'],
        correct: 'vaudrait',
        focus: 'valoir (conditionnel)',
        explanation:
          '« Il vaudrait mieux » ("it would be better") softens advice naturally in B2 speaking and writing.',
      },
      {
        prompt: 'Il faut que tu ______ plus de temps à l’écoute active chaque semaine.',
        options: ['consacres', 'consacreras', 'consacrais'],
        correct: 'consacres',
        focus: 'il faut que + subjonctif',
        explanation:
          '« Il faut que » always triggers the subjunctive present after « que ».',
      },
      {
        prompt: 'Bien qu’il ______ très froid dehors, nous sortons marcher un peu.',
        options: ['fasse', 'fait', 'fera'],
        correct: 'fasse',
        focus: 'faire (subjonctif)',
        explanation:
          '« Bien que » triggers the subjunctive. The irregular subjunctive of « faire » is « fasse ».',
      },
      {
        prompt: 'Je doute que cette réunion ______ avant 17 heures aujourd’hui.',
        options: ['finisse', 'finit', 'finira'],
        correct: 'finisse',
        focus: 'douter que + subjonctif',
        explanation:
          'Expressions of doubt (« je doute que ») require the subjunctive: « finisse ».',
      },
    ],
  },
  {
    id: 'prepositions-traps',
    category: 'skill',
    title: 'Prepositions & Grammar Traps',
    skill: 'Structure de la langue',
    targetLevel: 'B1 – B2 (CLB 7)',
    description:
      'Master the small prepositions (à, de, depuis, pendant, pour) that frequently cost candidates points in TCF Canada Structure de la langue.',
    questions: [
      {
        prompt: 'J’étudie le français ______ six mois pour immigrer au Canada.',
        options: ['depuis', 'pendant', 'pour'],
        correct: 'depuis',
        focus: 'depuis',
        explanation:
          'Use « depuis » + present tense for an action that started in the past and continues right now.',
      },
      {
        prompt: 'Nous allons ______ parc avec les enfants après le déjeuner.',
        options: ['au', 'à le', 'en'],
        correct: 'au',
        focus: 'à + le = au',
        explanation:
          'Mandatory French contraction: « à + le » always becomes « au ».',
      },
      {
        prompt: 'Je vais ______ Canada cet automne pour visiter Ottawa.',
        options: ['au', 'en', 'à'],
        correct: 'au',
        focus: 'country preposition',
        explanation:
          'Canada is masculine singular, so use « au Canada » (whereas feminine countries like la France use « en »).',
      },
      {
        prompt: 'Nous avons parlé ______ notre projet pendant une heure.',
        options: ['de', 'pour', 'à'],
        correct: 'de',
        focus: 'parler de',
        explanation:
          'Use « parler de » to mean "talk about something" and « parler à » to mean "talk to someone".',
      },
      {
        prompt: 'Est-ce que tu penses ______ changer de travail cette année ?',
        options: ['à', 'pour', 'sur'],
        correct: 'à',
        focus: 'penser à',
        explanation:
          '« Penser à » = to think about/consider. « Penser de » is used only when asking for an opinion.',
      },
      {
        prompt: "J'ai vécu à Lyon ______ trois ans avant mon départ.",
        options: ['pendant', 'depuis', 'dans'],
        correct: 'pendant',
        focus: 'pendant',
        explanation:
          'Use « pendant » with passé composé for a completed duration of time.',
      },
      {
        prompt: 'Le train part ______ dix minutes, dépêchons-nous !',
        options: ['dans', 'depuis', 'pendant'],
        correct: 'dans',
        focus: 'dans (future time)',
        explanation:
          'When talking about the future ("in 10 minutes from now"), use « dans ».',
      },
      {
        prompt: 'Elle apprend ______ conduire avant l’arrivée de l’hiver.',
        options: ['à', 'de', 'pour'],
        correct: 'à',
        focus: 'apprendre à',
        explanation:
          '« Apprendre » is always followed by « à » before an infinitive verb.',
      },
    ],
  },
  {
    id: 'tcf-connectors',
    category: 'skill',
    title: 'CLB 7+ Connectors & Discourse',
    skill: 'Writing & Speaking',
    targetLevel: 'B2 (CLB 7–8)',
    description:
      'High-scoring logical connectors for TCF Canada Expression Écrite & Expression Orale (contrast, cause, consequence, and concession).',
    questions: [
      {
        prompt: 'Le télétravail fait gagner du temps ; ______, il peut isoler certains employés.',
        options: ['en revanche', 'grâce à', 'parce que'],
        correct: 'en revanche',
        focus: 'en revanche',
        explanation:
          '« En revanche » ("on the other hand") smoothly introduces a balanced downside in TCF Task 3 essays.',
      },
      {
        prompt: '______ la pluie forte, la cérémonie extérieure a eu lieu.',
        options: ['Malgré', 'Bien que', 'Parce que'],
        correct: 'Malgré',
        focus: 'malgré + noun',
        explanation:
          'Use « malgré » before a noun (« la pluie »). « Bien que » requires a clause with the subjunctive.',
      },
      {
        prompt: 'Nous avons réussi le projet ______ votre aide précieuse.',
        options: ['grâce à', 'à cause de', 'malgré'],
        correct: 'grâce à',
        focus: 'grâce à',
        explanation:
          'Use « grâce à » for positive causes ("thanks to"), and « à cause de » for negative causes.',
      },
      {
        prompt: '______ je sois d’accord sur le principe, je vois deux obstacles.',
        options: ['Bien que', 'Malgré', 'Puisque'],
        correct: 'Bien que',
        focus: 'bien que + subjonctif',
        explanation:
          'Notice « sois » (subjunctive of être) — « bien que » always triggers the subjunctive for high CLB 7+ marks.',
      },
      {
        prompt: 'Le loyer augmente rapidement ; ______, beaucoup quittent le centre-ville.',
        options: ['par conséquent', 'cependant', 'au contraire'],
        correct: 'par conséquent',
        focus: 'par conséquent',
        explanation:
          '« Par conséquent » introduces a logical result ("consequently / therefore").',
      },
      {
        prompt: 'Il faut protéger l’environnement ______ il s’agit de notre avenir commun.',
        options: ['puisque', 'donc', 'pourtant'],
        correct: 'puisque',
        explanation:
          '« Puisque » ("since / given that") introduces a reason already known or accepted by the listener.',
        focus: 'puisque',
      },
      {
        prompt: '______ les transports publics sont fiables, je préfère prendre le bus.',
        options: ['Comme', 'Alors', 'Pourtant'],
        correct: 'Comme',
        focus: 'comme (cause at start)',
        explanation:
          'Place « Comme » ("as / since") at the very beginning of a sentence to state a cause naturally.',
      },
      {
        prompt: 'Cette mesure semble coûteuse ; ______, elle est indispensable à long terme.',
        options: ['néanmoins', 'ainsi', 'car'],
        correct: 'néanmoins',
        focus: 'néanmoins',
        explanation:
          '« Néanmoins » ("nevertheless") adds refined formal contrast valued in B2 writing.',
      },
    ],
  },
];

export const ALL_QUIZ_TOPICS = [...SECTION_QUIZZES, ...SKILL_QUIZZES];

// Backward-compatible alias
export const QUIZ_TOPICS = ALL_QUIZ_TOPICS;

export const getClbBand = (averagePercent) => {
  if (averagePercent >= 85) return { label: 'CLB 8–9 Ready', tone: 'pine' };
  if (averagePercent >= 70) return { label: 'CLB 7 Target', tone: 'royal' };
  if (averagePercent >= 55) return { label: 'CLB 5–6 Progress', tone: 'amber' };
  return { label: 'Foundation Stage', tone: 'crimson' };
};
