---
name: webgl-threejs
description: Build and maintain browser-rendered 3D scenes with Three.js and WebGL. Use for renderer setup, scene lifecycle, asset loading, raycasting, camera integration, and GPU resource management.
---

# WebGL Three.js

## Workflow

1. Inspect the installed renderer and app lifecycle. Define the scene’s role, the DOM controls it needs, a poster or equivalent fallback, and the target device class. Attach the scene to an isolated owner and keep navigation outside canvas initialization.
2. Build the smallest scene that proves the camera, lighting, and interaction. Separate asset loading, scene ownership, input, and rendering. Size the drawing buffer from canvas layout, update projection on resize, and cap pixel cost based on the target device.
3. Use on-demand rendering for stable scenes and pause continuous work when it is hidden or out of view. Profile draw calls, texture footprint, shadows, and overdraw before selecting instancing, compressed assets, or fewer passes.
4. Cancel pending work and detach listeners on teardown. Dispose owned geometry, materials, textures, render targets, and renderer resources, keeping shared objects alive until their last owner releases them. Provide fallback on initialization failure and handle context loss appropriately.

## Examples

- Product turntable. Load a poster immediately, then enable rotation when the asset and GPU are ready. Render on interaction.
- Distributed objects. Instance repeated geometry sharing a material and retain a keyboard-operable DOM index for selecting important items.

## Validate

Test resize, high-DPI rendering, touch, asset errors, unavailable or lost context, and repeated entry and exit. Profile a representative device and confirm resource counts settle after teardown.

References for sizing and resource ownership. [Three.js responsive rendering](https://threejs.org/manual/pages/responsive.html), [Three.js cleanup](https://threejs.org/manual/pages/cleanup.html), and [Khronos WebGL 2](https://registry.khronos.org/webgl/specs/latest/2.0/)
