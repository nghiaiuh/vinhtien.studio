# Scroll System

Home uses Lenis for document scrolling and `useVirtualGalleryLoop` for the single cyclic gallery configured in `gallery-layouts.ts`. The loop intercepts wheel, touch and keyboard while active, preserves its offset while Filmstrip is open and coordinates pointer and scroll distortion effects.

Filmstrip has its own carousel gestures rather than a nested Lenis scroller. Opening the modal stops Home Lenis and resets competing pointer/distortion effects. `useModalDialog` restores the previous body overflow after the last active dialog is closed.
