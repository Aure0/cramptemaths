import React, { useEffect, useState } from 'react';
import type {
  AppRoute,
  ConcoursId,
  CourseChapter,
  MasteryStatus,
  MethodSheet,
  ProgressMap,
} from '../../types/content';
import { formatChapterCode, formatPlainMathText } from '../../utils/chapterGrouping';
import { getItemProgress } from '../../utils/progressStore';
import type { LatexStudioDoc } from '../LatexStudioModal';
import { ChapterGroupHeader } from './ChapterGroupHeader';
import { MethodCard } from './MethodCard';

interface MethodsTabViewProps {
  concours: ConcoursId;
  accentText: string;
  methods: MethodSheet[];
  filteredMethods: MethodSheet[];
  groupedMethods: { chapter: CourseChapter; items: MethodSheet[] }[];
  methodChapterOptions: { chapter: CourseChapter; count: number }[];
  chapterFilter: string;
  domainFilter: string;
  targetItemId?: string;
  progress: ProgressMap;
  onSetChapterFilter: (val: string) => void;
  onSetDomainFilter: (val: string) => void;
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

export const MethodsTabView: React.FC<MethodsTabViewProps> = ({
  concours,
  accentText,
  methods,
  filteredMethods,
  groupedMethods,
  methodChapterOptions,
  chapterFilter,
  domainFilter,
  targetItemId,
  progress,
  onSetChapterFilter,
  onSetDomainFilter,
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
    Boolean(targetItemId) || chapterFilter !== 'all' || domainFilter !== 'all';

  useEffect(() => {
    setVisibleBuckets(INITIAL_BUCKETS);
  }, [concours]);

  const effectiveVisible = hasActiveFilter ? groupedMethods.length : visibleBuckets;
  const displayedGroups = groupedMethods.slice(0, effectiveVisible);
  const remaining = Math.max(0, groupedMethods.length - effectiveVisible);

  return (
    <div className="space-y-6">
      <div className="no-print p-4 sm:p-5 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] space-y-3.5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-2">
            <label
              htmlFor="method-chapter-filter"
              className="block text-xs font-medium text-zinc-600 dark:text-slate-400 mb-1"
            >
              Chapitre
            </label>
            <select
              id="method-chapter-filter"
              value={chapterFilter}
              onChange={(e) => onSetChapterFilter(e.target.value)}
              className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 text-sm rounded-md border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-900 dark:text-slate-100"
            >
              <option value="all">Tous les chapitres ({methodChapterOptions.length})</option>
              {methodChapterOptions.map(({ chapter, count }) => (
                <option key={chapter.id} value={chapter.id}>
                  {formatChapterCode(chapter)} — {formatPlainMathText(chapter.title)} ({count})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="method-domain-filter"
              className="block text-xs font-medium text-zinc-600 dark:text-slate-400 mb-1"
            >
              Domaine
            </label>
            <select
              id="method-domain-filter"
              value={domainFilter}
              onChange={(e) => onSetDomainFilter(e.target.value)}
              className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 text-sm rounded-md border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-900 dark:text-slate-100"
            >
              <option value="all">Tous les domaines</option>
              {Array.from(new Set(methods.map((m) => m.domain))).map((dom) => (
                <option key={dom} value={dom}>
                  {dom}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="text-xs text-zinc-500 dark:text-slate-400 tabular-nums">
          {filteredMethods.length} méthode{filteredMethods.length > 1 ? 's' : ''} ·{' '}
          {groupedMethods.length} chapitre{groupedMethods.length > 1 ? 's' : ''}
        </div>
      </div>

      {groupedMethods.length === 0 ? (
        <div className="p-8 sm:p-10 text-center rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] space-y-3">
          <p className="text-sm text-zinc-600 dark:text-slate-400">
            Aucune fiche méthode ne correspond à ces filtres.
          </p>
          <button
            type="button"
            onClick={() => {
              onSetChapterFilter('all');
              onSetDomainFilter('all');
            }}
            className="min-h-[40px] px-4 py-2 text-xs font-medium rounded-md border border-stone-300 dark:border-slate-700 text-zinc-800 dark:text-slate-200 cursor-pointer"
          >
            Réinitialiser les filtres
          </button>
        </div>
      ) : (
        <div className="space-y-8 sm:space-y-10" data-testid="methods-grouped-by-chapter">
          {displayedGroups.map(({ chapter, items }) => (
            <section key={chapter.id} className="space-y-4">
              <ChapterGroupHeader
                chapter={chapter}
                concours={concours}
                accentText={accentText}
                countLabel={`${items.length} méthode${items.length > 1 ? 's' : ''}`}
                onOpenChapterHome={onOpenChapterHome}
                onOpenRevision={onOpenRevision}
                onOpenCourse={onOpenCourse}
              />

              <div className="space-y-4 sm:space-y-5">
                {items.map((method) => (
                  <MethodCard
                    key={method.id}
                    method={method}
                    accentText={accentText}
                    progress={getItemProgress(progress, method.id)}
                    highlighted={targetItemId === method.id}
                    onSetStatus={onSetStatus}
                    onToggleBookmark={onToggleBookmark}
                    onNavigate={onNavigate}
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
                Afficher plus ({remaining} chapitre{remaining > 1 ? 's' : ''} restant
                {remaining > 1 ? 's' : ''})
              </button>
              <button
                type="button"
                onClick={() => setVisibleBuckets(groupedMethods.length)}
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
