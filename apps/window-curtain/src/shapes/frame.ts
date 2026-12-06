import type { Extrude } from "@3dstuff/core";

type WindowFrame = {
  width: number;
  height: number;
  bar: number;
  depth: number;
  edgeRadius: number;
};

const frame: WindowFrame = { width: 1000, height: 1200, bar: 60, depth: 70, edgeRadius: 3 };

export const shape: Extrude = {
  kind: "extrude",
  outline: [[0, 0], [frame.width, 0], [frame.width, frame.height], [0, frame.height]],
  holes: [[
    [frame.bar, frame.bar],
    [frame.width - frame.bar, frame.bar],
    [frame.width - frame.bar, frame.height - frame.bar],
    [frame.bar, frame.height - frame.bar],
  ]],
  depth: frame.depth,
  edgeRadius: frame.edgeRadius,
  placements: [{ position: [0, 0, 0], rotation: [90, 0, 0] }],
};
