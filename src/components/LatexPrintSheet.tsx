import React, { useMemo } from 'react';
import { compileLatexDocument } from '../utils/latexCompiler';
import { LatexDocumentRenderer } from './LatexDocumentRenderer';
import { MathText } from './MathText';
import type { LatexStudioDoc } from './LatexStudioModal';

interface LatexPrintSheetProps {
  doc: LatexStudioDoc | null;
}

export const LatexPrintSheet: React.FC<LatexPrintSheetProps> = ({ doc }) => {
  const compiled = useMemo(
    () => (doc ? compileLatexDocument(doc.source) : null),
    [doc]
  );

  if (!doc || !compiled) return null;

  const title = compiled.title || doc.title;
  const concoursLabel =
    compiled.metadata.concours === 'agreg'
      ? 'Agrégation interne de mathématiques'
      : compiled.metadata.concours === 'capes'
      ? 'CAPES externe de mathématiques'
      : 'CAPES externe & Agrégation interne de mathématiques';

  return (
    <div className="latex-print-only bg-white text-black font-sans">
      <header className="pb-4 mb-5 border-b-2 border-black space-y-1.5">
        <div className="flex items-baseline justify-between gap-4 text-[9pt] text-zinc-700">
          <span className="font-semibold uppercase tracking-wide">{concoursLabel}</span>
          <span className="font-mono">{doc.latexPath || '/latex/document.tex'}</span>
        </div>
        <h1 className="font-editorial text-2xl font-bold text-black leading-tight">
          <MathText text={title} as="span" />
        </h1>
        {(compiled.metadata.domain || compiled.metadata.programref) && (
          <p className="text-[9.5pt] text-zinc-800">
            {[compiled.metadata.domain, compiled.metadata.programref]
              .filter(Boolean)
              .join(' — ')}
          </p>
        )}
      </header>

      <main>
        <LatexDocumentRenderer doc={compiled} mode="print" />
      </main>

      <footer className="mt-8 pt-3 border-t border-zinc-400 flex items-center justify-between text-[8.5pt] text-zinc-600">
        <span>MathConcours — Ressource open source (CC BY-SA 4.0) compilée depuis la source LaTeX</span>
        <span className="font-mono">{doc.latexPath || 'LaTeX → PDF A4'}</span>
      </footer>
    </div>
  );
};
