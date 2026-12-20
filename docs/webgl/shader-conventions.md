# Shader Conventions

## Coordinate & Cropping Alignment
Both WebGL fragment shaders match the CSS `background-size: cover; background-position: center 22%` framing used on DOM cards:
- `stochastic-diffusion.ts` uses `UNPACK_FLIP_Y_WEBGL = true` (quad UV `v_uv` has `y = 0` at bottom), so `22%` from top maps to `(1.0 - visibleUv.y) * 0.78`.
- `scroll-image-distortion.ts` uses `UNPACK_FLIP_Y_WEBGL = false` (grid UV `a_uv` has `y = 0` at top), so `22%` from top maps to `(1.0 - visibleUv.y) * 0.22`.

## Precision & Alpha Blending
- `stochastic-diffusion.ts` uses `precision highp float` so `gl_FragCoord.xy` hash seeds remain crisp across high-DPI displays.
- `scroll-image-distortion.ts` uses `precision mediump float` for higher fill-rate across multiple simultaneous full-screen cards, and outputs premultiplied alpha (`vec4(color.rgb * a, a)`) with 1.15px edge anti-aliasing (`smoothstep`) to prevent dark fringes on white backgrounds.

## Uniform Naming
All uniforms use `u_<camelCase>` (`u_image`, `u_resolution`, `u_textureSize`, `u_viewport`, `u_rect`, `u_bend`, `u_boxSize`, `u_pointerUv`, `u_progress`), and vertex attributes use `a_<name>` (`a_position`, `a_uv`).
