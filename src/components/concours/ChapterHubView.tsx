import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookMarked,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  Eye,
  EyeOff,
  ListTree,
  Moon,
  Sun,
} from 'lucide-react';
import { CONCOURS_META } from '../../data/concoursMeta';
import { ALL_FORMULAIRES, getDemoById, getExerciseById } from '../../data/corpus';
import type {
  AppRoute,
  ChapterSection,
  ConcoursId,
  CourseChapter,
  DifficultyLevel,
  ExigibiliteLevel,
  MasteryStatus,
  ProgressMap,
} from '../../types/content';
import { formatChapterCode, formatPlainMathText } from '../../utils/chapterGrouping';
import { buildRevisionLatexSource } from '../../utils/latexCorpusBuilder';
import type { ChapterBundle } from '../../utils/notionDirectory';
import { getItemProgress } from '../../utils/progressStore';
import { extractChapterSections, type FontScale } from '../../utils/studyTools';
import { DemonstrationCard } from '../DemonstrationCard';
import { ExerciseCard } from '../ExerciseCard';
import type { LatexStudioDoc } from '../LatexStudioModal';
import { MathBlockCard } from '../MathBlockCard';
import { MathText } from '../MathText';
import { ProgressControls } from '../ProgressControls';
import { MethodCard } from './MethodCard';

interface ChapterHubViewProps {
  concours: ConcoursId;
  bundle: ChapterBundle;
  orderedChapters: CourseChapter[];
  activeSection: ChapterSection;
  targetItemId?: string;
  progress: ProgressMap;
  darkMode: boolean;
  fontScale: FontScale;
  onSetFontScale: (scale: FontScale) => void;
  onToggleDarkMode: () => void;
  onSetStatus: (id: string, status: MasteryStatus) => void;
  onToggleBookmark: (id: string) => void;
  onNavigate: (route: AppRoute) => void;
  onOpenLatexStudio: (doc: LatexStudioDoc) => void;
  onExportPdf: (doc: LatexStudioDoc) => void;
  onOpenFormulaire: (formulaireId: string) => void;
}

export const ChapterHubView: React.FC<ChapterHubViewProps> = ({
  concours,
  bundle,
  orderedChapters,
  activeSection,
  targetItemId,
  progress,
  darkMode,
  fontScale,
  onSetFontScale,
  onToggleDarkMode,
  onSetStatus,
  onToggleBookmark,
  onNavigate,
  onOpenLatexStudio,
  onExportPdf,
  onOpenFormulaire,
}) => {
  const meta = CONCOURS_META[concours];
  const { chapter, domainMeta, revision, methods, exercises, demonstrations, oralLessons, stats } =
    bundle;

  const [openProofKeys, setOpenProofKeys] = useState<Record<string, boolean>>({});
  const [selfTestMode, setSelfTestMode] = useState(false);
  const [revealedBlocks, setRevealedBlocks] = useState<Record<number, boolean>>({});
  const [revealedFormulas, setRevealedFormulas] = useState<Record<number, boolean>>({});
  const [exDiffFilter, setExDiffFilter] = useState<DifficultyLevel | 'all'>('all');
  const [exTypeFilter, setExTypeFilter] = useState<'all' | 'Écrit' | 'Oral' | 'Écrit & Oral'>('all');
  const [demoExigFilter, setDemoExigFilter] = useState<'all' | ExigibiliteLevel>('all');
  const [pendingScrollAnchor, setPendingScrollAnchor] = useState<string | null>(null);

  const tablistRef = useRef<HTMLDivElement>(null);

  const accentText =
    concours === 'capes'
      ? 'text-[#1E3A8A] dark:text-blue-400'
      : 'text-[#0F766E] dark:text-teal-400';

  const accentBgButton =
    concours === 'capes'
      ? 'bg-[#1E3A8A] text-white hover:bg-[#172D6B] dark:bg-blue-500 dark:text-slate-950 dark:hover:bg-blue-400'
      : 'bg-[#0F766E] text-white hover:bg-[#115E59] dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400';

  const accentHoverBorder =
    concours === 'capes'
      ? 'hover:border-[#1E3A8A] dark:hover:border-blue-400'
      : 'hover:border-[#0F766E] dark:hover:border-teal-400';

  // Reset local interactive state when switching chapter
  useEffect(() => {
    setSelfTestMode(false);
    setRevealedBlocks({});
    setRevealedFormulas({});
    setExDiffFilter('all');
    setExTypeFilter('all');
    setDemoExigFilter('all');
  }, [chapter.id]);

  // Center active tab on small screens
  useEffect(() => {
    const container = tablistRef.current;
    if (!container) return;
    const activeBtn = container.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
    if (!activeBtn) return;
    const targetLeft =
      activeBtn.offsetLeft - container.clientWidth / 2 + activeBtn.clientWidth / 2;
    container.scrollTo({ left: Math.max(0, targetLeft), behavior: 'auto' });
  }, [activeSection, chapter.id]);

  // Scroll to targeted item or requested course section anchor
  useEffect(() => {
    const anchor = pendingScrollAnchor || (targetItemId ? `item-${targetItemId}` : null);
    if (!anchor) return;
    const timer = window.setTimeout(() => {
      const el = document.getElementById(anchor);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      if (pendingScrollAnchor) setPendingScrollAnchor(null);
    }, 90);
    return () => window.clearTimeout(timer);
  }, [targetItemId, activeSection, pendingScrollAnchor]);

  const chapterIdx = orderedChapters.findIndex((c) => c.id === chapter.id);
  const prevChapter = chapterIdx > 0 ? orderedChapters[chapterIdx - 1] : undefined;
  const nextChapter =
    chapterIdx >= 0 && chapterIdx < orderedChapters.length - 1
      ? orderedChapters[chapterIdx + 1]
      : undefined;

  const chapterSections = useMemo(
    () => extractChapterSections(chapter.id, chapter.blocks),
    [chapter.id, chapter.blocks]
  );

  const chapterProofKeys = useMemo(
    () =>
      chapter.blocks
        .map((b, idx) => (b.proof ? `${chapter.id}-proof-${idx}` : null))
        .filter((k): k is string => Boolean(k)),
    [chapter.id, chapter.blocks]
  );

  const allProofsOpen =
    chapterProofKeys.length > 0 && chapterProofKeys.every((k) => Boolean(openProofKeys[k]));
  const firstCounterexampleIdx = chapter.blocks.findIndex((b) => b.kind === 'counterexample');

  const filteredExercises = useMemo(
    () =>
      exercises.filter((ex) => {
        if (exDiffFilter !== 'all' && ex.difficulty !== exDiffFilter) return false;
        if (exTypeFilter !== 'all' && ex.examType !== exTypeFilter) return false;
        return true;
      }),
    [exercises, exDiffFilter, exTypeFilter]
  );

  const filteredDemos = useMemo(
    () =>
      demonstrations.filter((d) => {
        if (demoExigFilter !== 'all' && d.exigibilite !== demoExigFilter) return false;
        return true;
      }),
    [demonstrations, demoExigFilter]
  );

  const goToSection = (section: ChapterSection, itemId?: string) => {
    onNavigate({
      page: concours,
      tab: section === 'fiche' ? 'fiches' : section === 'accueil' ? 'sommaire' : section,
      chapterId: chapter.id,
      chapterSection: section,
      itemId,
    });
  };

  const goToChapter = (targetId: string, keepSection = false) => {
    const nextSec: ChapterSection = keepSection ? activeSection : 'accueil';
    onNavigate({
      page: concours,
      tab: nextSec === 'fiche' ? 'fiches' : nextSec === 'accueil' ? 'sommaire' : nextSec,
      chapterId: targetId,
      chapterSection: nextSec,
    });
  };

  const jumpToCourseSection = (anchorId: string) => {
    if (activeSection === 'cours') {
      const el = document.getElementById(anchorId);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      setPendingScrollAnchor(anchorId);
      goToSection('cours');
    }
  };

  const sectionTabs: { id: ChapterSection; label: string; count?: number }[] = [
    { id: 'accueil', label: 'Accueil de la notion' },
    { id: 'cours', label: 'Cours', count: chapter.blocks.length },
    ...(revision ? [{ id: 'fiche' as const, label: 'Fiche express', count: revision.essentialBlocks.length }] : []),
    { id: 'methodes', label: 'Méthodes', count: methods.length },
    { id: 'exercices', label: 'Exercices', count: exercises.length },
    { id: 'demonstrations', label: 'Démonstrations', count: demonstrations.length },
    ...(oralLessons.length > 0
      ? [{ id: 'oraux' as const, label: 'Oraux liés', count: oralLessons.length }]
      : []),
  ];

  const levelLabel = chapter.level === 'Secondaire / Didactique' ? 'Secondaire' : chapter.level;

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
    if (!revision) return;
    const allB: Record<number, boolean> = {};
    revision.essentialBlocks.forEach((_, i) => {
      allB[i] = true;
    });
    const allF: Record<number, boolean> = {};
    revision.keyFormulas.forEach((_, i) => {
      allF[i] = true;
    });
    setRevealedBlocks(allB);
    setRevealedFormulas(allF);
  };

  return (
    <div
      className="max-w-[1280px] mx-auto px-4 sm:px-6 py-5 sm:py-8 space-y-6"
      data-testid={`chapter-hub-${chapter.id}`}
    >
      {/* Top Breadcrumb + Quick Chapter Switcher */}
      <div className="no-print flex flex-col md:flex-row md:items-center justify-between gap-3">
        <nav aria-label="Fil d’Ariane" className="text-xs text-zinc-500 dark:text-slate-400">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'home', tab: 'sommaire' })}
                className="hover:text-zinc-900 dark:hover:text-white hover:underline cursor-pointer"
              >
                Accueil
              </button>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="w-3.5 h-3.5" />
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate({ page: concours, tab: 'sommaire' })}
                className="hover:text-zinc-900 dark:hover:text-white hover:underline cursor-pointer"
              >
                {meta.shortName}
              </button>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="w-3.5 h-3.5" />
            </li>
            <li className="hidden sm:inline text-zinc-500 dark:text-slate-400">
              {domainMeta.label}
            </li>
            <li aria-hidden="true" className="hidden sm:inline">
              <ChevronRight className="w-3.5 h-3.5" />
            </li>
            <li aria-current="page" className="font-medium text-zinc-900 dark:text-slate-100">
              {formatChapterCode(chapter)}
            </li>
          </ol>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="back-to-directory-btn"
            onClick={() => onNavigate({ page: concours, tab: 'sommaire' })}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-[#161D2B] text-zinc-800 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Tous les chapitres</span>
          </button>

          <div className="min-w-0 max-w-[240px] sm:max-w-[290px]">
            <label htmlFor="quick-chapter-switcher" className="sr-only">
              Changer de chapitre
            </label>
            <select
              id="quick-chapter-switcher"
              value={chapter.id}
              onChange={(e) => goToChapter(e.target.value, false)}
              className="w-full min-h-[38px] px-2.5 py-1.5 text-xs font-medium rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-[#161D2B] text-zinc-800 dark:text-slate-200 truncate"
            >
              {orderedChapters.map((c) => (
                <option key={c.id} value={c.id}>
                  {formatChapterCode(c)} — {formatPlainMathText(c.title)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Unified Notion Header */}
      <section className="space-y-4 pb-5 border-b border-stone-200 dark:border-slate-800">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0 max-w-4xl">
            <div className="text-xs text-zinc-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
              <span className={`font-mono font-semibold ${accentText}`}>
                {formatChapterCode(chapter)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-zinc-700 dark:text-slate-300">{levelLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{domainMeta.label}</span>
              <span aria-hidden="true">·</span>
              <span>~{chapter.readingMinutes} min</span>
              <span aria-hidden="true">·</span>
              <span>
                Avancement :{' '}
                <strong className="text-zinc-900 dark:text-slate-100">
                  {stats.maitrise}/{stats.total}
                </strong>{' '}
                ({stats.percentMastered}%)
              </span>
            </div>

            <h1 className="font-editorial text-2xl sm:text-3xl lg:text-[34px] font-semibold text-zinc-950 dark:text-white tracking-tight leading-tight">
              <MathText text={chapter.title} as="span" />
            </h1>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
            <ProgressControls
              itemId={chapter.id}
              itemTitle={chapter.title}
              progress={getItemProgress(progress, chapter.id)}
              onSetStatus={onSetStatus}
              onToggleBookmark={onToggleBookmark}
              onOpenLatex={
                chapter.latexSource
                  ? () =>
                      onOpenLatexStudio({
                        title: chapter.title,
                        source: chapter.latexSource!,
                        latexPath: chapter.latexPath,
                      })
                  : undefined
              }
              onExportPdf={
                chapter.latexSource
                  ? () =>
                      onExportPdf({
                        title: chapter.title,
                        source: chapter.latexSource!,
                        latexPath: chapter.latexPath,
                      })
                  : undefined
              }
            />

            {/* Reading Comfort Scale (A- / A / A+) */}
            <div
              role="group"
              aria-label="Taille de lecture"
              data-testid="font-scale-controls"
              className="inline-flex items-center rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-[#161D2B] overflow-hidden"
            >
              {(
                [
                  ['sm', 'A−', 'Texte compact'],
                  ['md', 'A', 'Texte standard'],
                  ['lg', 'A+', 'Texte agrandi'],
                ] as const
              ).map(([scale, label, ariaLabel]) => {
                const active = fontScale === scale;
                return (
                  <button
                    key={scale}
                    type="button"
                    onClick={() => onSetFontScale(scale)}
                    aria-pressed={active}
                    aria-label={ariaLabel}
                    className={`min-h-[38px] px-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-zinc-900 text-white dark:bg-slate-100 dark:text-slate-950'
                        : 'text-zinc-600 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {ALL_FORMULAIRES[0] && (
              <button
                type="button"
                onClick={() => onOpenFormulaire(ALL_FORMULAIRES[0].id)}
                className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-[#161D2B] text-[#1E3A8A] dark:text-blue-300 hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                <BookMarked className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Formulaires</span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={darkMode ? 'Passer en mode clair' : 'Passer en mode sombre'}
              className="inline-flex items-center justify-center min-h-[38px] px-2.5 py-1.5 text-xs font-medium rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-[#161D2B] text-zinc-800 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Internal Chapter Resource Tabs */}
        <div
          ref={tablistRef}
          role="tablist"
          aria-label={`Ressources du chapitre ${formatPlainMathText(chapter.title)}`}
          data-testid="chapter-section-tabs"
          className="no-print flex items-center gap-1 p-1 rounded-lg bg-[#F1EFE9] dark:bg-slate-900 border border-stone-200 dark:border-slate-800 overflow-x-auto no-scrollbar lg:flex-wrap"
        >
          {sectionTabs.map((t) => {
            const isActive = activeSection === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                data-testid={`chapter-tab-${t.id}`}
                onClick={() => goToSection(t.id)}
                className={`min-h-[40px] sm:min-h-0 px-3 py-2 text-xs sm:text-[13px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-white dark:bg-[#161D2B] text-zinc-950 dark:text-white shadow-xs border border-stone-200/80 dark:border-slate-700'
                    : 'text-zinc-600 dark:text-slate-400 hover:text-zinc-950 dark:hover:text-white border border-transparent'
                }`}
              >
                <span>{t.label}</span>
                {typeof t.count === 'number' && (
                  <span className="text-[11px] font-mono tabular-nums text-zinc-400 dark:text-slate-500">
                    {t.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* ===================================================================== */}
      {/* TAB 1: ACCUEIL DE LA NOTION (Bibm@th Notion Landing Hub)              */}
      {/* ===================================================================== */}
      {activeSection === 'accueil' && (
        <div className="space-y-7 sm:space-y-8" data-testid="chapter-overview-panel">
          {/* Summary + Official Objectives */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-7 p-5 sm:p-6 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <h2 className="font-editorial text-lg sm:text-xl font-semibold text-zinc-950 dark:text-white">
                  Présentation de la notion
                </h2>
                <p className="math-reader-text text-[15px] leading-relaxed text-zinc-700 dark:text-slate-300">
                  <MathText text={chapter.summary} as="span" />
                </p>
                {chapter.programRef && (
                  <p className="text-xs text-zinc-500 dark:text-slate-400 pt-1">
                    Référence programme : {chapter.programRef}
                  </p>
                )}
              </div>

              <div className="no-print flex flex-wrap items-center gap-2.5 pt-3 border-t border-stone-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => goToSection('cours')}
                  className={`inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors cursor-pointer ${accentBgButton}`}
                >
                  <span>Ouvrir le cours complet</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                {revision && (
                  <button
                    type="button"
                    onClick={() => goToSection('fiche')}
                    className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 text-xs sm:text-sm font-medium rounded-lg border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-800 dark:text-slate-200 hover:border-[#1E3A8A] transition-colors cursor-pointer"
                  >
                    <span>Fiche express & auto-test</span>
                  </button>
                )}
              </div>
            </div>

            <div className="lg:col-span-5 p-5 sm:p-6 rounded-xl border border-stone-200 dark:border-slate-800 bg-[#F7F6F2] dark:bg-[#121825] space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-editorial text-lg font-semibold text-zinc-950 dark:text-white">
                  Attendus du programme
                </h2>
                <span className="text-xs font-mono tabular-nums text-zinc-500 dark:text-slate-400">
                  {stats.percentMastered}% maîtrisé
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-stone-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    concours === 'capes'
                      ? 'bg-[#1E3A8A] dark:bg-blue-400'
                      : 'bg-[#0F766E] dark:bg-teal-400'
                  }`}
                  style={{ width: `${stats.percentMastered}%` }}
                />
              </div>
              <ul className="space-y-1.5 text-sm text-zinc-700 dark:text-slate-300 list-disc pl-5 leading-relaxed">
                {chapter.objectives.map((obj, idx) => (
                  <li key={idx}>
                    <MathText text={obj} as="span" />
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Bibm@th-style Resource Portal Grid for this Notion */}
          <section aria-labelledby="notion-resources-heading" className="space-y-3.5">
            <h2
              id="notion-resources-heading"
              className="font-editorial text-xl sm:text-2xl font-semibold text-zinc-950 dark:text-white"
            >
              Toutes les ressources de ce chapitre
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* 1. Cours complet */}
              <button
                type="button"
                data-testid="portal-card-cours"
                onClick={() => goToSection('cours')}
                className={`text-left p-5 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] ${accentHoverBorder} transition-colors flex flex-col justify-between gap-4 cursor-pointer`}
              >
                <div className="space-y-1.5">
                  <div className="text-xs text-zinc-500 dark:text-slate-400 font-mono tabular-nums">
                    {chapterSections.length > 0
                      ? `${chapterSections.length} sections · ${chapter.blocks.length} blocs`
                      : `${chapter.blocks.length} blocs structurés`}
                  </div>
                  <h3 className="font-editorial text-lg font-semibold text-zinc-950 dark:text-white">
                    Cours complet rédigé
                  </h3>
                  <p className="text-xs sm:text-sm text-zinc-600 dark:text-slate-400 leading-relaxed">
                    {chapterProofKeys.length > 0
                      ? `Définitions, théorèmes, démonstrations dépliables (${chapterProofKeys.length}), exemples rédigés, contre-exemples et remarques de jury.`
                      : 'Définitions, théorèmes clés, exemples rédigés, contre-exemples et remarques de jury.'}
                  </p>
                </div>
                <span className={`inline-flex items-center gap-1 text-xs font-semibold ${accentText}`}>
                  <span>Lire le cours</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </button>

              {/* 2. Fiche express */}
              {revision && (
                <button
                  type="button"
                  data-testid="portal-card-fiche"
                  onClick={() => goToSection('fiche')}
                  className={`text-left p-5 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] ${accentHoverBorder} transition-colors flex flex-col justify-between gap-4 cursor-pointer`}
                >
                  <div className="space-y-1.5">
                    <div className="text-xs text-zinc-500 dark:text-slate-400 font-mono tabular-nums">
                      {revision.essentialBlocks.length} énoncés · {revision.keyFormulas.length}{' '}
                      formules clés
                    </div>
                    <h3 className="font-editorial text-lg font-semibold text-zinc-950 dark:text-white">
                      Résumé de cours (Fiche express)
                    </h3>
                    <p className="text-xs sm:text-sm text-zinc-600 dark:text-slate-400 leading-relaxed">
                      L’essentiel à retenir pour l’écrit et l’oral : théorèmes condensés, formules,
                      hypothèses à vérifier, pièges classiques et mode auto-test.
                    </p>
                  </div>
                  <span className={`inline-flex items-center gap-1 text-xs font-semibold ${accentText}`}>
                    <span>Réviser la fiche</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </button>
              )}

              {/* 3. Méthodes */}
              <button
                type="button"
                data-testid="portal-card-methodes"
                onClick={() => goToSection('methodes')}
                className={`text-left p-5 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] ${accentHoverBorder} transition-colors flex flex-col justify-between gap-4 cursor-pointer`}
              >
                <div className="space-y-1.5">
                  <div className="text-xs text-zinc-500 dark:text-slate-400 font-mono tabular-nums">
                    {methods.length} fiche{methods.length > 1 ? 's' : ''} méthode
                  </div>
                  <h3 className="font-editorial text-lg font-semibold text-zinc-950 dark:text-white">
                    Méthodes & Savoir-faire
                  </h3>
                  <p className="text-xs sm:text-sm text-zinc-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                    {methods.length > 0 ? (
                      <MathText text={methods.map((m) => m.title).join(' · ')} as="span" />
                    ) : (
                      'Consultez les méthodes transversales du concours pour ce thème.'
                    )}
                  </p>
                </div>
                <span className={`inline-flex items-center gap-1 text-xs font-semibold ${accentText}`}>
                  <span>{methods.length > 0 ? 'Ouvrir les méthodes' : 'Voir les méthodes'}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </button>

              {/* 4. Exercices corrigés */}
              <button
                type="button"
                data-testid="portal-card-exercices"
                onClick={() => goToSection('exercices')}
                className={`text-left p-5 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] ${accentHoverBorder} transition-colors flex flex-col justify-between gap-4 cursor-pointer`}
              >
                <div className="space-y-1.5">
                  <div className="text-xs text-zinc-500 dark:text-slate-400 font-mono tabular-nums">
                    {exercises.length} exercice{exercises.length > 1 ? 's' : ''} corrigé
                    {exercises.length > 1 ? 's' : ''}
                  </div>
                  <h3 className="font-editorial text-lg font-semibold text-zinc-950 dark:text-white">
                    Feuille d’exercices corrigés
                  </h3>
                  <p className="text-xs sm:text-sm text-zinc-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                    {exercises.length > 0 ? (
                      <MathText text={exercises.map((e) => e.title).join(' · ')} as="span" />
                    ) : (
                      'Entraînez-vous avec la banque globale d’exercices du concours.'
                    )}
                  </p>
                </div>
                <span className={`inline-flex items-center gap-1 text-xs font-semibold ${accentText}`}>
                  <span>S’entraîner</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </button>

              {/* 5. Démonstrations */}
              <button
                type="button"
                data-testid="portal-card-demonstrations"
                onClick={() => goToSection('demonstrations')}
                className={`text-left p-5 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] ${accentHoverBorder} transition-colors flex flex-col justify-between gap-4 cursor-pointer`}
              >
                <div className="space-y-1.5">
                  <div className="text-xs text-zinc-500 dark:text-slate-400 font-mono tabular-nums">
                    {demonstrations.length} démonstration{demonstrations.length > 1 ? 's' : ''}
                  </div>
                  <h3 className="font-editorial text-lg font-semibold text-zinc-950 dark:text-white">
                    Démonstrations & Développements
                  </h3>
                  <p className="text-xs sm:text-sm text-zinc-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                    {demonstrations.length > 0 ? (
                      <MathText
                        text={demonstrations
                          .slice(0, 3)
                          .map((d) => d.title)
                          .join(' · ')}
                        as="span"
                      />
                    ) : (
                      'Retrouvez les preuves détaillées associées dans le répertoire du concours.'
                    )}
                  </p>
                </div>
                <span className={`inline-flex items-center gap-1 text-xs font-semibold ${accentText}`}>
                  <span>Étudier les preuves</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </button>

              {/* 6. Oraux liés (when present) */}
              {oralLessons.length > 0 && (
                <button
                  type="button"
                  data-testid="portal-card-oraux"
                  onClick={() => goToSection('oraux')}
                  className={`text-left p-5 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] ${accentHoverBorder} transition-colors flex flex-col justify-between gap-4 cursor-pointer`}
                >
                  <div className="space-y-1.5">
                    <div className="text-xs text-zinc-500 dark:text-slate-400 font-mono tabular-nums">
                      {oralLessons.length} leçon{oralLessons.length > 1 ? 's' : ''} d’oral liée
                      {oralLessons.length > 1 ? 's' : ''}
                    </div>
                    <h3 className="font-editorial text-lg font-semibold text-zinc-950 dark:text-white">
                      Leçons d’oral associées
                    </h3>
                    <p className="text-xs sm:text-sm text-zinc-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                      {oralLessons.map((o) => `${o.code} (${o.title})`).join(' · ')}
                    </p>
                  </div>
                  <span className={`inline-flex items-center gap-1 text-xs font-semibold ${accentText}`}>
                    <span>Préparer l’oral</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </button>
              )}
            </div>
          </section>

          {/* Plan du cours + Aperçu des formules clés */}
          {(chapterSections.length > 0 || (revision && revision.keyFormulas.length > 0)) && (
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {chapterSections.length > 0 && (
                <div className="lg:col-span-6 p-5 sm:p-6 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] space-y-3.5">
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-stone-100 dark:border-slate-800">
                    <div className="inline-flex items-center gap-1.5 font-editorial text-lg font-semibold text-zinc-950 dark:text-white">
                      <ListTree className="w-4 h-4 text-zinc-400" aria-hidden="true" />
                      <span>Plan du cours</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => goToSection('cours')}
                      className={`text-xs font-medium ${accentText} hover:underline cursor-pointer`}
                    >
                      Tout lire →
                    </button>
                  </div>

                  <ol className="space-y-1.5 text-sm">
                    {chapterSections.map((sec, idx) => (
                      <li key={sec.id}>
                        <button
                          type="button"
                          onClick={() => jumpToCourseSection(sec.id)}
                          className="w-full text-left py-1.5 px-2 -mx-2 rounded-md text-zinc-700 dark:text-slate-300 hover:bg-stone-100/80 dark:hover:bg-slate-800/70 hover:text-zinc-950 dark:hover:text-white inline-flex items-baseline gap-2.5 transition-colors cursor-pointer"
                        >
                          <span className="font-mono text-xs tabular-nums text-zinc-400 dark:text-slate-500 shrink-0">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span className="leading-snug">
                            <MathText text={sec.title} as="span" />
                          </span>
                        </button>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {revision && revision.keyFormulas.length > 0 && (
                <div className="lg:col-span-6 p-5 sm:p-6 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] space-y-3.5">
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-stone-100 dark:border-slate-800">
                    <h3 className="font-editorial text-lg font-semibold text-zinc-950 dark:text-white">
                      Formules clés en aperçu
                    </h3>
                    <button
                      type="button"
                      onClick={() => goToSection('fiche')}
                      className={`text-xs font-medium ${accentText} hover:underline cursor-pointer`}
                    >
                      Fiche complète ({revision.keyFormulas.length}) →
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {revision.keyFormulas.slice(0, 3).map((kf, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-stone-200 dark:border-slate-700 overflow-hidden"
                      >
                        <div className="px-3.5 py-1.5 bg-[#F4F5F8] dark:bg-[#192132] border-b border-stone-200 dark:border-slate-700 text-xs font-semibold text-zinc-700 dark:text-slate-300">
                          <MathText text={kf.label} as="span" />
                        </div>
                        <div className="px-3.5 py-2 bg-[#FCFCFA] dark:bg-[#0F141E] overflow-x-auto math-reader-text">
                          <MathText text={`$$${kf.formula}$$`} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: COURS COMPLET                                                  */}
      {/* ===================================================================== */}
      {activeSection === 'cours' && (
        <article
          id={`item-${chapter.id}`}
          data-testid="chapter-course-panel"
          className="p-4 sm:p-8 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] space-y-6 sm:space-y-7"
        >
          <header className="space-y-4 pb-5 border-b border-stone-200 dark:border-slate-800">
            <div className="no-print flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {revision && (
                  <button
                    type="button"
                    onClick={() => goToSection('fiche')}
                    className="inline-flex items-center gap-1.5 min-h-[38px] sm:min-h-0 px-3 py-1.5 text-xs font-medium rounded-md border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-[#1E3A8A] dark:text-blue-400 hover:border-[#1E3A8A] transition-colors cursor-pointer"
                  >
                    <span>Ouvrir la fiche express</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}

                {chapterProofKeys.length > 0 && (
                  <button
                    type="button"
                    data-testid="toggle-all-proofs-btn"
                    onClick={() =>
                      setOpenProofKeys((prev) => {
                        const next = { ...prev };
                        for (const k of chapterProofKeys) next[k] = !allProofsOpen;
                        return next;
                      })
                    }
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
            </div>

            {chapterSections.length >= 2 && (
              <nav
                aria-label="Sommaire du chapitre"
                data-testid="chapter-toc"
                className="no-print p-3.5 sm:p-4 rounded-lg border border-stone-200 dark:border-slate-800 bg-[#F7F6F2] dark:bg-[#101622] space-y-2.5"
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-700 dark:text-slate-300">
                  <ListTree className="w-3.5 h-3.5 text-zinc-500 dark:text-slate-400" aria-hidden="true" />
                  <span>Sommaire du cours</span>
                </div>
                <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-1 text-xs">
                  {chapterSections.map((sec, sIdx) => (
                    <li key={sec.id}>
                      <button
                        type="button"
                        onClick={() => jumpToCourseSection(sec.id)}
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
                        onClick={() => jumpToCourseSection(`counterex-${chapter.id}`)}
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
            {chapter.blocks.map((block, idx) => {
              const proofKey = `${chapter.id}-proof-${idx}`;
              const proofOpen = Boolean(openProofKeys[proofKey]);
              const prevSection = idx > 0 ? chapter.blocks[idx - 1].sectionTitle : undefined;
              const showSectionHeader =
                Boolean(block.sectionTitle) && block.sectionTitle !== prevSection;

              return (
                <React.Fragment key={idx}>
                  {showSectionHeader && block.sectionTitle && (
                    <h2
                      id={`sec-${chapter.id}-${idx}`}
                      className="scroll-mt-24 font-editorial text-xl sm:text-2xl font-semibold text-zinc-950 dark:text-white pt-4 pb-1.5 border-b border-stone-200 dark:border-slate-800"
                    >
                      <MathText text={block.sectionTitle} as="span" />
                    </h2>
                  )}
                  <div
                    id={idx === firstCounterexampleIdx ? `counterex-${chapter.id}` : undefined}
                    className={idx === firstCounterexampleIdx ? 'scroll-mt-24' : undefined}
                  >
                    <MathBlockCard
                      block={block}
                      proofOpen={proofOpen}
                      onToggleProof={
                        block.proof
                          ? () =>
                              setOpenProofKeys((prev) => ({
                                ...prev,
                                [proofKey]: !prev[proofKey],
                              }))
                          : undefined
                      }
                    />
                  </div>
                </React.Fragment>
              );
            })}
          </div>
        </article>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: FICHE EXPRESS (RÉSUMÉ DE COURS + AUTO-TEST)                    */}
      {/* ===================================================================== */}
      {activeSection === 'fiche' && revision && (
        <article
          id={`item-${revision.id}`}
          data-testid="chapter-revision-panel"
          className="p-4 sm:p-8 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] space-y-6 sm:space-y-7"
        >
          <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-stone-200 dark:border-slate-800">
            <div className="no-print flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-testid="revision-self-test-toggle"
                aria-pressed={selfTestMode}
                onClick={handleToggleSelfTest}
                className={`inline-flex items-center gap-1.5 min-h-[38px] sm:min-h-0 px-3.5 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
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

            <ProgressControls
              itemId={revision.id}
              itemTitle={revision.title}
              progress={getItemProgress(progress, revision.id)}
              onSetStatus={onSetStatus}
              onToggleBookmark={onToggleBookmark}
              onOpenLatex={() =>
                onOpenLatexStudio({
                  title: revision.title,
                  source: buildRevisionLatexSource(revision),
                  latexPath: revision.latexPath,
                })
              }
              onExportPdf={() =>
                onExportPdf({
                  title: revision.title,
                  source: buildRevisionLatexSource(revision),
                  latexPath: revision.latexPath,
                })
              }
            />
          </header>

          {/* Essential Definitions & Theorems */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-1.5 border-b border-stone-200 dark:border-slate-800">
              <h2 className="font-editorial text-xl font-semibold text-zinc-950 dark:text-white">
                Définitions, théorèmes et propositions essentiels
              </h2>
              <span className="text-xs font-mono tabular-nums text-zinc-500 dark:text-slate-400">
                {revision.essentialBlocks.length} énoncé
                {revision.essentialBlocks.length > 1 ? 's' : ''}
              </span>
            </div>

            <div className="space-y-4">
              {revision.essentialBlocks.map((block, idx) => {
                const prevSec =
                  idx > 0 ? revision.essentialBlocks[idx - 1].sectionTitle : undefined;
                const showSec = Boolean(block.sectionTitle) && block.sectionTitle !== prevSec;
                return (
                  <React.Fragment key={idx}>
                    {showSec && block.sectionTitle && (
                      <h3 className="font-editorial text-lg font-semibold text-zinc-900 dark:text-slate-100 pt-2">
                        <MathText text={block.sectionTitle} as="span" />
                      </h3>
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
          {revision.keyFormulas.length > 0 && (
            <section className="space-y-3 pt-2">
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-1.5 border-b border-stone-200 dark:border-slate-800">
                <h2 className="font-editorial text-xl font-semibold text-zinc-950 dark:text-white">
                  Formules clés à retenir
                </h2>
                <span className="text-xs font-mono tabular-nums text-zinc-500 dark:text-slate-400">
                  {revision.keyFormulas.length} formule{revision.keyFormulas.length > 1 ? 's' : ''}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2.5">
                {revision.keyFormulas.map((kf, idx) => {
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

          {/* Hypotheses & Classic Traps */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="rounded-lg border border-stone-200 dark:border-slate-800 overflow-hidden">
              <div className="px-4 py-2 bg-[#F6F5F0] dark:bg-[#181F2C] border-b border-stone-200 dark:border-slate-800 text-xs font-semibold text-zinc-800 dark:text-slate-200">
                Hypothèses & points de méthode à vérifier
              </div>
              <ul className="p-4 bg-white dark:bg-[#131A27] space-y-2 text-sm leading-relaxed text-zinc-700 dark:text-slate-300 list-disc pl-8">
                {revision.hypothesesWatch.map((item, idx) => (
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
                {revision.classicTraps.map((item, idx) => (
                  <li key={idx}>
                    <MathText text={item} as="span" />
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </article>
      )}

      {/* ===================================================================== */}
      {/* TAB 4: MÉTHODES DU CHAPITRE                                           */}
      {/* ===================================================================== */}
      {activeSection === 'methodes' && (
        <section className="space-y-5" data-testid="chapter-methods-panel">
          {methods.length === 0 ? (
            <div className="p-8 text-center rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] space-y-3">
              <p className="text-sm text-zinc-600 dark:text-slate-300">
                Aucune fiche méthode dédiée uniquement à ce chapitre de synthèse.
              </p>
              <button
                type="button"
                onClick={() => onNavigate({ page: concours, tab: 'methodes' })}
                className="min-h-[40px] px-4 py-2 text-xs font-medium rounded-lg border border-stone-300 dark:border-slate-700 text-[#1E3A8A] dark:text-blue-400 hover:underline cursor-pointer"
              >
                Voir toutes les fiches méthodes du concours →
              </button>
            </div>
          ) : (
            methods.map((method) => (
              <MethodCard
                key={method.id}
                method={method}
                accentText={accentText}
                progress={getItemProgress(progress, method.id)}
                highlighted={targetItemId === method.id}
                onSetStatus={onSetStatus}
                onToggleBookmark={onToggleBookmark}
                onNavigate={onNavigate}
                onOpenLatexStudio={onOpenLatexStudio}
                onExportPdf={onExportPdf}
              />
            ))
          )}
        </section>
      )}

      {/* ===================================================================== */}
      {/* TAB 5: EXERCICES CORRIGÉS DU CHAPITRE                                 */}
      {/* ===================================================================== */}
      {activeSection === 'exercices' && (
        <section className="space-y-5" data-testid="chapter-exercises-panel">
          {exercises.length > 1 && (
            <div className="no-print flex flex-wrap items-center justify-between gap-3 p-3.5 sm:p-4 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B]">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Filtrer par difficulté"
                  value={exDiffFilter}
                  onChange={(e) =>
                    setExDiffFilter(
                      e.target.value === 'all' ? 'all' : (Number(e.target.value) as DifficultyLevel)
                    )
                  }
                  className="min-h-[38px] px-2.5 py-1.5 text-xs rounded-md border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-900 dark:text-slate-100"
                >
                  <option value="all">Toutes difficultés</option>
                  <option value="1">Niveau 1</option>
                  <option value="2">Niveau 2</option>
                  <option value="3">Niveau 3</option>
                  <option value="4">Niveau 4</option>
                </select>
                <select
                  aria-label="Filtrer par type d’épreuve"
                  value={exTypeFilter}
                  onChange={(e) =>
                    setExTypeFilter(
                      e.target.value as 'all' | 'Écrit' | 'Oral' | 'Écrit & Oral'
                    )
                  }
                  className="min-h-[38px] px-2.5 py-1.5 text-xs rounded-md border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-900 dark:text-slate-100"
                >
                  <option value="all">Écrit & Oral</option>
                  <option value="Écrit">Écrit</option>
                  <option value="Oral">Oral</option>
                  <option value="Écrit & Oral">Mixte</option>
                </select>
              </div>
              <span className="text-xs text-zinc-500 dark:text-slate-400 tabular-nums">
                {filteredExercises.length}/{exercises.length} exercice
                {exercises.length > 1 ? 's' : ''}
              </span>
            </div>
          )}

          {filteredExercises.length === 0 ? (
            <div className="p-8 text-center rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] space-y-3">
              <p className="text-sm text-zinc-600 dark:text-slate-300">
                {exercises.length === 0
                  ? 'Aucun exercice directement rattaché à ce chapitre de synthèse.'
                  : 'Aucun exercice ne correspond à ces filtres.'}
              </p>
              {exercises.length > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    setExDiffFilter('all');
                    setExTypeFilter('all');
                  }}
                  className="min-h-[38px] px-3.5 py-1.5 text-xs font-medium rounded-md border border-stone-300 dark:border-slate-700 cursor-pointer"
                >
                  Réinitialiser
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigate({ page: concours, tab: 'exercices' })}
                  className="text-xs font-medium text-[#1E3A8A] dark:text-blue-400 hover:underline cursor-pointer"
                >
                  Ouvrir la banque globale d’exercices →
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredExercises.map((ex) => (
                <ExerciseCard
                  key={ex.id}
                  exercise={ex}
                  progress={getItemProgress(progress, ex.id)}
                  highlighted={targetItemId === ex.id}
                  onSetStatus={onSetStatus}
                  onToggleBookmark={onToggleBookmark}
                  onNavigate={onNavigate}
                  onOpenLatexStudio={onOpenLatexStudio}
                  onExportPdf={onExportPdf}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* ===================================================================== */}
      {/* TAB 6: DÉMONSTRATIONS DU CHAPITRE                                     */}
      {/* ===================================================================== */}
      {activeSection === 'demonstrations' && (
        <section className="space-y-5" data-testid="chapter-demos-panel">
          {demonstrations.length > 1 && (
            <div className="no-print flex flex-wrap items-center justify-between gap-3 p-3.5 sm:p-4 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B]">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {(
                  [
                    ['all', 'Toutes'],
                    ['exigible', 'Exigibles'],
                    ['classique', 'Développements'],
                    ['approfondissement', 'Compléments'],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setDemoExigFilter(val)}
                    className={`min-h-[36px] px-3 py-1 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 cursor-pointer ${
                      demoExigFilter === val
                        ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-slate-100 dark:text-slate-950 dark:border-slate-100'
                        : 'bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-700 dark:text-slate-300 border-stone-200 dark:border-slate-700'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <span className="text-xs text-zinc-500 dark:text-slate-400 tabular-nums">
                {filteredDemos.length}/{demonstrations.length} démonstration
                {demonstrations.length > 1 ? 's' : ''}
              </span>
            </div>
          )}

          {filteredDemos.length === 0 ? (
            <div className="p-8 text-center rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] space-y-3">
              <p className="text-sm text-zinc-600 dark:text-slate-300">
                {demonstrations.length === 0
                  ? 'Aucune démonstration isolée pour ce chapitre de synthèse.'
                  : 'Aucune démonstration ne correspond à ce filtre.'}
              </p>
              {demonstrations.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setDemoExigFilter('all')}
                  className="min-h-[38px] px-3.5 py-1.5 text-xs font-medium rounded-md border border-stone-300 dark:border-slate-700 cursor-pointer"
                >
                  Afficher toutes les démonstrations
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigate({ page: concours, tab: 'demonstrations' })}
                  className="text-xs font-medium text-[#1E3A8A] dark:text-blue-400 hover:underline cursor-pointer"
                >
                  Consulter le répertoire des démonstrations →
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredDemos.map((demo) => (
                <DemonstrationCard
                  key={demo.id}
                  demo={demo}
                  progress={getItemProgress(progress, demo.id)}
                  defaultExpanded={targetItemId === demo.id || filteredDemos.length <= 2}
                  highlighted={targetItemId === demo.id}
                  onSetStatus={onSetStatus}
                  onToggleBookmark={onToggleBookmark}
                  onOpenLatexStudio={onOpenLatexStudio}
                  onExportPdf={onExportPdf}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* ===================================================================== */}
      {/* TAB 7: LEÇONS D'ORAL ASSOCIÉES AU CHAPITRE                            */}
      {/* ===================================================================== */}
      {activeSection === 'oraux' && (
        <section className="space-y-5" data-testid="chapter-orals-panel">
          <div className="no-print flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl border border-stone-200 dark:border-slate-800 bg-[#F7F6F2] dark:bg-[#121825]">
            <p className="text-xs sm:text-sm text-zinc-700 dark:text-slate-300">
              Leçons d’oral du {meta.shortName} mobilisant les notions, démonstrations ou exercices
              de ce chapitre.
            </p>
            <button
              type="button"
              onClick={() => onNavigate({ page: concours, tab: 'oraux' })}
              className={`inline-flex items-center gap-1.5 text-xs font-semibold ${accentText} hover:underline cursor-pointer whitespace-nowrap`}
            >
              <span>Espace Oraux & Chronomètre</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {oralLessons.map((lesson) => {
            const linkedDemos = lesson.linkedDemoIds
              .map((id) => getDemoById(id))
              .filter((d): d is NonNullable<typeof d> => Boolean(d));
            const linkedExs = lesson.linkedExerciseIds
              .map((id) => getExerciseById(id))
              .filter((e): e is NonNullable<typeof e> => Boolean(e));

            return (
              <article
                key={lesson.id}
                id={`item-${lesson.id}`}
                className="p-4 sm:p-7 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-stone-200 dark:border-slate-800">
                  <div className="space-y-1">
                    <div className="text-xs text-zinc-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
                      <span className="font-mono font-semibold text-zinc-900 dark:text-slate-100">
                        {lesson.code}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{lesson.oralPartLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{lesson.levelScope}</span>
                    </div>
                    <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-zinc-950 dark:text-white leading-snug">
                      <MathText text={lesson.title} as="span" />
                    </h2>
                  </div>

                  <ProgressControls
                    itemId={lesson.id}
                    itemTitle={lesson.title}
                    progress={getItemProgress(progress, lesson.id)}
                    onSetStatus={onSetStatus}
                    onToggleBookmark={onToggleBookmark}
                    onOpenLatex={
                      lesson.latexSource
                        ? () =>
                            onOpenLatexStudio({
                              title: `${lesson.code} — ${lesson.title}`,
                              source: lesson.latexSource!,
                              latexPath: lesson.latexPath,
                            })
                        : undefined
                    }
                    onExportPdf={
                      lesson.latexSource
                        ? () =>
                            onExportPdf({
                              title: `${lesson.code} — ${lesson.title}`,
                              source: lesson.latexSource!,
                              latexPath: lesson.latexPath,
                            })
                        : undefined
                    }
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                  {lesson.suggestedPlan.map((part, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 sm:p-4 rounded-lg border border-stone-200 dark:border-slate-800 bg-[#FAFAF8] dark:bg-[#0F141E] space-y-2"
                    >
                      <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
                        <MathText text={part.partTitle} as="span" />
                      </h3>
                      <ul className="space-y-1.5 text-xs leading-relaxed text-zinc-700 dark:text-slate-300 list-disc pl-4">
                        {part.bullets.map((b, bIdx) => (
                          <li key={bIdx}>
                            <MathText text={b} as="span" />
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>

                {(linkedDemos.length > 0 || linkedExs.length > 0) && (
                  <div className="no-print flex flex-wrap items-center gap-2 pt-3 border-t border-stone-100 dark:border-slate-800 text-xs">
                    {linkedDemos.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() =>
                          onNavigate({
                            page: concours,
                            tab: 'demonstrations',
                            chapterId: chapter.id,
                            chapterSection: 'demonstrations',
                            itemId: d.id,
                          })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-[#1E3A8A] dark:text-blue-400 hover:border-[#1E3A8A] cursor-pointer"
                      >
                        <span>Démo :</span>
                        <MathText text={d.title} as="span" />
                      </button>
                    ))}
                    {linkedExs.map((e) => (
                      <button
                        key={e.id}
                        type="button"
                        onClick={() =>
                          onNavigate({
                            page: e.concours,
                            tab: 'exercices',
                            chapterId: e.chapterId,
                            chapterSection: 'exercices',
                            itemId: e.id,
                          })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-800 dark:text-slate-200 hover:border-[#1E3A8A] cursor-pointer"
                      >
                        <span>Exo :</span>
                        <MathText text={e.title} as="span" />
                      </button>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </section>
      )}

      {/* Bottom Prev / Sommaire / Next Chapter Navigation */}
      <nav
        aria-label="Navigation entre chapitres"
        className="no-print flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-5 border-t border-stone-200 dark:border-slate-800"
      >
        {prevChapter ? (
          <button
            type="button"
            onClick={() => goToChapter(prevChapter.id, false)}
            className="min-w-0 sm:max-w-[40%] inline-flex items-center gap-2 min-h-[42px] px-3.5 py-2 text-xs font-medium rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-[#161D2B] text-zinc-700 dark:text-slate-200 hover:border-[#1E3A8A] transition-colors cursor-pointer text-left"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {formatChapterCode(prevChapter)} · {formatPlainMathText(prevChapter.title)}
            </span>
          </button>
        ) : (
          <span />
        )}

        <button
          type="button"
          onClick={() => onNavigate({ page: concours, tab: 'sommaire' })}
          className="inline-flex items-center justify-center min-h-[40px] px-3.5 py-2 text-xs font-medium text-zinc-600 dark:text-slate-300 hover:text-zinc-950 dark:hover:text-white hover:underline cursor-pointer whitespace-nowrap"
        >
          Sommaire {meta.shortName}
        </button>

        {nextChapter ? (
          <button
            type="button"
            onClick={() => goToChapter(nextChapter.id, false)}
            className="min-w-0 sm:max-w-[40%] inline-flex items-center justify-end gap-2 min-h-[42px] px-3.5 py-2 text-xs font-medium rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-[#161D2B] text-zinc-700 dark:text-slate-200 hover:border-[#1E3A8A] transition-colors cursor-pointer text-right"
          >
            <span className="truncate">
              {formatChapterCode(nextChapter)} · {formatPlainMathText(nextChapter.title)}
            </span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </button>
        ) : (
          <span />
        )}
      </nav>
    </div>
  );
};
