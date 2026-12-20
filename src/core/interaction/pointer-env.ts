/** Shared fine-pointer detection and global cursor suppression selectors. */

export const CURSOR_SUPPRESS_SELECTOR =
  '[data-menu-snap], .main-nav a, .mobile-site-nav a';

export const MENU_NAV_CONTAINER_SELECTOR = '.main-nav, .mobile-site-nav';

export const HOME_UI_BLOCKER_SELECTOR =
  '.site-header .brand, .site-header .main-nav, .site-header .mobile-menu-toggle, .home-corner-bar a';

export function hasFineHoverPointer(): boolean {
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

export function isCoarsePointer(): boolean {
  return window.matchMedia('(pointer: coarse)').matches;
}
