---
name: creative-frontend
description: Implement a visually directed website or component in the project’s frontend stack. Use to translate compositions, interaction, and responsive assets into production structure and styling.
---

# Creative Frontend

## Workflow

1. Inspect existing routes, components, tokens, conventions, and build commands. Map the approved design to content structure, layout systems, component boundaries, and state ownership.
2. Build one representative slice with real text and media, semantic landmarks, and native controls. Resolve width, spacing, and type before adding animated or GPU-rendered layers.
3. Extend the slice using existing components where their contracts fit. Keep page-specific composition local, and extract repeated rules when they share purpose and behavior. Put enhancements behind a reliable baseline.
4. Verify loading, empty, error, and interactive states through normal app entry points. Review screenshots at the widths where real content alters the composition and correct the root layout or state issue.

## Examples

- Studio portfolio. Build a typographic introduction and project sequence with a consistent content model and optional hover previews.
- Event landing page. Implement an image-led introduction, schedule blocks, and a clear registration action, with responsive slots for editorial imagery.

## Validate

Run the project’s available checks and production build. Inspect the rendered page, keyboard behavior, slow asset loads, and changed routes. Check narrow, intermediate, and wide layouts using actual content.

References for document semantics and layout. [WHATWG HTML sections](https://html.spec.whatwg.org/multipage/sections.html) and [W3C CSS Grid](https://www.w3.org/TR/css-grid-1/)
