import React, { useMemo, useRef, useState } from 'react';
import {
  Code2,
  Download,
  ExternalLink,
  FileDown,
  FolderGit2,
  Moon,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { CONCOURS_META, TRUSTED_SOURCES } from '../data/concoursMeta';
import { ALL_LATEX_FILES, LATEX_PREAMBLE } from '../data/corpus';
import type { LatexFileEntry, ProgressMap } from '../types/content';
import { downloadStandaloneTex } from '../utils/latexCorpusBuilder';
import { parseImportedProgressJson } from '../utils/progressStore';
import type { LatexStudioDoc } from './LatexStudioModal';
import { MathText } from './MathText';

interface SourcesAndDeployViewProps {
  progress: ProgressMap;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onReplaceProgress: (next: ProgressMap) => void;
  onOpenLatexStudio: (doc: LatexStudioDoc) => void;
  onExportPdf: (doc: LatexStudioDoc) => void;
}

const CATEGORY_LABELS: Record<LatexFileEntry['category'], string> = {
  'capes-cours': 'Cours CAPES',
  'agreg-cours': 'Cours Agrégation',
  licence: 'Révisions L1–L3',
  formulaire: 'Formulaires Bibm@th',
  methodes: 'Fiches méthodes',
  exercices: 'Exercices',
  demonstrations: 'Démonstrations',
  oraux: 'Oraux',
  preamble: 'Préambule',
};

export const SourcesAndDeployView: React.FC<SourcesAndDeployViewProps> = ({
  progress,
  darkMode,
  onToggleDarkMode,
  onReplaceProgress,
  onOpenLatexStudio,
  onExportPdf,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'error'; message: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [catFilter, setCatFilter] = useState<'all' | LatexFileEntry['category']>('all');
  const [repoQuery, setRepoQuery] = useState('');

  const trackedCount = Object.keys(progress).length;

  const filteredLatexFiles = useMemo(() => {
    const q = repoQuery.trim().toLowerCase();
    return ALL_LATEX_FILES.filter((file) => {
      if (catFilter !== 'all' && file.category !== catFilter) return false;
      if (!q) return true;
      return (
        file.path.toLowerCase().includes(q) ||
        file.title.toLowerCase().includes(q) ||
        (file.domain && file.domain.toLowerCase().includes(q))
      );
    });
  }, [catFilter, repoQuery]);

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(progress, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mathconcours-progression-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedback({ kind: 'ok', message: 'Sauvegarde JSON téléchargée avec succès.' });
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const result = parseImportedProgressJson(text);
      if (result.ok) {
        onReplaceProgress(result.data);
        setFeedback({
          kind: 'ok',
          message: `Progression restaurée (${Object.keys(result.data).length} éléments importés).`,
        });
      } else {
        setFeedback({ kind: 'error', message: result.error });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleConfirmReset = () => {
    onReplaceProgress({});
    setConfirmReset(false);
    setFeedback({ kind: 'ok', message: 'Votre progression locale a été réinitialisée.' });
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-10">
      <section className="space-y-4 pb-6 border-b border-stone-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-semibold text-[#1E3A8A] dark:text-blue-400">
            Open Source · {ALL_LATEX_FILES.length} fichiers .tex · GitHub Pages
          </span>
          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label={darkMode ? 'Passer en mode clair' : 'Passer en mode sombre'}
            className="inline-flex items-center gap-1.5 min-h-[38px] sm:min-h-0 px-3 py-1.5 text-xs font-medium rounded-md border border-stone-300 dark:border-slate-700 bg-white dark:bg-[#161D2B] text-zinc-800 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{darkMode ? 'Mode clair' : 'Mode sombre'}</span>
          </button>
        </div>

        <div className="space-y-2 max-w-4xl">
          <h1 className="font-editorial text-2xl sm:text-4xl font-semibold text-zinc-950 dark:text-white tracking-tight">
            Dépôt LaTeX (/latex/), sources & GitHub Pages
          </h1>
          <p className="text-sm sm:text-base text-zinc-600 dark:text-slate-300 leading-relaxed">
            L’intégralité des cours, fiches méthodes, exercices, démonstrations et dossiers d’oral est versionnée
            en fichiers <code className="font-mono text-xs">.tex</code> standards dans le dossier <code className="font-mono text-xs">/latex/</code> du dépôt GitHub,
            compilés directement dans le navigateur avec export PDF A4 et compilation <code className="font-mono text-xs">pdflatex</code> incluse.
          </p>
        </div>
      </section>

      {/* Interactive /latex/ Repository Explorer */}
      <section
        aria-labelledby="latex-repo-heading"
        data-testid="latex-repo-explorer"
        className="p-4 sm:p-8 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] space-y-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1E3A8A] dark:text-blue-400">
              <FolderGit2 className="w-4 h-4" aria-hidden="true" />
              <span>Arborescence source LaTeX ({ALL_LATEX_FILES.length} fichiers)</span>
            </div>
            <h2
              id="latex-repo-heading"
              className="font-editorial text-xl sm:text-2xl font-semibold text-zinc-950 dark:text-white"
            >
              Explorateur <code className="font-mono text-lg sm:text-xl">/latex/**/*.tex</code>
            </h2>
            <p className="text-sm text-zinc-600 dark:text-slate-300">
              Ouvrez n’importe quel fichier dans le compilateur LaTeX intégré, téléchargez le <code className="font-mono text-xs">.tex</code> autonome ou générez le PDF A4.
            </p>
          </div>
        </div>

        {/* Category Filter & Search */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap">
            <button
              type="button"
              onClick={() => setCatFilter('all')}
              className={`min-h-[38px] sm:min-h-0 px-3 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                catFilter === 'all'
                  ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-slate-100 dark:text-slate-950 dark:border-slate-100'
                  : 'bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-700 dark:text-slate-300 border-stone-200 dark:border-slate-700'
              }`}
            >
              Tous ({ALL_LATEX_FILES.length})
            </button>
            {(Object.keys(CATEGORY_LABELS) as LatexFileEntry['category'][]).map((cat) => {
              const count = ALL_LATEX_FILES.filter((f) => f.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCatFilter(cat)}
                  className={`min-h-[38px] sm:min-h-0 px-3 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    catFilter === cat
                      ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-slate-100 dark:text-slate-950 dark:border-slate-100'
                      : 'bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-700 dark:text-slate-300 border-stone-200 dark:border-slate-700'
                  }`}
                >
                  {CATEGORY_LABELS[cat]} ({count})
                </button>
              );
            })}
          </div>

          <div className="w-full sm:w-64">
            <label htmlFor="latex-repo-search" className="sr-only">
              Filtrer les fichiers LaTeX
            </label>
            <input
              id="latex-repo-search"
              type="search"
              value={repoQuery}
              onChange={(e) => setRepoQuery(e.target.value)}
              placeholder="Filtrer par chemin ou titre…"
              className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 text-sm rounded-md border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-900 dark:text-slate-100"
            />
          </div>
        </div>

        {/* File Table */}
        <div className="rounded-lg border border-stone-200 dark:border-slate-800 divide-y divide-stone-200 dark:divide-slate-800 max-h-[520px] overflow-y-auto">
          {filteredLatexFiles.map((file) => (
            <div
              key={file.path}
              className="p-3.5 sm:px-4 flex flex-wrap items-center justify-between gap-3 hover:bg-[#FAFAF8] dark:hover:bg-[#0F141E]/80 transition-colors"
            >
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-slate-400">
                  <span className="font-mono text-[#1E3A8A] dark:text-blue-400 break-all">
                    {file.path}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{CATEGORY_LABELS[file.category]}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{file.lineCount} lignes</span>
                </div>
                <p className="text-sm font-medium text-zinc-900 dark:text-slate-100 truncate">
                  <MathText text={file.title} as="span" />
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    onOpenLatexStudio({
                      title: file.title,
                      source: file.rawSource,
                      latexPath: file.path,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-zinc-800 dark:text-slate-100 hover:bg-stone-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Code2 className="w-3.5 h-3.5 text-[#1E3A8A] dark:text-blue-400" aria-hidden="true" />
                  <span>Compiler / Éditer</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    downloadStandaloneTex(
                      file.path.split('/').pop()?.replace(/\.tex$/, '') || file.title,
                      file.rawSource,
                      file.category === 'preamble' ? '' : LATEX_PREAMBLE
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-zinc-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>.tex</span>
                </button>

                {file.category !== 'preamble' && (
                  <button
                    type="button"
                    onClick={() =>
                      onExportPdf({
                        title: file.title,
                        source: file.rawSource,
                        latexPath: file.path,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md bg-[#1E3A8A] text-white hover:bg-[#172D6B] dark:bg-blue-500 dark:text-slate-950 dark:hover:bg-blue-400 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>PDF</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Official Syllabi & Jury Documents */}
      <section className="space-y-5" aria-labelledby="official-docs-heading">
        <div className="space-y-1.5 max-w-3xl">
          <p className="text-xs font-medium text-[#1E3A8A] dark:text-blue-400">
            Textes réglementaires BOEN · Programmes L1–L3, Secondaire & CPGE
          </p>
          <h2
            id="official-docs-heading"
            className="font-editorial text-2xl font-semibold text-zinc-950 dark:text-white"
          >
            Programmes officiels et documents de jury (CAPES & Agrégation interne)
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {(['capes', 'agreg'] as const).map((cid) => {
            const meta = CONCOURS_META[cid];
            return (
              <div
                key={cid}
                className="p-6 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] space-y-4"
              >
                <div className="space-y-1 pb-3 border-b border-stone-200 dark:border-slate-800">
                  <p
                    className={`text-xs font-semibold ${
                      cid === 'capes'
                        ? 'text-[#1E3A8A] dark:text-blue-400'
                        : 'text-[#0F766E] dark:text-teal-400'
                    }`}
                  >
                    {meta.shortName}
                  </p>
                  <h3 className="font-editorial text-xl font-semibold text-zinc-950 dark:text-white">
                    {meta.fullName}
                  </h3>
                </div>

                <ul className="space-y-3.5">
                  {meta.officialDocuments.map((doc, idx) => (
                    <li
                      key={idx}
                      className="p-4 rounded-lg border border-stone-200 dark:border-slate-800 bg-[#FAFAF8] dark:bg-[#0F141E] space-y-1.5"
                    >
                      <div className="text-xs text-zinc-500 dark:text-slate-400">{doc.scope}</div>
                      <h4 className="text-sm font-semibold text-zinc-950 dark:text-white leading-snug">
                        {doc.title}
                      </h4>
                      <p className="text-xs text-zinc-600 dark:text-slate-300 leading-relaxed">
                        {doc.description}
                      </p>
                      <a
                        href={doc.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A8A] dark:text-blue-400 hover:underline pt-0.5"
                      >
                        <span>Consulter le texte officiel</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      {/* Trusted References */}
      <section className="space-y-5">
        <h2 className="font-editorial text-2xl font-semibold text-zinc-950 dark:text-white">
          Ressources officielles et sites de référence
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {TRUSTED_SOURCES.map((src, idx) => (
            <article
              key={idx}
              className="p-5 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <p className="text-xs text-zinc-500 dark:text-slate-400">{src.category}</p>
                <h3 className="font-editorial text-lg font-medium text-zinc-950 dark:text-white">
                  {src.label}
                </h3>
                {src.note && (
                  <p className="text-sm text-zinc-600 dark:text-slate-300 leading-relaxed">
                    {src.note}
                  </p>
                )}
              </div>
              <a
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E3A8A] dark:text-blue-400 hover:underline w-fit"
              >
                <span>Consulter la ressource</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </article>
          ))}
        </div>
      </section>

      {/* Local Progress Backup & Restore */}
      <section className="p-6 sm:p-8 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] space-y-5">
        <div className="space-y-1.5 max-w-2xl">
          <h2 className="font-editorial text-2xl font-semibold text-zinc-950 dark:text-white">
            Sauvegarde de votre progression locale
          </h2>
          <p className="text-sm text-zinc-600 dark:text-slate-300">
            Votre avancement ({trackedCount} ressource{trackedCount > 1 ? 's' : ''} suivie{trackedCount > 1 ? 's' : ''})
            est enregistré uniquement dans votre navigateur (<code className="font-mono text-xs">localStorage</code>).
            Exportez un fichier JSON pour le transférer vers un autre poste ou le sauvegarder.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-[#1E3A8A] text-white hover:bg-[#172D6B] dark:bg-blue-500 dark:text-slate-950 dark:hover:bg-blue-400 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Exporter ma progression (JSON)</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-stone-300 dark:border-slate-700 bg-[#FAFAF8] dark:bg-[#0F141E] text-zinc-900 dark:text-slate-100 hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>Importer une sauvegarde</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-stone-300 dark:border-slate-700 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              <span>Réinitialiser</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 p-2 rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30">
              <span className="text-xs font-medium text-rose-800 dark:text-rose-200 px-1">
                Effacer toute la progression ?
              </span>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="px-3 py-1 text-xs font-medium rounded bg-rose-700 text-white hover:bg-rose-800 cursor-pointer"
              >
                Confirmer
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-1 text-xs font-medium rounded border border-stone-300 dark:border-slate-600 text-zinc-700 dark:text-slate-200 cursor-pointer"
              >
                Annuler
              </button>
            </div>
          )}
        </div>

        {feedback && (
          <p
            role="status"
            className={`text-sm font-medium ${
              feedback.kind === 'ok'
                ? 'text-emerald-800 dark:text-emerald-400'
                : 'text-rose-700 dark:text-rose-400'
            }`}
          >
            {feedback.message}
          </p>
        )}
      </section>

      {/* GitHub Pages & LaTeX CI Instructions */}
      <section className="p-6 sm:p-8 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] space-y-4">
        <h2 className="font-editorial text-2xl font-semibold text-zinc-950 dark:text-white">
          Publier sur GitHub Pages & compiler les PDF avec LaTeX
        </h2>
        <p className="text-sm text-zinc-600 dark:text-slate-300 leading-relaxed max-w-3xl">
          Le dépôt embarque tous les fichiers sources dans <code className="font-mono text-xs">/latex/</code> (copiés automatiquement dans <code className="font-mono text-xs">dist/latex/</code> au build),
          un <code className="font-mono text-xs">latex/Makefile</code> pour compiler tous les PDF en local via <code className="font-mono text-xs">pdflatex</code>,
          ainsi que deux workflows GitHub Actions (<code className="font-mono text-xs">deploy-pages.yml</code> et <code className="font-mono text-xs">build-latex-pdfs.yml</code>).
        </p>
        <ol className="space-y-2 text-sm text-zinc-700 dark:text-slate-300 list-decimal pl-5 max-w-3xl">
          <li>Poussez le dépôt sur GitHub sur la branche <code className="font-mono text-xs">main</code>.</li>
          <li>
            Dans <strong>Settings → Pages → Build and deployment</strong>, sélectionnez <strong>GitHub Actions</strong>.
          </li>
          <li>
            Pour contribuer ou corriger une preuve, modifiez directement le fichier <code className="font-mono text-xs">.tex</code> concerné dans <code className="font-mono text-xs">/latex/</code> et ouvrez une Pull Request : le site web se met à jour automatiquement à partir des sources LaTeX.
          </li>
        </ol>
      </section>
    </div>
  );
};
