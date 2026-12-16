import React, { useEffect, useState } from 'react';
import type {
  AppRoute,
  ConcoursId,
  CourseChapter,
  Demonstration,
  ExigibiliteLevel,
  MasteryStatus,
  ProgressMap,
} from '../../types/content';
import { formatChapterCode, formatPlainMathText } from '../../utils/chapterGrouping';
import { getItemProgress } from '../../utils/progressStore';
import { DemonstrationCard } from '../DemonstrationCard';
import type { LatexStudioDoc } from '../LatexStudioModal';
import { ChapterGroupHeader } from './ChapterGroupHeader';

interface DemosTabViewProps {
  concours: ConcoursId;
  accentText: string;
  filteredDemos: Demonstration[];
  groupedDemos: { chapter: CourseChapter; items: Demonstration[] }[];
  demoChapterOptions: { chapter: CourseChapter; count: number }[];
  chapterFilter: string;
  exigFilter: 'all' | ExigibiliteLevel;
  demoQuery: string;
  targetItemId?: string;
  progress: ProgressMap;
  onSetChapterFilter: (val: string) => void;
  onSetExigFilter: (val: 'all' | ExigibiliteLevel) => void;
  onSetDemoQuery: (val: string) => void;
  onResetFilters: () => void;
  onOpenChapterHome: (chapterId: string) => void;
  onOpenRevision: (chapterId: string) => void;
  onOpenCourse: (chapterId: string) => void;
  onSetStatus: (id: string, status: MasteryStatus) => void;
  onToggleBookmark: (id: string) => void;
  onNavigate: (route: AppRoute) => void;
  onOpenLatexStudio: (doc: LatexStudioDoc) => void;
  onExportPdf: (doc: LatexStudioDoc) => void;
}

const INITIAL_BUCKETS = 8;

export const DemosTabView: React.FC<DemosTabViewProps> = ({
  concours,
  accentText,
  filteredDemos,
  groupedDemos,
  demoChapterOptions,
  chapterFilter,
  exigFilter,
  demoQuery,
  targetItemId,
  progress,
  onSetChapterFilter,
  onSetExigFilter,
  onSetDemoQuery,
  onResetFilters,
  onOpenChapterHome,
  onOpenRevision,
  onOpenCourse,
  onSetStatus,
  onToggleBookmark,
  onNavigate,
  onOpenLatexStudio,
  onExportPdf,
}) => {
  const [visibleBuckets, setVisibleBuckets] = useState(INITIAL_BUCKETS);

  const hasActiveFilter =
    Boolean(targetItemId) ||
    chapterFilter !== 'all' ||
    exigFilter !== 'all' ||
    Boolean(demoQuery.trim());

  useEffect(() => {
    setVisibleBuckets(INITIAL_BUCKETS);
  }, [concours]);

  const effectiveVisible = hasActiveFilter ? groupedDemos.length : visibleBuckets;
  const displayedGroups = groupedDemos.slice(0, effectiveVisible);
  const remaining = Math.max(0, groupedDemos.length - effectiveVisible);

  return (
    <div className="space-y-6">
      <div className="no-print p-4 sm:p-5 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] space-y-3.5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-2">
            <label
              htmlFor="concours-demo-chapter"
              className="block text-xs font-medium text-zinc-600 dark:text-slate-400 mb-1"
            >
              Chapitre
            </label>
            <select
              id="concours-demo-chapter"
              value={chapterFilter}
              onChange={(e) => onSetChapterFilter(e.target.value)}
              className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 text-sm rounded-md border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-900 dark:text-slate-100"
            >
              <option value="all">Tous les chapitres ({demoChapterOptions.length})</option>
              {demoChapterOptions.map(({ chapter, count }) => (
                <option key={chapter.id} value={chapter.id}>
                  {formatChapterCode(chapter)} — {formatPlainMathText(chapter.title)} ({count})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="concours-demo-search"
              className="block text-xs font-medium text-zinc-600 dark:text-slate-400 mb-1"
            >
              Recherche
            </label>
            <input
              id="concours-demo-search"
              type="search"
              value={demoQuery}
              onChange={(e) => onSetDemoQuery(e.target.value)}
              placeholder="Filtrer une preuve…"
              className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 text-sm rounded-md border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-900 dark:text-slate-100"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full">
            {(
              [
                ['all', 'Toutes'],
                ['exigible', 'Exigibles'],
                ['classique', 'Développements'],
                ['approfondissement', 'Compléments'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => onSetExigFilter(val)}
                className={`min-h-[36px] sm:min-h-0 px-3 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  exigFilter === val
                    ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-slate-100 dark:text-slate-950 dark:border-slate-100'
                    : 'bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-700 dark:text-slate-300 border-stone-200 dark:border-slate-700'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 text-xs text-zinc-500 dark:text-slate-400 tabular-nums">
            <span>
              {filteredDemos.length} démonstration{filteredDemos.length > 1 ? 's' : ''} ·{' '}
              {groupedDemos.length} chapitre{groupedDemos.length > 1 ? 's' : ''}
            </span>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'demonstrations', tab: 'demonstrations' })}
              className="font-medium text-[#1E3A8A] dark:text-blue-400 hover:underline whitespace-nowrap cursor-pointer"
            >
              Tout voir →
            </button>
          </div>
        </div>
      </div>

      {groupedDemos.length === 0 ? (
        <div className="p-10 text-center rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] space-y-3">
          <p className="text-sm text-zinc-600 dark:text-slate-400">
            Aucune démonstration ne correspond à ces filtres.
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="px-4 py-2 text-xs font-medium rounded-md border border-stone-300 dark:border-slate-700 text-zinc-800 dark:text-slate-200 cursor-pointer"
          >
            Réinitialiser les filtres
          </button>
        </div>
      ) : (
        <div className="space-y-10" data-testid="concours-demos-grouped-by-chapter">
          {displayedGroups.map(({ chapter, items }) => (
            <section key={chapter.id} className="space-y-4">
              <ChapterGroupHeader
                chapter={chapter}
                concours={concours}
                accentText={accentText}
                countLabel={`${items.length} démonstration${items.length > 1 ? 's' : ''}`}
                onOpenChapterHome={onOpenChapterHome}
                onOpenRevision={onOpenRevision}
                onOpenCourse={onOpenCourse}
              />
              <div className="space-y-4">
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

          {remaining > 0 && (
            <div className="no-print flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setVisibleBuckets((v) => v + 10)}
                className="min-h-[44px] px-5 py-2.5 text-sm font-medium rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-[#161D2B] text-zinc-900 dark:text-slate-100 hover:border-[#1E3A8A] dark:hover:border-blue-400 transition-colors cursor-pointer"
              >
                Afficher plus ({remaining} chapitre{remaining > 1 ? 's' : ''} restant{remaining > 1 ? 's' : ''})
              </button>
              <button
                type="button"
                onClick={() => setVisibleBuckets(groupedDemos.length)}
                className="min-h-[44px] px-4 py-2.5 text-xs font-medium rounded-lg text-[#1E3A8A] dark:text-blue-400 hover:underline cursor-pointer"
              >
                Tout afficher
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
