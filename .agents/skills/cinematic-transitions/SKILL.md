---
name: cinematic-transitions
description: Design and implement continuity across routes, scenes, or major UI states with cuts, fades, wipes, or shared elements. Use when the motion bridges meaningful before and after views.
---

# Cinematic Transitions

## Workflow

1. Name the navigation or state change, its direction, and the point that should remain recognizable during the handoff. Select one continuity device and specify what happens on back navigation.
2. Sketch start, midpoint, and destination frames. Resolve stacking, clipping, image fitting, and destination content readiness before animating. Keep navigation intent, history, and focus independent of animation completion.
3. Use the project’s established mechanism or feature-detect an appropriate View Transition API path. Apply one unique shared-element name per matched element in each state. Keep the underlying update available when the feature is absent.
4. Define cancellation for rapid actions, slow destination data, and viewport changes. Give reduced motion an immediate change or brief opacity-only cue as appropriate.

## Examples

- Collection detail. Match the selected image between thumbnail and story while leaving the detail heading available as soon as navigation completes.
- Exhibition chapters. Fade between established chapter anchors and preserve correct history when a reader navigates back during the fade.

## Validate

Test forward and back, direct URL entry, rapid clicks, loading failures, reduced motion, and unsupported browsers. Look for duplicate images, blank frames, missing focus, and mismatches between visible and actual destinations.

References for view transitions and motion accessibility. [W3C CSS View Transitions](https://www.w3.org/TR/css-view-transitions-1/) and [W3C animation from interactions guidance](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html)
