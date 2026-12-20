'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { CarouselInputSlide, LaidOutCarouselSlide } from '@/core/interaction/carousel-motion';
import { createFilmstripRenderer, type FilmstripViewportBounds } from '@/core/webgl/filmstrip-viewer';

export function useFilmstripRenderer(
  slides: CarouselInputSlide[],
  initialIndex: number,
  reduceMotion: boolean,
  paused: boolean,
  focused: boolean,
  onCenteredIndexChange: (index: number) => void
) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<ReturnType<typeof createFilmstripRenderer> | null>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const focusTweenRef = useRef({ t: focused ? 1 : 0 });
  const [webglFallback, setWebglFallback] = useState(false);

  const boundsCacheRef = useRef<{
    normal: FilmstripViewportBounds;
    expanded: FilmstripViewportBounds;
  } | null>(null);

  const measureBounds = useCallback(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return null;

    const stageRect = stage.getBoundingClientRect();
    const canvasRect = canvas.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const vertical = vw < 600;
    const compact = vw < 768;

    const normal: FilmstripViewportBounds = {
      left: stageRect.left - canvasRect.left,
      top: stageRect.top - canvasRect.top,
      width: Math.max(1, stageRect.width),
      height: Math.max(1, stageRect.height),
      vertical,
      compact,
    };

    const expandedHeight = vertical
      ? Math.round(vh * 0.78)
      : Math.round(Math.min(820, Math.max(360, vh * 0.74)));
    const expandedWidth = vertical ? Math.round(vw * 0.94) : vw;
    const expandedLeft = vertical ? Math.round((vw - expandedWidth) * 0.5) - canvasRect.left : -canvasRect.left;
    const expandedTop = Math.round((vh - expandedHeight) * 0.5) - canvasRect.top;

    const cache = {
      normal,
      expanded: {
        left: expandedLeft,
        top: expandedTop,
        width: expandedWidth,
        height: expandedHeight,
        vertical,
        compact,
      },
    };
    boundsCacheRef.current = cache;
    return cache;
  }, []);

  const applyCachedBounds = useCallback(() => {
    const renderer = rendererRef.current;
    const cache = boundsCacheRef.current ?? measureBounds();
    if (!renderer || !cache) return;

    const t = focusTweenRef.current.t;
    const lerp = (a: number, b: number) => a + (b - a) * t;
    renderer.setFocus(t);
    renderer.setViewportBounds({
      left: lerp(cache.normal.left, cache.expanded.left),
      top: lerp(cache.normal.top, cache.expanded.top),
      width: lerp(cache.normal.width, cache.expanded.width),
      height: lerp(cache.normal.height, cache.expanded.height),
      vertical: cache.normal.vertical,
      compact: cache.normal.compact,
    });
  }, [measureBounds]);

  const syncAnimatedBounds = useCallback(() => {
    measureBounds();
    applyCachedBounds();
  }, [applyCachedBounds, measureBounds]);

  // Initialize & bind the WebGL curved TV filmstrip renderer.
  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    let availabilityPending = false;
    const revealCanvasWhenSafe = () => {
      if (!availabilityPending) return;
      const fallback = stage.querySelector('.filmstrip-dom-fallback');
      if (fallback?.contains(document.activeElement)) return;
      availabilityPending = false;
      setWebglFallback(false);
    };
    const onAvailable = () => {
      availabilityPending = true;
      revealCanvasWhenSafe();
    };

    const renderer = createFilmstripRenderer(canvas, {
      onCenteredSlideChange: (slide: LaidOutCarouselSlide | null) => {
        if (slide) onCenteredIndexChange(slide.sourceIndex);
      },
      onWebGLUnavailable: () => setWebglFallback(true),
      onWebGLAvailable: onAvailable,
    });
    if (!renderer) {
      setWebglFallback(true);
      return;
    }

    rendererRef.current = renderer;
    document.addEventListener('focusin', revealCanvasWhenSafe);
    renderer.setReducedMotion(reduceMotion);
    renderer.setPaused(pausedRef.current);

    syncAnimatedBounds();
    renderer.setSlides(slides, initialIndex);

    const ro = new ResizeObserver(syncAnimatedBounds);
    ro.observe(stage);
    window.addEventListener('resize', syncAnimatedBounds, { passive: true });

    return () => {
      window.removeEventListener('resize', syncAnimatedBounds);
      document.removeEventListener('focusin', revealCanvasWhenSafe);
      ro.disconnect();
      gsap.killTweensOf(focusTweenRef.current);
      renderer.dispose();
      rendererRef.current = null;
    };
  }, [slides, initialIndex, reduceMotion, onCenteredIndexChange, syncAnimatedBounds]);

  // Smoothly interpolate gallery scale & background blur intensity on focus changes.
  useEffect(() => {
    const state = focusTweenRef.current;
    gsap.killTweensOf(state);
    const target = focused ? 1 : 0;

    measureBounds();
    if (reduceMotion) {
      state.t = target;
      applyCachedBounds();
      return;
    }

    gsap.to(state, {
      t: target,
      duration: 0.48,
      ease: 'power3.out',
      onUpdate: applyCachedBounds,
    });

    return () => {
      gsap.killTweensOf(state);
    };
  }, [focused, reduceMotion, applyCachedBounds, measureBounds]);

  return { stageRef, canvasRef, rendererRef, webglFallback };
}
