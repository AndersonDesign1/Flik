import { ease } from "@/components/landing/scroll";

/**
 * How far something on a string has swung, in degrees, while the page moves it
 * from `from` to `to` of the way through the window. It hangs straight before
 * and after, and never leans too far to read in between.
 */
export function swing(at: number, from: number, to: number, degrees: number) {
  const u = Math.min(1, Math.max(0, (at - from) / (to - from)));
  return Math.sin(u * Math.PI * 3) * (1 - ease(u)) * degrees;
}

/** Turns an element by that much, on its own layer only while it's moving. */
export function hang(element: Element | null, degrees: number) {
  if (element instanceof HTMLElement) {
    element.style.transform =
      Math.abs(degrees) < 0.01
        ? "none"
        : `translateZ(0) rotate(${degrees.toFixed(3)}deg)`;
  }
}
