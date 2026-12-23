'use client';

type SnapListener = (target: HTMLElement | null, clientX?: number, clientY?: number) => void;

export type GalleryCursorState = {
  label: string;
  x: number;
  y: number;
};

type GalleryCursorListener = (state: GalleryCursorState | null) => void;

let listener: SnapListener | null = null;
let galleryListener: GalleryCursorListener | null = null;
let activeOwnerEl: HTMLElement | null = null;
let morphingState = false;

export function subscribeMenuSnap(nextListener: SnapListener | null): void {
  listener = nextListener;
}

export function subscribeGalleryCursor(nextListener: GalleryCursorListener | null): void {
  galleryListener = nextListener;
}

export function setGalleryCursorState(state: GalleryCursorState | null): void {
  galleryListener?.(state);
}

export function setGlobalCursorMorphing(active: boolean): void {
  morphingState = active;
}

export function isGlobalCursorMorphing(): boolean {
  return morphingState;
}

export function isMenuSnapCursorVisible(): boolean {
  return activeOwnerEl !== null;
}

export function snapMenuCursorTo(
  targetElement: HTMLElement,
  clientX?: number,
  clientY?: number
): void {
  activeOwnerEl = targetElement;
  listener?.(targetElement, clientX, clientY);
}

export function hideMenuSnapCursor(owner?: HTMLElement | null): void {
  if (owner && activeOwnerEl && activeOwnerEl !== owner) return;
  if (!activeOwnerEl) return;
  activeOwnerEl = null;
  listener?.(null);
}
