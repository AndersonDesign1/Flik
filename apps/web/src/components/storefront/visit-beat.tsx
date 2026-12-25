"use client";

import { useConvexAuth, useMutation } from "convex/react";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { useCart } from "@/contexts/cart-context";
import { continueVisit, placeFor, sourceFor, VISIT_KEY } from "@/lib/visit";
import { api } from "../../../convex/_generated/api";

const BEAT_MS = 30_000;
/** Failures in a row before it stops asking. */
const GIVE_UP = 3;

/** The visit saved in this browser, brought up to date. */
function touchVisit(inStore: boolean) {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(VISIT_KEY);
  } catch {
    // Storage is off, so every page is a visit of its own.
  }
  const visit = continueVisit(saved, Date.now(), () => ({
    id: crypto.randomUUID(),
    source: sourceFor(document.referrer, window.location.host, inStore),
  }));
  try {
    localStorage.setItem(VISIT_KEY, JSON.stringify(visit));
  } catch {
    // Same as above.
  }
  return visit;
}

/**
 * Tells a store that someone is in it, while its page is open and on screen.
 * This is what a seller's Live page counts.
 */
export function VisitBeat() {
  const pathname = usePathname();
  const { isLoaded, items } = useCart();
  // Wait for the session, so sellers never count in their own store.
  const { isLoading } = useConvexAuth();
  const beat = useMutation(api.live.beat);
  const failed = useRef(0);
  const cart = items.map((item) => item.id).join(",");

  useEffect(() => {
    if (isLoading || !isLoaded) {
      return;
    }
    const place = placeFor(pathname);
    const send = () => {
      const visit = touchVisit(place !== null);
      if (
        place &&
        failed.current < GIVE_UP &&
        document.visibilityState === "visible"
      ) {
        beat({
          cart: cart ? cart.split(",") : [],
          place,
          source: visit.source,
          visitId: visit.id,
        }).then(
          () => {
            failed.current = 0;
          },
          () => {
            // Counting visits must never get in a buyer's way.
            failed.current += 1;
          }
        );
      }
    };
    send();
    const timer = window.setInterval(send, BEAT_MS);
    document.addEventListener("visibilitychange", send);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", send);
    };
  }, [beat, cart, isLoaded, isLoading, pathname]);

  return null;
}
