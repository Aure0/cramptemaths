import React from 'react';
import type { CompiledLatexDocument, LatexNode } from '../types/content';
import { MathText } from './MathText';

interface LatexDocumentRendererProps {
  doc: CompiledLatexDocument;
  mode?: 'preview' | 'print';
}

const ENV_LABELS: Record<string, string> = {
  definition: 'Définition',
  theorem: 'Théorème',
  proposition: 'Proposition',
  lemma: 'Lemme',
  corollary: 'Corollaire',
  example: 'Exemple',
  counterexample: 'Contre-exemple',
  remark: 'Remarque',
  proof: 'Démonstration',
  altproof: 'Autre démonstration',
  objectives: 'Attendus du programme',
  jury: 'Point de vigilance jury',
  method: 'Fiche méthode',
  workedexample: 'Exercice type résolu',
  exercise: 'Exercice',
  hint: 'Indice',
  solution: 'Corrigé',
  demonstration: 'Démonstration',
  statement: 'Énoncé',
  step: 'Étape',
  orallesson: 'Dossier d’oral',
  planpart: 'Partie du plan',
  questions: 'Questions classiques du jury',
  revision: 'Fiche de révision',
};

function getEnvClasses(env: string, isPrint: boolean): string {
  if (isPrint) {
    if (env === 'proof' || env === 'altproof' || env === 'solution' || env === 'hint' || env === 'step') {
      return 'my-2.5 pl-3 border-l border-zinc-400 text-zinc-900';
    }
    if (env === 'statement' || env === 'planpart' || env === 'questions') {
      return 'my-2.5 p-3 rounded border border-zinc-300 bg-zinc-50';
    }
    return 'my-3.5 p-4 rounded border border-zinc-400 bg-white break-inside-avoid';
  }

  switch (env) {
    case 'theorem':
    case 'proposition':
    case 'lemma':
    case 'corollary':
      return 'my-4 p-4 rounded-lg border border-stone-300 dark:border-slate-700 bg-[#F4F6FA] dark:bg-[#162033]';
    case 'jury':
    case 'counterexample':
      return 'my-4 p-4 rounded-lg border border-stone-300 dark:border-amber-900/40 bg-[#F8F5EE] dark:bg-[#1F1D17]';
    case 'proof':
    case 'altproof':
    case 'solution':
    case 'hint':
      return 'my-3 p-3.5 rounded-lg border border-stone-200 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E]';
    case 'method':
    case 'exercise':
    case 'demonstration':
    case 'orallesson':
    case 'revision':
      return 'my-5 p-5 rounded-xl border border-stone-300 dark:border-slate-700 bg-white dark:bg-[#161D2B]';
    default:
      return 'my-4 p-4 rounded-lg border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B]';
  }
}

function renderNode(node: LatexNode, key: string, isPrint: boolean): React.ReactNode {
  if (node.type === 'section') {
    if (node.level === 1) {
      return (
        <h2
          key={key}
          className={
            isPrint
              ? 'font-editorial text-lg font-bold text-black mt-6 mb-2.5 pb-1 border-b border-zinc-300 break-after-avoid'
              : 'font-editorial text-xl font-semibold text-zinc-950 dark:text-white mt-7 mb-3 pb-1.5 border-b border-stone-200 dark:border-slate-800'
          }
        >
          <MathText text={node.title} as="span" />
        </h2>
      );
    }
    if (node.level === 2) {
      return (
        <h3
          key={key}
          className={
            isPrint
              ? 'font-editorial text-base font-bold text-black mt-4 mb-1.5 break-after-avoid'
              : 'font-editorial text-lg font-semibold text-zinc-900 dark:text-slate-100 mt-5 mb-2'
          }
        >
          <MathText text={node.title} as="span" />
        </h3>
      );
    }
    return (
      <h4
        key={key}
        className={
          isPrint
            ? 'text-sm font-bold text-black mt-3 mb-1 break-after-avoid'
            : 'text-sm font-semibold text-zinc-800 dark:text-slate-200 mt-4 mb-1.5'
        }
      >
        <MathText text={node.title} as="span" />
      </h4>
    );
  }

  if (node.type === 'paragraph') {
    return (
      <div
        key={key}
        className={
          isPrint
            ? 'my-2 text-[10.5pt] leading-[1.55] text-black'
            : 'my-2.5 text-[15px] leading-relaxed text-zinc-800 dark:text-slate-200'
        }
      >
        <MathText text={node.content} />
      </div>
    );
  }

  if (node.type === 'list') {
    const ListTag = node.ordered ? 'ol' : 'ul';
    return (
      <ListTag
        key={key}
        className={`${node.ordered ? 'list-decimal' : 'list-disc'} pl-5 space-y-1.5 ${
          isPrint
            ? 'my-2 text-[10.5pt] leading-[1.5] text-black'
            : 'my-2.5 text-[15px] leading-relaxed text-zinc-800 dark:text-slate-200'
        }`}
      >
        {node.items.map((item, idx) => (
          <li key={`${key}-li-${idx}`}>
            <MathText text={item} as="span" />
          </li>
        ))}
      </ListTag>
    );
  }

  // Environment node
  const label = ENV_LABELS[node.env] || node.env;
  const headingTitle =
    node.title && node.title.trim().toLowerCase() !== label.trim().toLowerCase()
      ? `${label} — ${node.title}`
      : label;

  return (
    <section key={key} className={getEnvClasses(node.env, isPrint)}>
      <div
        className={
          isPrint
            ? 'text-[10pt] font-bold text-black mb-1.5'
            : 'text-xs font-semibold text-zinc-900 dark:text-slate-100 mb-2'
        }
      >
        <MathText text={headingTitle} as="span" />
      </div>

      {node.children && node.children.length > 0 ? (
        <div className="space-y-1.5">
          {node.children.map((child, idx) =>
            renderNode(child, `${key}-child-${idx}`, isPrint)
          )}
        </div>
      ) : (
        <div
          className={
            isPrint
              ? 'text-[10.5pt] leading-[1.55] text-black'
              : 'text-[15px] leading-relaxed text-zinc-800 dark:text-slate-200'
          }
        >
          <MathText text={node.body} />
        </div>
      )}
    </section>
  );
}

export const LatexDocumentRenderer: React.FC<LatexDocumentRendererProps> = ({
  doc,
  mode = 'preview',
}) => {
  const isPrint = mode === 'print';

  return (
    <div className={isPrint ? 'text-black' : 'text-zinc-900 dark:text-slate-100'}>
      {doc.nodes.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-slate-400 italic">
          Aucun contenu compilable détecté dans ce document LaTeX (par exemple un fichier de préambule).
        </p>
      ) : (
        doc.nodes.map((node, idx) => renderNode(node, `node-${idx}`, isPrint))
      )}
    </div>
  );
};
