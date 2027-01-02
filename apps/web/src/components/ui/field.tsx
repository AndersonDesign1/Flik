import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Label } from "./label";

/** The ids a control should point to with aria-describedby. */
export function fieldDescribedBy(
  id: string,
  { error, hint }: { error?: ReactNode; hint?: ReactNode }
) {
  const ids = [hint ? `${id}-hint` : null, error ? `${id}-error` : null]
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
}: {
  children: ReactNode;
  className?: string;
  error?: ReactNode;
  hint?: ReactNode;
  htmlFor: string;
  label: ReactNode;
}) {
  return (
    <div className={cn("flex flex-col gap-2", className)} data-slot="field">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint ? <FieldHint id={`${htmlFor}-hint`}>{hint}</FieldHint> : null}
      {error ? <FieldError id={`${htmlFor}-error`}>{error}</FieldError> : null}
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
}: {
  children: ReactNode;
  id: string;
}) {
  return (
    <p className="text-caption text-danger text-pretty" id={id} role="alert">
      {children}
    </p>
  );
}
