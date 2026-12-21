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
 * A full-screen page for one job, like onboarding or opening a store: the
 * canvas, a slim header with the logo, progress and a way out, and one
 * panel in the middle. No sidebar, so nothing pulls attention away.
 */
export function FocusedLayout({
  children,
  exitHref,
  exitLabel,
  step,
}: FocusedLayoutProps) {
  return (
    <div className="bg-canvas flex min-h-dvh flex-col">
      <header className="flex items-center gap-4 px-4 py-3 sm:px-6">
        <Link className="text-foreground flex items-center" href="/">
          <FlikLogo height={20} />
        </Link>
        <div className="flex flex-1 items-center justify-end gap-3">
          {step ? <StepProgress step={step} /> : null}
          <Button
            asChild
            className="size-11 sm:size-9"
            size="icon"
            variant="ghost"
          >
            <Link aria-label={exitLabel} href={exitHref}>
              <X aria-hidden className="size-4" />
            </Link>
          </Button>
        </div>
      </header>
      <main className="flex flex-1 items-start justify-center px-4 pt-6 pb-12 sm:items-center sm:pt-0">
        <div className="w-full max-w-xl">{children}</div>
      </main>
    </div>
  );
}

function StepProgress({ step }: { step: FocusedStep }) {
  const fraction = Math.min(1, Math.max(0, step.current / step.total));
  return (
    <div className="flex items-center gap-3">
      <span className="text-muted-foreground text-caption tabular-nums">
        Step {step.current} of {step.total}
      </span>
      <div
        aria-hidden
        className="bg-muted h-1 w-24 overflow-hidden rounded-full"
      >
        <div
          className="bg-brand duration-slow size-full origin-left rounded-full transition-transform motion-reduce:transition-none"
          style={{ transform: `scaleX(${fraction})` }}
        />
      </div>
    </div>
  );
}
