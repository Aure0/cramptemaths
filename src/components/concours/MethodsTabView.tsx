import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { getExerciseById } from '../../data/corpus';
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
import { MathText } from '../MathText';
import { ProgressControls } from '../ProgressControls';
import { ChapterGroupHeader } from './ChapterGroupHeader';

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
                onOpenRevision={onOpenRevision}
                onOpenCourse={onOpenCourse}
              />

              <div className="space-y-4 sm:space-y-5">
                {items.map((method) => {
                  const linkedExercises = method.linkedExerciseIds
                    .map((id) => getExerciseById(id))
                    .filter((e): e is NonNullable<typeof e> => Boolean(e));

                  return (
                    <article
                      key={method.id}
                      id={`item-${method.id}`}
                      data-testid={`method-${method.id}`}
                      className={`scroll-mt-20 p-4 sm:p-7 rounded-xl border bg-white dark:bg-[#161D2B] space-y-5 ${
                        targetItemId === method.id
                          ? 'border-[#1E3A8A] dark:border-blue-400 ring-2 ring-[#1E3A8A]/15'
                          : 'border-stone-200 dark:border-slate-800'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4 pb-4 border-b border-stone-200 dark:border-slate-800">
                        <div className="space-y-1.5 max-w-3xl">
                          <div className="text-xs text-zinc-500 dark:text-slate-400">
                            <span className={`font-semibold ${accentText}`}>Méthode</span>
                            <span aria-hidden="true"> · </span>
                            <span>{method.domain}</span>
                          </div>
                          <h3 className="font-editorial text-xl sm:text-2xl font-semibold text-zinc-950 dark:text-white leading-snug">
                            <MathText text={method.title} as="span" />
                          </h3>
                          <p className="text-sm text-zinc-600 dark:text-slate-300">
                            <strong className="font-medium text-zinc-900 dark:text-slate-100">
                              Quand l’utiliser :{' '}
                            </strong>
                            <MathText text={method.whenToUse} as="span" />
                          </p>
                        </div>

                        <ProgressControls
                          itemId={method.id}
                          itemTitle={method.title}
                          progress={getItemProgress(progress, method.id)}
                          onSetStatus={onSetStatus}
                          onToggleBookmark={onToggleBookmark}
                          onOpenLatex={
                            method.latexSource
                              ? () =>
                                  onOpenLatexStudio({
                                    title: method.title,
                                    source: method.latexSource!,
                                    latexPath: method.latexPath,
                                  })
                              : undefined
                          }
                          onExportPdf={
                            method.latexSource
                              ? () =>
                                  onExportPdf({
                                    title: method.title,
                                    source: method.latexSource!,
                                    latexPath: method.latexPath,
                                  })
                              : undefined
                          }
                        />
                      </div>

                      <div className="space-y-2.5 max-w-prose">
                        <h4 className="text-xs font-semibold uppercase tracking-wide text-zinc-600 dark:text-slate-400">
                          Démarche étape par étape
                        </h4>
                        <ol className="space-y-2 text-sm sm:text-[15px] leading-relaxed text-zinc-800 dark:text-slate-200 list-decimal pl-5">
                          {method.steps.map((step, idx) => (
                            <li key={idx}>
                              <MathText text={step} as="span" />
                            </li>
                          ))}
                        </ol>
                      </div>

                      <div className="rounded-lg border border-stone-200 dark:border-slate-700 overflow-hidden">
                        <div className="px-3.5 sm:px-4 py-2 bg-[#EEF3FB] dark:bg-[#16233B] border-b border-[#D5E1F3] dark:border-blue-900/50 text-xs font-semibold uppercase tracking-wide text-[#1E3A8A] dark:text-blue-300">
                          Exercice type résolu
                        </div>
                        <div className="p-3.5 sm:p-5 bg-[#FCFCFA] dark:bg-[#0F141E] space-y-3 overflow-x-auto">
                          <div className="text-sm sm:text-[15px] font-medium text-zinc-900 dark:text-slate-100">
                            <MathText text={method.workedExample.statement} />
                          </div>
                          <div className="pt-3 border-t border-stone-200 dark:border-slate-800 text-sm sm:text-[15px] leading-relaxed text-zinc-700 dark:text-slate-300">
                            <MathText text={method.workedExample.solution} />
                          </div>
                        </div>
                      </div>

                      {method.pitfalls.length > 0 && (
                        <div className="rounded-lg border border-amber-200/90 dark:border-amber-900/50 overflow-hidden">
                          <div className="px-3.5 sm:px-4 py-2 bg-[#FBF5E6] dark:bg-[#261F14] border-b border-amber-200/80 dark:border-amber-900/50 text-xs font-semibold uppercase tracking-wide text-amber-900 dark:text-amber-300">
                            Erreurs fréquentes à éviter
                          </div>
                          <ul className="p-3.5 sm:p-4 bg-[#FFFEFA] dark:bg-[#171614] space-y-1.5 text-sm text-zinc-700 dark:text-slate-300 list-disc pl-7 sm:pl-8">
                            {method.pitfalls.map((p, idx) => (
                              <li key={idx}>
                                <MathText text={p} as="span" />
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {linkedExercises.length > 0 && (
                        <div className="no-print flex flex-wrap items-center gap-2 pt-3 border-t border-stone-200 dark:border-slate-800">
                          <span className="text-xs font-semibold text-zinc-600 dark:text-slate-400">
                            S’entraîner :
                          </span>
                          {linkedExercises.map((ex) => (
                            <button
                              key={ex.id}
                              type="button"
                              onClick={() =>
                                onNavigate({
                                  page: ex.concours,
                                  tab: 'exercices',
                                  itemId: ex.id,
                                })
                              }
                              className="inline-flex items-center gap-1.5 min-h-[38px] sm:min-h-0 px-3 py-1.5 text-xs font-medium rounded-md bg-[#1E3A8A] text-white hover:bg-[#172D6B] dark:bg-blue-500 dark:text-slate-950 dark:hover:bg-blue-400 transition-colors cursor-pointer"
                            >
                              <span>
                                <MathText text={ex.title} as="span" /> (Niv. {ex.difficulty})
                              </span>
                              <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            </button>
                          ))}
                        </div>
                      )}
                    </article>
                  );
                })}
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
