import React from 'react';
import { Bookmark, Check, Code2, FileDown, RotateCcw } from 'lucide-react';
import type { ItemProgress, MasteryStatus } from '../types/content';

interface ProgressControlsProps {
  itemId: string;
  itemTitle: string;
  progress: ItemProgress;
  onSetStatus: (id: string, status: MasteryStatus) => void;
  onToggleBookmark: (id: string) => void;
  onOpenLatex?: () => void;
  onExportPdf?: () => void;
}

function stripLatexForA11y(text: string): string {
  return text
    .replace(/\$\$/g, '')
    .replace(/\$/g, '')
    .replace(/\\(?:mathbb|mathcal|mathrm|text|operatorname)\{([^}]*)\}/g, '$1')
    .replace(/\\([a-zA-Z]+)/g, ' $1 ')
    .replace(/[{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export const ProgressControls: React.FC<ProgressControlsProps> = ({
  itemId,
  itemTitle,
  progress,
  onSetStatus,
  onToggleBookmark,
  onOpenLatex,
  onExportPdf,
}) => {
  const isMastered = progress.status === 'maitrise';
  const isReview = progress.status === 'a-revoir';
  const cleanTitle = stripLatexForA11y(itemTitle);

  return (
    <div className="no-print flex flex-wrap items-center gap-1 sm:gap-1.5">
      <button
        type="button"
        onClick={() => onSetStatus(itemId, isMastered ? 'non-vu' : 'maitrise')}
        aria-pressed={isMastered}
        aria-label={`Marquer « ${cleanTitle} » comme maîtrisé`}
        className={`inline-flex items-center justify-center gap-1 min-h-[36px] sm:min-h-0 px-2 sm:px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] dark:focus-visible:outline-blue-400 ${
          isMastered
            ? 'bg-emerald-900 text-white border-emerald-900 dark:bg-emerald-600 dark:border-emerald-600'
            : 'bg-white text-zinc-700 border-stone-300 hover:bg-stone-100 dark:bg-[#161D2B] dark:text-slate-200 dark:border-slate-700 dark:hover:bg-slate-800'
        }`}
      >
        <Check className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Maîtrisé</span>
      </button>

      <button
        type="button"
        onClick={() => onSetStatus(itemId, isReview ? 'non-vu' : 'a-revoir')}
        aria-pressed={isReview}
        aria-label={`Marquer « ${cleanTitle} » à revoir`}
        className={`inline-flex items-center justify-center gap-1 min-h-[36px] sm:min-h-0 px-2 sm:px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] dark:focus-visible:outline-blue-400 ${
          isReview
            ? 'bg-amber-800 text-white border-amber-800 dark:bg-amber-600 dark:border-amber-600'
            : 'bg-white text-zinc-700 border-stone-300 hover:bg-stone-100 dark:bg-[#161D2B] dark:text-slate-200 dark:border-slate-700 dark:hover:bg-slate-800'
        }`}
      >
        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
        <span>À revoir</span>
      </button>

      <button
        type="button"
        onClick={() => onToggleBookmark(itemId)}
        aria-pressed={progress.bookmarked}
        aria-label={`Enregistrer « ${cleanTitle} » dans les favoris`}
        className={`inline-flex items-center justify-center gap-1 min-h-[36px] sm:min-h-0 px-2 sm:px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] dark:focus-visible:outline-blue-400 ${
          progress.bookmarked
            ? 'bg-[#1E3A8A] text-white border-[#1E3A8A] dark:bg-blue-500 dark:border-blue-500'
            : 'bg-white text-zinc-700 border-stone-300 hover:bg-stone-100 dark:bg-[#161D2B] dark:text-slate-200 dark:border-slate-700 dark:hover:bg-slate-800'
        }`}
      >
        <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
        <span className="hidden sm:inline">Favori</span>
      </button>

      {onOpenLatex && (
        <button
          type="button"
          onClick={onOpenLatex}
          aria-label={`Voir la source LaTeX de « ${cleanTitle} »`}
          className="inline-flex items-center justify-center gap-1 min-h-[36px] sm:min-h-0 px-2 sm:px-2.5 py-1.5 text-xs font-medium rounded-md border border-stone-300 bg-white text-zinc-800 hover:bg-stone-100 dark:bg-[#161D2B] dark:text-slate-200 dark:border-slate-700 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Code2 className="w-3.5 h-3.5 text-[#1E3A8A] dark:text-blue-400" aria-hidden="true" />
          <span>.tex</span>
        </button>
      )}

      {onExportPdf && (
        <button
          type="button"
          onClick={onExportPdf}
          aria-label={`Exporter en PDF « ${cleanTitle} »`}
          className="inline-flex items-center justify-center gap-1 min-h-[36px] sm:min-h-0 px-2 sm:px-2.5 py-1.5 text-xs font-medium rounded-md border border-stone-300 bg-white text-zinc-800 hover:bg-stone-100 dark:bg-[#161D2B] dark:text-slate-200 dark:border-slate-700 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <FileDown className="w-3.5 h-3.5 text-[#1E3A8A] dark:text-blue-400" aria-hidden="true" />
          <span>PDF</span>
        </button>
      )}
    </div>
  );
};
