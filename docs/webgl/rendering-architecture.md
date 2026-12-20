# WebGL Rendering Architecture

Three WebGL 1 renderers share `shader-utils.ts` for bounded texture caches, deduplicated loads and variants. A cache generation invalidates requests made before a context is lost or cleared.

- `stochastic-diffusion.ts`: an on-demand canvas attached to the hovered `.free-image`.
- `scroll-image-distortion.ts`: a fixed canvas draws visible gallery images during scrolling and hands back to DOM images when settled. Geometry registration does not load all textures.
- `filmstrip-viewer.ts`: draws a carousel and schedules frames for motion, input, texture completion, fades and resize. It sleeps when paused and settled.

All three rebuild GPU programs, buffers and uniforms after context restoration. The scroll and hover effects leave DOM images visible while unavailable; Filmstrip displays an interactive DOM fallback until an image has actually been drawn after restoration. Texture memory estimates do not include driver allocations or mipmap overhead.
