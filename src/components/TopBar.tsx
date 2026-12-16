import React, { useState } from 'react';
import { Menu, Search, X } from 'lucide-react';
import type { AppRoute, TopPage } from '../types/content';
import { serializeHashRoute } from '../utils/hashRouter';
import { PWAInstallButton } from './PWAInstallButton';

interface TopBarProps {
  route: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onOpenSearch: () => void;
}

const NAV_ITEMS: { page: TopPage; label: string }[] = [
  { page: 'home', label: 'Accueil' },
  { page: 'capes', label: 'CAPES Externe' },
  { page: 'agreg', label: 'Agrégation Interne' },
  { page: 'demonstrations', label: 'Démonstrations' },
];

export const TopBar: React.FC<TopBarProps> = ({ route, onNavigate, onOpenSearch }) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNavClick = (e: React.MouseEvent, page: TopPage) => {
    e.preventDefault();
    onNavigate({
      page,
      tab: page === 'demonstrations' ? 'demonstrations' : 'sommaire',
    });
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200 dark:border-slate-800 bg-[#FAFAF8]/95 dark:bg-[#0F141E]/95 backdrop-blur-sm">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3 lg:gap-8">
        {/* Zone 1: Single text wordmark */}
        <a
          href="#/"
          onClick={(e) => handleNavClick(e, 'home')}
          className="font-editorial text-lg sm:text-xl font-semibold tracking-tight text-zinc-900 dark:text-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A8A] dark:focus-visible:outline-blue-400"
        >
          MathConcours
        </a>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav
          aria-label="Navigation principale"
          className="hidden md:flex items-center gap-4 lg:gap-7 text-[13px] lg:text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const active = route.page === item.page;
            const href = serializeHashRoute({
              page: item.page,
              tab: item.page === 'demonstrations' ? 'demonstrations' : 'sommaire',
            });
            return (
              <a
                key={item.page}
                href={href}
                onClick={(e) => handleNavClick(e, item.page)}
                aria-current={active ? 'page' : undefined}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                  active
                    ? 'text-[#1E3A8A] dark:text-blue-400 border-[#1E3A8A] dark:border-blue-400'
                    : 'text-zinc-600 dark:text-slate-300 border-transparent hover:text-zinc-900 dark:hover:text-white hover:border-stone-300 dark:hover:border-slate-600'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Search + conditional PWA install + mobile menu trigger */}
        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton />
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Rechercher"
            className="inline-flex items-center justify-center gap-1.5 lg:gap-2 min-h-[40px] sm:min-h-0 px-3 lg:px-4 py-2 text-[13px] lg:text-sm font-medium rounded-lg bg-[#1E3A8A] text-white hover:bg-[#172D6B] dark:bg-blue-500 dark:text-slate-950 dark:hover:bg-blue-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">Rechercher</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Fermer le menu de navigation' : 'Ouvrir le menu de navigation'}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-stone-300 dark:border-slate-700 text-zinc-800 dark:text-slate-200 cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile & Tablet navigation drawer */}
      {mobileOpen && (
        <nav
          aria-label="Navigation mobile"
          className="md:hidden border-t border-stone-200 dark:border-slate-800 bg-white dark:bg-[#161D2B] px-4 py-3 flex flex-col gap-1 shadow-lg"
        >
          {NAV_ITEMS.map((item) => {
            const active = route.page === item.page;
            const href = serializeHashRoute({
              page: item.page,
              tab: item.page === 'demonstrations' ? 'demonstrations' : 'sommaire',
            });
            return (
              <a
                key={item.page}
                href={href}
                onClick={(e) => handleNavClick(e, item.page)}
                aria-current={active ? 'page' : undefined}
                className={`px-3.5 py-3 min-h-[44px] flex items-center rounded-lg text-sm font-medium ${
                  active
                    ? 'bg-[#1E3A8A]/10 text-[#1E3A8A] dark:bg-blue-500/15 dark:text-blue-300'
                    : 'text-zinc-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-800'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>
      )}
    </header>
  );
};
