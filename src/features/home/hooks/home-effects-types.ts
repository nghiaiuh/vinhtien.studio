import type { MutableRefObject, RefObject } from 'react';
import type Lenis from 'lenis';
import type { createScrollDistortionRenderer } from '@/core/webgl/scroll-image-distortion';
import type { GalleryGeometryApi } from './useVirtualGalleryLoop';

export type UseHomeCanvasEffectsOptions = {
  ready: boolean;
  skipDropIn?: boolean;
  deferWebgl?: boolean;
  modalIsOpen: boolean;
  modalIsOpenRef: RefObject<boolean>;
  reduceMotion: boolean;
  mainRef: RefObject<HTMLElement | null>;
  cursorRef: RefObject<HTMLDivElement | null>;
  distortionCanvasRef: RefObject<HTMLCanvasElement | null>;
  lenisRef: MutableRefObject<Lenis | null>;
  scrollDistortionRef: MutableRefObject<ReturnType<typeof createScrollDistortionRenderer> | null>;
  refreshGalleryPointerRef: MutableRefObject<(() => void) | null>;
  clearCursorStateRef: MutableRefObject<(() => void) | null>;
  onGalleryMeasureRef: MutableRefObject<(() => void) | null>;
  galleryGeometryRef: RefObject<GalleryGeometryApi | null>;
};
