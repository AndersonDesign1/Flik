import {
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  Path,
  Scene,
  Shape,
  Vector3,
} from "three";
import { GOODS } from "@/components/landing/goods";
import type { Film } from "./engine";
import {
  bankCard,
  drawn,
  gloss,
  INK,
  lamp,
  loadGoods,
  matt,
  paper,
  patch,
  plate,
  rounded,
  slab,
  sunny,
  type,
  words,
} from "./kit";
import { drop, glide, land, mix, over, part, swing } from "./time";

/**
 * One page is the whole checkout. Its figures sit on drums, and they all turn
 * to the customer's country before the card comes down.
 */

const LONG = 6.4;
const TABLE = -2.2;

/** The same sample prices and rates as the checkout on the page, in cents. */
const PLACES = [
  {
    currency: "EUR",
    name: "Germany",
    price: 1100,
    rate: 0.19,
    tax: "VAT, 19%",
  },
  {
    currency: "GBP",
    name: "United Kingdom",
    price: 950,
    rate: 0.2,
    tax: "VAT, 20%",
  },
  {
    currency: "USD",
    name: "United States",
    price: 1200,
    rate: 0.075,
    tax: "Sales tax, 7.5%",
  },
].map(({ currency, name, price, rate, tax }) => {
  const money = new Intl.NumberFormat("en-US", { currency, style: "currency" });
  const due = Math.round(price * rate);
  return {
    due: money.format(due / 100),
    name,
    price: money.format(price / 100),
    tax,
    total: money.format((price + due) / 100),
  };
});

const AT = { first: 0.55, paid: 4.1, second: 1.95, third: 3.05 } as const;

const PAGE = { height: 4.1, width: 3.3 };
const INSET = 2.86;
const PIXELS = 360;

interface Row {
  back: string;
  height: number;
  late: number;
  paint: (
    pen: CanvasRenderingContext2D,
    place: (typeof PLACES)[number],
    middle: number,
    wide: number
  ) => void;
  width: number;
  x: number;
  y: number;
}

const ROWS: Row[] = [
  {
    back: "#f1edff",
    height: 0.46,
    late: 0.05,
    paint(pen, { price }, middle, wide) {
      pen.textAlign = "right";
      words(pen, type.body(94, 600), price, wide - 22, middle + 34);
    },
    width: 0.98,
    x: INSET / 2 - 0.49,
    y: 1.52,
  },
  {
    back: INK.tint,
    height: 0.54,
    late: 0,
    paint(pen, { name }, middle, wide) {
      pen.textAlign = "center";
      words(pen, type.body(102, 600), name, wide / 2, middle + 36);
    },
    width: INSET,
    x: 0,
    y: 0.8,
  },
  {
    back: "#f1edff",
    height: 0.42,
    late: 0.1,
    paint(pen, { due, tax }, middle, wide) {
      words(pen, type.body(84, 500), tax, 26, middle + 30);
      pen.textAlign = "right";
      words(pen, type.body(84, 500), due, wide - 26, middle + 30);
    },
    width: INSET,
    x: 0,
    y: 0.16,
  },
  {
    back: "#f1edff",
    height: 0.62,
    late: 0.16,
    paint(pen, { total }, middle, wide) {
      words(pen, type.body(120, 600), "Total", 26, middle + 43);
      pen.textAlign = "right";
      words(pen, type.body(120, 600), total, wide - 26, middle + 43);
    },
    width: INSET,
    x: 0,
    y: -0.46,
  },
];

/** The places twice round a drum, so it only ever turns one way. */
const FACES = 6;

function drum({ back, height, paint, width }: Row) {
  const face = height * PIXELS;
  const wide = width * PIXELS;
  const map = drawn(wide, face * FACES, (pen) => {
    pen.fillStyle = back;
    pen.fillRect(0, 0, wide, face * FACES);
    for (let i = 0; i < FACES; i += 1) {
      pen.textAlign = "left";
      paint(pen, PLACES[i % PLACES.length], face * (i + 0.5), wide);
    }
  });
  const radius = (height * FACES) / (Math.PI * 2);
  const shape = new CylinderGeometry(radius, radius, width, 96, 1, true);
  // Lay it down, with the writing across it and the first face to the front.
  const { position, uv } = shape.attributes;
  for (let i = 0; i < uv.count; i += 1) {
    const round = uv.getX(i);
    uv.setXY(i, position.getY(i) / width + 0.5, 1 - round);
  }
  shape.rotateZ(-Math.PI / 2);
  const mesh = new Mesh(shape, paper(map, 0.5));
  mesh.receiveShadow = true;
  return { mesh, radius };
}

function checkoutPage() {
  const page = new Group();
  const outline = rounded(new Shape(), PAGE.width, PAGE.height, 0.26) as Shape;
  const KEY = { height: 0.74, y: -1.4 };
  for (const { height, width, x, y } of ROWS) {
    outline.holes.push(rounded(new Path(), width, height, 0.1, [x, y]));
  }
  outline.holes.push(rounded(new Path(), INSET, KEY.height, 0.1, [0, KEY.y]));
  page.add(slab(outline, 0.2, 0.02, matt("#ffffff", 0.5)));

  const title = plate(
    1.7,
    0.6,
    0.01,
    new MeshBasicMaterial({
      map: drawn(1.7 * PIXELS, 0.6 * PIXELS, (pen) => {
        pen.clearRect(0, 0, 700, 300);
        words(pen, type.body(100, 600), GOODS.can.name, 4, 90);
        words(pen, type.body(70, 500), GOODS.can.kind, 6, 186, INK.quiet);
      }),
      transparent: true,
    })
  );
  title.position.set(-INSET / 2 + 0.88, 1.47, 0.004);
  page.add(title);

  const drums = ROWS.map((row) => {
    const { mesh, radius } = drum(row);
    mesh.position.set(row.x, row.y, -radius - 0.02);
    page.add(mesh);
    return mesh;
  });

  // The key turns over once it has been paid.
  const key = new Group();
  const thick = 0.2;
  const side = (back: string, paint: (pen: CanvasRenderingContext2D) => void) =>
    plate(
      INSET - 0.06,
      KEY.height - 0.06,
      0.1,
      new MeshBasicMaterial({
        map: drawn(1008, 245, (pen) => {
          pen.fillStyle = back;
          pen.fillRect(0, 0, 1008, 245);
          paint(pen);
        }),
      })
    );
  const body = slab(
    rounded(new Shape(), INSET - 0.04, KEY.height - 0.04, 0.11) as Shape,
    thick,
    0.03,
    gloss(INK.shelf, 0.35)
  );
  body.position.z = thick / 2;
  const pay = side(INK.shelf, (pen) => {
    pen.textAlign = "center";
    words(pen, type.body(118, 600), "Pay", 504, 164, "#ffffff");
  });
  pay.position.z = thick / 2 + 0.002;
  const paid = side(INK.shelf, (pen) => {
    pen.strokeStyle = "#ffffff";
    pen.lineWidth = 19;
    pen.lineCap = "round";
    pen.lineJoin = "round";
    pen.beginPath();
    pen.moveTo(340, 128);
    pen.lineTo(378, 166);
    pen.lineTo(452, 84);
    pen.stroke();
    words(pen, type.body(118, 600), "Paid", 490, 164, "#ffffff");
  });
  paid.position.z = -thick / 2 - 0.002;
  paid.rotation.x = Math.PI;
  key.add(body, pay, paid);
  key.position.set(0, KEY.y, 0);
  page.add(key);
  return { drums, key, page };
}

export async function checkout(): Promise<Film> {
  const scene = new Scene();
  sunny(scene, TABLE);
  const { drums, key, page } = checkoutPage();
  const { can } = await loadGoods();
  const good = new Group();
  good.add(can);
  const card = bankCard();
  const under = patch(PAGE.width, 0.2, 0.6);
  const feet = patch(1.2, 1.2, 0.6);
  scene.add(page, good, card, under, feet);
  const light = lamp(scene, [-4.5, 8, 13], [0, 0, 1], 5, 2.1, 0.8);

  const place = new Vector3(1.75, TABLE, 2.1);
  const size = 1.38;
  const stops = [AT.first, AT.second, AT.third];

  return {
    opens: 5.35,
    pose(time, sample) {
      light.aim(sample);
      const round = (time / LONG) * Math.PI * 2;

      page.position.set(-0.75, TABLE + PAGE.height / 2, 0);
      page.rotation.set(-0.05 + swing(time, AT.paid, -0.02, 2.4, 5), 0.22, 0);
      under.position.set(-0.75, TABLE + 0.01, -0.1);
      under.rotation.z = 0.22;

      for (const [index, item] of drums.entries()) {
        const { late } = ROWS[index];
        // From the last place to the first, then on to the next two.
        let face = 2;
        for (const stop of stops) {
          const u = part(time, stop + late, stop + late + 0.62);
          face += over(glide(u) * 0.35 + land(u) * 0.65, 0.35);
        }
        item.rotation.x = -((face + 0.5) / FACES) * Math.PI * 2;
      }

      const press = Math.sin(
        Math.PI * part(time, AT.paid - 0.02, AT.paid + 0.24)
      );
      const turned =
        time < AT.paid
          ? 1 + glide(part(time, 0.12, 0.6))
          : over(part(time, AT.paid + 0.18, AT.paid + 0.75), 1.1);
      key.position.z = 0.02 - press * 0.12;
      key.rotation.x = turned * Math.PI;

      const inn = part(time, AT.paid - 0.75, AT.paid);
      const out = part(time, AT.paid + 0.14, AT.paid + 0.75);
      const come = 1 - (1 - inn) ** 3;
      const away = drop(out);
      card.visible = inn > 0 && out < 1;
      card.position.set(
        mix(-6, -1.1, come) - away * 5,
        mix(-3, TABLE + 0.72, come) - away * 3,
        mix(9, 0.62, glide(inn)) + away * 7
      );
      card.rotation.set(
        mix(-0.6, -0.24, come) - away * 0.4,
        mix(1.3, 0.3, come) - away * 0.5,
        mix(-0.8, -0.14, come) - away * 0.5
      );

      // Every turn of the drums knocks the canister; paying makes it jump.
      const knock = stops.reduce(
        (sum, stop) => sum + swing(time, stop + 0.3, 0.07, 1.6, 4),
        0
      );
      const up = part(time, AT.paid + 0.3, AT.paid + 1.02);
      const hop = Math.sin(Math.PI * up) * 0.95;
      const squash =
        Math.sin(Math.PI * part(time, AT.paid + 0.14, AT.paid + 0.42)) * 0.08 +
        Math.max(0, swing(time, AT.paid + 1.02, 0.08, 2.4, 8));
      good.position.set(place.x, TABLE + hop, place.z);
      good.rotation.y =
        -0.12 + knock + Math.PI * 2 * (0.5 * up + 0.5 * glide(up));
      good.scale.set(
        size * (1 + squash * 0.5),
        size * (1 - squash),
        size * (1 + squash * 0.5)
      );
      feet.position.set(place.x, TABLE + 0.012, place.z);
      feet.scale.setScalar(size * 0.95);
      feet.material.opacity = Math.max(0, 1 - hop * 1.6);

      const eye = new Vector3(
        1.2 + Math.sin(round) * 0.55,
        1.2 + Math.cos(round) * 0.12,
        18
      );
      return {
        blur: 0.1,
        eye,
        focus: 16.6,
        look: new Vector3(0.12, -0.12, 0),
        wide: 0.152 - 0.003 * Math.cos(round - 5),
      };
    },
    quick: [
      [0.1, 1.4],
      [1.95, 2.75],
      [3.05, 3.85],
      [AT.paid - 0.7, AT.paid + 1.1],
    ],
    scenes: [scene],
    seconds: LONG,
  };
}
