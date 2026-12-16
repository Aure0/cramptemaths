import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookMarked,
  ChevronRight,
  Moon,
  Search,
  Sun,
} from 'lucide-react';
import { CONCOURS_META } from '../../data/concoursMeta';
import { ALL_FORMULAIRES } from '../../data/corpus';
import type {
  AcademicLevel,
  AppRoute,
  ConcoursId,
  ConcoursTab,
  MasteryStatus,
  ProgressMap,
} from '../../types/content';
import { formatChapterCode } from '../../utils/chapterGrouping';
import {
  buildChapterBundle,
  filterDirectoryDomains,
  groupChaptersByCanonicalDomain,
  type ConcoursCorpusSlice,
} from '../../utils/notionDirectory';
import { computeProgressStats, getItemProgress } from '../../utils/progressStore';
import { MathText } from '../MathText';

interface ConcoursDirectoryViewProps {
  concours: ConcoursId;
  slice: ConcoursCorpusSlice;
  allConcoursItemIds: string[];
  progress: ProgressMap;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onNavigate: (route: AppRoute) => void;
  onOpenFormulaire: (formulaireId: string) => void;
}

export const ConcoursDirectoryView: React.FC<ConcoursDirectoryViewProps> = ({
  concours,
  slice,
  allConcoursItemIds,
  progress,
  darkMode,
  onToggleDarkMode,
  onNavigate,
  onOpenFormulaire,
}) => {
  const meta = CONCOURS_META[concours];
  const [query, setQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState<'all' | AcademicLevel | 'licence-only'>('all');
  const [masteryFilter, setMasteryFilter] = useState<'all' | MasteryStatus | 'bookmarked'>('all');

  const accentText =
    concours === 'capes'
      ? 'text-[#1E3A8A] dark:text-blue-400'
      : 'text-[#0F766E] dark:text-teal-400';

  const accentHoverBorder =
    concours === 'capes'
      ? 'hover:border-[#1E3A8A] dark:hover:border-blue-400'
      : 'hover:border-[#0F766E] dark:hover:border-teal-400';

  const stats = useMemo(
    () => computeProgressStats(progress, allConcoursItemIds),
    [progress, allConcoursItemIds]
  );

  const canonicalDomains = useMemo(
    () => groupChaptersByCanonicalDomain(concours, slice.chapters),
    [concours, slice.chapters]
  );

  const availableLevels = useMemo(
    () =>
      (['L1', 'L2', 'L3', 'Secondaire / Didactique'] as AcademicLevel[]).filter((lvl) =>
        slice.chapters.some((c) => c.level === lvl)
      ),
    [slice.chapters]
  );

  const chapterMetaById = useMemo(() => {
    const map = new Map<
      string,
      {
        methodsCount: number;
        exercisesCount: number;
        demosCount: number;
        oralsCount: number;
        hasRevision: boolean;
        percentMastered: number;
      }
    >();
    for (const ch of slice.chapters) {
      const b = buildChapterBundle(ch, slice, progress);
      map.set(ch.id, {
        methodsCount: b.methods.length,
        exercisesCount: b.exercises.length,
        demosCount: b.demonstrations.length,
        oralsCount: b.oralLessons.length,
        hasRevision: Boolean(b.revision),
        percentMastered: b.stats.percentMastered,
      });
    }
    return map;
  }, [slice, progress]);

  const filteredDomains = useMemo(
    () =>
      filterDirectoryDomains(
        canonicalDomains,
        { query, level: levelFilter, mastery: masteryFilter },
        progress
      ),
    [canonicalDomains, query, levelFilter, masteryFilter, progress]
  );

  const totalVisibleChapters = filteredDomains.reduce((sum, g) => sum + g.chapters.length, 0);
  const hasFilters = Boolean(query.trim()) || levelFilter !== 'all' || masteryFilter !== 'all';

  const transversalLinks: { tab: ConcoursTab; label: string; count: number }[] = [
    { tab: 'oraux', label: 'Oraux & Leçons', count: slice.oralLessons.length },
    { tab: 'demonstrations', label: 'Démonstrations', count: slice.demonstrations.length },
    { tab: 'exercices', label: 'Banque d’exercices', count: slice.exercises.length },
    { tab: 'methodes', label: 'Fiches méthodes', count: slice.methods.length },
    { tab: 'fiches', label: 'Fiches express', count: slice.revisions.length },
  ];

  const scrollToDomain = (domainId: string) => {
    const el = document.getElementById(`domain-${domainId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div
      className="max-w-[1280px] mx-auto px-4 sm:px-6 py-5 sm:py-8 space-y-6 sm:space-y-8"
      data-testid={`concours-directory-${concours}`}
    >
      {/* Breadcrumb */}
      <nav aria-label="Fil d’Ariane" className="text-xs text-zinc-500 dark:text-slate-400">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'home', tab: 'sommaire' })}
              className="hover:text-zinc-900 dark:hover:text-white hover:underline cursor-pointer"
            >
              Accueil
            </button>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="w-3.5 h-3.5" />
          </li>
          <li aria-current="page" className="font-medium text-zinc-900 dark:text-slate-100">
            {meta.shortName}
          </li>
        </ol>
      </nav>

      {/* Concours Directory Header */}
      <section className="space-y-4 pb-5 border-b border-stone-200 dark:border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="space-y-1.5 max-w-3xl">
            <h1 className="font-editorial text-2xl sm:text-3xl lg:text-4xl font-semibold text-zinc-950 dark:text-white tracking-tight leading-tight">
              {meta.fullName}
            </h1>
            <p className="text-sm text-zinc-600 dark:text-slate-300 leading-relaxed">
              Choisissez un chapitre pour accéder à la page d’accueil de la notion (cours complet,
              fiche express, méthodes, exercices corrigés, démonstrations et oraux liés).
            </p>
            <div className="text-xs text-zinc-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums pt-0.5">
              <span>{slice.chapters.length} chapitres</span>
              <span aria-hidden="true">·</span>
              <span>{canonicalDomains.length} grands domaines</span>
              <span aria-hidden="true">·</span>
              <span>
                Progression :{' '}
                <strong className="text-zinc-900 dark:text-slate-100">
                  {stats.maitrise}/{stats.total}
                </strong>{' '}
                ({stats.percentMastered}%)
              </span>
              {stats.aRevoir > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{stats.aRevoir} à revoir</span>
                </>
              )}
              {stats.bookmarked > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{stats.bookmarked} favoris</span>
                </>
              )}
            </div>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
            {ALL_FORMULAIRES[0] && (
              <button
                type="button"
                onClick={() => onOpenFormulaire(ALL_FORMULAIRES[0].id)}
                className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-2 text-xs font-medium rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-[#161D2B] text-[#1E3A8A] dark:text-blue-300 hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                <BookMarked className="w-4 h-4 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
                <span>Formulaires</span>
              </button>
            )}
            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={darkMode ? 'Passer en mode clair' : 'Passer en mode sombre'}
              className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-2 text-xs font-medium rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-[#161D2B] text-zinc-800 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              {darkMode ? (
                <Sun className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              ) : (
                <Moon className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              )}
              <span className="hidden sm:inline">{darkMode ? 'Mode clair' : 'Mode sombre'}</span>
            </button>
          </div>
        </div>

        {/* Transversal Concours Access Strip (Bibm@th-style global entries) */}
        <nav
          aria-label={`Accès transversaux ${meta.shortName}`}
          data-testid="transversal-access-bar"
          className="no-print flex items-center gap-2 overflow-x-auto no-scrollbar pt-1"
        >
          <span className="text-xs font-medium text-zinc-500 dark:text-slate-400 whitespace-nowrap shrink-0 pr-1">
            Accès transversaux :
          </span>
          {transversalLinks.map((item) => (
            <button
              key={item.tab}
              type="button"
              onClick={() => onNavigate({ page: concours, tab: item.tab })}
              className={`min-h-[38px] sm:min-h-0 px-3 py-1.5 text-xs font-medium rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-[#161D2B] text-zinc-800 dark:text-slate-200 ${accentHoverBorder} transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5`}
            >
              <span>{item.label}</span>
              <span className="font-mono text-[11px] tabular-nums text-zinc-400 dark:text-slate-500">
                {item.count}
              </span>
            </button>
          ))}
        </nav>
      </section>

      {/* Search, Level & Mastery Filters + Domain Quick-Jump */}
      <section className="no-print p-4 sm:p-5 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 relative">
            <label htmlFor="directory-search" className="sr-only">
              Filtrer les chapitres par mot-clé
            </label>
            <Search
              className="w-4 h-4 text-zinc-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="directory-search"
              data-testid="directory-search-input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher un thème ou un chapitre (ex. réduction, Fourier, probabilités)…"
              className="w-full min-h-[42px] pl-9 pr-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-900 dark:text-slate-100 placeholder:text-zinc-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#1E3A8A] dark:focus:border-blue-400"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="directory-level-select" className="sr-only">
              Filtrer par niveau
            </label>
            <select
              id="directory-level-select"
              value={levelFilter}
              onChange={(e) =>
                setLevelFilter(e.target.value as 'all' | AcademicLevel | 'licence-only')
              }
              className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-900 dark:text-slate-100"
            >
              <option value="all">Tous les niveaux ({slice.chapters.length})</option>
              {availableLevels.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl === 'Secondaire / Didactique' ? 'Secondaire / Didactique' : `Niveau ${lvl}`}
                </option>
              ))}
              <option value="licence-only">Synthèses Licence L1–L3</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="directory-mastery-select" className="sr-only">
              Filtrer par état d’avancement
            </label>
            <select
              id="directory-mastery-select"
              value={masteryFilter}
              onChange={(e) =>
                setMasteryFilter(e.target.value as 'all' | MasteryStatus | 'bookmarked')
              }
              className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-900 dark:text-slate-100"
            >
              <option value="all">Tout avancement</option>
              <option value="non-vu">Non vus</option>
              <option value="a-revoir">À revoir</option>
              <option value="maitrise">Maîtrisés</option>
              <option value="bookmarked">Favoris</option>
            </select>
          </div>
        </div>

        {/* Domain Quick-Jump Links */}
        {filteredDomains.length > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-100 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
              {filteredDomains.map((dom, idx) => (
                <button
                  key={dom.id}
                  type="button"
                  onClick={() => scrollToDomain(dom.id)}
                  className="text-zinc-600 dark:text-slate-300 hover:text-zinc-950 dark:hover:text-white hover:underline cursor-pointer inline-flex items-baseline gap-1"
                >
                  <span className="font-mono text-[11px] tabular-nums text-zinc-400 dark:text-slate-500">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span>{dom.label}</span>
                  <span className="font-mono text-[11px] tabular-nums text-zinc-400 dark:text-slate-500">
                    ({dom.chapters.length})
                  </span>
                </button>
              ))}
            </div>
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setLevelFilter('all');
                  setMasteryFilter('all');
                }}
                className="text-xs font-medium text-[#1E3A8A] dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap"
              >
                Réinitialiser ({totalVisibleChapters}/{slice.chapters.length})
              </button>
            )}
          </div>
        )}
      </section>

      {/* Canonical Domain Sections (Bibm@th model) */}
      {filteredDomains.length === 0 ? (
        <div className="p-8 sm:p-12 text-center rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] space-y-3">
          <p className="text-sm text-zinc-600 dark:text-slate-300">
            Aucun chapitre ne correspond à votre sélection.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setLevelFilter('all');
              setMasteryFilter('all');
            }}
            className="min-h-[40px] px-4 py-2 text-xs font-medium rounded-lg border border-stone-300 dark:border-slate-700 text-zinc-800 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            Afficher tous les chapitres
          </button>
        </div>
      ) : (
        <div className="space-y-9 sm:space-y-11" data-testid="directory-domains-list">
          {filteredDomains.map((domain, domIdx) => (
            <section
              key={domain.id}
              id={`domain-${domain.id}`}
              aria-labelledby={`domain-heading-${domain.id}`}
              className="scroll-mt-24 space-y-4"
            >
              <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-2.5 border-b border-stone-200 dark:border-slate-800">
                <div className="space-y-1">
                  <div className="text-xs font-mono tabular-nums text-zinc-500 dark:text-slate-400">
                    Domaine {String(domIdx + 1).padStart(2, '0')} · {domain.chapters.length} chapitre
                    {domain.chapters.length > 1 ? 's' : ''}
                  </div>
                  <h2
                    id={`domain-heading-${domain.id}`}
                    className="font-editorial text-xl sm:text-2xl font-semibold text-zinc-950 dark:text-white leading-snug"
                  >
                    {domain.label}
                  </h2>
                  <p className="text-xs sm:text-sm text-zinc-500 dark:text-slate-400 max-w-3xl">
                    {domain.description}
                  </p>
                </div>
              </header>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
                {domain.chapters.map((chapter) => {
                  const counts = chapterMetaById.get(chapter.id);
                  const chProg = getItemProgress(progress, chapter.id);
                  const levelLabel =
                    chapter.level === 'Secondaire / Didactique' ? 'Secondaire' : chapter.level;

                  return (
                    <button
                      key={chapter.id}
                      type="button"
                      data-testid={`directory-chapter-${chapter.id}`}
                      onClick={() =>
                        onNavigate({
                          page: concours,
                          tab: 'sommaire',
                          chapterId: chapter.id,
                          chapterSection: 'accueil',
                        })
                      }
                      className={`group text-left p-4 sm:p-5 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] ${accentHoverBorder} transition-colors flex flex-col justify-between gap-3.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 text-xs text-zinc-500 dark:text-slate-400 tabular-nums">
                          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                            <span className={`font-mono font-semibold ${accentText}`}>
                              {formatChapterCode(chapter)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{levelLabel}</span>
                            {chapter.isLicenceSynthesis && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-medium text-zinc-700 dark:text-slate-300">
                                  Révision Licence
                                </span>
                              </>
                            )}
                          </div>

                          {(chProg.status !== 'non-vu' || chProg.bookmarked) && (
                            <span
                              className={`shrink-0 font-semibold ${
                                chProg.status === 'maitrise'
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : chProg.status === 'a-revoir'
                                    ? 'text-amber-800 dark:text-amber-300'
                                    : accentText
                              }`}
                            >
                              {chProg.status === 'maitrise'
                                ? 'Maîtrisé'
                                : chProg.status === 'a-revoir'
                                  ? 'À revoir'
                                  : 'Favori'}
                            </span>
                          )}
                        </div>

                        <h3 className="font-editorial text-base sm:text-lg font-semibold text-zinc-950 dark:text-white leading-snug group-hover:text-[#1E3A8A] dark:group-hover:text-blue-400 transition-colors">
                          <MathText text={chapter.title} as="span" />
                        </h3>

                        <p className="text-xs sm:text-[13px] text-zinc-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                          <MathText text={chapter.summary} as="span" />
                        </p>
                      </div>

                      <div className="pt-2.5 border-t border-stone-100 dark:border-slate-800 flex items-center justify-between gap-3 text-xs">
                        <div className="text-zinc-500 dark:text-slate-400 tabular-nums truncate">
                          <span>Cours</span>
                          {counts?.hasRevision && <span> · Fiche</span>}
                          {counts && counts.methodsCount > 0 && (
                            <span>
                              {' '}
                              · {counts.methodsCount} méth.
                            </span>
                          )}
                          {counts && counts.exercisesCount > 0 && (
                            <span>
                              {' '}
                              · {counts.exercisesCount} exo{counts.exercisesCount > 1 ? 's' : ''}
                            </span>
                          )}
                          {counts && counts.demosCount > 0 && (
                            <span>
                              {' '}
                              · {counts.demosCount} démo{counts.demosCount > 1 ? 's' : ''}
                            </span>
                          )}
                          {counts && counts.oralsCount > 0 && (
                            <span>
                              {' '}
                              · {counts.oralsCount} ora{counts.oralsCount > 1 ? 'ux' : 'l'}
                            </span>
                          )}
                        </div>

                        <span
                          className={`inline-flex items-center gap-1 font-medium shrink-0 ${accentText}`}
                        >
                          <span>Ouvrir</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
