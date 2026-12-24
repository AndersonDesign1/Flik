import scene from "@/components/landing/scene.module.css";
import screen from "@/components/landing/screen.module.css";
import { cn } from "@/lib/utils";
import styles from "./folder.module.css";
import { FOLDERS } from "./folders";

/** One job on a screen of its own, in the shape of a folder with its tab. */
export function Folder({
  action,
  children,
  id,
  line,
  title,
}: {
  action?: React.ReactNode;
  children: React.ReactNode;
  id: (typeof FOLDERS)[number]["id"];
  line: string;
  title: React.ReactNode;
}) {
  const place = FOLDERS.findIndex((folder) => folder.id === id);
  const { ground, name } = FOLDERS[place];
  return (
    <section
      aria-labelledby={`${id}-title`}
      className={cn(screen.screen, styles.folder, ground)}
      data-screen
      id={id}
      style={{ "--place": place } as React.CSSProperties}
    >
      {place > 0 ? (
        <span
          aria-hidden
          className={cn(styles.tab, ground, "font-display text-title-2")}
        >
          {name}
        </span>
      ) : null}
      <div className={styles.words}>
        <h2
          className={cn(scene.giant, styles.title, "font-display")}
          id={`${id}-title`}
        >
          {title}
        </h2>
        <p className="text-body-lg max-w-md text-pretty">{line}</p>
        {action}
      </div>
      <div className={styles.inside}>{children}</div>
      <span aria-hidden className={screen.foot} data-foot />
    </section>
  );
}
