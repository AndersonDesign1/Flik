"use client";

import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import {
  BookOpenIcon as BookOpen,
  PackageIcon as Package,
  PenNibIcon as PenTool,
} from "@phosphor-icons/react/ssr";
import { motion } from "motion/react";
import { useScrollReveal } from "@/hooks/use-scroll-reveal";
import {
  createStaggerContainer,
  DURATION,
  EASING,
  ENTRANCE_VARIANTS,
  STAGGERS,
} from "@/lib/design-system";

const USE_CASES: {
  icon: PhosphorIcon;
  who: string;
  sells: string;
  how: string;
}[] = [
  {
    icon: PenTool,
    who: "Designers",
    sells: "Templates, icon packs, presets, fonts",
    how: "Upload the file, set a price, share the link. Customers download it the moment they pay.",
  },
  {
    icon: BookOpen,
    who: "Teachers and coaches",
    sells: "Courses, guides, memberships",
    how: "Sell once or every month. Your customers keep access in their library.",
  },
  {
    icon: Package,
    who: "Makers and artists",
    sells: "Prints, merch, zines, handmade goods",
    how: "List physical products next to your downloads and ship them yourself.",
  },
];

export function UseCases() {
  const { ref: headerRef, isInView: headerInView } = useScrollReveal();
  const { ref: cardsRef, isInView: cardsInView } = useScrollReveal({
    threshold: 0.15,
  });

  return (
    <section className="w-full px-4 py-24 sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-16">
        <motion.div
          animate={headerInView ? "visible" : "hidden"}
          className="flex w-full max-w-2xl flex-col items-center gap-4 text-center sm:mx-auto"
          initial="hidden"
          ref={headerRef}
          variants={createStaggerContainer(STAGGERS.section, 0)}
        >
          <motion.span
            className="border-border bg-muted text-muted-foreground inline-block rounded-full border px-3 py-1 text-sm font-medium"
            variants={ENTRANCE_VARIANTS.slideDown}
          >
            Who it's for
          </motion.span>
          <motion.h2
            className="text-foreground text-3xl font-bold tracking-tight sm:text-4xl"
            variants={ENTRANCE_VARIANTS.slideUp}
          >
            Made for people who make things
          </motion.h2>
          <motion.p
            className="text-muted-foreground text-lg"
            variants={ENTRANCE_VARIANTS.fade}
          >
            If you can make it, you can sell it on Flik.
          </motion.p>
        </motion.div>

        <motion.div
          animate={cardsInView ? "visible" : "hidden"}
          className="grid gap-6 sm:grid-cols-2 md:grid-cols-3"
          initial="hidden"
          ref={cardsRef}
          variants={createStaggerContainer(STAGGERS.default, 0)}
        >
          {USE_CASES.map((useCase, index) => (
            <motion.div
              className="border-border bg-card flex flex-col gap-4 rounded-2xl border p-6"
              key={useCase.who}
              variants={{
                hidden: { opacity: 0, y: 24, scale: 0.98 },
                visible: {
                  opacity: 1,
                  y: 0,
                  scale: 1,
                  transition: {
                    duration: DURATION.entrance,
                    ease: EASING.outExpo,
                    delay: index * STAGGERS.slow,
                  },
                },
              }}
            >
              <div className="bg-primary-violet-50 text-primary inline-flex size-10 items-center justify-center rounded-xl">
                <useCase.icon className="size-5" />
              </div>
              <div className="flex flex-col gap-1">
                <h3 className="text-foreground text-lg font-semibold">
                  {useCase.who}
                </h3>
                <p className="text-muted-foreground text-sm">{useCase.sells}</p>
              </div>
              <p className="text-foreground/80 leading-relaxed">
                {useCase.how}
              </p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
