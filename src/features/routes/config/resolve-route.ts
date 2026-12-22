import type { ObjectsCategoryId } from '@/core/interaction/objects-entry-bridge';
import { exhibits, type Exhibit } from '@/foundation/works-data';

const OBJECTS_CATEGORY_TITLES: Record<ObjectsCategoryId, string> = {
  'tuong-thu': 'Tượng thú',
  'phu-dieu-kien-truc': 'Phù điêu kiến trúc',
  'da-trang-tri': 'Đá cảnh quan',
  'canh-quan-san-vuon': 'Non bộ & tiểu cảnh',
};

export type ResolvedRoute =
  | { kind: 'page'; section: string }
  | { kind: 'objects-category'; categoryId: ObjectsCategoryId; title: string }
  | { kind: 'work'; section: 'projects' | 'objects'; exhibit: Exhibit }
  | { kind: 'not-found' };

export function resolveRoute(route: string[]): ResolvedRoute {
  const [section, slug] = route;
  if (
    route.length === 1 &&
    ['objects', 'projects', 'about', 'contact', 'careers', 'legal'].includes(section)
  ) {
    return { kind: 'page', section };
  }
  if (route.length === 2 && section === 'objects' && slug in OBJECTS_CATEGORY_TITLES) {
    const categoryId = slug as ObjectsCategoryId;
    return { kind: 'objects-category', categoryId, title: OBJECTS_CATEGORY_TITLES[categoryId] };
  }
  if (route.length === 2 && (section === 'projects' || section === 'objects')) {
    const group = section === 'projects' ? 'project' : 'object';
    const exhibit = exhibits.find((item) => item.id === slug && item.group === group);
    if (exhibit) return { kind: 'work', section, exhibit };
  }
  return { kind: 'not-found' };
}
