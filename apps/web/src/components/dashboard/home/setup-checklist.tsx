"use client";

import {
  ArrowRightIcon as ArrowRight,
  CheckCircleIcon as CheckCircle,
  CircleIcon as Circle,
  XIcon as X,
} from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { SetupStep } from "@/lib/seller-home";

const HIDDEN_KEY = "flik:setup-hidden";

/**
 * Four steps to a first sale, shown until that sale comes in. Hiding it is
 * remembered on this device.
 */
export function SetupChecklist({ steps }: { steps: SetupStep[] }) {
  const [hidden, setHidden] = useState(true);
  useEffect(() => {
    setHidden(window.localStorage.getItem(HIDDEN_KEY) === "1");
  }, []);

  if (hidden) {
    return null;
  }
  const done = steps.filter((step) => step.done).length;
  const next = steps.find((step) => !step.done);

  const hide = () => {
    window.localStorage.setItem(HIDDEN_KEY, "1");
    setHidden(true);
  };

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h3 className="text-title-3 text-balance">
            Get ready for your first sale
          </h3>
          <p className="text-body-sm text-muted-foreground tabular-nums">
            {done} of {steps.length} done
          </p>
        </div>
        <Button
          aria-label="Hide this checklist"
          className="size-11 sm:size-9"
          onClick={hide}
          size="icon"
          variant="ghost"
        >
          <X aria-hidden />
        </Button>
      </div>
      <div aria-hidden className="bg-muted h-1.5 overflow-hidden rounded-full">
        <div
          className="bg-brand size-full origin-left rounded-full transition-transform duration-500 ease-out motion-reduce:transition-none"
          style={{ transform: `scaleX(${done / steps.length})` }}
        />
      </div>
      <ol className="grid gap-2 sm:grid-cols-2">
        {steps.map((step) => (
          <li key={step.id}>
            {step.done ? (
              <span className="text-body-sm text-muted-foreground flex min-h-11 items-center gap-3 rounded-lg px-3">
                <CheckCircle
                  aria-hidden
                  className="text-success size-5 shrink-0"
                  weight="fill"
                />
                <span className="line-through decoration-1">{step.label}</span>
                <span className="sr-only">, done</span>
              </span>
            ) : (
              <Link
                className="text-body-sm hover:bg-accent focus-visible:ring-ring flex min-h-11 items-center gap-3 rounded-lg px-3 outline-none focus-visible:ring-2"
                href={step.href}
              >
                <Circle aria-hidden className="text-muted-foreground size-5" />
                <span className="flex-1">{step.label}</span>
                {step === next ? (
                  <ArrowRight
                    aria-hidden
                    className="text-muted-foreground size-4"
                  />
                ) : null}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </Card>
  );
}
