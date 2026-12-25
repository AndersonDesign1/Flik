"use client";

import { useEffect, useRef } from "react";
import { FlikLogo } from "@/components/brand/flik-logo";

/** The front card, tucked against the back one and then flicked to its place. */
const FLICK: Keyframe[] = [
  { transform: "translate(-18px, 12px) rotate(0deg)" },
  { transform: "translate(0, 0) rotate(12deg)" },
];

/**
 * The big logo in the footer. Its front card is flicked forward once, as it
 * comes into view. The logo is whole before and after, so nothing waits.
 */
export function FooterLogo() {
  const place = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = place.current;
    if (!root || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const arrive = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) {
        return;
      }
      arrive.disconnect();
      // The card and the gap cut around it move together.
      for (const card of root.querySelectorAll<SVGRectElement>(
        "rect[transform]"
      )) {
        card.style.transformOrigin = "26px 42px";
        card.animate(FLICK, {
          delay: 250,
          duration: 600,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "backwards",
        }).onfinish = () => {
          card.style.transformOrigin = "";
        };
      }
    });
    arrive.observe(root);
    return () => arrive.disconnect();
  }, []);

  return (
    <div ref={place}>
      <FlikLogo className="h-auto w-full" height={216} tone="on-brand" />
    </div>
  );
}
