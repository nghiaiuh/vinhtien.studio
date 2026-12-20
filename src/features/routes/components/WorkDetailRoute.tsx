'use client';

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import type { Exhibit } from '@/foundation/works-data';
import FilmstripOverlay from '@/features/detail/components/FilmstripOverlay';

export default function WorkDetailRoute({ exhibit }: { section?: 'projects' | 'objects'; exhibit: Exhibit }) {
  const router = useRouter();
  const close = useCallback(() => router.push('/'), [router]);
  return (
    <>
      <main className="route-page" aria-hidden="true" />
      <FilmstripOverlay exhibit={exhibit} exiting={false} onRequestClose={close} />
    </>
  );
}
