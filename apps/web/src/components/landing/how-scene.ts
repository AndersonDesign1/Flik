import gsap from "gsap";
import { EASE } from "@/components/landing/motion";

/** Seconds the camera takes from one stop to the next. */
const PAN = 0.95;

interface Spot {
  height: number;
  width: number;
  /** The middle, from the left of the whole shelf. */
  x: number;
  y: number;
}

/**
 * The kit's trip along the shelf, from file to first sale. Each label is the
 * end of a step, where the scene rests until the reader moves on.
 *
 * Everything is measured before anything moves. The last stop is the finished
 * scene, so what stands there starts away from it and comes home to zero.
 */
export function playHow(scope: HTMLElement) {
  const part = gsap.utils.selector(scope);
  const get = (name: string) => part(`[data-part="${name}"]`);
  const [world] = get("world");
  const from = world.getBoundingClientRect();
  const spot = (name: string): Spot => {
    const box = get(name)[0].getBoundingClientRect();
    return {
      height: box.height,
      width: box.width,
      x: box.left - from.left + box.width / 2,
      y: box.top - from.top + box.height / 2,
    };
  };

  const stop = from.width / 4;
  const kit = spot("kit");
  const stands = [1, 2, 3].map((n) => spot(`kit-${n}`).x - kit.x);
  const file = spot("file");
  const zone = spot("zone");
  const upload = spot("upload");
  const pricing = spot("pricing");
  const hang = spot("hang");
  const link = spot("link");
  const url = spot("url");
  const address = spot("address");
  const sent = spot("sent");
  const slot = spot("slot");

  const lift = kit.height * 0.12;
  // Where the kit's right corner is once it stands beside the price card.
  const tagFrom = pricing.x - (hang.x + stands[1]);
  const rise = pricing.y - pricing.height / 2 - (hang.y - hang.height / 2);

  gsap.set(world, { x: stop * 3 });
  gsap.set(get("kit"), { autoAlpha: 0, x: upload.x - kit.x });
  gsap.set(get("hint"), { opacity: 1 });
  gsap.set([get("filename"), get("bar")], { opacity: 0 });
  gsap.set(get("fill"), { scaleX: 0 });
  gsap.set(get("hang"), { autoAlpha: 0, rotation: 0, x: tagFrom, y: rise });
  gsap.set(get("tag"), { rotationY: 0 });
  gsap.set(get("digit"), { yPercent: 105 });
  gsap.set(get("sum"), { opacity: 0, y: 6 });
  gsap.set(get("copy-to"), { yPercent: 101 });
  gsap.set(get("link"), { x: url.x - link.x, y: url.y - link.y });
  gsap.set(get("address"), { color: "transparent" });
  gsap.set(get("buy"), { autoAlpha: 1 });
  gsap.set([get("done"), get("got")], { autoAlpha: 0 });

  const story = gsap.timeline({ defaults: { duration: 0.2, ease: EASE.out } });

  /** The camera and the kit go on together; the kit sets off a touch sooner. */
  const travel = (to: number, at: number) => {
    const ease = EASE.move;
    story
      .to(get("kit"), { duration: PAN, ease, x: stands[to] ?? 0 }, at)
      .to(world, { duration: PAN, ease, x: stop * (3 - to) }, at + 0.05);
    if (to > 1) {
      // The tag trails behind, then swings to a stop.
      story
        .to(get("hang"), { duration: 0.4, ease: "sine.inOut", rotation: 8 }, at)
        .to(get("hang"), {
          duration: 0.8,
          ease: "sine.inOut",
          keyframes: { rotation: [8, -5, 2, 0] },
        });
    }
  };
  const press = (name: string, at: number) =>
    story
      .to(get(name), { duration: 0.09, ease: "sine.out", scale: 0.96 }, at)
      .to(get(name), { duration: 0.12, ease: "sine.out", scale: 1 });

  // 1. The file is dropped on the window, and comes out of it as a product.
  story
    .to(get("file"), { duration: 0.75, ease: EASE.move, x: zone.x - file.x }, 0)
    .to(
      get("file"),
      {
        duration: 0.34,
        ease: "sine.out",
        rotation: -5,
        y: Math.min(0, zone.y - file.y) - lift,
      },
      0
    )
    .to(
      get("file"),
      { duration: 0.41, ease: "sine.in", rotation: 0, y: zone.y - file.y },
      0.34
    )
    .to(
      get("file"),
      { duration: 0.45, ease: "sine.inOut", scale: zone.width / file.width },
      0.3
    )
    .to(get("hint"), { duration: 0.09, ease: EASE.in, opacity: 0 }, 0.42)
    .to([get("filename"), get("bar")], { opacity: 1, stagger: 0.04 }, 0.76)
    .to(get("fill"), { duration: 0.5, ease: "power1.inOut", scaleX: 1 }, 0.84);
  press("add", 1.38);
  story
    .set(get("kit"), { autoAlpha: 1 }, 1.48)
    .to(get("kit"), { duration: 0.7, ease: EASE.move, x: stands[0] }, 1.48)
    .addLabel("upload", 2.25);

  // 2. The price is typed, and its tag comes over the card onto the kit.
  const price = 2.25;
  travel(1, price);
  story
    .to(
      get("digit"),
      { duration: 0.18, stagger: 0.13, yPercent: 0 },
      price + PAN - 0.22
    )
    .to(
      get("sum"),
      { duration: 0.22, opacity: 1, stagger: 0.07, y: 0 },
      price + PAN + 0.1
    )
    .set(get("hang"), { autoAlpha: 1 }, price + 1.1)
    .to(get("hang"), { duration: 0.78, ease: "sine.inOut", x: 0 }, price + 1.18)
    .to(
      get("hang"),
      {
        duration: 0.4,
        ease: "sine.out",
        rotation: -7,
        y: Math.min(rise - hang.height, -lift),
      },
      price + 1.1
    )
    .to(get("hang"), { duration: 0.46, ease: "sine.in", y: 0 }, price + 1.5)
    .to(
      get("hang"),
      {
        duration: 0.75,
        ease: "sine.inOut",
        keyframes: { rotation: [-7, 6, -2.5, 0] },
      },
      price + 1.76
    )
    .addLabel("price", price + 2.4);

  // 3. The kit takes its place in the store, and the link is copied.
  const share = price + 2.4;
  travel(2, share);
  press("copy", share + PAN + 0.12);
  const chip = {
    x: url.x - link.x,
    y: url.y - link.y - link.height * 1.85,
  };
  story
    .to(
      get("copy-from"),
      { duration: 0.09, ease: EASE.in, opacity: 0 },
      share + PAN + 0.2
    )
    .to(get("copy-to"), { duration: 0.24, yPercent: 0 }, share + PAN + 0.27)
    .set(get("link"), { autoAlpha: 1 }, share + PAN + 0.3)
    .to(get("link"), { duration: 0.42, ...chip }, share + PAN + 0.3)
    .addLabel("share", share + 1.85);

  // 4. The customer opens it and pays. Sold, and a copy of the file goes over.
  const sale = share + 1.85;
  travel(3, sale);
  story
    .to(
      get("link"),
      { duration: PAN, ease: "sine.inOut", x: address.x - link.x },
      sale
    )
    .to(
      get("link"),
      { duration: PAN * 0.45, ease: "sine.out", y: chip.y - link.height * 0.6 },
      sale
    )
    .to(
      get("link"),
      {
        duration: PAN * 0.55,
        ease: "sine.in",
        scale: Math.min(1, (address.width * 1.02) / link.width),
        y: address.y - link.y,
      },
      sale + PAN * 0.45
    )
    .set(get("address"), { color: "inherit" }, sale + PAN)
    .to(
      get("link"),
      { autoAlpha: 0, duration: 0.12, ease: "none" },
      sale + PAN
    );
  const pay = sale + PAN + 0.22;
  press("pay", pay);
  story
    .to(get("buy"), { autoAlpha: 0, duration: 0.09, ease: EASE.in }, pay + 0.2)
    .fromTo(
      get("done"),
      { y: 8 },
      { autoAlpha: 1, duration: 0.24, stagger: 0.045, y: 0 },
      pay + 0.3
    )
    .to(
      get("tag"),
      { duration: 0.55, ease: EASE.move, rotationY: 180 },
      pay + 0.3
    )
    .set(get("sent"), { autoAlpha: 1 }, pay + 0.4)
    // Up out of the box, then over to the phone.
    .fromTo(
      get("sent"),
      { y: -kit.height * 0.1 },
      {
        duration: 0.42,
        ease: "sine.out",
        y: -(kit.height * 0.62 + sent.height * 0.5),
      },
      pay + 0.4
    )
    .set(get("sent"), { zIndex: 5 }, pay + 0.82)
    .to(
      get("sent"),
      { duration: 0.62, ease: "sine.inOut", x: slot.x - sent.x },
      pay + 0.74
    )
    .to(
      get("sent"),
      {
        duration: 0.52,
        ease: "sine.in",
        scale: slot.width / sent.width,
        y: slot.y - sent.y,
      },
      pay + 0.84
    )
    .set(get("got"), { autoAlpha: 1 }, pay + 1.36)
    .set(get("sent"), { autoAlpha: 0 }, pay + 1.36)
    .addLabel("paid", pay + 1.45);

  return story;
}
