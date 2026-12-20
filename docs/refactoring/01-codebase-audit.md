# 01 — Codebase Audit (Phase 01)

**Ngày kiểm toán:** 2026-11-30  
**Phạm vi:** Toàn bộ `d:\VTweb` trước khi thực hiện refactoring kiến trúc.

---

## 1. Technology Inventory

| Thành phần | Hiện trạng xác minh từ mã nguồn |
|---|---|
| Framework | Next.js `^15.5.0` (App Router, `src/app/`) |
| UI Runtime | React `^19.0.0`, React DOM `^19.0.0` |
| Ngôn ngữ | TypeScript `^5.8.0` (`strict: true`, `noEmit: true`) |
| Package Manager | `npm` (`package-lock.json`) |
| Build & Scripts | `next dev`, `next build` (`distDir: .next-build`), `next start` |
| Animation | GSAP `^3.13.0` (`ScrollTrigger`, `CustomEase`) |
| Smooth Scroll | Lenis `^1.3.29` (`lenis/dist/lenis.css`, `autoRaf: false` gắn vào `gsap.ticker`) |
| WebGL / Shaders | Raw WebGL 1 + GLSL ES 1.00 (không dùng Three.js / R3F) |
| Styling | CSS thuần tập trung tại `src/app/globals.css` (506 dòng, ~66.8 KB) + Google Fonts `@import` (`Geist`, `Playfair Display`) |
| Routing | App Router: `/` (`src/app/page.tsx`) và catch-all `/[...route]` (`src/app/[...route]/page.tsx`) + `history.pushState`/`popstate` cho detail overlay trên `/` |
| Assets | Ảnh tĩnh local trong `public/images/*.webp`, `.jpg`, `.png` |
| Testing | Chưa có test suite trong repo (`package.json` chưa có test runner); kiểm thử hiện thực hiện qua Playwright Chromium độc lập |

---

## 2. Architecture Discovery

Toàn bộ source code nằm phẳng trong `src/app/`:

```text
src/app/
├── layout.tsx                  # RootLayout (html/body, site-grain, GlobalCursor)
├── globals.css                 # Toàn bộ CSS (tokens, layout, legacy rules, effects, routes)
├── page.tsx                    # God component Home (1115 dòng)
├── [...route]/page.tsx         # Catch-all secondary routes (520+ dòng)
├── site-header.tsx             # Header + desktop box cursor + mobile menu
├── preloader.tsx               # Intro preloader 00→100 (module-level session flag)
├── global-cursor.tsx           # Global square/ring/expand cursor
├── stochastic-diffusion.ts     # WebGL 1 hover grain/diffusion renderer
├── scroll-image-distortion.ts  # WebGL 1 scroll circular-arc mesh warp renderer
└── works-data.ts               # Dữ liệu exhibit + kích thước & helper hướng ảnh
```

### Dependency Graph hiện tại
- `layout.tsx` → `globals.css`, `lenis/dist/lenis.css`, `global-cursor.tsx`
- `page.tsx` → `works-data.ts`, `preloader.tsx`, `site-header.tsx`, `stochastic-diffusion.ts`, `scroll-image-distortion.ts`, `gsap`, `lenis`
- `[...route]/page.tsx` → `works-data.ts`, `site-header.tsx`, `gsap` (dynamic), `lenis` (dynamic)
- `preloader.tsx` → `works-data.ts`
- **Không có** path alias `@/*` trong `tsconfig.json`.
- **Không có** ranh giới giữa Presentation, Feature, Creative Engine, Infrastructure và Foundation.

---

## 3. Creative System Inventory

| Hệ thống | Vị trí khởi tạo | Sở hữu | Trigger | Lifecycle & Cleanup | Rủi ro khi refactor |
|---|---|---|---|---|---|
| Preloader & Post-loader reveal | `preloader.tsx`, `page.tsx` | Home | Mount lần đầu trong session | Timer + RAF + `sessionPreloaded`; skip khi `reduced-motion` | Cao — gắn trực tiếp vào state `ready` kích hoạt hero entrance |
| Hero Mosaic Entrance | `page.tsx` (`useEffect([ready])`) | Hero | `ready === true` | `gsap.context().revert()` | Trung bình — phụ thuộc `--hero-entry-y`, `--mosaic-reveal-scale` |
| Home Lenis + ScrollTrigger | `page.tsx` (`useEffect([])`) | Home | Mount | `gsap.ticker.remove` + `lenis.destroy()` | Cao — chia sẻ `lenisRef` với `.free-gallery` và modal lock |
| Virtual Infinite Free Gallery | `page.tsx` (`useEffect([])`) | Free Gallery | `scrollY >= galleryTop - 4`, wheel/touch/keys | RAF tự dừng khi thoát gallery; cleanup listeners & `ResizeObserver` | Rất cao — phối hợp chặt với Lenis, `releaseUpward`, `hitTest`, `pulse()` |
| Scroll Circular Warp (`scroll-image-distortion.ts`) | `page.tsx` (`useEffect([ready])`) | Home | `pulse()` từ Lenis và `.free-gallery` | RAF tự dừng khi `bend <= threshold`; `destroy()` giải phóng VBO/IBO/Program/Textures | Cao — `z-index: 2` giữa `Vĩnh` (`1`) và `Tiến` (`3`); ẩn `> span` & diffusion canvas |
| Hover Stochastic Diffusion (`stochastic-diffusion.ts`) | `page.tsx` (`useEffect([])`) | Home Cursor Effect | `pointermove` + `settleTimer` sau cuộn nhanh | `destroy()` giải phóng Texture/Buffer/Program | Cao — đồng bộ timing `0.58s` với `scaleBox` và CSS `scale` |
| Home Object Cursor + Box Scale + 3D Tilt | `page.tsx` (`useEffect([])`) | Home | `pointermove` / scroll refresh | `quickSetter`, `boxScaleTweens` Map, `WeakMap` | Cao — nhường chỗ cho `detail-overlay` và `site-header` |
| Global Cursor (`global-cursor.tsx`) | `layout.tsx` | App Shell | `pointermove` (coalesced RAF) | Remove listeners + class `has-global-cursor` | Thấp — phụ thuộc selector `.main-nav`, `.hero`, `.free-gallery`, `[data-cursor-expand]` |
| Header Link Box Cursor (`site-header.tsx`) | `site-header.tsx` | Navigation | `pointerenter` / `pointerleave` trên link | `createPortal` vào `document.body`, cancel RAF | Thấp |
| Home Detail Overlay + Lenis + Overscroll Exit | `page.tsx` | Home Detail | Click card / `popstate` | Dedicated Lenis + GSAP entrance/exit + `popstate` | Cao — đồng bộ URL `pushState`/`replaceState` và trả focus |
| Route Detail Overlay + Lenis + Overscroll Exit | `[...route]/page.tsx` | Projects/Objects Detail | Route `/projects/[slug]`, `/objects/[slug]` | Dynamic import GSAP/Lenis + cleanup | Trung bình — trùng lặp logic với Home Detail |
| Secondary Page Animations | `globals.css` | Routes | Mount / hover | CSS keyframes (`route-index-row-in`, `route-legal-resolve`, `route-detail-title-*`) | Thấp |

---

## 4. Technical Debt Analysis

1. **God Component (`src/app/page.tsx`, 1,115 dòng)**: Trộn lẫn 8 trách nhiệm hoàn toàn khác nhau (layout data, đồng hồ, history sync, Lenis, virtual scroll loop, cursor/tilt/GSAP, WebGL scroll warp, detail modal & lightbox).
2. **God Route File (`src/app/[...route]/page.tsx`, 520+ dòng)**: Gộp 6 trang (`/projects`, `/objects`, detail, `/about`, `/contact`, `/careers`, `/legal`, `404`) vào một component khổng lồ với 11 `useState`/`useRef` và nhiều `useEffect`.
3. **Trùng lặp hạ tầng WebGL (`stochastic-diffusion.ts` vs `scroll-image-distortion.ts`)**: Cả hai tự viết lại `compileShader`, linking program, `resizeCanvas` downscale (`uploadTexture`), `loadTexture` promise dedup, và `warm()` idle scheduler.
4. **Trùng lặp logic Modal / Focus Trap / Body Scroll Lock / Bottom Overscroll Exit**: Xuất hiện 2 lần gần giống hệt nhau ở `src/app/page.tsx` và `src/app/[...route]/page.tsx`.
5. **CSS Monolith & Dead Legacy Rules (`src/app/globals.css`, 506 dòng)**: Các dòng 5–17 vẫn giữ CSS của layout cũ đã bị thay thế (`.intro-strip`, `.collection`, `.manifesto`, `.horizontal-gallery`, `.site-footer`, `.menu-panel`), dễ gây xung đột specificity ngầm; CSS cho header, preloader, cursor, home, detail, và routes nằm chung một tệp.
6. **Thiếu Path Aliases & Layer Boundaries**: Không có `@/*` trong `tsconfig.json`; logic dữ liệu, engine WebGL, hooks tương tác và UI nằm chung `src/app/`.
7. **Coupling qua `document.querySelector` trực tiếp**: Nhiều effect tự truy vấn `.detail-overlay`, `.lightbox`, `.free-gallery.is-loop-active`, `.site-header` thay vì nhận ref/state tường minh.
