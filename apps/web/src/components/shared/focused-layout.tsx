import { XIcon as X } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import type { ReactNode } from "react";
import { FlikLogo } from "@/components/brand/flik-logo";
import { Button } from "@/components/ui/button";

export interface FocusedStep {
  current: number;
  total: number;
}

interface FocusedLayoutProps {
  children: ReactNode;
  /** Where the close button goes, for leaving the flow part way. */
  exitHref: string;
  exitLabel: string;
  step?: FocusedStep;
}

/**
 * A full-screen page for one job, like onboarding or opening a store: a slim
 * header with the logo, progress and a way out, and the whole page under it
 * for the job. No sidebar, so nothing pulls attention away.
 */
export function FocusedLayout({
  children,
  exitHref,
  exitLabel,
  step,
}: FocusedLayoutProps) {
  return (
    <div className="relative flex min-h-dvh flex-col">
      <header className="absolute inset-x-0 top-0 z-10 flex items-center gap-4 px-4 py-3 lg:px-10 lg:py-6">
        <Link
          className="text-tint-foreground flex min-h-11 items-center"
          href="/"
        >
          <FlikLogo height={24} />
        </Link>
        <div className="text-tint-foreground lg:text-foreground flex flex-1 items-center justify-end gap-3">
          {step ? (
            <span className="text-body-sm tabular-nums">
              Step {step.current} of {step.total}
            </span>
          ) : null}
          <Button asChild className="size-11" size="icon" variant="ghost">
            <Link aria-label={exitLabel} href={exitHref}>
              <X aria-hidden />
            </Link>
          </Button>
        </div>
      </header>
      <main className="flex flex-1 flex-col">{children}</main>
    </div>
  );
}
