import React from 'react';
import { ArrowRight, Moon, Sun } from 'lucide-react';
import {
  ALL_CHAPTERS,
  ALL_DEMONSTRATIONS,
  ALL_FORMULAIRES,
  getAllConcoursItemIds,
  getChaptersByConcours,
  getDemonstrationsByConcours,
  getExercisesByConcours,
  getMethodsByConcours,
  getOralLessonsByConcours,
} from '../data/corpus';
import { CONCOURS_META } from '../data/concoursMeta';
import type { AppRoute, ProgressMap } from '../types/content';
import { computeProgressStats } from '../utils/progressStore';
import { MathText } from './MathText';

interface HomeViewProps {
  progress: ProgressMap;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onNavigate: (route: AppRoute) => void;
  onOpenFormulaire: (formulaireId: string) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  progress,
  darkMode,
  onToggleDarkMode,
  onNavigate,
  onOpenFormulaire,
}) => {
  const capesStats = computeProgressStats(progress, getAllConcoursItemIds('capes'));
  const agregStats = computeProgressStats(progress, getAllConcoursItemIds('agreg'));

  const licenceChapters = ALL_CHAPTERS.filter((c) => c.isLicenceSynthesis);
  const featuredDemos = ALL_DEMONSTRATIONS.slice(0, 6);
  const featuredMethods = [
    ...getMethodsByConcours('capes').slice(0, 2),
    ...getMethodsByConcours('agreg').slice(0, 2),
  ];

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6 sm:py-10 lg:py-12 space-y-10 sm:space-y-14">
      {/* Compact Editorial Hero */}
      <section className="space-y-4 sm:space-y-5">
        <div className="flex items-start justify-between gap-4">
          <h1 className="font-editorial text-2xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-zinc-950 dark:text-white leading-[1.15] max-w-3xl">
            Préparer le CAPES externe et l’agrégation interne de mathématiques.
          </h1>

          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label={darkMode ? 'Passer en mode clair' : 'Passer en mode sombre'}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-2 text-xs font-medium rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-[#161D2B] text-zinc-800 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            <span className="hidden sm:inline">{darkMode ? 'Mode clair' : 'Mode sombre'}</span>
          </button>
        </div>

        <p className="text-sm sm:text-base lg:text-lg text-zinc-600 dark:text-slate-300 leading-relaxed max-w-2xl">
          Cours complets, résumés de cours, formulaires, fiches méthodes, exercices corrigés,
          démonstrations et préparation aux oraux, classés par chapitre.
        </p>
      </section>

      {/* Two Separate Concours Portals */}
      <section aria-labelledby="portals-heading" className="space-y-4 sm:space-y-5">
        <h2
          id="portals-heading"
          className="font-editorial text-xl sm:text-2xl lg:text-3xl font-semibold text-zinc-950 dark:text-white"
        >
          Choisir votre concours
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 items-stretch">
          {/* CAPES Externe Card */}
          <article className="flex flex-col justify-between p-5 sm:p-7 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B]">
            <div className="space-y-4 sm:space-y-5">
              <div className="space-y-1.5">
                <h3 className="font-editorial text-xl sm:text-2xl font-semibold text-[#1E3A8A] dark:text-blue-400 leading-snug">
                  {CONCOURS_META.capes.fullName}
                </h3>
                <p className="text-sm text-zinc-600 dark:text-slate-300 leading-relaxed">
                  Licence L1–L3 et programmes du collège et du lycée.
                </p>
              </div>

              <div className="grid grid-cols-4 gap-2 sm:gap-4 py-3.5 border-y border-stone-200 dark:border-slate-800 tabular-nums">
                <div>
                  <div className="text-lg sm:text-xl font-semibold text-zinc-950 dark:text-white">
                    {getChaptersByConcours('capes').length}
                  </div>
                  <div className="text-[11px] sm:text-xs text-zinc-500 dark:text-slate-400">Cours</div>
                </div>
                <div>
                  <div className="text-lg sm:text-xl font-semibold text-zinc-950 dark:text-white">
                    {getMethodsByConcours('capes').length}
                  </div>
                  <div className="text-[11px] sm:text-xs text-zinc-500 dark:text-slate-400">Méthodes</div>
                </div>
                <div>
                  <div className="text-lg sm:text-xl font-semibold text-zinc-950 dark:text-white">
                    {getExercisesByConcours('capes').length}
                  </div>
                  <div className="text-[11px] sm:text-xs text-zinc-500 dark:text-slate-400">Exercices</div>
                </div>
                <div>
                  <div className="text-lg sm:text-xl font-semibold text-zinc-950 dark:text-white">
                    {getOralLessonsByConcours('capes').length}
                  </div>
                  <div className="text-[11px] sm:text-xs text-zinc-500 dark:text-slate-400">Oraux</div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
                {(
                  [
                    ['cours', 'Cours complets'],
                    ['fiches', 'Fiches express'],
                    ['methodes', 'Méthodes'],
                    ['exercices', 'Exercices'],
                    ['demonstrations', `Démonstrations (${getDemonstrationsByConcours('capes').length})`],
                    ['oraux', 'Oraux'],
                  ] as const
                ).map(([tab, label]) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => onNavigate({ page: 'capes', tab })}
                    className="min-h-[40px] sm:min-h-0 px-3 py-2 sm:py-1.5 text-xs font-medium rounded-lg border border-stone-200 dark:border-slate-700 bg-[#FAFAF8] dark:bg-slate-800/70 text-zinc-800 dark:text-slate-200 hover:border-[#1E3A8A] dark:hover:border-blue-400 transition-colors cursor-pointer text-left sm:text-center truncate"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-stone-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-zinc-500 dark:text-slate-400 tabular-nums">
                Progression :{' '}
                <strong className="text-zinc-900 dark:text-slate-100">
                  {capesStats.maitrise}/{capesStats.total}
                </strong>{' '}
                ({capesStats.percentMastered}%)
              </div>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'capes', tab: 'cours' })}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] sm:min-h-0 px-5 py-2.5 text-sm font-medium rounded-lg bg-[#1E3A8A] text-white hover:bg-[#172D6B] dark:bg-blue-500 dark:text-slate-950 dark:hover:bg-blue-400 transition-colors cursor-pointer"
              >
                <span>Ouvrir l’espace CAPES</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </article>

          {/* Agrégation Interne Card */}
          <article className="flex flex-col justify-between p-5 sm:p-7 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B]">
            <div className="space-y-4 sm:space-y-5">
              <div className="space-y-1.5">
                <h3 className="font-editorial text-xl sm:text-2xl font-semibold text-[#0F766E] dark:text-teal-400 leading-snug">
                  {CONCOURS_META.agreg.fullName}
                </h3>
                <p className="text-sm text-zinc-600 dark:text-slate-300 leading-relaxed">
                  CPGE (MPSI/MP, PCSI/PC), Licence L1–L3 et recul sur le secondaire.
                </p>
              </div>

              <div className="grid grid-cols-4 gap-2 sm:gap-4 py-3.5 border-y border-stone-200 dark:border-slate-800 tabular-nums">
                <div>
                  <div className="text-lg sm:text-xl font-semibold text-zinc-950 dark:text-white">
                    {getChaptersByConcours('agreg').length}
                  </div>
                  <div className="text-[11px] sm:text-xs text-zinc-500 dark:text-slate-400">Cours</div>
                </div>
                <div>
                  <div className="text-lg sm:text-xl font-semibold text-zinc-950 dark:text-white">
                    {getMethodsByConcours('agreg').length}
                  </div>
                  <div className="text-[11px] sm:text-xs text-zinc-500 dark:text-slate-400">Méthodes</div>
                </div>
                <div>
                  <div className="text-lg sm:text-xl font-semibold text-zinc-950 dark:text-white">
                    {getExercisesByConcours('agreg').length}
                  </div>
                  <div className="text-[11px] sm:text-xs text-zinc-500 dark:text-slate-400">Exercices</div>
                </div>
                <div>
                  <div className="text-lg sm:text-xl font-semibold text-zinc-950 dark:text-white">
                    {getOralLessonsByConcours('agreg').length}
                  </div>
                  <div className="text-[11px] sm:text-xs text-zinc-500 dark:text-slate-400">Oraux</div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
                {(
                  [
                    ['cours', 'Cours complets'],
                    ['fiches', 'Fiches express'],
                    ['methodes', 'Méthodes'],
                    ['exercices', 'Exercices'],
                    ['demonstrations', `Démonstrations (${getDemonstrationsByConcours('agreg').length})`],
                    ['oraux', 'Oraux'],
                  ] as const
                ).map(([tab, label]) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => onNavigate({ page: 'agreg', tab })}
                    className="min-h-[40px] sm:min-h-0 px-3 py-2 sm:py-1.5 text-xs font-medium rounded-lg border border-stone-200 dark:border-slate-700 bg-[#FAFAF8] dark:bg-slate-800/70 text-zinc-800 dark:text-slate-200 hover:border-[#0F766E] dark:hover:border-teal-400 transition-colors cursor-pointer text-left sm:text-center truncate"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-stone-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-zinc-500 dark:text-slate-400 tabular-nums">
                Progression :{' '}
                <strong className="text-zinc-900 dark:text-slate-100">
                  {agregStats.maitrise}/{agregStats.total}
                </strong>{' '}
                ({agregStats.percentMastered}%)
              </div>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'agreg', tab: 'cours' })}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] sm:min-h-0 px-5 py-2.5 text-sm font-medium rounded-lg bg-[#0F766E] text-white hover:bg-[#115E59] dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400 transition-colors cursor-pointer"
              >
                <span>Ouvrir l’espace Agrégation</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </article>
        </div>
      </section>

      {/* Formulaires essentiels du supérieur */}
      <section
        aria-labelledby="formulaires-strip-heading"
        data-testid="formulaires-bibmath-strip"
        className="space-y-4 pt-6 border-t border-stone-200 dark:border-slate-800"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="formulaires-strip-heading"
            className="font-editorial text-xl sm:text-2xl font-semibold text-zinc-950 dark:text-white"
          >
            Formulaires
          </h2>
          {ALL_FORMULAIRES[0] && (
            <button
              type="button"
              onClick={() => onOpenFormulaire(ALL_FORMULAIRES[0].id)}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#1E3A8A] dark:text-blue-400 hover:underline cursor-pointer"
            >
              <span>Tout consulter</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
          {ALL_FORMULAIRES.map((form) => (
            <button
              key={form.id}
              type="button"
              onClick={() => onOpenFormulaire(form.id)}
              className="text-left p-4 sm:p-5 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] hover:border-[#1E3A8A] dark:hover:border-blue-400 transition-colors flex flex-col justify-between gap-3 cursor-pointer"
            >
              <div className="space-y-1.5">
                <div className="text-xs text-zinc-500 dark:text-slate-400 font-mono tabular-nums">
                  Formulaire 0{form.order}
                </div>
                <h3 className="font-editorial text-base sm:text-lg font-medium text-zinc-950 dark:text-white leading-snug">
                  <MathText text={form.title} as="span" />
                </h3>
              </div>
              <div className="text-xs font-medium text-[#1E3A8A] dark:text-blue-400 inline-flex items-center gap-1">
                <span>Consulter</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Parcours de révision Licence (L1 · L2 · L3) */}
      <section
        aria-labelledby="licence-strip-heading"
        data-testid="licence-revision-strip"
        className="space-y-4 pt-6 border-t border-stone-200 dark:border-slate-800"
      >
        <h2
          id="licence-strip-heading"
          className="font-editorial text-xl sm:text-2xl font-semibold text-zinc-950 dark:text-white"
        >
          Révisions Licence (L1 · L2 · L3)
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {licenceChapters.map((ch) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => onNavigate({ page: ch.concours, tab: 'cours', itemId: ch.id })}
              className="text-left p-4 sm:p-5 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] hover:border-[#1E3A8A] dark:hover:border-blue-400 transition-colors flex flex-col justify-between gap-3 cursor-pointer"
            >
              <div className="space-y-1.5">
                <div className="text-xs text-zinc-500 dark:text-slate-400">
                  <span
                    className={`font-semibold ${
                      ch.concours === 'capes'
                        ? 'text-[#1E3A8A] dark:text-blue-400'
                        : 'text-[#0F766E] dark:text-teal-400'
                    }`}
                  >
                    {ch.level}
                  </span>
                  <span aria-hidden="true"> · </span>
                  <span>{ch.concours === 'capes' ? 'CAPES' : 'Agrégation'}</span>
                </div>
                <h3 className="font-editorial text-base sm:text-lg font-medium text-zinc-950 dark:text-white leading-snug">
                  <MathText text={ch.title} as="span" />
                </h3>
              </div>
              <div className="text-xs font-medium text-[#1E3A8A] dark:text-blue-400 inline-flex items-center gap-1">
                <span>Ouvrir la synthèse</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Démonstrations */}
      <section
        aria-labelledby="demos-spotlight"
        className="space-y-4 pt-6 border-t border-stone-200 dark:border-slate-800"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="demos-spotlight"
            className="font-editorial text-xl sm:text-2xl font-semibold text-zinc-950 dark:text-white"
          >
            Démonstrations
          </h2>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'demonstrations', tab: 'demonstrations' })}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#1E3A8A] dark:text-blue-400 hover:underline cursor-pointer"
          >
            <span>Voir les {ALL_DEMONSTRATIONS.length} démonstrations</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {featuredDemos.map((demo) => (
            <button
              key={demo.id}
              type="button"
              onClick={() =>
                onNavigate({ page: 'demonstrations', tab: 'demonstrations', itemId: demo.id })
              }
              className="text-left p-4 sm:p-5 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] hover:border-[#1E3A8A] dark:hover:border-blue-400 transition-colors flex flex-col justify-between gap-2.5 cursor-pointer"
            >
              <div className="space-y-1.5">
                <div className="text-xs text-zinc-500 dark:text-slate-400">{demo.domain}</div>
                <h3 className="font-editorial text-base sm:text-lg font-medium text-zinc-950 dark:text-white leading-snug">
                  <MathText text={demo.title} as="span" />
                </h3>
                <p className="text-xs text-zinc-600 dark:text-slate-400 line-clamp-2">
                  <MathText text={demo.keyIdea} as="span" />
                </p>
              </div>
              <div className="text-xs font-medium text-[#1E3A8A] dark:text-blue-400 inline-flex items-center gap-1">
                <span>Lire la preuve</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Fiches méthodes */}
      <section
        aria-labelledby="methods-spotlight"
        className="space-y-4 pt-6 border-t border-stone-200 dark:border-slate-800"
      >
        <h2
          id="methods-spotlight"
          className="font-editorial text-xl sm:text-2xl font-semibold text-zinc-950 dark:text-white"
        >
          Fiches méthodes
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
          {featuredMethods.map((method) => (
            <div
              key={method.id}
              className="p-4 sm:p-5 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <div className="text-xs text-zinc-500 dark:text-slate-400">
                  <span>{method.concours === 'capes' ? 'CAPES' : 'Agrégation'}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{method.domain}</span>
                </div>
                <h3 className="font-editorial text-base sm:text-lg font-medium text-zinc-950 dark:text-white leading-snug">
                  <MathText text={method.title} as="span" />
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-stone-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() =>
                    onNavigate({ page: method.concours, tab: 'methodes', itemId: method.id })
                  }
                  className="min-h-[36px] sm:min-h-0 text-xs font-medium text-[#1E3A8A] dark:text-blue-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Ouvrir la méthode</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                {method.linkedExerciseIds[0] && (
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate({
                        page: method.concours,
                        tab: 'exercices',
                        itemId: method.linkedExerciseIds[0],
                      })
                    }
                    className="min-h-[36px] sm:min-h-0 text-xs font-medium text-zinc-700 dark:text-slate-300 hover:text-zinc-950 dark:hover:text-white hover:underline cursor-pointer"
                  >
                    Exercice lié →
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
