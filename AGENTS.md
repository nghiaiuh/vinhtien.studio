# Creative Studio project instructions

The project brief is Vĩnh Tiến — The Art of Nature, concept “From Matter to Life”. Read only relevant files in `memory/`, `studio/`, and `docs/` before related work. Treat the brief as direction, not as approval of a particular design.

## Architecture Rules

- Respect the top-down dependency boundary: `app/ -> features/ -> core/ -> foundation/`.
- Keep `src/app/` entry points thin; place WebGL/interaction primitives in `src/core/` and route/experience logic in `src/features/`.
- Use `@/*` path aliases (mapped to `./src/*`) for cross-layer imports.

## Studio & Verification Rules

Use the user's explicit requests and active runtime instructions when deciding whether to delegate. For appropriate authorized delegation, use the task-model-routing skill if discoverable: give each worker a bounded task and non-overlapping file scope; validate results and integrate them. Do not assume a skill can change the model or grant permissions.

Never describe unverified inference as observed fact. Keep references and licensing evidence; do not represent illustrative assets as real Vĩnh Tiến products. Quality review is independent and read-only unless explicitly assigned fixes. Record durable decisions and evidence in memory, not entire conversations.
