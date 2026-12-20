# Module Responsibilities

- `src/app/`: thin Next.js entry points, root layout, ordered global styles, server route resolution, metadata and `not-found.tsx`.
- `src/features/home/`: one configured gallery (`gallery-layouts.ts`, `FreeGallery`), virtual scrolling, Home effects and `useHomeFilmstripSession` / `useHomeFilmstripHistory`.
- `src/features/detail/`: `FilmstripOverlay`, slide construction, the nested `FilmstripLightbox` and renderer lifecycle hook; reused by Home and direct work routes.
- `src/features/routes/`: route resolver, work index and direct work wrapper, content and prototype inquiry forms.
- `src/features/navigation/`: site header, menu and preloader.
- `src/core/interaction/`: reusable modal focus and scroll ownership, cursor and carousel motion.
- `src/core/webgl/`: filmstrip, cursor and scroll renderers; `shader-utils.ts` owns shared shader compilation and bounded, generation-aware texture loading.
- `src/foundation/works-data.ts`: catalogue, asset dimensions and route helpers.

Dependencies point down `app → features → core → foundation`; feature imports are checked by `npm run test:architecture`.
