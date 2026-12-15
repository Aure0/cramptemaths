import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookMarked,
  Moon,
  Sun,
} from 'lucide-react';
import { CONCOURS_META } from '../data/concoursMeta';
import {
  ALL_FORMULAIRES,
  getAllConcoursItemIds,
  getChaptersByConcours,
  getDemoById,
  getDemonstrationsByConcours,
  getExerciseById,
  getExercisesByConcours,
  getMethodById,
  getMethodsByConcours,
  getOralLessonsByConcours,
  getRevisionsByConcours,
} from '../data/corpus';
import type {
  AcademicLevel,
  AppRoute,
  ConcoursId,
  ConcoursTab,
  DifficultyLevel,
  ExigibiliteLevel,
  MasteryStatus,
  ProgressMap,
} from '../types/content';
import {
  formatChapterCode,
  formatPlainMathText,
  getDemoChapterIds,
  groupDemonstrationsByChapter,
  groupExercisesByChapter,
  groupMethodsByChapter,
} from '../utils/chapterGrouping';
import { computeProgressStats, getItemProgress } from '../utils/progressStore';
import { filterDemonstrations, filterExercises } from '../utils/searchAndFilter';
import { buildRevisionLatexSource } from '../utils/latexCorpusBuilder';
import { MathText } from './MathText';
import { MathBlockCard } from './MathBlockCard';
import { ProgressControls } from './ProgressControls';
import { ExerciseCard } from './ExerciseCard';
import { DemonstrationCard } from './DemonstrationCard';
import type { LatexStudioDoc } from './LatexStudioModal';

interface ConcoursSpaceViewProps {
  concours: ConcoursId;
  activeTab: ConcoursTab;
  targetItemId?: string;
  progress: ProgressMap;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onSetStatus: (id: string, status: MasteryStatus) => void;
  onToggleBookmark: (id: string) => void;
  onNavigate: (route: AppRoute) => void;
  onOpenLatexStudio: (doc: LatexStudioDoc) => void;
  onExportPdf: (doc: LatexStudioDoc) => void;
  onOpenFormulaire: (formulaireId: string) => void;
}

export const ConcoursSpaceView: React.FC<ConcoursSpaceViewProps> = ({
  concours,
  activeTab,
  targetItemId,
  progress,
  darkMode,
  onToggleDarkMode,
  onSetStatus,
  onToggleBookmark,
  onNavigate,
  onOpenLatexStudio,
  onExportPdf,
  onOpenFormulaire,
}) => {
  const meta = CONCOURS_META[concours];
  const chapters = useMemo(() => getChaptersByConcours(concours), [concours]);
  const revisions = useMemo(() => getRevisionsByConcours(concours), [concours]);
  const methods = useMemo(() => getMethodsByConcours(concours), [concours]);
  const exercises = useMemo(() => getExercisesByConcours(concours), [concours]);
  const demonstrations = useMemo(() => getDemonstrationsByConcours(concours), [concours]);
  const oralLessons = useMemo(() => getOralLessonsByConcours(concours), [concours]);

  const stats = useMemo(
    () => computeProgressStats(progress, getAllConcoursItemIds(concours)),
    [progress, concours]
  );

  // Course & Revision selected chapter + L1-L3 / Secondaire level filter
  const [selectedChapterId, setSelectedChapterId] = useState<string>(() => {
    if (activeTab === 'cours' && targetItemId) {
      const match = chapters.find((c) => c.id === targetItemId);
      if (match) return match.id;
    }
    return chapters[0]?.id ?? '';
  });
  const [selectedRevisionId, setSelectedRevisionId] = useState<string>(() => {
    if (activeTab === 'fiches' && targetItemId) {
      const match =
        revisions.find((r) => r.id === targetItemId) ||
        revisions.find((r) => r.chapterId === targetItemId);
      if (match) return match.id;
    }
    return revisions[0]?.id ?? '';
  });
  const [levelFilter, setLevelFilter] = useState<'all' | AcademicLevel | 'licence-only'>('all');
  const [openProofKeys, setOpenProofKeys] = useState<Record<string, boolean>>({});

  // Shared domain & chapter filters for Méthodes / Exercices / Démonstrations
  const [domainFilter, setDomainFilter] = useState<string>('all');
  const [chapterFilter, setChapterFilter] = useState<string>('all');

  // Exercise filters
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyLevel | 'all'>('all');
  const [examTypeFilter, setExamTypeFilter] = useState<'all' | 'Écrit' | 'Oral' | 'Écrit & Oral'>('all');
  const [masteryFilter, setMasteryFilter] = useState<'all' | MasteryStatus | 'bookmarked'>('all');
  const [exerciseQuery, setExerciseQuery] = useState('');

  // Demonstration filters inside concours
  const [exigFilter, setExigFilter] = useState<'all' | ExigibiliteLevel>('all');
  const [demoQuery, setDemoQuery] = useState('');

  // Oral part filter
  const [oralPartFilter, setOralPartFilter] = useState<string>('all');

  // Reset filters cleanly when switching concours
  useEffect(() => {
    setDomainFilter('all');
    setChapterFilter('all');
    setLevelFilter('all');
    setDifficultyFilter('all');
    setExamTypeFilter('all');
    setMasteryFilter('all');
    setExerciseQuery('');
    setExigFilter('all');
    setDemoQuery('');
    setOralPartFilter('all');
    if (!(activeTab === 'cours' && targetItemId && chapters.some((c) => c.id === targetItemId))) {
      setSelectedChapterId(chapters[0]?.id ?? '');
    }
    if (
      !(
        activeTab === 'fiches' &&
        targetItemId &&
        revisions.some((r) => r.id === targetItemId || r.chapterId === targetItemId)
      )
    ) {
      setSelectedRevisionId(revisions[0]?.id ?? '');
    }
  }, [concours, chapters, revisions]);

  // Deep-link synchronization when targetItemId changes
  useEffect(() => {
    if (!targetItemId) return;

    if (activeTab === 'cours') {
      const match = chapters.find((c) => c.id === targetItemId);
      if (match) {
        setLevelFilter((current) => {
          if (current === 'all') return current;
          if (current === 'licence-only') return match.isLicenceSynthesis ? current : 'all';
          return match.level === current ? current : 'all';
        });
        setSelectedChapterId(match.id);
      }
    } else if (activeTab === 'fiches') {
      const match =
        revisions.find((r) => r.id === targetItemId) ||
        revisions.find((r) => r.chapterId === targetItemId);
      if (match) {
        setLevelFilter((current) => {
          if (current === 'all') return current;
          if (current === 'licence-only') return match.isLicenceSynthesis ? current : 'all';
          return match.level === current ? current : 'all';
        });
        setSelectedRevisionId(match.id);
      }
    } else {
      // Clear filters so target item is guaranteed visible
      setDomainFilter('all');
      setChapterFilter('all');
      setLevelFilter('all');
      setDifficultyFilter('all');
      setExamTypeFilter('all');
      setMasteryFilter('all');
      setExerciseQuery('');
      setExigFilter('all');
      setDemoQuery('');
      setOralPartFilter('all');
    }

    const timer = setTimeout(() => {
      const el = document.getElementById(`item-${targetItemId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 60);
    return () => clearTimeout(timer);
  }, [targetItemId, activeTab, chapters, revisions]);

  const availableLevels = useMemo(
    () =>
      (['L1', 'L2', 'L3', 'Secondaire / Didactique'] as AcademicLevel[]).filter((lvl) =>
        chapters.some((c) => c.level === lvl)
      ),
    [chapters]
  );

  const filteredChapters = useMemo(() => {
    if (levelFilter === 'all') return chapters;
    if (levelFilter === 'licence-only') return chapters.filter((c) => c.isLicenceSynthesis);
    return chapters.filter((c) => c.level === levelFilter);
  }, [chapters, levelFilter]);

  const activeChapter =
    filteredChapters.find((c) => c.id === selectedChapterId) ??
    chapters.find((c) => c.id === selectedChapterId) ??
    chapters[0];

  const filteredRevisions = useMemo(
    () =>
      revisions.filter((r) => {
        if (levelFilter === 'licence-only' && !r.isLicenceSynthesis) return false;
        if (levelFilter !== 'all' && levelFilter !== 'licence-only' && r.level !== levelFilter) {
          return false;
        }
        return true;
      }),
    [revisions, levelFilter]
  );

  const activeRevision =
    filteredRevisions.find((r) => r.id === selectedRevisionId) ??
    revisions.find((r) => r.id === selectedRevisionId) ??
    filteredRevisions[0] ??
    revisions[0];

  // Methods grouped by chapter
  const methodChapterOptions = useMemo(
    () => groupMethodsByChapter(methods, chapters).map((b) => ({ chapter: b.chapter, count: b.items.length })),
    [methods, chapters]
  );

  const filteredMethods = useMemo(
    () =>
      methods.filter((m) => {
        if (domainFilter !== 'all' && m.domain !== domainFilter) return false;
        if (chapterFilter !== 'all' && m.chapterId !== chapterFilter) return false;
        return true;
      }),
    [methods, domainFilter, chapterFilter]
  );

  const groupedMethods = useMemo(
    () => groupMethodsByChapter(filteredMethods, chapters),
    [filteredMethods, chapters]
  );

  // Exercises grouped by chapter
  const exerciseChapterOptions = useMemo(
    () => groupExercisesByChapter(exercises, chapters).map((b) => ({ chapter: b.chapter, count: b.items.length })),
    [exercises, chapters]
  );

  const filteredExercises = useMemo(() => {
    const base = filterExercises(
      exercises,
      {
        domain: domainFilter,
        difficulty: difficultyFilter,
        examType: examTypeFilter,
        mastery: masteryFilter,
        query: exerciseQuery,
      },
      progress
    );
    if (chapterFilter === 'all') return base;
    return base.filter((e) => e.chapterId === chapterFilter);
  }, [exercises, domainFilter, chapterFilter, difficultyFilter, examTypeFilter, masteryFilter, exerciseQuery, progress]);

  const groupedExercises = useMemo(
    () => groupExercisesByChapter(filteredExercises, chapters),
    [filteredExercises, chapters]
  );

  // Demonstrations grouped by chapter
  const demoChapterOptions = useMemo(
    () =>
      groupDemonstrationsByChapter(demonstrations, chapters, concours).map((b) => ({
        chapter: b.chapter,
        count: b.items.length,
      })),
    [demonstrations, chapters, concours]
  );

  const filteredDemos = useMemo(() => {
    const base = filterDemonstrations(demonstrations, {
      concours: 'all',
      domain: domainFilter,
      exigibilite: exigFilter,
      query: demoQuery,
    });
    if (chapterFilter === 'all') return base;
    return base.filter((d) => getDemoChapterIds(d, chapters, concours).includes(chapterFilter));
  }, [demonstrations, chapters, concours, domainFilter, chapterFilter, exigFilter, demoQuery]);

  const groupedDemos = useMemo(
    () => groupDemonstrationsByChapter(filteredDemos, chapters, concours),
    [filteredDemos, chapters, concours]
  );

  const filteredOralLessons = useMemo(
    () =>
      oralLessons.filter((l) => {
        if (oralPartFilter !== 'all' && l.oralPart !== oralPartFilter) return false;
        if (domainFilter !== 'all' && l.domain !== domainFilter) return false;
        return true;
      }),
    [oralLessons, oralPartFilter, domainFilter]
  );

  const accentText =
    concours === 'capes'
      ? 'text-[#1E3A8A] dark:text-blue-400'
      : 'text-[#0F766E] dark:text-teal-400';

  const tablistRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = tablistRef.current;
    if (!container) return;
    const activeBtn = container.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
    if (!activeBtn) return;
    const targetScrollLeft =
      activeBtn.offsetLeft - container.clientWidth / 2 + activeBtn.clientWidth / 2;
    container.scrollTo({ left: Math.max(0, targetScrollLeft), behavior: 'auto' });
  }, [activeTab, concours]);

  const tabs: { id: ConcoursTab; label: string; count: number }[] = [
    { id: 'cours', label: 'Cours', count: chapters.length },
    { id: 'fiches', label: 'Fiches express', count: revisions.length },
    { id: 'methodes', label: 'Méthodes', count: methods.length },
    { id: 'exercices', label: 'Exercices', count: exercises.length },
    { id: 'demonstrations', label: 'Démonstrations', count: demonstrations.length },
    { id: 'oraux', label: 'Oraux', count: oralLessons.length },
  ];

  const activeChapterIdx = filteredChapters.findIndex((c) => c.id === activeChapter?.id);
  const prevChapter = activeChapterIdx > 0 ? filteredChapters[activeChapterIdx - 1] : undefined;
  const nextChapter =
    activeChapterIdx >= 0 && activeChapterIdx < filteredChapters.length - 1
      ? filteredChapters[activeChapterIdx + 1]
      : undefined;

  const activeRevisionIdx = filteredRevisions.findIndex((r) => r.id === activeRevision?.id);
  const prevRevision = activeRevisionIdx > 0 ? filteredRevisions[activeRevisionIdx - 1] : undefined;
  const nextRevision =
    activeRevisionIdx >= 0 && activeRevisionIdx < filteredRevisions.length - 1
      ? filteredRevisions[activeRevisionIdx + 1]
      : undefined;

  const renderChapterGroupHeader = (
    chapter: (typeof chapters)[number],
    countLabel: string
  ) => (
    <header className="px-4 sm:px-5 py-3 sm:py-3.5 rounded-lg border border-stone-200 dark:border-slate-800 bg-[#F4F3EE] dark:bg-[#141B29] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
      <div className="space-y-0.5 min-w-0">
        <div className="text-xs text-zinc-500 dark:text-slate-400 flex flex-wrap items-center gap-1.5 sm:gap-2 tabular-nums">
          <span className={`font-mono font-semibold ${accentText}`}>
            {formatChapterCode(chapter)}
          </span>
          <span aria-hidden="true">·</span>
          <span>{chapter.level === 'Secondaire / Didactique' ? 'Secondaire' : chapter.level}</span>
          <span aria-hidden="true">·</span>
          <span>{countLabel}</span>
        </div>
        <h2 className="font-editorial text-lg sm:text-xl font-semibold text-zinc-950 dark:text-white leading-snug">
          <MathText text={chapter.title} as="span" />
        </h2>
      </div>

      <div className="no-print flex items-center gap-4 shrink-0">
        <button
          type="button"
          onClick={() => {
            setSelectedRevisionId(`rev-${chapter.id}`);
            onNavigate({ page: concours, tab: 'fiches', itemId: `rev-${chapter.id}` });
          }}
          className="min-h-[36px] sm:min-h-0 text-xs font-medium text-zinc-700 dark:text-slate-300 hover:text-zinc-950 dark:hover:text-white hover:underline cursor-pointer"
        >
          Résumé
        </button>
        <button
          type="button"
          onClick={() => {
            setSelectedChapterId(chapter.id);
            onNavigate({ page: concours, tab: 'cours', itemId: chapter.id });
          }}
          className="min-h-[36px] sm:min-h-0 inline-flex items-center gap-1 text-xs font-medium text-[#1E3A8A] dark:text-blue-400 hover:underline cursor-pointer"
        >
          <span>Cours</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </header>
  );

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-5 sm:py-8 space-y-6 sm:space-y-7">
      {/* Compact Concours Header */}
      <section className="space-y-3.5 sm:space-y-4 pb-4 sm:pb-5 border-b border-stone-200 dark:border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <h1 className="font-editorial text-2xl sm:text-3xl lg:text-4xl font-semibold text-zinc-950 dark:text-white tracking-tight leading-tight">
              {meta.fullName}
            </h1>
            <div className="text-xs text-zinc-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
              <span>
                Progression :{' '}
                <strong className="text-zinc-900 dark:text-slate-100">
                  {stats.maitrise}/{stats.total}
                </strong>{' '}
                ({stats.percentMastered}%)
              </span>
              {stats.aRevoir > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{stats.aRevoir} à revoir</span>
                </>
              )}
              {stats.bookmarked > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{stats.bookmarked} favoris</span>
                </>
              )}
            </div>
          </div>

          <div className="no-print flex items-center gap-2 shrink-0">
            {ALL_FORMULAIRES[0] && (
              <button
                type="button"
                onClick={() => onOpenFormulaire(ALL_FORMULAIRES[0].id)}
                className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-2 text-xs font-medium rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-[#161D2B] text-[#1E3A8A] dark:text-blue-300 hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                <BookMarked className="w-4 h-4 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
                <span>Formulaires</span>
              </button>
            )}
            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={darkMode ? 'Passer en mode clair' : 'Passer en mode sombre'}
              className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-2 text-xs font-medium rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-[#161D2B] text-zinc-800 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {darkMode ? <Sun className="w-4 h-4 sm:w-3.5 sm:h-3.5" /> : <Moon className="w-4 h-4 sm:w-3.5 sm:h-3.5" />}
              <span className="hidden sm:inline">{darkMode ? 'Mode clair' : 'Mode sombre'}</span>
            </button>
          </div>
        </div>

        {/* 6-Tab Workspace Bar — single-row horizontal scroll on phone & tablet */}
        <div
          ref={tablistRef}
          role="tablist"
          aria-label={`Sections de révision ${meta.shortName}`}
          className="no-print flex items-center gap-1 p-1 rounded-lg bg-[#F1EFE9] dark:bg-slate-900 border border-stone-200 dark:border-slate-800 overflow-x-auto no-scrollbar lg:flex-wrap"
        >
          {tabs.map((t) => {
            const isActive = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  setChapterFilter('all');
                  onNavigate({ page: concours, tab: t.id });
                }}
                className={`min-h-[40px] sm:min-h-0 px-2.5 sm:px-3 py-2 text-xs sm:text-[13px] lg:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-white dark:bg-[#161D2B] text-zinc-950 dark:text-white shadow-xs border border-stone-200/80 dark:border-slate-700'
                    : 'text-zinc-600 dark:text-slate-400 hover:text-zinc-950 dark:hover:text-white border border-transparent'
                }`}
              >
                <span>{t.label}</span>
                <span className="text-[11px] sm:text-xs font-mono tabular-nums text-zinc-400 dark:text-slate-500">
                  {t.count}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* ===================== TAB 1: COURS COMPLETS ===================== */}
      {activeTab === 'cours' && activeChapter && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-start">
          {/* Compact Mobile & Tablet Chapter Picker (replaces 33-card stacked list on < lg) */}
          <div className="no-print lg:hidden p-3.5 sm:p-4 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] space-y-3">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setLevelFilter('all')}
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
                  onClick={() => setLevelFilter(lvl)}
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
                onClick={() => setLevelFilter('licence-only')}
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
                onChange={(e) => {
                  const id = e.target.value;
                  setSelectedChapterId(id);
                  onNavigate({ page: concours, tab: 'cours', itemId: id });
                }}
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
                onClick={() => {
                  if (!prevChapter) return;
                  setSelectedChapterId(prevChapter.id);
                  onNavigate({ page: concours, tab: 'cours', itemId: prevChapter.id });
                }}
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
                onClick={() => {
                  if (!nextChapter) return;
                  setSelectedChapterId(nextChapter.id);
                  onNavigate({ page: concours, tab: 'cours', itemId: nextChapter.id });
                }}
                className="inline-flex items-center gap-1 min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-md border border-stone-200 dark:border-slate-700 text-zinc-700 dark:text-slate-300 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <span>Suivant</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Desktop Chapter Sidebar (lg+ only) */}
          <aside className="no-print hidden lg:block lg:col-span-4 space-y-3 lg:sticky lg:top-22">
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
                  onClick={() => setLevelFilter('all')}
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
                    onClick={() => setLevelFilter(lvl)}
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
                  onClick={() => setLevelFilter('licence-only')}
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
                    onClick={() => {
                      setSelectedChapterId(ch.id);
                      onNavigate({ page: concours, tab: 'cours', itemId: ch.id });
                    }}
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
            className="scroll-mt-20 lg:col-span-8 p-4 sm:p-7 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] space-y-6 sm:space-y-7"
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
                  onClick={() => {
                    setSelectedRevisionId(`rev-${activeChapter.id}`);
                    onNavigate({ page: concours, tab: 'fiches', itemId: `rev-${activeChapter.id}` });
                  }}
                  className="inline-flex items-center gap-1.5 min-h-[38px] sm:min-h-0 px-3 py-1.5 text-xs font-medium rounded-md border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-[#1E3A8A] dark:text-blue-400 hover:border-[#1E3A8A] transition-colors cursor-pointer"
                >
                  <span>Ouvrir le résumé de cours</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              <p className="text-[15px] sm:text-[15.5px] leading-relaxed text-zinc-700 dark:text-slate-300 max-w-prose">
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
            </header>

            {/* Structured Mathematical Blocks (Bibm@th Style) */}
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
                      <h3 className="font-editorial text-xl font-semibold text-zinc-950 dark:text-white pt-4 pb-1.5 border-b border-stone-200 dark:border-slate-800">
                        <MathText text={block.sectionTitle} as="span" />
                      </h3>
                    )}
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
                  </React.Fragment>
                );
              })}
            </div>

            {/* Interconnected Resources for this Chapter */}
            <footer className="pt-5 border-t border-stone-200 dark:border-slate-800 space-y-4">
              <h3 className="font-editorial text-lg sm:text-xl font-semibold text-zinc-950 dark:text-white">
                Prolonger ce chapitre
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-4">
                <div className="p-4 rounded-lg border border-stone-200 dark:border-slate-800 bg-[#FAFAF8] dark:bg-[#0F141E] space-y-2">
                  <p className="text-xs font-semibold text-zinc-500 dark:text-slate-400">
                    Méthodes
                  </p>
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
                  <p className="text-xs font-semibold text-zinc-500 dark:text-slate-400">
                    Exercices
                  </p>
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
            </footer>
          </article>
        </div>
      )}

      {/* ===================== TAB 2: FICHES EXPRESS / RÉSUMÉS DE COURS ===================== */}
      {activeTab === 'fiches' && activeRevision && (
        <div
          className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-start"
          data-testid="fiches-express-workspace"
        >
          {/* Compact Mobile & Tablet Revision Picker (< lg) */}
          <div className="no-print lg:hidden p-3.5 sm:p-4 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] space-y-3">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setLevelFilter('all')}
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
                  onClick={() => setLevelFilter(lvl)}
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
                onClick={() => setLevelFilter('licence-only')}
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
                onChange={(e) => {
                  const id = e.target.value;
                  setSelectedRevisionId(id);
                  onNavigate({ page: concours, tab: 'fiches', itemId: id });
                }}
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
                onClick={() => {
                  if (!prevRevision) return;
                  setSelectedRevisionId(prevRevision.id);
                  onNavigate({ page: concours, tab: 'fiches', itemId: prevRevision.id });
                }}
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
                onClick={() => {
                  if (!nextRevision) return;
                  setSelectedRevisionId(nextRevision.id);
                  onNavigate({ page: concours, tab: 'fiches', itemId: nextRevision.id });
                }}
                className="inline-flex items-center gap-1 min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-md border border-stone-200 dark:border-slate-700 text-zinc-700 dark:text-slate-300 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <span>Suivant</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Left Chapter Index Sidebar (Desktop lg+ only) */}
          <aside className="no-print hidden lg:block lg:col-span-4 space-y-3 lg:sticky lg:top-22">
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
                  onClick={() => setLevelFilter('all')}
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
                    onClick={() => setLevelFilter(lvl)}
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
                  onClick={() => setLevelFilter('licence-only')}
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
                    onClick={() => {
                      setSelectedRevisionId(sheet.id);
                      onNavigate({ page: concours, tab: 'fiches', itemId: sheet.id });
                    }}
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
            className="scroll-mt-20 lg:col-span-8 p-4 sm:p-7 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] space-y-6 sm:space-y-7"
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

              {/* Quick Cross-Navigation Strip for this Chapter */}
              <div className="no-print flex flex-wrap items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedChapterId(activeRevision.chapterId);
                    onNavigate({ page: concours, tab: 'cours', itemId: activeRevision.chapterId });
                  }}
                  className="inline-flex items-center gap-1.5 min-h-[38px] sm:min-h-0 px-3 py-1.5 text-xs font-medium rounded-md bg-[#1E3A8A] text-white hover:bg-[#172D6B] dark:bg-blue-500 dark:text-slate-950 dark:hover:bg-blue-400 transition-colors cursor-pointer"
                >
                  <span>Cours complet</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                {activeRevision.linkedMethodIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setChapterFilter(activeRevision.chapterId);
                      onNavigate({
                        page: concours,
                        tab: 'methodes',
                        itemId: activeRevision.linkedMethodIds[0],
                      });
                    }}
                    className="px-3 py-1.5 text-xs font-medium rounded-md border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-800 dark:text-slate-200 hover:border-[#1E3A8A] transition-colors cursor-pointer"
                  >
                    Méthodes ({activeRevision.linkedMethodIds.length})
                  </button>
                )}
                {activeRevision.linkedExerciseIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setChapterFilter(activeRevision.chapterId);
                      onNavigate({
                        page: concours,
                        tab: 'exercices',
                        itemId: activeRevision.linkedExerciseIds[0],
                      });
                    }}
                    className="px-3 py-1.5 text-xs font-medium rounded-md border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-800 dark:text-slate-200 hover:border-[#1E3A8A] transition-colors cursor-pointer"
                  >
                    Exercices ({activeRevision.linkedExerciseIds.length})
                  </button>
                )}
                {activeRevision.linkedDemoIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setChapterFilter(activeRevision.chapterId);
                      onNavigate({
                        page: concours,
                        tab: 'demonstrations',
                        itemId: activeRevision.linkedDemoIds[0],
                      });
                    }}
                    className="px-3 py-1.5 text-xs font-medium rounded-md border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-800 dark:text-slate-200 hover:border-[#1E3A8A] transition-colors cursor-pointer"
                  >
                    Démonstrations ({activeRevision.linkedDemoIds.length})
                  </button>
                )}
              </div>
            </header>

            {/* Full Untruncated Essential Definitions & Theorems FIRST (authentic Bibm@th Résumé de cours) */}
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
                      <MathBlockCard block={block} compact />
                    </React.Fragment>
                  );
                })}
              </div>
            </section>

            {/* Formulaire Rapide (proper display math $$...$$, compact summary card grid) */}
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
                  {activeRevision.keyFormulas.map((kf, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-stone-200 dark:border-slate-700 overflow-hidden"
                    >
                      <div className="px-4 py-1.5 bg-[#F4F5F8] dark:bg-[#192132] border-b border-stone-200 dark:border-slate-700 text-xs font-semibold text-zinc-700 dark:text-slate-300">
                        <MathText text={kf.label} as="span" />
                      </div>
                      <div className="px-4 py-2.5 bg-[#FCFCFA] dark:bg-[#0F141E] text-zinc-950 dark:text-white overflow-x-auto">
                        <MathText text={`$$${kf.formula}$$`} />
                      </div>
                    </div>
                  ))}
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

            <footer className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-stone-200 dark:border-slate-800 text-xs">
              <button
                type="button"
                onClick={() => {
                  setSelectedChapterId(activeRevision.chapterId);
                  onNavigate({ page: concours, tab: 'cours', itemId: activeRevision.chapterId });
                }}
                className="min-h-[36px] sm:min-h-0 font-medium text-[#1E3A8A] dark:text-blue-400 hover:underline cursor-pointer"
              >
                Revoir le cours complet avec exemples & démonstrations →
              </button>
            </footer>
          </article>
        </div>
      )}

      {/* ===================== TAB 3: FICHES MÉTHODES (CLASSÉES PAR CHAPITRE) ===================== */}
      {activeTab === 'methodes' && (
        <div className="space-y-6">
          <div className="no-print p-4 sm:p-5 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] space-y-3.5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-2">
                <label
                  htmlFor="method-chapter-filter"
                  className="block text-xs font-medium text-zinc-600 dark:text-slate-400 mb-1"
                >
                  Chapitre
                </label>
                <select
                  id="method-chapter-filter"
                  value={chapterFilter}
                  onChange={(e) => setChapterFilter(e.target.value)}
                  className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 text-sm rounded-md border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-900 dark:text-slate-100"
                >
                  <option value="all">Tous les chapitres ({methodChapterOptions.length})</option>
                  {methodChapterOptions.map(({ chapter, count }) => (
                    <option key={chapter.id} value={chapter.id}>
                      {formatChapterCode(chapter)} — {formatPlainMathText(chapter.title)} ({count})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="method-domain-filter"
                  className="block text-xs font-medium text-zinc-600 dark:text-slate-400 mb-1"
                >
                  Domaine
                </label>
                <select
                  id="method-domain-filter"
                  value={domainFilter}
                  onChange={(e) => setDomainFilter(e.target.value)}
                  className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 text-sm rounded-md border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-900 dark:text-slate-100"
                >
                  <option value="all">Tous les domaines</option>
                  {Array.from(new Set(methods.map((m) => m.domain))).map((dom) => (
                    <option key={dom} value={dom}>
                      {dom}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="text-xs text-zinc-500 dark:text-slate-400 tabular-nums">
              {filteredMethods.length} méthode{filteredMethods.length > 1 ? 's' : ''} ·{' '}
              {groupedMethods.length} chapitre{groupedMethods.length > 1 ? 's' : ''}
            </div>
          </div>

          {groupedMethods.length === 0 ? (
            <div className="p-8 sm:p-10 text-center rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] space-y-3">
              <p className="text-sm text-zinc-600 dark:text-slate-400">
                Aucune fiche méthode ne correspond à ces filtres.
              </p>
              <button
                type="button"
                onClick={() => {
                  setChapterFilter('all');
                  setDomainFilter('all');
                }}
                className="min-h-[40px] px-4 py-2 text-xs font-medium rounded-md border border-stone-300 dark:border-slate-700 text-zinc-800 dark:text-slate-200 cursor-pointer"
              >
                Réinitialiser les filtres
              </button>
            </div>
          ) : (
            <div className="space-y-8 sm:space-y-10" data-testid="methods-grouped-by-chapter">
              {groupedMethods.map(({ chapter, items }) => (
                <section key={chapter.id} className="space-y-4">
                  {renderChapterGroupHeader(
                    chapter,
                    `${items.length} méthode${items.length > 1 ? 's' : ''}`
                  )}

                  <div className="space-y-4 sm:space-y-5">
                    {items.map((method) => {
                      const linkedExercises = method.linkedExerciseIds
                        .map((id) => getExerciseById(id))
                        .filter((e): e is NonNullable<typeof e> => Boolean(e));

                      return (
                        <article
                          key={method.id}
                          id={`item-${method.id}`}
                          data-testid={`method-${method.id}`}
                          className={`scroll-mt-20 p-4 sm:p-7 rounded-xl border bg-white dark:bg-[#161D2B] space-y-5 ${
                            targetItemId === method.id
                              ? 'border-[#1E3A8A] dark:border-blue-400 ring-2 ring-[#1E3A8A]/15'
                              : 'border-stone-200 dark:border-slate-800'
                          }`}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4 pb-4 border-b border-stone-200 dark:border-slate-800">
                            <div className="space-y-1.5 max-w-3xl">
                              <div className="text-xs text-zinc-500 dark:text-slate-400">
                                <span className={`font-semibold ${accentText}`}>Méthode</span>
                                <span aria-hidden="true"> · </span>
                                <span>{method.domain}</span>
                              </div>
                              <h3 className="font-editorial text-xl sm:text-2xl font-semibold text-zinc-950 dark:text-white leading-snug">
                                <MathText text={method.title} as="span" />
                              </h3>
                              <p className="text-sm text-zinc-600 dark:text-slate-300">
                                <strong className="font-medium text-zinc-900 dark:text-slate-100">
                                  Quand l’utiliser :{' '}
                                </strong>
                                <MathText text={method.whenToUse} as="span" />
                              </p>
                            </div>

                            <ProgressControls
                              itemId={method.id}
                              itemTitle={method.title}
                              progress={getItemProgress(progress, method.id)}
                              onSetStatus={onSetStatus}
                              onToggleBookmark={onToggleBookmark}
                              onOpenLatex={
                                method.latexSource
                                  ? () =>
                                      onOpenLatexStudio({
                                        title: method.title,
                                        source: method.latexSource!,
                                        latexPath: method.latexPath,
                                      })
                                  : undefined
                              }
                              onExportPdf={
                                method.latexSource
                                  ? () =>
                                      onExportPdf({
                                        title: method.title,
                                        source: method.latexSource!,
                                        latexPath: method.latexPath,
                                      })
                                  : undefined
                              }
                            />
                          </div>

                          {/* Numbered Procedure */}
                          <div className="space-y-2.5 max-w-prose">
                            <h4 className="text-xs font-semibold uppercase tracking-wide text-zinc-600 dark:text-slate-400">
                              Démarche étape par étape
                            </h4>
                            <ol className="space-y-2 text-sm sm:text-[15px] leading-relaxed text-zinc-800 dark:text-slate-200 list-decimal pl-5">
                              {method.steps.map((step, idx) => (
                                <li key={idx}>
                                  <MathText text={step} as="span" />
                                </li>
                              ))}
                            </ol>
                          </div>

                          {/* Integrated Worked Example (Bibm@th two-band box) */}
                          <div className="rounded-lg border border-stone-200 dark:border-slate-700 overflow-hidden">
                            <div className="px-3.5 sm:px-4 py-2 bg-[#EEF3FB] dark:bg-[#16233B] border-b border-[#D5E1F3] dark:border-blue-900/50 text-xs font-semibold uppercase tracking-wide text-[#1E3A8A] dark:text-blue-300">
                              Exercice type résolu
                            </div>
                            <div className="p-3.5 sm:p-5 bg-[#FCFCFA] dark:bg-[#0F141E] space-y-3 overflow-x-auto">
                              <div className="text-sm sm:text-[15px] font-medium text-zinc-900 dark:text-slate-100">
                                <MathText text={method.workedExample.statement} />
                              </div>
                              <div className="pt-3 border-t border-stone-200 dark:border-slate-800 text-sm sm:text-[15px] leading-relaxed text-zinc-700 dark:text-slate-300">
                                <MathText text={method.workedExample.solution} />
                              </div>
                            </div>
                          </div>

                          {/* Pitfalls */}
                          {method.pitfalls.length > 0 && (
                            <div className="rounded-lg border border-amber-200/90 dark:border-amber-900/50 overflow-hidden">
                              <div className="px-3.5 sm:px-4 py-2 bg-[#FBF5E6] dark:bg-[#261F14] border-b border-amber-200/80 dark:border-amber-900/50 text-xs font-semibold uppercase tracking-wide text-amber-900 dark:text-amber-300">
                                Erreurs fréquentes à éviter
                              </div>
                              <ul className="p-3.5 sm:p-4 bg-[#FFFEFA] dark:bg-[#171614] space-y-1.5 text-sm text-zinc-700 dark:text-slate-300 list-disc pl-7 sm:pl-8">
                                {method.pitfalls.map((p, idx) => (
                                  <li key={idx}>
                                    <MathText text={p} as="span" />
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {/* Direct Links to Linked Exercises */}
                          {linkedExercises.length > 0 && (
                            <div className="no-print flex flex-wrap items-center gap-2 pt-3 border-t border-stone-200 dark:border-slate-800">
                              <span className="text-xs font-semibold text-zinc-600 dark:text-slate-400">
                                S’entraîner :
                              </span>
                              {linkedExercises.map((ex) => (
                                <button
                                  key={ex.id}
                                  type="button"
                                  onClick={() =>
                                    onNavigate({
                                      page: ex.concours,
                                      tab: 'exercices',
                                      itemId: ex.id,
                                    })
                                  }
                                  className="inline-flex items-center gap-1.5 min-h-[38px] sm:min-h-0 px-3 py-1.5 text-xs font-medium rounded-md bg-[#1E3A8A] text-white hover:bg-[#172D6B] dark:bg-blue-500 dark:text-slate-950 dark:hover:bg-blue-400 transition-colors cursor-pointer"
                                >
                                  <span>
                                    <MathText text={ex.title} as="span" /> (Niv. {ex.difficulty})
                                  </span>
                                  <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                </button>
                              ))}
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ===================== TAB 4: EXERCICES MULTI-NIVEAUX (CLASSÉS PAR CHAPITRE) ===================== */}
      {activeTab === 'exercices' && (
        <div className="space-y-6">
          {/* Multi-criteria filter toolbar */}
          <div className="no-print p-4 sm:p-5 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="sm:col-span-2 lg:col-span-2">
                <label
                  htmlFor="ex-chapter"
                  className="block text-xs font-medium text-zinc-600 dark:text-slate-400 mb-1"
                >
                  Chapitre
                </label>
                <select
                  id="ex-chapter"
                  value={chapterFilter}
                  onChange={(e) => setChapterFilter(e.target.value)}
                  className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 text-sm rounded-md border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-900 dark:text-slate-100"
                >
                  <option value="all">Tous les chapitres ({exerciseChapterOptions.length})</option>
                  {exerciseChapterOptions.map(({ chapter, count }) => (
                    <option key={chapter.id} value={chapter.id}>
                      {formatChapterCode(chapter)} — {formatPlainMathText(chapter.title)} ({count})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="ex-diff"
                  className="block text-xs font-medium text-zinc-600 dark:text-slate-400 mb-1"
                >
                  Difficulté
                </label>
                <select
                  id="ex-diff"
                  value={difficultyFilter}
                  onChange={(e) =>
                    setDifficultyFilter(
                      e.target.value === 'all' ? 'all' : (Number(e.target.value) as DifficultyLevel)
                    )
                  }
                  className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 text-sm rounded-md border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-900 dark:text-slate-100"
                >
                  <option value="all">Tous les niveaux</option>
                  <option value="1">Niveau 1</option>
                  <option value="2">Niveau 2</option>
                  <option value="3">Niveau 3</option>
                  <option value="4">Niveau 4</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="ex-type"
                  className="block text-xs font-medium text-zinc-600 dark:text-slate-400 mb-1"
                >
                  Épreuve
                </label>
                <select
                  id="ex-type"
                  value={examTypeFilter}
                  onChange={(e) =>
                    setExamTypeFilter(e.target.value as 'all' | 'Écrit' | 'Oral' | 'Écrit & Oral')
                  }
                  className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 text-sm rounded-md border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-900 dark:text-slate-100"
                >
                  <option value="all">Écrit & Oral</option>
                  <option value="Écrit">Écrit</option>
                  <option value="Oral">Oral</option>
                  <option value="Écrit & Oral">Mixte</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="ex-mastery"
                  className="block text-xs font-medium text-zinc-600 dark:text-slate-400 mb-1"
                >
                  Avancement
                </label>
                <select
                  id="ex-mastery"
                  value={masteryFilter}
                  onChange={(e) =>
                    setMasteryFilter(e.target.value as 'all' | MasteryStatus | 'bookmarked')
                  }
                  className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 text-sm rounded-md border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-900 dark:text-slate-100"
                >
                  <option value="all">Tous</option>
                  <option value="non-vu">Non faits</option>
                  <option value="a-revoir">À revoir</option>
                  <option value="maitrise">Maîtrisés</option>
                  <option value="bookmarked">Favoris</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex-1 min-w-0 w-full sm:w-auto">
                <label htmlFor="ex-search" className="sr-only">
                  Filtrer les exercices par mot-clé
                </label>
                <input
                  id="ex-search"
                  type="search"
                  value={exerciseQuery}
                  onChange={(e) => setExerciseQuery(e.target.value)}
                  placeholder="Filtrer par mot-clé…"
                  className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 text-sm rounded-md border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-900 dark:text-slate-100"
                />
              </div>
              <div className="text-xs text-zinc-500 dark:text-slate-400 tabular-nums">
                {filteredExercises.length} exercice{filteredExercises.length > 1 ? 's' : ''} ·{' '}
                {groupedExercises.length} chapitre{groupedExercises.length > 1 ? 's' : ''}
              </div>
            </div>
          </div>

          {groupedExercises.length === 0 ? (
            <div className="p-10 text-center rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] space-y-3">
              <p className="text-sm text-zinc-600 dark:text-slate-400">
                Aucun exercice ne correspond à ces filtres.
              </p>
              <button
                type="button"
                onClick={() => {
                  setDomainFilter('all');
                  setChapterFilter('all');
                  setDifficultyFilter('all');
                  setExamTypeFilter('all');
                  setMasteryFilter('all');
                  setExerciseQuery('');
                }}
                className="px-4 py-2 text-xs font-medium rounded-md border border-stone-300 dark:border-slate-700 text-zinc-800 dark:text-slate-200 cursor-pointer"
              >
                Réinitialiser les filtres
              </button>
            </div>
          ) : (
            <div className="space-y-10" data-testid="exercises-grouped-by-chapter">
              {groupedExercises.map(({ chapter, items }) => (
                <section key={chapter.id} className="space-y-4">
                  {renderChapterGroupHeader(
                    chapter,
                    `${items.length} exercice${items.length > 1 ? 's' : ''}`
                  )}
                  <div className="space-y-4">
                    {items.map((ex) => (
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
                </section>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ===================== TAB 5: DÉMONSTRATIONS DU CONCOURS (CLASSÉES PAR CHAPITRE) ===================== */}
      {activeTab === 'demonstrations' && (
        <div className="space-y-6">
          <div className="no-print p-4 sm:p-5 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] space-y-3.5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-2">
                <label
                  htmlFor="concours-demo-chapter"
                  className="block text-xs font-medium text-zinc-600 dark:text-slate-400 mb-1"
                >
                  Chapitre
                </label>
                <select
                  id="concours-demo-chapter"
                  value={chapterFilter}
                  onChange={(e) => setChapterFilter(e.target.value)}
                  className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 text-sm rounded-md border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-900 dark:text-slate-100"
                >
                  <option value="all">Tous les chapitres ({demoChapterOptions.length})</option>
                  {demoChapterOptions.map(({ chapter, count }) => (
                    <option key={chapter.id} value={chapter.id}>
                      {formatChapterCode(chapter)} — {formatPlainMathText(chapter.title)} ({count})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="concours-demo-search"
                  className="block text-xs font-medium text-zinc-600 dark:text-slate-400 mb-1"
                >
                  Recherche
                </label>
                <input
                  id="concours-demo-search"
                  type="search"
                  value={demoQuery}
                  onChange={(e) => setDemoQuery(e.target.value)}
                  placeholder="Filtrer une preuve…"
                  className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 text-sm rounded-md border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full">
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
                    onClick={() => setExigFilter(val)}
                    className={`min-h-[36px] sm:min-h-0 px-3 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      exigFilter === val
                        ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-slate-100 dark:text-slate-950 dark:border-slate-100'
                        : 'bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-700 dark:text-slate-300 border-stone-200 dark:border-slate-700'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3 text-xs text-zinc-500 dark:text-slate-400 tabular-nums">
                <span>
                  {filteredDemos.length} démonstration{filteredDemos.length > 1 ? 's' : ''} ·{' '}
                  {groupedDemos.length} chapitre{groupedDemos.length > 1 ? 's' : ''}
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'demonstrations', tab: 'demonstrations' })}
                  className="font-medium text-[#1E3A8A] dark:text-blue-400 hover:underline whitespace-nowrap cursor-pointer"
                >
                  Tout voir →
                </button>
              </div>
            </div>
          </div>

          {groupedDemos.length === 0 ? (
            <div className="p-10 text-center rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] space-y-3">
              <p className="text-sm text-zinc-600 dark:text-slate-400">
                Aucune démonstration ne correspond à ces filtres.
              </p>
              <button
                type="button"
                onClick={() => {
                  setChapterFilter('all');
                  setExigFilter('all');
                  setDemoQuery('');
                }}
                className="px-4 py-2 text-xs font-medium rounded-md border border-stone-300 dark:border-slate-700 text-zinc-800 dark:text-slate-200 cursor-pointer"
              >
                Réinitialiser les filtres
              </button>
            </div>
          ) : (
            <div className="space-y-10" data-testid="concours-demos-grouped-by-chapter">
              {groupedDemos.map(({ chapter, items }) => (
                <section key={chapter.id} className="space-y-4">
                  {renderChapterGroupHeader(
                    chapter,
                    `${items.length} démonstration${items.length > 1 ? 's' : ''}`
                  )}
                  <div className="space-y-4">
                    {items.map((demo) => (
                      <DemonstrationCard
                        key={demo.id}
                        demo={demo}
                        progress={getItemProgress(progress, demo.id)}
                        defaultExpanded={targetItemId === demo.id}
                        highlighted={targetItemId === demo.id}
                        onSetStatus={onSetStatus}
                        onToggleBookmark={onToggleBookmark}
                        onOpenLatexStudio={onOpenLatexStudio}
                        onExportPdf={onExportPdf}
                      />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ===================== TAB 6: ORAUX & RAPPORTS DE JURY ===================== */}
      {activeTab === 'oraux' && (
        <div className="space-y-6 sm:space-y-8">
          {/* Official Oral Format & Jury Highlights */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
            <div className="p-4 sm:p-6 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] space-y-3.5">
              <h2 className="font-editorial text-lg sm:text-xl font-semibold text-zinc-950 dark:text-white">
                Format des épreuves orales ({meta.shortName})
              </h2>
              <div className="space-y-3">
                {meta.oralFormat.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 sm:p-4 rounded-lg border border-stone-200 dark:border-slate-800 bg-[#FAFAF8] dark:bg-[#0F141E] space-y-1"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
                        {item.title}
                      </h3>
                      <span className="text-xs font-mono text-zinc-500 dark:text-slate-400">
                        {item.duration}
                      </span>
                    </div>
                    <p className="text-sm text-zinc-700 dark:text-slate-300 leading-relaxed">
                      {item.details}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 sm:p-6 rounded-xl border border-amber-200/90 dark:border-amber-900/50 bg-[#FBF8F0] dark:bg-[#1C1A16] space-y-3.5">
              <h2 className="font-editorial text-lg sm:text-xl font-semibold text-zinc-950 dark:text-white">
                Points clés des rapports de jury
              </h2>
              <ul className="space-y-2 text-sm text-zinc-800 dark:text-slate-200 list-disc pl-5 leading-relaxed">
                {meta.juryHighlights.map((point, idx) => (
                  <li key={idx}>
                    <MathText text={point} as="span" />
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Oral Part Filter */}
          <div className="no-print flex items-center gap-2 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setOralPartFilter('all')}
              className={`min-h-[38px] sm:min-h-0 px-3.5 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                oralPartFilter === 'all'
                  ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-slate-100 dark:text-slate-950 dark:border-slate-100'
                  : 'bg-white dark:bg-[#161D2B] text-zinc-700 dark:text-slate-300 border-stone-200 dark:border-slate-800'
              }`}
            >
              Toutes ({oralLessons.length})
            </button>
            {concours === 'capes' ? (
              <>
                <button
                  type="button"
                  onClick={() => setOralPartFilter('lecon')}
                  className={`min-h-[38px] sm:min-h-0 px-3.5 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    oralPartFilter === 'lecon'
                      ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-slate-100 dark:text-slate-950 dark:border-slate-100'
                      : 'bg-white dark:bg-[#161D2B] text-zinc-700 dark:text-slate-300 border-stone-200 dark:border-slate-800'
                  }`}
                >
                  Oral 1 · Leçons
                </button>
                <button
                  type="button"
                  onClick={() => setOralPartFilter('entretien')}
                  className={`min-h-[38px] sm:min-h-0 px-3.5 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    oralPartFilter === 'entretien'
                      ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-slate-100 dark:text-slate-950 dark:border-slate-100'
                      : 'bg-white dark:bg-[#161D2B] text-zinc-700 dark:text-slate-300 border-stone-200 dark:border-slate-800'
                  }`}
                >
                  Oral 2 · Entretien
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setOralPartFilter('oral1')}
                  className={`min-h-[38px] sm:min-h-0 px-3.5 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    oralPartFilter === 'oral1'
                      ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-slate-100 dark:text-slate-950 dark:border-slate-100'
                      : 'bg-white dark:bg-[#161D2B] text-zinc-700 dark:text-slate-300 border-stone-200 dark:border-slate-800'
                  }`}
                >
                  Oral 1 · Exposé (100 & 200)
                </button>
                <button
                  type="button"
                  onClick={() => setOralPartFilter('oral2')}
                  className={`min-h-[38px] sm:min-h-0 px-3.5 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    oralPartFilter === 'oral2'
                      ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-slate-100 dark:text-slate-950 dark:border-slate-100'
                      : 'bg-white dark:bg-[#161D2B] text-zinc-700 dark:text-slate-300 border-stone-200 dark:border-slate-800'
                  }`}
                >
                  Oral 2 · Exemples & Exercices
                </button>
              </>
            )}
          </div>

          {/* Oral Lessons Cards */}
          <div className="space-y-5">
            {filteredOralLessons.map((lesson) => {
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
                  data-testid={`oral-${lesson.id}`}
                  className={`scroll-mt-20 p-4 sm:p-7 rounded-xl border bg-white dark:bg-[#161D2B] space-y-5 ${
                    targetItemId === lesson.id
                      ? 'border-[#1E3A8A] dark:border-blue-400 ring-2 ring-[#1E3A8A]/15'
                      : 'border-stone-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4 pb-4 border-b border-stone-200 dark:border-slate-800">
                    <div className="space-y-1.5 max-w-3xl">
                      <div className="text-xs text-zinc-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
                        <span className="font-mono font-semibold text-zinc-900 dark:text-slate-100">
                          {lesson.code}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{lesson.oralPartLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span>{lesson.levelScope}</span>
                      </div>
                      <h3 className="font-editorial text-xl sm:text-2xl font-semibold text-zinc-950 dark:text-white leading-snug">
                        <MathText text={lesson.title} as="span" />
                      </h3>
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

                  {/* Plan Structure */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-semibold text-zinc-900 dark:text-slate-100">
                      Plan structuré
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-4">
                      {lesson.suggestedPlan.map((part, idx) => (
                        <div
                          key={idx}
                          className="p-3.5 sm:p-4 rounded-lg border border-stone-200 dark:border-slate-800 bg-[#FAFAF8] dark:bg-[#0F141E] space-y-2"
                        >
                          <h5 className="text-sm font-semibold text-zinc-900 dark:text-white">
                            <MathText text={part.partTitle} as="span" />
                          </h5>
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
                  </div>

                  {/* Jury Expectations & Classic Questions */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold text-zinc-900 dark:text-slate-100">
                        Attendus du jury
                      </h4>
                      <ul className="space-y-1.5 text-sm text-zinc-700 dark:text-slate-300 list-disc pl-5">
                        {lesson.juryExpectations.map((exp, idx) => (
                          <li key={idx}>
                            <MathText text={exp} as="span" />
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold text-zinc-900 dark:text-slate-100">
                        Questions fréquentes du jury
                      </h4>
                      <ul className="space-y-1.5 text-sm text-zinc-700 dark:text-slate-300 list-disc pl-5">
                        {lesson.classicQuestions.map((q, idx) => (
                          <li key={idx}>
                            <MathText text={q} as="span" />
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Direct Links to Developments & Illustrative Exercises */}
                  {(linkedDemos.length > 0 || linkedExs.length > 0) && (
                    <div className="no-print p-3.5 sm:p-4 rounded-lg border border-stone-200 dark:border-slate-800 bg-[#F4F3EE] dark:bg-slate-900/60 space-y-3">
                      {linkedDemos.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-zinc-700 dark:text-slate-300">
                            Développements :
                          </span>
                          {linkedDemos.map((d) => (
                            <button
                              key={d.id}
                              type="button"
                              onClick={() =>
                                onNavigate({
                                  page: concours,
                                  tab: 'demonstrations',
                                  itemId: d.id,
                                })
                              }
                              className="inline-flex items-center gap-1 min-h-[38px] sm:min-h-0 px-3 py-1.5 text-xs font-medium rounded-md bg-white dark:bg-[#161D2B] border border-stone-300 dark:border-slate-700 text-[#1E3A8A] dark:text-blue-400 hover:border-[#1E3A8A] transition-colors cursor-pointer"
                            >
                              <MathText text={d.title} as="span" />
                              <ArrowRight className="w-3 h-3 shrink-0" aria-hidden="true" />
                            </button>
                          ))}
                        </div>
                      )}

                      {linkedExs.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-zinc-700 dark:text-slate-300">
                            Exercices :
                          </span>
                          {linkedExs.map((e) => (
                            <button
                              key={e.id}
                              type="button"
                              onClick={() =>
                                onNavigate({
                                  page: e.concours,
                                  tab: 'exercices',
                                  itemId: e.id,
                                })
                              }
                              className="inline-flex items-center gap-1 min-h-[38px] sm:min-h-0 px-3 py-1.5 text-xs font-medium rounded-md bg-white dark:bg-[#161D2B] border border-stone-300 dark:border-slate-700 text-zinc-800 dark:text-slate-200 hover:border-zinc-900 transition-colors cursor-pointer"
                            >
                              <MathText text={e.title} as="span" />
                              <ArrowRight className="w-3 h-3 shrink-0" aria-hidden="true" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {lesson.bibliography.length > 0 && (
                    <div className="pt-2 text-xs text-zinc-500 dark:text-slate-400">
                      <strong className="text-zinc-700 dark:text-slate-300">Bibliographie : </strong>
                      {lesson.bibliography.join(' · ')}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
