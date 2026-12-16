import React, { useEffect, useState } from 'react';
import type {
  AppRoute,
  ConcoursId,
  CourseChapter,
  DifficultyLevel,
  Exercise,
  MasteryStatus,
  ProgressMap,
} from '../../types/content';
import { formatChapterCode, formatPlainMathText } from '../../utils/chapterGrouping';
import { getItemProgress } from '../../utils/progressStore';
import { ExerciseCard } from '../ExerciseCard';
import type { LatexStudioDoc } from '../LatexStudioModal';
import { ChapterGroupHeader } from './ChapterGroupHeader';

interface ExercisesTabViewProps {
  concours: ConcoursId;
  accentText: string;
  filteredExercises: Exercise[];
  groupedExercises: { chapter: CourseChapter; items: Exercise[] }[];
  exerciseChapterOptions: { chapter: CourseChapter; count: number }[];
  chapterFilter: string;
  difficultyFilter: DifficultyLevel | 'all';
  examTypeFilter: 'all' | 'Écrit' | 'Oral' | 'Écrit & Oral';
  masteryFilter: 'all' | MasteryStatus | 'bookmarked';
  exerciseQuery: string;
  targetItemId?: string;
  progress: ProgressMap;
  onSetChapterFilter: (val: string) => void;
  onSetDifficultyFilter: (val: DifficultyLevel | 'all') => void;
  onSetExamTypeFilter: (val: 'all' | 'Écrit' | 'Oral' | 'Écrit & Oral') => void;
  onSetMasteryFilter: (val: 'all' | MasteryStatus | 'bookmarked') => void;
  onSetExerciseQuery: (val: string) => void;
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

export const ExercisesTabView: React.FC<ExercisesTabViewProps> = ({
  concours,
  accentText,
  filteredExercises,
  groupedExercises,
  exerciseChapterOptions,
  chapterFilter,
  difficultyFilter,
  examTypeFilter,
  masteryFilter,
  exerciseQuery,
  targetItemId,
  progress,
  onSetChapterFilter,
  onSetDifficultyFilter,
  onSetExamTypeFilter,
  onSetMasteryFilter,
  onSetExerciseQuery,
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
    difficultyFilter !== 'all' ||
    examTypeFilter !== 'all' ||
    masteryFilter !== 'all' ||
    Boolean(exerciseQuery.trim());

  useEffect(() => {
    setVisibleBuckets(INITIAL_BUCKETS);
  }, [concours]);

  const effectiveVisible = hasActiveFilter ? groupedExercises.length : visibleBuckets;
  const displayedGroups = groupedExercises.slice(0, effectiveVisible);
  const remaining = Math.max(0, groupedExercises.length - effectiveVisible);

  return (
    <div className="space-y-6">
      {/* Multi-criteria filter toolbar */}
      <div className="no-print p-4 sm:p-5 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] space-y-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="sm:col-span-2 lg:col-span-2">
            <label
              htmlFor="ex-chapter"
              className="block text-xs font-medium text-zinc-600 dark:text-slate-400 mb-1"
            >
              Chapitre
            </label>
            <select
              id="ex-chapter"
              value={chapterFilter}
              onChange={(e) => onSetChapterFilter(e.target.value)}
              className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 text-sm rounded-md border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-900 dark:text-slate-100"
            >
              <option value="all">Tous les chapitres ({exerciseChapterOptions.length})</option>
              {exerciseChapterOptions.map(({ chapter, count }) => (
                <option key={chapter.id} value={chapter.id}>
                  {formatChapterCode(chapter)} — {formatPlainMathText(chapter.title)} ({count})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="ex-diff"
              className="block text-xs font-medium text-zinc-600 dark:text-slate-400 mb-1"
            >
              Difficulté
            </label>
            <select
              id="ex-diff"
              value={difficultyFilter}
              onChange={(e) =>
                onSetDifficultyFilter(
                  e.target.value === 'all' ? 'all' : (Number(e.target.value) as DifficultyLevel)
                )
              }
              className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 text-sm rounded-md border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-900 dark:text-slate-100"
            >
              <option value="all">Tous les niveaux</option>
              <option value="1">Niveau 1</option>
              <option value="2">Niveau 2</option>
              <option value="3">Niveau 3</option>
              <option value="4">Niveau 4</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="ex-type"
              className="block text-xs font-medium text-zinc-600 dark:text-slate-400 mb-1"
            >
              Épreuve
            </label>
            <select
              id="ex-type"
              value={examTypeFilter}
              onChange={(e) =>
                onSetExamTypeFilter(e.target.value as 'all' | 'Écrit' | 'Oral' | 'Écrit & Oral')
              }
              className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 text-sm rounded-md border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-900 dark:text-slate-100"
            >
              <option value="all">Écrit & Oral</option>
              <option value="Écrit">Écrit</option>
              <option value="Oral">Oral</option>
              <option value="Écrit & Oral">Mixte</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="ex-mastery"
              className="block text-xs font-medium text-zinc-600 dark:text-slate-400 mb-1"
            >
              Avancement
            </label>
            <select
              id="ex-mastery"
              value={masteryFilter}
              onChange={(e) =>
                onSetMasteryFilter(e.target.value as 'all' | MasteryStatus | 'bookmarked')
              }
              className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 text-sm rounded-md border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-900 dark:text-slate-100"
            >
              <option value="all">Tous</option>
              <option value="non-vu">Non faits</option>
              <option value="a-revoir">À revoir</option>
              <option value="maitrise">Maîtrisés</option>
              <option value="bookmarked">Favoris</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex-1 min-w-0 w-full sm:w-auto">
            <label htmlFor="ex-search" className="sr-only">
              Filtrer les exercices par mot-clé
            </label>
            <input
              id="ex-search"
              type="search"
              value={exerciseQuery}
              onChange={(e) => onSetExerciseQuery(e.target.value)}
              placeholder="Filtrer par mot-clé…"
              className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 text-sm rounded-md border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-900 dark:text-slate-100"
            />
          </div>
          <div className="text-xs text-zinc-500 dark:text-slate-400 tabular-nums">
            {filteredExercises.length} exercice{filteredExercises.length > 1 ? 's' : ''} ·{' '}
            {groupedExercises.length} chapitre{groupedExercises.length > 1 ? 's' : ''}
          </div>
        </div>
      </div>

      {groupedExercises.length === 0 ? (
        <div className="p-10 text-center rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] space-y-3">
          <p className="text-sm text-zinc-600 dark:text-slate-400">
            Aucun exercice ne correspond à ces filtres.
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
        <div className="space-y-10" data-testid="exercises-grouped-by-chapter">
          {displayedGroups.map(({ chapter, items }) => (
            <section key={chapter.id} className="space-y-4">
              <ChapterGroupHeader
                chapter={chapter}
                concours={concours}
                accentText={accentText}
                countLabel={`${items.length} exercice${items.length > 1 ? 's' : ''}`}
                onOpenChapterHome={onOpenChapterHome}
                onOpenRevision={onOpenRevision}
                onOpenCourse={onOpenCourse}
              />
              <div className="space-y-4">
                {items.map((ex) => (
                  <ExerciseCard
                    key={ex.id}
                    exercise={ex}
                    progress={getItemProgress(progress, ex.id)}
                    highlighted={targetItemId === ex.id}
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
                Afficher plus ({remaining} chapitre{remaining > 1 ? 's' : ''} restant{remaining > 1 ? 's' : ''})
              </button>
              <button
                type="button"
                onClick={() => setVisibleBuckets(groupedExercises.length)}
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
