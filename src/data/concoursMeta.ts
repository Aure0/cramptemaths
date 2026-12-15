import type { ConcoursId, SourceReference } from '../types/content';

export interface OfficialDocumentRef {
  title: string;
  scope: string;
  description: string;
  url: string;
}

export interface ConcoursOverview {
  id: ConcoursId;
  shortName: string;
  fullName: string;
  subtitle: string;
  programBasis: string;
  writtenFormat: { title: string; duration: string; details: string }[];
  oralFormat: { title: string; duration: string; details: string }[];
  juryHighlights: string[];
  domains: string[];
  officialSources: SourceReference[];
  officialDocuments: OfficialDocumentRef[];
}

export const CONCOURS_META: Record<ConcoursId, ConcoursOverview> = {
  capes: {
    id: 'capes',
    shortName: 'CAPES Externe',
    fullName: 'CAPES Externe de Mathématiques',
    subtitle: 'Écrits disciplinaires (tronc commun Licence L1–L3, réforme 2026) et épreuves orales de leçon et d’entretien',
    programBasis:
      'Adossé au tronc commun des licences de mathématiques (L1–L3, réforme 2026) et aux programmes officiels du collège (cycles 3 & 4) et du lycée général et technologique.',
    writtenFormat: [
      {
        title: 'Épreuve écrite disciplinaire',
        duration: '5 h',
        details:
          'Problèmes mobilisant analyse, algèbre, géométrie, arithmétique, courbes, calcul différentiel à deux variables et probabilités. Évalue la rigueur des démonstrations, la précision des quantificateurs et la maîtrise des techniques classiques.',
      },
      {
        title: 'Épreuve écrite disciplinaire appliquée / didactique',
        duration: '5 h (ou format L3 adapté)',
        details:
          'Conception ou analyse de séances, étude d’erreurs d’élèves, programmation Python, mise en perspective d’un thème mathématique du secondaire à la lumière des savoirs universitaires.',
      },
    ],
    oralFormat: [
      {
        title: 'Oral 1 — Épreuve de leçon',
        duration: '2 h à 3 h prép. · 20 min exposé + 10 min dév. + entretien',
        details:
          'Tirage au sort de deux sujets au choix. Construction d’un plan hiérarchisé ancré dans les programmes du secondaire, développement d’une démonstration ou d’un exercice au tableau, puis questions du jury.',
      },
      {
        title: 'Oral 2 — Entretien professionnel',
        duration: '35 min',
        details:
          'Mise en situation professionnelle, valeurs de la République, posture d’enseignant, gestion de l’hétérogénéité, analyse d’erreurs et recul sur l’enseignement des mathématiques.',
      },
    ],
    juryHighlights: [
      'Toujours vérifier et expliciter les hypothèses avant d’appliquer un théorème (continuité sur un segment, dérivabilité sur un ouvert, convergence absolue, indépendance).',
      'Éviter la confusion entre condition nécessaire et condition suffisante, ainsi que l’usage abusif des symboles $\\Leftrightarrow$ entre lignes de calcul.',
      'À l’oral, ne jamais réduire une leçon à un recopiage de manuel ni à un cours purement universitaire coupé du collège et du lycée : justifier les choix didactiques et illustrer chaque notion par des exemples pertinents.',
      'Maîtriser les démonstrations exigibles du lycée (irrationalité de $\\sqrt{2}$, infinité des nombres premiers, unicité de l’exponentielle, dérivation d’une intégrale, inégalité de Bienaymé-Tchebychev) ainsi que les algorithmes Python au programme.',
    ],
    domains: [
      'Logique & Ensembles',
      'Arithmétique & Complexes',
      'Polynômes & Structures',
      'Algèbre linéaire & Euclidien',
      'Géométrie & Courbes',
      'Suites, Séries & Fonctions',
      'Intégration, Équa. diff. & R²',
      'Probabilités & Statistiques',
      'Didactique & Python',
    ],
    officialSources: [
      {
        label: 'Bibm@th — Ressources CAPES (fiches, méthodes, démonstrations, annales)',
        url: 'https://www.bibmath.net/ressources/index.php?action=affiche&quoi=capes/index',
        note: 'Base de référence principale pour les fiches méthodes, exercices et démonstrations',
      },
      {
        label: 'Jury du CAPES Externe (capes-math.org)',
        url: 'https://capes-math.org/',
        note: 'Rapports de jury officiels, sujets et liste des leçons d’oral',
      },
      {
        label: 'Devenir Enseignant — Programmes officiels CAPES (L3 & M2)',
        url: 'https://www.devenirenseignant.gouv.fr/',
        note: 'Arrêtés, programmes officiels, sujets zéros et guides d’épreuves',
      },
      {
        label: 'Exo7 — Cours et exercices libres de Licence L1–L3 (GitHub)',
        url: 'https://exo7.emath.fr/',
        note: 'Polycopiés LaTeX complets sous licence Creative Commons',
      },
    ],
    officialDocuments: [
      {
        title: 'Programme officiel du CAPES externe (réforme L3 2026 — BOEN)',
        scope: 'Écrits & Oral 1',
        description:
          'Périmètre disciplinaire complet (L1–L3 : algèbre linéaire et bilinéaire, groupes/anneaux, analyse réelle, courbes, fonctions de deux variables, probabilités) et attendu didactique Collège/Lycée.',
        url: 'https://www.devenirenseignant.gouv.fr/les-epreuves-des-concours-externes-du-capes-et-du-cafep-capes-bac3-1384',
      },
      {
        title: 'Rapports du jury & Liste officielle des leçons (capes-math.org)',
        scope: 'Annales & Oral',
        description:
          'Commentaires question par question des écrits, attentes précises sur les leçons d’oral 1, pièges récurrents et bibliographie autorisée.',
        url: 'https://capes-math.org/',
      },
      {
        title: 'Programmes de mathématiques du Collège (Cycles 3–4) et du Lycée (Éduscol)',
        scope: 'Secondaire & Oral 1',
        description:
          'Textes réglementaires, démonstrations exigibles, repères annuels de progression et fiches d’accompagnement algorithmique Python.',
        url: 'https://eduscol.education.fr/1719/programmes-et-ressources-en-mathematiques-voie-gt',
      },
      {
        title: 'Guide officiel de l’épreuve d’entretien (Oral 2 — Valeurs de la République)',
        scope: 'Oral 2 · Entretien',
        description:
          'Cadre institutionnel, laïcité, inclusion scolaire (PAP/PPS/PAI), gestion de l’hétérogénéité et mises en situation professionnelle.',
        url: 'https://www.devenirenseignant.gouv.fr/',
      },
    ],
  },
  agreg: {
    id: 'agreg',
    shortName: 'Agrégation Interne',
    fullName: 'Agrégation Interne de Mathématiques',
    subtitle: 'Épreuves écrites d’analyse et d’algèbre-géométrie (CPGE / L1–L3), Oral 1 (Exposé) et Oral 2 (Exercices et Exemples)',
    programBasis:
      'Programme officiel des classes préparatoires scientifiques (MPSI/MP, PCSI/PC) et de la licence L1–L3 (incluant analyse numérique, intégration de Lebesgue, extensions de corps et analyse complexe) enrichi d’un recul approfondi sur le secondaire.',
    writtenFormat: [
      {
        title: 'Épreuve écrite 1 — Algèbre, Géométrie et Probabilités',
        duration: '6 h',
        details:
          'Long problème structuré portant sur les structures algébriques, extensions de corps, réduction d’endomorphismes, espaces euclidiens/hermitiens, géométrie affine/euclidienne et probabilités.',
      },
      {
        title: 'Épreuve écrite 2 — Analyse, Calcul numérique et Probabilités',
        duration: '6 h',
        details:
          'Problème approfondi mobilisant topologie des EVN, suites et séries de fonctions, séries entières/Fourier, intégration (Riemann/Lebesgue & $L^p$), analyse complexe, calcul différentiel, EDO et analyse numérique.',
      },
    ],
    oralFormat: [
      {
        title: 'Oral 1 — Épreuve d’exposé (Leçons 100 & 200)',
        duration: '3 h prép. · 15 min présentation + 15 min développement + 30 min entretien',
        details:
          'Choix entre deux leçons d’algèbre-géométrie (101–190) ou d’analyse-probabilités (201–265). Plan rigoureux sans faille logique, démonstration d’un développement sans notes et défense face aux questions du jury.',
      },
      {
        title: 'Oral 2 — Épreuve d’exemples et d’exercices',
        duration: '3 h prép. · 15 min présentation + 15 min résolution + 30 min entretien',
        details:
          'Présentation motivée d’une sélection de 3 à 5 exercices illustrant un thème de la liste officielle (du lycée au supérieur), suivie de la résolution détaillée d’un exercice choisi par le jury.',
      },
    ],
    juryHighlights: [
      'À l’écrit, ne pas sacrifier la rigueur à la quantité : une question parfaitement rédigée avec toutes les hypothèses justifiées rapporte nettement plus que trois questions bâclées.',
      'En analyse, maîtriser impérativement les théorèmes d’interversion (limite/dérivée, limite/intégrale, série/intégrale, convergence dominée de Lebesgue, Fubini-Tonelli) avec l’hypothèse de domination explicite.',
      'À l’Oral 1, bannir toute circularité dans le plan (ne pas utiliser un théorème avant de l’avoir défini/prouvé) et préparer des développements calibrés entre 12 et 15 minutes.',
      'À l’Oral 2, chaque exercice proposé doit répondre à une intention pédagogique précise (illustrer un théorème, montrer la nécessité d’une hypothèse par un contre-exemple, relier secondaire et supérieur).',
    ],
    domains: [
      'Groupes, Anneaux & Extensions',
      'Polynômes & Arithmétique',
      'Réduction & Espaces euclidiens',
      'EVN, Topologie & Banach',
      'Suites, Séries & Fourier',
      'Intégration, Lebesgue & Lp',
      'Analyse complexe & Résidus',
      'Calcul diff. & Équa. diff.',
      'Analyse numérique',
      'Probabilités & Markov',
    ],
    officialSources: [
      {
        label: 'Bibm@th — Ressources Agrégation Interne (cours, méthodes, exercices, annales)',
        url: 'https://www.bibmath.net/ressources/index.php?action=affiche&quoi=agreginterne/index',
        note: 'Structure principale reprise pour les fiches de révision, méthodes et feuilles d’exercices',
      },
      {
        label: 'Devenir Enseignant — Programme & Rapports de jury Agrégation interne',
        url: 'https://www.devenirenseignant.gouv.fr/',
        note: 'Listes officielles des leçons (séries 100 et 200) et rapports annuels du jury',
      },
      {
        label: 'Jury officiel de l’Agrégation interne (interne.agreg.org)',
        url: 'https://interne.agreg.org/',
        note: 'Site officiel du jury : listes de leçons d’Oral 1 & Oral 2, rapports annuels et bibliothèque officielle',
      },
      {
        label: 'Exo7 — Cours universitaires complets L1–L3 open source',
        url: 'https://exo7.emath.fr/',
        note: 'Ouvrages libres Algèbre, Analyse, Mesure et Probabilités',
      },
    ],
    officialDocuments: [
      {
        title: 'Programme officiel de l’Agrégation interne de mathématiques (BOEN)',
        scope: 'Écrits 1 & 2 · Oraux',
        description:
          'Programme de référence CPGE (MPSI/MP/PCSI/PC) + compléments universitaires L3 (structures, topologie, intégration, analyse numérique, probabilités).',
        url: 'https://www.devenirenseignant.gouv.fr/les-programmes-des-concours-d-enseignants-du-second-degre-de-la-session-2026-1340',
      },
      {
        title: 'Liste officielle des leçons d’Oral 1 (Exposé) et d’Oral 2 (Exemples & Exercices)',
        scope: 'Oral 1 & Oral 2',
        description:
          'Nomenclature actualisée des leçons d’algèbre-géométrie (101–190), d’analyse-probabilités (201–265) et des thèmes d’Oral 2.',
        url: 'https://interne.agreg.org/',
      },
      {
        title: 'Rapports annuels du jury de l’Agrégation interne (2020–2025)',
        scope: 'Conseils & Barème',
        description:
          'Analyse détaillée des copies écrites, attentes précises sur les développements d’oral, erreurs classiques et liste officielle des ouvrages de la bibliothèque.',
        url: 'https://www.devenirenseignant.gouv.fr/',
      },
      {
        title: 'Programmes officiels CPGE (MPSI, MP, MPI, PCSI, PC) — Référentiel commun',
        scope: 'Socle L1–L2 / CPGE',
        description:
          'Socle des théorèmes admis et démonstrations exigibles servant de base aux deux épreuves écrites de 6 heures.',
        url: 'https://eduscol.education.fr/720/programmes-des-classes-preparatoires-aux-grandes-ecoles',
      },
    ],
  },
};

export const TRUSTED_SOURCES: (SourceReference & { category: string })[] = [
  {
    category: 'Ressource pivot (Méthodes, Exercices, Démonstrations)',
    label: 'Bibm@th.net — Bibliothèque de mathématiques (CAPES & Agrégation interne)',
    url: 'https://www.bibmath.net/',
    note: 'Sections Supérieur > CAPES et Supérieur > Agrégation interne : résumés de cours, fiches méthodes « Comment faire… », feuilles d’exercices gradués, annales et répertoire de démonstrations.',
  },
  {
    category: 'Open Source Universitaire (Licence L1 · L2 · L3)',
    label: 'Exo7 — Polycopiés et exercices de mathématiques en Licence (CC BY-NC-SA)',
    url: 'https://exo7.emath.fr/',
    note: 'Cours complets rédigés en LaTeX librement accessibles sur GitHub (exo7math/cours-exo7) : Algèbre L1–L2, Analyse L1–L2, Arithmétique, Calcul différentiel, Mesure et Probabilités.',
  },
  {
    category: 'Institutionnel & Programmes officiels (BOEN)',
    label: 'Devenir Enseignant — Ministère de l’Éducation nationale',
    url: 'https://www.devenirenseignant.gouv.fr/',
    note: 'Programmes officiels CAPES L3 2026 & Agrégation interne, sujets zéros, listes officielles de leçons et rapports de jury annuels.',
  },
  {
    category: 'Institutionnel & Jurys',
    label: 'Site officiel du Jury du CAPES Externe (capes-math.org)',
    url: 'https://capes-math.org/',
    note: 'Archives des sujets, rapports détaillés sur les écrits et les oraux, recommandations didactiques, scientifiques et algorithmiques.',
  },
  {
    category: 'Institutionnel & Jurys',
    label: 'Jury officiel de l’Agrégation interne (interne.agreg.org / agreg.org)',
    url: 'https://interne.agreg.org/',
    note: 'Archives officielles des épreuves écrites, rapports du jury, nomenclatures des leçons d’Oral 1 et d’Oral 2 et liste officielle de la bibliothèque.',
  },
  {
    category: 'Programmes Secondaire & Didactique',
    label: 'Éduscol — Programmes de mathématiques (Collège, Lycée & CPGE)',
    url: 'https://eduscol.education.fr/1719/programmes-et-ressources-en-mathematiques-voie-gt',
    note: 'Programmes officiels du secondaire, documents d’accompagnement didactique, démonstrations exigibles au lycée et ressources Python.',
  },
  {
    category: 'Annales & Culture pédagogique',
    label: 'APMEP — Association des Professeurs de Mathématiques de l’Enseignement Public',
    url: 'https://www.apmep.fr/',
    note: 'Banque libre d’annales corrigées (Bac, Brevet, concours), dossiers pédagogiques et analyses de situations d’enseignement.',
  },
  {
    category: 'Cours CPGE MPSI / MP / MP* (Rigueur & Démonstrations)',
    label: 'Mathprepa (Christophe Bertault) — Cours, méthodes et exercices MPSI / MP',
    url: 'https://mathprepa.fr/',
    note: 'Cours complets de référence en MPSI/MP, fiches de calcul algébrique, fonctions usuelles, familles sommables, réduction et topologie des EVN.',
  },
  {
    category: 'Cours & Exercices corrigés CPGE (MP / MP*)',
    label: 'Maths-France (Jean-Louis Rouget) — Cours et exercices de Math Sup / Math Spé',
    url: 'https://www.maths-france.fr/',
    note: 'Feuilles d’exercices gradués et corrigés détaillés couvrant l’intégralité du programme MPSI/MP/MP* (algèbre linéaire, réduction, séries, intégrales, calcul différentiel).',
  },
  {
    category: 'Cours CPGE & Exercices types',
    label: 'Bibm@th — Ressources Math Sup (MPSI / PCSI) & Math Spé (MP / PC)',
    url: 'https://www.bibmath.net/ressources/index.php?action=affiche&quoi=mathssup/index',
    note: 'Fiches de synthèse, formulaires, méthodes et exercices classiques MPSI/MP couvrant le socle L1–L2 de l’agrégation interne et du CAPES externe.',
  },
  {
    category: 'Ouvrages canoniques de la bibliothèque d’oral',
    label: 'Gourdon, Rombaldi, Francinou-Gianella-Nicolas, Perrin, Briane-Pagès, Ouvrard, Demailly, Rudin',
    url: 'https://www.bibmath.net/ressources/index.php?action=affiche&quoi=agreginterne/index',
    note: 'Bibliographie de référence présente dans la malle du jury pour les plans de leçons et les développements (Algèbre, Analyse, Mesure, Probabilités, Analyse numérique).',
  },
];

