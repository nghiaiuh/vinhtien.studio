import { notFound } from 'next/navigation';
import ObjectsExperience from '@/features/objects/components/ObjectsExperience';
import ProjectsExperience from '@/features/projects/components/ProjectsExperience';
import RoutedExperience from '@/features/routes/components/RoutedExperience';
import WorkDetailRoute from '@/features/routes/components/WorkDetailRoute';
import { resolveRoute } from '@/features/routes/config/resolve-route';
import { pageLabels } from '@/features/routes/config/route-content';

type Props = { params: Promise<{ route: string[] }> };

export async function generateMetadata({ params }: Props) {
  const result = resolveRoute((await params).route);
  const label =
    result.kind === 'work'
      ? result.exhibit.title
      : result.kind === 'objects-category'
        ? result.title
        : result.kind === 'page'
          ? pageLabels[result.section]
          : 'Không tìm thấy';
  return { title: `${label} — Vĩnh Tiến` };
}

export default async function RoutedPage({ params }: Props) {
  const result = resolveRoute((await params).route);
  if (result.kind === 'not-found') notFound();
  if (result.kind === 'objects-category') {
    return <ObjectsExperience initialCategoryId={result.categoryId} />;
  }
  if (result.kind === 'work') return <WorkDetailRoute section={result.section} exhibit={result.exhibit} />;
  if (result.section === 'objects') return <ObjectsExperience />;
  if (result.section === 'projects') return <ProjectsExperience />;
  return <RoutedExperience route={[result.section]} />;
}
