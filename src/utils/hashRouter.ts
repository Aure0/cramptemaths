import type { AppRoute, ChapterSection, ConcoursTab, TopPage } from '../types/content';

const VALID_TABS: ConcoursTab[] = [
  'sommaire',
  'cours',
  'fiches',
  'methodes',
  'exercices',
  'demonstrations',
  'oraux',
];

const VALID_CHAPTER_SECTIONS: ChapterSection[] = [
  'accueil',
  'cours',
  'fiche',
  'methodes',
  'exercices',
  'demonstrations',
  'oraux',
];

const VALID_PAGES: TopPage[] = ['home', 'capes', 'agreg', 'demonstrations', 'sources'];

function sectionToTab(section: ChapterSection): ConcoursTab {
  if (section === 'fiche') return 'fiches';
  if (section === 'accueil') return 'sommaire';
  return section;
}

export function parseHashRoute(rawHash: string): AppRoute {
  const cleaned = rawHash.replace(/^#/, '').replace(/^\/+/, '');
  if (!cleaned) {
    return { page: 'home', tab: 'sommaire' };
  }

  const [pathPart, queryPart] = cleaned.split('?');
  const parts = pathPart.split('/').filter(Boolean);
  const params = new URLSearchParams(queryPart ?? '');
  const itemId = params.get('item') || undefined;

  const first = parts[0] as TopPage | undefined;
  const page: TopPage = first && VALID_PAGES.includes(first) ? first : 'home';

  if (page === 'capes' || page === 'agreg') {
    const second = parts[1];
    // Dedicated Bibm@th-style Notion Hub route: #/:concours/chapitre/:chapterId[/:section]
    if (second === 'chapitre' && parts[2]) {
      const chapterId = decodeURIComponent(parts[2]);
      const rawSec = parts[3] as ChapterSection | undefined;
      const chapterSection: ChapterSection =
        rawSec && VALID_CHAPTER_SECTIONS.includes(rawSec) ? rawSec : 'accueil';
      const route: AppRoute = {
        page,
        tab: sectionToTab(chapterSection),
        chapterId,
        chapterSection,
      };
      if (itemId) route.itemId = itemId;
      return route;
    }

    const tabCandidate = second as ConcoursTab | undefined;
    const tab: ConcoursTab =
      tabCandidate && VALID_TABS.includes(tabCandidate) ? tabCandidate : 'sommaire';
    return itemId ? { page, tab, itemId } : { page, tab };
  }

  return itemId ? { page, tab: 'sommaire', itemId } : { page, tab: 'sommaire' };
}

export function serializeHashRoute(route: AppRoute): string {
  const query = route.itemId ? `?item=${encodeURIComponent(route.itemId)}` : '';
  if (route.page === 'home') {
    return '#/';
  }
  if (route.page === 'capes' || route.page === 'agreg') {
    if (route.chapterId) {
      const sec = route.chapterSection && route.chapterSection !== 'accueil'
        ? `/${route.chapterSection}`
        : '';
      return `#/${route.page}/chapitre/${encodeURIComponent(route.chapterId)}${sec}${query}`;
    }
    if (route.tab === 'sommaire') {
      return `#/${route.page}${query}`;
    }
    return `#/${route.page}/${route.tab}${query}`;
  }
  return `#/${route.page}${query}`;
}
