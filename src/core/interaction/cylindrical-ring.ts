import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export type CylindricalRingOptions = {
  baseCardWidth?: number;
  baseRadius?: number;
  baseDepthZ?: number;
};

const DEFAULT_BASE_CARD_WIDTH = 240;
const DEFAULT_BASE_RADIUS = 395;
const DEFAULT_BASE_DEPTH_Z = -335;

/**
 * Arranges N cells around a Y-axis CSS 3D cylinder pushed wider left/right
 * and deeper along -Z so a clear center gap frames the centered title at rest.
 */
export function layoutCylindricalRing(
  carouselEl: HTMLElement,
  cells: HTMLElement[],
  options: CylindricalRingOptions = {}
): number {
  const baseCardWidth = options.baseCardWidth ?? DEFAULT_BASE_CARD_WIDTH;
  const baseRadius = options.baseRadius ?? DEFAULT_BASE_RADIUS;
  const baseDepthZ = options.baseDepthZ ?? DEFAULT_BASE_DEPTH_Z;

  const firstWidth = cells[0]?.offsetWidth || baseCardWidth;
  const scale = firstWidth / baseCardWidth;
  const radius = baseRadius * scale;
  const stepDeg = cells.length > 0 ? 360 / cells.length : 0;

  cells.forEach((cell, idx) => {
    const angleDeg = idx * stepDeg;
    cell.dataset.ringAngle = String(angleDeg);
    cell.style.transform = `rotateY(${angleDeg}deg) translateZ(${radius.toFixed(2)}px)`;
  });

  carouselEl.dataset.ringScale = String(scale);
  gsap.set(carouselEl, { z: baseDepthZ * scale });
  return scale;
}

export function getRingCenterAngle(cellCount: number): number {
  const count = cellCount || 6;
  // Half-step phase guarantees no card ever sits dead-center in front (0deg) at scroll midpoint
  return -(180 / count);
}

function updateDepthOpacity(cells: HTMLElement[], cardEls: HTMLElement[], rotYDeg: number): void {
  const count = cells.length;
  for (let i = 0; i < count; i++) {
    const card = cardEls[i];
    if (!card) continue;
    const baseAngle = parseFloat(cells[i].dataset.ringAngle ?? '0');
    const cosZ = Math.cos(((baseAngle + rotYDeg) * Math.PI) / 180);
    // Deep/back cards fade softly to ~0.70 (65-80% range); foreground cards remain 1.0 vivid
    const t = Math.max(0, Math.min(1, (cosZ + 0.35) / 0.7));
    const opacity = 0.7 + 0.3 * t;
    card.style.opacity = opacity.toFixed(3);
  }
}

export type SceneScrollBindings = {
  sceneEl: HTMLElement;
  carouselEl: HTMLElement;
  cells: HTMLElement[];
  cardEls: HTMLElement[];
  yearEl: HTMLElement | null;
  titleEl: HTMLElement | null;
  kickerEl: HTMLElement | null;
  charEls: HTMLElement[];
};

export type SceneMotionHandle = {
  ctx: gsap.Context;
  scrollTrigger: ScrollTrigger | undefined;
  timeline: gsap.core.Timeline | undefined;
  revealTweens: gsap.core.Tween[];
};

const MISTY_REVEAL_TRIGGER = {
  start: 'top 72%',
  toggleActions: 'play none none reverse',
} as const;

function bindMistyMemoryReveal(
  target: HTMLElement,
  sceneEl: HTMLElement,
  delay = 0,
  targetOpacity = 1,
  extraFrom: gsap.TweenVars = {},
  extraTo: gsap.TweenVars = {}
): gsap.core.Tween {
  return gsap.fromTo(
    target,
    {
      autoAlpha: 0,
      y: 18,
      scale: 1.05,
      filter: 'blur(14px)',
      ...extraFrom,
    },
    {
      autoAlpha: targetOpacity,
      y: 0,
      scale: 1,
      filter: 'blur(0px)',
      duration: 1.85,
      delay,
      ease: 'power2.out',
      ...extraTo,
      scrollTrigger: {
        trigger: sceneEl,
        ...MISTY_REVEAL_TRIGGER,
      },
    }
  );
}

/**
 * Binds continuous scrubbed 3D cylinder rotation centered symmetrically at progress = 0.5
 * so the two foreground cards always flank the title left/right at rest (never crossing center).
 */
export function bindCylindricalSceneMotion(bindings: SceneScrollBindings): SceneMotionHandle {
  const { sceneEl, carouselEl, cells, cardEls, yearEl, titleEl, kickerEl } = bindings;
  const centerAngle = getRingCenterAngle(cells.length);
  const startAngle = centerAngle + 90;
  const endAngle = centerAngle - 90;

  let ringScrollTrigger: ScrollTrigger | undefined;
  let ringTimeline: gsap.core.Timeline | undefined;
  const revealTweens: gsap.core.Tween[] = [];

  const ctx = gsap.context(() => {
    const state = { rotY: startAngle };

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: sceneEl,
        start: 'top bottom',
        end: 'bottom top',
        scrub: true,
        onUpdate: () => {
          updateDepthOpacity(cells, cardEls, state.rotY);
        },
      },
    });
    ringTimeline = tl;
    ringScrollTrigger = tl.scrollTrigger;

    tl.fromTo(carouselEl, { rotationY: startAngle }, { rotationY: endAngle, ease: 'none' }, 0)
      .fromTo(state, { rotY: startAngle }, { rotY: endAngle, ease: 'none' }, 0)
      .fromTo(
        carouselEl,
        { rotationZ: 3, rotationX: 3 },
        { rotationZ: -3, rotationX: -3, ease: 'sine.inOut' },
        0
      )
      .fromTo(cardEls, { rotationZ: 10 }, { rotationZ: -10, ease: 'none' }, 0);

    // Apply initial depth opacity for first paint
    updateDepthOpacity(cells, cardEls, centerAngle);

    // Unified misty cloud / water-memory intro reveal across year, title, and metadata strip
    if (yearEl) {
      revealTweens.push(
        bindMistyMemoryReveal(
          yearEl,
          sceneEl,
          0,
          0.9,
          { letterSpacing: '0.18em' },
          { letterSpacing: '0.06em' }
        )
      );
    }

    if (titleEl) {
      gsap.fromTo(
        titleEl,
        { y: '2vh' },
        {
          y: '-2vh',
          ease: 'none',
          scrollTrigger: {
            trigger: sceneEl,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        }
      );

      const titleTextEl = titleEl.querySelector<HTMLElement>('.project-scene__text');
      if (titleTextEl) {
        revealTweens.push(bindMistyMemoryReveal(titleTextEl, sceneEl, 0.12, 1));
      }
    }

    if (kickerEl) {
      revealTweens.push(bindMistyMemoryReveal(kickerEl, sceneEl, 0.24, 1));
    }
  }, sceneEl);

  return { ctx, scrollTrigger: ringScrollTrigger, timeline: ringTimeline, revealTweens };
}

/**
 * Animates preview grid items flying in from deep -Z (center-outward)
 * or retreating back to -Z (outer-in), matching ethanwong.photography/editorials.
 */
export function animatePreviewItems(params: {
  items: HTMLElement[];
  direction: 'in' | 'out';
  onComplete?: () => void;
}): void {
  const { items, direction, onComplete } = params;
  if (items.length === 0) {
    onComplete?.();
    return;
  }

  if (direction === 'in') {
    gsap.set(items, { clearProps: 'transform,opacity,visibility,transformOrigin' });
  }

  const cx = window.innerWidth / 2;
  const cy = window.innerHeight / 2;
  const measured = items.map((el) => {
    const r = el.getBoundingClientRect();
    const dx = cx - (r.left + r.width / 2);
    const dy = cy - (r.top + r.height / 2);
    return { el, dx, dy, dist: Math.hypot(dx, dy), isLeft: r.left + r.width / 2 < cx };
  });

  const maxDist = Math.max(...measured.map((m) => m.dist), 0);
  const staggerSpan = 0.025 * (measured.length - 1);
  let lastDelay = -1;

  measured.forEach(({ el, dx, dy, dist, isLeft }) => {
    gsap.killTweensOf(el);
    const norm = maxDist > 0 ? dist / maxDist : 0;
    const delay = (direction === 'in' ? 1 - norm : norm) * staggerSpan;
    const rotY = isLeft ? 100 : -100;
    const originZ = dx > 0 ? -dx * 0.8 : dx * 0.8;

    if (direction === 'in') {
      gsap.fromTo(
        el,
        {
          transformOrigin: `50% 50% ${originZ}px`,
          autoAlpha: 0,
          y: dy * 0.5,
          scale: 0.5,
          rotationY: rotY,
        },
        {
          y: 0,
          scale: 1,
          rotationY: 0,
          autoAlpha: 1,
          duration: 0.4,
          ease: 'sine',
          delay: delay + 0.1,
          force3D: true,
        }
      );
      gsap.fromTo(el, { z: -3500 }, { z: 0, duration: 0.3, ease: 'expo', delay, force3D: true });
    } else {
      if (delay > lastDelay) lastDelay = delay;
      gsap.to(el, {
        startAt: { transformOrigin: `50% 50% ${originZ}px` },
        y: dy * 0.4,
        rotationY: rotY,
        scale: 0.4,
        autoAlpha: 0,
        duration: 0.4,
        ease: 'sine.in',
        delay,
        force3D: true,
      });
      gsap.to(el, {
        z: -3500,
        duration: 0.4,
        ease: 'expo.in',
        delay: delay + 0.9,
        force3D: true,
      });
    }
  });

  if (direction === 'out') {
    gsap.delayedCall(Math.max(0, lastDelay) + 0.9 + 0.4 + 0.05, () => {
      onComplete?.();
    });
  }
}

export function animatePreviewChars(
  chars: HTMLElement[],
  direction: 'in' | 'out',
  extraVars: gsap.TweenVars = {}
): void {
  if (chars.length === 0) return;
  gsap.killTweensOf(chars);
  gsap.fromTo(
    chars,
    { autoAlpha: direction === 'in' ? 0 : 1 },
    {
      autoAlpha: direction === 'in' ? 1 : 0,
      duration: 0.02,
      ease: 'none',
      stagger: { each: 0.04, from: direction === 'in' ? 'start' : 'end' },
      ...extraVars,
    }
  );
}

export type RingToPreviewParams = {
  scenesWrapperEl: HTMLElement;
  otherScenes: HTMLElement[];
  carouselEl: HTMLElement;
  cardEls: HTMLElement[];
  yearEl: HTMLElement | null;
  titleTextEl: HTMLElement | null;
  charEls: HTMLElement[];
  kickerEl: HTMLElement | null;
  onRevealPreview: () => void;
  onComplete: () => void;
};

/**
 * Exact ethanwong.photography/editorials vortex-collapse sequence:
 * text clears in sync -> ring flattens & retreats (-2000z) -> rockets forward spinning (z:+1500, rotZ:270)
 * while the transparent preview grid bursts in from -3500z at +1.9s so the vortex stays visible behind it.
 */
export function animateRingToPreview(params: RingToPreviewParams): gsap.core.Timeline {
  const {
    scenesWrapperEl,
    otherScenes,
    carouselEl,
    cardEls,
    yearEl,
    titleTextEl,
    charEls,
    kickerEl,
    onRevealPreview,
    onComplete,
  } = params;
  const scale = parseFloat(carouselEl.dataset.ringScale ?? '1') || 1;

  // NEVER killTweensOf(carouselEl / cardEls) — that destroys the ScrollTrigger scrub tweens!
  // Only finish/kill the one-shot text exit tweens safely via caller-managed revealTweens.
  gsap.killTweensOf([yearEl, titleTextEl, kickerEl, ...charEls].filter(Boolean));

  // Uniform exit window matching the character stagger span
  const exitSpan = Math.max(0.32, charEls.length * 0.04);

  const tl = gsap.timeline({
    defaults: { duration: 1.5, ease: 'power2.inOut' },
    onComplete,
  });

  if (otherScenes.length > 0) {
    tl.to(otherScenes, { autoAlpha: 0, duration: 0.24, ease: 'power2.out' }, 0);
  }
  if (charEls.length > 0) {
    tl.to(
      charEls,
      { autoAlpha: 0, duration: 0.02, ease: 'none', stagger: { each: 0.04, from: 'end' } },
      0
    );
  }
  if (yearEl) {
    tl.to(yearEl, { autoAlpha: 0, duration: exitSpan, ease: 'power2.in' }, 0);
  }
  if (kickerEl) {
    tl.to(kickerEl, { autoAlpha: 0, duration: exitSpan, ease: 'power2.in' }, 0);
  }

  tl.to(carouselEl, { rotationX: 90, rotationY: -360, z: -2000 * scale, force3D: true }, 0)
    .to(
      carouselEl,
      {
        duration: 2.5,
        ease: 'power3.inOut',
        z: 1500,
        rotationZ: 270,
        force3D: true,
        onComplete: () => {
          gsap.set(scenesWrapperEl, { autoAlpha: 0 });
        },
      },
      0.7
    )
    .to(cardEls, { rotationZ: 0, force3D: true }, 0)
    .add(onRevealPreview, '<+=1.9');

  return tl;
}

export type PreviewToRingParams = {
  scenesWrapperEl: HTMLElement;
  otherScenes: HTMLElement[];
  carouselEl: HTMLElement;
  cells: HTMLElement[];
  cardEls: HTMLElement[];
  yearEl: HTMLElement | null;
  titleTextEl: HTMLElement | null;
  charEls: HTMLElement[];
  kickerEl: HTMLElement | null;
  onComplete: () => void;
};

/**
 * Reverse close sequence from ethanwong.photography/editorials:
 * ring rises from below (yPercent: 300 -> 0) unwinding from -720deg back to resting half-step angle,
 * while year/title/meta stay hidden until the 0.7s entrance beat and return together in sync.
 */
export function animatePreviewToRing(params: PreviewToRingParams): gsap.core.Timeline {
  const {
    scenesWrapperEl,
    otherScenes,
    carouselEl,
    cells,
    cardEls,
    yearEl,
    titleTextEl,
    charEls,
    kickerEl,
    onComplete,
  } = params;
  const scale = parseFloat(carouselEl.dataset.ringScale ?? '1') || 1;
  const centerAngle = getRingCenterAngle(cells.length);

  // NEVER killTweensOf(carouselEl / cardEls) — that destroys the ScrollTrigger scrub tweens!
  gsap.killTweensOf([yearEl, titleTextEl, kickerEl, ...charEls].filter(Boolean));
  if (yearEl) gsap.set(yearEl, { autoAlpha: 0, y: 0, scale: 1, filter: 'blur(0px)' });
  if (kickerEl) gsap.set(kickerEl, { autoAlpha: 0, y: 0, scale: 1, filter: 'blur(0px)' });
  if (titleTextEl) gsap.set(titleTextEl, { autoAlpha: 1, y: 0, scale: 1, filter: 'blur(0px)' });
  if (charEls.length > 0) gsap.set(charEls, { autoAlpha: 0 });
  gsap.set(cardEls, { autoAlpha: 0 });
  gsap.set(scenesWrapperEl, { autoAlpha: 1 });
  updateDepthOpacity(cells, cardEls, centerAngle);

  const enterSpan = Math.max(0.32, charEls.length * 0.04);

  const tl = gsap.timeline({
    delay: 0.7,
    defaults: { duration: 1.3, ease: 'expo' },
    onComplete: () => {
      if (otherScenes.length > 0) {
        gsap.set(otherScenes, { autoAlpha: 1 });
      }
      onComplete();
    },
  });

  if (charEls.length > 0) {
    tl.fromTo(
      charEls,
      { autoAlpha: 0 },
      { autoAlpha: 1, duration: 0.02, ease: 'none', stagger: { each: 0.04, from: 'start' } },
      0
    );
  }
  if (yearEl) {
    tl.to(yearEl, { autoAlpha: 0.9, duration: enterSpan, ease: 'power2.out' }, 0);
  }
  if (kickerEl) {
    tl.to(kickerEl, { autoAlpha: 1, duration: enterSpan, ease: 'power2.out' }, 0);
  }

  tl.fromTo(
    carouselEl,
    {
      z: DEFAULT_BASE_DEPTH_Z * scale,
      rotationX: 0,
      rotationY: -720,
      rotationZ: 0,
      yPercent: 300,
    },
    { rotationY: centerAngle, yPercent: 0, force3D: true },
    0
  ).fromTo(cardEls, { autoAlpha: 0 }, { autoAlpha: 1, force3D: true }, 0.3);

  return tl;
}

export function refreshCylindricalScrollTriggers(): void {
  ScrollTrigger.refresh();
}
