import { loadGlb, Mesh, MeshLambertMaterial, Renderer } from "@3dstuff/core";

const canvas = document.querySelector("canvas");
if (!canvas) throw new Error("index.html has no <canvas>.");

const renderer = new Renderer({ canvas });
renderer.camera.position = [0, -300, 170];
renderer.camera.target = [14, 0, 40];
await renderer.init();

const geometry = await loadGlb(new URL("./model.glb", import.meta.url));
renderer.add(new Mesh(geometry, new MeshLambertMaterial({ color: 0xf2efe9 })));
