import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, BookMarked, ChevronRight, Moon, Sun } from 'lucide-react';
import { CONCOURS_META } from '../data/concoursMeta';
import {
  ALL_FORMULAIRES,
  getAllConcoursItemIds,
  getChaptersByConcours,
  getDemonstrationsByConcours,
  getExercisesByConcours,
  getMethodsByConcours,
  getOralLessonsByConcours,
  getRevisionsByConcours,
} from '../data/corpus';
import type {
  AcademicLevel,
  AppRoute,
  ChapterSection,
  ConcoursId,
  ConcoursTab,
  DifficultyLevel,
  ExigibiliteLevel,
  MasteryStatus,
  ProgressMap,
} from '../types/content';
import {
  getDemoChapterIds,
  groupDemonstrationsByChapter,
  groupExercisesByChapter,
  groupMethodsByChapter,
} from '../utils/chapterGrouping';
import {
  buildChapterBundle,
  groupChaptersByCanonicalDomain,
  type ConcoursCorpusSlice,
} from '../utils/notionDirectory';
import { computeProgressStats } from '../utils/progressStore';
import { filterDemonstrations, filterExercises } from '../utils/searchAndFilter';
import { filterOralLessonsByQuery, type FontScale } from '../utils/studyTools';
import type { LatexStudioDoc } from './LatexStudioModal';
import { ChapterHubView } from './concours/ChapterHubView';
import { ConcoursDirectoryView } from './concours/ConcoursDirectoryView';
import { CourseTabView } from './concours/CourseTabView';
import { RevisionTabView } from './concours/RevisionTabView';
import { MethodsTabView } from './concours/MethodsTabView';
import { ExercisesTabView } from './concours/ExercisesTabView';
import { DemosTabView } from './concours/DemosTabView';
import { OralsTabView } from './concours/OralsTabView';

interface ConcoursSpaceViewProps {
  concours: ConcoursId;
  activeTab: ConcoursTab;
  chapterId?: string;
  chapterSection?: ChapterSection;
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

const TAB_LABELS: Record<ConcoursTab, string> = {
  sommaire: 'Sommaire des chapitres',
  cours: 'Cours complets',
  fiches: 'Fiches express',
  methodes: 'Fiches méthodes',
  exercices: 'Banque d’exercices',
  demonstrations: 'Démonstrations',
  oraux: 'Oraux & Leçons',
};

export const ConcoursSpaceView: React.FC<ConcoursSpaceViewProps> = ({
  concours,
  activeTab,
  chapterId,
  chapterSection,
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
  const chapters = useMemo(() => getChaptersByConcours(concours), [concours]);
  const revisions = useMemo(() => getRevisionsByConcours(concours), [concours]);
  const methods = useMemo(() => getMethodsByConcours(concours), [concours]);
  const exercises = useMemo(() => getExercisesByConcours(concours), [concours]);
  const demonstrations = useMemo(() => getDemonstrationsByConcours(concours), [concours]);
  const oralLessons = useMemo(() => getOralLessonsByConcours(concours), [concours]);

  const corpusSlice: ConcoursCorpusSlice = useMemo(
    () => ({
      concours,
      chapters,
      revisions,
      methods,
      exercises,
      demonstrations,
      oralLessons,
    }),
    [concours, chapters, revisions, methods, exercises, demonstrations, oralLessons]
  );

  const orderedChapters = useMemo(
    () => groupChaptersByCanonicalDomain(concours, chapters).flatMap((d) => d.chapters),
    [concours, chapters]
  );

  const hubChapter = useMemo(
    () => (chapterId ? chapters.find((c) => c.id === chapterId) : undefined),
    [chapterId, chapters]
  );

  const hubBundle = useMemo(
    () => (hubChapter ? buildChapterBundle(hubChapter, corpusSlice, progress) : undefined),
    [hubChapter, corpusSlice, progress]
  );

  const allConcoursItemIds = useMemo(() => getAllConcoursItemIds(concours), [concours]);

  const stats = useMemo(
    () => computeProgressStats(progress, allConcoursItemIds),
    [progress, allConcoursItemIds]
  );

  // Course & Revision selected chapter + level filter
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

  // Shared domain & chapter filters
  const [domainFilter, setDomainFilter] = useState<string>('all');
  const [chapterFilter, setChapterFilter] = useState<string>('all');

  // Exercise filters
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyLevel | 'all'>('all');
  const [examTypeFilter, setExamTypeFilter] = useState<'all' | 'Écrit' | 'Oral' | 'Écrit & Oral'>('all');
  const [masteryFilter, setMasteryFilter] = useState<'all' | MasteryStatus | 'bookmarked'>('all');
  const [exerciseQuery, setExerciseQuery] = useState('');

  // Demonstration filters
  const [exigFilter, setExigFilter] = useState<'all' | ExigibiliteLevel>('all');
  const [demoQuery, setDemoQuery] = useState('');

  // Oral part & search filters
  const [oralPartFilter, setOralPartFilter] = useState<string>('all');
  const [oralQuery, setOralQuery] = useState('');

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
    setOralQuery('');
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
      setOralQuery('');
    }

    const timer = setTimeout(() => {
      const el = document.getElementById(`item-${targetItemId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 80);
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
    () =>
      groupMethodsByChapter(methods, chapters).map((b) => ({
        chapter: b.chapter,
        count: b.items.length,
      })),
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
    () =>
      groupExercisesByChapter(exercises, chapters).map((b) => ({
        chapter: b.chapter,
        count: b.items.length,
      })),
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
  }, [
    exercises,
    domainFilter,
    chapterFilter,
    difficultyFilter,
    examTypeFilter,
    masteryFilter,
    exerciseQuery,
    progress,
  ]);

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

  const filteredOralLessons = useMemo(() => {
    const byPartAndDomain = oralLessons.filter((l) => {
      if (oralPartFilter !== 'all' && l.oralPart !== oralPartFilter) return false;
      if (domainFilter !== 'all' && l.domain !== domainFilter) return false;
      return true;
    });
    return filterOralLessonsByQuery(byPartAndDomain, oralQuery);
  }, [oralLessons, oralPartFilter, domainFilter, oralQuery]);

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

  const handleOpenChapterHome = (targetChapterId: string) => {
    onNavigate({
      page: concours,
      tab: 'sommaire',
      chapterId: targetChapterId,
      chapterSection: 'accueil',
    });
  };

  const handleOpenCourse = (targetChapterId: string) => {
    setSelectedChapterId(targetChapterId);
    onNavigate({
      page: concours,
      tab: 'cours',
      chapterId: targetChapterId,
      chapterSection: 'cours',
    });
  };

  const handleOpenRevision = (targetChapterId: string) => {
    const revId = `rev-${targetChapterId}`;
    setSelectedRevisionId(revId);
    onNavigate({
      page: concours,
      tab: 'fiches',
      chapterId: targetChapterId,
      chapterSection: 'fiche',
    });
  };

  const handleSelectRevision = (revisionId: string) => {
    setSelectedRevisionId(revisionId);
    onNavigate({ page: concours, tab: 'fiches', itemId: revisionId });
  };

  const handleJumpToChapterTab = (
    targetChapterId: string,
    tab: 'methodes' | 'exercices' | 'demonstrations',
    itemId: string
  ) => {
    setChapterFilter(targetChapterId);
    onNavigate({
      page: concours,
      tab,
      chapterId: targetChapterId,
      chapterSection: tab,
      itemId,
    });
  };

  // Level 3: Dedicated Notion Landing Hub + Internal Chapter Resource Tabs
  if (hubBundle) {
    return (
      <ChapterHubView
        concours={concours}
        bundle={hubBundle}
        orderedChapters={orderedChapters}
        activeSection={chapterSection ?? 'accueil'}
        targetItemId={targetItemId}
        progress={progress}
        darkMode={darkMode}
        fontScale={fontScale}
        onSetFontScale={onSetFontScale}
        onToggleDarkMode={onToggleDarkMode}
        onSetStatus={onSetStatus}
        onToggleBookmark={onToggleBookmark}
        onNavigate={onNavigate}
        onOpenLatexStudio={onOpenLatexStudio}
        onExportPdf={onExportPdf}
        onOpenFormulaire={onOpenFormulaire}
      />
    );
  }

  // Level 2: Concours Directory / Sommaire grouped by Bibm@th canonical domains
  if (activeTab === 'sommaire') {
    return (
      <ConcoursDirectoryView
        concours={concours}
        slice={corpusSlice}
        allConcoursItemIds={allConcoursItemIds}
        progress={progress}
        darkMode={darkMode}
        onToggleDarkMode={onToggleDarkMode}
        onNavigate={onNavigate}
        onOpenFormulaire={onOpenFormulaire}
      />
    );
  }

  // Transversal Concours Views (Oraux, Démonstrations, Exercices, Méthodes, Fiches, Cours)
  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-5 sm:py-8 space-y-6 sm:space-y-7">
      {/* Breadcrumb + Return to Sommaire */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2.5">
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
            <li aria-current="page" className="font-medium text-zinc-900 dark:text-slate-100">
              {TAB_LABELS[activeTab]}
            </li>
          </ol>
        </nav>

        <button
          type="button"
          data-testid="transversal-back-to-sommaire"
          onClick={() => onNavigate({ page: concours, tab: 'sommaire' })}
          className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-[#161D2B] text-zinc-800 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Tous les chapitres</span>
        </button>
      </div>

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

          <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
            {/* Compact Reading Comfort Scale (A- / A / A+) */}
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
                    className={`min-h-[40px] px-2.5 text-xs font-semibold transition-colors cursor-pointer ${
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
              {darkMode ? (
                <Sun className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              ) : (
                <Moon className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              )}
              <span className="hidden sm:inline">{darkMode ? 'Mode clair' : 'Mode sombre'}</span>
            </button>
          </div>
        </div>

        {/* Transversal Workspace Bar */}
        <div
          ref={tablistRef}
          role="tablist"
          aria-label={`Vues transversales ${meta.shortName}`}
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

      {activeTab === 'cours' && activeChapter && (
        <CourseTabView
          concours={concours}
          accentText={accentText}
          chapters={chapters}
          filteredChapters={filteredChapters}
          activeChapter={activeChapter}
          activeChapterIdx={activeChapterIdx}
          prevChapter={prevChapter}
          nextChapter={nextChapter}
          availableLevels={availableLevels}
          levelFilter={levelFilter}
          openProofKeys={openProofKeys}
          progress={progress}
          onSetLevelFilter={setLevelFilter}
          onSelectChapter={handleOpenCourse}
          onOpenRevision={handleOpenRevision}
          onToggleProofKey={(proofKey) =>
            setOpenProofKeys((prev) => ({ ...prev, [proofKey]: !prev[proofKey] }))
          }
          onSetManyProofKeys={(keys, open) =>
            setOpenProofKeys((prev) => {
              const next = { ...prev };
              for (const k of keys) next[k] = open;
              return next;
            })
          }
          onSetStatus={onSetStatus}
          onToggleBookmark={onToggleBookmark}
          onNavigate={onNavigate}
          onOpenLatexStudio={onOpenLatexStudio}
          onExportPdf={onExportPdf}
        />
      )}

      {activeTab === 'fiches' && activeRevision && (
        <RevisionTabView
          concours={concours}
          accentText={accentText}
          revisions={revisions}
          filteredRevisions={filteredRevisions}
          activeRevision={activeRevision}
          activeRevisionIdx={activeRevisionIdx}
          prevRevision={prevRevision}
          nextRevision={nextRevision}
          availableLevels={availableLevels}
          levelFilter={levelFilter}
          progress={progress}
          onSetLevelFilter={setLevelFilter}
          onSelectRevision={handleSelectRevision}
          onOpenCourse={handleOpenCourse}
          onJumpToChapterTab={handleJumpToChapterTab}
          onSetStatus={onSetStatus}
          onToggleBookmark={onToggleBookmark}
          onOpenLatexStudio={onOpenLatexStudio}
          onExportPdf={onExportPdf}
        />
      )}

      {activeTab === 'methodes' && (
        <MethodsTabView
          concours={concours}
          accentText={accentText}
          methods={methods}
          filteredMethods={filteredMethods}
          groupedMethods={groupedMethods}
          methodChapterOptions={methodChapterOptions}
          chapterFilter={chapterFilter}
          domainFilter={domainFilter}
          targetItemId={targetItemId}
          progress={progress}
          onSetChapterFilter={setChapterFilter}
          onSetDomainFilter={setDomainFilter}
          onOpenChapterHome={handleOpenChapterHome}
          onOpenRevision={handleOpenRevision}
          onOpenCourse={handleOpenCourse}
          onSetStatus={onSetStatus}
          onToggleBookmark={onToggleBookmark}
          onNavigate={onNavigate}
          onOpenLatexStudio={onOpenLatexStudio}
          onExportPdf={onExportPdf}
        />
      )}

      {activeTab === 'exercices' && (
        <ExercisesTabView
          concours={concours}
          accentText={accentText}
          filteredExercises={filteredExercises}
          groupedExercises={groupedExercises}
          exerciseChapterOptions={exerciseChapterOptions}
          chapterFilter={chapterFilter}
          difficultyFilter={difficultyFilter}
          examTypeFilter={examTypeFilter}
          masteryFilter={masteryFilter}
          exerciseQuery={exerciseQuery}
          targetItemId={targetItemId}
          progress={progress}
          onSetChapterFilter={setChapterFilter}
          onSetDifficultyFilter={setDifficultyFilter}
          onSetExamTypeFilter={setExamTypeFilter}
          onSetMasteryFilter={setMasteryFilter}
          onSetExerciseQuery={setExerciseQuery}
          onResetFilters={() => {
            setDomainFilter('all');
            setChapterFilter('all');
            setDifficultyFilter('all');
            setExamTypeFilter('all');
            setMasteryFilter('all');
            setExerciseQuery('');
          }}
          onOpenChapterHome={handleOpenChapterHome}
          onOpenRevision={handleOpenRevision}
          onOpenCourse={handleOpenCourse}
          onSetStatus={onSetStatus}
          onToggleBookmark={onToggleBookmark}
          onNavigate={onNavigate}
          onOpenLatexStudio={onOpenLatexStudio}
          onExportPdf={onExportPdf}
        />
      )}

      {activeTab === 'demonstrations' && (
        <DemosTabView
          concours={concours}
          accentText={accentText}
          filteredDemos={filteredDemos}
          groupedDemos={groupedDemos}
          demoChapterOptions={demoChapterOptions}
          chapterFilter={chapterFilter}
          exigFilter={exigFilter}
          demoQuery={demoQuery}
          targetItemId={targetItemId}
          progress={progress}
          onSetChapterFilter={setChapterFilter}
          onSetExigFilter={setExigFilter}
          onSetDemoQuery={setDemoQuery}
          onResetFilters={() => {
            setChapterFilter('all');
            setExigFilter('all');
            setDemoQuery('');
          }}
          onOpenChapterHome={handleOpenChapterHome}
          onOpenRevision={handleOpenRevision}
          onOpenCourse={handleOpenCourse}
          onSetStatus={onSetStatus}
          onToggleBookmark={onToggleBookmark}
          onNavigate={onNavigate}
          onOpenLatexStudio={onOpenLatexStudio}
          onExportPdf={onExportPdf}
        />
      )}

      {activeTab === 'oraux' && (
        <OralsTabView
          concours={concours}
          meta={meta}
          oralLessons={oralLessons}
          filteredOralLessons={filteredOralLessons}
          oralPartFilter={oralPartFilter}
          oralQuery={oralQuery}
          targetItemId={targetItemId}
          progress={progress}
          onSetOralPartFilter={setOralPartFilter}
          onSetOralQuery={setOralQuery}
          onSetStatus={onSetStatus}
          onToggleBookmark={onToggleBookmark}
          onNavigate={onNavigate}
          onOpenLatexStudio={onOpenLatexStudio}
          onExportPdf={onExportPdf}
        />
      )}
    </div>
  );
};
