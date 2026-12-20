---
name: web-performance
description: Measure and improve load, responsiveness, layout stability, and rendering cost on visual websites. Use for Core Web Vitals, media delivery, long tasks, and heavy animation or 3D bottlenecks.
---

# Web Performance

## Workflow

1. Record route, viewport, browser, device or throttling, cache state, and user path. Separate field data from lab runs and identify the actual LCP element, slow interaction, unstable region, or dropped-frame sequence.
2. Diagnose the largest contributor first. For LCP, distinguish server delay, resource load delay, transfer, and rendering delay. For interaction latency, inspect input delay, handler processing, and presentation delay.
3. Fix the relevant dependency. Prioritize the critical asset, reserve geometry, reduce main-thread work, or lower render cost. Preserve readability and task completion before enabling optional effects.
4. Repeat the same test conditions after changes. Compare several runs, record relevant payload and rendering deltas, and inspect the target interaction and visual quality at the new settings.

## Examples

- Image hero. Confirm the actual LCP candidate, make its source discoverable in initial HTML, right-size it, and remeasure resource start and display.
- 3D route. Measure a representative interaction, then choose a capped drawing-buffer scale and pause out-of-view rendering if those costs dominate.

## Validate

Record comparable before and after measurements with their environment and route. Verify slow-load behavior, no new layout movement, and usable interaction on a representative constrained device. Label field or device coverage gaps.

References for metric definitions and LCP diagnosis. [Chrome web.dev Web Vitals](https://web.dev/articles/vitals) and [Chrome web.dev LCP optimization](https://web.dev/articles/optimize-lcp)
