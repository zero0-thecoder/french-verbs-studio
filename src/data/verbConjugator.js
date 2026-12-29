const AVOIR_PRESENT = {
  je: 'ai',
  tu: 'as',
  il: 'a',
  nous: 'avons',
  vous: 'avez',
  ils: 'ont',
};

const AVOIR_IMPARFAIT = {
  je: 'avais',
  tu: 'avais',
  il: 'avait',
  nous: 'avions',
  vous: 'aviez',
  ils: 'avaient',
};

const ETRE_PRESENT = {
  je: 'suis',
  tu: 'es',
  il: 'est',
  nous: 'sommes',
  vous: 'êtes',
  ils: 'sont',
};

const ETRE_IMPARFAIT = {
  je: 'étais',
  tu: 'étais',
  il: 'était',
  nous: 'étions',
  vous: 'étiez',
  ils: 'étaient',
};

const ALLER_PRESENT = {
  je: 'vais',
  tu: 'vas',
  il: 'va',
  nous: 'allons',
  vous: 'allez',
  ils: 'vont',
};

const VOWEL_RE = /^[aeiouhàâéèêîïôùûüœæ]/i;

const PRONOUN_LABELS = [
  { key: 'je', label: 'je' },
  { key: 'tu', label: 'tu' },
  { key: 'il', label: 'il / elle' },
  { key: 'nous', label: 'nous' },
  { key: 'vous', label: 'vous' },
  { key: 'ils', label: 'ils / elles' },
];

export { PRONOUN_LABELS };

function formatJe(verbForm) {
  if (!verbForm || verbForm === '—') return { p: 'je', v: '—' };
  const needsElision = VOWEL_RE.test(verbForm.trim());
  return { p: needsElision ? "j'" : 'je ', v: verbForm };
}

function makeImparfait(stem) {
  return {
    je: `${stem}ais`,
    tu: `${stem}ais`,
    il: `${stem}ait`,
    nous: `${stem}ions`,
    vous: `${stem}iez`,
    ils: `${stem}aient`,
  };
}

function makeFutur(stem) {
  return {
    je: `${stem}ai`,
    tu: `${stem}as`,
    il: `${stem}a`,
    nous: `${stem}ons`,
    vous: `${stem}ez`,
    ils: `${stem}ont`,
  };
}

function makeConditionnel(stem) {
  return {
    je: `${stem}ais`,
    tu: `${stem}ais`,
    il: `${stem}ait`,
    nous: `${stem}ions`,
    vous: `${stem}iez`,
    ils: `${stem}aient`,
  };
}

function makeSubjonctif(stem, nousStem = stem) {
  return {
    je: `${stem}e`,
    tu: `${stem}es`,
    il: `${stem}e`,
    nous: `${nousStem}ions`,
    vous: `${nousStem}iez`,
    ils: `${stem}ent`,
  };
}

function addReflexivePrefix(forms, vowelStart = false) {
  const ref = {
    je: vowelStart ? "m'" : 'me ',
    tu: vowelStart ? "t'" : 'te ',
    il: vowelStart ? "s'" : 'se ',
    nous: 'nous ',
    vous: 'vous ',
    ils: vowelStart ? "s'" : 'se ',
  };
  return {
    je: `${ref.je}${forms.je}`,
    tu: `${ref.tu}${forms.tu}`,
    il: `${ref.il}${forms.il}`,
    nous: `${ref.nous}${forms.nous}`,
    vous: `${ref.vous}${forms.vous}`,
    ils: `${ref.ils}${forms.ils}`,
  };
}

function buildCompoundTense(auxForms, pastParticiple, isEtre, isReflexive, extraSuffix = '') {
  const pp = (key) => {
    if (!isEtre) return `${pastParticiple}${extraSuffix}`;
    if (key === 'je' || key === 'tu' || key === 'il') return `${pastParticiple}(e)${extraSuffix}`;
    if (key === 'nous' || key === 'vous') return `${pastParticiple}(e)s${extraSuffix}`;
    return `${pastParticiple}(e)s${extraSuffix}`;
  };

  const refFor = (key, auxWord) => {
    if (!isReflexive) return '';
    if (key === 'nous') return 'nous ';
    if (key === 'vous') return 'vous ';
    const elide = VOWEL_RE.test(auxWord);
    if (key === 'je') return elide ? "m'" : 'me ';
    if (key === 'tu') return elide ? "t'" : 'te ';
    return elide ? "s'" : 'se ';
  };

  return {
    je: `${refFor('je', auxForms.je)}${auxForms.je} ${pp('je')}`,
    tu: `${refFor('tu', auxForms.tu)}${auxForms.tu} ${pp('tu')}`,
    il: `${refFor('il', auxForms.il)}${auxForms.il} ${pp('il')}`,
    nous: `${refFor('nous', auxForms.nous)}${auxForms.nous} ${pp('nous')}`,
    vous: `${refFor('vous', auxForms.vous)}${auxForms.vous} ${pp('vous')}`,
    ils: `${refFor('ils', auxForms.ils)}${auxForms.ils} ${pp('ils')}`,
  };
}

function buildFuturProche(bareInfinitive, isReflexive) {
  const baseInf = isReflexive
    ? bareInfinitive.replace(/^se\s+|^s'/, '')
    : bareInfinitive;
  const vowelStart = VOWEL_RE.test(baseInf);
  return {
    je: isReflexive ? `${ALLER_PRESENT.je} ${vowelStart ? "m'" : 'me '}${baseInf}` : `${ALLER_PRESENT.je} ${baseInf}`,
    tu: isReflexive ? `${ALLER_PRESENT.tu} ${vowelStart ? "t'" : 'te '}${baseInf}` : `${ALLER_PRESENT.tu} ${baseInf}`,
    il: isReflexive ? `${ALLER_PRESENT.il} ${vowelStart ? "s'" : 'se '}${baseInf}` : `${ALLER_PRESENT.il} ${baseInf}`,
    nous: isReflexive ? `${ALLER_PRESENT.nous} nous ${baseInf}` : `${ALLER_PRESENT.nous} ${baseInf}`,
    vous: isReflexive ? `${ALLER_PRESENT.vous} vous ${baseInf}` : `${ALLER_PRESENT.vous} ${baseInf}`,
    ils: isReflexive ? `${ALLER_PRESENT.ils} ${vowelStart ? "s'" : 'se '}${baseInf}` : `${ALLER_PRESENT.ils} ${baseInf}`,
  };
}

function defaultImparfaitStem(presentNous) {
  const clean = presentNous
    .replace(/^(nous\s+|m'|t'|s'|me\s+|te\s+|se\s+)/, '')
    .split(/\s+/)[0];
  return clean.replace(/ons$/, '');
}

function defaultSubjStem(presentIls, presentNous) {
  const ilsClean = presentIls
    .replace(/^(m'|t'|s'|me\s+|te\s+|se\s+)/, '')
    .split(/\s+/)[0]
    .replace(/ent$/, '');
  const nousClean = defaultImparfaitStem(presentNous)
    .replace(/ge$/, 'g')
    .replace(/ç$/, 'c');
  return { stem: ilsClean, nousStem: nousClean };
}

function defaultImperatif(present, isReflexive, extraSuffix = '') {
  const clean = (val) =>
    String(val || '')
      .replace(/^(me\s+|te\s+|se\s+|nous\s+|vous\s+|m'|t'|s')/, '')
      .replace(/\s+(à|visite à)$/, '');
  const tuBase = clean(present.tu);
  // Drop trailing -s for -er verbs and aller
  const isErLike = tuBase.endsWith('es') || tuBase === 'vas';
  const tuForm = isErLike ? tuBase.slice(0, -1) : tuBase;
  const nousForm = clean(present.nous);
  const vousForm = clean(present.vous);

  if (isReflexive) {
    return {
      tu: `${tuForm}-toi${extraSuffix}`,
      nous: `${nousForm}-nous${extraSuffix}`,
      vous: `${vousForm}-vous${extraSuffix}`,
    };
  }
  return {
    tu: `${tuForm}${extraSuffix}`,
    nous: `${nousForm}${extraSuffix}`,
    vous: `${vousForm}${extraSuffix}`,
  };
}

/**
 * Generates all 9 essential TCF Canada tenses for a verb record.
 * Explicit overrides in verb.tenses take priority for irregular stems.
 */
export function getVerbAllTenses(verb) {
  if (verb.impersonal) {
    return {
      impersonal: true,
      pastParticiple: verb.pastParticiple,
      tenses: [
        {
          id: 'present',
          title: 'Présent',
          subtitle: 'Facts, necessity & current rules',
          rows: [{ p: 'il ', v: verb.conjugation.il }],
        },
        {
          id: 'passe-compose',
          title: 'Passé composé',
          subtitle: 'Past completed necessity',
          rows: [{ p: 'il ', v: verb.tenses.passeCompose.il }],
        },
        {
          id: 'imparfait',
          title: 'Imparfait',
          subtitle: 'Ongoing past necessity',
          rows: [{ p: 'il ', v: verb.tenses.imparfait.il }],
        },
        {
          id: 'plus-que-parfait',
          title: 'Plus-que-parfait',
          subtitle: 'Earlier past necessity',
          rows: [{ p: 'il ', v: verb.tenses.plusQueParfait.il }],
        },
        {
          id: 'futur-proche',
          title: 'Futur proche',
          subtitle: 'Immediate future necessity',
          rows: [{ p: 'il ', v: verb.tenses.futurProche.il }],
        },
        {
          id: 'futur-simple',
          title: 'Futur simple',
          subtitle: 'Future requirement',
          rows: [{ p: 'il ', v: verb.tenses.futurSimple.il }],
        },
        {
          id: 'conditionnel',
          title: 'Conditionnel présent',
          subtitle: 'Polite advice ("should")',
          rows: [{ p: 'il ', v: verb.tenses.conditionnel.il }],
        },
        {
          id: 'subjonctif',
          title: 'Subjonctif présent',
          subtitle: 'CLB 7+ after doubt / emotion',
          rows: [{ p: "qu'il ", v: verb.tenses.subjonctif.il }],
        },
      ],
    };
  }

  const t = verb.tenses || {};
  const isReflexive = Boolean(verb.reflexive);
  const isEtre = verb.auxiliary === 'être' || isReflexive;
  const extraSuffix = verb.suffix || '';
  const baseInf = verb.baseInfinitive || verb.infinitive.replace(/\s+à$/, '');
  const rawBare = baseInf.replace(/^se\s+|^s'/, '');
  const vowelStart = VOWEL_RE.test(rawBare);

  const present = verb.conjugation;

  // Imparfait
  let imparfait = t.imparfait;
  if (!imparfait) {
    const impStem = t.imparfaitStem || defaultImparfaitStem(present.nous);
    const raw = makeImparfait(impStem);
    imparfait = isReflexive ? addReflexivePrefix(raw, VOWEL_RE.test(impStem)) : raw;
    if (extraSuffix) {
      imparfait = Object.fromEntries(
        Object.entries(imparfait).map(([k, v]) => [k, `${v}${extraSuffix}`])
      );
    }
  }

  // Futur simple & Conditionnel
  const defaultFutStem = t.futurStem || (rawBare.endsWith('re') ? rawBare.slice(0, -1) : rawBare);
  let futurSimple = t.futurSimple;
  if (!futurSimple) {
    const raw = makeFutur(defaultFutStem);
    futurSimple = isReflexive ? addReflexivePrefix(raw, VOWEL_RE.test(defaultFutStem)) : raw;
    if (extraSuffix) {
      futurSimple = Object.fromEntries(
        Object.entries(futurSimple).map(([k, v]) => [k, `${v}${extraSuffix}`])
      );
    }
  }

  let conditionnel = t.conditionnel;
  if (!conditionnel) {
    const raw = makeConditionnel(defaultFutStem);
    conditionnel = isReflexive ? addReflexivePrefix(raw, VOWEL_RE.test(defaultFutStem)) : raw;
    if (extraSuffix) {
      conditionnel = Object.fromEntries(
        Object.entries(conditionnel).map(([k, v]) => [k, `${v}${extraSuffix}`])
      );
    }
  }

  // Subjonctif présent
  let subjonctif = t.subjonctif;
  if (!subjonctif) {
    const { stem, nousStem } = t.subjStem
      ? { stem: t.subjStem, nousStem: t.subjNousStem || t.subjStem }
      : defaultSubjStem(present.ils, present.nous);
    const raw = makeSubjonctif(stem, nousStem);
    subjonctif = isReflexive ? addReflexivePrefix(raw, VOWEL_RE.test(stem)) : raw;
    if (extraSuffix) {
      subjonctif = Object.fromEntries(
        Object.entries(subjonctif).map(([k, v]) => [k, `${v}${extraSuffix}`])
      );
    }
  }

  // Compound tenses
  const pp = verb.pastParticiple || `${rawBare.replace(/er$/, 'é')}`;
  const passeCompose = buildCompoundTense(
    isEtre ? ETRE_PRESENT : AVOIR_PRESENT,
    pp,
    isEtre,
    isReflexive,
    extraSuffix
  );
  const plusQueParfait = buildCompoundTense(
    isEtre ? ETRE_IMPARFAIT : AVOIR_IMPARFAIT,
    pp,
    isEtre,
    isReflexive,
    extraSuffix
  );

  // Futur proche
  const futurProcheRaw = buildFuturProche(baseInf, isReflexive);
  const futurProche = extraSuffix
    ? Object.fromEntries(
        Object.entries(futurProcheRaw).map(([k, v]) => [k, `${v}${extraSuffix}`])
      )
    : futurProcheRaw;

  // Impératif
  const imperatif = t.imperatif || defaultImperatif(present, isReflexive, extraSuffix);

  const toRows = (forms, subj = false) =>
    PRONOUN_LABELS.map(({ key, label }) => {
      const value = forms[key];
      if (subj) {
        const prefix =
          key === 'je'
            ? VOWEL_RE.test(value)
              ? "que j'"
              : 'que je '
            : key === 'il'
              ? "qu'il/elle "
              : key === 'ils'
                ? "qu'ils/elles "
                : `que ${label} `;
        return { p: prefix, v: value };
      }
      if (key === 'je') return formatJe(value);
      return { p: `${label} `, v: value };
    });

  return {
    impersonal: false,
    pastParticiple: pp,
    vowelStart,
    tenses: [
      {
        id: 'present',
        title: 'Présent',
        subtitle: 'Facts, habits & actions right now',
        rows: toRows(present),
      },
      {
        id: 'passe-compose',
        title: 'Passé composé',
        subtitle: `Completed past actions · Aux: ${isEtre ? 'être' : 'avoir'}`,
        note: isEtre
          ? 'Agrees in gender & number with the subject: add -e / -s / -es when needed.'
          : verb.auxNote || '',
        rows: toRows(passeCompose),
      },
      {
        id: 'imparfait',
        title: 'Imparfait',
        subtitle: 'Background scenes, habits & descriptions',
        rows: toRows(imparfait),
      },
      {
        id: 'plus-que-parfait',
        title: 'Plus-que-parfait',
        subtitle: 'An earlier past event before another past action',
        rows: toRows(plusQueParfait),
      },
      {
        id: 'futur-proche',
        title: 'Futur proche',
        subtitle: 'Immediate plans (aller + infinitive)',
        rows: toRows(futurProche),
      },
      {
        id: 'futur-simple',
        title: 'Futur simple',
        subtitle: 'Formal plans, goals & predictions',
        rows: toRows(futurSimple),
      },
      {
        id: 'conditionnel',
        title: 'Conditionnel présent',
        subtitle: 'Polite requests, advice & hypotheses (CLB 7+)',
        rows: toRows(conditionnel),
      },
      {
        id: 'subjonctif',
        title: 'Subjonctif présent',
        subtitle: 'After il faut que, bien que, souhaiter que',
        rows: toRows(subjonctif, true),
      },
      {
        id: 'imperatif',
        title: 'Impératif',
        subtitle: 'Direct instructions & polite suggestions',
        rows: [
          { p: '(tu) ', v: imperatif.tu },
          { p: '(nous) ', v: imperatif.nous },
          { p: '(vous) ', v: imperatif.vous },
        ],
      },
    ],
  };
}
