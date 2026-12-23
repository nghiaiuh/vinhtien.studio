'use client';

import { useEffect, useRef } from 'react';
import { useReducedMotion } from './useReducedMotion';
import { hasFineHoverPointer } from './pointer-env';
import {
  hideMenuSnapCursor,
  setGlobalCursorMorphing,
  subscribeGalleryCursor,
  subscribeMenuSnap,
  type GalleryCursorState,
} from './menu-snap-cursor';

const BASE_BOX = 100;
const REST_SIZE = 12;
const CIRCLE_SIZE = 20;
const CARET_WIDTH = 3.5;
const CARET_MIN_H = 20;
const CARET_MAX_H = 84;

// Shared square <-> circle morph timing (single source of truth across Home, /objects & all routes)
const CIRCLE_MORPH_IN_S = 0.5;
const CIRCLE_MORPH_OUT_S = 0.42;
const CIRCLE_SNAP_EXIT_S = 0.16;

// Staging buffers so enter/leave animations always read clearly even during rapid sweeps
const ENTER_HOLD_MS = 115; // Hold cursor width at button center before widening to full button
const LEAVE_HOLD_MS = 95;  // Keep button width briefly on exit before shrinking back to cursor

// Smooth exponential damping rates (frame-rate independent)
const FREE_POS_LAMBDA = 28;
const PULL_POS_LAMBDA = 18;
const EXPAND_SIZE_LAMBDA = 11;
const SHRINK_SIZE_LAMBDA = 13;
const CARET_SIZE_LAMBDA = 16;
const SETTLE_EPS = 0.08;

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

type CaretPositionDoc = Document & {
  caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null;
};

/** Returns a crisp vertical bar height when (x, y) sits directly over selectable copyable text, else 0. */
function measureSelectableTextHeight(x: number, y: number, hit: HTMLElement): number {
  if (hit.closest('a, button, [role="button"], [data-cursor-expand], .objects-ws-info')) {
    return 0;
  }

  let textNode: Node | null = null;
  let offset = 0;

  if (typeof document.caretRangeFromPoint === 'function') {
    const range = document.caretRangeFromPoint(x, y);
    if (range) {
      textNode = range.startContainer;
      offset = range.startOffset;
    }
  } else {
    const pos = (document as CaretPositionDoc).caretPositionFromPoint?.(x, y);
    if (pos) {
      textNode = pos.offsetNode;
      offset = pos.offset;
    }
  }

  if (!textNode || textNode.nodeType !== Node.TEXT_NODE) return 0;
  const content = textNode.nodeValue ?? '';
  if (!content.trim()) return 0;

  const owner = textNode.parentElement;
  if (!owner || owner.closest('a, button, [role="button"], [data-cursor-expand], .objects-ws-info')) {
    return 0;
  }
  const style = window.getComputedStyle(owner);
  if (style.userSelect === 'none' || style.pointerEvents === 'none') {
    return 0;
  }

  const len = content.length;
  const range = document.createRange();
  const start = Math.max(0, Math.min(offset, len - 1));
  const end = Math.min(len, start + 1);
  range.setStart(textNode, start);
  range.setEnd(textNode, end);
  let rect = range.getBoundingClientRect();

  if (rect.width === 0 && rect.height === 0 && start > 0) {
    range.setStart(textNode, start - 1);
    range.setEnd(textNode, start);
    rect = range.getBoundingClientRect();
  }
  if (rect.height <= 0) return 0;

  const padX = 8;
  const padY = 4;
  if (
    x < rect.left - padX ||
    x > rect.right + padX ||
    y < rect.top - padY ||
    y > rect.bottom + padY
  ) {
    return 0;
  }

  return Math.min(CARET_MAX_H, Math.max(CARET_MIN_H, Math.round(rect.height * 1.18)));
}

export default function GlobalCursor() {
  const cursorRef = useRef<HTMLDivElement | null>(null);
  const shapeRef = useRef<HTMLSpanElement | null>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const cursor = cursorRef.current;
    const shape = shapeRef.current;
    if (!cursor || !shape || !hasFineHoverPointer() || reduceMotion) {
      return;
    }

    const label = cursor.querySelector<HTMLElement>('[data-global-cursor-label]');

    let rafId = 0;
    let lastTime = 0;
    let hasPosition = false;
    let visible = false;
    let currentMode: 'default' | 'ring' | 'expand' | 'snap' | 'caret' = 'default';
    let currentLabel = '';
    let galleryState: GalleryCursorState | null = null;
    let caretH = CARET_MIN_H;

    // Continuous cursor physics state (single GPU element shared across all pages)
    let curX = 0;
    let curY = 0;
    let curW = REST_SIZE;
    let curH = REST_SIZE;
    let curR = 0;
    let circleProgress = 0;
    let lastWrittenR = -1;

    let mouseX = -1;
    let mouseY = -1;

    // Magnetic menu-button snap state
    let snapTarget: HTMLElement | null = null;
    let snapCx = 0;
    let snapCy = 0;
    let snapW = REST_SIZE;
    let snapH = REST_SIZE;
    let snapEnteredAt = 0;
    let snapLeftAt = 0;
    let leaveHoldW = REST_SIZE;
    let leaveHoldH = REST_SIZE;

    const writeTransform = () => {
      cursor.style.transform = `translate3d(${curX.toFixed(2)}px, ${curY.toFixed(2)}px, 0px)`;
      shape.style.transform = `translate3d(-50%, -50%, 0px) scale(${(curW / BASE_BOX).toFixed(4)}, ${(curH / BASE_BOX).toFixed(4)})`;
      const roundedR = Number(curR.toFixed(2));
      if (roundedR !== lastWrittenR) {
        lastWrittenR = roundedR;
        shape.style.borderRadius = `${roundedR}%`;
      }
    };

    const syncVisibility = (nextVisible: boolean) => {
      if (nextVisible === visible) return;
      visible = nextVisible;
      cursor.classList.toggle('is-visible', visible);
    };

    const syncModeClasses = (
      mode: 'default' | 'ring' | 'expand' | 'snap' | 'caret',
      text = ''
    ) => {
      if (mode !== currentMode) {
        currentMode = mode;
        cursor.classList.toggle('is-ring', mode === 'ring');
        cursor.classList.toggle('is-expand', mode === 'expand');
        cursor.classList.toggle('is-snap', mode === 'snap');
        cursor.classList.toggle('is-caret', mode === 'caret');
      }
      if (label && text !== currentLabel) {
        currentLabel = text;
        label.textContent = text;
      }
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      lastTime = 0;
    };

    const measureSnapTarget = (el: HTMLElement): boolean => {
      const labelEl = el.querySelector<HTMLElement>('span') ?? el;
      const r = labelEl.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return false;
      const padX = Math.max(4, Math.round(r.height * 0.14));
      const padY = Math.max(8, Math.round(r.height * 0.44));
      snapCx = r.left + r.width * 0.5;
      snapCy = r.top + r.height * 0.5;
      snapW = r.width + padX;
      snapH = r.height + padY;
      return true;
    };

    const wakeLoop = () => {
      if (!rafId) {
        lastTime = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const tick = (now: number) => {
      rafId = 0;
      const dt = lastTime ? Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000)) : 1 / 60;
      lastTime = now;

      let targetX = mouseX;
      let targetY = mouseY;
      const targetCircle =
        !snapTarget && (currentMode === 'ring' || currentMode === 'expand') ? 1 : 0;
      let targetW =
        currentMode === 'ring' || currentMode === 'expand'
          ? CIRCLE_SIZE
          : currentMode === 'caret'
            ? CARET_WIDTH
            : REST_SIZE;
      let targetH = currentMode === 'caret' ? caretH : targetW;
      let posLambda = FREE_POS_LAMBDA;
      let sizeLambda = currentMode === 'caret' ? CARET_SIZE_LAMBDA : SHRINK_SIZE_LAMBDA;
      let waitingTimer = false;

      if (snapTarget && snapTarget.isConnected) {
        targetX = snapCx;
        targetY = snapCy;
        posLambda = PULL_POS_LAMBDA;
        const elapsedSinceEnter = now - snapEnteredAt;
        if (elapsedSinceEnter < ENTER_HOLD_MS) {
          // Stage 1 (enter lead-in): pull into button center at cursor width x button height
          targetW = REST_SIZE;
          targetH = snapH;
          sizeLambda = PULL_POS_LAMBDA;
          waitingTimer = true;
        } else {
          // Stage 2 (expand): widen symmetrically outward to cover full button
          targetW = snapW;
          targetH = snapH;
          sizeLambda = EXPAND_SIZE_LAMBDA;
        }
      } else {
        if (snapTarget && !snapTarget.isConnected) {
          snapTarget = null;
          snapLeftAt = now;
          leaveHoldW = curW;
          leaveHoldH = curH;
        }
        const elapsedSinceLeave = snapLeftAt > 0 ? now - snapLeftAt : Infinity;
        if (elapsedSinceLeave < LEAVE_HOLD_MS) {
          // Stage 3 (leave hold): keep button width briefly while following mouse out
          targetW = leaveHoldW;
          targetH = leaveHoldH;
          waitingTimer = true;
        } else if (snapLeftAt > 0 && Math.abs(curW - targetW) < 0.8 && Math.abs(curH - targetH) < 0.8) {
          snapLeftAt = 0;
        }
      }

      const posAlpha = 1 - Math.exp(-posLambda * dt);
      const sizeAlpha = 1 - Math.exp(-sizeLambda * dt);
      curX += (targetX - curX) * posAlpha;
      curY += (targetY - curY) * posAlpha;

      // Advance unified square <-> circle morph progress so every route shares exact timing & curve
      if (targetCircle > circleProgress) {
        circleProgress = Math.min(targetCircle, circleProgress + dt / CIRCLE_MORPH_IN_S);
      } else if (targetCircle < circleProgress) {
        const outS = snapTarget ? CIRCLE_SNAP_EXIT_S : CIRCLE_MORPH_OUT_S;
        circleProgress = Math.max(targetCircle, circleProgress - dt / outS);
      }
      const easedCircle = easeInOutCubic(circleProgress);
      curR = 50 * easedCircle;

      const isSquareOrCircle =
        !snapTarget &&
        snapLeftAt === 0 &&
        currentMode !== 'caret' &&
        Math.abs(curW - curH) < 0.8;

      if (isSquareOrCircle) {
        const morphedSize = REST_SIZE + (CIRCLE_SIZE - REST_SIZE) * easedCircle;
        curW = morphedSize;
        curH = morphedSize;
      } else {
        curW += (targetW - curW) * sizeAlpha;
        curH += (targetH - curH) * sizeAlpha;
      }

      const isMorphing =
        snapTarget !== null ||
        snapLeftAt > 0 ||
        (currentMode !== 'expand' &&
          currentMode !== 'ring' &&
          currentMode !== 'caret' &&
          circleProgress === 0 &&
          (Math.abs(curW - REST_SIZE) > 1.2 || Math.abs(curH - REST_SIZE) > 1.2));
      setGlobalCursorMorphing(isMorphing);

      // Stay visible whenever magnetically snapped OR finishing its shrink tail back to 12x12
      if (snapTarget !== null || isMorphing) {
        syncVisibility(hasPosition);
      }

      const settled =
        !waitingTimer &&
        Math.abs(targetCircle - circleProgress) < 0.001 &&
        Math.abs(targetX - curX) < SETTLE_EPS &&
        Math.abs(targetY - curY) < SETTLE_EPS &&
        Math.abs(targetW - curW) < SETTLE_EPS &&
        Math.abs(targetH - curH) < SETTLE_EPS;

      if (settled) {
        curX = targetX;
        curY = targetY;
        circleProgress = targetCircle;
        curR = 50 * easeInOutCubic(targetCircle);
        curW = targetW;
        curH = targetH;
        writeTransform();
        lastTime = 0;
        return;
      }

      writeTransform();
      rafId = window.requestAnimationFrame(tick);
    };

    // Subscribe to DifferenceButton hover enter/leave commands
    subscribeMenuSnap((target, clientX, clientY) => {
      const now = performance.now();
      if (target) {
        if (!measureSnapTarget(target)) return;
        const wasSnapped = snapTarget !== null;
        snapTarget = target;
        snapLeftAt = 0;

        if (!hasPosition) {
          const sx = clientX ?? snapCx;
          const sy = clientY ?? snapCy;
          mouseX = sx;
          mouseY = sy;
          curX = sx;
          curY = sy;
          curW = REST_SIZE;
          curH = REST_SIZE;
          curR = 0;
          circleProgress = 0;
          hasPosition = true;
          writeTransform();
        }

        // Only apply enter lead-in pause when arriving from outside the menu;
        // gliding directly from one menu button to another transitions continuously
        if (!wasSnapped) {
          snapEnteredAt = now;
        }
        syncModeClasses('snap');
        setGlobalCursorMorphing(true);
        syncVisibility(true);
        wakeLoop();
      } else {
        if (!snapTarget) return;
        snapTarget = null;
        snapLeftAt = now;
        leaveHoldW = curW;
        leaveHoldH = curH;
        syncModeClasses('default');
        wakeLoop();
      }
    });

    // Subscribe to Home gallery tile hover state (shares the exact same cursor element & morph engine)
    subscribeGalleryCursor((state) => {
      galleryState = state;
      if (snapTarget) return;
      if (!state) {
        return;
      }
      mouseX = state.x;
      mouseY = state.y;
      if (!hasPosition || !visible) {
        hasPosition = true;
        curX = state.x;
        curY = state.y;
        writeTransform();
      }
      if (state.label) {
        syncModeClasses('expand', state.label);
      } else {
        syncModeClasses('default', '');
      }
      syncVisibility(true);
      wakeLoop();
    });

    const evaluateHit = (x: number, y: number, hit: HTMLElement | null) => {
      mouseX = x;
      mouseY = y;

      if (!hit || !hit.isConnected) {
        if (!snapTarget) syncVisibility(false);
        return;
      }

      if (hit.closest('input, textarea, select')) {
        if (!snapTarget) syncVisibility(false);
        return;
      }

      // When snapped to a menu button, keep cursor visible & owned by the magnetic snap
      if (snapTarget) {
        wakeLoop();
        return;
      }

      // While pointer is inside Home gallery canvas, useHomePointerEffects supplies the tile hover label
      if (galleryState && hit.closest('.hero, .free-gallery')) {
        wakeLoop();
        return;
      }

      if (!hasPosition) {
        hasPosition = true;
        curX = x;
        curY = y;
        curW = REST_SIZE;
        curH = REST_SIZE;
        writeTransform();
      }

      // Only treat active menu-exit shrink as shrinking; never fight steady-state expand/ring/caret size
      const isShrinking =
        snapLeftAt > 0 ||
        (currentMode !== 'expand' &&
          currentMode !== 'ring' &&
          currentMode !== 'caret' &&
          circleProgress === 0 &&
          (Math.abs(curW - REST_SIZE) > 1.2 || Math.abs(curH - REST_SIZE) > 1.2));

      if (!visible) {
        // Snap position when reappearing so cursor never streaks from an old corner
        curX = x;
        curY = y;
        writeTransform();
      }

      const expandTarget = hit.closest<HTMLElement>('[data-cursor-expand]');
      if (expandTarget && !isShrinking) {
        syncModeClasses('expand', expandTarget.dataset.cursorExpand ?? '');
      } else if (!isShrinking) {
        const nextCaretH = measureSelectableTextHeight(x, y, hit);
        if (nextCaretH > 0) {
          caretH = nextCaretH;
          syncModeClasses('caret', '');
        } else {
          syncModeClasses('default', '');
        }
      } else {
        syncModeClasses('default', '');
      }

      syncVisibility(true);
      wakeLoop();
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      evaluateHit(
        event.clientX,
        event.clientY,
        event.target instanceof HTMLElement ? event.target : null
      );
    };

    const onCursorRefresh = () => {
      if (mouseX < 0 || mouseY < 0) return;
      const el = document.elementFromPoint(mouseX, mouseY);
      evaluateHit(mouseX, mouseY, el instanceof HTMLElement ? el : null);
    };

    const onResize = () => {
      if (snapTarget && snapTarget.isConnected) {
        measureSnapTarget(snapTarget);
        wakeLoop();
      }
    };

    const onLeaveWindow = (event: PointerEvent) => {
      if (!event.relatedTarget) {
        stopLoop();
        snapTarget = null;
        snapLeftAt = 0;
        hasPosition = false;
        setGlobalCursorMorphing(false);
        syncVisibility(false);
      }
    };

    const onBlur = () => {
      stopLoop();
      snapTarget = null;
      snapLeftAt = 0;
      hasPosition = false;
      setGlobalCursorMorphing(false);
      syncVisibility(false);
      hideMenuSnapCursor();
    };

    document.documentElement.classList.add('has-global-cursor');
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('vt:cursor-refresh', onCursorRefresh);
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('pointerout', onLeaveWindow, { passive: true });
    window.addEventListener('blur', onBlur);

    return () => {
      subscribeMenuSnap(null);
      subscribeGalleryCursor(null);
      setGlobalCursorMorphing(false);
      stopLoop();
      cursor.classList.remove('is-visible', 'is-ring', 'is-expand', 'is-snap', 'is-caret');
      shape.style.removeProperty('border-radius');
      document.documentElement.classList.remove('has-global-cursor');
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('vt:cursor-refresh', onCursorRefresh);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('pointerout', onLeaveWindow);
      window.removeEventListener('blur', onBlur);
    };
  }, [reduceMotion]);

  return (
    <div ref={cursorRef} className="global-cursor" aria-hidden="true">
      <span className="global-cursor__label" data-global-cursor-label />
      <span ref={shapeRef} className="global-cursor__shape" />
    </div>
  );
}
