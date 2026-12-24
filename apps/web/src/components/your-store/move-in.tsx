import { ClaimForm } from "@/components/landing/claim-form";
import { Prop } from "@/components/landing/prop";
import scene from "@/components/landing/scene.module.css";
import screen from "@/components/landing/screen.module.css";
import { cn } from "@/lib/utils";
import styles from "./move-in.module.css";

/** An empty room, a good chair and a name for the door. */
export function MoveIn() {
  return (
    <section
      className={cn(
        screen.screen,
        styles.room,
        "bg-shelf text-shelf-foreground"
      )}
      data-screen
      id="move-in"
    >
      <div className={styles.words}>
        <h2 className={cn(scene.giant, styles.title, "font-display")}>
          Make yourself <span>at home</span>
        </h2>
        <p className="text-body-lg text-shelf-muted text-balance">
          Every layout, colour and typeface is on every plan. Starter is free.
        </p>
        <ClaimForm />
      </div>
      <div aria-hidden className={styles.chair}>
        <Prop name="armchair" sizes="(min-width: 1024px) 480px, 60vw" />
      </div>
    </section>
  );
}
