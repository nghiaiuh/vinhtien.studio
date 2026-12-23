'use client';

import { useEffect, useRef } from 'react';
import { createCursorDiffusionRenderer } from '@/core/webgl/stochastic-diffusion';
import {
  isGlobalCursorMorphing,
  setGalleryCursorState,
} from '@/core/interaction/menu-snap-cursor';
import { HOME_UI_BLOCKER_SELECTOR, isCoarsePointer } from '@/core/interaction/pointer-env';
import type { UseHomeCanvasEffectsOptions } from './home-effects-types';
import { nearbyGalleryImages } from './nearby-gallery-images';

type BoxRect = { left: number; top: number; width: number; height: number };

export function useHomePointerEffects({
  mainRef,
  modalIsOpenRef,
  reduceMotion,
  deferWebgl = false,
  galleryGeometryRef,
  refreshGalleryPointerRef,
  clearCursorStateRef,
}: UseHomeCanvasEffectsOptions) {
  const pointerPositionRef = useRef({ x: -1, y: -1, hasPointer: false });
  const diffusionRef = useRef<ReturnType<typeof createCursorDiffusionRenderer> | null>(null);

  // Defer cursor WebGL diffusion context + texture warm-up while the /objects -> / outro is flying.
  useEffect(() => {
    const root = mainRef.current;
    if (!root || deferWebgl || isCoarsePointer() || reduceMotion) return;

    const diffusion = createCursorDiffusionRenderer();
    diffusionRef.current = diffusion;
    diffusion?.warm(nearbyGalleryImages(root));

    return () => {
      if (diffusionRef.current === diffusion) diffusionRef.current = null;
      diffusion?.destroy();
    };
  }, [mainRef, deferWebgl, reduceMotion]);

  // Global pointer tracking + unified viewport hit-testing across Hero and FreeGallery.
  useEffect(() => {
    const root = mainRef.current;
    if (!root) return;

    if (isCoarsePointer() || reduceMotion) return;

    let uiBlockerRects: BoxRect[] = [];

    const measure = () => {
      uiBlockerRects = [...document.querySelectorAll<HTMLElement>(HOME_UI_BLOCKER_SELECTOR)]
        .map((el) => el.getBoundingClientRect())
        .filter((r) => r.width > 0 && r.height > 0)
        .map((r) => ({ left: r.left, top: r.top, width: r.width, height: r.height }));
    };
    measure();
    window.addEventListener('resize', measure, { passive: true });

    let activeTarget: HTMLElement | null = null;
    let scaledTarget: HTMLElement | null = null;
    let labelTarget: HTMLElement | null = null;
    let currentLabelText = '';
    let galleryCursorActive = false;
    let pointerFrame = 0;

    const clearHeavyTarget = (immediate = false) => {
      if (!activeTarget) return;
      scaledTarget = null;
      diffusionRef.current?.leave(immediate);
      activeTarget.style.removeProperty('--pointer-tilt-x');
      activeTarget.style.removeProperty('--pointer-tilt-y');
      activeTarget.classList.remove('cursor-hover', 'is-pointer-moved');
      activeTarget = null;
    };

    const hideCursorState = (immediate = false) => {
      if (galleryCursorActive) {
        galleryCursorActive = false;
        setGalleryCursorState(null);
      }
      labelTarget = null;
      currentLabelText = '';
      clearHeavyTarget(immediate);
    };
    clearCursorStateRef.current = () => hideCursorState(true);

    const hitsUiBlocker = (clientX: number, clientY: number) => {
      for (const r of uiBlockerRects) {
        if (
          clientX >= r.left &&
          clientX <= r.left + r.width &&
          clientY >= r.top &&
          clientY <= r.top + r.height
        ) {
          return true;
        }
      }
      return false;
    };

    const resolveTargetGeometry = (
      clientX: number,
      clientY: number
    ): {
      inGallery: boolean;
      target: HTMLElement | null;
      bounds: BoxRect | null;
    } => {
      if (hitsUiBlocker(clientX, clientY)) {
        return { inGallery: false, target: null, bounds: null };
      }

      const galleryGeo = galleryGeometryRef.current;
      const hitTile = galleryGeo?.hitTest(clientX, clientY);
      if (hitTile) {
        return {
          inGallery: true,
          target: hitTile.tile,
          bounds: {
            left: hitTile.left,
            top: hitTile.top,
            width: hitTile.width,
            height: hitTile.height,
          },
        };
      }

      return { inGallery: true, target: null, bounds: null };
    };

    const updatePointerAt = (clientX: number, clientY: number, fromPointerMove: boolean) => {
      if (modalIsOpenRef.current || !pointerPositionRef.current.hasPointer || isGlobalCursorMorphing()) {
        hideCursorState(true);
        return;
      }
      const { inGallery, target, bounds } = resolveTargetGeometry(clientX, clientY);
      if (!inGallery) {
        hideCursorState(false);
        return;
      }
      if (target !== labelTarget) {
        labelTarget = target;
        currentLabelText = target?.dataset.cursorLabel ?? '';
      }
      galleryCursorActive = true;
      setGalleryCursorState({ label: currentLabelText, x: clientX, y: clientY });

      if (target !== activeTarget) {
        clearHeavyTarget(false);
        if (galleryGeometryRef.current?.isFastScrolling()) {
          return;
        }
        activeTarget = target;
        if (activeTarget && bounds) {
          const initialUv =
            bounds.width && bounds.height
              ? {
                  x: (clientX - bounds.left) / bounds.width,
                  y: 1 - (clientY - bounds.top) / bounds.height,
                }
              : undefined;
          activeTarget.classList.add('cursor-hover');
          diffusionRef.current?.enter(activeTarget, bounds.width, bounds.height, initialUv);
        }
      } else if (fromPointerMove && activeTarget && bounds && scaledTarget !== activeTarget) {
        activeTarget.classList.add('is-pointer-moved');
        scaledTarget = activeTarget;
      }

      if (target && bounds && bounds.width && bounds.height) {
        diffusionRef.current?.move(target, clientX, clientY, bounds);
        if (scaledTarget === target && target.classList.contains('free-image')) {
          const px = (clientX - bounds.left) / bounds.width;
          const py = (clientY - bounds.top) / bounds.height;
          target.style.setProperty('--pointer-tilt-x', `${((px - 0.5) * 6.4).toFixed(2)}deg`);
          target.style.setProperty('--pointer-tilt-y', `${((0.5 - py) * 6.4).toFixed(2)}deg`);
        }
      }
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      pointerPositionRef.current = { x: event.clientX, y: event.clientY, hasPointer: true };
      if (!pointerFrame) {
        pointerFrame = window.requestAnimationFrame(() => {
          pointerFrame = 0;
          const { x, y, hasPointer } = pointerPositionRef.current;
          if (hasPointer) updatePointerAt(x, y, true);
        });
      }
    };

    const onDocumentLeave = () => {
      pointerPositionRef.current.hasPointer = false;
      hideCursorState(false);
    };

    refreshGalleryPointerRef.current = () => {
      const { x, y, hasPointer } = pointerPositionRef.current;
      if (hasPointer) updatePointerAt(x, y, false);
    };

    const onWindowScroll = () => {
      refreshGalleryPointerRef.current?.();
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('scroll', onWindowScroll, { passive: true });
    document.documentElement.addEventListener('mouseleave', onDocumentLeave);
    window.addEventListener('blur', onDocumentLeave);

    return () => {
      if (pointerFrame) window.cancelAnimationFrame(pointerFrame);
      window.removeEventListener('resize', measure);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', onWindowScroll);
      document.documentElement.removeEventListener('mouseleave', onDocumentLeave);
      window.removeEventListener('blur', onDocumentLeave);
      refreshGalleryPointerRef.current = null;
      clearCursorStateRef.current = null;
      hideCursorState(true);
    };
  }, [
    mainRef,
    modalIsOpenRef,
    reduceMotion,
    galleryGeometryRef,
    refreshGalleryPointerRef,
    clearCursorStateRef,
  ]);
}
