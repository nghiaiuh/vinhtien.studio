'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { DifferenceButton } from '@/core/interaction/DifferenceButton';
import { hideMenuSnapCursor } from '@/core/interaction/menu-snap-cursor';
import {
  captureHomeContextForObjects,
  captureObjectsContextForHome,
} from '@/core/interaction/objects-entry-bridge';

const links = [
  ['Home,', '/'],
  ['objects,', '/objects'],
  ['projects,', '/projects'],
  ['about,', '/about'],
  ['contact.', '/contact'],
] as const;

export default function SiteHeader() {
  const pathname = usePathname() || '/';
  const isHome = pathname === '/';
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
    hideMenuSnapCursor();
    const root = document.documentElement;
    root.classList.toggle('is-objects-route', pathname === '/objects' || pathname.startsWith('/objects/'));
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

  return (
    <header className={`site-header${open ? ' mobile-nav-open' : ''}`}>
      <Link
        className="brand"
        href="/"
        aria-label="Vĩnh Tiến — trang chủ"
        onClick={() => {
          if (pathname === '/objects' || pathname.startsWith('/objects/')) {
            captureObjectsContextForHome();
          }
          document.documentElement.classList.remove('is-objects-route', 'is-about-route');
        }}
      >
        <img src="/images/vinh-tien-logo.png" alt="Vĩnh Tiến" />
      </Link>
      <nav
        className={`main-nav${isHome ? ' is-home' : ''}`}
        aria-label="Điều hướng chính"
        onPointerLeave={() => hideMenuSnapCursor()}
      >
        {links.map(([label, href]) => (
          <DifferenceButton
            key={href}
            href={href}
            scroll={false}
            preserveGapOnLeave
            className={isActiveLink(href) ? 'is-active' : undefined}
            onClick={() => {
              const isFromObjects = pathname === '/objects' || pathname.startsWith('/objects/');
              if (href === '/' && isFromObjects) {
                captureObjectsContextForHome();
              }
              if (href === '/objects' && pathname === '/') {
                captureHomeContextForObjects();
              }
              const root = document.documentElement;
              root.classList.toggle('is-objects-route', href === '/objects');
              root.classList.toggle('is-about-route', href === '/about');
              setOpen(false);
            }}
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
        <span>{open ? 'Close' : 'Menu'}</span>
        <i aria-hidden="true">{open ? '×' : '+'}</i>
      </button>
      <nav
        id="mobile-site-nav"
        className="mobile-site-nav"
        aria-label="Điều hướng di động"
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
            onClick={() => {
              const isFromObjects = pathname === '/objects' || pathname.startsWith('/objects/');
              if (href === '/' && isFromObjects) {
                captureObjectsContextForHome();
              }
              if (href === '/objects' && pathname === '/') {
                captureHomeContextForObjects();
              }
              const root = document.documentElement;
              root.classList.toggle('is-objects-route', href === '/objects');
              root.classList.toggle('is-about-route', href === '/about');
              setOpen(false);
            }}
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
          Legal &amp; Privacy
        </DifferenceButton>
      </nav>
    </header>
  );
}
