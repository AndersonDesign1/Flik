# Home page objects

Every object on the site is modelled and shot here, in Blender's Python
module, so they share one light, one lens and one palette.

- `studio.py`: the light, the camera, the materials and the building blocks.
- `story.py`: the conveyor belt, the checkout, the mailbox and the scissors.
- `life.py`: the tools, the shelf props and the smaller objects.
- `shop.py`: the till, the basket and the rest of the store and dashboard pages.
- `pocket.py`: the pocket tool on Features with its five arms, the locker, the
  bottle, the cake and the fortune cookie on Pricing, the record bin on Browse
  and the lift dial on Categories. It prints where
  the pins, holes and tips are, for `tool.ts` and `measures.ts`,
  and the people counter on the home page.
- `street.py`: the doormats, the shop front, the bag, the six departments and
  the odd sock.
- `sizes.py`: writes each picture's size to `prop-sizes.ts`. Run it last.

```sh
python3.13 -m venv blender && blender/bin/pip install bpy pillow
ASSETS_FONT=/path/to/BricolageGrotesque-ExtraBold.ttf \
  blender/bin/python scripts/assets/life.py camera draft
python3 scripts/assets/sizes.py
```

Leave out `draft` for the final picture. `ASSETS_OUT` sends the pictures
somewhere other than `public/landing/props`.
