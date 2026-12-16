import React from 'react';
import { ArrowLeft, ArrowRight, ChevronsDownUp, ChevronsUpDown, ListTree } from 'lucide-react';
import { getDemoById, getExerciseById, getMethodById } from '../../data/corpus';
import type {
  AcademicLevel,
  AppRoute,
  ConcoursId,
  CourseChapter,
  MasteryStatus,
  ProgressMap,
} from '../../types/content';
import { formatChapterCode, formatPlainMathText } from '../../utils/chapterGrouping';
import { getItemProgress } from '../../utils/progressStore';
import { extractChapterSections } from '../../utils/studyTools';
import type { LatexStudioDoc } from '../LatexStudioModal';
import { MathBlockCard } from '../MathBlockCard';
import { MathText } from '../MathText';
import { ProgressControls } from '../ProgressControls';

interface CourseTabViewProps {
  concours: ConcoursId;
  accentText: string;
  chapters: CourseChapter[];
  filteredChapters: CourseChapter[];
  activeChapter: CourseChapter;
  activeChapterIdx: number;
  prevChapter?: CourseChapter;
  nextChapter?: CourseChapter;
  availableLevels: AcademicLevel[];
  levelFilter: 'all' | AcademicLevel | 'licence-only';
  openProofKeys: Record<string, boolean>;
  progress: ProgressMap;
  onSetLevelFilter: (filter: 'all' | AcademicLevel | 'licence-only') => void;
  onSelectChapter: (chapterId: string) => void;
  onOpenRevision: (chapterId: string) => void;
  onToggleProofKey: (proofKey: string) => void;
  onSetManyProofKeys: (keys: string[], open: boolean) => void;
  onSetStatus: (id: string, status: MasteryStatus) => void;
  onToggleBookmark: (id: string) => void;
  onNavigate: (route: AppRoute) => void;
  onOpenLatexStudio: (doc: LatexStudioDoc) => void;
  onExportPdf: (doc: LatexStudioDoc) => void;
}

export const CourseTabView: React.FC<CourseTabViewProps> = ({
  concours,
  accentText,
  chapters,
  filteredChapters,
  activeChapter,
  activeChapterIdx,
  prevChapter,
  nextChapter,
  availableLevels,
  levelFilter,
  openProofKeys,
  progress,
  onSetLevelFilter,
  onSelectChapter,
  onOpenRevision,
  onToggleProofKey,
  onSetManyProofKeys,
  onSetStatus,
  onToggleBookmark,
  onNavigate,
  onOpenLatexStudio,
  onExportPdf,
}) => {
  const chapterSections = extractChapterSections(activeChapter.id, activeChapter.blocks);
  const chapterProofKeys = activeChapter.blocks
    .map((b, idx) => (b.proof ? `${activeChapter.id}-proof-${idx}` : null))
    .filter((k): k is string => Boolean(k));
  const allProofsOpen =
    chapterProofKeys.length > 0 && chapterProofKeys.every((k) => Boolean(openProofKeys[k]));
  const firstCounterexampleIdx = activeChapter.blocks.findIndex(
    (b) => b.kind === 'counterexample'
  );

  const scrollToAnchor = (anchorId: string) => {
    const el = document.getElementById(anchorId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-start">
    {/* Compact Mobile & Tablet Chapter Picker (< lg) */}
    <div className="no-print lg:hidden p-3.5 sm:p-4 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] space-y-3">
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => onSetLevelFilter('all')}
          className={`min-h-[36px] px-3 py-1 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 cursor-pointer ${
            levelFilter === 'all'
              ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-slate-100 dark:text-slate-950 dark:border-slate-100'
              : 'bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-700 dark:text-slate-300 border-stone-200 dark:border-slate-700'
          }`}
        >
          Tous ({chapters.length})
        </button>
        {availableLevels.map((lvl) => (
          <button
            key={lvl}
            type="button"
            onClick={() => onSetLevelFilter(lvl)}
            className={`min-h-[36px] px-3 py-1 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 cursor-pointer ${
              levelFilter === lvl
                ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-slate-100 dark:text-slate-950 dark:border-slate-100'
                : 'bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-700 dark:text-slate-300 border-stone-200 dark:border-slate-700'
            }`}
          >
            {lvl === 'Secondaire / Didactique' ? 'Secondaire' : lvl}
          </button>
        ))}
        <button
          type="button"
          onClick={() => onSetLevelFilter('licence-only')}
          className={`min-h-[36px] px-3 py-1 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 cursor-pointer ${
            levelFilter === 'licence-only'
              ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-slate-100 dark:text-slate-950 dark:border-slate-100'
              : 'bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-700 dark:text-slate-300 border-stone-200 dark:border-slate-700'
          }`}
        >
          Synthèses L1–L3
        </button>
      </div>

      <div>
        <label htmlFor="mobile-course-select" className="sr-only">
          Choisir un chapitre de cours
        </label>
        <select
          id="mobile-course-select"
          value={activeChapter.id}
          onChange={(e) => onSelectChapter(e.target.value)}
          className="w-full min-h-[44px] px-3 py-2 text-sm font-medium rounded-lg border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-900 dark:text-slate-100"
        >
          {filteredChapters.map((ch) => (
            <option key={ch.id} value={ch.id}>
              {formatChapterCode(ch)} — {formatPlainMathText(ch.title)}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          disabled={!prevChapter}
          onClick={() => prevChapter && onSelectChapter(prevChapter.id)}
          className="inline-flex items-center gap-1 min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-md border border-stone-200 dark:border-slate-700 text-zinc-700 dark:text-slate-300 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Précédent</span>
        </button>
        <span className="text-xs font-mono tabular-nums text-zinc-500 dark:text-slate-400">
          {activeChapterIdx >= 0 ? `${activeChapterIdx + 1}/${filteredChapters.length}` : ''}
        </span>
        <button
          type="button"
          disabled={!nextChapter}
          onClick={() => nextChapter && onSelectChapter(nextChapter.id)}
          className="inline-flex items-center gap-1 min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-md border border-stone-200 dark:border-slate-700 text-zinc-700 dark:text-slate-300 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
        >
          <span>Suivant</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>

    {/* Desktop Chapter Sidebar (lg+ only) */}
    <aside className="no-print hidden lg:block lg:col-span-4 min-w-0 space-y-3 lg:sticky lg:top-22">
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-semibold text-zinc-500 dark:text-slate-400">
            Chapitres du programme ({filteredChapters.length}/{chapters.length})
          </h2>
        </div>

        <div
          aria-label="Filtrer les chapitres par niveau universitaire"
          className="flex flex-wrap items-center gap-1"
        >
          <button
            type="button"
            onClick={() => onSetLevelFilter('all')}
            className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
              levelFilter === 'all'
                ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-slate-100 dark:text-slate-950 dark:border-slate-100'
                : 'bg-white dark:bg-[#161D2B] text-zinc-700 dark:text-slate-300 border-stone-200 dark:border-slate-800 hover:bg-stone-100 dark:hover:bg-slate-800'
            }`}
          >
            Tous
          </button>
          {availableLevels.map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => onSetLevelFilter(lvl)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                levelFilter === lvl
                  ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-slate-100 dark:text-slate-950 dark:border-slate-100'
                  : 'bg-white dark:bg-[#161D2B] text-zinc-700 dark:text-slate-300 border-stone-200 dark:border-slate-800 hover:bg-stone-100 dark:hover:bg-slate-800'
              }`}
            >
              {lvl === 'Secondaire / Didactique' ? 'Secondaire' : lvl}
            </button>
          ))}
          <button
            type="button"
            onClick={() => onSetLevelFilter('licence-only')}
            className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
              levelFilter === 'licence-only'
                ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-slate-100 dark:text-slate-950 dark:border-slate-100'
                : 'bg-white dark:bg-[#161D2B] text-zinc-700 dark:text-slate-300 border-stone-200 dark:border-slate-800 hover:bg-stone-100 dark:hover:bg-slate-800'
            }`}
          >
            Synthèses L1–L3
          </button>
        </div>
      </div>

      <nav
        aria-label="Liste des chapitres du cours"
        className="space-y-1.5 lg:max-h-[70vh] lg:overflow-y-auto lg:pr-1"
      >
        {filteredChapters.map((ch) => {
          const isSelected = ch.id === activeChapter.id;
          const chProg = getItemProgress(progress, ch.id);
          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => onSelectChapter(ch.id)}
              aria-current={isSelected ? 'true' : undefined}
              className={`w-full text-left px-4 py-3 rounded-lg border transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-white dark:bg-[#161D2B] border-[#1E3A8A] dark:border-blue-400 text-zinc-950 dark:text-white shadow-xs'
                  : 'bg-transparent border-stone-200 dark:border-slate-800 text-zinc-700 dark:text-slate-300 hover:bg-white/80 dark:hover:bg-[#161D2B]/70'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs text-zinc-500 dark:text-slate-400 mb-1">
                <span className="font-mono tabular-nums truncate">
                  {ch.isLicenceSynthesis ? 'Synthèse' : String(ch.order).padStart(2, '0')} ·{' '}
                  {ch.level === 'Secondaire / Didactique' ? 'Secondaire' : ch.level} · {ch.domain}
                </span>
                {chProg.status !== 'non-vu' && (
                  <span className="font-medium text-emerald-700 dark:text-emerald-400 shrink-0">
                    {chProg.status === 'maitrise' ? 'Maîtrisé' : 'À revoir'}
                  </span>
                )}
              </div>
              <div className="text-sm font-medium leading-snug">
                <MathText text={ch.title} as="span" />
              </div>
            </button>
          );
        })}
      </nav>
    </aside>

    {/* Main Course Reader */}
    <article
      id={`item-${activeChapter.id}`}
      className="scroll-mt-20 lg:col-span-8 min-w-0 p-4 sm:p-7 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] space-y-6 sm:space-y-7"
    >
      <header className="space-y-4 pb-5 border-b border-stone-200 dark:border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4">
          <div className="space-y-1">
            <div className="text-xs text-zinc-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
              <span className="font-mono tabular-nums">{formatChapterCode(activeChapter)}</span>
              <span aria-hidden="true">·</span>
              <span className={`font-semibold ${accentText}`}>
                {activeChapter.level === 'Secondaire / Didactique' ? 'Secondaire' : activeChapter.level}
              </span>
              <span aria-hidden="true">·</span>
              <span>{activeChapter.domain}</span>
            </div>
            <h2 className="font-editorial text-xl sm:text-3xl font-semibold text-zinc-950 dark:text-white leading-tight">
              <MathText text={activeChapter.title} as="span" />
            </h2>
          </div>

          <ProgressControls
            itemId={activeChapter.id}
            itemTitle={activeChapter.title}
            progress={getItemProgress(progress, activeChapter.id)}
            onSetStatus={onSetStatus}
            onToggleBookmark={onToggleBookmark}
            onOpenLatex={
              activeChapter.latexSource
                ? () =>
                    onOpenLatexStudio({
                      title: activeChapter.title,
                      source: activeChapter.latexSource!,
                      latexPath: activeChapter.latexPath,
                    })
                : undefined
            }
            onExportPdf={
              activeChapter.latexSource
                ? () =>
                    onExportPdf({
                      title: activeChapter.title,
                      source: activeChapter.latexSource!,
                      latexPath: activeChapter.latexPath,
                    })
                : undefined
            }
          />
        </div>

        <div className="no-print flex flex-wrap items-center gap-2 pt-0.5">
          <button
            type="button"
            onClick={() => onOpenRevision(activeChapter.id)}
            className="inline-flex items-center gap-1.5 min-h-[38px] sm:min-h-0 px-3 py-1.5 text-xs font-medium rounded-md border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-[#1E3A8A] dark:text-blue-400 hover:border-[#1E3A8A] transition-colors cursor-pointer"
          >
            <span>Ouvrir le résumé de cours</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          {chapterProofKeys.length > 0 && (
            <button
              type="button"
              data-testid="toggle-all-proofs-btn"
              onClick={() => onSetManyProofKeys(chapterProofKeys, !allProofsOpen)}
              className="inline-flex items-center gap-1.5 min-h-[38px] sm:min-h-0 px-3 py-1.5 text-xs font-medium rounded-md border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-700 dark:text-slate-200 hover:border-[#1E3A8A] transition-colors cursor-pointer"
            >
              {allProofsOpen ? (
                <ChevronsDownUp className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ChevronsUpDown className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>
                {allProofsOpen
                  ? 'Replier les démonstrations'
                  : `Déplier les démonstrations (${chapterProofKeys.length})`}
              </span>
            </button>
          )}
        </div>

        <p className="math-reader-text text-[15px] sm:text-[15.5px] leading-relaxed text-zinc-700 dark:text-slate-300 max-w-prose">
          <MathText text={activeChapter.summary} as="span" />
        </p>

        <div className="p-4 rounded-lg border border-stone-200 dark:border-slate-800 bg-[#FAFAF8] dark:bg-[#0F141E] space-y-2">
          <h3 className="text-xs font-semibold text-zinc-700 dark:text-slate-300">
            Attendus du programme pour ce chapitre
          </h3>
          <ul className="space-y-1.5 text-sm text-zinc-700 dark:text-slate-300 list-disc pl-5">
            {activeChapter.objectives.map((obj, idx) => (
              <li key={idx}>
                <MathText text={obj} as="span" />
              </li>
            ))}
          </ul>
        </div>

        {chapterSections.length >= 2 && (
          <nav
            aria-label="Sommaire du chapitre"
            data-testid="chapter-toc"
            className="no-print p-3.5 sm:p-4 rounded-lg border border-stone-200 dark:border-slate-800 bg-[#F7F6F2] dark:bg-[#101622] space-y-2.5"
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-700 dark:text-slate-300">
              <ListTree className="w-3.5 h-3.5 text-zinc-500 dark:text-slate-400" aria-hidden="true" />
              <span>Sommaire du chapitre</span>
            </div>
            <ol className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-xs">
              {chapterSections.map((sec, sIdx) => (
                <li key={sec.id}>
                  <button
                    type="button"
                    onClick={() => scrollToAnchor(sec.id)}
                    className="w-full text-left py-1 text-zinc-700 dark:text-slate-300 hover:text-[#1E3A8A] dark:hover:text-blue-400 hover:underline inline-flex items-baseline gap-2 cursor-pointer"
                  >
                    <span className="font-mono text-[11px] tabular-nums text-zinc-400 dark:text-slate-500 shrink-0">
                      {String(sIdx + 1).padStart(2, '0')}
                    </span>
                    <span className="leading-snug">
                      <MathText text={sec.title} as="span" />
                    </span>
                  </button>
                </li>
              ))}
              {firstCounterexampleIdx >= 0 && (
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToAnchor(`counterex-${activeChapter.id}`)}
                    className="w-full text-left py-1 text-rose-800 dark:text-rose-300 hover:underline inline-flex items-baseline gap-2 cursor-pointer"
                  >
                    <span className="font-mono text-[11px] shrink-0">↳</span>
                    <span className="leading-snug">Contre-exemple clé du chapitre</span>
                  </button>
                </li>
              )}
            </ol>
          </nav>
        )}
      </header>

      {/* Structured Mathematical Blocks */}
      <div className="space-y-5">
        {activeChapter.blocks.map((block, idx) => {
          const proofKey = `${activeChapter.id}-proof-${idx}`;
          const proofOpen = Boolean(openProofKeys[proofKey]);
          const prevSection = idx > 0 ? activeChapter.blocks[idx - 1].sectionTitle : undefined;
          const showSectionHeader =
            Boolean(block.sectionTitle) && block.sectionTitle !== prevSection;

          return (
            <React.Fragment key={idx}>
              {showSectionHeader && block.sectionTitle && (
                <h3
                  id={`sec-${activeChapter.id}-${idx}`}
                  className="scroll-mt-24 font-editorial text-xl font-semibold text-zinc-950 dark:text-white pt-4 pb-1.5 border-b border-stone-200 dark:border-slate-800"
                >
                  <MathText text={block.sectionTitle} as="span" />
                </h3>
              )}
              <div
                id={idx === firstCounterexampleIdx ? `counterex-${activeChapter.id}` : undefined}
                className={idx === firstCounterexampleIdx ? 'scroll-mt-24' : undefined}
              >
                <MathBlockCard
                  block={block}
                  proofOpen={proofOpen}
                  onToggleProof={block.proof ? () => onToggleProofKey(proofKey) : undefined}
                />
              </div>
            </React.Fragment>
          );
        })}
      </div>

      {/* Interconnected Resources */}
      <footer className="pt-5 border-t border-stone-200 dark:border-slate-800 space-y-4">
        <h3 className="font-editorial text-lg sm:text-xl font-semibold text-zinc-950 dark:text-white">
          Prolonger ce chapitre
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-4">
          <div className="p-4 rounded-lg border border-stone-200 dark:border-slate-800 bg-[#FAFAF8] dark:bg-[#0F141E] space-y-2">
            <p className="text-xs font-semibold text-zinc-500 dark:text-slate-400">Méthodes</p>
            {activeChapter.relatedMethodIds.length === 0 ? (
              <p className="text-xs text-zinc-500">Voir l’onglet Méthodes</p>
            ) : (
              <ul className="space-y-2">
                {activeChapter.relatedMethodIds.map((mId) => {
                  const m = getMethodById(mId);
                  if (!m) return null;
                  return (
                    <li key={mId}>
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate({ page: m.concours, tab: 'methodes', itemId: m.id })
                        }
                        className="text-left text-xs font-medium text-[#1E3A8A] dark:text-blue-400 hover:underline cursor-pointer"
                      >
                        <MathText text={m.title} as="span" /> →
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="p-4 rounded-lg border border-stone-200 dark:border-slate-800 bg-[#FAFAF8] dark:bg-[#0F141E] space-y-2">
            <p className="text-xs font-semibold text-zinc-500 dark:text-slate-400">Exercices</p>
            <ul className="space-y-2">
              {activeChapter.relatedExerciseIds.map((exId) => {
                const ex = getExerciseById(exId);
                if (!ex) return null;
                return (
                  <li key={exId}>
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate({ page: ex.concours, tab: 'exercices', itemId: ex.id })
                      }
                      className="text-left text-xs font-medium text-[#1E3A8A] dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      <MathText text={ex.title} as="span" /> (Niv. {ex.difficulty}) →
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="p-4 rounded-lg border border-stone-200 dark:border-slate-800 bg-[#FAFAF8] dark:bg-[#0F141E] space-y-2">
            <p className="text-xs font-semibold text-zinc-500 dark:text-slate-400">
              Démonstrations
            </p>
            <ul className="space-y-2">
              {activeChapter.relatedDemoIds.map((dId) => {
                const d = getDemoById(dId);
                if (!d) return null;
                return (
                  <li key={dId}>
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate({ page: concours, tab: 'demonstrations', itemId: d.id })
                      }
                      className="text-left text-xs font-medium text-[#1E3A8A] dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      <MathText text={d.title} as="span" /> →
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        {/* Bottom Prev / Next Chapter Bar */}
        {(prevChapter || nextChapter) && (
          <div className="no-print flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-4 border-t border-stone-200 dark:border-slate-800">
            {prevChapter ? (
              <button
                type="button"
                onClick={() => onSelectChapter(prevChapter.id)}
                className="min-w-0 sm:max-w-[48%] inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 text-xs font-medium rounded-lg border border-stone-200 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-700 dark:text-slate-200 hover:border-[#1E3A8A] transition-colors cursor-pointer text-left"
              >
                <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {formatChapterCode(prevChapter)} · {formatPlainMathText(prevChapter.title)}
                </span>
              </button>
            ) : (
              <span />
            )}

            {nextChapter && (
              <button
                type="button"
                onClick={() => onSelectChapter(nextChapter.id)}
                className="min-w-0 sm:max-w-[48%] inline-flex items-center justify-end gap-2 min-h-[40px] px-3.5 py-2 text-xs font-medium rounded-lg border border-stone-200 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-700 dark:text-slate-200 hover:border-[#1E3A8A] transition-colors cursor-pointer text-right"
              >
                <span className="truncate">
                  {formatChapterCode(nextChapter)} · {formatPlainMathText(nextChapter.title)}
                </span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </footer>
    </article>
  </div>
  );
};
