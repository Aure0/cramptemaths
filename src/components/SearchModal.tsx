import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { FULL_CORPUS } from '../data/corpus';
import { searchCorpus, type GlobalSearchResult } from '../utils/searchAndFilter';
import type { AppRoute } from '../types/content';
import { MathText } from './MathText';
import { useFocusTrap } from '../hooks/useFocusTrap';

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (route: AppRoute) => void;
}

const SUGGESTED_QUERIES = [
  'diagonalisable',
  'Bolzano',
  'Dunford',
  'diophantienne',
  'Cesàro',
  'Leçon 101',
  'intégrale de Gauss',
  'Bienaymé',
];

export const SearchModal: React.FC<SearchModalProps> = ({ open, onClose, onNavigate }) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef, open);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 20);
    } else {
      setQuery('');
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const results = useMemo(() => searchCorpus(FULL_CORPUS, query, 20), [query]);

  if (!open) return null;

  const handleSelect = (res: GlobalSearchResult) => {
    onNavigate({
      page: res.targetPage,
      tab: res.targetTab,
      chapterId: res.chapterId,
      chapterSection: res.chapterSection,
      itemId: res.kind === 'cours' || res.kind === 'fiche' ? undefined : res.id,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Recherche globale dans MathConcours"
      className="fixed inset-0 z-50 flex items-start justify-center bg-zinc-950/60 backdrop-blur-[2px] p-2.5 sm:p-4 pt-4 sm:pt-20"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-2xl rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-[#161D2B] shadow-xl overflow-hidden focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 px-3.5 sm:px-4 py-3 border-b border-stone-200 dark:border-slate-800">
          <Search className="w-5 h-5 text-zinc-400 dark:text-slate-400 shrink-0" aria-hidden="true" />
          <label htmlFor="global-search-input" className="sr-only">
            Rechercher un cours, une méthode, un exercice, une démonstration ou une leçon d’oral
          </label>
          <input
            ref={inputRef}
            id="global-search-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un théorème, une méthode, un exercice…"
            className="w-full min-h-[40px] bg-transparent text-base text-zinc-900 dark:text-slate-100 placeholder:text-zinc-400 dark:placeholder:text-slate-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la recherche"
            className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] rounded-md text-zinc-500 hover:text-zinc-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="max-h-[70dvh] sm:max-h-[60vh] overflow-y-auto p-3.5 sm:p-4">
          {!query.trim() ? (
            <div>
              <p className="text-xs font-medium text-zinc-500 dark:text-slate-400 mb-3">
                Recherches fréquentes
              </p>
              <div className="flex flex-wrap gap-2">
                {SUGGESTED_QUERIES.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className="min-h-[40px] sm:min-h-0 px-3 py-1.5 text-sm rounded-md border border-stone-200 dark:border-slate-700 bg-[#FAFAF8] dark:bg-slate-800/70 text-zinc-800 dark:text-slate-200 hover:border-[#1E3A8A] dark:hover:border-blue-400 transition-colors cursor-pointer"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          ) : results.length === 0 ? (
            <p className="py-8 text-center text-sm text-zinc-500 dark:text-slate-400">
              Aucun résultat trouvé pour « {query} ». Essayez un mot-clé plus court (ex. « Rolle », « rang », « Wallis », « 101 »).
            </p>
          ) : (
            <ul className="divide-y divide-stone-100 dark:divide-slate-800" role="listbox">
              {results.map((res) => (
                <li key={`${res.kind}-${res.id}`}>
                  <button
                    type="button"
                    onClick={() => handleSelect(res)}
                    className="w-full min-h-[48px] text-left px-3 py-3 rounded-lg hover:bg-stone-100/80 dark:hover:bg-slate-800/80 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs text-zinc-500 dark:text-slate-400 mb-0.5 truncate">
                        <span className="font-medium text-[#1E3A8A] dark:text-blue-400">{res.kindLabel}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{res.subtitle}</span>
                      </div>
                      <div className="text-sm font-medium text-zinc-900 dark:text-slate-100 truncate">
                        <MathText text={res.title} as="span" />
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-zinc-400 shrink-0" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
