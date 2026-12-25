"use client";

import { CircleNotchIcon as Loader } from "@phosphor-icons/react/ssr";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";

const PLACES = [0, 1, 2, 3, 4, 5];

/** The title of an account page, and one line on what happens next. */
export function FormHead({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <h1 className="font-display text-display-md lg:text-display-lg text-balance">
        {title}
      </h1>
      <p className="text-body text-muted-foreground text-pretty">{children}</p>
    </div>
  );
}

/** The one button that sends the form. It says what it's doing meanwhile. */
export function SubmitButton({
  busy,
  children,
  disabled,
  isBusy,
}: {
  /** What it says while it works, like "Logging in…". */
  busy: string;
  children: ReactNode;
  disabled?: boolean;
  isBusy: boolean;
}) {
  return (
    <Button
      aria-busy={isBusy}
      className="w-full"
      disabled={isBusy || disabled}
      size="lg"
      type="submit"
    >
      {isBusy ? (
        <>
          <Loader aria-hidden className="animate-spin motion-reduce:hidden" />
          {busy}
        </>
      ) : (
        children
      )}
    </Button>
  );
}

/** Six places for the code from the email. */
export function CodeField({
  disabled,
  onChange,
  value,
}: {
  disabled?: boolean;
  onChange: (value: string) => void;
  value: string;
}) {
  return (
    <InputOTP
      aria-label="6-digit code"
      disabled={disabled}
      maxLength={6}
      onChange={onChange}
      pattern={REGEXP_ONLY_DIGITS}
      value={value}
    >
      <InputOTPGroup>
        {PLACES.map((place) => (
          <InputOTPSlot className="size-12" index={place} key={place} />
        ))}
      </InputOTPGroup>
    </InputOTP>
  );
}

/** "or with your email", between the two ways in. */
export function OrEmail() {
  return (
    <p className="text-body-sm text-muted-foreground text-pretty">
      Or use your email
    </p>
  );
}
