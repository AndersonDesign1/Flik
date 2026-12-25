import Link from "next/link";
import { Prop } from "@/components/landing/prop";
import scene from "@/components/landing/scene.module.css";
import screen from "@/components/landing/screen.module.css";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import styles from "./have-a-go.module.css";

/** The way in: a real demo account, no sign-up. */
export function HaveAGo() {
  return (
    <section
      className={cn(
        screen.screen,
        styles.door,
        "bg-tint-sun text-tint-foreground"
      )}
      data-screen
      id="have-a-go"
    >
      <div aria-hidden className={styles.sign}>
        <Prop name="sign" sizes="(min-width: 1024px) 620px, 80vw" />
      </div>
      <div className={styles.words}>
        <h2 className={cn(scene.giant, styles.title, "font-display")}>
          Have a go
        </h2>
        <p className="text-body-lg text-pretty">
          The demo is a store with a year of sales, and every role you just saw.
          You don’t need an account.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link href="/demo">Open the demo</Link>
          </Button>
          <Button asChild size="lg" variant="quiet">
            <Link href="/signup">Start selling</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
