# Folder Structure

```text
src/
├── app/                    # layout, Home, validated catch-all, 404 and global CSS
├── features/
│   ├── navigation/         # header, menu, preloader
│   ├── home/
│   │   ├── config/         # single Home gallery box layout
│   │   ├── components/     # HomeExperience, FreeGallery, corner bar
│   │   └── hooks/          # gallery loop, Home effects, Filmstrip session/history
│   ├── detail/
│   │   ├── components/     # Filmstrip, slide builder, nested lightbox
│   │   └── hooks/          # Filmstrip renderer lifecycle
│   └── routes/             # resolver, work detail wrapper, index and content views
├── core/
│   ├── interaction/        # cursor, modal, motion primitives
│   └── webgl/              # three renderers and shared shader/texture utilities
└── foundation/             # catalogue, dimensions and paths
```

`docs/refactoring/` contains historical reports as well as the current verification evidence. Historical descriptions of prior structures are retained as snapshots.
