import type {
  ConcoursId,
  ConcoursTab,
  CourseChapter,
  Demonstration,
  DifficultyLevel,
  Exercise,
  ExigibiliteLevel,
  MasteryStatus,
  MethodSheet,
  OralLesson,
  ProgressMap,
  RevisionSheet,
} from '../types/content';

export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export interface GlobalSearchResult {
  id: string;
  kind: 'cours' | 'fiche' | 'methode' | 'exercice' | 'demonstration' | 'oral';
  kindLabel: string;
  title: string;
  subtitle: string;
  concours: ConcoursId | 'commun';
  targetPage: 'capes' | 'agreg' | 'demonstrations';
  targetTab: ConcoursTab;
  chapterId?: string;
  chapterSection?: 'accueil' | 'cours' | 'fiche' | 'methodes' | 'exercices' | 'demonstrations' | 'oraux';
}

export interface SearchableCorpus {
  chapters: CourseChapter[];
  revisions: RevisionSheet[];
  methods: MethodSheet[];
  exercises: Exercise[];
  demonstrations: Demonstration[];
  oralLessons: OralLesson[];
}

export function searchCorpus(corpus: SearchableCorpus, query: string, limit = 24): GlobalSearchResult[] {
  const q = normalizeText(query);
  if (!q) return [];

  const tokens = q.split(/\s+/).filter(Boolean);
  const matchesAll = (haystack: string) => {
    const norm = normalizeText(haystack);
    return tokens.every((t) => norm.includes(t));
  };

  const results: GlobalSearchResult[] = [];

  for (const ch of corpus.chapters) {
    const hay = `${ch.title} ${ch.domain} ${ch.summary} ${ch.programRef} ${ch.objectives.join(' ')}`;
    if (matchesAll(hay)) {
      results.push({
        id: ch.id,
        kind: 'cours',
        kindLabel: 'Notion & Cours',
        title: ch.title,
        subtitle: `${ch.concours === 'capes' ? 'CAPES Externe' : 'Agrégation Interne'} · ${ch.domain}`,
        concours: ch.concours,
        targetPage: ch.concours,
        targetTab: 'cours',
        chapterId: ch.id,
        chapterSection: 'accueil',
      });
    }
  }

  for (const sheet of corpus.revisions) {
    const hay = `${sheet.title} ${sheet.domain} ${sheet.mustKnowResults.join(' ')}`;
    if (matchesAll(hay)) {
      results.push({
        id: sheet.id,
        kind: 'fiche',
        kindLabel: 'Fiche express',
        title: sheet.title,
        subtitle: `${sheet.concours === 'capes' ? 'CAPES Externe' : 'Agrégation Interne'} · ${sheet.domain}`,
        concours: sheet.concours,
        targetPage: sheet.concours,
        targetTab: 'fiches',
        chapterId: sheet.chapterId,
        chapterSection: 'fiche',
      });
    }
  }

  for (const m of corpus.methods) {
    const hay = `${m.title} ${m.domain} ${m.whenToUse} ${m.steps.join(' ')} ${(m.variants || []).join(' ')} ${(m.exerciseTips || []).join(' ')}`;
    if (matchesAll(hay)) {
      results.push({
        id: m.id,
        kind: 'methode',
        kindLabel: 'Fiche méthode',
        title: m.title,
        subtitle: `${m.concours === 'capes' ? 'CAPES Externe' : 'Agrégation Interne'} · ${m.domain}`,
        concours: m.concours,
        targetPage: m.concours,
        targetTab: 'methodes',
        chapterId: m.chapterId,
        chapterSection: 'methodes',
      });
    }
  }

  for (const ex of corpus.exercises) {
    const hay = `${ex.title} ${ex.domain} ${ex.statement} ${ex.examType}`;
    if (matchesAll(hay)) {
      results.push({
        id: ex.id,
        kind: 'exercice',
        kindLabel: `Exercice (Niv. ${ex.difficulty})`,
        title: ex.title,
        subtitle: `${ex.concours === 'capes' ? 'CAPES Externe' : 'Agrégation Interne'} · ${ex.domain} · ${ex.examType}`,
        concours: ex.concours,
        targetPage: ex.concours,
        targetTab: 'exercices',
        chapterId: ex.chapterId,
        chapterSection: 'exercices',
      });
    }
  }

  for (const demo of corpus.demonstrations) {
    const hay = `${demo.title} ${demo.domain} ${demo.statement} ${demo.keyIdea} ${demo.linkedLessonCodes.join(' ')}`;
    if (matchesAll(hay)) {
      const primaryChapterId = demo.chapterIds?.[0];
      const primaryChapter = primaryChapterId
        ? corpus.chapters.find((c) => c.id === primaryChapterId)
        : undefined;
      results.push({
        id: demo.id,
        kind: 'demonstration',
        kindLabel: 'Démonstration',
        title: demo.title,
        subtitle: `${demo.concours.map((c) => (c === 'capes' ? 'CAPES' : 'Agrég. interne')).join(' & ')} · ${demo.domain}`,
        concours: demo.concours.length === 2 ? 'commun' : demo.concours[0],
        targetPage: primaryChapter ? primaryChapter.concours : 'demonstrations',
        targetTab: 'demonstrations',
        chapterId: primaryChapter?.id,
        chapterSection: primaryChapter ? 'demonstrations' : undefined,
      });
    }
  }

  for (const lesson of corpus.oralLessons) {
    const hay = `${lesson.code} ${lesson.title} ${lesson.domain} ${lesson.oralPartLabel} ${lesson.juryExpectations.join(' ')}`;
    if (matchesAll(hay)) {
      results.push({
        id: lesson.id,
        kind: 'oral',
        kindLabel: `Oral · ${lesson.code}`,
        title: lesson.title,
        subtitle: `${lesson.concours === 'capes' ? 'CAPES Externe' : 'Agrégation Interne'} · ${lesson.oralPartLabel}`,
        concours: lesson.concours,
        targetPage: lesson.concours,
        targetTab: 'oraux',
      });
    }
  }

  return results.slice(0, limit);
}

export interface ExerciseFilterOptions {
  domain: string;
  difficulty: DifficultyLevel | 'all';
  examType: 'all' | 'Écrit' | 'Oral' | 'Écrit & Oral';
  mastery: 'all' | MasteryStatus | 'bookmarked';
  query: string;
}

export function filterExercises(
  exercises: Exercise[],
  options: ExerciseFilterOptions,
  progress: ProgressMap
): Exercise[] {
  const q = normalizeText(options.query);
  return exercises.filter((ex) => {
    if (options.domain !== 'all' && ex.domain !== options.domain) return false;
    if (options.difficulty !== 'all' && ex.difficulty !== options.difficulty) return false;
    if (options.examType !== 'all' && ex.examType !== options.examType) return false;

    const entry = progress[ex.id];
    if (options.mastery === 'bookmarked' && !entry?.bookmarked) return false;
    if (
      options.mastery !== 'all' &&
      options.mastery !== 'bookmarked' &&
      (entry?.status ?? 'non-vu') !== options.mastery
    ) {
      return false;
    }

    if (q) {
      const hay = normalizeText(`${ex.title} ${ex.domain} ${ex.statement}`);
      if (!hay.includes(q)) return false;
    }

    return true;
  });
}

export interface DemoFilterOptions {
  concours: 'all' | ConcoursId;
  domain: string;
  exigibilite: 'all' | ExigibiliteLevel;
  query: string;
}

export function filterDemonstrations(demos: Demonstration[], options: DemoFilterOptions): Demonstration[] {
  const q = normalizeText(options.query);
  return demos.filter((d) => {
    if (options.concours !== 'all' && !d.concours.includes(options.concours)) return false;
    if (options.domain !== 'all' && d.domain !== options.domain) return false;
    if (options.exigibilite !== 'all' && d.exigibilite !== options.exigibilite) return false;
    if (q) {
      const hay = normalizeText(
        `${d.title} ${d.domain} ${d.statement} ${d.keyIdea} ${d.linkedLessonCodes.join(' ')}`
      );
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}
