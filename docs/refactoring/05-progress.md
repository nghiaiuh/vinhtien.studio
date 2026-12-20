# Refactoring Progress

| Milestone | Scope | Status | Verification |
| :--- | :--- | :--- | :--- |
| **Milestone 1** | Foundation (`tsconfig.json` `@/*`, `src/foundation/works-data.ts`) | Done | `npx tsc --noEmit` (exit 0) |
| **Milestone 2** | Core Engine (`src/core/webgl/{shader-utils,stochastic-diffusion,scroll-image-distortion}.ts`, `src/core/interaction/{GlobalCursor,useModalDialog}.tsx`) | Done | `npx tsc --noEmit` (exit 0) |
| **Milestone 3** | Navigation & Detail (`src/features/navigation/components/{SiteHeader,Preloader}.tsx`, `src/features/detail/{hooks/useDetailScrollExit,components/ExhibitDetailOverlay,components/LightboxDialog}`) | Done | `npx tsc --noEmit` (exit 0) |
| **Milestone 4** | Home & Routes (`src/features/home/*`, `src/features/routes/*`, thin `src/app/page.tsx` & `src/app/[...route]/page.tsx`) | Done | `npx tsc --noEmit`, `npm run build` (exit 0) |
| **Milestone 5** | Legacy CSS Cleanup (`src/app/globals.css`) | Done | `npx tsc --noEmit`, `npm run build` (exit 0) |
| **Milestone 6** | Playwright QA, Performance Comparison & Documentation | Done | `verify-bybang-ux.mjs` (8/8), `verify-scroll-warp.mjs`, `capture-baseline.mjs`, `debug-boxes.mjs` |
