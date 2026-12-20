# 02 — Baseline (Phase 02)

**Ngày đo:** 2026-11-30  
**Môi trường:** Production build (`next start`), Chromium Headless `1440×900` (DPR 1), `1280×720`, Mobile `390×844` (touch emulation), và `prefers-reduced-motion: reduce`.

---

## 1. Build & Bundle Baseline (`npm run build`)

| Route | Size | First Load JS |
|---|---:|---:|
| `/` | `43.5 kB` | `178 kB` |
| `/_not-found` | `992 B` | `104 kB` |
| `/[...route]` | `7.21 kB` | `114 kB` |
| Shared JS | — | `103 kB` |

---

## 2. Performance Baseline (`capture-baseline.mjs` @ `localhost:3105`)

- **Load (`1440×900`)**:
  - `domContentLoadedMs`: `3143 ms`
  - `loadEventMs`: `3466 ms`
  - `lcpMs`: `4312 ms` (sau preloader)
  - `cls`: `0.0008`
- **Hover + Scroll đồng thời (SwiftShader CPU WebGL, 239 frames)**:
  - `avgMs`: `22.59 ms`
  - `p95Ms`: `33.4 ms`
  - `maxMs`: `100 ms`

---

## 3. Functional & Visual Baseline

- **Kiểm tra hộp ảnh đa độ phân giải (`debug-boxes.mjs`)**:
  - `1440×900`: `heroOverflowBottom: []`, `freeOverlaps: []`
  - `1280×720`: `heroOverflowBottom: []`, `freeOverlaps: []`
  - `390×844`: `heroOverflowBottom: []`, `freeOverlaps: []`
- **Kiểm tra trải nghiệm tổng hợp (`verify-bybang-ux.mjs`)**: **8/8 pass** (`0` console error, `0` page error):
  - `preloaderAndHomeSettle`, `cursorModesAndHandoff`, `detailUrlSyncBackForwardAndExit`, `spaProjectsNavRingAndMeta`, `aboutEditorialRail`, `contactDropdownAndPrototypeNotice`, `mobileMenuShiftAndOverflow`, `reducedMotionSkipsPreloader`.
- **Kiểm tra uốn cong khi cuộn (`verify-scroll-warp.mjs`)**:
  - `midHeroState.canvasActive: true`, `midGalleryState.canvasActive: true`, `settledState.canvasActive: false`.
