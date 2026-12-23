"use client";

import {
  PauseIcon as Pause,
  PlayIcon as Play,
} from "@phosphor-icons/react/ssr";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Where a film with a tall cut switches to it. */
const NARROW = "(max-width: 767px)";

type Cut = "" | "-tall";

const source = (name: string, cut: Cut, type: string) =>
  `/landing/films/${name}${cut}.${type}`;

const cutFor = (tall: boolean): Cut =>
  tall && window.matchMedia(NARROW).matches ? "-tall" : "";

/** Reduced motion or Save-Data: the film waits to be asked for. */
function shouldWait() {
  const { connection } = navigator as Navigator & {
    connection?: { saveData?: boolean };
  };
  return (
    connection?.saveData === true ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * A short silent film that loops by itself and fills its parent, which sets
 * the shape. The poster is the film's first frame, so it stands in until the
 * film is here, and for good if it never comes. Nothing downloads until the
 * film is about a screen away, and it only runs while it can be seen.
 */
export function Film({
  className,
  label,
  name,
  tall = false,
}: {
  className?: string;
  /** What the film shows, for people who can't see it. */
  label: string;
  name: "first-sale" | "checkout" | "delivery";
  /** It also has a tall cut, for narrow windows. */
  tall?: boolean;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  /** The cut to load. Null until one should be. */
  const [cut, setCut] = useState<Cut | null>(null);
  const [seen, setSeen] = useState(false);
  const [wanted, setWanted] = useState(false);
  const [rolling, setRolling] = useState(false);
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    const box = frame.current;
    if (!box) {
      return;
    }
    const narrow = window.matchMedia(NARROW);
    const near = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          near.disconnect();
          if (!shouldWait()) {
            setCut(cutFor(tall));
            setWanted(true);
          }
        }
      },
      { rootMargin: "100% 0px" }
    );
    const sight = new IntersectionObserver(
      ([entry]) => setSeen(entry.isIntersecting),
      { threshold: 0.05 }
    );
    const turn = () => {
      setRolling(false);
      setCut((now) => (now === null ? null : cutFor(tall)));
    };
    near.observe(box);
    sight.observe(box);
    narrow.addEventListener("change", turn);
    return () => {
      near.disconnect();
      sight.disconnect();
      narrow.removeEventListener("change", turn);
    };
  }, [tall]);

  useEffect(() => {
    const film = video.current;
    if (!film || cut === null) {
      return;
    }
    if (!(wanted && seen)) {
      film.pause();
      return;
    }
    film.play().catch((error: unknown) => {
      // Paused again before it began is fine. Anything else: wait for a press.
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        setWanted(false);
      }
    });
  }, [cut, seen, wanted]);

  const toggle = () => {
    if (cut === null) {
      setCut(cutFor(tall));
    }
    setWanted((now) => !now);
  };

  return (
    <div
      className={cn("relative size-full overflow-hidden", className)}
      ref={frame}
    >
      <picture>
        {tall ? (
          <source media={NARROW} srcSet={source(name, "-tall", "webp")} />
        ) : null}
        <img
          alt={label}
          className="absolute inset-0 size-full object-cover"
          decoding="async"
          draggable={false}
          height={1080}
          loading="lazy"
          src={source(name, "", "webp")}
          width={1920}
        />
      </picture>
      {cut === null || broken ? null : (
        <video
          aria-hidden
          className={cn(
            "absolute inset-0 size-full object-cover transition-opacity duration-200",
            !rolling && "opacity-0"
          )}
          disablePictureInPicture
          disableRemotePlayback
          key={cut}
          loop
          muted
          onPlaying={() => setRolling(true)}
          playsInline
          preload="auto"
          ref={video}
          tabIndex={-1}
        >
          <source src={source(name, cut, "webm")} type="video/webm" />
          <source
            onError={() => setBroken(true)}
            src={source(name, cut, "mp4")}
            type="video/mp4"
          />
        </video>
      )}
      {broken ? null : (
        <Button
          aria-label={wanted ? "Pause film" : "Play film"}
          className="absolute end-3 bottom-3 size-11"
          onClick={toggle}
          size="icon"
          variant="quiet"
        >
          {wanted ? (
            <Pause aria-hidden weight="fill" />
          ) : (
            <Play aria-hidden weight="fill" />
          )}
        </Button>
      )}
    </div>
  );
}
