import type { Material, Object3D } from "three";
import {
  BackSide,
  CanvasTexture,
  Color,
  DirectionalLight,
  DoubleSide,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  ShadowMaterial,
  SphereGeometry,
  VSMShadowMap,
  WebGLRenderer,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { GoodId } from "@/components/landing/goods";
import { GOODS } from "@/components/landing/goods";
import { REST } from "@/components/landing/sell-turntable";

/**
 * A small photo studio for the five products. The models come from Blender
 * and are lit to match the still pictures in /landing, so one can take the
 * other's place. This file is only loaded when the shelf is near.
 */

/** The picture reaches this far past the still, so film and shadows fit. */
const OVERSCAN = 1.36;
/** The still was shot with an 18mm wide view at 118mm. */
const VIEW = 18 / 118;
const LOOK_AT = 0.86;
const MAX_SIZE = 1440;

/** Where each product touches the shelf: width and depth. */
const FOOT: Record<GoodId, [number, number]> = {
  book: [1.5, 0.4],
  box: [1.5, 0.6],
  can: [1.3, 1.3],
  cass: [2.05, 0.3],
  font: [1.35, 0.62],
};

const IDS = Object.keys(GOODS) as GoodId[];
const SEE_THROUGH = /^(?:film|lab)/u;
const isMesh = (item: Object3D): item is Mesh => "isMesh" in item;

const tint = (red: number, green: number, blue: number, power = 1) =>
  new Color(`rgb(${red}, ${green}, ${blue})`).multiplyScalar(power);

/** A violet room with a soft key light, a cool fill and a rim light. */
function light(renderer: WebGLRenderer) {
  const room = new Scene();
  room.add(
    new Mesh(
      new SphereGeometry(20, 32, 16),
      new MeshBasicMaterial({
        color: tint(216, 203, 255, 0.5),
        side: BackSide,
      })
    )
  );
  const panel = (at: [number, number, number], size: number, color: Color) => {
    const mesh = new Mesh(
      new PlaneGeometry(size, size),
      new MeshBasicMaterial({ color, side: DoubleSide })
    );
    mesh.position.set(...at);
    mesh.lookAt(0, 0.9, 0);
    room.add(mesh);
  };
  panel([-3.2, 4.6, 3.6], 2.6, tint(255, 255, 255, 9));
  panel([4.2, 2.2, 2.4], 2.2, tint(216, 203, 255, 3));
  panel([1.5, 3.2, -3.8], 2.4, tint(188, 166, 253, 8));
  panel([0, 6.5, 0], 3, tint(255, 255, 255, 2));
  const maker = new PMREMGenerator(renderer);
  const target = maker.fromScene(room, 0.02);
  maker.dispose();
  clear(room);
  return target;
}

/** The dark, blurred patch right under a product. It turns with it. */
function contact([width, depth]: [number, number]) {
  const scale = 90;
  const pad = 46;
  const canvas = document.createElement("canvas");
  canvas.width = width * scale + pad * 2;
  canvas.height = depth * scale + pad * 2;
  const pen = canvas.getContext("2d");
  if (pen) {
    pen.filter = "blur(11px)";
    pen.fillStyle = "rgb(12 4 34 / 0.85)";
    pen.fillRect(pad - 7, pad - 7, width * scale + 14, depth * scale + 14);
  }
  const patch = new Mesh(
    new PlaneGeometry(canvas.width / scale, canvas.height / scale),
    new MeshBasicMaterial({
      depthWrite: false,
      map: new CanvasTexture(canvas),
      transparent: true,
    })
  );
  patch.rotation.x = -Math.PI / 2;
  patch.position.y = 0.002;
  return patch;
}

/** Shows only the shadow, and fades out before the edge of the picture. */
function floor() {
  const material = new ShadowMaterial({
    color: tint(18, 5, 46),
    opacity: 0.3,
  });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      "void main() {",
      "varying vec2 vAt;\nvoid main() { vAt = position.xy;"
    );
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", "varying vec2 vAt;\nvoid main() {")
      .replace(
        "#include <tonemapping_fragment>",
        "gl_FragColor.a *= 1.0 - smoothstep(0.9, 1.9, length(vAt * vec2(1.0, 0.8)));\n#include <tonemapping_fragment>"
      );
  };
  const mesh = new Mesh(new PlaneGeometry(9, 9), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.receiveShadow = true;
  return mesh;
}

function dispose(material: Material) {
  for (const value of Object.values(material)) {
    if (value?.isTexture) {
      value.dispose();
    }
  }
  material.dispose();
}

function clear(scene: Scene) {
  scene.traverse((item) => {
    if (isMesh(item)) {
      item.geometry.dispose();
      for (const material of [item.material].flat()) {
        dispose(material);
      }
    }
  });
}

export interface Studio {
  close: () => void;
  /** Draws one product, turned some degrees from its resting pose. */
  draw: (id: GoodId, degrees: number) => void;
  readonly overscan: number;
  /** The width of the picture in CSS pixels, and how sharp it should be. */
  resize: (width: number, ratio: number) => void;
}

/** Throws when there is no WebGL. The caller owns the canvas. */
export async function openStudio(canvas: HTMLCanvasElement): Promise<Studio> {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true, canvas });
  renderer.setClearAlpha(0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = VSMShadowMap;

  const scene = new Scene();
  const surroundings = light(renderer);
  scene.environment = surroundings.texture;
  scene.environmentIntensity = 1.12;

  const camera = new PerspectiveCamera(
    2 * MathUtils.radToDeg(Math.atan(VIEW * OVERSCAN)),
    1,
    1,
    40
  );
  camera.position.set(0, 2.15, 9.6);
  camera.lookAt(0, LOOK_AT, 0);

  const key = new DirectionalLight(tint(255, 255, 255), 2.1);
  key.position.set(-2.4, 5.2, 4.6);
  key.target.position.set(0, 0.6, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 9;
  key.shadow.blurSamples = 12;
  key.shadow.bias = -0.0008;
  key.shadow.normalBias = 0.02;
  Object.assign(key.shadow.camera, {
    bottom: -2.6,
    far: 14,
    left: -2.6,
    near: 1,
    right: 2.6,
    top: 2.6,
  });
  scene.add(key, key.target, floor());

  const close = () => {
    clear(scene);
    key.shadow.dispose();
    surroundings.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  };

  const goods = new Map<GoodId, Group>();
  try {
    const file = await new GLTFLoader().loadAsync("/landing/models/goods.json");
    for (const id of IDS) {
      const model = file.scene.getObjectByName(id);
      if (!model) {
        throw new Error(`No model for ${id}`);
      }
      model.traverse((item) => {
        if (!(isMesh(item) && item.material instanceof MeshStandardMaterial)) {
          return;
        }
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
      });
      const group = new Group();
      group.add(model, contact(FOOT[id]));
      goods.set(id, group);
      scene.add(group);
    }
    // Everything is on stage here, so no product stutters the first time.
    await renderer.compileAsync(scene, camera);
    renderer.render(scene, camera);
  } catch (error) {
    close();
    throw error;
  }

  return {
    close,
    overscan: OVERSCAN,
    draw(id, degrees) {
      for (const [name, group] of goods) {
        group.visible = name === id;
        group.rotation.y = MathUtils.degToRad(REST[name] + degrees);
      }
      renderer.render(scene, camera);
    },
    resize(width, ratio) {
      const size = Math.min(MAX_SIZE, Math.round(width * ratio));
      if (size && canvas.width !== size) {
        renderer.setSize(size, size, false);
      }
    },
  };
}
