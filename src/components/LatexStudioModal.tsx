import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Code2,
  Copy,
  Download,
  FileDown,
  RotateCcw,
  X,
} from 'lucide-react';
import { LATEX_PREAMBLE } from '../data/corpus';
import { compileLatexDocument } from '../utils/latexCompiler';
import { downloadStandaloneTex } from '../utils/latexCorpusBuilder';
import { LatexDocumentRenderer } from './LatexDocumentRenderer';
import { MathText } from './MathText';
import { useFocusTrap } from '../hooks/useFocusTrap';

export interface LatexStudioDoc {
  title: string;
  source: string;
  latexPath?: string;
}

interface LatexStudioModalProps {
  doc: LatexStudioDoc | null;
  onClose: () => void;
  onExportPdf: (doc: LatexStudioDoc) => void;
}

export const LatexStudioModal: React.FC<LatexStudioModalProps> = ({
  doc,
  onClose,
  onExportPdf,
}) => {
  const [editedSource, setEditedSource] = useState(doc?.source ?? '');
  const [copied, setCopied] = useState(false);
  const [mobilePane, setMobilePane] = useState<'preview' | 'code'>('preview');
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef, Boolean(doc));

  useEffect(() => {
    if (doc) {
      setEditedSource(doc.source);
      setCopied(false);
      setMobilePane('preview');
    }
  }, [doc]);

  useEffect(() => {
    if (!doc) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [doc, onClose]);

  const compiled = useMemo(
    () => compileLatexDocument(editedSource),
    [editedSource]
  );

  if (!doc) return null;

  const isModified = editedSource !== doc.source;
  const lineCount = editedSource.split('\n').length;
  const displayTitle = compiled.title || doc.title;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(editedSource);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // fallback ignored cleanly
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="latex-studio-title"
      data-testid="latex-studio-modal"
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 backdrop-blur-[2px] p-0 sm:p-5"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-[1360px] h-[100dvh] sm:h-[90vh] flex flex-col rounded-none sm:rounded-xl border-0 sm:border border-stone-300 dark:border-slate-700 bg-white dark:bg-[#0F141E] shadow-2xl overflow-hidden focus:outline-none"
      >
        {/* Top Studio Toolbar */}
        <header className="px-3.5 sm:px-5 py-3 border-b border-stone-200 dark:border-slate-800 bg-[#FAFAF8] dark:bg-[#161D2B] flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex items-center gap-2 min-w-0">
              <Code2 className="w-4 h-4 text-[#1E3A8A] dark:text-blue-400 shrink-0" aria-hidden="true" />
              <h2
                id="latex-studio-title"
                className="font-editorial text-base sm:text-lg font-semibold text-zinc-950 dark:text-white truncate"
              >
                <MathText text={displayTitle} as="span" />
              </h2>
            </div>
            <div className="hidden sm:flex text-xs text-zinc-500 dark:text-slate-400 flex-wrap items-center gap-2 font-mono">
              <span>{doc.latexPath || '/latex/document.tex'}</span>
              <span aria-hidden="true">·</span>
              <span>{lineCount} lignes</span>
              {compiled.warnings.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-700 dark:text-amber-400">
                    {compiled.warnings.length} avertissement(s)
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">
            {isModified && (
              <button
                type="button"
                onClick={() => setEditedSource(doc.source)}
                aria-label="Réinitialiser la source LaTeX"
                className="inline-flex items-center justify-center gap-1.5 min-h-[38px] sm:min-h-0 px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-md border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-zinc-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Réinitialiser</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copier le code LaTeX"
              className="inline-flex items-center justify-center gap-1.5 min-h-[38px] sm:min-h-0 px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-md border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-zinc-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                  <span className="hidden sm:inline">Copié</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Copier</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() =>
                downloadStandaloneTex(displayTitle, editedSource, LATEX_PREAMBLE)
              }
              aria-label="Télécharger le fichier .tex"
              className="inline-flex items-center justify-center gap-1.5 min-h-[38px] sm:min-h-0 px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-md border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-zinc-800 dark:text-slate-100 hover:bg-stone-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>.tex</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onExportPdf({
                  title: displayTitle,
                  source: editedSource,
                  latexPath: doc.latexPath,
                })
              }
              className="inline-flex items-center justify-center gap-1.5 min-h-[38px] sm:min-h-0 px-3 py-1.5 text-xs font-medium rounded-md bg-[#1E3A8A] text-white hover:bg-[#172D6B] dark:bg-blue-500 dark:text-slate-950 dark:hover:bg-blue-400 transition-colors whitespace-nowrap cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span>PDF</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer l’éditeur LaTeX"
              className="inline-flex items-center justify-center min-h-[38px] min-w-[38px] rounded-md border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-zinc-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Mobile & Tablet Pane Switcher (< lg) */}
        <div className="lg:hidden px-3.5 py-2 border-b border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131A27] flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMobilePane('preview')}
            aria-pressed={mobilePane === 'preview'}
            className={`flex-1 min-h-[40px] px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
              mobilePane === 'preview'
                ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-slate-100 dark:text-slate-950 dark:border-slate-100'
                : 'bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-700 dark:text-slate-300 border-stone-200 dark:border-slate-700'
            }`}
          >
            Aperçu compilé
          </button>
          <button
            type="button"
            onClick={() => setMobilePane('code')}
            aria-pressed={mobilePane === 'code'}
            className={`flex-1 min-h-[40px] px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
              mobilePane === 'code'
                ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-slate-100 dark:text-slate-950 dark:border-slate-100'
                : 'bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-700 dark:text-slate-300 border-stone-200 dark:border-slate-700'
            }`}
          >
            Code LaTeX (.tex)
          </button>
        </div>

        {/* Split Editor & Live Browser Preview */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-2 lg:divide-x divide-stone-200 dark:divide-slate-800">
          {/* Left Pane: LaTeX Source Editor */}
          <div
            className={`${
              mobilePane === 'code' ? 'flex' : 'hidden'
            } lg:flex flex-col min-h-0 bg-[#FAF9F5] dark:bg-[#0B0F17]`}
          >
            <div className="px-4 py-2 border-b border-stone-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500 dark:text-slate-400">
              <span className="font-semibold text-zinc-700 dark:text-slate-300">
                Source LaTeX (.tex)
              </span>
              <span className="hidden sm:inline font-mono">
                \R \C \N \Z \K \Ker \Im \Vect \Sp \tr \rg
              </span>
            </div>
            <label htmlFor="latex-source-editor" className="sr-only">
              Éditeur source LaTeX
            </label>
            <textarea
              id="latex-source-editor"
              data-testid="latex-source-editor"
              value={editedSource}
              onChange={(e) => setEditedSource(e.target.value)}
              spellCheck={false}
              className="flex-1 w-full p-4 font-mono text-xs sm:text-[13px] leading-relaxed bg-transparent text-zinc-900 dark:text-slate-100 resize-none focus:outline-none"
            />
          </div>

          {/* Right Pane: Compiled Live Preview */}
          <div
            className={`${
              mobilePane === 'preview' ? 'flex' : 'hidden'
            } lg:flex flex-col min-h-0 bg-white dark:bg-[#0F141E]`}
          >
            <div className="hidden lg:flex px-4 py-2 border-b border-stone-200 dark:border-slate-800 items-center justify-between text-[11px] text-zinc-500 dark:text-slate-400">
              <span className="font-semibold text-zinc-700 dark:text-slate-300">
                Aperçu compilé
              </span>
              <span>Temps réel</span>
            </div>

            <div
              data-testid="latex-live-preview"
              className="flex-1 overflow-y-auto p-4 sm:p-7 space-y-4"
            >
              {compiled.warnings.length > 0 && (
                <div className="p-3 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-xs text-amber-900 dark:text-amber-200 space-y-1">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Diagnostics LaTeX</span>
                  </div>
                  <ul className="list-disc pl-5 space-y-0.5">
                    {compiled.warnings.map((w, idx) => (
                      <li key={idx}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="pb-4 border-b border-stone-200 dark:border-slate-800 space-y-1">
                {compiled.metadata.domain && (
                  <p className="text-xs text-zinc-500 dark:text-slate-400">
                    {compiled.metadata.concours === 'agreg'
                      ? 'Agrégation interne'
                      : compiled.metadata.concours === 'capes'
                      ? 'CAPES externe'
                      : 'MathConcours'}
                    {' · '}
                    {compiled.metadata.domain}
                  </p>
                )}
                <h1 className="font-editorial text-xl sm:text-2xl font-semibold text-zinc-950 dark:text-white leading-snug">
                  <MathText text={displayTitle} as="span" />
                </h1>
              </div>

              <LatexDocumentRenderer doc={compiled} mode="preview" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
