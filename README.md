# 3dstuff

Rendering photorealistic 3D objects on the web with WebGPU to learn about graphics, like shadows and glaze.

## Getting started

```sh
pnpm install
pnpm dev
```

## Exports

Photos and `spec.json` become shape files (`apps/<slug>/src/shapes/`), which become a drawing or a GLB:

```sh
pnpm export <slug> ortho
pnpm export <slug> glb
```

Needs `bob`, `rsvg-convert` and `magick` on the PATH. AI helps read measurements off the photos and draft the shape files.
