'use client';

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import type { Exhibit } from '@/foundation/works-data';
import { animateGalleryDropIn, animateGalleryDropOut, cancelGalleryDrops } from './gallery-drop-transitions';
import { useHomeFilmstripHistory } from './useHomeFilmstripHistory';

type SelectedWork = { exhibit: Exhibit; imageSrc: string };

export function useHomeFilmstripSession(mainRef: RefObject<HTMLElement | null>, reduceMotionRef: RefObject<boolean>) {
  const [selectedWork, setSelectedWork] = useState<SelectedWork | null>(null);
  const [exitingViewer, setExitingViewer] = useState(false);
  const closeTimerRef = useRef<number | null>(null);
  const openTimerRef = useRef<number | null>(null);
  const returnFrameRef = useRef<number | null>(null);
  const viewerOriginRef = useRef<HTMLElement | null>(null);

  const clearPendingTimers = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (returnFrameRef.current !== null) {
      window.cancelAnimationFrame(returnFrameRef.current);
      returnFrameRef.current = null;
    }
  }, []);

  const animateHomeExit = useCallback((clickedSrc: string) => {
    const root = mainRef.current;
    if (!root) return;
    animateGalleryDropOut(root, {
      clickedSrc,
      reduceMotion: reduceMotionRef.current,
    });
  }, []);

  const animateHomeReturn = useCallback(() => {
    const root = mainRef.current;
    if (!root) return;
    animateGalleryDropIn(root, {
      selector: '.free-image',
      reduceMotion: reduceMotionRef.current,
    });
  }, []);

  const handleSelectExhibit = useCallback(
    (exhibit: Exhibit, imageSrc: string, explicitOrigin?: HTMLElement | null) => {
      if (explicitOrigin !== undefined) {
        viewerOriginRef.current = explicitOrigin;
      } else if (document.activeElement instanceof HTMLElement && document.activeElement.closest('.free-gallery')) {
        viewerOriginRef.current = document.activeElement;
      }
      clearPendingTimers();
      setExitingViewer(false);
      document.documentElement.classList.add('has-filmstrip-open');
      animateHomeExit(imageSrc);

      const leadMs = reduceMotionRef.current ? 0 : 300;
      openTimerRef.current = window.setTimeout(() => {
        openTimerRef.current = null;
        setSelectedWork({ exhibit, imageSrc });
      }, leadMs);
    },
    [animateHomeExit, clearPendingTimers]
  );

  const finishClose = useCallback(() => {
    setSelectedWork(null);
    setExitingViewer(false);
    document.documentElement.classList.remove('has-filmstrip-open');
    returnFrameRef.current = window.requestAnimationFrame(() => {
      returnFrameRef.current = null;
      animateHomeReturn();
    });
  }, [animateHomeReturn]);

  const handleRequestClose = useCallback(() => {
    clearPendingTimers();
    if (!selectedWork) {
      document.documentElement.classList.remove('has-filmstrip-open');
      animateHomeReturn();
      return;
    }

    if (reduceMotionRef.current) {
      finishClose();
      return;
    }

    setExitingViewer(true);
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      finishClose();
    }, 740);
  }, [animateHomeReturn, clearPendingTimers, finishClose, selectedWork]);

  const history = useHomeFilmstripHistory(handleSelectExhibit, handleRequestClose);

  const handleSelectFromGallery = useCallback((exhibit: Exhibit, imageSrc: string, origin: HTMLButtonElement) => {
    history.push(exhibit, imageSrc);
    handleSelectExhibit(exhibit, imageSrc, origin);
  }, [handleSelectExhibit, history]);

  const handleCloseFromViewer = useCallback(() => {
    history.clear();
    handleRequestClose();
  }, [handleRequestClose, history]);

  useEffect(() => {
    const root = mainRef.current;
    return () => {
      clearPendingTimers();
      if (root) cancelGalleryDrops(root);
      document.documentElement.classList.remove('has-filmstrip-open');
    };
  }, [clearPendingTimers, mainRef]);


  return { selectedWork, exitingViewer, viewerOriginRef, handleSelectFromGallery, handleCloseFromViewer };
}
