"use client";

import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { STORE_ADDRESS } from "@/components/landing/goods";
import {
  SAMPLE_ACTION,
  SAMPLE_LINE,
  SAMPLE_PRODUCTS,
} from "@/components/landing/store-front";
import { STORE_LOOKS } from "@/components/landing/store-themes";
import { StoreLayout } from "@/components/storefront/store-layout";
import { StoreThemeProvider } from "@/components/storefront/store-theme-provider";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { DURATION, EASING } from "@/lib/design-system";
import type { StoreLayoutName } from "@/lib/store-theme/theme";
import { STORE_LAYOUT_INFO, STORE_LAYOUTS } from "@/lib/store-theme/theme";
import { cn } from "@/lib/utils";
import styles from "./pieces.module.css";

const OPTIONS = STORE_LAYOUTS.map((value) => ({
  label: STORE_LAYOUT_INFO[value].label,
  value,
}));

/** The same store in each of the four layouts, in colours to match. */
export function Looks() {
  const reduce = useReducedMotion();
  const [layout, setLayout] = useState<StoreLayoutName>("magazine");
  const look =
    STORE_LOOKS.find((option) => option.layout === layout) ?? STORE_LOOKS[0];
  return (
    <div className="flex flex-col items-start gap-4">
      <StoreThemeProvider
        className={cn(
          styles.window,
          "bg-store-bg text-store-fg w-full shadow-2xl"
        )}
        scope="features"
        theme={look}
      >
        <p className="border-store-border text-code flex h-10 items-center justify-center border-b font-mono">
          {STORE_ADDRESS}ada
        </p>
        <motion.div
          animate={{ opacity: 1, y: 0 }}
          className={styles.store}
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 20 }}
          key={layout}
          transition={{ duration: DURATION.slow, ease: EASING.outQuart }}
        >
          <StoreLayout
            action={SAMPLE_ACTION}
            layout={layout}
            line={SAMPLE_LINE}
            name="Ada’s shelf"
            products={SAMPLE_PRODUCTS}
          />
        </motion.div>
      </StoreThemeProvider>
      <SegmentedControl<StoreLayoutName>
        label="Layout"
        onChange={setLayout}
        options={OPTIONS}
        value={layout}
      />
    </div>
  );
}
