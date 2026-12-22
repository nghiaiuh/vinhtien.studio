'use client';

import { useEffect } from 'react';
import { useI18n } from '@/core/i18n/I18nProvider';
import AboutView from './AboutView';
import InquiryFormView from './InquiryFormView';
import { LegalView, NotFoundView } from './LegalAndNotFound';

type RoutedExperienceProps = {
  route: string[];
  preserveTitle?: boolean;
};

export default function RoutedExperience({ route, preserveTitle = false }: RoutedExperienceProps) {
  const section = route[0] ?? '';
  const { t } = useI18n();

  useEffect(() => {
    const label = t.meta.pageTitles[section];
    if (!preserveTitle && label) {
      document.title = `${label} — ${t.meta.routeSuffix}`;
    }
  }, [section, preserveTitle, t.meta.pageTitles, t.meta.routeSuffix]);

  if (section === 'objects' || section === 'projects') {
    return (
      <main
        className="route-page"
        aria-label={section === 'objects' ? t.nav.objects : t.nav.projects}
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
