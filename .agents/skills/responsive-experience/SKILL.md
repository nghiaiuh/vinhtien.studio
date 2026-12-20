---
name: responsive-experience
description: Adapt layout, assets, controls, and visual pacing across sizes and input modes. Use for mobile composition, breakpoints, art-directed crops, orientation, and content reflow.
---

# Responsive Experience

## Workflow

1. Identify what must stay visible, actionable, and in order. Use real copy, long labels, and actual media to find widths where line lengths, alignment, or affordances fail.
2. Make the baseline fluid with explicit minimums, maximums, and intrinsic sizing. Add breakpoints at layout failures. Use component container queries when local space drives the component’s change and the project supports them.
3. Redesign dense compositions for narrow and short screens. Preserve useful source order, provide alternate crops when needed, and account for touch, focus, reduced motion, and changing viewport height.
4. Test each breakpoint on both sides and resize during interaction. Ensure fixed and sticky content does not cover focused items and that content expansion, browser chrome, and on-screen keyboards leave key controls reachable.

## Examples

- Split hero. Recompose image, headline, and action into a portrait-led mobile layout, using a dedicated crop and preserving the main action.
- Dense gallery. Fit thumbnails by minimum useful width and replace hover discovery with visible labels in coarse-pointer layouts.

## Validate

Inspect narrow and wide widths, short landscape, text enlargement, and meaningful keyboard order. Confirm ordinary content reflows at 320 CSS pixels without losing content or requiring two-dimensional scrolling.

References for accessibility and responsive delivery. [W3C reflow guidance](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) and [WHATWG picture element](https://html.spec.whatwg.org/multipage/embedded-content.html#the-picture-element)
