# Architecture Overview

Website Vĩnh Tiến được tổ chức theo kiến trúc **Layered + Feature-Based** với 4 tầng chính trong `src/`:

```text
  [ app/ ]         Routes, RootLayout, global CSS
     │
     ▼
  [ features/ ]    home, detail, navigation, routes
     │
     ▼
  [ core/ ]        webgl (shaders, texture cache), interaction (cursor, modal)
     │
     ▼
  [ foundation/ ]  works-data (types, dataset, media dimensions)
```

Mỗi tầng chỉ được phép phụ thuộc vào các tầng bên dưới; không có circular dependency giữa các feature hoặc ngược lên `app/`.
