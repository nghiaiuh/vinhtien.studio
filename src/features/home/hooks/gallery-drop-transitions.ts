const activeAnimationsByRoot = new WeakMap<HTMLElement, Set<Animation>>();

function pseudoRandom(seed: number): number {
  const x = Math.sin(seed) * 43758.5453123;
  return x - Math.floor(x);
}

function tileDropMetrics(index: number) {
  const delayHash = pseudoRandom(index * 12.9898 + 4.1414);
  const durationHash = pseudoRandom(index * 78.233 + 1.913);
  const spanHash = pseudoRandom(index * 39.346 + 9.42);
  return { delayHash, durationHash, spanHash };
}

function trackAnimation(root: HTMLElement, anim: Animation) {
  let set = activeAnimationsByRoot.get(root);
  if (!set) {
    set = new Set();
    activeAnimationsByRoot.set(root, set);
  }
  set.add(anim);
  const untrack = () => set?.delete(anim);
  anim.addEventListener('finish', untrack, { once: true });
  anim.addEventListener('cancel', untrack, { once: true });
}

/**
 * Cancels any running WAAPI drop animations inside `root` without altering
 * `element.style.translate`, restoring resting CSS transform cleanly.
 */
export function cancelGalleryDrops(root: HTMLElement): void {
  const set = activeAnimationsByRoot.get(root);
  if (!set) return;
  for (const anim of [...set]) {
    anim.cancel();
  }
  set.clear();
}

/**
 * Drops visible home gallery images strictly downward from above the viewport
 * into their exact scroll/layout coordinates on the GPU compositor thread.
 * Uses WAAPI `transform: translate3d(...)` + `opacity` (never overwrites CSS `translate`).
 */
export function animateGalleryDropIn(
  root: HTMLElement,
  options: { selector?: string; reduceMotion?: boolean; includeWordmarks?: boolean } = {}
): () => void {
  const selector = options.selector ?? '.free-image';
  const includeWordmarks = options.includeWordmarks ?? true;
  const tiles = [...root.querySelectorAll<HTMLElement>(selector)];
  const wordmarks = includeWordmarks
    ? [...root.querySelectorAll<HTMLElement>('.hero-wordmark-back, .hero-wordmark-front')]
    : [];

  cancelGalleryDrops(root);
  for (const el of tiles) el.classList.remove('is-drop-hidden');
  for (const el of wordmarks) el.classList.remove('is-drop-hidden');

  if (options.reduceMotion) {
    return () => {};
  }

  const vh = window.innerHeight;
  const animations: Animation[] = [];

  tiles.forEach((tile, index) => {
    const rect = tile.getBoundingClientRect();
    const nearView =
      rect.width > 0 &&
      rect.height > 0 &&
      rect.bottom > -vh * 0.2 &&
      rect.top < vh * 1.15;

    if (!nearView) return;

    const { delayHash, durationHash, spanHash } = tileDropMetrics(index);
    const startY = Math.round(-(rect.bottom + 80 + spanHash * 150));
    const delay = Math.round((0.02 + delayHash * 0.34) * 1000);
    const duration = Math.round((0.68 + durationHash * 0.38) * 1000);

    const anim = tile.animate(
      [
        { transform: `translate3d(0, ${startY}px, 0) scale(0.985)`, opacity: 0 },
        { transform: 'translate3d(0, 0px, 0) scale(1)', opacity: 1 },
      ],
      {
        duration,
        delay,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        fill: 'both',
      }
    );

    trackAnimation(root, anim);
    animations.push(anim);
    anim.finished
      .then(() => {
        anim.cancel();
      })
      .catch(() => {});
  });

  wordmarks.forEach((mark) => {
    const anim = mark.animate(
      [
        { transform: 'translate3d(0, calc(-50% - 26px), 0)', opacity: 0 },
        { transform: 'translate3d(0, -50%, 0)', opacity: 1 },
      ],
      {
        duration: 640,
        delay: 120,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        fill: 'both',
      }
    );
    trackAnimation(root, anim);
    animations.push(anim);
    anim.finished
      .then(() => {
        anim.cancel();
      })
      .catch(() => {});
  });

  return () => {
    for (const anim of animations) {
      anim.cancel();
    }
  };
}

/**
 * Drops visible home gallery images straight down past the bottom of the screen
 * with staggered, non-uniform timing on the GPU compositor thread.
 */
export function animateGalleryDropOut(
  root: HTMLElement,
  options: { clickedSrc?: string; reduceMotion?: boolean } = {}
): void {
  const tiles = [...root.querySelectorAll<HTMLElement>('.free-image')];
  const wordmarks = [...root.querySelectorAll<HTMLElement>('.hero-wordmark-back, .hero-wordmark-front')];

  cancelGalleryDrops(root);

  if (options.reduceMotion) {
    for (const tile of tiles) tile.classList.add('is-drop-hidden');
    for (const mark of wordmarks) mark.classList.add('is-drop-hidden');
    return;
  }

  const vh = window.innerHeight;
  tiles.forEach((tile, index) => {
    const rect = tile.getBoundingClientRect();
    const inView =
      rect.width > 0 &&
      rect.height > 0 &&
      rect.bottom > -40 &&
      rect.top < vh + 40;

    if (!inView) {
      tile.classList.add('is-drop-hidden');
      return;
    }

    const { delayHash, durationHash, spanHash } = tileDropMetrics(index + 17);
    const isClicked = Boolean(options.clickedSrc && tile.dataset.diffusionSrc === options.clickedSrc);
    const dropDistance = Math.round(vh - rect.top + 90 + spanHash * 140);
    const delay = Math.round((delayHash * 0.2 + (isClicked ? 0.04 : 0)) * 1000);
    const duration = Math.round((0.38 + durationHash * 0.24) * 1000);

    const anim = tile.animate(
      [
        { transform: 'translate3d(0, 0px, 0)', opacity: 1 },
        { transform: `translate3d(0, ${dropDistance}px, 0)`, opacity: 0 },
      ],
      {
        duration,
        delay,
        easing: 'cubic-bezier(0.55, 0.055, 0.675, 0.19)',
        fill: 'forwards',
      }
    );
    trackAnimation(root, anim);
    anim.finished
      .then(() => {
        tile.classList.add('is-drop-hidden');
        anim.cancel();
      })
      .catch(() => {});
  });

  wordmarks.forEach((mark) => {
    const anim = mark.animate(
      [
        { transform: 'translate3d(0, -50%, 0)', opacity: 1 },
        { transform: 'translate3d(0, calc(-50% + 26px), 0)', opacity: 0 },
      ],
      {
        duration: 300,
        delay: 20,
        easing: 'cubic-bezier(0.55, 0.055, 0.675, 0.19)',
        fill: 'forwards',
      }
    );
    trackAnimation(root, anim);
    anim.finished
      .then(() => {
        mark.classList.add('is-drop-hidden');
        anim.cancel();
      })
      .catch(() => {});
  });
}
