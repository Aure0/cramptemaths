import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import katex from 'katex';
import { parseMathSegments, splitMathSegmentsIntoBlocks } from './mathParser';
import { parseHashRoute, serializeHashRoute } from './hashRouter';
import {
  computeProgressStats,
  parseImportedProgressJson,
  setItemStatus,
  toggleItemBookmark,
} from './progressStore';
import {
  filterDemonstrations,
  filterExercises,
  searchCorpus,
} from './searchAndFilter';
import {
  buildStandaloneLatex,
  compileLatexDocument,
  KATEX_MACROS,
  normalizeLatexInlineText,
  parseMethodsFromLatex,
} from './latexCompiler';
import {
  buildCorpusFromLatexFiles,
  buildRevisionLatexSource,
} from './latexCorpusBuilder';
import {
  groupDemonstrationsByChapter,
  groupExercisesByChapter,
  groupMethodsByChapter,
  resolvePrimaryChapterForDemo,
} from './chapterGrouping';
import {
  extractChapterSections,
  filterOralLessonsByQuery,
  formatCountdown,
  getTrackedItemIds,
  parseFontScale,
  pickRandomItem,
} from './studyTools';
import {
  buildChapterBundle,
  filterDirectoryDomains,
  groupChaptersByCanonicalDomain,
  resolveCanonicalDomain,
} from './notionDirectory';

function loadAllLatexFilesFromDisk(rootDir: string): Record<string, string> {
  const result: Record<string, string> = {};
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.isFile() && entry.name.endsWith('.tex')) {
        const rel = '/' + path.relative(process.cwd(), full).replace(/\\/g, '/');
        result[rel] = fs.readFileSync(full, 'utf8');
      }
    }
  };
  walk(rootDir);
  return result;
}

const RAW_LATEX_MAP = loadAllLatexFilesFromDisk(path.resolve(process.cwd(), 'latex'));
const BUILT = buildCorpusFromLatexFiles(RAW_LATEX_MAP);

const FULL_CORPUS = {
  chapters: BUILT.chapters,
  revisions: BUILT.revisions,
  methods: BUILT.methods,
  exercises: BUILT.exercises,
  demonstrations: BUILT.demonstrations,
  oralLessons: BUILT.oralLessons,
};

test('parseMathSegments & splitMathSegmentsIntoBlocks preserve multi-line display math intact', () => {
  const segs = parseMathSegments('Soit $x \\in \\mathbb{R}$ tel que $$x^2 = 2$$ pour 5\\$.');
  assert.deepEqual(segs, [
    { type: 'text', content: 'Soit ' },
    { type: 'inline-math', content: 'x \\in \\mathbb{R}' },
    { type: 'text', content: ' tel que ' },
    { type: 'display-math', content: 'x^2 = 2' },
    { type: 'text', content: ' pour 5$.' },
  ]);

  // Multi-line aligned / pmatrix display equation must NOT be broken by newlines
  const multiline =
    'Pour tout $n \\ge 2$ :\n$$\\begin{aligned}\nA &= \\begin{pmatrix}\n1 & 0 \\\\\n0 & 1\n\\end{pmatrix}\n\\end{aligned}$$\nEt ensuite.';
  const blocks = splitMathSegmentsIntoBlocks(parseMathSegments(multiline));
  assert.equal(blocks.length, 3);
  assert.equal(blocks[0].kind, 'line');
  assert.equal(blocks[1].kind, 'display');
  assert.ok(blocks[1].content.includes('\\begin{aligned}') && blocks[1].content.includes('\\end{aligned}'));
  assert.equal(blocks[2].kind, 'line');
});

test('hashRouter roundtrips GitHub Pages deep links for sommaire, notion hub, and transversal views', () => {
  assert.deepEqual(parseHashRoute('#/capes'), { page: 'capes', tab: 'sommaire' });
  assert.equal(serializeHashRoute({ page: 'capes', tab: 'sommaire' }), '#/capes');

  const notionHome = {
    page: 'capes' as const,
    tab: 'sommaire' as const,
    chapterId: 'capes-ch-06-reduction',
    chapterSection: 'accueil' as const,
  };
  assert.equal(serializeHashRoute(notionHome), '#/capes/chapitre/capes-ch-06-reduction');
  assert.deepEqual(parseHashRoute('#/capes/chapitre/capes-ch-06-reduction'), notionHome);

  const notionEx = {
    page: 'agreg' as const,
    tab: 'exercices' as const,
    chapterId: 'agreg-ch-05-reduction',
    chapterSection: 'exercices' as const,
    itemId: 'ex-agreg-red-1',
  };
  const exHash = serializeHashRoute(notionEx);
  assert.equal(exHash, '#/agreg/chapitre/agreg-ch-05-reduction/exercices?item=ex-agreg-red-1');
  assert.deepEqual(parseHashRoute(exHash), notionEx);

  const route = { page: 'capes' as const, tab: 'methodes' as const, itemId: 'm-capes-diag' };
  const hash = serializeHashRoute(route);
  assert.equal(hash, '#/capes/methodes?item=m-capes-diag');
  assert.deepEqual(parseHashRoute(hash), route);

  assert.deepEqual(parseHashRoute('#/invalid-path'), { page: 'home', tab: 'sommaire' });
  assert.deepEqual(parseHashRoute('#/agreg/oraux?item=oral-agreg-101'), {
    page: 'agreg',
    tab: 'oraux',
    itemId: 'oral-agreg-101',
  });
});

test('progressStore tracks mastery, bookmarks, stats, and JSON import validation', () => {
  let map = {};
  map = setItemStatus(map, 'ex-capes-log-1', 'maitrise', '2026-01-01T00:00:00.000Z');
  map = setItemStatus(map, 'ex-capes-log-2', 'a-revoir', '2026-01-01T00:00:00.000Z');
  map = toggleItemBookmark(map, 'ex-capes-log-1', '2026-01-01T00:00:00.000Z');

  const stats = computeProgressStats(map, ['ex-capes-log-1', 'ex-capes-log-2', 'ex-capes-arith-1']);
  assert.equal(stats.total, 3);
  assert.equal(stats.maitrise, 1);
  assert.equal(stats.aRevoir, 1);
  assert.equal(stats.bookmarked, 1);
  assert.equal(stats.percentMastered, 33);

  const validImport = parseImportedProgressJson(JSON.stringify(map));
  assert.equal(validImport.ok, true);

  const invalidImport = parseImportedProgressJson('not json');
  assert.equal(invalidImport.ok, false);
});

test('latexCompiler compiles environments, normalizes inline text, and builds standalone .tex', () => {
  assert.equal(
    normalizeLatexInlineText('Soit \\textbf{Gauss} -- $a \\wedge b = 1$ \\& \\emph{Bézout}.'),
    'Soit Gauss – $a \\wedge b = 1$ & Bézout.'
  );

  const doc = compileLatexDocument(`
\\documentclass{article}
\\input{preamble}
\\title{Test Compilation}
\\begin{document}
\\section{Introduction}
\\begin{theorem}[Rolle]
Soit $f : [a,b] \\to \\R$ continue sur $[a,b]$.
\\end{theorem}
\\end{document}
`);
  assert.equal(doc.title, 'Test Compilation');
  assert.equal(doc.warnings.length, 0);
  assert.ok(doc.nodes.some((n) => n.type === 'section' && n.title === 'Introduction'));
  assert.ok(doc.nodes.some((n) => n.type === 'environment' && n.env === 'theorem'));

  const standalone = buildStandaloneLatex(
    '\\documentclass{article}\n\\input{preamble}\n\\begin{document}\nHi\n\\end{document}',
    BUILT.preambleSource
  );
  assert.ok(standalone.includes('\\newcommand{\\R}{\\mathbb{R}}'));
  assert.ok(!standalone.includes('\\input{preamble}'));
});

test('all 111 LaTeX source files in /latex compile cleanly including Formulaires, MPSI/MP/MP*, L1-L3 chapters, methods, exercises and orals', () => {
  assert.equal(BUILT.latexFiles.length, 111, `Expected 111 .tex files, got ${BUILT.latexFiles.length}`);
  assert.ok(BUILT.preambleSource.includes('\\newcommand{\\R}{\\mathbb{R}}'));
  assert.ok(BUILT.preambleSource.includes('\\newenvironment{altproof}'));
  assert.ok(BUILT.preambleSource.includes('\\newenvironment{variants}'));
  assert.ok(BUILT.preambleSource.includes('\\newenvironment{tips}'));

  const licenceFiles = BUILT.latexFiles.filter((f) => f.category === 'licence');
  assert.equal(licenceFiles.length, 6, `Expected 6 L1-L3 licence revision files, got ${licenceFiles.length}`);

  const formulaireFiles = BUILT.latexFiles.filter((f) => f.category === 'formulaire');
  assert.equal(formulaireFiles.length, 6, `Expected 6 Bibmath formulaire files, got ${formulaireFiles.length}`);
  assert.equal(BUILT.formulaires.length, 6);
  for (const form of BUILT.formulaires) {
    assert.ok(form.sections.length >= 3, `Formulaire ${form.id} should have >= 3 sections`);
  }

  const capesChapters = BUILT.chapters.filter((c) => c.concours === 'capes');
  const agregChapters = BUILT.chapters.filter((c) => c.concours === 'agreg');
  const licenceChapters = BUILT.chapters.filter((c) => c.isLicenceSynthesis);

  assert.equal(capesChapters.length, 27, `Expected 27 CAPES chapters, got ${capesChapters.length}`);
  assert.equal(agregChapters.length, 37, `Expected 37 Agreg chapters, got ${agregChapters.length}`);
  assert.equal(licenceChapters.length, 6, `Expected 6 Licence synthesis chapters, got ${licenceChapters.length}`);
  assert.equal(BUILT.revisions.length, 64, `Expected 64 revision sheets, got ${BUILT.revisions.length}`);
  assert.ok(BUILT.methods.length >= 129, `Expected >= 129 methods, got ${BUILT.methods.length}`);
  assert.ok(BUILT.exercises.length >= 142, `Expected >= 142 exercises, got ${BUILT.exercises.length}`);
  assert.ok(BUILT.demonstrations.length >= 186, `Expected >= 186 demos, got ${BUILT.demonstrations.length}`);
  assert.equal(BUILT.oralLessons.length, 52, `Expected 52 oral dossiers, got ${BUILT.oralLessons.length}`);

  const multiProofDemos = BUILT.demonstrations.filter(
    (d) => d.alternativeProofs && d.alternativeProofs.length > 0
  );
  assert.ok(
    multiProofDemos.length >= 20,
    `Expected >= 20 multi-proof demonstrations, got ${multiProofDemos.length}`
  );
  for (const d of multiProofDemos) {
    for (const alt of d.alternativeProofs!) {
      assert.ok(alt.title.trim().length > 0, `Alternative proof in ${d.id} must have a title`);
      assert.ok(alt.steps.length >= 1, `Alternative proof "${alt.title}" in ${d.id} must have steps`);
    }
  }

  const validLevels = new Set(['L1', 'L2', 'L3', 'Secondaire / Didactique']);

  for (const file of BUILT.latexFiles) {
    if (file.category === 'preamble') continue;
    const compiled = compileLatexDocument(file.rawSource);
    assert.equal(
      compiled.warnings.length,
      0,
      `LaTeX warnings in ${file.path}: ${compiled.warnings.join('; ')}`
    );
    assert.ok(compiled.nodes.length > 0, `No compiled nodes found in ${file.path}`);
  }

  for (const ch of BUILT.chapters) {
    assert.ok(ch.blocks.length >= 5, `Chapter ${ch.id} should have rich mathematical content (>= 5 blocks, got ${ch.blocks.length})`);
    assert.ok(ch.latexPath && ch.latexSource, `Chapter ${ch.id} must retain its .tex source`);
    assert.ok(validLevels.has(ch.level), `Chapter ${ch.id} has invalid level ${ch.level}`);
  }

  // Verify every RevisionSheet has full untruncated essentialBlocks and valid LaTeX export
  for (const rev of BUILT.revisions) {
    assert.ok(rev.essentialBlocks.length >= 2, `Revision ${rev.id} should contain full essential blocks`);
    const revTex = buildRevisionLatexSource(rev);
    assert.equal(compileLatexDocument(revTex).warnings.length, 0, `Warnings in revision ${rev.id}`);
  }
});

test('every LaTeX formula across all chapters, revisions, formulaires, methods, exercises, and demos (incl. alternative proofs) renders in KaTeX with zero errors', () => {
  const failures: string[] = [];

  const checkMathInText = (origin: string, rawText: string) => {
    const normalized = normalizeLatexInlineText(rawText);
    const segments = parseMathSegments(normalized);
    for (const seg of segments) {
      if (seg.type === 'text') {
        if (
          /\\(?:begin|end|item|textbf|textit|emph|underline|texttt|textsuperscript|dots|ldots|section|subsection)\b/.test(
            seg.content
          )
        ) {
          failures.push(`${origin} [raw-latex-text]: ${seg.content.slice(0, 100)}`);
        }
        continue;
      }
      if (/[’‘]/.test(seg.content)) {
        failures.push(`${origin} [unicode-prime-in-math]: ${seg.content.slice(0, 80)}`);
      }
      try {
        katex.renderToString(seg.content, {
          displayMode: seg.type === 'display-math',
          throwOnError: true,
          strict: 'ignore',
          trust: false,
          macros: KATEX_MACROS,
        });
      } catch (err) {
        failures.push(`${origin} [${seg.type}]: ${seg.content.slice(0, 80)} -> ${(err as Error).message}`);
      }
    }
  };

  for (const ch of BUILT.chapters) {
    checkMathInText(ch.id, ch.title);
    checkMathInText(ch.id, ch.summary);
    for (const blk of ch.blocks) {
      checkMathInText(`${ch.id}/${blk.title}`, blk.title);
      checkMathInText(`${ch.id}/${blk.title}`, blk.content);
      if (blk.proof) checkMathInText(`${ch.id}/${blk.title}/proof`, blk.proof);
    }
  }

  for (const rev of BUILT.revisions) {
    for (const kf of rev.keyFormulas) {
      checkMathInText(`rev:${rev.id}/${kf.label}`, `$$${kf.formula}$$`);
    }
  }

  for (const form of BUILT.formulaires) {
    for (const sec of form.sections) {
      checkMathInText(`form:${form.id}`, sec.title);
      for (const item of sec.items) {
        checkMathInText(`form:${form.id}/${item.label}`, item.content);
      }
    }
  }

  for (const m of BUILT.methods) {
    checkMathInText(`method:${m.id}`, m.title);
    checkMathInText(`method:${m.id}`, m.whenToUse);
    for (const step of m.steps) checkMathInText(`method:${m.id}`, step);
    if (m.variants) {
      for (const v of m.variants) checkMathInText(`method:${m.id}/variant`, v);
    }
    if (m.exerciseTips) {
      for (const t of m.exerciseTips) checkMathInText(`method:${m.id}/tip`, t);
    }
    for (const p of m.pitfalls) checkMathInText(`method:${m.id}/pitfall`, p);
    checkMathInText(`method:${m.id}/ex`, m.workedExample.statement);
    checkMathInText(`method:${m.id}/sol`, m.workedExample.solution);
  }

  for (const ex of BUILT.exercises) {
    checkMathInText(`ex:${ex.id}`, ex.title);
    checkMathInText(`ex:${ex.id}`, ex.statement);
    for (const h of ex.hints) checkMathInText(`ex:${ex.id}/hint`, h);
    checkMathInText(`ex:${ex.id}/sol`, ex.solution);
  }

  for (const d of BUILT.demonstrations) {
    checkMathInText(`demo:${d.id}`, d.title);
    checkMathInText(`demo:${d.id}`, d.statement);
    checkMathInText(`demo:${d.id}`, d.keyIdea);
    if (d.proofLabel) checkMathInText(`demo:${d.id}/label`, d.proofLabel);
    for (const st of d.proofSteps) {
      checkMathInText(`demo:${d.id}/${st.title}`, st.title);
      checkMathInText(`demo:${d.id}/${st.title}`, st.content);
    }
    if (d.alternativeProofs) {
      for (const alt of d.alternativeProofs) {
        checkMathInText(`demo:${d.id}/alt:${alt.title}`, alt.title);
        for (const st of alt.steps) {
          checkMathInText(`demo:${d.id}/alt:${alt.title}/${st.title}`, st.title);
          checkMathInText(`demo:${d.id}/alt:${alt.title}/${st.title}`, st.content);
        }
      }
    }
  }

  for (const lesson of BUILT.oralLessons) {
    checkMathInText(`oral:${lesson.id}`, lesson.title);
    for (const part of lesson.suggestedPlan) {
      checkMathInText(`oral:${lesson.id}/plan`, part.partTitle);
      for (const bullet of part.bullets) {
        checkMathInText(`oral:${lesson.id}/plan`, bullet);
      }
    }
    for (const exp of lesson.juryExpectations) {
      checkMathInText(`oral:${lesson.id}/jury`, exp);
    }
    for (const q of lesson.classicQuestions) {
      checkMathInText(`oral:${lesson.id}/q`, q);
    }
  }

  assert.deepEqual(failures.slice(0, 10), [], `KaTeX render errors (${failures.length} total)`);
});

test('chapterGrouping maps 100% of methods, exercises, and demonstrations to valid chapters', () => {
  const mBuckets = groupMethodsByChapter(BUILT.methods, BUILT.chapters);
  assert.equal(
    mBuckets.reduce((acc, b) => acc + b.items.length, 0),
    BUILT.methods.length
  );

  const exBuckets = groupExercisesByChapter(BUILT.exercises, BUILT.chapters);
  assert.equal(
    exBuckets.reduce((acc, b) => acc + b.items.length, 0),
    BUILT.exercises.length
  );

  const demoBucketsAll = groupDemonstrationsByChapter(BUILT.demonstrations, BUILT.chapters);
  assert.equal(
    demoBucketsAll.reduce((acc, b) => acc + b.items.length, 0),
    BUILT.demonstrations.length
  );
  assert.ok(demoBucketsAll.length >= 25, `Expected demos distributed across >= 25 chapters, got ${demoBucketsAll.length}`);

  // Verify explicit chapter links resolve accurately
  const vandermonde = BUILT.demonstrations.find((d) => d.id === 'demo-bib-vandermonde');
  assert.ok(vandermonde);
  const vandAgregCh = resolvePrimaryChapterForDemo(vandermonde!, BUILT.chapters, 'agreg');
  assert.equal(vandAgregCh?.id, 'agreg-ch-determinants-classiques');
});

test('all entity IDs across chapters, formulaires, methods, exercises, demonstrations, and oral lessons are unique', () => {
  const assertUnique = (label: string, ids: string[]) => {
    const seen = new Set<string>();
    const dupes: string[] = [];
    for (const id of ids) {
      if (seen.has(id)) dupes.push(id);
      seen.add(id);
    }
    assert.deepEqual(dupes, [], `Duplicate IDs in ${label}: ${dupes.join(', ')}`);
  };

  assertUnique('chapters', BUILT.chapters.map((c) => c.id));
  assertUnique('revisions', BUILT.revisions.map((r) => r.id));
  assertUnique('formulaires', BUILT.formulaires.map((f) => f.id));
  assertUnique('methods', BUILT.methods.map((m) => m.id));
  assertUnique('exercises', BUILT.exercises.map((e) => e.id));
  assertUnique('demonstrations', BUILT.demonstrations.map((d) => d.id));
  assertUnique('oralLessons', BUILT.oralLessons.map((o) => o.id));
});

test('searchCorpus and filters work across the full LaTeX-compiled corpus', () => {
  const cesaro = searchCorpus(FULL_CORPUS, 'cesaro');
  assert.ok(cesaro.some((r) => r.id === 'demo-cesaro'));

  const markov = searchCorpus(FULL_CORPUS, 'markov');
  assert.ok(markov.some((r) => r.id === 'agreg-ch-chaines-markov'));

  const lecon101 = searchCorpus(FULL_CORPUS, 'AG-101');
  assert.ok(lecon101.some((r) => r.id === 'oral-agreg-101'));

  const exFiltered = filterExercises(
    BUILT.exercises,
    { domain: 'all', difficulty: 4, examType: 'all', mastery: 'all', query: '' },
    {}
  );
  assert.ok(exFiltered.length >= 1);
  assert.ok(exFiltered.every((e) => e.difficulty === 4));

  const demoFiltered = filterDemonstrations(BUILT.demonstrations, {
    concours: 'capes',
    domain: 'all',
    exigibilite: 'exigible',
    query: '',
  });
  assert.ok(demoFiltered.length >= 25);
  assert.ok(demoFiltered.every((d) => d.concours.includes('capes') && d.exigibilite === 'exigible'));
});

test('all cross-references between chapters, methods, exercises, demos, and orals resolve cleanly', () => {
  const exById = new Map(BUILT.exercises.map((e) => [e.id, e]));
  const methodById = new Map(BUILT.methods.map((m) => [m.id, m]));
  const demoById = new Map(BUILT.demonstrations.map((d) => [d.id, d]));

  for (const method of BUILT.methods) {
    assert.ok(
      method.linkedExerciseIds.length > 0,
      `Method ${method.id} must link to at least one exercise`
    );
    for (const exId of method.linkedExerciseIds) {
      assert.ok(exById.has(exId), `Method ${method.id} references missing exercise ${exId}`);
    }
  }

  for (const ex of BUILT.exercises) {
    for (const mId of ex.relatedMethodIds) {
      assert.ok(methodById.has(mId), `Exercise ${ex.id} references missing method ${mId}`);
    }
  }

  for (const ch of BUILT.chapters) {
    for (const mId of ch.relatedMethodIds) {
      assert.ok(methodById.has(mId), `Chapter ${ch.id} references missing method ${mId}`);
    }
    for (const exId of ch.relatedExerciseIds) {
      assert.ok(exById.has(exId), `Chapter ${ch.id} references missing exercise ${exId}`);
    }
    for (const dId of ch.relatedDemoIds) {
      assert.ok(demoById.has(dId), `Chapter ${ch.id} references missing demo ${dId}`);
    }
  }

  for (const lesson of BUILT.oralLessons) {
    for (const dId of lesson.linkedDemoIds) {
      assert.ok(demoById.has(dId), `Oral lesson ${lesson.id} references missing demo ${dId}`);
    }
    for (const exId of lesson.linkedExerciseIds) {
      assert.ok(exById.has(exId), `Oral lesson ${lesson.id} references missing exercise ${exId}`);
    }
  }
});

test('Lot 1 & Lot 2 quality invariants: 100% counterexample/example coverage, >=2 exercises per official chapter, progressive hints, canonical demo domains, 0 unlinked demos', () => {
  const missingCounterexample = BUILT.chapters
    .filter((ch) => !ch.blocks.some((b) => b.kind === 'counterexample'))
    .map((ch) => ch.id);
  assert.deepEqual(
    missingCounterexample,
    [],
    `Chapters missing counterexample block: ${missingCounterexample.join(', ')}`
  );

  const missingExample = BUILT.chapters
    .filter((ch) => !ch.blocks.some((b) => b.kind === 'example'))
    .map((ch) => ch.id);
  assert.deepEqual(
    missingExample,
    [],
    `Chapters missing worked example block: ${missingExample.join(', ')}`
  );

  const officialChapters = BUILT.chapters.filter((ch) => !ch.isLicenceSynthesis);
  const sparseChapters = officialChapters
    .filter((ch) => BUILT.exercises.filter((e) => e.chapterId === ch.id).length < 2)
    .map((ch) => ch.id);
  assert.deepEqual(
    sparseChapters,
    [],
    `Official chapters with fewer than 2 exercises: ${sparseChapters.join(', ')}`
  );

  const multiHintExercises = BUILT.exercises.filter((e) => e.hints.length >= 2);
  assert.ok(
    multiHintExercises.length >= 25,
    `Expected >= 25 exercises with progressive hints (>=2), got ${multiHintExercises.length}`
  );

  const canonicalDemoDomains = Array.from(new Set(BUILT.demonstrations.map((d) => d.domain)));
  assert.ok(
    canonicalDemoDomains.length <= 8,
    `Expected <= 8 canonical demonstration domains, got ${canonicalDemoDomains.length}: ${canonicalDemoDomains.join(', ')}`
  );

  const referencedInChapters = new Set(BUILT.chapters.flatMap((c) => c.relatedDemoIds));
  const referencedInOrals = new Set(BUILT.oralLessons.flatMap((o) => o.linkedDemoIds));
  const unlinkedDemos = BUILT.demonstrations
    .filter(
      (d) =>
        (!d.chapterIds || d.chapterIds.length === 0) &&
        !referencedInChapters.has(d.id) &&
        !referencedInOrals.has(d.id)
    )
    .map((d) => d.id);
  assert.deepEqual(unlinkedDemos, [], `Unlinked demonstrations found: ${unlinkedDemos.join(', ')}`);
});

test('Perfection pass invariants: 100% Fiches Express key formulas (>=2), 100% multi-step proofs (>=2), and LaTeX list/typography normalization', () => {
  const sparseRevisions = BUILT.revisions
    .filter((rev) => rev.keyFormulas.length < 2)
    .map((rev) => `${rev.id} (${rev.keyFormulas.length})`);
  assert.deepEqual(
    sparseRevisions,
    [],
    `Revisions with fewer than 2 key formulas: ${sparseRevisions.join(', ')}`
  );

  const singleStepDemos = BUILT.demonstrations
    .filter((d) => d.proofSteps.length < 2)
    .map((d) => d.id);
  assert.deepEqual(
    singleStepDemos,
    [],
    `Demonstrations with fewer than 2 proof steps: ${singleStepDemos.join(', ')}`
  );

  // Verify nested enumerate/itemize, \textsuperscript, \dots, and math prime normalization
  const normalizedList = normalizeLatexInlineText(
    'Au programme de 4\\textsuperscript{e} : \\begin{enumerate}\\item Premier point $f’(x) = 0$.\\item Deuxième point\\dots\\end{enumerate}'
  );
  assert.ok(normalizedList.includes('4ᵉ'), `Expected superscript normalization, got: ${normalizedList}`);
  assert.ok(normalizedList.includes("1. Premier point $f'(x) = 0$."), `Expected numbered item + ASCII prime, got: ${normalizedList}`);
  assert.ok(normalizedList.includes('2. Deuxième point…'), `Expected ellipsis normalization, got: ${normalizedList}`);
  assert.ok(!/\\(?:begin|end|item|dots|textsuperscript)/.test(normalizedList));
});

test('studyTools pure utilities: reading scale, oral countdown, random draw, oral search, TOC extraction, tracked items', () => {
  assert.equal(parseFontScale('sm'), 'sm');
  assert.equal(parseFontScale('lg'), 'lg');
  assert.equal(parseFontScale('invalid'), 'md');
  assert.equal(parseFontScale(null), 'md');

  assert.equal(formatCountdown(1200), '20:00');
  assert.equal(formatCountdown(65), '01:05');
  assert.equal(formatCountdown(0), '00:00');
  assert.equal(formatCountdown(-15), '00:00');

  assert.equal(pickRandomItem([]), null);
  assert.equal(pickRandomItem(['a', 'b', 'c'], () => 0), 'a');
  assert.equal(pickRandomItem(['a', 'b', 'c'], () => 0.99), 'c');

  const filteredOrals = filterOralLessonsByQuery(BUILT.oralLessons, 'AG-101');
  assert.ok(filteredOrals.length >= 1);
  assert.ok(filteredOrals.every((l) => l.code.includes('101') || l.title.toLowerCase().includes('101')));
  assert.equal(filterOralLessonsByQuery(BUILT.oralLessons, '   ').length, BUILT.oralLessons.length);

  const sampleChapter = BUILT.chapters.find((c) => c.id === 'agreg-ch-06-euclidien-hermitien')!;
  const sections = extractChapterSections(sampleChapter.id, sampleChapter.blocks);
  assert.ok(sections.length >= 2, `Expected >=2 TOC sections, got ${sections.length}`);
  assert.ok(sections.every((s) => s.id.startsWith(`sec-${sampleChapter.id}-`)));

  const tracked = getTrackedItemIds(
    {
      a: { status: 'maitrise', bookmarked: false, updatedAt: '2026-01-01T10:00:00.000Z' },
      b: { status: 'a-revoir', bookmarked: false, updatedAt: '2026-01-02T10:00:00.000Z' },
      c: { status: 'non-vu', bookmarked: true, updatedAt: '2026-01-03T10:00:00.000Z' },
    },
    6
  );
  assert.deepEqual(
    tracked.map((t) => [t.id, t.reason]),
    [
      ['c', 'favori'],
      ['b', 'a-revoir'],
    ]
  );
});

test('notionDirectory groups all 64 chapters into canonical Bibm@th domains (with Licence syntheses integrated) and builds complete chapter bundles', () => {
  const capesDomains = groupChaptersByCanonicalDomain('capes', BUILT.chapters);
  const agregDomains = groupChaptersByCanonicalDomain('agreg', BUILT.chapters);

  assert.equal(capesDomains.length, 6, `Expected 6 canonical CAPES domains, got ${capesDomains.length}`);
  assert.equal(agregDomains.length, 5, `Expected 5 canonical Agreg domains, got ${agregDomains.length}`);

  const capesCount = capesDomains.reduce((sum, g) => sum + g.chapters.length, 0);
  const agregCount = agregDomains.reduce((sum, g) => sum + g.chapters.length, 0);
  assert.equal(capesCount, 27);
  assert.equal(agregCount, 37);

  // Every Licence synthesis chapter must sit inside a real disciplinary domain (not a separate 'Parcours Licence' bucket)
  const licenceChapters = BUILT.chapters.filter((c) => c.isLicenceSynthesis);
  assert.equal(licenceChapters.length, 6);
  for (const syn of licenceChapters) {
    const dom = resolveCanonicalDomain(syn);
    assert.ok(
      !dom.label.toLowerCase().includes('parcours licence'),
      `Synthesis ${syn.id} should be integrated into a disciplinary domain, got ${dom.label}`
    );
  }

  // Build full ChapterBundle for a flagship chapter
  const agregRed = BUILT.chapters.find((c) => c.id === 'agreg-ch-05-reduction')!;
  assert.ok(agregRed);
  const agregSlice = {
    chapters: BUILT.chapters.filter((c) => c.concours === 'agreg'),
    revisions: BUILT.revisions.filter((r) => r.concours === 'agreg'),
    methods: BUILT.methods.filter((m) => m.concours === 'agreg'),
    exercises: BUILT.exercises.filter((e) => e.concours === 'agreg'),
    demonstrations: BUILT.demonstrations.filter((d) => d.concours.includes('agreg')),
    oralLessons: BUILT.oralLessons.filter((o) => o.concours === 'agreg'),
  };
  const bundle = buildChapterBundle(agregRed, agregSlice, {});
  assert.ok(bundle.revision, 'Chapter bundle must resolve its revision sheet');
  assert.ok(bundle.methods.length >= 2, 'Reduction bundle should have >= 2 methods');
  assert.ok(bundle.exercises.length >= 2, 'Reduction bundle should have >= 2 exercises');
  assert.ok(bundle.demonstrations.length >= 3, 'Reduction bundle should have >= 3 demonstrations');
  assert.ok(bundle.oralLessons.length >= 1, 'Reduction bundle should automatically link >= 1 oral lesson');

  // Verify directory filtering by query and licence-only level
  const filteredByQuery = filterDirectoryDomains(
    capesDomains,
    { query: 'arithmetique', level: 'all', mastery: 'all' },
    {}
  );
  assert.ok(filteredByQuery.length >= 1);
  assert.ok(
    filteredByQuery.some((g) => g.chapters.some((c) => c.id.includes('arithmetique')))
  );

  const onlySynth = filterDirectoryDomains(
    agregDomains,
    { query: '', level: 'licence-only', mastery: 'all' },
    {}
  );
  assert.equal(
    onlySynth.reduce((sum, g) => sum + g.chapters.length, 0),
    3
  );
});

test('100% of all 64 chapters have >= 2 methods, variants/tips parse and index cleanly, and Formulaire 06 is complete', () => {
  const chaptersUnderTwoMethods = BUILT.chapters
    .filter((ch) => BUILT.methods.filter((m) => m.chapterId === ch.id).length < 2)
    .map((ch) => `${ch.id} (${BUILT.methods.filter((m) => m.chapterId === ch.id).length})`);

  assert.deepEqual(
    chaptersUnderTwoMethods,
    [],
    `Chapters with fewer than 2 methods: ${chaptersUnderTwoMethods.join(', ')}`
  );

  const enrichedMethods = BUILT.methods.filter(
    (m) => (m.variants?.length ?? 0) > 0 && (m.exerciseTips?.length ?? 0) > 0
  );
  assert.ok(
    enrichedMethods.length >= 38,
    `Expected >= 38 methods with variants and exercise tips, got ${enrichedMethods.length}`
  );

  const parsedSample = parseMethodsFromLatex(`
\\begin{method}[Méthode test]
\\meta{id}{m-test}
\\meta{concours}{agreg}
\\meta{chapterid}{agreg-ch-01-groupes}
\\meta{domain}{Algèbre}
\\meta{whentouse}{Quand on teste.}
\\meta{exercises}{ex-agreg-grp-1}
\\begin{enumerate}
\\item Étape 1.
\\end{enumerate}
\\begin{variants}
\\item Variante $A$.
\\end{variants}
\\begin{tips}
\\item Réflexe $B$.
\\end{tips}
\\begin{workedexample}
Énoncé.
\\begin{solution}
Solution.
\\end{solution}
\\end{workedexample}
\\begin{jury}
\\item Piège.
\\end{jury}
\\end{method}
`, 'agreg');
  assert.equal(parsedSample.length, 1);
  assert.deepEqual(parsedSample[0].variants, ['Variante $A$.']);
  assert.deepEqual(parsedSample[0].exerciseTips, ['Réflexe $B$.']);

  const routhHit = searchCorpus(FULL_CORPUS, 'Routh-Hurwitz');
  assert.ok(
    routhHit.some((r) => r.id === 'm-agreg-l3-markov-ergodique-edo'),
    'searchCorpus should index method exerciseTips'
  );

  const form06 = BUILT.formulaires.find((f) => f.id === 'form-06-reflexes-contre-exemples');
  assert.ok(form06, 'Formulaire 06 (réflexes et contre-exemples) must exist');
  assert.ok(form06!.sections.length >= 5, `Formulaire 06 should have >= 5 sections, got ${form06!.sections.length}`);
});



