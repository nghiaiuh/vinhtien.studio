'use client';

import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import type Lenis from 'lenis';
import type { createScrollDistortionRenderer } from '@/core/webgl/scroll-image-distortion';
import { hasPendingReturnToHome } from '@/core/interaction/objects-entry-bridge';
import { useReducedMotion } from '@/core/interaction/useReducedMotion';
import {
  useHomeWordmarkIntro,
  hasPreloadedThisSession,
} from '@/features/home/hooks/useHomeWordmarkIntro';
import {
  useVirtualGalleryLoop,
  type GalleryGeometryApi,
} from '@/features/home/hooks/useVirtualGalleryLoop';
import { useHomeCanvasEffects } from '@/features/home/hooks/useHomeCanvasEffects';
import FilmstripOverlay from '@/features/detail/components/FilmstripOverlay';
import { useHomeFilmstripSession } from '@/features/home/hooks/useHomeFilmstripSession';
import FreeGallery from './FreeGallery';
import HomeCornerBar from './HomeCornerBar';
import HomeReturnOutro from './HomeReturnOutro';

export default function HomeExperience() {
  const [skipDropIn] = useState(() => hasPendingReturnToHome());
  const [ready, setReady] = useState(() => hasPreloadedThisSession() || skipDropIn);
  const [introActive, setIntroActive] = useState(() => !hasPreloadedThisSession() && !skipDropIn);
  const [outroActive, setOutroActive] = useState(skipDropIn);
  const handleOutroComplete = useCallback(() => setOutroActive(false), []);
  const handleIntroComplete = useCallback(() => setIntroActive(false), []);

  const reduceMotion = useReducedMotion();
  const reduceMotionRef = useRef(reduceMotion);
  reduceMotionRef.current = reduceMotion;

  const mainRef = useRef<HTMLElement>(null);
  const studioWordmarkRef = useRef<HTMLHeadingElement>(null);
  const studioWipeRef = useRef<HTMLSpanElement>(null);
  const vinhTienWordmarkRef = useRef<HTMLSpanElement>(null);
  const vinhTienWipeRef = useRef<HTMLSpanElement>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const cursorRef = useRef<HTMLDivElement | null>(null);
  const distortionCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const scrollDistortionRef = useRef<ReturnType<typeof createScrollDistortionRenderer> | null>(null);
  const refreshGalleryPointerRef = useRef<(() => void) | null>(null);
  const clearCursorStateRef = useRef<(() => void) | null>(null);
  const onGalleryMeasureRef = useRef<(() => void) | null>(null);
  const onReturnLayoutReadyRef = useRef<(() => void) | null>(null);
  const galleryGeometryRef = useRef<GalleryGeometryApi | null>(null);

  const { selectedWork, exitingViewer, viewerOriginRef, handleSelectFromGallery, handleCloseFromViewer } =
    useHomeFilmstripSession(mainRef, reduceMotionRef);
  const modalIsOpen = Boolean(selectedWork);
  const modalIsOpenRef = useRef(modalIsOpen);
  modalIsOpenRef.current = modalIsOpen;

  const handleIntroZoomStart = useCallback(() => setReady(true), []);

  useHomeWordmarkIntro({
    reduceMotion,
    skipIntro: skipDropIn,
    studioRef: studioWordmarkRef,
    studioWipeRef,
    vinhTienRef: vinhTienWordmarkRef,
    vinhTienWipeRef,
    onZoomStart: handleIntroZoomStart,
    onIntroComplete: handleIntroComplete,
  });


  useVirtualGalleryLoop({
    mainRef,
    modalIsOpenRef,
    reduceMotionRef,
    lenisRef,
    scrollDistortionRef,
    refreshGalleryPointerRef,
    onGalleryMeasureRef,
    galleryGeometryRef,
  });

  // Trigger HomeReturnOutro after useVirtualGalleryLoop has restored offset & measured tiles
  useLayoutEffect(() => {
    onReturnLayoutReadyRef.current?.();
  }, []);

  useHomeCanvasEffects({
    ready,
    skipDropIn,
    deferWebgl: outroActive || introActive,
    modalIsOpen,
    modalIsOpenRef,
    reduceMotion,
    mainRef,
    cursorRef,
    distortionCanvasRef,
    lenisRef,
    scrollDistortionRef,
    refreshGalleryPointerRef,
    clearCursorStateRef,
    onGalleryMeasureRef,
    galleryGeometryRef,
  });

  return (
    <main ref={mainRef} className={`home-experience${!ready ? ' is-preloading' : ''}`}>
      <div className="custom-cursor" ref={cursorRef} aria-hidden="true">
        <span className="custom-cursor__label" data-pointer-label />
        <span className="custom-cursor__shape">
          <i />
          <i />
        </span>
      </div>
      <canvas ref={distortionCanvasRef} className="scroll-image-distortion" aria-hidden="true" />

      <h1
        ref={studioWordmarkRef}
        className="hero-wordmark hero-wordmark-back"
        id="hero-title"
        aria-label="vinhtien.studio"
      >
        <span ref={studioWipeRef} className="hero-wordmark-wipe">
          .studio
        </span>
      </h1>
      <span ref={vinhTienWordmarkRef} className="hero-wordmark-front" aria-hidden="true">
        <span ref={vinhTienWipeRef} className="hero-wordmark-wipe">
          vinhtien
        </span>
      </span>

      <FreeGallery modalIsOpen={modalIsOpen} onSelectExhibit={handleSelectFromGallery} />
      <HomeCornerBar modalIsOpen={modalIsOpen} />
      <HomeReturnOutro
        mainRef={mainRef}
        onLayoutReadyRef={onReturnLayoutReadyRef}
        onComplete={handleOutroComplete}
      />

      {selectedWork && (
        <FilmstripOverlay
          exhibit={selectedWork.exhibit}
          initialImageSrc={selectedWork.imageSrc}
          exiting={exitingViewer}
          onRequestClose={handleCloseFromViewer}
          returnFocusRef={viewerOriginRef}
        />
      )}
    </main>
  );
}
