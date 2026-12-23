import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { parseArgs } from "node:util";

/**
 * Shoots a film from main.ts into numbered PNGs. See README.md.
 */

const { values } = parseArgs({
  options: {
    bundle: { type: "string" },
    every: { default: "1", type: "string" },
    from: { default: "0", type: "string" },
    name: { type: "string" },
    out: { type: "string" },
    samples: { default: "16", type: "string" },
    site: { default: "http://localhost:3200", type: "string" },
    size: { type: "string" },
    to: { type: "string" },
  },
});
const { chromium } = createRequire(import.meta.url)("playwright");
const [width, height] = values.size.split("x").map(Number);
mkdirSync(values.out, { recursive: true });

const browser = await chromium.launch({
  args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage();
page.on("console", (line) => console.log(line.text()));
page.on("pageerror", (error) => console.log(error));

// The app serves the models and the fonts. Its styles hold the font faces.
const home = await (await fetch(values.site)).text();
const styles = new Set(home.match(/\/_next\/[^"\\]+\.css/gu));
await page.route("**/film-stage", (route) =>
  route.fulfill({
    body: [...styles]
      .map((href) => `<link rel="stylesheet" href="${href}">`)
      .join(""),
    contentType: "text/html",
  })
);
await page.goto(`${values.site}/film-stage`);
await page.addScriptTag({ path: values.bundle, type: "module" });
await page.waitForFunction(() => window.films);
const frames = await page.evaluate(
  ([name, w, h]) => window.films.open(name, w, h),
  [values.name, width, height]
);
const last = Math.min(frames, Number(values.to ?? frames));
for (let at = Number(values.from); at < last; at += Number(values.every)) {
  // One after the other: they share a single camera.
  // biome-ignore lint/performance/noAwaitInLoops: see above
  const picture = await page.evaluate(
    ([frame, samples]) =>
      window.camera.shoot(frame, samples).toDataURL("image/png").slice(22),
    [at, Number(values.samples)]
  );
  writeFileSync(
    join(values.out, `${String(at).padStart(4, "0")}.png`),
    Buffer.from(picture, "base64")
  );
}
console.log(`${values.name}: ${frames} frames`);
await browser.close();
