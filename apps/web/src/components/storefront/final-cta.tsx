"use client";

import {
  ArrowRightIcon as ArrowRight,
  CheckCircleIcon as CheckCircle2,
  LightningIcon as Zap,
} from "@phosphor-icons/react/ssr";
import { motion } from "motion/react";
import Link from "next/link";
import { AnimatedIcon } from "@/components/ui/animated-icon";
import { Button } from "@/components/ui/button";
import { useScrollReveal } from "@/hooks/use-scroll-reveal";
import {
  createStaggerContainer,
  DURATION,
  EASING,
  ENTRANCE_VARIANTS,
  STAGGERS,
} from "@/lib/design-system";

const benefits = [
  "Free plan, no monthly fee",
  "7% per sale on Starter",
  "Lower fees on Pro and Business",
  "Payouts in 3–5 business days",
];

export function FinalCTA() {
  const { ref, isInView } = useScrollReveal({ threshold: 0.2 });

  return (
    <section className="w-full px-4 py-24 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-4xl">
        <motion.div
          animate={isInView ? "visible" : "hidden"}
          className="border-border bg-card relative overflow-hidden rounded-2xl border p-8 sm:p-12 lg:p-16"
          initial="hidden"
          ref={ref}
          variants={{
            hidden: { opacity: 0, scale: 0.98, y: 20 },
            visible: {
              opacity: 1,
              scale: 1,
              y: 0,
              transition: {
                duration: DURATION.hero,
                ease: EASING.outExpo,
              },
            },
          }}
        >
          {/* Animated background blurs */}
          <motion.div
            animate={
              isInView
                ? { opacity: 1, scale: 1, x: "50%", y: "-50%" }
                : { opacity: 0, scale: 0.8, x: "40%", y: "-40%" }
            }
            className="bg-primary-violet/10 pointer-events-none absolute top-0 right-0 size-64 rounded-full blur-3xl"
            initial={{ opacity: 0, scale: 0.8, x: "40%", y: "-40%" }}
            transition={{ duration: 0.8, ease: EASING.outQuart }}
          />
          <motion.div
            animate={
              isInView
                ? { opacity: 1, scale: 1, x: "-33%", y: "33%" }
                : { opacity: 0, scale: 0.8, x: "-25%", y: "25%" }
            }
            className="bg-secondary-magenta/10 pointer-events-none absolute bottom-0 left-0 size-48 rounded-full blur-3xl"
            initial={{ opacity: 0, scale: 0.8, x: "-25%", y: "25%" }}
            transition={{ duration: 0.8, delay: 0.1, ease: EASING.outQuart }}
          />

          {/* Content */}
          <motion.div
            className="relative z-10 flex flex-col items-center gap-8 text-center"
            variants={createStaggerContainer(STAGGERS.section, 0.1)}
          >
            <motion.span
              className="border-border bg-muted text-muted-foreground inline-block rounded-full border px-3 py-1 text-sm font-medium"
              variants={ENTRANCE_VARIANTS.slideDown}
            >
              Free to start
            </motion.span>

            <motion.div
              className="flex flex-col gap-4"
              variants={ENTRANCE_VARIANTS.slideUp}
            >
              <h2 className="text-foreground text-3xl font-bold tracking-tight sm:text-4xl">
                Your first sale is closer than you think
              </h2>
              <p className="text-muted-foreground mx-auto max-w-xl text-lg">
                Add a product, share your link, get paid. You only pay a fee
                when you make a sale.
              </p>
            </motion.div>

            {/* Benefits grid */}
            <motion.div
              className="grid w-full max-w-lg grid-cols-2 gap-3"
              variants={createStaggerContainer(STAGGERS.fast, 0)}
            >
              {benefits.map((benefit, index) => (
                <motion.div
                  className="border-border bg-muted/50 flex items-center gap-2 rounded-xl border px-4 py-3"
                  key={benefit}
                  variants={{
                    hidden: { opacity: 0, x: -10 },
                    visible: {
                      opacity: 1,
                      x: 0,
                      transition: {
                        duration: DURATION.slow,
                        ease: EASING.outQuart,
                        delay: index * STAGGERS.fast,
                      },
                    },
                  }}
                >
                  <CheckCircle2 className="text-accent-teal size-4 shrink-0" />
                  <span className="text-foreground text-sm">{benefit}</span>
                </motion.div>
              ))}
            </motion.div>

            {/* CTA Buttons */}
            <motion.div
              className="flex flex-col items-center justify-center gap-4 sm:flex-row"
              variants={ENTRANCE_VARIANTS.slideUp}
            >
              <Button
                asChild
                className="h-12 rounded-full px-8 font-medium"
                size="lg"
              >
                <Link className="inline-flex items-center gap-2" href="/signup">
                  <Zap className="size-4" />
                  Start selling
                  <AnimatedIcon
                    className="size-4"
                    icon={ArrowRight}
                    movement="nudge"
                  />
                </Link>
              </Button>
              <Button
                asChild
                className="h-12 rounded-full px-8 font-medium"
                size="lg"
                variant="outline"
              >
                <Link href="/pricing">See pricing</Link>
              </Button>
            </motion.div>

            {/* Trust badges */}
            <motion.div
              className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2"
              variants={ENTRANCE_VARIANTS.fade}
            >
              <p className="text-muted-foreground flex items-center gap-1.5 text-sm">
                <CheckCircle2 className="size-4" />
                No card needed for Starter
              </p>
              <p className="text-muted-foreground flex items-center gap-1.5 text-sm">
                <CheckCircle2 className="size-4" />
                Set up in minutes
              </p>
              <p className="text-muted-foreground flex items-center gap-1.5 text-sm">
                <CheckCircle2 className="size-4" />
                Cancel any time
              </p>
            </motion.div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
