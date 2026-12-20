export type FocalPoint = {
  fx: number;
  fy: number;
};

export type CoverMorphTransform = {
  tx: number;
  ty: number;
  sx: number;
  sy: number;
  innerTx: number;
  innerTy: number;
  innerSx: number;
  innerSy: number;
};

/**
 * Parses a CSS `background-position` or `object-position` string (e.g. "50% 22%", "center center")
 * into normalized focal fractions `{ fx, fy }` in [0, 1].
 */
export function parseFocalPosition(value: string | null | undefined, fallback: FocalPoint = { fx: 0.5, fy: 0.5 }): FocalPoint {
  if (!value) return fallback;
  const parts = value.trim().split(/\s+/);
  const parseAxis = (token: string | undefined, fb: number): number => {
    if (!token) return fb;
    if (token === 'left' || token === 'top') return 0;
    if (token === 'center') return 0.5;
    if (token === 'right' || token === 'bottom') return 1;
    if (token.endsWith('%')) {
      const n = Number.parseFloat(token);
      if (Number.isFinite(n)) return Math.max(0, Math.min(1, n / 100));
    }
    return fb;
  };
  return {
    fx: parseAxis(parts[0], fallback.fx),
    fy: parseAxis(parts[1] ?? parts[0], fallback.fy),
  };
}

/**
 * Uniform cover scale factor mapping natural dimensions `(natW, natH)`
 * to fully cover a viewport of `(viewW, viewH)`.
 */
export function coverScale(viewW: number, viewH: number, natW: number, natH: number): number {
  return Math.max(viewW / Math.max(natW, 1), viewH / Math.max(natH, 1));
}

/**
 * Computes exact GPU transforms for a single uncropped `<img>` sized once to
 * `(natW * refScale, natH * refScale)` centered inside `inner`, inside an `overflow: hidden`
 * `box` whose layout size is `(baseW, baseH)`.
 *
 * Guarantees pixel-exact visual parity with CSS `background-size: cover` / `object-fit: cover`
 * AND `background-position: (fx*100)% (fy*100)%` at every viewport size `(curW, curH)`.
 */
export function computeCoverMorph(params: {
  baseW: number;
  baseH: number;
  curW: number;
  curH: number;
  tx: number;
  ty: number;
  natW: number;
  natH: number;
  refScale: number;
  fx: number;
  fy: number;
  extraZoom?: number;
}): CoverMorphTransform {
  const {
    baseW,
    baseH,
    curW,
    curH,
    tx,
    ty,
    natW,
    natH,
    refScale,
    fx,
    fy,
    extraZoom = 1,
  } = params;

  const safeBaseW = Math.max(baseW, 1);
  const safeBaseH = Math.max(baseH, 1);
  const sx = Math.max(curW / safeBaseW, 0.001);
  const sy = Math.max(curH / safeBaseH, 0.001);

  const curCover = coverScale(curW, curH, natW, natH) * extraZoom;
  const drawW = natW * curCover;
  const drawH = natH * curCover;

  // Screen-space offset from viewport center matching CSS cover position (fx, fy)
  const imgCenterX = (curW - drawW) * (fx - 0.5);
  const imgCenterY = (curH - drawH) * (fy - 0.5);

  const imgScale = curCover / Math.max(refScale, 0.0001);

  // Divide by box scale (sx, sy) because `inner` is transformed inside `box`
  return {
    tx,
    ty,
    sx,
    sy,
    innerTx: imgCenterX / sx,
    innerTy: imgCenterY / sy,
    innerSx: imgScale / sx,
    innerSy: imgScale / sy,
  };
}

export function formatBoxTransform(m: CoverMorphTransform): string {
  return `translate3d(${m.tx.toFixed(2)}px, ${m.ty.toFixed(2)}px, 0px) scale(${m.sx.toFixed(5)}, ${m.sy.toFixed(5)})`;
}

export function formatInnerTransform(m: CoverMorphTransform): string {
  return `translate3d(${m.innerTx.toFixed(2)}px, ${m.innerTy.toFixed(2)}px, 0px) scale(${m.innerSx.toFixed(5)}, ${m.innerSy.toFixed(5)})`;
}
