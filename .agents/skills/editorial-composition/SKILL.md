---
name: editorial-composition
description: Compose content-heavy pages with an editorial grid, reading rhythm, typographic hierarchy, and deliberately paced media. Use for articles, reports, catalogues, and editorial portfolios.
---

# Editorial Composition

## Workflow

1. Build the reading order from real content. Set separate roles for headline, deck, body, captions, and metadata. Identify the action or section a reader should be able to find while skimming.
2. Define a comfortable body measure and line height, then establish grid lines and spacing from that reading column. Test type at likely content lengths before changing sizes to balance a specific headline.
3. Give wide images, related notes, and pull quotes defined grid positions. Place captions next to their media in source order and keep any repeated decorative quote out of the accessibility tree.
4. Reflow when the reading measure, caption width, or composition breaks. Keep the DOM sequence meaningful in every layout and give full-bleed elements boundaries that preserve readable margins around neighboring text.

## Examples

- Photo essay. Alternate wide images with narrow text passages and align the captions with a consistent column edge.
- Studio index. Use an asymmetric project grid with a fixed title and year treatment, then stack cards in the same logical order on small screens.

## Validate

Read and tab through the document in source order. Review a narrow viewport, long titles, missing images, text enlargement, and the transition between full-width media and reading columns.

References for grid ordering and document structure. [W3C CSS Grid](https://www.w3.org/TR/css-grid-1/) and [WHATWG HTML sections](https://html.spec.whatwg.org/multipage/sections.html)
