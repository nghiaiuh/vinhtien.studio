---
name: browser-testing
description: Run real-browser verification of creative frontend routes and interactions. Use for browser or viewport coverage, functional journeys, regressions, failure states, and reproducible evidence.
---

# Browser Testing

## Workflow

1. Select the changed routes and observable acceptance criteria. Use the project’s existing runner or approved browser surface, choosing browser engines and viewport or device profiles based on the feature’s risks.
2. Navigate through normal entry points and exercise direct URLs, history, keyboard, touch or emulation, reduced motion, and loading or failure states as relevant. Assert user-visible outcomes with stable role or label locators when possible.
3. Inspect page and console errors, failed requests, overflow, focus, and layout changes during interaction. For visual evidence, stabilize fonts, data, time, and motion. Preserve images or traces for diagnosing failures.
4. Reproduce and fix in-scope failures, then rerun the affected journey and a related stable path. Report the actual engines, profiles, and uncovered cases. Treat viewport or device emulation as separate from real-device observation.

## Examples

- Gallery dialog. Open an item, navigate with keys, close with Escape, and assert focus returns to the originating control.
- GPU-backed route. Exercise the fallback in a browser without the required graphics capability and verify meaningful content remains usable.

## Validate

Record browser, viewport, route, steps, expected outcome, and result for failures. Review screenshot differences before accepting baselines and require behavior assertions for interactive success.

References for reproducible profiles and evidence. [Playwright emulation](https://playwright.dev/docs/emulation) and [Playwright visual comparisons](https://playwright.dev/docs/test-snapshots)
