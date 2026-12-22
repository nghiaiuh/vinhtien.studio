'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useI18n } from '@/core/i18n/I18nProvider';
import { DifferenceButton } from '@/core/interaction/DifferenceButton';
import { hideMenuSnapCursor } from '@/core/interaction/menu-snap-cursor';

type HomeCornerBarProps = {
  modalIsOpen: boolean;
};

export default function HomeCornerBar({ modalIsOpen }: HomeCornerBarProps) {
  const [clock, setClock] = useState('');
  const { locale, setLocale, t } = useI18n();

  useEffect(() => {
    const intlLocale = locale === 'en' ? 'en-GB' : 'vi-VN';
    const formatClock = () => {
      try {
        return new Intl.DateTimeFormat(intlLocale, {
          timeZone: 'Asia/Ho_Chi_Minh',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        }).format(new Date());
      } catch {
        return '';
      }
    };
    setClock(formatClock());
    const id = window.setInterval(() => setClock(formatClock()), 1000);
    return () => window.clearInterval(id);
  }, [locale]);

  return (
    <div
      className="home-corner-bar"
      aria-hidden={modalIsOpen ? true : undefined}
    >
      <span aria-hidden="true" />
      <span className="home-corner-bar__center">
        <span>{t.footer.copyright}</span>
        <span className="home-corner-bar__sep" aria-hidden="true"> | </span>
        <Link href="/legal">{t.footer.legal}</Link>
        <span className="home-corner-bar__sep" aria-hidden="true"> | </span>
        <span>{t.footer.madeBy}</span>
      </span>
      <span className="home-corner-bar__right" suppressHydrationWarning>
        <span
          className="home-corner-bar__lang"
          role="group"
          aria-label={t.nav.langSwitchAria}
          onPointerLeave={() => hideMenuSnapCursor()}
        >
          <DifferenceButton
            preserveGapOnLeave
            keepSnapOnClick
            className={`home-corner-bar__lang-btn${locale === 'vi' ? ' is-active' : ''}`}
            aria-pressed={locale === 'vi'}
            onClick={() => setLocale('vi')}
          >
            VN
          </DifferenceButton>
          <DifferenceButton
            preserveGapOnLeave
            keepSnapOnClick
            className={`home-corner-bar__lang-btn${locale === 'en' ? ' is-active' : ''}`}
            aria-pressed={locale === 'en'}
            onClick={() => setLocale('en')}
          >
            EN
          </DifferenceButton>
        </span>
        <span className="home-corner-bar__clock">
          <span className="home-corner-bar__city">{t.footer.city}</span>
          {clock ? <span className="home-corner-bar__time">{clock}</span> : null}
        </span>
      </span>
    </div>
  );
}
