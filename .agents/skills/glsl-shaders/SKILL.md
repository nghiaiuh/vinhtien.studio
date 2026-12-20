---
name: glsl-shaders
description: Write, integrate, and debug GLSL vertex and fragment shaders for WebGL effects, materials, and image processing. Use for coordinate systems, shader inputs, artifacts, and GPU cost.
---

# GLSL Shaders

## Workflow

1. Identify the host renderer, supported GLSL version, target passes, and coordinate spaces. Name uniform units and ranges, including whether resolution is in drawing-buffer pixels and time is in seconds.
2. Validate a minimal pass before adding layers. Visualize UVs, normals, depth, or intermediate masks as colors while debugging. Correct aspect ratios in screen space and clamp or guard inputs that can approach invalid ranges.
3. Handle color and alpha according to the renderer’s pipeline. Confirm texture color space, the point at which tone mapping or encoding occurs, and whether compositing expects premultiplied alpha.
4. Profile the hottest pass at realistic resolutions. Cut texture lookups, layers, and render targets when they dominate cost. Provide a static or lower-cost result for unavailable graphics or user motion preferences where relevant.

## Examples

- Image displacement. Build and inspect an aspect-correct mask, then apply a bounded UV offset and fade the distortion to zero near edges.
- Material highlight. Prototype a Fresnel rim in a clean test scene, then check light and color behavior against the project’s actual render pipeline.

## Validate

Compile and link in the target browsers. Compare fixed-time renders at wide and tall sizes. Exercise uniform extremes, transparency, zero-size guards, context loss behavior, and performance under the intended pixel scale.

References for language and browser constraints. [Khronos GLSL ES 3.00 specification](https://registry.khronos.org/OpenGL/specs/es/3.0/GLSL_ES_Specification_3.00.pdf) and [Khronos WebGL 2](https://registry.khronos.org/webgl/specs/latest/2.0/)
