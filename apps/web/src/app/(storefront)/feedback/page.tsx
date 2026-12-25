import type { Metadata } from "next";
import scene from "@/components/landing/scene.module.css";
import { PublicFeedback } from "@/components/sell/public-feedback";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Feedback · Flik",
  description: "Tell the Flik team what broke, or what would help.",
};

export default function PublicFeedbackPage() {
  return (
    <section className="bg-tint-sand text-tint-foreground -mt-16 px-4 pt-32 pb-20 lg:px-6 lg:pt-36">
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-16">
        <div className="flex flex-col gap-5">
          <h1 className={cn(scene.giant, "font-display text-display-2xl")}>
            <span>Tell us</span>
          </h1>
          <p className="text-body-lg max-w-sm text-pretty">
            What broke, or what would help. The team reads every note.
          </p>
        </div>
        <div className="text-foreground min-w-0">
          <PublicFeedback />
        </div>
      </div>
    </section>
  );
}
