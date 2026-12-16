import React from 'react';
import { ArrowRight } from 'lucide-react';
import { getExerciseById } from '../../data/corpus';
import type { AppRoute, ItemProgress, MasteryStatus, MethodSheet } from '../../types/content';
import type { LatexStudioDoc } from '../LatexStudioModal';
import { MathText } from '../MathText';
import { ProgressControls } from '../ProgressControls';

interface MethodCardProps {
  method: MethodSheet;
  accentText: string;
  progress: ItemProgress;
  highlighted?: boolean;
  onSetStatus: (id: string, status: MasteryStatus) => void;
  onToggleBookmark: (id: string) => void;
  onNavigate: (route: AppRoute) => void;
  onOpenLatexStudio: (doc: LatexStudioDoc) => void;
  onExportPdf: (doc: LatexStudioDoc) => void;
}

export const MethodCard: React.FC<MethodCardProps> = ({
  method,
  accentText,
  progress,
  highlighted = false,
  onSetStatus,
  onToggleBookmark,
  onNavigate,
  onOpenLatexStudio,
  onExportPdf,
}) => {
  const linkedExercises = method.linkedExerciseIds
    .map((id) => getExerciseById(id))
    .filter((e): e is NonNullable<typeof e> => Boolean(e));

  return (
    <article
      id={`item-${method.id}`}
      data-testid={`method-${method.id}`}
      className={`scroll-mt-24 p-4 sm:p-7 rounded-xl border bg-white dark:bg-[#161D2B] space-y-5 ${
        highlighted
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
          progress={progress}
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
        <h4 className="text-xs font-semibold text-zinc-600 dark:text-slate-400">
          Démarche étape par étape
        </h4>
        <ol className="math-reader-text space-y-2 text-sm sm:text-[15px] leading-relaxed text-zinc-800 dark:text-slate-200 list-decimal pl-5">
          {method.steps.map((step, idx) => (
            <li key={idx}>
              <MathText text={step} as="span" />
            </li>
          ))}
        </ol>
      </div>

      <div className="rounded-lg border border-stone-200 dark:border-slate-700 overflow-hidden">
        <div className="px-3.5 sm:px-4 py-2 bg-[#EEF3FB] dark:bg-[#16233B] border-b border-[#D5E1F3] dark:border-blue-900/50 text-xs font-semibold text-[#1E3A8A] dark:text-blue-300">
          Exercice type résolu
        </div>
        <div className="p-3.5 sm:p-5 bg-[#FCFCFA] dark:bg-[#0F141E] space-y-3 overflow-x-auto">
          <div className="math-reader-text text-sm sm:text-[15px] font-medium text-zinc-900 dark:text-slate-100">
            <MathText text={method.workedExample.statement} />
          </div>
          <div className="math-reader-text pt-3 border-t border-stone-200 dark:border-slate-800 text-sm sm:text-[15px] leading-relaxed text-zinc-700 dark:text-slate-300">
            <MathText text={method.workedExample.solution} />
          </div>
        </div>
      </div>

      {method.variants && method.variants.length > 0 && (
        <div
          data-testid={`method-variants-${method.id}`}
          className="rounded-lg border border-teal-200/90 dark:border-teal-900/50 overflow-hidden"
        >
          <div className="px-3.5 sm:px-4 py-2 bg-[#EEF7F6] dark:bg-[#122629] border-b border-teal-200/80 dark:border-teal-900/50 text-xs font-semibold text-[#0F766E] dark:text-teal-300">
            Variantes et approches alternatives
          </div>
          <ul className="p-3.5 sm:p-4 bg-[#FAFEFD] dark:bg-[#10181C] space-y-1.5 text-sm text-zinc-700 dark:text-slate-300 list-disc pl-7 sm:pl-8">
            {method.variants.map((v, idx) => (
              <li key={idx}>
                <MathText text={v} as="span" />
              </li>
            ))}
          </ul>
        </div>
      )}

      {method.exerciseTips && method.exerciseTips.length > 0 && (
        <div
          data-testid={`method-tips-${method.id}`}
          className="rounded-lg border border-emerald-200/90 dark:border-emerald-900/50 overflow-hidden"
        >
          <div className="px-3.5 sm:px-4 py-2 bg-[#EFF8F3] dark:bg-[#12241C] border-b border-emerald-200/80 dark:border-emerald-900/50 text-xs font-semibold text-emerald-900 dark:text-emerald-300">
            Réflexes et astuces en exercice
          </div>
          <ul className="p-3.5 sm:p-4 bg-[#FAFEFB] dark:bg-[#111916] space-y-1.5 text-sm text-zinc-700 dark:text-slate-300 list-disc pl-7 sm:pl-8">
            {method.exerciseTips.map((tip, idx) => (
              <li key={idx}>
                <MathText text={tip} as="span" />
              </li>
            ))}
          </ul>
        </div>
      )}

      {method.pitfalls.length > 0 && (
        <div className="rounded-lg border border-amber-200/90 dark:border-amber-900/50 overflow-hidden">
          <div className="px-3.5 sm:px-4 py-2 bg-[#FBF5E6] dark:bg-[#261F14] border-b border-amber-200/80 dark:border-amber-900/50 text-xs font-semibold text-amber-900 dark:text-amber-300">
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
                  chapterId: ex.chapterId,
                  chapterSection: 'exercices',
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
};
