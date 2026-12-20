'use client';

import { useCallback, useEffect, useRef } from 'react';
import { exhibitRoutePath, exhibits, type Exhibit } from '@/foundation/works-data';

const STATE_KEY = 'vinhTienHomeFilmstrip';
type FilmstripEntry = { exhibitId: string; imageSrc: string };

function applicationState(): Record<string, unknown> {
  const state = { ...window.history.state };
  // Next's patched history methods copy their own internal state.
  delete state.__NA;
  delete state.__PRIVATE_NEXTJS_INTERNALS_TREE;
  return state;
}

function readEntry(state: unknown): { exhibit: Exhibit; imageSrc: string } | null {
  if (!state || typeof state !== 'object') return null;
  const entry = (state as Record<string, unknown>)[STATE_KEY] as Partial<FilmstripEntry> | undefined;
  if (!entry || typeof entry.exhibitId !== 'string' || typeof entry.imageSrc !== 'string') return null;
  const exhibit = exhibits.find((item) => item.id === entry.exhibitId);
  if (!exhibit || ![exhibit.image, ...exhibit.images].includes(entry.imageSrc)) return null;
  if (window.location.pathname !== exhibitRoutePath(exhibit)) return null;
  return { exhibit, imageSrc: entry.imageSrc };
}

/** Home owns only its own history marker; Next owns the rest of the state. */
export function useHomeFilmstripHistory(
  onOpen: (exhibit: Exhibit, imageSrc: string) => void,
  onClose: () => void,
) {
  const handlers = useRef({ onOpen, onClose });
  handlers.current = { onOpen, onClose };

  useEffect(() => {
    const onPopState = (event: PopStateEvent) => {
      const entry = readEntry(event.state);
      if (entry) handlers.current.onOpen(entry.exhibit, entry.imageSrc);
      else handlers.current.onClose();
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const push = useCallback((exhibit: Exhibit, imageSrc: string) => {
    window.history.pushState(
      { ...applicationState(), [STATE_KEY]: { exhibitId: exhibit.id, imageSrc } },
      '',
      exhibitRoutePath(exhibit),
    );
  }, []);

  const clear = useCallback(() => {
    if (!readEntry(window.history.state)) return;
    const state = applicationState();
    delete state[STATE_KEY];
    window.history.replaceState(state, '', '/');
  }, []);

  return { push, clear };
}
