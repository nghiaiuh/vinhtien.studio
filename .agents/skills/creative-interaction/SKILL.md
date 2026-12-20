---
name: creative-interaction
description: Design and implement playful, expressive controls with explicit affordances and input equivalents. Use for drag, hover, scrub, pointer-following, and direct manipulation interaction design.
---

# Creative Interaction

## Workflow

1. Write the user action, response, and visible affordance. Sketch idle, active, completed, unavailable, and cancelled states. Choose whether input previews a change, commits it, or does both at different moments.
2. Prefer semantic controls for the underlying task. Add keyboard, touch, and pointer paths at design time. If an interaction uses dragging, provide a comparable single-pointer action without dragging alongside keyboard operation.
3. Use Pointer Events for shared pointer handling and pointer capture for a drag that must continue beyond its source. Scope touch-action narrowly. Handle cancellation, lost capture, movement thresholds, and repeated actions.
4. Keep state outside decorative movement. Support honest loading and failure feedback, respect reduced motion, and preserve native scroll or selection where users still need it.

For reference-inspired effects, identify the observed trigger and response before proposing an implementation; never present a shader or pointer response as verified without evidence. Compare a layered-image or CSS prototype with WebGL only when needed, and specify static, touch and reduced-motion states. For Vĩnh Tiến consult `knowledge/design-language-vinh-tien.md`.

## Examples

- Before-and-after viewer. Use a labeled slider with arrow controls and add buttons for common comparison positions.
- Sortable collection. Add direct dragging, a keyboard-accessible move action, and click or tap controls to move an item without dragging.

## Validate

Complete each action with keyboard, touch, and mouse. Verify cancellation, focus feedback, touch scroll near the component, repeated activation, and consistency of outcomes across input methods.

References for event semantics and draggable controls. [W3C Pointer Events](https://www.w3.org/TR/pointerevents3/) and [W3C dragging movements guidance](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html)
