import type {
  ConcoursId,
  CourseChapter,
  Demonstration,
  Exercise,
  MethodSheet,
} from '../types/content';

export interface ChapterBucket<T> {
  chapter: CourseChapter;
  items: T[];
}

const STOP_WORDS = new Set([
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
  'theoreme',
  'proposition',
  'lemme',
  'corollaire',
  'definition',
  'formule',
  'calcul',
  'caracterisation',
  'propriete',
  'proprietes',
  'critere',
  'methode',
  'inegalite',
  'identite',
  'existe',
  'toute',
  'tous',
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .split(' ')
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
}

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Deterministic topic-to-chapter hint rules so every demonstration without an explicit
 * chapter link still lands in its exact canonical Bibm@th chapter.
 */
const TOPIC_HINT_KEYWORDS: { pattern: RegExp; chapterHints: string[] }[] = [
  { pattern: /bezout|gauss|euclide|premier|fermat|wilson|chinois|congruence|divisib|pgcd|ppcm/, chapterHints: ['arithmetique', 'entiers'] },
  { pattern: /complexe|moivre|euler|racine.*unite|similitude|module|argument/, chapterHints: ['complexes'] },
  { pattern: /groupe|lagrange|sylow|ordre.*element|morphisme|normal|quotient|perm|symetrique|action/, chapterHints: ['groupes', 'structures'] },
  { pattern: /anneau|ideal|principal|factoriel|corps|extension|galois|irred|polynome|eisenstein|division.*euclidienne/, chapterHints: ['polynomes', 'anneaux', 'corps'] },
  { pattern: /vandermonde|determinant|cramer|comatrice|hyperplan|dual/, chapterHints: ['determinants', 'algebre-lineaire', 'matrices'] },
  { pattern: /diagonalis|trigonalis|cayley|hamilton|dunford|jordan|valeur.*propre|spectre|nilpotent|minimal/, chapterHints: ['reduction'] },
  { pattern: /exponentielle.*matrice|polaire|orthogonal|unitaire|gl_n|so_n|densite.*diag/, chapterHints: ['exponentielle-matrices', 'euclidien', 'reduction'] },
  { pattern: /cauchy.*schwarz|gram.*schmidt|spectral|symetrique|euclidien|prehilbert|isometrie|projection.*orthogonale/, chapterHints: ['euclidien', 'prehilbert', 'bilineaire'] },
  { pattern: /sylvester|quadratique|conique|signature|gauss.*reduction|forme.*bilineaire/, chapterHints: ['quadratique', 'bilineaire', 'coniques'] },
  { pattern: /barycentre|affine|ceva|menelaus|thales|pythagore|al.*kashi|cocyclic|triangle|cercle|geometrie/, chapterHints: ['geometrie', 'affine', 'triangle'] },
  { pattern: /suite|bolzano|weierstrass|cesaro|cauchy.*suite|monotone|adjacente|borne.*sup|recurrence/, chapterHints: ['suites', 'reels'] },
  { pattern: /serie.*numerique|riemann|abel|alterne|cauchy.*condensation|d.*alembert|stirling|comparaison.*serie/, chapterHints: ['series-numeriques', 'suites'] },
  { pattern: /serie.*entiere|rayon.*convergence|abel.*radial|serie.*fonctions|weierstrass.*normal|interversion/, chapterHints: ['series-entieres', 'series-fonctions'] },
  { pattern: /fourier|parseval|dirichlet.*fourier|fejer|trigonometrique/, chapterHints: ['fourier'] },
  { pattern: /tvi|valeurs.*intermediaires|heine|continuite|uniformement.*continue|borne.*atteinte|point.*fixe/, chapterHints: ['continuite', 'topologie'] },
  { pattern: /rolle|accroissements.*finis|taylor|developpement.*limite|hospital|derivab|darboux/, chapterHints: ['derivabilite', 'taylor', 'developpements'] },
  { pattern: /convexe|jensen|holder|minkowski|young|gamma|zeta|beta/, chapterHints: ['convexite', 'derivabilite', 'integrales-parametres'] },
  { pattern: /lebesgue|beppo.*levi|fatou|convergence.*dominee|fubini|mesur/, chapterHints: ['lebesgue', 'integration'] },
  { pattern: /integrale|riemann.*somme|wallis|gauss.*integrale|dirichlet.*integrale|primitive|ipp|parametre/, chapterHints: ['integration', 'integrales-parametres'] },
  { pattern: /equa.*diff|cauchy.*lipschitz|wronskien|variation.*constante|systeme.*diff|lin.*ordre/, chapterHints: ['equations-differentielles'] },
  { pattern: /compac|connex|baire|banach|norme|metrique|topolog|complet|asc?oli|stone.*weierstrass/, chapterHints: ['topologie', 'evn'] },
  { pattern: /differentielle|schwarz|inversion.*locale|fonctions.*implicites|extrema|hessienne|jacobienne|courbe|arc/, chapterHints: ['calcul-differentiel', 'multivar', 'courbes'] },
  { pattern: /holomorphe|cauchy.*integrale|residu|liouville|prolongement.*analytique|rouche|maximum.*module/, chapterHints: ['holomorphe', 'complexe'] },
  { pattern: /newton|lagrange.*interp|tchebychev|quadrature|simpson|trapeze|numerique|erreur.*interp/, chapterHints: ['numerique'] },
  { pattern: /markov|stochastique|covariance|gaussien.*vecteur/, chapterHints: ['markov', 'probabilites'] },
  { pattern: /bayes|conditionnelle|binomiale|poisson|normale|centrale.*limite|loi.*grands.*nombres|tchebychev|bienayme|borel.*cantelli|variance|esperance|denombrement|crible|poincare/, chapterHints: ['probabilites', 'denombrement', 'variables-aleatoires', 'statistiques'] },
  { pattern: /graphe|eulerien|arbre|dijkstra|coloration|planaire|algorithme/, chapterHints: ['graphes', 'algorithmes'] },
];

function scoreChapterForDemo(demo: Demonstration, chapter: CourseChapter): number {
  let score = 0;

  // Prefer official chapters over L1-L3 synthesis chapters as primary bucket
  if (!chapter.isLicenceSynthesis) score += 2;

  // Domain similarity
  const demoDomain = normalizeText(demo.domain);
  const chDomain = normalizeText(chapter.domain);
  if (demoDomain === chDomain) {
    score += 12;
  } else {
    const dTokens = tokenize(demo.domain);
    const cTokens = tokenize(chapter.domain);
    for (const dt of dTokens) {
      if (cTokens.some((ct) => ct.includes(dt) || dt.includes(ct))) {
        score += 5;
      }
    }
  }

  // Topic hint matches against chapter id/title
  const demoText = normalizeText(`${demo.title} ${demo.keyIdea} ${demo.statement.slice(0, 180)} ${demo.latexPath || ''}`);
  const chSlug = normalizeText(`${chapter.id} ${chapter.title} ${chapter.latexPath || ''}`);

  for (const rule of TOPIC_HINT_KEYWORDS) {
    if (rule.pattern.test(demoText)) {
      for (let i = 0; i < rule.chapterHints.length; i++) {
        if (chSlug.includes(rule.chapterHints[i])) {
          score += 24 - i * 4;
        }
      }
    }
  }

  // Direct lexical overlap between demo title and chapter title / blocks
  const demoTokens = new Set(tokenize(`${demo.title} ${demo.keyIdea}`));
  const chTitleTokens = tokenize(chapter.title);
  for (const t of chTitleTokens) {
    if (demoTokens.has(t)) score += 9;
  }

  // Check block titles in chapter
  for (const blk of chapter.blocks) {
    const blkTokens = tokenize(blk.title);
    let hits = 0;
    for (const t of blkTokens) {
      if (demoTokens.has(t)) hits++;
    }
    if (hits >= 2) score += 14;
    else if (hits === 1) score += 3;
  }

  return score;
}

/**
 * Resolve the primary CourseChapter for a Demonstration within a target concours (or across the whole corpus).
 * Always returns a valid CourseChapter whenever `chapters` is non-empty.
 */
export function resolvePrimaryChapterForDemo(
  demo: Demonstration,
  chapters: CourseChapter[],
  preferredConcours?: ConcoursId
): CourseChapter | undefined {
  if (chapters.length === 0) return undefined;

  const chapterById = new Map(chapters.map((c) => [c.id, c]));

  // 1. Check explicit / reverse-linked chapterIds
  if (demo.chapterIds && demo.chapterIds.length > 0) {
    const linkedChapters = demo.chapterIds
      .map((id) => chapterById.get(id))
      .filter((c): c is CourseChapter => Boolean(c));

    if (preferredConcours) {
      const sameConcours = linkedChapters.filter((c) => c.concours === preferredConcours);
      const officialSame = sameConcours.find((c) => !c.isLicenceSynthesis);
      if (officialSame) return officialSame;
      if (sameConcours[0]) return sameConcours[0];
    } else if (linkedChapters.length > 0) {
      const official = linkedChapters.find((c) => !c.isLicenceSynthesis);
      return official || linkedChapters[0];
    }
  }

  // 2. Deterministic scoring against eligible chapters
  const eligible = preferredConcours
    ? chapters.filter((c) => c.concours === preferredConcours)
    : chapters.filter((c) => demo.concours.includes(c.concours));

  const pool = eligible.length > 0 ? eligible : chapters;

  let best = pool[0];
  let bestScore = -1;
  for (const ch of pool) {
    const s = scoreChapterForDemo(demo, ch);
    if (s > bestScore) {
      bestScore = s;
      best = ch;
    }
  }
  return best;
}

/**
 * Resolve all chapters a Demonstration belongs to (for filtering by chapter).
 */
export function getDemoChapterIds(
  demo: Demonstration,
  chapters: CourseChapter[],
  preferredConcours?: ConcoursId
): string[] {
  const ids = new Set<string>();
  const chapterById = new Map(chapters.map((c) => [c.id, c]));

  if (demo.chapterIds) {
    for (const id of demo.chapterIds) {
      const ch = chapterById.get(id);
      if (ch && (!preferredConcours || ch.concours === preferredConcours)) {
        ids.add(id);
      }
    }
  }

  const primary = resolvePrimaryChapterForDemo(demo, chapters, preferredConcours);
  if (primary) ids.add(primary.id);
  return Array.from(ids);
}

/**
 * Format a clean Bibm@th-style chapter prefix label.
 */
export function formatChapterCode(chapter: CourseChapter): string {
  if (chapter.isLicenceSynthesis) {
    return `Synthèse ${chapter.level}`;
  }
  return `Chapitre ${String(chapter.order).padStart(2, '0')}`;
}

/**
 * Convert short inline LaTeX macros in chapter titles to clean Unicode for native HTML <option> labels
 * (which cannot render KaTeX).
 */
export function formatPlainMathText(text: string): string {
  return text
    .replace(/\\mathbb\{([A-Z])\}/g, (_, ch: string) => {
      const map: Record<string, string> = {
        N: 'ℕ',
        Z: 'ℤ',
        Q: 'ℚ',
        R: 'ℝ',
        C: 'ℂ',
        K: '𝕂',
        F: '𝔽',
        P: 'ℙ',
        E: '𝔼',
      };
      return map[ch] || ch;
    })
    .replace(/\\mathcal\{([A-Z])\}/g, '$1')
    .replace(/\\mathfrak\{([A-Za-z])\}/g, '$1')
    .replace(/\\N(?![A-Za-z])/g, 'ℕ')
    .replace(/\\Z(?![A-Za-z])/g, 'ℤ')
    .replace(/\\Q(?![A-Za-z])/g, 'ℚ')
    .replace(/\\R(?![A-Za-z])/g, 'ℝ')
    .replace(/\\C(?![A-Za-z])/g, 'ℂ')
    .replace(/\\K(?![A-Za-z])/g, '𝕂')
    .replace(/\\M(?![A-Za-z])/g, 'M')
    .replace(/\\Gamma(?![A-Za-z])/g, 'Γ')
    .replace(/\\zeta(?![A-Za-z])/g, 'ζ')
    .replace(/\\pi(?![A-Za-z])/g, 'π')
    .replace(/\\infty(?![A-Za-z])/g, '∞')
    .replace(/\^n\b/g, 'ⁿ')
    .replace(/\^2\b/g, '²')
    .replace(/\^3\b/g, '³')
    .replace(/\$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function compareChapters(a: CourseChapter, b: CourseChapter): number {
  if (a.concours !== b.concours) return a.concours === 'capes' ? -1 : 1;
  if (Boolean(a.isLicenceSynthesis) !== Boolean(b.isLicenceSynthesis)) {
    return a.isLicenceSynthesis ? 1 : -1;
  }
  return a.order - b.order;
}

/**
 * Group methods directly by their owning CourseChapter.
 */
export function groupMethodsByChapter(
  methods: MethodSheet[],
  chapters: CourseChapter[]
): ChapterBucket<MethodSheet>[] {
  const chapterMap = new Map(chapters.map((c) => [c.id, c]));
  const buckets = new Map<string, ChapterBucket<MethodSheet>>();

  for (const m of methods) {
    const ch = chapterMap.get(m.chapterId) || chapters.find((c) => c.concours === m.concours);
    if (!ch) continue;
    const existing = buckets.get(ch.id);
    if (existing) existing.items.push(m);
    else buckets.set(ch.id, { chapter: ch, items: [m] });
  }

  return Array.from(buckets.values()).sort((a, b) => compareChapters(a.chapter, b.chapter));
}

/**
 * Group exercises directly by their owning CourseChapter.
 */
export function groupExercisesByChapter(
  exercises: Exercise[],
  chapters: CourseChapter[]
): ChapterBucket<Exercise>[] {
  const chapterMap = new Map(chapters.map((c) => [c.id, c]));
  const buckets = new Map<string, ChapterBucket<Exercise>>();

  for (const ex of exercises) {
    const ch = chapterMap.get(ex.chapterId) || chapters.find((c) => c.concours === ex.concours);
    if (!ch) continue;
    const existing = buckets.get(ch.id);
    if (existing) existing.items.push(ex);
    else buckets.set(ch.id, { chapter: ch, items: [ex] });
  }

  return Array.from(buckets.values()).sort((a, b) => compareChapters(a.chapter, b.chapter));
}

/**
 * Group demonstrations directly by their owning CourseChapter.
 */
export function groupDemonstrationsByChapter(
  demos: Demonstration[],
  chapters: CourseChapter[],
  preferredConcours?: ConcoursId
): ChapterBucket<Demonstration>[] {
  const buckets = new Map<string, ChapterBucket<Demonstration>>();

  for (const d of demos) {
    const ch = resolvePrimaryChapterForDemo(d, chapters, preferredConcours);
    if (!ch) continue;
    const existing = buckets.get(ch.id);
    if (existing) existing.items.push(d);
    else buckets.set(ch.id, { chapter: ch, items: [d] });
  }

  return Array.from(buckets.values()).sort((a, b) => compareChapters(a.chapter, b.chapter));
}
