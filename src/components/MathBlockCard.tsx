import React from 'react';
import { ChevronDown, ChevronUp, Eye } from 'lucide-react';
import type { CourseBlock, CourseBlockKind } from '../types/content';
import { MathText } from './MathText';

export const BLOCK_LABELS: Record<CourseBlockKind, string> = {
  definition: 'Définition',
  theorem: 'Théorème',
  proposition: 'Proposition',
  lemma: 'Lemme',
  corollary: 'Corollaire',
  example: 'Exemple',
  counterexample: 'Contre-exemple',
  jury: 'Attention jury',
  remark: 'Remarque',
};

interface BlockTheme {
  frame: string;
  header: string;
  badge: string;
  body: string;
}

const BLOCK_THEMES: Record<CourseBlockKind, BlockTheme> = {
  theorem: {
    frame: 'border-[#C7D6EE] dark:border-blue-900/60',
    header: 'bg-[#EBF1FA] dark:bg-[#16233B] border-[#D5E1F3] dark:border-blue-900/50',
    badge: 'text-[#1E3A8A] dark:text-blue-300',
    body: 'bg-white dark:bg-[#131A27]',
  },
  corollary: {
    frame: 'border-[#C7D6EE] dark:border-blue-900/60',
    header: 'bg-[#EEF3FB] dark:bg-[#16233B] border-[#D5E1F3] dark:border-blue-900/50',
    badge: 'text-[#1E3A8A] dark:text-blue-300',
    body: 'bg-white dark:bg-[#131A27]',
  },
  definition: {
    frame: 'border-[#C4E2DF] dark:border-teal-900/60',
    header: 'bg-[#ECF7F5] dark:bg-[#12262A] border-[#D2EAE7] dark:border-teal-900/50',
    badge: 'text-[#0F766E] dark:text-teal-300',
    body: 'bg-white dark:bg-[#131A27]',
  },
  proposition: {
    frame: 'border-stone-300 dark:border-slate-700',
    header: 'bg-[#F3F4F8] dark:bg-[#192132] border-stone-200 dark:border-slate-700/80',
    badge: 'text-[#312E81] dark:text-indigo-300',
    body: 'bg-white dark:bg-[#131A27]',
  },
  lemma: {
    frame: 'border-stone-300 dark:border-slate-700',
    header: 'bg-[#F3F4F8] dark:bg-[#192132] border-stone-200 dark:border-slate-700/80',
    badge: 'text-[#312E81] dark:text-indigo-300',
    body: 'bg-white dark:bg-[#131A27]',
  },
  example: {
    frame: 'border-stone-200 dark:border-slate-800',
    header: 'bg-[#F6F5F0] dark:bg-[#181F2C] border-stone-200 dark:border-slate-800',
    badge: 'text-zinc-700 dark:text-slate-300',
    body: 'bg-white dark:bg-[#131A27]',
  },
  counterexample: {
    frame: 'border-rose-200 dark:border-rose-900/50',
    header: 'bg-[#FDF2F2] dark:bg-[#29171B] border-rose-200/80 dark:border-rose-900/50',
    badge: 'text-rose-800 dark:text-rose-300',
    body: 'bg-[#FFFCFC] dark:bg-[#181319]',
  },
  jury: {
    frame: 'border-amber-200/90 dark:border-amber-900/50',
    header: 'bg-[#FBF5E6] dark:bg-[#261F14] border-amber-200/80 dark:border-amber-900/50',
    badge: 'text-amber-900 dark:text-amber-300',
    body: 'bg-[#FFFEFA] dark:bg-[#171614]',
  },
  remark: {
    frame: 'border-stone-200 dark:border-slate-800',
    header: 'bg-[#F7F6F2] dark:bg-[#161C28] border-stone-200 dark:border-slate-800',
    badge: 'text-zinc-600 dark:text-slate-400',
    body: 'bg-[#FCFCFA] dark:bg-[#121824]',
  },
};

interface MathBlockCardProps {
  block: CourseBlock;
  proofOpen?: boolean;
  onToggleProof?: () => void;
  compact?: boolean;
  masked?: boolean;
  onReveal?: () => void;
}

/**
 * Bibm@th-inspired structured academic theorem/definition/proposition box.
 * Uses a two-band tinted header + clean body (zero decorative left accent bars).
 */
export const MathBlockCard: React.FC<MathBlockCardProps> = ({
  block,
  proofOpen = false,
  onToggleProof,
  compact = false,
  masked = false,
  onReveal,
}) => {
  const theme = BLOCK_THEMES[block.kind];

  return (
    <section
      className={`rounded-lg border overflow-hidden ${theme.frame}`}
    >
      <header
        className={`px-3.5 sm:px-5 ${compact ? 'py-2' : 'py-2.5'} border-b flex flex-wrap items-baseline gap-x-2 gap-y-0.5 ${theme.header}`}
      >
        <span className={`text-[11px] sm:text-xs font-semibold tracking-wide uppercase ${theme.badge}`}>
          {BLOCK_LABELS[block.kind]}
        </span>
        {block.title &&
          block.title.trim().toLowerCase() !== BLOCK_LABELS[block.kind].toLowerCase() && (
            <>
              <span aria-hidden="true" className="text-zinc-400 dark:text-slate-500">
                —
              </span>
              <h4
                className={`font-editorial ${
                  compact ? 'text-[15px] sm:text-[16px]' : 'text-[16px] sm:text-[17px]'
                } font-semibold text-zinc-950 dark:text-white leading-snug`}
              >
                <MathText text={block.title} as="span" />
              </h4>
            </>
          )}
      </header>

      <div className={`px-3.5 sm:px-5 ${compact ? 'py-3' : 'py-3.5 sm:py-4'} space-y-3 ${theme.body}`}>
        {masked ? (
          <button
            type="button"
            data-testid="reveal-block-btn"
            onClick={onReveal}
            className="no-print w-full min-h-[44px] px-4 py-3 rounded-md border border-dashed border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-xs sm:text-sm font-medium text-[#1E3A8A] dark:text-blue-400 hover:border-[#1E3A8A] dark:hover:border-blue-400 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Révéler l’énoncé pour vérifier votre réponse</span>
          </button>
        ) : (
          <div
            className={`math-reader-text ${
              compact ? 'text-[14.5px] sm:text-[15px]' : 'text-[15px] sm:text-[15.5px]'
            } leading-[1.68] text-zinc-800 dark:text-slate-200 overflow-x-auto`}
          >
            <MathText text={block.content} />
          </div>
        )}

        {!masked && block.proof && onToggleProof && (
          <div className="pt-1">
            <button
              type="button"
              onClick={onToggleProof}
              aria-expanded={proofOpen}
              className="no-print inline-flex items-center gap-1.5 min-h-[38px] sm:min-h-0 py-1 text-xs font-medium text-[#1E3A8A] dark:text-blue-400 hover:underline cursor-pointer"
            >
              <span>{proofOpen ? 'Masquer la démonstration' : 'Afficher la démonstration'}</span>
              {proofOpen ? (
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
            {proofOpen && (
              <div className="math-reader-text mt-2.5 pt-3 border-t border-stone-200 dark:border-slate-700/80 text-sm leading-relaxed text-zinc-700 dark:text-slate-300 overflow-x-auto">
                <MathText text={block.proof} />
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
