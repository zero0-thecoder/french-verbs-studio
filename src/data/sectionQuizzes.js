export const SECTION_QUIZZES = [
  {
    id: 'quiz-core-essentials',
    sectionId: 'core-essentials',
    sectionNumber: '01',
    category: 'section',
    title: 'Core Building-Block Verbs',
    skill: 'Section 01 · Foundations',
    targetLevel: 'A1 – B2',
    description:
      'Test être, avoir, aller, faire, pouvoir, vouloir, devoir, and falloir — including irregular forms, weather/age idioms, and obligation.',
    questions: [
      {
        prompt: "Quel âge as-tu ? — J'______ vingt-huit ans.",
        promptEn: 'How old are you? — I ______ twenty-eight years old.',
        options: ['ai', 'suis', 'fais'],
        optionTranslations: {
          ai: 'have (correct for age)',
          suis: 'am',
          fais: 'do / make',
        },
        correct: 'ai',
        correctEn: 'have (lit. I have 28 years)',
        focus: 'avoir',
        explanation:
          'French uses « avoir » (to have) for age: j’ai 28 ans, never « je suis 28 ans ».',
      },
      {
        prompt: 'Vous ______ du sport combien de fois par semaine ?',
        promptEn: 'How many times a week do you ______ sports?',
        options: ['faites', 'faisez', 'faisons'],
        optionTranslations: {
          faites: 'do (vous — correct)',
          faisez: 'incorrect form',
          faisons: 'do (nous)',
        },
        correct: 'faites',
        correctEn: 'do',
        focus: 'faire',
        explanation:
          '« Vous faites » is one of the most important irregular « vous » forms in French.',
      },
      {
        prompt: 'Il ______ présenter son passeport valide à l’entrée de la salle d’examen.',
        promptEn: 'One ______ present a valid passport at the entrance of the exam room.',
        options: ['faut', 'doit', 'peut'],
        optionTranslations: {
          faut: 'is necessary (il faut)',
          doit: 'must (needs a person)',
          peut: 'can (needs a person)',
        },
        correct: 'faut',
        correctEn: 'is necessary (must)',
        focus: 'falloir',
        explanation:
          '« Falloir » is strictly impersonal (« il faut + infinitive ») to state a general rule or necessity.',
      },
      {
        prompt: 'Pour réussir le TCF Canada, tu ______ t’entraîner chaque jour.',
        promptEn: 'To pass the TCF Canada, you ______ practice every day.',
        options: ['dois', 'faut', 'es'],
        optionTranslations: {
          dois: 'must / have to (tu)',
          faut: 'is necessary (only with il)',
          es: 'are',
        },
        correct: 'dois',
        correctEn: 'must / have to',
        focus: 'devoir',
        explanation:
          'Use « devoir » with personal subjects (tu dois, vous devez). « Il faut » only works with « il ».',
      },
      {
        prompt: 'Excusez-moi, je ______ un café allongé sans sucre, s’il vous plaît.',
        promptEn: 'Excuse me, I ______ an americano without sugar, please.',
        options: ['voudrais', 'veux', 'dois'],
        optionTranslations: {
          voudrais: 'would like (polite)',
          veux: 'want (too blunt)',
          dois: 'must',
        },
        correct: 'voudrais',
        correctEn: 'would like',
        focus: 'vouloir (conditionnel)',
        explanation:
          'On TCF Canada speaking tasks, always soften requests with « je voudrais » (conditionnel) instead of blunt « je veux ».',
      },
      {
        prompt: 'Il ______ très froid à Winnipeg au mois de janvier.',
        promptEn: 'It ______ very cold in Winnipeg in January.',
        options: ['fait', 'est', 'a'],
        optionTranslations: {
          fait: 'is (weather idiom: il fait)',
          est: 'is (not used for weather)',
          a: 'has',
        },
        correct: 'fait',
        correctEn: 'is (weather)',
        focus: 'faire (weather)',
        explanation:
          'Use « il fait + weather adjective » (il fait froid, il fait beau, il fait chaud).',
      },
    ],
  },
  {
    id: 'quiz-action-objects',
    sectionId: 'action-objects',
    sectionNumber: '02',
    category: 'section',
    title: 'Everyday Action, Taking & Putting',
    skill: 'Section 02 · Foundations',
    targetLevel: 'A2 – B1',
    description:
      'Practice prendre, mettre, donner, trouver, garder, laisser, porter, and montrer in natural Canadian daily contexts.',
    questions: [
      {
        prompt: 'Chaque matin, je ______ le métro pour aller au centre-ville.',
        promptEn: 'Every morning, I ______ the subway to go downtown.',
        options: ['prends', 'mets', 'porte'],
        optionTranslations: {
          prends: 'take',
          mets: 'put (on)',
          porte: 'wear / carry',
        },
        correct: 'prends',
        correctEn: 'take',
        focus: 'prendre',
        explanation:
          'Use « prendre » for transportation (prendre le métro, le bus, le train) and ordering food or drinks.',
      },
      {
        prompt: 'En hiver, il faut toujours ______ un manteau chaud avant de sortir.',
        promptEn: 'In winter, you always have to ______ a warm coat before going out.',
        options: ['mettre', 'laisser', 'garder'],
        optionTranslations: {
          mettre: 'put on',
          laisser: 'leave (behind)',
          garder: 'keep',
        },
        correct: 'mettre',
        correctEn: 'put on',
        focus: 'mettre',
        explanation:
          '« Mettre » means to put on clothing. Once you are already wearing it, use « porter ».',
      },
      {
        prompt: 'Elle ______ une veste bleue très élégante pour son entretien.',
        promptEn: 'She ______ a very elegant blue jacket for her interview.',
        options: ['porte', 'met', 'laisse'],
        optionTranslations: {
          porte: 'is wearing',
          met: 'is putting on',
          laisse: 'is leaving',
        },
        correct: 'porte',
        correctEn: 'is wearing',
        focus: 'porter',
        explanation:
          'Use « porter » to describe clothing someone is wearing (or carrying something heavy).',
      },
      {
        prompt: 'Pouvez-vous ______ vos papiers d’identité à l’agent d’accueil ?',
        promptEn: 'Can you ______ your ID papers to the reception agent?',
        options: ['montrer', 'trouver', 'garder'],
        optionTranslations: {
          montrer: 'show',
          trouver: 'find',
          garder: 'keep',
        },
        correct: 'montrer',
        correctEn: 'show',
        focus: 'montrer',
        explanation:
          '« Montrer quelque chose à quelqu’un » means to show something to someone.',
      },
      {
        prompt: 'J’ai ______ mon portefeuille sur la table de la cuisine ce matin.',
        promptEn: 'I ______ my wallet on the kitchen table this morning.',
        options: ['laissé', 'gardé', 'donné'],
        optionTranslations: {
          laissé: 'left (behind)',
          gardé: 'kept',
          donné: 'gave',
        },
        correct: 'laissé',
        correctEn: 'left (behind)',
        focus: 'laisser',
        explanation:
          '« Laisser » means to leave an object behind somewhere (never use « partir » for leaving an item!).',
      },
      {
        prompt: 'Comment ______-vous la nouvelle bibliothèque municipale ?',
        promptEn: 'How do you ______ the new public library?',
        options: ['trouvez', 'gardez', 'montrez'],
        optionTranslations: {
          trouvez: 'find (think of)',
          gardez: 'keep',
          montrez: 'show',
        },
        correct: 'trouvez',
        correctEn: 'find (think of)',
        focus: 'trouver (opinion)',
        explanation:
          '« Trouver » is a natural B1–B2 verb for asking or giving an opinion ("What do you think of...?").',
      },
    ],
  },
  {
    id: 'quiz-sleep-routine',
    sectionId: 'sleep-routine',
    sectionNumber: '03',
    category: 'section',
    title: 'Daily Routine & Sleep Verbs',
    skill: 'Section 03 · Daily Routine',
    targetLevel: 'A2 – B1',
    description:
      'Stop confusing se réveiller / se lever, se coucher / s’endormir / dormir / endormir, plus reflexive passé composé agreements.',
    questions: [
      {
        prompt: 'En général, je ______ à 22h30 pour lire un chapitre avant de dormir.',
        promptEn: 'In general, I ______ at 10:30 p.m. to read a chapter before sleeping.',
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
          '« Se coucher » means to physically get into bed; « dormir » means to already be asleep.',
      },
      {
        prompt: 'Je suis épuisé ce soir, je ______ en moins de cinq minutes !',
        promptEn: 'I am exhausted tonight, I ______ in less than five minutes!',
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
          "« S'endormir » describes falling asleep. Without « se », « endormir » means putting someone else to sleep.",
      },
      {
        prompt: 'Le papa lit une histoire douce pour ______ le bébé.',
        promptEn: 'The dad reads a gentle story to ______ the baby.',
        options: ['endormir', "s'endormir", 'se coucher'],
        optionTranslations: {
          endormir: 'put (someone) to sleep',
          "s'endormir": 'fall asleep (oneself)',
          'se coucher': 'go to bed',
        },
        correct: 'endormir',
        correctEn: 'put to sleep',
        focus: 'endormir',
        explanation:
          'No reflexive pronoun here because someone else (le bébé) is being put to sleep.',
      },
      {
        prompt: 'Mon réveil sonne à 6h30, mais je ______ seulement à 6h45.',
        promptEn: 'My alarm rings at 6:30 a.m., but I only ______ at 6:45 a.m.',
        options: ['me lève', 'me réveille', "m'habille"],
        optionTranslations: {
          'me lève': 'get out of bed',
          'me réveille': 'wake up',
          "m'habille": 'get dressed',
        },
        correct: 'me lève',
        correctEn: 'get up (out of bed)',
        focus: 'se lever',
        explanation:
          '« Se réveiller » = wake up (open eyes). « Se lever » = physically get out of bed.',
      },
      {
        prompt: 'Hier matin, elle ______ très vite pour ne pas rater son bus.',
        promptEn: 'Yesterday morning, she ______ very quickly so as not to miss her bus.',
        options: ["s'est préparée", "s'a préparé", "est s'est préparée"],
        optionTranslations: {
          "s'est préparée": 'got ready (fem. agreement)',
          "s'a préparé": 'incorrect auxiliary (avoir)',
          "est s'est préparée": 'incorrect doubled verb',
        },
        correct: "s'est préparée",
        correctEn: 'got ready',
        focus: 'se préparer (passé composé)',
        explanation:
          'All reflexive verbs use « être » in passé composé, and the past participle agrees with a feminine subject (« -e »).',
      },
      {
        prompt: 'Les enfants ______ déjà avant le départ pour l’école.',
        promptEn: 'The children ______ already before leaving for school.',
        options: ["s'habillent", "s'habillions", 'habillent'],
        optionTranslations: {
          "s'habillent": 'get dressed (they)',
          "s'habillions": 'incorrect subject (nous)',
          habillent: 'dress (someone else)',
        },
        correct: "s'habillent",
        correctEn: 'are getting dressed',
        focus: "s'habiller",
        explanation:
          'Remember the reflexive pronoun « s’ » before vowel/silent-h verbs like « habiller » when dressing yourself.',
      },
    ],
  },
  {
    id: 'quiz-knowing-thinking',
    sectionId: 'knowing-thinking',
    sectionNumber: '04',
    category: 'section',
    title: 'Knowing, Thinking & Waiting',
    skill: 'Section 04 · Thinking',
    targetLevel: 'A2 – B2',
    description:
      'Nail savoir vs. connaître, attendre vs. espérer vs. s’attendre à, penser, croire, réfléchir, and se souvenir de.',
    questions: [
      {
        prompt: 'Est-ce que vous ______ parler français couramment ?',
        promptEn: 'Do you ______ how to speak French fluently?',
        options: ['savez', 'connaissez', 'pensez'],
        optionTranslations: {
          savez: 'know (how to)',
          connaissez: 'know (be familiar with)',
          pensez: 'think',
        },
        correct: 'savez',
        correctEn: 'know (how to)',
        focus: 'savoir',
        explanation:
          'Use « savoir » before an infinitive verb to express a learned skill (savoir parler, savoir conduire).',
      },
      {
        prompt: 'Je ______ très bien le quartier du Plateau à Montréal.',
        promptEn: 'I ______ the Plateau neighborhood in Montreal very well.',
        options: ['connais', 'sais', 'crois'],
        optionTranslations: {
          connais: 'know (am familiar with)',
          sais: 'know (a fact/skill)',
          crois: 'believe',
        },
        correct: 'connais',
        correctEn: 'know (am familiar with)',
        focus: 'connaître',
        explanation:
          'Use « connaître » for familiarity with places, cities, people, or books.',
      },
      {
        prompt: "J'______ le bus devant la gare depuis quinze minutes.",
        promptEn: 'I have been ______ the bus in front of the station for fifteen minutes.',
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
          'Never add « pour » after « attendre » — the meaning "to wait for" is already built in.',
      },
      {
        prompt: 'Je ______ encore de la date exacte de mon arrivée au Canada.',
        promptEn: 'I still ______ the exact date of my arrival in Canada.',
        options: ['me souviens', 'souviens', 'réfléchis'],
        optionTranslations: {
          'me souviens': 'remember (reflexive)',
          souviens: 'missing reflexive "me"',
          réfléchis: 'think carefully',
        },
        correct: 'me souviens',
        correctEn: 'remember',
        focus: 'se souvenir de',
        explanation:
          '« Se souvenir de » is always reflexive and always followed by « de » (je m’en souviens).',
      },
      {
        prompt: 'Nous ne ______ pas à un hiver aussi long cette année.',
        promptEn: 'We were not ______ such a long winter this year.',
        options: ['nous attendons', 'attendons', 'espérons'],
        optionTranslations: {
          'nous attendons': 'expect (s’attendre à)',
          attendons: 'wait for',
          espérons: 'hope',
        },
        correct: 'nous attendons',
        correctEn: 'expect',
        focus: "s'attendre à",
        explanation:
          '« S’attendre à » means to expect (emotionally or mentally), whereas « attendre » means to wait physically.',
      },
      {
        prompt: 'Avant de signer ce contrat, il vaut mieux ______ quelques jours.',
        promptEn: 'Before signing this contract, it is better to ______ for a few days.',
        options: ['réfléchir', 'connaître', 'espérer'],
        optionTranslations: {
          réfléchir: 'think it over',
          connaître: 'know',
          espérer: 'hope',
        },
        correct: 'réfléchir',
        correctEn: 'think carefully / reflect',
        focus: 'réfléchir',
        explanation:
          '« Réfléchir à » means to think carefully or ponder before making a decision.',
      },
    ],
  },
  {
    id: 'quiz-speaking-comm',
    sectionId: 'speaking-comm',
    sectionNumber: '05',
    category: 'section',
    title: 'Speaking & Communication Verbs',
    skill: 'Section 05 · Communication',
    targetLevel: 'A2 – B2',
    description:
      'Drill parler, dire, raconter, demander, répondre, écouter, entendre, expliquer, proposer, and refuser with exact prepositions.',
    questions: [
      {
        prompt: 'Qu’est-ce que vous ______ ? Je n’ai pas bien saisi la question.',
        promptEn: 'What are you ______? I did not catch the question well.',
        options: ['dites', 'disez', 'parlez'],
        optionTranslations: {
          dites: 'saying (vous — correct)',
          disez: 'incorrect form',
          parlez: 'speaking',
        },
        correct: 'dites',
        correctEn: 'saying',
        focus: 'dire',
        explanation:
          'Like « vous faites », « dire » has an irregular « vous » form: « vous dites » (never « vous disez »).',
      },
      {
        prompt: 'Elle ______ son premier hiver à Ottawa à ses collègues.',
        promptEn: 'She is ______ her colleagues about her first winter in Ottawa.',
        options: ['raconte', 'dit', 'demande'],
        optionTranslations: {
          raconte: 'telling (a story/experience)',
          dit: 'saying',
          demande: 'asking',
        },
        correct: 'raconte',
        correctEn: 'telling (the story of)',
        focus: 'raconter',
        explanation:
          'Use « raconter » for telling a story, trip, or sequence of events.',
      },
      {
        prompt: 'Il y a un peu de bruit dans la salle : est-ce que vous m’______ bien ?',
        promptEn: 'There is a bit of noise in the room: can you ______ me clearly?',
        options: ['entendez', 'écoutez', 'répondez'],
        optionTranslations: {
          entendez: 'hear (passive)',
          écoutez: 'listen to (active)',
          répondez: 'answer',
        },
        correct: 'entendez',
        correctEn: 'hear',
        focus: 'entendre vs écouter',
        explanation:
          '« Entendre » means to hear passively (able to catch the sound). « Écouter » means to listen attentively.',
      },
      {
        prompt: 'Il faut ______ au courriel de l’université avant vendredi midi.',
        promptEn: 'You must ______ to the university’s email before Friday noon.',
        options: ['répondre', 'demander', 'écouter'],
        optionTranslations: {
          répondre: 'reply / answer',
          demander: 'ask',
          écouter: 'listen',
        },
        correct: 'répondre',
        correctEn: 'reply / respond',
        focus: 'répondre à',
        explanation:
          '« Répondre » always takes « à » before a person or message (« répondre au courriel »).',
      },
      {
        prompt: 'Le directeur ______ une solution flexible pour les employés en télétravail.',
        promptEn: 'The director ______ a flexible solution for remote employees.',
        options: ['propose', 'refuse', 'parle'],
        optionTranslations: {
          propose: 'proposes / suggests',
          refuse: 'refuses',
          parle: 'speaks',
        },
        correct: 'propose',
        correctEn: 'proposes / suggests',
        focus: 'proposer',
        explanation:
          'Use « proposer de + infinitive » or « proposer + noun » to suggest an idea on TCF writing tasks.',
      },
      {
        prompt: 'La candidate ______ le poste parce que le trajet est trop long.',
        promptEn: 'The candidate ______ the position because the commute is too long.',
        options: ['refuse', 'explique', 'écoute'],
        optionTranslations: {
          refuse: 'declines / refuses',
          explique: 'explains',
          écoute: 'listens',
        },
        correct: 'refuse',
        correctEn: 'declines / refuses',
        focus: 'refuser',
        explanation:
          '« Refuser + noun » or « refuser de + infinitive » is essential for polite TCF Task 2/3 letters.',
      },
    ],
  },
  {
    id: 'quiz-bringing-taking',
    sectionId: 'bringing-taking',
    sectionNumber: '06',
    category: 'section',
    title: 'Bringing, Sending & Opening',
    skill: 'Section 06 · Movement',
    targetLevel: 'A2 – B2',
    description:
      'Distinguish apporter / amener / emporter / emmener cleanly, plus recevoir, envoyer, offrir, and ouvrir.',
    questions: [
      {
        prompt: 'Bonjour, un croissant et un café ______ s’il vous plaît.',
        promptEn: 'Hello, a croissant and a coffee ______ please.',
        options: ['à emporter', 'à apporter', 'à emmener'],
        optionTranslations: {
          'à emporter': 'to go / takeout',
          'à apporter': 'to bring (a thing here)',
          'à emmener': 'to take (a person away)',
        },
        correct: 'à emporter',
        correctEn: 'to go / takeout',
        focus: 'emporter',
        explanation:
          '« Emporter » = take a thing away with you (takeout). « Apporter » = bring a thing here.',
      },
      {
        prompt: 'Demain, j’______ mes enfants au musée des Beaux-Arts.',
        promptEn: 'Tomorrow, I am ______ my children to the Museum of Fine Arts.',
        options: ['emmène', 'emporte', 'apporte'],
        optionTranslations: {
          emmène: 'taking (a person)',
          emporte: 'taking (an object)',
          apporte: 'bringing (an object)',
        },
        correct: 'emmène',
        correctEn: 'taking (a person)',
        focus: 'emmener',
        explanation:
          'Use « emmener » when taking a person (or pet) with you to another place.',
      },
      {
        prompt: 'Tu peux ______ ton ordinateur portable chez moi ce soir ?',
        promptEn: 'Can you ______ your laptop to my place tonight?',
        options: ['apporter', 'amener', 'emmener'],
        optionTranslations: {
          apporter: 'bring (an object)',
          amener: 'bring (a person)',
          emmener: 'take (a person)',
        },
        correct: 'apporter',
        correctEn: 'bring (an object)',
        focus: 'apporter',
        explanation:
          '« Apporter » = bring an object toward the listener/speaker’s destination.',
      },
      {
        prompt: 'Nous vous ______ les résultats officiels par courriel la semaine prochaine.',
        promptEn: 'We ______ you the official results by email next week.',
        options: ['enverrons', 'envoyerons', 'recevrons'],
        optionTranslations: {
          enverrons: 'will send (correct)',
          envoyerons: 'incorrect stem',
          recevrons: 'will receive',
        },
        correct: 'enverrons',
        correctEn: 'will send',
        focus: 'envoyer (futur simple)',
        explanation:
          '« Envoyer » has an irregular future stem: « enverr- » (j’enverrai, nous enverrons).',
      },
      {
        prompt: 'Elle ______ une très bonne nouvelle de la part du consulat hier.',
        promptEn: 'She ______ very good news from the consulate yesterday.',
        options: ['a reçu', 'a recu', 'est reçue'],
        optionTranslations: {
          'a reçu': 'received (correct cedilla)',
          'a recu': 'missing cedilla ç',
          'est reçue': 'is received (passive)',
        },
        correct: 'a reçu',
        correctEn: 'received',
        focus: 'recevoir',
        explanation:
          'Do not forget the cedilla « ç » in « reçu » so the c stays soft like an /s/ sound.',
      },
      {
        prompt: 'Pour son anniversaire, mes amis m’ont ______ un beau livre de cuisine.',
        promptEn: 'For her birthday, my friends ______ me a lovely cookbook.',
        options: ['offert', 'offri', 'ouvert'],
        optionTranslations: {
          offert: 'gifted / gave (correct)',
          offri: 'incorrect past participle',
          ouvert: 'opened',
        },
        correct: 'offert',
        correctEn: 'gave / gifted',
        focus: 'offrir',
        explanation:
          '« Offrir » and « ouvrir » have irregular past participles ending in -ert: « offert », « ouvert ».',
      },
    ],
  },
  {
    id: 'quiz-returning-movement',
    sectionId: 'returning-movement',
    sectionNumber: '07',
    category: 'section',
    title: 'Movement, Returning & Visiting',
    skill: 'Section 07 · Movement',
    targetLevel: 'A2 – B2',
    description:
      'Master venir, retourner, revenir, rentrer, visiter vs. rendre visite à, partir, sortir, entrer, and arriver.',
    questions: [
      {
        prompt: 'Ce week-end, je vais ______ mes grands-parents à Sherbrooke.',
        promptEn: 'This weekend, I am going to ______ my grandparents in Sherbrooke.',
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
          'Always use « rendre visite à » for people. « Visiter » is strictly for places, museums, and cities.',
      },
      {
        prompt: 'Il est déjà minuit, je ______ vite chez moi en métro.',
        promptEn: 'It is already midnight, I am ______ home quickly by subway.',
        options: ['rentre', 'retourne', 'pars'],
        optionTranslations: {
          rentre: 'heading back home',
          retourne: 'going back (elsewhere)',
          pars: 'leaving',
        },
        correct: 'rentre',
        correctEn: 'heading back home',
        focus: 'rentrer',
        explanation:
          '« Rentrer » is the natural French verb for returning home (rentrer à la maison / chez soi).',
      },
      {
        prompt: 'Si tu es encore au bureau, est-ce que tu ______ avant 18h ?',
        promptEn: 'If you are still at the office, are you ______ before 6 p.m.?',
        options: ['reviens', 'retournes', 'sors'],
        optionTranslations: {
          reviens: 'coming back (here)',
          retournes: 'going back (there)',
          sors: 'going out',
        },
        correct: 'reviens',
        correctEn: 'coming back (here)',
        focus: 'revenir',
        explanation:
          'Use « revenir » when coming back to where the speaker currently is; « retourner » means going back there.',
      },
      {
        prompt: 'Hier soir, Sophie et Marie ______ à l’aéroport à 20h30.',
        promptEn: 'Last night, Sophie and Marie ______ at the airport at 8:30 p.m.',
        options: ['sont arrivées', 'ont arrivé', 'sont arrivé'],
        optionTranslations: {
          'sont arrivées': 'arrived (être + fem. pl.)',
          'ont arrivé': 'incorrect auxiliary (avoir)',
          'sont arrivé': 'missing fem. plural agreement',
        },
        correct: 'sont arrivées',
        correctEn: 'arrived',
        focus: 'arriver (être agreement)',
        explanation:
          'DR MRS VANDERTRAMP verbs like « arriver » use « être » and agree in gender and number (« arrivées »).',
      },
      {
        prompt: 'Nous ______ en vacances au Nouveau-Brunswick samedi matin.',
        promptEn: 'We are ______ on vacation to New Brunswick Saturday morning.',
        options: ['partons', 'sortons', 'entrons'],
        optionTranslations: {
          partons: 'leaving (for a trip)',
          sortons: 'going out (socially)',
          entrons: 'entering',
        },
        correct: 'partons',
        correctEn: 'leaving (going away)',
        focus: 'partir',
        explanation:
          'Use « partir » for leaving on a trip or leaving a place for an extended time (« partir en vacances »).',
      },
      {
        prompt: 'Ce soir, mes amis ______ au restaurant pour fêter la fin des examens.',
        promptEn: 'Tonight, my friends are ______ to the restaurant to celebrate the end of exams.',
        options: ['sortent', 'partent', 'rentrent'],
        optionTranslations: {
          sortent: 'going out (socially)',
          partent: 'leaving (for a place/trip)',
          rentrent: 'going back home',
        },
        correct: 'sortent',
        correctEn: 'going out',
        focus: 'sortir',
        explanation:
          'Use « sortir » for going out socially (au restaurant, au cinéma, avec des amis).',
      },
    ],
  },
  {
    id: 'quiz-spending-work',
    sectionId: 'spending-work',
    sectionNumber: '08',
    category: 'section',
    title: 'Work, Money & Everyday Progress',
    skill: 'Section 08 · Daily Life',
    targetLevel: 'A2 – B2',
    description:
      'Practice passer, dépenser, gagner, payer, travailler, chercher, télécharger, choisir, finir, and commencer.',
    questions: [
      {
        prompt: 'Je ne veux pas ______ trop d’argent pendant les fêtes cette année.',
        promptEn: "I don't want to ______ too much money during the holidays this year.",
        options: ['dépenser', 'passer', 'payer pour'],
        optionTranslations: {
          dépenser: 'spend (money)',
          passer: 'spend (time) / take (exam)',
          'payer pour': 'incorrect extra "pour"',
        },
        correct: 'dépenser',
        correctEn: 'spend (money)',
        focus: 'dépenser',
        explanation:
          'Use « dépenser » for money or energy. « Passer » is for spending time or taking an exam.',
      },
      {
        prompt: 'Vendredi prochain, elle va ______ son examen de français TCF Canada.',
        promptEn: 'Next Friday, she is going to ______ her TCF Canada French exam.',
        options: ['passer', 'réussir', 'dépenser'],
        optionTranslations: {
          passer: 'take / sit (an exam)',
          réussir: 'pass (succeed on)',
          dépenser: 'spend (money)',
        },
        correct: 'passer',
        correctEn: 'take / sit (an exam)',
        focus: 'passer un examen',
        explanation:
          'Careful! « Passer un examen » means to TAKE an exam. To pass it, use « réussir un examen ».',
      },
      {
        prompt: 'J’ai ______ mon loyer par virement ce matin.',
        promptEn: 'I ______ my rent by bank transfer this morning.',
        options: ['payé', 'payé pour', 'dépensé pour'],
        optionTranslations: {
          payé: 'paid (no "pour" needed)',
          'payé pour': 'incorrect extra "pour"',
          'dépensé pour': 'incorrect phrasing',
        },
        correct: 'payé',
        correctEn: 'paid',
        focus: 'payer (no pour)',
        explanation:
          'Never add « pour » after « payer » before the item you bought: « payer le loyer », « payer le café ».',
      },
      {
        prompt: 'Vous devez ______ le formulaire officiel en format PDF sur le site.',
        promptEn: 'You must ______ the official PDF form from the website.',
        options: ['télécharger', 'chercher', 'gagner'],
        optionTranslations: {
          télécharger: 'download',
          chercher: 'search for',
          gagner: 'win / earn',
        },
        correct: 'télécharger',
        correctEn: 'download',
        focus: 'télécharger',
        explanation:
          '« Télécharger » = download. (For "upload", French speakers often say « téléverser » in Canada.)',
      },
      {
        prompt: 'Nous ______ nos cours de préparation lundi prochain à 9 heures.',
        promptEn: 'We ______ our prep classes next Monday at 9 a.m.',
        options: ['commençons', 'commencons', 'finissons'],
        optionTranslations: {
          commençons: 'begin / start (with ç)',
          commencons: 'missing cedilla ç',
          finissons: 'finish',
        },
        correct: 'commençons',
        correctEn: 'begin / start',
        focus: 'commencer (cedilla)',
        explanation:
          'With -cer verbs like « commencer », add a cedilla « ç » before « -ons »: « nous commençons ».',
      },
      {
        prompt: 'Pour votre parcours d’immigration, quelle province ______-vous ?',
        promptEn: 'For your immigration path, which province are you ______?',
        options: ['choisissez', 'choisez', 'travaillez'],
        optionTranslations: {
          choisissez: 'choosing (correct -iss-)',
          choisez: 'incorrect form',
          travaillez: 'working',
        },
        correct: 'choisissez',
        correctEn: 'choosing',
        focus: 'choisir (-ir pattern)',
        explanation:
          'Regular -ir verbs like « choisir » and « finir » take « -iss- » in the plural: « vous choisissez ».',
      },
    ],
  },
  {
    id: 'quiz-exams-study',
    sectionId: 'exams-study',
    sectionNumber: '09',
    category: 'section',
    title: 'Study, Exams & Comprehension',
    skill: 'Section 09 · Study & Skills',
    targetLevel: 'A2 – B2',
    description:
      'Test réussir, échouer, essayer, comprendre, apprendre, écrire, lire, voir, and regarder in exam scenarios.',
    questions: [
      {
        prompt: 'Grâce à son travail régulier, Karim ______ son test avec le niveau CLB 8.',
        promptEn: 'Thanks to his steady work, Karim ______ his test with a CLB 8 level.',
        options: ['a réussi', 'a passé', 'a échoué'],
        optionTranslations: {
          'a réussi': 'passed (succeeded)',
          'a passé': 'took / sat',
          'a échoué': 'failed',
        },
        correct: 'a réussi',
        correctEn: 'passed',
        focus: 'réussir',
        explanation:
          '« Réussir un examen » means to pass/succeed on an exam (as opposed to « passer », to take it).',
      },
      {
        prompt: 'Il ne faut pas se décourager si l’on ______ à la première tentative.',
        promptEn: 'You shouldn’t get discouraged if you ______ on the first try.',
        options: ['échoue', 'réussit', 'comprend'],
        optionTranslations: {
          échoue: 'fail',
          réussit: 'pass / succeed',
          comprend: 'understand',
        },
        correct: 'échoue',
        correctEn: 'fail',
        focus: 'échouer à',
        explanation:
          '« Échouer à » means to fail an exam or task (« échouer à un examen »).',
      },
      {
        prompt: 'Elle apprend ______ rédiger des lettres formelles en français.',
        promptEn: 'She is learning ______ write formal letters in French.',
        options: ['à', 'de', 'pour'],
        optionTranslations: {
          à: 'to (after apprendre)',
          de: 'of / from',
          pour: 'in order to',
        },
        correct: 'à',
        correctEn: 'to',
        focus: 'apprendre à',
        explanation:
          '« Apprendre » is always followed by « à » before an infinitive verb (apprendre à parler, à lire).',
      },
      {
        prompt: 'Nous ______ de pratiquer l’expression orale vingt minutes par jour.',
        promptEn: 'We ______ to practice speaking twenty minutes a day.',
        options: ['essayons', 'comprenons', 'voyons'],
        optionTranslations: {
          essayons: 'try',
          comprenons: 'understand',
          voyons: 'see',
        },
        correct: 'essayons',
        correctEn: 'try',
        focus: 'essayer de',
        explanation:
          '« Essayer » takes « de » before an infinitive verb: « essayer de pratiquer ».',
      },
      {
        prompt: 'Demain, je ______ mon professeur après le cours pour corriger ma rédaction.',
        promptEn: 'Tomorrow, I ______ my teacher after class to correct my essay.',
        options: ['verrai', 'voirai', 'regarderai'],
        optionTranslations: {
          verrai: 'will see (correct future)',
          voirai: 'incorrect stem',
          regarderai: 'will watch / look at',
        },
        correct: 'verrai',
        correctEn: 'will see',
        focus: 'voir (futur simple)',
        explanation:
          '« Voir » has an irregular double-r future stem: « je verrai », « nous verrons ».',
      },
      {
        prompt: 'Vous ______ un texte de 150 mots pour la troisième tâche d’expression écrite.',
        promptEn: 'You ______ a 150-word text for the third writing task.',
        options: ['écrivez', 'lisez', 'apprenez'],
        optionTranslations: {
          écrivez: 'write',
          lisez: 'read',
          apprenez: 'learn',
        },
        correct: 'écrivez',
        correctEn: 'write',
        focus: 'écrire',
        explanation:
          '« Écrire » means to write (nous écrivons, vous écrivez, ils écrivent). Past participle: « écrit ».',
      },
    ],
  },
  {
    id: 'quiz-feelings-opinions',
    sectionId: 'feelings-opinions',
    sectionNumber: '10',
    category: 'section',
    title: 'Feelings, Preferences & Subjunctive',
    skill: 'Section 10 · CLB 7+ Fluency',
    targetLevel: 'B1 – B2',
    description:
      'Practice aimer, préférer, détester, souhaiter, craindre, sembler, paraître, s’inquiéter, and se sentir — key subjunctive triggers.',
    questions: [
      {
        prompt: 'Je souhaite que vous ______ pleinement votre projet d’installation.',
        promptEn: 'I hope that you ______ fully in your settlement project.',
        options: ['réussissiez', 'réussissez', 'réussirez'],
        optionTranslations: {
          réussissiez: 'succeed (subjunctive)',
          réussissez: 'succeed (present)',
          réussirez: 'will succeed (future)',
        },
        correct: 'réussissiez',
        correctEn: 'succeed (subjunctive)',
        focus: 'souhaiter que + subjonctif',
        explanation:
          'Verbs of wishing like « souhaiter que » always trigger the subjunctive for high CLB 7+ marks.',
      },
      {
        prompt: 'Nous ______ de ne pas recevoir notre visa avant la rentrée.',
        promptEn: 'We ______ not receiving our visa before the school year starts.',
        options: ['craignons', 'craindrons', 'préférons'],
        optionTranslations: {
          craignons: 'fear (present)',
          craindrons: 'will fear (future)',
          préférons: 'prefer',
        },
        correct: 'craignons',
        correctEn: 'fear',
        focus: 'craindre',
        explanation:
          '« Craindre » (to fear) uses the « -gn- » stem in plural forms: « nous craignons », « vous craignez ».',
      },
      {
        prompt: 'Ne t’______ pas trop pour l’épreuve orale, tu es bien préparé.',
        promptEn: "Don't ______ too much about the speaking exam; you are well prepared.",
        options: ['inquiète', 'inquiètes', 'inquiétes'],
        optionTranslations: {
          inquiète: 'worry (imperative, no -s)',
          inquiètes: 'worry (extra -s)',
          inquiétes: 'wrong accent & extra -s',
        },
        correct: 'inquiète',
        correctEn: 'worry (command)',
        focus: "s'inquiéter (impératif)",
        explanation:
          'For -er verbs (and negative reflexive commands), drop the final -s on « tu »: « ne t’inquiète pas ».',
      },
      {
        prompt: 'En hiver, je ______ toujours travailler depuis la maison.',
        promptEn: 'In winter, I always ______ working from home.',
        options: ['préfère', 'préfére', 'souhaite'],
        optionTranslations: {
          préfère: 'prefer (correct è)',
          préfére: 'wrong accent (é)',
          souhaite: 'wish / hope',
        },
        correct: 'préfère',
        correctEn: 'prefer',
        focus: 'préférer (accent shift)',
        explanation:
          'Watch the accent change in « préférer »: é → è in je/tu/il/ils (« je préfère », but « nous préférons »).',
      },
      {
        prompt: 'Après trois semaines à Toronto, il ______ déjà plus à l’aise en français.',
        promptEn: 'After three weeks in Toronto, he already ______ more comfortable in French.',
        options: ['se sent', 'sent', 'craint'],
        optionTranslations: {
          'se sent': 'feels (emotionally/physically)',
          sent: 'smells / feels (a thing)',
          craint: 'fears',
        },
        correct: 'se sent',
        correctEn: 'feels',
        focus: 'se sentir',
        explanation:
          'Use reflexive « se sentir » for how you feel physically or emotionally (« je me sens bien / à l’aise »).',
      },
      {
        prompt: 'Cette proposition ______ réaliste pour améliorer les transports publics.',
        promptEn: 'This proposal ______ realistic for improving public transit.',
        options: ['paraît', 'craint', 'préfère'],
        optionTranslations: {
          paraît: 'seems / appears',
          craint: 'fears',
          préfère: 'prefers',
        },
        correct: 'paraît',
        correctEn: 'seems / appears',
        focus: 'paraître',
        explanation:
          '« Paraître » and « sembler » are polished B2 verbs meaning "to seem / appear" in TCF opinion essays.',
      },
    ],
  },
  {
    id: 'quiz-social-canada',
    sectionId: 'social-canada',
    sectionNumber: '11',
    category: 'section',
    title: 'Daily Life & Settling in Canada',
    skill: 'Section 11 · Daily Life',
    targetLevel: 'A2 – B2',
    description:
      'Drill habiter, vivre, déménager, louer, acheter, vendre, conduire, voyager, and se promener for PR & housing topics.',
    questions: [
      {
        prompt: 'Nous ______ à Vancouver depuis trois ans maintenant.',
        promptEn: 'We have ______ in Vancouver for three years now.',
        options: ['habitons', 'déménageons', 'conduisons'],
        optionTranslations: {
          habitons: 'live / reside',
          déménageons: 'move (house)',
          conduisons: 'drive',
        },
        correct: 'habitons',
        correctEn: 'live / reside',
        focus: 'habiter',
        explanation:
          'Use « habiter à + city » or « habiter + street » for your address/residence; « vivre » is broader (life experience).',
      },
      {
        prompt: 'Avant mon départ, j’ai ______ à Lyon pendant toute mon enfance.',
        promptEn: 'Before leaving, I ______ in Lyon for my entire childhood.',
        options: ['vécu', 'habité', 'voyagé'],
        optionTranslations: {
          vécu: 'lived (experienced life)',
          habité: 'resided (address)',
          voyagé: 'traveled',
        },
        correct: 'vécu',
        correctEn: 'lived',
        focus: 'vivre (passé composé)',
        explanation:
          'The irregular past participle of « vivre » is « vécu » (j’ai vécu).',
      },
      {
        prompt: 'Chaque été, nous ______ vers les montagnes Rocheuses en voiture.',
        promptEn: 'Every summer, we ______ to the Rocky Mountains by car.',
        options: ['voyageons', 'voyagons', 'déménagions'],
        optionTranslations: {
          voyageons: 'travel (correct -eons)',
          voyagons: 'missing soft-g "e"',
          déménagions: 'used to move house',
        },
        correct: 'voyageons',
        correctEn: 'travel',
        focus: 'voyager (-ger spelling)',
        explanation:
          'Keep the « e » before « -ons » in -ger verbs (« nous voyageons », « nous déménageons ») to preserve the soft g sound.',
      },
      {
        prompt: 'Au Québec, beaucoup de familles ______ leur logement le 1er juillet.',
        promptEn: 'In Quebec, many families ______ their home on July 1st.',
        options: ['déménagent', 'louent', 'vendent'],
        optionTranslations: {
          déménagent: 'move (change homes)',
          louent: 'rent',
          vendent: 'sell',
        },
        correct: 'déménagent',
        correctEn: 'move (houses)',
        focus: 'déménager',
        explanation:
          '« Déménager » means to move houses/apartments — a classic Canadian cultural topic on the TCF!',
      },
      {
        prompt: 'Est-ce que tu ______ souvent sur l’autoroute en hiver ?',
        promptEn: 'Do you ______ often on the highway in winter?',
        options: ['conduis', 'conduit', 'achètes'],
        optionTranslations: {
          conduis: 'drive (tu)',
          conduit: 'drives (il/elle)',
          achètes: 'buy',
        },
        correct: 'conduis',
        correctEn: 'drive',
        focus: 'conduire',
        explanation:
          '« Conduire » (to drive): je conduis, tu conduis, il conduit. Past participle: « conduit ».',
      },
      {
        prompt: 'Le dimanche après-midi, nous aimons ______ au bord du fleuve.',
        promptEn: 'On Sunday afternoons, we like to ______ along the river.',
        options: ['nous promener', 'promener', 'acheter'],
        optionTranslations: {
          'nous promener': 'go for a walk',
          promener: 'walk (a dog/someone)',
          acheter: 'buy',
        },
        correct: 'nous promener',
        correctEn: 'go for a walk',
        focus: 'se promener',
        explanation:
          'Use reflexive « se promener » when you go for a walk yourself (« aller se promener »).',
      },
    ],
  },
  {
    id: 'quiz-b2-power-verbs',
    sectionId: 'b2-power-verbs',
    sectionNumber: '12',
    category: 'section',
    title: 'CLB 7+ Argumentation & Power Verbs',
    skill: 'Section 12 · CLB 7+ Fluency',
    targetLevel: 'B2 (CLB 7–9)',
    description:
      'High-impact Task 3 essay & speaking verbs: permettre, interdire, conseiller, éviter, améliorer, développer, découvrir, suffire, and valoir.',
    questions: [
      {
        prompt: 'Cette application ______ aux étudiants de réviser les verbes chaque jour.',
        promptEn: 'This app ______ students to review verbs every day.',
        options: ['permet', 'interdit', 'évite'],
        optionTranslations: {
          permet: 'allows / enables',
          interdit: 'forbids',
          évite: 'avoids',
        },
        correct: 'permet',
        correctEn: 'allows / enables',
        focus: 'permettre à ... de',
        explanation:
          '« Permettre à quelqu’un de + infinitive » is one of the highest-scoring B2 structures on TCF Canada.',
      },
      {
        prompt: 'Le règlement de la ville ______ de stationner dans cette zone la nuit.',
        promptEn: 'The city bylaw ______ parking in this zone at night.',
        options: ['interdit', 'conseille', 'découvre'],
        optionTranslations: {
          interdit: 'forbids / bans',
          conseille: 'advises',
          découvre: 'discovers',
        },
        correct: 'interdit',
        correctEn: 'forbids / prohibits',
        focus: 'interdire',
        explanation:
          '« Interdire » (to forbid) — watch its irregular « vous » form: « vous interdisez » (NOT « vous interdites »).',
      },
      {
        prompt: 'Je vous ______ de relire attentivement votre texte avant de l’envoyer.',
        promptEn: 'I ______ you to proofread your text carefully before sending it.',
        options: ['conseille', 'suffis', 'vaux'],
        optionTranslations: {
          conseille: 'advise / recommend',
          suffis: 'am enough',
          vaux: 'am worth',
        },
        correct: 'conseille',
        correctEn: 'advise / recommend',
        focus: 'conseiller de',
        explanation:
          '« Conseiller à quelqu’un de + infinitive » is ideal for TCF Expression Orale Task 2/3 advice.',
      },
      {
        prompt: 'Il ______ mieux réserver vos billets tôt pour payer moins cher.',
        promptEn: 'It is ______ to book your tickets early to pay less.',
        options: ['vaut', 'suffit', 'permet'],
        optionTranslations: {
          vaut: 'better (il vaut mieux)',
          suffit: 'is enough',
          permet: 'allows',
        },
        correct: 'vaut',
        correctEn: 'better (worth it)',
        focus: 'valoir mieux',
        explanation:
          '« Il vaut mieux + infinitive » means "it is better to" — natural, polished CLB 7+ French.',
      },
      {
        prompt: 'Deux semaines de révision intensive ne ______ pas pour maîtriser tous les temps.',
        promptEn: 'Two weeks of intensive review are not ______ to master all the tenses.',
        options: ['suffisent', 'valent', 'évitent'],
        optionTranslations: {
          suffisent: 'enough (suffice)',
          valent: 'are worth',
          évitent: 'avoid',
        },
        correct: 'suffisent',
        correctEn: 'are enough',
        focus: 'suffire',
        explanation:
          '« Suffire » (to be enough): third-person plural is « suffisent ».',
      },
      {
        prompt: 'J’ai ______ une excellente méthode pour mémoriser les prépositions françaises.',
        promptEn: 'I ______ an excellent method for memorizing French prepositions.',
        options: ['découvert', 'découvri', 'développé'],
        optionTranslations: {
          découvert: 'discovered (correct)',
          découvri: 'incorrect past participle',
          développé: 'developed',
        },
        correct: 'découvert',
        correctEn: 'discovered',
        focus: 'découvrir',
        explanation:
          'Like « offrir » and « ouvrir », « découvrir » takes the irregular past participle « découvert ».',
      },
    ],
  },
];
