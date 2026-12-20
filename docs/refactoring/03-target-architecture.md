# 03 — Target Architecture

Kiến trúc Layered + Feature-Based được thiết kế riêng cho website Creative Web (Next.js 15 App Router + React 19 + GSAP + Lenis + Raw WebGL 1):

```text
src/
├── app/                              # Application Layer (routes, layout, global CSS)
│   ├── layout.tsx
│   ├── globals.css
│   ├── page.tsx
│   └── [...route]/page.tsx
├── features/                         # Feature Layer
│   ├── home/
│   │   ├── components/               # HomeExperience, HeroMosaic, FreeGallery, HomeCornerBar
│   │   ├── config/                   # gallery-layouts.ts
│   │   └── hooks/                    # useHomeHistorySync.ts, useVirtualGalleryLoop.ts
│   ├── detail/
│   │   ├── components/               # ExhibitDetailOverlay, LightboxDialog
│   │   └── hooks/                    # useDetailScrollExit.ts
│   ├── navigation/
│   │   └── components/               # SiteHeader, Preloader
│   └── routes/
│       └── components/               # WorksIndexView, RouteDetailView, AboutView, InquiryFormView, LegalAndNotFound
├── core/                             # Creative Engine Layer
│   ├── webgl/                        # shader-utils.ts, stochastic-diffusion.ts, scroll-image-distortion.ts
│   └── interaction/                  # GlobalCursor.tsx, useModalDialog.ts
└── foundation/                       # Foundation Layer
    └── works-data.ts                 # Exhibit model, dataset, dimensions & orientation helpers
```

## Dependency Rules

1. `app/` → `features/`, `core/`, `foundation/`
2. `features/` → `core/`, `foundation/` (và `features/detail/` dùng chung cho `home/` và `routes/`)
3. `core/` → chỉ phụ thuộc browser APIs, `gsap`, `lenis`, `react` (không import `features/` hoặc `app/`)
4. `foundation/` → TypeScript thuần, không phụ thuộc các layer phía trên.
5. Path alias `@/*` trỏ tới `./src/*` trong `tsconfig.json`.
