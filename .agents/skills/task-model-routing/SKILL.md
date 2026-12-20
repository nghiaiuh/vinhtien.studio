---
name: task-model-routing
description: Split explicitly authorized multi-agent creative website work into bounded tasks and route each to the lightest available suitable model; use when a user requests efficient model-based delegation or a creative studio workflow.
---

# Task and model routing

Read the task, applicable higher-priority instructions, and only the relevant project memory. Use this skill to plan or coordinate, not to grant delegation, change permissions, or override the user's chosen model. Skills provide instructions; the runtime actually decides whether spawning and model selection are available.

1. Identify the deliverable, dependencies, uncertainty, risk, visual reasoning needs, file ownership and evidence needed. Keep a short or tightly coupled job in the current agent. Delegate only when the user and current runtime allow it and parallelism will save useful work.
2. Partition independent work into small, complete tasks. Each handoff includes objective, minimal context, permitted files, dependencies, expected result and acceptance criteria. Never assign overlapping writes without coordination. Limit concurrency to the available slots and normally at most 3–4 subagents.
3. Choose the least expensive *available and capable* model: a light model for bounded research, inventories, source checks and mechanical edits with objective checks; a capable coding model for implementation and browser investigation; the parent or a stronger model for ambiguous art direction, cross-system architecture, difficult debugging, final synthesis and independent critical review. Visual work requires a model and tools able to inspect the actual image. A difficult task remains difficult even if divided. Do not claim price or speed savings without measurement.
4. Check the runtime's actual supported model names and override permission before selecting. If no model selection is exposed or the chosen model is unavailable, inherit the parent or work sequentially; explain the limitation. Do not invent IDs, bypass authorization, change sandbox settings or claim the skill can force a model switch. Current-session availability does not prove availability in a future session.
5. Check outputs against acceptance criteria and primary evidence, integrate and resolve conflicts. Escalate to a more capable model or the parent if a worker is blocked, evidence conflicts, errors repeat, or quality criteria fail. Avoid unbounded retries; report residual uncertainty. Track elapsed time, actual usage and quality only when data is available.

## Examples

- Inventory image dimensions and sources for a gallery: if parallel delegation is authorized, assign the bounded inventory to a light model with explicit manifest fields and have the coordinator verify sample files and licensing evidence.
- Design a new spatial navigation system with performance constraints: retain architecture and UX decisions with the capable coordinator; delegate independent documented API research only, then verify findings and prototype requirements.

## Acceptance

Routing is proportionate to complexity, tools and risk; every delegated task has ownership and a check; unavailable capability is disclosed; results are integrated and uncertainty reported. Model recommendations are not guarantees of actual cost or performance.
