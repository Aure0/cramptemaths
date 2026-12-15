import type { ItemProgress, MasteryStatus, ProgressMap } from '../types/content';

export const PROGRESS_STORAGE_KEY = 'mathconcours_progress_v1';

export function getItemProgress(map: ProgressMap, id: string): ItemProgress {
  return (
    map[id] ?? {
      status: 'non-vu',
      bookmarked: false,
      updatedAt: '',
    }
  );
}

export function setItemStatus(
  map: ProgressMap,
  id: string,
  status: MasteryStatus,
  nowIso: string = new Date().toISOString()
): ProgressMap {
  const current = getItemProgress(map, id);
  return {
    ...map,
    [id]: {
      ...current,
      status,
      updatedAt: nowIso,
    },
  };
}

export function toggleItemBookmark(
  map: ProgressMap,
  id: string,
  nowIso: string = new Date().toISOString()
): ProgressMap {
  const current = getItemProgress(map, id);
  return {
    ...map,
    [id]: {
      ...current,
      bookmarked: !current.bookmarked,
      updatedAt: nowIso,
    },
  };
}

export interface ProgressStats {
  total: number;
  maitrise: number;
  aRevoir: number;
  bookmarked: number;
  percentMastered: number;
}

export function computeProgressStats(map: ProgressMap, ids: string[]): ProgressStats {
  let maitrise = 0;
  let aRevoir = 0;
  let bookmarked = 0;

  for (const id of ids) {
    const entry = map[id];
    if (!entry) continue;
    if (entry.status === 'maitrise') maitrise += 1;
    if (entry.status === 'a-revoir') aRevoir += 1;
    if (entry.bookmarked) bookmarked += 1;
  }

  const total = ids.length;
  const percentMastered = total > 0 ? Math.round((maitrise / total) * 100) : 0;

  return { total, maitrise, aRevoir, bookmarked, percentMastered };
}

export function parseImportedProgressJson(raw: string): { ok: true; data: ProgressMap } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: 'Le fichier doit contenir un objet JSON de progression.' };
    }
    const cleaned: ProgressMap = {};
    const validStatuses: MasteryStatus[] = ['non-vu', 'a-revoir', 'maitrise'];

    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (!value || typeof value !== 'object') continue;
      const obj = value as Record<string, unknown>;
      const status = validStatuses.includes(obj.status as MasteryStatus)
        ? (obj.status as MasteryStatus)
        : 'non-vu';
      const bookmarked = Boolean(obj.bookmarked);
      const updatedAt = typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString();
      cleaned[key] = { status, bookmarked, updatedAt };
    }

    return { ok: true, data: cleaned };
  } catch {
    return { ok: false, error: 'Format JSON invalide. Vérifiez le fichier importé.' };
  }
}
