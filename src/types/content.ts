export type ConcoursId = 'capes' | 'agreg';

export type AcademicLevel = 'L1' | 'L2' | 'L3' | 'Secondaire / Didactique';

export type ConcoursTab =
  | 'sommaire'
  | 'cours'
  | 'fiches'
  | 'methodes'
  | 'exercices'
  | 'demonstrations'
  | 'oraux';

export type ChapterSection =
  | 'accueil'
  | 'cours'
  | 'fiche'
  | 'methodes'
  | 'exercices'
  | 'demonstrations'
  | 'oraux';

export type TopPage = 'home' | 'capes' | 'agreg' | 'demonstrations' | 'sources';

export type CourseBlockKind =
  | 'definition'
  | 'theorem'
  | 'proposition'
  | 'lemma'
  | 'corollary'
  | 'example'
  | 'counterexample'
  | 'jury'
  | 'remark';

export interface SourceReference {
  label: string;
  url: string;
  note?: string;
}

export interface CourseBlock {
  kind: CourseBlockKind;
  title: string;
  content: string;
  proof?: string;
  sectionTitle?: string;
}

export interface CourseChapter {
  id: string;
  concours: ConcoursId;
  domain: string;
  level: AcademicLevel;
  isLicenceSynthesis?: boolean;
  order: number;
  title: string;
  programRef: string;
  readingMinutes: number;
  summary: string;
  objectives: string[];
  blocks: CourseBlock[];
  relatedMethodIds: string[];
  relatedExerciseIds: string[];
  relatedDemoIds: string[];
  sources: SourceReference[];
  latexPath?: string;
  latexSource?: string;
}

export interface RevisionSheet {
  id: string;
  concours: ConcoursId;
  chapterId: string;
  chapterOrder: number;
  domain: string;
  level: AcademicLevel;
  isLicenceSynthesis?: boolean;
  title: string;
  chapterTitle: string;
  programRef: string;
  essentialBlocks: CourseBlock[];
  keyFormulas: { label: string; formula: string }[];
  hypothesesWatch: string[];
  classicTraps: string[];
  mustKnowResults: string[];
  linkedMethodIds: string[];
  linkedExerciseIds: string[];
  linkedDemoIds: string[];
  sourceRef: SourceReference;
  latexPath?: string;
}

export interface FormulaireSection {
  title: string;
  items: {
    label: string;
    content: string;
  }[];
}

export interface FormulaireSheet {
  id: string;
  order: number;
  domain: string;
  title: string;
  subtitle: string;
  sections: FormulaireSection[];
  sourceRef: SourceReference;
  latexPath: string;
  latexSource: string;
}

export interface MethodSheet {
  id: string;
  concours: ConcoursId;
  chapterId: string;
  domain: string;
  title: string;
  whenToUse: string;
  steps: string[];
  variants?: string[];
  exerciseTips?: string[];
  workedExample: {
    statement: string;
    solution: string;
  };
  linkedExerciseIds: string[];
  pitfalls: string[];
  sourceRef: SourceReference;
  latexPath?: string;
  latexSource?: string;
}

export type DifficultyLevel = 1 | 2 | 3 | 4;

export interface Exercise {
  id: string;
  concours: ConcoursId;
  chapterId: string;
  domain: string;
  title: string;
  difficulty: DifficultyLevel;
  examType: 'Écrit' | 'Oral' | 'Écrit & Oral';
  statement: string;
  hints: string[];
  solution: string;
  relatedMethodIds: string[];
  juryNote?: string;
  sourceRef: SourceReference;
  latexPath?: string;
  latexSource?: string;
}

export type ExigibiliteLevel = 'exigible' | 'classique' | 'approfondissement';

export interface AlternativeProof {
  title: string;
  steps: { title: string; content: string }[];
}

export interface Demonstration {
  id: string;
  concours: ConcoursId[];
  chapterIds?: string[];
  domain: string;
  title: string;
  exigibilite: ExigibiliteLevel;
  boardTime: string;
  statement: string;
  keyIdea: string;
  proofLabel?: string;
  proofSteps: { title: string; content: string }[];
  alternativeProofs?: AlternativeProof[];
  secondaryAdaptation?: string;
  linkedLessonCodes: string[];
  juryNote: string;
  sourceRef: SourceReference;
  latexPath?: string;
  latexSource?: string;
}

export interface OralLesson {
  id: string;
  concours: ConcoursId;
  code: string;
  oralPart: 'lecon' | 'entretien' | 'oral1' | 'oral2';
  oralPartLabel: string;
  domain: string;
  title: string;
  levelScope: string;
  juryExpectations: string[];
  suggestedPlan: { partTitle: string; bullets: string[] }[];
  linkedDemoIds: string[];
  linkedExerciseIds: string[];
  classicQuestions: string[];
  bibliography: string[];
  sourceRef: SourceReference;
  latexPath?: string;
  latexSource?: string;
}

export type MasteryStatus = 'non-vu' | 'a-revoir' | 'maitrise';

export interface ItemProgress {
  status: MasteryStatus;
  bookmarked: boolean;
  updatedAt: string;
}

export type ProgressMap = Record<string, ItemProgress>;

export interface AppRoute {
  page: TopPage;
  tab: ConcoursTab;
  chapterId?: string;
  chapterSection?: ChapterSection;
  itemId?: string;
}

export type LatexNode =
  | { type: 'section'; level: 1 | 2 | 3; title: string }
  | { type: 'paragraph'; content: string }
  | { type: 'list'; ordered: boolean; items: string[] }
  | {
      type: 'environment';
      env: string;
      title?: string;
      body: string;
      children?: LatexNode[];
    };

export interface CompiledLatexDocument {
  metadata: Record<string, string>;
  title: string;
  nodes: LatexNode[];
  rawSource: string;
  warnings: string[];
}

export interface LatexFileEntry {
  path: string;
  category:
    | 'capes-cours'
    | 'agreg-cours'
    | 'licence'
    | 'formulaire'
    | 'methodes'
    | 'exercices'
    | 'demonstrations'
    | 'oraux'
    | 'preamble';
  title: string;
  concours?: ConcoursId | 'commun';
  domain?: string;
  rawSource: string;
  lineCount: number;
}
