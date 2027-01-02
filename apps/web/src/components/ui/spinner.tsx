import { CircleNotchIcon as CircleNotch } from "@phosphor-icons/react/ssr";
import { cn } from "@/lib/utils";

/**
 * A turning ring for work in progress, as on a button while it saves. It is
 * hidden from screen readers, so say what is happening in words beside it
 * or with `aria-busy` on the control. It stands still with reduced motion.
 */
export function Spinner({ className }: { className?: string }) {
  return (
    <CircleNotch
      aria-hidden
      className={cn(
        "size-4 shrink-0 animate-spin motion-reduce:animate-none",
        className
      )}
      data-slot="spinner"
    />
  );
}
