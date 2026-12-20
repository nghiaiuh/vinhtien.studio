'use client';

import { useEffect, type MutableRefObject, type RefObject } from 'react';
import gsap from 'gsap';
import Lenis from 'lenis';
import type { createScrollDistortionRenderer } from '@/core/webgl/scroll-image-distortion';
import type { GalleryGeometryApi } from './useVirtualGalleryLoop';

type Options = {
  reduceMotion: boolean;
  modalIsOpenRef: RefObject<boolean>;
  galleryGeometryRef: RefObject<GalleryGeometryApi | null>;
  lenisRef: MutableRefObject<Lenis | null>;
  refreshGalleryPointerRef: MutableRefObject<(() => void) | null>;
  scrollDistortionRef: MutableRefObject<ReturnType<typeof createScrollDistortionRenderer> | null>;
};

export function useHomeScroll({
  reduceMotion, modalIsOpenRef, galleryGeometryRef, lenisRef,
  refreshGalleryPointerRef, scrollDistortionRef,
}: Options) {
  useEffect(() => {
    const lenis = reduceMotion
      ? null
      : new Lenis({ autoRaf: false, smoothWheel: true, lerp: 0.1, wheelMultiplier: 0.9 });
    lenisRef.current = lenis;
    if (modalIsOpenRef.current || galleryGeometryRef.current?.isActive()) lenis?.stop();
    let tick: ((time: number) => void) | undefined;
    if (lenis) {
      lenis.on('scroll', () => {
        refreshGalleryPointerRef.current?.();
        if (Math.abs(lenis.velocity) > 0.45) {
          scrollDistortionRef.current?.pulse(Math.abs(lenis.velocity));
        }
      });
      tick = (time) => lenis.raf(time * 1000);
      gsap.ticker.add(tick);
    }
    return () => {
      if (tick) gsap.ticker.remove(tick);
      lenis?.destroy();
      if (lenisRef.current === lenis) lenisRef.current = null;
    };
  }, [lenisRef, refreshGalleryPointerRef, scrollDistortionRef, reduceMotion, modalIsOpenRef, galleryGeometryRef]);
}
