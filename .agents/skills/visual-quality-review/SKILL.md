---
name: visual-quality-review
description: Review rendered creative work for hierarchy, typography, composition, media, interaction polish, and visible regressions. Use for screenshot-based design critique and actionable visual QA.
---

# Visual Quality Review

## Workflow

1. Identify the brief, visual direction, and expected states. Capture the real browser render and record route, viewport, state, and reference when one exists. Review the first screen, key transitions, and a useful point below the fold.
2. Inspect focal hierarchy, type scale, line breaks, spacing, alignment, media crops, contrast, and feedback. Compare narrow, intermediate, and wide compositions, and watch key movement at normal speed.
3. Separate observable defects from design judgments by describing the affected behavior and evidence. Trace each issue to its owning token, component, asset, or rule before proposing a correction. Prioritize task-blocking and repeated defects.
4. If edits are in scope, fix the root issue and recapture matching states. Keep before and after framing comparable so intentional changes are clear.

## Examples

- Landing page. Flag a headline line break that obscures the action at an intermediate width and identify the max-width constraint responsible.
- Portfolio detail. Compare crop and contrast in desktop and mobile captures, then verify the replacement portrait crop preserves subject and label.

## Validate

Every finding has a reproducible viewport or state and a concrete impact. Confirm corrected states visually, and identify any surfaces unavailable for review.

References for contrast and comparable captures. [W3C contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) and [Playwright visual comparisons](https://playwright.dev/docs/test-snapshots)
