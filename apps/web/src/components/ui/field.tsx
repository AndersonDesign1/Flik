import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Label } from "./label";

function shown(node: ReactNode) {
  return node !== undefined && node !== null && node !== false && node !== "";
}

/** The ids a control should point to with aria-describedby. */
export function fieldDescribedBy(
  id: string,
  { error, hint }: { error?: ReactNode; hint?: ReactNode }
) {
  const ids = [
    shown(hint) ? `${id}-hint` : null,
    shown(error) ? `${id}-error` : null,
  ]
    .filter(Boolean)
    .join(" ");
  return ids || undefined;
}

/**
 * A label, its control, an optional hint and an optional error, stacked.
 * Give the control `id`, `aria-describedby={fieldDescribedBy(id, …)}` and
 * `aria-invalid` when there is an error. The error replaces nothing: the
 * hint stays so people still know what to type.
 */
export function Field({
  children,
  className,
  error,
  hint,
  htmlFor,
  label,
  live = true,
}: {
  children: ReactNode;
  className?: string;
  error?: ReactNode;
  hint?: ReactNode;
  htmlFor: string;
  label: ReactNode;
  /** Announce the error as it appears. Turn off for an error shown on load. */
  live?: boolean;
}) {
  return (
    <div className={cn("flex flex-col gap-2", className)} data-slot="field">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {shown(hint) ? (
        <FieldHint id={`${htmlFor}-hint`}>{hint}</FieldHint>
      ) : null}
      {shown(error) ? (
        <FieldError id={`${htmlFor}-error`} live={live}>
          {error}
        </FieldError>
      ) : null}
    </div>
  );
}

/** A quiet line under a control that says what goes in it. */
export function FieldHint({
  children,
  id,
}: {
  children: ReactNode;
  id: string;
}) {
  return (
    <p className="text-caption text-muted-foreground text-pretty" id={id}>
      {children}
    </p>
  );
}

/** What is wrong with a control and how to fix it, in one sentence. */
export function FieldError({
  children,
  id,
  live = true,
}: {
  children: ReactNode;
  id: string;
  live?: boolean;
}) {
  return (
    <p
      className="text-caption text-danger text-pretty"
      id={id}
      role={live ? "alert" : undefined}
    >
      {children}
    </p>
  );
}
