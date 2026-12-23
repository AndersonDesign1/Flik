"use client";

import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { useId, useState } from "react";
import { setClaimName, useClaimName } from "@/components/landing/claim-name";
import { STORE_ADDRESS } from "@/components/landing/goods";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSession } from "@/hooks/use-auth";
import { rememberClaimedName } from "@/lib/claimed-name";
import { slugify } from "@/lib/slugify";

/** Type a store name and take it along to sign-up, or to the store form. */
export function ClaimForm() {
  const id = useId();
  const router = useRouter();
  const name = useClaimName();
  const { user } = useSession();
  const [short, setShort] = useState(false);
  const slug = slugify(name);

  const claim = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (slug && slug.length < 3) {
      setShort(true);
      event.currentTarget.querySelector("input")?.focus();
      return;
    }
    // A name in another script makes no link yet. It still comes along, and the
    // store form asks for the link.
    if (name.trim()) {
      rememberClaimedName(name.trim());
    }
    router.push(user ? "/sell/start" : "/signup");
  };

  let hint = "Free to start. You confirm the link when you open your store.";
  if (short) {
    hint = "Use at least 3 letters or numbers.";
  } else if (slug) {
    hint = `Your link: ${STORE_ADDRESS}${slug}`;
  }

  return (
    <form
      action="/signup"
      className="flex w-full max-w-md flex-col items-center gap-3"
      noValidate
      onSubmit={claim}
    >
      <Label className="sr-only" htmlFor={id}>
        Your store name
      </Label>
      <div className="flex w-full flex-col gap-2 sm:flex-row">
        <Input
          aria-describedby={`${id}-hint`}
          aria-invalid={short || undefined}
          autoComplete="off"
          className="sm:h-12"
          enterKeyHint="go"
          id={id}
          maxLength={60}
          onChange={(event) => {
            setShort(false);
            setClaimName(event.target.value);
          }}
          placeholder="Store name, like Studio North…"
          spellCheck={false}
          value={name}
        />
        <Button className="sm:h-12" size="lg" type="submit">
          Claim link
        </Button>
      </div>
      <p
        aria-live="polite"
        className="text-body-sm text-shelf-muted min-h-11 w-full text-center text-balance break-words sm:min-h-0"
        id={`${id}-hint`}
      >
        {hint}
      </p>
    </form>
  );
}
