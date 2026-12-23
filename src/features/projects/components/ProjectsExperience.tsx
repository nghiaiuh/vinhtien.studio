'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { useI18n } from '@/core/i18n/I18nProvider';
import {
  bindCylindricalSceneMotion,
  layoutCylindricalRing,
  refreshCylindricalScrollTriggers,
} from '@/core/interaction/cylindrical-ring';
import { useReducedMotion } from '@/core/interaction/useReducedMotion';
import { PROJECTS_RING_LIST } from '@/features/projects/config/projects-ring-data';

gsap.registerPlugin(ScrollTrigger);

export default function ProjectsExperience() {
  const { t } = useI18n();
  const reduceMotion = useReducedMotion();

  const sceneRefs = useRef<(HTMLElement | null)[]>([]);
  const carouselRefs = useRef<(HTMLDivElement | null)[]>([]);
  const titleRefs = useRef<(HTMLHeadingElement | null)[]>([]);
  const kickerRefs = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    document.title = `${t.meta.pageTitles.projects} — ${t.meta.routeSuffix}`;
  }, [t.meta.pageTitles.projects, t.meta.routeSuffix]);

  // Lenis smooth scroll synced with GSAP ScrollTrigger
  useEffect(() => {
    if (reduceMotion) return;

    const lenis = new Lenis({
      autoRaf: false,
      smoothWheel: true,
      lerp: 0.08,
      wheelMultiplier: 1.25,
    });
    const onScroll = () => ScrollTrigger.update();
    const tick = (time: number) => lenis.raf(time * 1000);

    lenis.on('scroll', onScroll);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      lenis.off('scroll', onScroll);
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, [reduceMotion]);

  // Measure ring geometry & bind continuous ScrollTrigger rotation on each scene
  useLayoutEffect(() => {
    if (reduceMotion) return;

    const contexts: gsap.Context[] = [];
    const layoutAll = () => {
      PROJECTS_RING_LIST.forEach((project, idx) => {
        const carousel = carouselRefs.current[idx];
        if (!carousel) return;
        const cells = Array.from(carousel.querySelectorAll<HTMLElement>('.project-carousel__cell'));
        layoutCylindricalRing(carousel, cells, {
          baseCardWidth: 350,
          baseRadius: project.radius,
          baseDepthZ: -550,
        });
      });
    };

    layoutAll();

    PROJECTS_RING_LIST.forEach((_project, idx) => {
      const sceneEl = sceneRefs.current[idx];
      const carouselEl = carouselRefs.current[idx];
      if (!sceneEl || !carouselEl) return;

      const cardEls = Array.from(carouselEl.querySelectorAll<HTMLElement>('.project-card'));
      const titleEl = titleRefs.current[idx];
      const kickerEl = kickerRefs.current[idx];
      const charEls = titleEl
        ? Array.from(titleEl.querySelectorAll<HTMLElement>('.project-scene__char'))
        : [];

      contexts.push(
        bindCylindricalSceneMotion({
          sceneEl,
          carouselEl,
          cardEls,
          titleEl,
          kickerEl,
          charEls,
        })
      );
    });

    refreshCylindricalScrollTriggers();

    let resizeTimer: number | undefined;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        layoutAll();
        refreshCylindricalScrollTriggers();
      }, 140);
    };
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      window.clearTimeout(resizeTimer);
      window.removeEventListener('resize', onResize);
      contexts.forEach((ctx) => ctx.revert());
    };
  }, [reduceMotion]);

  return (
    <main className="projects-page" aria-label={t.nav.projects}>
      <div className="projects-scenes">
        {PROJECTS_RING_LIST.map((project, idx) => {
          const msg = t.projects.items[project.id];
          const kickerText = `${msg.meta} · ${project.indexLabel}`;
          return (
            <section
              key={project.id}
              ref={(el) => {
                sceneRefs.current[idx] = el;
              }}
              className="project-scene"
              aria-label={msg.title}
            >
              <h2
                ref={(el) => {
                  titleRefs.current[idx] = el;
                }}
                className="project-scene__title"
              >
                <span
                  ref={(el) => {
                    kickerRefs.current[idx] = el;
                  }}
                  className="project-scene__kicker"
                >
                  {kickerText}
                </span>
                <span className="project-scene__text" aria-label={msg.title}>
                  <span aria-hidden="true">
                    {Array.from(msg.title).map((ch, cIdx) => (
                      <span key={`${project.id}-c-${cIdx}`} className="project-scene__char">
                        {ch === ' ' ? '\u00A0' : ch}
                      </span>
                    ))}
                  </span>
                </span>
              </h2>

              <div
                ref={(el) => {
                  carouselRefs.current[idx] = el;
                }}
                className="project-carousel"
              >
                {project.images.map((src, imgIdx) => (
                  <div key={`${project.id}-${imgIdx}`} className="project-carousel__cell">
                    <div className="project-card">
                      <div className="project-card__face">
                        <img
                          src={src}
                          alt={`${msg.title} — ${imgIdx + 1}`}
                          loading={idx === 0 ? 'eager' : 'lazy'}
                          decoding="async"
                          draggable={false}
                        />
                        <span className="project-card__veil" data-ring-veil aria-hidden="true" />
                      </div>
                      <div className="project-card__face project-card__face--back" aria-hidden="true">
                        <img
                          src={src}
                          alt=""
                          loading={idx === 0 ? 'eager' : 'lazy'}
                          decoding="async"
                          draggable={false}
                        />
                        <span className="project-card__veil" data-ring-veil aria-hidden="true" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
}
