import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import { FlikLogo } from "@/components/brand/flik-logo";
import type { Ground } from "@/components/shared/page-ground";
import { GROUNDS } from "@/components/shared/page-ground";
import type { WorkspaceNavGroup } from "@/components/shared/workspace-nav";
import { IconTile } from "@/components/ui/icon-tile";
import type { TileTone } from "@/lib/product-kind";
import { cn } from "@/lib/utils";
import styles from "./shell.module.css";

export interface Workspace {
  /** The colour at the top of its pages. */
  ground: Ground;
  icon: PhosphorIcon;
  label: string;
  nav: WorkspaceNavGroup[];
  tone: TileTone;
}

/** The dashboard in a window: the real sidebar's pages, and one page open. */
export function Shell({
  children,
  className,
  open,
  title,
  workspace: { ground, icon, label, nav, tone },
}: {
  children: React.ReactNode;
  className?: string;
  /** The page that's open, by its link. */
  open: string;
  /** Left out when the page opens with a scene of its own. */
  title?: string;
  workspace: Workspace;
}) {
  return (
    <div
      className={cn(
        styles.shell,
        "bg-sidebar text-foreground shadow-2xl",
        className
      )}
    >
      <div aria-hidden className={cn(styles.side, "text-sidebar-foreground")}>
        <FlikLogo height={20} />
        <div className="bg-card/50 text-body-sm flex items-center gap-3 rounded-lg p-2 font-medium">
          <IconTile icon={icon} tone={tone} />
          {label}
        </div>
        {nav.map((group) => (
          <div className="flex flex-col gap-1" key={group.label}>
            {group.items.map(({ href, icon: Icon, label: page }) => (
              <span
                className={cn(
                  "text-body-sm flex h-9 items-center gap-3 rounded-md px-3",
                  href === open &&
                    "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                )}
                key={href}
              >
                <Icon
                  className="size-4"
                  weight={href === open ? "fill" : "regular"}
                />
                {page}
              </span>
            ))}
          </div>
        ))}
      </div>
      <div className={cn(styles.main, "bg-background")}>
        {title ? (
          <div
            className={cn(
              "flex h-16 items-center gap-3 px-4 lg:px-6",
              GROUNDS[ground]
            )}
          >
            <span className={styles.small}>
              <IconTile icon={icon} tone={tone} />
            </span>
            <p className="font-display text-title-1">{title}</p>
          </div>
        ) : (
          <div className={GROUNDS[ground]} />
        )}
        <div className={styles.page}>{children}</div>
      </div>
    </div>
  );
}
