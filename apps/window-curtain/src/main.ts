import { geometryOf, Mesh, MeshLambertMaterial, Renderer } from "@3dstuff/core";
import type { Shape } from "@3dstuff/core";

const canvas = document.querySelector("canvas");
if (!canvas) throw new Error("index.html has no <canvas>.");

const renderer = new Renderer({ canvas });
renderer.camera.position = [500, -2400, 900];
renderer.camera.target = [500, -35, 600];
await renderer.init();

const wood = new MeshLambertMaterial({ color: 0xb08968 });
for (const [file, { shape }] of Object.entries(import.meta.glob<{ shape?: Shape }>("./shapes/*.ts", { eager: true }))) {
  if (!shape) throw new Error(`${file} exports no \`shape\`.`);
  renderer.add(new Mesh(geometryOf(shape), wood));
}
