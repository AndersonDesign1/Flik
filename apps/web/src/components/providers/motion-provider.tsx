"use client";

import { MotionConfig } from "motion/react";
import type { PropsWithChildren } from "react";

/** Every Motion component keeps still for people who ask for less movement. */
export function MotionProvider({ children }: PropsWithChildren) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
