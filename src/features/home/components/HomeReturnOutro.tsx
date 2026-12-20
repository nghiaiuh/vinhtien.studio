'use client';

import { useLayoutEffect, useRef, useState, type MutableRefObject, type RefObject } from 'react';
import {
  consumeObjectsReturnSnapshot,
  type ObjectsReturnSnapshot,
} from '@/core/interaction/objects-entry-bridge';
import {
  computeCoverMorph,
  coverScale,
  formatBoxTransform,
  formatInnerTransform,
  parseFocalPosition,
} from '@/core/interaction/cover-morph';
import { useReducedMotion } from '@/core/interaction/useReducedMotion';

const KEYFRAME_STEPS = 24;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function solveCubicBezier(
  x1: number,
  y1: number,
  x2: number,
  y2: number
): (t: number) => number {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;

  const sampleX = (u: number) => ((ax * u + bx) * u + cx) * u;
  const sampleY = (u: number) => ((ay * u + by) * u + cy) * u;

  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0;
    let hi = 1;
    let u = x;
    for (let i = 0; i < 12; i++) {
      const midX = sampleX(u);
      if (Math.abs(midX - x) < 1e-4) break;
      if (midX < x) {
        lo = u;
      } else {
        hi = u;
      }
      u = (lo + hi) * 0.5;
    }
    return clamp(sampleY(u), 0, 1);
  };
}

const easeReturnFlip = solveCubicBezier(0.46, 0.0, 0.14, 1.0);

/**
 * Strictly matches a Home tile displaying the EXACT SAME image URL so the outro
 * never morphs one photograph into a different photograph.
 */
function findExactDestinationTile(
  root: HTMLElement,
  snap: ObjectsReturnSnapshot
): HTMLElement | null {
  const tiles = Array.from(root.querySelectorAll<HTMLElement>('.free-image[data-diffusion-src]'));
  if (!tiles.length) return null;

  const isReasonablyVisible = (tile: HTMLElement) => {
    const r = tile.getBoundingClientRect();
    return (
      r.width >= 40 &&
      r.height >= 40 &&
      r.bottom > 0 &&
      r.top < window.innerHeight &&
      r.right > 0 &&
      r.left < window.innerWidth
    );
  };

  if (snap.boxId) {
    const exact = tiles.find(
      (t) =>
        t.dataset.boxId === snap.boxId &&
        t.dataset.diffusionSrc === snap.imageSrc &&
        isReasonablyVisible(t)
    );
    if (exact) return exact;
  }

  if (snap.exhibitId) {
    const byExhibit = tiles.find(
      (t) =>
        t.dataset.exhibitId === snap.exhibitId &&
        t.dataset.diffusionSrc === snap.imageSrc &&
        isReasonablyVisible(t)
    );
    if (byExhibit) return byExhibit;
  }

  return (
    tiles.find(
      (t) => t.dataset.diffusionSrc === snap.imageSrc && isReasonablyVisible(t)
    ) ?? null
  );
}

export default function HomeReturnOutro({
  mainRef,
  onLayoutReadyRef,
  onComplete,
}: {
  mainRef: RefObject<HTMLElement | null>;
  onLayoutReadyRef: MutableRefObject<(() => void) | null>;
  onComplete?: () => void;
}) {
  const [snap] = useState<ObjectsReturnSnapshot | null>(() => consumeObjectsReturnSnapshot());
  const [done, setDone] = useState(!snap);
  const reduceMotion = useReducedMotion();
  const reduceMotionRef = useRef(reduceMotion);
  reduceMotionRef.current = reduceMotion;
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const boxRef = useRef<HTMLDivElement>(null);
  const inRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    if (!snap || done) return;
    const box = boxRef.current;
    const inner = inRef.current;
    const scrim = scrimRef.current;
    if (!box || !inner || !scrim) {
      setDone(true);
      onCompleteRef.current?.();
      return;
    }

    const src = snap.sourceRect;
    const baseW = Math.max(src.width, 1);
    const baseH = Math.max(src.height, 1);
    const srcCx = src.left + baseW * 0.5;
    const srcCy = src.top + baseH * 0.5;

    // Position the single box immediately at exact Objects rect so Frame 0 has zero flash
    box.style.left = `${src.left}px`;
    box.style.top = `${src.top}px`;
    box.style.width = `${baseW}px`;
    box.style.height = `${baseH}px`;
    scrim.style.opacity = String(snap.scrimOpacity);

    const imgEl = inner.querySelector<HTMLImageElement>('img');
    let cleanupFlight: (() => void) | null = null;
    let started = false;

    const finish = (destTile: HTMLElement | null) => {
      if (destTile) destTile.style.visibility = '';
      setDone(true);
      onCompleteRef.current?.();
    };

    // Runs synchronously right after Home's useVirtualGalleryLoop restores homeGalleryOffset
    const startFlight = () => {
      if (started) return;
      const root = mainRef.current ?? box.closest('main');
      if (!root) {
        finish(null);
        return;
      }
      started = true;

      const destTile = findExactDestinationTile(root, snap);
      if (!destTile) {
        // Different image not visible on Home -> GPU compositor fade-out in place (never morphs A -> B)
        const fade = box.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: reduceMotionRef.current ? 180 : 380,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'forwards',
        });
        fade.onfinish = () => finish(null);
        cleanupFlight = () => {
          fade.onfinish = null;
          fade.cancel();
        };
        return;
      }

      const destRect = destTile.getBoundingClientRect();
      const destCx = destRect.left + destRect.width * 0.5;
      const destCy = destRect.top + destRect.height * 0.5;
      const destSpan = destTile.querySelector<HTMLElement>(':scope > span');
      const destFocal = parseFocalPosition(
        destSpan ? getComputedStyle(destSpan).backgroundPosition : '50% 22%',
        { fx: 0.5, fy: 0.22 }
      );
      const srcFocal = snap.sourceFocal;

      const natW =
        imgEl?.naturalWidth ||
        snap.naturalWidth ||
        Number.parseFloat(destTile.dataset.naturalW ?? '') ||
        baseW;
      const natH =
        imgEl?.naturalHeight ||
        snap.naturalHeight ||
        Number.parseFloat(destTile.dataset.naturalH ?? '') ||
        baseH;

      // Size img once to full uncropped cover(baseW, baseH) so only `box` overflow:hidden clips it.
      // Combined with exact focal interpolation (50% -> 22%), Frame 0 matches Objects and Frame N matches Home pixel-for-pixel.
      const refScale = coverScale(baseW, baseH, natW, natH);
      if (imgEl && natW > 0 && natH > 0) {
        imgEl.style.width = `${(natW * refScale).toFixed(2)}px`;
        imgEl.style.height = `${(natH * refScale).toFixed(2)}px`;
        imgEl.style.objectFit = 'fill';
        imgEl.style.transform = 'translate(-50%, -50%)';
      }

      // Pre-sample exact cubic-bezier + cover + focal keyframes ONCE so WAAPI runs 100% off-main-thread
      const boxFrames: Keyframe[] = [];
      const innerFrames: Keyframe[] = [];
      const scrimFrames: Keyframe[] = [];
      const dx = destCx - srcCx;
      const dy = destCy - srcCy;

      for (let i = 0; i <= KEYFRAME_STEPS; i++) {
        const rawT = i / KEYFRAME_STEPS;
        const t = easeReturnFlip(rawT);
        const curW = lerp(baseW, destRect.width, t);
        const curH = lerp(baseH, destRect.height, t);
        const morph = computeCoverMorph({
          baseW,
          baseH,
          curW,
          curH,
          tx: lerp(0, dx, t),
          ty: lerp(0, dy, t),
          natW,
          natH,
          refScale,
          fx: lerp(srcFocal.fx, destFocal.fx, t),
          fy: lerp(srcFocal.fy, destFocal.fy, t),
          extraZoom: 1,
        });

        boxFrames.push({ offset: rawT, transform: formatBoxTransform(morph) });
        innerFrames.push({ offset: rawT, transform: formatInnerTransform(morph) });
        scrimFrames.push({ offset: rawT, opacity: lerp(snap.scrimOpacity, 0, t) });
      }

      // Hide real Home tile only while the single returning image flies into its exact slot
      destTile.style.visibility = 'hidden';

      const durationMs = reduceMotionRef.current ? 320 : 820;
      const timing: KeyframeAnimationOptions = {
        duration: durationMs,
        easing: 'linear',
        fill: 'forwards',
      };

      const boxAnim = box.animate(boxFrames, timing);
      const innerAnim = inner.animate(innerFrames, timing);
      const scrimAnim = scrim.animate(scrimFrames, timing);

      boxAnim.onfinish = () => finish(destTile);
      cleanupFlight = () => {
        boxAnim.onfinish = null;
        boxAnim.cancel();
        innerAnim.cancel();
        scrimAnim.cancel();
        destTile.style.visibility = '';
      };
    };

    onLayoutReadyRef.current = startFlight;
    if (mainRef.current) {
      startFlight();
    }

    return () => {
      if (onLayoutReadyRef.current === startFlight) {
        onLayoutReadyRef.current = null;
      }
      cleanupFlight?.();
    };
  }, [done, mainRef, onLayoutReadyRef, snap]);

  if (!snap || done) return null;

  return (
    <div ref={boxRef} className="home-return-flip" aria-hidden="true">
      <div ref={inRef} className="home-return-flip-in">
        <img
          src={snap.imageSrc}
          alt=""
          style={{ objectPosition: snap.objectPosition }}
          decoding="sync"
          draggable={false}
        />
      </div>
      <span ref={scrimRef} className="home-return-flip-scrim" />
    </div>
  );
}
