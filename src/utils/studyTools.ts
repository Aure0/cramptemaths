import type { CourseBlock, OralLesson, ProgressMap } from '../types/content';

export type FontScale = 'sm' | 'md' | 'lg';

export const FONT_SCALE_STORAGE_KEY = 'mathconcours_font_scale_v1';

export function parseFontScale(raw: string | null | undefined): FontScale {
  if (raw === 'sm' || raw === 'md' || raw === 'lg') return raw;
  return 'md';
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function pickRandomItem<T>(
  items: readonly T[],
  rng: () => number = Math.random
): T | null {
  if (items.length === 0) return null;
  const r = rng();
  const clamped = Number.isFinite(r) ? Math.min(Math.max(r, 0), 0.999999999) : 0;
  const idx = Math.floor(clamped * items.length);
  return items[idx] ?? items[0];
}

function normalizeForSearch(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function filterOralLessonsByQuery(
  lessons: OralLesson[],
  query: string
): OralLesson[] {
  const tokens = normalizeForSearch(query)
    .split(/\s+/)
    .filter(Boolean);
  if (tokens.length === 0) return lessons;

  return lessons.filter((lesson) => {
    const haystack = normalizeForSearch(
      [
        lesson.code,
        lesson.title,
        lesson.domain,
        lesson.oralPartLabel,
        lesson.levelScope,
        ...lesson.suggestedPlan.map((p) => `${p.partTitle} ${p.bullets.join(' ')}`),
      ].join(' ')
    );
    return tokens.every((t) => haystack.includes(t));
  });
}

export interface ChapterSectionAnchor {
  id: string;
  title: string;
  blockIndex: number;
}

export function extractChapterSections(
  chapterId: string,
  blocks: CourseBlock[]
): ChapterSectionAnchor[] {
  const sections: ChapterSectionAnchor[] = [];
  let prevTitle: string | undefined;

  for (let i = 0; i < blocks.length; i++) {
    const sec = blocks[i].sectionTitle?.trim();
    if (sec && sec !== prevTitle) {
      sections.push({
        id: `sec-${chapterId}-${i}`,
        title: sec,
        blockIndex: i,
      });
      prevTitle = sec;
    }
  }

  return sections;
}

export function getTrackedItemIds(
  progress: ProgressMap,
  limit = 6
): { id: string; reason: 'a-revoir' | 'favori'; updatedAt: string }[] {
  const entries: { id: string; reason: 'a-revoir' | 'favori'; updatedAt: string; ts: number }[] = [];

  for (const [id, entry] of Object.entries(progress)) {
    if (!entry) continue;
    const rawDate = entry.updatedAt || '';
    const ts = rawDate ? Date.parse(rawDate) || 0 : 0;
    if (entry.status === 'a-revoir') {
      entries.push({ id, reason: 'a-revoir', updatedAt: rawDate, ts });
    } else if (entry.bookmarked) {
      entries.push({ id, reason: 'favori', updatedAt: rawDate, ts });
    }
  }

  return entries
    .sort((a, b) => b.ts - a.ts)
    .slice(0, limit)
    .map(({ id, reason, updatedAt }) => ({ id, reason, updatedAt }));
}
