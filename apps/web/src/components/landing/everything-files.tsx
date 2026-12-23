"use client";

import {
  CheckIcon as Check,
  DownloadSimpleIcon as DownloadSimple,
} from "@phosphor-icons/react/ssr";
import { useRef, useState } from "react";
import {
  Compartment,
  Standing,
  Words,
} from "@/components/landing/everything-parts";
import { act, useTurn } from "@/components/landing/everything-turn";
import type { GoodId } from "@/components/landing/goods";
import { GOODS } from "@/components/landing/goods";
import { Button } from "@/components/ui/button";
import styles from "./everything.module.css";

const LIBRARY: GoodId[] = ["book", "box", "cass"];

/** Picked up and put back, the way you'd take it off a shelf. */
const LIFT: Keyframe[] = [
  { easing: "cubic-bezier(0.22, 1, 0.36, 1)", translate: "0 0" },
  {
    easing: "cubic-bezier(0.65, 0, 0.35, 1)",
    offset: 0.4,
    translate: "0 -12px",
  },
  { translate: "0 0" },
];

export function CustomerLibrary() {
  const scope = useRef<HTMLElement>(null);
  const shelf = useRef<HTMLUListElement>(null);
  const [got, setGot] = useState<GoodId | "">("");

  const lift = (place: number, delay = 0) =>
    act(shelf.current?.children[place]?.querySelector("img"), LIFT, {
      delay,
      duration: 460,
    });
  const take = useTurn(scope, {
    play: () => {
      for (const place of LIBRARY.keys()) {
        lift(place, place * 140);
      }
    },
  });

  return (
    <Compartment area="files" className="bg-tint-violet" ref={scope}>
      <Words title="Files arrive when they pay">
        Each one stays in the customer’s library, ready to download again.
      </Words>
      <ul className={styles.library} ref={shelf}>
        {LIBRARY.map((id, place) => {
          const { file, name } = GOODS[id];
          const type = file.split(".").at(-1)?.toUpperCase();
          return (
            <li key={id}>
              <Standing id={id} />
              <Button
                aria-label={`${type}: download ${name}, sample`}
                className="h-11 w-full max-w-28"
                onClick={() => {
                  take();
                  lift(place);
                  setGot(id);
                }}
                variant="quiet"
              >
                {got === id ? (
                  <Check aria-hidden weight="bold" />
                ) : (
                  <DownloadSimple aria-hidden />
                )}
                {type}
              </Button>
            </li>
          );
        })}
      </ul>
      <p className="sr-only" role="status">
        {got ? `${GOODS[got].name}, sample file downloaded.` : ""}
      </p>
    </Compartment>
  );
}
