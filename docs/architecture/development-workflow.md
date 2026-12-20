# Development Workflow

## Adding a New Feature or Page
1. Create a folder under `src/features/<feature-name>/` with `components/`, `hooks/`, `config/` as needed.
2. Consume WebGL or interaction primitives from `@/core/` and data/types from `@/foundation/`.
3. Mount the feature's top-level orchestrator in `src/app/` without embedding animation or WebGL boilerplate in the route file.

## Adding or Modifying WebGL Effects
1. Place new renderers in `src/core/webgl/` and reuse `linkProgram` + `createImageTextureLoader` from `@/core/webgl/shader-utils`.
2. Always guard every render loop and texture upload against `disposed` and `webglcontextlost`, and expose a `destroy()` method that cancels RAFs, removes listeners, and deletes WebGL buffers, programs, and textures.
3. Respect `prefers-reduced-motion: reduce` before instantiating WebGL renderers.

## Verification Checklist
1. `npx tsc --noEmit` — zero TypeScript errors.
2. `npm run build` — production Next.js build passes cleanly.
3. Run Playwright E2E + performance scripts against `next start` to verify zero console/page errors, zero box overlaps, and intact scroll/hover frame pacing.
