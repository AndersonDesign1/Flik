"use client";

import {
  ArrowRightIcon as ArrowRight,
  SealCheckIcon as SealCheck,
} from "@phosphor-icons/react/ssr";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { AnimatedIcon } from "@/components/ui/animated-icon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { api } from "../../../convex/_generated/api";

const DESCRIPTION_MAX = 280;
const SLUG_DROP = /[^a-z0-9\s-]/gu;
const SLUG_SPACES = /\s+/gu;
const SLUG_DASHES = /-+/gu;
const SLUG_EDGES = /^-|-$/gu;

/** "Studio North!" becomes "studio-north", the store's web address. */
export function slugify(input: string) {
  return input
    .trim()
    .toLowerCase()
    .replace(SLUG_DROP, "")
    .replace(SLUG_SPACES, "-")
    .replace(SLUG_DASHES, "-")
    .replace(SLUG_EDGES, "");
}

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
  const [draft, setDraft] = useState<Draft>({
    description: "",
    name: "",
    slug: "",
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fields = {
    description: useRef<HTMLTextAreaElement>(null),
    name: useRef<HTMLInputElement>(null),
    slug: useRef<HTMLInputElement>(null),
  };

  if (myStore === undefined) {
    return <Skeleton className="h-96 w-full" />;
  }

  if (myStore) {
    return (
      <section className="bg-card border-border flex flex-col gap-6 rounded-xl border p-6 shadow-xs sm:p-8">
        <div className="flex items-start gap-3">
          <span className="bg-success-subtle text-success flex size-9 shrink-0 items-center justify-center rounded-md">
            <SealCheck aria-hidden className="size-5" />
          </span>
          <div className="flex flex-col gap-1">
            <h1 className="text-title-1 text-foreground text-balance">
              Your store is open
            </h1>
            <p className="text-muted-foreground text-body-sm text-pretty">
              {myStore.name} lives at flikapp.xyz/store/{myStore.slug}.
            </p>
          </div>
        </div>
        <Button asChild>
          <Link href="/sell">
            Go to selling
            <AnimatedIcon
              aria-hidden
              className="size-4"
              icon={ArrowRight}
              movement="nudge"
            />
          </Link>
        </Button>
      </section>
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
      toast.success("Your store is open");
      router.push("/sell");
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
    <form
      className="bg-card border-border flex flex-col gap-6 rounded-xl border p-6 shadow-xs sm:p-8"
      noValidate
      onSubmit={handleSubmit}
    >
      <div className="flex flex-col gap-1">
        <h1 className="text-title-1 text-foreground text-balance">
          Open your store
        </h1>
        <p className="text-muted-foreground text-body-sm text-pretty">
          Name it now. You can change the name and description later.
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
          placeholder="Studio North"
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
          placeholder="What you make, in a sentence or two."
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

      <Button disabled={isSubmitting} type="submit">
        {isSubmitting ? "Opening your store…" : "Open store"}
      </Button>
    </form>
  );
}

function FieldError({ children, id }: { children: string; id: string }) {
  return (
    <p className="text-destructive text-caption" id={id} role="alert">
      {children}
    </p>
  );
}
