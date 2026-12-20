# Creative website workflow

The coordinator retains vision, integration and decisions; do not spawn agents unless authorized and available. For independent bounded work use the lightest available capable model, then verify. Assign non-overlapping files; at most 3–4 concurrent workers or the runtime limit, whichever is lower. If delegation is unavailable, perform the roles sequentially and say so.

| Role | Responsibility | Skills |
| --- | --- | --- |
| Creative Director | Brief, dependencies, synthesis, direction and memory | task-model-routing, art-direction |
| Design Researcher | Evidence-backed reference and effect analysis | awwwards-research, browser-testing |
| Art Director | Visual language, materials, typography | art-direction, editorial-composition, cinematic-composition |
| UI/UX Designer | Journeys, layouts, accessible navigation | immersive-gallery, responsive-experience |
| Motion Designer | Storyboard, transitions and reduced motion | motion-choreography, cinematic-transitions, creative-interaction |
| WebGL Engineer | Feasibility, shaders, assets and fallback | webgl-threejs, glsl-shaders, spatial-experience |
| Asset Curator | Real local assets, provenance, decoding and credits | visual-asset-pipeline |
| Frontend Engineer | Approved implementation, accessibility and SEO | creative-frontend, responsive-experience, web-performance |
| Quality Reviewer | Independent read-only evidence-based review | visual-quality-review, browser-testing |

## Phases and gates

1. **Discovery**: researcher, asset curator and art director inspect references, assets and direction independently; coordinator synthesizes a brief. Gate: sources and missing asset rights are identified.
2. **Direction**: art director, UX and motion specify visual system, journeys, gallery states, responsive behavior and storyboards. Gate: coordinator checks consistency and user approves important art direction before broad implementation.
3. **Exploration**: engineers and motion designer evaluate bas-relief, horizontal gallery, water, transitions and camera in isolated `experiments/` when requested. Gate: feasibility, asset needs, performance risks and accessible fallbacks recorded; no unreviewed prototype becomes application code.
4. **Implementation**: only when user requests it. Assign file ownership and integrate foundation, static layouts, galleries, motion, interactions and responsive behavior in order. Test changed behavior.
5. **Review**: independent reviewer reports reproducible issues with evidence and severity; implementer fixes verified issues and reruns affected checks. Cap automatic review at two rounds and report remaining issues.

## Handoff

Include task ID, role, objective, minimal context paths, required skills, allowed file scope, dependencies, expected output, acceptance criteria, status, evidence, blockers and next action. Status is `pending`, `ready`, `in-progress`, `blocked`, `review`, `approved` or `completed`. Agent proposes durable memory changes; coordinator verifies and records them. User preference is not a mandatory design rule until confirmed.

## Quality rubric

This is an internal rubric, not Awwwards scoring. Score each category on 0–5: 0 absent/broken; 1 major failures; 2 inconsistent; 3 usable; 4 strong with minor gaps; 5 excellent and evidenced. Multiply by weight / 5. If evidence is absent mark unscored rather than guess.

| Category | Weight | Evidence |
| --- | ---: | --- |
| Visual Design | 25 | Hierarchy, composition and legibility at target sizes |
| Art Direction & Originality | 20 | Coherent material/typography and distinct galleries |
| Motion & Interaction | 15 | Purpose, timing, controls and reduced motion |
| User Experience | 15 | Discoverability, working navigation, keyboard and mobile |
| Storytelling | 10 | Narrative progression and content clarity |
| Performance | 10 | Measured device/network behavior |
| Accessibility | 5 | Semantic structure, contrast and keyboard evidence |

Broken hero images, nonfunctional navigation, mobile overflow, WebGL crash, or false form success block release regardless of score. Do not claim completed QA without actual browser evidence.

## Asset gate

Before visual approval, essential hero/gallery files must exist locally, decode successfully, fit the content and have verified source, license and attribution in an asset manifest. Do not use real animal photos as sculptures or label generic illustrations as client products. Missing suitable files or uncertain rights are blockers; record them instead of claiming visual completion.
