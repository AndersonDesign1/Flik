"use client";

import { XIcon as Close } from "@phosphor-icons/react/ssr";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Prop } from "@/components/landing/prop";
import { GROUNDS } from "@/components/shared/page-ground";
import { Button } from "@/components/ui/button";
import { useSidebar } from "@/components/ui/sidebar";
import type { Notification } from "@/contexts/notifications-context";
import { useNotifications } from "@/contexts/notifications-context";
import { useSession } from "@/hooks/use-auth";
import { onDemoSale } from "@/lib/demo-sale";
import { DURATION, EASING } from "@/lib/design-system";
import type { Moment } from "@/lib/sale-moment";
import { momentFor } from "@/lib/sale-moment";
import { formatMoney, formatTotals, sumByCurrency } from "@/lib/seller-stats";
import { cn } from "@/lib/utils";
import styles from "./sale-moment.module.css";

type Ring = Moment<Notification>;

const FIRST_MS = 8000;
const NEXT_MS = 6000;
const SWEEP_S = 0.7;

function readRang(key: string) {
  try {
    const saved = localStorage.getItem(key);
    return Number(saved) || null;
  } catch {
    return null;
  }
}

function saveRang(key: string, at: number) {
  try {
    localStorage.setItem(key, String(at));
  } catch {
    // Storage is off; the worst that happens is a second ring.
  }
}

/** The sale to ring for now, if any. It leaves by itself unless it's held. */
function useRing() {
  const { notifications } = useNotifications();
  const { user } = useSession();
  const [ring, setRing] = useState<Ring | null>(null);
  const [held, setHeld] = useState(false);
  const key = user ? `flik:rang:${user.id}` : null;

  useEffect(() => {
    if (!(notifications && key)) {
      return;
    }
    const newest = notifications.find((item) => item.kind === "sale");
    if (!newest) {
      // The feed is empty for a moment while signing in, so remembering that
      // would ring for every old sale once it fills.
      return;
    }
    const next = momentFor(notifications, readRang(key));
    saveRang(key, newest.at);
    if (next) {
      setRing(next);
    }
  }, [key, notifications]);

  // In the demo nothing is ever really sold, so its banner plays one instead.
  useEffect(
    () =>
      onDemoSale((first) => {
        const latest = notifications?.find((item) => item.kind === "sale");
        if (latest) {
          setRing({
            count: 1,
            first,
            latest,
            totals: sumByCurrency([latest]),
          });
        }
      }),
    [notifications]
  );

  useEffect(() => {
    if (!ring || held) {
      return;
    }
    const timer = setTimeout(
      () => setRing(null),
      ring.first ? FIRST_MS : NEXT_MS
    );
    return () => clearTimeout(timer);
  }, [held, ring]);

  useEffect(() => {
    if (!ring) {
      return;
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setRing(null);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [ring]);

  return {
    close: () => {
      setHeld(false);
      setRing(null);
    },
    hold: {
      onBlur: () => setHeld(false),
      onFocus: () => setHeld(true),
      onPointerEnter: (event: React.PointerEvent) =>
        // A tap has no "leave", so a finger would hold it for good.
        setHeld(event.pointerType === "mouse"),
      onPointerLeave: () => setHeld(false),
    },
    ring,
  };
}

interface MomentProps {
  close: () => void;
  /** Goes on what someone reaches for, never on the whole page. */
  hold: ReturnType<typeof useRing>["hold"];
  ring: Ring;
}

function Bell({ sizes }: { sizes: string }) {
  return (
    <div aria-hidden className={styles.swing}>
      <Prop name="bell" preload sizes={sizes} />
    </div>
  );
}

function FirstSale({ close, hold, ring }: MomentProps) {
  const { amountMinor, currency, feeMinor, href, party, product } = ring.latest;
  return (
    <>
      <p aria-hidden className={cn(styles.ding, "font-display")}>
        Ding
      </p>
      <div className={styles.bell}>
        <Bell sizes="(min-width: 1024px) 512px, 60vw" />
      </div>
      <div className={styles.words} {...hold}>
        <h2 className="font-display text-display-md">Your first sale</h2>
        <p className="text-body-lg text-pretty tabular-nums">
          {party} bought {product} for {formatMoney(amountMinor, currency)}.
          {feeMinor === undefined
            ? ""
            : ` After Flik’s fee, ${formatMoney(amountMinor - feeMinor, currency)} is yours.`}
        </p>
        <div className="flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link href={href} onClick={close}>
              See who bought it
            </Link>
          </Button>
          <Button onClick={close} size="lg" variant="ghost">
            Back to your dashboard
          </Button>
        </div>
      </div>
    </>
  );
}

function NextSale({ close, hold, ring }: MomentProps) {
  const { count, latest, totals } = ring;
  return (
    <div {...hold}>
      <Link className={styles.link} href={latest.href} onClick={close}>
        <Bell sizes="96px" />
        <span className="flex min-w-0 flex-col">
          <span className="font-display text-display-md tabular-nums">
            {formatTotals(totals)}
          </span>
          <span className="text-body-sm line-clamp-2 text-pretty">
            {count === 1
              ? `${latest.party} bought ${latest.product}`
              : `${count} new sales, the last one from ${latest.party}`}
          </span>
        </span>
      </Link>
      <Button
        aria-label="Close"
        className="absolute end-1 top-1"
        onClick={close}
        size="icon"
        variant="ghost"
      >
        <Close aria-hidden />
      </Button>
    </div>
  );
}

/**
 * A sale just came in: the bell rings over whatever page is open, then leaves
 * by itself. The first sale ever fills the page; later ones take a corner.
 */
export function SaleMoment() {
  const { close, hold, ring } = useRing();
  const { state } = useSidebar();
  const reduce = useReducedMotion();
  const first = ring?.first ?? false;
  const away = first ? { y: "105%" } : { x: "115%" };
  const gone = first ? { y: "-105%" } : { x: "115%" };
  const still = { opacity: 0 };
  return (
    <>
      <p aria-live="polite" className="sr-only">
        {ring
          ? `New sale: ${formatTotals(ring.totals)}, ${ring.latest.product}`
          : ""}
      </p>
      <div
        className={cn(first ? styles.page : styles.corner)}
        data-sidebar-state={state}
      >
        <AnimatePresence mode="wait">
          {ring ? (
            <motion.section
              animate={{ opacity: 1, x: 0, y: 0 }}
              aria-label="New sale"
              className={cn(
                first ? styles.first : styles.next,
                first ? GROUNDS.blue : GROUNDS.sun
              )}
              exit={reduce ? still : gone}
              initial={reduce ? still : away}
              key={ring.latest.id}
              transition={{
                duration: reduce ? DURATION.fast : SWEEP_S,
                ease: EASING.outQuart,
              }}
            >
              {first ? (
                <FirstSale close={close} hold={hold} ring={ring} />
              ) : (
                <NextSale close={close} hold={hold} ring={ring} />
              )}
            </motion.section>
          ) : null}
        </AnimatePresence>
      </div>
    </>
  );
}
