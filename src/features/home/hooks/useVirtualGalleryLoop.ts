'use client';

import { useLayoutEffect, type MutableRefObject, type RefObject } from 'react';
import type Lenis from 'lenis';
import type { DistortionItem } from '@/core/webgl/scroll-image-distortion';
import {
  peekObjectsReturnSnapshot,
  setSavedHomeGalleryOffset,
} from '@/core/interaction/objects-entry-bridge';
import { gallerySceneCount } from '@/features/home/config/gallery-layouts';

export type GalleryGeometryApi = {
  isActive: () => boolean;
  isFastScrolling: () => boolean;
  getDistortionItems: () => DistortionItem[];
  hitTest: (clientX: number, clientY: number) => {
    tile: HTMLElement;
    left: number;
    top: number;
    width: number;
    height: number;
  } | null;
};

type UseVirtualGalleryLoopOptions = {
  mainRef: RefObject<HTMLElement | null>;
  modalIsOpenRef: RefObject<boolean>;
  reduceMotionRef: RefObject<boolean>;
  lenisRef: RefObject<Lenis | null>;
  scrollDistortionRef: RefObject<{ pulse: (speed: number) => void; redraw?: () => void } | null>;
  refreshGalleryPointerRef: RefObject<(() => void) | null>;
  onGalleryMeasureRef: RefObject<(() => void) | null>;
  galleryGeometryRef: MutableRefObject<GalleryGeometryApi | null>;
};

export function useVirtualGalleryLoop({
  mainRef,
  modalIsOpenRef,
  reduceMotionRef,
  lenisRef,
  scrollDistortionRef,
  refreshGalleryPointerRef,
  onGalleryMeasureRef,
  galleryGeometryRef,
}: UseVirtualGalleryLoopOptions) {
  useLayoutEffect(() => {
    const gallery = mainRef.current?.querySelector<HTMLElement>('.free-gallery');
    if (!gallery) return;

    const tiles = [...gallery.querySelectorAll<HTMLElement>('.free-image')];
    if (!tiles.length) return;
    type TileMetric = {
      tile: HTMLElement;
      scene: number;
      fraction: number;
      left: number;
      width: number;
      height: number;
      y: number;
      parked: boolean;
    };
    const tileMetrics: TileMetric[] = tiles.map((tile) => ({
      tile,
      scene: Number(tile.dataset.loopScene),
      fraction: 0,
      left: 0,
      width: 0,
      height: 0,
      y: 0,
      parked: false,
    }));

    const returnSnap = peekObjectsReturnSnapshot();
    let galleryTop = gallery.getBoundingClientRect().top + window.scrollY;
    let viewportHeight = gallery.clientHeight;
    let cycleHeight = viewportHeight * gallerySceneCount;
    let offset = returnSnap ? returnSnap.homeGalleryOffset : 0;
    let targetOffset = returnSnap ? returnSnap.homeGalleryOffset : 0;
    let active = false;
    let frame = 0;
    let previousFrameTime = 0;
    let lastTouchY = 0;
    let exitGuardUntil = 0;

    const updateTilePositions = (forceAll = false) => {
      setSavedHomeGalleryOffset(offset);
      const pad = 64;
      for (const m of tileMetrics) {
        const baseY = m.scene * viewportHeight + m.fraction * viewportHeight;
        // Keep every tile in [-height, cycleHeight - height) so it enters
        // from the correct side in both scroll directions.
        const rawY = baseY - offset + m.height;
        const y = ((rawY % cycleHeight) + cycleHeight) % cycleHeight - m.height;
        m.y = y;
        const isOffscreen = y + m.height < -pad || y > viewportHeight + pad;
        if (!forceAll && isOffscreen && m.parked) continue;
        m.parked = isOffscreen;
        m.tile.style.translate = `0 ${y}px`;
      }
    };

    const alignScrollToGallery = () => {
      const lenis = lenisRef.current;
      if (Math.abs(window.scrollY - galleryTop) > 1) {
        if (lenis) lenis.scrollTo(galleryTop, { immediate: true, force: true });
        else document.documentElement.scrollTop = galleryTop;
      }
    };

    const measure = () => {
      const rect = gallery.getBoundingClientRect();
      galleryTop = rect.top + window.scrollY;
      viewportHeight = gallery.clientHeight;
      cycleHeight = viewportHeight * gallerySceneCount;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const snap = (value: number) => Math.round(value * dpr) / dpr;
      const snappedGalleryLeft = snap(rect.left);
      for (const m of tileMetrics) {
        m.fraction = Number.parseFloat(getComputedStyle(m.tile).getPropertyValue('--gallery-y')) || 0;
        const tileRect = m.tile.getBoundingClientRect();
        const left = snap(tileRect.left) - snappedGalleryLeft;
        const right = snap(tileRect.right) - snappedGalleryLeft;
        const top = snap(tileRect.top);
        const bottom = snap(tileRect.bottom);
        m.left = left;
        m.width = Math.max(0, right - left);
        m.height = Math.max(0, bottom - top);
      }
      updateTilePositions(true);
      if (active) alignScrollToGallery();
      onGalleryMeasureRef.current?.();
    };

    galleryGeometryRef.current = {
      isActive: () => active,
      isFastScrolling: () => active && Math.abs(targetOffset - offset) > 14,
      getDistortionItems: () =>
        tileMetrics
          .filter((m) => Boolean(m.tile.dataset.diffusionSrc))
          .map((m) => ({
            element: m.tile,
            src: m.tile.dataset.diffusionSrc || '',
            getRect: (scrollY: number) => ({
              left: m.left,
              top: galleryTop - scrollY + m.y,
              width: m.width,
              height: m.height,
            }),
          })),
      hitTest: (clientX: number, clientY: number) => {
        const galleryViewportTop = galleryTop - window.scrollY;
        for (let i = tileMetrics.length - 1; i >= 0; i--) {
          const m = tileMetrics[i];
          const top = galleryViewportTop + m.y;
          if (
            m.width > 0 &&
            m.height > 0 &&
            clientX >= m.left &&
            clientX <= m.left + m.width &&
            clientY >= top &&
            clientY <= top + m.height
          ) {
            return { tile: m.tile, left: m.left, top, width: m.width, height: m.height };
          }
        }
        return null;
      },
    };

    const wake = () => {
      if (active && !frame) {
        previousFrameTime = 0;
        frame = requestAnimationFrame(render);
      }
    };

    const canExitUpward = () => galleryTop > 4;

    const normalizeOffsets = () => {
      if (cycleHeight <= 0 || Math.abs(offset) < cycleHeight) return;
      const cycles = Math.trunc(offset / cycleHeight) * cycleHeight;
      offset -= cycles;
      targetOffset -= cycles;
    };

    const activate = (initialDelta = 0) => {
      if (active) return;
      const lenis = lenisRef.current;
      const overshoot = Math.max(0, window.scrollY - galleryTop);
      const velocityCarry = lenis && lenis.velocity > 0.5 ? Math.min(lenis.velocity * 5, 120) : 0;
      active = true;
      previousFrameTime = 0;
      gallery.classList.add('is-loop-active');
      lenis?.stop();
      if (overshoot > 0 || velocityCarry > 0 || initialDelta !== 0) {
        targetOffset += overshoot + velocityCarry + initialDelta;
      }
      wake();
      alignScrollToGallery();
    };

    const deactivate = () => {
      if (!active) return;
      active = false;
      gallery.classList.remove('is-loop-active');
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      previousFrameTime = 0;
      if (!modalIsOpenRef.current) {
        lenisRef.current?.start();
      }
    };

    const releaseUpward = () => {
      offset = 0;
      targetOffset = 0;
      updateTilePositions();
      exitGuardUntil = performance.now() + 200;
      deactivate();
      const targetY = Math.max(0, galleryTop - 6);
      const lenis = lenisRef.current;
      if (lenis) lenis.scrollTo(targetY, { immediate: true, force: true });
      else document.documentElement.scrollTop = targetY;
    };

    const atGalleryEntry = () => {
      const docEnd = document.documentElement.scrollHeight - window.innerHeight;
      return window.scrollY >= galleryTop - 4 || (docEnd > 0 && window.scrollY >= docEnd - 4);
    };

    const onScroll = () => {
      if (performance.now() < exitGuardUntil) return;
      if (!active && atGalleryEntry()) activate();
      else if (active && canExitUpward() && window.scrollY < galleryTop - 4) deactivate();
    };

    const onWheel = (event: WheelEvent) => {
      if (modalIsOpenRef.current) return;
      const deltaPixels =
        event.deltaY *
        (event.deltaMode === WheelEvent.DOM_DELTA_LINE
          ? 100 / 6
          : event.deltaMode === WheelEvent.DOM_DELTA_PAGE
            ? viewportHeight
            : 1);
      if (!active) {
        if (
          (deltaPixels > 0 || (!canExitUpward() && deltaPixels !== 0)) &&
          atGalleryEntry() &&
          performance.now() >= exitGuardUntil
        ) {
          event.preventDefault();
          event.stopImmediatePropagation();
          activate(deltaPixels * 0.9);
        }
        return;
      }
      if (canExitUpward() && deltaPixels < 0 && offset <= 24 && targetOffset <= 24) {
        releaseUpward();
        return;
      }
      event.preventDefault();
      event.stopImmediatePropagation();
      const nextTarget = targetOffset + deltaPixels * 0.9;
      targetOffset =
        canExitUpward() && deltaPixels < 0 && targetOffset > 0 && nextTarget < 0
          ? 0
          : nextTarget;
      wake();
    };

    const onTouchStart = (event: TouchEvent) => {
      if (!event.touches.length || modalIsOpenRef.current) return;
      lastTouchY = event.touches[0].clientY;
      if (atGalleryEntry() && performance.now() >= exitGuardUntil) activate();
    };

    const onTouchMove = (event: TouchEvent) => {
      if (!active || !event.touches.length || modalIsOpenRef.current) {
        return;
      }
      const nextY = event.touches[0].clientY;
      const deltaTouch = lastTouchY - nextY;
      lastTouchY = nextY;
      if (canExitUpward() && deltaTouch < 0 && offset <= 24 && targetOffset <= 24) {
        releaseUpward();
        window.scrollTo(0, Math.max(0, window.scrollY + deltaTouch));
        return;
      }
      event.preventDefault();
      const nextTarget = targetOffset + deltaTouch;
      targetOffset =
        canExitUpward() && deltaTouch < 0 && targetOffset > 0 && nextTarget < 0
          ? 0
          : nextTarget;
      wake();
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (
        !active ||
        modalIsOpenRef.current ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey
      ) {
        return;
      }
      if (
        event.target instanceof HTMLElement &&
        event.target.closest('button,a,input,textarea,select,[contenteditable="true"]')
      ) {
        return;
      }
      if (event.key === 'Home') {
        if (canExitUpward()) {
          releaseUpward();
        } else {
          if (frame) {
            cancelAnimationFrame(frame);
            frame = 0;
          }
          previousFrameTime = 0;
          offset = 0;
          targetOffset = 0;
          updateTilePositions();
          refreshGalleryPointerRef.current?.();
        }
        return;
      }
      const step = viewportHeight * 0.72;
      if (event.key === 'ArrowDown' || event.key === 'PageDown' || event.key === ' ') {
        targetOffset += step;
      } else if (event.key === 'ArrowUp' || event.key === 'PageUp') {
        if (canExitUpward() && offset <= 24 && targetOffset <= 24) {
          releaseUpward();
          return;
        }
        targetOffset = canExitUpward() ? Math.max(0, targetOffset - step) : targetOffset - step;
      } else {
        return;
      }
      event.preventDefault();
      wake();
    };

    const render = (time: number) => {
      frame = 0;
      if (!active) return;
      const elapsed = previousFrameTime ? Math.min((time - previousFrameTime) / 1000, 0.1) : 1 / 60;
      previousFrameTime = time;
      const difference = targetOffset - offset;
      const isMoving = Math.abs(difference) > 0.0001;
      // Match Lenis's time-based damping (lerp 0.1), independently of display refresh rate.
      if (isMoving) {
        const step = reduceMotionRef.current ? difference : difference * (1 - Math.exp(-6 * elapsed));
        offset += step;
        if (Math.abs(difference) < 0.08) offset = targetOffset;
        normalizeOffsets();
        updateTilePositions();
        const speedPerFrame = Math.abs(step) / Math.max(elapsed * 60, 0.25);
        // Pulse first so distortion rAF is armed, then mark redraw dirty (drawn ONCE per frame!)
        if (!reduceMotionRef.current && speedPerFrame > 0.35) {
          scrollDistortionRef.current?.pulse(speedPerFrame);
        }
        scrollDistortionRef.current?.redraw?.();
        // Skip pointer hit-testing & hover diffusion thrashing while fast-scrolling;
        // scrollDistortion.onSettled + final settle frame re-syncs pointer cleanly.
        if (Math.abs(targetOffset - offset) <= 14) {
          refreshGalleryPointerRef.current?.();
        }
        if (offset !== targetOffset) frame = requestAnimationFrame(render);
      }
    };

    if (returnSnap && returnSnap.homeScrollY > 0 && Math.abs(window.scrollY - returnSnap.homeScrollY) > 1) {
      window.scrollTo({ top: returnSnap.homeScrollY, left: 0, behavior: 'instant' });
    }
    measure();
    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(gallery);
    tiles.forEach((tile) => resizeObserver.observe(tile));
    window.addEventListener('resize', measure, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('wheel', onWheel, { capture: true, passive: false });
    window.addEventListener('touchstart', onTouchStart, { capture: true, passive: true });
    window.addEventListener('touchmove', onTouchMove, { capture: true, passive: false });
    window.addEventListener('keydown', onKeyDown, true);
    if (returnSnap && (returnSnap.homeGalleryOffset !== 0 || returnSnap.homeScrollY === 0 || atGalleryEntry())) {
      active = true;
      gallery.classList.add('is-loop-active');
      lenisRef.current?.stop();
      alignScrollToGallery();
    } else {
      onScroll();
    }

    return () => {
      if (frame) cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('wheel', onWheel, { capture: true });
      window.removeEventListener('touchstart', onTouchStart, { capture: true });
      window.removeEventListener('touchmove', onTouchMove, { capture: true });
      window.removeEventListener('keydown', onKeyDown, true);
      gallery.classList.remove('is-loop-active');
      galleryGeometryRef.current = null;
      if (!modalIsOpenRef.current) {
        lenisRef.current?.start();
      }
    };
  }, [
    mainRef,
    modalIsOpenRef,
    reduceMotionRef,
    lenisRef,
    scrollDistortionRef,
    refreshGalleryPointerRef,
    onGalleryMeasureRef,
    galleryGeometryRef,
  ]);
}
