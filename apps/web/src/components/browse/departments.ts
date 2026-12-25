import type { PropName } from "@/components/landing/prop-sizes";
import type { ProductKind } from "@/lib/product-kind";

/** How each category looks when you walk past it. */
export const DEPARTMENTS: Record<
  ProductKind,
  { ground: string; prop: PropName }
> = {
  courses: { ground: "bg-tint-sun", prop: "schoolbus" },
  design: { ground: "bg-tint-peach", prop: "painttube" },
  ebooks: { ground: "bg-tint-blue", prop: "openbook" },
  other: { ground: "bg-tint-sand", prop: "gumball" },
  software: { ground: "bg-tint-pink", prop: "joystick" },
  templates: { ground: "bg-tint-violet", prop: "cutter" },
};
