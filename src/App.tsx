import { useCallback, useEffect, useState } from 'react';
import { TopBar } from './components/TopBar';
import { SearchModal } from './components/SearchModal';
import { HomeView } from './components/HomeView';
import { ConcoursSpaceView } from './components/ConcoursSpaceView';
import { DemonstrationsArchiveView } from './components/DemonstrationsArchiveView';
import { SourcesAndDeployView } from './components/SourcesAndDeployView';
import { LatexStudioModal, type LatexStudioDoc } from './components/LatexStudioModal';
import { LatexPrintSheet } from './components/LatexPrintSheet';
import { FormulaModal } from './components/FormulaModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import type { AppRoute, MasteryStatus, ProgressMap } from './types/content';
import { parseHashRoute, serializeHashRoute } from './utils/hashRouter';
import {
  PROGRESS_STORAGE_KEY,
  setItemStatus,
  toggleItemBookmark,
} from './utils/progressStore';
import {
  FONT_SCALE_STORAGE_KEY,
  parseFontScale,
  type FontScale,
} from './utils/studyTools';

const THEME_STORAGE_KEY = 'mathconcours_theme_v1';

function loadInitialProgress(): ProgressMap {
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function loadInitialDarkMode(): boolean {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
  } catch {
    // ignore
  }
  return false;
}

function loadInitialFontScale(): FontScale {
  try {
    return parseFontScale(window.localStorage.getItem(FONT_SCALE_STORAGE_KEY));
  } catch {
    return 'md';
  }
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() =>
    parseHashRoute(typeof window !== 'undefined' ? window.location.hash : '')
  );
  const [progress, setProgress] = useState<ProgressMap>(loadInitialProgress);
  const [darkMode, setDarkMode] = useState<boolean>(loadInitialDarkMode);
  const [fontScale, setFontScale] = useState<FontScale>(loadInitialFontScale);
  const [searchOpen, setSearchOpen] = useState(false);
  const [studioDoc, setStudioDoc] = useState<LatexStudioDoc | null>(null);
  const [printDoc, setPrintDoc] = useState<LatexStudioDoc | null>(null);
  const [activeFormulaireId, setActiveFormulaireId] = useState<string | null>(null);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  // Persist local progress
  useEffect(() => {
    try {
      window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // ignore
    }
  }, [progress]);

  // Persist reading font scale
  useEffect(() => {
    try {
      window.localStorage.setItem(FONT_SCALE_STORAGE_KEY, fontScale);
    } catch {
      // ignore
    }
  }, [fontScale]);

  // Listen to browser hashchange (back/forward navigation & GitHub Pages deep links)
  useEffect(() => {
    const handleHashChange = () => {
      const next = parseHashRoute(window.location.hash);
      setRoute(next);
      setActiveFormulaireId(null);
      setSearchOpen(false);
      if (!next.itemId) {
        window.scrollTo({ top: 0 });
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Global Ctrl+K / Cmd+K search shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Clean up isolated A4 print mode after print dialog closes
  useEffect(() => {
    const handleAfterPrint = () => {
      document.body.classList.remove('printing-latex-sheet');
    };
    window.addEventListener('afterprint', handleAfterPrint);
    return () => {
      window.removeEventListener('afterprint', handleAfterPrint);
      document.body.classList.remove('printing-latex-sheet');
    };
  }, []);

  const navigate = useCallback((nextRoute: AppRoute) => {
    const hash = serializeHashRoute(nextRoute);
    if (window.location.hash !== hash) {
      window.location.hash = hash;
    }
    setRoute(nextRoute);
    if (!nextRoute.itemId) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleSetStatus = useCallback((id: string, status: MasteryStatus) => {
    setProgress((prev) => setItemStatus(prev, id, status));
  }, []);

  const handleToggleBookmark = useCallback((id: string) => {
    setProgress((prev) => toggleItemBookmark(prev, id));
  }, []);

  const handleToggleDarkMode = useCallback(() => {
    setDarkMode((prev) => !prev);
  }, []);

  const handleOpenLatexStudio = useCallback((doc: LatexStudioDoc) => {
    setStudioDoc(doc);
  }, []);

  const handleOpenFormulaire = useCallback((formulaireId: string) => {
    setActiveFormulaireId(formulaireId);
  }, []);

  const handleExportPdf = useCallback((doc: LatexStudioDoc) => {
    setPrintDoc(doc);
    document.body.classList.add('printing-latex-sheet');
    window.requestAnimationFrame(() => {
      window.setTimeout(() => {
        window.print();
        window.setTimeout(() => {
          document.body.classList.remove('printing-latex-sheet');
        }, 500);
      }, 60);
    });
  }, []);

  return (
    <>
      <div className="app-shell-screen min-h-screen flex flex-col bg-[#FAFAF8] text-zinc-900 dark:bg-[#0F141E] dark:text-slate-100 transition-colors">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:px-4 focus:py-2.5 focus:rounded-lg focus:bg-[#1E3A8A] focus:text-white focus:text-sm focus:font-medium focus:shadow-lg"
        >
          Aller au contenu principal
        </a>

        <TopBar
          route={route}
          onNavigate={navigate}
          onOpenSearch={() => setSearchOpen(true)}
        />

        <main
          id="main-content"
          tabIndex={-1}
          className={`flex-1 focus:outline-none ${
            fontScale === 'sm' ? 'reader-scale-sm' : fontScale === 'lg' ? 'reader-scale-lg' : ''
          }`}
        >
          {route.page === 'home' && (
            <HomeView
              progress={progress}
              darkMode={darkMode}
              onToggleDarkMode={handleToggleDarkMode}
              onNavigate={navigate}
              onOpenFormulaire={handleOpenFormulaire}
            />
          )}

          {(route.page === 'capes' || route.page === 'agreg') && (
            <ConcoursSpaceView
              concours={route.page}
              activeTab={route.tab}
              chapterId={route.chapterId}
              chapterSection={route.chapterSection}
              targetItemId={route.itemId}
              progress={progress}
              darkMode={darkMode}
              fontScale={fontScale}
              onSetFontScale={setFontScale}
              onToggleDarkMode={handleToggleDarkMode}
              onSetStatus={handleSetStatus}
              onToggleBookmark={handleToggleBookmark}
              onNavigate={navigate}
              onOpenLatexStudio={handleOpenLatexStudio}
              onExportPdf={handleExportPdf}
              onOpenFormulaire={handleOpenFormulaire}
            />
          )}

          {route.page === 'demonstrations' && (
            <DemonstrationsArchiveView
              targetItemId={route.itemId}
              progress={progress}
              darkMode={darkMode}
              onToggleDarkMode={handleToggleDarkMode}
              onSetStatus={handleSetStatus}
              onToggleBookmark={handleToggleBookmark}
              onNavigate={navigate}
              onOpenLatexStudio={handleOpenLatexStudio}
              onExportPdf={handleExportPdf}
            />
          )}

          {route.page === 'sources' && (
            <SourcesAndDeployView
              progress={progress}
              darkMode={darkMode}
              onToggleDarkMode={handleToggleDarkMode}
              onReplaceProgress={setProgress}
              onOpenLatexStudio={handleOpenLatexStudio}
              onExportPdf={handleExportPdf}
            />
          )}
        </main>

        <footer className="border-t border-stone-200 dark:border-slate-800 bg-white/70 dark:bg-[#0B0F17] py-8 mt-10 sm:mt-14">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 space-y-4 text-xs text-zinc-500 dark:text-slate-400">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="font-medium text-zinc-800 dark:text-slate-200">
                  MathConcours — CAPES externe & Agrégation interne de mathématiques
                </p>
                <p className="leading-relaxed">
                  Contenus appuyés sur Bibm@th, Exo7, Mathprepa, Maths-France, les programmes officiels (BOEN) et les rapports de jury ·
                  Sources LaTeX ouvertes (<code className="font-mono">/latex/</code>), compilation navigateur et export PDF A4.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 shrink-0">
                <button
                  type="button"
                  onClick={() => navigate({ page: 'capes', tab: 'sommaire' })}
                  className="min-h-[36px] sm:min-h-0 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
                >
                  CAPES Externe
                </button>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'agreg', tab: 'sommaire' })}
                  className="min-h-[36px] sm:min-h-0 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
                >
                  Agrégation Interne
                </button>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'demonstrations', tab: 'demonstrations' })}
                  className="min-h-[36px] sm:min-h-0 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
                >
                  Démonstrations
                </button>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'sources', tab: 'cours' })}
                  className="min-h-[36px] sm:min-h-0 font-medium text-[#1E3A8A] dark:text-blue-400 hover:underline cursor-pointer"
                >
                  Sources & LaTeX
                </button>
              </div>
            </div>
          </div>
        </footer>

        <SearchModal
          open={searchOpen}
          onClose={() => setSearchOpen(false)}
          onNavigate={navigate}
        />

        <LatexStudioModal
          doc={studioDoc}
          onClose={() => setStudioDoc(null)}
          onExportPdf={handleExportPdf}
        />

        <FormulaModal
          initialFormulaireId={activeFormulaireId}
          onClose={() => setActiveFormulaireId(null)}
          onOpenLatexStudio={handleOpenLatexStudio}
          onExportPdf={handleExportPdf}
        />

        <OfflineIndicator />
      </div>

      <LatexPrintSheet doc={printDoc} />
    </>
  );
}
