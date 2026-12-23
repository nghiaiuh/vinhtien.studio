'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useI18n } from '@/core/i18n/I18nProvider';
import { DifferenceButton } from '@/core/interaction/DifferenceButton';
import { hideMenuSnapCursor } from '@/core/interaction/menu-snap-cursor';
import {
  captureHomeContextForObjects,
  captureObjectsContextForHome,
} from '@/core/interaction/objects-entry-bridge';

export default function SiteHeader() {
  const pathname = usePathname() || '/';
  const isHome = pathname === '/';
  const [open, setOpen] = useState(false);
  const { locale, setLocale, t } = useI18n();

  const links = [
    [t.nav.home, '/'],
    [t.nav.objects, '/objects'],
    [t.nav.projects, '/projects'],
    [t.nav.about, '/about'],
    [t.nav.contact, '/contact'],
  ] as const;

  useEffect(() => {
    setOpen(false);
    hideMenuSnapCursor();
    const root = document.documentElement;
    root.classList.toggle('is-objects-route', pathname === '/objects' || pathname.startsWith('/objects/'));
    root.classList.toggle('is-projects-route', pathname === '/projects' || pathname.startsWith('/projects/'));
    root.classList.toggle('is-about-route', pathname === '/about' || pathname.startsWith('/about/'));
  }, [pathname]);

  useEffect(() => {
    document.documentElement.classList.toggle('mobile-menu-active', open);
    return () => {
      document.documentElement.classList.remove('mobile-menu-active');
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        hideMenuSnapCursor();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [open]);

  const isActiveLink = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);

  const handleNavClick = (href: string) => {
    const isFromObjects = pathname === '/objects' || pathname.startsWith('/objects/');
    if (href === '/' && isFromObjects) {
      captureObjectsContextForHome();
    }
    if (href === '/objects' && pathname === '/') {
      captureHomeContextForObjects();
    }
    const root = document.documentElement;
    root.classList.toggle('is-objects-route', href === '/objects');
    root.classList.toggle('is-projects-route', href === '/projects');
    root.classList.toggle('is-about-route', href === '/about');
    setOpen(false);
  };

  return (
    <header className={`site-header${open ? ' mobile-nav-open' : ''}`}>
      <Link
        className="brand"
        href="/"
        aria-label={t.nav.brandAria}
        onClick={() => {
          if (pathname === '/objects' || pathname.startsWith('/objects/')) {
            captureObjectsContextForHome();
          }
          document.documentElement.classList.remove('is-objects-route', 'is-projects-route', 'is-about-route');
        }}
      >
        <img src="/images/vinh-tien-logo.png" alt="Vĩnh Tiến" />
      </Link>
      <nav
        className={`main-nav${isHome ? ' is-home' : ''}`}
        aria-label={t.nav.ariaMain}
        onPointerLeave={() => hideMenuSnapCursor()}
      >
        {links.map(([label, href]) => (
          <DifferenceButton
            key={href}
            href={href}
            scroll={false}
            preserveGapOnLeave
            className={isActiveLink(href) ? 'is-active' : undefined}
            onClick={() => handleNavClick(href)}
          >
            {label}
          </DifferenceButton>
        ))}
      </nav>
      <button
        className="mobile-menu-toggle"
        type="button"
        aria-expanded={open}
        aria-controls="mobile-site-nav"
        onClick={() => {
          hideMenuSnapCursor();
          setOpen((value) => !value);
        }}
      >
        <span>{open ? t.nav.menuClose : t.nav.menuOpen}</span>
        <i aria-hidden="true">{open ? '×' : '+'}</i>
      </button>
      <nav
        id="mobile-site-nav"
        className="mobile-site-nav"
        aria-label={t.nav.ariaMobile}
        inert={!open}
        onPointerLeave={() => hideMenuSnapCursor()}
      >
        {links.map(([label, href]) => (
          <DifferenceButton
            key={href}
            href={href}
            scroll={false}
            preserveGapOnLeave
            className={isActiveLink(href) ? 'is-active' : undefined}
            onClick={() => handleNavClick(href)}
          >
            {label}
          </DifferenceButton>
        ))}
        <DifferenceButton
          href="/legal"
          preserveGapOnLeave
          className={isActiveLink('/legal') ? 'is-active' : undefined}
          onClick={() => setOpen(false)}
        >
          {t.nav.legal}
        </DifferenceButton>
        <div
          className="lang-switcher lang-switcher--mobile"
          role="group"
          aria-label={t.nav.langSwitchAria}
          onPointerLeave={() => hideMenuSnapCursor()}
        >
          <DifferenceButton
            preserveGapOnLeave
            keepSnapOnClick
            className={`lang-switcher__btn${locale === 'vi' ? ' is-active' : ''}`}
            aria-pressed={locale === 'vi'}
            onClick={() => setLocale('vi')}
          >
            VN
          </DifferenceButton>
          <DifferenceButton
            preserveGapOnLeave
            keepSnapOnClick
            className={`lang-switcher__btn${locale === 'en' ? ' is-active' : ''}`}
            aria-pressed={locale === 'en'}
            onClick={() => setLocale('en')}
          >
            EN
          </DifferenceButton>
        </div>
      </nav>
    </header>
  );
}
