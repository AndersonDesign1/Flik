import { describe, expect, test } from "bun:test";
import type { GoodId } from "@/components/landing/goods";
import { REST, showAt } from "@/components/landing/sell-turn";

const IDS: GoodId[] = ["box", "can", "font"];

describe("showAt", () => {
  test("every product faces you on its own step", () => {
    for (const [step, id] of IDS.entries()) {
      expect(showAt(IDS, step)).toEqual({ angle: 0, id, turned: 0 });
    }
  });

  test("one product takes over from another only when it’s edge-on", () => {
    let last = showAt(IDS, 0);
    let swaps = 0;
    for (let at = 0; at <= 2; at += 0.0005) {
      const now = showAt(IDS, at);
      if (now.id !== last.id) {
        swaps += 1;
        expect(Math.abs(last.angle + REST[last.id] + 90)).toBeLessThan(1);
        expect(Math.abs(now.angle + REST[now.id] - 90)).toBeLessThan(1);
      }
      last = now;
    }
    expect(swaps).toBe(2);
  });

  test("stays on the shelf past either end", () => {
    expect(showAt(IDS, -1).id).toBe("box");
    expect(showAt(IDS, 9)).toEqual({ angle: 0, id: "font", turned: 0 });
  });
});
