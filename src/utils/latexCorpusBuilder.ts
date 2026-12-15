import type {
  CourseChapter,
  Demonstration,
  Exercise,
  FormulaireSheet,
  LatexFileEntry,
  MethodSheet,
  OralLesson,
  RevisionSheet,
} from '../types/content';
import {
  buildStandaloneLatex,
  extractLatexMetadata,
  deriveRevisionSheetFromChapter,
  parseCourseChapterFromLatex,
  parseDemonstrationsFromLatex,
  parseExercisesFromLatex,
  parseFormulaireFromLatex,
  parseMethodsFromLatex,
  parseOralLessonsFromLatex,
} from './latexCompiler';

export interface BuiltLatexCorpus {
  preambleSource: string;
  chapters: CourseChapter[];
  revisions: RevisionSheet[];
  formulaires: FormulaireSheet[];
  methods: MethodSheet[];
  exercises: Exercise[];
  demonstrations: Demonstration[];
  oralLessons: OralLesson[];
  latexFiles: LatexFileEntry[];
}

function normalizeLatexPath(rawPath: string): string {
  const normalized = rawPath.replace(/\\/g, '/');
  const idx = normalized.indexOf('/latex/');
  if (idx !== -1) return normalized.slice(idx);
  if (normalized.startsWith('latex/')) return `/${normalized}`;
  return normalized.startsWith('/') ? normalized : `/${normalized}`;
}

function classifyLatexFile(path: string): {
  category: LatexFileEntry['category'];
  concours?: LatexFileEntry['concours'];
} {
  if (path.endsWith('/preamble.tex')) {
    return { category: 'preamble', concours: 'commun' };
  }
  if (path.includes('/capes/cours/')) {
    return { category: 'capes-cours', concours: 'capes' };
  }
  if (path.includes('/agreg/cours/')) {
    return { category: 'agreg-cours', concours: 'agreg' };
  }
  if (path.includes('/licence/')) {
    return { category: 'licence', concours: 'commun' };
  }
  if (path.includes('/formulaires/')) {
    return { category: 'formulaire', concours: 'commun' };
  }
  if (path.includes('/methodes/')) {
    return {
      category: 'methodes',
      concours: path.includes('/agreg/') ? 'agreg' : 'capes',
    };
  }
  if (path.includes('/exercices/')) {
    return {
      category: 'exercices',
      concours: path.includes('/agreg/') ? 'agreg' : 'capes',
    };
  }
  if (path.includes('/demonstrations/')) {
    return { category: 'demonstrations', concours: 'commun' };
  }
  return {
    category: 'oraux',
    concours: path.includes('agreg') ? 'agreg' : 'capes',
  };
}

const CATEGORY_ORDER: Record<LatexFileEntry['category'], number> = {
  'capes-cours': 1,
  'agreg-cours': 2,
  licence: 3,
  formulaire: 4,
  methodes: 5,
  exercices: 6,
  demonstrations: 7,
  oraux: 8,
  preamble: 9,
};

/**
 * Compile the entire application corpus purely from a map of `/latex/**\/*.tex` file sources.
 * Works identically in Vite (via import.meta.glob) and Node tests (via node:fs).
 */
export function buildCorpusFromLatexFiles(
  rawFiles: Record<string, string>
): BuiltLatexCorpus {
  const entries = Object.entries(rawFiles)
    .map(([rawPath, source]) => [normalizeLatexPath(rawPath), source] as const)
    .sort(([a], [b]) => a.localeCompare(b, 'fr'));

  let preambleSource = '';
  const chapters: CourseChapter[] = [];
  const formulaires: FormulaireSheet[] = [];
  const methods: MethodSheet[] = [];
  const exercises: Exercise[] = [];
  const demonstrations: Demonstration[] = [];
  const oralLessons: OralLesson[] = [];
  const latexFiles: LatexFileEntry[] = [];

  for (const [path, rawSource] of entries) {
    const { category, concours } = classifyLatexFile(path);
    const meta = extractLatexMetadata(rawSource);
    const fallbackName = path.split('/').pop()?.replace(/\.tex$/, '') || path;

    latexFiles.push({
      path,
      category,
      title:
        category === 'preamble'
          ? 'Préambule LaTeX partagé (macros & environnements)'
          : meta.title || fallbackName,
      concours,
      domain: meta.domain || undefined,
      rawSource,
      lineCount: rawSource.split('\n').length,
    });

    if (category === 'preamble') {
      preambleSource = rawSource;
      continue;
    }

    if (category === 'capes-cours' || category === 'agreg-cours' || category === 'licence') {
      chapters.push(parseCourseChapterFromLatex(rawSource, path));
    } else if (category === 'formulaire') {
      formulaires.push(parseFormulaireFromLatex(rawSource, path));
    } else if (category === 'methodes') {
      methods.push(...parseMethodsFromLatex(rawSource, path));
    } else if (category === 'exercices') {
      exercises.push(...parseExercisesFromLatex(rawSource, path));
    } else if (category === 'demonstrations') {
      demonstrations.push(...parseDemonstrationsFromLatex(rawSource, path));
    } else if (category === 'oraux') {
      oralLessons.push(...parseOralLessonsFromLatex(rawSource, path));
    }
  }

  chapters.sort((a, b) => {
    if (a.concours !== b.concours) return a.concours === 'capes' ? -1 : 1;
    return a.order - b.order;
  });

  formulaires.sort((a, b) => a.order - b.order);

  // Build reverse index: demoId -> chapterIds (from every chapter's relatedDemoIds)
  const demoToChapterIds = new Map<string, string[]>();
  for (const ch of chapters) {
    for (const demoId of ch.relatedDemoIds) {
      const list = demoToChapterIds.get(demoId) || [];
      if (!list.includes(ch.id)) {
        list.push(ch.id);
      }
      demoToChapterIds.set(demoId, list);
    }
  }

  // Merge explicit chapterIds from \meta{chapterid} with reverse-linked chapterIds
  for (const demo of demonstrations) {
    const merged = new Set<string>(demo.chapterIds || []);
    for (const chId of demoToChapterIds.get(demo.id) || []) {
      merged.add(chId);
    }
    if (merged.size > 0) {
      demo.chapterIds = Array.from(merged);
    }
  }

  const revisions = chapters.map((ch) => deriveRevisionSheetFromChapter(ch));

  latexFiles.sort((a, b) => {
    const catDiff = CATEGORY_ORDER[a.category] - CATEGORY_ORDER[b.category];
    if (catDiff !== 0) return catDiff;
    return a.path.localeCompare(b.path, 'fr');
  });

  return {
    preambleSource,
    chapters,
    revisions,
    formulaires,
    methods,
    exercises,
    demonstrations,
    oralLessons,
    latexFiles,
  };
}

/**
 * Generate a standalone LaTeX source document for a derived revision sheet (Résumé de cours).
 */
export function buildRevisionLatexSource(sheet: RevisionSheet): string {
  const formulas = sheet.keyFormulas
    .map((f) => `\\paragraph{${f.label}}\n\\[\n${f.formula}\n\\]`)
    .join('\n\n');

  const essentialEnvBlocks = sheet.essentialBlocks
    .map((b) => `\\begin{${b.kind}}[${b.title}]\n${b.content}\n\\end{${b.kind}}`)
    .join('\n\n');

  const hypotheses = sheet.hypothesesWatch.map((h) => `  \\item ${h}`).join('\n');
  const traps = sheet.classicTraps.map((t) => `  \\item ${t}`).join('\n');

  return `\\documentclass[11pt,a4paper]{article}
\\input{preamble}

\\concours{${sheet.concours}}
\\domain{${sheet.domain}}
\\title{${sheet.title}}

\\begin{document}
\\maketitle

\\begin{revision}[${sheet.title}]
${formulas ? `\\section{Formules clés à connaître}\n${formulas}\n` : ''}
\\section{Définitions et théorèmes essentiels}
${essentialEnvBlocks || 'Consulter le cours complet associé.'}

\\section{Hypothèses et points de méthode}
\\begin{itemize}
${hypotheses || '  \\item Vérifier le domaine de définition et la régularité.'}
\\end{itemize}

\\section{Pièges classiques signalés par les jurys}
\\begin{itemize}
${traps || '  \\item Ne pas confondre implication et équivalence.'}
\\end{itemize}
\\end{revision}

\\end{document}
`;
}

/**
 * Trigger a browser download of a standalone compilable `.tex` file (with preamble inlined).
 */
export function downloadStandaloneTex(
  filenameBase: string,
  rawSource: string,
  preambleSource: string
): void {
  const safeBase = filenameBase
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64) || 'mathconcours-document';

  const standalone = buildStandaloneLatex(rawSource, preambleSource);
  const blob = new Blob([standalone], { type: 'application/x-tex;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeBase}.tex`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
