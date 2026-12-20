# Animation System

| Motion | Owner | Engine |
| --- | --- | --- |
| Preloader | `Preloader.tsx` | RAF and CSS |
| Gallery drop transitions | `gallery-drop-transitions.ts` | WAAPI |
| Gallery loop and pointer | `useVirtualGalleryLoop.ts`, `useHomePointerEffects.ts` | RAF, GSAP and CSS |
| Filmstrip wipe and carousel | `FilmstripOverlay.tsx`, `filmstrip-viewer.ts` | GSAP and WebGL |
| Scroll distortion and hover diffusion | `src/core/webgl/` | WebGL; hover uses GSAP progress |

Reduced motion disables Home's custom pointer and distortion, makes gallery transitions immediate and disables automatic Filmstrip movement. See `timeline-lifecycle.md` for cleanup and modal ownership.
