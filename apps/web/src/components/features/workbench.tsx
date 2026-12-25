import scene from "@/components/landing/scene.module.css";
import screen from "@/components/landing/screen.module.css";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import styles from "./workbench.module.css";

/** From docs/specs/feature-backlog.md: planned, and not built yet. */
const NEXT: { name: string; plan?: string }[] = [
  { name: "Your own domain", plan: "Pro and Business" },
  { name: "Discount codes", plan: "Pro and Business" },
  { name: "Layouts by AI", plan: "Every plan" },
  { name: "Affiliate links" },
  { name: "Bundles" },
];

/** What's coming, said plainly, so no one signs up for it by mistake. */
export function Workbench() {
  return (
    <section
      aria-labelledby="next-title"
      className={cn(screen.screen, styles.bench, "bg-background")}
      data-screen
      id="next"
    >
      <div className="flex max-w-md flex-col gap-3">
        <h2 className="text-title-1" id="next-title">
          Not ready yet
        </h2>
        <p className="text-body-lg text-muted-foreground text-pretty">
          We plan to build these. If you need one today, wait for it before you
          pick a plan.
        </p>
      </div>
      <ul>
        {NEXT.map(({ name, plan }) => (
          <li className="border-border border-t" key={name}>
            <span className={cn(scene.giant, styles.name, "font-display")}>
              {name}
            </span>
            {plan ? <Badge variant="secondary">{plan}</Badge> : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
