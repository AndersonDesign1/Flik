import type { Scene, WebGLRenderer } from "three";
import { checkout } from "./checkout";
import { delivery } from "./delivery";
import type { Film } from "./engine";
import { openCamera } from "./engine";
import { firstSale } from "./first-sale";
import { room } from "./kit";

/** Every film, by the name of its files in public/landing/films. */
const FILMS: Record<string, () => Promise<Film>> = {
  checkout,
  delivery,
  "first-sale": () => firstSale("wide"),
  "first-sale-tall": () => firstSale("tall"),
};

const FONTS = [
  '700 40px "Bricolage Grotesque"',
  '800 40px "Bricolage Grotesque"',
  "500 40px Geist",
  "600 40px Geist",
  '500 40px "Geist Mono"',
];

/** Opens a film at a size, ready to be shot frame by frame by render.mjs. */
async function open(name: string, width: number, height: number) {
  await Promise.all(FONTS.map((font) => document.fonts.load(font)));
  const film = await FILMS[name]();
  const light = (renderer: WebGLRenderer, scenes: Scene[]) => {
    const texture = room(renderer);
    for (const scene of scenes) {
      scene.environment = texture;
      scene.environmentIntensity = 1.12;
    }
  };
  const camera = openCamera(film, width, height, light);
  document.body.replaceChildren(camera.canvas);
  Object.assign(window, { camera });
  return camera.frames;
}

Object.assign(window, { films: { open } });
