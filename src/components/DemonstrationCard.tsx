import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { Demonstration, ItemProgress, MasteryStatus } from '../types/content';
import { MathText } from './MathText';
import { ProgressControls } from './ProgressControls';
import type { LatexStudioDoc } from './LatexStudioModal';

interface DemonstrationCardProps {
  demo: Demonstration;
  progress: ItemProgress;
  defaultExpanded?: boolean;
  highlighted?: boolean;
  onSetStatus: (id: string, status: MasteryStatus) => void;
  onToggleBookmark: (id: string) => void;
  onOpenLatexStudio: (doc: LatexStudioDoc) => void;
  onExportPdf: (doc: LatexStudioDoc) => void;
}

const EXIGIBILITE_LABELS: Record<Demonstration['exigibilite'], string> = {
  exigible: 'Exigible',
  classique: 'Développement',
  approfondissement: 'Complément',
};

export const DemonstrationCard: React.FC<DemonstrationCardProps> = ({
  demo,
  progress,
  defaultExpanded = false,
  highlighted = false,
  onSetStatus,
  onToggleBookmark,
  onOpenLatexStudio,
  onExportPdf,
}) => {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [activeProofIdx, setActiveProofIdx] = useState(0);

  useEffect(() => {
    if (defaultExpanded) {
      setExpanded(true);
    }
  }, [defaultExpanded]);

  useEffect(() => {
    setActiveProofIdx(0);
  }, [demo.id]);

  const proofs = [
    {
      title: demo.proofLabel || 'Preuve principale',
      steps: demo.proofSteps,
    },
    ...(demo.alternativeProofs ?? []),
  ];
  const hasMultipleProofs = proofs.length > 1;
  const currentProof = proofs[Math.min(activeProofIdx, proofs.length - 1)] ?? proofs[0];

  const concoursLabel = demo.concours
    .map((c) => (c === 'capes' ? 'CAPES' : 'Agrégation'))
    .join(' · ');

  return (
    <article
      id={`item-${demo.id}`}
      data-testid={`demo-${demo.id}`}
      className={`scroll-mt-20 p-4 sm:p-6 rounded-xl border bg-white dark:bg-[#161D2B] space-y-4 transition-colors ${
        highlighted
          ? 'border-[#1E3A8A] dark:border-blue-400 ring-2 ring-[#1E3A8A]/15 dark:ring-blue-400/20'
          : 'border-stone-200 dark:border-slate-800'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4">
        <div className="space-y-1 min-w-0 flex-1">
          <div className="text-xs text-zinc-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="font-medium text-zinc-800 dark:text-slate-200">
              {EXIGIBILITE_LABELS[demo.exigibilite]}
            </span>
            <span aria-hidden="true">·</span>
            <span>{concoursLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{demo.domain}</span>
            {hasMultipleProofs && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-[#1E3A8A] dark:text-blue-300">
                  {proofs.length} preuves
                </span>
              </>
            )}
          </div>

          <h3 className="font-editorial text-lg sm:text-xl font-semibold text-zinc-950 dark:text-white leading-snug">
            <MathText text={demo.title} as="span" />
          </h3>
        </div>

        <ProgressControls
          itemId={demo.id}
          itemTitle={demo.title}
          progress={progress}
          onSetStatus={onSetStatus}
          onToggleBookmark={onToggleBookmark}
          onOpenLatex={
            demo.latexSource
              ? () =>
                  onOpenLatexStudio({
                    title: demo.title,
                    source: demo.latexSource!,
                    latexPath: demo.latexPath,
                  })
              : undefined
          }
          onExportPdf={
            demo.latexSource
              ? () =>
                  onExportPdf({
                    title: demo.title,
                    source: demo.latexSource!,
                    latexPath: demo.latexPath,
                  })
              : undefined
          }
        />
      </div>

      {/* Theorem Statement (Bibm@th two-band box) */}
      <div className="rounded-lg border border-[#C7D6EE] dark:border-blue-900/60 overflow-hidden">
        <div className="px-3.5 sm:px-4 py-1.5 bg-[#EBF1FA] dark:bg-[#16233B] border-b border-[#D5E1F3] dark:border-blue-900/50 text-[11px] sm:text-xs font-semibold uppercase tracking-wide text-[#1E3A8A] dark:text-blue-300">
          Énoncé
        </div>
        <div className="px-3.5 sm:px-4 py-3 sm:py-3.5 bg-[#FCFCFA] dark:bg-[#0F141E] text-[15px] sm:text-[15.5px] leading-[1.68] text-zinc-900 dark:text-slate-100 overflow-x-auto">
          <MathText text={demo.statement} />
        </div>
      </div>

      {/* Key Idea */}
      <p className="text-sm text-zinc-700 dark:text-slate-300 leading-relaxed">
        <strong className="font-semibold text-zinc-900 dark:text-white">Idée : </strong>
        <MathText text={demo.keyIdea} as="span" />
      </p>

      {/* Expand/Collapse Proof */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 pt-1">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-0 px-4 py-2.5 sm:py-2 text-xs font-medium rounded-lg sm:rounded-md bg-[#1E3A8A] text-white hover:bg-[#172D6B] dark:bg-blue-500 dark:text-slate-950 dark:hover:bg-blue-400 transition-colors cursor-pointer"
        >
          <span>
            {expanded
              ? hasMultipleProofs
                ? 'Masquer les démonstrations'
                : 'Masquer la démonstration'
              : hasMultipleProofs
              ? `Lire les ${proofs.length} démonstrations`
              : 'Lire la démonstration'}
          </span>
          {expanded ? (
            <ChevronUp className="w-4 h-4 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
          )}
        </button>

        {demo.linkedLessonCodes.length > 0 && (
          <div className="text-xs text-zinc-500 dark:text-slate-400 font-mono">
            Leçons : {demo.linkedLessonCodes.join(' · ')}
          </div>
        )}
      </div>

      {/* Full Step-by-Step Proof */}
      {expanded && (
        <div className="pt-4 border-t border-stone-200 dark:border-slate-800 space-y-4 sm:space-y-5">
          {hasMultipleProofs && (
            <div
              role="tablist"
              aria-label="Choisir une démonstration"
              data-testid={`proof-switcher-${demo.id}`}
              className="no-print flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-stone-200 dark:border-slate-800"
            >
              {proofs.map((p, idx) => {
                const isActive = idx === activeProofIdx;
                return (
                  <button
                    key={idx}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveProofIdx(idx)}
                    className={`shrink-0 min-h-[40px] sm:min-h-0 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-[#EBF1FA] text-[#1E3A8A] dark:bg-[#16233B] dark:text-blue-200 border border-[#C7D6EE] dark:border-blue-800'
                        : 'text-zinc-600 dark:text-slate-400 hover:bg-stone-100 dark:hover:bg-slate-800 border border-transparent'
                    }`}
                  >
                    Preuve {idx + 1} · <MathText text={p.title} as="span" />
                  </button>
                );
              })}
            </div>
          )}

          <div className="space-y-4 max-w-prose">
            {currentProof.steps.map((step, idx) => (
              <div key={`${activeProofIdx}-${idx}`} className="space-y-1">
                <h4 className="text-sm font-semibold text-zinc-900 dark:text-slate-100">
                  <MathText text={step.title} as="span" />
                </h4>
                <div className="text-[14.5px] sm:text-[15px] leading-relaxed text-zinc-800 dark:text-slate-200 overflow-x-auto">
                  <MathText text={step.content} />
                </div>
              </div>
            ))}
          </div>

          {demo.secondaryAdaptation && (
            <div className="p-3.5 sm:p-4 rounded-lg border border-stone-200 dark:border-slate-700 bg-[#F4F3EE] dark:bg-slate-900/70 text-sm text-zinc-800 dark:text-slate-200">
              <strong className="font-semibold text-zinc-950 dark:text-white">
                Secondaire :{' '}
              </strong>
              <MathText text={demo.secondaryAdaptation} as="span" />
            </div>
          )}

          <div className="p-3.5 sm:p-4 rounded-lg border border-stone-200 dark:border-slate-700 bg-[#F8F6F0] dark:bg-slate-900/50 text-sm text-zinc-800 dark:text-slate-200">
            <strong className="font-semibold text-zinc-950 dark:text-white">
              Vigilance jury :{' '}
            </strong>
            <MathText text={demo.juryNote} as="span" />
          </div>
        </div>
      )}
    </article>
  );
};
