# Films

The short loops on the home page, `public/landing/films`. Each one is a small
three.js scene, shot frame by frame with real motion blur, then encoded. None
of this is shipped to visitors.

| Film              | Size      | Length |
| ----------------- | --------- | ------ |
| `first-sale`      | 1920x1080 | 11 s   |
| `first-sale-tall` | 900x1126  | 11 s   |
| `checkout`        | 1120x840  | 6.4 s  |
| `delivery`        | 1120x630  | 5 s    |

A film's first frame is its poster, set by `opens`.

## Shoot one again

With `bun run dev` running (it serves the models and the fonts), Playwright
installed globally and ffmpeg on the path, from this folder:

```sh
out=$(mktemp -d)
bun build main.ts --outfile $out/films.js --target browser
NODE_PATH=$(npm root -g) node render.mjs --site http://localhost:3000 \
  --bundle $out/films.js --name checkout --size 1120x840 --out $out/checkout
./encode.sh checkout $out/checkout
```

Without a graphics card a wide frame takes around fifteen seconds, the small
films less. `encode.sh` takes the AV1 and H.264 quality as two last numbers:
`checkout` and `delivery` were made with `34 23`. For a draft, add
`--every 10 --samples 6` and a smaller `--size`. To share the work out, run a
few at once with `--from` and `--to`.
