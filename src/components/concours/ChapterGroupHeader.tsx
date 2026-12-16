import React from 'react';
import { ArrowRight } from 'lucide-react';
import type { ConcoursId, CourseChapter } from '../../types/content';
import { formatChapterCode } from '../../utils/chapterGrouping';
import { MathText } from '../MathText';

interface ChapterGroupHeaderProps {
  chapter: CourseChapter;
  concours: ConcoursId;
  accentText: string;
  countLabel: string;
  onOpenChapterHome?: (chapterId: string) => void;
  onOpenRevision: (chapterId: string) => void;
  onOpenCourse: (chapterId: string) => void;
}

export const ChapterGroupHeader: React.FC<ChapterGroupHeaderProps> = ({
  chapter,
  accentText,
  countLabel,
  onOpenChapterHome,
  onOpenRevision,
  onOpenCourse,
}) => (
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
        {onOpenChapterHome ? (
          <button
            type="button"
            onClick={() => onOpenChapterHome(chapter.id)}
            className="text-left hover:text-[#1E3A8A] dark:hover:text-blue-400 hover:underline cursor-pointer"
          >
            <MathText text={chapter.title} as="span" />
          </button>
        ) : (
          <MathText text={chapter.title} as="span" />
        )}
      </h2>
    </div>

    <div className="no-print flex items-center gap-4 shrink-0">
      {onOpenChapterHome && (
        <button
          type="button"
          onClick={() => onOpenChapterHome(chapter.id)}
          className="min-h-[36px] sm:min-h-0 text-xs font-medium text-zinc-700 dark:text-slate-300 hover:text-zinc-950 dark:hover:text-white hover:underline cursor-pointer"
        >
          Accueil notion
        </button>
      )}
      <button
        type="button"
        onClick={() => onOpenRevision(chapter.id)}
        className="min-h-[36px] sm:min-h-0 text-xs font-medium text-zinc-700 dark:text-slate-300 hover:text-zinc-950 dark:hover:text-white hover:underline cursor-pointer"
      >
        Fiche
      </button>
      <button
        type="button"
        onClick={() => onOpenCourse(chapter.id)}
        className="min-h-[36px] sm:min-h-0 inline-flex items-center gap-1 text-xs font-medium text-[#1E3A8A] dark:text-blue-400 hover:underline cursor-pointer"
      >
        <span>Cours</span>
        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </div>
  </header>
);
