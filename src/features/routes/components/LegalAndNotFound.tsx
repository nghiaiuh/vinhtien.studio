'use client';

import Link from 'next/link';
import { useI18n } from '@/core/i18n/I18nProvider';

export function LegalView() {
  const { t } = useI18n();
  return (
    <section className="route-legal">
      <span>{t.legal.kicker}</span>
      <h1>{t.legal.heading}</h1>
      <p>{t.legal.body}</p>
      <Link href="/">{t.legal.backHome}</Link>
    </section>
  );
}

export function NotFoundView() {
  const { t } = useI18n();
  return (
    <section className="route-not-found">
      <span>404</span>
      <h1>{t.notFound.heading}</h1>
      <Link href="/">{t.notFound.backHome}</Link>
    </section>
  );
}
