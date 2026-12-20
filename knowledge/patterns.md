# Starting patterns and effects

These are proposals, not verified descriptions of reference implementations. Select based on content; establish measured budgets per project.

| Pattern | Content and navigation | Requirements and risks | Responsive adaptation |
| --- | --- | --- | --- |
| Horizontal exhibition | Curated sequence, next/previous and index | Progress and keyboard access; avoid trapping scroll | Vertical sequence |
| Immersive environment / 3D museum | Hero artworks in spatial context; direct index | Models, texture budgets, loading and fallback; camera discomfort | Poster and list when WebGL is unsuitable |
| Architectural corridor | Sequence with spatial continuity and exit | Camera must not hide navigation | Stacked chapters with static imagery |
| Editorial masonry | Mixed-ratio archive with filters | Preserve reading order and alt text | Single column in source order |
| Fullscreen cinematic | One important artifact at a time | Cropping may hide artwork; visible labels | Contain artwork and permit scrolling |
| Hotspot gallery | Documented details on a piece | Equivalent text list and keyboard controls | Large touch targets and list |
| Material library / macro | Material samples or craft details | Honest provenance and close-up assets | Grid becomes list |
| Documentary timeline | Craft process and milestones | Transcript and captions for video | Vertical chronology |
| Product archive | Large discoverable collection | Filters, accessible links, honest attribution | Responsive card list |

| Effect | Trigger and purpose | Approach, cost and fallback |
| --- | --- | --- |
| Image reveal | Entering a chapter; highlight an artwork | CSS transform/opacity; low cost; show final state for reduced motion |
| Typography entrance | Heading appears; reinforce hierarchy | Short opacity transition; low cost; no animation for reduced motion |
| Camera transition | Move between exhibits; preserve spatial relation | Interpolated camera; high GPU/comfort risk; static view alternative |
| Material transition | Compare surfaces | Crossfade images first; shader only if needed; static comparison |
| Cursor lighting | Optional relief exploration | Pointer-driven light or layered image; fixed light for touch/keyboard |
| Water ripple / particles / distortion | Atmosphere when it clarifies a scene | Shader or overlay; potentially high cost; static poster fallback |
| Micro-interaction | Focus or selection feedback | CSS state change; low cost; visible keyboard focus |

Technical starting points: https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion ; https://threejs.org/manual/ ; https://web.dev/articles/animations-guide . Recheck guidance and measure actual devices. No technique or performance result is implied for named references.
