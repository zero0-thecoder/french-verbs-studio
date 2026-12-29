// 3 weekly modules + 3 lessons + 3 lesson contents = 9 documents total (<= 10 docs)
// Seeded ONLY when the instructor explicitly clicks "Load Starter Curriculum".
export const STARTER_MODULES = [
  {
    id: 'week-1-foundations',
    weekNumber: 1,
    title: 'Foundations & Look-Alike Verbs',
    skillFocus: 'Vocabulary',
    description:
      'Build rock-solid accuracy with the highest-frequency French verbs tested in TCF Canada daily communication tasks.',
    order: 1,
    isPublished: true,
  },
  {
    id: 'week-2-past-tenses',
    weekNumber: 2,
    title: 'Past & Future Narrative Fluency',
    skillFocus: 'Grammar',
    description:
      'Control passé composé vs. imparfait, être/avoir auxiliaries, and time markers required to move from CLB 5 to CLB 7+.',
    order: 2,
    isPublished: true,
  },
  {
    id: 'week-3-opinion-connectors',
    weekNumber: 3,
    title: 'Argumentation & TCF Connectors',
    skillFocus: 'Writing',
    description:
      'Organize persuasive Task 2 and Task 3 responses with structured French connectors, nuance, and balanced viewpoints.',
    order: 3,
    isPublished: true,
  },
];

export const STARTER_LESSONS = [
  {
    id: 'lesson-w1-savoir-connaitre',
    moduleId: 'week-1-foundations',
    weekNumber: 1,
    title: 'Savoir vs. Connaître & Daily Verb Traps',
    category: 'Vocabulary',
    summary:
      'A crisp decision checklist covering facts vs. familiarity, visiting people vs. places, and bringing objects vs. people.',
    accessTier: 'free',
    estimatedMinutes: 12,
    order: 1,
    isPublished: true,
    content: {
      keyRule:
        'Follow « savoir » with a verb or a « que » clause (skills & facts). Follow « connaître » directly with a noun (people, cities, books, places).',
      exampleFr:
        'Je connais très bien Montréal, mais je ne sais pas encore où se trouve la station Jean-Talon.',
      exampleEn:
        'I know Montreal very well, but I do not yet know where Jean-Talon station is located.',
      mistakeWrong: 'Je connais parler français et je visite mes parents dimanche.',
      mistakeRight: 'Je sais parler français et je rends visite à mes parents dimanche.',
      mistakeWhy:
        'Skills always take « savoir + infinitive », and visiting a person always takes « rendre visite à » rather than « visiter ».',
      bodyMarkdown: `## Why Examiners Catch These Quickly
In TCF Canada speaking and writing, English speakers often translate *"to know"* or *"to visit"* word for word. Fixing these three verb pairs immediately makes your French sound confident and natural.

## 1. Savoir vs. Connaître
- **Savoir + infinitive** for learned skills: *savoir nager*, *savoir conduire*, *savoir cuisiner*.
- **Savoir + que / où / si / comment** for facts and information: *Je sais que l'examen commence à neuf heures.*
- **Connaître + direct noun** for familiarity: *Je connais ce quartier*, *Je connais votre collègue*.

## 2. Visiter vs. Rendre visite à
- Use **visiter** strictly for **places, monuments, cities, and museums**.
- Use **rendre visite à** (or *aller voir*) for **people**.

## 3. Quick Practice Before Your Next Quiz
- Write 3 sentences introducing skills you know how to do for Express Entry work experience using **savoir**.
- Write 2 sentences describing Canadian cities you know well using **connaître**.
- Head over to the **Verbs** tab to drill pronunciation aloud.`,
    },
  },
  {
    id: 'lesson-w2-passe-imparfait',
    moduleId: 'week-2-past-tenses',
    weekNumber: 2,
    title: 'Passé Composé vs. Imparfait Decision Guide',
    category: 'Grammar',
    summary:
      'Step-by-step storytelling framework for TCF Task 2 narratives, plus the Dr. & Mrs. Vandertramp auxiliary checklist.',
    accessTier: 'paid',
    estimatedMinutes: 20,
    order: 1,
    isPublished: true,
    content: {
      keyRule:
        'Use Imparfait for the background movie set (habits, weather, age, ongoing emotions). Use Passé Composé for the sharp camera snapshots (completed events that move the story forward).',
      exampleFr:
        'Il neigeait beaucoup à Ottawa quand je suis arrivé à la gare pour mon entretien.',
      exampleEn:
        'It was snowing heavily in Ottawa when I arrived at the station for my interview.',
      mistakeWrong: 'Quand j’étais jeune, j’ai habité en Inde et je suis allé à l’école chaque jour.',
      mistakeRight: 'Quand j’étais jeune, j’habitais en Inde et j’allais à l’école chaque jour.',
      mistakeWhy:
        'Repeated childhood habits and background living situations require the Imparfait, not Passé Composé.',
      bodyMarkdown: `## The Cinema Test for CLB 7+ Stories
Imagine filming a scene of your past trip or work memory:
- **Imparfait** = camera panning across the background (*what was happening, how people felt, repeated habits*).
- **Passé Composé** = sudden action or clear start/end (*what happened next*).

## Signal Words to Watch
### Imparfait Triggers
- *d'habitude*, *chaque jour*, *souvent*, *autrefois*, *pendant que*
- Descriptions of weather (*il faisait froid*), age (*j'avais 24 ans*), and states of mind (*j'étais inquiet*).

### Passé Composé Triggers
- *soudain*, *tout à coup*, *hier*, *la semaine dernière*, *d'abord... puis... enfin*
- Single completed actions: *J'ai envoyé le dossier*, *Je suis retourné à Toronto*.

## Meaning-Changing Verbs (B2 Bonus)
- **savoir**: *je savais* (I knew as a fact) vs. *j'ai su* (I found out).
- **connaître**: *je connaissais* (I knew someone) vs. *j'ai connu* (I met / experienced).
- **vouloir**: *je voulais* (I wanted) vs. *j'ai voulu* (I tried).`,
    },
  },
  {
    id: 'lesson-w3-connectors-pack',
    moduleId: 'week-3-opinion-connectors',
    weekNumber: 3,
    title: 'High-Impact Connectors for Task 2 & Task 3',
    category: 'Writing',
    summary:
      'Replace basic « et / mais / parce que » with natural B2 connectors that immediately raise your coherence score.',
    accessTier: 'paid',
    estimatedMinutes: 18,
    order: 1,
    isPublished: true,
    content: {
      keyRule:
        'Aim for 1 clear connector per paragraph transition and avoid repeating « mais » or « parce que » twice in the same essay.',
      exampleFr:
        'En revanche, bien que le télétravail offre davantage de flexibilité, il exige une discipline rigoureuse.',
      exampleEn:
        'On the other hand, although remote work offers greater flexibility, it requires strict discipline.',
      mistakeWrong: 'Malgré il pleut, nous sortons mais aussi je pense que c’est bon.',
      mistakeRight: 'Bien qu’il pleuve, nous sortons ; cependant, je pense que cela reste agréable.',
      mistakeWhy:
        '« Malgré » can ONLY be followed by a noun. Before a subject + verb, always use « bien que » + subjunctive.',
      bodyMarkdown: `## Organizing a CLB 7+ Opinion Response
Examiners score coherence heavily in both **Expression Écrite (Task 3)** and **Expression Orale (Task 3)**. Upgrade your core transitions using the pairs below.

## 1. Introducing Points & Adding Ideas
- *Tout d'abord* (First of all)
- *De plus* / *Par ailleurs* (Moreover / Furthermore)
- *Non seulement... mais encore...* (Not only... but also...)

## 2. Showing Contrast & Nuance
- *En revanche* (On the other hand — ideal before a balanced downside)
- *Cependant* / *Toutefois* / *Néanmoins* (However / Nevertheless)
- *Bien que + subjonctif* (Although — **strong B2 signal**)

## 3. Expressing Cause & Consequence
- *Grâce à* (positive cause) vs. *À cause de* (negative cause)
- *Puisque* (since / as it is already obvious)
- *Par conséquent* / *C'est pourquoi* (Consequently / That is why)

## 4. Concluding Clearly
- *En somme* / *Pour conclure* / *En définitive* (In short / To conclude / Ultimately)`,
    },
  },
];
