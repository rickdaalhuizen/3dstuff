---
name: model-product
description: Models a product from its photos and spec.json into shape files, an ortho view and a GLB.
---

# Model product

- `references/<slug>/spec.json` is the truth. Never change its values and never add one judged by eye.
- A missing value comes from a CAD file or drawing, then the maker's page, then a pixel ruler on a photo, else ask me. Add it under `assumed`.
- Write one `apps/<slug>/src/shapes/<part>.ts` per unique part. Copy the format of an existing shape file.
- Run `pnpm export <slug> ortho`, compare `out/<slug>/ortho.jpg` with the photos and fix the shapes until they match. Then `pnpm export <slug> glb`.
