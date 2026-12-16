import React, { useEffect, useRef, useState } from 'react';
import { Code2, FileDown, X } from 'lucide-react';
import { ALL_FORMULAIRES } from '../data/corpus';
import type { FormulaireSheet } from '../types/content';
import type { LatexStudioDoc } from './LatexStudioModal';
import { MathText } from './MathText';
import { useFocusTrap } from '../hooks/useFocusTrap';

interface FormulaModalProps {
  initialFormulaireId: string | null;
  onClose: () => void;
  onOpenLatexStudio: (doc: LatexStudioDoc) => void;
  onExportPdf: (doc: LatexStudioDoc) => void;
}

export const FormulaModal: React.FC<FormulaModalProps> = ({
  initialFormulaireId,
  onClose,
  onOpenLatexStudio,
  onExportPdf,
}) => {
  const [selectedId, setSelectedId] = useState<string>(
    initialFormulaireId || ALL_FORMULAIRES[0]?.id || ''
  );
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef, Boolean(initialFormulaireId));

  useEffect(() => {
    if (initialFormulaireId) {
      setSelectedId(initialFormulaireId);
    }
  }, [initialFormulaireId]);

  useEffect(() => {
    if (!initialFormulaireId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [initialFormulaireId, onClose]);

  if (!initialFormulaireId || ALL_FORMULAIRES.length === 0) return null;

  const active: FormulaireSheet =
    ALL_FORMULAIRES.find((f) => f.id === selectedId) ?? ALL_FORMULAIRES[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="formulaire-modal-title"
      data-testid="formulaire-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-6 bg-zinc-950/60 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-5xl h-[100dvh] sm:h-auto sm:max-h-[90vh] flex flex-col rounded-none sm:rounded-xl border-0 sm:border border-stone-300 dark:border-slate-700 bg-white dark:bg-[#131A27] shadow-2xl overflow-hidden focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Top Header */}
        <header className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-stone-200 dark:border-slate-800 bg-[#F8F7F4] dark:bg-[#0F141E] flex items-center justify-between gap-2.5">
          <div className="space-y-0.5 min-w-0">
            <p className="text-xs font-semibold text-[#1E3A8A] dark:text-blue-400">
              Formulaire
            </p>
            <h2
              id="formulaire-modal-title"
              className="font-editorial text-lg sm:text-2xl font-semibold text-zinc-950 dark:text-white leading-snug truncate"
            >
              <MathText text={active.title} as="span" />
            </h2>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenLatexStudio({
                  title: active.title,
                  source: active.latexSource,
                  latexPath: active.latexPath,
                });
              }}
              aria-label="Ouvrir la source LaTeX"
              className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-md border border-stone-300 dark:border-slate-700 bg-white dark:bg-[#161D2B] text-zinc-800 dark:text-slate-100 hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Code2 className="w-3.5 h-3.5 text-[#1E3A8A] dark:text-blue-400" aria-hidden="true" />
              <span className="hidden sm:inline">.tex</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onExportPdf({
                  title: active.title,
                  source: active.latexSource,
                  latexPath: active.latexPath,
                });
              }}
              aria-label="Exporter en PDF"
              className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-md bg-[#1E3A8A] text-white hover:bg-[#172D6B] dark:bg-blue-500 dark:text-slate-950 dark:hover:bg-blue-400 transition-colors cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span>PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer le formulaire"
              className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] rounded-md text-zinc-600 hover:text-zinc-900 dark:text-slate-300 dark:hover:text-white hover:bg-stone-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Formulaire Switcher Tabs (horizontal scroll on mobile, full visible wrap on desktop) */}
        <div className="shrink-0 px-4 sm:px-5 py-2.5 border-b border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131A27] flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:overflow-visible sm:flex-wrap">
          {ALL_FORMULAIRES.map((f) => {
            const isActive = f.id === active.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setSelectedId(f.id)}
                className={`min-h-[38px] sm:min-h-0 px-3 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-slate-100 dark:text-slate-950 dark:border-slate-100'
                    : 'bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-700 dark:text-slate-300 border-stone-200 dark:border-slate-700 hover:bg-stone-100 dark:hover:bg-slate-800'
                }`}
              >
                {f.order}. {f.domain.replace(/^Formulaire\s*·\s*/i, '')}
              </button>
            );
          })}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-7 py-5 sm:py-6 space-y-7">
          {active.sections.map((section, sIdx) => (
            <section key={sIdx} className="space-y-3.5">
              <h3 className="font-editorial text-lg sm:text-xl font-semibold text-zinc-950 dark:text-white pb-1.5 border-b border-stone-200 dark:border-slate-800">
                <MathText text={section.title} as="span" />
              </h3>

              <div className="space-y-3.5">
                {section.items.map((item, iIdx) => (
                  <div
                    key={iIdx}
                    className="rounded-lg border border-stone-200 dark:border-slate-800 overflow-hidden"
                  >
                    <div className="px-3.5 sm:px-4 py-2 bg-[#EEF3FB] dark:bg-[#16233B] border-b border-[#D5E1F3] dark:border-blue-900/50 text-xs font-semibold text-[#1E3A8A] dark:text-blue-300">
                      <MathText text={item.label} as="span" />
                    </div>
                    <div className="px-3.5 sm:px-4 py-3 sm:py-3.5 bg-white dark:bg-[#131A27] text-sm sm:text-[15px] leading-[1.7] text-zinc-800 dark:text-slate-200 overflow-x-auto">
                      <MathText text={item.content} />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
};
