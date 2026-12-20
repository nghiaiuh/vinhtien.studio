# Animation Lifecycle

Home's single gallery uses WAAPI drop transitions and a virtual scroll loop; `gallery-drop-transitions.ts` cancels previous drops before starting new ones. `useHomeFilmstripSession` owns open/close timers, cancels pending frames and gallery animations on teardown, and Home pauses Lenis and distortion while the viewer is open.

Filmstrip uses GSAP for its wipe and a WebGL carousel for drag, wheel and automatic movement. When paused or under reduced motion, its renderer sleeps once motion settles and wakes for input, resize, fades and completed texture loads. Each renderer cancels scheduled work and deletes GPU resources on disposal. A lost context restores DOM visibility; contexts recreate resources after restoration, with a DOM Filmstrip fallback while images are unavailable.

`useModalDialog` owns the scroll lock and focus trap. Escape and Tab target the nested lightbox first, then Filmstrip. The lightbox restores its initiating focus on close; Home stores the original gallery control.
