import type { Material, Object3D, WebGLRenderer } from "three";
import {
  BackSide,
  BoxGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Path,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  ShadowMaterial,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { GoodId } from "@/components/landing/goods";
import { GOODS } from "@/components/landing/goods";
import { lampAt } from "./engine";

/** The same colours as globals.css. */
export const INK = {
  blue: "#3d66f5",
  dark: "#1e1438",
  ink: "#191918",
  line: "#9d7cf6",
  lit: "#8150ea",
  orange: "#ff7a45",
  paper: "#fbfbfa",
  peach: "#ffd2b0",
  quiet: "#696964",
  shelf: "#6d28d9",
  soft: "#ebe4ff",
  tint: "#d8cbff",
  violet: "#4a1c91",
} as const;

const glow = (colour: string, power: number) =>
  new Color(colour).multiplyScalar(power);

/** The same room the products on the page were photographed in. */
export function room(renderer: WebGLRenderer, tint = "#d8cbff") {
  const scene = new Scene();
  scene.add(
    new Mesh(
      new SphereGeometry(20, 32, 16),
      new MeshBasicMaterial({ color: glow(tint, 0.5), side: BackSide })
    )
  );
  const panel = (at: [number, number, number], size: number, color: Color) => {
    const mesh = new Mesh(
      new PlaneGeometry(size, size),
      new MeshBasicMaterial({ color, side: DoubleSide })
    );
    mesh.position.set(...at);
    mesh.lookAt(0, 0.9, 0);
    scene.add(mesh);
  };
  panel([-3.2, 4.6, 3.6], 2.6, glow("#ffffff", 9));
  panel([4.2, 2.2, 2.4], 2.2, glow(tint, 3));
  panel([1.5, 3.2, -3.8], 2.4, glow("#bca6fd", 8));
  panel([0, 6.5, 0], 3, glow("#ffffff", 2));
  const maker = new PMREMGenerator(renderer);
  return maker.fromScene(scene, 0.02).texture;
}

export interface Lamp {
  /** Moves the lamp to another point of its face. */
  aim: (sample: number) => void;
}

/** A soft key light over an area of `size`, looking at `target`. */
export function lamp(
  scene: Scene,
  from: [number, number, number],
  target: [number, number, number],
  size: number,
  power = 2.1,
  soft = 0.6
): Lamp {
  const light = new DirectionalLight("#ffffff", power);
  light.target.position.set(...target);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  light.shadow.bias = -0.0006;
  light.shadow.normalBias = 0.02;
  Object.assign(light.shadow.camera, {
    bottom: -size,
    far: 40,
    left: -size,
    near: 0.5,
    right: size,
    top: size,
  });
  scene.add(light, light.target);
  return {
    aim(sample) {
      const at = lampAt(sample).multiplyScalar(soft);
      light.position.set(from[0] + at.x, from[1] + at.y, from[2] - at.y);
    },
  };
}

/* ---- Surfaces ---- */

/** Something drawn with a pen, sharp enough to fill the picture. */
export function drawn(
  width: number,
  height: number,
  paint: (pen: CanvasRenderingContext2D) => void
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const pen = canvas.getContext("2d");
  if (!pen) {
    throw new Error("No canvas");
  }
  pen.textBaseline = "alphabetic";
  paint(pen);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  map.minFilter = LinearMipmapLinearFilter;
  map.magFilter = LinearFilter;
  return map;
}

/** Display, body and mono text at a size in pixels. */
export const type = {
  body: (size: number, weight = 500) => `${weight} ${size}px Geist`,
  display: (size: number, weight = 700) =>
    `${weight} ${size}px "Bricolage Grotesque"`,
  mono: (size: number, weight = 500) => `${weight} ${size}px "Geist Mono"`,
};

/** A flat colour that no light changes, like a painted wall. */
export function painted(
  width: number,
  height: number,
  paint: (pen: CanvasRenderingContext2D) => void
) {
  return new MeshBasicMaterial({ map: drawn(width, height, paint) });
}

/** A painted plane that catches shadows. */
export function ground(
  width: number,
  height: number,
  face: Material,
  shade = "#12052e",
  opacity = 0.34
) {
  const group = new Group();
  const shape = new PlaneGeometry(width, height);
  const shadow = new Mesh(shape, new ShadowMaterial({ color: shade, opacity }));
  shadow.receiveShadow = true;
  shadow.position.z = 0.004;
  group.add(new Mesh(shape, face), shadow);
  return group;
}

/** The dark patch right under something heavy. */
export function patch(width: number, depth: number, strength = 0.7) {
  const pad = 60;
  const w = Math.round(width * 90);
  const h = Math.round(depth * 90);
  const map = drawn(w + pad * 2, h + pad * 2, (pen) => {
    pen.filter = "blur(14px)";
    pen.fillStyle = `rgb(12 4 34 / ${strength})`;
    pen.fillRect(pad - 4, pad - 4, w + 8, h + 8);
  });
  const mesh = new Mesh(
    new PlaneGeometry((w + pad * 2) / 90, (h + pad * 2) / 90),
    new MeshBasicMaterial({ depthWrite: false, map, transparent: true })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.008;
  return mesh;
}

/* ---- Shapes ---- */

/** Adds a rounded box to a path, from its middle. */
export function rounded(
  outline: Path,
  width: number,
  height: number,
  radius: number,
  [x, y]: [number, number] = [0, 0]
) {
  const right = x + width / 2 - radius;
  const left = x - width / 2 + radius;
  const top = y + height / 2 - radius;
  const bottom = y - height / 2 + radius;
  const turn = Math.PI / 2;
  outline.moveTo(left, bottom - radius);
  outline.lineTo(right, bottom - radius);
  outline.absarc(right, bottom, radius, -turn, 0, false);
  outline.lineTo(right + radius, top);
  outline.absarc(right, top, radius, 0, turn, false);
  outline.lineTo(left, top + radius);
  outline.absarc(left, top, radius, turn, Math.PI, false);
  outline.lineTo(left - radius, bottom);
  outline.absarc(left, bottom, radius, Math.PI, Math.PI + turn, false);
  return outline;
}

/** Spreads the picture over a flat shape, from corner to corner. */
function spreadOver(
  shape: ShapeGeometry | ExtrudeGeometry,
  w: number,
  h: number
) {
  const { position, uv } = shape.attributes;
  for (let i = 0; i < uv.count; i += 1) {
    uv.setXY(i, position.getX(i) / w + 0.5, position.getY(i) / h + 0.5);
  }
  return shape;
}

/** A flat rounded card with a picture on it. */
export const plate = (
  width: number,
  height: number,
  radius: number,
  face: Material
) =>
  new Mesh(
    spreadOver(
      new ShapeGeometry(
        rounded(new Shape(), width, height, radius) as Shape,
        16
      ),
      width,
      height
    ),
    face
  );

/** A solid with soft edges. Its front is at z = 0. */
export function slab(
  outline: Shape,
  depth: number,
  edge: number,
  material: Material
) {
  const shape = new ExtrudeGeometry(outline, {
    bevelOffset: -edge,
    bevelSegments: 4,
    bevelSize: edge,
    bevelThickness: edge,
    curveSegments: 20,
    depth: depth - edge * 2,
  });
  shape.translate(0, 0, edge - depth);
  const mesh = new Mesh(shape, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export const matt = (color: string, roughness = 0.55, metalness = 0) =>
  new MeshStandardMaterial({ color, metalness, roughness });

export const gloss = (color: string, roughness = 0.25, shine = 1) =>
  new MeshPhysicalMaterial({
    clearcoat: 0.6,
    clearcoatRoughness: 0.12,
    color,
    envMapIntensity: shine,
    roughness,
  });

/** Paper that takes a little light, so its white stays white. */
export const paper = (map: CanvasTexture, roughness = 0.6) =>
  new MeshStandardMaterial({
    alphaTest: 0.5,
    map,
    roughness,
    side: DoubleSide,
  });

/* ---- Products ---- */

const SEE_THROUGH = /^(?:film|lab)/u;
const isMesh = (item: Object3D): item is Mesh => "isMesh" in item;

/** The five products, made the way the page makes them. */
export async function loadGoods() {
  const file = await new GLTFLoader().loadAsync("/landing/models/goods.json");
  const goods = {} as Record<GoodId, Object3D>;
  for (const id of Object.keys(GOODS) as GoodId[]) {
    const model = file.scene.getObjectByName(id);
    if (!model) {
      throw new Error(`No model for ${id}`);
    }
    model.traverse((item) => {
      if (isMesh(item) && item.material instanceof MeshStandardMaterial) {
        item.castShadow = true;
        item.receiveShadow = true;
        item.material.transparent = false;
        item.material.depthWrite = true;
        item.material.alphaTest = SEE_THROUGH.test(item.material.name)
          ? 0.5
          : 0;
        if (item.material.map) {
          item.material.map.anisotropy = 8;
        }
      }
    });
    goods[id] = model;
  }
  return goods;
}

/** A plan of a sheet with its top right corner cut for the fold. */
function sheetOutline(width: number, height: number, fold: number) {
  const x = width / 2;
  const y = height / 2;
  const r = 0.07;
  const outline = new Shape();
  outline.moveTo(-x + r, -y);
  outline.lineTo(x - r, -y);
  outline.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
  outline.lineTo(x, y - fold);
  outline.lineTo(x - fold, y);
  outline.lineTo(-x + r, y);
  outline.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  outline.lineTo(-x, -y + r);
  outline.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  return outline;
}

/** A file you could pick up. It stands on its lower edge. */
export function sheet(
  name: string,
  width = 1.5,
  height = 2,
  mark: { colour: string; fold: string; size: number } = {
    colour: INK.shelf,
    fold: INK.tint,
    size: 385,
  }
) {
  const fold = width * 0.27;
  const kind = name.split(".").at(-1)?.toUpperCase() ?? "";
  const face = (written: boolean) =>
    drawn(900, Math.round((900 * height) / width), (pen) => {
      const { height: tall, width: wide } = pen.canvas;
      pen.fillStyle = "#ffffff";
      pen.fillRect(0, 0, wide, tall);
      const corner = (fold / width) * wide;
      pen.fillStyle = mark.fold;
      pen.beginPath();
      pen.roundRect(wide - corner, 0, corner, corner, [0, 0, 0, 40]);
      pen.fill();
      if (written) {
        pen.fillStyle = mark.colour;
        pen.font = type.display(mark.size, 800);
        pen.letterSpacing = "-8px";
        pen.fillText(kind, 56, tall * (mark.size > 300 ? 0.62 : 0.36));
        pen.fillStyle = INK.ink;
        pen.font = type.mono(58, 500);
        pen.letterSpacing = "-2px";
        const cut = name.length > 18 ? name.lastIndexOf("-") + 1 : 0;
        const lines = cut ? [name.slice(0, cut), name.slice(cut)] : [name];
        for (const [index, line] of lines.entries()) {
          pen.fillText(line, 70, tall - 78 - (lines.length - 1 - index) * 72);
        }
      }
    });
  const group = new Group();
  const outline = sheetOutline(width, height, fold);
  group.add(slab(outline, 0.05, 0.012, matt("#ffffff", 0.5)));
  for (const front of [true, false]) {
    const side = new Mesh(
      spreadOver(new ShapeGeometry(outline, 12), width, height),
      matt("#ffffff", 0.45)
    );
    side.material.map = face(front);
    side.position.z = front ? 0.002 : -0.052;
    side.material.side = DoubleSide;
    side.receiveShadow = true;
    group.add(side);
  }
  for (const child of group.children) {
    child.position.y = height / 2;
    child.position.z += 0.025;
  }
  return group;
}

/** A price tag that hangs from its hole, with a face on both sides. */
export function tag(front: CanvasTexture, back: CanvasTexture, size = 1) {
  const width = 0.74 * size;
  const height = 0.98 * size;
  const cut = 0.17 * size;
  const x = width / 2;
  const top = 0.12 * size;
  const r = 0.05 * size;
  const outline = new Shape();
  outline.moveTo(-x + r, top - height);
  outline.lineTo(x - r, top - height);
  outline.absarc(x - r, top - height + r, r, -Math.PI / 2, 0, false);
  outline.lineTo(x, top - cut);
  outline.lineTo(x - cut, top);
  outline.lineTo(-x + cut, top);
  outline.lineTo(-x, top - cut);
  outline.lineTo(-x, top - height + r);
  outline.absarc(-x + r, top - height + r, r, Math.PI, Math.PI * 1.5, false);
  const hole = new Path();
  hole.absarc(0, 0, 0.042 * size, 0, Math.PI * 2, true);
  outline.holes.push(hole);
  const group = new Group();
  const body = slab(outline, 0.03, 0.008, matt("#ffffff", 0.6));
  body.position.z = 0.015;
  group.add(body);
  for (const [index, map] of [front, back].entries()) {
    const face = new Mesh(new ShapeGeometry(outline, 16), paper(map));
    const { position, uv } = face.geometry.attributes;
    for (let i = 0; i < uv.count; i += 1) {
      uv.setXY(
        i,
        position.getX(i) / width + 0.5,
        (position.getY(i) - top) / height + 1
      );
    }
    face.rotation.y = index * Math.PI;
    face.position.z = index ? -0.017 : 0.017;
    face.receiveShadow = true;
    group.add(face);
  }
  return group;
}

/** A thin cord between two points. Move its ends with `tie`. */
export function cord(color: string = INK.ink, thick = 0.016) {
  const mesh = new Mesh(new BoxGeometry(thick, 1, thick), matt(color, 0.8));
  mesh.castShadow = true;
  const up = new Vector3(0, 1, 0);
  const along = new Vector3();
  return {
    mesh,
    tie(from: Vector3, to: Vector3) {
      along.subVectors(to, from);
      const length = along.length();
      mesh.position.copy(from).addScaledVector(along, 0.5);
      mesh.scale.set(1, length, 1);
      mesh.quaternion.setFromUnitVectors(up, along.normalize());
    },
  };
}

/* ---- Props ---- */

export function words(
  pen: CanvasRenderingContext2D,
  font: string,
  text: string,
  x: number,
  y: number,
  colour: string = INK.ink
) {
  pen.font = font;
  pen.fillStyle = colour;
  pen.fillText(text, x, y);
}

/** A peach room with the sun coming in, and a table. */
export function sunny(scene: Scene, height: number) {
  const wall = ground(
    60,
    30,
    painted(1024, 512, (pen) => {
      pen.fillStyle = INK.peach;
      pen.fillRect(0, 0, 1024, 512);
      const light = pen.createRadialGradient(500, 330, 0, 500, 330, 300);
      light.addColorStop(0, "#ffdcc0");
      light.addColorStop(1, "#ffdcc000");
      pen.fillStyle = light;
      pen.fillRect(0, 0, 1024, 512);
      // Sun through a window.
      pen.filter = "blur(5px)";
      pen.fillStyle = "#fff0df";
      pen.globalAlpha = 0.75;
      for (const pane of [0, 1, 2]) {
        for (const row of [0, 1]) {
          const x = 556 + pane * 34;
          const y = 262 + row * 52 + pane * 6;
          pen.beginPath();
          pen.moveTo(x, y);
          pen.lineTo(x + 28, y + 6);
          pen.lineTo(x + 14, y + 50);
          pen.lineTo(x - 14, y + 44);
          pen.fill();
        }
      }
    }),
    "#8a3a10",
    0.2
  );
  wall.position.set(1, 6, -1.5);
  const table = ground(
    60,
    30,
    painted(64, 512, (pen) => {
      const light = pen.createLinearGradient(0, 0, 0, 512);
      light.addColorStop(0, "#ffc196");
      light.addColorStop(0.5, "#ffb182");
      light.addColorStop(1, "#ffa873");
      pen.fillStyle = light;
      pen.fillRect(0, 0, 64, 512);
    }),
    "#5a1d2c",
    0.42
  );
  table.rotation.x = -Math.PI / 2;
  table.position.set(1, height, 13.5);
  scene.add(wall, table);
}

/** The customer's card. */
export function bankCard() {
  const group = new Group();
  const width = 2.3;
  const height = 1.45;
  const outline = () => rounded(new Shape(), width, height, 0.13) as Shape;
  group.add(slab(outline(), 0.035, 0.01, gloss(INK.blue, 0.35)));
  const face = plate(width, height, 0.13, gloss("#ffffff", 0.35));
  Object.assign(face.material, {
    map: drawn(1150, 725, (pen) => {
      pen.fillStyle = INK.blue;
      pen.fillRect(0, 0, 1150, 725);
      pen.fillStyle = "#6b8bff";
      pen.beginPath();
      pen.arc(1040, 700, 470, 0, 7);
      pen.fill();
      pen.fillStyle = "#ffe0b8";
      pen.beginPath();
      pen.roundRect(84, 250, 178, 138, 26);
      pen.fill();
      pen.strokeStyle = "#c98f4e";
      pen.lineWidth = 6;
      for (const y of [296, 342]) {
        pen.beginPath();
        pen.moveTo(84, y);
        pen.lineTo(262, y);
        pen.stroke();
      }
      pen.strokeRect(142, 250, 62, 138);
      pen.strokeStyle = "#ffffff";
      pen.lineWidth = 15;
      pen.lineCap = "round";
      for (const r of [36, 74, 112]) {
        pen.beginPath();
        pen.arc(300, 319, r, -0.75, 0.75);
        pen.stroke();
      }
      words(pen, type.mono(74, 500), "4242", 84, 624, "#ffffff");
    }),
    side: DoubleSide,
  });
  face.position.z = 0.002;
  group.add(face);
  return group;
}
