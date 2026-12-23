import {
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Scene,
  Shape,
  Vector3,
} from "three";
import type { GoodId } from "@/components/landing/goods";
import { GOODS, usd } from "@/components/landing/goods";
import type { Film } from "./engine";
import {
  drawn,
  ground,
  INK,
  lamp,
  loadGoods,
  matt,
  painted,
  patch,
  plate,
  rounded,
  sheet,
  slab,
  type,
  words,
} from "./kit";
import { drop, glide, land, mix, over, part, swing } from "./time";

/**
 * Three products on a shelf. Each label turns to Paid, and in that moment the
 * product's file is off to the customer's library. The products stay.
 */

const LONG = 5;
const FLOOR = -2;
const EDGE = 1.25;

const SOLD: {
  colour: string;
  fold: string;
  id: GoodId;
  /** When it is paid. */
  paid: number;
  /** Where its file ends up in the library. */
  slot: [x: number, y: number, z: number, lean: number];
  turn: number;
  x: number;
}[] = [
  {
    colour: "#2457d6",
    fold: "#bdd0ff",
    id: "book",
    paid: 0.72,
    slot: [-0.6, 0.92, -0.34, 0.09],
    turn: 0.42,
    x: -3.2,
  },
  {
    colour: INK.shelf,
    fold: INK.tint,
    id: "box",
    paid: 1.1,
    slot: [0.04, 0.68, -0.04, -0.03],
    turn: -0.42,
    x: -1.25,
  },
  {
    colour: "#b01d66",
    fold: "#f9bcd9",
    id: "cass",
    paid: 1.48,
    slot: [0.62, 0.42, 0.26, -0.08],
    turn: -0.3,
    x: 0.88,
  },
];

const FLIGHT = 0.95;
const AT = { land: 0.42, leave: 4.1 } as const;
const HOME = new Vector3(3.95, FLOOR, 0.4);

/** The room, the shelf and what stands behind them. */
function shop() {
  const scene = new Scene();
  const wall = ground(
    40,
    20,
    painted(1024, 512, (pen) => {
      pen.fillStyle = INK.tint;
      pen.fillRect(0, 0, 1024, 512);
      const light = pen.createRadialGradient(470, 210, 0, 470, 210, 190);
      light.addColorStop(0, "#e9e1ff");
      light.addColorStop(1, "#e9e1ff00");
      pen.fillStyle = light;
      pen.fillRect(0, 0, 1024, 512);
    }),
    "#2e1462",
    0.2
  );
  wall.position.set(0, 2, -1.6);
  const floor = ground(
    40,
    14,
    painted(64, 256, (pen) => {
      const light = pen.createLinearGradient(0, 0, 0, 256);
      light.addColorStop(0, "#cbbaff");
      light.addColorStop(1, "#bba5fb");
      pen.fillStyle = light;
      pen.fillRect(0, 0, 64, 256);
    }),
    "#2e1462",
    0.36
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, FLOOR, 5.4);

  const shelf = new Group();
  const wide = 9;
  const body = slab(
    rounded(new Shape(), wide, 0.92, 0.06) as Shape,
    2.85,
    0.02,
    new MeshBasicMaterial({ color: INK.violet })
  );
  const top = ground(
    wide - 0.04,
    2.8,
    new MeshBasicMaterial({ color: INK.lit }),
    "#12052e",
    0.42
  );
  top.rotation.x = -Math.PI / 2;
  top.position.set(0, 0.462, -1.42);
  const lip = new Mesh(
    new PlaneGeometry(wide - 0.06, 0.045),
    new MeshBasicMaterial({ color: INK.line })
  );
  lip.position.set(0, 0.436, 0.004);
  shelf.add(body, top, lip);
  shelf.position.set(2.2 - wide / 2, -0.462, EDGE);
  scene.add(wall, floor, shelf);
  return scene;
}

/** A label that turns over on the shelf's edge. */
function edgeLabel(price: string) {
  const width = 1.25;
  const height = 0.56;
  const group = new Group();
  const body = slab(
    rounded(new Shape(), width, height, 0.09) as Shape,
    0.06,
    0.015,
    matt("#ffffff")
  );
  body.position.z = 0.03;
  group.add(body);
  const side = (fill: string, text: string, colour: string) =>
    plate(
      width,
      height,
      0.09,
      new MeshBasicMaterial({
        map: drawn(625, 280, (pen) => {
          pen.fillStyle = fill;
          pen.fillRect(0, 0, 625, 280);
          pen.textAlign = "center";
          words(pen, type.body(172, 600), text, 312, 202, colour);
        }),
      })
    );
  const front = side("#ffffff", price, INK.ink);
  front.position.z = 0.032;
  const back = side(INK.orange, "Paid", INK.ink);
  back.position.z = -0.032;
  back.rotation.x = Math.PI;
  group.add(front, back);
  return group;
}

/** The customer's library: a box with an open top for files to stand in. */
function library() {
  const group = new Group();
  const wide = 2.55;
  const deep = 1.35;
  const skin = matt(INK.orange, 0.55);
  const wallOf = (
    width: number,
    height: number,
    at: [number, number, number],
    turn = 0
  ) => {
    const mesh = slab(
      rounded(new Shape(), width, height, 0.08) as Shape,
      0.09,
      0.02,
      skin
    );
    mesh.position.set(at[0], at[1] + height / 2, at[2]);
    mesh.rotation.y = turn;
    return mesh;
  };
  group.add(
    wallOf(wide, 1.05, [0, 0, deep / 2]),
    wallOf(wide, 1.5, [0, 0, -deep / 2 + 0.09]),
    wallOf(deep, 1.25, [-wide / 2, 0, 0], -Math.PI / 2),
    wallOf(deep, 1.25, [wide / 2, 0, 0], Math.PI / 2)
  );
  const name = plate(
    1.55,
    0.5,
    0.08,
    new MeshBasicMaterial({
      map: drawn(930, 300, (pen) => {
        pen.fillStyle = "#ffffff";
        pen.fillRect(0, 0, 930, 300);
        pen.textAlign = "center";
        words(pen, type.body(168, 600), "Library", 465, 206);
      }),
    })
  );
  name.position.set(0, 0.52, deep / 2 + 0.003);
  group.add(name);
  return group;
}

export async function delivery(): Promise<Film> {
  const scene = shop();
  const models = await loadGoods();
  const box = library();
  const under = patch(2.6, 1.4, 0.55);
  scene.add(box, under);

  const items = SOLD.map((sale) => {
    const good = new Group();
    good.add(models[sale.id]);
    const file = sheet(GOODS[sale.id].file, 1.24, 1.64, {
      ...sale,
      size: 250,
    });
    const label = edgeLabel(usd(GOODS[sale.id].price, true));
    label.position.set(sale.x, -0.48, EDGE + 0.045);
    const feet = patch(sale.id === "cass" ? 2 : 1.5, 0.45, 0.6);
    feet.position.set(sale.x, 0.012, 0.2);
    feet.rotation.z = sale.turn;
    good.position.set(sale.x, 0, 0.2);
    scene.add(good, file, label, feet);
    return { ...sale, file, good, label };
  });
  const light = lamp(scene, [-3.4, 7, 9], [0.4, -0.4, 0], 6.2, 2.1, 0.7);

  return {
    opens: 3.1,
    pose(time, sample) {
      light.aim(sample);
      const round = (time / LONG) * Math.PI * 2;

      // A new customer's library drops in, and leaves full.
      const fall = part(time, 0.1, AT.land);
      const go = drop(part(time, AT.leave, 4.75));
      const thuds = items.reduce(
        (sum, { paid }) => sum + swing(time, paid + FLIGHT, 0.05, 2.6, 8),
        swing(time, AT.land, 0.12, 2.2, 7)
      );
      const gone = time > 4.75;
      box.position.set(
        HOME.x + go * 6.4 + (gone ? 20 : 0),
        FLOOR + (time < AT.land ? (1 - drop(fall)) * 7 : 0),
        HOME.z
      );
      box.rotation.set(0, -0.2, -go * 0.05);
      box.scale.set(1 + thuds * 0.5, 1 - thuds, 1 + thuds * 0.5);
      under.position.set(box.position.x, FLOOR + 0.012, HOME.z);
      under.rotation.z = -0.2;
      under.material.opacity = time < AT.land ? drop(fall) : Number(!gone);

      for (const { file, good, id, label, paid, slot, turn, x } of items) {
        label.rotation.x =
          Math.PI *
          (time < 4
            ? over(part(time, paid - 0.16, paid + 0.3), 1.2)
            : 1 + glide(part(time, 4.1, 4.6)));

        // It gives the file a push, and stays where it is.
        const push =
          Math.sin(Math.PI * part(time, paid - 0.12, paid + 0.16)) * 0.09 +
          Math.min(0, swing(time, paid + 0.16, -0.07, 1.9, 6));
        good.scale.set(1 + push * 0.4, 1 - push, 1 + push * 0.4);
        good.rotation.y = turn + swing(time, paid, 0.08, 1.4, 4);

        const u = part(time, paid, paid + FLIGHT);
        file.visible = u > 0 && time < 4.75;
        const end = new Vector3(slot[0], slot[1], slot[2])
          .applyAxisAngle(new Vector3(0, 1, 0), box.rotation.y)
          .add(box.position);
        const across = glide(part(u, 0.12, 0.86));
        const start = id === "cass" ? -0.75 : -0.1;
        // Up over the product, across, and down into its place.
        const rise = Math.sin(Math.PI * u) ** 0.8;
        file.position.set(
          mix(x, end.x, across),
          mix(start, end.y, drop(u)) + rise * (2.35 + (4 - x) * 0.09),
          mix(-0.42, end.z, glide(part(u, 0.1, 0.6)))
        );
        file.rotation.set(
          mix(0, -0.1, u) + Math.sin(Math.PI * u) * 0.35,
          mix(0, box.rotation.y, u),
          mix(0, slot[3], u) - Math.PI * 2 * glide(part(u, 0.14, 0.88)),
          "YXZ"
        );
        if (u >= 1) {
          file.position.y = end.y + Math.max(0, thuds) * 0.6;
        }
        // Turns about its middle, not its foot.
        const spin = -Math.PI * 2 * glide(part(u, 0.14, 0.88));
        file.position.x += Math.sin(spin) * 0.82;
        file.position.y += (1 - Math.cos(spin)) * 0.82;
        const grow = land(part(u, 0, 0.3));
        file.scale.setScalar(mix(0.7, 1, grow));
      }

      const eye = new Vector3(
        0.9 + Math.sin(round) * 0.35,
        1.5,
        19.5 + Math.cos(round) * 0.25
      );
      return {
        blur: 0.09,
        eye,
        focus: 18.6,
        look: new Vector3(0.62, 0.42, 0),
        wide: 0.153,
      };
    },
    quick: [
      [0.05, 0.6],
      [0.6, 2.45],
      [4.05, 4.8],
    ],
    scenes: [scene],
    seconds: LONG,
  };
}
