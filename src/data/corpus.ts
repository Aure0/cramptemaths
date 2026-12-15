import type { ConcoursId, LatexFileEntry } from '../types/content';
import type { SearchableCorpus } from '../utils/searchAndFilter';
import { buildCorpusFromLatexFiles } from '../utils/latexCorpusBuilder';

// Load ALL .tex source files directly from the GitHub repository's /latex directory
const RAW_LATEX_FILES = import.meta.glob('/latex/**/*.tex', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const BUILT_CORPUS = buildCorpusFromLatexFiles(RAW_LATEX_FILES);

export const LATEX_PREAMBLE = BUILT_CORPUS.preambleSource;
export const ALL_LATEX_FILES: LatexFileEntry[] = BUILT_CORPUS.latexFiles;

export const ALL_CHAPTERS = BUILT_CORPUS.chapters;
export const ALL_LICENCE_CHAPTERS = ALL_CHAPTERS.filter((c) => c.isLicenceSynthesis).sort(
  (a, b) => a.order - b.order
);
export const ALL_REVISION_SHEETS = BUILT_CORPUS.revisions;
export const ALL_FORMULAIRES = BUILT_CORPUS.formulaires;
export const ALL_METHODS = BUILT_CORPUS.methods;
export const ALL_EXERCISES = BUILT_CORPUS.exercises;
export const ALL_DEMONSTRATIONS = BUILT_CORPUS.demonstrations;
export const ALL_ORAL_LESSONS = BUILT_CORPUS.oralLessons;

export const FULL_CORPUS: SearchableCorpus = {
  chapters: ALL_CHAPTERS,
  revisions: ALL_REVISION_SHEETS,
  methods: ALL_METHODS,
  exercises: ALL_EXERCISES,
  demonstrations: ALL_DEMONSTRATIONS,
  oralLessons: ALL_ORAL_LESSONS,
};

export function getChaptersByConcours(concours: ConcoursId) {
  return ALL_CHAPTERS.filter((c) => c.concours === concours).sort((a, b) => a.order - b.order);
}

export function getOfficialChaptersByConcours(concours: ConcoursId) {
  return ALL_CHAPTERS.filter((c) => c.concours === concours && !c.isLicenceSynthesis).sort(
    (a, b) => a.order - b.order
  );
}

export function getRevisionsByConcours(concours: ConcoursId) {
  return ALL_REVISION_SHEETS.filter((r) => r.concours === concours);
}

export function getMethodsByConcours(concours: ConcoursId) {
  return ALL_METHODS.filter((m) => m.concours === concours);
}

export function getExercisesByConcours(concours: ConcoursId) {
  return ALL_EXERCISES.filter((e) => e.concours === concours);
}

export function getDemonstrationsByConcours(concours: ConcoursId) {
  return ALL_DEMONSTRATIONS.filter((d) => d.concours.includes(concours));
}

export function getOralLessonsByConcours(concours: ConcoursId) {
  return ALL_ORAL_LESSONS.filter((o) => o.concours === concours);
}

export function getAllConcoursItemIds(concours: ConcoursId): string[] {
  return [
    ...getChaptersByConcours(concours).map((x) => x.id),
    ...getRevisionsByConcours(concours).map((x) => x.id),
    ...getMethodsByConcours(concours).map((x) => x.id),
    ...getExercisesByConcours(concours).map((x) => x.id),
    ...getDemonstrationsByConcours(concours).map((x) => x.id),
    ...getOralLessonsByConcours(concours).map((x) => x.id),
  ];
}

export function getExerciseById(id: string) {
  return ALL_EXERCISES.find((e) => e.id === id);
}

export function getMethodById(id: string) {
  return ALL_METHODS.find((m) => m.id === id);
}

export function getDemoById(id: string) {
  return ALL_DEMONSTRATIONS.find((d) => d.id === id);
}

export function getChapterById(id: string) {
  return ALL_CHAPTERS.find((c) => c.id === id);
}

export function getLatexFileByPath(path: string) {
  return ALL_LATEX_FILES.find((f) => f.path === path);
}
