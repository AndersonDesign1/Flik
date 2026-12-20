"use client";

import { useRender } from "@base-ui/react/use-render";
import type * as React from "react";
import { isValidElement } from "react";

type SlotProps = React.HTMLAttributes<HTMLElement> & {
  ref?: React.Ref<HTMLElement>;
};

/**
 * Renders its only child with these props merged in, like Radix's Slot.
 * Built on Base UI's useRender so class names, styles and handlers merge.
 */
function Slot({ children, ref, ...props }: SlotProps) {
  return useRender({
    render: isValidElement(children) ? children : undefined,
    props,
    ref,
  });
}

/**
 * Lets wrappers keep the Radix `asChild` prop on top of Base UI's `render` prop,
 * so `<DialogTrigger asChild><Button /></DialogTrigger>` keeps working.
 */
function asChildProps(asChild: boolean | undefined, children: React.ReactNode) {
  if (asChild && isValidElement(children)) {
    return { render: children as React.ReactElement<Record<string, unknown>> };
  }
  return { children };
}

export { asChildProps, Slot };
