'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import gsap from 'gsap';
import { useI18n } from '@/core/i18n/I18nProvider';
import {
  exhibits,
  type Exhibit,
} from '@/foundation/works-data';
import {
  isCarouselTap,
  snapAspectToFilmstripMilestone,
  type CarouselTapGesture,
} from '@/core/interaction/carousel-motion';
import { useModalDialog } from '@/core/interaction/useModalDialog';
import { useReducedMotion } from '@/core/interaction/useReducedMotion';
import { useFilmstripRenderer } from '@/features/detail/hooks/useFilmstripRenderer';
import { buildFilmstripSlides } from './build-filmstrip-slides';
import { FilmstripBottomHud, FilmstripTopBar } from './FilmstripHud';

export type FilmstripOverlayProps = {
  exhibit: Exhibit;
  initialImageSrc?: string | null;
  exiting: boolean;
  onRequestClose: () => void;
  returnFocusRef?: RefObject<HTMLElement | null>;
};

export default function FilmstripOverlay({
  exhibit,
  initialImageSrc,
  exiting,
  onRequestClose,
  returnFocusRef,
}: FilmstripOverlayProps) {
  const reduceMotion = useReducedMotion();
  const { t } = useI18n();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const focusSurfaceRef = useRef<HTMLDivElement>(null);
  const wipeStateRef = useRef({ fade: 0 });
  const gestureRef = useRef<(CarouselTapGesture & { pointerId: number; lastX: number; lastY: number }) | null>(null);

  const [entered, setEntered] = useState(false);
  const [paused, setPaused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [focused, setFocused] = useState(false);
  const [centeredIndex, setCenteredIndex] = useState(0);

  // Trigger CSS transition open on the next painted frame so mount transitions never skip.
  useEffect(() => {
    if (reduceMotion) {
      setEntered(true);
      return;
    }
    const raf = window.requestAnimationFrame(() => setEntered(true));
    return () => window.cancelAnimationFrame(raf);
  }, [reduceMotion]);

  const slides = useMemo(() => buildFilmstripSlides(exhibit), [exhibit]);
  const initialIndex = useMemo(() => {
    if (!initialImageSrc) return 0;
    const match = slides.findIndex((s) => s.src === initialImageSrc);
    return match >= 0 ? match : 0;
  }, [slides, initialImageSrc]);

  const { stageRef, canvasRef, rendererRef, webglFallback } = useFilmstripRenderer(
    slides,
    initialIndex,
    reduceMotion,
    paused || focused,
    focused,
    setCenteredIndex
  );

  const activeCaptionExhibit = useMemo(() => {
    const centered = slides[centeredIndex];
    if (!centered?.exhibitId) return exhibit;
    return exhibits.find((item) => item.id === centered.exhibitId) ?? exhibit;
  }, [slides, centeredIndex, exhibit]);

  const handleEscapeOrClose = useCallback(() => {
    if (focused) {
      setFocused(false);
      return;
    }
    onRequestClose();
  }, [focused, onRequestClose]);

  useModalDialog({
    isOpen: true,
    dialogRef,
    initialFocusRef: closeButtonRef,
    onClose: handleEscapeOrClose,
    returnFocusRef,
  });

  // Pause auto-cruise when user toggles pause or zooms into focus mode.
  useEffect(() => {
    rendererRef.current?.setPaused(paused || focused);
  }, [paused, focused, rendererRef]);

  // Keep reduced motion preference live-synced.
  useEffect(() => {
    rendererRef.current?.setReducedMotion(reduceMotion);
  }, [reduceMotion, rendererRef]);

  // Animate symmetrical center-outward aperture reveal on mount and reverse fold when closing.
  useEffect(() => {
    const renderer = rendererRef.current;
    const state = wipeStateRef.current;
    gsap.killTweensOf(state);

    if (reduceMotion) {
      state.fade = exiting ? 0 : 1;
      renderer?.setFade(state.fade);
      return;
    }

    if (exiting) {
      gsap.to(state, {
        fade: 0,
        duration: 0.68,
        ease: 'power3.inOut',
        onUpdate: () => renderer?.setFade(state.fade),
      });
      return;
    }

    state.fade = 0;
    renderer?.setFade(0);
    gsap.to(state, {
      fade: 1,
      duration: 1.65,
      delay: 0.12,
      ease: 'power3.inOut',
      onUpdate: () => renderer?.setFade(state.fade),
    });

    return () => {
      gsap.killTweensOf(state);
    };
  }, [exiting, reduceMotion, webglFallback, rendererRef]);

  // Keyboard navigation across slides while in Focus Mode (ArrowLeft / ArrowRight).
  useEffect(() => {
    if (!focused) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        const next = (centeredIndex + 1) % slides.length;
        rendererRef.current?.centerSlide(slides[next]?.sourceIndex ?? next);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        const prev = (centeredIndex - 1 + slides.length) % slides.length;
        rendererRef.current?.centerSlide(slides[prev]?.sourceIndex ?? prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focused, centeredIndex, slides, rendererRef]);

  // Attach non-passive wheel listener on both normal stage and expanded focus backdrop.
  useEffect(() => {
    const targets = [stageRef.current, focusSurfaceRef.current].filter(
      (el): el is HTMLDivElement => Boolean(el)
    );
    if (!targets.length) return;
    const onWheel = (event: WheelEvent) => {
      if (exiting) return;
      event.preventDefault();
      rendererRef.current?.applyWheel(event);
    };
    targets.forEach((el) => el.addEventListener('wheel', onWheel, { passive: false }));
    return () => targets.forEach((el) => el.removeEventListener('wheel', onWheel));
  }, [exiting, stageRef, rendererRef]);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (exiting || webglFallback) return;
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    event.currentTarget.setPointerCapture(event.pointerId);
    gestureRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      x: event.clientX,
      y: event.clientY,
      lastX: event.clientX,
      lastY: event.clientY,
      maxDistance: 0,
      startedAt: performance.now(),
    };
    setDragging(true);
    rendererRef.current?.beginDrag();
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const g = gestureRef.current;
    if (!g || g.pointerId !== event.pointerId) return;
    g.x = event.clientX;
    g.y = event.clientY;
    g.maxDistance = Math.max(g.maxDistance, Math.hypot(event.clientX - g.startX, event.clientY - g.startY));
    const vertical = window.innerWidth < 600;
    const delta = vertical ? g.lastY - event.clientY : g.lastX - event.clientX;
    g.lastX = event.clientX;
    g.lastY = event.clientY;
    if (g.maxDistance > 4) {
      rendererRef.current?.moveDrag(delta);
    }
  };

  const finishPointer = (event: React.PointerEvent<HTMLDivElement>, cancelled = false) => {
    const g = gestureRef.current;
    if (!g || g.pointerId !== event.pointerId) return;
    gestureRef.current = null;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    const now = performance.now();
    const tapped = !cancelled && isCarouselTap(g, now);
    rendererRef.current?.endDrag(cancelled || tapped);
    if (!tapped) return;

    const hit = rendererRef.current?.hitTest(event.clientX, event.clientY);
    if (!focused) {
      if (hit) {
        rendererRef.current?.centerSlide(hit.sourceIndex);
        setFocused(true);
      }
      return;
    }

    if (hit) {
      if (hit.sourceIndex !== centeredIndex) {
        rendererRef.current?.centerSlide(hit.sourceIndex);
      }
    } else {
      setFocused(false);
    }
  };

  const isReferenceSlide = Boolean(activeCaptionExhibit.referenceImages?.includes(slides[centeredIndex]?.src));
  const shortCopy = useMemo(() => {
    if (isReferenceSlide) return t.filmstrip.referenceNotice;
    const raw = activeCaptionExhibit.copy.split('\n\n')[0] ?? '';
    return raw.length > 150 ? `${raw.slice(0, 148).trim()}…` : raw;
  }, [activeCaptionExhibit, isReferenceSlide, t.filmstrip.referenceNotice]);

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={t.filmstrip.dialogAria(activeCaptionExhibit.title)}
      className={`filmstrip-overlay${entered && !exiting ? ' is-entered' : ''}${
        exiting ? ' is-exiting' : ''
      }${dragging ? ' is-dragging' : ''}${focused ? ' is-focused' : ''}`}
    >
      {/* Top Bar HUD */}
      <FilmstripTopBar
        paused={paused}
        focused={focused}
        onTogglePaused={() => setPaused((p) => !p)}
        closeButtonRef={closeButtonRef}
        onRequestClose={handleEscapeOrClose}
      />

      {/* Dark Blurred Focus Backdrop (captures drag/wheel/backdrop-click in Focus Mode) */}
      <div
        ref={focusSurfaceRef}
        className={`filmstrip-focus-backdrop${focused ? ' is-active' : ''}`}
        aria-hidden={!focused}
        onPointerDown={focused ? handlePointerDown : undefined}
        onPointerMove={focused ? handlePointerMove : undefined}
        onPointerUp={focused ? (e) => finishPointer(e, false) : undefined}
        onPointerCancel={focused ? (e) => finishPointer(e, true) : undefined}
      />

      {/* Full-viewport fixed WebGL canvas above backdrop blur */}
      <canvas ref={canvasRef} className="filmstrip-canvas" aria-hidden="true" />

      {/* Center Curved TV Filmstrip Stage (defines normal bounds & handles normal interactions) */}
      <div
        ref={stageRef}
        className="filmstrip-stage"
        onPointerDown={!focused ? handlePointerDown : undefined}
        onPointerMove={!focused ? handlePointerMove : undefined}
        onPointerUp={!focused ? (e) => finishPointer(e, false) : undefined}
        onPointerCancel={!focused ? (e) => finishPointer(e, true) : undefined}
      >
        {/* Graceful DOM fallback when WebGL is disabled/unavailable */}
        {webglFallback && (
          <div className="filmstrip-dom-fallback" role="region" aria-label={t.filmstrip.regionAria}>
            {slides.map((slide) => (
              <button
                key={slide.id}
                type="button"
                className="filmstrip-dom-card"
                style={{ aspectRatio: String(snapAspectToFilmstripMilestone(slide.aspect)) }}
                onClick={() => setFocused((prev) => !prev)}
                aria-label={
                  focused
                    ? t.filmstrip.zoomOutAria(slide.title ?? activeCaptionExhibit.title)
                    : t.filmstrip.zoomInAria(slide.title ?? activeCaptionExhibit.title)
                }
              >
                <img src={slide.src} alt={slide.title ?? activeCaptionExhibit.title} />
              </button>
            ))}
          </div>
        )}

        {/* Quick accessibility strip thumbnails / keyboard triggers */}
        <div className="filmstrip-sr-controls" aria-live="polite">
          {slides.map((slide) => (
            <button
              key={`a11y-${slide.id}`}
              type="button"
              onClick={() => {
                rendererRef.current?.centerSlide(slide.sourceIndex);
                setFocused(true);
              }}
            >
              {t.filmstrip.zoomInAria(
                `${slide.sourceIndex + 1}: ${slide.title ?? activeCaptionExhibit.title}`
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Bottom Metadata HUD */}
      <FilmstripBottomHud
        exhibit={activeCaptionExhibit}
        isReferenceSlide={isReferenceSlide}
        shortCopy={shortCopy}
      />
    </div>
  );
}
