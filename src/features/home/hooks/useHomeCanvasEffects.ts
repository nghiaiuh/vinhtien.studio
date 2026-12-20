'use client';

import { useEffect, useLayoutEffect } from 'react';
import type { UseHomeCanvasEffectsOptions } from './home-effects-types';
import { animateGalleryDropIn } from './gallery-drop-transitions';
import { useHomePointerEffects } from './useHomePointerEffects';
import { useHomeScrollDistortion } from './useHomeScrollDistortion';
import { useHomeScroll } from './useHomeScroll';

export function useHomeCanvasEffects(options: UseHomeCanvasEffectsOptions) {
  const {
    ready, skipDropIn = false, modalIsOpen, modalIsOpenRef, reduceMotion, mainRef, lenisRef,
    scrollDistortionRef, refreshGalleryPointerRef, clearCursorStateRef, galleryGeometryRef,
  } = options;

  useLayoutEffect(() => {
    const homeWindow = window as Window & { __homeReloadTop?: boolean };
    if (homeWindow.__homeReloadTop) {
      delete homeWindow.__homeReloadTop;
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }, []);

  useHomeScroll({
    reduceMotion, modalIsOpenRef, galleryGeometryRef, lenisRef,
    refreshGalleryPointerRef, scrollDistortionRef,
  });

  // Hero mosaic vertical drop-in entrance after wordmark intro begins zooming down.
  // useLayoutEffect attaches WAAPI `opacity: 0` BEFORE browser paint so images never flash for 1 frame.
  useLayoutEffect(() => {
    const root = mainRef.current;
    if (!ready || !root || skipDropIn) return;
    return animateGalleryDropIn(root, {
      selector: '.opening-image',
      reduceMotion,
      includeWordmarks: false,
    });
  }, [ready, skipDropIn, mainRef, reduceMotion]);

  useHomePointerEffects(options);
  useHomeScrollDistortion(options);

  // Lock page scroll & pause Lenis/distortion while a modal overlay is open.
  useEffect(() => {
    if (!modalIsOpen) return;
    scrollDistortionRef.current?.reset();
    clearCursorStateRef.current?.();
    lenisRef.current?.stop();
    return () => {
      if (!galleryGeometryRef.current?.isActive()) lenisRef.current?.start();
    };
  }, [modalIsOpen, lenisRef, scrollDistortionRef, clearCursorStateRef, galleryGeometryRef]);
}
