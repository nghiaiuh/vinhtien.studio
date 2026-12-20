---
name: immersive-gallery
description: Design and build browsable galleries with curated image sequences, detail views, and orientation cues. Use for exhibitions, photographic collections, and visually led archives with inspectable items.
---

# Immersive Gallery

## Workflow

1. Choose the browsing model from the collection and task. A scan-first grid suits comparison. A sequenced viewer suits close inspection or a curated order. Assign stable item IDs and define how users return to the place they left.
2. Specify the entry view, current item, neighboring items, exit controls, and empty or failed media states. Put titles, credits, and important descriptions in the DOM. Give each crop a purpose and preserve original framing in the detail view when it matters.
3. Implement links for shareable item pages or dialog behavior for temporary inspection. In a modal, set and contain focus appropriately, support Escape, and restore focus on close.
4. Load the current media first and reserve its dimensions. Use a constrained policy for adjacent prefetching. Pair swipes or wheel interactions with visible, keyboard-accessible controls.

## Examples

- Exhibition archive. Pair a scan-friendly thumbnail grid with item URLs and return the visitor to the previously selected artwork.
- Portfolio contact sheet. Open a detail dialog with captions, zoom, and previous and next buttons, while preserving the underlying scroll position.

## Validate

Test first and last items, direct entry, back navigation, touch, keyboard, focus restoration, slow media, and absent images. Confirm a visitor can tell where they are without a transition.

References for viewer focus and alternatives for images. [W3C ARIA modal dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) and [W3C Images Tutorial](https://www.w3.org/WAI/tutorials/images/)
