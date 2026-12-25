"use client";

import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { ShopStreet } from "@/components/sell/shop-street";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { forgetClaimedName, readClaimedName } from "@/lib/claimed-name";
import { slugify } from "@/lib/slugify";
import { api } from "../../../convex/_generated/api";

const DESCRIPTION_MAX = 280;
interface Draft {
  description: string;
  name: string;
  slug: string;
}

type FieldErrors = Partial<Record<keyof Draft, string>>;

/** Mirrors createStoreSchema, so most mistakes show before a request. */
export function validateStore(draft: Draft): FieldErrors {
  const errors: FieldErrors = {};
  const name = draft.name.trim();
  if (name.length < 2) {
    errors.name = "Store name must be at least 2 characters.";
  } else if (name.length > 100) {
    errors.name = "Store name must be 100 characters or less.";
  }
  const slug = slugify(draft.slug || draft.name);
  // The link comes from the name when it's left blank, so a short name
  // like "AB" still needs a link of 3 characters or more.
  if ((draft.slug.trim() || !errors.name) && slug.length < 3) {
    errors.slug = "Store link must be at least 3 characters.";
  } else if (slug.length > 60) {
    errors.slug = "Store link must be 60 characters or less.";
  }
  if (draft.description.trim().length > DESCRIPTION_MAX) {
    errors.description = `Description must be ${DESCRIPTION_MAX} characters or less.`;
  }
  return errors;
}

const FIELD_ORDER: (keyof Draft)[] = ["name", "slug", "description"];

export function StartStoreForm() {
  const myStore = useQuery(api.stores.getMyStore);
  const createStore = useMutation(api.stores.createStore);
  const router = useRouter();
  const [draft, setDraft] = useState<Draft>(() => ({
    description: "",
    name: readClaimedName(),
    slug: "",
  }));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fields = {
    description: useRef<HTMLTextAreaElement>(null),
    name: useRef<HTMLInputElement>(null),
    slug: useRef<HTMLInputElement>(null),
  };

  if (myStore === undefined) {
    return (
      <ShopStreet open={0}>
        <Skeleton className="h-96 w-full" />
      </ShopStreet>
    );
  }

  if (myStore) {
    return (
      <ShopStreet name={myStore.name} open={1}>
        <section className="flex flex-col gap-8">
          <div className="flex flex-col gap-3" role="status">
            <h1 className="font-display text-display-md lg:text-display-xl text-balance">
              You’re open
            </h1>
            <p className="text-body-lg text-muted-foreground text-pretty">
              {myStore.name} lives at{" "}
              <Link
                className="text-link break-words underline-offset-4 hover:underline"
                href={`/store/${myStore.slug}`}
              >
                flikapp.xyz/store/{myStore.slug}
              </Link>
              . Now put something on the shelves.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href="/sell/products/new">Add a product</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/sell">Go to your dashboard</Link>
            </Button>
          </div>
        </section>
      </ShopStreet>
    );
  }

  const slug = slugify(draft.slug || draft.name);
  const set = (key: keyof Draft, value: string) => {
    setDraft((current) => ({ ...current, [key]: value }));
    if (errors[key]) {
      setErrors((current) => ({ ...current, [key]: undefined }));
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const found = validateStore(draft);
    setErrors(found);
    const first = FIELD_ORDER.find((key) => found[key]);
    if (first) {
      fields[first].current?.focus();
      return;
    }

    setIsSubmitting(true);
    try {
      await createStore({
        description: draft.description.trim() || undefined,
        name: draft.name.trim(),
        slug: slug || undefined,
      });
      // The query above picks the new store up, and the shutter goes up.
      forgetClaimedName();
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof ConvexError && typeof error.data?.message === "string"
          ? error.data.message
          : "We couldn’t open your store. Try another name or try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const describedBy = (key: keyof Draft, hint?: string) =>
    [errors[key] ? `${key}-error` : null, hint].filter(Boolean).join(" ") ||
    undefined;

  return (
    <ShopStreet name={draft.name} open={draft.name.trim() ? 0.24 : 0.1}>
      <form className="flex flex-col gap-6" noValidate onSubmit={handleSubmit}>
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-display-md lg:text-display-lg text-balance">
            Open your store
          </h1>
          <p className="text-body text-muted-foreground text-pretty">
            Put a name on the board. You can change it later.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="name">Store name</Label>
          <Input
            aria-describedby={describedBy("name")}
            aria-invalid={errors.name ? true : undefined}
            autoComplete="organization"
            id="name"
            onChange={(event) => set("name", event.target.value)}
            placeholder="Studio North…"
            ref={fields.name}
            value={draft.name}
          />
          {errors.name ? (
            <FieldError id="name-error">{errors.name}</FieldError>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="slug">Store link</Label>
          <Input
            aria-describedby={describedBy("slug", "slug-hint")}
            aria-invalid={errors.slug ? true : undefined}
            autoCapitalize="none"
            autoComplete="off"
            id="slug"
            onChange={(event) => set("slug", event.target.value)}
            placeholder={slugify(draft.name) || "studio-north"}
            ref={fields.slug}
            spellCheck={false}
            value={draft.slug}
          />
          {errors.slug ? (
            <FieldError id="slug-error">{errors.slug}</FieldError>
          ) : null}
          <p className="text-muted-foreground text-caption" id="slug-hint">
            flikapp.xyz/store/
            <span className="text-foreground">{slug || "your-store"}</span>
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="description">Short description</Label>
          <Textarea
            aria-describedby={describedBy("description", "description-count")}
            aria-invalid={errors.description ? true : undefined}
            id="description"
            onChange={(event) => set("description", event.target.value)}
            placeholder="What you make, in a sentence or two…"
            ref={fields.description}
            rows={3}
            value={draft.description}
          />
          {errors.description ? (
            <FieldError id="description-error">{errors.description}</FieldError>
          ) : null}
          <p
            className="text-muted-foreground text-caption tabular-nums"
            id="description-count"
          >
            {draft.description.length} of {DESCRIPTION_MAX}
          </p>
        </div>

        <Button
          aria-busy={isSubmitting}
          disabled={isSubmitting}
          size="lg"
          type="submit"
        >
          {isSubmitting ? "Opening your store…" : "Open store"}
        </Button>
      </form>
    </ShopStreet>
  );
}

function FieldError({ children, id }: { children: string; id: string }) {
  return (
    <p className="text-destructive text-caption" id={id} role="alert">
      {children}
    </p>
  );
}
