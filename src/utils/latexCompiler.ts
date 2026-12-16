import type {
  AcademicLevel,
  CompiledLatexDocument,
  ConcoursId,
  CourseBlock,
  CourseBlockKind,
  CourseChapter,
  Demonstration,
  DifficultyLevel,
  Exercise,
  ExigibiliteLevel,
  FormulaireSection,
  FormulaireSheet,
  LatexNode,
  MethodSheet,
  OralLesson,
  RevisionSheet,
} from '../types/content';

export const KATEX_MACROS: Record<string, string> = {
  '\\N': '\\mathbb{N}',
  '\\Z': '\\mathbb{Z}',
  '\\Q': '\\mathbb{Q}',
  '\\R': '\\mathbb{R}',
  '\\C': '\\mathbb{C}',
  '\\K': '\\mathbb{K}',
  '\\F': '\\mathbb{F}',
  '\\P': '\\mathbb{P}',
  '\\E': '\\mathbb{E}',
  '\\V': '\\mathbb{V}',
  '\\M': '\\mathcal{M}',
  '\\GL': '\\mathrm{GL}',
  '\\SL': '\\mathrm{SL}',
  '\\SO': '\\mathrm{SO}',
  '\\Orth': '\\mathrm{O}',
  '\\Vect': '\\operatorname{Vect}',
  '\\Ker': '\\operatorname{Ker}',
  '\\Im': '\\operatorname{Im}',
  '\\rg': '\\operatorname{rg}',
  '\\tr': '\\operatorname{tr}',
  '\\Sp': '\\operatorname{Sp}',
  '\\card': '\\operatorname{Card}',
  '\\Card': '\\operatorname{Card}',
  '\\pgcd': '\\operatorname{pgcd}',
  '\\ppcm': '\\operatorname{ppcm}',
  '\\Res': '\\operatorname{Res}',
  '\\diag': '\\operatorname{diag}',
  '\\Var': '\\operatorname{Var}',
  '\\Cov': '\\operatorname{Cov}',
  '\\Id': '\\mathrm{Id}',
  '\\Mat': '\\operatorname{Mat}',
  '\\supp': '\\operatorname{supp}',
  '\\Hom': '\\operatorname{Hom}',
  '\\End': '\\operatorname{End}',
  '\\Aut': '\\operatorname{Aut}',
  '\\ch': '\\operatorname{ch}',
  '\\sh': '\\operatorname{sh}',
  '\\th': '\\operatorname{th}',
  '\\argch': '\\operatorname{argch}',
  '\\argsh': '\\operatorname{argsh}',
  '\\argth': '\\operatorname{argth}',
  '\\id': '\\mathrm{id}',
  '\\eps': '\\varepsilon',
  '\\ds': '\\displaystyle',
};

/**
 * Remove unescaped LaTeX comments (% ...) line by line.
 */
export function stripLatexComments(source: string): string {
  return source
    .split('\n')
    .map((line) => {
      let out = '';
      for (let i = 0; i < line.length; i++) {
        if (line[i] === '%' && (i === 0 || line[i - 1] !== '\\')) {
          break;
        }
        out += line[i];
      }
      return out;
    })
    .join('\n');
}

/**
 * Read balanced {...} argument starting at index where source[start] === '{'.
 */
export function readBalancedBraces(
  source: string,
  start: number
): { value: string; endIndex: number } | null {
  if (source[start] !== '{') return null;
  let depth = 0;
  for (let i = start; i < source.length; i++) {
    const ch = source[i];
    if (ch === '\\') {
      i++; // skip escaped character
      continue;
    }
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) {
        return { value: source.slice(start + 1, i), endIndex: i + 1 };
      }
    }
  }
  return null;
}

/**
 * Read optional [...] argument starting at index (skipping leading spaces).
 */
function readOptionalBracket(
  source: string,
  start: number
): { value: string; endIndex: number } | null {
  let idx = start;
  while (idx < source.length && (source[idx] === ' ' || source[idx] === '\t')) idx++;
  if (source[idx] !== '[') return null;
  let depth = 0;
  let inMath = false;
  for (let i = idx; i < source.length; i++) {
    if (source[i] === '\\') {
      i++;
      continue;
    }
    if (source[i] === '$') {
      inMath = !inMath;
      continue;
    }
    if (inMath) continue;
    if (source[i] === '[') depth++;
    else if (source[i] === ']') {
      depth--;
      if (depth === 0) {
        return { value: source.slice(idx + 1, i), endIndex: i + 1 };
      }
    }
  }
  return null;
}

const SUPERSCRIPT_MAP: Record<string, string> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
  e: 'ᵉ',
  r: 'ʳ',
  n: 'ⁿ',
  s: 'ˢ',
  t: 'ᵗ',
  d: 'ᵈ',
  a: 'ᵃ',
  o: 'ᵒ',
};

function toUnicodeSuperscript(text: string): string {
  return Array.from(text)
    .map((ch) => SUPERSCRIPT_MAP[ch] ?? ch)
    .join('');
}

/**
 * Clean inline LaTeX text escapes outside math mode (e.g. \& -> &, -- -> –, ~ -> non-breaking space).
 * Also recursively converts nested enumerate/itemize environments into clean numbered/bulleted lines.
 */
export function normalizeLatexInlineText(input: string): string {
  // Split around math segments so we never corrupt LaTeX inside math mode ($...$, $$...$$, \[...\], \(...\))
  const parts: string[] = [];
  let i = 0;
  let textBuf = '';

  const flushText = () => {
    if (!textBuf) return;
    let cleaned = textBuf
      .replace(/\\&/g, '&')
      .replace(/\\%/g, '%')
      .replace(/\\_/g, '_')
      .replace(/---/g, '—')
      .replace(/--/g, '–')
      .replace(/~/g, '\u00A0')
      .replace(/\\og\b/g, '«\u00A0')
      .replace(/\\fg\b/g, '\u00A0»')
      .replace(/\\(?:l?dots)\b/g, '…')
      .replace(/\\textsuperscript\{([^{}]*)\}/g, (_, inner: string) => toUnicodeSuperscript(inner))
      .replace(/\\newline\b|\\\\/g, '\n')
      .replace(/\\par\b/g, '\n\n')
      .replace(/\\noindent\b/g, '')
      .replace(/\\smallskip\b|\\medskip\b|\\bigskip\b/g, '')
      .replace(/\\qquad\b/g, '\u2003\u2003')
      .replace(/\\quad\b/g, '\u2003')
      .replace(/\\hfill\b/g, ' ')
      .replace(/(?:^|\n)\s*\\item(?:\[[^\]]*\])?\s+/g, '\n• ');
    // Unwrap \textbf{...}, \emph{...}, \textit{...}, \texttt{...} while preserving text
    cleaned = cleaned.replace(/\\(?:textbf|textit|emph|underline|texttt)\{([^{}]*)\}/g, '$1');
    parts.push(cleaned);
    textBuf = '';
  };

  while (i < input.length) {
    // Display math $$...$$
    if (input[i] === '$' && input[i + 1] === '$') {
      const end = input.indexOf('$$', i + 2);
      if (end !== -1) {
        flushText();
        parts.push(input.slice(i, end + 2).replace(/’/g, "'"));
        i = end + 2;
        continue;
      }
    }
    // Display math \[...\] -> $$...$$
    if (input[i] === '\\' && input[i + 1] === '[') {
      const end = input.indexOf('\\]', i + 2);
      if (end !== -1) {
        flushText();
        parts.push(`$$${input.slice(i + 2, end).replace(/’/g, "'")}$$`);
        i = end + 2;
        continue;
      }
    }
    // Inline math \(...\) -> $...$
    if (input[i] === '\\' && input[i + 1] === '(') {
      const end = input.indexOf('\\)', i + 2);
      if (end !== -1) {
        flushText();
        parts.push(`$${input.slice(i + 2, end).replace(/’/g, "'")}$`);
        i = end + 2;
        continue;
      }
    }
    // Inline math $...$
    if (input[i] === '$' && (i === 0 || input[i - 1] !== '\\')) {
      let j = i + 1;
      while (j < input.length) {
        if (input[j] === '$' && input[j - 1] !== '\\') break;
        j++;
      }
      if (j < input.length) {
        flushText();
        parts.push(input.slice(i, j + 1).replace(/’/g, "'"));
        i = j + 1;
        continue;
      }
    }
    // Nested enumerate / itemize environments inside inline text (e.g. exercises, solutions, nested lists)
    if (input.startsWith('\\begin{enumerate}', i) || input.startsWith('\\begin{itemize}', i)) {
      const isEnum = input.startsWith('\\begin{enumerate}', i);
      const envName = isEnum ? 'enumerate' : 'itemize';
      const beginLen = `\\begin{${envName}}`.length;
      const endPos = findMatchingEnd(input, envName, i + beginLen);
      if (endPos !== -1) {
        flushText();
        let cursor = i + beginLen;
        const opt = readOptionalBracket(input, cursor);
        if (opt) cursor = opt.endIndex;
        const rawInner = input.slice(cursor, endPos).trim();
        const items = parseLatexListItems(rawInner);
        const formatted = items
          .map((item, idx) => (isEnum ? `${idx + 1}. ${item}` : `• ${item}`))
          .join('\n');
        parts.push(`\n${formatted}\n`);
        i = endPos + `\\end{${envName}}`.length;
        continue;
      }
    }
    // Display math environments \begin{align*}...\end{align*} or equation*
    if (input.startsWith('\\begin{align*}', i) || input.startsWith('\\begin{align}', i)) {
      const isStar = input.startsWith('\\begin{align*}', i);
      const envName = isStar ? 'align*' : 'align';
      const endTag = `\\end{${envName}}`;
      const end = input.indexOf(endTag, i);
      if (end !== -1) {
        flushText();
        const inner = input.slice(i + `\\begin{${envName}}`.length, end).trim().replace(/’/g, "'");
        parts.push(`$$\\begin{aligned}${inner}\\end{aligned}$$`);
        i = end + endTag.length;
        continue;
      }
    }
    if (input.startsWith('\\begin{equation*}', i) || input.startsWith('\\begin{equation}', i)) {
      const isStar = input.startsWith('\\begin{equation*}', i);
      const envName = isStar ? 'equation*' : 'equation';
      const endTag = `\\end{${envName}}`;
      const end = input.indexOf(endTag, i);
      if (end !== -1) {
        flushText();
        const inner = input.slice(i + `\\begin{${envName}}`.length, end).trim().replace(/’/g, "'");
        parts.push(`$$${inner}$$`);
        i = end + endTag.length;
        continue;
      }
    }

    // Inline formatting commands outside math mode (may contain inline math $...$)
    if (input[i] === '\\') {
      const fmtMatch = input
        .slice(i)
        .match(/^\\(?:textbf|textit|emph|underline|texttt)\{/);
      if (fmtMatch) {
        const braced = readBalancedBraces(input, i + fmtMatch[0].length - 1);
        if (braced) {
          flushText();
          parts.push(normalizeLatexInlineText(braced.value));
          i = braced.endIndex;
          continue;
        }
      }
    }

    textBuf += input[i];
    i++;
  }
  flushText();
  return parts.join('').replace(/\n{3,}/g, '\n\n').trim();
}

/**
 * Extract preamble metadata commands like \title{...}, \concours{...}, etc.
 */
export function extractLatexMetadata(source: string): Record<string, string> {
  const clean = stripLatexComments(source);
  const docIdx = clean.indexOf('\\begin{document}');
  const preamble = docIdx !== -1 ? clean.slice(0, docIdx) : clean;

  const keys = [
    'title',
    'concours',
    'chapterid',
    'domain',
    'level',
    'order',
    'programref',
    'sourceurl',
    'sourcelabel',
    'readingtime',
    'linkedmethods',
    'linkedexercises',
    'linkeddemos',
    'linkedlessons',
    'difficulty',
    'examtype',
    'exigibilite',
    'boardtime',
    'oralpart',
    'lessoncode',
    'levelscope',
    'summary',
  ];

  const meta: Record<string, string> = {};
  for (const key of keys) {
    const marker = `\\${key}{`;
    const pos = preamble.indexOf(marker);
    if (pos !== -1) {
      const parsed = readBalancedBraces(preamble, pos + marker.length - 1);
      if (parsed) {
        meta[key] = normalizeLatexInlineText(parsed.value.trim());
      }
    }
  }
  return meta;
}

/**
 * Parse top-level \item entries inside an itemize/enumerate/objectives body,
 * preserving nested \begin{itemize}...\end{itemize} or \begin{enumerate}...\end{enumerate}
 * blocks intact so normalizeLatexInlineText formats them cleanly.
 */
export function parseLatexListItems(body: string): string[] {
  const chunks: string[] = [];
  let depth = 0;
  let currentStart = -1;
  let i = 0;

  while (i < body.length) {
    if (
      body.startsWith('\\begin{itemize}', i) ||
      body.startsWith('\\begin{enumerate}', i)
    ) {
      depth++;
      i += body.startsWith('\\begin{itemize}', i)
        ? '\\begin{itemize}'.length
        : '\\begin{enumerate}'.length;
      continue;
    }
    if (
      body.startsWith('\\end{itemize}', i) ||
      body.startsWith('\\end{enumerate}', i)
    ) {
      depth = Math.max(0, depth - 1);
      i += body.startsWith('\\end{itemize}', i)
        ? '\\end{itemize}'.length
        : '\\end{enumerate}'.length;
      continue;
    }
    if (depth === 0 && body.startsWith('\\item', i)) {
      const nextChar = body[i + 5];
      if (!nextChar || /[\s\[]/.test(nextChar)) {
        if (currentStart !== -1) {
          chunks.push(body.slice(currentStart, i));
        }
        let cursor = i + 5;
        if (body[cursor] === '[') {
          const opt = readOptionalBracket(body, cursor);
          if (opt) cursor = opt.endIndex;
        }
        while (cursor < body.length && /\s/.test(body[cursor])) cursor++;
        currentStart = cursor;
        i = cursor;
        continue;
      }
    }
    i++;
  }

  if (currentStart !== -1) {
    chunks.push(body.slice(currentStart));
  } else if (body.trim()) {
    chunks.push(body);
  }

  return chunks
    .map((s) => normalizeLatexInlineText(s.trim()))
    .filter(Boolean);
}

/**
 * Find the matching \end{envName} accounting for nested \begin{envName}...\end{envName}.
 */
function findMatchingEnd(body: string, envName: string, searchFrom: number): number {
  const beginTag = `\\begin{${envName}}`;
  const endTag = `\\end{${envName}}`;
  let depth = 1;
  let pos = searchFrom;

  while (pos < body.length) {
    const nextBegin = body.indexOf(beginTag, pos);
    const nextEnd = body.indexOf(endTag, pos);
    if (nextEnd === -1) return -1;
    if (nextBegin !== -1 && nextBegin < nextEnd) {
      depth++;
      pos = nextBegin + beginTag.length;
    } else {
      depth--;
      if (depth === 0) return nextEnd;
      pos = nextEnd + endTag.length;
    }
  }
  return -1;
}

const MATH_ENVS = new Set([
  'align',
  'align*',
  'aligned',
  'equation',
  'equation*',
  'gather',
  'gather*',
  'cases',
  'array',
  'matrix',
  'pmatrix',
  'bmatrix',
  'Bmatrix',
  'vmatrix',
  'Vmatrix',
  'smallmatrix',
]);

/**
 * Parse a LaTeX document body into structured AST nodes.
 */
export function parseLatexBody(body: string, warnings: string[] = []): LatexNode[] {
  const nodes: LatexNode[] = [];
  let i = 0;
  let textBuf = '';

  const flushParagraphs = () => {
    const cleaned = textBuf
      .replace(/\\maketitle\b/g, '')
      .replace(/\\tableofcontents\b/g, '')
      .trim();
    textBuf = '';
    if (!cleaned) return;
    const paragraphs = cleaned
      .split(/\n\s*\n+/)
      .map((p) => normalizeLatexInlineText(p.trim()))
      .filter(Boolean);
    for (const p of paragraphs) {
      nodes.push({ type: 'paragraph', content: p });
    }
  };

  while (i < body.length) {
    // Sections: \section{...}, \subsection{...}, \subsubsection{...}
    const secMatch = body.slice(i).match(/^\\(sub)?(sub)?section\*?\{/);
    if (secMatch) {
      flushParagraphs();
      const level: 1 | 2 | 3 = secMatch[2] ? 3 : secMatch[1] ? 2 : 1;
      const braceStart = i + secMatch[0].length - 1;
      const parsed = readBalancedBraces(body, braceStart);
      if (parsed) {
        nodes.push({
          type: 'section',
          level,
          title: normalizeLatexInlineText(parsed.value.trim()),
        });
        i = parsed.endIndex;
        continue;
      }
    }

    // Environments: \begin{env}[optional title] ... \end{env}
    const envMatch = body.slice(i).match(/^\\begin\{([a-zA-Z*]+)\}/);
    if (envMatch) {
      const envName = envMatch[1];
      if (MATH_ENVS.has(envName)) {
        // Keep math environments inside the text paragraph so KaTeX renders them cleanly
        const endPos = findMatchingEnd(body, envName, i + envMatch[0].length);
        if (endPos !== -1) {
          const endTag = `\\end{${envName}}`;
          textBuf += body.slice(i, endPos + endTag.length);
          i = endPos + endTag.length;
          continue;
        }
      }

      flushParagraphs();
      let cursor = i + envMatch[0].length;
      const opt = readOptionalBracket(body, cursor);
      let title: string | undefined;
      if (opt) {
        title = normalizeLatexInlineText(opt.value.trim());
        cursor = opt.endIndex;
      }

      const endPos = findMatchingEnd(body, envName, cursor);
      if (endPos === -1) {
        warnings.push(`Environnement non fermé : \\begin{${envName}}`);
        i = cursor;
        continue;
      }

      const innerRaw = body.slice(cursor, endPos).trim();
      const endTagLen = `\\end{${envName}}`.length;

      if (envName === 'itemize' || envName === 'enumerate' || envName === 'objectives') {
        if (envName === 'objectives') {
          nodes.push({
            type: 'environment',
            env: 'objectives',
            title: title ?? 'Attendus du programme',
            body: normalizeLatexInlineText(innerRaw),
            children: [{ type: 'list', ordered: false, items: parseLatexListItems(innerRaw) }],
          });
        } else {
          nodes.push({
            type: 'list',
            ordered: envName === 'enumerate',
            items: parseLatexListItems(innerRaw),
          });
        }
      } else {
        const hasNestedBlock = /\\begin\{(?!align|equation|gather|cases|pmatrix|bmatrix|vmatrix)/.test(innerRaw) || /\\subsection/.test(innerRaw);
        const children = hasNestedBlock ? parseLatexBody(innerRaw, warnings) : undefined;
        nodes.push({
          type: 'environment',
          env: envName,
          title,
          body: normalizeLatexInlineText(innerRaw),
          children,
        });
      }

      i = endPos + endTagLen;
      continue;
    }

    textBuf += body[i];
    i++;
  }

  flushParagraphs();
  return nodes;
}

/**
 * Compile a raw LaTeX document string into a typed AST + metadata + diagnostics.
 */
export function compileLatexDocument(rawSource: string): CompiledLatexDocument {
  const warnings: string[] = [];
  const clean = stripLatexComments(rawSource);
  const metadata = extractLatexMetadata(clean);

  const startDoc = clean.indexOf('\\begin{document}');
  const endDoc = clean.lastIndexOf('\\end{document}');
  let body = clean;
  if (startDoc !== -1) {
    const bodyStart = startDoc + '\\begin{document}'.length;
    body = endDoc !== -1 && endDoc > bodyStart ? clean.slice(bodyStart, endDoc) : clean.slice(bodyStart);
  }

  const nodes = parseLatexBody(body, warnings);
  const title = metadata.title || 'Document LaTeX';

  return {
    metadata,
    title,
    nodes,
    rawSource,
    warnings,
  };
}

/**
 * Convert a compiled course .tex file into a structured CourseChapter object for the app.
 */
const COURSE_BLOCK_ENVS = new Set<CourseBlockKind>([
  'definition',
  'theorem',
  'proposition',
  'lemma',
  'corollary',
  'example',
  'counterexample',
  'jury',
  'remark',
]);

export function parseCourseChapterFromLatex(
  rawSource: string,
  latexPath: string
): CourseChapter {
  const compiled = compileLatexDocument(rawSource);
  const m = compiled.metadata;
  const concours: ConcoursId = m.concours === 'agreg' ? 'agreg' : 'capes';

  const objectives: string[] = [];
  const blocks: CourseBlock[] = [];
  let summary = m.summary || '';
  let currentSection = '';

  for (const node of compiled.nodes) {
    if (node.type === 'section') {
      currentSection = node.title;
      continue;
    }
    if (node.type === 'paragraph' && !summary && blocks.length === 0) {
      summary = node.content;
      continue;
    }
    if (node.type === 'environment') {
      if (node.env === 'objectives') {
        const listChild = node.children?.find((c) => c.type === 'list');
        if (listChild && listChild.type === 'list') {
          objectives.push(...listChild.items);
        }
        continue;
      }
      if (node.env === 'proof') {
        if (blocks.length > 0) {
          blocks[blocks.length - 1].proof = node.body;
        }
        continue;
      }
      if (COURSE_BLOCK_ENVS.has(node.env as CourseBlockKind)) {
        // Render nested lists nicely inside block content if present
        let content = node.body;
        if (node.children && node.children.length > 0) {
          content = node.children
            .map((ch) => {
              if (ch.type === 'paragraph') return ch.content;
              if (ch.type === 'list') {
                return ch.items
                  .map((it, idx) => (ch.ordered ? `${idx + 1}. ${it}` : `• ${it}`))
                  .join('\n');
              }
              return '';
            })
            .filter(Boolean)
            .join('\n');
        }
        blocks.push({
          kind: node.env as CourseBlockKind,
          title: node.title || currentSection || 'Résultat',
          content,
          sectionTitle: currentSection || undefined,
        });
      }
    }
  }

  const splitCsv = (val?: string) =>
    val
      ? val
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

  const orderNum = Number(m.order || '1') || 1;
  const domainName = m.domain || (concours === 'capes' ? 'Algèbre & Arithmétique' : 'Algèbre & Géométrie');
  const isLicenceSynthesis = latexPath.includes('/licence/');

  const normalizeAcademicLevel = (raw?: string): AcademicLevel => {
    const v = (raw || '').trim().toLowerCase();
    if (v === 'l1' || v.includes('l1')) return 'L1';
    if (v === 'l2' || v.includes('l2')) return 'L2';
    if (v === 'l3' || v.includes('l3')) return 'L3';
    if (v.includes('secondaire') || v.includes('didactique')) return 'Secondaire / Didactique';
    if (concours === 'capes') {
      if (domainName.toLowerCase().includes('didactique') || orderNum === 22) {
        return 'Secondaire / Didactique';
      }
      if ([1, 2, 3, 4, 5, 7, 8, 9, 15, 16].includes(orderNum)) return 'L1';
      return 'L2';
    }
    // Agrégation interne
    if ([1, 2, 3, 4, 5, 6, 7, 11, 12, 13, 14, 15, 16, 17, 20, 21].includes(orderNum)) return 'L2';
    return 'L3';
  };

  return {
    id: m.chapterid || latexPath.replace(/[^a-z0-9-]/gi, '-'),
    concours,
    domain: domainName,
    level: normalizeAcademicLevel(m.level),
    isLicenceSynthesis,
    order: orderNum,
    title: compiled.title,
    programRef: m.programref || 'Programme officiel & Bibm@th',
    readingMinutes: Number(m.readingtime || '25') || 25,
    summary: summary || `Cours complet rédigé en LaTeX sur ${compiled.title}.`,
    objectives: objectives.length > 0 ? objectives : ['Maîtriser les définitions, théorèmes, démonstrations et applications exigibles du chapitre.'],
    blocks,
    relatedMethodIds: splitCsv(m.linkedmethods),
    relatedExerciseIds: splitCsv(m.linkedexercises),
    relatedDemoIds: splitCsv(m.linkeddemos),
    sources: [
      {
        label: m.sourcelabel || 'Bibm@th — Ressources concours',
        url:
          m.sourceurl ||
          (concours === 'capes'
            ? 'https://www.bibmath.net/ressources/index.php?action=affiche&quoi=capes/index'
            : 'https://www.bibmath.net/ressources/index.php?action=affiche&quoi=agreginterne/index'),
      },
      {
        label: 'Exo7 — Polycopiés LaTeX open source (GitHub)',
        url: 'https://github.com/exo7math/cours-exo7',
      },
    ],
    latexPath,
    latexSource: rawSource,
  };
}

/**
 * Derive a clean Bibm@th-style RevisionSheet (Résumé de cours) from a compiled CourseChapter.
 * Preserves full untruncated definitions, theorems, propositions, lemmas and corollaries
 * and extracts only self-contained display equations (`$$...$$`) so formulas never break.
 */
export function deriveRevisionSheetFromChapter(chapter: CourseChapter): RevisionSheet {
  const essentialBlocks: CourseBlock[] = [];
  const keyFormulas: { label: string; formula: string }[] = [];
  const seenFormulas = new Set<string>();
  const mustKnowResults: string[] = [];
  const hypothesesWatch: string[] = [];
  const classicTraps: string[] = [];

  for (const b of chapter.blocks) {
    if (
      b.kind === 'definition' ||
      b.kind === 'theorem' ||
      b.kind === 'proposition' ||
      b.kind === 'lemma' ||
      b.kind === 'corollary'
    ) {
      essentialBlocks.push({
        kind: b.kind,
        title: b.title,
        content: b.content,
        sectionTitle: b.sectionTitle,
      });

      // Extract clean display formulas ($$...$$) only — never cut inline fragments or wrap display math in $...$
      const displayRegex = /\$\$([\s\S]+?)\$\$/g;
      let match: RegExpExecArray | null;
      while ((match = displayRegex.exec(b.content)) !== null) {
        const formula = match[1].trim();
        if (formula.length >= 4 && !seenFormulas.has(formula) && keyFormulas.length < 6) {
          seenFormulas.add(formula);
          keyFormulas.push({ label: b.title, formula });
        }
      }

      if (b.kind !== 'definition' && mustKnowResults.length < 8) {
        mustKnowResults.push(b.title);
      }
    } else if (b.kind === 'jury' || b.kind === 'counterexample') {
      if (classicTraps.length < 4) {
        classicTraps.push(`${b.title} — ${b.content}`);
      }
    } else if (b.kind === 'remark') {
      if (hypothesesWatch.length < 4) {
        hypothesesWatch.push(`${b.title} — ${b.content}`);
      }
    }
  }

  // Fallback: when a chapter uses inline math ($...$) rather than display math ($$...$$),
  // extract self-contained key identities/relations (length >= 10, containing an explicit operator)
  // so every Fiche Express offers a compact formula recap.
  if (keyFormulas.length < 2) {
    const inlineMathRegex = /(?<!\$)\$(?!\$)([^$\n]+?)(?<!\$)\$(?!\$)/g;
    const relationOp = /=|\\le|\\ge|\\leq|\\geq|\\iff|\\implies|\\sim|\\equiv|\\subset|\\subseteq|\\to|\\mapsto|\\approx|\\neq|\\in\s|\\sum|\\int|\\prod/;
    const scanSources = [
      ...essentialBlocks,
      ...chapter.blocks.filter((b) => b.kind === 'remark' || b.kind === 'example'),
    ];
    for (const b of scanSources) {
      if (keyFormulas.length >= 4) break;
      const stripped = b.content.replace(/\$\$[\s\S]+?\$\$/g, ' ');
      let m: RegExpExecArray | null;
      while ((m = inlineMathRegex.exec(stripped)) !== null) {
        const candidate = m[1].trim();
        if (
          candidate.length >= 10 &&
          candidate.length <= 160 &&
          relationOp.test(candidate) &&
          !seenFormulas.has(candidate)
        ) {
          seenFormulas.add(candidate);
          keyFormulas.push({ label: b.title, formula: candidate });
          break; // at most one fallback formula per block to keep variety across the chapter
        }
      }
    }
  }

  if (mustKnowResults.length === 0) {
    mustKnowResults.push(...essentialBlocks.slice(0, 6).map((b) => b.title));
  }
  if (hypothesesWatch.length === 0) {
    hypothesesWatch.push(...chapter.objectives.slice(0, 4));
  }
  if (classicTraps.length === 0) {
    classicTraps.push(
      'Vérifier systématiquement toutes les hypothèses des théorèmes (domaine, continuité, convergence, dimension finie) avant toute conclusion.'
    );
  }

  return {
    id: `rev-${chapter.id}`,
    concours: chapter.concours,
    chapterId: chapter.id,
    chapterOrder: chapter.order,
    domain: chapter.domain,
    level: chapter.level,
    isLicenceSynthesis: chapter.isLicenceSynthesis,
    title: `Résumé de cours : ${chapter.title}`,
    chapterTitle: chapter.title,
    programRef: chapter.programRef,
    essentialBlocks,
    keyFormulas,
    hypothesesWatch,
    classicTraps,
    mustKnowResults,
    linkedMethodIds: chapter.relatedMethodIds,
    linkedExerciseIds: chapter.relatedExerciseIds,
    linkedDemoIds: chapter.relatedDemoIds,
    sourceRef: chapter.sources[0],
    latexPath: chapter.latexPath,
  };
}

/**
 * Parse a Bibm@th Formulaire de référence from a LaTeX file in /latex/formulaires/*.tex.
 */
export function parseFormulaireFromLatex(
  rawSource: string,
  latexPath: string
): FormulaireSheet {
  const compiled = compileLatexDocument(rawSource);
  const m = compiled.metadata;
  const sections: FormulaireSection[] = [];
  let currentSection: FormulaireSection | null = null;

  const ensureSection = (title: string) => {
    currentSection = { title, items: [] };
    sections.push(currentSection);
  };

  for (const node of compiled.nodes) {
    if (node.type === 'section') {
      ensureSection(node.title);
      continue;
    }
    if (node.type === 'environment' && COURSE_BLOCK_ENVS.has(node.env as CourseBlockKind)) {
      if (!currentSection) {
        ensureSection('Formules essentielles');
      }
      let content = node.body;
      if (node.children && node.children.length > 0) {
        content = node.children
          .map((ch) => {
            if (ch.type === 'paragraph') return ch.content;
            if (ch.type === 'list') {
              return ch.items
                .map((it, idx) => (ch.ordered ? `${idx + 1}. ${it}` : `• ${it}`))
                .join('\n');
            }
            return '';
          })
          .filter(Boolean)
          .join('\n');
      }
      currentSection!.items.push({
        label: node.title || 'Formules',
        content,
      });
    }
  }

  return {
    id: m.chapterid || latexPath.replace(/[^a-z0-9-]/gi, '-'),
    order: Number(m.order || '1') || 1,
    domain: m.domain || 'Formulaire',
    title: compiled.title,
    subtitle: m.summary || 'Formulaire synthétique inspiré du Formulaire Bibm@th.',
    sections,
    sourceRef: {
      label: m.sourcelabel || 'Bibm@th — Formulaire de mathématiques',
      url: m.sourceurl || 'https://www.bibmath.net/formulaire/index.php',
    },
    latexPath,
    latexSource: rawSource,
  };
}

/**
 * Parse key-value metadata inside a multi-entry .tex file environment block.
 * Format inside environment: \meta{key}{value}
 */
function extractBlockMeta(raw: string): { meta: Record<string, string>; body: string } {
  const meta: Record<string, string> = {};
  let body = raw;
  const regex = /\\meta\{([a-zA-Z0-9_-]+)\}\{/g;
  let match: RegExpExecArray | null;
  const removals: [number, number][] = [];

  while ((match = regex.exec(raw)) !== null) {
    const key = match[1];
    const braceStart = match.index + match[0].length - 1;
    const parsed = readBalancedBraces(raw, braceStart);
    if (parsed) {
      meta[key] = normalizeLatexInlineText(parsed.value.trim());
      removals.push([match.index, parsed.endIndex]);
      regex.lastIndex = parsed.endIndex;
    }
  }

  // Remove \meta{...}{...} lines from body from end to start
  for (let k = removals.length - 1; k >= 0; k--) {
    const [s, e] = removals[k];
    body = body.slice(0, s) + body.slice(e);
  }

  return { meta, body: body.trim() };
}

/**
 * Helper to extract all occurrences of \begin{envName}[title] ... \end{envName} from raw source.
 */
function extractEnvBlocks(
  rawSource: string,
  envName: string
): { title: string; rawInner: string; fullBlock: string }[] {
  const clean = stripLatexComments(rawSource);
  const results: { title: string; rawInner: string; fullBlock: string }[] = [];
  const startTag = `\\begin{${envName}}`;
  let pos = 0;

  while (pos < clean.length) {
    const idx = clean.indexOf(startTag, pos);
    if (idx === -1) break;
    let cursor = idx + startTag.length;
    const opt = readOptionalBracket(clean, cursor);
    const title = opt ? normalizeLatexInlineText(opt.value.trim()) : '';
    if (opt) cursor = opt.endIndex;

    const endPos = findMatchingEnd(clean, envName, cursor);
    if (endPos === -1) break;
    const endTagLen = `\\end{${envName}}`.length;
    results.push({
      title,
      rawInner: clean.slice(cursor, endPos).trim(),
      fullBlock: clean.slice(idx, endPos + endTagLen),
    });
    pos = endPos + endTagLen;
  }

  return results;
}

function parseProofStepsFromRaw(proofRaw: string): { title: string; content: string }[] {
  const stepMatches = extractEnvBlocks(proofRaw, 'step');
  if (stepMatches.length > 0) {
    return stepMatches.map((s, sIdx) => ({
      title: s.title || `Étape ${sIdx + 1}`,
      content: normalizeLatexInlineText(s.rawInner),
    }));
  }
  const enumBlocks = extractEnvBlocks(proofRaw, 'enumerate');
  if (enumBlocks[0]) {
    return parseLatexListItems(enumBlocks[0].rawInner).map((it, sIdx) => ({
      title: `Étape ${sIdx + 1}`,
      content: it,
    }));
  }
  if (proofRaw.trim()) {
    return [{ title: 'Démonstration complète', content: normalizeLatexInlineText(proofRaw) }];
  }
  return [];
}

export function normalizeCanonicalDomain(rawDomain: string, latexPath = ''): string {
  const norm = rawDomain
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
  const pathLower = latexPath.toLowerCase();

  if (norm.includes('complexe')) return 'Analyse complexe';
  if (norm.includes('probabilit') || norm.includes('statistique')) {
    return 'Probabilités & Statistiques';
  }
  if (
    norm.includes('numerique') ||
    norm.includes('algorithm') ||
    norm.includes('graphe')
  ) {
    return 'Analyse numérique & Algorithmique';
  }
  if (
    norm.includes('lineaire') ||
    norm.includes('reduction') ||
    pathLower.includes('algebre-lineaire') ||
    pathLower.includes('reduction')
  ) {
    if (norm.includes('euclidien') || norm.includes('geometr')) {
      return 'Géométrie & Courbes';
    }
    return 'Algèbre linéaire & Réduction';
  }
  if (norm.includes('geometr') && !norm.includes('algebre')) {
    return 'Géométrie & Courbes';
  }
  if (norm.includes('algebre') && norm.includes('geometr')) {
    if (pathLower.includes('euclidien') || pathLower.includes('geometrie')) {
      return 'Géométrie & Courbes';
    }
    return 'Algèbre & Arithmétique';
  }
  if (norm.includes('algebre') || norm.includes('arithmetique')) {
    return 'Algèbre & Arithmétique';
  }
  if (
    norm.includes('analyse') ||
    norm.includes('topologie') ||
    norm.includes('fonctionnelle')
  ) {
    return 'Analyse & Topologie';
  }
  return rawDomain.trim() || 'Analyse & Topologie';
}

export function parseDemonstrationsFromLatex(
  rawSource: string,
  latexPath: string
): Demonstration[] {
  const fileMeta = extractLatexMetadata(rawSource);
  const blocks = extractEnvBlocks(rawSource, 'demonstration');

  return blocks.map((blk, idx) => {
    const { meta, body } = extractBlockMeta(blk.rawInner);
    const concoursRaw = (meta.concours || fileMeta.concours || 'capes,agreg')
      .split(',')
      .map((s) => s.trim())
      .filter((s): s is ConcoursId => s === 'capes' || s === 'agreg');

    const statementBlocks = extractEnvBlocks(body, 'statement');
    const proofBlocks = extractEnvBlocks(body, 'proof');
    const altProofBlocks = extractEnvBlocks(body, 'altproof');
    const juryBlocks = extractEnvBlocks(body, 'jury');

    const statement =
      meta.statement ||
      (statementBlocks[0] ? normalizeLatexInlineText(statementBlocks[0].rawInner) : '');

    const proofRaw = proofBlocks[0]?.rawInner || '';
    const proofSteps = parseProofStepsFromRaw(proofRaw);
    const proofLabel = meta.prooflabel || proofBlocks[0]?.title || undefined;

    const alternativeProofs =
      altProofBlocks.length > 0
        ? altProofBlocks
            .map((ap, apIdx) => ({
              title: ap.title || `Autre démonstration (${apIdx + 2})`,
              steps: parseProofStepsFromRaw(ap.rawInner),
            }))
            .filter((ap) => ap.steps.length > 0)
        : undefined;

    const rawExig = (meta.exigibilite || 'exigible').trim().toLowerCase();
    const exig: ExigibiliteLevel =
      rawExig === 'exigible'
        ? 'exigible'
        : rawExig === 'approfondissement'
        ? 'approfondissement'
        : 'classique';

    const parsedJuryNote =
      meta.jury ||
      (juryBlocks[0]
        ? juryBlocks[0].rawInner.includes('\\item')
          ? parseLatexListItems(juryBlocks[0].rawInner).join(' ')
          : normalizeLatexInlineText(juryBlocks[0].rawInner)
        : 'Bien vérifier les hypothèses avant d’appliquer le résultat.');

    const explicitChapterIds = (meta.chapterid || meta.chapters || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const rawDomain = meta.domain || fileMeta.domain || 'Analyse & Topologie';

    return {
      id: meta.id || `demo-tex-${idx + 1}`,
      concours: concoursRaw.length > 0 ? concoursRaw : ['capes', 'agreg'],
      chapterIds: explicitChapterIds.length > 0 ? explicitChapterIds : undefined,
      domain: normalizeCanonicalDomain(rawDomain, latexPath),
      title: blk.title || meta.title || `Démonstration ${idx + 1}`,
      exigibilite: exig,
      boardTime: meta.boardtime || '6 min',
      statement,
      keyIdea: meta.keyidea || 'Démonstration rédigée en LaTeX étape par étape.',
      proofLabel,
      proofSteps,
      alternativeProofs:
        alternativeProofs && alternativeProofs.length > 0 ? alternativeProofs : undefined,
      secondaryAdaptation: meta.secondary || undefined,
      linkedLessonCodes: meta.lessons
        ? meta.lessons
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [],
      juryNote: parsedJuryNote,
      sourceRef: {
        label: meta.sourcelabel || fileMeta.sourcelabel || 'Bibm@th — Répertoire des démonstrations',
        url:
          meta.sourceurl ||
          fileMeta.sourceurl ||
          'https://www.bibmath.net/ressources/index.php?action=affiche&quoi=capes/index',
      },
      latexPath,
      latexSource: wrapSnippetAsStandaloneLatex(
        blk.title || meta.title || 'Démonstration',
        blk.fullBlock
      ),
    };
  });
}

export function parseMethodsFromLatex(rawSource: string, latexPath: string): MethodSheet[] {
  const fileMeta = extractLatexMetadata(rawSource);
  const blocks = extractEnvBlocks(rawSource, 'method');

  return blocks.map((blk, idx) => {
    const { meta, body } = extractBlockMeta(blk.rawInner);
    const concours: ConcoursId =
      (meta.concours || fileMeta.concours) === 'agreg' ? 'agreg' : 'capes';

    const enumBlocks = extractEnvBlocks(body, 'enumerate');
    const workedBlocks = extractEnvBlocks(body, 'workedexample');
    const juryBlocks = extractEnvBlocks(body, 'jury');
    const variantBlocks = extractEnvBlocks(body, 'variants');
    const tipBlocks = extractEnvBlocks(body, 'tips');

    const steps = enumBlocks[0] ? parseLatexListItems(enumBlocks[0].rawInner) : [];
    const workedRaw = workedBlocks[0]?.rawInner || '';
    const solBlocks = extractEnvBlocks(workedRaw, 'solution');
    const workedStatement = normalizeLatexInlineText(
      solBlocks[0] ? workedRaw.replace(solBlocks[0].fullBlock, '').trim() : workedRaw
    );
    const workedSolution = solBlocks[0] ? normalizeLatexInlineText(solBlocks[0].rawInner) : '';

    const pitfalls = juryBlocks[0]
      ? juryBlocks[0].rawInner.includes('\\item')
        ? parseLatexListItems(juryBlocks[0].rawInner)
        : [normalizeLatexInlineText(juryBlocks[0].rawInner)]
      : [];

    const variants = variantBlocks[0]
      ? variantBlocks[0].rawInner.includes('\\item')
        ? parseLatexListItems(variantBlocks[0].rawInner)
        : [normalizeLatexInlineText(variantBlocks[0].rawInner)]
      : undefined;

    const exerciseTips = tipBlocks[0]
      ? tipBlocks[0].rawInner.includes('\\item')
        ? parseLatexListItems(tipBlocks[0].rawInner)
        : [normalizeLatexInlineText(tipBlocks[0].rawInner)]
      : undefined;

    return {
      id: meta.id || `m-tex-${idx + 1}`,
      concours,
      chapterId: meta.chapterid || '',
      domain: meta.domain || fileMeta.domain || 'Méthodologie',
      title: blk.title || meta.title || `Méthode ${idx + 1}`,
      whenToUse: meta.whentouse || 'Méthode classique de concours inspirée de Bibm@th.',
      steps,
      variants: variants && variants.length > 0 ? variants : undefined,
      exerciseTips: exerciseTips && exerciseTips.length > 0 ? exerciseTips : undefined,
      workedExample: {
        statement: workedStatement,
        solution: workedSolution,
      },
      linkedExerciseIds: meta.exercises
        ? meta.exercises
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [],
      pitfalls,
      sourceRef: {
        label: meta.sourcelabel || fileMeta.sourcelabel || 'Bibm@th — Fiches méthodes',
        url:
          meta.sourceurl ||
          fileMeta.sourceurl ||
          (concours === 'capes'
            ? 'https://www.bibmath.net/ressources/index.php?action=affiche&quoi=capes/index'
            : 'https://www.bibmath.net/ressources/index.php?action=affiche&quoi=agreginterne/index'),
      },
      latexPath,
      latexSource: wrapSnippetAsStandaloneLatex(blk.title || 'Fiche méthode', blk.fullBlock),
    };
  });
}

export function parseExercisesFromLatex(rawSource: string, latexPath: string): Exercise[] {
  const fileMeta = extractLatexMetadata(rawSource);
  const blocks = extractEnvBlocks(rawSource, 'exercise');

  return blocks.map((blk, idx) => {
    const { meta, body } = extractBlockMeta(blk.rawInner);
    const concours: ConcoursId =
      (meta.concours || fileMeta.concours) === 'agreg' ? 'agreg' : 'capes';

    const hintBlocks = extractEnvBlocks(body, 'hint');
    const solutionBlocks = extractEnvBlocks(body, 'solution');
    const juryBlocks = extractEnvBlocks(body, 'jury');

    let statementRaw = body;
    for (const h of hintBlocks) statementRaw = statementRaw.replace(h.fullBlock, '');
    for (const s of solutionBlocks) statementRaw = statementRaw.replace(s.fullBlock, '');
    for (const j of juryBlocks) statementRaw = statementRaw.replace(j.fullBlock, '');

    const diffNum = Number(meta.difficulty || '2');
    const difficulty = (diffNum >= 1 && diffNum <= 4 ? diffNum : 2) as DifficultyLevel;
    const examType =
      meta.examtype === 'Écrit' || meta.examtype === 'Oral' || meta.examtype === 'Écrit & Oral'
        ? meta.examtype
        : 'Écrit & Oral';

    return {
      id: meta.id || `ex-tex-${idx + 1}`,
      concours,
      chapterId: meta.chapterid || '',
      domain: meta.domain || fileMeta.domain || 'Exercices',
      title: blk.title || meta.title || `Exercice ${idx + 1}`,
      difficulty,
      examType,
      statement: normalizeLatexInlineText(statementRaw.trim()),
      hints: hintBlocks.map((h) => normalizeLatexInlineText(h.rawInner)),
      solution: solutionBlocks[0] ? normalizeLatexInlineText(solutionBlocks[0].rawInner) : '',
      relatedMethodIds: meta.methods
        ? meta.methods
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [],
      juryNote: juryBlocks[0]
        ? juryBlocks[0].rawInner.includes('\\item')
          ? parseLatexListItems(juryBlocks[0].rawInner).join('\n• ').replace(/^/, '')
          : normalizeLatexInlineText(juryBlocks[0].rawInner)
        : undefined,
      sourceRef: {
        label: meta.sourcelabel || fileMeta.sourcelabel || 'Bibm@th — Feuille d’exercices',
        url:
          meta.sourceurl ||
          fileMeta.sourceurl ||
          (concours === 'capes'
            ? 'https://www.bibmath.net/ressources/index.php?action=affiche&quoi=capes/index'
            : 'https://www.bibmath.net/ressources/index.php?action=affiche&quoi=agreginterne/index'),
      },
      latexPath,
      latexSource: wrapSnippetAsStandaloneLatex(blk.title || 'Exercice', blk.fullBlock),
    };
  });
}

export function parseOralLessonsFromLatex(rawSource: string, latexPath: string): OralLesson[] {
  const fileMeta = extractLatexMetadata(rawSource);
  const blocks = extractEnvBlocks(rawSource, 'orallesson');

  return blocks.map((blk, idx) => {
    const { meta, body } = extractBlockMeta(blk.rawInner);
    const concours: ConcoursId =
      (meta.concours || fileMeta.concours) === 'agreg' ? 'agreg' : 'capes';

    const planParts = extractEnvBlocks(body, 'planpart').map((p) => ({
      partTitle: p.title || 'Partie',
      bullets: parseLatexListItems(p.rawInner),
    }));
    const juryExpectBlocks = extractEnvBlocks(body, 'jury');
    const questionBlocks = extractEnvBlocks(body, 'questions');

    const oralPart = (meta.oralpart as OralLesson['oralPart']) || (concours === 'capes' ? 'lecon' : 'oral1');

    return {
      id: meta.id || `oral-tex-${idx + 1}`,
      concours,
      code: meta.code || `L${idx + 1}`,
      oralPart,
      oralPartLabel:
        meta.oralpartlabel ||
        (oralPart === 'lecon'
          ? 'Oral 1 · Leçon'
          : oralPart === 'entretien'
          ? 'Oral 2 · Entretien'
          : oralPart === 'oral1'
          ? 'Oral 1 · Exposé'
          : 'Oral 2 · Exemples & Exercices'),
      domain: meta.domain || fileMeta.domain || 'Oral',
      title: blk.title || meta.title || `Leçon ${idx + 1}`,
      levelScope: meta.levelscope || (concours === 'capes' ? 'Collège / Lycée & L3' : 'CPGE / Licence & Secondaire'),
      juryExpectations: juryExpectBlocks[0] ? parseLatexListItems(juryExpectBlocks[0].rawInner) : [],
      suggestedPlan: planParts,
      linkedDemoIds: meta.demos
        ? meta.demos
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [],
      linkedExerciseIds: meta.exercises
        ? meta.exercises
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [],
      classicQuestions: questionBlocks[0] ? parseLatexListItems(questionBlocks[0].rawInner) : [],
      bibliography: meta.biblio
        ? meta.biblio
            .split(';')
            .map((s) => s.trim())
            .filter(Boolean)
        : ['Bibm@th (bibmath.net)', 'Exo7 (exo7.emath.fr)'],
      sourceRef: {
        label: meta.sourcelabel || fileMeta.sourcelabel || 'Rapport de jury & Bibm@th',
        url:
          meta.sourceurl ||
          fileMeta.sourceurl ||
          (concours === 'capes' ? 'https://capes-math.org/' : 'https://agreg.org/'),
      },
      latexPath,
      latexSource: wrapSnippetAsStandaloneLatex(`${meta.code ?? ''} — ${blk.title}`, blk.fullBlock),
    };
  });
}

/**
 * Wrap any LaTeX snippet as a standalone compilable document.
 */
export function wrapSnippetAsStandaloneLatex(title: string, snippet: string): string {
  return `\\documentclass[11pt,a4paper]{article}
\\input{preamble}

\\title{${title}}

\\begin{document}
\\maketitle

${snippet}

\\end{document}
`;
}

/**
 * Inline preamble.tex into a document so the downloaded .tex file compiles standalone on Overleaf / pdflatex.
 */
export function buildStandaloneLatex(rawSource: string, preambleSource: string): string {
  if (/\\input\{[^}]*preamble[^}]*\}/.test(rawSource)) {
    return rawSource.replace(/\\input\{[^}]*preamble[^}]*\}/, preambleSource.trim());
  }
  if (!rawSource.includes('\\documentclass')) {
    return `\\documentclass[11pt,a4paper]{article}\n${preambleSource.trim()}\n\\begin{document}\n${rawSource}\n\\end{document}\n`;
  }
  return rawSource;
}
