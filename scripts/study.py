"""Write the shape files of a product as a bob script, with all parts joined as `model`.

    python3 study.py apps/<slug>/src/shapes > "$tmp/study.pipe"
"""

import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

# The keys of each kind, as in the Revolve and Extrude types of packages/core/src/shape.ts.
# bob leaves joinRadius out: its smooth_add remeshes the whole model, which loses volume
KEYS = {
    "revolve": {"kind", "profile", "joinRadius", "placements"},
    "extrude": {"kind", "outline", "holes", "depth", "edgeRadius", "joinRadius", "placements"},
}


def read_shapes(files):
    """The `shape` that each TypeScript file exports, in the order of the files."""
    node = subprocess.run(["node", Path(__file__).with_name("shapes.mjs"), *files], capture_output=True, text=True)
    if node.returncode:
        raise ValueError(node.stderr.strip())
    shapes = json.loads(node.stdout)
    for file, shape in shapes.items():
        kind = shape.get("kind")
        if kind not in KEYS:
            raise ValueError(f"{file}: unknown kind {kind!r}")
        if unknown := shape.keys() - KEYS[kind]:
            raise ValueError(f"{file}: kind {kind} takes no {', '.join(sorted(unknown))}")
    return [shapes[str(file)] for file in files]


def loop(corners, helper="rounded"):
    """A loop in bob: its corners passed through a helper of shapes.pipe."""
    return f"{helper}([{', '.join(str(tuple(corner)) for corner in corners)}])"


def solid(shape):
    """One part in bob, before its placement."""
    if shape["kind"] == "revolve":
        return f"revolve({loop(shape['profile'], 'profile')}, segs=96)"
    outline, depth = loop(shape["outline"]), shape["depth"]
    holes = [loop(hole) for hole in shape.get("holes", [])]
    if not shape.get("edgeRadius"):
        return f"extrude2d({outline}, {depth}, holes=[{', '.join(holes)}])"
    # fillet rounds only the edges of the outline, so flare cuts each hole wider towards both faces
    radius = shape["edgeRadius"]
    cuts = "".join(f" | cut(flare({hole}, {depth}, {radius}))" for hole in holes)
    return f"extrude2d({outline}, {depth}) | fillet(horizontal, {radius}, segs=4){cuts}"


def script(folder):
    """The bob script of the shape files in a folder."""
    files = sorted(folder.glob("*.ts"))
    if not files:
        raise ValueError(f"no shape files in {folder}")
    lines = [Path(__file__).with_name("shapes.pipe").read_text()]
    names = ["_" + re.sub(r"\W", "_", file.stem) for file in files]
    for name, shape in zip(names, read_shapes(files)):
        copies = (f"({solid(shape)} | rot{tuple(p['rotation'])} | move{tuple(p['position'])})" for p in shape["placements"])
        lines.append(f"{name} = {' + '.join(copies)}")
    lines.append(f"model = {' + '.join(names)}")
    return "\n".join(lines) + "\n"


def main():
    parser = argparse.ArgumentParser(description="Write the shape files of a product as a bob script.")
    parser.add_argument("shapes", type=Path, help="the folder with the shape files")
    print(script(parser.parse_args().shapes), end="")


if __name__ == "__main__":
    try:
        main()
    except ValueError as error:
        sys.exit(f"study.py: {error}")
