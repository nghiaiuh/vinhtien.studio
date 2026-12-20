'use client';

import { useEffect } from 'react';
import { pageLabels } from '@/features/routes/config/route-content';
import AboutView from './AboutView';
import InquiryFormView from './InquiryFormView';
import { LegalView, NotFoundView } from './LegalAndNotFound';

type RoutedExperienceProps = {
  route: string[];
  preserveTitle?: boolean;
};

export default function RoutedExperience({ route, preserveTitle = false }: RoutedExperienceProps) {
  const section = route[0] ?? '';

  useEffect(() => {
    if (!preserveTitle && pageLabels[section]) {
      document.title = `${pageLabels[section]} — Vĩnh Tiến`;
    }
  }, [section, preserveTitle]);

  if (section === 'objects' || section === 'projects') {
    return (
      <main
        className="route-page"
        aria-label={section === 'objects' ? 'Objects' : 'Projects'}
      />
    );
  }

  return (
    <main className="route-page">
      {section === 'about' ? (
        <AboutView />
      ) : section === 'contact' || section === 'careers' ? (
        <InquiryFormView key={section} section={section} />
      ) : section === 'legal' ? (
        <LegalView />
      ) : (
        <NotFoundView />
      )}
    </main>
  );
}
