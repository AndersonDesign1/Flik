import type { GoodId } from "@/components/landing/goods";

/**
 * The turning of the product on the shelf, as plain sums: angles in degrees
 * from the resting pose, times in milliseconds. Every way in (a pick, a drag,
 * a key) takes over the angle and speed it finds, so any of them can interrupt
 * any other without a jump.
 */

/** Each product's resting turn, so its label can be read. */
export const REST: Record<GoodId, number> = {
  book: 26,
  box: -24,
  can: -16,
  cass: 20,
  font: -20,
};

/** How fast a product passes edge-on when one takes the other's place. */
const PASS = 0.62;
/** Stiffness of the way home, in 1/ms. */
const HOME = 0.0062;
const SETTLED = 0.05;

/** From rest to edge-on, where one product can stand in for another. */
const edgeOf = (id: GoodId) => 90 - REST[id];
const turnOf = (angle: number) => Math.round(angle / 360) * 360;

type Move =
  | { kind: "held" }
  | { kind: "still" }
  /** Speeding up until it is edge-on. */
  | { from: number; kind: "leave"; ms: number; speed: number; t: number }
  /** Coming round to face you. */
  | { from: number; kind: "arrive"; ms: number; t: number }
  /** A critically damped spring back to a readable angle. */
  | { from: number; kind: "home"; speed: number; t: number; to: number };

export interface Turntable {
  /** Moves the clock on. False once there is nothing left to move. */
  advance: (ms: number) => boolean;
  readonly angle: number;
  drag: (degrees: number) => void;
  /** Lets go at a speed in degrees per ms. */
  drop: (speed: number) => void;
  grab: () => void;
  /** Turns by some degrees and stays there; 0 comes home. */
  nudge: (degrees: number) => void;
  /** Starts the change to another product. Says when it is edge-on and done. */
  pick: (id: GoodId) => { edge: number; rest: number };
  readonly shown: GoodId;
}

export function createTurntable(first: GoodId): Turntable {
  let shown = first;
  let next = first;
  let angle = 0;
  let speed = 0;
  let move: Move = { kind: "still" };

  const goHome = (to: number) => {
    move = { from: angle - to, kind: "home", speed, t: 0, to };
  };

  const arrivalOf = (id: GoodId) => ((180 - edgeOf(id)) * 3) / PASS;

  const stop = () => {
    speed = 0;
    move = { kind: "still" };
    return false;
  };

  const leave = (now: Extract<Move, { kind: "leave" }>) => {
    const t = Math.min(now.t, now.ms);
    const gain = now.ms ? (PASS - now.speed) / now.ms : 0;
    angle = now.from + now.speed * t + (gain * t * t) / 2;
    speed = now.speed + gain * t;
    if (now.t < now.ms) {
      return true;
    }
    shown = next;
    move = {
      from: edgeOf(shown) - 180,
      kind: "arrive",
      ms: arrivalOf(shown),
      t: 0,
    };
    return advance(now.t - now.ms);
  };

  const arrive = (now: Extract<Move, { kind: "arrive" }>) => {
    const left = Math.max(0, 1 - now.t / now.ms);
    angle = now.from * left ** 3;
    speed = ((-3 * now.from) / now.ms) * left ** 2;
    if (left > 0) {
      return true;
    }
    angle = 0;
    return stop();
  };

  const settle = (now: Extract<Move, { kind: "home" }>) => {
    const drift = now.speed + HOME * now.from;
    const fade = Math.exp(-HOME * now.t);
    const away = (now.from + drift * now.t) * fade;
    angle = now.to + away;
    speed = drift * fade - HOME * away;
    if (Math.abs(away) > SETTLED || Math.abs(speed) > SETTLED / 100) {
      return true;
    }
    angle = now.to % 360;
    return stop();
  };

  function advance(ms: number): boolean {
    if (move.kind === "still" || move.kind === "held") {
      return false;
    }
    move.t += ms;
    if (move.kind === "leave") {
      return leave(move);
    }
    return move.kind === "arrive" ? arrive(move) : settle(move);
  }

  return {
    advance,
    get angle() {
      return angle;
    },
    drag(degrees) {
      if (move.kind === "held") {
        angle += degrees;
      }
    },
    drop(at) {
      if (move.kind !== "held") {
        return;
      }
      speed = at;
      // Far enough round, or fast enough, and it goes on to the next full turn.
      goHome(turnOf(angle + at / HOME));
    },
    grab() {
      // Halfway through a change there is no product to hold yet.
      if (move.kind !== "leave") {
        speed = 0;
        move = { kind: "held" };
      }
    },
    nudge(degrees) {
      if (move.kind === "leave" || move.kind === "held") {
        return;
      }
      if (!degrees) {
        goHome(turnOf(angle));
        return;
      }
      // Add to where the last press was going, or where it came to rest.
      let from = angle;
      if (move.kind !== "still") {
        from = move.kind === "home" ? move.to : turnOf(angle);
      }
      goHome(from + degrees);
    },
    pick(id) {
      if (move.kind === "leave") {
        const edge = Math.max(0, move.ms - move.t);
        if (id === shown) {
          // Changed their mind before it was edge-on: turn back.
          next = id;
          goHome(0);
          return { edge: 0, rest: 300 };
        }
        next = id;
        return { edge, rest: arrivalOf(id) };
      }
      if (id === shown) {
        return { edge: 0, rest: 300 };
      }
      next = id;
      angle -= turnOf(angle);
      const from = angle;
      const edge = edgeOf(shown) + (from > edgeOf(shown) ? 180 : 0);
      const start = Math.min(Math.max(0, speed), PASS);
      const ms = (2 * (edge - from)) / (start + PASS);
      move = { from, kind: "leave", ms, speed: start, t: 0 };
      return { edge: ms, rest: arrivalOf(id) };
    },
    get shown() {
      return shown;
    },
  };
}
