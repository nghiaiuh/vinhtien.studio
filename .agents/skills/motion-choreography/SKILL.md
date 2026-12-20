---
name: motion-choreography
description: Plan and implement the timing, priority, and lifecycle of motion within a page or component. Use for staggered reveals, scroll-linked sequences, loaders, and coordinated microinteractions.
---

# Motion Choreography

## Workflow

1. Define the stable before and after states and identify which motion explains state or directs attention. Create a timeline with triggers, delays, overlap, easing, and ownership per property.
2. Choose predictable feedback for frequent controls. Reserve longer movement for a deliberate scene. Prototype transforms and opacity first and inspect the cost of any animated paint-heavy effects.
3. Keep reading and interaction available while motion runs. Build an equivalent settled or simplified state for reduced motion. Offer pause or stop where ongoing automatic movement requires it.
4. Connect initiation and teardown to state and visibility. When motion is interrupted, reverse from the current state or settle to the latest intent. Cancel animation frames, observers, and timelines when their owner unmounts.

## Examples

- Project index. Reveal title and image in one coordinated beat and make each project link immediately operable.
- Scroll narrative. Synchronize labels with a diagram’s progress, while reduced motion presents each labeled phase as a stable section.

## Validate

Replay fast, reverse, change the motion preference, and navigate away mid-animation. Inspect a constrained device or trace for dropped frames and confirm each element returns to a valid visual and interactive state.

References for animation timing and moving content. [W3C Web Animations](https://www.w3.org/TR/web-animations-1/) and [W3C pause, stop, hide guidance](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide)
