// Prints the `shape` that each given TypeScript file exports, as JSON keyed by the file.
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const shapes = {};
for (const file of process.argv.slice(2)) {
  const { shape } = await import(pathToFileURL(resolve(file)).href);
  if (!shape) throw new Error(`${file} exports no \`shape\`.`);
  shapes[file] = shape;
}
console.log(JSON.stringify(shapes));
