"use client";

import { ArrowRightIcon as ArrowRight } from "@phosphor-icons/react/ssr";
import { motion, useScroll, useTransform } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { useScrollReveal } from "@/hooks/use-scroll-reveal";
import {
  createStaggerContainer,
  DURATION,
  EASING,
  ENTRANCE_VARIANTS,
  STAGGERS,
} from "@/lib/design-system";

// Stats data
const STATS = [
  { value: "$0", label: "To start" },
  { value: "7%", label: "Per sale on Starter" },
  { value: "24h", label: "Payouts on Pro" },
  { value: "1 month", label: "Pro free trial" },
];

export function Hero() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { ref: statsRef, isInView: statsInView } = useScrollReveal({
    threshold: 0.3,
  });
  const { ref: imageRef, isInView: imageInView } = useScrollReveal({
    threshold: 0.2,
  });

  // Parallax effect for dashboard image
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"],
  });
  const imageY = useTransform(scrollYProgress, [0, 1], [40, -40]);

  return (
    <section
      className="relative w-full overflow-hidden px-4 pt-24 pb-12 sm:px-6 lg:px-8 lg:pt-32 lg:pb-24"
      ref={containerRef}
    >
      {/* Background gradient */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <motion.div
          animate={{ opacity: 1, scale: 1 }}
          className="from-primary-violet-100/50 absolute top-0 left-1/2 h-[600px] w-[800px] -translate-x-1/2 rounded-full bg-gradient-to-b to-transparent blur-3xl"
          initial={{ opacity: 0, scale: 0.8 }}
          transition={{ duration: DURATION.hero, ease: EASING.outExpo }}
        />
      </div>

      {/* Main hero content */}
      <div className="mx-auto flex w-full max-w-5xl flex-col items-center gap-8 text-center">
        {/* Badge */}
        <motion.div
          animate="visible"
          className="border-border bg-card inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm shadow-sm"
          initial="hidden"
          transition={{ delay: 0.1 }}
          variants={ENTRANCE_VARIANTS.slideDown}
        >
          <span className="bg-brand text-brand-foreground rounded-full px-2 py-0.5 text-xs font-medium">
            New
          </span>
          <span className="text-muted-foreground">
            Payouts within 24 hours on Pro
          </span>
          <ArrowRight className="text-muted-foreground size-3" />
        </motion.div>

        {/* Headline + Subline - Static for LCP */}
        <div className="flex w-full flex-col gap-6">
          <h1 className="font-display text-foreground text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
            Sell your digital products in a{" "}
            <span className="text-primary-violet">Flik.</span>
          </h1>

          <p className="text-muted-foreground mx-auto max-w-2xl text-lg lg:text-xl">
            Templates, courses, presets and merch. Set up your store before your
            coffee gets cold, and get paid when someone buys.
          </p>
        </div>

        {/* CTA Buttons */}
        <motion.div
          animate="visible"
          className="flex w-full flex-col items-center justify-center gap-4 sm:flex-row"
          initial="hidden"
          transition={{ delay: 0.2 }}
          variants={ENTRANCE_VARIANTS.slideUp}
        >
          <Button
            asChild
            className="h-12 rounded-full px-8 font-medium"
            size="lg"
          >
            <Link href="/signup">Start selling</Link>
          </Button>
          <Button
            asChild
            className="h-12 rounded-full px-8 font-medium"
            size="lg"
            variant="outline"
          >
            <Link href="/how-it-works">See how it works</Link>
          </Button>
        </motion.div>

        {/* Stats */}
        <motion.div
          animate={statsInView ? "visible" : "hidden"}
          className="border-border grid w-full grid-cols-2 gap-x-6 gap-y-6 border-y py-8 sm:grid-cols-4 sm:gap-x-8 lg:gap-x-12"
          initial="hidden"
          ref={statsRef}
          variants={createStaggerContainer(STAGGERS.fast, 0)}
        >
          {STATS.map((stat) => (
            <motion.div
              className="flex flex-col gap-1 text-center"
              key={stat.label}
              variants={ENTRANCE_VARIANTS.slideUp}
            >
              <p className="text-foreground text-3xl font-bold">{stat.value}</p>
              <p className="text-muted-foreground text-sm">{stat.label}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>

      {/* Dashboard image */}
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-16 pt-16">
        {/* Dashboard screenshot with parallax */}
        <motion.div
          animate={
            imageInView
              ? { opacity: 1, y: 0, scale: 1 }
              : { opacity: 0, y: 40, scale: 0.98 }
          }
          className="relative"
          initial={{ opacity: 0, y: 40, scale: 0.98 }}
          ref={imageRef}
          style={{ y: imageY }}
          transition={{
            duration: DURATION.hero,
            ease: EASING.outExpo,
          }}
        >
          <div className="border-border bg-card shadow-primary-violet/10 overflow-hidden rounded-xl border shadow-2xl">
            <Image
              alt="Dashboard screenshot showing analytics and revenue overview"
              className="w-full"
              height={600}
              priority
              src="/sample.webp"
              width={1200}
            />
          </div>
          <div className="from-primary-violet-50 via-secondary-magenta-50 to-primary-violet-50 absolute -right-8 -bottom-8 -left-8 -z-10 h-32 rounded-3xl bg-gradient-to-r blur-2xl" />
        </motion.div>
      </div>
    </section>
  );
}
