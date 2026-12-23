import type { Camera, IUniform, Scene } from "three";
import {
  AdditiveBlending,
  BufferGeometry,
  Float32BufferAttribute,
  FloatType,
  HalfFloatType,
  Mesh,
  NoBlending,
  OrthographicCamera,
  PCFShadowMap,
  PerspectiveCamera,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";

/** Where the camera is and how it looks at a moment. */
export interface Lens {
  /** Radius of the lens. Bigger means softer in front of and behind the focus. */
  blur: number;
  eye: Vector3;
  /** Distance that is sharp. */
  focus: number;
  look: Vector3;
  roll?: number;
  /** Tangent of half the height of the view. */
  wide: number;
}

export interface Film {
  /** Where the published loop starts, so its first frame is the poster. */
  opens: number;
  /** Sets everything for a time in seconds, and says what to look through. */
  pose: (seconds: number, sample: number) => Lens;
  /** Times with so much movement that a frame needs twice the samples. */
  quick: [from: number, to: number][];
  /** Drawn in order, each over the one before. */
  scenes: Scene[];
  seconds: number;
}

const FPS = 30;
/** How much of a frame the shutter is open. */
const SHUTTER = 0.55;

/** Evenly spread numbers from 0 to 1. */
function spread(index: number, base: number) {
  let left = index;
  let part = 1;
  let sum = 0;
  while (left > 0) {
    part /= base;
    sum += part * (left % base);
    left = Math.floor(left / base);
  }
  return sum;
}

/** One triangle over the whole picture. */
function screen(material: ShaderMaterial) {
  const shape = new BufferGeometry();
  shape.setAttribute(
    "position",
    new Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)
  );
  const mesh = new Mesh(shape, material);
  mesh.frustumCulled = false;
  return mesh;
}

const FILL = "void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }";

/**
 * Draws a film one frame at a time. Every frame is the average of many, each
 * a little later and through another part of the lens and the lamp. That gives
 * real motion blur, depth of field and soft shadows.
 */
export function openCamera(
  film: Film,
  width: number,
  height: number,
  light: (renderer: WebGLRenderer, scenes: Scene[]) => void
) {
  const canvas = document.createElement("canvas");
  const renderer = new WebGLRenderer({
    canvas,
    preserveDrawingBuffer: true,
  });
  renderer.setSize(width, height, false);
  renderer.autoClear = false;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  light(renderer, film.scenes);

  const shot = new WebGLRenderTarget(width, height, {
    stencilBuffer: true,
    type: HalfFloatType,
  });
  const sum = new WebGLRenderTarget(width, height, {
    depthBuffer: false,
    type: FloatType,
  });
  const share: IUniform<number> = { value: 1 };
  const add = screen(
    new ShaderMaterial({
      blending: AdditiveBlending,
      depthTest: false,
      fragmentShader:
        "uniform sampler2D shot; uniform float share; void main() { gl_FragColor = vec4(min(texelFetch(shot, ivec2(gl_FragCoord.xy), 0).rgb, vec3(4.0)) * share, 1.0); }",
      premultipliedAlpha: true,
      uniforms: { share, shot: { value: shot.texture } },
      vertexShader: FILL,
    })
  );
  const print = screen(
    new ShaderMaterial({
      blending: NoBlending,
      depthTest: false,
      // Rolls off the brightest light, then a little noise against banding.
      fragmentShader: `
        uniform sampler2D sum;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main() {
          vec3 light = texelFetch(sum, ivec2(gl_FragCoord.xy), 0).rgb;
          light = mix(light, 0.9 + 0.1 * (1.0 - exp((0.9 - light) / 0.1)), step(0.9, light));
          vec3 tone = mix(12.92 * light, 1.055 * pow(max(light, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, light));
          float grain = hash(gl_FragCoord.xy) - hash(gl_FragCoord.yx + 7.0);
          gl_FragColor = vec4(tone + grain / 255.0, 1.0);
        }`,
      uniforms: { sum: { value: sum.texture } },
      vertexShader: FILL,
    })
  );
  const flat = new OrthographicCamera();
  const camera = new PerspectiveCamera(20, width / height, 0.8, 80);
  const right = new Vector3();
  const up = new Vector3();
  const size = new Vector2(width, height);

  const look = (lens: Lens, sample: number) => {
    const angle = spread(sample, 2) * Math.PI * 2;
    const away = Math.sqrt(spread(sample + 1, 3)) * lens.blur;
    const x = Math.cos(angle) * away;
    const y = Math.sin(angle) * away;
    camera.fov = (Math.atan(lens.wide) * 360) / Math.PI;
    camera.position.copy(lens.eye);
    camera.up.set(Math.sin(lens.roll ?? 0), Math.cos(lens.roll ?? 0), 0);
    camera.lookAt(lens.look);
    camera.updateMatrixWorld();
    right.setFromMatrixColumn(camera.matrixWorld, 0);
    up.setFromMatrixColumn(camera.matrixWorld, 1);
    camera.position.addScaledVector(right, x).addScaledVector(up, y);
    // Shift the picture back, so whatever is in focus stays where it was.
    const pixels = size.y / (2 * lens.wide * lens.focus);
    camera.setViewOffset(
      size.x,
      size.y,
      -x * pixels + spread(sample + 1, 5) - 0.5,
      y * pixels + spread(sample + 1, 7) - 0.5,
      size.x,
      size.y
    );
    camera.updateProjectionMatrix();
  };

  const draw = (item: Mesh | Scene, through: Camera) =>
    renderer.render(item, through);

  return {
    canvas,
    frames: Math.round(film.seconds * FPS),
    /** Draws one frame of the published loop. */
    shoot(frame: number, least: number) {
      const now = (film.opens + frame / FPS) % film.seconds;
      const busy = film.quick.some(([from, to]) => now >= from && now <= to);
      const samples = busy ? least * 2 : least;
      renderer.setRenderTarget(sum);
      renderer.setClearColor(0, 1);
      renderer.clear();
      for (let sample = 0; sample < samples; sample += 1) {
        const open = ((sample + 0.5) / samples - 0.5) * SHUTTER;
        const at = film.opens + (frame + open) / FPS;
        const time = ((at % film.seconds) + film.seconds) % film.seconds;
        look(film.pose(time, sample), sample);
        renderer.setRenderTarget(shot);
        renderer.clear();
        for (const scene of film.scenes) {
          renderer.clearDepth();
          draw(scene, camera);
        }
        share.value = 1 / samples;
        renderer.setRenderTarget(sum);
        draw(add, flat);
      }
      renderer.setRenderTarget(null);
      draw(print, flat);
      return canvas;
    },
  };
}

/** An even number per lamp sample, for a shadow that is soft at the edge. */
export const lampAt = (sample: number) => {
  const angle = spread(sample + 1, 3) * Math.PI * 2;
  const away = Math.sqrt(spread(sample + 1, 2));
  return new Vector2(Math.cos(angle) * away, Math.sin(angle) * away);
};
