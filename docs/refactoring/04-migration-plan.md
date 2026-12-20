# 04 — Incremental Migration Plan

| Milestone | Phạm vi | Tiêu chí kiểm tra |
|---|---|---|
| M1 — Foundation | Thêm path alias `@/*`, chuyển `works-data.ts` sang `src/foundation/works-data.ts` | `tsc --noEmit` |
| M2 — Core Engine (WebGL & Interaction) | Tách `shader-utils.ts` dùng chung cho `stochastic-diffusion.ts` và `scroll-image-distortion.ts`; tách `GlobalCursor.tsx` & `useModalDialog.ts` sang `src/core/interaction/` | `tsc --noEmit` |
| M3 — Navigation & Detail Features | Di chuyển `SiteHeader`, `Preloader` sang `src/features/navigation/`; tách `ExhibitDetailOverlay`, `LightboxDialog`, `useDetailScrollExit` sang `src/features/detail/` | `tsc --noEmit` |
| M4 — Home & Routes Features | Tách `HomeExperience`, `HeroMosaic`, `FreeGallery`, `HomeCornerBar`, `useVirtualGalleryLoop`, `useHomeHistorySync` sang `src/features/home/`; tách `WorksIndexView`, `RouteDetailView`, `AboutView`, `InquiryFormView`, `LegalAndNotFound` sang `src/features/routes/` | `tsc --noEmit`, `next build` |
| M5 — CSS Cleanup & Thin App Entries | Làm gọn `src/app/page.tsx` và `src/app/[...route]/page.tsx`; dọn các rule legacy không còn dùng trong `globals.css` | `tsc --noEmit`, `next build`, Playwright |
| M6 — Final QA & Documentation | Chạy đầy đủ Playwright regression + box geometry + performance comparison; hoàn thiện `docs/architecture/*`, `docs/animation/*`, `docs/webgl/*`, `docs/refactoring/06-final-report.md`, `README.md`, `AGENTS.md` | Pass 100% tiêu chí DoD |
