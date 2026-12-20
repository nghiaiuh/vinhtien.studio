import { exhibits, type Exhibit } from '@/foundation/works-data';

export type ResolvedRoute =
  | { kind: 'page'; section: string }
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
  if (route.length === 2 && (section === 'projects' || section === 'objects')) {
    const group = section === 'projects' ? 'project' : 'object';
    const exhibit = exhibits.find((item) => item.id === slug && item.group === group);
    if (exhibit) return { kind: 'work', section, exhibit };
  }
  return { kind: 'not-found' };
}
