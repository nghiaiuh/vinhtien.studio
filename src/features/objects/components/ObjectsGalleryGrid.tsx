'use client';

import { useEffect, useRef, type CSSProperties, type RefObject } from 'react';

type ObjectsGalleryGridProps = {
  images: string[];
  categoryTitle: string;
  subcategoryKey: string;
  active: boolean;
  ariaLabel?: string;
  scrollRootRef?: RefObject<HTMLElement | null>;
};

/** Computes exact repeating 7-image / 3-row coordinates matching reference gallery layout:
 *  Row 1: [0] [1] [ ]
 *  Row 2: [ ] [2] [3]
 *  Row 3: [4] [5] [6]
 */
function getGridPlacement(index: number): { gridRow: number; gridColumn: number } {
  const cycle = Math.floor(index / 7);
  const slot = index % 7;
  const baseRow = cycle * 3;
  switch (slot) {
    case 0:
      return { gridRow: baseRow + 1, gridColumn: 1 };
    case 1:
      return { gridRow: baseRow + 1, gridColumn: 2 };
    case 2:
      return { gridRow: baseRow + 2, gridColumn: 2 };
    case 3:
      return { gridRow: baseRow + 2, gridColumn: 3 };
    case 4:
      return { gridRow: baseRow + 3, gridColumn: 1 };
    case 5:
      return { gridRow: baseRow + 3, gridColumn: 2 };
    default:
      return { gridRow: baseRow + 3, gridColumn: 3 };
  }
}

export default function ObjectsGalleryGrid({
  images,
  categoryTitle,
  subcategoryKey,
  active,
  ariaLabel,
  scrollRootRef,
}: ObjectsGalleryGridProps) {
  const itemRefs = useRef<(HTMLElement | null)[]>([]);

  // Exact quynh.moe/playground scroll reveal: add .is-in once each tile enters the right scroll viewport
  useEffect(() => {
    if (!active) return;
    const nodes = itemRefs.current.filter((el): el is HTMLElement => Boolean(el));
    if (!nodes.length) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      nodes.forEach((node) => node.classList.add('is-in'));
      return;
    }

    const root = scrollRootRef?.current ?? null;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target as HTMLElement;
          el.classList.add('is-in');
          observer.unobserve(el);
        }
      },
      {
        root,
        threshold: 0.08,
        rootMargin: '0px 0px -2% 0px',
      }
    );

    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [active, subcategoryKey, images.length, scrollRootRef]);

  return (
    <div
      key={subcategoryKey}
      className={`objects-gallery-grid${active ? ' is-active' : ''}`}
      role="list"
      aria-label={ariaLabel ?? categoryTitle}
    >
      {images.map((src, idx) => {
        const placement = getGridPlacement(idx);
        // Gentle cascade only on the first visible rows when opening; scrolled-in tiles trigger immediately
        const delaySec = idx < 7 ? `${(0.14 + idx * 0.055).toFixed(3)}s` : '0s';
        return (
          <figure
            key={`${subcategoryKey}-${src}-${idx}`}
            ref={(el) => {
              itemRefs.current[idx] = el;
            }}
            role="listitem"
            className="objects-gallery-item"
            style={
              {
                gridRow: placement.gridRow,
                gridColumn: placement.gridColumn,
                '--td': delaySec,
              } as CSSProperties
            }
          >
            <span className="objects-gallery-media">
              <img
                src={src}
                alt={`${categoryTitle} — ${idx + 1}`}
                loading={idx < 7 ? 'eager' : 'lazy'}
                decoding="async"
                draggable={false}
              />
            </span>
          </figure>
        );
      })}
    </div>
  );
}
