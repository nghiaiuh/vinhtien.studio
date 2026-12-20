---
name: visual-asset-pipeline
description: Plan and prepare original or licensed web media from acquisition through export and integration. Use for image, video, poster, model, and texture variants and their production handoff.
---

# Visual Asset Pipeline

## Workflow

1. Inventory each asset’s purpose, source, permission, owner, and needed crops or states. Identify missing views before generation or acquisition and choose sizes from actual display slots.
2. Keep a high-quality master and derive variants from it. Record crop focus and safe areas. Export stills with suitable formats and fallbacks, video with a poster and required text alternatives, and 3D assets in a format the installed loader supports.
3. Generate only variants the page can use. For images, supply intrinsic dimensions, correct size hints, and useful alt text for meaningful content. Choose eager or lazy delivery based on position and relevance.
4. Check real output in context. Inspect compression artifacts at display scale, poster alignment, text and color, and color-space assumptions for textures. Record source and delivery paths so assets can be regenerated or replaced.

## Examples

- Editorial photos. Prepare separate landscape and portrait crops, serve responsive widths, and retain captions and source credits beside the photos.
- 3D product. Export a glTF or GLB suited to the project loader, preserve scale and color intent, and deliver a poster from the same initial camera.

## Validate

Check source rights, broken assets, relative paths, image selection, reserved space, file budgets, and visual quality across layouts. Open each model in the application to confirm framing and texture appearance.

References for browser media and 3D formats. [WHATWG embedded content](https://html.spec.whatwg.org/multipage/embedded-content.html) and [Khronos glTF](https://www.khronos.org/gltf/)
