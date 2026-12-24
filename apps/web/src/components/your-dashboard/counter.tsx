import Link from "next/link";
import { Prop } from "@/components/landing/prop";
import scene from "@/components/landing/scene.module.css";
import screen from "@/components/landing/screen.module.css";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import styles from "./counter.module.css";
import { Numbers, SalesChart } from "./panels";
import { Shell } from "./shell";
import { WORKSPACES } from "./workspaces";

/** The first screen: the dashboard on the counter, with a bell to ring. */
export function Counter() {
  return (
    <section
      className={cn(
        screen.screen,
        styles.counter,
        "bg-tint-blue text-tint-foreground -mt-16"
      )}
      data-screen
    >
      <div className={styles.words}>
        <h1 className={cn(scene.giant, styles.title, "font-display")}>
          Behind <span>the counter</span>
        </h1>
        <div className="flex flex-col items-start gap-5 lg:pb-3">
          <p className="text-body-lg text-pretty">
            Your dashboard has every sale, customer and payout in it. This one
            works, and its numbers are made up.
          </p>
          <Button asChild size="lg">
            <Link href="/demo">Open the demo</Link>
          </Button>
        </div>
      </div>
      <div className={styles.stage}>
        <Shell
          className={styles.window}
          open="/sell"
          title="Overview"
          workspace={WORKSPACES.sell}
        >
          <div className="flex flex-col gap-4 p-4 lg:p-6">
            <Numbers />
            <SalesChart />
          </div>
        </Shell>
        <div aria-hidden className={styles.bell}>
          <Prop name="bell" preload sizes="(min-width: 1024px) 320px, 40vw" />
        </div>
      </div>
    </section>
  );
}
