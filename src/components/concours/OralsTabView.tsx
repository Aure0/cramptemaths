import React, { useEffect, useState } from 'react';
import { ArrowRight, Pause, Play, RotateCcw, Search, Timer } from 'lucide-react';
import type { CONCOURS_META } from '../../data/concoursMeta';
import { getDemoById, getExerciseById } from '../../data/corpus';
import type {
  AppRoute,
  ConcoursId,
  MasteryStatus,
  OralLesson,
  ProgressMap,
} from '../../types/content';
import { getItemProgress } from '../../utils/progressStore';
import { formatCountdown } from '../../utils/studyTools';
import type { LatexStudioDoc } from '../LatexStudioModal';
import { MathText } from '../MathText';
import { ProgressControls } from '../ProgressControls';

interface OralsTabViewProps {
  concours: ConcoursId;
  meta: (typeof CONCOURS_META)[ConcoursId];
  oralLessons: OralLesson[];
  filteredOralLessons: OralLesson[];
  oralPartFilter: string;
  oralQuery: string;
  targetItemId?: string;
  progress: ProgressMap;
  onSetOralPartFilter: (val: string) => void;
  onSetOralQuery: (val: string) => void;
  onSetStatus: (id: string, status: MasteryStatus) => void;
  onToggleBookmark: (id: string) => void;
  onNavigate: (route: AppRoute) => void;
  onOpenLatexStudio: (doc: LatexStudioDoc) => void;
  onExportPdf: (doc: LatexStudioDoc) => void;
}

const TIMER_PRESETS = [
  { minutes: 15, label: '15 min · Développement' },
  { minutes: 20, label: '20 min · Exposé CAPES' },
  { minutes: 25, label: '25 min · Exposé Agrég' },
] as const;

export const OralsTabView: React.FC<OralsTabViewProps> = ({
  concours,
  meta,
  oralLessons,
  filteredOralLessons,
  oralPartFilter,
  oralQuery,
  targetItemId,
  progress,
  onSetOralPartFilter,
  onSetOralQuery,
  onSetStatus,
  onToggleBookmark,
  onNavigate,
  onOpenLatexStudio,
  onExportPdf,
}) => {
  const defaultMinutes = concours === 'capes' ? 20 : 25;
  const [presetMinutes, setPresetMinutes] = useState<number>(defaultMinutes);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(defaultMinutes * 60);
  const [running, setRunning] = useState<boolean>(false);

  useEffect(() => {
    const mins = concours === 'capes' ? 20 : 25;
    setPresetMinutes(mins);
    setRemainingSeconds(mins * 60);
    setRunning(false);
  }, [concours]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const totalSeconds = presetMinutes * 60;
  const elapsedPercent =
    totalSeconds > 0 ? Math.min(100, Math.round(((totalSeconds - remainingSeconds) / totalSeconds) * 100)) : 0;
  const isFinished = remainingSeconds === 0;
  const isWarning = !isFinished && remainingSeconds <= 120;
  const timerStatusLabel = isFinished
    ? 'Temps écoulé'
    : isWarning
      ? 'Dernières 2 minutes'
      : running
        ? 'En cours'
        : remainingSeconds < totalSeconds
          ? 'En pause'
          : 'Prêt';

  const handleSelectPreset = (minutes: number) => {
    setRunning(false);
    setPresetMinutes(minutes);
    setRemainingSeconds(minutes * 60);
  };

  return (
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

    {/* Oral Preparation Timer (Chronomètre d'oral) */}
    <section
      aria-label="Chronomètre d'entraînement à l'oral"
      data-testid="oral-timer"
      className="no-print p-4 sm:p-5 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] space-y-3.5"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-700 dark:text-slate-200">
            <Timer className="w-4 h-4 text-[#1E3A8A] dark:text-blue-400" aria-hidden="true" />
            <span>Chronomètre d’oral</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {TIMER_PRESETS.map((preset) => (
              <button
                key={preset.minutes}
                type="button"
                onClick={() => handleSelectPreset(preset.minutes)}
                className={`min-h-[34px] px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                  presetMinutes === preset.minutes
                    ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-slate-100 dark:text-slate-950 dark:border-slate-100'
                    : 'bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-700 dark:text-slate-300 border-stone-200 dark:border-slate-700 hover:border-zinc-400'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-baseline gap-2.5">
            <span
              data-testid="oral-timer-display"
              className={`font-mono text-2xl sm:text-3xl font-semibold tabular-nums tracking-tight ${
                isFinished
                  ? 'text-rose-700 dark:text-rose-400'
                  : isWarning
                    ? 'text-amber-700 dark:text-amber-300'
                    : 'text-zinc-950 dark:text-white'
              }`}
            >
              {formatCountdown(remainingSeconds)}
            </span>
            <span
              role="status"
              aria-live="polite"
              className={`text-xs font-medium ${
                isFinished
                  ? 'text-rose-700 dark:text-rose-400'
                  : isWarning
                    ? 'text-amber-800 dark:text-amber-300'
                    : 'text-zinc-500 dark:text-slate-400'
              }`}
            >
              {timerStatusLabel}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="oral-timer-toggle"
              onClick={() => {
                if (isFinished) {
                  setRemainingSeconds(presetMinutes * 60);
                  setRunning(true);
                } else {
                  setRunning((r) => !r);
                }
              }}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 text-xs font-medium rounded-lg bg-[#1E3A8A] text-white hover:bg-[#172D6B] dark:bg-blue-500 dark:text-slate-950 dark:hover:bg-blue-400 transition-colors cursor-pointer"
            >
              {running ? (
                <>
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isFinished ? 'Relancer' : 'Démarrer'}</span>
                </>
              )}
            </button>
            <button
              type="button"
              data-testid="oral-timer-reset"
              onClick={() => {
                setRunning(false);
                setRemainingSeconds(presetMinutes * 60);
              }}
              aria-label="Réinitialiser le chronomètre"
              className="inline-flex items-center gap-1 min-h-[38px] px-2.5 py-1.5 text-xs font-medium rounded-lg border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Réinitialiser</span>
            </button>
          </div>
        </div>
      </div>

      <div className="h-1.5 w-full rounded-full bg-stone-200 dark:bg-slate-800 overflow-hidden">
        <div
          className={`h-full transition-all duration-300 ${
            isFinished
              ? 'bg-rose-600 dark:bg-rose-400'
              : isWarning
                ? 'bg-amber-600 dark:bg-amber-400'
                : 'bg-[#1E3A8A] dark:bg-blue-400'
          }`}
          style={{ width: `${elapsedPercent}%` }}
        />
      </div>
    </section>

    {/* Oral Part Filter + Quick Search */}
    <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => onSetOralPartFilter('all')}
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
              onClick={() => onSetOralPartFilter('lecon')}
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
              onClick={() => onSetOralPartFilter('entretien')}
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
              onClick={() => onSetOralPartFilter('oral1')}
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
              onClick={() => onSetOralPartFilter('oral2')}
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

      <div className="relative w-full sm:w-72 shrink-0">
        <label htmlFor="oral-search" className="sr-only">
          Rechercher un dossier d’oral par code ou thème
        </label>
        <Search
          className="w-3.5 h-3.5 text-zinc-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <input
          id="oral-search"
          data-testid="oral-search-input"
          type="search"
          value={oralQuery}
          onChange={(e) => onSetOralQuery(e.target.value)}
          placeholder="Code (ex. AG-105, CAPES-L12) ou thème…"
          className="w-full min-h-[38px] pl-8 pr-3 py-1.5 text-xs rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-[#161D2B] text-zinc-900 dark:text-slate-100 placeholder:text-zinc-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#1E3A8A] dark:focus:border-blue-400"
        />
      </div>
    </div>

    {/* Oral Lessons Cards */}
    <div className="space-y-5">
      {filteredOralLessons.length === 0 ? (
        <div className="p-6 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] text-center space-y-3">
          <p className="text-sm text-zinc-600 dark:text-slate-300">
            Aucun dossier d’oral ne correspond à « {oralQuery} ».
          </p>
          <button
            type="button"
            onClick={() => {
              onSetOralPartFilter('all');
              onSetOralQuery('');
            }}
            className="px-3.5 py-1.5 text-xs font-medium rounded-md border border-stone-300 dark:border-slate-700 text-[#1E3A8A] dark:text-blue-400 hover:underline cursor-pointer"
          >
            Afficher tous les dossiers
          </button>
        </div>
      ) : (
        filteredOralLessons.map((lesson) => {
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
                        className="inline-flex items-center gap-1 min-h-[38px] sm:min-h-0 px-3 py-1.5 text-xs font-medium rounded-md bg-white dark:bg-[#161D2B] border border-stone-300 dark:border-slate-700 text-zinc-800 dark:text-slate-200 hover:border-[#1E3A8A] transition-colors cursor-pointer"
                      >
                        <MathText text={e.title} as="span" />
                        <ArrowRight className="w-3 h-3 shrink-0" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </article>
        );
      })
      )}
    </div>
  </div>
  );
};
