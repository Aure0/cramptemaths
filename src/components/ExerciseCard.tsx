import React, { useState } from 'react';
import { ArrowRight, ChevronDown, ChevronUp, Lightbulb } from 'lucide-react';
import type { AppRoute, Exercise, ItemProgress, MasteryStatus } from '../types/content';
import { getMethodById } from '../data/corpus';
import { MathText } from './MathText';
import { ProgressControls } from './ProgressControls';
import type { LatexStudioDoc } from './LatexStudioModal';

interface ExerciseCardProps {
  exercise: Exercise;
  progress: ItemProgress;
  highlighted?: boolean;
  onSetStatus: (id: string, status: MasteryStatus) => void;
  onToggleBookmark: (id: string) => void;
  onNavigate: (route: AppRoute) => void;
  onOpenLatexStudio: (doc: LatexStudioDoc) => void;
  onExportPdf: (doc: LatexStudioDoc) => void;
}

const DIFFICULTY_LABELS: Record<Exercise['difficulty'], string> = {
  1: 'Niveau 1',
  2: 'Niveau 2',
  3: 'Niveau 3',
  4: 'Niveau 4',
};

export const ExerciseCard: React.FC<ExerciseCardProps> = ({
  exercise,
  progress,
  highlighted = false,
  onSetStatus,
  onToggleBookmark,
  onNavigate,
  onOpenLatexStudio,
  onExportPdf,
}) => {
  const [revealedHints, setRevealedHints] = useState(0);
  const [showSolution, setShowSolution] = useState(false);

  const totalHints = exercise.hints.length;
  const relatedMethods = exercise.relatedMethodIds
    .map((id) => getMethodById(id))
    .filter((m): m is NonNullable<typeof m> => Boolean(m));

  return (
    <article
      id={`item-${exercise.id}`}
      data-testid={`exercise-${exercise.id}`}
      className={`scroll-mt-20 p-4 sm:p-6 rounded-xl border bg-white dark:bg-[#161D2B] space-y-4 sm:space-y-5 transition-colors ${
        highlighted
          ? 'border-[#1E3A8A] dark:border-blue-400 ring-2 ring-[#1E3A8A]/15 dark:ring-blue-400/20'
          : 'border-stone-200 dark:border-slate-800'
      }`}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4">
        <div className="space-y-1 min-w-0 flex-1">
          <div className="text-xs text-zinc-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span>{exercise.domain}</span>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-zinc-800 dark:text-slate-200">
              {DIFFICULTY_LABELS[exercise.difficulty]}
            </span>
            <span aria-hidden="true">·</span>
            <span>{exercise.examType}</span>
          </div>
          <h3 className="font-editorial text-lg sm:text-xl font-semibold text-zinc-950 dark:text-white leading-snug">
            <MathText text={exercise.title} as="span" />
          </h3>
        </div>

        <ProgressControls
          itemId={exercise.id}
          itemTitle={exercise.title}
          progress={progress}
          onSetStatus={onSetStatus}
          onToggleBookmark={onToggleBookmark}
          onOpenLatex={
            exercise.latexSource
              ? () =>
                  onOpenLatexStudio({
                    title: exercise.title,
                    source: exercise.latexSource!,
                    latexPath: exercise.latexPath,
                  })
              : undefined
          }
          onExportPdf={
            exercise.latexSource
              ? () =>
                  onExportPdf({
                    title: exercise.title,
                    source: exercise.latexSource!,
                    latexPath: exercise.latexPath,
                  })
              : undefined
          }
        />
      </div>

      {/* Statement */}
      <div className="text-[15px] sm:text-[15.5px] leading-relaxed text-zinc-800 dark:text-slate-200 max-w-prose overflow-x-auto">
        <MathText text={exercise.statement} />
      </div>

      {/* Interactive Controls: Progressive Hints & Solution */}
      <div className="no-print flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-2 border-t border-stone-100 dark:border-slate-800">
        {totalHints > 0 && (
          <>
            {revealedHints < totalHints ? (
              <button
                type="button"
                onClick={() => setRevealedHints((n) => Math.min(totalHints, n + 1))}
                aria-expanded={revealedHints > 0}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-0 px-3.5 py-2.5 sm:py-2 text-xs font-medium rounded-lg sm:rounded-md border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-slate-800 text-zinc-900 dark:text-slate-100 hover:bg-stone-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                <Lightbulb className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                <span>
                  {revealedHints === 0
                    ? `Indice 1/${totalHints}`
                    : `Indice ${revealedHints + 1}/${totalHints}`}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setRevealedHints(0)}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-0 px-3.5 py-2.5 sm:py-2 text-xs font-medium rounded-lg sm:rounded-md border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-slate-800 text-zinc-700 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                <span>Masquer les indices</span>
              </button>
            )}
          </>
        )}

        <button
          type="button"
          onClick={() => setShowSolution((s) => !s)}
          aria-expanded={showSolution}
          className={`inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-0 px-3.5 py-2.5 sm:py-2 text-xs font-medium rounded-lg sm:rounded-md transition-colors cursor-pointer ${
            showSolution
              ? 'bg-zinc-900 text-white dark:bg-slate-100 dark:text-slate-950'
              : 'bg-[#1E3A8A] text-white hover:bg-[#172D6B] dark:bg-blue-500 dark:text-slate-950 dark:hover:bg-blue-400'
          }`}
        >
          <span>{showSolution ? 'Masquer le corrigé' : 'Afficher le corrigé'}</span>
          {showSolution ? (
            <ChevronUp className="w-4 h-4 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Revealed Hints */}
      {revealedHints > 0 && (
        <div className="p-3.5 sm:p-4 rounded-lg border border-stone-200 dark:border-slate-700 bg-[#F8F6F0] dark:bg-slate-900/70 space-y-2">
          <p className="text-xs font-semibold text-zinc-800 dark:text-slate-200">
            Indices ({revealedHints}/{totalHints})
          </p>
          <ol className="space-y-2 text-sm text-zinc-700 dark:text-slate-300 list-decimal pl-5">
            {exercise.hints.slice(0, revealedHints).map((hint, idx) => (
              <li key={idx}>
                <MathText text={hint} as="span" />
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* Full Solution */}
      {showSolution && (
        <div className="rounded-lg border border-[#C7D6EE] dark:border-blue-900/60 overflow-hidden">
          <div className="px-3.5 sm:px-4 py-2 bg-[#EEF3FB] dark:bg-[#16233B] border-b border-[#D5E1F3] dark:border-blue-900/50 text-[11px] sm:text-xs font-semibold uppercase tracking-wide text-[#1E3A8A] dark:text-blue-300">
            Corrigé
          </div>
          <div className="p-3.5 sm:p-5 bg-[#FCFCFA] dark:bg-[#0F141E] space-y-3 overflow-x-auto">
            <div className="text-[14.5px] sm:text-[15px] leading-[1.68] text-zinc-800 dark:text-slate-200">
              <MathText text={exercise.solution} />
            </div>

            {exercise.juryNote && (
              <div className="pt-3 mt-3 border-t border-stone-200 dark:border-slate-800 text-xs text-zinc-700 dark:text-slate-300">
                <strong className="font-semibold text-zinc-900 dark:text-white">Vigilance jury : </strong>
                <MathText text={exercise.juryNote} as="span" />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Related Methods Cross-Links only */}
      {relatedMethods.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
          {relatedMethods.map((method) => (
            <button
              key={method.id}
              type="button"
              onClick={() =>
                onNavigate({
                  page: method.concours,
                  tab: 'methodes',
                  chapterId: method.chapterId,
                  chapterSection: 'methodes',
                  itemId: method.id,
                })
              }
              className="inline-flex items-center gap-1 min-h-[36px] sm:min-h-0 font-medium text-[#1E3A8A] dark:text-blue-400 hover:underline cursor-pointer text-left"
            >
              <span>Méthode :</span>
              <MathText text={method.title} as="span" />
              <ArrowRight className="w-3 h-3 shrink-0" aria-hidden="true" />
            </button>
          ))}
        </div>
      )}
    </article>
  );
};
