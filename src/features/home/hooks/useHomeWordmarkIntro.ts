'use client';

import { useLayoutEffect, type RefObject } from 'react';

let sessionIntroPlayed = false;

export function hasPreloadedThisSession() {
  return sessionIntroPlayed;
}

type UseHomeWordmarkIntroOptions = {
  reduceMotion: boolean;
  skipIntro: boolean;
  studioRef: RefObject<HTMLHeadingElement | null>;
  studioWipeRef: RefObject<HTMLSpanElement | null>;
  vinhTienRef: RefObject<HTMLSpanElement | null>;
  vinhTienWipeRef: RefObject<HTMLSpanElement | null>;
  onZoomStart: () => void;
  onIntroComplete?: () => void;
};

/**
 * Animates the real resting `.hero-wordmark-front` ("vinhtien") and `.hero-wordmark-back` (".studio")
 * elements directly — zero duplicated/copied text nodes:
 *  1. Start centered slightly larger (scale 1.36 around the 50% horizontal seam).
 *  2. "vinhtien" flies in + wipes downward from top while ".studio" flies in + wipes upward from bottom.
 *  3. Brief editorial hold, then both zoom smoothly together down to resting scale(1) as gallery photos drop in.
 */
export function useHomeWordmarkIntro({
  reduceMotion,
  skipIntro,
  studioRef,
  studioWipeRef,
  vinhTienRef,
  vinhTienWipeRef,
  onZoomStart,
  onIntroComplete,
}: UseHomeWordmarkIntroOptions) {
  useLayoutEffect(() => {
    const html = document.documentElement;
    const studioEl = studioRef.current;
    const studioWipe = studioWipeRef.current;
    const vinhEl = vinhTienRef.current;
    const vinhWipe = vinhTienWipeRef.current;

    if (sessionIntroPlayed || skipIntro) {
      sessionIntroPlayed = true;
      html.classList.remove('is-wordmark-intro');
      onZoomStart();
      onIntroComplete?.();
      return;
    }

    if (reduceMotion || !studioEl || !studioWipe || !vinhEl || !vinhWipe) {
      sessionIntroPlayed = true;
      html.classList.remove('is-wordmark-intro');
      onZoomStart();
      onIntroComplete?.();
      return;
    }

    // Check Web Animations API availability
    if (typeof vinhWipe.animate !== 'function') {
      sessionIntroPlayed = true;
      html.classList.remove('is-wordmark-intro');
      onZoomStart();
      onIntroComplete?.();
      return;
    }

    html.classList.add('is-wordmark-intro');

    const startScale = 1.36;
    const wipeDurationMs = 920;
    const holdDurationMs = 170;
    const zoomDelayMs = wipeDurationMs + holdDurationMs;
    const zoomDurationMs = 700;
    const wipeEasing = 'cubic-bezier(0.16, 1, 0.3, 1)';
    const zoomEasing = 'cubic-bezier(0.65, 0, 0.35, 1)';

    // WAAPI `fill: 'both'` holds both halves at scale(1.36) around their shared 50% seam during wipe + hold
    const vinhWipeAnim = vinhWipe.animate(
      [
        { transform: 'translate3d(0, -68%, 0)', clipPath: 'inset(0% 0% 100% 0%)' },
        { transform: 'translate3d(0, 0%, 0)', clipPath: 'inset(0% 0% 0% 0%)' },
      ],
      { duration: wipeDurationMs, easing: wipeEasing, fill: 'both' }
    );

    const studioWipeAnim = studioWipe.animate(
      [
        { transform: 'translate3d(0, 68%, 0)', clipPath: 'inset(100% 0% 0% 0%)' },
        { transform: 'translate3d(0, 0%, 0)', clipPath: 'inset(0% 0% 0% 0%)' },
      ],
      { duration: wipeDurationMs, easing: wipeEasing, fill: 'both' }
    );

    const zoomTiming: KeyframeAnimationOptions = {
      duration: zoomDurationMs,
      delay: zoomDelayMs,
      easing: zoomEasing,
      fill: 'both',
    };

    const vinhZoomAnim = vinhEl.animate(
      [
        { transform: `translateY(-50%) scale(${startScale})` },
        { transform: 'translateY(-50%) scale(1)' },
      ],
      zoomTiming
    );

    const studioZoomAnim = studioEl.animate(
      [
        { transform: `translateY(-50%) scale(${startScale})` },
        { transform: 'translateY(-50%) scale(1)' },
      ],
      zoomTiming
    );

    let zoomStarted = false;
    let finished = false;
    const readyTimer = window.setTimeout(() => {
      if (zoomStarted) return;
      zoomStarted = true;
      sessionIntroPlayed = true;
      onZoomStart();
    }, zoomDelayMs);

    const clearInline = () => {
      vinhWipeAnim.cancel();
      studioWipeAnim.cancel();
      vinhZoomAnim.cancel();
      studioZoomAnim.cancel();
    };

    vinhZoomAnim.onfinish = () => {
      if (finished) return;
      finished = true;
      html.classList.remove('is-wordmark-intro');
      clearInline();
      onIntroComplete?.();
    };

    return () => {
      window.clearTimeout(readyTimer);
      vinhZoomAnim.onfinish = null;
      html.classList.remove('is-wordmark-intro');
      clearInline();
    };
  }, [
    reduceMotion,
    skipIntro,
    studioRef,
    studioWipeRef,
    vinhTienRef,
    vinhTienWipeRef,
    onZoomStart,
    onIntroComplete,
  ]);
}
