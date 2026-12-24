"""Writes the size of every picture in public/landing/props to prop-sizes.ts."""

import os

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
PROPS = os.path.join(HERE, "../../public/landing/props")
TO = os.path.join(HERE, "../../src/components/landing/prop-sizes.ts")

rows = []
for file in sorted(os.listdir(PROPS)):
    name = file.removesuffix(".webp")
    with Image.open(os.path.join(PROPS, file)) as picture:
        key = name if name.isidentifier() else f'"{name}"'
        rows.append(f"  {key}: [{picture.width}, {picture.height}],")
with open(TO, "w", encoding="utf-8") as out:
    out.write("/** Written by scripts/assets/sizes.py. Width and height in pixels. */\n")
    out.write("export const PROP_SIZES = {\n" + "\n".join(rows) + "\n} as const;\n\n")
    out.write("export type PropName = keyof typeof PROP_SIZES;\n")
