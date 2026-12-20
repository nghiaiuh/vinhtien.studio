# Dependency Rules

The codebase follows a strict top-down dependency hierarchy:

```text
app/  ──▶  features/  ──▶  core/  ──▶  foundation/
```

## Allowed Imports

| Layer | Can Import From | Must NOT Import From |
| :--- | :--- | :--- |
| **`app/`** | `features/`, `core/`, `foundation/` | Direct shader/GLSL/GSAP heavy logic should live in `features/` or `core/` |
| **`features/`** | `core/`, `foundation/`, shared `features/navigation` & `features/detail` | `app/` or circular cross-feature imports (`home/` ↔ `routes/`) |
| **`core/`** | `foundation/` (types only if needed), `gsap`, `lenis`, browser WebGL/DOM APIs | `app/` or `features/` |
| **`foundation/`** | Standard library / pure TypeScript types | `app/`, `features/`, `core/`, React, GSAP, Lenis, DOM APIs |

## Path Aliasing

`tsconfig.json` defines `@/*` mapped to `./src/*` so every cross-layer import uses explicit `@/` paths (e.g., `@/core/webgl/shader-utils`, `@/foundation/works-data`) rather than fragile relative parent traversal (`../../`).
