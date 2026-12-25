import { cn } from "@/lib/utils";
import styles from "./today-steps.module.css";
import type { Today } from "./use-live-store";

const count = new Intl.NumberFormat("en-US");

/** "1 in 7 visits", or nothing when there's nothing to divide. */
export function outOf(part: number, whole: number) {
  if (part === 0 || whole === 0) {
    return "None yet";
  }
  const every = Math.round(whole / part);
  return every <= 1
    ? "Nearly every visit"
    : `1 in ${count.format(every)} visits`;
}

/** Today from the door to the sale, as four steps that get smaller. */
export function TodaySteps({ today }: { today: Today }) {
  const steps = [
    { label: "Visits", note: "Since midnight", value: today.visits },
    {
      label: "Put something in their bag",
      note: outOf(today.carts, today.visits),
      value: today.carts,
    },
    {
      label: "Reached checkout",
      note: outOf(today.checkouts, today.visits),
      value: today.checkouts,
    },
    // Orders aren't tied to visits: one can be from yesterday's visit, and a
    // visit can bring two. So this is a count, never a share.
    { label: "Bought", note: "Orders paid today", value: today.orders },
  ];
  const most = Math.max(1, ...steps.map((step) => step.value));
  return (
    <ol className={styles.steps}>
      {steps.map(({ label, note, value }, index) => (
        <li key={label}>
          <div className={styles.room}>
            <p className="font-display text-display-md tabular-nums">
              {count.format(value)}
              {index === 0 && today.capped ? "+" : ""}
            </p>
            <div
              aria-hidden
              className={cn(styles.block, index === 3 && styles.sold)}
              style={{ "--share": value / most } as React.CSSProperties}
            />
          </div>
          <p className="text-body-sm pt-3 font-medium">{label}</p>
          <p className="text-body-sm text-muted-foreground tabular-nums">
            {note}
          </p>
        </li>
      ))}
    </ol>
  );
}
