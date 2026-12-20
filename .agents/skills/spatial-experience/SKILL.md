---
name: spatial-experience
description: Design navigation and orientation in a spatial web experience. Use for virtual rooms, camera paths, hotspots, depth-based storytelling, and the visitor’s sense of position and control.
---

# Spatial Experience

## Workflow

1. Map the experience as stops, sightlines, destinations, and exits. Decide what a visitor can accomplish at each stop and what should remain visible for orientation.
2. Block the spatial path with simple geometry. Set camera height, field of view, movement limits, collision expectations, and readable hotspot positions. Reveal destinations through landmarks or labeled navigation.
3. Define a stable entry point and a path to any important destination through DOM controls. Offer jump-to-stop and return actions so choosing a destination remains practical with keyboard, touch, or reduced motion.
4. Use authored camera moves for deliberate transitions and constrained navigation where exploration serves the content. Plan safe interruption, an equivalent non-spatial view for essential content, and behavior for narrow or short screens.

## Examples

- Virtual exhibition. Offer room entry from a labeled map and an item list that reaches the same work with no camera movement.
- Building tour. Give each floor a named stop, orient visitors using the stair or atrium as a landmark, and include an immediate floor selector.

## Validate

Enter from a direct link and recover after changing rooms, interrupting moves, or using Back. Verify that hotspots remain readable and usable on small displays and that disabling motion or graphics still exposes essential destinations.

References for motion options and structured navigation. [W3C animation from interactions guidance](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html) and [WHATWG navigation sections](https://html.spec.whatwg.org/multipage/sections.html#the-nav-element)
