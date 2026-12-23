'use client';

import { useCallback, useEffect, useRef, type RefObject } from 'react';
import gsap from 'gsap';
import type { ObjectsSubcategory } from '@/features/objects/config/objects-categories';

const SPRING_SNAP_OMEGA = 7;
const SPRING_DRAG_OMEGA = 16;
const WHEEL_DIVISOR = 220;
const SNAP_DELAY_MS = 140;
const VISIBLE_SLOTS = 4;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

type UseSubcategoryWheelOptions = {
  subcategories: ObjectsSubcategory[];
  activeSubId: string;
  leftPanelRef: RefObject<HTMLElement | null>;
  galleryOpen: boolean;
  galleryExiting: boolean;
  reduceMotion: boolean;
};

/**
 * Spring-damped 4-slot scrollable menu (bounded, no loop).
 * Scrolling glides the visible 4-row window without changing active selection;
 * clicking a row selects it and nudges the window if it sat on a dimmed edge.
 */
export function useSubcategoryWheel({
  subcategories,
  activeSubId,
  leftPanelRef,
  galleryOpen,
  galleryExiting,
  reduceMotion,
}: UseSubcategoryWheelOptions) {
  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const springRef = useRef({ pos: 0, target: 0, vel: 0, snapping: true });
  const snapTimerRef = useRef<number | null>(null);
  const tickerActiveRef = useRef(false);
  const count = subcategories.length;

  const subcategoriesRef = useRef(subcategories);
  subcategoriesRef.current = subcategories;
  const reduceMotionRef = useRef(reduceMotion);
  reduceMotionRef.current = reduceMotion;

  const applyWheelLayout = useCallback(() => {
    const n = subcategoriesRef.current.length;
    if (n === 0) return;

    const visibleCount = Math.min(n, VISIBLE_SLOTS);
    const maxWin = Math.max(0, n - VISIBLE_SLOTS);
    const winStart = clamp(springRef.current.pos, 0, maxWin);
    const canScrollBefore = maxWin > 0 ? clamp(winStart, 0, 1) : 0;
    const canScrollAfter = maxWin > 0 ? clamp(maxWin - winStart, 0, 1) : 0;
    const centerOffset = (visibleCount - 1) * 0.5;

    const vh = typeof window !== 'undefined' ? window.innerHeight : 900;
    const rowPitch = clamp(Math.round(vh * 0.076), 54, 72);

    for (let i = 0; i < n; i++) {
      const slot = slotRefs.current[i];
      if (!slot) continue;

      const slotIndex = i - winStart;
      const outside =
        slotIndex < 0 ? -slotIndex : slotIndex > visibleCount - 1 ? slotIndex - (visibleCount - 1) : 0;
      const windowVis = outside <= 0 ? 1 : clamp(1 - outside / 0.45, 0, 1);

      // Dim edge rows ONLY in directions that still have hidden items to scroll to
      const edgeBefore = slotIndex < 1 ? clamp(1 - slotIndex, 0, 1) * canScrollBefore : 0;
      const edgeAfter =
        slotIndex > visibleCount - 2
          ? clamp(slotIndex - (visibleCount - 2), 0, 1) * canScrollAfter
          : 0;
      const clearWeight = 1 - Math.max(edgeBefore, edgeAfter);

      const opacity = windowVis * lerp(0.4, 1, clearWeight);
      const scale = lerp(0.88, 1, clearWeight);
      const yPx = (slotIndex - centerOffset) * rowPitch;
      const interactive = windowVis > 0.25;

      slot.style.transform = `translate3d(0px, calc(-50% + ${yPx.toFixed(2)}px), 0px) scale(${scale.toFixed(4)})`;
      slot.style.opacity = opacity.toFixed(3);
      slot.style.visibility = opacity > 0.005 ? 'visible' : 'hidden';
      slot.style.pointerEvents = interactive ? 'auto' : 'none';
      slot.style.zIndex = String(Math.round((2 - Math.min(2, outside)) * 10 + clearWeight * 5));
    }
  }, []);

  const wakeTickerRef = useRef<() => void>(() => {});

  // Critically damped spring ticker bounded strictly to window [0, maxWin]
  useEffect(() => {
    if (!galleryOpen) {
      springRef.current = { pos: 0, target: 0, vel: 0, snapping: true };
      return;
    }

    const tick = (_time: number, deltaMs: number) => {
      const sp = springRef.current;
      const dt = Math.min(Math.max(deltaMs, 1), 50) / 1000;

      if (reduceMotionRef.current) {
        sp.pos = sp.target;
        sp.vel = 0;
        applyWheelLayout();
        tickerActiveRef.current = false;
        gsap.ticker.remove(tick);
        return;
      }

      const omega = sp.snapping ? SPRING_SNAP_OMEGA : SPRING_DRAG_OMEGA;
      const diff = sp.pos - sp.target;
      const vel = sp.vel;
      const exp = Math.exp(-omega * dt);
      const nextDiff = (diff + (vel + omega * diff) * dt) * exp;
      const nextVel = (vel - (vel + omega * diff) * omega * dt) * exp;

      if (sp.snapping && Math.abs(nextDiff) < 0.0008 && Math.abs(nextVel) < 0.004) {
        sp.pos = sp.target;
        sp.vel = 0;
        applyWheelLayout();
        tickerActiveRef.current = false;
        gsap.ticker.remove(tick);
        return;
      }

      sp.pos = sp.target + nextDiff;
      sp.vel = nextVel;
      applyWheelLayout();
    };

    const wake = () => {
      if (tickerActiveRef.current) return;
      tickerActiveRef.current = true;
      gsap.ticker.add(tick);
    };
    wakeTickerRef.current = wake;
    applyWheelLayout();

    const onResize = () => applyWheelLayout();
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      window.removeEventListener('resize', onResize);
      if (tickerActiveRef.current) {
        tickerActiveRef.current = false;
        gsap.ticker.remove(tick);
      }
    };
  }, [galleryOpen, count, applyWheelLayout]);

  // If user clicks an item sitting on a dimmed edge, nudge window so it lands in a clear slot
  useEffect(() => {
    if (!galleryOpen) return;
    const n = subcategories.length;
    const maxWin = Math.max(0, n - VISIBLE_SLOTS);
    if (maxWin === 0) {
      springRef.current.target = 0;
      applyWheelLayout();
      return;
    }

    const idx = clamp(
      subcategories.findIndex((s) => s.id === activeSubId),
      0,
      n - 1
    );
    const sp = springRef.current;
    let nextWin = sp.target;
    if (idx === 0) {
      nextWin = 0;
    } else if (idx === n - 1) {
      nextWin = maxWin;
    } else {
      const minClearWin = clamp(idx - (VISIBLE_SLOTS - 2), 0, maxWin);
      const maxClearWin = clamp(idx - 1, 0, maxWin);
      nextWin = clamp(sp.target, minClearWin, maxClearWin);
    }

    if (Math.abs(nextWin - sp.target) > 0.01) {
      sp.target = nextWin;
      sp.snapping = true;
      if (reduceMotionRef.current) {
        sp.pos = nextWin;
        sp.vel = 0;
      }
      wakeTickerRef.current();
    }
    applyWheelLayout();
  }, [galleryOpen, activeSubId, subcategories, applyWheelLayout]);

  // Scroll slides the 4-item window ONLY (does not switch activeSubId mid-scroll)
  useEffect(() => {
    const panel = leftPanelRef.current;
    const maxWin = Math.max(0, count - VISIBLE_SLOTS);
    if (!panel || !galleryOpen || galleryExiting || maxWin <= 0) return;

    const scheduleSnap = () => {
      if (snapTimerRef.current !== null) {
        window.clearTimeout(snapTimerRef.current);
      }
      snapTimerRef.current = window.setTimeout(() => {
        snapTimerRef.current = null;
        const nMax = Math.max(0, subcategoriesRef.current.length - VISIBLE_SLOTS);
        const sp = springRef.current;
        sp.snapping = true;
        sp.target = clamp(Math.round(sp.target), 0, nMax);
        wakeTickerRef.current();
      }, SNAP_DELAY_MS);
    };

    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      event.stopPropagation();
      const deltaY = event.deltaMode === 1 ? event.deltaY * 40 : event.deltaY;
      if (Math.abs(deltaY) < 0.1) return;

      const nMax = Math.max(0, subcategoriesRef.current.length - VISIBLE_SLOTS);
      const wheelDeltaY = (event as WheelEvent & { wheelDeltaY?: number }).wheelDeltaY;
      const isNotched =
        event.deltaMode === 1 ||
        (Number.isInteger(event.deltaY) &&
          Math.abs(event.deltaY) >= 50 &&
          Boolean(wheelDeltaY) &&
          wheelDeltaY! % 120 === 0);

      const sp = springRef.current;
      if (isNotched) {
        if (snapTimerRef.current !== null) {
          window.clearTimeout(snapTimerRef.current);
          snapTimerRef.current = null;
        }
        sp.snapping = true;
        sp.target = clamp(Math.round(sp.target) + Math.sign(deltaY), 0, nMax);
        wakeTickerRef.current();
        return;
      }

      sp.snapping = false;
      sp.target = clamp(sp.target + deltaY / WHEEL_DIVISOR, 0, nMax);
      scheduleSnap();
      wakeTickerRef.current();
    };

    panel.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      panel.removeEventListener('wheel', onWheel);
      if (snapTimerRef.current !== null) {
        window.clearTimeout(snapTimerRef.current);
        snapTimerRef.current = null;
      }
    };
  }, [leftPanelRef, galleryOpen, galleryExiting, count]);

  const setSlotRef = useCallback(
    (index: number) => (el: HTMLDivElement | null) => {
      slotRefs.current[index] = el;
    },
    []
  );

  return { setSlotRef };
}
