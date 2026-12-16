import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Moon, Sun } from 'lucide-react';
import { ALL_CHAPTERS, ALL_DEMONSTRATIONS } from '../data/corpus';
import type {
  AppRoute,
  ConcoursId,
  ExigibiliteLevel,
  MasteryStatus,
  ProgressMap,
} from '../types/content';
import {
  formatChapterCode,
  formatPlainMathText,
  getDemoChapterIds,
  groupDemonstrationsByChapter,
} from '../utils/chapterGrouping';
import { computeProgressStats, getItemProgress } from '../utils/progressStore';
import { filterDemonstrations } from '../utils/searchAndFilter';
import { DemonstrationCard } from './DemonstrationCard';
import type { LatexStudioDoc } from './LatexStudioModal';
import { MathText } from './MathText';

interface DemonstrationsArchiveViewProps {
  targetItemId?: string;
  progress: ProgressMap;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onSetStatus: (id: string, status: MasteryStatus) => void;
  onToggleBookmark: (id: string) => void;
  onNavigate: (route: AppRoute) => void;
  onOpenLatexStudio: (doc: LatexStudioDoc) => void;
  onExportPdf: (doc: LatexStudioDoc) => void;
}

export const DemonstrationsArchiveView: React.FC<DemonstrationsArchiveViewProps> = ({
  targetItemId,
  progress,
  darkMode,
  onToggleDarkMode,
  onSetStatus,
  onToggleBookmark,
  onNavigate,
  onOpenLatexStudio,
  onExportPdf,
}) => {
  const [concoursFilter, setConcoursFilter] = useState<'all' | ConcoursId>('all');
  const [chapterFilter, setChapterFilter] = useState<string>('all');
  const [exigFilter, setExigFilter] = useState<'all' | ExigibiliteLevel>('all');
  const [domainFilter, setDomainFilter] = useState<string>('all');
  const [groupMode, setGroupMode] = useState<'chapter' | 'domain'>('chapter');
  const [query, setQuery] = useState('');
  const [visibleChapterGroups, setVisibleChapterGroups] = useState(8);

  useEffect(() => {
    if (!targetItemId) return;
    setConcoursFilter('all');
    setChapterFilter('all');
    setExigFilter('all');
    setDomainFilter('all');
    setQuery('');
    setVisibleChapterGroups(Number.MAX_SAFE_INTEGER);
    const timer = window.setTimeout(() => {
      const el = document.getElementById(`item-${targetItemId}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
    return () => window.clearTimeout(timer);
  }, [targetItemId]);

  useEffect(() => {
    setChapterFilter('all');
  }, [concoursFilter]);

  const domains = useMemo(
    () => Array.from(new Set(ALL_DEMONSTRATIONS.map((d) => d.domain))).sort((a, b) => a.localeCompare(b, 'fr')),
    []
  );

  const preferredConcours = concoursFilter === 'all' ? undefined : concoursFilter;

  const baseFiltered = useMemo(
    () =>
      filterDemonstrations(ALL_DEMONSTRATIONS, {
        concours: concoursFilter,
        exigibilite: exigFilter,
        domain: domainFilter,
        query,
      }),
    [concoursFilter, exigFilter, domainFilter, query]
  );

  const chapterOptions = useMemo(() => {
    const scopeDemos =
      concoursFilter === 'all'
        ? ALL_DEMONSTRATIONS
        : ALL_DEMONSTRATIONS.filter((d) => d.concours.includes(concoursFilter));
    const grouped = groupDemonstrationsByChapter(scopeDemos, ALL_CHAPTERS, preferredConcours);
    return grouped.map((b) => ({ chapter: b.chapter, count: b.items.length }));
  }, [concoursFilter, preferredConcours]);

  const filtered = useMemo(() => {
    if (chapterFilter === 'all') return baseFiltered;
    return baseFiltered.filter((d) =>
      getDemoChapterIds(d, ALL_CHAPTERS, preferredConcours).includes(chapterFilter)
    );
  }, [baseFiltered, chapterFilter, preferredConcours]);

  const groupedByChapter = useMemo(
    () => groupDemonstrationsByChapter(filtered, ALL_CHAPTERS, preferredConcours),
    [filtered, preferredConcours]
  );

  const groupedByDomain = useMemo(() => {
    const map = new Map<string, typeof filtered>();
    for (const d of filtered) {
      const list = map.get(d.domain) || [];
      list.push(d);
      map.set(d.domain, list);
    }
    return Array.from(map.entries()).map(([domain, items]) => ({ domain, items }));
  }, [filtered]);

  const hasActiveFilter =
    Boolean(targetItemId) ||
    concoursFilter !== 'all' ||
    chapterFilter !== 'all' ||
    exigFilter !== 'all' ||
    domainFilter !== 'all' ||
    Boolean(query.trim());

  const effectiveVisibleChapterGroups = hasActiveFilter
    ? groupedByChapter.length
    : visibleChapterGroups;
  const displayedChapterGroups = groupedByChapter.slice(0, effectiveVisibleChapterGroups);
  const remainingChapterGroups = Math.max(
    0,
    groupedByChapter.length - effectiveVisibleChapterGroups
  );

  const stats = useMemo(
    () =>
      computeProgressStats(
        progress,
        ALL_DEMONSTRATIONS.map((d) => d.id)
      ),
    [progress]
  );

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6 sm:py-9 space-y-6 sm:space-y-8">
      <section className="space-y-3 pb-5 border-b border-stone-200 dark:border-slate-800">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h1 className="font-editorial text-2xl sm:text-3xl lg:text-4xl font-semibold text-zinc-950 dark:text-white tracking-tight">
              Démonstrations par chapitre
            </h1>
            <p className="text-xs sm:text-sm text-zinc-500 dark:text-slate-400 tabular-nums">
              {ALL_DEMONSTRATIONS.length} démonstrations · Maîtrisées :{' '}
              <strong className="text-zinc-900 dark:text-slate-100">
                {stats.maitrise}/{stats.total}
              </strong>
            </p>
          </div>

          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label={darkMode ? 'Passer en mode clair' : 'Passer en mode sombre'}
            className="no-print inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-2 text-xs font-medium rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-[#161D2B] text-zinc-800 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            <span className="hidden sm:inline">{darkMode ? 'Mode clair' : 'Mode sombre'}</span>
          </button>
        </div>
      </section>

      {/* Filter Bar */}
      <section className="no-print p-4 sm:p-5 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] space-y-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label htmlFor="demo-concours" className="block text-xs font-medium text-zinc-600 dark:text-slate-400 mb-1">
              Concours
            </label>
            <select
              id="demo-concours"
              value={concoursFilter}
              onChange={(e) => setConcoursFilter(e.target.value as 'all' | ConcoursId)}
              className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 text-sm rounded-lg sm:rounded-md border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-900 dark:text-slate-100"
            >
              <option value="all">CAPES & Agrégation</option>
              <option value="capes">CAPES Externe</option>
              <option value="agreg">Agrégation Interne</option>
            </select>
          </div>

          <div className="sm:col-span-2 lg:col-span-2">
            <label htmlFor="demo-chapter" className="block text-xs font-medium text-zinc-600 dark:text-slate-400 mb-1">
              Chapitre
            </label>
            <select
              id="demo-chapter"
              value={chapterFilter}
              onChange={(e) => setChapterFilter(e.target.value)}
              className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 text-sm rounded-lg sm:rounded-md border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-900 dark:text-slate-100"
            >
              <option value="all">Tous les chapitres ({chapterOptions.length})</option>
              {chapterOptions.map(({ chapter, count }) => (
                <option key={chapter.id} value={chapter.id}>
                  {chapter.concours === 'capes' ? 'CAPES' : 'Agrég'} · {formatChapterCode(chapter)} —{' '}
                  {formatPlainMathText(chapter.title)} ({count})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="demo-exig" className="block text-xs font-medium text-zinc-600 dark:text-slate-400 mb-1">
              Catégorie
            </label>
            <select
              id="demo-exig"
              value={exigFilter}
              onChange={(e) => setExigFilter(e.target.value as 'all' | ExigibiliteLevel)}
              className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 text-sm rounded-lg sm:rounded-md border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-900 dark:text-slate-100"
            >
              <option value="all">Toutes</option>
              <option value="exigible">Exigible</option>
              <option value="classique">Développement</option>
              <option value="approfondissement">Complément</option>
            </select>
          </div>

          <div>
            <label htmlFor="demo-domain" className="block text-xs font-medium text-zinc-600 dark:text-slate-400 mb-1">
              Domaine
            </label>
            <select
              id="demo-domain"
              value={domainFilter}
              onChange={(e) => setDomainFilter(e.target.value)}
              className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 text-sm rounded-lg sm:rounded-md border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-900 dark:text-slate-100"
            >
              <option value="all">Tous les domaines</option>
              {domains.map((dom) => (
                <option key={dom} value={dom}>
                  {dom}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div className="flex-1">
            <label htmlFor="demo-search" className="sr-only">
              Recherche texte
            </label>
            <input
              id="demo-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filtrer par théorème, auteur ou leçon…"
              className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 text-sm rounded-lg sm:rounded-md border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-900 dark:text-slate-100"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3">
            <div className="inline-flex items-center rounded-lg border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setGroupMode('chapter')}
                className={`min-h-[36px] sm:min-h-0 px-3 py-1.5 sm:py-1 rounded-md font-medium transition-colors cursor-pointer ${
                  groupMode === 'chapter'
                    ? 'bg-zinc-900 text-white dark:bg-slate-100 dark:text-slate-950'
                    : 'text-zinc-600 dark:text-slate-400'
                }`}
              >
                Par chapitre
              </button>
              <button
                type="button"
                onClick={() => setGroupMode('domain')}
                className={`min-h-[36px] sm:min-h-0 px-3 py-1.5 sm:py-1 rounded-md font-medium transition-colors cursor-pointer ${
                  groupMode === 'domain'
                    ? 'bg-zinc-900 text-white dark:bg-slate-100 dark:text-slate-950'
                    : 'text-zinc-600 dark:text-slate-400'
                }`}
              >
                Par domaine
              </button>
            </div>

            <div className="text-xs text-zinc-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
              {filtered.length} résultat{filtered.length > 1 ? 's' : ''}
            </div>
          </div>
        </div>
      </section>

      {filtered.length === 0 ? (
        <div className="p-8 sm:p-10 text-center rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] space-y-3">
          <p className="text-sm text-zinc-600 dark:text-slate-400">
            Aucune démonstration ne correspond à votre sélection.
          </p>
          <button
            type="button"
            onClick={() => {
              setConcoursFilter('all');
              setChapterFilter('all');
              setExigFilter('all');
              setDomainFilter('all');
              setQuery('');
            }}
            className="min-h-[44px] sm:min-h-0 px-4 py-2 text-xs font-medium rounded-lg border border-stone-300 dark:border-slate-700 text-zinc-800 dark:text-slate-200 cursor-pointer"
          >
            Réinitialiser les filtres
          </button>
        </div>
      ) : groupMode === 'chapter' ? (
        <div className="space-y-8 sm:space-y-10" data-testid="demos-grouped-by-chapter">
          {displayedChapterGroups.map(({ chapter, items }) => (
            <section key={chapter.id} className="space-y-3.5 sm:space-y-4">
              <header className="px-4 sm:px-5 py-3 sm:py-3.5 rounded-lg border border-stone-200 dark:border-slate-800 bg-[#F4F3EE] dark:bg-[#141B29] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="space-y-0.5 min-w-0">
                  <div className="text-xs text-zinc-500 dark:text-slate-400 flex flex-wrap items-center gap-1.5 sm:gap-2 tabular-nums">
                    <span
                      className={`font-semibold ${
                        chapter.concours === 'capes'
                          ? 'text-[#1E3A8A] dark:text-blue-400'
                          : 'text-[#0F766E] dark:text-teal-400'
                      }`}
                    >
                      {chapter.concours === 'capes' ? 'CAPES' : 'Agrégation'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{formatChapterCode(chapter)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{items.length}</span>
                  </div>
                  <h2 className="font-editorial text-lg sm:text-xl font-semibold text-zinc-950 dark:text-white leading-snug">
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate({
                          page: chapter.concours,
                          tab: 'sommaire',
                          chapterId: chapter.id,
                          chapterSection: 'accueil',
                        })
                      }
                      className="text-left hover:text-[#1E3A8A] dark:hover:text-blue-400 hover:underline cursor-pointer"
                    >
                      <MathText text={chapter.title} as="span" />
                    </button>
                  </h2>
                </div>

                <div className="no-print flex items-center gap-4 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate({
                        page: chapter.concours,
                        tab: 'sommaire',
                        chapterId: chapter.id,
                        chapterSection: 'accueil',
                      })
                    }
                    className="min-h-[36px] sm:min-h-0 text-xs font-medium text-zinc-700 dark:text-slate-300 hover:text-zinc-950 dark:hover:text-white hover:underline cursor-pointer"
                  >
                    Accueil notion
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate({
                        page: chapter.concours,
                        tab: 'fiches',
                        chapterId: chapter.id,
                        chapterSection: 'fiche',
                      })
                    }
                    className="min-h-[36px] sm:min-h-0 text-xs font-medium text-zinc-700 dark:text-slate-300 hover:text-zinc-950 dark:hover:text-white hover:underline cursor-pointer"
                  >
                    Fiche
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate({
                        page: chapter.concours,
                        tab: 'cours',
                        chapterId: chapter.id,
                        chapterSection: 'cours',
                      })
                    }
                    className="min-h-[36px] sm:min-h-0 inline-flex items-center gap-1 text-xs font-medium text-[#1E3A8A] dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    <span>Cours</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </header>

              <div className="space-y-3.5 sm:space-y-4">
                {items.map((demo) => (
                  <DemonstrationCard
                    key={demo.id}
                    demo={demo}
                    progress={getItemProgress(progress, demo.id)}
                    defaultExpanded={targetItemId === demo.id}
                    highlighted={targetItemId === demo.id}
                    onSetStatus={onSetStatus}
                    onToggleBookmark={onToggleBookmark}
                    onOpenLatexStudio={onOpenLatexStudio}
                    onExportPdf={onExportPdf}
                  />
                ))}
              </div>
            </section>
          ))}

          {remainingChapterGroups > 0 && (
            <div className="no-print flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                data-testid="demos-load-more"
                onClick={() => setVisibleChapterGroups((v) => v + 10)}
                className="min-h-[44px] px-5 py-2.5 text-sm font-medium rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-[#161D2B] text-zinc-900 dark:text-slate-100 hover:border-[#1E3A8A] dark:hover:border-blue-400 transition-colors cursor-pointer"
              >
                Afficher plus ({remainingChapterGroups} chapitre
                {remainingChapterGroups > 1 ? 's' : ''} restant
                {remainingChapterGroups > 1 ? 's' : ''})
              </button>
              <button
                type="button"
                onClick={() => setVisibleChapterGroups(groupedByChapter.length)}
                className="min-h-[44px] px-4 py-2.5 text-xs font-medium rounded-lg text-[#1E3A8A] dark:text-blue-400 hover:underline cursor-pointer"
              >
                Tout afficher ({groupedByChapter.length})
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-8 sm:space-y-10">
          {groupedByDomain.map(({ domain, items }) => (
            <section key={domain} className="space-y-3.5 sm:space-y-4">
              <header className="px-4 sm:px-5 py-3 rounded-lg border border-stone-200 dark:border-slate-800 bg-[#F4F3EE] dark:bg-[#141B29] flex items-center justify-between gap-3">
                <h2 className="font-editorial text-lg sm:text-xl font-semibold text-zinc-950 dark:text-white">
                  {domain}
                </h2>
                <span className="text-xs font-mono tabular-nums text-zinc-500 dark:text-slate-400">
                  {items.length}
                </span>
              </header>

              <div className="space-y-3.5 sm:space-y-4">
                {items.map((demo) => (
                  <DemonstrationCard
                    key={demo.id}
                    demo={demo}
                    progress={getItemProgress(progress, demo.id)}
                    defaultExpanded={targetItemId === demo.id}
                    highlighted={targetItemId === demo.id}
                    onSetStatus={onSetStatus}
                    onToggleBookmark={onToggleBookmark}
                    onOpenLatexStudio={onOpenLatexStudio}
                    onExportPdf={onExportPdf}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
