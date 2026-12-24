import scene from "@/components/landing/scene.module.css";
import screen from "@/components/landing/screen.module.css";
import { cn } from "@/lib/utils";
import styles from "./folder.module.css";
import { FOLDERS } from "./folders";

/** The first screen: the whole drawer, one folder to a job. */
export function Drawer() {
  return (
    <section
      className={cn(screen.screen, styles.drawer, "bg-background -mt-16")}
      data-screen
    >
      <div className={styles.opening}>
        <h1 className={cn(scene.giant, "font-display")}>
          <span>It’s all</span>
          <span>in here</span>
        </h1>
        <p className="text-body-lg text-muted-foreground text-pretty lg:pb-3">
          Five jobs come with every store. Here’s what Flik does about each one.
        </p>
      </div>
      <nav aria-label="On this page">
        <ul className={styles.pile}>
          {FOLDERS.map(({ ground, id, name }, place) => (
            <li
              className={ground}
              key={id}
              style={{ "--place": place } as React.CSSProperties}
            >
              <a
                className={cn(
                  ground,
                  "font-display text-title-3 lg:text-title-2"
                )}
                href={`#${id}`}
              >
                {name}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </section>
  );
}
