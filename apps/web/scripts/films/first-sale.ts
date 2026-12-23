import type { Object3D, Texture } from "three";
import {
  AlwaysStencilFunc,
  BoxGeometry,
  EqualStencilFunc,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  ReplaceStencilOp,
  Scene,
  Shape,
  ShapeGeometry,
  Vector3,
} from "three";
import { feeOn, GOODS, keepOf, usd } from "@/components/landing/goods";
import type { Film } from "./engine";
import {
  bankCard,
  cord,
  drawn,
  gloss,
  ground,
  INK,
  lamp,
  loadGoods,
  matt,
  painted,
  paper,
  patch,
  plate,
  rounded,
  sheet,
  slab,
  sunny,
  tag,
  type,
  words,
} from "./kit";
import { drop, glide, land, mix, over, part, path, swing } from "./time";

/**
 * One product, from file to first sale, in one move of the camera. It starts
 * inside a store, backs out of the phone the store is on, sees it sold and
 * goes back in for the next one.
 */

const LONG = 11;
const { file, name, price } = GOODS.box;

/** The glass of the phone, and the opening in its front. */
const GLASS = 4;
const HOLE = { height: 5.5, width: 2.72, y: 0.55 };
const TABLE = -2.86;
/** The box at rest shows a little of its side. */
const TURN = -0.42;

/** When things happen, in seconds. */
const AT = {
  back: 3.7,
  drop: 2.62,
  in: 0.72,
  leap: 6.02,
  out: 7.1,
  spin: 1.6,
  stand: 2.5,
  tap: 5.72,
} as const;

/** Things that may only show through the phone's glass. */
function behindGlass(things: Object3D, only = true) {
  things.traverse((item) => {
    if (item instanceof Mesh) {
      for (const material of [item.material].flat()) {
        material.stencilWrite = only;
        material.stencilRef = 1;
        material.stencilFunc = only ? EqualStencilFunc : AlwaysStencilFunc;
      }
    }
  });
}

/** The store: a violet wall and a shelf. */
function store() {
  const scene = new Scene();
  const wall = ground(
    16,
    9,
    painted(1024, 576, (pen) => {
      const { height, width } = pen.canvas;
      pen.fillStyle = INK.shelf;
      pen.fillRect(0, 0, width, height);
      const light = pen.createRadialGradient(440, 250, 0, 440, 250, 400);
      light.addColorStop(0, INK.lit);
      light.addColorStop(1, `${INK.lit}00`);
      pen.fillStyle = light;
      pen.fillRect(0, 0, width, height);
    }),
    "#12052e",
    0.22
  );
  wall.position.set(0, 3.4, -2.4);
  const top = ground(
    16,
    3.7,
    painted(64, 256, (pen) => {
      const light = pen.createLinearGradient(0, 0, 0, 256);
      light.addColorStop(0, "#7434de");
      light.addColorStop(1, "#8b5cf0");
      pen.fillStyle = light;
      pen.fillRect(0, 0, 64, 256);
    }),
    "#12052e",
    0.4
  );
  top.rotation.x = -Math.PI / 2;
  top.position.z = -0.55;
  const board = new Mesh(
    new PlaneGeometry(16, 5),
    new MeshBasicMaterial({ color: INK.violet })
  );
  board.position.set(0, -2.55, 1.3);
  const lip = new Mesh(
    new PlaneGeometry(16, 0.05),
    new MeshBasicMaterial({ color: INK.line })
  );
  lip.position.set(0, -0.025, 1.301);
  scene.add(wall, top, board, lip);
  return scene;
}

const SCREEN = 400;

/** The page over the shelf, on the glass. */
function page() {
  const scene = new Scene();
  const clear = (map: Texture) =>
    new MeshBasicMaterial({ map, transparent: true });
  const address = plate(
    2,
    0.34,
    0.17,
    clear(
      drawn(2 * SCREEN, 0.34 * SCREEN, (pen) => {
        pen.fillStyle = "#ffffff";
        pen.fillRect(0, 0, 800, 200);
        pen.textAlign = "center";
        words(pen, type.body(62, 500), "flikapp.xyz/store/ada", 400, 88);
      })
    )
  );
  address.position.set(0, HOLE.y + 2.38, GLASS);
  const width = 2.5;
  const height = 1.42;
  const card = (paint: (pen: CanvasRenderingContext2D) => void, back: string) =>
    plate(
      width,
      height,
      0.2,
      clear(
        drawn(width * SCREEN, height * SCREEN, (pen) => {
          pen.fillStyle = back;
          pen.fillRect(0, 0, 1000, 600);
          paint(pen);
        })
      )
    );
  const buy = card((pen) => {
    words(pen, type.body(84, 600), name, 66, 138);
    pen.textAlign = "right";
    words(pen, type.body(84, 600), usd(price, true), 934, 138);
  }, "#ffffff");
  buy.position.set(0, HOLE.y - 1.93, GLASS);
  const button = plate(
    2.18,
    0.62,
    0.12,
    clear(
      drawn(2.18 * SCREEN, 0.62 * SCREEN, (pen) => {
        pen.fillStyle = INK.shelf;
        pen.fillRect(0, 0, 900, 300);
        pen.textAlign = "center";
        words(pen, type.body(96, 600), "Buy now", 436, 157, "#ffffff");
      })
    )
  );
  button.position.set(0, -0.23, 0.01);
  buy.add(button);
  const paid = card((pen) => {
    pen.strokeStyle = "#ffffff";
    pen.lineWidth = 34;
    pen.lineCap = "round";
    pen.lineJoin = "round";
    pen.beginPath();
    pen.moveTo(110, 292);
    pen.lineTo(182, 364);
    pen.lineTo(322, 212);
    pen.stroke();
    words(pen, type.display(240, 700), "Paid", 402, 366, "#ffffff");
  }, INK.shelf);
  // It has to cover the white card under it, edges too.
  paid.scale.setScalar(1.02);
  scene.add(address, buy, paid);
  return { button, buy, paid, scene };
}

/** The receipt's paper: a strip that feeds up out of the counter. */
function receipt() {
  const width = 2.05;
  const long = 3.75;
  const map = drawn(1025, 1875, (pen) => {
    pen.fillStyle = INK.paper;
    pen.fillRect(0, 0, 1025, 1875);
    // Torn teeth along the top.
    pen.globalCompositeOperation = "destination-out";
    for (let x = 0; x < 1025; x += 41) {
      pen.beginPath();
      pen.moveTo(x, 0);
      pen.lineTo(x + 41, 0);
      pen.lineTo(x + 20.5, 26);
      pen.fill();
    }
    pen.globalCompositeOperation = "source-over";
    pen.textAlign = "center";
    words(pen, type.display(230, 700), "Ada", 512, 290);
    const rows = [
      [name, usd(price)],
      ["Flik fee, 7%", `−${usd(feeOn(price))}`],
    ];
    for (const [index, [left, right]] of rows.entries()) {
      pen.letterSpacing = "-6px";
      pen.textAlign = "left";
      words(pen, type.mono(70, 500), left, 76, 500 + index * 116);
      pen.textAlign = "right";
      words(pen, type.mono(70, 500), right, 946, 500 + index * 116);
    }
    pen.textAlign = "left";
    pen.letterSpacing = "0px";
    words(pen, type.body(84, 600), "You keep", 76, 840);
    pen.letterSpacing = "-14px";
    words(pen, type.display(300, 800), usd(keepOf(price)), 52, 1110, INK.shelf);
  });
  const shape = new PlaneGeometry(width, 1, 1, 60);
  const mesh = new Mesh(shape, paper(map, 0.85));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return {
    mesh,
    /** Lays out as much of the strip as has come out. */
    feed(out: number, sway: number) {
      const { normal, position, uv } = shape.attributes;
      const step = out / 60;
      let y = 0;
      let z = 0;
      for (let row = 60; row >= 0; row -= 1) {
        const from = (60 - row) * step;
        const left = out - from;
        // Leans back, and its end curls towards you.
        const lean =
          -0.1 +
          sway * (from / long) +
          0.5 * Math.exp(-left * 2.2) * Math.min(1, out / long);
        for (const side of [0, 1]) {
          const i = row * 2 + side;
          position.setY(i, y);
          position.setZ(i, z);
          normal.setXYZ(i, 0, -Math.sin(lean), Math.cos(lean));
          uv.setY(i, 1 - left / long);
        }
        y += Math.cos(lean) * step;
        z += Math.sin(lean) * step;
      }
      position.needsUpdate = true;
      normal.needsUpdate = true;
      uv.needsUpdate = true;
    },
  };
}

/** The customer's side: a counter that holds the phone. */
function counter() {
  const scene = new Scene();
  sunny(scene, TABLE);
  const phone = new Group();
  const body = rounded(
    new Shape(),
    HOLE.width + 0.26,
    HOLE.height + 0.26,
    0.5
  ) as Shape;
  body.holes.push(
    rounded(new Shape(), HOLE.width - 0.02, HOLE.height - 0.02, 0.38)
  );
  phone.add(slab(body, 0.34, 0.05, gloss("#17102b", 0.3, 0.5)));
  const back = plate(
    HOLE.width + 0.2,
    HOLE.height + 0.2,
    0.46,
    matt("#0c0818", 0.4)
  );
  back.position.z = -0.34;
  back.castShadow = true;
  phone.add(back);
  const rim = rounded(
    new Shape(),
    HOLE.width + 0.3,
    HOLE.height + 0.3,
    0.52
  ) as Shape;
  rim.holes.push(
    rounded(new Shape(), HOLE.width + 0.2, HOLE.height + 0.2, 0.47)
  );
  const band = slab(rim, 0.24, 0.02, matt("#8d7bc4", 0.28, 0.9));
  band.position.z = -0.05;
  phone.add(band);
  // Where the store shows through.
  const glass = plate(
    HOLE.width,
    HOLE.height,
    0.39,
    new MeshBasicMaterial({
      color: INK.shelf,
      stencilFunc: AlwaysStencilFunc,
      stencilRef: 1,
      stencilWrite: true,
      stencilZPass: ReplaceStencilOp,
    })
  );
  glass.position.z = -0.02;
  phone.add(glass);
  phone.position.set(0, HOLE.y, GLASS + 0.02);

  const dock = new Group();
  const wide = 5.3;
  const front = slab(
    rounded(new Shape(), wide, 0.62, 0.2) as Shape,
    1.7,
    0.06,
    gloss("#120b22", 0.34, 0.5)
  );
  const light = plate(
    0.34,
    0.05,
    0.025,
    new MeshBasicMaterial({ color: "#7df0b4" })
  );
  light.position.set(-wide / 2 + 0.42, 0.02, 0.003);
  const knob = new Mesh(
    new ShapeGeometry(rounded(new Shape(), 0.2, 0.2, 0.1) as Shape, 20),
    new MeshBasicMaterial({ color: INK.lit })
  );
  knob.position.set(wide / 2 - 0.36, 0.02, 0.003);
  dock.add(front, light, knob);
  dock.position.set(1.1, TABLE + 0.31, GLASS + 0.72);
  const under = patch(wide, 1.7, 0.6);
  under.position.set(1.1, TABLE + 0.01, GLASS - 0.13);
  const slot = new Mesh(new BoxGeometry(2.2, 0.02, 0.12), matt("#05030a", 0.9));
  slot.position.set(2.5, TABLE + 0.62, GLASS + 0.1);
  scene.add(phone, dock, under, slot);
  return { light, phone, scene };
}

/** The tag swings from the box's corner as a real one would. */
function pendulum(anchor: (time: number) => Vector3) {
  const rate = 480;
  const start = AT.drop + 0.24;
  const angles: number[] = [];
  let angle = 0.5;
  let speed = 1.2;
  for (let i = 0; i < (LONG - start) * rate; i += 1) {
    const t = start + i / rate;
    const [a, b, c] = [-1, 0, 1].map((n) => anchor(t + n * 0.02));
    const push = (a.x + c.x - 2 * b.x) / 0.0004;
    const lift = (a.y + c.y - 2 * b.y) / 0.0004;
    const pull = Math.max(-10, Math.min(60, 26 + lift));
    const side = Math.max(-45, Math.min(45, push));
    const length = 0.75;
    speed +=
      ((-pull * Math.sin(angle) - side * Math.cos(angle)) / length -
        2.6 * speed) /
      rate;
    angle += speed / rate;
    angles.push(angle);
  }
  return (time: number) =>
    angles[
      Math.min(
        angles.length - 1,
        Math.max(0, Math.round((time - start) * rate))
      )
    ];
}

const tagFace = (text: string, back: string, colour: string, size: number) =>
  drawn(592, 784, (pen) => {
    pen.fillStyle = back;
    pen.fillRect(0, 0, 592, 784);
    pen.textAlign = "center";
    pen.letterSpacing = `${-size * 0.04}px`;
    words(pen, type.display(size, 800), text, 292, 520, colour);
  });

/** What changes between the wide cut and the tall one. */
const CUTS = {
  tall: {
    box: new Vector3(2.55, TABLE, 7.6),
    close: 8.2,
    lens: 0.205,
    far: { eye: [1.6, 2.5, 34], look: [1.2, 0.1, 4], wide: 0.158 },
    grow: 1.2,
    paper: 4.75,
    rise: 0.1,
  },
  wide: {
    box: new Vector3(5.3, TABLE, 6),
    close: 6.7,
    lens: 0.232,
    far: { eye: [2.9, 2.6, 30], look: [2.75, -0.02, 4], wide: 0.156 },
    grow: 1.7,
    paper: 3.45,
    rise: 0.15,
  },
} as const;

export async function firstSale(cut: keyof typeof CUTS): Promise<Film> {
  const frame = CUTS[cut];
  const inside = store();
  const glass = page();
  const outside = counter();
  const front = new Scene();
  const { box } = await loadGoods();

  const zip = sheet(file);
  const kit = new Group();
  const middle = new Group();
  middle.add(box);
  kit.add(middle);
  const feet = patch(1.5, 0.6);
  const flat = patch(1.5, 0.1);
  inside.add(zip, kit, feet, flat);

  const price29 = tag(
    tagFace(usd(price, true), "#ffffff", INK.ink, 270),
    tagFace("Sold", INK.orange, INK.ink, 236)
  );
  const cords = [cord(), cord()];
  const label = new Group();
  label.add(price29, ...cords.map(({ mesh }) => mesh));
  inside.add(label);

  const strip = receipt();
  strip.mesh.position.set(2.5, TABLE + 0.6, GLASS + 0.1);
  const card = bankCard();
  // The counter's shadows fall on the same table, from things in front of it.
  outside.scene.add(strip.mesh);
  behindGlass(inside);
  behindGlass(glass.scene);

  const shopLamp = lamp(inside, [-2.4, 5.2, 4.6], [0, 0.6, 0], 3);
  const roomLamp = lamp(outside.scene, [-4.5, 9, 15], [2, 0, 4], 7, 2.1, 0.9);
  // Whatever stands in front of the counter has its own copy of the table.
  // Not where the counter would hide it.
  const catcher = (width: number, depth: number, x: number, z: number) => {
    const area = ground(
      width,
      depth,
      new MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
      "#5a1d2c",
      0.42
    );
    area.rotation.x = -Math.PI / 2;
    area.position.set(x, TABLE + 0.002, z);
    return area;
  };
  const frontLamp = lamp(front, [-4.5, 9, 15], [2, 0, 6], 7, 2.1, 0.9);
  front.add(catcher(40, 12, 2, 10.75), catcher(16, 5, 11.8, 2.25), card);

  /** The box, wherever it is. */
  const place = (time: number) => {
    const at = new Vector3();
    let turn = TURN;
    let scale = 1;
    if (time < AT.leap + 0.12) {
      const u = part(time, AT.spin, AT.stand - 0.12);
      const hop = Math.sin(Math.PI * Math.min(1, u * 1.02)) * 0.34;
      at.y = Math.max(0, hop);
      turn = TURN - Math.PI * 3 * (1 - land(u) * 0.35 - glide(u) * 0.65);
    } else if (time < AT.out) {
      const u = part(time, AT.leap + 0.12, AT.out);
      // Straight out through the glass first, then over to its place.
      const aside = glide(part(u, 0.3, 1));
      at.x = frame.box.x * aside;
      at.z = mix(0, GLASS + 1, 1 - (1 - part(u, 0, 0.42)) ** 1.7);
      at.z += (frame.box.z - GLASS - 1) * aside;
      at.y = mix(0, TABLE, u ** 2.4) + Math.sin(Math.PI * u ** 0.9) * 1.1;
      turn = TURN + Math.PI * 2 * (0.5 * u + 0.5 * glide(u));
      scale = mix(1, frame.grow, part(u, 0.25, 1));
    } else {
      at.copy(frame.box);
      scale = frame.grow;
    }
    return { at, scale, turn };
  };
  const corner = (time: number) => {
    const { at, scale, turn } = place(time);
    return new Vector3(0.72, 1.97, 0.3)
      .applyAxisAngle(new Vector3(0, 1, 0), turn)
      .multiplyScalar(scale)
      .add(at);
  };
  const hang = pendulum(corner);

  const { far } = frame;
  const wide = path(LONG, [
    [0, frame.lens],
    [3.4, frame.lens * 0.96],
    [5.4, far.wide],
    [9.35, far.wide * 0.965],
    [10.7, frame.lens],
  ]);
  const back = path(LONG, [
    [0, Math.log(frame.close * 1.04)],
    [1.2, Math.log(frame.close * 1.01)],
    [2.4, Math.log(frame.close * 0.99)],
    [3.3, Math.log(frame.close * 0.965)],
    [5.35, Math.log(far.eye[2])],
    [9.3, Math.log(far.eye[2] * 0.955)],
    [10.75, Math.log(frame.close * 1.06)],
  ]);
  const near = (to: number, from: number, tilt: number) =>
    path(LONG, [
      [0, from],
      [2.2, from + tilt * 0.4],
      [3.3, from + tilt],
      [5.25, to],
      [9.2, to],
      [10.5, from],
    ]);
  const eyeX = near(far.eye[0], -0.14, 0.36);
  const eyeY = near(far.eye[1], 1.42, 0.1);
  const lookX = near(far.look[0], 0.02, 0.2);
  const lookY = near(far.look[1], 1.06 + frame.rise, 0.1);

  const poseShop = (time: number) => {
    // The file is flicked in, stands, then spins into a box.
    const morph = AT.spin + 0.3;
    const isFile = time < morph;
    zip.visible = isFile;
    kit.visible = !isFile;
    const enter = part(time, 0.06, AT.in);
    const lands = land(enter);
    const spin = part(time, AT.spin, morph);
    zip.position.set(
      mix(3.1, 0, lands),
      mix(2.3, 0, drop(enter)) +
        Math.abs(swing(time, AT.in, 0.16, 1.7, 7)) +
        Math.sin(Math.PI * part(time, AT.spin, AT.stand - 0.12)) * 0.34 +
        (time < 0.06 ? 9 : 0),
      mix(1.4, 0.1, lands)
    );
    zip.rotation.set(
      swing(time, AT.in, 0.12, 1.6, 5),
      mix(-Math.PI * 2.6, -0.24, lands) -
        Math.PI * 0.42 * drop(spin) +
        swing(time, AT.in, 0.1, 1.2, 4),
      mix(-0.5, 0, lands) - swing(time, AT.in - 0.05, 0.05, 1.4, 5)
    );
    const { at, scale, turn } = place(time);
    const gone = time > AT.leap && at.z > GLASS + 0.5;
    const home = gone ? front : inside;
    if (kit.parent !== home) {
      home.add(kit, feet, label);
      for (const item of [kit, feet, label]) {
        behindGlass(item, !gone);
      }
    }
    // Its weight: it gives a little before it jumps and when it lands.
    const crouch =
      Math.sin(Math.PI * part(time, AT.leap - 0.16, AT.leap + 0.16)) * 0.09 +
      Math.max(0, swing(time, AT.out, 0.09, 2.2, 9)) +
      Math.max(0, swing(time, AT.stand - 0.12, 0.07, 2.2, 9));
    kit.position.copy(at);
    kit.rotation.set(0, turn + swing(time, AT.out, 0.1, 1.4, 5), 0);
    kit.scale.set(
      scale * (1 + crouch * 0.5),
      scale * (1 - crouch),
      scale * (1 + crouch * 0.5)
    );
    const thick = over(part(time, morph, AT.stand), 1.8);
    middle.scale.z = isFile ? 0.05 : mix(0.06, 1, thick);
    const floorAt = gone ? TABLE : 0;
    const up = at.y - floorAt;
    const press = Math.max(0, 1 - Math.abs(up) * 1.6);
    feet.visible = !isFile;
    feet.position.set(at.x, floorAt + 0.008, at.z);
    feet.rotation.z = turn;
    feet.scale.set(scale, scale * middle.scale.z, 1);
    feet.material.opacity = press;
    flat.visible = isFile;
    flat.position.set(zip.position.x, 0.008, zip.position.z);
    flat.rotation.z = zip.rotation.y;
    flat.material.opacity = Math.max(0, 1 - zip.position.y * 2);
    return scale;
  };

  const poseLabel = (time: number, scale: number) => {
    label.visible = time > AT.drop;
    const fall = part(time, AT.drop, AT.drop + 0.24);
    const from = corner(time);
    const above = (1 - drop(fall)) * 2.4;
    const angle = fall < 1 ? 0.5 : hang(time);
    const long = 0.4 * scale;
    // It twirls round on its cord, and comes to rest on the other side.
    const { turn } = place(time);
    const sold = over(part(time, AT.out - 0.25, AT.out + 0.85), 0.6);
    const spin =
      time < AT.out - 0.25
        ? (turn - TURN) * 0.5
        : mix(Math.PI, Math.PI * 5, sold);
    price29.position.set(
      from.x + Math.sin(angle) * long,
      from.y - Math.cos(angle) * long + above,
      from.z + 0.1 * scale
    );
    price29.rotation.set(0, -0.16 + spin, angle, "ZYX");
    price29.scale.setScalar(scale);
    const inward = new Vector3(-0.2, 0.02, 0).multiplyScalar(scale);
    const hole = price29.position;
    for (const [index, { tie }] of cords.entries()) {
      const end = from.clone();
      end.y += above;
      if (index) {
        end.add(inward);
      }
      tie(end, hole);
    }
  };

  const posePhone = (time: number) => {
    const press = Math.sin(Math.PI * part(time, AT.tap - 0.03, AT.tap + 0.2));
    glass.button.scale.setScalar(1 - press * 0.05);
    const paid = land(part(time, AT.tap + 0.1, AT.tap + 0.5));
    const cleared = time < AT.back;
    glass.paid.position.set(
      0,
      HOLE.y - 1.93 - (cleared ? 3 : (1 - paid) * 1.7),
      GLASS + 0.03
    );
    // The tap rocks the phone a hair.
    outside.phone.rotation.x = swing(time, AT.tap, -0.012, 3, 7);
    outside.light.scale.x = time > AT.tap && time < 7.6 ? 1 : 0.5;
  };

  const poseCard = (time: number) => {
    const inn = part(time, AT.tap - 0.85, AT.tap);
    const out = part(time, AT.tap + 0.12, AT.tap + 0.75);
    card.visible = inn > 0 && out < 1;
    const come = 1 - (1 - inn) ** 3;
    const leave = drop(out);
    card.position.set(
      mix(7.4, 1.15, come) - leave * 1.2 + swing(time, AT.tap, 0.03, 3, 8),
      mix(-4.4, -1.5, come) - leave * 6.2,
      mix(15, GLASS + 0.42, glide(inn)) + leave * 7
    );
    card.rotation.set(
      mix(-0.7, -0.22, come) - leave * 0.5,
      mix(-1.5, -0.38, come) + leave * 0.7,
      mix(0.9, 0.2, come) + leave * 0.6
    );
  };

  const posePaper = (time: number) => {
    // It prints line by line, not all at once.
    const u = part(time, AT.tap + 0.35, AT.tap + 1.75) * 9;
    const line = Math.floor(u);
    const out =
      time < AT.back ? 0 : (line + glide(Math.min(1, (u - line) * 1.25))) / 9;
    strip.mesh.visible = out > 0;
    strip.feed(
      Math.max(0.01, out * frame.paper),
      Math.sin(time * 1.7) * 0.015 + swing(time, AT.out, 0.05, 1.3, 2.4)
    );
  };

  return {
    opens: 8.4,
    quick: [
      [0, 0.6],
      [AT.spin, AT.stand],
      [AT.back, 5.2],
      [AT.tap - 0.7, AT.tap - 0.1],
      [AT.leap, AT.out + 0.7],
      [9.6, 10.7],
    ],
    pose(time, sample) {
      shopLamp.aim(sample);
      roomLamp.aim(sample);
      frontLamp.aim(sample);
      poseLabel(time, poseShop(time));
      posePhone(time);
      poseCard(time);
      posePaper(time);
      const eye = new Vector3(eyeX(time), eyeY(time), Math.exp(back(time)));
      const look = new Vector3(lookX(time), lookY(time), 0);
      const pulled = part(eye.z, frame.close, far.eye[2]);
      look.z = mix(0, GLASS, pulled);
      const focus = eye.z - mix(0.3, frame.box.z + 0.5, pulled);
      return {
        blur: mix(0.07, 0.12, pulled),
        eye,
        focus,
        look,
        wide: wide(time),
      };
    },
    scenes: [outside.scene, inside, glass.scene, front],
    seconds: LONG,
  };
}
