'use client';

import {
  forwardRef,
  useEffect,
  useRef,
  type ButtonHTMLAttributes,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import Link, { type LinkProps } from 'next/link';
import { hideMenuSnapCursor, snapMenuCursorTo } from './menu-snap-cursor';

type BaseProps = {
  children: ReactNode;
  className?: string;
  inverse?: boolean;
  /** Keep snap cursor alive when leaving a link inside a grouped nav container. */
  preserveGapOnLeave?: boolean;
  /** Keep snap cursor visible after click when the control remains interactive under the cursor. */
  keepSnapOnClick?: boolean;
};

type ButtonVariantProps = BaseProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
    href?: undefined;
  };

type LinkVariantProps = BaseProps &
  Omit<LinkProps, 'children'> & {
    href: string;
    onPointerEnter?: (event: ReactPointerEvent<HTMLAnchorElement>) => void;
    onPointerLeave?: (event: ReactPointerEvent<HTMLAnchorElement>) => void;
    onClick?: (event: ReactMouseEvent<HTMLAnchorElement>) => void;
    'aria-label'?: string;
  };

export type DifferenceButtonProps = ButtonVariantProps | LinkVariantProps;

function makeSnapEvents<T extends HTMLElement>(
  preserveGapOnLeave: boolean,
  keepSnapOnClick: boolean,
  onPointerEnter?: (event: ReactPointerEvent<T>) => void,
  onPointerLeave?: (event: ReactPointerEvent<T>) => void,
  onClick?: (event: ReactMouseEvent<T>) => void
) {
  return {
    onPointerEnter: (event: ReactPointerEvent<T>) => {
      if (event.pointerType === 'mouse') {
        snapMenuCursorTo(event.currentTarget, event.clientX, event.clientY);
      }
      onPointerEnter?.(event);
    },
    onPointerLeave: (event: ReactPointerEvent<T>) => {
      if (!preserveGapOnLeave) hideMenuSnapCursor(event.currentTarget);
      onPointerLeave?.(event);
    },
    onClick: (event: ReactMouseEvent<T>) => {
      if (!keepSnapOnClick) hideMenuSnapCursor();
      onClick?.(event);
    },
  };
}

/**
 * Shared menu-style button/link that uses tight sans typography with difference-blended
 * snap-box hover animation (`.menu-link-cursor`) and yields `.global-cursor`.
 */
export const DifferenceButton = forwardRef<
  HTMLButtonElement | HTMLAnchorElement,
  DifferenceButtonProps
>(function DifferenceButton(
  {
    children,
    className,
    inverse = false,
    preserveGapOnLeave = false,
    keepSnapOnClick = false,
    ...rest
  },
  forwardedRef
) {
  const localRef = useRef<HTMLElement | null>(null);

  const assignRef = (node: HTMLButtonElement | HTMLAnchorElement | null) => {
    localRef.current = node;
    if (typeof forwardedRef === 'function') forwardedRef(node);
    else if (forwardedRef) forwardedRef.current = node;
  };

  useEffect(() => {
    return () => {
      if (localRef.current) hideMenuSnapCursor(localRef.current);
    };
  }, []);

  const combinedClassName = [
    'vt-diff-button',
    inverse ? 'vt-diff-button--inverse' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  if ('href' in rest && typeof rest.href === 'string') {
    const { href, onPointerEnter, onPointerLeave, onClick, ...linkProps } = rest;
    const snapEvents = makeSnapEvents(
      preserveGapOnLeave,
      keepSnapOnClick,
      onPointerEnter,
      onPointerLeave,
      onClick
    );

    return (
      <Link
        {...linkProps}
        ref={assignRef as (node: HTMLAnchorElement | null) => void}
        href={href}
        data-menu-snap=""
        className={combinedClassName}
        {...snapEvents}
      >
        <span>{children}</span>
      </Link>
    );
  }

  const { type = 'button', onPointerEnter, onPointerLeave, onClick, ...buttonProps } =
    rest as ButtonVariantProps;
  const snapEvents = makeSnapEvents(
    preserveGapOnLeave,
    keepSnapOnClick,
    onPointerEnter,
    onPointerLeave,
    onClick
  );

  return (
    <button
      {...buttonProps}
      ref={assignRef as (node: HTMLButtonElement | null) => void}
      type={type}
      data-menu-snap=""
      className={combinedClassName}
      {...snapEvents}
    >
      <span>{children}</span>
    </button>
  );
});
