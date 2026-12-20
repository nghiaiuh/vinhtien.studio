import { parseFocalPosition, type FocalPoint } from './cover-morph';

export type ObjectsCategoryId =
  | 'tuong-thu'
  | 'phu-dieu-kien-truc'
  | 'canh-quan-san-vuon'
  | 'da-trang-tri';

export type RectSnapshot = {
  left: number;
  top: number;
  width: number;
  height: number;
};

export type ObjectsEntrySnapshot = {
  categoryId: ObjectsCategoryId;
  exhibitId: string;
  boxId?: string;
  imageSrc: string;
  sourceRect: RectSnapshot;
  objectPosition: string;
  sourceFocal: FocalPoint;
  naturalWidth: number;
  naturalHeight: number;
  homeScrollY: number;
  homeGalleryOffset: number;
  capturedAt: number;
};

export type ObjectsReturnSnapshot = {
  categoryId: ObjectsCategoryId;
  exhibitId?: string;
  boxId?: string;
  imageSrc: string;
  sourceRect: RectSnapshot;
  objectPosition: string;
  sourceFocal: FocalPoint;
  naturalWidth: number;
  naturalHeight: number;
  homeScrollY: number;
  homeGalleryOffset: number;
  scrimOpacity: number;
  capturedAt: number;
};

const EXHIBIT_CATEGORY_MAP: Record<string, ObjectsCategoryId> = {
  'tuong-soi': 'tuong-thu',
  'tuong-thu-composite': 'tuong-thu',
  'tuong-ngua': 'tuong-thu',
  'tuong-ha-ma': 'tuong-thu',
  'tuong-rong': 'tuong-thu',
  'tuong-ga': 'tuong-thu',
  'tuong-kangaroo': 'tuong-thu',
  'tuong-te-giac': 'tuong-thu',
  'tuong-co-san-vuon': 'tuong-thu',
  'tuong-trau-muc-dong': 'tuong-thu',
  'huou-trong-vuon-tham-khao': 'tuong-thu',
  'tham-khao-tuong-huou-san-vuon': 'tuong-thu',

  'phu-dieu-kien-truc': 'phu-dieu-kien-truc',
  'tham-khao-phu-dieu-da': 'phu-dieu-kien-truc',

  'ho-ca-koi-viet-sing': 'canh-quan-san-vuon',
  'hon-non-bo-hon-3': 'canh-quan-san-vuon',
  'hon-non-bo-hon-4': 'canh-quan-san-vuon',
  'tham-khao-san-vuon-non-bo': 'canh-quan-san-vuon',
  'tham-khao-ho-koi-biet-thu': 'canh-quan-san-vuon',
  'khu-du-lich-son-tien': 'canh-quan-san-vuon',
  'khu-du-lich-vuon-xoai': 'canh-quan-san-vuon',
  'khu-du-lich-dai-nam': 'canh-quan-san-vuon',

  'da-tu-nhien-phu-son': 'da-trang-tri',
  'hon-gia-da': 'da-trang-tri',
  'hon-gia-da-ha-noi': 'da-trang-tri',
  'tham-khao-ang-nuoc-da-bazan': 'da-trang-tri',
};

let pendingEntrySnapshot: ObjectsEntrySnapshot | null = null;
let entryConsumeTimer: number | null = null;

let lastHomeContext: {
  categoryId: ObjectsCategoryId;
  exhibitId: string;
  boxId?: string;
  imageSrc: string;
  homeScrollY: number;
  homeGalleryOffset: number;
} | null = null;

let liveHomeGalleryOffset = 0;

let pendingReturnSnapshot: ObjectsReturnSnapshot | null = null;
let returnConsumeTimer: number | null = null;

export function resolveCategoryForExhibit(exhibitId: string): ObjectsCategoryId | null {
  return EXHIBIT_CATEGORY_MAP[exhibitId] ?? null;
}

export function setSavedHomeGalleryOffset(offset: number): void {
  liveHomeGalleryOffset = offset;
}

export function getSavedHomeGalleryOffset(): number {
  return liveHomeGalleryOffset;
}

/**
 * Scans currently visible `.free-image` tiles on the Home page when the user clicks `/objects`.
 * Picks the most prominent, center-aligned visible work, saves Home scroll context for return,
 * stores its live viewport rect for FLIP morphing, and gently retreats sibling Home elements.
 */
export function captureHomeContextForObjects(): ObjectsEntrySnapshot | null {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;

  const tiles = Array.from(document.querySelectorAll<HTMLElement>('.free-image[data-exhibit-id]'));
  if (!tiles.length) {
    pendingEntrySnapshot = null;
    return null;
  }

  const vw = window.innerWidth || 1440;
  const vh = window.innerHeight || 900;
  const cx = vw * 0.5;
  const cy = vh * 0.5;
  const maxDist = Math.hypot(cx, cy) || 1;
  const viewportArea = Math.max(1, vw * vh);

  let bestTile: HTMLElement | null = null;
  let bestSnapshot: ObjectsEntrySnapshot | null = null;
  let bestScore = -1;

  for (const tile of tiles) {
    const exhibitId = tile.dataset.exhibitId;
    const imageSrc = tile.dataset.diffusionSrc;
    if (!exhibitId || !imageSrc) continue;

    const categoryId = resolveCategoryForExhibit(exhibitId);
    if (!categoryId) continue;

    const rect = tile.getBoundingClientRect();
    if (rect.width < 40 || rect.height < 40) continue;

    const visLeft = Math.max(0, rect.left);
    const visRight = Math.min(vw, rect.right);
    const visTop = Math.max(0, rect.top);
    const visBottom = Math.min(vh, rect.bottom);
    const visW = Math.max(0, visRight - visLeft);
    const visH = Math.max(0, visBottom - visTop);
    const visibleArea = visW * visH;
    if (visibleArea < 1600) continue;

    const tileCx = (visLeft + visRight) * 0.5;
    const tileCy = (visTop + visBottom) * 0.5;
    const distNorm = Math.hypot(tileCx - cx, tileCy - cy) / maxDist;
    const areaNorm = visibleArea / viewportArea;

    const score = areaNorm * 2.4 + Math.max(0, 1 - distNorm) * 1.5;
    if (score > bestScore) {
      bestScore = score;
      bestTile = tile;
      const bgSpan = tile.querySelector<HTMLElement>(':scope > span');
      const bgPos = bgSpan ? getComputedStyle(bgSpan).backgroundPosition : '50% 22%';
      const sourceFocal = parseFocalPosition(bgPos, { fx: 0.5, fy: 0.22 });
      const naturalWidth = Number.parseFloat(tile.dataset.naturalW ?? '') || 0;
      const naturalHeight = Number.parseFloat(tile.dataset.naturalH ?? '') || 0;
      bestSnapshot = {
        categoryId,
        exhibitId,
        boxId: tile.dataset.boxId,
        imageSrc,
        sourceRect: {
          left: rect.left,
          top: rect.top,
          width: rect.width,
          height: rect.height,
        },
        objectPosition: bgPos,
        sourceFocal,
        naturalWidth,
        naturalHeight,
        homeScrollY: window.scrollY || 0,
        homeGalleryOffset: liveHomeGalleryOffset,
        capturedAt: Date.now(),
      };
    }
  }

  if (entryConsumeTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(entryConsumeTimer);
    entryConsumeTimer = null;
  }
  pendingEntrySnapshot = bestSnapshot;

  if (bestSnapshot) {
    lastHomeContext = {
      categoryId: bestSnapshot.categoryId,
      exhibitId: bestSnapshot.exhibitId,
      boxId: bestSnapshot.boxId,
      imageSrc: bestSnapshot.imageSrc,
      homeScrollY: bestSnapshot.homeScrollY,
      homeGalleryOffset: bestSnapshot.homeGalleryOffset,
    };
  }

  // Gently retreat non-selected Home elements while keeping the chosen image steady
  if (bestTile) {
    for (const tile of tiles) {
      if (tile === bestTile) continue;
      tile.style.transition = 'opacity 0.24s ease, transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)';
      tile.style.opacity = '0';
      tile.style.transform = 'translate3d(0, 26px, 0)';
    }
    document
      .querySelectorAll<HTMLElement>('.hero-wordmark-back, .hero-wordmark-front')
      .forEach((mark) => {
        mark.style.transition = 'opacity 0.22s ease';
        mark.style.opacity = '0';
      });
  }

  return bestSnapshot;
}

/**
 * Peeks the Home-to-Objects morph snapshot (valid for 3.5 seconds).
 * Leaves the snapshot intact across React StrictMode's synchronous double-mount,
 * then expires it automatically after `graceMs` so subsequent visits start fresh.
 */
export function consumeObjectsEntrySnapshot(graceMs = 350): ObjectsEntrySnapshot | null {
  const snap = pendingEntrySnapshot;
  if (!snap) return null;
  if (Date.now() - snap.capturedAt > 3500) {
    pendingEntrySnapshot = null;
    return null;
  }
  if (typeof window !== 'undefined' && entryConsumeTimer === null) {
    entryConsumeTimer = window.setTimeout(() => {
      entryConsumeTimer = null;
      if (pendingEntrySnapshot === snap) {
        pendingEntrySnapshot = null;
      }
    }, graceMs);
  }
  return snap;
}

/**
 * Captures the active visible slide on `/objects` when navigating back to Home (`/`).
 * Preserves exact Home scroll state so the returning image flies seamlessly back into its slot
 * without re-running the Home drop-in reset animation.
 */
export function captureObjectsContextForHome(): ObjectsReturnSnapshot | null {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;

  const slides = Array.from(
    document.querySelectorAll<HTMLElement>('.objects-ws-slide[data-category-id]')
  );
  if (!slides.length) {
    pendingReturnSnapshot = null;
    return null;
  }

  const panel = document.querySelector<HTMLElement>('.objects-panel-right');
  const panelRect = panel?.getBoundingClientRect();
  const targetCx = panelRect
    ? panelRect.left + panelRect.width * 0.5
    : window.innerWidth * 0.7;
  const targetCy = panelRect
    ? panelRect.top + panelRect.height * 0.5
    : window.innerHeight * 0.5;

  let bestSlide: HTMLElement | null = null;
  let bestScore = -1;

  for (const slide of slides) {
    const style = getComputedStyle(slide);
    if (style.visibility === 'hidden' || Number(style.opacity) < 0.15) continue;
    const rect = slide.getBoundingClientRect();
    if (rect.width < 60 || rect.height < 60) continue;
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const dist = Math.hypot(cx - targetCx, cy - targetCy);
    const score = rect.width * rect.height - dist * 220;
    if (score > bestScore) {
      bestScore = score;
      bestSlide = slide;
    }
  }

  if (!bestSlide) {
    pendingReturnSnapshot = null;
    return null;
  }

  const img = bestSlide.querySelector<HTMLImageElement>('img');
  const imageSrc = img?.getAttribute('src') ?? '';
  const categoryId = bestSlide.dataset.categoryId as ObjectsCategoryId | undefined;
  if (!categoryId || !imageSrc) {
    pendingReturnSnapshot = null;
    return null;
  }

  const rect = bestSlide.getBoundingClientRect();
  const scrimEl = bestSlide.querySelector<HTMLElement>('.objects-ws-scrim');
  const scrimOpacityRaw = scrimEl
    ? Number.parseFloat(getComputedStyle(scrimEl).opacity)
    : Number.parseFloat(bestSlide.style.getPropertyValue('--slide-scrim'));
  const scrimOpacity = Number.isFinite(scrimOpacityRaw)
    ? Math.max(0, Math.min(1, scrimOpacityRaw)) * 0.42
    : 0.42;
  const imgObjPos = img ? getComputedStyle(img).objectPosition : '50% 50%';
  const sourceFocal = parseFocalPosition(imgObjPos, { fx: 0.5, fy: 0.5 });

  const sameCategory = lastHomeContext?.categoryId === categoryId;
  const snap: ObjectsReturnSnapshot = {
    categoryId,
    exhibitId: sameCategory ? lastHomeContext?.exhibitId : undefined,
    boxId: sameCategory ? lastHomeContext?.boxId : undefined,
    imageSrc,
    sourceRect: {
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height,
    },
    objectPosition: imgObjPos,
    sourceFocal,
    naturalWidth: img?.naturalWidth || 0,
    naturalHeight: img?.naturalHeight || 0,
    homeScrollY: lastHomeContext?.homeScrollY ?? 0,
    homeGalleryOffset: lastHomeContext?.homeGalleryOffset ?? liveHomeGalleryOffset,
    scrimOpacity,
    capturedAt: Date.now(),
  };

  if (returnConsumeTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(returnConsumeTimer);
    returnConsumeTimer = null;
  }
  pendingReturnSnapshot = snap;
  return snap;
}

export function peekObjectsReturnSnapshot(): ObjectsReturnSnapshot | null {
  if (!pendingReturnSnapshot) return null;
  if (Date.now() - pendingReturnSnapshot.capturedAt > 4000) {
    pendingReturnSnapshot = null;
    return null;
  }
  return pendingReturnSnapshot;
}

export function hasPendingReturnToHome(): boolean {
  return peekObjectsReturnSnapshot() !== null;
}

export function consumeObjectsReturnSnapshot(graceMs = 350): ObjectsReturnSnapshot | null {
  const snap = peekObjectsReturnSnapshot();
  if (!snap) return null;
  if (typeof window !== 'undefined' && returnConsumeTimer === null) {
    returnConsumeTimer = window.setTimeout(() => {
      returnConsumeTimer = null;
      if (pendingReturnSnapshot === snap) {
        pendingReturnSnapshot = null;
      }
    }, graceMs);
  }
  return snap;
}
