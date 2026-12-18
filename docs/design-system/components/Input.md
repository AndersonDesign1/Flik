# Input

Single-line text field: `src/components/ui/input.tsx` (also the base of `password-input.tsx` and the OTP input).

**Consumer provides:** a visible `<Label>` above it (never a placeholder as the label), `placeholder` with an example, `aria-invalid` plus a helper line in `destructive` on error, and `disabled` when locked.

**Spec (exact):** 40px tall, `radius`, 12px padding-x, 14px text, `shadow-sm`. Outline: `border-strong` (3.3:1 on its ground), so people can see where to type. Focus: 2px solid `ring`, 2px offset. `aria-invalid` turns the outline `destructive`.

**Don't:** turn off the focus ring; don't use red for anything but errors.
