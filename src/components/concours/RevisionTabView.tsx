import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Eye, EyeOff } from 'lucide-react';
import type {
  AcademicLevel,
  ConcoursId,
  MasteryStatus,
  ProgressMap,
  RevisionSheet,
} from '../../types/content';
import { formatPlainMathText } from '../../utils/chapterGrouping';
import { buildRevisionLatexSource } from '../../utils/latexCorpusBuilder';
import { getItemProgress } from '../../utils/progressStore';
import type { LatexStudioDoc } from '../LatexStudioModal';
import { MathBlockCard } from '../MathBlockCard';
import { MathText } from '../MathText';
import { ProgressControls } from '../ProgressControls';

interface RevisionTabViewProps {
  concours: ConcoursId;
  accentText: string;
  revisions: RevisionSheet[];
  filteredRevisions: RevisionSheet[];
  activeRevision: RevisionSheet;
  activeRevisionIdx: number;
  prevRevision?: RevisionSheet;
  nextRevision?: RevisionSheet;
  availableLevels: AcademicLevel[];
  levelFilter: 'all' | AcademicLevel | 'licence-only';
  progress: ProgressMap;
  onSetLevelFilter: (filter: 'all' | AcademicLevel | 'licence-only') => void;
  onSelectRevision: (revisionId: string) => void;
  onOpenCourse: (chapterId: string) => void;
  onJumpToChapterTab: (
    chapterId: string,
    tab: 'methodes' | 'exercices' | 'demonstrations',
    itemId: string
  ) => void;
  onSetStatus: (id: string, status: MasteryStatus) => void;
  onToggleBookmark: (id: string) => void;
  onOpenLatexStudio: (doc: LatexStudioDoc) => void;
  onExportPdf: (doc: LatexStudioDoc) => void;
}

export const RevisionTabView: React.FC<RevisionTabViewProps> = ({
  accentText,
  revisions,
  filteredRevisions,
  activeRevision,
  activeRevisionIdx,
  prevRevision,
  nextRevision,
  availableLevels,
  levelFilter,
  progress,
  onSetLevelFilter,
  onSelectRevision,
  onOpenCourse,
  onJumpToChapterTab,
  onSetStatus,
  onToggleBookmark,
  onOpenLatexStudio,
  onExportPdf,
}) => {
  const [selfTestMode, setSelfTestMode] = useState(false);
  const [revealedBlocks, setRevealedBlocks] = useState<Record<number, boolean>>({});
  const [revealedFormulas, setRevealedFormulas] = useState<Record<number, boolean>>({});

  useEffect(() => {
    setRevealedBlocks({});
    setRevealedFormulas({});
  }, [activeRevision.id]);

  const handleToggleSelfTest = () => {
    setSelfTestMode((prev) => {
      const next = !prev;
      if (next) {
        setRevealedBlocks({});
        setRevealedFormulas({});
      }
      return next;
    });
  };

  const handleRevealAll = () => {
    const allB: Record<number, boolean> = {};
    activeRevision.essentialBlocks.forEach((_, i) => {
      allB[i] = true;
    });
    const allF: Record<number, boolean> = {};
    activeRevision.keyFormulas.forEach((_, i) => {
      allF[i] = true;
    });
    setRevealedBlocks(allB);
    setRevealedFormulas(allF);
  };

  return (
  <div
    className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-start"
    data-testid="fiches-express-workspace"
  >
    {/* Compact Mobile & Tablet Revision Picker (< lg) */}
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
          Tous ({revisions.length})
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
        <label htmlFor="mobile-revision-select" className="sr-only">
          Choisir un résumé de cours
        </label>
        <select
          id="mobile-revision-select"
          value={activeRevision.id}
          onChange={(e) => onSelectRevision(e.target.value)}
          className="w-full min-h-[44px] px-3 py-2 text-sm font-medium rounded-lg border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-900 dark:text-slate-100"
        >
          {filteredRevisions.map((sheet) => (
            <option key={sheet.id} value={sheet.id}>
              {sheet.isLicenceSynthesis
                ? `Synthèse ${sheet.level}`
                : `Chapitre ${String(sheet.chapterOrder).padStart(2, '0')}`}{' '}
              — {formatPlainMathText(sheet.chapterTitle)}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          disabled={!prevRevision}
          onClick={() => prevRevision && onSelectRevision(prevRevision.id)}
          className="inline-flex items-center gap-1 min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-md border border-stone-200 dark:border-slate-700 text-zinc-700 dark:text-slate-300 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Précédent</span>
        </button>
        <span className="text-xs font-mono tabular-nums text-zinc-500 dark:text-slate-400">
          {activeRevisionIdx >= 0 ? `${activeRevisionIdx + 1}/${filteredRevisions.length}` : ''}
        </span>
        <button
          type="button"
          disabled={!nextRevision}
          onClick={() => nextRevision && onSelectRevision(nextRevision.id)}
          className="inline-flex items-center gap-1 min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-md border border-stone-200 dark:border-slate-700 text-zinc-700 dark:text-slate-300 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
        >
          <span>Suivant</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>

    {/* Left Chapter Index Sidebar (Desktop lg+ only) */}
    <aside className="no-print hidden lg:block lg:col-span-4 min-w-0 space-y-3 lg:sticky lg:top-22">
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-semibold text-zinc-500 dark:text-slate-400">
            Résumés par chapitre ({filteredRevisions.length}/{revisions.length})
          </h2>
        </div>

        <div
          aria-label="Filtrer les résumés de cours par niveau"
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
        aria-label="Index des résumés de cours par chapitre"
        className="space-y-1.5 lg:max-h-[70vh] lg:overflow-y-auto lg:pr-1"
      >
        {filteredRevisions.map((sheet) => {
          const isSelected = sheet.id === activeRevision.id;
          const revProg = getItemProgress(progress, sheet.id);
          return (
            <button
              key={sheet.id}
              type="button"
              onClick={() => onSelectRevision(sheet.id)}
              aria-current={isSelected ? 'true' : undefined}
              className={`w-full text-left px-4 py-3 rounded-lg border transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-white dark:bg-[#161D2B] border-[#1E3A8A] dark:border-blue-400 text-zinc-950 dark:text-white shadow-xs'
                  : 'bg-transparent border-stone-200 dark:border-slate-800 text-zinc-700 dark:text-slate-300 hover:bg-white/80 dark:hover:bg-[#161D2B]/70'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs text-zinc-500 dark:text-slate-400 mb-1">
                <span className="font-mono tabular-nums truncate">
                  {sheet.isLicenceSynthesis ? 'Synthèse' : String(sheet.chapterOrder).padStart(2, '0')} ·{' '}
                  {sheet.level === 'Secondaire / Didactique' ? 'Secondaire' : sheet.level} ·{' '}
                  {sheet.essentialBlocks.length} énoncés
                </span>
                {revProg.status !== 'non-vu' && (
                  <span className="font-medium text-emerald-700 dark:text-emerald-400 shrink-0">
                    {revProg.status === 'maitrise' ? 'Maîtrisé' : 'À revoir'}
                  </span>
                )}
              </div>
              <div className="text-sm font-medium leading-snug">
                <MathText text={sheet.chapterTitle} as="span" />
              </div>
            </button>
          );
        })}
      </nav>
    </aside>

    {/* Right Structured Résumé de Cours Reader */}
    <article
      id={`item-${activeRevision.id}`}
      data-testid={`revision-sheet-${activeRevision.id}`}
      className="scroll-mt-20 lg:col-span-8 min-w-0 p-4 sm:p-7 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] space-y-6 sm:space-y-7"
    >
      <header className="space-y-4 pb-5 border-b border-stone-200 dark:border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4">
          <div className="space-y-1">
            <div className="text-xs text-zinc-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
              <span className="font-mono tabular-nums">
                {activeRevision.isLicenceSynthesis
                  ? `Synthèse ${activeRevision.level}`
                  : `Chapitre ${String(activeRevision.chapterOrder).padStart(2, '0')}`}
              </span>
              <span aria-hidden="true">·</span>
              <span className={`font-semibold ${accentText}`}>
                {activeRevision.level === 'Secondaire / Didactique' ? 'Secondaire' : activeRevision.level}
              </span>
              <span aria-hidden="true">·</span>
              <span>Résumé de cours</span>
            </div>
            <h2 className="font-editorial text-xl sm:text-3xl font-semibold text-zinc-950 dark:text-white leading-tight">
              <MathText text={activeRevision.chapterTitle} as="span" />
            </h2>
          </div>

          <ProgressControls
            itemId={activeRevision.id}
            itemTitle={activeRevision.title}
            progress={getItemProgress(progress, activeRevision.id)}
            onSetStatus={onSetStatus}
            onToggleBookmark={onToggleBookmark}
            onOpenLatex={() =>
              onOpenLatexStudio({
                title: activeRevision.title,
                source: buildRevisionLatexSource(activeRevision),
                latexPath: activeRevision.latexPath,
              })
            }
            onExportPdf={() =>
              onExportPdf({
                title: activeRevision.title,
                source: buildRevisionLatexSource(activeRevision),
                latexPath: activeRevision.latexPath,
              })
            }
          />
        </div>

        {/* Quick Cross-Navigation Strip */}
        <div className="no-print flex flex-wrap items-center gap-2 pt-0.5">
          <button
            type="button"
            onClick={() => onOpenCourse(activeRevision.chapterId)}
            className="inline-flex items-center gap-1.5 min-h-[38px] sm:min-h-0 px-3 py-1.5 text-xs font-medium rounded-md bg-[#1E3A8A] text-white hover:bg-[#172D6B] dark:bg-blue-500 dark:text-slate-950 dark:hover:bg-blue-400 transition-colors cursor-pointer"
          >
            <span>Cours complet</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          {activeRevision.linkedMethodIds.length > 0 && (
            <button
              type="button"
              onClick={() =>
                onJumpToChapterTab(
                  activeRevision.chapterId,
                  'methodes',
                  activeRevision.linkedMethodIds[0]
                )
              }
              className="px-3 py-1.5 text-xs font-medium rounded-md border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-800 dark:text-slate-200 hover:border-[#1E3A8A] transition-colors cursor-pointer"
            >
              Méthodes ({activeRevision.linkedMethodIds.length})
            </button>
          )}
          {activeRevision.linkedExerciseIds.length > 0 && (
            <button
              type="button"
              onClick={() =>
                onJumpToChapterTab(
                  activeRevision.chapterId,
                  'exercices',
                  activeRevision.linkedExerciseIds[0]
                )
              }
              className="px-3 py-1.5 text-xs font-medium rounded-md border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-800 dark:text-slate-200 hover:border-[#1E3A8A] transition-colors cursor-pointer"
            >
              Exercices ({activeRevision.linkedExerciseIds.length})
            </button>
          )}
          {activeRevision.linkedDemoIds.length > 0 && (
            <button
              type="button"
              onClick={() =>
                onJumpToChapterTab(
                  activeRevision.chapterId,
                  'demonstrations',
                  activeRevision.linkedDemoIds[0]
                )
              }
              className="px-3 py-1.5 text-xs font-medium rounded-md border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-800 dark:text-slate-200 hover:border-[#1E3A8A] transition-colors cursor-pointer"
            >
              Démonstrations ({activeRevision.linkedDemoIds.length})
            </button>
          )}
          <button
            type="button"
            data-testid="revision-self-test-toggle"
            aria-pressed={selfTestMode}
            onClick={handleToggleSelfTest}
            className={`inline-flex items-center gap-1.5 min-h-[38px] sm:min-h-0 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
              selfTestMode
                ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-slate-100 dark:text-slate-950 dark:border-slate-100'
                : 'border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-800 dark:text-slate-200 hover:border-[#1E3A8A]'
            }`}
          >
            {selfTestMode ? (
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{selfTestMode ? 'Quitter l’auto-test' : 'Mode auto-test'}</span>
          </button>
          {selfTestMode && (
            <button
              type="button"
              onClick={handleRevealAll}
              className="px-2.5 py-1.5 text-xs font-medium text-[#1E3A8A] dark:text-blue-400 hover:underline cursor-pointer"
            >
              Tout révéler
            </button>
          )}
        </div>
      </header>

      {/* Essential Definitions & Theorems */}
      <section className="space-y-4" aria-labelledby="rev-theorems-heading">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-1.5 border-b border-stone-200 dark:border-slate-800">
          <h3
            id="rev-theorems-heading"
            className="font-editorial text-xl font-semibold text-zinc-950 dark:text-white"
          >
            Définitions, théorèmes et propositions essentiels
          </h3>
          <span className="text-xs font-mono tabular-nums text-zinc-500 dark:text-slate-400">
            {activeRevision.essentialBlocks.length} énoncé
            {activeRevision.essentialBlocks.length > 1 ? 's' : ''}
          </span>
        </div>

        <div className="space-y-4">
          {activeRevision.essentialBlocks.map((block, idx) => {
            const prevSec =
              idx > 0 ? activeRevision.essentialBlocks[idx - 1].sectionTitle : undefined;
            const showSec = Boolean(block.sectionTitle) && block.sectionTitle !== prevSec;
            return (
              <React.Fragment key={idx}>
                {showSec && block.sectionTitle && (
                  <h4 className="font-editorial text-lg font-semibold text-zinc-900 dark:text-slate-100 pt-2">
                    <MathText text={block.sectionTitle} as="span" />
                  </h4>
                )}
                <MathBlockCard
                  block={block}
                  compact
                  masked={selfTestMode && !revealedBlocks[idx]}
                  onReveal={() =>
                    setRevealedBlocks((prev) => ({
                      ...prev,
                      [idx]: true,
                    }))
                  }
                />
              </React.Fragment>
            );
          })}
        </div>
      </section>

      {/* Key Formulas */}
      {activeRevision.keyFormulas.length > 0 && (
        <section className="space-y-3 pt-2" aria-labelledby="rev-formulas-heading">
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-1.5 border-b border-stone-200 dark:border-slate-800">
            <h3
              id="rev-formulas-heading"
              className="font-editorial text-xl font-semibold text-zinc-950 dark:text-white"
            >
              Formules clés à retenir
            </h3>
            <span className="text-xs font-mono tabular-nums text-zinc-500 dark:text-slate-400">
              {activeRevision.keyFormulas.length} formule
              {activeRevision.keyFormulas.length > 1 ? 's' : ''}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2.5">
            {activeRevision.keyFormulas.map((kf, idx) => {
              const formulaMasked = selfTestMode && !revealedFormulas[idx];
              return (
                <div
                  key={idx}
                  className="rounded-lg border border-stone-200 dark:border-slate-700 overflow-hidden"
                >
                  <div className="px-4 py-1.5 bg-[#F4F5F8] dark:bg-[#192132] border-b border-stone-200 dark:border-slate-700 text-xs font-semibold text-zinc-700 dark:text-slate-300">
                    <MathText text={kf.label} as="span" />
                  </div>
                  <div className="px-4 py-2.5 bg-[#FCFCFA] dark:bg-[#0F141E] text-zinc-950 dark:text-white overflow-x-auto">
                    {formulaMasked ? (
                      <button
                        type="button"
                        data-testid={`reveal-formula-${idx}`}
                        onClick={() =>
                          setRevealedFormulas((prev) => ({
                            ...prev,
                            [idx]: true,
                          }))
                        }
                        className="no-print w-full min-h-[40px] px-3 py-2 rounded-md border border-dashed border-stone-300 dark:border-slate-700 text-xs font-medium text-[#1E3A8A] dark:text-blue-400 hover:border-[#1E3A8A] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Révéler la formule</span>
                      </button>
                    ) : (
                      <div className="math-reader-text">
                        <MathText text={`$$${kf.formula}$$`} />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Hypotheses Watch & Jury Traps */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
        <div className="rounded-lg border border-stone-200 dark:border-slate-800 overflow-hidden">
          <div className="px-4 py-2 bg-[#F6F5F0] dark:bg-[#181F2C] border-b border-stone-200 dark:border-slate-800 text-xs font-semibold text-zinc-800 dark:text-slate-200">
            Hypothèses & points de méthode à vérifier
          </div>
          <ul className="p-4 bg-white dark:bg-[#131A27] space-y-2 text-sm leading-relaxed text-zinc-700 dark:text-slate-300 list-disc pl-8">
            {activeRevision.hypothesesWatch.map((item, idx) => (
              <li key={idx}>
                <MathText text={item} as="span" />
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-lg border border-amber-200/90 dark:border-amber-900/50 overflow-hidden">
          <div className="px-4 py-2 bg-[#FBF5E6] dark:bg-[#261F14] border-b border-amber-200/80 dark:border-amber-900/50 text-xs font-semibold text-amber-900 dark:text-amber-300">
            Pièges classiques & contre-exemples (Jury)
          </div>
          <ul className="p-4 bg-[#FFFEFA] dark:bg-[#171614] space-y-2 text-sm leading-relaxed text-zinc-700 dark:text-slate-300 list-disc pl-8">
            {activeRevision.classicTraps.map((item, idx) => (
              <li key={idx}>
                <MathText text={item} as="span" />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <footer className="space-y-4 pt-4 border-t border-stone-200 dark:border-slate-800 text-xs">
        <button
          type="button"
          onClick={() => onOpenCourse(activeRevision.chapterId)}
          className="min-h-[36px] sm:min-h-0 font-medium text-[#1E3A8A] dark:text-blue-400 hover:underline cursor-pointer"
        >
          Revoir le cours complet avec exemples & démonstrations →
        </button>

        {(prevRevision || nextRevision) && (
          <div className="no-print flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-3 border-t border-stone-200 dark:border-slate-800">
            {prevRevision ? (
              <button
                type="button"
                onClick={() => onSelectRevision(prevRevision.id)}
                className="min-w-0 sm:max-w-[48%] inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 text-xs font-medium rounded-lg border border-stone-200 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-700 dark:text-slate-200 hover:border-[#1E3A8A] transition-colors cursor-pointer text-left"
              >
                <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{formatPlainMathText(prevRevision.chapterTitle)}</span>
              </button>
            ) : (
              <span />
            )}

            {nextRevision && (
              <button
                type="button"
                onClick={() => onSelectRevision(nextRevision.id)}
                className="min-w-0 sm:max-w-[48%] inline-flex items-center justify-end gap-2 min-h-[40px] px-3.5 py-2 text-xs font-medium rounded-lg border border-stone-200 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-700 dark:text-slate-200 hover:border-[#1E3A8A] transition-colors cursor-pointer text-right"
              >
                <span className="truncate">{formatPlainMathText(nextRevision.chapterTitle)}</span>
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
