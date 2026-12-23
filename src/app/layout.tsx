import type { ReactNode } from 'react';
import './globals.css';
import './styles/home-composition.css';
import './styles/routes-composition.css';
import './styles/experience-shell.css';
import './styles/sculpture-frames.css';
import './styles/filmstrip-viewer.css';
import './styles/objects-page.css';
import './styles/projects-page.css';
import 'lenis/dist/lenis.css';
import GlobalCursor from '@/core/interaction/GlobalCursor';
import { I18nProvider } from '@/core/i18n/I18nProvider';
import SiteHeader from '@/features/navigation/components/SiteHeader';

export const metadata = {
  title: 'Vĩnh Tiến — The Art of Nature',
  description: 'Từ vật chất đến sự sống — một hành trình qua điêu khắc, cảnh quan và thiên nhiên.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){var p=location.pathname;var r=document.documentElement;if(p==='/objects'||p.indexOf('/objects/')===0){r.classList.add('is-objects-route');}else if(p==='/projects'||p.indexOf('/projects/')===0){r.classList.add('is-projects-route');}else if(p==='/about'||p.indexOf('/about/')===0){r.classList.add('is-about-route');}var n=performance.getEntriesByType('navigation')[0];if(p!=='/'||!n||n.type!=='reload')return;window.__homeReloadTop=true;var previous=history.scrollRestoration;history.scrollRestoration='manual';window.scrollTo({top:0,left:0,behavior:'instant'});var events=['wheel','touchstart','pointerdown','keydown','pagehide'];function restore(){history.scrollRestoration=previous;events.forEach(function(name){window.removeEventListener(name,restore);});}events.forEach(function(name){window.addEventListener(name,restore,{once:true,passive:true});});})();`,
          }}
        />
      </head>
      <body>
        <I18nProvider>
          <span className="site-grain" aria-hidden="true" />
          <GlobalCursor />
          <SiteHeader />
          {children}
        </I18nProvider>
      </body>
    </html>
  );
}
