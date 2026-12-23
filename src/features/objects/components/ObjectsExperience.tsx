'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import gsap from 'gsap';
import Lenis from 'lenis';
import {
  consumeObjectsEntrySnapshot,
  type ObjectsCategoryId,
} from '@/core/interaction/objects-entry-bridge';
import {
  computeCoverMorph,
  coverScale,
  formatBoxTransform,
  formatInnerTransform,
} from '@/core/interaction/cover-morph';
import { useI18n } from '@/core/i18n/I18nProvider';
import { useReducedMotion } from '@/core/interaction/useReducedMotion';
import ObjectsGalleryGrid from '@/features/objects/components/ObjectsGalleryGrid';
import { useSubcategoryWheel } from '@/features/objects/hooks/useSubcategoryWheel';
import {
  getObjectsCategoryIndex,
  OBJECTS_CATEGORIES,
} from '@/features/objects/config/objects-categories';

const CATEGORY_COUNT = OBJECTS_CATEGORIES.length;

// Exact quynh.moe showcase metrics & spring constants
const BASE_THUMB_W = 160;
const BASE_THUMB_H = 178;
const BASE_HERO_W = 480;
const BASE_HERO_H = 534;
const BASE_PITCH = 218;
const BASE_GAP = 40;
const BASE_BIG_GAP = 60;
const BASE_RETREAD_SCALE = 1.2; // rw = bw * 1.2
const SCROLL_IMG_ZOOM = 1.4; // Wa = 1.4 optical lens zoom while scrolling
const TICK_COUNT = 15;
const TICK_HALF = Math.floor(TICK_COUNT / 2);
const TICK_STEP_PX = 10;
const TICKS_PER_SLIDE_PX = TICK_STEP_PX * 3; // U0 = 30
const TICK_FULL_W = 36;
const WHEEL_DIVISOR = 420; // Ya = 420
const SNAP_DELAY_MS = 140; // Ua = 140
const RETREAT_IDLE_MS = 160; // Qa = 160
const RETREAT_IN_DUR = 0.8; // za = 0.8 power3.out
const RETREAT_OUT_DUR = 0.8; // Ga = 0.8 power3.inOut
const SPRING_SNAP_OMEGA = 7; // Xa = 7
const SPRING_DRAG_OMEGA = 16;
const DRAG_DIVISOR = 360;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function wrapPos(v: number, n: number): number {
  return ((v % n) + n) % n;
}

function wrapSigned(delta: number, n: number): number {
  return wrapPos(delta + n * 0.5, n) - n * 0.5;
}

function piecewiseLinear(x: number, pts: readonly (readonly [number, number])[]): number {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (x <= pts[i][0]) {
      const [x0, y0] = pts[i - 1];
      const [x1, y1] = pts[i];
      return lerp(y0, y1, (x - x0) / (x1 - x0));
    }
  }
  return pts[pts.length - 1][1];
}

/** Evaluates a cubic-bezier(x1, y1, x2, y2) curve monotonically at progress t in [0, 1]. */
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

// Asymmetric Awwwards curves for the custom Home -> Objects Intro sequence
const easeAwwwardsFlip = solveCubicBezier(0.5, 0.0, 0.16, 1.0);
const easeAwwwardsExpand = solveCubicBezier(0.48, 0.0, 0.12, 1.0);
const easeNeighborMorph = solveCubicBezier(0.42, 0.0, 0.16, 1.0);

/** Ensures child image keeps exact 1:1 cover proportions inside any scaled slide viewport. */
function aspectCompensation(sx: number, sy: number): [number, number] {
  const safeSx = Math.max(sx, 0.001);
  const safeSy = Math.max(sy, 0.001);
  const compX = safeSx < safeSy ? safeSy / safeSx : 1;
  const compY = safeSy < safeSx ? safeSx / safeSy : 1;
  return [compX, compY];
}

/** Exact quynh.moe `_1` aspect-safe transform helper for pixel-sized slides (w, h, y). */
function applyQuynhSlideTransform(
  slideEl: HTMLDivElement | null,
  inEl: HTMLDivElement | null,
  imgEl: HTMLImageElement | null,
  panelW: number,
  panelH: number,
  w: number,
  h: number,
  y: number,
  imgZoom: number
) {
  const ratio = w / Math.max(h, 1);
  const coverW = Math.min(panelW, panelH * ratio);
  const scaleFactor = w / Math.max(coverW, 0.001);
  const sx = w / panelW;
  const sy = h / panelH;

  if (slideEl) {
    slideEl.style.transform = `translate3d(0px, ${y.toFixed(2)}px, 0px) scale(${sx.toFixed(5)}, ${sy.toFixed(5)})`;
  }
  if (inEl) {
    inEl.style.transform = `scale(${(scaleFactor / Math.max(sx, 0.001)).toFixed(5)}, ${(scaleFactor / Math.max(sy, 0.001)).toFixed(5)})`;
  }
  if (imgEl) {
    imgEl.style.transform = `scale(${imgZoom.toFixed(5)})`;
  }
}

type FlipFlightState = {
  index: number;
  srcCx: number;
  srcCy: number;
  srcW: number;
  srcH: number;
  srcFx: number;
  srcFy: number;
  natW: number;
  natH: number;
  elapsed: number;
  duration: number;
};

/** Clears inline uncropped sizing once Intro finishes so Phase 3 CSS cover takes over seamlessly. */
function clearUncroppedImgStyle(imgEl: HTMLImageElement | null) {
  if (!imgEl) return;
  imgEl.style.left = '';
  imgEl.style.top = '';
  imgEl.style.right = '';
  imgEl.style.bottom = '';
  imgEl.style.width = '';
  imgEl.style.height = '';
  imgEl.style.maxWidth = '';
  imgEl.style.maxHeight = '';
  imgEl.style.objectFit = '';
}

type SpringState = {
  pos: number;
  target: number;
  vel: number;
  snapping: boolean;
};

export type ObjectsExperienceProps = {
  initialCategoryId?: ObjectsCategoryId;
};

export default function ObjectsExperience({ initialCategoryId }: ObjectsExperienceProps = {}) {
  const reduceMotion = useReducedMotion();
  const { t } = useI18n();
  const reduceMotionRef = useRef(reduceMotion);
  reduceMotionRef.current = reduceMotion;

  const [entrySnap] = useState(() => (initialCategoryId ? null : consumeObjectsEntrySnapshot()));
  const initialStartIndex = initialCategoryId
    ? getObjectsCategoryIndex(initialCategoryId)
    : entrySnap
      ? getObjectsCategoryIndex(entrySnap.categoryId)
      : 0;

  const [activeIndex, setActiveIndex] = useState(initialStartIndex);
  const [leftIndex, setLeftIndex] = useState(initialStartIndex);
  const [leftTextPhase, setLeftTextPhase] = useState<'idle' | 'outro' | 'intro'>('idle');
  const leftTextPhaseRef = useRef<'idle' | 'outro' | 'intro'>('idle');
  leftTextPhaseRef.current = leftTextPhase;
  const [heroOverrides] = useState<Partial<Record<ObjectsCategoryId, string>>>(() =>
    entrySnap ? { [entrySnap.categoryId]: entrySnap.imageSrc } : {}
  );
  const [introReady, setIntroReady] = useState(Boolean(initialCategoryId));
  const [leftRevealed, setLeftRevealed] = useState(Boolean(initialCategoryId));
  const [wipeDone, setWipeDone] = useState(Boolean(initialCategoryId));
  const [isFlippingUi, setIsFlippingUi] = useState(Boolean(entrySnap));
  const [galleryOpen, setGalleryOpen] = useState(Boolean(initialCategoryId));
  const [galleryExiting, setGalleryExiting] = useState(false);
  const [activeSubId, setActiveSubId] = useState('all');

  const rootRef = useRef<HTMLElement>(null);
  const leftPanelRef = useRef<HTMLElement>(null);
  const rightPanelRef = useRef<HTMLDivElement>(null);
  const galleryScrollRef = useRef<HTMLDivElement>(null);
  const galleryContentRef = useRef<HTMLDivElement>(null);
  const galleryLenisRef = useRef<Lenis | null>(null);
  const galleryExitTimerRef = useRef<number | null>(null);
  const closeCollectionRef = useRef<() => void>(() => {});
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const slideInRefs = useRef<(HTMLDivElement | null)[]>([]);
  const slideImgRefs = useRef<(HTMLImageElement | null)[]>([]);
  const slideScrimRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const infoRef = useRef<HTMLDivElement>(null);
  const catItemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const nameItemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const tickRefs = useRef<(HTMLDivElement | null)[]>([]);
  const isCompactRef = useRef(false);
  const wakeTickerRef = useRef<(() => void) | null>(null);
  const sortedItemsRef = useRef(
    OBJECTS_CATEGORIES.map((_, i) => ({ i, d: 0, b: 0, w: 0, h: 0, y: 0 }))
  );

  // Critically damped spring state (quynh.moe M)
  const springRef = useRef<SpringState>({
    pos: initialStartIndex,
    target: initialStartIndex,
    vel: 0,
    snapping: false,
  });
  // Dynamic retreat envelope (quynh.moe Y): 0 = fullwidth rest, 1 = scrolled compact layout
  const retreatRef = useRef({ r: 0, want: 0 });
  const prevPosRef = useRef(initialStartIndex);
  const lastWheelAtRef = useRef(0);
  const lastMoveAtRef = useRef(0);
  const snapTimerRef = useRef<number | null>(null);

  // Intro-only choreography refs (Home FLIP -> compact vertical stack -> fullwidth expand)
  const introSequenceActiveRef = useRef(!initialCategoryId);
  const introRevealedRef = useRef(Boolean(initialCategoryId));
  const expandClockRef = useRef(initialCategoryId ? 1 : 0);
  const expandProgressRef = useRef(initialCategoryId ? 1 : 0);
  const flipStateRef = useRef<FlipFlightState | null>(null);
  const neighborRevealRef = useRef(initialCategoryId ? 1 : 0);
  const neighborClockRef = useRef(initialCategoryId ? 1 : 0);
  const expandDelayUntilRef = useRef(0);
  const introHeroMetaRef = useRef<{ index: number; natW: number; natH: number } | null>(null);

  const lastActiveIdxRef = useRef(initialStartIndex);
  const leftRevealedRef = useRef(Boolean(initialCategoryId));
  const panelSizeRef = useRef({ w: 823, h: 884, cx: 1020, cy: 450 });
  const pointerStateRef = useRef<{
    id: number;
    y0: number;
    y: number;
    t: number;
    v: number;
    moved: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);
  const galleryModeRef = useRef(false);
  galleryModeRef.current = galleryOpen;

  const activeCategory = OBJECTS_CATEGORIES[activeIndex] ?? OBJECTS_CATEGORIES[0];
  const leftCategory = OBJECTS_CATEGORIES[leftIndex] ?? activeCategory;
  const activeCatMsg = t.objects.categories[activeCategory.id];
  const leftCatMsg = t.objects.categories[leftCategory.id];
  const activeSubcategory =
    activeCategory.subcategories.find((sub) => sub.id === activeSubId) ??
    activeCategory.subcategories[0];

  useEffect(() => {
    const titleLabel = galleryOpen ? activeCatMsg.title : t.meta.pageTitles.objects;
    document.title = `${titleLabel} — ${t.meta.routeSuffix}`;
  }, [activeCatMsg.title, galleryOpen, t.meta.pageTitles.objects, t.meta.routeSuffix]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('is-objects-gallery-open', galleryOpen && !galleryExiting);
    return () => {
      root.classList.remove('is-objects-gallery-open');
    };
  }, [galleryOpen, galleryExiting]);

  // Scoped Lenis smooth scroll for the /objects/<category> right-panel gallery
  useEffect(() => {
    if (!galleryOpen || reduceMotion) return;
    const wrapper = galleryScrollRef.current;
    const content = galleryContentRef.current;
    if (!wrapper || !content) return;

    const lenis = new Lenis({
      wrapper,
      content,
      autoRaf: false,
      smoothWheel: true,
      lerp: 0.09,
      wheelMultiplier: 0.9,
      overscroll: false,
    });
    galleryLenisRef.current = lenis;

    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      if (galleryLenisRef.current === lenis) {
        galleryLenisRef.current = null;
      }
    };
  }, [galleryOpen, reduceMotion]);

  // Keep Lenis scroll limits synced after subcategory switches or grid height changes
  useEffect(() => {
    if (!galleryOpen) return;
    const raf = window.requestAnimationFrame(() => {
      galleryLenisRef.current?.resize();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [galleryOpen, activeSubId, activeCategory.id]);

  useEffect(() => {
    return () => {
      if (galleryExitTimerRef.current !== null) {
        window.clearTimeout(galleryExitTimerRef.current);
      }
    };
  }, []);

  const resolvedImages = useMemo(
    () =>
      OBJECTS_CATEGORIES.map((cat) => heroOverrides[cat.id] ?? cat.defaultImage),
    [heroOverrides]
  );

  // Lock root viewport scroll while Objects page is mounted
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('objects-page-locked');
    return () => {
      root.classList.remove('objects-page-locked', 'objects-bg-revealed');
    };
  }, []);

  // Reveal outer #E6E1DF background simultaneously with left white panel after fullwidth finishes
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('objects-bg-revealed', leftRevealed);
    if (!leftRevealed || wipeDone) return;
    const timer = window.setTimeout(() => {
      setWipeDone(true);
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [leftRevealed, wipeDone]);

  const applyFrameToDom = useCallback(() => {
    const pos = springRef.current.pos;
    const flip = flipStateRef.current;
    const introActive = introSequenceActiveRef.current;
    const expand = expandProgressRef.current;
    const r = retreatRef.current.r;
    const neighborAlpha = neighborRevealRef.current;
    const { w: panelW, h: panelH, cx: panelCx, cy: panelCy } = panelSizeRef.current;
    if (panelW <= 0 || panelH <= 0) return;

    const isCompact = isCompactRef.current;
    const gutter = isCompact ? 16 : 32;
    const rowPx = isCompact ? 26 : 32;
    const subRatio = isCompact ? 0.78 : 12 / 18;

    // Exact quynh.moe responsive scale metrics
    const s = Math.max(
      0.3,
      Math.min(1, (panelW - 2 * gutter) / BASE_HERO_W, (0.75 * panelH) / BASE_HERO_H)
    );
    const tw = BASE_THUMB_W * s;
    const th = BASE_THUMB_H * s;
    const bw = BASE_HERO_W * s;
    const rw = Math.min(bw * BASE_RETREAD_SCALE, panelW - 2 * gutter);
    const rh = rw * (BASE_HERO_H / BASE_HERO_W);
    const pitch = BASE_PITCH * s;
    const gap = BASE_GAP * s;
    const bigGap = BASE_BIG_GAP * s;

    let activeWidthRatio = 1;

    if (introActive || flip) {
      // Custom Intro sequence: Home FLIP -> 55% x 72% vertical column (top/bottom 44px peeks) -> fullwidth
      const introSx = isCompact ? 0.72 : 0.55;
      const introSy = isCompact ? 0.62 : 0.72;
      const centerTargetSx = lerp(introSx, 1, expand);
      const centerTargetSy = lerp(introSy, 1, expand);
      const centerH = panelH * centerTargetSy;
      const thumbW = isCompact ? 136 : 160;
      const thumbH = isCompact ? 152 : 178;
      const minSx = thumbW / panelW;
      const minSy = thumbH / panelH;
      const verticalGap = isCompact ? 54 : 80;
      const step1 = centerH * 0.5 + thumbH * 0.5 + verticalGap;
      const thumbStep = thumbH + (isCompact ? 32 : 40);
      const flipProgress = flip
        ? easeAwwwardsFlip(clamp(flip.elapsed / flip.duration, 0, 1))
        : 1;

      activeWidthRatio = centerTargetSx;

      for (let i = 0; i < CATEGORY_COUNT; i++) {
        const slideEl = slideRefs.current[i];
        const inEl = slideInRefs.current[i];
        const imgEl = slideImgRefs.current[i];

        const d = wrapSigned(i - pos, CATEGORY_COUNT);
        const absD = Math.abs(d);
        const proximity = smoothstep(0.95, 0.0, absD);

        if ((flip && i === flip.index) || (!flip && introHeroMetaRef.current?.index === i)) {
          const isFlying = Boolean(flip && i === flip.index);
          const curCx = isFlying ? lerp(flip!.srcCx, panelCx, flipProgress) : panelCx;
          const curCy = isFlying ? lerp(flip!.srcCy, panelCy, flipProgress) : panelCy;
          const curW = isFlying
            ? lerp(flip!.srcW, introSx * panelW, flipProgress)
            : centerTargetSx * panelW;
          const curH = isFlying
            ? lerp(flip!.srcH, introSy * panelH, flipProgress)
            : centerTargetSy * panelH;
          const tx = curCx - panelCx;
          const ty = curCy - panelCy;
          const fx = isFlying ? lerp(flip!.srcFx, 0.5, flipProgress) : 0.5;
          const fy = isFlying ? lerp(flip!.srcFy, 0.5, flipProgress) : 0.5;
          const extraZoom = isFlying
            ? lerp(1.0, 1.1, flipProgress)
            : lerp(1.1, 1.0, expand);
          const scrimLevel = isFlying
            ? lerp(0.0, 0.08, flipProgress)
            : lerp(0.08, 1.0, smoothstep(0.15, 0.72, expand));

          const metaNatW = isFlying ? flip!.natW : introHeroMetaRef.current!.natW;
          const metaNatH = isFlying ? flip!.natH : introHeroMetaRef.current!.natH;
          const natW = imgEl?.naturalWidth || metaNatW || curW;
          const natH = imgEl?.naturalHeight || metaNatH || curH;
          const refScale = coverScale(panelW, panelH, natW, natH);

          if (imgEl && natW > 0 && natH > 0) {
            imgEl.style.left = '50%';
            imgEl.style.top = '50%';
            imgEl.style.right = 'auto';
            imgEl.style.bottom = 'auto';
            imgEl.style.width = `${(natW * refScale).toFixed(2)}px`;
            imgEl.style.height = `${(natH * refScale).toFixed(2)}px`;
            imgEl.style.maxWidth = 'none';
            imgEl.style.maxHeight = 'none';
            imgEl.style.objectFit = 'fill';
            imgEl.style.transform = 'translate(-50%, -50%)';
          }

          const morph = computeCoverMorph({
            baseW: panelW,
            baseH: panelH,
            curW,
            curH,
            tx,
            ty,
            natW,
            natH,
            refScale,
            fx,
            fy,
            extraZoom,
          });

          if (slideEl) {
            slideEl.style.transform = formatBoxTransform(morph);
            slideEl.style.clipPath = '';
            slideEl.style.visibility = 'visible';
            slideEl.style.opacity = '1';
            slideEl.style.zIndex = '26';
          }
          const scrimEl = slideScrimRefs.current[i];
          if (scrimEl) scrimEl.style.opacity = scrimLevel.toFixed(3);
          if (inEl) {
            inEl.style.transform = formatInnerTransform(morph);
          }
        } else {
          const sx = lerp(minSx, centerTargetSx, proximity);
          const sy = lerp(minSy, centerTargetSy, proximity);
          const nT = neighborAlpha;
          const isNeighborThumb = absD >= 0.45 && absD <= 1.5;
          const morphSx = isNeighborThumb ? lerp(0.76, 1.0, nT) : 1;
          const morphSy = isNeighborThumb ? lerp(0.64, 1.0, nT) : 1;
          const finalSx = sx * morphSx;
          const finalSy = sy * morphSy;
          const inwardShiftY = isNeighborThumb ? Math.sign(d) * lerp(92, 0, nT) : 0;
          const baseY =
            Math.sign(d) *
            (absD <= 1 ? absD * step1 : step1 + (absD - 1) * thumbStep);
          const y = baseY + inwardShiftY;
          const [compX, compY] = aspectCompensation(finalSx, finalSy);
          const scrimLevel =
            lerp(0.08, 1.0, smoothstep(0.15, 0.72, expand)) * (absD < 0.45 ? 1 : 0.25);

          if (slideEl) {
            slideEl.style.visibility = 'visible';
            slideEl.style.transform = `translate3d(0px, ${y.toFixed(2)}px, 0px) scale(${finalSx.toFixed(5)}, ${finalSy.toFixed(5)})`;
            if (flip) {
              if (isNeighborThumb) {
                const scaledH = Math.max(finalSy * panelH, 1);
                const topClip = clamp((-panelH * 0.5 - (y - scaledH * 0.5)) / scaledH, 0, 1) * 100;
                const botClip = clamp((y + scaledH * 0.5 - panelH * 0.5) / scaledH, 0, 1) * 100;
                slideEl.style.clipPath = `inset(${topClip.toFixed(2)}% 0% ${botClip.toFixed(2)}% 0%)`;
                slideEl.style.opacity =
                  topClip + botClip >= 99.5 ? '0' : smoothstep(0.0, 0.55, nT).toFixed(3);
              } else {
                slideEl.style.clipPath = '';
                slideEl.style.opacity = '0';
              }
            } else {
              slideEl.style.clipPath = '';
              slideEl.style.opacity =
                absD < 0.45 ? '1' : smoothstep(0.0, 0.6, nT).toFixed(3);
            }
            slideEl.style.zIndex = String(Math.round((2.5 - absD) * 10) + 1);
          }
          const scrimEl = slideScrimRefs.current[i];
          if (scrimEl) scrimEl.style.opacity = scrimLevel.toFixed(3);
          if (inEl) {
            inEl.style.transform = `scale(${compX.toFixed(5)}, ${compY.toFixed(5)})`;
          }
          if (imgEl) {
            const activeInnerZoom = lerp(1.12, 1.0, expand);
            const zoom = lerp(1.12, activeInnerZoom, proximity);
            imgEl.style.transform = `scale(${zoom.toFixed(5)})`;
          }
        }
      }
    } else {
      // Exact quynh.moe scroll choreography: sorted edge-to-edge Y chain + retreat envelope + optical zoom
      const centerW = lerp(rw, panelW, 1 - r);
      const centerH = lerp(rh, panelH, 1 - r);
      activeWidthRatio = centerW / panelW;

      // Reuse pre-allocated array to avoid per-frame GC allocation
      const items = sortedItemsRef.current;
      for (let i = 0; i < CATEGORY_COUNT; i++) {
        const it = items[i];
        const d = wrapSigned(i - pos, CATEGORY_COUNT);
        const b = smoothstep(0, 1, 1 - Math.min(Math.abs(d), 1));
        it.i = i;
        it.d = d;
        it.b = b;
        it.w = lerp(tw, centerW, b);
        it.h = lerp(th, centerH, b);
        it.y = 0;
      }
      items.sort((a, b) => a.d - b.d);

      let anchorIdx = 0;
      for (let k = 0; k < items.length; k++) {
        if (items[k].d <= 0) anchorIdx = k;
      }

      const pairGap = (
        a: (typeof items)[number],
        b: (typeof items)[number]
      ) => lerp(gap, bigGap, Math.max(a.b, b.b));

      for (let k = anchorIdx + 1; k < items.length; k++) {
        items[k].y =
          items[k - 1].y +
          items[k - 1].h * 0.5 +
          pairGap(items[k - 1], items[k]) +
          items[k].h * 0.5;
      }
      for (let k = anchorIdx - 1; k >= 0; k--) {
        items[k].y =
          items[k + 1].y -
          items[k + 1].h * 0.5 -
          pairGap(items[k], items[k + 1]) -
          items[k].h * 0.5;
      }

      const nextItem = items[anchorIdx + 1];
      const anchorY =
        nextItem && items[anchorIdx].d <= 0
          ? lerp(
            items[anchorIdx].y,
            nextItem.y,
            -items[anchorIdx].d / (nextItem.d - items[anchorIdx].d)
          )
          : items[anchorIdx].y - items[anchorIdx].d * pitch;

      // Exact quynh.moe overlay fade: rich dark scrim at rest (r=0), clears while scrolling (r=1)
      const scrimLevel = 1 - r;

      for (const it of items) {
        const slideEl = slideRefs.current[it.i];
        const inEl = slideInRefs.current[it.i];
        const imgEl = slideImgRefs.current[it.i];
        const screenY = it.y - anchorY;
        const visible = Math.abs(screenY) - it.h * 0.5 < panelH * 1.5;

        if (slideEl) {
          slideEl.style.clipPath = '';
          slideEl.style.visibility = visible ? 'visible' : 'hidden';
          slideEl.style.opacity = '1';
          slideEl.style.zIndex = String(Math.round((2.5 - Math.abs(it.d)) * 10) + 1);
        }
        const scrimEl = slideScrimRefs.current[it.i];
        if (scrimEl) scrimEl.style.opacity = scrimLevel.toFixed(3);

        if (visible) {
          // Inner zoom strictly hits 1.00 simultaneously as fullwidth finishes (r: 1 -> 0)
          const imgZoom = lerp(1.0, SCROLL_IMG_ZOOM, r);
          applyQuynhSlideTransform(
            slideEl,
            inEl,
            imgEl,
            panelW,
            panelH,
            it.w,
            it.h,
            screenY,
            imgZoom
          );
        }
      }
    }

    // Wheel Picker typography columns (quynh.moe exact piecewise linear opacity & scale)
    for (let i = 0; i < CATEGORY_COUNT; i++) {
      const d = wrapSigned(i - pos, CATEGORY_COUNT);
      const absD = Math.abs(d);
      const textScale = piecewiseLinear(absD, [
        [0, 1],
        [1, subRatio],
      ]);
      const textOpacity = piecewiseLinear(absD, [
        [0, 1],
        [1, 0.6],
        [2, 0],
      ]);
      const t = `translate3d(0px, ${(d * rowPx).toFixed(2)}px, 0px) scale(${textScale.toFixed(4)})`;

      const catEl = catItemRefs.current[i];
      if (catEl) {
        catEl.style.transform = t;
        catEl.style.opacity = textOpacity.toFixed(3);
      }

      const nameEl = nameItemRefs.current[i];
      if (nameEl) {
        nameEl.style.transform = t;
        nameEl.style.opacity = textOpacity.toFixed(3);
      }
    }

    if (infoRef.current) {
      const activeDist = Math.abs(wrapSigned(Math.round(pos) - pos, CATEGORY_COUNT));
      const isFullBleed = !flip && activeWidthRatio >= 0.88 && activeDist < 0.35;
      const hideIntroPicker = introActive && (Boolean(flip) || expand < 0.25);
      infoRef.current.classList.toggle('is-full-bleed', isFullBleed);
      infoRef.current.classList.toggle('is-picker-hidden', hideIntroPicker);
    }

    // 15-tick vertical ruler (quynh.moe exact 30px/slide, 36/20/16 widths & edge fade)
    const phase = wrapPos(pos * TICKS_PER_SLIDE_PX, TICK_STEP_PX);
    for (let idx = 0; idx < TICK_COUNT; idx++) {
      const tickEl = tickRefs.current[idx];
      if (!tickEl) continue;
      const y = (idx - TICK_HALF) * TICK_STEP_PX - phase;
      const dist = Math.abs(y);
      const widthPx = piecewiseLinear(dist, [
        [0, TICK_FULL_W],
        [TICK_STEP_PX, 20],
        [TICK_STEP_PX * 2, 16],
      ]);
      const op =
        piecewiseLinear(dist, [
          [0, 1],
          [TICK_STEP_PX, 0.4],
        ]) *
        piecewiseLinear(dist, [
          [TICK_STEP_PX * 4, 1],
          [TICK_STEP_PX * 4.6, 0],
        ]);
      tickEl.style.transform = `translate3d(0px, ${y.toFixed(2)}px, 0px) scaleX(${(widthPx / TICK_FULL_W).toFixed(4)})`;
      tickEl.style.opacity = op.toFixed(3);
    }
  }, []);

  const measureGalleryTitleOffset = useCallback(() => {
    const rootEl = rootRef.current;
    if (!rootEl) return;
    const panelEl = rootEl.querySelector<HTMLElement>('.objects-panel-left');
    const titleEl = rootEl.querySelector<HTMLElement>('.objects-left-title');
    const metaEl = rootEl.querySelector<HTMLElement>('.objects-left-meta');
    if (!panelEl || !titleEl) return;
    const prevTransition = titleEl.style.transition;
    const prevTransform = titleEl.style.transform;
    titleEl.style.transition = 'none';
    titleEl.style.transform = 'none';
    const panelRect = panelEl.getBoundingClientRect();
    const titleRect = titleEl.getBoundingClientRect();
    titleEl.style.transform = prevTransform;
    titleEl.style.transition = prevTransition;
    const targetTop = clamp(window.innerHeight * 0.18, 120, 176);
    const restTop = Math.round(titleRect.top - panelRect.top);
    const shiftY = Math.round(targetTop - restTop);
    rootEl.style.setProperty('--title-rest-top', `${restTop}px`);
    rootEl.style.setProperty('--title-shift-y', `${shiftY}px`);
    rootEl.style.setProperty(
      '--subcat-top',
      `${Math.round(targetTop + titleRect.height * 0.84 + 26)}px`
    );
    if (metaEl) {
      const metaW = Math.round(metaEl.getBoundingClientRect().width);
      if (metaW > 0) {
        rootEl.style.setProperty('--meta-locked-w', `${metaW}px`);
      }
    }
  }, []);

  // Synchronously position the single Home image at sourceRect BEFORE browser first paint
  useLayoutEffect(() => {
    const panel = rightPanelRef.current;
    if (panel) {
      const r = panel.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        panelSizeRef.current = {
          w: r.width,
          h: r.height,
          cx: r.left + r.width * 0.5,
          cy: r.top + r.height * 0.5,
        };
      }
    }

    // Direct visit / reload of /objects/<category>: boot straight into Gallery mode
    if (initialCategoryId) {
      flipStateRef.current = null;
      introHeroMetaRef.current = null;
      introSequenceActiveRef.current = false;
      introRevealedRef.current = true;
      leftRevealedRef.current = true;
      expandClockRef.current = 1;
      expandProgressRef.current = 1;
      neighborClockRef.current = 1;
      neighborRevealRef.current = 1;
      setIsFlippingUi(false);
      setIntroReady(true);
      setLeftRevealed(true);
      setWipeDone(true);
      setGalleryOpen(true);
      setGalleryExiting(false);
      applyFrameToDom();
      measureGalleryTitleOffset();
      return;
    }

    const snap = entrySnap;
    expandProgressRef.current = 0;
    expandClockRef.current = 0;
    introSequenceActiveRef.current = true;
    neighborRevealRef.current = 0;
    neighborClockRef.current = 0;
    retreatRef.current = { r: 0, want: 0 };

    if (!snap) {
      flipStateRef.current = null;
      introHeroMetaRef.current = null;
      introRevealedRef.current = true;
      setIsFlippingUi(false);
      expandDelayUntilRef.current = performance.now() + (reduceMotionRef.current ? 340 : 880);
      setIntroReady(true);
      applyFrameToDom();
      return;
    }

    const startIndex = getObjectsCategoryIndex(snap.categoryId);
    springRef.current = { pos: startIndex, target: startIndex, vel: 0, snapping: false };
    prevPosRef.current = startIndex;
    lastActiveIdxRef.current = startIndex;
    introRevealedRef.current = false;
    leftRevealedRef.current = false;
    setLeftRevealed(false);

    const imgNatW = snap.naturalWidth || snap.sourceRect.width;
    const imgNatH = snap.naturalHeight || snap.sourceRect.height;
    introHeroMetaRef.current = { index: startIndex, natW: imgNatW, natH: imgNatH };

    flipStateRef.current = {
      index: startIndex,
      srcCx: snap.sourceRect.left + snap.sourceRect.width * 0.5,
      srcCy: snap.sourceRect.top + snap.sourceRect.height * 0.5,
      srcW: snap.sourceRect.width,
      srcH: snap.sourceRect.height,
      srcFx: snap.sourceFocal.fx,
      srcFy: snap.sourceFocal.fy,
      natW: imgNatW,
      natH: imgNatH,
      elapsed: 0,
      duration: reduceMotionRef.current ? 0.48 : 1.05,
    };

    setIsFlippingUi(true);
    applyFrameToDom();
  }, [applyFrameToDom, entrySnap]);

  // Unified 60 FPS ticker: Intro FLIP -> Stage 1 vertical stack -> Stage 2 fullwidth -> quynh.moe spring scroll
  useEffect(() => {
    const panel = rightPanelRef.current;
    if (!panel) return;

    const updateSize = () => {
      isCompactRef.current = window.innerWidth <= 600;
      const r = panel.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        panelSizeRef.current = {
          w: r.width,
          h: r.height,
          cx: r.left + r.width * 0.5,
          cy: r.top + r.height * 0.5,
        };
        applyFrameToDom();
      }
    };
    updateSize();

    const ro = new ResizeObserver(updateSize);
    ro.observe(panel);
    window.addEventListener('resize', updateSize, { passive: true });

    let tickerActive = false;
    const stopTicker = () => {
      if (!tickerActive) return;
      tickerActive = false;
      gsap.ticker.remove(tick);
    };
    const wakeTicker = () => {
      if (tickerActive) return;
      tickerActive = true;
      gsap.ticker.add(tick);
    };
    wakeTickerRef.current = wakeTicker;

    const tick = (_time: number, deltaMs: number) => {
      if (document.hidden || galleryModeRef.current) return;
      const dt = Math.min(Math.max(deltaMs, 1), 50) / 1000;
      const now = performance.now();

      // Phase 1: Custom Home -> Objects Intro FLIP with synchronized top/bottom neighbor morph
      const flip = flipStateRef.current;
      if (flip) {
        flip.elapsed += dt;
        const rawT = clamp(flip.elapsed / flip.duration, 0, 1);
        const nLinear = clamp((rawT - 0.36) / 0.64, 0, 1);
        neighborRevealRef.current = easeNeighborMorph(nLinear);

        if (!introRevealedRef.current && rawT >= 0.48) {
          introRevealedRef.current = true;
          setIntroReady(true);
        }
        if (rawT >= 1) {
          flipStateRef.current = null;
          setIsFlippingUi(false);
          neighborClockRef.current = 1;
          neighborRevealRef.current = 1;
          expandDelayUntilRef.current = now + (reduceMotionRef.current ? 180 : 440);
          if (!introRevealedRef.current) {
            introRevealedRef.current = true;
            setIntroReady(true);
          }
        }
        applyFrameToDom();
        return;
      }

      // Phase 2: Direct-visit Intro neighbor morph & Stage 1 -> Stage 2 fullwidth expand
      if (introSequenceActiveRef.current) {
        if (neighborClockRef.current < 1) {
          const nDur = reduceMotionRef.current ? 0.3 : 0.68;
          neighborClockRef.current = Math.min(1, neighborClockRef.current + dt / nDur);
          neighborRevealRef.current = easeNeighborMorph(neighborClockRef.current);
        }

        if (now >= expandDelayUntilRef.current) {
          if (!leftRevealedRef.current) {
            leftRevealedRef.current = true;
            setLeftRevealed(true);
          }
          const expandDur = reduceMotionRef.current ? 0.44 : 1.18;
          expandClockRef.current = Math.min(1, expandClockRef.current + dt / expandDur);
          expandProgressRef.current = easeAwwwardsExpand(expandClockRef.current);
          if (expandClockRef.current >= 0.995) {
            introSequenceActiveRef.current = false;
            if (introHeroMetaRef.current) {
              clearUncroppedImgStyle(slideImgRefs.current[introHeroMetaRef.current.index]);
              introHeroMetaRef.current = null;
            }
            prevPosRef.current = springRef.current.pos;
          }
        }

        applyFrameToDom();
        return;
      }

      // Phase 3: Exact quynh.moe critically damped spring physics (U1)
      const sp = springRef.current;
      const err = sp.target - sp.pos;
      let springSettled = false;
      if (Math.abs(err) < 5e-4 && Math.abs(sp.vel) < 0.002) {
        sp.vel = 0;
        if (err !== 0) sp.pos = sp.target;
        if (sp.pos === sp.target && sp.pos !== wrapPos(sp.pos, CATEGORY_COUNT)) {
          sp.pos = sp.target = wrapPos(sp.pos, CATEGORY_COUNT);
        }
        springSettled = true;
      } else {
        const omega = sp.snapping ? SPRING_SNAP_OMEGA : SPRING_DRAG_OMEGA;
        sp.vel += (omega * omega * err - 2 * omega * sp.vel) * dt;
        sp.pos += sp.vel * dt;
      }

      // Exact quynh.moe dynamic retreat envelope (M1)
      let retreatSettled = true;
      if (!reduceMotionRef.current) {
        const deltaPos = Math.abs(wrapSigned(sp.pos - prevPosRef.current, CATEGORY_COUNT));
        const isMoving =
          deltaPos > 4e-4 ||
          now - lastWheelAtRef.current < SNAP_DELAY_MS ||
          Math.abs(sp.target - sp.pos) > 0.012;
        prevPosRef.current = sp.pos;
        if (isMoving) lastMoveAtRef.current = now;

        const want = isMoving
          ? 1
          : now - lastMoveAtRef.current > RETREAT_IDLE_MS
            ? 0
            : retreatRef.current.want;

        if (want !== retreatRef.current.want) {
          retreatRef.current.want = want;
          if (want) {
            // Keep old leftIndex mounted so the full 0.92s RTL outro finishes uninterrupted
            if (leftTextPhaseRef.current !== 'outro') {
              leftTextPhaseRef.current = 'outro';
              setLeftTextPhase('outro');
            }
          } else {
            // Atomically swap leftIndex and switch to LTR intro in a single React commit (zero flash)
            leftTextPhaseRef.current = 'intro';
            setLeftIndex(lastActiveIdxRef.current);
            setLeftTextPhase('intro');
          }
          gsap.to(
            retreatRef.current,
            want
              ? {
                r: 1,
                duration: RETREAT_IN_DUR,
                ease: 'power3.out',
                overwrite: true,
              }
              : {
                r: 0,
                duration: RETREAT_OUT_DUR,
                ease: 'power3.inOut',
                overwrite: true,
              }
          );
        }
        retreatSettled =
          retreatRef.current.want === 0 &&
          retreatRef.current.r < 0.001 &&
          now - lastMoveAtRef.current > RETREAT_IDLE_MS + RETREAT_OUT_DUR * 1000;
      } else {
        prevPosRef.current = sp.pos;
        retreatRef.current.r = 0;
        retreatRef.current.want = 0;
        if (leftTextPhaseRef.current === 'outro') {
          leftTextPhaseRef.current = 'intro';
          setLeftIndex(lastActiveIdxRef.current);
          setLeftTextPhase('intro');
        }
      }

      const nearest = wrapPos(Math.round(sp.pos), CATEGORY_COUNT);
      if (nearest !== lastActiveIdxRef.current) {
        lastActiveIdxRef.current = nearest;
        if (leftRevealedRef.current) {
          setWipeDone(true);
        }
        setActiveIndex(nearest);
      }

      applyFrameToDom();

      // Sleep cleanly when completely idle (0% background CPU on /objects)
      if (springSettled && retreatSettled && snapTimerRef.current === null) {
        retreatRef.current.r = 0;
        if (leftTextPhaseRef.current === 'outro') {
          leftTextPhaseRef.current = 'intro';
          setLeftIndex(lastActiveIdxRef.current);
          setLeftTextPhase('intro');
        }
        stopTicker();
      }
    };

    wakeTicker();
    return () => {
      wakeTickerRef.current = null;
      stopTicker();
      gsap.killTweensOf(retreatRef.current);
      ro.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, [applyFrameToDom]);

  const scheduleSnap = useCallback(() => {
    if (snapTimerRef.current !== null) {
      window.clearTimeout(snapTimerRef.current);
    }
    snapTimerRef.current = window.setTimeout(() => {
      snapTimerRef.current = null;
      springRef.current.snapping = true;
      springRef.current.target = Math.round(springRef.current.target);
      wakeTickerRef.current?.();
    }, SNAP_DELAY_MS);
  }, []);

  const exitIntroIfNeeded = useCallback(() => {
    if (introSequenceActiveRef.current) {
      introSequenceActiveRef.current = false;
      if (introHeroMetaRef.current) {
        clearUncroppedImgStyle(slideImgRefs.current[introHeroMetaRef.current.index]);
        introHeroMetaRef.current = null;
      }
      if (!leftRevealedRef.current) {
        leftRevealedRef.current = true;
        setLeftRevealed(true);
      }
      neighborClockRef.current = 1;
      neighborRevealRef.current = 1;
      // Preserve visual compactness smoothly into quynh.moe retreat envelope when interrupted
      retreatRef.current.r = 1 - expandProgressRef.current;
      retreatRef.current.want = 1;
      prevPosRef.current = springRef.current.pos;
    }
  }, []);

  const scrollByDelta = useCallback(
    (deltaSteps: number, isNotchedWheel: boolean) => {
      if (flipStateRef.current) return;
      exitIntroIfNeeded();
      lastWheelAtRef.current = performance.now();
      const sp = springRef.current;
      if (isNotchedWheel) {
        if (snapTimerRef.current !== null) {
          window.clearTimeout(snapTimerRef.current);
          snapTimerRef.current = null;
        }
        sp.snapping = true;
        sp.target = Math.round(sp.target) + Math.sign(deltaSteps);
        wakeTickerRef.current?.();
        return;
      }
      sp.snapping = false;
      sp.target += deltaSteps;
      scheduleSnap();
      wakeTickerRef.current?.();
    },
    [exitIntroIfNeeded, scheduleSnap]
  );

  useEffect(() => {
    return () => {
      if (snapTimerRef.current !== null) {
        window.clearTimeout(snapTimerRef.current);
      }
    };
  }, []);

  // Exact quynh.moe wheel detection (notched mouse wheel snaps 1 step; smooth trackpad tracks continuously)
  useEffect(() => {
    const onWheel = (event: WheelEvent) => {
      if (galleryModeRef.current || flipStateRef.current) return;
      event.preventDefault();
      const deltaY = event.deltaMode === 1 ? event.deltaY * 40 : event.deltaY;
      if (Math.abs(deltaY) < 0.1) return;
      const wheelDeltaY = (event as WheelEvent & { wheelDeltaY?: number }).wheelDeltaY;
      const isNotched =
        event.deltaMode === 1 ||
        (Number.isInteger(event.deltaY) &&
          Math.abs(event.deltaY) >= 50 &&
          Boolean(wheelDeltaY) &&
          wheelDeltaY! % 120 === 0);
      scrollByDelta(deltaY / WHEEL_DIVISOR, isNotched);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && galleryModeRef.current) {
        event.preventDefault();
        closeCollectionRef.current();
        return;
      }
      if (
        galleryModeRef.current ||
        flipStateRef.current ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey
      ) {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (target?.closest('input,textarea,select,[contenteditable="true"]')) return;

      if (event.key === 'ArrowDown' || event.key === 'PageDown') {
        event.preventDefault();
        scrollByDelta(1, true);
      } else if (event.key === 'ArrowUp' || event.key === 'PageUp') {
        event.preventDefault();
        scrollByDelta(-1, true);
      }
    };

    window.addEventListener('wheel', onWheel, { passive: false, capture: true });
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('wheel', onWheel, { capture: true });
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [scrollByDelta]);

  // Exact quynh.moe touch/pen pointer drag with release velocity inertia
  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' || galleryModeRef.current || flipStateRef.current) return;
    pointerStateRef.current = {
      id: event.pointerId,
      y0: event.clientY,
      y: event.clientY,
      t: performance.now(),
      v: 0,
      moved: false,
    };
  };

  useEffect(() => {
    const onPointerMove = (event: PointerEvent) => {
      const p = pointerStateRef.current;
      if (!p || event.pointerId !== p.id || galleryModeRef.current || flipStateRef.current) return;
      const now = performance.now();
      const dy = p.y - event.clientY;
      if (!p.moved && Math.abs(event.clientY - p.y0) > 8) {
        p.moved = true;
      }
      if (p.moved) {
        scrollByDelta(dy / DRAG_DIVISOR, false);
        p.v = dy / Math.max(1, now - p.t);
      }
      p.y = event.clientY;
      p.t = now;
    };

    const onPointerUp = (event: PointerEvent) => {
      const p = pointerStateRef.current;
      if (!p || event.pointerId !== p.id) return;
      if (p.moved) {
        suppressClickRef.current = true;
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 50);
        if (snapTimerRef.current !== null) {
          window.clearTimeout(snapTimerRef.current);
          snapTimerRef.current = null;
        }
        springRef.current.target += (p.v * 260) / DRAG_DIVISOR;
        springRef.current.snapping = true;
        springRef.current.target = Math.round(springRef.current.target);
        wakeTickerRef.current?.();
      }
      pointerStateRef.current = null;
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [scrollByDelta]);

  const openGalleryForCurrentCategory = useCallback(
    (pushUrl: boolean) => {
      if (
        galleryModeRef.current ||
        suppressClickRef.current ||
        flipStateRef.current ||
        retreatRef.current.r > 0.05 ||
        Math.abs(springRef.current.target - springRef.current.pos) > 0.02
      ) {
        return;
      }
      if (galleryExitTimerRef.current !== null) {
        window.clearTimeout(galleryExitTimerRef.current);
        galleryExitTimerRef.current = null;
      }
      measureGalleryTitleOffset();
      setActiveSubId('all');
      if (galleryScrollRef.current) {
        galleryScrollRef.current.scrollTop = 0;
      }
      setGalleryExiting(false);
      setGalleryOpen(true);
      if (pushUrl) {
        const slug = OBJECTS_CATEGORIES[lastActiveIdxRef.current]?.id;
        if (slug) {
          const nextPath = `/objects/${slug}`;
          if (window.location.pathname !== nextPath) {
            window.history.pushState({ objectsGallery: slug }, '', nextPath);
          }
        }
      }
    },
    [measureGalleryTitleOffset]
  );

  const handleOpenCollection = useCallback(() => {
    openGalleryForCurrentCategory(true);
  }, [openGalleryForCurrentCategory]);

  const closeGallery = useCallback((pushUrl: boolean) => {
    if (!galleryModeRef.current) return;
    if (galleryExitTimerRef.current !== null) {
      window.clearTimeout(galleryExitTimerRef.current);
    }
    if (pushUrl && window.location.pathname !== '/objects') {
      window.history.pushState(null, '', '/objects');
    }
    setGalleryExiting(true);
    const delay = reduceMotionRef.current ? 150 : 940;
    galleryExitTimerRef.current = window.setTimeout(() => {
      galleryExitTimerRef.current = null;
      setGalleryOpen(false);
      setGalleryExiting(false);
      setActiveSubId('all');
      wakeTickerRef.current?.();
    }, delay);
  }, []);

  const handleCloseCollection = useCallback(() => {
    closeGallery(true);
  }, [closeGallery]);
  closeCollectionRef.current = handleCloseCollection;

  // Keep browser Back / Forward synced seamlessly with Gallery morph transitions
  useEffect(() => {
    const onPopState = () => {
      const path = window.location.pathname.replace(/\/+$/, '');
      if (path === '/objects') {
        if (galleryModeRef.current) {
          closeGallery(false);
        }
        return;
      }
      const match = path.match(/^\/objects\/([^/]+)$/);
      if (match) {
        const slug = match[1] as ObjectsCategoryId;
        const idx = OBJECTS_CATEGORIES.findIndex((cat) => cat.id === slug);
        if (idx >= 0) {
          springRef.current = { pos: idx, target: idx, vel: 0, snapping: false };
          prevPosRef.current = idx;
          lastActiveIdxRef.current = idx;
          setActiveIndex(idx);
          setLeftIndex(idx);
          applyFrameToDom();
          if (!galleryModeRef.current) {
            window.requestAnimationFrame(() => openGalleryForCurrentCategory(false));
          }
        }
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [applyFrameToDom, closeGallery, openGalleryForCurrentCategory]);

  const handleSelectSubcategory = useCallback((subId: string) => {
    setActiveSubId(subId);
    if (galleryLenisRef.current) {
      galleryLenisRef.current.scrollTo(0, { duration: 0.65 });
    } else if (galleryScrollRef.current) {
      galleryScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const { setSlotRef } = useSubcategoryWheel({
    subcategories: activeCategory.subcategories,
    activeSubId: activeSubcategory.id,
    leftPanelRef,
    galleryOpen,
    galleryExiting,
    reduceMotion,
  });

  return (
    <main
      ref={rootRef}
      className={`objects-page${introReady ? ' is-ready' : ''}${leftRevealed ? ' is-left-revealed' : ''}${wipeDone ? ' is-wipe-done' : ''}${leftTextPhase !== 'idle' ? ' is-scroll-switched' : ''}${leftTextPhase === 'outro' ? ' is-text-outro' : ''}${leftTextPhase === 'intro' ? ' is-text-settling' : ''}${isFlippingUi ? ' is-flipping' : ''}${galleryOpen ? ' is-gallery-mounted' : ''}${galleryOpen && !galleryExiting ? ' is-gallery-open' : ''}${galleryExiting ? ' is-gallery-exiting' : ''}`}
    >
      <div className="objects-panels">
        {/* Left Panel: morphs smoothly from 41.85% showcase to fixed 36% gallery panel */}
        <aside ref={leftPanelRef} className="objects-panel-left" aria-label={t.objects.infoAria}>
          <div key={leftCategory.id} className="objects-left-body">
            <h1 className="objects-left-title">
              <span className="objects-reveal">
                <span className="objects-reveal-in" style={{ '--i': 0 } as React.CSSProperties}>
                  {leftCatMsg.title}
                </span>
              </span>
            </h1>

            <dl className="objects-left-meta">
              <div className="objects-left-row">
                <dt className="objects-left-label">
                  <span className="objects-reveal">
                    <span className="objects-reveal-in" style={{ '--i': 1 } as React.CSSProperties}>
                      {t.objects.labels.info}
                    </span>
                  </span>
                </dt>
                <dd className="objects-left-value">
                  <span className="objects-reveal objects-reveal--block">
                    <span className="objects-reveal-in" style={{ '--i': 2 } as React.CSSProperties}>
                      {leftCatMsg.description}
                    </span>
                  </span>
                </dd>
              </div>
              <span className="objects-left-divider" aria-hidden="true" />

              <div className="objects-left-row">
                <dt className="objects-left-label">
                  <span className="objects-reveal">
                    <span className="objects-reveal-in" style={{ '--i': 3 } as React.CSSProperties}>
                      {t.objects.labels.category}
                    </span>
                  </span>
                </dt>
                <dd className="objects-left-value">
                  <span className="objects-reveal">
                    <span className="objects-reveal-in" style={{ '--i': 3 } as React.CSSProperties}>
                      {leftCatMsg.subtitle}
                    </span>
                  </span>
                </dd>
              </div>
              <span className="objects-left-divider" aria-hidden="true" />

              <div className="objects-left-row">
                <dt className="objects-left-label">
                  <span className="objects-reveal">
                    <span className="objects-reveal-in" style={{ '--i': 4 } as React.CSSProperties}>
                      {t.objects.labels.material}
                    </span>
                  </span>
                </dt>
                <dd className="objects-left-value">
                  <span className="objects-reveal">
                    <span className="objects-reveal-in" style={{ '--i': 4 } as React.CSSProperties}>
                      {leftCatMsg.material}
                    </span>
                  </span>
                </dd>
              </div>
              <span className="objects-left-divider" aria-hidden="true" />

              <div className="objects-left-row">
                <dt className="objects-left-label">
                  <span className="objects-reveal">
                    <span className="objects-reveal-in" style={{ '--i': 5 } as React.CSSProperties}>
                      {t.objects.labels.count}
                    </span>
                  </span>
                </dt>
                <dd className="objects-left-value">
                  <span className="objects-reveal">
                    <span className="objects-reveal-in" style={{ '--i': 5 } as React.CSSProperties}>
                      {t.objects.workCount(leftCategory.workCount)}
                    </span>
                  </span>
                </dd>
              </div>
              <span className="objects-left-divider" aria-hidden="true" />

              <div className="objects-left-row">
                <dt className="objects-left-label">
                  <span className="objects-reveal">
                    <span className="objects-reveal-in" style={{ '--i': 6 } as React.CSSProperties}>
                      {t.objects.labels.application}
                    </span>
                  </span>
                </dt>
                <dd className="objects-left-value">
                  <span className="objects-reveal">
                    <span className="objects-reveal-in" style={{ '--i': 6 } as React.CSSProperties}>
                      {leftCatMsg.application}
                    </span>
                  </span>
                </dd>
              </div>
            </dl>
          </div>

          {/* Gallery Mode controls inside fixed 36% Left Panel */}
          {galleryOpen && (
            <div className="objects-gallery-left-ui">
              <nav
                className="objects-subcat-list"
                aria-label={t.objects.subcatAria(activeCatMsg.title)}
              >
                {activeCategory.subcategories.map((sub, idx) => {
                  const isActive = sub.id === activeSubcategory.id;
                  const previews = sub.id === 'all' ? [] : sub.images.slice(0, 2);
                  const subMsg = activeCatMsg.subcategories[sub.id];
                  const subLabel = subMsg?.label ?? sub.label;
                  const subTag = subMsg?.tag ?? sub.tag;
                  return (
                    <div
                      key={sub.id}
                      ref={setSlotRef(idx)}
                      className="objects-subcat-slot"
                    >
                      <button
                        type="button"
                        className={`objects-subcat-btn${isActive ? ' is-active' : ''}`}
                        style={{ '--si': idx } as React.CSSProperties}
                        onClick={() => handleSelectSubcategory(sub.id)}
                        aria-pressed={isActive}
                      >
                        <span className="objects-subcat-idx">
                          [{String(idx + 1).padStart(2, '0')}]
                        </span>
                        <span className="objects-subcat-label" aria-label={subLabel}>
                          <span aria-hidden="true">
                            {Array.from(subLabel).map((ch, k) => (
                              <span
                                key={`${sub.id}-c-${k}`}
                                className="objects-subcat-char"
                                style={{ '--k': k } as React.CSSProperties}
                              >
                                {ch === ' ' ? '\u00A0' : ch}
                              </span>
                            ))}
                          </span>
                        </span>
                        <span className="objects-subcat-tag">[{subTag}]</span>
                        {previews.length > 0 && (
                          <span className="objects-subcat-previews" aria-hidden="true">
                            {previews.map((src, pIdx) => (
                              <span
                                key={`${sub.id}-pv-${pIdx}`}
                                className="objects-subcat-thumb"
                                style={{ '--pi': pIdx } as React.CSSProperties}
                              >
                                <span className="objects-subcat-curtain">
                                  <img src={src} alt="" loading="lazy" draggable={false} />
                                </span>
                              </span>
                            ))}
                          </span>
                        )}
                      </button>
                    </div>
                  );
                })}
              </nav>

              <div className="objects-gallery-footer">
                <div
                  className="objects-gallery-counter"
                  aria-label={t.objects.collectionCountAria(activeSubcategory.images.length)}
                >
                  <span key={`${activeCategory.id}-${activeSubcategory.id}`} className="objects-gallery-counter__in">
                    {String(activeSubcategory.images.length).padStart(2, '0')}
                  </span>
                </div>
              </div>
            </div>
          )}
        </aside>

        {/* Right Panel: Showcase retracts via bottom->top mask reveal to expose 3-column Gallery */}
        <section
          ref={rightPanelRef}
          className="objects-panel-right"
          aria-label={
            galleryOpen ? t.objects.galleryAria(activeCatMsg.title) : t.objects.showcaseAria
          }
          data-cursor-expand={galleryOpen ? undefined : t.objects.exploreCursor}
          onPointerDown={handlePointerDown}
          onClick={galleryOpen ? undefined : handleOpenCollection}
        >
          {/* Underlying 3-column Gallery Grid (vertical scroll only) */}
          {galleryOpen && (
            <>
              <div ref={galleryScrollRef} className="objects-gallery-scroll">
                <div ref={galleryContentRef} className="objects-gallery-content">
                  <ObjectsGalleryGrid
                    images={activeSubcategory.images}
                    categoryTitle={activeCatMsg.title}
                    ariaLabel={t.objects.galleryAria(activeCatMsg.title)}
                    subcategoryKey={`${activeCategory.id}-${activeSubcategory.id}`}
                    active={!galleryExiting}
                    scrollRootRef={galleryScrollRef}
                  />
                </div>
              </div>
              <button
                type="button"
                className="objects-gallery-close"
                aria-label={t.objects.closeGalleryAria}
                onClick={handleCloseCollection}
              >
                <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
                  <path d="M3 3L13 13M13 3L3 13" />
                </svg>
              </button>
            </>
          )}

          <div className="objects-ws">
            <div className="objects-ws-slides">
              {OBJECTS_CATEGORIES.map((cat, idx) => (
                <div
                  key={cat.id}
                  ref={(el) => {
                    slideRefs.current[idx] = el;
                  }}
                  className="objects-ws-slide"
                  data-category-id={cat.id}
                >
                  <div
                    ref={(el) => {
                      slideInRefs.current[idx] = el;
                    }}
                    className="objects-ws-in"
                  >
                    <img
                      ref={(el) => {
                        slideImgRefs.current[idx] = el;
                      }}
                      src={resolvedImages[idx]}
                      alt={t.objects.categories[cat.id].title}
                      loading="eager"
                      decoding={idx === initialStartIndex ? 'sync' : 'async'}
                      draggable={false}
                    />
                  </div>
                  <span
                    ref={(el) => {
                      slideScrimRefs.current[idx] = el;
                    }}
                    className="objects-ws-scrim"
                    aria-hidden="true"
                  />
                </div>
              ))}
            </div>

            <div ref={infoRef} className="objects-ws-info" aria-hidden="true">
              <div className="objects-ws-slot objects-ws-idx">
                <span key={`idx-${activeCategory.indexLabel}`} className="objects-slot-flip">
                  {activeCategory.indexLabel}
                </span>
              </div>

              <div className="objects-ws-col objects-ws-cats">
                {OBJECTS_CATEGORIES.map((cat, idx) => (
                  <div
                    key={cat.id}
                    ref={(el) => {
                      catItemRefs.current[idx] = el;
                    }}
                    className="objects-ws-item"
                  >
                    {t.objects.categories[cat.id].title}
                  </div>
                ))}
              </div>

              <div className="objects-ws-ticks">
                {Array.from({ length: TICK_COUNT }).map((_, tickIdx) => (
                  <div
                    key={tickIdx}
                    ref={(el) => {
                      tickRefs.current[tickIdx] = el;
                    }}
                    className="objects-ws-tick"
                  />
                ))}
              </div>

              <div className="objects-ws-col objects-ws-names">
                {OBJECTS_CATEGORIES.map((cat, idx) => (
                  <div
                    key={cat.id}
                    ref={(el) => {
                      nameItemRefs.current[idx] = el;
                    }}
                    className="objects-ws-item"
                  >
                    {t.objects.categories[cat.id].subtitle}
                  </div>
                ))}
              </div>

              <div className="objects-ws-slot objects-ws-count">
                <span key={`cnt-${activeCategory.workCount}`} className="objects-slot-flip">
                  {String(activeCategory.workCount).padStart(2, '0')} {t.objects.worksSuffix}
                </span>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
