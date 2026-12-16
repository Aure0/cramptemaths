import React, { useEffect, useRef, useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useFocusTrap } from '../hooks/useFocusTrap';

export const PWAInstallButton: React.FC = () => {
  const { canInstall, isIOS, isInstalled, promptInstall } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);

  useFocusTrap(dialogRef, showIOSGuide);

  useEffect(() => {
    if (!showIOSGuide) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowIOSGuide(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [showIOSGuide]);

  if (isInstalled || (!canInstall && !isIOS)) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => (isIOS ? setShowIOSGuide(true) : void promptInstall())}
        aria-label="Installer l’application MathConcours pour réviser hors ligne"
        className="inline-flex items-center justify-center gap-1.5 min-h-[40px] sm:min-h-0 px-2.5 lg:px-3 py-2 text-[13px] font-medium rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-[#161D2B] text-zinc-800 dark:text-slate-100 hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="w-4 h-4 text-[#1E3A8A] dark:text-blue-400" aria-hidden="true" />
        <span className="hidden lg:inline">Installer</span>
      </button>

      {showIOSGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 backdrop-blur-[2px] p-4"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            ref={dialogRef}
            tabIndex={-1}
            className="w-full max-w-sm rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-[#161D2B] p-5 shadow-xl space-y-4 focus:outline-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <h2
                id="ios-install-title"
                className="font-editorial text-lg font-semibold text-zinc-950 dark:text-white"
              >
                Installer MathConcours
              </h2>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Fermer les instructions d’installation"
                className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-zinc-600 dark:text-slate-300 leading-relaxed">
              Pour réviser hors ligne sur iPhone ou iPad :
            </p>
            <ol className="space-y-2 text-sm text-zinc-700 dark:text-slate-200 list-decimal pl-5">
              <li>
                Appuyez sur le bouton{' '}
                <span className="inline-flex items-center gap-1 font-medium">
                  <Share className="w-3.5 h-3.5" aria-hidden="true" /> Partager
                </span>{' '}
                dans Safari.
              </li>
              <li>
                Sélectionnez <strong>« Sur l’écran d’accueil »</strong>.
              </li>
              <li>
                Validez avec <strong>« Ajouter »</strong>.
              </li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full min-h-[42px] px-4 py-2 text-sm font-medium rounded-lg bg-[#1E3A8A] text-white hover:bg-[#172D6B] dark:bg-blue-500 dark:text-slate-950 transition-colors cursor-pointer"
            >
              Compris
            </button>
          </div>
        </div>
      )}
    </>
  );
};
