---
name: kinetic-image-choreography
description: Design, customize, and implement fluid WebGL + GSAP + Lenis image motion inspired by premotio.com. Use for continuous morphing image topologies (field, helix, ring, carousel, stack, alternating marquee lanes), exponential scroll/pointer damping, curved image planes, and velocity-linked optical blur/chromatic shaders.
---

# Kinetic Image Choreography

Fluid motion systems keep image planes alive in a single persistent coordinate space so cards continuously morph between spatial topologies with optical velocity feedback rather than popping, swapping DOM/canvas layers abruptly, or fading out between sections.

## Five Core Methods Distilled from Premotio

1. **Single Persistent Stage & Parametric Morphing**
   - Keep one persistent viewport stage (`canvas` + synchronized DOM hit/HUD layer) across beats instead of unmounting galleries per section.
   - Express every layout as a pure topology function `(index, total, scrollProgress, pointer, viewport) -> Pose { x, y, z, rotX, rotY, rotZ, scale, bend, opacity }` and interpolate poses across scroll or timeline segments with `smoothstep`.
2. **Frame-Rate-Independent Exponential Damping**
   - Smooth all scroll (`Lenis`), camera look (`pointerX/Y`), hover lift, and topology transitions in one `requestAnimationFrame` / `gsap.ticker` loop:
     ```ts
     const alpha = 1 - Math.exp(-lambda * Math.min(dtSec, 0.05));
     current += (target - current) * alpha;
     ```
   - Typical `lambda`: camera follow `1.4–3.2` (slow & dreamy), scroll coast `6–9`, hover focus `8–12`. Never mix CSS `transition` on coordinates already updated per frame.
3. **Subdivided Plane Bending & Back-to-Front Depth**
   - Use subdivided quad strips/grids (e.g., `12×8` segments) when curving cards along rings, helixes, or cylindrical carousels (`z -= bend * sin(localX)` / quadratic arc).
   - Enable depth testing or sort cards back-to-front by view-space `z` every frame to guarantee clean overlaps without z-fighting.
4. **Velocity-Linked Optical Shaders (Motion Blur + Chromatic Dispersion)**
   - Compute instantaneous card displacement `vel2D = (x - prevX, y - prevY) / dt` (plus angular spin).
   - In the fragment shader, sample `3–5` taps along `velDir * velocityBlur` and split RGB channels slightly (`uChromatic * edgeFalloff`) along the motion vector so high-speed sweeps feel filmic and continuous.
5. **Artifact-Free Texture Pipeline (Zero Refocus Pop)**
   - Reuse bounded pre-sized variants (`768px` / `1024px`) via `src/core/webgl/shader-utils.ts` (`createImageTextureLoader`) with `mipmaps: false` when exact sharp 1:1 matching with DOM overlays is required (avoid forcing small power-of-two downscales during scroll/rest handoffs).
   - Warm upcoming viewport textures ahead of scroll and dispose GPU buffers/programs on unmount.

## Customizable Topologies & Knobs

Adjust these parameters directly when specifying or customizing an effect:

| Parameter | Options / Range | Default | Effect |
| :--- | :--- | :--- | :--- |
| `topology` | `field \| helix \| ring \| carousel \| stack \| marquee` | `carousel` | Spatial curve arranging the cards |
| `axis` | `horizontal \| vertical` | `horizontal` | Primary scroll & lane axis |
| `lanes` | `1 – 5` | `3` | Number of staggered rows/columns |
| `count` | `4 – 36` | `15` | Active cards in the topology |
| `planeSize` | `140px – 420px` | `240px` | Base card dimension (scales with viewport) |
| `gap` | `8% – 85%` of card size | `42%` | Breathing space between neighbors |
| `cornerRadius` | `0px – 18px` | `4px` | SDF card corner rounding |
| `bendStrength` | `0.0 – 0.45` | `0.18` | Cylindrical/arc curvature intensity |
| `motionMode` | `continuous \| stepped` | `continuous` | Constant drift/scroll vs. beat-snapped |
| `direction` | `forward \| reverse` | `forward` | Primary flow polarity |
| `alternate` | `true \| false` | `true` | Opposing flow per odd/even lane |
| `velocityBlur` | `0.0 – 0.025` | `0.008` | Multi-tap blur amplitude during speed peaks |
| `chromatic` | `0.0 – 0.015` | `0.006` | Optical RGB edge split at velocity peaks |
| `dampingLambda` | `1.2 – 10.0` | `2.8` | Camera & parallax inertia smoothness |

### Preset Recipes

- **Scattered Orbital Field:** `topology: 'field'`, tilted `rotX/Y/Z` per card, `dampingLambda: 1.8`, subtle depth blur on far cards, strong `chromatic` when entering/leaving viewport.
- **Radial Fan / Deck Ring:** `topology: 'ring'`, `theta = (i / N) * 2π + spin`, `rotY = theta + 0.12π`, tight `radius = 0.23 * min(vw, vh)`, painter-sorted by `z`. Ideal for collection transitions.
- **Spiral Helix Tunnel:** `topology: 'helix'`, advance both `theta` and `z` monotonically with `scrollProgress` so cards sweep from deep horizon past camera periphery.
- **3-Lane Architectural Wall (100lostspecies / Premotio Marquee):** `lanes: 3`, staggered horizontal offsets (`-0.38`, `0`, `+0.36` col), `alternate: true` or unified auto-cruise + cursor-linked Y camera pan (`±0.55 * rowSpacing`) with `dampingLambda: 1.4`.

## Architecture Integration in This Repo

- Place WebGL shaders, topology solvers, and texture caching in `src/core/webgl/`.
- Keep smooth scroll (`Lenis`), snapshot bridges, and pointer telemetry in `src/core/interaction/`.
- Coordinate GSAP timelines, `gsap.ticker`, and DOM accessibility/HUD overlays (`Fraunces` + `Be Vietnam Pro` labels projected from WebGL rects) inside `src/features/`.
- Respect `prefers-reduced-motion: reduce`: bypass WebGL loop motion and render a settled CSS Grid (`perspective` hover only) with immediate readability.

## Validation

1. Verify `tsc --noEmit` and `npm run lint` (architecture layer boundaries & cycles).
2. Inspect via Playwright at desktop (`1440×900`) and mobile (`390×844`) across load, rapid wheel bursts, pointer corners, and hover states—confirming zero shader link warnings, crisp image sharpness during rest-to-motion handoffs, and full GPU cleanup on route exit.
