export const CAROUSEL_GAP_RATIO = 0.08;
export const CAROUSEL_SPEED = 0.075;
export const CAROUSEL_FRICTION = 0.95;
export const CAROUSEL_DRAG_EASE = 0.38;
export const CAROUSEL_WHEEL_EASE = 0.13;
export const CAROUSEL_AUTO_EASE = 0.965;
export const DRAG_SAMPLE_MS = 100;
export const CAROUSEL_IDLE_DELAY_MS = 900;
export const CAROUSEL_TAP_MAX_PX = 7;
export const CAROUSEL_TAP_MAX_MS = 450;
export const FILMSTRIP_PORTRAIT_ASPECT = 4 / 5;
export const FILMSTRIP_LANDSCAPE_ASPECT = 16 / 9;

/**
 * Snaps an image's natural aspect ratio to the closer of the two filmstrip
 * frame milestones (`4:5` or `16:9`) in logarithmic aspect space.
 */
export function snapAspectToFilmstripMilestone(naturalAspect: number): number {
  const aspect = Math.max(0.1, naturalAspect || FILMSTRIP_LANDSCAPE_ASPECT);
  const distToPortrait = Math.abs(Math.log(aspect / FILMSTRIP_PORTRAIT_ASPECT));
  const distToLandscape = Math.abs(Math.log(aspect / FILMSTRIP_LANDSCAPE_ASPECT));
  return distToPortrait <= distToLandscape
    ? FILMSTRIP_PORTRAIT_ASPECT
    : FILMSTRIP_LANDSCAPE_ASPECT;
}

export type CarouselInputSlide = {
  id: string;
  src: string;
  aspect: number;
  title?: string;
  subtitle?: string;
  exhibitId?: string;
  sourceIndex: number;
};

export type LaidOutCarouselSlide = CarouselInputSlide & {
  index: number;
  naturalAspect: number;
  slotAspect: number;
  width: number;
  height: number;
  left: number;
  columnLeft: number;
  columnWidth: number;
};

export type CarouselLayout = {
  items: LaidOutCarouselSlide[];
  period: number;
  size: number;
  gap: number;
  vertical: boolean;
};

export type DragSample = {
  position: number;
  time: number;
};

export type CarouselMotionState = {
  offset: number;
  target: number;
  velocity: number;
  autoVelocity: number;
  direction: number;
  dragging: boolean;
  paused: boolean;
  lastInputAt: number;
  input: 'wheel' | 'drag';
  samples: DragSample[];
};

export type CarouselTapGesture = {
  startX: number;
  startY: number;
  x: number;
  y: number;
  maxDistance: number;
  startedAt: number;
};

function clampVelocity(velocity: number, max: number): number {
  if (!Number.isFinite(velocity)) return 0;
  const limit = Math.max(max, 0);
  return Math.min(limit, Math.max(-limit, velocity));
}

function dampFactor(amount: number, delta: number, fps = 60): number {
  return amount ** (Math.max(delta, 0) * fps);
}

function followTarget(current: number, target: number, ease = CAROUSEL_DRAG_EASE, delta = 1 / 60): number {
  return current + (target - current) * (1 - dampFactor(1 - ease, delta));
}

function carouselDirection(current: number, offsetDelta: number): number {
  if (!Number.isFinite(offsetDelta) || offsetDelta === 0) return current || 1;
  return offsetDelta > 0 ? 1 : -1;
}

export function carouselCruise(direction: number, size: number, speed = CAROUSEL_SPEED): number {
  return (direction || 1) * Math.max(size, 0) * speed;
}

export function carouselMaxSpeed(size: number, max = 8): number {
  return Math.max(size, 0) * max;
}

export function wrapOffset(offset: number, period: number): number {
  if (!Number.isFinite(offset) || !Number.isFinite(period) || period <= 0) return 0;
  return ((offset % period) + period) % period;
}

export function normalizeWheelDelta(event: { deltaX?: number; deltaY?: number; deltaMode?: number }, pageSize = 800): number {
  const x = Number.isFinite(event.deltaX) ? (event.deltaX as number) : 0;
  const y = Number.isFinite(event.deltaY) ? (event.deltaY as number) : 0;
  const primary = Math.abs(x) > Math.abs(y) ? x : y;
  return primary * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? pageSize : 1);
}

/**
 * Creates a fresh motion state calibrated identically to thomasgertenbach.com's strip physics.
 */
export function createCarouselMotion(initialOffset = 0, paused = false): CarouselMotionState {
  return {
    offset: initialOffset,
    target: initialOffset,
    velocity: 0,
    autoVelocity: 0,
    direction: 1,
    dragging: false,
    paused,
    lastInputAt: -Infinity,
    input: 'wheel',
    samples: [],
  };
}

export function moveCarouselWheel(state: CarouselMotionState, offsetDelta: number, now: number): void {
  if (state.dragging || !Number.isFinite(offsetDelta) || offsetDelta === 0) return;
  const direction = carouselDirection(state.direction, offsetDelta);
  if (state.input !== 'wheel' || direction !== state.direction) {
    state.target = state.offset;
  }
  state.direction = direction;
  state.target += offsetDelta;
  state.velocity = 0;
  state.autoVelocity = 0;
  state.lastInputAt = now;
  state.input = 'wheel';
}

export function beginCarouselDrag(state: CarouselMotionState, now: number): void {
  state.dragging = true;
  state.target = state.offset;
  state.velocity = 0;
  state.autoVelocity = 0;
  state.lastInputAt = now;
  state.input = 'drag';
  state.samples = [{ position: state.target, time: now }];
}

function sampleDrag(state: CarouselMotionState, now: number): void {
  state.samples.push({ position: state.target, time: now });
  while (state.samples.length > 2 && state.samples[1].time <= now - DRAG_SAMPLE_MS) {
    state.samples.shift();
  }
  const first = state.samples[0];
  const elapsed = (now - first.time) / 1000;
  state.velocity = elapsed > 0 ? (state.target - first.position) / elapsed : 0;
}

export function moveCarouselDrag(state: CarouselMotionState, offsetDelta: number, now: number): void {
  if (!state.dragging || !Number.isFinite(offsetDelta) || offsetDelta === 0) return;
  const direction = carouselDirection(state.direction, offsetDelta);
  if (direction !== state.direction) {
    state.samples = state.samples.slice(-1);
  }
  if (!state.samples.length || now - state.samples[state.samples.length - 1].time > DRAG_SAMPLE_MS) {
    state.samples = [];
  }
  state.direction = direction;
  state.target += offsetDelta;
  state.lastInputAt = now;
  sampleDrag(state, now);
}

export function endCarouselDrag(
  state: CarouselMotionState,
  now: number,
  maxSpeed: number,
  cancelled = false
): void {
  if (!state.dragging) return;
  if (cancelled || now - state.lastInputAt >= DRAG_SAMPLE_MS) {
    state.velocity = 0;
  } else {
    sampleDrag(state, now);
    state.velocity = clampVelocity(state.velocity, maxSpeed);
  }
  if (cancelled) {
    state.target = state.offset;
  }
  state.dragging = false;
  state.lastInputAt = now;
  state.samples = [];
}

function advanceCoast(state: CarouselMotionState, delta: number, cruise: number): void {
  const inertiaRate = -60 * Math.log(CAROUSEL_FRICTION);
  const autoRate = -60 * Math.log(CAROUSEL_AUTO_EASE);
  const followRate = -60 * Math.log(1 - (state.input === 'drag' ? CAROUSEL_DRAG_EASE : CAROUSEL_WHEEL_EASE));

  const inertiaDecay = Math.exp(-inertiaRate * delta);
  const autoDecay = Math.exp(-autoRate * delta);
  const followDecay = Math.exp(-followRate * delta);
  const autoExtra = state.autoVelocity - cruise;

  const lag =
    (state.target - state.offset) * followDecay +
    (cruise * (1 - followDecay)) / followRate +
    (state.velocity * (inertiaDecay - followDecay)) / (followRate - inertiaRate) +
    (autoExtra * (autoDecay - followDecay)) / (followRate - autoRate);

  state.target +=
    cruise * delta +
    (state.velocity * (1 - inertiaDecay)) / inertiaRate +
    (autoExtra * (1 - autoDecay)) / autoRate;
  state.offset = state.target - lag;
  state.velocity *= inertiaDecay;
  state.autoVelocity = cruise + autoExtra * autoDecay;
}

export function advanceCarouselMotion(
  state: CarouselMotionState,
  delta: number,
  now: number,
  size: number,
  reducedMotion = false
): void {
  const step = Math.min(Math.max(delta, 0), 0.05);
  if (reducedMotion) {
    state.offset = state.target;
    state.velocity = 0;
    state.autoVelocity = 0;
    state.lastInputAt = now;
    return;
  }
  if (state.dragging) {
    state.offset = followTarget(state.offset, state.target, CAROUSEL_DRAG_EASE, step);
    return;
  }
  const cruiseSpeed = state.paused ? 0 : carouselCruise(state.direction, size);
  const idleStep = Math.min(step, Math.max(0, (now - state.lastInputAt - CAROUSEL_IDLE_DELAY_MS) / 1000));
  if (step > idleStep) {
    advanceCoast(state, step - idleStep, 0);
  }
  if (idleStep > 0) {
    advanceCoast(state, idleStep, cruiseSpeed);
  }
}

export function layoutCarouselItems(
  items: CarouselInputSlide[],
  size: number,
  gapRatio = CAROUSEL_GAP_RATIO,
  options: { vertical?: boolean; maxExtent?: number } = {}
): CarouselLayout {
  const crossSize = Math.max(size, 1);
  const vertical = Boolean(options.vertical);
  const maxExtent = options.maxExtent ?? Infinity;
  const spacing = Math.max(0, crossSize * gapRatio);

  let cursor = 0;
  const laidOut: LaidOutCarouselSlide[] = items.map((item, index) => {
    const naturalAspect = Math.max(0.25, item.aspect || 16 / 10);
    // Quantize each frame box to the closer milestone (4:5 or 16:9) and cover-crop to fit.
    const slotAspect = snapAspectToFilmstripMilestone(naturalAspect);
    const rawExtent = vertical ? crossSize / slotAspect : crossSize * slotAspect;
    const scale = Math.min(1, maxExtent / Math.max(rawExtent, 1));
    const width = (vertical ? crossSize : crossSize * slotAspect) * scale;
    const height = (vertical ? crossSize / slotAspect : crossSize) * scale;
    const extent = vertical ? height : width;
    const entry: LaidOutCarouselSlide = {
      ...item,
      index,
      naturalAspect,
      slotAspect,
      width,
      height,
      left: cursor,
      columnLeft: cursor,
      columnWidth: extent,
    };
    cursor += extent + spacing;
    return entry;
  });

  return {
    items: laidOut,
    period: Math.max(cursor, crossSize),
    size: crossSize,
    gap: spacing,
    vertical,
  };
}

/**
 * Repeats slides if total period is narrower than the strip viewport + guard margin
 * so seamless circular wrapping never pops a single card off one side before entering the other.
 */
export function buildTiledCarouselLayout(
  items: CarouselInputSlide[],
  spanSize: number,
  crossSize: number,
  gapRatio = CAROUSEL_GAP_RATIO,
  options: { vertical?: boolean; maxExtent?: number } = {}
): CarouselLayout {
  const base = layoutCarouselItems(items, crossSize, gapRatio, options);
  if (!base.items.length) return base;
  const widest = Math.max(...base.items.map((item) => item.columnWidth));
  const minRequiredPeriod = Math.max(spanSize + widest * 2.2, crossSize * 2);
  const copies = Math.max(1, Math.ceil(minRequiredPeriod / base.period));
  if (copies <= 1) return base;

  const repeated: CarouselInputSlide[] = [];
  for (let copy = 0; copy < copies; copy += 1) {
    for (const item of items) {
      repeated.push(copy === 0 ? item : { ...item, id: `${item.id}__copy_${copy}` });
    }
  }
  return layoutCarouselItems(repeated, crossSize, gapRatio, options);
}

/**
 * Computes slide center position along the primary strip axis in screen/canvas pixels.
 */
export function itemAxisCenter(
  item: LaidOutCarouselSlide,
  offset: number,
  stripCenter: number,
  period: number
): number {
  const scrolled = wrapOffset(offset, period);
  let local = item.columnLeft - scrolled;
  local -= period * Math.round((local + item.columnWidth * 0.5) / period);
  return stripCenter + local + item.columnWidth * 0.5;
}

/**
 * Returns the scroll offset that places the requested slide index centered inside the strip.
 */
export function offsetToCenterSlide(layout: CarouselLayout, index: number): number {
  const item = layout.items[index] ?? layout.items[0];
  if (!item) return 0;
  return wrapOffset(item.columnLeft + item.columnWidth * 0.5, layout.period);
}

export function isCarouselTap(gesture: CarouselTapGesture | null, now: number): boolean {
  if (!gesture) return false;
  const elapsed = now - gesture.startedAt;
  return (
    gesture.maxDistance >= 0 &&
    gesture.maxDistance <= CAROUSEL_TAP_MAX_PX &&
    Math.hypot(gesture.x - gesture.startX, gesture.y - gesture.startY) <= CAROUSEL_TAP_MAX_PX &&
    elapsed >= 0 &&
    elapsed <= CAROUSEL_TAP_MAX_MS
  );
}
