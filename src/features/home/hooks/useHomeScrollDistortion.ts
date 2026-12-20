'use client';

import { useEffect } from 'react';
import { createScrollDistortionRenderer } from '@/core/webgl/scroll-image-distortion';
import type { UseHomeCanvasEffectsOptions } from './home-effects-types';
import { nearbyGalleryImages } from './nearby-gallery-images';

export function useHomeScrollDistortion({ ready, deferWebgl = false, mainRef, distortionCanvasRef, scrollDistortionRef,
  onGalleryMeasureRef, galleryGeometryRef, refreshGalleryPointerRef, reduceMotion }: UseHomeCanvasEffectsOptions) {
  // WebGL orbital scroll-distortion renderer (deferred until outro completes so return flight stays 60fps).
  useEffect(() => {
    const root = mainRef.current;
    const canvas = distortionCanvasRef.current;
    if (
      !ready ||
      deferWebgl ||
      !root ||
      !canvas ||
      reduceMotion
    ) {
      return;
    }

    const renderer = createScrollDistortionRenderer(canvas, () => {
      refreshGalleryPointerRef.current?.();
    });
    if (!renderer) return;
    scrollDistortionRef.current = renderer;

    const syncDistortionItems = () => {
      renderer.setItems(galleryGeometryRef.current?.getDistortionItems() ?? []);
    };
    syncDistortionItems();
    onGalleryMeasureRef.current = syncDistortionItems;
    renderer.warm(nearbyGalleryImages(root));
    window.addEventListener('resize', syncDistortionItems, { passive: true });

    return () => {
      onGalleryMeasureRef.current = null;
      window.removeEventListener('resize', syncDistortionItems);
      if (scrollDistortionRef.current === renderer) scrollDistortionRef.current = null;
      renderer.destroy();
    };
  }, [ready, deferWebgl, mainRef, distortionCanvasRef, scrollDistortionRef, onGalleryMeasureRef, galleryGeometryRef, refreshGalleryPointerRef, reduceMotion]);

}
