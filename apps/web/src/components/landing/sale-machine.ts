import gsap from "gsap";
import type { GoodId } from "@/components/landing/goods";
import { EASE } from "@/components/landing/motion";
import type { Pose, Sample, Verdict } from "@/components/landing/sale-motion";
import {
  decide,
  glide,
  restAt,
  rubber,
  speedOf,
  TALL,
  toTransform,
} from "@/components/landing/sale-motion";

/** Seconds the slot takes to pull a whole card in. */
const SWALLOW = 0.3;
/** How much of the card is gone when the paper starts to come out. */
const PAPER_AT = 0.7;
/** Paper that is out of sight, just past the slot, in percent of its height. */
const INSIDE = -102;
/** The old receipt lets go this long before the card arrives. */
const CLEAR = 0.36;

interface Card extends Pose {
  el: HTMLElement;
  id: GoodId;
  /** `sold` is past the point where it can still be caught. */
  mode: "flying" | "held" | "rest" | "sold";
  opacity: number;
  scale: number;
  /** Share of the card already inside the printer, from its top edge. */
  taken: number;
  tween?: gsap.core.Tween;
}

interface Parts {
  cards: HTMLElement[];
  deck: HTMLElement;
  /** The window under the slot that paper hangs in. */
  feed: HTMLElement;
  light: HTMLElement;
  machine: HTMLElement;
  sheet: HTMLElement;
  /** The number the receipt is for. */
  total: HTMLElement;
}

interface Events {
  /** A new card is on top. */
  onFront: (id: GoodId) => void;
  /** The printer has the card. The next receipt should be about it. */
  onSold: (id: GoodId) => void;
}

export interface Throw {
  slow?: number;
  /** Pixels per second when it leaves the hand. */
  speed?: { x: number; y: number };
}

const still = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * One deck, one printer. A card can be flicked, caught in the air and flicked
 * again; every card the printer takes is one sale, and only the latest one gets
 * a receipt, so nobody waits for a queue of paper.
 */
export function createSale(parts: Parts, events: Events) {
  const { deck, feed, light, machine, sheet, total } = parts;
  const cards: Card[] = parts.cards.map((el, place) => ({
    ...restAt(place),
    el,
    id: el.dataset.card as GoodId,
    mode: "rest",
    opacity: 1,
    scale: 1,
    taken: 0,
  }));
  /** Front card first. */
  const order = [...cards];
  let latest: Card | undefined;
  /** Is there paper to look at? */
  let hanging = true;
  let printing: gsap.core.Timeline | undefined;
  let demo: gsap.core.Tween | undefined;

  const draw = (card: Card) => {
    const { style } = card.el;
    style.transform = toTransform(card, card.scale);
    style.opacity = String(card.opacity);
    style.clipPath = card.taken
      ? `inset(${(card.taken * 100).toFixed(2)}% -50% -50%)`
      : "";
  };

  const move = (card: Card, vars: gsap.TweenVars) => {
    card.tween?.kill();
    card.tween = gsap.to(card, { onUpdate: () => draw(card), ...vars });
  };

  /** Every card that isn't in the air or in a hand goes to its place. */
  const settle = () => {
    const width = deck.offsetWidth;
    for (const [place, card] of order.entries()) {
      if (card.mode !== "rest") {
        continue;
      }
      card.el.style.zIndex = String(order.length - place);
      const home = { ...restAt(place), opacity: 1, scale: 1 };
      if (still()) {
        card.tween?.kill();
        Object.assign(card, home);
        draw(card);
        continue;
      }
      const way = Math.hypot(home.x - card.x, home.y - card.y) * width;
      move(card, {
        ...home,
        duration: gsap.utils.clamp(0.3, 0.52, 0.16 + 0.014 * Math.sqrt(way)),
        ease: EASE.out,
      });
    }
  };

  const front = () => events.onFront(order[0].id);

  const toBack = (card: Card) => {
    order.splice(order.indexOf(card), 1);
    order.push(card);
    front();
  };

  /* ---- Paper ---- */

  /** The old receipt tears off at the slot and drops. */
  const tear = () => {
    printing?.kill();
    light.style.opacity = "";
    if (!hanging) {
      return;
    }
    hanging = false;
    const inside = -Number(gsap.getProperty(sheet, "yPercent"));
    gsap.set(total, { clearProps: "clipPath" });
    const old = sheet.cloneNode(true) as HTMLElement;
    old.dataset.torn = "";
    old.setAttribute("aria-hidden", "true");
    old.style.clipPath = inside > 0 ? `inset(${inside}% 0 0)` : "";
    feed.append(old);
    gsap.set(sheet, { yPercent: INSIDE });
    gsap
      .timeline({ onComplete: () => old.remove() })
      .to(old, { duration: 0.08, ease: EASE.out, rotation: -1.5, y: 3 })
      .to(old, {
        duration: 0.44,
        ease: "power2.in",
        rotation: -11,
        x: -40,
        y: old.offsetHeight + 240,
      })
      .to(old, { duration: 0.24, ease: "none", opacity: 0 }, "-=0.24");
  };

  /** Paper comes out in one pull, then the head burns in what you keep. */
  const print = () => {
    hanging = true;
    printing?.kill();
    light.style.opacity = "1";
    printing = gsap
      .timeline({
        onComplete: () => {
          gsap.set([sheet, total], { clearProps: "transform,clipPath" });
        },
      })
      .set(total, { clipPath: "inset(-10% 100% -10% -10%)" }, 0)
      .fromTo(
        sheet,
        { yPercent: INSIDE },
        { duration: 0.72, ease: "sine.out", yPercent: 0 },
        0
      )
      .set(light, { clearProps: "opacity" }, 0.72)
      .to(
        total,
        {
          clipPath: "inset(-10% -10% -10% -10%)",
          duration: 0.3,
          ease: "none",
        },
        0.68
      );
  };

  /** Nothing on its way and nothing hanging: put the last receipt back. */
  const refill = () => {
    if (!(hanging || cards.some(({ mode }) => mode === "flying"))) {
      print();
    }
  };

  const bite = (card: Card) => {
    card.mode = "sold";
    tear();
    events.onSold(card.id);
    gsap.killTweensOf(machine);
    gsap
      .timeline()
      .to(machine, { duration: 0.09, ease: EASE.out, y: -4 })
      .to(machine, { duration: 0.3, ease: "power2.inOut", y: 0 });
  };

  const land = (card: Card) => {
    card.mode = "rest";
    Object.assign(card, restAt(order.length), {
      opacity: 0,
      scale: 1,
      taken: 0,
    });
    draw(card);
    settle();
  };

  /* ---- Cards ---- */

  const sell = (card: Card, { slow = 1, speed }: Throw = {}) => {
    latest = card;
    toBack(card);
    if (still()) {
      card.mode = "rest";
      events.onSold(card.id);
      settle();
      sheet.animate([{ opacity: 0 }, { opacity: 1 }], 150);
      return;
    }
    card.mode = "flying";
    card.taken = 0;
    card.el.style.zIndex = "20";
    settle();

    const box = deck.getBoundingClientRect();
    const mouth = feed.getBoundingClientRect();
    const { width } = box;
    const scale = Math.min(1, (mouth.width * 0.92) / width);
    const height = TALL * scale;
    const from = { r: card.r, scale: card.scale, x: card.x, y: card.y };
    // Straight up against the slot, so it can slide in.
    const to = {
      x: (mouth.left + mouth.width / 2 - box.left) / width - 0.5,
      y: (mouth.top - box.top) / width - (TALL - height) / 2,
    };
    const v = { x: (speed?.x ?? 1100) / width, y: (speed?.y ?? -260) / width };
    const far = Math.hypot(to.x - from.x, to.y - from.y);
    const pace = Math.hypot(v.x, v.y);
    const trip =
      gsap.utils.clamp(0.36, 0.62, far / (pace * 0.55 + 820 / width)) * slow;
    // Leaves at the finger's speed. The caps only stop a throw so hard that
    // the card would circle back into the printer from off screen.
    const room = 3 * Math.abs(to.x - from.x) + 0.9;
    const vx = gsap.utils.clamp(-room, room, v.x * trip);
    const vy = gsap.utils.clamp(-2, 2, v.y * trip);
    const spin = gsap.utils.clamp(-40, 40, vx * 7);
    // It arrives already moving up, at the speed the slot then pulls.
    const pull = (height / SWALLOW) * 0.8;
    const extra = (2 * (height - pull * SWALLOW)) / SWALLOW ** 2;
    let torn = false;
    let paper = false;

    const at = (time: number) => {
      if (!torn && time >= trip - CLEAR) {
        torn = true;
        tear();
      }
      if (time < trip) {
        const u = time / trip;
        card.x = glide(from.x, vx, to.x, 0, u);
        card.y = glide(from.y, vy, to.y, -pull * trip, u);
        card.r = glide(from.r, spin, 0, 0, u);
        card.scale = glide(from.scale, 0, scale, 0, u);
        draw(card);
        return;
      }
      if (card.mode === "flying") {
        bite(card);
      }
      const t = time - trip;
      const risen = Math.min(height, pull * t + (extra * t * t) / 2);
      Object.assign(card, { r: 0, scale, x: to.x, y: to.y - risen });
      card.taken = risen / height;
      if (!paper && card.taken >= PAPER_AT) {
        paper = true;
        if (card === latest) {
          print();
        }
      }
      draw(card);
    };

    const clock = { time: 0 };
    card.tween?.kill();
    card.tween = gsap.to(clock, {
      duration: trip + SWALLOW,
      ease: "none",
      onComplete: () => land(card),
      onUpdate: () => at(clock.time),
      time: trip + SWALLOW,
    });
  };

  /** Slides out to the left and goes under the deck. */
  const tuck = (card: Card) => {
    toBack(card);
    card.mode = "rest";
    if (still()) {
      settle();
      return;
    }
    settle();
    card.el.style.zIndex = "10";
    move(card, {
      duration: 0.2,
      ease: EASE.out,
      onComplete: settle,
      r: -12,
      x: Math.min(card.x, -0.5),
      y: card.y - 0.04,
    });
  };

  const letGo = (card: Card, verdict: Verdict, speed?: Throw["speed"]) => {
    if (verdict === "sell") {
      sell(card, { speed });
      return;
    }
    card.mode = "rest";
    if (verdict === "next") {
      tuck(card);
    } else {
      settle();
    }
    refill();
  };

  /** The top card. If it's still being sold, its sale is finished at once. */
  const top = () => {
    const [card] = order;
    if (card.mode === "sold" || card.mode === "flying") {
      card.tween?.progress(1);
    }
    return card;
  };

  const stopDemo = () => {
    demo?.kill();
    demo = undefined;
  };

  /* ---- The hand ---- */

  const listeners = new AbortController();
  const { signal } = listeners;

  const hold = (card: Card, down: PointerEvent) => {
    if (down.button !== 0 || card.mode === "sold" || card.mode === "held") {
      return;
    }
    stopDemo();
    const caught = card.mode === "flying";
    if (!(caught || card === order[0])) {
      return;
    }
    card.tween?.kill();
    card.mode = "held";
    card.el.dataset.held = "";
    card.el.style.zIndex = "20";
    if (caught) {
      order.splice(order.indexOf(card), 1);
      order.unshift(card);
      front();
      settle();
    }
    card.el.setPointerCapture(down.pointerId);

    const box = deck.getBoundingClientRect();
    const { width } = box;
    const start = { r: card.r, x: card.x };
    // The point under the finger, from the card's middle, before it's turned.
    const turn = (deg: number, x: number, y: number) => {
      const a = (deg * Math.PI) / 180;
      return {
        x: x * Math.cos(a) - y * Math.sin(a),
        y: x * Math.sin(a) + y * Math.cos(a),
      };
    };
    const middle = {
      x: box.left + (card.x + 0.5) * width,
      y: box.top + (card.y + TALL / 2) * width,
    };
    const grip = turn(
      -card.r,
      (down.clientX - middle.x) / card.scale,
      (down.clientY - middle.y) / card.scale
    );
    // Held high it leans into the pull, held low it trails behind.
    const lean = gsap.utils.clamp(-8, 12, 2 - (grip.y / width) * 16);
    const samples: Sample[] = [
      { t: down.timeStamp, x: down.clientX, y: down.clientY },
    ];
    const gone = new AbortController();
    const listen = { signal: gone.signal };

    const follow = (event: PointerEvent) => {
      if (event.pointerId !== down.pointerId) {
        return;
      }
      samples.push({ t: event.timeStamp, x: event.clientX, y: event.clientY });
      let pulled = event.clientX - down.clientX;
      if (pulled < 0 && !caught) {
        pulled = -rubber(-pulled, width * 0.6);
      }
      card.r = gsap.utils.clamp(-16, 16, start.r + (pulled / width) * lean);
      const reach = turn(card.r, grip.x * card.scale, grip.y * card.scale);
      // Measured again, in case the page is scrolled while the card is held.
      const { left, top: up } = deck.getBoundingClientRect();
      card.x = (down.clientX + pulled - reach.x - left) / width - 0.5;
      card.y = (event.clientY - reach.y - up) / width - TALL / 2;
      draw(card);
    };

    const release = (event: PointerEvent) => {
      if (event.pointerId !== down.pointerId) {
        return;
      }
      gone.abort();
      delete card.el.dataset.held;
      const speed = speedOf(samples, event.timeStamp);
      const dx = event.clientX - down.clientX;
      const near = Math.hypot(dx, event.clientY - down.clientY) < 6;
      if (event.type === "pointercancel") {
        letGo(card, "home");
      } else if (near) {
        sell(card);
      } else {
        const out = caught ? card.x : dx / width;
        letGo(card, decide(out, speed.x / width), speed);
      }
    };

    card.el.addEventListener("pointermove", follow, listen);
    card.el.addEventListener("pointerup", release, listen);
    card.el.addEventListener("pointercancel", release, listen);
  };

  for (const card of cards) {
    card.el.addEventListener("pointerdown", (event) => hold(card, event), {
      signal,
    });
    draw(card);
  }

  return {
    /** Shows the gesture once: a small pull back, then a gentle flick. */
    demo() {
      const card = top();
      card.tween?.kill();
      card.el.style.zIndex = "20";
      card.tween = gsap.to(card, {
        duration: 0.34,
        ease: "power2.inOut",
        onUpdate: () => draw(card),
        r: card.r - 4,
        x: card.x - 0.1,
      });
      demo = gsap.delayedCall(0.34, () =>
        sell(card, { slow: 1.2, speed: { x: 700, y: -200 } })
      );
    },
    destroy() {
      listeners.abort();
      stopDemo();
      printing?.kill();
      gsap.killTweensOf([machine, sheet, total]);
      gsap.set([machine, sheet, total], { clearProps: "transform,clipPath" });
      light.style.opacity = "";
      for (const card of cards) {
        card.tween?.kill();
      }
      for (const old of feed.querySelectorAll("[data-torn]")) {
        gsap.killTweensOf(old);
        old.remove();
      }
    },
    flick() {
      stopDemo();
      sell(top());
    },
    next() {
      stopDemo();
      tuck(top());
    },
  };
}

export type Sale = ReturnType<typeof createSale>;
