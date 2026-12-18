"use client";

import type { VariantProps } from "class-variance-authority";
import { cva } from "class-variance-authority";
import type { HTMLMotionProps } from "motion/react";
import { motion } from "motion/react";
import { forwardRef } from "react";
import { SPRING_PHYSICS } from "@/lib/design-system";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "focus-visible:ring-ring focus-visible:ring-offset-background inline-flex shrink-0 items-center justify-center gap-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all duration-200 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-gray-900 text-gray-50 shadow-sm hover:bg-gray-800 dark:bg-gray-100 dark:text-gray-900 dark:hover:bg-gray-200",
        primary:
          "from-accent-500 to-accent-600 hover:from-accent-600 hover:to-accent-700 dark:from-accent-400 dark:to-accent-500 bg-gradient-to-r text-white shadow-md hover:shadow-lg dark:text-gray-950",
        destructive:
          "bg-destructive-500 hover:bg-destructive-600 dark:bg-destructive-500 dark:hover:bg-destructive-600 text-white",
        outline:
          "border-border text-foreground hover:bg-primary-violet-50 border bg-transparent shadow-sm",
        secondary:
          "bg-surface-2 text-foreground hover:bg-primary-violet-50 border border-transparent",
        ghost: "text-foreground hover:bg-primary-violet-50",
        link: "text-accent-600 dark:text-accent-400 underline-offset-4 hover:underline",
        glass: "glass text-foreground hover:bg-primary-violet-50",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-11 rounded-lg px-6 text-base",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends Omit<HTMLMotionProps<"button">, "ref">,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => (
    <motion.button
      className={cn(buttonVariants({ variant, size, className }))}
      ref={ref}
      transition={SPRING_PHYSICS.fast}
      whileTap={{ scale: 0.98 }}
      {...props}
    />
  )
);
Button.displayName = "Button";

export { Button, buttonVariants };
