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
        options: ['ai', 'suis', 'fais'],
        correct: 'ai',
        focus: 'avoir',
        explanation:
          'French uses « avoir » (to have) for age: j’ai 28 ans, never « je suis 28 ans ».',
      },
      {
        prompt: 'Vous ______ du sport combien de fois par semaine ?',
        options: ['faites', 'faisez', 'faisons'],
        correct: 'faites',
        focus: 'faire',
        explanation:
          '« Vous faites » is one of the most important irregular « vous » forms in French.',
      },
      {
        prompt: 'Il ______ présenter son passeport valide à l’entrée de la salle d’examen.',
        options: ['faut', 'doit', 'peut'],
        correct: 'faut',
        focus: 'falloir',
        explanation:
          '« Falloir » is strictly impersonal (« il faut + infinitive ») to state a general rule or necessity.',
      },
      {
        prompt: 'Pour réussir le TCF Canada, tu ______ t’entraîner chaque jour.',
        options: ['dois', 'faut', 'es'],
        correct: 'dois',
        focus: 'devoir',
        explanation:
          'Use « devoir » with personal subjects (tu dois, vous devez). « Il faut » only works with « il ».',
      },
      {
        prompt: 'Excusez-moi, je ______ un café allongé sans sucre, s’il vous plaît.',
        options: ['voudrais', 'veux', 'dois'],
        correct: 'voudrais',
        focus: 'vouloir (conditionnel)',
        explanation:
          'On TCF Canada speaking tasks, always soften requests with « je voudrais » (conditionnel) instead of blunt « je veux ».',
      },
      {
        prompt: 'Il ______ très froid à Winnipeg au mois de janvier.',
        options: ['fait', 'est', 'a'],
        correct: 'fait',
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
        options: ['prends', 'mets', 'porte'],
        correct: 'prends',
        focus: 'prendre',
        explanation:
          'Use « prendre » for transportation (prendre le métro, le bus, le train) and ordering food or drinks.',
      },
      {
        prompt: 'En hiver, il faut toujours ______ un manteau chaud avant de sortir.',
        options: ['mettre', 'laisser', 'garder'],
        correct: 'mettre',
        focus: 'mettre',
        explanation:
          '« Mettre » means to put on clothing. Once you are already wearing it, use « porter ».',
      },
      {
        prompt: 'Elle ______ une veste bleue très élégante pour son entretien.',
        options: ['porte', 'met', 'laisse'],
        correct: 'porte',
        focus: 'porter',
        explanation:
          'Use « porter » to describe clothing someone is wearing (or carrying something heavy).',
      },
      {
        prompt: 'Pouvez-vous ______ vos papiers d’identité à l’agent d’accueil ?',
        options: ['montrer', 'trouver', 'garder'],
        correct: 'montrer',
        focus: 'montrer',
        explanation:
          '« Montrer quelque chose à quelqu’un » means to show something to someone.',
      },
      {
        prompt: 'J’ai ______ mon portefeuille sur la table de la cuisine ce matin.',
        options: ['laissé', 'gardé', 'donné'],
        correct: 'laissé',
        focus: 'laisser',
        explanation:
          '« Laisser » means to leave an object behind somewhere (never use « partir » for leaving an item!).',
      },
      {
        prompt: 'Comment ______-vous la nouvelle bibliothèque municipale ?',
        options: ['trouvez', 'gardez', 'montrez'],
        correct: 'trouvez',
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
        options: ['me couche', 'dors', 'endors'],
        correct: 'me couche',
        focus: 'se coucher',
        explanation:
          '« Se coucher » means to physically get into bed; « dormir » means to already be asleep.',
      },
      {
        prompt: 'Je suis épuisé ce soir, je ______ en moins de cinq minutes !',
        options: ["m'endors", 'me couche', 'endors'],
        correct: "m'endors",
        focus: "s'endormir",
        explanation:
          "« S'endormir » describes falling asleep. Without « se », « endormir » means putting someone else to sleep.",
      },
      {
        prompt: 'Le papa lit une histoire douce pour ______ le bébé.',
        options: ['endormir', "s'endormir", 'se coucher'],
        correct: 'endormir',
        focus: 'endormir',
        explanation:
          'No reflexive pronoun here because someone else (le bébé) is being put to sleep.',
      },
      {
        prompt: 'Mon réveil sonne à 6h30, mais je ______ seulement à 6h45.',
        options: ['me lève', 'me réveille', "m'habille"],
        correct: 'me lève',
        focus: 'se lever',
        explanation:
          '« Se réveiller » = wake up (open eyes). « Se lever » = physically get out of bed.',
      },
      {
        prompt: 'Hier matin, elle ______ très vite pour ne pas rater son bus.',
        options: ["s'est préparée", "s'a préparé", "est s'est préparée"],
        correct: "s'est préparée",
        focus: 'se préparer (passé composé)',
        explanation:
          'All reflexive verbs use « être » in passé composé, and the past participle agrees with a feminine subject (« -e »).',
      },
      {
        prompt: 'Les enfants ______ déjà avant le départ pour l’école.',
        options: ["s'habillent", "s'habillions", 'habillent'],
        correct: "s'habillent",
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
        options: ['savez', 'connaissez', 'pensez'],
        correct: 'savez',
        focus: 'savoir',
        explanation:
          'Use « savoir » before an infinitive verb to express a learned skill (savoir parler, savoir conduire).',
      },
      {
        prompt: 'Je ______ très bien le quartier du Plateau à Montréal.',
        options: ['connais', 'sais', 'crois'],
        correct: 'connais',
        focus: 'connaître',
        explanation:
          'Use « connaître » for familiarity with places, cities, people, or books.',
      },
      {
        prompt: "J'______ le bus devant la gare depuis quinze minutes.",
        options: ['attends', 'attends pour', 'espère'],
        correct: 'attends',
        focus: 'attendre',
        explanation:
          'Never add « pour » after « attendre » — the meaning "to wait for" is already built in.',
      },
      {
        prompt: 'Je ______ encore de la date exacte de mon arrivée au Canada.',
        options: ['me souviens', 'souviens', 'réfléchis'],
        correct: 'me souviens',
        focus: 'se souvenir de',
        explanation:
          '« Se souvenir de » is always reflexive and always followed by « de » (je m’en souviens).',
      },
      {
        prompt: 'Nous ne ______ pas à un hiver aussi long cette année.',
        options: ['nous attendons', 'attendons', 'espérons'],
        correct: 'nous attendons',
        focus: "s'attendre à",
        explanation:
          '« S’attendre à » means to expect (emotionally or mentally), whereas « attendre » means to wait physically.',
      },
      {
        prompt: 'Avant de signer ce contrat, il vaut mieux ______ quelques jours.',
        options: ['réfléchir', 'connaître', 'espérer'],
        correct: 'réfléchir',
        explanation:
          '« Réfléchir à » means to think carefully or ponder before making a decision.',
        focus: 'réfléchir',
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
        options: ['dites', 'disez', 'parlez'],
        correct: 'dites',
        focus: 'dire',
        explanation:
          'Like « vous faites », « dire » has an irregular « vous » form: « vous dites » (never « vous disez »).',
      },
      {
        prompt: 'Elle ______ son premier hiver à Ottawa à ses collègues.',
        options: ['raconte', 'dit', 'demande'],
        correct: 'raconte',
        focus: 'raconter',
        explanation:
          'Use « raconter » for telling a story, trip, or sequence of events.',
      },
      {
        prompt: 'Il y a un peu de bruit dans la salle : est-ce que vous m’______ bien ?',
        options: ['entendez', 'écoutez', 'répondez'],
        correct: 'entendez',
        focus: 'entendre vs écouter',
        explanation:
          '« Entendre » means to hear passively (able to catch the sound). « Écouter » means to listen attentively.',
      },
      {
        prompt: 'Il faut ______ au courriel de l’université avant vendredi midi.',
        options: ['répondre', 'demander', 'écouter'],
        correct: 'répondre',
        focus: 'répondre à',
        explanation:
          '« Répondre » always takes « à » before a person or message (« répondre au courriel »).',
      },
      {
        prompt: 'Le directeur ______ une solution flexible pour les employés en télétravail.',
        options: ['propose', 'refuse', 'parle'],
        correct: 'propose',
        focus: 'proposer',
        explanation:
          'Use « proposer de + infinitive » or « proposer + noun » to suggest an idea on TCF writing tasks.',
      },
      {
        prompt: 'La candidate ______ le poste parce que le trajet est trop long.',
        options: ['refuse', 'explique', 'écoute'],
        correct: 'refuse',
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
        options: ['à emporter', 'à apporter', 'à emmener'],
        correct: 'à emporter',
        focus: 'emporter',
        explanation:
          '« Emporter » = take a thing away with you (takeout). « Apporter » = bring a thing here.',
      },
      {
        prompt: 'Demain, j’______ mes enfants au musée des Beaux-Arts.',
        options: ['emmène', 'emporte', 'apporte'],
        correct: 'emmène',
        focus: 'emmener',
        explanation:
          'Use « emmener » when taking a person (or pet) with you to another place.',
      },
      {
        prompt: 'Tu peux ______ ton ordinateur portable chez moi ce soir ?',
        options: ['apporter', 'amener', 'emmener'],
        correct: 'apporter',
        focus: 'apporter',
        explanation:
          '« Apporter » = bring an object toward the listener/speaker’s destination.',
      },
      {
        prompt: 'Nous vous ______ les résultats officiels par courriel la semaine prochaine.',
        options: ['enverrons', 'envoyerons', 'recevrons'],
        correct: 'enverrons',
        focus: 'envoyer (futur simple)',
        explanation:
          '« Envoyer » has an irregular future stem: « enverr- » (j’enverrai, nous enverrons).',
      },
      {
        prompt: 'Elle ______ une très bonne nouvelle de la part du consulat hier.',
        options: ['a reçu', 'a recu', 'est reçue'],
        correct: 'a reçu',
        focus: 'recevoir',
        explanation:
          'Do not forget the cedilla « ç » in « reçu » so the c stays soft like an /s/ sound.',
      },
      {
        prompt: 'Pour son anniversaire, mes amis m’ont ______ un beau livre de cuisine.',
        options: ['offert', 'offri', 'ouvert'],
        correct: 'offert',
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
        options: ['rendre visite à', 'visiter', 'retourner'],
        correct: 'rendre visite à',
        focus: 'rendre visite à',
        explanation:
          'Always use « rendre visite à » for people. « Visiter » is strictly for places, museums, and cities.',
      },
      {
        prompt: 'Il est déjà minuit, je ______ vite chez moi en métro.',
        options: ['rentre', 'retourne', 'pars'],
        correct: 'rentre',
        focus: 'rentrer',
        explanation:
          '« Rentrer » is the natural French verb for returning home (rentrer à la maison / chez soi).',
      },
      {
        prompt: 'Si tu es encore au bureau, est-ce que tu ______ avant 18h ?',
        options: ['reviens', 'retournes', 'sors'],
        correct: 'reviens',
        focus: 'revenir',
        explanation:
          'Use « revenir » when coming back to where the speaker currently is; « retourner » means going back there.',
      },
      {
        prompt: 'Hier soir, Sophie et Marie ______ à l’aéroport à 20h30.',
        options: ['sont arrivées', 'ont arrivé', 'sont arrivé'],
        correct: 'sont arrivées',
        focus: 'arriver (être agreement)',
        explanation:
          'DR MRS VANDERTRAMP verbs like « arriver » use « être » and agree in gender and number (« arrivées »).',
      },
      {
        prompt: 'Nous ______ en vacances au Nouveau-Brunswick samedi matin.',
        options: ['partons', 'sortons', 'entrons'],
        correct: 'partons',
        focus: 'partir',
        explanation:
          'Use « partir » for leaving on a trip or leaving a place for an extended time (« partir en vacances »).',
      },
      {
        prompt: 'Ce soir, mes amis ______ au restaurant pour fêter la fin des examens.',
        options: ['sortent', 'partent', 'rentrent'],
        correct: 'sortent',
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
        options: ['dépenser', 'passer', 'payer pour'],
        correct: 'dépenser',
        focus: 'dépenser',
        explanation:
          'Use « dépenser » for money or energy. « Passer » is for spending time or taking an exam.',
      },
      {
        prompt: 'Vendredi prochain, elle va ______ son examen de français TCF Canada.',
        options: ['passer', 'réussir', 'dépenser'],
        correct: 'passer',
        focus: 'passer un examen',
        explanation:
          'Careful! « Passer un examen » means to TAKE an exam. To pass it, use « réussir un examen ».',
      },
      {
        prompt: 'J’ai ______ mon loyer par virement ce matin.',
        options: ['payé', 'payé pour', 'dépensé pour'],
        correct: 'payé',
        focus: 'payer (no pour)',
        explanation:
          'Never add « pour » after « payer » before the item you bought: « payer le loyer », « payer le café ».',
      },
      {
        prompt: 'Vous devez ______ le formulaire officiel en format PDF sur le site.',
        options: ['télécharger', 'chercher', 'gagner'],
        correct: 'télécharger',
        focus: 'télécharger',
        explanation:
          '« Télécharger » = download. (For "upload", French speakers often say « téléverser » in Canada.)',
      },
      {
        prompt: 'Nous ______ nos cours de préparation lundi prochain à 9 heures.',
        options: ['commençons', 'commencons', 'finissons'],
        correct: 'commençons',
        focus: 'commencer (cedilla)',
        explanation:
          'With -cer verbs like « commencer », add a cedilla « ç » before « -ons »: « nous commençons ».',
      },
      {
        prompt: 'Pour votre parcours d’immigration, quelle province ______-vous ?',
        options: ['choisissez', 'choisez', 'travaillez'],
        correct: 'choisissez',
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
        options: ['a réussi', 'a passé', 'a échoué'],
        correct: 'a réussi',
        focus: 'réussir',
        explanation:
          '« Réussir un examen » means to pass/succeed on an exam (as opposed to « passer », to take it).',
      },
      {
        prompt: 'Il ne faut pas se décourager si l’on ______ à la première tentative.',
        options: ['échoue', 'réussit', 'comprend'],
        correct: 'échoue',
        focus: 'échouer à',
        explanation:
          '« Échouer à » means to fail an exam or task (« échouer à un examen »).',
      },
      {
        prompt: 'Elle apprend ______ rédiger des lettres formelles en français.',
        options: ['à', 'de', 'pour'],
        correct: 'à',
        focus: 'apprendre à',
        explanation:
          '« Apprendre » is always followed by « à » before an infinitive verb (apprendre à parler, à lire).',
      },
      {
        prompt: 'Nous ______ de pratiquer l’expression orale vingt minutes par jour.',
        options: ['essayons', 'comprenons', 'voyons'],
        correct: 'essayons',
        focus: 'essayer de',
        explanation:
          '« Essayer » takes « de » before an infinitive verb: « essayer de pratiquer ».',
      },
      {
        prompt: 'Demain, je ______ mon professeur après le cours pour corriger ma rédaction.',
        options: ['verrai', 'voirai', 'regarderai'],
        correct: 'verrai',
        focus: 'voir (futur simple)',
        explanation:
          '« Voir » has an irregular double-r future stem: « je verrai », « nous verrons ».',
      },
      {
        prompt: 'Vous ______ un texte de 150 mots pour la troisième tâche d’expression écrite.',
        options: ['écrivez', 'lisez', 'apprenez'],
        correct: 'écrivez',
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
        options: ['réussissiez', 'réussissez', 'réussirez'],
        correct: 'réussissiez',
        focus: 'souhaiter que + subjonctif',
        explanation:
          'Verbs of wishing like « souhaiter que » always trigger the subjunctive for high CLB 7+ marks.',
      },
      {
        prompt: 'Nous ______ de ne pas recevoir notre visa avant la rentrée.',
        options: ['craignons', 'craindrons', 'préférons'],
        correct: 'craignons',
        focus: 'craindre',
        explanation:
          '« Craindre » (to fear) uses the « -gn- » stem in plural forms: « nous craignons », « vous craignez ».',
      },
      {
        prompt: 'Ne t’______ pas trop pour l’épreuve orale, tu es bien préparé.',
        options: ['inquiète', 'inquiètes', 'inquiétes'],
        correct: 'inquiète',
        focus: "s'inquiéter (impératif)",
        explanation:
          'For -er verbs (and negative reflexive commands), drop the final -s on « tu »: « ne t’inquiète pas ».',
      },
      {
        prompt: 'En hiver, je ______ toujours travailler depuis la maison.',
        options: ['préfère', 'préfére', 'souhaite'],
        correct: 'préfère',
        focus: 'préférer (accent shift)',
        explanation:
          'Watch the accent change in « préférer »: é → è in je/tu/il/ils (« je préfère », but « nous préférons »).',
      },
      {
        prompt: 'Après trois semaines à Toronto, il ______ déjà plus à l’aise en français.',
        options: ['se sent', 'sent', 'craint'],
        correct: 'se sent',
        focus: 'se sentir',
        explanation:
          'Use reflexive « se sentir » for how you feel physically or emotionally (« je me sens bien / à l’aise »).',
      },
      {
        prompt: 'Cette proposition ______ réaliste pour améliorer les transports publics.',
        options: ['paraît', 'craint', 'préfère'],
        correct: 'paraît',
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
        options: ['habitons', 'déménageons', 'conduisons'],
        correct: 'habitons',
        focus: 'habiter',
        explanation:
          'Use « habiter à + city » or « habiter + street » for your address/residence; « vivre » is broader (life experience).',
      },
      {
        prompt: 'Avant mon départ, j’ai ______ à Lyon pendant toute mon enfance.',
        options: ['vécu', 'habité', 'voyagé'],
        correct: 'vécu',
        focus: 'vivre (passé composé)',
        explanation:
          'The irregular past participle of « vivre » is « vécu » (j’ai vécu).',
      },
      {
        prompt: 'Chaque été, nous ______ vers les montagnes Rocheuses en voiture.',
        options: ['voyageons', 'voyagons', 'déménagions'],
        correct: 'voyageons',
        focus: 'voyager (-ger spelling)',
        explanation:
          'Keep the « e » before « -ons » in -ger verbs (« nous voyageons », « nous déménageons ») to preserve the soft g sound.',
      },
      {
        prompt: 'Au Québec, beaucoup de familles ______ leur logement le 1er juillet.',
        options: ['déménagent', 'louent', 'vendent'],
        correct: 'déménagent',
        focus: 'déménager',
        explanation:
          '« Déménager » means to move houses/apartments — a classic Canadian cultural topic on the TCF!',
      },
      {
        prompt: 'Est-ce que tu ______ souvent sur l’autoroute en hiver ?',
        options: ['conduis', 'conduit', 'achètes'],
        correct: 'conduis',
        focus: 'conduire',
        explanation:
          '« Conduire » (to drive): je conduis, tu conduis, il conduit. Past participle: « conduit ».',
      },
      {
        prompt: 'Le dimanche après-midi, nous aimons ______ au bord du fleuve.',
        options: ['nous promener', 'promener', 'acheter'],
        correct: 'nous promener',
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
        options: ['permet', 'interdit', 'évite'],
        correct: 'permet',
        focus: 'permettre à ... de',
        explanation:
          '« Permettre à quelqu’un de + infinitive » is one of the highest-scoring B2 structures on TCF Canada.',
      },
      {
        prompt: 'Le règlement de la ville ______ de stationner dans cette zone la nuit.',
        options: ['interdit', 'conseille', 'découvre'],
        correct: 'interdit',
        focus: 'interdire',
        explanation:
          '« Interdire » (to forbid) — watch its irregular « vous » form: « vous interdisez » (NOT « vous interdites »).',
      },
      {
        prompt: 'Je vous ______ de relire attentivement votre texte avant de l’envoyer.',
        options: ['conseille', 'suffis', 'vaux'],
        correct: 'conseille',
        focus: 'conseiller de',
        explanation:
          '« Conseiller à quelqu’un de + infinitive » is ideal for TCF Expression Orale Task 2/3 advice.',
      },
      {
        prompt: 'Il ______ mieux réserver vos billets tôt pour payer moins cher.',
        options: ['vaut', 'suffit', 'permet'],
        correct: 'vaut',
        focus: 'valoir mieux',
        explanation:
          '« Il vaut mieux + infinitive » means "it is better to" — natural, polished CLB 7+ French.',
      },
      {
        prompt: 'Deux semaines de révision intensive ne ______ pas pour maîtriser tous les temps.',
        options: ['suffisent', 'valent', 'évitent'],
        correct: 'suffisent',
        focus: 'suffire',
        explanation:
          '« Suffire » (to be enough): third-person plural is « suffisent ».',
      },
      {
        prompt: 'J’ai ______ une excellente méthode pour mémoriser les prépositions françaises.',
        options: ['découvert', 'découvri', 'développé'],
        correct: 'découvert',
        focus: 'découvrir',
        explanation:
          'Like « offrir » and « ouvrir », « découvrir » takes the irregular past participle « découvert ».',
      },
    ],
  },
];
