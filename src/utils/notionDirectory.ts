import type {
  AcademicLevel,
  AppRoute,
  ConcoursId,
  CourseChapter,
  Demonstration,
  Exercise,
  MasteryStatus,
  MethodSheet,
  OralLesson,
  ProgressMap,
  RevisionSheet,
} from '../types/content';
import { getDemoChapterIds, resolvePrimaryChapterForDemo } from './chapterGrouping';
import { computeProgressStats, getItemProgress, type ProgressStats } from './progressStore';
import { normalizeText } from './searchAndFilter';

export interface CanonicalDomainMeta {
  id: string;
  label: string;
  description: string;
  order: number;
}

export interface CanonicalDomainGroup extends CanonicalDomainMeta {
  chapters: CourseChapter[];
}

export interface ChapterBundle {
  chapter: CourseChapter;
  domainMeta: CanonicalDomainMeta;
  revision?: RevisionSheet;
  methods: MethodSheet[];
  exercises: Exercise[];
  demonstrations: Demonstration[];
  oralLessons: OralLesson[];
  itemIds: string[];
  stats: ProgressStats;
}

const CAPES_DOMAINS: Record<string, CanonicalDomainMeta> = {
  'capes-algebre-arith': {
    id: 'capes-algebre-arith',
    label: 'Algèbre & Arithmétique',
    description: 'Logique, ensembles, arithmétique dans ℤ, complexes, polynômes, systèmes et structures',
    order: 1,
  },
  'capes-algebre-lin': {
    id: 'capes-algebre-lin',
    label: 'Algèbre linéaire & Euclidien',
    description: 'Espaces vectoriels, matrices, déterminants, réduction des endomorphismes et produit scalaire',
    order: 2,
  },
  'capes-analyse': {
    id: 'capes-analyse',
    label: 'Analyse',
    description: 'Suites, limites, continuité, dérivation, DL, intégration, séries, EDO et fonctions de deux variables',
    order: 3,
  },
  'capes-geometrie': {
    id: 'capes-geometrie',
    label: 'Géométrie & Courbes',
    description: 'Géométrie affine et euclidienne du plan et de l’espace, courbes paramétrées et coniques',
    order: 4,
  },
  'capes-probas': {
    id: 'capes-probas',
    label: 'Probabilités, Statistiques & Graphes',
    description: 'Dénombrement, variables aléatoires discrètes et à densité, statistiques, graphes et Markov',
    order: 5,
  },
  'capes-didactique': {
    id: 'capes-didactique',
    label: 'Didactique & Algorithmique (Secondaire)',
    description: 'Programmes du collège et du lycée, analyse d’erreurs, situations didactiques et Python',
    order: 6,
  },
};

const AGREG_DOMAINS: Record<string, CanonicalDomainMeta> = {
  'agreg-algebre-gen': {
    id: 'agreg-algebre-gen',
    label: 'Algèbre générale, Arithmétique & Polynômes',
    description: 'Groupes et actions, anneaux, idéaux, corps finis, polynômes, résultant et extensions de corps',
    order: 1,
  },
  'agreg-algebre-lin-geo': {
    id: 'agreg-algebre-lin-geo',
    label: 'Algèbre linéaire, Bilinéaire & Géométrie',
    description: 'Dualité, déterminants, réduction (Dunford, Jordan), euclidiens/hermitiens, formes quadratiques, isométries et courbes',
    order: 2,
  },
  'agreg-analyse': {
    id: 'agreg-analyse',
    label: 'Analyse, Séries, Intégration & Complexe',
    description: 'Suites et séries numériques/de fonctions, séries entières et de Fourier, intégration, Lebesgue, Lp, holomorphie et fonctions spéciales',
    order: 3,
  },
  'agreg-topologie-diff': {
    id: 'agreg-topologie-diff',
    label: 'Topologie, Espaces normés & Calcul différentiel',
    description: 'Espaces métriques et EVN, compacité, complétude, Banach/Hilbert, calcul différentiel dans ℝⁿ, EDO et EDP',
    order: 4,
  },
  'agreg-probas-num': {
    id: 'agreg-probas-num',
    label: 'Probabilités, Statistiques & Analyse numérique',
    description: 'Espaces probabilisés, variables à densité et gaussiens, théorèmes limites, chaînes de Markov et méthodes numériques',
    order: 5,
  },
};

/**
 * Deterministic Bibm@th-style canonical domain assignment for every chapter,
 * integrating L1-L3 Licence synthesis chapters directly inside their matching domain.
 */
export function resolveCanonicalDomain(chapter: CourseChapter): CanonicalDomainMeta {
  const id = chapter.id;
  const dom = normalizeText(chapter.domain);
  const title = normalizeText(chapter.title);

  if (chapter.concours === 'capes') {
    // Explicit placement for integrated Licence syntheses
    if (id === 'licence-l1-algebre-analyse') return CAPES_DOMAINS['capes-analyse'];
    if (id === 'licence-l1-geom-arith-probas') return CAPES_DOMAINS['capes-geometrie'];
    if (id === 'licence-l2-algebre-lin-bilin') return CAPES_DOMAINS['capes-algebre-lin'];

    if (dom.includes('didactique') || chapter.level === 'Secondaire / Didactique') {
      return CAPES_DOMAINS['capes-didactique'];
    }
    if (dom.includes('algebre lineaire')) {
      return CAPES_DOMAINS['capes-algebre-lin'];
    }
    if (dom.includes('algebre') || dom.includes('arithmetique')) {
      return CAPES_DOMAINS['capes-algebre-arith'];
    }
    if (dom.includes('analyse')) {
      return CAPES_DOMAINS['capes-analyse'];
    }
    if (
      title.includes('probabilit') ||
      title.includes('denombrement') ||
      title.includes('statistique') ||
      title.includes('graphe')
    ) {
      return CAPES_DOMAINS['capes-probas'];
    }
    if (dom.includes('geometrie') || title.includes('geometrie') || title.includes('courbe')) {
      return CAPES_DOMAINS['capes-geometrie'];
    }
    return CAPES_DOMAINS['capes-algebre-arith'];
  }

  // Agrégation interne
  if (id === 'licence-l2-analyse-series-diff') return AGREG_DOMAINS['agreg-analyse'];
  if (id === 'licence-l3-structures-topo-mesure') return AGREG_DOMAINS['agreg-topologie-diff'];
  if (id === 'licence-l3-probas-num-holomorphe') return AGREG_DOMAINS['agreg-probas-num'];

  if (dom.includes('probabilit') || dom.includes('numerique')) {
    return AGREG_DOMAINS['agreg-probas-num'];
  }

  if (dom.includes('algebre') || dom.includes('geometrie')) {
    if (
      title.includes('groupes, quotients') ||
      title.includes('anneaux') ||
      title.includes('polynomes') ||
      title.includes('extensions de corps')
    ) {
      return AGREG_DOMAINS['agreg-algebre-gen'];
    }
    return AGREG_DOMAINS['agreg-algebre-lin-geo'];
  }

  if (
    title.includes('metriques') ||
    title.includes('compacite') ||
    title.includes('calcul differentiel') ||
    title.includes('equations differentielles') ||
    title.includes('hilbert') ||
    title.includes('banach')
  ) {
    return AGREG_DOMAINS['agreg-topologie-diff'];
  }

  return AGREG_DOMAINS['agreg-analyse'];
}

function compareChaptersInDomain(a: CourseChapter, b: CourseChapter): number {
  if (Boolean(a.isLicenceSynthesis) !== Boolean(b.isLicenceSynthesis)) {
    return a.isLicenceSynthesis ? 1 : -1;
  }
  return a.order - b.order;
}

/**
 * Group all chapters of a concours into canonical Bibm@th domains.
 */
export function groupChaptersByCanonicalDomain(
  concours: ConcoursId,
  chapters: CourseChapter[]
): CanonicalDomainGroup[] {
  const map = new Map<string, CanonicalDomainGroup>();
  for (const ch of chapters) {
    if (ch.concours !== concours) continue;
    const meta = resolveCanonicalDomain(ch);
    const existing = map.get(meta.id);
    if (existing) {
      existing.chapters.push(ch);
    } else {
      map.set(meta.id, { ...meta, chapters: [ch] });
    }
  }

  return Array.from(map.values())
    .sort((a, b) => a.order - b.order)
    .map((group) => ({
      ...group,
      chapters: [...group.chapters].sort(compareChaptersInDomain),
    }));
}

const ORAL_STOP_WORDS = new Set([
  'de',
  'du',
  'des',
  'la',
  'le',
  'les',
  'un',
  'une',
  'et',
  'en',
  'au',
  'aux',
  'sur',
  'par',
  'pour',
  'dans',
  'avec',
  'sans',
  'exemples',
  'applications',
  'etude',
  'revisions',
  'licence',
  'fondamentaux',
  'generales',
]);

function significantTokens(text: string): string[] {
  return normalizeText(text)
    .replace(/[^a-z0-9]+/g, ' ')
    .split(' ')
    .filter((w) => w.length >= 4 && !ORAL_STOP_WORDS.has(w));
}

/**
 * Deterministically resolve oral lessons relevant to a given chapter using:
 * 1) Shared linked demonstrations
 * 2) Shared linked exercises
 * 3) Mathematical topic/title lexical overlap within the same concours
 */
export function getOralLessonsForChapter(
  chapter: CourseChapter,
  allConcoursOrals: OralLesson[],
  chapterDemoIds: Set<string>,
  chapterExerciseIds: Set<string>,
  maxResults = 6
): OralLesson[] {
  const chTokens = new Set(significantTokens(chapter.title));
  const chDomNorm = normalizeText(chapter.domain);

  const scored: { lesson: OralLesson; score: number }[] = [];

  for (const lesson of allConcoursOrals) {
    if (lesson.concours !== chapter.concours) continue;
    let score = 0;

    for (const dId of lesson.linkedDemoIds) {
      if (chapterDemoIds.has(dId)) score += 10;
    }
    for (const eId of lesson.linkedExerciseIds) {
      if (chapterExerciseIds.has(eId)) score += 12;
    }

    const lessonTokens = significantTokens(lesson.title);
    let lexicalHits = 0;
    for (const tok of lessonTokens) {
      if (chTokens.has(tok)) lexicalHits++;
    }
    score += lexicalHits * 5;

    if (lexicalHits >= 1 && normalizeText(lesson.domain) === chDomNorm) {
      score += 3;
    }

    if (score >= 10) {
      scored.push({ lesson, score });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score || a.lesson.code.localeCompare(b.lesson.code))
    .slice(0, maxResults)
    .map((x) => x.lesson);
}

export interface ConcoursCorpusSlice {
  chapters: CourseChapter[];
  revisions: RevisionSheet[];
  methods: MethodSheet[];
  exercises: Exercise[];
  demonstrations: Demonstration[];
  oralLessons: OralLesson[];
}

/**
 * Build the complete Notion Hub bundle for a single chapter.
 */
export function buildChapterBundle(
  chapter: CourseChapter,
  slice: ConcoursCorpusSlice,
  progress: ProgressMap
): ChapterBundle {
  const domainMeta = resolveCanonicalDomain(chapter);
  const revision = slice.revisions.find((r) => r.chapterId === chapter.id);

  // Methods belonging to chapter (direct chapterId or explicit relatedMethodIds)
  const methodIdSet = new Set(chapter.relatedMethodIds);
  const methods = slice.methods.filter(
    (m) => m.chapterId === chapter.id || methodIdSet.has(m.id)
  );

  // Exercises belonging to chapter (direct chapterId or explicit relatedExerciseIds)
  const exIdSet = new Set(chapter.relatedExerciseIds);
  const exercises = slice.exercises.filter(
    (e) => e.chapterId === chapter.id || exIdSet.has(e.id)
  );

  // Demonstrations belonging to chapter (explicit relatedDemoIds OR classified by chapterGrouping)
  const explicitDemoSet = new Set(chapter.relatedDemoIds);
  const demonstrations = slice.demonstrations.filter(
    (d) =>
      explicitDemoSet.has(d.id) ||
      getDemoChapterIds(d, slice.chapters, chapter.concours).includes(chapter.id)
  );

  const demoIdSet = new Set(demonstrations.map((d) => d.id));
  const exerciseIdSet = new Set(exercises.map((e) => e.id));

  const oralLessons = getOralLessonsForChapter(
    chapter,
    slice.oralLessons,
    demoIdSet,
    exerciseIdSet
  );

  const itemIds = Array.from(
    new Set([
      chapter.id,
      ...(revision ? [revision.id] : []),
      ...methods.map((m) => m.id),
      ...exercises.map((e) => e.id),
      ...demonstrations.map((d) => d.id),
    ])
  );

  const stats = computeProgressStats(progress, itemIds);

  return {
    chapter,
    domainMeta,
    revision,
    methods,
    exercises,
    demonstrations,
    oralLessons,
    itemIds,
    stats,
  };
}

export interface DirectoryFilterOptions {
  query: string;
  level: 'all' | AcademicLevel | 'licence-only';
  mastery: 'all' | MasteryStatus | 'bookmarked';
}

/**
 * Filter canonical domain groups for the Sommaire du concours.
 */
export function filterDirectoryDomains(
  groups: CanonicalDomainGroup[],
  options: DirectoryFilterOptions,
  progress: ProgressMap
): CanonicalDomainGroup[] {
  const q = normalizeText(options.query);
  const tokens = q ? q.split(/\s+/).filter(Boolean) : [];

  return groups
    .map((group) => {
      const matched = group.chapters.filter((ch) => {
        if (options.level === 'licence-only' && !ch.isLicenceSynthesis) return false;
        if (
          options.level !== 'all' &&
          options.level !== 'licence-only' &&
          ch.level !== options.level
        ) {
          return false;
        }

        const chProg = getItemProgress(progress, ch.id);
        if (options.mastery === 'bookmarked' && !chProg.bookmarked) return false;
        if (
          options.mastery !== 'all' &&
          options.mastery !== 'bookmarked' &&
          chProg.status !== options.mastery
        ) {
          return false;
        }

        if (tokens.length > 0) {
          const hay = normalizeText(
            `${ch.title} ${ch.summary} ${ch.domain} ${group.label} ${ch.programRef} ${ch.objectives.join(' ')}`
          );
          if (!tokens.every((t) => hay.includes(t))) return false;
        }

        return true;
      });

      return { ...group, chapters: matched };
    })
    .filter((group) => group.chapters.length > 0);
}

/**
 * Resolve a direct chapter-hub route for any entity (chapter, revision, method, exercise, demo).
 */
export function buildChapterHubRouteForEntity(
  kind: 'cours' | 'fiche' | 'methode' | 'exercice' | 'demonstration' | 'oral',
  id: string,
  concours: ConcoursId,
  chapters: CourseChapter[],
  revisions: RevisionSheet[],
  methods: MethodSheet[],
  exercises: Exercise[],
  demonstrations: Demonstration[]
): AppRoute {
  if (kind === 'cours') {
    return { page: concours, tab: 'cours', chapterId: id, chapterSection: 'cours' };
  }
  if (kind === 'fiche') {
    const rev = revisions.find((r) => r.id === id);
    if (rev) {
      return {
        page: rev.concours,
        tab: 'fiches',
        chapterId: rev.chapterId,
        chapterSection: 'fiche',
      };
    }
  }
  if (kind === 'methode') {
    const m = methods.find((x) => x.id === id);
    if (m) {
      return {
        page: m.concours,
        tab: 'methodes',
        chapterId: m.chapterId,
        chapterSection: 'methodes',
        itemId: m.id,
      };
    }
  }
  if (kind === 'exercice') {
    const ex = exercises.find((x) => x.id === id);
    if (ex) {
      return {
        page: ex.concours,
        tab: 'exercices',
        chapterId: ex.chapterId,
        chapterSection: 'exercices',
        itemId: ex.id,
      };
    }
  }
  if (kind === 'demonstration') {
    const demo = demonstrations.find((d) => d.id === id);
    if (demo) {
      const targetConcours = demo.concours.includes(concours) ? concours : demo.concours[0];
      const ch = resolvePrimaryChapterForDemo(demo, chapters, targetConcours);
      if (ch) {
        return {
          page: ch.concours,
          tab: 'demonstrations',
          chapterId: ch.id,
          chapterSection: 'demonstrations',
          itemId: demo.id,
        };
      }
    }
  }
  return { page: concours, tab: 'oraux', itemId: id };
}
