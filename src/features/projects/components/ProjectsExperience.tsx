'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { useI18n } from '@/core/i18n/I18nProvider';
import {
  animatePreviewChars,
  animatePreviewItems,
  animatePreviewToRing,
  animateRingToPreview,
  bindCylindricalSceneMotion,
  layoutCylindricalRing,
  refreshCylindricalScrollTriggers,
} from '@/core/interaction/cylindrical-ring';
import { useReducedMotion } from '@/core/interaction/useReducedMotion';
import {
  PROJECTS_RING_LIST,
  type ProjectRingId,
} from '@/features/projects/config/projects-ring-data';

gsap.registerPlugin(ScrollTrigger);

const RING_LAYOUT_OPTIONS = {
  baseCardWidth: 240,
  baseRadius: 395,
  baseDepthZ: -335,
} as const;

const SCROLL_LOCK_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'PageUp',
  'PageDown',
  'Home',
  'End',
  ' ',
]);

function getUniqueImages(images: string[]): string[] {
  return Array.from(new Set(images));
}

export default function ProjectsExperience() {
  const { t } = useI18n();
  const reduceMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [openProjectId, setOpenProjectId] = useState<ProjectRingId | null>(null);

  const lenisRef = useRef<Lenis | null>(null);
  const scenesWrapperRef = useRef<HTMLDivElement | null>(null);
  const sceneRefs = useRef<(HTMLElement | null)[]>([]);
  const carouselRefs = useRef<(HTMLDivElement | null)[]>([]);
  const yearRefs = useRef<(HTMLDivElement | null)[]>([]);
  const titleRefs = useRef<(HTMLHeadingElement | null)[]>([]);
  const kickerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const previewRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const scrollHandlesRef = useRef<
    Array<{
      scrollTrigger: ScrollTrigger | undefined;
      timeline: gsap.core.Timeline | undefined;
      revealTweens: gsap.core.Tween[];
    }>
  >([]);
  const openIndexRef = useRef<number | null>(null);
  const isTransitioningRef = useRef(false);

  useEffect(() => {
    document.title = `${t.meta.pageTitles.projects} — ${t.meta.routeSuffix}`;
  }, [t.meta.pageTitles.projects, t.meta.routeSuffix]);

  // Lenis smooth scroll synced with GSAP ScrollTrigger + active scene detection
  useEffect(() => {
    const syncScrollHud = () => {
      if (openIndexRef.current !== null || isTransitioningRef.current) return;
      const midY = window.innerHeight * 0.5;
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < PROJECTS_RING_LIST.length; i++) {
        const el = sceneRefs.current[i];
        if (!el) continue;
        const r = el.getBoundingClientRect();
        const dist = Math.abs(r.top + r.height * 0.5 - midY);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
        }
      }
      setActiveIndex((prev) => (prev === bestIdx ? prev : bestIdx));
    };

    syncScrollHud();

    if (reduceMotion) {
      window.addEventListener('scroll', syncScrollHud, { passive: true });
      return () => window.removeEventListener('scroll', syncScrollHud);
    }

    const lenis = new Lenis({
      autoRaf: false,
      smoothWheel: true,
      lerp: 0.08,
      wheelMultiplier: 1.25,
    });
    lenisRef.current = lenis;
    const onScroll = () => {
      ScrollTrigger.update();
      syncScrollHud();
    };
    const tick = (time: number) => lenis.raf(time * 1000);

    lenis.on('scroll', onScroll);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      lenis.off('scroll', onScroll);
      gsap.ticker.remove(tick);
      lenis.destroy();
      if (lenisRef.current === lenis) lenisRef.current = null;
    };
  }, [reduceMotion]);

  // Clean up preview body lock on unmount (e.g. route navigation from header)
  useEffect(() => {
    return () => {
      document.body.classList.remove('is-project-preview-open');
    };
  }, []);

  // Measure ring geometry & bind ScrollTrigger
  useLayoutEffect(() => {
    if (reduceMotion) return;

    const contexts: gsap.Context[] = [];
    const layoutAll = () => {
      PROJECTS_RING_LIST.forEach((_project, idx) => {
        const carousel = carouselRefs.current[idx];
        if (!carousel) return;
        const cells = Array.from(carousel.querySelectorAll<HTMLElement>('.project-carousel__cell'));
        layoutCylindricalRing(carousel, cells, RING_LAYOUT_OPTIONS);
      });
    };

    layoutAll();

    PROJECTS_RING_LIST.forEach((_project, idx) => {
      const sceneEl = sceneRefs.current[idx];
      const carouselEl = carouselRefs.current[idx];
      if (!sceneEl || !carouselEl) return;

      const cells = Array.from(carouselEl.querySelectorAll<HTMLElement>('.project-carousel__cell'));
      const cardEls = Array.from(carouselEl.querySelectorAll<HTMLElement>('.project-card'));
      const yearEl = yearRefs.current[idx];
      const titleEl = titleRefs.current[idx];
      const kickerEl = kickerRefs.current[idx];
      const charEls = titleEl
        ? Array.from(titleEl.querySelectorAll<HTMLElement>('.project-scene__char'))
        : [];

      const handle = bindCylindricalSceneMotion({
        sceneEl,
        carouselEl,
        cells,
        cardEls,
        yearEl,
        titleEl,
        kickerEl,
        charEls,
      });
      contexts.push(handle.ctx);
      scrollHandlesRef.current[idx] = {
        scrollTrigger: handle.scrollTrigger,
        timeline: handle.timeline,
        revealTweens: handle.revealTweens,
      };
    });

    refreshCylindricalScrollTriggers();

    let resizeTimer: number | undefined;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        layoutAll();
        refreshCylindricalScrollTriggers();
        if (openIndexRef.current !== null) {
          const openScene = sceneRefs.current[openIndexRef.current];
          if (openScene) {
            const top = openScene.getBoundingClientRect().top + window.scrollY;
            window.scrollTo(0, top - window.innerHeight / 2 + openScene.offsetHeight / 2);
          }
        }
      }, 140);
    };
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      window.clearTimeout(resizeTimer);
      window.removeEventListener('resize', onResize);
      contexts.forEach((ctx) => ctx.revert());
      scrollHandlesRef.current = [];
    };
  }, [reduceMotion]);

  const scrollToScene = useCallback(
    (index: number) => {
      const target = sceneRefs.current[index];
      if (!target) return;
      if (lenisRef.current) {
        lenisRef.current.scrollTo(target, { duration: 1.25 });
      } else {
        target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
      }
    },
    [reduceMotion]
  );

  const openPreview = useCallback(
    (idx: number) => {
      if (isTransitioningRef.current || openIndexRef.current !== null) return;
      const project = PROJECTS_RING_LIST[idx];
      const sceneEl = sceneRefs.current[idx];
      const carouselEl = carouselRefs.current[idx];
      const previewEl = previewRefs.current[project.id];
      const scenesWrapperEl = scenesWrapperRef.current;
      if (!project || !sceneEl || !carouselEl || !previewEl || !scenesWrapperEl) return;

      openIndexRef.current = idx;
      setOpenProjectId(project.id);
      document.body.classList.add('is-project-preview-open');

      if (reduceMotion) {
        previewEl.scrollTop = 0;
        gsap.set(previewEl, { autoAlpha: 1, pointerEvents: 'auto' });
        previewEl.focus({ preventScroll: true });
        return;
      }

      isTransitioningRef.current = true;
      const centerY =
        sceneEl.getBoundingClientRect().top +
        window.scrollY -
        window.innerHeight / 2 +
        sceneEl.offsetHeight / 2;

      const cardEls = Array.from(carouselEl.querySelectorAll<HTMLElement>('.project-card'));
      const titleEl = titleRefs.current[idx];
      const titleTextEl = titleEl?.querySelector<HTMLElement>('.project-scene__text') ?? null;
      const charEls = titleEl
        ? Array.from(titleEl.querySelectorAll<HTMLElement>('.project-scene__char'))
        : [];
      const yearEl = yearRefs.current[idx];
      const kickerEl = kickerRefs.current[idx];
      const otherScenes = sceneRefs.current.filter(
        (el): el is HTMLElement => el !== null && el !== sceneEl
      );
      const previewItems = Array.from(
        previewEl.querySelectorAll<HTMLElement>('.project-grid__item')
      );
      const previewHeaderEl = previewEl.querySelector<HTMLElement>('.project-preview__header');
      const previewChars = Array.from(
        previewEl.querySelectorAll<HTMLElement>('.project-preview__char')
      );
      const previewCloseEl = previewEl.querySelector<HTMLElement>('.project-preview__close');

      // Ensure preview images are decoded before the -3500z fly-in starts
      previewEl.querySelectorAll<HTMLImageElement>('img').forEach((img) => {
        if (img.loading === 'lazy') img.loading = 'eager';
        img.decode?.().catch(() => {});
      });

      // Pause any active reveal tween on this scene without killing the ring ScrollTrigger
      scrollHandlesRef.current[idx]?.revealTweens.forEach((tw) => tw.pause());

      // Disable ScrollTriggers while ring collapses so scrub doesn't fight the vortex
      ScrollTrigger.getAll().forEach((st) => st.disable(false));

      if (lenisRef.current) {
        lenisRef.current.scrollTo(centerY, {
          duration: 0.9,
          force: true,
          lock: true,
          onComplete: () => lenisRef.current?.stop(),
        });
      }

      animateRingToPreview({
        scenesWrapperEl,
        otherScenes,
        carouselEl,
        cardEls,
        yearEl,
        titleTextEl,
        charEls,
        kickerEl,
        onRevealPreview: () => {
          lenisRef.current?.stop();
          previewEl.scrollTop = 0;
          gsap.set(previewEl, { pointerEvents: 'auto', autoAlpha: 1 });
          if (previewHeaderEl) {
            gsap.fromTo(
              previewHeaderEl,
              { autoAlpha: 0 },
              { autoAlpha: 1, duration: 0.35, ease: 'power2.out' }
            );
          }
          if (previewCloseEl) {
            gsap.fromTo(
              previewCloseEl,
              { autoAlpha: 0 },
              { autoAlpha: 1, duration: 0.32, ease: 'power2.out' }
            );
          }
          animatePreviewItems({ items: previewItems, direction: 'in' });
          animatePreviewChars(previewChars, 'in');
          previewEl.focus({ preventScroll: true });
        },
        onComplete: () => {
          isTransitioningRef.current = false;
        },
      });
    },
    [reduceMotion]
  );

  const closePreview = useCallback(() => {
    const idx = openIndexRef.current;
    if (isTransitioningRef.current || idx === null) return;
    const project = PROJECTS_RING_LIST[idx];
    const sceneEl = sceneRefs.current[idx];
    const carouselEl = carouselRefs.current[idx];
    const previewEl = previewRefs.current[project.id];
    const scenesWrapperEl = scenesWrapperRef.current;
    if (!project || !sceneEl || !carouselEl || !previewEl || !scenesWrapperEl) return;

    if (reduceMotion) {
      gsap.set(previewEl, { autoAlpha: 0, pointerEvents: 'none' });
      document.body.classList.remove('is-project-preview-open');
      openIndexRef.current = null;
      setOpenProjectId(null);
      sceneEl.focus({ preventScroll: true });
      return;
    }

    isTransitioningRef.current = true;
    const previewItems = Array.from(
      previewEl.querySelectorAll<HTMLElement>('.project-grid__item')
    );
    const previewHeaderEl = previewEl.querySelector<HTMLElement>('.project-preview__header');
    const previewChars = Array.from(
      previewEl.querySelectorAll<HTMLElement>('.project-preview__char')
    );
    const previewCloseEl = previewEl.querySelector<HTMLElement>('.project-preview__close');
    const cells = Array.from(carouselEl.querySelectorAll<HTMLElement>('.project-carousel__cell'));
    const cardEls = Array.from(carouselEl.querySelectorAll<HTMLElement>('.project-card'));
    const otherScenes = sceneRefs.current.filter(
      (el): el is HTMLElement => el !== null && el !== sceneEl
    );
    const yearEl = yearRefs.current[idx];
    const titleEl = titleRefs.current[idx];
    const titleTextEl = titleEl?.querySelector<HTMLElement>('.project-scene__text') ?? null;
    const charEls = titleEl
      ? Array.from(titleEl.querySelectorAll<HTMLElement>('.project-scene__char'))
      : [];
    const kickerEl = kickerRefs.current[idx];

    animatePreviewChars(previewChars, 'out');
    if (previewCloseEl) {
      gsap.to(previewCloseEl, { autoAlpha: 0, duration: 0.25, ease: 'power2.in' });
    }
    if (previewHeaderEl) {
      gsap.to(previewHeaderEl, { autoAlpha: 0, duration: 0.35, ease: 'power2.in', delay: 0.08 });
    }
    animatePreviewItems({
      items: previewItems,
      direction: 'out',
      onComplete: () => {
        gsap.set(previewEl, { pointerEvents: 'none', autoAlpha: 0 });
      },
    });

    animatePreviewToRing({
      scenesWrapperEl,
      otherScenes,
      carouselEl,
      cells,
      cardEls,
      yearEl,
      titleTextEl,
      charEls,
      kickerEl,
      onComplete: () => {
        document.body.classList.remove('is-project-preview-open');
        openIndexRef.current = null;
        setOpenProjectId(null);
        isTransitioningRef.current = false;
        const centerY =
          sceneEl.getBoundingClientRect().top +
          window.scrollY -
          window.innerHeight / 2 +
          sceneEl.offsetHeight / 2;
        layoutCylindricalRing(carouselEl, cells, RING_LAYOUT_OPTIONS);
        ScrollTrigger.getAll().forEach((st) => st.enable(false, false));
        const handle = scrollHandlesRef.current[idx];
        if (handle?.scrollTrigger) {
          handle.scrollTrigger.update();
          handle.scrollTrigger.scroll(centerY);
          handle.timeline?.progress(handle.scrollTrigger.progress, false);
        }
        lenisRef.current?.start();
        sceneEl.focus({ preventScroll: true });
      },
    });
  }, [reduceMotion]);

  // Block background scroll keys & handle Escape while preview is open
  useEffect(() => {
    if (!openProjectId) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closePreview();
        return;
      }
      if (!SCROLL_LOCK_KEYS.has(event.key)) return;
      const target = event.target instanceof Element ? event.target : null;
      if (target && target.closest('.project-preview')) return;
      event.preventDefault();
    };
    window.addEventListener('keydown', onKeyDown, false);
    return () => window.removeEventListener('keydown', onKeyDown, false);
  }, [openProjectId, closePreview]);

  const isLastScene = activeIndex === PROJECTS_RING_LIST.length - 1;

  return (
    <main className="projects-page" aria-label={t.nav.projects}>
      {/* Fixed editorial bottom-right scroll hint / back-to-top */}
      <div className="projects-hud">
        <div className="projects-footer-right">
          {isLastScene ? (
            <button
              type="button"
              className="projects-footer-right__action"
              onClick={() => scrollToScene(0)}
            >
              {t.projects.backToTop}
            </button>
          ) : (
            <span className="projects-footer-right__hint">{t.projects.scrollHint}</span>
          )}
        </div>
      </div>

      <div ref={scenesWrapperRef} className="projects-scenes">
        {PROJECTS_RING_LIST.map((project, idx) => {
          const msg = t.projects.items[project.id];
          const [metaType, metaPlace] = msg.meta.split(' · ');
          return (
            <section
              key={project.id}
              ref={(el) => {
                sceneRefs.current[idx] = el;
              }}
              className="project-scene"
              role="button"
              tabIndex={0}
              aria-label={t.projects.openPreviewAria(msg.title)}
              onClick={() => openPreview(idx)}
              onPointerEnter={() => {
                const pEl = previewRefs.current[project.id];
                pEl?.querySelectorAll<HTMLImageElement>('img').forEach((img) => {
                  if (img.loading === 'lazy') img.loading = 'eager';
                  img.decode?.().catch(() => {});
                });
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  openPreview(idx);
                }
              }}
            >
              {/* Upper editorial stack: misty-memory year + monumental display title + 4-col meta strip */}
              <div className="project-scene__header">
                <div
                  ref={(el) => {
                    yearRefs.current[idx] = el;
                  }}
                  className="project-scene__year"
                  aria-hidden="true"
                >
                  <span className="project-scene__year-drift">{project.year}</span>
                </div>

                <h2
                  ref={(el) => {
                    titleRefs.current[idx] = el;
                  }}
                  className="project-scene__title"
                >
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
                    kickerRefs.current[idx] = el;
                  }}
                  className="project-scene__meta-row"
                >
                  <span className="project-scene__corner project-scene__corner--tl" aria-hidden="true" />
                  <div className="project-scene__meta-cols">
                    <span className="project-scene__meta-item">({metaType})</span>
                    <span className="project-scene__meta-item">{metaPlace ?? msg.meta}</span>
                    <span className="project-scene__meta-item project-scene__meta-item--mark">
                      <i aria-hidden="true" />
                      {project.year} · {msg.title}
                    </span>
                    <span className="project-scene__meta-item">{project.coords}</span>
                  </div>
                  <span className="project-scene__corner project-scene__corner--tr" aria-hidden="true" />
                </div>
              </div>

              {/* Lower centered 3D cylindrical image ring */}
              <div className="project-scene__stage">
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
                        </div>
                        <div className="project-card__face project-card__face--back" aria-hidden="true">
                          <img
                            src={src}
                            alt=""
                            loading={idx === 0 ? 'eager' : 'lazy'}
                            decoding="async"
                            draggable={false}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          );
        })}
      </div>

      {/* Fullscreen 3-column preview overlays (Ethan Wong pattern adapted to #FAF9F6) */}
      {PROJECTS_RING_LIST.map((project) => {
        const msg = t.projects.items[project.id];
        const uniqueImages = getUniqueImages(project.images);
        const isOpen = openProjectId === project.id;
        return (
          <div
            key={`preview-${project.id}`}
            ref={(el) => {
              previewRefs.current[project.id] = el;
            }}
            id={`preview-${project.id}`}
            className="project-preview"
            data-lenis-prevent=""
            role="dialog"
            aria-modal="true"
            aria-hidden={!isOpen}
            aria-label={msg.title}
            tabIndex={-1}
          >
            <div className="project-preview__inner">
              <header className="project-preview__header">
                <h2 className="project-preview__title">
                  <span className="project-preview__text" aria-label={msg.title}>
                    <span aria-hidden="true">
                      {Array.from(msg.title).map((ch, cIdx) => (
                        <span
                          key={`preview-${project.id}-c-${cIdx}`}
                          className="project-preview__char"
                        >
                          {ch === ' ' ? '\u00A0' : ch}
                        </span>
                      ))}
                    </span>
                  </span>
                </h2>
                <button
                  type="button"
                  className="project-preview__close"
                  aria-label={t.projects.closeAria}
                  onClick={closePreview}
                >
                  <span aria-hidden="true">✕</span> {t.projects.close}
                </button>
              </header>

              <div className="project-grid">
                {uniqueImages.map((src, imgIdx) => (
                  <figure
                    key={`preview-${project.id}-img-${imgIdx}`}
                    className="project-grid__item"
                  >
                    <img
                      className="project-grid__item-image"
                      src={src}
                      alt={`${msg.title} — ${imgIdx + 1}`}
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                    />
                    <figcaption className="project-grid__item-caption">
                      {t.projects.frameLabel(imgIdx + 1)}
                    </figcaption>
                  </figure>
                ))}
              </div>
            </div>
          </div>
        );
      })}
    </main>
  );
}
