import type { AppRoute, ConcoursTab, TopPage } from '../types/content';

const VALID_TABS: ConcoursTab[] = [
  'cours',
  'fiches',
  'methodes',
  'exercices',
  'demonstrations',
  'oraux',
];

const VALID_PAGES: TopPage[] = ['home', 'capes', 'agreg', 'demonstrations', 'sources'];

export function parseHashRoute(rawHash: string): AppRoute {
  const cleaned = rawHash.replace(/^#/, '').replace(/^\/+/, '');
  if (!cleaned) {
    return { page: 'home', tab: 'cours' };
  }

  const [pathPart, queryPart] = cleaned.split('?');
  const parts = pathPart.split('/').filter(Boolean);
  const params = new URLSearchParams(queryPart ?? '');
  const itemId = params.get('item') || undefined;

  const first = parts[0] as TopPage | undefined;
  const page: TopPage = first && VALID_PAGES.includes(first) ? first : 'home';

  if (page === 'capes' || page === 'agreg') {
    const second = parts[1] as ConcoursTab | undefined;
    const tab: ConcoursTab = second && VALID_TABS.includes(second) ? second : 'cours';
    return itemId ? { page, tab, itemId } : { page, tab };
  }

  return itemId ? { page, tab: 'cours', itemId } : { page, tab: 'cours' };
}

export function serializeHashRoute(route: AppRoute): string {
  const query = route.itemId ? `?item=${encodeURIComponent(route.itemId)}` : '';
  if (route.page === 'home') {
    return '#/';
  }
  if (route.page === 'capes' || route.page === 'agreg') {
    return `#/${route.page}/${route.tab}${query}`;
  }
  return `#/${route.page}${query}`;
}
