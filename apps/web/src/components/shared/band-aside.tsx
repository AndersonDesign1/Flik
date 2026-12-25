"use client";

import type { ReactNode } from "react";
import { createContext, useContext } from "react";
import { createPortal } from "react-dom";

/** The empty end of the coloured band, beside the page's title. */
export const BandAsideContext = createContext<HTMLElement | null>(null);

/** Puts a page's own control, like its filter, beside the page's title. */
export function BandAside({ children }: { children: ReactNode }) {
  const place = useContext(BandAsideContext);
  return place ? createPortal(children, place) : null;
}
