import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import { FlikLogo } from "@/components/brand/flik-logo";
import type { WorkspaceNavGroup } from "@/components/shared/workspace-nav";
import { IconTile } from "@/components/ui/icon-tile";
import type { TileTone } from "@/lib/product-kind";
import { cn } from "@/lib/utils";
import styles from "./shell.module.css";

export interface Workspace {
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
  workspace: { icon, label, nav, tone },
}: {
  children: React.ReactNode;
  className?: string;
  /** The page that's open, by its link. */
  open: string;
  title: string;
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
        <div className="text-foreground text-body-sm flex items-center gap-2 font-medium">
          <IconTile icon={icon} tone={tone} />
          {label}
        </div>
        {nav.map((group) => (
          <div className="flex flex-col gap-1" key={group.label}>
            <p className="text-overline text-muted-foreground px-2 pb-1 font-mono tracking-[0.08em] uppercase">
              {group.label}
            </p>
            {group.items.map(({ href, icon: Icon, label: page }) => (
              <span
                className={cn(
                  "text-body-sm flex h-8 items-center gap-2 rounded-md px-2",
                  href === open &&
                    "bg-sidebar-accent text-sidebar-accent-foreground font-medium shadow-xs"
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
      <div className={cn(styles.main, "bg-background border-border border")}>
        <div className="border-border flex h-12 items-center gap-2 border-b px-4 lg:px-6">
          <span className={styles.small}>
            <IconTile icon={icon} tone={tone} />
          </span>
          <p className="text-title-3">{title}</p>
        </div>
        <div className={styles.page}>{children}</div>
      </div>
    </div>
  );
}
