import type { Metadata } from "next";
import { Suspense } from "react";
import scene from "@/components/landing/scene.module.css";
import { HelpCentre } from "@/components/sell/help-centre";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Help · Flik",
  description:
    "Short answers about products, stores, getting paid and downloads on Flik.",
};

export default function HelpPage() {
  return (
    <section className="bg-tint-sand text-tint-foreground -mt-16 px-4 pt-32 pb-20 lg:px-6 lg:pt-36">
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
        <div className="flex flex-col gap-5 lg:sticky lg:top-36 lg:self-start">
          <h1 className={cn(scene.giant, "font-display text-display-2xl")}>
            <span>How do</span>
            <span>I…</span>
          </h1>
          <p className="text-body-lg max-w-sm text-pretty">
            Short answers to what sellers and buyers ask most.
          </p>
        </div>
        <div className="text-foreground min-w-0">
          {/* The search lives in the address, which is read on the client. */}
          <Suspense fallback={null}>
            <HelpCentre feedbackHref="/feedback" />
          </Suspense>
        </div>
      </div>
    </section>
  );
}
