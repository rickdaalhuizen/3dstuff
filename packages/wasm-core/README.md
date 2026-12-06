# @3dstuff/wasm-core

Rust-to-WASM building block. Compiles via [`wasm-pack`](https://rustwasm.github.io/wasm-pack/) with `wasm-bindgen` glue, output in `pkg/` and consumed as an npm workspace package.

```sh
pnpm --filter @3dstuff/wasm-core build
```

Needs the toolchain:

```sh
rustup target add wasm32-unknown-unknown
cargo install wasm-pack
```

Right now this is a stub (one `add` function). Add real modules (cloth sim, BVH, mesh tools) as separate functions or split into sibling crates.
