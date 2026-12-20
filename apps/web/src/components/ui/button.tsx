"use client";

import type { VariantProps } from "class-variance-authority";
import { cva } from "class-variance-authority";
import type { HTMLMotionProps } from "motion/react";
import { motion } from "motion/react";
import type * as React from "react";
import { Slot } from "@/components/ui/slot";
import { SPRING_PHYSICS } from "@/lib/design-system";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "focus-visible:ring-ring focus-visible:ring-offset-background inline-flex shrink-0 items-center justify-center gap-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all duration-200 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground hover:bg-primary-violet-800 dark:hover:bg-primary-violet-700 shadow-sm",
        primary:
          "bg-primary text-primary-foreground hover:bg-primary-violet-800 dark:hover:bg-primary-violet-700 shadow-sm",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-danger dark:hover:bg-error-red-100 shadow-sm dark:hover:text-white",
        outline:
          "border-border-strong text-foreground hover:bg-primary-violet-50 border bg-transparent shadow-sm",
        secondary:
          "bg-surface-2 text-foreground hover:bg-primary-violet-50 border border-transparent",
        ghost: "text-foreground hover:bg-primary-violet-50",
        link: "text-primary underline-offset-4 hover:underline",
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

const Button = ({
  className,
  variant,
  size,
  asChild = false,
  children,
  ref,
  ...props
}: ButtonProps & { ref?: React.RefObject<HTMLButtonElement | null> }) => {
  if (asChild) {
    const {
      animate: _animate,
      exit: _exit,
      initial: _initial,
      transition: _transition,
      whileHover: _whileHover,
      whileTap: _whileTap,
      ...rest
    } = props;
    return (
      <Slot
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref as React.Ref<HTMLElement>}
        {...(rest as React.HTMLAttributes<HTMLElement>)}
      >
        {children as React.ReactNode}
      </Slot>
    );
  }
  return (
    <motion.button
      className={cn(buttonVariants({ variant, size, className }))}
      ref={ref}
      transition={SPRING_PHYSICS.fast}
      whileTap={{ scale: 0.98 }}
      {...props}
    >
      {children}
    </motion.button>
  );
};
Button.displayName = "Button";

export { Button, buttonVariants };
