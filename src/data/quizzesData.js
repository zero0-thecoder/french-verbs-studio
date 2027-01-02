import { SECTION_QUIZZES as BASE_SECTION_QUIZZES } from './sectionQuizzes.js';
import { SECTION_QUIZ_EXTRAS } from './sectionQuizzesExtras.js';
import { MEGA_TENSES_QUIZ } from './megaQuizzes.js';
import { MEGA_QUIZZES_PART2 } from './megaQuizzesPart2.js';

export const SECTION_QUIZZES = BASE_SECTION_QUIZZES.map((quiz) => ({
  ...quiz,
  questions: [...quiz.questions, ...(SECTION_QUIZ_EXTRAS[quiz.id] || [])],
}));

export const MEGA_QUIZZES = [MEGA_TENSES_QUIZ, ...MEGA_QUIZZES_PART2];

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
        promptEn: 'In general, I ______ at 10:30 p.m. to read a book before sleeping.',
        options: ['me couche', 'dors', 'endors'],
        optionTranslations: {
          'me couche': 'go to bed',
          dors: 'sleep',
          endors: 'put to sleep',
        },
        correct: 'me couche',
        correctEn: 'go to bed',
        focus: 'se coucher',
        explanation:
          '« Se coucher » means to physically get into bed. « Dormir » means to already be asleep.',
      },
      {
        prompt: 'Je suis très fatigué, donc je ______ en cinq minutes ce soir !',
        promptEn: 'I am very tired, so I ______ in five minutes tonight!',
        options: ["m'endors", 'me couche', 'endors'],
        optionTranslations: {
          "m'endors": 'fall asleep',
          'me couche': 'go to bed',
          endors: 'put (someone) to sleep',
        },
        correct: "m'endors",
        correctEn: 'fall asleep',
        focus: "s'endormir",
        explanation:
          "« S'endormir » describes falling asleep (transition). Without « se », « endormir » means putting someone else to sleep.",
      },
      {
        prompt: 'Est-ce que vous ______ parler français couramment ?',
        promptEn: 'Do you ______ how to speak French fluently?',
        options: ['savez', 'connaissez', 'parlez'],
        optionTranslations: {
          savez: 'know (a skill/how to)',
          connaissez: 'know (be familiar with)',
          parlez: 'speak',
        },
        correct: 'savez',
        correctEn: 'know (how to)',
        focus: 'savoir',
        explanation:
          'Use « savoir » before an infinitive verb for learned skills (savoir parler, savoir nager).',
      },
      {
        prompt: 'Je ______ très bien cette ville, j’y habite depuis deux ans.',
        promptEn: 'I ______ this city very well; I have lived there for two years.',
        options: ['connais', 'sais', 'visite'],
        optionTranslations: {
          connais: 'know (am familiar with)',
          sais: 'know (a fact/skill)',
          visite: 'visit (a place)',
        },
        correct: 'connais',
        correctEn: 'know (am familiar with)',
        focus: 'connaître',
        explanation:
          'Use « connaître » for familiarity with people, cities, and places.',
      },
      {
        prompt: 'Ce week-end, je vais ______ mes grands-parents à Québec.',
        promptEn: 'This weekend, I am going to ______ my grandparents in Quebec City.',
        options: ['rendre visite à', 'visiter', 'retourner'],
        optionTranslations: {
          'rendre visite à': 'visit (a person)',
          visiter: 'tour/visit (a place)',
          retourner: 'go back',
        },
        correct: 'rendre visite à',
        correctEn: 'visit (a person)',
        focus: 'rendre visite à',
        explanation:
          'Use « rendre visite à » for people! « Visiter » is strictly for places, cities, and monuments.',
      },
      {
        prompt: 'Excusez-moi, un café ______ s’il vous plaît.',
        promptEn: 'Excuse me, one coffee ______ please.',
        options: ['à emporter', 'à apporter', 'à amener'],
        optionTranslations: {
          'à emporter': 'to go / takeout',
          'à apporter': 'to bring (a thing here)',
          'à amener': 'to bring (a person here)',
        },
        correct: 'à emporter',
        correctEn: 'to go / takeout',
        focus: 'emporter',
        explanation:
          '« Emporter » = take a thing away (takeout). « Apporter » = bring a thing here.',
      },
      {
        prompt: "J'______ le bus devant la gare depuis dix minutes.",
        promptEn: 'I have been ______ the bus in front of the station for ten minutes.',
        options: ['attends', 'attends pour', 'espère'],
        optionTranslations: {
          attends: 'waiting for',
          'attends pour': 'incorrect (extra "pour")',
          espère: 'hoping',
        },
        correct: 'attends',
        correctEn: 'waiting for',
        focus: 'attendre',
        explanation:
          'NEVER add « pour » after « attendre » — "for" is already built into the verb!',
      },
      {
        prompt: 'Je n’ai pas beaucoup de temps, donc je ______ vite à la maison.',
        promptEn: "I don't have much time, so I ______ home quickly.",
        options: ['rentre', 'retourne', 'dépense'],
        optionTranslations: {
          rentre: 'head back home',
          retourne: 'go back (somewhere else)',
          dépense: 'spend (money)',
        },
        correct: 'rentre',
        correctEn: 'head back home',
        focus: 'rentrer',
        explanation:
          '« Rentrer » is the natural French verb for going or coming back home.',
      },
      {
        prompt: 'Elle ______ son voyage au Canada à ses nouveaux collègues.',
        promptEn: 'She is ______ her trip to Canada to her new colleagues.',
        options: ['raconte', 'dit', 'parle'],
        optionTranslations: {
          raconte: 'telling (a story/trip)',
          dit: 'saying',
          parle: 'speaking',
        },
        correct: 'raconte',
        correctEn: 'telling (the story of)',
        focus: 'raconter',
        explanation:
          'Use « raconter » for telling a story, trip, or sequence of events.',
      },
      {
        prompt: 'Je ne veux pas ______ trop d’argent ce mois-ci.',
        promptEn: "I don't want to ______ too much money this month.",
        options: ['dépenser', 'passer', 'payer pour'],
        optionTranslations: {
          dépenser: 'spend (money/energy)',
          passer: 'spend (time) / take (an exam)',
          'payer pour': 'incorrect before direct object',
        },
        correct: 'dépenser',
        correctEn: 'spend (money)',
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
        promptEn: 'When I ______ a child, we used to spend our summers near the lake.',
        options: ['étais', 'ai été', 'serai'],
        optionTranslations: {
          étais: 'was (ongoing/habit — imparfait)',
          'ai été': 'was (one-time — passé composé)',
          serai: 'will be (future)',
        },
        correct: 'étais',
        correctEn: 'was (imperfect)',
        focus: 'imparfait (habit)',
        explanation:
          'Use the « imparfait » for background scenes, childhood memories, and repeated past habits.',
      },
      {
        prompt: 'Hier soir, pendant que je lisais, mon téléphone ______.',
        promptEn: 'Last night, while I was reading, my phone ______.',
        options: ['a sonné', 'sonnait', 'sonnera'],
        optionTranslations: {
          'a sonné': 'rang (sudden event)',
          sonnait: 'was ringing (ongoing)',
          sonnera: 'will ring (future)',
        },
        correct: 'a sonné',
        correctEn: 'rang',
        focus: 'passé composé (interruption)',
        explanation:
          'Use « passé composé » for a sudden, completed action interrupting an ongoing « imparfait » action.',
      },
      {
        prompt: 'Demain matin, je vous ______ les documents signés par courriel.',
        promptEn: 'Tomorrow morning, I ______ you the signed documents by email.',
        options: ['enverrai', 'envoyerai', 'envoie'],
        optionTranslations: {
          enverrai: 'will send (correct future)',
          envoyerai: 'incorrect stem',
          envoie: 'send (present)',
        },
        correct: 'enverrai',
        correctEn: 'will send',
        focus: 'envoyer (futur simple)',
        explanation:
          '« Envoyer » uses the irregular stem « enverr- » in both Futur simple and Conditionnel.',
      },
      {
        prompt: 'L’année prochaine, nous ______ enfin notre professeur à Montréal.',
        promptEn: 'Next year, we ______ finally ______ our teacher in Montreal.',
        options: ['verrons', 'voirons', 'voyons'],
        optionTranslations: {
          verrons: 'will see (correct future)',
          voirons: 'incorrect stem',
          voyons: 'see (present)',
        },
        correct: 'verrons',
        correctEn: 'will see',
        focus: 'voir (futur simple)',
        explanation:
          '« Voir » has an irregular double-r future stem: « je verrai, nous verrons ».',
      },
      {
        prompt: 'Pour réussir l’entretien, il ______ arriver dix minutes en avance.',
        promptEn: 'To pass the interview, it ______ be necessary to arrive ten minutes early.',
        options: ['faudra', 'falloir', 'fallait'],
        optionTranslations: {
          faudra: 'will be necessary (future)',
          falloir: 'to be necessary (infinitive)',
          fallait: 'was necessary (imperfect)',
        },
        correct: 'faudra',
        correctEn: 'will be necessary',
        focus: 'falloir (futur simple)',
        explanation:
          '« Falloir » in Futur simple is « il faudra » (and Conditionnel is « il faudrait »).',
      },
      {
        prompt: 'À votre place, je ______ cette option avant de signer le bail.',
        promptEn: 'In your place, I ______ this option before signing the lease.',
        options: ['vérifierais', 'vérifierai', 'vérifiais'],
        optionTranslations: {
          vérifierais: 'would check (conditional)',
          vérifierai: 'will check (future)',
          vérifiais: 'used to check (imperfect)',
        },
        correct: 'vérifierais',
        correctEn: 'would check',
        focus: 'conditionnel (advice)',
        explanation:
          'Use « conditionnel présent » after « à votre place » to give polite, high-scoring CLB 7+ advice.',
      },
      {
        prompt: 'Il ______ mieux réserver vos billets dès maintenant.',
        promptEn: 'It ______ be better to book your tickets right now.',
        options: ['vaudrait', 'valait', 'vaut pas'],
        optionTranslations: {
          vaudrait: 'would be worth/better',
          valait: 'was worth/better',
          'vaut pas': 'incorrect negation',
        },
        correct: 'vaudrait',
        correctEn: 'would be (better)',
        focus: 'valoir (conditionnel)',
        explanation:
          '« Il vaudrait mieux » ("it would be better") softens advice naturally in B2 speaking and writing.',
      },
      {
        prompt: 'Il faut que tu ______ plus de temps à l’écoute active chaque semaine.',
        promptEn: 'It is necessary that you ______ more time to active listening each week.',
        options: ['consacres', 'consacreras', 'consacrais'],
        optionTranslations: {
          consacres: 'devote (subjunctive)',
          consacreras: 'will devote (future)',
          consacrais: 'devoted (imperfect)',
        },
        correct: 'consacres',
        correctEn: 'devote (subjunctive)',
        focus: 'il faut que + subjonctif',
        explanation:
          '« Il faut que » always triggers the subjunctive present after « que ».',
      },
      {
        prompt: 'Bien qu’il ______ très froid dehors, nous sortons marcher un peu.',
        promptEn: 'Although it ______ very cold outside, we are going out for a short walk.',
        options: ['fasse', 'fait', 'fera'],
        optionTranslations: {
          fasse: 'is (subjunctive of faire)',
          fait: 'is (indicative present)',
          fera: 'will be (future)',
        },
        correct: 'fasse',
        correctEn: 'is (subjunctive)',
        focus: 'faire (subjonctif)',
        explanation:
          '« Bien que » triggers the subjunctive. The irregular subjunctive of « faire » is « fasse ».',
      },
      {
        prompt: 'Je doute que cette réunion ______ avant 17 heures aujourd’hui.',
        promptEn: 'I doubt that this meeting ______ before 5 p.m. today.',
        options: ['finisse', 'finit', 'finira'],
        optionTranslations: {
          finisse: 'ends/finishes (subjunctive)',
          finit: 'ends (indicative present)',
          finira: 'will end (future)',
        },
        correct: 'finisse',
        correctEn: 'ends/finishes (subjunctive)',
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
        promptEn: 'I have been studying French ______ six months to immigrate to Canada.',
        options: ['depuis', 'pendant', 'pour'],
        optionTranslations: {
          depuis: 'since / for (still ongoing)',
          pendant: 'for (completed duration)',
          pour: 'for (future intended duration)',
        },
        correct: 'depuis',
        correctEn: 'for / since (ongoing)',
        focus: 'depuis',
        explanation:
          'Use « depuis » + present tense for an action that started in the past and continues right now.',
      },
      {
        prompt: 'Nous allons ______ parc avec les enfants après le déjeuner.',
        promptEn: 'We are going ______ the park with the children after lunch.',
        options: ['au', 'à le', 'en'],
        optionTranslations: {
          au: 'to the (contraction of à + le)',
          'à le': 'incorrect uncontracted form',
          en: 'in / to (fem. countries)',
        },
        correct: 'au',
        correctEn: 'to the',
        focus: 'à + le = au',
        explanation:
          'Mandatory French contraction: « à + le » always becomes « au ».',
      },
      {
        prompt: 'Je vais ______ Canada cet automne pour visiter Ottawa.',
        promptEn: 'I am going ______ Canada this fall to visit Ottawa.',
        options: ['au', 'en', 'à'],
        optionTranslations: {
          au: 'to (masculine country)',
          en: 'to (feminine country)',
          à: 'to (a city)',
        },
        correct: 'au',
        correctEn: 'to (masculine country)',
        focus: 'country preposition',
        explanation:
          'Canada is masculine singular, so use « au Canada » (whereas feminine countries like la France use « en »).',
      },
      {
        prompt: 'Nous avons parlé ______ notre projet pendant une heure.',
        promptEn: 'We talked ______ our project for an hour.',
        options: ['de', 'pour', 'à'],
        optionTranslations: {
          de: 'about',
          pour: 'for',
          à: 'to (someone)',
        },
        correct: 'de',
        correctEn: 'about',
        focus: 'parler de',
        explanation:
          'Use « parler de » to mean "talk about something" and « parler à » to mean "talk to someone".',
      },
      {
        prompt: 'Est-ce que tu penses ______ changer de travail cette année ?',
        promptEn: 'Are you thinking ______ changing jobs this year?',
        options: ['à', 'pour', 'sur'],
        optionTranslations: {
          à: 'about (considering)',
          pour: 'for',
          sur: 'on',
        },
        correct: 'à',
        correctEn: 'about (considering)',
        focus: 'penser à',
        explanation:
          '« Penser à » = to think about/consider. « Penser de » is used only when asking for an opinion.',
      },
      {
        prompt: "J'ai vécu à Lyon ______ trois ans avant mon départ.",
        promptEn: 'I lived in Lyon ______ three years before my departure.',
        options: ['pendant', 'depuis', 'dans'],
        optionTranslations: {
          pendant: 'for (completed past duration)',
          depuis: 'since / for (still ongoing)',
          dans: 'in (future time)',
        },
        correct: 'pendant',
        correctEn: 'for (completed duration)',
        focus: 'pendant',
        explanation:
          'Use « pendant » with passé composé for a completed duration of time.',
      },
      {
        prompt: 'Le train part ______ dix minutes, dépêchons-nous !',
        promptEn: 'The train leaves ______ ten minutes, let’s hurry!',
        options: ['dans', 'depuis', 'pendant'],
        optionTranslations: {
          dans: 'in (from now, future)',
          depuis: 'since / for (ongoing)',
          pendant: 'during / for (duration)',
        },
        correct: 'dans',
        correctEn: 'in (from now)',
        focus: 'dans (future time)',
        explanation:
          'When talking about the future ("in 10 minutes from now"), use « dans ».',
      },
      {
        prompt: 'Elle apprend ______ conduire avant l’arrivée de l’hiver.',
        promptEn: 'She is learning ______ drive before winter arrives.',
        options: ['à', 'de', 'pour'],
        optionTranslations: {
          à: 'to (required after apprendre)',
          de: 'of / from',
          pour: 'in order to',
        },
        correct: 'à',
        correctEn: 'to',
        focus: 'apprendre à',
        explanation:
          '« Apprendre » is always followed by « à » before an infinitive verb.',
      },
      {
        prompt: 'Nous habitons ______ Ottawa, juste en face de la rivière.',
        promptEn: 'We live ______ Ottawa, right across from the river.',
        options: ['à', 'en', 'au'],
        optionTranslations: {
          à: 'in (for cities)',
          en: 'in (fem. countries/provinces)',
          au: 'in (masc. countries)',
        },
        correct: 'à',
        correctEn: 'in',
        focus: 'city preposition (à)',
        explanation:
          'Always use « à » before city names (à Ottawa, à Montréal, à Paris, à Vancouver).',
      },
      {
        prompt: 'Il faut éviter ______ faire la même erreur deux fois à l’examen.',
        promptEn: 'You must avoid ______ making the same mistake twice on the exam.',
        options: ['de', 'à', 'pour'],
        optionTranslations: {
          de: '(required after éviter)',
          à: 'incorrect after éviter',
          pour: 'in order to',
        },
        correct: 'de',
        correctEn: '(to avoid doing)',
        focus: 'éviter de',
        explanation:
          '« Éviter » always takes « de » before an infinitive verb: « éviter de faire ».',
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
        promptEn: 'Remote work saves time; ______, it can isolate some employees.',
        options: ['en revanche', 'grâce à', 'parce que'],
        optionTranslations: {
          'en revanche': 'on the other hand',
          'grâce à': 'thanks to',
          'parce que': 'because',
        },
        correct: 'en revanche',
        correctEn: 'on the other hand',
        focus: 'en revanche',
        explanation:
          '« En revanche » ("on the other hand") smoothly introduces a balanced downside in TCF Task 3 essays.',
      },
      {
        prompt: '______ la pluie forte, la cérémonie extérieure a eu lieu.',
        promptEn: '______ the heavy rain, the outdoor ceremony took place.',
        options: ['Malgré', 'Bien que', 'Parce que'],
        optionTranslations: {
          Malgré: 'despite (+ noun)',
          'Bien que': 'although (+ subjunctive clause)',
          'Parce que': 'because',
        },
        correct: 'Malgré',
        correctEn: 'despite',
        focus: 'malgré + noun',
        explanation:
          'Use « malgré » before a noun (« la pluie »). « Bien que » requires a clause with the subjunctive.',
      },
      {
        prompt: 'Nous avons réussi le projet ______ votre aide précieuse.',
        promptEn: 'We succeeded in the project ______ your valuable help.',
        options: ['grâce à', 'à cause de', 'malgré'],
        optionTranslations: {
          'grâce à': 'thanks to (positive cause)',
          'à cause de': 'because of (negative cause)',
          malgré: 'despite',
        },
        correct: 'grâce à',
        correctEn: 'thanks to',
        focus: 'grâce à',
        explanation:
          'Use « grâce à » for positive causes ("thanks to"), and « à cause de » for negative causes.',
      },
      {
        prompt: '______ je sois d’accord sur le principe, je vois deux obstacles.',
        promptEn: '______ I agree in principle, I see two obstacles.',
        options: ['Bien que', 'Malgré', 'Puisque'],
        optionTranslations: {
          'Bien que': 'although (+ subjunctive)',
          Malgré: 'despite (+ noun)',
          Puisque: 'since / given that',
        },
        correct: 'Bien que',
        correctEn: 'although',
        focus: 'bien que + subjonctif',
        explanation:
          'Notice « sois » (subjunctive of être) — « bien que » always triggers the subjunctive for high CLB 7+ marks.',
      },
      {
        prompt: 'Le loyer augmente rapidement ; ______, beaucoup quittent le centre-ville.',
        promptEn: 'Rent is rising quickly; ______, many people are leaving downtown.',
        options: ['par conséquent', 'cependant', 'au contraire'],
        optionTranslations: {
          'par conséquent': 'consequently / therefore',
          cependant: 'however',
          'au contraire': 'on the contrary',
        },
        correct: 'par conséquent',
        correctEn: 'consequently / therefore',
        focus: 'par conséquent',
        explanation:
          '« Par conséquent » introduces a logical result ("consequently / therefore").',
      },
      {
        prompt: 'Il faut protéger l’environnement ______ il s’agit de notre avenir commun.',
        promptEn: 'We must protect the environment ______ it is about our shared future.',
        options: ['puisque', 'donc', 'pourtant'],
        optionTranslations: {
          puisque: 'since / given that',
          donc: 'therefore / so',
          pourtant: 'yet / however',
        },
        correct: 'puisque',
        correctEn: 'since / given that',
        explanation:
          '« Puisque » ("since / given that") introduces a reason already known or accepted by the listener.',
        focus: 'puisque',
      },
      {
        prompt: '______ les transports publics sont fiables, je préfère prendre le bus.',
        promptEn: '______ public transit is reliable, I prefer taking the bus.',
        options: ['Comme', 'Alors', 'Pourtant'],
        optionTranslations: {
          Comme: 'as / since (at start)',
          Alors: 'so / then',
          Pourtant: 'yet / nevertheless',
        },
        correct: 'Comme',
        correctEn: 'as / since',
        focus: 'comme (cause at start)',
        explanation:
          'Place « Comme » ("as / since") at the very beginning of a sentence to state a cause naturally.',
      },
      {
        prompt: 'Cette mesure semble coûteuse ; ______, elle est indispensable à long terme.',
        promptEn: 'This measure seems expensive; ______, it is essential in the long term.',
        options: ['néanmoins', 'ainsi', 'car'],
        optionTranslations: {
          néanmoins: 'nevertheless / nonetheless',
          ainsi: 'thus / in this way',
          car: 'for / because',
        },
        correct: 'néanmoins',
        correctEn: 'nevertheless',
        focus: 'néanmoins',
        explanation:
          '« Néanmoins » ("nevertheless") adds refined formal contrast valued in B2 writing.',
      },
      {
        prompt: 'De nos jours, beaucoup de jeunes préfèrent louer ______ acheter une maison.',
        promptEn: 'Nowadays, many young people prefer renting ______ buying a house.',
        options: ['plutôt que d’', 'à cause d’', 'malgré'],
        optionTranslations: {
          'plutôt que d’': 'rather than (+ infinitive)',
          'à cause d’': 'because of',
          malgré: 'despite',
        },
        correct: 'plutôt que d’',
        correctEn: 'rather than',
        focus: 'plutôt que de',
        explanation:
          'Use « plutôt que de + infinitive » ("rather than doing") for clean B2 comparisons in speaking and writing.',
      },
      {
        prompt: 'Nous devons agir dès maintenant ______ l’inflation continue d’augmenter.',
        promptEn: 'We must act right now ______ inflation keeps rising.',
        options: ['d’autant plus que', 'grâce à', 'cependant'],
        optionTranslations: {
          'd’autant plus que': 'especially since / all the more because',
          'grâce à': 'thanks to',
          cependant: 'however',
        },
        correct: 'd’autant plus que',
        correctEn: 'especially since',
        focus: 'd’autant plus que',
        explanation:
          '« D’autant plus que » ("especially since") adds strong B2/C1 nuance when reinforcing your main argument.',
      },
    ],
  },
];

export const ALL_QUIZ_TOPICS = [...SECTION_QUIZZES, ...SKILL_QUIZZES, ...MEGA_QUIZZES];

// Backward-compatible alias
export const QUIZ_TOPICS = ALL_QUIZ_TOPICS;

export const getClbBand = (averagePercent) => {
  if (averagePercent >= 85) return { label: 'CLB 8–9 Ready', tone: 'pine' };
  if (averagePercent >= 70) return { label: 'CLB 7 Target', tone: 'royal' };
  if (averagePercent >= 55) return { label: 'CLB 5–6 Progress', tone: 'amber' };
  return { label: 'Foundation Stage', tone: 'crimson' };
};
