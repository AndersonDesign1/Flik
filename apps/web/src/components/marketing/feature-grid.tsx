"use client";

import {
  CreditCardIcon as CreditCard,
  DownloadSimpleIcon as Download,
  GlobeIcon as Globe,
  SquaresFourIcon as LayoutDashboard,
  ChartLineIcon as LineChart,
  PackageIcon as Package,
  ShieldIcon as Shield,
  LightningIcon as Zap,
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

const FEATURES = [
  {
    icon: Zap,
    title: "Get paid fast",
    description:
      "Flik-Speed payouts land in your bank within 24 hours on Pro and Business.",
  },
  {
    icon: LayoutDashboard,
    title: "See every sale",
    description:
      "Sales, customers and revenue in one dashboard, updated as orders come in.",
  },
  {
    icon: Globe,
    title: "Sell worldwide",
    description: "Customers pay in their own currency. You get paid in yours.",
  },
  {
    icon: Download,
    title: "Files delivered instantly",
    description: "Customers get a secure download link the moment they pay.",
  },
  {
    icon: LineChart,
    title: "Know what's selling",
    description:
      "See where visitors come from, what they buy and what they skip.",
  },
  {
    icon: Shield,
    title: "Fraud checks on every order",
    description:
      "Suspicious payments are flagged before you ship a file or a parcel.",
  },
];

export function FeatureGrid() {
  const { ref: headerRef, isInView: headerInView } = useScrollReveal();
  const { ref: gridRef, isInView: gridInView } = useScrollReveal({
    threshold: 0.1,
  });

  return (
    <section className="w-full px-4 py-24 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-6xl">
        {/* Section Header */}
        <motion.div
          animate={headerInView ? "visible" : "hidden"}
          className="mb-16 w-full max-w-2xl text-center sm:mx-auto"
          initial="hidden"
          ref={headerRef}
          variants={createStaggerContainer(STAGGERS.section, 0)}
        >
          <motion.span
            className="mb-4 inline-block rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-sm font-medium text-gray-600"
            variants={ENTRANCE_VARIANTS.slideDown}
          >
            Features
          </motion.span>
          <motion.h2
            className="dark:text-foreground text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl"
            variants={ENTRANCE_VARIANTS.slideUp}
          >
            Sell what you make, not what you manage
          </motion.h2>
          <motion.p
            className="dark:text-muted-foreground mt-4 text-lg text-gray-600"
            variants={ENTRANCE_VARIANTS.fade}
          >
            We handle checkout, delivery and payouts. You keep making things.
          </motion.p>
        </motion.div>

        {/* Bento Grid */}
        <motion.div
          animate={gridInView ? "visible" : "hidden"}
          className="grid gap-4 sm:grid-cols-2 md:grid-cols-3"
          initial="hidden"
          ref={gridRef}
          variants={createStaggerContainer(STAGGERS.default, 0)}
        >
          {/* Large featured card */}
          <motion.div
            className="group relative overflow-hidden rounded-2xl border border-gray-200 bg-gradient-to-br from-gray-900 to-gray-800 p-8 text-white md:col-span-2 dark:border-gray-700"
            variants={ENTRANCE_VARIANTS.scaleUp}
          >
            <div className="relative z-10">
              <div className="mb-4 inline-flex rounded-xl bg-white/10 p-3">
                <Package className="h-6 w-6" />
              </div>
              <h3 className="mb-2 text-2xl font-semibold">
                Digital first, physical too
              </h3>
              <p className="max-w-md text-gray-300">
                Sell downloads, courses and memberships next to prints, merch
                and anything you ship. One store, one checkout.
              </p>
            </div>
            {/* Decorative elements */}
            <div className="absolute top-0 right-0 h-64 w-64 translate-x-1/2 -translate-y-1/2 rounded-full bg-white/5 blur-3xl transition-transform duration-700 group-hover:scale-110" />
            <div className="absolute bottom-0 left-0 h-48 w-48 -translate-x-1/2 translate-y-1/2 rounded-full bg-white/5 blur-3xl transition-transform duration-700 group-hover:scale-110" />
          </motion.div>

          {/* Small card */}
          <motion.div
            className="group hover:bg-primary-violet-50 dark:bg-card dark:hover:bg-primary-violet-50 rounded-2xl border border-gray-200 bg-white p-6 transition-all dark:border-gray-700"
            variants={ENTRANCE_VARIANTS.slideUp}
          >
            <div className="group-hover:bg-primary-violet-100 dark:bg-muted dark:group-hover:bg-primary-violet-100 mb-4 inline-flex rounded-xl bg-gray-100 p-3 transition-colors">
              <CreditCard className="group-hover:text-primary-violet dark:text-muted-foreground dark:group-hover:text-primary-violet size-5 text-gray-700 transition-colors" />
            </div>
            <h3 className="dark:text-foreground mb-2 text-lg font-semibold text-gray-900">
              Pay the way they like
            </h3>
            <p className="dark:text-muted-foreground text-sm text-gray-600">
              Cards, Apple Pay and Google Pay at checkout.
            </p>
          </motion.div>

          {/* Regular feature cards */}
          {FEATURES.map((feature, index) => (
            <motion.div
              className="group hover:bg-primary-violet-50 dark:bg-card dark:hover:bg-primary-violet-50 rounded-2xl border border-gray-200 bg-white p-6 transition-all dark:border-gray-700"
              key={feature.title}
              variants={{
                hidden: { opacity: 0, y: 24 },
                visible: {
                  opacity: 1,
                  y: 0,
                  transition: {
                    duration: DURATION.entrance,
                    ease: EASING.outExpo,
                    delay: index * STAGGERS.fast,
                  },
                },
              }}
            >
              <div className="group-hover:bg-primary-violet-100 dark:bg-muted dark:group-hover:bg-primary-violet-100 mb-4 inline-flex rounded-xl bg-gray-100 p-3 transition-colors">
                <feature.icon className="group-hover:text-primary-violet dark:text-muted-foreground dark:group-hover:text-primary-violet size-5 text-gray-700 transition-colors" />
              </div>
              <h3 className="dark:text-foreground mb-2 text-lg font-semibold text-gray-900">
                {feature.title}
              </h3>
              <p className="dark:text-muted-foreground text-sm text-gray-600">
                {feature.description}
              </p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
